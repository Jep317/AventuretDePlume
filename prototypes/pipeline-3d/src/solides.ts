// Les formes SOLIDES de la scène, lues sur leur vraie géométrie (22/12) : ce que la sonde des traversées (src/sonde.ts)
// juge, et ce que la queue d'un personnage évite (Personnage.rangerQueue). Un solide est un morceau FERMÉ d'un maillage
// (toutes ses arêtes partagées par deux faces, une fois les points confondus soudés) ; un plan (tapis, eau, sol) n'en a pas.
// Un point est DEDANS quand deux rayons qui en partent coupent la surface du morceau un nombre impair de fois ; sa
// PROFONDEUR est sa distance à la surface la plus proche.
import { Box3, Vector3, type BufferGeometry, type Material, type Matrix4, type Mesh, type Object3D } from 'three'

export const FROLEMENT = 0.005
export const GROSSE = 0.015

export interface Morceau { box: Box3; tri: Float32Array; n: number; grilles?: [Grille, Grille] }
const morceauxDe = new WeakMap<BufferGeometry, Morceau[]>()

/** Les morceaux fermés d'une géométrie, dans son propre repère. */
export function morceaux(g: BufferGeometry): Morceau[] {
  const deja = morceauxDe.get(g)
  if (deja) return deja
  const pos = g.attributes.position
  const n = pos.count
  const idx = g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i)
  // Souder les points confondus (Blender sépare les points à chaque arête vive).
  const cle = new Map<number, number>()
  const soude = new Int32Array(n)
  // Une clé numérique par point soudé (au 1/10 de mm) : un décor de 100 000 points se relit en quelques dizaines de ms.
  const q = (v: number) => Math.round(v * 1e4)
  for (let i = 0; i < n; i++) {
    const k = (q(pos.getX(i)) * 73856093) ^ (q(pos.getY(i)) * 19349663) ^ (q(pos.getZ(i)) * 83492791)
    let s = cle.get(k)
    if (s === undefined) cle.set(k, (s = cle.size))
    soude[i] = s
  }
  // Morceaux : triangles reliés par un point soudé.
  const parent = Int32Array.from({ length: cle.size }, (_, i) => i)
  const racine = (a: number): number => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a }
  const nt = Math.floor(idx.length / 3)
  for (let t = 0; t < nt; t++) {
    const a = racine(soude[idx[3 * t]])
    for (const k of [1, 2]) { const b = racine(soude[idx[3 * t + k]]); if (a !== b) parent[b] = a }
  }
  const groupes = new Map<number, number[]>()
  for (let t = 0; t < nt; t++) {
    const r = racine(soude[idx[3 * t]])
    let l = groupes.get(r)
    if (!l) groupes.set(r, (l = []))
    l.push(t)
  }
  const out: Morceau[] = []
  for (const tris of groupes.values()) {
    // Fermé : chaque arête (entre points soudés) est vue un nombre pair de fois, et au moins 4 faces.
    if (tris.length < 4) continue
    const ar = new Map<number, number>()
    const N = cle.size
    for (const t of tris) for (const [u, v] of [[0, 1], [1, 2], [2, 0]]) {
      const a = soude[idx[3 * t + u]], b = soude[idx[3 * t + v]]
      if (a === b) continue
      const k = a < b ? a * N + b : b * N + a
      ar.set(k, (ar.get(k) ?? 0) + 1)
    }
    let ferme = true
    for (const c of ar.values()) if (c % 2) { ferme = false; break }
    if (!ferme) continue
    const tri = new Float32Array(tris.length * 9)
    const box = new Box3()
    const v = new Vector3()
    tris.forEach((t, j) => {
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(pos, idx[3 * t + k])
        tri.set([v.x, v.y, v.z], j * 9 + k * 3)
        box.expandByPoint(v)
      }
    })
    // Un morceau sans épaisseur (feuille posée à plat, fermée par construction) ne peut pas cacher une peau.
    const s = box.getSize(v)
    if (Math.min(s.x, s.y, s.z) < 2 * FROLEMENT) continue
    out.push({ box, tri, n: tris.length })
  }
  morceauxDe.set(g, out)
  return out
}

