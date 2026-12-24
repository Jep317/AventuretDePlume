// Les balançoires de liane des écureuils, en commun (sorti de src/liane.ts au deuxième usage, 24/12) : la liane de la berge
// (src/liane.ts) et la balançoire qui monte dans la forêt des Murmures (src/balancoire-monte.ts). Un bout de bois ou de
// liane, des feuilles, des grains qui volent, un siège à la taille de celui qui s'y assoit, et les mains qui le tiennent.
import { BufferAttribute, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { ton, type Famille } from './matieres'
import type { Personnage } from './personnage'

const HAUT = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1)
export const lisse = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }
export const alea = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }

/** Du crochet, sur la liane, jusqu'au sol du personnage assis dessous (ses pieds). */
export const PEND = 1.32

/** Un bout de bois ou de liane : un tube, plus sombre dessous et par endroits. */
export function branche(pts: Vector3[], r: (u: number) => number, famille: Famille, n = 24, cotes = 8): Mesh {
  const c = new CatmullRomCurve3(pts, false, 'centripetal')
  const g = new TubeGeometry(c, n, 1, cotes)
  const P = g.attributes.position, N = g.attributes.normal, coul = new Float32Array(P.count * 3)
  for (let i = 0; i < P.count; i++) {
    const u = Math.floor(i / (cotes + 1)) / n, k = r(u), m = c.getPointAt(Math.min(1, u))
    const noeud = 1 + 0.12 * Math.sin(u * 19 + (i % (cotes + 1)) * 1.3)
    P.setXYZ(i, m.x + N.getX(i) * k * noeud, m.y + N.getY(i) * k * noeud, m.z + N.getZ(i) * k * noeud)
    const t = ton(famille, 0.45 + 0.3 * N.getY(i) + 0.25 * (alea(i) - 0.5))
    coul.set([t.r, t.g, t.b], i * 3)
  }
  g.setAttribute('color', new BufferAttribute(coul, 3))
  g.computeVertexNormals()
  const M = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }))
  M.castShadow = M.receiveShadow = true
  return M
}
/** Une feuille de saule : longue, pointue, à peine pliée. */
export function feuille(l = 0.075, e = 0.02): BufferGeometry {
  const g = new PlaneGeometry(e, l, 2, 3), P = g.attributes.position
  for (let i = 0; i < P.count; i++) {
    const v = P.getY(i) / l + 0.5
    P.setX(i, P.getX(i) * Math.sin(Math.PI * (0.12 + 0.8 * v)))
    P.setZ(i, Math.abs(P.getX(i)) * 0.5 + 0.12 * l * v * v)
  }
  g.computeVertexNormals()
  return g
}
export const matFeuille = () => new MeshStandardMaterial({ roughness: 0.85, side: DoubleSide })
/** Les teintes des feuilles : du vert de saule, et quelques-unes dorées. */
export const teinte = (i: number): Color => (alea(i * 3.7) < 0.3 ? ton('fleur', 0.34).lerp(ton('feuillage', 0.9), 0.35) : ton('feuillage', 0.45 + 0.55 * alea(i * 1.9)))

/** Des grains qui volent et retombent : les gouttes de la rivière, les feuilles qu'on soulève. */
export class Grains {
  readonly m: InstancedMesh
  private readonly l: { p: Vector3; v: Vector3; t: number; a: number }[] = []
  private rang = 0
  constructor(g: BufferGeometry, mat: MeshStandardMaterial, readonly max: number, readonly poids: number, readonly frein: number, readonly sol: (x: number, z: number) => number, couleur?: (i: number) => Color) {
    this.m = new InstancedMesh(g, mat, max)
    this.m.instanceMatrix.setUsage(DynamicDrawUsage)
    this.m.frustumCulled = false
    this.m.count = 0
    if (couleur) for (let i = 0; i < max; i++) this.m.setColorAt(i, couleur(i))
  }
  jeter(p: Vector3, v: Vector3): void { if (this.l.length < this.max) this.l.push({ p: p.clone(), v, t: 0, a: this.rang++ }) }
  image(dt: number): void {
    const M = new Matrix4(), q = new Quaternion(), un = new Vector3(1, 1, 1), axe = new Vector3()
    for (let i = this.l.length - 1; i >= 0; i--) {
      const g = this.l[i]
      g.t += dt
      g.v.y -= this.poids * dt
      g.v.multiplyScalar(Math.max(0, 1 - this.frein * dt))
      g.p.addScaledVector(g.v, dt)
      if (this.frein > 0) { g.p.x += Math.sin(g.t * 5 + g.a) * 0.25 * dt; g.p.z += Math.cos(g.t * 4 + g.a * 2) * 0.25 * dt }
      if (g.p.y < this.sol(g.p.x, g.p.z) || g.t > 6) this.l.splice(i, 1)
    }
    this.l.forEach((g, i) => {
      axe.set(alea(g.a) - 0.5, alea(g.a + 7) - 0.5, alea(g.a + 13) - 0.5).normalize()
      this.m.setMatrixAt(i, M.compose(g.p, q.setFromAxisAngle(axe, g.t * 4 + g.a), un))
    })
    this.m.count = this.l.length
    this.m.instanceMatrix.needsUpdate = true
  }
}

