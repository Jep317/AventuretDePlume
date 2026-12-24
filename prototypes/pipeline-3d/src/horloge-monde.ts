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
  constructor(readonly b: Personnage, readonly vie: () => Vivant) { this.lacet = b.racine.rotation.y }
  poser(x: number, z: number, lacet: number): void { this.trajet?.fin(); this.trajet = null; this.b.racine.position.set(x, 0, z); this.b.racine.rotation.y = this.lacet = lacet }
  aller(points: [number, number][], lacet?: number): Promise<void> {
    this.trajet?.fin()
    const p0 = this.b.racine.position.clone(), pts = [p0, ...points.map(([x, z]) => p0.clone().set(x, 0, z))]
    return new Promise((fin) => (this.trajet = { s: aPied(pts, this.b, this.vie(), VIF), t: 0, fin: () => { if (lacet !== undefined) this.lacet = lacet; fin() } }))
  }
  vers(p: Vector3): void { const q = this.b.racine.position; this.lacet = Math.atan2(p.x - q.x, p.z - q.z) }
  image(dt: number): void {
    const r = this.b.racine, t = this.trajet
    if (t) {
      t.t += dt
      const a = t.s.a(t.t)
      r.position.copy(a.pos)
      r.rotation.y = this.lacet = a.lacet
      if (a.fini) { this.trajet = null; t.fin() }
    } else r.rotation.y = tourner(r.rotation.y, this.lacet, dt)
  }
}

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
  gare: MondeGare
  tour: MondeTour
  hector: Habitant
  rosalie: Habitant
  /** Hector lève la montre qu'il a dans la main. */
  brandir: Brandir
  /** Un objet seul (OBJETS_DE_LA_ROUE, horloge-roue.ts), hors du monde. */
  objet(nom: string): Object3D
  dire: Dire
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
  image?(t: number, dt: number): void
  /** Après les corps (un objet dans les mains). */
  apres?(t: number, dt: number): void
  /** Pour le robot. */
  robot?: Record<string, unknown>
}