// ─── Géométrie : rayon contre triangle, distance d'un point à un triangle ───────────────────────────────────
const e1 = new Vector3(), e2 = new Vector3(), pv = new Vector3(), tv = new Vector3(), qv = new Vector3()
function coupe(o: Vector3, d: Vector3, t: Float32Array, i: number): boolean {
  e1.set(t[i + 3] - t[i], t[i + 4] - t[i + 1], t[i + 5] - t[i + 2])
  e2.set(t[i + 6] - t[i], t[i + 7] - t[i + 1], t[i + 8] - t[i + 2])
  pv.crossVectors(d, e2)
  const det = e1.dot(pv)
  if (Math.abs(det) < 1e-12) return false
  const inv = 1 / det
  tv.set(o.x - t[i], o.y - t[i + 1], o.z - t[i + 2])
  const u = tv.dot(pv) * inv
  if (u < 0 || u > 1) return false
  qv.crossVectors(tv, e1)
  const v = d.dot(qv) * inv
  if (v < 0 || u + v > 1) return false
  return e2.dot(qv) * inv > 1e-7
}
// Deux directions sans rapport avec les axes du décor (pas de rayon qui file le long d'une arête).
const D1 = new Vector3(0.2113, 0.9201, 0.3297).normalize()
const D2 = new Vector3(-0.7071, -0.3536, 0.6124).normalize()
/** Un gros morceau (un terrain : des milliers de faces) se range par cases, vu le long du rayon : un rayon ne relit que
 *  les faces de sa case. Sans cela, la sonde ne tenait pas la nuit ni « Là-haut ». Le résultat est le même. */
interface Grille { u: Vector3; v: Vector3; u0: number; v0: number; pas: number; nu: number; cases: Map<number, number[]> }
function grille(m: Morceau, d: Vector3): Grille {
  const u = new Vector3(1, 0, 0).cross(d).normalize(), v = new Vector3().crossVectors(d, u)
  const n = m.n * 3, pu = new Float32Array(n), pv2 = new Float32Array(n)
  let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity
  for (let i = 0; i < n; i++) {
    const x = m.tri[3 * i], y = m.tri[3 * i + 1], z = m.tri[3 * i + 2]
    pu[i] = x * u.x + y * u.y + z * u.z; pv2[i] = x * v.x + y * v.y + z * v.z
    u0 = Math.min(u0, pu[i]); u1 = Math.max(u1, pu[i]); v0 = Math.min(v0, pv2[i]); v1 = Math.max(v1, pv2[i])
  }
  const pas = Math.max(u1 - u0, v1 - v0, 1e-6) / Math.min(128, Math.ceil(Math.sqrt(m.n))), nu = Math.floor((u1 - u0) / pas) + 1
  const cases = new Map<number, number[]>()
  // Un cheveu de marge : un rayon au bord d'une case y retrouve toujours sa face.
  const c = (x: number, x0: number, marge: number) => Math.floor((x - x0 + marge * pas) / pas)
  for (let t = 0; t < m.n; t++) {
    const i = 3 * t
    const a = Math.min(pu[i], pu[i + 1], pu[i + 2]), b = Math.max(pu[i], pu[i + 1], pu[i + 2])
    const e = Math.min(pv2[i], pv2[i + 1], pv2[i + 2]), f = Math.max(pv2[i], pv2[i + 1], pv2[i + 2])
    for (let y = c(e, v0, -1e-3); y <= c(f, v0, 1e-3); y++) for (let x = c(a, u0, -1e-3); x <= c(b, u0, 1e-3); x++) {
      const k = y * (nu + 2) + x
      const l = cases.get(k)
      if (l) l.push(9 * t)
      else cases.set(k, [9 * t])
    }
  }
  return { u, v, u0, v0, pas, nu, cases }
}
function impair(p: Vector3, d: Vector3, m: Morceau, g?: Grille): boolean {
  let a = 0
  if (g) {
    const l = g.cases.get(Math.floor((p.dot(g.v) - g.v0) / g.pas) * (g.nu + 2) + Math.floor((p.dot(g.u) - g.u0) / g.pas))
    if (l) for (const i of l) if (coupe(p, d, m.tri, i)) a++
  } else for (let i = 0; i < m.n * 9; i += 9) if (coupe(p, d, m.tri, i)) a++
  return (a & 1) === 1
}
function dedans(p: Vector3, m: Morceau): boolean {
  if (m.n > 60) m.grilles ??= [grille(m, D1), grille(m, D2)]
  return impair(p, D1, m, m.grilles?.[0]) && impair(p, D2, m, m.grilles?.[1])
}
const A = new Vector3(), B = new Vector3(), C = new Vector3(), ab = new Vector3(), ac = new Vector3(), ap = new Vector3(), bp = new Vector3(), cp = new Vector3(), pr = new Vector3()
function distTri(p: Vector3, t: Float32Array, i: number): number {
  // Ericson, « closest point on triangle ».
  A.set(t[i], t[i + 1], t[i + 2]); B.set(t[i + 3], t[i + 4], t[i + 5]); C.set(t[i + 6], t[i + 7], t[i + 8])
  ab.subVectors(B, A); ac.subVectors(C, A); ap.subVectors(p, A)
  const d1 = ab.dot(ap), d2 = ac.dot(ap)
  if (d1 <= 0 && d2 <= 0) return p.distanceTo(A)
  bp.subVectors(p, B)
  const d3 = ab.dot(bp), d4 = ac.dot(bp)
  if (d3 >= 0 && d4 <= d3) return p.distanceTo(B)
  const vc = d1 * d4 - d3 * d2
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return p.distanceTo(pr.copy(A).addScaledVector(ab, d1 / (d1 - d3)))
  cp.subVectors(p, C)
  const d5 = ab.dot(cp), d6 = ac.dot(cp)
  if (d6 >= 0 && d5 <= d6) return p.distanceTo(C)
  const vb = d5 * d2 - d1 * d6
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return p.distanceTo(pr.copy(A).addScaledVector(ac, d2 / (d2 - d6)))
  const va = d3 * d6 - d5 * d4
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return p.distanceTo(pr.copy(B).addScaledVector(C.sub(B), (d4 - d3) / (d4 - d3 + (d5 - d6))))
  const den = 1 / (va + vb + vc)
  return p.distanceTo(pr.copy(A).addScaledVector(ab, vb * den).addScaledVector(ac, vc * den))
}
/** De combien le point (repère du morceau) est enfoncé dans le morceau : 0 s'il est dehors. */
export function profondeur(p: Vector3, m: Morceau): number {
  if (!m.box.containsPoint(p) || !dedans(p, m)) return 0
  let d = Infinity
  for (let i = 0; i < m.n * 9; i += 9) d = Math.min(d, distTri(p, m.tri, i))
  return d
}

