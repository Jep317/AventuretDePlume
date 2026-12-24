// Geste commun « attendre » (lot MG du chapitre « Là-haut », 22/12). Premier usage : le banc de la halte de la rive
// est (rive-est.ts, lot JR : attendre le soir d'un toucher) ; deuxième : le banc de l'observatoire (attendre le soir
// pour réveiller le professeur Anatole). Sorti au deuxième usage, comme le veut le carnet.
//   - `Crepuscule` : le ciel d'un lieu en plein air passe du jour au soir (fond, brume, lumières) ; la page le crée
//     APRÈS avoir posé son ciel (on prend ce qu'il y a comme « jour »), puis appelle image(dt) à chaque image.
//     `quand(u)` : ce que le lieu change avec le soir (une fenêtre qui s'allume, un dôme qui s'ouvre) ; u va de 0 à 1.
//     Au-delà du soir (u de 1 à 2) vient la nuit claire ; les étoiles et les constellations trouvées avec Anatole
//     (src/constellations.ts) s'allument d'elles-mêmes.
//   - `attendreAuBanc` : Plume va au banc, s'assoit, le ciel tourne au soir, elle se relève. Le « où » (aller au
//     banc, la hauteur de l'assise) est à la page ; le « quand » (l'heure du jeu) est au moteur : rien ici ne connaît
//     l'histoire.
// Rien ne désigne : le banc n'est éclairé que comme tout ce qui se touche (survol léger, à la page).
import { Color, Fog, type DirectionalLight, type HemisphereLight } from 'three'
import { CielEtoile } from './constellations'
import type { Personnage } from './personnage'
import type { Rendu } from './rendu'

export interface OptionsCrepuscule {
  /** La couleur du ciel et de la brume au soir (défaut : le soir de la halte). */
  soir?: string
  /** La couleur de la nuit claire (u = 2), pour un lieu où l'on regarde les étoiles. */
  nuit?: string
  /** L'azimut (radians, atan2(x, z)) du plus beau pan de ciel : les constellations s'y rangent (défaut : celui de la vue au soir). */
  cap?: number
  /** De combien les lumières baissent au soir (0,4 : il reste 60 %). */
  baisse?: number
  /** Le brouillard à 1 : d'où il commence et où l'on ne voit plus rien (m ; défaut : 4 et 26). */
  brouillard?: [number, number]
  /** Ce qui change avec le soir dans le lieu (u : 0 le jour, 1 le soir ; reste à 1 la nuit). */
  quand?: (u: number) => void
}

export class Crepuscule {
  /** Où en est le ciel : 0 le jour, 1 le soir, 2 la nuit claire. */
  u = 0
  /** Les étoiles, et les constellations trouvées avec Anatole : pâles au soir, vives la nuit. */
  readonly etoiles: CielEtoile
  /** Le ciel encore vide (la fête : personne ne voit d'étoile avant la première). */
  sansEtoiles = false
  private vise = 0
  private vitesse = 1 / 3
  private fins: (() => void)[] = []
  private readonly jour: Color
  private readonly soir: Color
  private readonly nuit: Color
  /** Le brouillard : 0 (aucun) à 1 (on ne voit plus qu'autour de soi, `brouillard`). Il se mêle au ciel de l'heure. */
  brume = 0
  private brumeVisee = 0
  private brumeVitesse = 1
  private readonly clair: { pres: number; loin: number } | null
  private readonly lumieres: { l: DirectionalLight | HemisphereLight; i: number }[] = []

  constructor(readonly R: Rendu, readonly o: OptionsCrepuscule = {}) {
    this.jour = (R.monde.background as Color)?.isColor ? (R.monde.background as Color).clone() : new Color('#CFE7F3')
    this.soir = new Color(o.soir ?? '#D99A7E')
    this.nuit = new Color(o.nuit ?? '#232F63')
    this.etoiles = new CielEtoile(R.monde, R.camera, { cap: o.cap })
    const f = R.monde.fog as Fog | null
    this.clair = f?.isFog ? { pres: Math.max(1, f.near), loin: f.far } : null
    R.monde.traverse((x) => { const l = x as DirectionalLight; if (l.isLight) this.lumieres.push({ l, i: l.intensity }) })
  }

