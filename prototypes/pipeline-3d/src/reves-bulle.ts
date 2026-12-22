// La bulle de rêve de Lucien (jeu annexe 19) : un nuage au-dessus de sa tête, deux petites bulles qui y montent, et l'objet
// du mot (src/mots-objets.ts) qui flotte devant. Tournée vers nous ; elle se gonfle, elle respire. Posée par la page.
import { Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3, type Camera } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { objetDuMot, type MotObjet } from './mots-objets'

const NUAGE: [number, number, number][] = [[0, 0, 0.42], [-0.4, -0.05, 0.27], [0.4, -0.04, 0.28], [-0.22, 0.24, 0.27], [0.22, 0.25, 0.28], [-0.2, -0.24, 0.24], [0.22, -0.24, 0.24]]
export class BulleReve {
  readonly groupe = new Group()
  private readonly nuage = new Group()
  private readonly petites: Mesh[] = []
  private objet: Mesh | null = null
  private k = 0
  private vise = 0
  private apparu = 0
  mot: MotObjet | null = null
  /** Sa taille, ouverte (plus petite quand on ne fait que passer dans la rue). */
  taille = 1
  constructor() {
    const m = new MeshStandardMaterial({ color: '#FFFFFF', emissive: '#DCE8F2', emissiveIntensity: 0.45, roughness: 1 })
    const c = new Mesh(mergeGeometries(NUAGE.map(([x, y, r]) => new SphereGeometry(r, 18, 12).scale(1, 1, 0.3).translate(x, y, 0))), m)
    this.nuage.add(c)
    for (const r of [0.05, 0.085]) { const p = new Mesh(new SphereGeometry(r, 12, 8), m); this.petites.push(p); this.groupe.add(p) }
    this.groupe.add(this.nuage)
    this.groupe.visible = false
  }
  /** La bulle s'ouvre, vide ou avec l'objet du mot. */
  montrer(mot: MotObjet | null, tout = false): void {
    if (mot === this.mot && this.vise) return
    this.objet?.removeFromParent()
    this.objet = null
    this.mot = mot
    if (mot) {
      const o = (this.objet = objetDuMot(mot))
      o.castShadow = false
      o.geometry.computeBoundingBox()
      const b = o.geometry.boundingBox!, t = b.getSize(new Vector3()), c = b.getCenter(new Vector3())
      o.userData.e = 0.62 / Math.max(t.x, t.y)
      o.userData.y = -c.y
      this.nuage.add(o)
      this.apparu = tout ? 1 : 0
    }
    this.vise = 1
    if (tout) this.k = 1
  }
  fermer(): void { this.vise = 0 }
  /** `tete` : le haut de la tête du dormeur, dans le repère du parent. */
  image(dt: number, t: number, tete: Vector3, camera: Camera): void {
    this.k += Math.sign(this.vise - this.k) * Math.min(Math.abs(this.vise - this.k), dt / 0.7)
    this.groupe.visible = this.k > 0.01
    if (!this.groupe.visible) return
    const s = this.taille, e = this.k < 1 && this.vise ? 1 - Math.pow(1 - this.k, 3) * Math.cos(this.k * 7) : this.k
    this.groupe.position.copy(tete)
    this.petites[0].position.set(0.1 * s, 0.1 * s + 0.01 * Math.sin(t * 1.4), 0.16)
    this.petites[1].position.set(0.2 * s, 0.24 * s + 0.012 * Math.sin(t * 1.4 + 1), 0.2)
    for (const p of this.petites) p.scale.setScalar(s * e)
    this.nuage.position.set(0.34 * s, 0.76 * s + 0.02 * Math.sin(t * 1.1), 0.24)
    this.nuage.scale.setScalar(s * Math.max(0.01, e) * (1 + 0.015 * Math.sin(t * 1.6)))
    const p = this.nuage.getWorldPosition(new Vector3())
    this.nuage.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) - (this.groupe.parent?.rotation.y ?? 0)
    if (this.objet) {
      this.apparu = Math.min(1, this.apparu + dt / 0.6)
      const a = this.apparu * this.apparu * (3 - 2 * this.apparu), o = this.objet
      o.scale.setScalar((o.userData.e as number) * Math.max(0.01, a))
      o.rotation.y = -0.35 + 0.3 * Math.sin(t * 0.8)
      o.position.set(0, (o.userData.y as number) * o.scale.x + 0.02 + 0.02 * Math.sin(t * 1.9), 0.3)
    }
  }
}
