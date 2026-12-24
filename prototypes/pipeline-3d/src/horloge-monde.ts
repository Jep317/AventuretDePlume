// Ce que la page de la gare (horloge-gare.ts) prête à ses tableaux, et ce qu'un fichier de tableaux lui rend : l'heure vraie
// (horloge-heure.ts, lot JH1), la roue et la tour (horloge-roue.ts, lot JH2). Chacun dit ce qu'il fait d'un pas « temps », d'un
// écrit à lire, d'un geste ; la page cherche dans les deux. Aucun ne juge une réponse.
import type { Object3D, Vector3 } from 'three'
import type { Brandir } from './brandir'
import type { Camera } from './camera'
import type { Trajet } from './envolee'
import type { MondeGare, MondeTour } from './gare-monde'
import type { Chose, LieuPilote } from './lieu-pilote'
import { aPied } from './marche'
import type { Personnage } from './personnage'
import type { Rendu } from './rendu'
import type { Objet, Tableau } from './tableau'
import { tourner, VIF, type Vivant } from './vie'

/** Un habitant que la page mène : il marche, il se tourne ; le reste du temps il vit (lieu-pilote.ts). */
export class Habitant {
  lacet = 0
  private trajet: { s: Trajet; t: number; fin: () => void } | null = null
  /** `sol` : la hauteur où il pose les pieds (l'escalier de la tour). */
  constructor(readonly b: Personnage, readonly vie: () => Vivant, private readonly sol: (x: number, z: number) => number = () => 0) { this.lacet = b.racine.rotation.y }
  poser(x: number, z: number, lacet: number): void { this.trajet?.fin(); this.trajet = null; this.b.racine.position.set(x, this.sol(x, z), z); this.b.racine.rotation.y = this.lacet = lacet }
  aller(points: [number, number][], lacet?: number): Promise<void> {
    this.trajet?.fin()
    const p0 = this.b.racine.position.clone().setY(0), pts = [p0, ...points.map(([x, z]) => p0.clone().set(x, 0, z))]
    return new Promise((fin) => (this.trajet = { s: aPied(pts, this.b, this.vie(), VIF), t: 0, fin: () => { if (lacet !== undefined) this.lacet = lacet; fin() } }))
  }
  vers(p: Vector3): void { const q = this.b.racine.position; this.lacet = Math.atan2(p.x - q.x, p.z - q.z) }
  image(dt: number): void {
    const r = this.b.racine, t = this.trajet
    if (t) {
      t.t += dt
      const a = t.s.a(t.t)
      r.position.copy(a.pos)
      r.position.y += this.sol(a.pos.x, a.pos.z)
      r.rotation.y = this.lacet = a.lacet
      if (a.fini) { this.trajet = null; t.fin() }
    } else r.rotation.y = tourner(r.rotation.y, this.lacet, dt)
  }
}

/** De petits mouvements menés à chaque image : `bouger(durée, k => …)`, k de 0 à 1 ; tenu à la fin. */
export class Mouvements {
  private l: { t: number; d: number; a(k: number): void; fin(): void }[] = []
  readonly bouger = (d: number, a: (k: number) => void) => new Promise<void>((fin) => this.l.push({ t: 0, d, a, fin }))
  image(dt: number): void {
    for (const a of this.l) { a.t += dt; a.a(Math.min(1, a.t / a.d)) }
    const finies = this.l.filter((a) => a.t >= a.d)
    this.l = this.l.filter((a) => a.t < a.d)
    for (const a of finies) a.fin()
  }
}
export const doux = (k: number) => k * k * (3 - 2 * k)

/** L'état du moteur, tel que horloge.ts le donne à `regler`. */
export interface EtatDuMoteur {
  lieu: string
  moment: string
  faits: Record<string, string | number | boolean>
  joues: Record<string, number>
  sacoche: string[]
  /** Les écrits que le décor porte, dans la version de l'enfant. */
  textes: Record<string, string>
}
export type Dire = (qui: string, texte: string, consigne?: boolean) => Promise<void>

export interface MondeHorloge {
  R: Rendu
  cam: Camera
  L: LieuPilote
  /** Un objet de la rue et de la gare, un objet de l'intérieur de la tour. */
  dehors(id: string): Objet
  dedans(id: string): Objet
  /** Le tableau de la place (pour src/montres.ts). */
  T: Tableau
  /** Celui de l'intérieur de la tour. */
  T_tour: Tableau
  gare: MondeGare
  tour: MondeTour
  hector: Habitant
  rosalie: Habitant
  margot: Personnage
  /** Hector lève la montre qu'il a dans la main. */
  brandir: Brandir
  /** Un objet seul (OBJETS_DE_LA_ROUE, horloge-roue.ts), hors du monde. */
  objet(nom: string): Object3D
  dire: Dire
  /** La manivelle du mécanisme (posée sur son axe). */
  manivelle: Objet
  /** Montrer un instant un autre décor que celui du lieu où l'on est (la tour vue du village, pendant qu'on est dedans). */
  montrerDecor(lieu: string): void
  /** De près, Plume est derrière la caméra : on la cache. */
  pres(oui: boolean): void
  /** La vue large du lieu où l'on est. */
  large(duree?: number): Promise<void>
  etat(): EtatDuMoteur | null
}

export interface Tableaux {
  /** Ce qui se touche, par lieu : le nom est celui de l'ancre du moment (ou d'une sortie). */
  choses?: Record<string, Record<string, Chose>>
  /** Les pas « temps » (et ce que montre une issue), d'après le début du texte. */
  temps?: Record<string, () => Promise<void>>
  /** Les écrits à lire de près, par défi. */
  lire?: Record<string, (texte: string) => Promise<void>>
  /** Les gestes, par ancre : rendent une issue, une valeur (« 09:00 »), ou l'élément d'un ordre. */
  gestes?: Record<string, (texte: string, essai: number) => Promise<string>>
  /** Plume est arrivée devant la chose touchée : le plan de ce qui suit. */
  touche?: Record<string, () => Promise<void>>
  /** Le moteur a changé : ce que le décor montre. `net` : sans animation (on arrive dans le lieu). */
  regler?(e: EtatDuMoteur, net: boolean): void
  /** Plume est arrivée à sa place dans le lieu. */
  arrive?(): Promise<void> | void
  image?(t: number, dt: number): void
  /** Après les corps (un objet dans les mains). */
  apres?(t: number, dt: number): void
  /** Pour le robot. */
  robot?: Record<string, unknown>
}
