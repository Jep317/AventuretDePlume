// L'ambiance sonore et la musique, communes à toutes les pages d'un tableau (22/12, Jérémie : « des scènes avec des
// grands silences »). Trois sortes de sons, tous à côté de la page (sons/<nom>.mp3, fabriqués ou choisis à l'avance :
// outils/sons/, licences dans sons/LICENCES.md) :
//   - un FOND qui dure (la mer, le port) : une boucle sans couture, un fondu d'un lieu à l'autre ;
//   - des BRUITS : un geste vu à l'écran (le bateau touche le quai, un coup de vent), ou SEMÉS au hasard (une mouette) ;
//   - une MUSIQUE, seulement aux grands moments, jouée une fois.
// Tout passe SOUS les voix : dès qu'un personnage parle, le fond et la musique baissent ; pendant une lecture, la
// musique se tait et le fond devient très bas (`calme`). Les voix ont leur propre lecteur (src/voix.ts) : couper la
// musique et l'ambiance ne les touche jamais.
// Rien n'est jamais obligatoire : #muet, un son absent ou un navigateur qui refuse, et le tableau se joue sans.
// La page appelle `image(dt)` à chaque image : quand elle s'arrête, plus rien n'est semé. La pause (src/pause.ts) arrête
// et reprend d'elle-même le mélangeur ; ici, on veille seulement à ne pas le réveiller pendant qu'elle dure.
import { sortie } from './reglages-parent'

const CLE = 'plume-ambiance'
const VOLUME = { fond: 1, musique: 1 }
/** Ce qui reste du volume pendant qu'un personnage parle, et pendant une lecture. */
const SOUS_VOIX = { fond: 0.5, musique: 0.3 }
const EN_LECTURE = { fond: 0.25, musique: 0 }
/** Le recouvrement d'une boucle avec elle-même (s) : le mp3 ajoute un blanc aux bouts, une boucle simple s'entend. */
const COUTURE = 2.5

/** L'enfant (ou l'adulte) veut-il la musique et l'ambiance ? Gardé d'une fois à l'autre ; oui si rien n'est gardé. */
export function ambianceVoulue(): boolean {
  try { return localStorage.getItem(CLE) !== 'non' } catch { return true }
}
export function garderAmbiance(oui: boolean): void {
  try { localStorage.setItem(CLE, oui ? 'oui' : 'non') } catch { /* stockage refusé : le choix vaut pour cette page */ }
}

interface Fond { gain: GainNode; niveau: number; prochain: number; sources: Set<AudioBufferSourceNode> }
interface Semis { noms: string[]; chaque: [number, number]; volume: number; dans: number }

type AvecAmbiance = Window & { plumeAmbiance?: Ambiance }
/** L'ambiance de cette page, ou celle de la page du moteur qui l'a chargée dans un cadre (nuit, montagne). */
function ambianceIci(): Ambiance | null {
  try { return (window as AvecAmbiance).plumeAmbiance ?? (parent as AvecAmbiance).plumeAmbiance ?? null } catch { return null }
}
/** Pour un module ou une page de lieu qui ne tient pas l'ambiance : une musique, un bruit (rien s'il n'y en a pas). */
export const musiqueIci = (nom: string | null, volume?: number, fondu?: number): void => void ambianceIci()?.musique(nom, volume, fondu)
const bruitIci = (nom: string, o?: { volume?: number; cote?: number; vitesse?: number }): void => void ambianceIci()?.bruit(nom, o)
/** La page s'en va : le son s'éteint d'abord (sinon il se coupe net) ; `apres` au bout du fondu, tout de suite sans ambiance. */
export function eteindreIci(apres: () => void): void {
  const a = ambianceIci()
  if (!a) return apres()
  a.finir()
  setTimeout(apres, 350)
}
/** L'éclair vient d'être vu : le tonnerre roule un peu après, toujours au loin. `dedans` : à travers les murs. */
export function tonner(dedans = false): void {
  setTimeout(() => bruitIci(`tonnerre-${1 + Math.floor(Math.random() * 3)}`, { volume: (dedans ? 0.35 : 0.55) * (0.7 + Math.random() * 0.3), cote: Math.random() - 0.5 }), 700 + Math.random() * 1500)
}

