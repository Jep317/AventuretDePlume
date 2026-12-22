// Glisser le long d'une liane avec Noisette et Moka (demande de Jérémie, 22/12), propre à la berge aux saules : une
// liane tendue par les écureuils du haut de la berge jusqu'à la grève du radeau, en passant au-dessus de la rivière.
// Chacun s'assoit dans une balançoire de liane (une planchette, deux brins, un crochet de bois) ; ils filent l'un
// derrière l'autre, les pieds frôlent l'eau, un toucher fait tourner la balançoire de Plume comme une toupie, et tout
// le monde saute dans un tas de feuilles : Moka la tête la première, Plume assise, Noisette debout. Ce module tient la
// liane, qui est où à chaque image, la caméra qui suit, l'eau et les feuilles ; la page (pont.ts) dit quand et fait
// parler. Rien n'est jugé, on ne peut pas tomber, l'enfant peut recommencer.
import { BufferAttribute, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage, Group, IcosahedronGeometry, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, TubeGeometry, Vector2, Vector3, type BufferGeometry } from 'three'
import { jouerSon } from './farces'
import { ton, type Famille } from './matieres'
import type { Personnage } from './personnage'

const HAUT = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1)
const lisse = (u: number) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }
const alea = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }

/** Du crochet, sur la liane, jusqu'au sol du personnage assis dessous (ses pieds). */
export const PEND = 1.32
/** La liane (les crochets) : du haut de la berge, au-dessus de l'eau, jusqu'au bord de la grève. */
export const LIANE = new CatmullRomCurve3(([
  [-5.6, 1.9, 5.0], [-4.55, 1.12, 6.2], [-3.0, 0.2, 7.7], [-1.55, -0.27, 9.6], [-1.3, -0.35, 11.2], [-1.75, -0.2, 12.8], [-3.2, 0.2, 14.05], [-4.9, 0.72, 14.75],
] as [number, number, number][]).map((p) => new Vector3(...p)), false, 'centripetal')
/** Où attendent les trois balançoires (m le long de la liane) : Moka devant, Plume, Noisette. */
const ATTENTE = [2.05, 1.25, 0.45]
/** L'ordre du départ (s), où l'on saute (m), où les balançoires vides s'arrêtent (m). */
const DECALE = [0, 0.35, 0.8]
const SAUT = 10.35
const GARE = [12.3, 11.5, 10.7]
const VITESSE = 1.75
/** Le tas de feuilles sur la grève, et où chacun y tombe. */
export const TAS = { x: -3.25, z: 13.4, r: 0.82, h: 0.42 }
const CHUTES: [number, number][] = [[-3.08, 13.06], [-3.42, 13.68], [-3.9, 12.6]]
const VOL = 0.8

