// La roche naturelle, côté pages : la même que celle de l'atelier (atelier/fabrique/roche.py ; README § 9, « La roche sans
// facettes »), pour ce que la page tire elle-même : les galeries, une falaise, l'encadrement d'une salle, un affleurement.
// Une roche est UNE peau continue, lisse à la lumière ; son relief vient de grosses masses séparées par des creux, de bancs de
// strates et d'un grain large, et sa couleur relit le MÊME relief au même point.
//   - `relief(P)` : de combien la roche sort (m) ; `clarte(P)` : son ton dans la palette (`pierre`), plus sombre dans les creux ;
//   - `peau(nu, nv, base, …)` : une surface (u, v de 0 à 1) devenue roche ;
//   - `affleurement(…)` : une façade de roche autour d'une ouverture en arc, qui passe par-dessus et replonge dans la pente ;
//   - `pierre(rayon, graine)` : un bloc isolé (la forme des rochers lisses de relief.ts), déjà teinté ;
//   - `dalle(l, h, p, graine)` : une pierre plate aux bords usés (une table, une pierre à mots), le dessus à plat.
import { BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshStandardMaterial, ShaderChunk, Vector3 } from 'three'
import { nappe, ton } from './matieres'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { blocLisse, bruit, doux } from './relief'

function h3(i: number, j: number, k: number): number {
  let n = (i * 374761393 + j * 668265263 + k * 1440662683) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
const s3 = (t: number) => t * t * (3 - 2 * t)
/** Un bruit doux (0 à 1) dans l'espace, de période `pas` (m). */
function bruit3(P: Vector3, pas: number, graine: number): number {
  const x = P.x / pas + graine, y = P.y / pas + graine, z = P.z / pas + graine
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = s3(x - i), v = s3(y - j), w = s3(z - k)
  const l = (jj: number, kk: number) => { const a = h3(i, jj, kk); return a + (h3(i + 1, jj, kk) - a) * u }
  const a = l(j, k), b = l(j, k + 1)
  return (a + (l(j + 1, k) - a) * v) * (1 - w) + (b + (l(j + 1, k + 1) - b) * v) * w
}
/** La graine d'une roche, et sa taille : 1 pour une grande falaise, moins pour un bloc ou une paroi vue de près. */
export interface Grain { graine?: number; taille?: number }
const BANC = 0.6                                              // l'épaisseur d'un banc de strate (m)
const Q = new Vector3()
function lire(P: Vector3, { graine = 0, taille = 1 }: Grain): { a: number; b: number; banc: number; q: Vector3; g: number } {
  const q = Q.copy(P).divideScalar(taille), f = q.y / BANC + 1.3 * bruit3(q, 2.6, graine + 11)
  return { a: Math.abs(2 * bruit3(q, 1.7, graine) - 1), b: Math.abs(2 * bruit3(q, 0.75, graine + 3.1) - 1), banc: f - Math.floor(f), q, g: graine }
}
/** De combien la roche sort de sa surface de base (m), entre -0,4 et +0,5 fois `taille`. */
export function relief(P: Vector3, grain: Grain = {}): number {
  const { a, b, banc, q, g } = lire(P, grain)
  const strate = doux(0, 0.14, banc) * (1 - 0.85 * doux(0.14, 1, banc))
  return (grain.taille ?? 1) * (0.55 * doux(0, 0.3, a) * (0.75 + 0.25 * a) + 0.2 * Math.min(b / 0.45, 1) + 0.15 * strate + 0.05 * (bruit3(q, 0.28, g + 7.7) - 0.5) - 0.4)
}
/** Le ton de la roche en ce point, sur l'échelle de la palette (0,2 : un creux ; 2,5 : une bosse au jour). */
export function clarte(P: Vector3, grain: Grain = {}): number {
  const { a, b, banc, q, g } = lire(P, grain)
  return Math.min(2.5, Math.max(0.2, 0.55 + doux(0, 0.3, a) + 0.35 * doux(0, 0.4, b) + 0.45 * bruit3(q, 0.9, g + 5) - 0.5 * (1 - doux(0, 0.16, banc))))
}

/** La matière d'une peau de roche. Elle se voit des deux côtés, mais son envers garde la lumière de l'endroit : au bord d'une
 *  bosse, l'envers éclairé pour lui-même faisait un fil noir (et vue du dehors, une galerie reste sombre). */
export function matiereRoche(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: DoubleSide })
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')) }
  m.customProgramCacheKey = () => 'roche'
  return m
}