  /** Met le ciel à u tout de suite (une capture, un retour en arrière). */
  mettre(u: number): void {
    this.u = this.vise = Math.max(0, Math.min(2, u))
    for (const f of this.fins.splice(0)) f()
    this.peindre()
  }

  /** Fait tourner le ciel vers u en `duree` secondes (pour un tour entier) ; la promesse tient quand il y est. */
  vers(u: number, duree = 3): Promise<void> {
    this.vise = Math.max(0, Math.min(2, u))
    this.vitesse = 1 / Math.max(duree, 1e-3)
    if (this.vise === this.u) return Promise.resolve()
    return new Promise((r) => this.fins.push(r))
  }

  /** Le brouillard tombe ou se lève vers k en `duree` secondes (0 : tout de suite). Il faut une brume (Fog) dans la page. */
  brouiller(k: number, duree = 0): void {
    this.brumeVisee = Math.max(0, Math.min(1, k))
    if (duree <= 0) { this.brume = this.brumeVisee; this.peindre() } else this.brumeVitesse = 1 / duree
  }

  image(dt: number): void {
    this.etoiles.image(dt, (this.u <= 1 ? 0.6 * Math.max(0, this.u * 2 - 1) : 0.6 + 0.4 * (this.u - 1)) * (1 - this.brume) * (this.sansEtoiles ? 0 : 1))
    if (this.brume !== this.brumeVisee) {
      this.brume += Math.sign(this.brumeVisee - this.brume) * Math.min(Math.abs(this.brumeVisee - this.brume), dt * this.brumeVitesse)
      this.peindre()
    }
    if (this.u === this.vise) return
    this.u += Math.sign(this.vise - this.u) * Math.min(Math.abs(this.vise - this.u), dt * this.vitesse)
    this.peindre()
    if (this.u === this.vise) for (const f of this.fins.splice(0)) f()
  }

  private peindre(): void {
    const soir = Math.min(1, this.u), nuit = Math.max(0, this.u - 1)
    const c = this.jour.clone().lerp(this.soir, soir).lerp(this.nuit, nuit)
    if (this.brume) c.lerp(new Color('#DDE5E8').multiplyScalar(1 - 0.35 * soir - 0.4 * nuit), 0.85 * this.brume)
    this.R.monde.background = c
    const f = this.R.monde.fog as Fog | null
    if (f) f.color.copy(c)
    // (de loin en près par rapports égaux : le brouillard se sent dès le début)
    if (f && this.clair) { const [p, l] = this.o.brouillard ?? [4, 26]; f.near = this.clair.pres * (p / this.clair.pres) ** this.brume; f.far = this.clair.loin * (l / this.clair.loin) ** this.brume }
    const b = this.o.baisse ?? 0.4
    for (const { l, i } of this.lumieres) l.intensity = i * (1 - b * soir) * (1 - 0.35 * nuit)
    this.o.quand?.(soir)
  }
}

export interface OptionsBanc {
  plume: Personnage
  ciel: Crepuscule
  /** Amène Plume devant le banc, dos à l'assise (la page sait où il est et par où passer). */
  aller: () => Promise<void>
  /** La hauteur de l'assise au-dessus du sol où Plume se tient (place_banc : 0,316). */
  assise: number
  /** Attendre s secondes au temps de la page. */
  pause: (s: number) => Promise<void>
  /** Combien de temps le ciel met à tourner (s). */
  duree?: number
  /** Jusqu'où (1 : le soir). */
  jusqua?: number
}

/** Plume va au banc, s'assoit, le ciel tourne, elle se relève. */
export async function attendreAuBanc(o: OptionsBanc): Promise<void> {
  await o.aller()
  o.plume.asseoir({ hauteur: o.assise, dos: 0.1 })
  await o.pause(0.6)
  await o.ciel.vers(o.jusqua ?? 1, o.duree ?? 3.2)
  await o.pause(0.5)
  o.plume.asseoir(null)
}
