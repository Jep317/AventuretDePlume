// La voix des personnages, commune à toutes les pages d'un tableau (né au quai vivant, lot C du 21/12 ;
// l'arrivée, le tri et la poste l'avaient chacun en quelques lignes).
//   - une FILE : une réplique à la fois ; `dire` rend une promesse tenue à la FIN de la voix (onend), avec une
//     minuterie de secours (Android oublie parfois onend) ; jamais une durée fixe choisie par la page ;
//   - qui parle, et depuis quand, pour le geste de celui qui parle ; sa bouche suit le son lui-même (src/bouche.ts) ;
//   - la dernière CONSIGNE (ce que l'enfant doit faire) se réentend au bouton haut-parleur ;
//   - un toucher sur l'image finit la réplique en cours et passe à la suite (src/passer.ts) ; `libre` : une réplique
//     dite pendant que l'enfant a déjà la main ;
//   - muette (#muet, robot) ou sans synthèse : la promesse est tenue après la durée estimée de la phrase.
// Le temps est celui de la page (son horloge, accélérée par #vite) : la page appelle `image(dt)` à chaque image.
// La mascotte qui joue à la place de Plume : la phrase dite est la sienne (src/heros-textes.ts). Sa voix à elle, et les
// phrases que les autres disent autrement pour elle, sont dans voix/<mascotte>/ (chargé seulement quand elle joue) ; ce
// qui n'y est pas encore est dit par l'enregistrement de Plume, plus aigu ou plus grave (VOIX_HEROS). La règle du moteur (un texte à lire n'est jamais lu par la voix, sauf « lire ensemble ») est donnée par la page.
// VOIX ENREGISTRÉES (21/12) : chaque réplique connue a son fichier son (voix/<clé>.mp3, une voix et une émotion par
// personnage, fabriquées à l'avance : outils/voix/) ; `voix/index.json` dit lesquelles existent. Une réplique sans
// fichier, un fichier qui ne se joue pas, ou « lire ensemble » : la synthèse du navigateur, comme avant.

import { BoucheTexte, chargerBouches, donnerBouche, lireBouche, suivreSon } from './bouche'
import { HEROS, ROLE } from './heros'
import { pourHeros } from './heros-textes'
import { brancherVoix, ELAN, rappeler, TENUE, TENUE_CONSIGNE } from './passer'
import { volumeDuParent } from './reglages-parent'

/** La hauteur de la voix de chaque mascotte : l'enregistrement de Plume joué plus vite (aigu) ou plus lentement (grave). */
const VOIX_HEROS: Record<string, number> = { pistache: 0.93, boulon: 0.9, gribouille: 0.85, roussette: 1.05, rubis: 1.16, caramel: 1.09, paillette: 1.02 }
const hauteur = (qui: string): number => (qui === ROLE ? VOIX_HEROS[HEROS] ?? 1 : 1)

interface ReglageVoix { pitch: number; rate: number }
interface OptionsVoix {
  reglages: Record<string, ReglageVoix>
  muet: boolean
  /** Le moteur permet-il de dire ce texte ? (mayBeSpoken) */
  permis: (texte: string, lireEnsemble: boolean) => boolean
  /** Le rythme de parole d'un personnage (fiche.parole.rythme), pour estimer la durée. */
  rythme?: (qui: string) => number
  /** Un jeu où toucher l'image est jouer (planer, la luge…) : le toucher n'y coupe pas la voix. */
  jeuEnCours?: () => boolean
}
/** La clé d'une réplique : FNV-1a 32 bits de « qui|texte » (la même que outils/voix/fabriquer.py). */
function cleReplique(qui: string, texte: string): string {
  let h = 0x811c9dc5
  const s = qui + '|' + texte
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return h.toString(16).padStart(8, '0')
}

