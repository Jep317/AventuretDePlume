// La terre du souterrain de Mamie Bérénice (lot ED2, chapitre du mystère) : le tunnel sous la poste et la pièce ronde.
// Sur l'île : TUNNEL, TERRIER et PORTE_GROTTES (src/ile-plan.ts). Dans le jeu, le tunnel est un bout de 14 m des 80 du plan.
// Repères : le tunnel part de z = 0 (sous le trou du plancher de la poste) et va vers -z ; la pièce a son origine au milieu et
// le même nord que l'île (-z) : la porte des grottes à l'ouest (-x), le tunnel de la poste à l'est (+x).
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { le_long } from './grottes-relief'
import { bruit } from './relief'
import { nappe } from './matieres'

/** Les teintes du trou de la poste (qg_trou, lot ED1) : le tunnel en est la suite. */
const TERRE = { sombre: new Color('#4A3122'), milieu: new Color('#7A5438'), clair: new Color('#94694A') }
export const RACINE = '#B08A60'
/** La terre creusée : une nappe douce, plus claire en bas des parois, plus sombre à la voûte ; le sol tassé. */
export function terre(c: Color, _p: Vector3, y: number, nb: number, fin: number): void {
  const b = nb * 0.7 + fin * 0.3
  c.copy(TERRE.milieu).lerp(TERRE.clair, b * b * (3 - 2 * b))
  if (y < 0.12) c.lerp(nappe('terre', nb, 1, 1.8), 0.6)
  else c.lerp(TERRE.sombre, 0.55 * Math.min(1, Math.max(0, (y - 0.7) / 1.1)))
}

// ─── Le tunnel ───────────────────────────────────────────────────────────────────────────────────
export const AXE = 0.78
export const TUNNEL_JEU = [[0, 0, 1.0], [0, 0, 0], [0.12, -0.05, -1.4], [0.4, -0.2, -3.2], [-0.2, -0.4, -5.6], [-0.95, -0.5, -8.0], [-0.7, -0.52, -10.2], [0.5, -0.5, -11.8], [2.0, -0.45, -12.6]].map(([x, y, z]) => new Vector3(x, y, z))
const doux = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Son rayon : large sous la poste, plus étroit ensuite ; les deux bouts se ferment. */
export const rayonTunnel = (u: number) => (u < 0.004 || u > 0.996 ? 0.004 : 0.8 + 0.08 * (1 - doux(0.08, 0.2, u)) + 0.08 * Math.sin(u * 23))
/** Le trou de la voûte sous la planche de la poste (l'objet terrier_trappe en cache les bords). */
export const TROU = { y: 1.42, dx: 0.6, dz: 0.6 }
/** La corde-guide : à hauteur de patte, le long de la paroi gauche, d'une boucle sous la poste jusqu'au terrier. */
export function cordeTunnel(): Vector3[] {
  const out: Vector3[] = [], L = new CatmullRomCurve3(TUNNEL_JEU).getLength()
  for (let s = 1.7; s < L - 0.5; s += 0.25) {
    const u = s / L, { p, droite } = le_long(TUNNEL_JEU, u)
    // elle pend un peu entre deux pitons (un tous les huit points, src/souterrain-monde.ts)
    const entre = ((s - 1.7) / 0.25 % 8) / 8
    out.push(p.clone().addScaledVector(droite, -(rayonTunnel(u) - 0.17)).setY(p.y + 0.62 - 0.09 * Math.sin(Math.PI * entre)))
  }
  return out
}

// ─── La pièce ronde ──────────────────────────────────────────────────────────────────────────────
export const PIECE = { r: 2.35, haut: 2.1 }
/** Les deux ouvertures : leur angle vu du milieu (0 : l'est, 90° : le nord), leur demi-largeur, leur hauteur. */
export const OUVERTURES = {
  porte: { angle: (157 * Math.PI) / 180, demi: 0.4, haut: 1.3 },
  tunnel: { angle: (24 * Math.PI) / 180, demi: 0.52, haut: 1.16 },
} as const
/** Un point de la pièce à cet angle et à cette distance du milieu. */
export const enRond = (angle: number, d: number, y = 0) => new Vector3(Math.cos(angle) * d, y, -Math.sin(angle) * d)
/** Le rayon de la pièce à la hauteur y : une paroi un peu ventrue, puis la voûte. */
export function rayonPiece(y: number): number {
  const t = Math.min(1, y / PIECE.haut)
  return PIECE.r * Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), 0.5)
}