interface Peau extends Grain {
  /** Où le relief s'efface (0) ou joue en plein (1) : un bord qui doit rester franc, le passage d'une chute d'eau. */
  doux?: (u: number, v: number) => number
  /** La couleur, quand ce n'est pas la pierre nue : reçoit celle de la pierre et le point. */
  teinte?: (c: Color, P: Vector3, u: number, v: number) => void
}
/** Une surface de base (u, v de 0 à 1) devenue roche : chaque point est poussé le long de sa normale. `base` tourne de façon que
 *  (d/du) × (d/dv) regarde DEHORS. */
export function peau(nu: number, nv: number, base: (u: number, v: number) => Vector3, o: Peau = {}): Mesh {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), col = new Float32Array(pos.length), idx: number[] = [], e = 1e-3
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, B = base(u, v), k = (i * (nv + 1) + j) * 3
    const n = base(Math.min(1, u + e), v).sub(base(Math.max(0, u - e), v)).cross(base(u, Math.min(1, v + e)).sub(base(u, Math.max(0, v - e)))).normalize()
    const c = ton('pierre', clarte(B, o)), P = n.multiplyScalar(relief(B, o) * (o.doux?.(u, v) ?? 1)).add(B)
    o.teinte?.(c, P, u, v)
    pos.set([P.x, P.y, P.z], k); col.set([c.r, c.g, c.b], k)
    if (i < nu && j < nv) { const q = k / 3, r = q + nv + 1; idx.push(q, r, r + 1, q, r + 1, q + 1) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(pos, 3))
  g.setAttribute('color', new BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const m = new Mesh(g, matiereRoche())
  m.castShadow = m.receiveShadow = true
  return m
}

/** Le rayon d'un ovale carré (demi-largeur `rx`, hauteur `ry`) à l'angle `a` : la forme d'une ouverture en arc. */
export const ovale = (a: number, rx: number, ry: number, n: number): number => (Math.abs(Math.cos(a) / rx) ** n + Math.abs(Math.sin(a) / ry) ** n) ** (-1 / n)
/** L'herbe qui couvre une roche, du ton de l'herbe du terrain (`couvre` de 0 à 1). */
export const herbeDessus = (c: Color, P: Vector3, couvre: number): void => { if (couvre > 0) c.lerp(nappe('herbe', bruit(P.x, P.z, 2.5), 1.0, 1.7), Math.min(1, couvre)) }
/** Un affleurement : du bord de l'ouverture (demi-largeur `l`, hauteur `h`, dans le plan z = 0) la roche monte en façade jusqu'à
 *  `L` et `H`, passe par-dessus et replonge derrière, à `fond` mètres ; `creux` : la profondeur du bord de l'ouverture, vers l'intérieur. Passé la crête, elle porte l'herbe de la colline. Le terrain
 *  doit monter à sa hauteur juste derrière (`talus`, relief.ts) : une façade est la coupe d'une pente, pas une bosse. */
