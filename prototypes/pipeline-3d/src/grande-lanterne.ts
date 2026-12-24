// La Grande Lanterne au sommet de la montagne du Grand Sapin, vue de loin (halte de la rive est, lot RE ; observatoire,
// lot MO) : son cristal est fendu, elle brille mal. Une lueur faible et irrégulière posée sur le cristal
// (accroche « cristal » de halte_lanterne) : elle baisse, hoquette, reprend, jamais franche. Sortie de halte-monde.ts
// au deuxième usage (forêt des Murmures et observatoire, 22/12, réunis au lot JLM). `force` : plus forte le soir (le ciel est plus sombre).
import { AdditiveBlending, CanvasTexture, type Color, NormalBlending, Sprite, SpriteMaterial, Vector3 } from 'three'
import { lanterneRallumee } from './lanterne-rallumee'
import type { Objet } from './tableau'

/** Une lueur ronde (dégradé) d'une couleur. */
export function lueur(couleur: string): Sprite {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const d = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  d.addColorStop(0, couleur); d.addColorStop(0.35, couleur + '88'); d.addColorStop(1, couleur + '00')
  g.fillStyle = d
  g.fillRect(0, 0, 128, 128)
  return new Sprite(new SpriteMaterial({ map: new CanvasTexture(c), blending: AdditiveBlending, depthWrite: false, transparent: true }))
}

export class HaloLanterne {
  /** La Lanterne rallumée (la fête) : une lumière franche, qui respire à peine. */
  readonly feu = lueur('#FFFFFF')
  private allume = 0
  readonly halo = lueur('#FFE28A')
  readonly cristal: Vector3
  /** 1 le jour ; plus le soir. */
  force = 1

  /** `taille` : rayon du halo (4,5 m vu de la halte ; plus grand si on la voit de plus loin). */
  constructor(lanterne: Objet, readonly taille = 4.5) {
    const a = lanterne.fiche.accroches!.find((x) => x.nom === 'cristal')!
    lanterne.racine.updateMatrixWorld(true)
    this.cristal = new Vector3(...a.centre).applyMatrix4(lanterne.racine.matrixWorld)
    this.halo.position.copy(this.cristal)
    this.feu.position.copy(this.cristal)
    this.feu.visible = false
    // (posée sur le ciel, pas ajoutée : un rose ajouté au bleu de la nuit devient violet, gardé pour l'histoire)
    Object.assign(this.feu.material, { fog: false, blending: NormalBlending })
    // La partie où la fête a eu lieu : elle brille, dans la couleur choisie.
    const c = lanterneRallumee()
    if (c) this.allumer(1, c)
  }

  /** Rallume la Lanterne : k de 0 (cristal fendu, lueur qui hésite) à 1 (pleine lumière), dans la couleur donnée. La page
   *  ajoute `feu` au monde, à côté de `halo`. */
  allumer(k: number, couleur: string | Color = '#FFF3D0'): void {
    this.allume = Math.max(0, Math.min(1, k))
    this.feu.visible = this.allume > 0
    this.feu.material.color.set(couleur as Color)
  }

  image(t: number): void {
    const k = 0.45 + 0.18 * Math.sin(t * 1.3) + 0.12 * Math.sin(t * 4.7 + 1) * (Math.sin(t * 0.37) > 0.2 ? 1 : 0.2) - (Math.sin(t * 0.9) > 0.93 ? 0.3 : 0)
    this.halo.scale.setScalar((this.taille + 2.2 * (this.taille / 4.5) * k) * (0.7 + 0.3 * this.force))
    this.halo.material.opacity = Math.max(0.12, Math.min(0.7, k)) * Math.min(1.4, this.force) * (1 - this.allume)
    // Rallumée, elle se voit aussi en plein jour, sans éblouir.
    const soir = Math.max(0, Math.min(1, (this.force - 1) / 0.5))
    this.feu.scale.setScalar(this.taille * (0.6 + 2.2 * this.allume) * (0.6 + 0.4 * soir) * (1 + 0.03 * Math.sin(t * 1.1)))
    this.feu.material.opacity = (0.75 + 0.2 * soir) * this.allume
  }
}

/** Forme courte (forêt des Murmures) : `halo` à ajouter au monde, `cristal`, `briller(t)` à chaque image. */
export function lueurGrandeLanterne(lanterne: Objet, taille = 4.5): { halo: Sprite; feu: Sprite; cristal: Vector3; briller(t: number): void } {
  const h = new HaloLanterne(lanterne, taille)
  return { halo: h.halo, feu: h.feu, cristal: h.cristal, briller: (t) => h.image(t) }
}
