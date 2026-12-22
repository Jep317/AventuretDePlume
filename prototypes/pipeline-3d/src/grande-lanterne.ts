// La Grande Lanterne au sommet de la montagne du Grand Sapin, vue de loin (halte de la rive est, lot RE ; observatoire,
// lot MO) : son cristal est fendu, elle brille mal. Une lueur faible et irrégulière posée sur le cristal
// (accroche « cristal » de halte_lanterne) : elle baisse, hoquette, reprend, jamais franche. Sortie de halte-monde.ts
// au deuxième usage (forêt des Murmures et observatoire, 22/12, réunis au lot JLM). `force` : plus forte le soir (le ciel est plus sombre).
import { AdditiveBlending, CanvasTexture, Sprite, SpriteMaterial, Vector3 } from 'three'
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
  }

  image(t: number): void {
    const k = 0.45 + 0.18 * Math.sin(t * 1.3) + 0.12 * Math.sin(t * 4.7 + 1) * (Math.sin(t * 0.37) > 0.2 ? 1 : 0.2) - (Math.sin(t * 0.9) > 0.93 ? 0.3 : 0)
    this.halo.scale.setScalar((this.taille + 2.2 * (this.taille / 4.5) * k) * (0.7 + 0.3 * this.force))
    this.halo.material.opacity = Math.max(0.12, Math.min(0.7, k)) * Math.min(1.4, this.force)
  }
}

/** Forme courte (forêt des Murmures) : `halo` à ajouter au monde, `cristal`, `briller(t)` à chaque image. */
export function lueurGrandeLanterne(lanterne: Objet, taille = 4.5): { halo: Sprite; cristal: Vector3; briller(t: number): void } {
  const h = new HaloLanterne(lanterne, taille)
  return { halo: h.halo, cristal: h.cristal, briller: (t) => h.image(t) }
}
