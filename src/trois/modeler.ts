import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial,
  Quaternion, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Euler, Vector2, Vector3, type Material,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * Modeler avec du code : des formes simples et rondes, chacune sa couleur, soudées en un seul maillage par matière
 * (un meuble entier se dessine en un ou deux coups). Sert à la carte (arbres, rochers) et à la maison (meubles).
 */
export type V3 = [number, number, number]
export type Matiere = 'mat' | 'laine' | 'brillant' | 'metal' | 'lumiere' | 'verre'
const MATIERES: Record<Matiere, () => Material> = {
  mat: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
  laine: () => new MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  brillant: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.28 }),
  metal: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.45 }),
  lumiere: () => new MeshStandardMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 1 }),
  verre: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.1, transparent: true, opacity: 0.35, depthWrite: false }),
}
const partagees = new Map<Matiere, Material>()
export const matiere = (m: Matiere): Material => {
  let x = partagees.get(m)
  if (!x) partagees.set(m, (x = MATIERES[m]()))
  return x
}

export interface Pose3 { p?: V3; r?: V3; s?: V3 | number; m?: Matiere; /** Couleur du haut (dégradé vertical dans la forme). */ haut?: string; /** Assombrit le bas de la forme (0 à 1). */ pied?: number }

// ─── Les formes ─────────────────────────────────────────────────────────────
export const F = {
  boite: (l: number, h: number, p: number, r = 0.02): BufferGeometry => new RoundedBoxGeometry(l, h, p, 3, Math.min(r, l / 2.01, h / 2.01, p / 2.01)),
  boule: (r = 1, fin = 16): BufferGeometry => new SphereGeometry(r, fin, Math.round(fin * 0.7)),
  cylindre: (r: number, h: number, r2 = r, fin = 18): BufferGeometry => new CylinderGeometry(r2, r, h, fin),
  cone: (r: number, h: number, fin = 14): BufferGeometry => new ConeGeometry(r, h, fin),
  anneau: (r: number, e: number, arc = Math.PI * 2): BufferGeometry => new TorusGeometry(r, e, 8, 28, arc),
  /** Un objet tourné (vase, lampe) : profil [rayon, hauteur] du bas vers le haut. */
  tour: (profil: [number, number][], fin = 24): BufferGeometry => new LatheGeometry(profil.map(([x, y]) => new Vector2(x, y)), fin),
  tuyau: (pts: V3[], r: number, fin = 24): BufferGeometry => new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), fin, r, 8),
  /** Un contour découpé dans une planche d'épaisseur e, au bord arrondi. */
  planche: (dessin: (s: Shape) => void, e: number, bord = 0.008): BufferGeometry => {
    const s = new Shape()
    dessin(s)
    return new ExtrudeGeometry(s, { depth: e, bevelEnabled: bord > 0, bevelSize: bord, bevelThickness: bord, bevelSegments: 2, curveSegments: 14 })
  },
}

const C = new Color()
const C2 = new Color()
export class Modele {
  private lots = new Map<Matiere, { g: BufferGeometry; c: Float32Array }[]>()
  private readonly base = new Matrix4()

  /** Tout ce qui suit est posé dans ce repère. */
  dans(p: V3, r: V3 = [0, 0, 0], s = 1): this {
    this.base.compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...r)), new Vector3(s, s, s))
    return this
  }
  add(g0: BufferGeometry, couleur: string, o: Pose3 = {}): this {
    const g = g0.index ? g0 : g0.clone()
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()])
    const s = o.s ?? 1
    const M = new Matrix4().compose(new Vector3(...(o.p ?? [0, 0, 0])), new Quaternion().setFromEuler(new Euler(...(o.r ?? [0, 0, 0]))), typeof s === 'number' ? new Vector3(s, s, s) : new Vector3(...s))
    const h = new BufferGeometry()
    h.setIndex(g.index)
    h.setAttribute('position', g.attributes.position.clone())
    h.setAttribute('normal', g.attributes.normal.clone())
    const n = h.attributes.position.count
    const c = new Float32Array(n * 3)
    h.computeBoundingBox()
    const { min, max } = h.boundingBox!
    C.set(couleur)
    if (o.haut) C2.set(o.haut)
    for (let i = 0; i < n; i++) {
      const u = (h.attributes.position.getY(i) - min.y) / Math.max(1e-6, max.y - min.y)
      const k = 1 - (o.pied ?? 0) * (1 - u)
      const a = o.haut ? u : 0
      c[i * 3] = (C.r + (C2.r - C.r) * a) * k
      c[i * 3 + 1] = (C.g + (C2.g - C.g) * a) * k
      c[i * 3 + 2] = (C.b + (C2.b - C.b) * a) * k
    }
    h.applyMatrix4(M.premultiply(this.base))
    const m = o.m ?? 'mat'
    if (!this.lots.has(m)) this.lots.set(m, [])
    this.lots.get(m)!.push({ g: h, c })
    return this
  }
  /** Répète une pose des deux côtés (x et -x). */
  paire(f: (s: 1 | -1) => void): this {
    f(1)
    f(-1)
    return this
  }
  geometrie(m: Matiere = 'mat'): BufferGeometry {
    const L = this.lots.get(m) ?? []
    const n = L.reduce((a, x) => a + x.c.length / 3, 0), k = L.reduce((a, x) => a + x.g.index!.count, 0)
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = new Uint32Array(k)
    let v = 0, i = 0
    for (const { g, c } of L) {
      pos.set(g.attributes.position.array, v * 3)
      nor.set(g.attributes.normal.array, v * 3)
      col.set(c, v * 3)
      const I = g.index!
      for (let j = 0; j < I.count; j++) idx[i++] = I.getX(j) + v
      v += c.length / 3
      g.dispose()
    }
    const r = new BufferGeometry()
    r.setIndex(new BufferAttribute(idx, 1))
    r.setAttribute('position', new BufferAttribute(pos, 3))
    r.setAttribute('normal', new BufferAttribute(nor, 3))
    r.setAttribute('color', new BufferAttribute(col, 3))
    return r
  }
  fini(ombre = true): Group {
    const G = new Group()
    for (const m of this.lots.keys()) {
      const x = new Mesh(this.geometrie(m), matiere(m))
      x.castShadow = ombre && m !== 'verre' && m !== 'lumiere'
      x.receiveShadow = m !== 'verre'
      G.add(x)
    }
    this.lots.clear()
    return G
  }
}

/** Un hasard qui redonne toujours la même suite (le décor ne change pas d'une visite à l'autre). */
export function hasard(graine: number): () => number {
  let a = (graine * 2654435761) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
/** Mélange de deux couleurs. */
export const melange = (a: string, b: string, t: number): string => '#' + new Color(a).lerp(new Color(b), t).getHexString()
/** Bruit doux, entre -1 et 1. */
export function bruit(x: number, y: number, s = 0): number {
  const h = (i: number, j: number) => {
    const n = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453
    return (n - Math.floor(n)) * 2 - 1
  }
  const i = Math.floor(x), j = Math.floor(y)
  const u = x - i, v = y - j
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b
}
