// Un dauphin qui saute à côté du bateau (la traversée quand Perle conduit, 23/12 : en allant doucement, on voit plus de
// choses). Fait ici, sans modèle à lire : un corps de quelques anneaux, à facettes comme le reste du décor, deux teintes
// (le dos, le ventre). Il ne se touche pas, ne parle pas : il passe.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, Vector3 } from 'three'

const DOS = new Color('#4F7389'), VENTRE = new Color('#DCE6E6'), OEIL = new Color('#1E2A33')
/** Les anneaux du corps, du bec à la queue : x, hauteur du centre, demi-hauteur, demi-largeur (le nez vers +x). */
const ANNEAUX: [number, number, number, number][] = [
  [0.62, -0.02, 0.012, 0.014], [0.55, -0.02, 0.028, 0.032], [0.47, -0.012, 0.036, 0.042], [0.43, 0.01, 0.075, 0.07], [0.33, 0.02, 0.115, 0.105],
  [0.15, 0.02, 0.145, 0.13], [-0.05, 0.015, 0.14, 0.125], [-0.25, 0.01, 0.108, 0.088], [-0.42, 0.01, 0.074, 0.05], [-0.58, 0.015, 0.04, 0.024],
]
const COTES = 10

/** Le dauphin (1,2 de long, le nez vers +x, le dos vers +y). */
export function dauphin(): Group {
  const tri: [number[], number[], number[], Color][] = []
  const pt = (i: number, k: number): number[] => { const [x, y, h, l] = ANNEAUX[i], a = (k / COTES) * Math.PI * 2; return [x, y + h * Math.cos(a), l * Math.sin(a)] }
  // Le ventre clair : les côtés du bas (l'angle part du dos).
  const teinte = (k: number) => (Math.cos(((k + 0.5) / COTES) * Math.PI * 2) < -0.25 ? VENTRE : DOS)
  for (let i = 0; i + 1 < ANNEAUX.length; i++)
    for (let k = 0; k < COTES; k++) {
      const a = pt(i, k), b = pt(i, k + 1), c = pt(i + 1, k), d = pt(i + 1, k + 1)
      tri.push([a, b, c, teinte(k)], [b, d, c, teinte(k)])
    }
  // L'aileron, les deux nageoires, la queue à plat.
  const lame = (pts: number[][]) => { for (let i = 1; i + 1 < pts.length; i++) tri.push([pts[0], pts[i], pts[i + 1], DOS]) }
  lame([[0.08, 0.15, 0], [-0.02, 0.24, 0], [-0.13, 0.29, 0], [-0.1, 0.2, 0], [-0.12, 0.13, 0]])
  for (const s of [1, -1]) {
    lame([[0.27, -0.04, 0.1 * s], [0.17, -0.12, 0.2 * s], [0.06, -0.17, 0.25 * s], [0.13, -0.08, 0.11 * s]])
    lame([[-0.52, 0.015, 0], [-0.62, 0.02, 0.09 * s], [-0.72, 0.02, 0.19 * s], [-0.67, 0.02, 0.07 * s], [-0.63, 0.02, 0]])
    const o = [0.4, 0.035, 0.083 * s]
    tri.push([[o[0] + 0.016, o[1], o[2]], [o[0], o[1] + 0.018, o[2]], [o[0] - 0.016, o[1], o[2]], OEIL], [[o[0] + 0.016, o[1], o[2]], [o[0] - 0.016, o[1], o[2]], [o[0], o[1] - 0.016, o[2]], OEIL])
  }
  const pos = new Float32Array(tri.length * 9), col = new Float32Array(tri.length * 9)
  tri.forEach(([x, y, z, k], i) => { pos.set([...x, ...y, ...z], i * 9); for (let j = 0; j < 3; j++) col.set([k.r, k.g, k.b], i * 9 + j * 3) })
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.setAttribute('color', new BufferAttribute(col, 3))
  geo.computeVertexNormals()
  const m = new Mesh(geo, new MeshStandardMaterial({ vertexColors: true, flatShading: true, side: DoubleSide, roughness: 0.55 }))
  m.castShadow = true
  const g = new Group()
  g.add(m)
  g.name = 'dauphin'
  return g
}

/** Où en est un saut, u de 0 à 1 : l'avancée (0 à 1), la hauteur (0 à 1), et le nez qui monte puis plonge (radians). */
export function saut(u: number): { avance: number; haut: number; nez: number } {
  return { avance: u, haut: 4 * u * (1 - u), nez: 0.95 * (1 - 2 * u) }
}

/** Des sauts l'un après l'autre, chacun avec ses deux ronds d'écume (l'eau crevée, puis la plongée). */
export class Sauts {
  readonly groupe = new Group()
  private readonly corps = dauphin()
  private readonly ronds: { m: Mesh; t: number }[] = []
  private fait: { t: number; k: number; dehors: boolean; tenir: () => void } | null = null
  /** `chemins` : pour chaque saut, d'où il sort et où il replonge (x, z). `niveau` : l'eau. `eclabousse` : son bruit. */
  constructor(private readonly o: { chemins: [Vector3, Vector3][]; niveau: () => number; haut: number; duree: number; pause: number; eclabousse?: () => void }) {
    this.corps.visible = false
    this.groupe.add(this.corps)
    for (let i = 0; i < 4; i++) {
      const m = new Mesh(new RingGeometry(0.6, 1, 20), new MeshBasicMaterial({ color: '#F3FAFB', transparent: true, opacity: 0, depthWrite: false }))
      m.rotation.x = -Math.PI / 2
      this.groupe.add(m)
      this.ronds.push({ m, t: 9 })
    }
  }
  /** Tenu quand le dernier saut est fini. */
  jouer(): Promise<void> { return new Promise((tenir) => (this.fait = { t: 0, k: 0, dehors: false, tenir })) }
  get dehors(): boolean { return this.corps.visible }
  private rond(p: Vector3): void {
    const r = this.ronds.reduce((a, b) => (b.t > a.t ? b : a))
    r.t = 0
    r.m.position.set(p.x, 0, p.z)
    this.o.eclabousse?.()
  }
  image(dt: number): void {
    const eau = this.o.niveau()
    for (const r of this.ronds) {
      r.t += dt
      const u = Math.min(1, r.t / 1.3)
      r.m.scale.setScalar(0.12 + 0.55 * u)
      r.m.position.y = eau + 0.1
      ;(r.m.material as MeshBasicMaterial).opacity = 0.9 * (1 - u)
      r.m.visible = u < 1
    }
    const f = this.fait
    if (!f) return
    f.t += dt
    const [de, a] = this.o.chemins[f.k], u = f.t / this.o.duree
    if (u < 1) {
      if (!f.dehors) { f.dehors = true; this.rond(de) }
      const s = saut(u)
      this.corps.visible = true
      this.corps.position.lerpVectors(de, a, s.avance).setY(eau - 0.25 + this.o.haut * s.haut)
      this.corps.rotation.set(0, Math.atan2(-(a.z - de.z), a.x - de.x), s.nez, 'YXZ')
      return
    }
    if (f.dehors) { f.dehors = false; this.corps.visible = false; this.rond(a) }
    if (f.t < this.o.duree + this.o.pause) return
    f.t = 0
    if (++f.k >= this.o.chemins.length) { this.fait = null; f.tenir() }
  }
}