/** La taille de la balançoire de chacun : les brins passent à côté de ses épaules, l'assise sous son ventre. */
export interface Gabarit { demi: number; assise: number; main: number }
export function gabarit(b: Personnage): Gabarit {
  const V = b.fiche.volumes.filter((v) => v.k === 'e' && v.genre === 'corps')
  const large = Math.max(...V.filter((v) => ['hips', 'chest', 'head'].includes(v.os)).map((v) => Math.abs(v.c![0]) + (v.r as number[])[0]))
  const bas = Math.min(...V.filter((v) => v.os === 'hips').map((v) => v.c![1] - (v.r as number[])[1]))
  return { demi: large + 0.055, assise: bas, main: b.fiche.bras.L.epaule[1] + 0.06 }
}

/** Le siège : le crochet (l'origine, posé sur la liane), la traverse, les deux brins feuillus et la planchette. */
export function siege(g: Gabarit): Group {
  const G = new Group(), y = (h: number) => h - PEND, bois = (h: number) => ton('bois', h)
  // Le crochet : une fourche de bois posée sur la liane ; la traverse ; les deux brins ; la planchette.
  G.add(branche([new Vector3(0, -0.02, -0.045), new Vector3(0, 0.035, -0.03), new Vector3(0, 0.045, 0.015), new Vector3(0, -0.02, 0.035), new Vector3(0, y(1.17), 0)], () => 0.014, 'bois', 16, 7))
  G.add(branche([new Vector3(-g.demi - 0.03, y(1.15), 0), new Vector3(0, y(1.17), 0), new Vector3(g.demi + 0.03, y(1.15), 0)], () => 0.016, 'bois', 12, 7))
  for (const c of [-1, 1]) G.add(branche([new Vector3(c * g.demi, y(1.17), 0), new Vector3(c * (g.demi + 0.006), y(0.8), 0.004), new Vector3(c * g.demi, y(0.45), 0), new Vector3(c * g.demi, y(g.assise - 0.04), 0)], () => 0.0095, 'feuillage', 18, 6))
  const planche = new Mesh(new CylinderGeometry(0.055, 0.055, 2 * g.demi + 0.05, 12).rotateZ(Math.PI / 2).scale(1, 0.24, 1), new MeshStandardMaterial({ color: bois(0.85), roughness: 0.9 }))
  planche.position.y = y(g.assise - 0.0142)
  planche.castShadow = true
  G.add(planche)
  // Des feuilles sur les brins.
  const f = new InstancedMesh(feuille(0.06, 0.02), matFeuille(), 14)
  for (let i = 0; i < 14; i++) {
    const c = i % 2 ? 1 : -1
    f.setMatrixAt(i, new Matrix4().compose(new Vector3(c * (g.demi + 0.015), y(0.62 + 0.5 * alea(i + 3)), 0), new Quaternion().setFromAxisAngle(HAUT, alea(i) * 6).multiply(new Quaternion().setFromAxisAngle(X, 1.9)), new Vector3(1, 1, 1)))
    f.setColorAt(i, teinte(i))
  }
  G.add(f)
  return G
}
/** Une main tient le brin de son côté (après la vie du personnage). */
export function tenirBrin(b: Personnage, g: Gabarit, c: 'L' | 'R'): void {
  const s = c === 'L' ? 1 : -1, m = b.fiche.mains[c], r = 0.0095
  const centre = new Vector3(s * (g.demi + m.demiEpaisseur + r + 0.002), g.main, 0)
  b.poserMain(c, centre, b.repereMain(new Vector3(0, 0.25, 1), new Vector3(-s, 0, 0)), new Vector3(s * 0.8, -0.6, -0.35))
  b.fermer(c, { doigts: m.chaine.map(() => 0.8), pouce: 0.6 })
}
/** S'asseoir sur le siège. */
export function asseoirSurSiege(b: Personnage, g: Gabarit): void {
  const P = b.fiche.pieds, pied = (c: 'L' | 'R') => new Vector3(P[c].cheville[0], P[c].cheville[1] + 0.03, P[c].cheville[2] + 0.13)
  b.asseoir({ hauteur: g.assise, pieds: { L: pied('L'), R: pied('R') }, dos: 0.05 })
}