/** Les maillages solides sous ces racines (meubles, décor), visibles et opaques, avec leurs morceaux fermés. */
export function solidesSous(racines: Object3D[]): { mesh: Mesh; morceaux: Morceau[] }[] {
  const out: { mesh: Mesh; morceaux: Morceau[] }[] = []
  for (const r of racines) r.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh || (m as unknown as { isSkinnedMesh?: boolean }).isSkinnedMesh || !opaque(m.material)) return
    const mc = morceaux(m.geometry)
    if (mc.length) out.push({ mesh: m, morceaux: mc })
  })
  return out
}
export const opaque = (m: Material | Material[]): boolean => [m].flat().every((x) => x.visible !== false && !(x.transparent && x.opacity < 0.9) && x.colorWrite !== false)

// ─── Loin de tout solide, rien à mesurer (24/12, « l'aventure plus fluide ») ─────────────────────────────────────────
const boites = new WeakMap<Object3D, { place: Float64Array; de: Morceau[]; box: Box3[] }>()
/** La boîte de chaque morceau d'un solide dans le monde, gardée tant qu'il ne bouge pas. */
function boitesDansLeMonde(s: { mesh: Object3D; morceaux: Morceau[] }): Box3[] {
  const e = s.mesh.matrixWorld.elements
  let b = boites.get(s.mesh)
  if (b && b.de === s.morceaux) {
    let pareil = true
    for (let i = 0; pareil && i < 16; i++) if (b.place[i] !== e[i]) pareil = false
    if (pareil) return b.box
  } else boites.set(s.mesh, (b = { place: new Float64Array(16), de: s.morceaux, box: s.morceaux.map(() => new Box3()) }))
  b.place.set(e)
  s.morceaux.forEach((m, i) => b.box[i].copy(m.box).applyMatrix4(s.mesh.matrixWorld))
  return b.box
}
/** Un os, et jusqu'où s'éloignent de lui les points de peau qu'il porte (mètres du modèle). */
export interface Portee { os: Object3D; r: number }
/** Ce que des points de peau peuvent toucher : les solides, réduits à leurs morceaux à portée d'un de leurs os. Un morceau
 *  écarté ne pouvait rien donner à `profondeur` : le résultat ne change pas, et souvent il ne reste rien à mesurer. */
