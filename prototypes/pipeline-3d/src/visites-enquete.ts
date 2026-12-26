// Les visites de l'enquête (chapitre « Qui écrit en violet ? », lot JE2) : Rosalie, sa tarte et son carnet ; le Capitaine et
// la page des gardiens. Le moteur dit chaque pas (src/adventure/histoire/mystere.ts) ; ici, ce que l'image en montre.
//   - Lire : la page vient en grand, et l'enfant touche un mot SUR la page (src/toucher-mot.ts). Tous les mots se touchent
//     pareil ; un mot que la question ne regarde pas fait seulement redire la question.
//   - Comparer : le carnet et la lettre violette passent sur la même feuille (src/feuille.ts, src/comparer.ts), posés sur la
//     table de Rosalie.
// La page hôte (src/tournee.ts, `#enquete`) prête la voix, la caméra et la partie.
import { CylinderGeometry, Group, Mesh, MeshStandardMaterial, Vector3, type Object3D, type PerspectiveCamera, type Raycaster, type Texture } from 'three'
import { COMPARER, DEFIS_MYSTERE } from '../../../src/adventure/histoire/mystere'
import { DEFIS_MONTAGNE } from '../../../src/adventure/histoire/montagne'
import type { Attente } from '../../../src/adventure/noyau/actions'
import type { Version } from '../../../src/adventure/noyau/textes'
import type { Defi, Pas } from '../../../src/adventure/noyau/types'
import type { AlbumDuCapitaine } from './album-du-capitaine'
import { MARGE_PAGE } from './album-du-capitaine'
import type { Camera, Vue } from './camera'
import { bordsDePage, Comparer, type Rectangle } from './comparer'
import { mainVers } from './deux-mains'
import { ecritAComparer } from './feuille'
import { ecrire, vueDePres, type Style } from './lire'
import { donnerLaMain, signalerAgi } from './passer'
import type { Personnage } from './personnage'
import { DELAIS, relancer } from './relance'
import type { Objet } from './tableau'
import { motSous, nu, souligner, type MotEcrit } from './toucher-mot'
import './visites-enquete.css'

type Geste = Extract<Pas, { t: 'geste' }>
/** Les moments que ce fichier sait montrer, et ce qui se touche dans l'image pour les commencer. */
export const VISITES: Record<string, string[]> = {
  'chez-rosalie': ['carnet', 'tarte', 'table-rosalie', 'perso:rosalie'],
  'comparer.rosalie': ['carnet', 'perso:rosalie'],
  'la-page-des-gardiens': ['album.ferme', 'perso:capitaine'],
}

/** Ce que la page prête, le temps d'une visite. */
export interface Hote {
  cam: Camera
  version: Version
  attente(): Attente | null
  /** Le pas est fait (avec l'issue d'un geste). */
  avancer(issue?: string): void
  dire(qui: string, texte: string, consigne?: boolean): Promise<void>
  /** Une réplique pendant que l'enfant a la main. */
  libre(p: Promise<void>): void
  taire(): void
  parle(): boolean
  /** Lire tout haut avec l'enfant (il l'a demandé). */
  lireEnsemble(texte: string): void
  attendre(s: number): Promise<void>
  /** Plume rejoint ce point du sol, tournée vers l'autre. */
  venir(ou: [number, number], vers: [number, number]): Promise<void>
  gens(id: string): { b: Personnage; vie: { jouer(nom: string, poids?: number): Promise<void> } } | undefined
  plume: Personnage
}

/** Le carnet est couché : vu de biais, le bas de la page s'élargit ; il lui faut plus de marge qu'à l'album. */
const MARGE_CARNET = 1.25
const PETIT: Style = { matiere: 'papier', ecriture: 'attachee', haut: 0.0075 }
const VIOLETTE: Style = { matiere: 'papier', ecriture: 'imprimerie', haut: 0.016 }
const defi = (id: string): Defi => DEFIS_MYSTERE.find((d) => d.id === id)!
const texteDe = (d: Defi, v: Version): string => (d.versions[v] ?? d.versions.P1)!.texte!
/** Quelle issue du geste vaut un mot touché ; null : un mot que la question ne regarde pas. */
function issueDuMot(d: Defi, mot: string): string | null {
  const k = (d.mots ?? []).findIndex((m) => nu(m) === nu(mot))
  return k < 0 || d.attendu.type !== 'un' ? null : d.attendu.parmi[k]
}

