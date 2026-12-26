// La fumée, en bouffées joufflues : née sur le petit train (train.ts, 23/12), commune depuis la cheminée de la boulangerie
// et le pain brûlé de l'horloge détraquée (lot HD2, 24/12).
import { Mesh, MeshLambertMaterial, SphereGeometry, Vector3, type BufferGeometry, type Object3D } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** La teinte d'un four oublié : `new Fumee(monde, 20, ...FUMEE_NOIRE)`. */
export const FUMEE_NOIRE = ['#5A5552', '#2B2826'] as const

/** La fumée : des bouffées qui gonflent, montent et s'effacent ; la vapeur des cylindres, plus petite, file au ras du sol. */
export class Fumee {
  private readonly bouffees: { m: Mesh<BufferGeometry, MeshLambertMaterial>; t: number; duree: number; v: Vector3; fort: number }[]
  /** `teinte` et `ombre` : la vapeur blanche du train par défaut ; sombre pour un pain qui brûle (FUMEE_NOIRE). */
  constructor(monde: Object3D, combien = 34, teinte = '#FFFFFF', ombre = '#8A8F94') {
    // Trois boules accolées : une bouffée joufflue, pas une bille.
    const g = mergeGeometries([[0, 0, 0, 0.16], [0.11, 0.04, 0.05, 0.11], [-0.1, 0.05, -0.03, 0.12], [0.01, 0.11, -0.05, 0.1]].map(([x, y, z, r]) => new SphereGeometry(r, 10, 7).translate(x, y, z)))!
    this.bouffees = Array.from({ length: combien }, (_, i) => {
      const m = new Mesh(g, new MeshLambertMaterial({ color: teinte, emissive: ombre, transparent: true, opacity: 0, depthWrite: false }))
      m.visible = false
      m.raycast = () => {}                 // le doigt passe à travers la fumée
      m.rotation.y = i * 2.4
      monde.add(m)
      return { m, t: 9, duree: 1, v: new Vector3(), fort: 1 }
    })
  }
  private lancer(ou: Vector3, v: Vector3, fort: number, duree: number): void {
    const b = this.bouffees.reduce((a, x) => (x.t / x.duree > a.t / a.duree ? x : a))
    b.m.position.copy(ou)
    b.v.copy(v)
    b.t = 0
    b.duree = duree
    b.fort = fort
  }
  /** Une bouffée de la cheminée ; `vx` : l'élan qu'elle garde du train (m/s). */
  cheminee(ou: Vector3, vx = 0, fort = 1): void { this.lancer(ou, new Vector3(vx, 0.75, 0), fort, 2.6) }
  /** Un jet de vapeur, sur le côté. */
  vapeur(ou: Vector3, cote: number): void { for (const k of [0.6, 1]) this.lancer(ou, new Vector3(0.25 * k, 0.12, 0.9 * k * cote), 0.42, 0.9 * k + 0.2) }
  /** Une bouffée qui monte seule et doucement (une cheminée de maison, un pain qui fume) ; `fort` : sa taille. */
  monter(ou: Vector3, fort = 1, vite = 0.35): void { this.lancer(ou, new Vector3(0.05, vite, 0), fort, 3) }
  image(dt: number): void {
    for (const b of this.bouffees) {
      b.t += dt
      const u = b.t / b.duree
      b.m.visible = u < 1
      if (u >= 1) continue
      b.m.position.addScaledVector(b.v, dt * (1 - 0.6 * u))
      b.m.scale.setScalar((0.6 + 2.2 * u) * b.fort)
      b.m.material.opacity = 0.85 * (1 - u) ** 1.3
    }
  }
}