export function solidesProches(solides: { mesh: Object3D; morceaux: Morceau[] }[], portees: Portee[]): { mesh: Object3D; morceaux: Morceau[] }[] {
  const boules = portees.map(({ os, r }) => { const e = os.matrixWorld.elements, R = r * os.matrixWorld.getMaxScaleOnAxis() + 0.01; return [e[12], e[13], e[14], R * R] })
  const out: { mesh: Object3D; morceaux: Morceau[] }[] = []
  for (const s of solides) {
    const B = boitesDansLeMonde(s)
    let l: Morceau[] | null = null
    for (let i = 0; i < B.length; i++) {
      const { min, max } = B[i]
      for (const p of boules) {
        const x = Math.max(min.x - p[0], 0, p[0] - max.x), y = Math.max(min.y - p[1], 0, p[1] - max.y), z = Math.max(min.z - p[2], 0, p[2] - max.z)
        if (x * x + y * y + z * z <= p[3]) { (l ??= []).push(s.morceaux[i]); break }
      }
    }
    if (l) out.push({ mesh: s.mesh, morceaux: l })
  }
  return out
}

// ─── Les choses minces (24/12) ─────────────────────────────────────────────────────────────────────────────
const epaisseurs = new WeakMap<Morceau, number>()
/** L'épaisseur d'un morceau (deux fois son volume sur sa surface : celle d'une planche ; le rayon d'une tige). */
export function epaisseur(m: Morceau): number {
  let e = epaisseurs.get(m)
  if (e !== undefined) return e
  let vol = 0, aire = 0
  for (let i = 0; i < m.n * 9; i += 9) {
    A.fromArray(m.tri, i); B.fromArray(m.tri, i + 3); C.fromArray(m.tri, i + 6)
    vol += A.dot(pr.crossVectors(B, C)) / 6
    aire += pr.crossVectors(ab.subVectors(B, A), ac.subVectors(C, A)).length() / 2
  }
  epaisseurs.set(m, (e = aire ? 2 * Math.abs(vol) / aire : 0))
  return e
}
/**
 * Un membre qui passe AU TRAVERS d'une chose mince : une arête de la peau coupe une face, et les points du même os
 * ressortent des deux côtés. `d` : de combien, du côté où il ressort le moins ; `i` : le point de peau le plus proche.
 */
export function transpercer(minces: Morceau[], W: Float32Array, aretes: Uint32Array, os: Uint16Array, inv: Matrix4, echelle: number): { d: number; i: number } | null {
  const n = W.length / 3, L = new Float32Array(W.length), v = new Vector3(), a = new Vector3(), dir = new Vector3(), N = new Vector3(), c = new Vector3(), box = new Box3(), pres = new Uint8Array(n)
  for (let i = 0; i < n; i++) v.fromArray(W, 3 * i).applyMatrix4(inv).toArray(L, 3 * i)
  let pire: { d: number; i: number } | null = null
  const vus = new Set<number>()
  for (const m of minces) {
    box.copy(m.box).expandByScalar(0.05 / echelle)
    let un = false
    for (let i = 0; i < n; i++) if ((pres[i] = +box.containsPoint(v.fromArray(L, 3 * i)))) un = true
    if (!un) continue
    vus.clear()
    for (let k = 0; k < aretes.length; k += 2) {
      const i = aretes[k], j = aretes[k + 1]
      if (!pres[i] || !pres[j] || os[i] !== os[j] || vus.has(os[i])) continue
      a.fromArray(L, 3 * i); dir.fromArray(L, 3 * j).sub(a)
      for (let t = 0; t < m.n * 9; t += 9) {
        if (!coupe(a, dir, m.tri, t)) continue
        const u = e2.dot(qv) / e1.dot(pv)
        if (u > 1) continue
        N.crossVectors(e1, e2).normalize()
        c.copy(a).addScaledVector(dir, u)
        let hi = 0, lo = 0
        for (let q = 0; q < n; q++) if (os[q] === os[i]) {
          v.fromArray(L, 3 * q).sub(c)
          if (v.length() * echelle > 0.08) continue
          const s = v.dot(N)
          if (s > hi) hi = s
          if (-s > lo) lo = -s
        }
        // La face coupée est d'un côté ou de l'autre de la planche : l'épaisseur se retire du petit côté.
        const d = Math.max(0, Math.min(hi, lo) - epaisseur(m)) * echelle
        if (!pire || d > pire.d) pire = { d, i }
        if (d >= GROSSE) vus.add(os[i])
        break
      }
    }
  }
  return pire && pire.d >= FROLEMENT ? pire : null
}