export class Ambiance {
  private ctx: AudioContext | null = null
  private general!: GainNode
  private bus!: { fond: GainNode; musique: GainNode }
  private readonly tampons = new Map<string, Promise<AudioBuffer | null>>()
  private readonly fonds = new Map<string, Fond>()
  private semis: Semis[] = []
  private morceau: { nom: string; source: AudioBufferSourceNode; gain: GainNode } | null = null
  private demande = 0                 // la dernière musique demandée : une plus ancienne qui finit de se lire se tait
  private enCalme = false
  private voulue = ambianceVoulue()
  private vises = { fond: -1, musique: -1 }
  /** Ce qui a été joué, pour les robots. */
  readonly journal: string[] = []

  /** `parle` : un personnage parle-t-il ? */
  constructor(private readonly o: { muet: boolean; parle: () => boolean }) {
    ;(window as AvecAmbiance).plumeAmbiance = this
    if (o.muet || typeof AudioContext === 'undefined') return
    const ctx = (this.ctx = new AudioContext())
    this.general = new GainNode(ctx, { gain: this.voulue ? 1 : 0 })
    this.general.connect(sortie(ctx))
    this.bus = { fond: new GainNode(ctx), musique: new GainNode(ctx) }
    this.bus.fond.connect(this.general)
    this.bus.musique.connect(this.general)
    // Le son n'est permis qu'après un toucher : celui de la page qui enchaîne (`plumeSon`, appelé DANS le toucher,
    // l'iPhone l'exige), ou n'importe lequel ici.
    const reveiller = () => this.accorder()
    ;(window as unknown as { plumeSon?: () => void }).plumeSon = reveiller
    for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, reveiller, true)
    document.addEventListener('visibilitychange', reveiller)
    // Le bouton est dans la page qui enchaîne (jouer.ts) : elle montre le bouton si ce tableau a une ambiance.
    addEventListener('message', (e) => {
      const m = e.data as { ambiance?: unknown }
      if (e.source === parent && typeof m?.ambiance === 'boolean') this.vouloir(m.ambiance)
    })
    this.bouton(true)
  }

  /** Montre ou cache 🎵 dans la page qui enchaîne (un écran qui a besoin de la place : le plan de la nuit). */
  bouton(oui: boolean): void { if (this.ctx && parent !== window) parent.postMessage({ plume: true, ambiance: oui }, '*') }

  /** Lit des sons d'avance (sinon ils se lisent au premier emploi). */
  charger(noms: string[]): void { for (const n of noms) void this.tampon(n) }

  /** Le fond du lieu : ces boucles-là à ces niveaux, en fondu ; les autres s'éteignent. `{}` : plus de fond. */
  fond(niveaux: Record<string, number>, fondu = 2): void {
    this.journal.push(`fond ${Object.keys(niveaux).join('+') || 'aucun'}`)
    if (!this.ctx) return
    for (const [nom, f] of this.fonds) if (!(nom in niveaux)) this.eteindre(nom, f, fondu)
    for (const [nom, niveau] of Object.entries(niveaux)) {
      let f = this.fonds.get(nom)
      if (!f) {
        f = { gain: new GainNode(this.ctx, { gain: 0 }), niveau, prochain: 0, sources: new Set() }
        f.gain.connect(this.bus.fond)
        this.fonds.set(nom, f)
      }
      f.niveau = niveau
      this.glisser(f.gain.gain, niveau, fondu)
    }
  }

  /** Une musique, une fois ; null : celle qui joue s'éteint. */
  async musique(nom: string | null, volume = 0.6, fondu = 1.5): Promise<void> {
    const d = ++this.demande
    this.journal.push(`musique ${nom ?? 'aucune'}`)
    if (!this.ctx) return
    const avant = this.morceau
    if (avant) {
      this.morceau = null
      this.glisser(avant.gain.gain, 0, fondu)
      avant.source.stop(this.ctx.currentTime + fondu * 1.5)
    }
    const b = nom && (await this.tampon(nom))
    if (!b || d !== this.demande) return
    const gain = new GainNode(this.ctx, { gain: volume })
    const source = new AudioBufferSourceNode(this.ctx, { buffer: b })
    source.connect(gain).connect(this.bus.musique)
    const m = { nom, source, gain }
    source.onended = () => { gain.disconnect(); if (this.morceau === m) this.morceau = null }
    source.start()
    this.morceau = m
  }

  /** Un bruit, une fois. `cote` : -1 à gauche, 1 à droite. `vitesse` : plus grave sous 1, plus aigu au-dessus. */
  async bruit(nom: string, o: { volume?: number; cote?: number; vitesse?: number } = {}): Promise<void> {
    this.journal.push(`bruit ${nom}`)
    const b = await this.tampon(nom)
    // Un son demandé avant le premier toucher ou pendant la pause ne s'entasse pas : il est oublié.
    if (!b || !this.ctx || this.ctx.state !== 'running') return
    const source = new AudioBufferSourceNode(this.ctx, { buffer: b, playbackRate: o.vitesse ?? 1 })
    const gain = new GainNode(this.ctx, { gain: o.volume ?? 0.6 })
    const cote = new StereoPannerNode(this.ctx, { pan: o.cote ?? 0 })
    source.connect(gain).connect(cote).connect(this.bus.fond)
    source.onended = () => cote.disconnect()
    source.start()
  }

  /** Des bruits de temps en temps, au hasard (une mouette toutes les 8 à 20 s). Remplace ceux d'avant ; [] : plus rien. */
  semer(l: { noms: string[]; chaque: [number, number]; volume?: number; dans?: number }[]): void {
    this.semis = l.map((s) => ({ noms: s.noms, chaque: s.chaque, volume: s.volume ?? 0.4, dans: s.dans ?? this.hasard(...s.chaque) }))
  }

  /** L'enfant lit : plus de musique, plus rien de semé, un fond très bas. */
  calme(oui: boolean): void { this.enCalme = oui }

  /** À chaque image de la page. */
  image(dt: number): void {
    if (!this.enCalme && !this.o.parle()) for (const s of this.semis) {
      if ((s.dans -= dt) > 0) continue
      s.dans = this.hasard(...s.chaque)
      void this.bruit(s.noms[Math.floor(Math.random() * s.noms.length)], { volume: s.volume * this.hasard(0.6, 1), cote: this.hasard(-0.7, 0.7), vitesse: this.hasard(0.93, 1.06) })
    }
    const ctx = this.ctx
    if (!ctx) return
    for (const k of ['fond', 'musique'] as const) {
      const v = VOLUME[k] * (this.enCalme ? EN_LECTURE[k] : this.o.parle() ? SOUS_VOIX[k] : 1)
      if (v === this.vises[k]) continue
      // Vite sous la voix (elle ne doit pas être couverte), doucement après.
      this.glisser(this.bus[k].gain, v, v < this.vises[k] ? 0.4 : 1.8)
      this.vises[k] = v
    }
    if (ctx.state === 'running') for (const [nom, f] of this.fonds) void this.prolonger(nom, f)
  }

  /** Recommencer : tout s'arrête. */
  couper(): void {
    this.semis = []
    this.enCalme = false
    void this.musique(null, 0, 0.3)
    this.fond({}, 0.3)
  }

  /** Le tableau est fini : tout s'éteint en douceur avant que la page parte. */
  finir(): void { if (this.ctx) this.glisser(this.general.gain, 0, 0.3) }

  /** La musique et l'ambiance, ou les voix seules. */
  vouloir(oui: boolean): void {
    this.voulue = oui
    if (this.ctx) this.glisser(this.general.gain, oui ? 1 : 0, 0.4)
  }

  /** Pour les robots : ce qui sonne vraiment (sans morceau, le navigateur ne tient plus à jour le volume de la musique). */
  etat(): { contexte: string; fonds: string[]; musique: string | null; volumes: { fond: number; musique: number; general: number } | null; journal: string[] } {
    return {
      contexte: this.ctx?.state ?? 'aucun', fonds: [...this.fonds].filter(([, f]) => f.sources.size).map(([n]) => n), musique: this.morceau?.nom ?? null,
      volumes: this.ctx && { fond: this.bus.fond.gain.value, musique: this.morceau ? this.bus.musique.gain.value : 0, general: this.general.gain.value }, journal: [...this.journal],
    }
  }

  // ─── Dedans ────────────────────────────────────────────────────────────────
  private hasard(a: number, b: number): number { return a + Math.random() * (b - a) }

  /** Le contexte tourne si rien ne l'arrête (pause du jeu, page cachée). */
  private accorder(): void {
    if (!this.ctx) return
    const arret = document.hidden || !!(window as { plumePause?: { fige: boolean } }).plumePause?.fige
    if (arret && this.ctx.state === 'running') void this.ctx.suspend()
    else if (!arret && this.ctx.state !== 'running') void this.ctx.resume().catch(() => {})
  }

  private glisser(p: AudioParam, v: number, duree: number): void {
    const t = this.ctx!.currentTime
    p.cancelScheduledValues(t)
    p.setTargetAtTime(v, t, duree / 4)
  }

  private tampon(nom: string): Promise<AudioBuffer | null> {
    const ctx = this.ctx
    if (!ctx) return Promise.resolve(null)
    let t = this.tampons.get(nom)
    if (!t) {
      // Par fetch, jamais par une balise <audio> branchée au mélangeur : l'hébergeur renvoie les sons vers une autre
      // adresse, et une balise sans `crossOrigin` y sortirait muette (comme les images noires du 22/12).
      t = fetch(`sons/${nom}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then((a) => ctx.decodeAudioData(a)).catch(() => null)
      this.tampons.set(nom, t)
    }
    return t
  }

  private eteindre(nom: string, f: Fond, fondu: number): void {
    this.fonds.delete(nom)
    this.glisser(f.gain.gain, 0, fondu)
    for (const s of f.sources) s.stop(this.ctx!.currentTime + fondu * 1.5)
  }

  /** La boucle : une nouvelle lecture entre en fondu avant la fin de la précédente. */
  private async prolonger(nom: string, f: Fond): Promise<void> {
    const ctx = this.ctx!
    if (ctx.currentTime < f.prochain) return
    const avant = f.prochain
    f.prochain = Infinity                                   // une seule à la fois pendant la lecture du fichier
    const b = await this.tampon(nom)
    if (!b || this.fonds.get(nom) !== f) return             // son absent, ou lieu quitté entre-temps
    const t = ctx.currentTime, fin = t + b.duration
    const source = new AudioBufferSourceNode(ctx, { buffer: b })
    const g = new GainNode(ctx, { gain: 0 })
    // Deux fondus en racine : le volume reste égal au milieu du recouvrement.
    const monte = Float32Array.from({ length: 32 }, (_, i) => Math.sqrt(i / 31))
    if (avant) g.gain.setValueCurveAtTime(monte, t, COUTURE)
    else g.gain.setValueAtTime(1, t)
    g.gain.setValueCurveAtTime(monte.slice().reverse(), fin - COUTURE, COUTURE - 0.05)
    source.connect(g).connect(f.gain)
    source.onended = () => { f.sources.delete(source); g.disconnect() }
    source.start(t)
    f.sources.add(source)
    f.prochain = fin - COUTURE
  }
}