declare global { interface Window { plumeFichier?(f: string): Promise<string> } }
interface Enregistrement { fichier: string; duree: number }
/** Les répliques enregistrées d'un dossier, chargées une fois (index.json à côté de la page) ; vide si absent. */
const enregistrees = new Map<string, Promise<Record<string, Enregistrement>>>()
function chargerEnregistrees(dossier = 'voix/'): Promise<Record<string, Enregistrement>> {
  if (new URLSearchParams(location.search).has('synthese') || location.hash.includes('synthese')) return Promise.resolve({})
  let e = enregistrees.get(dossier)
  if (!e) enregistrees.set(dossier, e = fetch(dossier + 'index.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})))
  return e
}
/** Un son à jouer ; `bouche` : ses ouvertures mesurées (src/bouche.ts), s'il l'a été. */
interface Son { url: string; duree: number; vitesse: number; bouche?: string }
async function sonDe(dossier: string, qui: string, dit: string, vitesse: number): Promise<Son | undefined> {
  const cle = cleReplique(qui, dit), e = (await chargerEnregistrees(dossier))[cle]
  if (!e) return
  // Rangée dans un paquet (src/paquets.ts), elle se joue depuis là.
  const url = dossier + e.fichier
  const son: Son = { url: await (window.plumeFichier?.(url) ?? url), duree: e.duree, vitesse }
  void chargerBouches(dossier).then((b) => { son.bouche = b[cle] })      // la voix ne l'attend pas
  return son
}
/** Le son d'une réplique : d'abord ceux de la mascotte qui joue, sinon ceux de tous ; `vitesse` : 1, ou la voix de Plume changée. */
async function enregistrement(qui: string, texte: string): Promise<Son | undefined> {
  const dit = pourHeros(texte)
  const sien = HEROS !== ROLE ? await sonDe(`voix/${HEROS}/`, qui === ROLE ? HEROS : qui, dit, 1) : undefined
  return sien ?? sonDe('voix/', qui, dit, hauteur(qui))
}

/**
 * Un seul lecteur pour toute la page : sur iPhone, un lecteur « débloqué » par un toucher le reste ; un nouveau lecteur
 * créé hors d'un toucher se tairait. Le premier toucher de la page le débloque (un son vide).
 */
let lecteurPage: HTMLAudioElement | null = null
function lecteur(): HTMLAudioElement {
  if (!lecteurPage) {
    const a = new Audio()
    lecteurPage = a
    const debloquer = () => {
      removeEventListener('pointerdown', debloquer, true)
      if (a.src) return
      a.src = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//OEwAAAAAAAAAAAAEluZm8AAAAPAAAABwAAA2AAVVVVVVVVVVVVVVVVVVVxcXFxcXFxcXFxcXFxcY6Ojo6Ojo6Ojo6Ojo6Oqqqqqqqqqqqqqqqqqqqqx8fHx8fHx8fHx8fHx8fj4+Pj4+Pj4+Pj4+Pj4///////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQEIAAAAAAAAANgmVBi7QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//NExAAAAANIAAAAAExBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMu//NExFMAAANIAAAAADEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMu//NExKYAAANIAAAAADEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMu//NExKwAAANIAAAAADEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMu//NExKwAAANIAAAAADEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NExKwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NExKwAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV'
      a.play().catch(() => {})
    }
    addEventListener('pointerdown', debloquer, true)
  }
  return lecteurPage
}

/** Une réplique en train d'être dite (dès qu'elle est appelée, avant même que son fichier soit là). */
interface Ligne { qui: string; texte: string; debut: number; consigne: boolean; lireEnsemble: boolean; coupee: boolean; tenir: () => void; bulle: string[] }

interface Parole { qui: string; texte: string; debut: number; fin: number | null }

export class Voix {
  /** Qui parle en ce moment (null : personne). `fin` est connue quand la voix s'est tue. */
  parle: Parole | null = null
  /** La dernière consigne dite : le bouton haut-parleur la redit. */
  consigne: { qui: string; texte: string; bulle?: string[] } | null = null
  private horloge = 0
  /** La bouche de la parole en cours : son ouverture à cet instant. */
  private levres: { parle: Parole; a: () => number } | null = null
  private attente: { fin: number; tenir: () => void } | null = null
  private file: Promise<void> = Promise.resolve()
  private generation = 0          // couper() change de génération : ce qui attendait dans la file est oublié

  private son: HTMLAudioElement | null = null
  /** La réplique en cours, que le toucher de l'enfant peut finir (src/passer.ts). */
  ligne: Ligne | null = null
  private rappelle: { qui: string; texte: string; bulle: string[] } | null = null   // la consigne coupée, restée à l'écran
  private tue = -Infinity         // quand la dernière voix s'est tue
  private enLibre: Promise<unknown> | null = null
  private actes = 0

  constructor(readonly o: OptionsVoix) {
    brancherVoix(this, () => !!o.jeuEnCours?.())
    donnerBouche(() => this.ouverture())
    if (o.muet) return
    for (const d of HEROS === ROLE ? ['voix/'] : ['voix/', `voix/${HEROS}/`]) { void chargerEnregistrees(d); void chargerBouches(d) }
  }

  /** Durée estimée d'une phrase dite (secondes) : environ 14 caractères par seconde, plus vite si le rythme l'est. */
  estimer(qui: string, texte: string, lireEnsemble = false): number {
    texte = pourHeros(texte)
    const r = (this.o.rythme?.(qui) ?? 1) * (this.o.reglages[qui]?.rate ?? 1) * (lireEnsemble ? 0.75 : 1)
    return Math.max(1.2, texte.length / 14 / r + 0.3)
  }

  /** Avance l'horloge de la voix (appelé par la page à chaque image). */
  image(dt: number): void {
    this.horloge += dt
    if (this.aCouper && this.aCouper === this.ligne && performance.now() / 1000 - this.ligne.debut >= TENUE_CONSIGNE) this.finirLigne()
    const a = this.attente
    if (a && this.horloge >= a.fin) { this.attente = null; a.tenir() }
  }

  /** Ce qu'il reste à dire de la réplique en cours (secondes) : pour qu'un autre arrive sur ses derniers mots. */
  get reste(): number {
    const p = this.parle
    if (!p) return this.ligne ? Infinity : 0          // pas encore partie, ou plus rien
    const s = this.son
    if (s && Number.isFinite(s.duration)) return (s.duration - s.currentTime) / s.playbackRate
    return Math.max(0, this.estimer(p.qui, p.texte) - (this.horloge - p.debut))
  }

  /** L'ouverture de la bouche de celui qui parle (0 à 1). Jamais tout à fait 0 : même bouche fermée, il parle (vie.ts, `retenu`). */
  private ouverture(): number {
    const l = this.levres
    return l && l.parle === this.parle ? Math.max(0.001, l.a()) : 0
  }
  /** La bouche de `qui` (0 à 1) à cet instant, s'il parle. */
  bouche(qui: string): number { return this.parle?.qui === qui ? this.ouverture() : 0 }
  /** Depuis quand `qui` parle (secondes), ou -1. */
  depuis(qui: string): number {
    return this.parle?.qui === qui ? this.horloge - this.parle.debut : -1
  }

  /**
   * Dit une réplique, après celles déjà en file ; la promesse est tenue quand elle est finie.
   * `consigne` : elle se réentendra au bouton haut-parleur.
   */
  dire(qui: string, texte: string, o: { lireEnsemble?: boolean; consigne?: boolean; bulle?: string[]; redite?: boolean } = {}): Promise<void> {
    // Ce qui est écrit dans la bulle à l'appel (le nom, la phrase de la mascotte qui joue) : pour garder une consigne coupée.
    const bulle = o.bulle ?? ['#qui', '#dit'].map((x) => document.querySelector(x)?.textContent ?? '')
    if (o.consigne) this.consigne = { qui, texte, bulle }
    if (!o.lireEnsemble && !o.redite && this.saute(qui, texte, o.consigne, bulle)) return Promise.resolve()
    const g = this.generation
    this.file = this.file.then(() => (g === this.generation ? this.direLigne(qui, texte, !!o.lireEnsemble, !!o.consigne, bulle, !!o.redite) : undefined))
    return this.file
  }

  /** Redit la dernière consigne (bouton haut-parleur) : coupe ce qui se dit. */
  reentendre(): Promise<void> {
    const c = this.consigne
    if (!c) return Promise.resolve()
    this.couper()
    return this.dire(c.qui, c.texte, { consigne: true, bulle: c.bulle })
  }

  // ─── Passer à la suite (src/passer.ts) ───
  private aCouper: Ligne | null = null   // touchée trop tôt : finie dès que sa tenue est passée
  /** L'élan : l'heure (de la page) du dernier dialogue sauté ; tant que d'autres suivent de près, ils le sont aussi. */
  private elan = -Infinity
  private enMain = false                // ce toucher-là a été fait alors que l'enfant avait déjà la main
  private sautee: { qui: string; texte: string; bulle: string[]; quand: number } | null = null   // ce qui a été sauté sans être entendu
  /** L'enfant touche l'image : la réplique en cours finit, et celles qui la suivent sont sautées jusqu'à ce qu'il ait la main. */
  passer(main: boolean): boolean {
    const l = this.ligne
    if (!l) {
      // Entre deux répliques : pareil.
      if (main || performance.now() / 1000 - this.tue > 0.6) return false
      this.elan = this.horloge
      this.enMain = false
      return true
    }
    if (l.lireEnsemble) return false
    const age = performance.now() / 1000 - l.debut
    if (age < TENUE) return false
    if (main && l.consigne && age < TENUE_CONSIGNE) { this.aCouper = l; return false }
    this.elan = this.horloge
    this.enMain = main
    if (!main && age < TENUE_CONSIGNE) this.sautee = { qui: l.qui, texte: l.texte, bulle: l.bulle, quand: this.horloge }
    this.finirLigne()
    return true
  }
  /** Cette réplique est-elle sautée (l'enfant vient de couper celle d'avant) ? À demander par le `dire` d'une page, une
   *  fois sa bulle écrite (elle la retire aussitôt) ; `dire` le demande aussi. */
  saute(qui: string, texte: string, consigne = false, bulle = ['#qui', '#dit'].map((x) => document.querySelector(x)?.textContent ?? '')): boolean {
    if (this.horloge - this.elan > ELAN) return false
    // Il a déjà la main : la consigne ne vient pas après ce qu'il peut faire, elle se dit.
    if (consigne && this.enMain) { this.elan = -Infinity; return false }
    this.elan = this.horloge
    this.tue = performance.now() / 1000
    this.sautee = { qui, texte, bulle, quand: this.horloge }
    if (consigne) {
      this.consigne = this.rappelle = this.sautee
      setTimeout(() => this.montrerRappel(), 400)
    }
    return true
  }
  /** L'enfant a la main (src/passer.ts, donnerLaMain) : ce qu'il a sauté sans l'entendre (la dernière réplique dit quoi
   *  faire) reste écrit et se dit maintenant, sans le faire attendre ; sauf si son toucher vaut réponse. */
  main(fait: boolean): void {
    const c = this.sautee
    this.elan = -Infinity
    this.sautee = null
    if (fait || !c || this.horloge - c.quand > 6) return
    const n = this.actes
    setTimeout(() => {
      if (n !== this.actes || this.ligne || this.enLibre) return
      this.rappelle = c
      this.montrerRappel()
      this.libre(this.dire(c.qui, c.texte, { consigne: true, bulle: c.bulle, redite: true }))
    }, 450)
  }
  private finirLigne(): void {
    const l = this.ligne
    if (!l) return
    if (l.consigne) this.rappelle = { qui: l.qui, texte: l.texte, bulle: l.bulle }
    l.coupee = true
    this.taire()
    l.tenir()
  }
  /** L'enfant a agi (src/passer.ts, signalerAgi) : la réplique dite pendant qu'il avait la main se tait, ce qui
   *  attendait derrière elle est oublié, et la consigne gardée à l'écran s'en va. */
  agi(): void {
    this.actes++
    this.elan = -Infinity
    this.sautee = null
    if (this.enLibre && this.ligne && !this.ligne.lireEnsemble) this.finirLigne()
    this.oublier()
  }
  private oublier(): void { this.rappelle = null; rappeler(null) }
  private montrerRappel(): void {
    const c = this.rappelle
    if (c && !this.ligne) rappeler(c.bulle[0], c.bulle[1], () => { if (!this.ligne) void this.dire(c.qui, c.texte, { consigne: true, bulle: c.bulle, redite: true }) })
  }

  /** Une réplique que l'enfant n'a pas à attendre : il a la main pendant qu'elle est dite (`p` : le `dire` de la page). */
  libre(p: Promise<unknown>): void {
    const fini = () => { if (this.enLibre === q) this.enLibre = null }
    const q: Promise<unknown> = p.then(fini, fini)
    this.enLibre = q
  }
  /** Attendre son tour derrière une réplique libre ; faux si l'enfant a agi entre-temps (elle n'a plus lieu d'être). À
   *  appeler par le `dire` de la page si `occupee`, avant de montrer sa bulle. */
  async place(): Promise<boolean> {
    const n = this.actes
    await this.enLibre
    return n === this.actes
  }
  get occupee(): boolean { return !!this.enLibre }

  /** Coupe la voix et vide la file (la réplique en cours est tenue tout de suite). */
  couper(): void {
    this.generation++
    this.elan = -Infinity
    this.sautee = null
    this.file = Promise.resolve()
    this.oublier()
    const l = this.ligne
    if (l) l.coupee = true
    this.taire()
    l?.tenir()
  }
  /** Le son s'arrête, ce qui l'attendait est tenu. */
  private taire(): void {
    if ('speechSynthesis' in window) speechSynthesis.cancel()
    if (this.son) { this.son.pause(); this.son = null }
    const a = this.attente
    this.attente = null
    this.parle = null
    this.ligne = null
    a?.tenir()
  }

  /** Une réplique, de son appel à sa fin (dite, ou coupée). */
  private async direLigne(qui: string, texte: string, lireEnsemble: boolean, consigne: boolean, bulle: string[], redite = false): Promise<void> {
    const debut = performance.now() / 1000
    // Une autre scène parle : la consigne coupée n'a plus cours (une réplique qui suit de près est la même scène).
    if (this.rappelle && !redite && (debut - this.tue > 1.5 || consigne)) this.oublier()
    const l: Ligne = { qui, texte, debut, consigne, lireEnsemble, coupee: false, tenir: () => {}, bulle }
    const coupee = new Promise<void>((ok) => (l.tenir = ok))
    this.ligne = l
    if (!redite) this.sautee = null       // une réplique entendue : ce qui avait été sauté avant n'est plus le dernier mot
    await Promise.race([this.direMaintenant(l), coupee])
    if (this.ligne === l) this.ligne = null
    this.tue = performance.now() / 1000
    // Après la suite immédiate, s'il y en a une : la consigne coupée se pose quand plus personne ne parle.
    if (this.rappelle) setTimeout(() => this.montrerRappel(), 400)
  }

  private async direMaintenant(l: Ligne): Promise<void> {
    const { qui, texte, lireEnsemble } = l
    const enr = !this.o.muet && !lireEnsemble && this.o.permis(texte, lireEnsemble) ? await enregistrement(qui, texte) : undefined
    if (l.coupee) return // coupée pendant le chargement
    if (enr && (await this.jouer(qui, texte, enr))) return
    if (l.coupee) return // coupée avant que le fichier parte
    return this.synthese(qui, texte, lireEnsemble)
  }

  /** Joue le fichier d'une réplique ; rend false (rien n'a été dit) s'il ne se joue pas : la synthèse prend le relais. */
  private jouer(qui: string, texte: string, enr: Son): Promise<boolean> {
    const parle: Parole = { qui, texte, debut: this.horloge, fin: null }
    const son = lecteur()
    son.onended = son.onerror = null
    son.src = enr.url
    son.volume = volumeDuParent()
    const h = enr.vitesse
    son.preservesPitch = h === 1
    son.defaultPlaybackRate = son.playbackRate = h
    return new Promise<boolean>((rendre) => {
      let parti = false, clos = false
      const fini = (ok: boolean) => {
        if (clos) return          // coupée : le lecteur, commun, est peut-être déjà à la réplique suivante
        clos = true
        if (this.son === son) this.son = null
        if (this.attente?.tenir === tenir) this.attente = null
        if (this.parle === parle) this.parle = null
        parle.fin = this.horloge
        rendre(ok)
      }
      const tenir = () => fini(parti)
      son.onended = () => fini(true)
      son.onerror = () => fini(parti)
      this.son = son
      // Secours si la fin ne vient pas : la durée du fichier, largement.
      this.attente = { fin: this.horloge + enr.duree / h * 1.5 + 2, tenir }
      if ('speechSynthesis' in window) speechSynthesis.cancel()
      son.play().then(() => {
        if (clos) return
        parti = true
        parle.debut = this.horloge
        this.parle = parle
        const t = suivreSon(son), dit = new BoucheTexte(pourHeros(texte), enr.duree)
        this.levres = { parle, a: () => (enr.bouche ? lireBouche(enr.bouche, t()) : dit.a(t())) }
      }).catch(() => fini(false))
    })
  }

  private synthese(qui: string, texte: string, lireEnsemble: boolean): Promise<void> {
    const estime = this.estimer(qui, texte, lireEnsemble)
    const parle: Parole = { qui, texte, debut: this.horloge, fin: null }
    this.parle = parle
    return new Promise<void>((tenir) => {
      const fini = () => {
        if (this.parle === parle) this.parle = null
        parle.fin = this.horloge
        if (this.attente?.tenir === fini) this.attente = null
        tenir()
      }
      const synthese = !this.o.muet && 'speechSynthesis' in window && this.o.permis(texte, lireEnsemble)
      // Sans voix : la durée estimée. Avec voix : la fin de la voix, ou le secours (largement au-delà de l'estimation).
      this.attente = { fin: this.horloge + (synthese ? estime * 1.8 + 2 : estime), tenir: fini }
      const levres = new BoucheTexte(pourHeros(texte), estime)
      // La voix du navigateur part avec un retard : la bouche l'attend (une seconde au plus, s'il ne le dit pas).
      let parti = synthese ? this.horloge + 1 : this.horloge
      this.levres = { parle, a: () => (this.horloge < parti ? 0 : levres.a(this.horloge - parti)) }
      if (!synthese) return
      const u = new SpeechSynthesisUtterance(pourHeros(texte))
      u.onstart = () => { parti = this.horloge }
      u.onboundary = (e) => { if (e.name === 'word') levres.mot(e.charIndex, this.horloge - parti) }
      u.lang = 'fr-FR'
      const v = this.o.reglages[qui] ?? { pitch: 1, rate: 1 }
      u.pitch = v.pitch * hauteur(qui) ** 2
      u.rate = v.rate * (lireEnsemble ? 0.75 : 1)
      u.volume = volumeDuParent()
      u.onend = u.onerror = () => { if (this.parle === parle || this.attente?.tenir === fini) fini() }
      speechSynthesis.cancel()
      speechSynthesis.speak(u)
    })
  }
}
