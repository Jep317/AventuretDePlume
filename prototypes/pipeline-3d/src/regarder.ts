// Regarder au loin (lot RE de la rive est, 21/12 : la longue-vue de la halte, sur la Grande Lanterne, l'alpage,
// l'observatoire). Geste commun, comme lire de près (src/lire.ts) : la caméra vient se mettre à l'œil (l'oculaire
// d'un objet), le tube se tourne vers ce qu'on regarde, puis l'image se resserre (l'angle de la caméra se ferme
// jusqu'à ce que la cible remplisse le rond) dans un voile rond, comme dans une longue-vue ; on peut balayer d'une
// cible à une autre ; puis tout revient d'où l'on venait. Rien ici ne dit quoi regarder : la page donne les cibles.
//   - viser(tube, cible)   : tourne un objet dont l'avant est -z (le tube) vers un point du monde ;
//   - LongueVue.regarder(oeil, cible, champ) : s'approche puis se resserre (champ : la largeur vue, en mètres) ;
//   - LongueVue.balayer(cible, champ)        : passe à une autre cible sans quitter l'œil ;
//   - LongueVue.revenir()                     : s'élargit, quitte l'œil, revient à la vue d'avant.
// La page appelle image(dt) à chaque image (comme Camera.image). Pièges : OrbitControls bride l'angle vers le haut
// (maxPolarAngle) et la distance au point visé (maxDistance) : on les relâche le temps du regard.
import { Vector3, type Object3D } from 'three'
import type { Camera, Vue } from './camera'
import { lisse } from './gestes'

/** Tourne `tube` (son avant : -z) vers `cible` (monde). */
export function viser(tube: Object3D, cible: Vector3): void {
  tube.updateWorldMatrix(true, false)
  const p = new Vector3().setFromMatrixPosition(tube.matrixWorld)
  tube.lookAt(p.clone().multiplyScalar(2).sub(cible))          // lookAt tourne +z vers le point : on vise à l'opposé
}

export class LongueVue {
  private avant: Vue | null = null
  private fov0 = 50
  private brides: [number, number] | null = null
  private caches: Object3D[] = []
  private zoom: { de: number; a: number; t: number; d: number; fin: () => void } | null = null
  /** L'angle de la caméra pendant le regard (lu par les tests). */
  get angle(): number { return this.camera.R.camera.fov }

  constructor(readonly camera: Camera, readonly voile: HTMLElement) {}

  private fermer(fov: number, duree: number): Promise<void> {
    this.zoom?.fin()
    return new Promise((r) => (this.zoom = { de: this.camera.R.camera.fov, a: fov, t: 0, d: Math.max(duree, 1e-3), fin: r }))
  }
  angleDe(oeil: Vector3, cible: Vector3, champ: number): number {
    const c = this.camera.R.camera
    const d = oeil.distanceTo(cible)
    const v = 2 * Math.atan(champ / 2 / d)                        // l'angle qui montre `champ` mètres dans le rond
    // le rond (le voile) a pour diamètre 92 % du petit côté de l'écran ; l'angle de la caméra est vertical
    const k = (c.aspect >= 1 ? 1 : 1 / c.aspect) / 0.92
    return (2 * Math.atan(Math.tan(v / 2) * k) * 180) / Math.PI
  }

  /** S'approche de l'oculaire (`oeil`, monde) en visant `cible`, puis se resserre jusqu'à voir `champ` mètres.
   *  `cacher` : ce qui serait devant l'œil (le tube lui-même), caché le temps du regard. */
  async regarder(oeil: Vector3, cible: Vector3, champ: number, o: { duree?: number; cacher?: Object3D[] } = {}): Promise<void> {
    const duree = o.duree ?? 1.3
    const R = this.camera.R
    if (!this.avant) { this.avant = this.camera.vue(); this.fov0 = R.camera.fov }
    if (!this.brides) { this.brides = [R.orbit.maxPolarAngle, R.orbit.maxDistance]; R.orbit.maxPolarAngle = Math.PI - 0.01; R.orbit.maxDistance = 1e5 }
    // l'œil un peu en arrière de l'oculaire, sur la ligne de visée
    const dir = cible.clone().sub(oeil).normalize()
    const p = oeil.clone().addScaledVector(dir, -0.25)
    await this.camera.aller([p.x, p.y, p.z, cible.x, cible.y, cible.z], duree, { brute: true })
    this.caches = (o.cacher ?? []).filter((x) => x.visible)
    for (const x of this.caches) x.visible = false
    this.voile.hidden = false
    this.voile.classList.add('ouvert')
    await this.fermer(this.angleDe(p, cible, champ), 1.6)
  }

  /** Passe à une autre cible sans quitter l'œil. */
  async balayer(cible: Vector3, champ: number, duree = 1.8): Promise<void> {
    const v = this.camera.vue(), p = new Vector3(v[0], v[1], v[2])
    await Promise.all([this.camera.aller([v[0], v[1], v[2], cible.x, cible.y, cible.z], duree, { brute: true }), this.fermer(this.angleDe(p, cible, champ), duree)])
  }

  /** S'élargit, quitte l'œil et revient à la vue d'avant. */
  async revenir(duree = 1.2): Promise<void> {
    const R = this.camera.R
    await this.fermer(this.fov0, 1.0)
    this.voile.classList.remove('ouvert')
    this.voile.hidden = true
    for (const x of this.caches.splice(0)) x.visible = true
    const v = this.avant
    this.avant = null
    if (v) await this.camera.aller(v, duree, { brute: true })
    if (this.brides) { [R.orbit.maxPolarAngle, R.orbit.maxDistance] = this.brides; this.brides = null }
  }

  image(dt: number): void {
    const z = this.zoom
    if (!z) return
    z.t += dt
    const k = lisse(Math.min(1, z.t / z.d))
    const c = this.camera.R.camera
    c.fov = z.de + (z.a - z.de) * k
    c.updateProjectionMatrix()
    if (z.t >= z.d) { this.zoom = null; z.fin() }
  }
}