/** Où l'on se tient chez Rosalie : la table (scene/visites.decor.json), l'image qui les montre, Plume devant. */
export const VUE_ROSALIE: Vue = [2.0, 1.5, 3.2, 0.12, 0.72, 1.0]
export const PLUME_ROSALIE: [number, number] = [-0.62, 1.95]
/** Au bout du quai : à côté du banc, sans cacher l'album. */
const PLUME_CAPITAINE: [number, number] = [-4.45, 0.3], BANC: [number, number] = [-5.65, -0.4]

export class Visites {
  private carnet: Objet | null = null
  private lettre: Objet | null = null
  private table: Objet | null = null
  private part: Group | null = null
  private ecrit: Mesh | null = null
  private C: Comparer | null = null
  private pattes = 0
  private pattesVisees = 0
  private rosalie: Personnage | null = null
  /** La page qu'on lit, et qui attend un mot. */
  private lit: { page: Mesh; mot: ((m: MotEcrit) => void) | null } | null = null
  private compare = false
  private proche: number | null = null
  private readonly ensemble: HTMLButtonElement

  constructor(private readonly cam: Camera) {
    const b = (this.ensemble = document.createElement('button'))
    b.type = 'button'
    b.id = 'lire-la-page'
    b.textContent = 'Lire avec Plume'
    b.hidden = true
    document.body.append(b)
  }

  /** La table de Rosalie : sa commande écrite sur le carnet, ses pattes pleines de mûres. */
  installerRosalie(meubles: Map<string, Objet>, rosalie: Personnage, pattesViolettes: Texture, version: Version): void {
    this.carnet = meubles.get('carnet')!
    this.table = meubles.get('table-rosalie')!
    this.lettre = meubles.get('lettre-violette')!
    this.lettre.racine.visible = false
    this.rosalie = rosalie
    this.ecrit = ecrire(this.cam.R.renderer, this.carnet, 'texte', texteDe(defi('carnet-de-rosalie'), version), { matiere: 'papier', ecriture: 'attachee' }, 9)
    rosalie.racine.traverse((o) => {
      const m = (o as Mesh).material as MeshStandardMaterial | undefined
      if (m?.map) { m.map = pattesViolettes; m.needsUpdate = true }
    })
  }

  /** Une part coupée, posée devant Plume : la même croûte et le même glaçage que la tarte. */
  private couperUnePart(): void {
    if (this.part || !this.table) return
    const g = (this.part = new Group()), a = 0.75
    const tranche = (r: number, h: number, y: number, couleur: string) => {
      const m = new Mesh(new CylinderGeometry(r, r, h, 12, 1, false, 0, a), new MeshStandardMaterial({ color: couleur, roughness: 0.8 }))
      m.position.y = y
      m.castShadow = true
      g.add(m)
    }
    tranche(0.15, 0.03, 0.015, '#D9A35B')
    tranche(0.135, 0.022, 0.04, '#5B2E86')
    g.position.set(0, 0.341, 0.13)
    g.scale.setScalar(1 / this.table.racine.scale.x)
    g.rotation.y = 2.4
    this.table.racine.add(g)
  }

  /** Joue le moment commencé, jusqu'au bout. */
  async jouer(h: Hote, album: AlbumDuCapitaine | null): Promise<void> {
    try {
      if (h.attente()?.moment.id === 'la-page-des-gardiens') await Promise.all([this.voirLeCapitaine(h), h.venir(PLUME_CAPITAINE, BANC)])
      for (let w = h.attente(); w; w = h.attente()) {
        const p = w.pas, suite = w.moment.pas[w.rang + 1]
        if (p.t === 'dit') {
          // La consigne d'une page se dit la page devant les yeux ; l'enfant a la main tout de suite.
          if (suite?.t === 'defi') await this.ouvrirLaPage(h, suite.defi, album)
          const dite = h.dire(p.qui, p.texte, !!p.consigne)
          if (p.consigne && (suite?.t === 'defi' || suite?.t === 'geste')) h.libre(dite)
          else await dite
        } else if (p.t === 'temps') await this.montrer(h, w.moment.id, album)
        else if (p.t === 'geste') {
          if (w.moment.id.startsWith('comparer.')) await this.comparer(h, p)
          else await this.toucherLeBonMot(h, p, w.moment.id, album)
          continue                                   // le geste a déjà fait avancer le moteur
        }
        h.avancer()
      }
      if (this.compare) await this.ranger()
      album?.ouvrir(false)
    } finally {
      this.fermer()
    }
  }
  private fermer(): void {
    this.lit = null
    if (this.proche !== null) this.cam.R.orbit.minDistance = this.proche
    this.proche = null
    this.ensemble.hidden = true
    this.pattesVisees = 0
    document.body.classList.remove('lit-une-page')
  }