/** Les parois, la voûte et le sol. La paroi ne se voit que du dedans : la caméra peut reculer derrière elle. */
export function piece(): Mesh[] {
  const m = 72, n = 22
  const pos: number[] = [], col: number[] = [], c = new Color(), P = new Vector3()
  const sommet = (i: number, j: number): Vector3 => {
    const y = i >= n ? PIECE.haut : PIECE.haut * Math.sin((i / n) * Math.PI / 2)
    const a = ((j % m) / m) * Math.PI * 2, r = rayonPiece(y) * (1 + (bruit(Math.cos(a) * 3.1 + 7, Math.sin(a) * 3.1 + y * 1.7) - 0.5) * 0.09 * Math.min(1, i))
    return enRond(a, r, y)
  }
  const ajouter = (...pts: Vector3[]) => {
    for (const p of pts) {
      terre(c, p, p.y + 0.12, bruit(p.x * 1.1 + 3, p.z * 1.1 + p.y), bruit(p.x * 3 + p.y * 2, p.z * 3))
      pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b)
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = sommet(i, j), b = sommet(i, j + 1), d = sommet(i + 1, j), e = sommet(i + 1, j + 1)
    P.copy(a).add(b).add(d).add(e).multiplyScalar(0.25)
    const angle = Math.atan2(-P.z, P.x)
    if (Object.values(OUVERTURES).some((o) => Math.abs(Math.sin(angle - o.angle)) * PIECE.r < o.demi && Math.cos(angle - o.angle) > 0 && P.y < o.haut)) continue
    ajouter(a, d, b, b, d, e)
  }
  const mur = new BufferGeometry()
  mur.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  mur.setAttribute('color', new BufferAttribute(new Float32Array(col), 3))
  mur.computeVertexNormals()
  // le sol : tassé et presque plat au milieu, il remonte au pied des parois
  const sp: number[] = [], sc: number[] = [], K = 12
  const auSol = (i: number, j: number) => { const d = (i / K) * (PIECE.r + 0.9), a = ((j % m) / m) * Math.PI * 2; const p = enRond(a, d); return p.setY(hauteurPiece(p.x, p.z)) }
  for (let i = 0; i < K; i++) for (let j = 0; j < m; j++) for (const p of [auSol(i, j), auSol(i + 1, j), auSol(i, j + 1), auSol(i, j + 1), auSol(i + 1, j), auSol(i + 1, j + 1)]) {
    terre(c, p, 0, bruit(p.x * 1.3, p.z * 1.3), bruit(p.x * 4, p.z * 4))
    sp.push(p.x, p.y, p.z); sc.push(c.r, c.g, c.b)
  }
  const sol = new BufferGeometry()
  sol.setAttribute('position', new BufferAttribute(new Float32Array(sp), 3))
  sol.setAttribute('color', new BufferAttribute(new Float32Array(sc), 3))
  sol.computeVertexNormals()
  return [mur, sol].map((g, i) => {
    const x = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, side: i ? DoubleSide : undefined }))
    x.receiveShadow = true
    return x
  })
}
/** Le sol de la pièce : plat où l'on marche, un bourrelet de terre au pied des parois, sauf devant les deux ouvertures. */
export function hauteurPiece(x: number, z: number): number {
  const d = Math.hypot(x, z), a = Math.atan2(-z, x)
  const libre = Object.values(OUVERTURES).reduce((k, o) => Math.min(k, Math.cos(a - o.angle) > 0 ? doux(o.demi + 0.05, o.demi + 0.4, Math.abs(Math.sin(a - o.angle)) * d) : 1), 1)
  return libre * 0.14 * doux(PIECE.r - 0.45, PIECE.r - 0.02, d) + (bruit(x * 2, z * 2) - 0.5) * 0.015
}
