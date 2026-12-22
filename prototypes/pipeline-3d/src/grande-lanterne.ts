// La Grande Lanterne vue de loin (le but de l'aventure : son cristal est fendu et brille mal). Sortie de halte-monde.ts
// au deuxième usage (lot MF, la forêt des Murmures, 22/12) : une lueur faible et irrégulière posée sur le cristal de
// l'objet halte_lanterne (accroche « cristal »), qui baisse, hoquette et reprend, jamais franche. La page pose
// l'objet au sommet, appelle `lueurGrandeLanterne` une fois, puis `briller(t)` à chaque image.
import { AdditiveBlending, CanvasTexture, Sprite, SpriteMaterial, Vector3 } from 'three'
import type { Objet } from './tableau'

/** Une lueur ronde (dégradé) de la couleur donnée, en sprite additif. */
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

/** La lueur du cristal fendu : `halo` à ajouter au monde, `cristal` sa position, `briller(t)` à chaque image ;
 *  `taille` : le rayon du halo (4,5 m vu de la halte ; plus grand si on la voit de plus loin). */
export function lueurGrandeLanterne(lanterne: Objet, taille = 4.5): { halo: Sprite; cristal: Vector3; briller(t: number): void } {
  const halo = lueur('#FFE28A')
  const a = lanterne.fiche.accroches!.find((x) => x.nom === 'cristal')!
  lanterne.racine.updateMatrixWorld(true)
  const cristal = new Vector3(...a.centre).applyMatrix4(lanterne.racine.matrixWorld)
  halo.position.copy(cristal)
  return {
    halo, cristal,
    briller(t) {
      const k = 0.45 + 0.18 * Math.sin(t * 1.3) + 0.12 * Math.sin(t * 4.7 + 1) * (Math.sin(t * 0.37) > 0.2 ? 1 : 0.2) - (Math.sin(t * 0.9) > 0.93 ? 0.3 : 0)
      halo.scale.setScalar(taille + 2.2 * (taille / 4.5) * k)
      halo.material.opacity = Math.max(0.12, Math.min(0.7, k))
    },
  }
}