  /** Un « temps » du moteur : ce que l'image montre. */
  private async montrer(h: Hote, moment: string, album: AlbumDuCapitaine | null): Promise<void> {
    if (moment === 'chez-rosalie') {
      void h.cam.aller(VUE_ROSALIE, 1.4)
      const t = this.table!.racine.position
      await h.venir(PLUME_ROSALIE, [t.x, t.z - 0.6])
      this.pattesVisees = 1                          // elle les montre, toutes violettes
      void h.gens('rosalie')?.vie.jouer('joie', 0.5)
      await h.attendre(0.9)
    } else if (moment === 'comparer.rosalie') await this.poserLesDeux(h)
    else if (moment === 'la-page-des-gardiens') {
      album?.ouvrir(true)
      await h.attendre(0.8)
    }
  }

  // ─── Lire une page, toucher un mot ───
  private async ouvrirLaPage(h: Hote, id: string, album: AlbumDuCapitaine | null): Promise<void> {
    const chezLui = id === 'page-des-gardiens', o = chezLui ? album!.livre : this.carnet!, texte = texteDe(defi(id), h.version)
    if (chezLui) album!.ecrire(texte)
    this.pattesVisees = 0
    document.body.classList.add('lit-une-page')
    this.proche ??= h.cam.R.orbit.minDistance
    h.cam.R.orbit.minDistance = 0.1                  // un petit carnet : on s'en approche plus que d'une personne
    await h.cam.aller(vueDePres(o, 'texte', h.cam.R.camera as PerspectiveCamera, chezLui ? MARGE_PAGE : MARGE_CARNET), 1.4, { brute: true })
    this.lit = { page: chezLui ? album!.page! : this.ecrit!, mot: null }
    this.ensemble.onclick = () => { signalerAgi(); h.lireEnsemble(texte) }
    this.ensemble.hidden = false
  }
  private async toucherLeBonMot(h: Hote, g: Geste, moment: string, album: AlbumDuCapitaine | null): Promise<void> {
    const w = h.attente()!, consigne = w.moment.pas.slice(0, w.rang).filter((p) => p.t === 'dit').at(-1)!, d = defi(g.defi!)
    const redire = () => h.dire(consigne.qui, consigne.texte, true)
    for (;;) {
      const attente = new Promise<MotEcrit>((r) => (this.lit!.mot = r))
      donnerLaMain()
      relancer(attente, DELAIS.map((apres) => ({ apres, dire: redire })), () => h.parle())
      const m = await attente
      h.taire()
      const effacer = souligner(this.lit!.page, m), id = issueDuMot(d, m.mot)
      if (!id) {
        h.libre(redire())
        void h.attendre(1.2).then(effacer)
        continue
      }
      const issue = g.issues.find((x) => x.id === id)!
      h.avancer(id)
      if (issue.aide) {
        if (issue.dit) h.libre(h.dire(issue.dit.qui, issue.dit.texte, true))
        void h.attendre(1.8).then(effacer)
        continue
      }
      await h.attendre(0.7)                          // le mot souligné se voit
      effacer()
      this.fermer()
      if (moment === 'chez-rosalie') {
        await h.cam.aller(VUE_ROSALIE, 1.2)
        this.couperUnePart()
        void h.gens('rosalie')?.vie.jouer('joie')
      } else {
        await this.voirLeCapitaine(h)
        void h.gens('capitaine')?.vie.jouer('oui')
        album?.ouvrir(true)
      }
      return
    }
  }
  /** L'image de près du Capitaine et de Plume ; donnée par la page, qui la connaît déjà (jeu 17). */
  voirLeCapitaine: (h: Hote) => Promise<void> = async () => {}