export function affleurement(o: { l: number; h: number; L: number; H: number; fond: number; creux?: number; nu?: number; nv?: number } & Grain): Mesh {
  const J = o.creux ? 0.14 : 0
  const base = (u: number, w: number): Vector3 => {
    const v = Math.max(0, (w - J) / (1 - J)), a = -0.3 + u * (Math.PI + 0.6), t = v ** 1.25, q = (t * Math.PI) / 2, g = o.graine ?? 0
    const r0 = ovale(a, o.l, o.h, 2.8), r1 = ovale(a, o.L, o.H, 2.3) * (1 + 0.14 * Math.sin(3 * a + 1 + g) + 0.08 * Math.sin(5 * a + 2 + g))
    const r = r0 + (r1 - r0) * Math.sin(q) ** 0.9
    return new Vector3(-Math.cos(a) * r, Math.sin(a) * (r - 0.25 * o.H * t ** 4), w < J ? -o.creux! * (1 - w / J) : -o.fond * (1 - Math.cos(q)) ** 1.6)
  }
  return peau(o.nu ?? 72, o.nv ?? 26, base, {
    ...o, doux: (_u, v) => (0.2 + 0.8 * Math.min(1, Math.max(0, v - J) / 0.25)) * (1 - 0.7 * doux(0.5, 0.8, v)),
    teinte: (c, P, u, v) => {
      if (v < J) { c.multiplyScalar(0.35 + 0.65 * (v / J)); return }          // le bord s'enfonce dans l'ombre
      const a = -0.3 + u * (Math.PI + 0.6), haut = ovale(a, o.L, o.H, 2.3) * Math.sin(a)
      herbeDessus(c, P, doux(-0.12 * o.fond, -0.12 * o.fond - 0.15, P.z + 0.35 * (bruit(P.x, 3, 0.8) - 0.5)) * doux(0.55 * haut, 0.55 * haut + 0.25, P.y))
    },
  })
}

/** Un bloc de roche isolé, sans facettes, teinté (`k` : son ton) ; `fin` : 2 pour un bloc, 3 pour un gros rocher vu de près. */
export function pierre(rayon: number, graine: number, k = 1.8, fin = 2): Mesh {
  const g = blocLisse(fin, graine), c = g.attributes.color as BufferAttribute, P = new Vector3()
  for (let i = 0; i < c.count; i++) {
    // un gros rocher vu de près porte aussi les creux et les bancs de la roche
    const t = ton('pierre', fin > 2 ? k - 1.6 + clarte(P.fromBufferAttribute(g.attributes.position as BufferAttribute, i), { graine, taille: 0.8 }) : k)
    c.setXYZ(i, c.getX(i) * t.r, c.getY(i) * t.g, c.getZ(i) * t.b)
  }
  const m = new Mesh(g.scale(rayon, rayon, rayon), new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }))
  m.castShadow = m.receiveShadow = true
  return m
}

/** Une pierre taillée par le temps : `l` × `h` × `p` (m), les bords arrondis et inégaux, le dessus et la face avant à plat. */
export function dalle(l: number, h: number, p: number, graine: number, k = 1.6): Mesh {
  const brut = new BoxGeometry(2, 2, 2, 20, 8, 8)
  brut.deleteAttribute('uv')
  brut.deleteAttribute('normal')
  const g = mergeVertices(brut), A = g.attributes.position as BufferAttribute, col = new Float32Array(A.count * 3), P = new Vector3()
  for (let i = 0; i < A.count; i++) {
    P.fromBufferAttribute(A, i)
    P.multiplyScalar((Math.abs(P.x) ** 9 + Math.abs(P.y) ** 9 + Math.abs(P.z) ** 9) ** (-1 / 9))
    const use = 1 + (bruit3(P, 0.6, graine) - 0.5) * 0.12 * Math.min(1, Math.max(Math.abs(P.x) ** 6, Math.max(0, -P.z)))
    P.set((P.x * use * l) / 2, (P.y * h) / 2, (P.z * p) / 2)
    A.setXYZ(i, P.x, P.y, P.z)
    const c = ton('pierre', k + 0.7 * (bruit3(P, 0.35, graine + 4) - 0.5)).multiplyScalar(0.82 + 0.18 * doux(-0.5, 0.45, P.y / h))
    col.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new BufferAttribute(col, 3))
  g.computeVertexNormals()
  const m = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }))
  m.castShadow = m.receiveShadow = true
  return m
}