/** Un bout de bois ou de liane : un tube, plus sombre dessous et par endroits. */
function branche(pts: Vector3[], r: (u: number) => number, famille: Famille, n = 24, cotes = 8): Mesh {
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
function feuille(l = 0.075, e = 0.02): BufferGeometry {
  const g = new PlaneGeometry(e, l, 2, 3), P = g.attributes.position
  for (let i = 0; i < P.count; i++) {
    const v = P.getY(i) / l + 0.5
    P.setX(i, P.getX(i) * Math.sin(Math.PI * (0.12 + 0.8 * v)))
    P.setZ(i, Math.abs(P.getX(i)) * 0.5 + 0.12 * l * v * v)
  }
  g.computeVertexNormals()
  return g
}
const matFeuille = () => new MeshStandardMaterial({ roughness: 0.85, side: DoubleSide })
/** Les teintes des feuilles : du vert de saule, et quelques-unes dorées. */
const teinte = (i: number): Color => (alea(i * 3.7) < 0.3 ? ton('fleur', 0.34).lerp(ton('feuillage', 0.9), 0.35) : ton('feuillage', 0.45 + 0.55 * alea(i * 1.9)))

/** Des grains qui volent et retombent : les gouttes de la rivière, les feuilles qu'on soulève. */
class Grains {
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
interface Gabarit { demi: number; assise: number; main: number }
function gabarit(b: Personnage): Gabarit {
  const V = b.fiche.volumes.filter((v) => v.k === 'e' && v.genre === 'corps')
  const large = Math.max(...V.filter((v) => ['hips', 'chest', 'head'].includes(v.os)).map((v) => Math.abs(v.c![0]) + (v.r as number[])[0]))
  const bas = Math.min(...V.filter((v) => v.os === 'hips').map((v) => v.c![1] - (v.r as number[])[1]))
  return { demi: large + 0.055, assise: bas, main: b.fiche.bras.L.epaule[1] + 0.06 }
}

type Phase = 'debout' | 'assis' | 'glisse' | 'vol' | 'feuilles' | 'sortie'
class Balancoire {
  readonly groupe = new Group()
  phase: Phase = 'debout'
  s: number
  v = 0
  readonly g: Gabarit
  roulis = 0; vRoulis = 0; tangage = 0; vTangage = 0
  toupie = 0                       // ce qui reste à tourner (rad)
  t = 0
  readonly depart = new Vector3()
  readonly qDepart = new Quaternion()

  constructor(readonly b: Personnage, readonly rang: number) {
    this.s = ATTENTE[rang]
    const g = this.g = gabarit(b), y = (h: number) => h - PEND, bois = (h: number) => ton('bois', h)
    // Le crochet : une fourche de bois posée sur la liane ; la traverse ; les deux brins ; la planchette.
    this.groupe.add(branche([new Vector3(0, -0.02, -0.045), new Vector3(0, 0.035, -0.03), new Vector3(0, 0.045, 0.015), new Vector3(0, -0.02, 0.035), new Vector3(0, y(1.17), 0)], () => 0.014, 'bois', 16, 7))
    this.groupe.add(branche([new Vector3(-g.demi - 0.03, y(1.15), 0), new Vector3(0, y(1.17), 0), new Vector3(g.demi + 0.03, y(1.15), 0)], () => 0.016, 'bois', 12, 7))
    for (const c of [-1, 1]) this.groupe.add(branche([new Vector3(c * g.demi, y(1.17), 0), new Vector3(c * (g.demi + 0.006), y(0.8), 0.004), new Vector3(c * g.demi, y(0.45), 0), new Vector3(c * g.demi, y(g.assise - 0.04), 0)], () => 0.0095, 'feuillage', 18, 6))
    const planche = new Mesh(new CylinderGeometry(0.055, 0.055, 2 * g.demi + 0.05, 12).rotateZ(Math.PI / 2).scale(1, 0.24, 1), new MeshStandardMaterial({ color: bois(0.85), roughness: 0.9 }))
    planche.position.y = y(g.assise - 0.0142)
    planche.castShadow = true
    this.groupe.add(planche)
    // Des feuilles sur les brins.
    const f = new InstancedMesh(feuille(0.06, 0.02), matFeuille(), 14)
    for (let i = 0; i < 14; i++) {
      const c = i % 2 ? 1 : -1
      f.setMatrixAt(i, new Matrix4().compose(new Vector3(c * (g.demi + 0.015), y(0.62 + 0.5 * alea(i + 3)), 0), new Quaternion().setFromAxisAngle(HAUT, alea(i) * 6).multiply(new Quaternion().setFromAxisAngle(X, 1.9)), new Vector3(1, 1, 1)))
      f.setColorAt(i, teinte(i))
    }
    this.groupe.add(f)
  }
  /** Où sont les pieds du personnage assis, et comment il est tourné. */
  place(): Vector3 { return new Vector3(0, -PEND, 0).applyQuaternion(this.groupe.quaternion).add(this.groupe.position) }
}

export class Liane {
  readonly groupe = new Group()
  /** En route : de l'instant où l'on part à celui où les trois sont dans les feuilles. */
  enRoute = false
  toupies = 0
  readonly long = LIANE.getLength()
  readonly balancoires: Balancoire[]
  private temps = 0
  private fini: (() => void) | null = null
  private readonly gouttes: Grains
  private readonly feuilles: Grains
  private oeil: Vector3 | null = null
  private vise = new Vector3()
  private dernierPlouf = -9
  private readonly suivi = new Vector3()
  private chute = -1
  private sorties = new Map<Balancoire, { a: Vector3; q: Quaternion; tenir: () => void }>()

  /** `gens` : Moka, Plume, Noisette (l'ordre sur la liane) ; `sol` : le terrain ; `niveau` : l'eau. */
  constructor(gens: [Personnage, Personnage, Personnage], readonly sol: (x: number, z: number) => number, readonly niveau: (z: number) => number) {
    LIANE.arcLengthDivisions = 400
    const G = this.groupe
    // La liane : un gros brin et un fin qui s'enroule autour, des feuilles tout du long.
    const n = 90, pts = Array.from({ length: n + 1 }, (_, i) => LIANE.getPointAt(i / n))
    G.add(branche(pts, () => 0.017, 'feuillage', 160, 7))
    G.add(branche(pts.map((p, i) => p.clone().add(new Vector3(0, Math.cos(i * 1.1), Math.sin(i * 1.1)).multiplyScalar(0.02))), () => 0.007, 'bois', 260, 5))
    const nf = 150, F = new InstancedMesh(feuille(0.09, 0.026), matFeuille(), nf)
    for (let i = 0; i < nf; i++) {
      const p = LIANE.getPointAt((i + alea(i)) / (nf + 1))
      const q = new Quaternion().setFromAxisAngle(HAUT, alea(i + 5) * 6.3).multiply(new Quaternion().setFromAxisAngle(X, 1.7 + 0.9 * alea(i + 9)))
      F.setMatrixAt(i, new Matrix4().compose(p.add(new Vector3(0, -0.05, 0).applyQuaternion(q).setY(-0.02)), q, new Vector3(1, 1, 1).multiplyScalar(0.7 + 0.6 * alea(i + 2))))
      F.setColorAt(i, teinte(i))
    }
    F.castShadow = true
    G.add(F)
    this.supports()
    this.tasDeFeuilles()
    this.balancoires = gens.map((b, i) => new Balancoire(b, i))
    for (const x of this.balancoires) { G.add(x.groupe); this.accrocher(x, 0, 0) }
    this.gouttes = new Grains(new IcosahedronGeometry(0.014, 0), new MeshStandardMaterial({ color: '#E4F6FF', roughness: 0.2, transparent: true, opacity: 0.9 }), 140, 5.5, 0, (_, z) => niveau(z) - 0.02)
    this.feuilles = new Grains(feuille(), matFeuille(), 120, 2.2, 1.6, (x, z) => Math.max(sol(x, z), niveau(z)), teinte)
    G.add(this.gouttes.m, this.feuilles.m)
  }

  /** Ce qui tient la liane : une fourche en haut de la berge, un vieux saule penché dans l'eau, une fourche en bas. */
  private supports(): void {
    const A = LIANE.getPointAt(0), B = LIANE.getPointAt(1), au = (x: number, z: number, y = -0.25) => new Vector3(x, this.sol(x, z) + y, z)
    const fourche = (H: Vector3, pied: Vector3, cote: Vector3) => {
      const col = H.clone().add(new Vector3(0, -0.16, 0))
      this.groupe.add(branche([pied, pied.clone().lerp(col, 0.55).add(new Vector3(0.05, 0, 0.03)), col, H.clone().addScaledVector(cote, 0.1).add(new Vector3(0, 0.16, 0))], (u) => 0.07 - 0.04 * u, 'bois', 26, 10))
      this.groupe.add(branche([col.clone().add(new Vector3(0, -0.06, 0)), H.clone().addScaledVector(cote, -0.07), H.clone().addScaledVector(cote, -0.15).add(new Vector3(0, 0.17, 0))], (u) => 0.036 - 0.016 * u, 'bois', 12, 8))
      // la liane fait deux tours autour de la fourche
      this.groupe.add(branche(Array.from({ length: 26 }, (_, i) => { const a = i * 0.5; return col.clone().add(new Vector3(Math.cos(a) * 0.058, 0.05 + i * 0.0045, Math.sin(a) * 0.058)) }), () => 0.013, 'feuillage', 50, 6))
    }
    fourche(A, au(A.x - 0.12, A.z - 0.1), new Vector3(0.9, 0, -0.45).normalize())
    fourche(B, au(B.x - 0.1, B.z + 0.12), new Vector3(0.4, 0, 0.9).normalize())
    // Le vieux saule penché : son pied au bord de l'eau, côté berge ; il se courbe au-dessus de la rivière et une de ses
    // branches porte la liane (côté berge : il ne passe jamais devant la caméra, qui suit de l'eau).
    const T = LIANE.getPointAt(0.5), px = -3.95, pz = 8.45
    const coude = new Vector3(-2.45, T.y + 0.62, 9.35), bout = new Vector3(T.x, T.y + 0.22, T.z), fin = new Vector3(T.x + 0.55, T.y + 0.45, T.z + 0.25)
    this.groupe.add(branche([au(px, pz), new Vector3(-3.75, -0.95, 8.5), new Vector3(-3.2, -0.2, 8.85), coude, bout, fin], (u) => 0.13 * (1 - u) + 0.022, 'bois', 48, 10))
    this.groupe.add(branche([coude, coude.clone().add(new Vector3(-0.1, 0.45, 0.05)), coude.clone().add(new Vector3(0.2, 0.95, -0.1))], (u) => 0.06 - 0.042 * u, 'bois', 16, 8))
    this.groupe.add(branche([bout.clone().add(new Vector3(0, 0.03, 0)), bout.clone().add(new Vector3(0.03, -0.1, 0.02)), T.clone()], () => 0.012, 'feuillage', 8, 6))
    // Ses rameaux qui pleurent, en feuilles.
    const n = 420, F = new InstancedMesh(feuille(0.1, 0.024), matFeuille(), n), haut = coude.clone().add(new Vector3(0.2, 0.95, -0.1))
    for (let i = 0; i < n; i++) {
      const r = i % 14, a = r * 2.4, k = Math.floor(i / 14) / 30, source = r < 10 ? haut : fin, l = r < 10 ? 0.5 : 0.22, h = r < 10 ? 0.75 : 0.2
      const p = source.clone().add(new Vector3(Math.cos(a) * l * lisse(k * 2.2), 0.16 * Math.sin(Math.min(1, k * 2.5) * Math.PI) - h * k * k, Math.sin(a) * l * lisse(k * 2.2)))
      F.setMatrixAt(i, new Matrix4().compose(p, new Quaternion().setFromAxisAngle(HAUT, a + 2 * alea(i)).multiply(new Quaternion().setFromAxisAngle(X, 2.5 + 0.6 * alea(i + 1))), new Vector3(1, 1, 1)))
      F.setColorAt(i, teinte(i))
    }
    F.castShadow = true
    this.groupe.add(F)
  }

  private tasDeFeuilles(): void {
    const y = (x: number, z: number) => this.sol(x, z), P = TAS
    const h = (r: number) => P.h * (1 - lisse(r / P.r))
    const dome = new LatheGeometry(Array.from({ length: 10 }, (_, i) => new Vector2(Math.max(0.001, (i / 9) * P.r), h((i / 9) * P.r) - 0.03)), 28)
    const Q = dome.attributes.position
    for (let i = 0; i < Q.count; i++) Q.setY(i, Q.getY(i) + y(P.x + Q.getX(i), P.z + Q.getZ(i)) + 0.02 * (alea(i) - 0.5))
    dome.computeVertexNormals()
    const D = new Mesh(dome, new MeshStandardMaterial({ color: ton('feuillage', 0.8), roughness: 1, side: DoubleSide }))
    D.position.set(P.x, 0, P.z)
    D.receiveShadow = true
    this.groupe.add(D)
    const n = 1300, F = new InstancedMesh(feuille(0.1, 0.034), matFeuille(), n)
    for (let i = 0; i < n; i++) {
      const r = P.r * 1.12 * Math.sqrt(alea(i)), a = i * 2.39996, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r
      const q = new Quaternion().setFromAxisAngle(HAUT, alea(i + 1) * 6.3).multiply(new Quaternion().setFromAxisAngle(X, -Math.PI / 2 + 0.9 * (alea(i + 2) - 0.4)))
      F.setMatrixAt(i, new Matrix4().compose(new Vector3(x, y(x, z) + h(Math.min(r, P.r)) + 0.012, z), q, new Vector3(1, 1, 1)))
      F.setColorAt(i, teinte(i).lerp(ton('herbe', 0.95), 0.35))
    }
    F.receiveShadow = true
    this.groupe.add(F)
  }

  /** Pose une balançoire sur la liane (à s m du haut), penchée de son élan, tournée par la toupie. */
  private accrocher(x: Balancoire, t: number, toupie: number): void {
    const u = Math.min(1, x.s / this.long), p = LIANE.getPointAt(u), d = LIANE.getTangentAt(u)
    x.groupe.position.copy(p)
    const cap = Math.atan2(d.x, d.z)
    const berce = 0.025 * Math.sin(t * 1.7 + x.rang * 2)
    x.groupe.quaternion.setFromAxisAngle(HAUT, cap)
      .multiply(new Quaternion().setFromAxisAngle(Z, x.roulis + berce))
      .multiply(new Quaternion().setFromAxisAngle(X, x.tangage))
      .multiply(new Quaternion().setFromAxisAngle(HAUT, toupie))
  }

  /** Où sauter pour s'asseoir : l'assise de chacun (0 Moka, 1 Plume, 2 Noisette), et son cap. */
  siege(i: number): { p: Vector3; lacet: number } {
    const d = LIANE.getTangentAt(this.balancoires[i].s / this.long)
    return { p: this.balancoires[i].place(), lacet: Math.atan2(d.x, d.z) }
  }
  asseoir(i: number): void {
    const x = this.balancoires[i], P = x.b.fiche.pieds
    x.phase = 'assis'
    x.vTangage = 0.5
    const pied = (c: 'L' | 'R') => new Vector3(P[c].cheville[0], P[c].cheville[1] + 0.03, P[c].cheville[2] + 0.13)
    x.b.asseoir({ hauteur: x.g.assise, pieds: { L: pied('L'), R: pied('R') }, dos: 0.05 })
  }
  /** Les balançoires sont revenues en haut (dans le noir). */
  ramener(): void { for (const x of this.balancoires) { x.phase = 'debout'; x.s = ATTENTE[x.rang]; x.v = 0 } }

  /** Tout le monde est assis : on lâche. Tenue quand les trois sont dans les feuilles. */
  partir(): Promise<void> {
    this.temps = 0
    this.toupies = 0
    this.enRoute = true
    this.oeil = null
    this.chute = -1
    jouerSon('fiou')
    for (const x of this.balancoires) { x.phase = 'assis'; x.v = 0 }
    return new Promise((r) => (this.fini = r))
  }
  /** Un toucher pendant la glissade : la balançoire de Plume fait un tour complet (deux au plus d'avance). */
  toupie(): boolean {
    const x = this.balancoires[1]
    if (x.phase !== 'glisse' || x.toupie > Math.PI * 2 || x.s > SAUT - 1.1) return false
    x.toupie += Math.PI * 2
    this.toupies++
    jouerSon('boing')
    for (let i = 0; i < 8; i++) this.feuilles.jeter(x.groupe.position, new Vector3(alea(i + this.temps) - 0.5, 0.5 * alea(i), alea(i * 3 + this.temps) - 0.5).multiplyScalar(1.8))
    return true
  }

  /** La caméra qui suit Plume, de l'eau : devant elle un peu, la berge et la colline derrière ; puis le tas de feuilles. */
  vue(depuis: number[], dt: number): number[] {
    const x = this.balancoires[1]
    if (x.phase === 'glisse' || x.phase === 'assis') this.suivi.copy(x.place())
    const p = this.suivi, bas = lisse((x.s - (SAUT - 3)) / 2.8), k = this.chute < 0 ? 0 : lisse(this.chute / 1.5)
    if (x.phase !== 'glisse' && x.phase !== 'assis') this.chute = Math.max(0, this.chute) + dt
    // De côté : les trois balançoires à la file dans l'image ; à la fin, on passe sous la liane, face au tas.
    const oeil = p.clone().add(new Vector3(2.75, 0.85, 1.35 - 2.4 * bas)).lerp(new Vector3(-1.05, -0.62, 11.95), k)
    const vise = p.clone().add(new Vector3(0.1, 0.62, 0.1)).lerp(new Vector3(TAS.x + 0.1, -1.08, TAS.z - 0.12), Math.max(k, 0.5 * bas))
    if (!this.oeil) { this.oeil = new Vector3().fromArray(depuis); this.vise.fromArray(depuis, 3) }
    const a = 1 - Math.exp(-dt * (this.temps < 1.2 ? 2.2 : 3.6))
    this.oeil.lerp(oeil, a)
    this.vise.lerp(vise, Math.min(1, a * 1.5))
    return [...this.oeil.toArray(), ...this.vise.toArray()]
  }

  /** L'image, avant que les personnages ne bougent. */
  image(t: number, dt: number): void {
    if (this.enRoute) this.temps += dt
    for (const x of this.balancoires) {
      if (this.enRoute && x.phase === 'assis' && this.temps >= DECALE[x.rang]) x.phase = 'glisse'
      const avant = x.v
      if (x.phase === 'glisse') {
        x.v = Math.min(VITESSE, x.v + 1.0 * dt)
        x.s += x.v * dt
        if (x.s >= SAUT) this.sauter(x)
      } else if (this.enRoute || x.s > SAUT - 0.01) {
        // vide : elle roule encore un peu, jusqu'à sa place au bout
        if (x.phase !== 'assis') { const r = GARE[x.rang] - x.s; x.v = Math.max(0, Math.min(x.v, r * 2.2)); x.s += x.v * dt }
      }
      // L'élan : elle penche en arrière quand ça part, vers le dehors dans le virage, puis elle se berce.
      const u = Math.min(0.995, x.s / this.long), d0 = LIANE.getTangentAt(Math.max(0, u - 0.012)), d1 = LIANE.getTangentAt(Math.min(1, u + 0.012))
      let tourne = Math.atan2(d1.x, d1.z) - Math.atan2(d0.x, d0.z)
      tourne = Math.atan2(Math.sin(tourne), Math.cos(tourne)) / (0.024 * this.long)
      const acc = dt > 0 ? (x.v - avant) / dt : 0
      const pas = Math.min(dt, 0.05), viseR = Math.max(-0.4, Math.min(0.4, 0.22 * x.v * x.v * tourne)), viseT = Math.max(-0.25, Math.min(0.25, 0.14 * acc))
      x.vRoulis += (30 * (viseR - x.roulis) - 3.2 * x.vRoulis) * pas; x.roulis += x.vRoulis * pas
      x.vTangage += (30 * (viseT - x.tangage) - 2.6 * x.vTangage) * pas; x.tangage += x.vTangage * pas
      if (x.toupie > 0) x.toupie = Math.max(0, x.toupie - dt * (2.5 + 1.6 * x.toupie))
      this.accrocher(x, t, x.toupie)
      if (x.phase === 'assis' || x.phase === 'glisse') { x.b.racine.position.copy(x.place()); x.b.racine.quaternion.copy(x.groupe.quaternion) }
      if (x.phase === 'glisse') this.eau(x, dt)
      if (x.phase === 'vol') this.voler(x, dt)
      if (x.phase === 'feuilles') x.t += dt
      if (x.phase === 'sortie') this.enSortir(x, dt)
    }
    this.gouttes.image(dt)
    this.feuilles.image(dt)
    if (this.enRoute && this.balancoires.every((x) => x.phase === 'feuilles')) { this.enRoute = false; const f = this.fini; this.fini = null; f?.() }
  }

  /** Les pieds qui frôlent la rivière : deux gerbes de gouttes. */
  private eau(x: Balancoire, dt: number): void {
    const p = x.b.racine.position, y = this.niveau(p.z)
    if (p.y - y > 0.06 || this.sol(p.x, p.z) > y) return
    if (this.temps - this.dernierPlouf > 1.1) { this.dernierPlouf = this.temps; jouerSon('plouf') }
    const d = LIANE.getTangentAt(Math.min(1, x.s / this.long)), cote = new Vector3(d.z, 0, -d.x)
    const n = Math.min(4, Math.ceil(dt * 90))
    for (let i = 0; i < n; i++) {
      const a = alea(this.temps * 91 + i * 3 + x.rang), c = i % 2 ? 1 : -1
      this.gouttes.jeter(new Vector3(p.x, y + 0.01, p.z).addScaledVector(cote, 0.08 * c).addScaledVector(d, 0.12), cote.clone().multiplyScalar(c * (0.25 + 0.6 * a)).addScaledVector(d, 0.5).add(new Vector3(0, 0.8 + 1.1 * alea(a * 77), 0)))
    }
  }

  private sauter(x: Balancoire): void {
    x.phase = 'vol'
    x.t = 0
    x.depart.copy(x.b.racine.position)
    x.qDepart.copy(x.b.racine.quaternion)
    x.toupie = 0
    x.vTangage -= 1.6
    if (x.rang !== 1) x.b.asseoir(null)
    jouerSon('fiou')
  }
  /** Le saut : un arc jusqu'au tas ; Moka fait la culbute et finit la tête dans les feuilles. */
  private voler(x: Balancoire, dt: number): void {
    x.t += dt
    const k = Math.min(1, x.t / VOL), [cx, cz] = CHUTES[x.rang], y = this.sol(cx, cz)
    const fin = new Vector3(cx, y + [0.86, 0.12, 0.02][x.rang], cz)
    const p = x.b.racine.position.lerpVectors(x.depart, fin, k)
    p.y += 4 * k * (1 - k) * 0.42
    // de face pour qui regarde de l'eau ; Moka bascule en avant
    const face = new Quaternion().setFromAxisAngle(HAUT, [1.9, 1.75, 1.7][x.rang])
    if (x.rang === 0) face.multiply(new Quaternion().setFromAxisAngle(X, Math.PI * lisse(k * 1.05)))
    x.b.racine.quaternion.copy(x.qDepart).slerp(face, lisse(k * 2.5))
    if (k < 1) return
    x.phase = 'feuilles'
    x.t = 0
    if (x.rang !== 2) {
      jouerSon('pouf')
      for (let i = 0; i < 38; i++) {
        const a = i * 2.39996, h = alea(i + x.rang * 50)
        this.feuilles.jeter(new Vector3(cx + Math.cos(a) * 0.15, y + 0.3, cz + Math.sin(a) * 0.15), new Vector3(Math.cos(a) * (0.6 + h), 1.3 + 1.5 * h, Math.sin(a) * (0.6 + h)))
      }
    }
  }

  /** Après la vie de chacun (vivre) : les mains tiennent les brins ; Moka, la tête dans les feuilles, bat des jambes. */
  apres(): void {
    for (const x of this.balancoires) {
      const b = x.b
      if (x.phase === 'vol' || x.phase === 'feuilles') {
        if (x.rang === 0) for (const [os, s] of [['thighL', 1], ['thighR', -1]] as const) b.ajouter(os, X, -0.25 + s * 0.55 * Math.sin((x.t + (x.phase === 'vol' ? 0 : VOL)) * 11))
        continue
      }
      if (x.phase === 'debout' || x.phase === 'sortie') continue
      // Moka lève un bras quand ça file (il ne tient que d'une main) ; les autres tiennent des deux.
      for (const c of ['L', 'R'] as const) {
        const s = c === 'L' ? 1 : -1
        if (x.rang === 0 && c === 'R' && x.phase === 'glisse') {
          const e = b.fiche.bras.R.epaule, va = 0.05 * Math.sin(this.temps * 9)
          b.poserMain('R', new Vector3(e[0] - 0.13, e[1] + 0.17, 0.12 + va), b.repereMain(new Vector3(-0.35 + va * 3, 1, 0.15), Z), new Vector3(-1, -0.2, 0))
          continue
        }
        const m = b.fiche.mains[c], r = 0.0095
        const centre = new Vector3(s * (x.g.demi + m.demiEpaisseur + r + 0.002), x.g.main, 0)
        b.poserMain(c, centre, b.repereMain(new Vector3(0, 0.25, 1), new Vector3(-s, 0, 0)), new Vector3(s * 0.8, -0.6, -0.35))
        b.fermer(c, { doigts: m.chaine.map(() => 0.8), pouce: 0.6 })
      }
      b.racine.updateMatrixWorld(true)
    }
  }
  /** Sortir du tas : un saut jusqu'à `ou` (ou sur place, sur le sol), la tête en haut. La page reprend ensuite la main. */
  sortir(i: number, ou?: Vector3): Promise<void> {
    const x = this.balancoires[i], p = x.b.racine.position
    x.phase = 'sortie'
    x.t = 0
    x.depart.copy(p)
    x.qDepart.copy(x.b.racine.quaternion)
    x.b.asseoir(null)
    return new Promise((tenir) => this.sorties.set(x, { a: ou?.clone() ?? new Vector3(p.x, this.sol(p.x, p.z), p.z), q: new Quaternion().setFromAxisAngle(HAUT, 1.75), tenir }))
  }
  private enSortir(x: Balancoire, dt: number): void {
    const o = this.sorties.get(x)!
    x.t += dt
    const k = Math.min(1, x.t / 0.6)
    x.b.racine.position.lerpVectors(x.depart, o.a, lisse(k)).y += 4 * k * (1 - k) * 0.35
    x.b.racine.quaternion.copy(x.qDepart).slerp(o.q, lisse(k * 1.1))
    if (k < 1) return
    this.sorties.delete(x)
    this.relever(x.rang)
    o.tenir()
  }
  /** La page reprend la main (racine droite, debout). */
  relever(i: number): void { const x = this.balancoires[i]; x.phase = 'debout'; x.b.asseoir(null); x.b.racine.rotation.set(0, 1.75, 0) }
}
