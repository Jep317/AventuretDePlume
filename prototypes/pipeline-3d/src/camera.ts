// La caméra qui se déplace d'elle-même : un travelling d'une vue à une autre (position puis point visé),
// adouci au départ et à l'arrivée. Né au quai vivant (lot C du 21/12) : plan large, puis rapproché pour le jeu.
// Une vue : [x, y, z, visé x, visé y, visé z] (comme Rendu.cadrer). Le temps est celui de la page (`image(dt)`).
// Si l'on tourne la caméra au doigt, le travelling en cours s'arrête là (l'adulte garde la main).
import { Vector3 } from 'three'
import { lisse } from './gestes'
import type { Rendu } from './rendu'

export type Vue = number[]

export class Camera {
  private de: Vue | null = null
  private vers: Vue | null = null
  private t = 0
  private duree = 1
  private tenir: (() => void) | null = null
  /** Si vrai, la caméra ne bouge plus d'elle-même (l'adulte a pris la main ou choisi une vue). */
  libre = false

  constructor(readonly R: Rendu) {
    R.orbit.addEventListener('start', () => this.arreter())
  }

  /** La vue du moment. */
  vue(): Vue {
    const p = this.R.camera.position, c = this.R.orbit.target
    return [p.x, p.y, p.z, c.x, c.y, c.z]
  }

  /** Va à la vue tout de suite. */
  poser(v: Vue): void {
    this.arreter()
    if (!this.libre) this.R.cadrer(v)
  }

  /** Va de la vue du moment (ou de `depuis`) à `v` en `duree` secondes ; tenue à l'arrivée. */
  aller(v: Vue, duree: number, depuis?: Vue): Promise<void> {
    this.arreter()
    if (this.libre) return Promise.resolve()
    this.de = depuis ?? this.vue()
    this.vers = v
    this.t = 0
    this.duree = Math.max(duree, 1e-3)
    return new Promise((r) => (this.tenir = r))
  }

  arreter(): void {
    this.de = this.vers = null
    const t = this.tenir
    this.tenir = null
    t?.()
  }

  image(dt: number): void {
    if (!this.de || !this.vers) return
    this.t += dt
    const k = lisse(Math.min(this.t / this.duree, 1))
    const p = new Vector3().fromArray(this.de).lerp(new Vector3().fromArray(this.vers), k)
    const c = new Vector3().fromArray(this.de, 3).lerp(new Vector3().fromArray(this.vers, 3), k)
    this.R.cadrer([p.x, p.y, p.z, c.x, c.y, c.z])
    if (this.t >= this.duree) this.arreter()
  }
}