  // ─── Comparer ───
  /** Deux places au-dessus de la table (et de la tarte), relevées vers celui qui regarde. */
  private places(): [Rectangle, Rectangle] {
    const t = this.table!.racine
    t.updateWorldMatrix(true, false)
    const dir = (v: Vector3) => v.transformDirection(t.matrixWorld)
    const place = (x: number): Rectangle => ({ centre: new Vector3(x, 0.53, 0.05).applyMatrix4(t.matrixWorld), normale: dir(new Vector3(0, 0.8, 0.6)), haut: dir(new Vector3(0, 0.6, -0.8)), largeur: 0.34, hauteur: 0.283 })
    return [place(-0.125), place(0.125)]
  }
  private async poserLesDeux(h: Hote): Promise<void> {
    // Deux feuilles côte à côte : le début des textes longs suffit pour comparer les écritures, et reste assez grand.
    const v = h.version === 'P5' ? 'P3' : h.version, R = this.cam.R.renderer, violette = DEFIS_MONTAGNE.find((d) => d.id === 'lettre-violette-2')!
    void h.cam.aller(VUE_ROSALIE, 1.2)
    const t = this.table!.racine.position
    await h.venir(PLUME_ROSALIE, [t.x, t.z - 0.6])
    this.C ??= new Comparer(this.cam, this.places(), bordsDePage, 0.8, 0)
    this.compare = true
    if (this.part) this.part.visible = false          // rien de violet à côté des feuilles
    await this.C.poser(ecritAComparer(R, this.carnet!, 'texte', texteDe(defi('carnet-de-rosalie'), v).replace(/([.!]) /g, '$1\n'), PETIT))
    // La lettre violette sort de la sacoche de Plume.
    const l = this.lettre!.racine
    l.position.copy(l.parent!.worldToLocal(h.plume.versMonde(h.plume.position('chest'))))
    l.visible = true
    await this.C.poser(ecritAComparer(R, this.lettre!, 'texte', texteDe(violette, v), VIOLETTE))
  }
  private async comparer(h: Hote, g: Geste): Promise<void> {
    const encore = () => h.dire('plume', COMPARER.relance, true)
    const r = await this.C!.demander({
      boutons: [{ id: 'la-meme', texte: COMPARER.boutons['la-meme'] }, { id: 'pas-la-meme', texte: COMPARER.boutons['pas-la-meme'] }],
      juger: (id) => { h.taire(); h.avancer(id); return !g.issues.find((x) => x.id === id)!.aide },
      aides: COMPARER.aides.map((texte) => async () => { h.libre(h.dire('plume', texte, true)) }),
      relances: DELAIS.map((apres) => ({ apres, dire: encore })),
      occupe: () => h.parle(),
    })
    const dit = g.issues.find((x) => x.id === r?.id)?.dit
    if (dit) await h.dire(dit.qui, dit.texte)
  }
  private async ranger(): Promise<void> {
    this.compare = false
    await this.C!.ranger(VUE_ROSALIE)
    this.lettre!.racine.visible = false
    if (this.part) this.part.visible = true
  }
  /** La page recommence, ou l'on quitte le lieu : tout revient. */
  async abandonner(): Promise<void> { this.fermer(); if (this.compare) await this.ranger() }

  // ─── Le doigt, l'image ───
  /** Le doigt est à la visite (vrai) : un mot de la page, ou la loupe. */
  toucher(rayon: Raycaster): boolean {
    if (this.compare) { this.C!.toucher(rayon); return true }
    if (!this.lit) return false
    const m = motSous(rayon, this.lit.page), f = this.lit.mot
    if (m && f) { this.lit.mot = null; f(m) }
    return true
  }
  get occupe(): boolean { return !!this.lit || this.compare }
  /** Avant la caméra. */
  avant(dt: number): void { this.C?.image(dt) }
  /** Après les personnages : Rosalie tient ses pattes devant elle, paumes vers nous. */
  apres(dt: number): void {
    this.pattes += Math.sign(this.pattesVisees - this.pattes) * Math.min(Math.abs(this.pattesVisees - this.pattes), dt / 0.6)
    const b = this.rosalie
    if (!b || this.pattes < 0.01) return
    const r = b.racine as Object3D, ici = (x: number, y: number, z: number) => r.localToWorld(new Vector3(x, y, z)), dir = (x: number, y: number, z: number) => new Vector3(x, y, z).transformDirection(r.matrixWorld)
    for (const [c, s] of [['L', 1], ['R', -1]] as const) mainVers(b, c, ici(s * 0.2, 0.84, 0.27), dir(0, 0.1, 1), dir(s * 0.3, 1, 0), this.pattes)
  }
  /** Pour les robots : ce qu'on lit, où toucher chaque mot, la comparaison. */
  etat(canvas: HTMLCanvasElement) {
    const l = this.lit, r = canvas.getBoundingClientRect(), c = this.cam.R.camera
    const mots = l ? (l.page.userData.mots as MotEcrit[]).map((m) => { const p = l.page.localToWorld(new Vector3(m.x, m.y, 0)).project(c); return { mot: m.mot, x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height } }) : []
    return { lit: !!l?.mot, pattes: this.pattes, mots, compare: this.compare ? this.C!.etat() : null }
  }
}
