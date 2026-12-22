// Geste commun « attendre » (lot MG du chapitre « Là-haut », 22/12). Premier usage : le banc de la halte de la rive
// est (rive-est.ts, lot JR : attendre le soir d'un toucher) ; deuxième : le banc de l'observatoire (attendre le soir
// pour réveiller le professeur Anatole). Sorti au deuxième usage, comme le veut le carnet.
//   - `Crepuscule` : le ciel d'un lieu en plein air passe du jour au soir (fond, brume, lumières) ; la page le crée
//     APRÈS avoir posé son ciel (on prend ce qu'il y a comme « jour »), puis appelle image(dt) à chaque image.
//     `quand(u)` : ce que le lieu change avec le soir (une fenêtre qui s'allume, un dôme qui s'ouvre) ; u va de 0 à 1.
//   - `attendreAuBanc` : Plume va au banc, s'assoit, le ciel tourne au soir, elle se relève. Le « où » (aller au
//     banc, la hauteur de l'assise) est à la page ; le « quand » (l'heure du jeu) est au moteur : rien ici ne connaît
//     l'histoire.
// Rien ne désigne : le banc n'est éclairé que comme tout ce qui se touche (survol léger, à la page).
import { Color, Fog, type DirectionalLight, type HemisphereLight } from 'three'
import type { Personnage } from './personnage'
import type { Rendu } from './rendu'

export interface OptionsCrepuscule {
  /** La couleur du ciel et de la brume au soir (défaut : le soir de la halte). */
  soir?: string
  /** De combien les lumières baissent au soir (0,4 : il reste 60 %). */
  baisse?: number
  /** Ce qui change avec le soir dans le lieu (u : 0 le jour, 1 le soir). */
  quand?: (u: number) => void
}

export class Crepuscule {
  /** Où en est le ciel : 0 le jour, 1 le soir. */
  u = 0
  private vise = 0
  private vitesse = 1 / 3
  private fins: (() => void)[] = []
  private readonly jour: Color
  private readonly soir: Color
  private readonly lumieres: { l: DirectionalLight | HemisphereLight; i: number }[] = []

  constructor(readonly R: Rendu, readonly o: OptionsCrepuscule = {}) {
    this.jour = (R.monde.background as Color)?.isColor ? (R.monde.background as Color).clone() : new Color('#CFE7F3')
    this.soir = new Color(o.soir ?? '#D99A7E')
    R.monde.traverse((x) => { const l = x as DirectionalLight; if (l.isLight) this.lumieres.push({ l, i: l.intensity }) })
  }

  /** Met le ciel à u tout de suite (une capture, un retour en arrière). */
  mettre(u: number): void {
    this.u = this.vise = Math.max(0, Math.min(1, u))
    for (const f of this.fins.splice(0)) f()
    this.peindre()
  }

  /** Fait tourner le ciel vers u en `duree` secondes (pour un tour entier) ; la promesse tient quand il y est. */
  vers(u: number, duree = 3): Promise<void> {
    this.vise = Math.max(0, Math.min(1, u))
    this.vitesse = 1 / Math.max(duree, 1e-3)
    if (this.vise === this.u) return Promise.resolve()
    return new Promise((r) => this.fins.push(r))
  }

  image(dt: number): void {
    if (this.u === this.vise) return
    this.u += Math.sign(this.vise - this.u) * Math.min(Math.abs(this.vise - this.u), dt * this.vitesse)
    this.peindre()
    if (this.u === this.vise) for (const f of this.fins.splice(0)) f()
  }

  private peindre(): void {
    const c = this.jour.clone().lerp(this.soir, this.u)
    this.R.monde.background = c
    if (this.R.monde.fog) (this.R.monde.fog as Fog).color.copy(c)
    const b = this.o.baisse ?? 0.4
    for (const { l, i } of this.lumieres) l.intensity = i * (1 - b * this.u)
    this.o.quand?.(this.u)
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
