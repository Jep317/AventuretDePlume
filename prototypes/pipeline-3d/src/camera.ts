// La caméra qui se déplace d'elle-même : un travelling d'une vue à une autre (position puis point visé),
// adouci au départ et à l'arrivée. Né au quai vivant (lot C du 21/12) : plan large, puis rapproché pour le jeu.
// Une vue : [x, y, z, visé x, visé y, visé z] (comme Rendu.cadrer), plus, dans une pièce (`ouvrir`), l'angle en
// 7e nombre s'il change d'une vue à l'autre (le plan large de la poste est en grand angle). Le temps est celui
// de la page (`image(dt)`).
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
  /** Dans une pièce : l'angle (degrés) donné pour un écran 16/10, ouvert sur un écran plus étroit (null : on recule). */
  private angle: number | null = null

  constructor(readonly R: Rendu) {
    R.orbit.addEventListener('start', () => this.arreter())
    addEventListener('resize', () => this.ouverture())
  }

  /** La vue du moment. */
  vue(): Vue {
    const p = this.R.camera.position, c = this.R.orbit.target
    return this.angle === null ? [p.x, p.y, p.z, c.x, c.y, c.z] : [p.x, p.y, p.z, c.x, c.y, c.z, this.angle]
  }
  private cadrer(v: Vue): void {
    if (this.angle !== null && v[6] !== undefined && v[6] !== this.angle) { this.angle = v[6]; this.ouverture() }
    this.R.cadrer(v)
  }

  /**
   * Dans une pièce, reculer ferait passer l'œil derrière les murs : on ouvre l'angle à la place (au plus 90°),
   * pour garder la même largeur de pièce qu'un écran 16/10 (né au décor de la poste, lot B ; commun au lot D).
   * `angle` : l'angle pour un écran large ; null revient à la règle du recul.
   */
  ouvrir(angle: number | null): void {
    this.angle = angle
    this.ouverture()
  }
  /** Recalcule l'angle (après un changement de taille de l'écran). */
  ouverture(): void {
    if (this.angle === null) return
    const c = this.R.camera, l = 1.6
    c.fov = c.aspect >= l ? this.angle : Math.min(90, (2 * Math.atan((Math.tan((this.angle * Math.PI) / 360) * l) / c.aspect) * 180) / Math.PI)
    c.updateProjectionMatrix()
  }

  /**
   * Une vue réglée pour un écran large (16/9) garde à peu près ce qu'elle montre sur un écran plus étroit
   * (téléphone debout) : l'œil recule sur sa ligne de visée, au plus de 2,4 fois (sauf dans une pièce : `ouvrir`).
   */
  ajuster(v: Vue): Vue {
    if (this.angle !== null) return v
    const a = this.R.camera.aspect
    const k = Math.min(2.4, Math.max(1, 1.78 / a))
    if (k === 1) return v
    const c = new Vector3().fromArray(v, 3)
    const p = new Vector3().fromArray(v).sub(c).multiplyScalar(k).add(c)
    return [p.x, p.y, p.z, v[3], v[4], v[5]]
  }

  /** Va à la vue tout de suite (`brute` : sans l'ajuster à l'écran). */
  poser(v: Vue, brute = false): void {
    this.arreter()
    if (!this.libre) this.cadrer(brute ? v : this.ajuster(v))
  }

  /** Va de la vue du moment (ou de `depuis`) à `v` en `duree` secondes ; tenue à l'arrivée. `brute` : sans l'ajuster à l'écran. */
  aller(v: Vue, duree: number, o: { depuis?: Vue; brute?: boolean } = {}): Promise<void> {
    this.arreter()
    if (this.libre) return Promise.resolve()
    this.de = o.depuis ?? this.vue()
    this.vers = o.brute ? v : this.ajuster(v)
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
    const a0 = this.de[6], a1 = this.vers[6] ?? a0
    this.cadrer(a0 === undefined || a1 === undefined ? [p.x, p.y, p.z, c.x, c.y, c.z] : [p.x, p.y, p.z, c.x, c.y, c.z, a0 + (a1 - a0) * k])
    if (this.t >= this.duree) this.arreter()
  }
}
