import { AmbientLight, BackSide, BufferAttribute, CanvasTexture, CircleGeometry, Color, DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, NearestFilter, PlaneGeometry, PointLight, SphereGeometry, SRGBColorSpace, type Object3D } from 'three'
import type { Choice, Deco, FurnitureId } from '../../house/catalog'
import { F, Modele, bruit, hasard, matiere, melange, type V3 } from '../modeler'
import { VERTS, barriere, buisson, champignon, coeur, fleur, fleurs, arbreRond, peuplier, sapin, toitTuiles } from '../nature'
import { vignette } from '../effets'
import { BASSIN, COUPE, ETAGE, FEU, FOND, HP, MEUBLES, TABLE, canard, couette, gonfler } from './meubles'
import { carrelage, ciel, papier, parquet, tableau, tapis } from './textures'

/** Le potager magique et le buisson des cachettes. */
export const POTAGER = { x: 4.75, z: 1.7 }
export const BUISSON = { x: 5.9, z: 0.2 }
export const COFFRE = { x: 3.0, z: -0.85 }
export const FENETRE = { x: 1.95, z: FOND }
export const RIDEAU = { x: -1.35, z: FOND }
const L = 3.37 // demi-largeur de la maison
const MIL = 0.07

const plan = (l: number, h: number, map: MeshStandardMaterial['map'], p: V3, r: V3 = [0, 0, 0], rugosite = 0.95): Mesh => {
  const m = new Mesh(new PlaneGeometry(l, h), new MeshStandardMaterial({ map, roughness: rugosite }))
  m.position.set(...p)
  m.rotation.set(...r)
  m.receiveShadow = true
  return m
}

/** La maison et son jardin. Les meubles de la boutique se changent un à un (`decorer`). */
export class Decor {
  readonly racine = new Group()
  private readonly meubles = new Map<string, { v: string; o: Object3D }>()
  couette!: Mesh
  balancoire!: Object3D
  readonly flammes: Mesh[] = []
  private readonly feu = new PointLight('#ff9a4a', 3, 3.4, 1.6)
  private readonly lampes: PointLight[] = []
  private readonly halos: Mesh[] = []
  private readonly soleil = new DirectionalLight('#fff0d4', 2.7)
  private readonly hemi = new HemisphereLight('#eaf6ff', '#e6c9a0', 1.35)
  private readonly doux = new AmbientLight('#fff4e4', 0.55)
  private readonly appoint = new DirectionalLight('#fff6ea', 0.8)
  private readonly dome: Mesh
  private readonly astre = new Group()
  private readonly nuages: Object3D[] = []
  private readonly etoiles = new Group()
  private readonly vitres: Mesh[] = []
  readonly poissons: Group[] = []
  readonly canards: Group[] = []
  private jet: Mesh | null = null
  private readonly eau: Mesh
  readonly plante = new Group()
  readonly boule = new Group()
  /** Combien le dormeur gonfle la couette, le feu, etc. : la scène les règle. */
  bosse = 0
  braise = 1
  /** Hauteur des fleurs arrosées (1 : normale). */
  readonly parterre = new Group()
  nuit = false

  constructor(deco: Deco, nuit: boolean) {
    this.dome = new Mesh(new SphereGeometry(40, 24, 16), new MeshBasicMaterial({ side: BackSide, depthWrite: false, fog: false }))
    this.racine.add(this.dome, this.astre, this.etoiles)
    this.eau = new Mesh(new CircleGeometry(0.93, 40).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#4fb6d8', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88 }))
    this.eau.scale.z = 0.74
    this.eau.position.set(BASSIN.x, 0.055, BASSIN.z)
    this.eau.receiveShadow = true
    this.racine.add(this.eau, this.plante, this.parterre)
    this.lumieres()
    this.paysage()
    this.interieur()
    this.jardin()
    this.fete()
    this.decorer(deco)
    this.regler(nuit)
  }

  private lumieres(): void {
    const s = this.soleil
    s.position.set(-5.5, 9, 8.5)
    s.target.position.set(0, 1.5, 0)
    s.castShadow = true
    s.shadow.mapSize.set(2048, 2048)
    s.shadow.radius = 4
    s.shadow.bias = -0.0004
    s.shadow.normalBias = 0.025
    Object.assign(s.shadow.camera, { left: -8, right: 8, top: 7, bottom: -5, near: 1, far: 26 })
    this.appoint.position.set(3, 3, 9)
    this.racine.add(s, s.target, this.hemi, this.doux, this.appoint, this.feu)
    this.feu.position.set(FEU.x, 0.45, FEU.z + 0.45)
    for (const [x, y, z] of [[-1.9, ETAGE + 1.5, 0.1], [1.75, ETAGE + 1.6, 0.1], [-2.0, 1.5, 0.1], [1.4, 1.55, 0.2]] as V3[]) {
      const p = new PointLight('#ffcf8a', 0, 4.2, 1.4)
      p.position.set(x, y, z)
      this.lampes.push(p)
      this.racine.add(p)
    }
  }

  private paysage(): void {
    // le terrain : plat sous la maison, des collines derrière et sur les côtés
    const g = new PlaneGeometry(44, 34, 88, 68).rotateX(-Math.PI / 2)
    const p = g.attributes.position
    const c = new Float32Array(p.count * 3)
    const a = new Color('#6fb04c'), b = new Color('#a3d368'), d = new Color('#4f9440'), k = new Color()
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i) - 8
      const loin = Math.max(0, Math.max((Math.abs(x) - 6.6) / 5, (-2.2 - z) / 5))
      const h = Math.min(1, loin) ** 1.4 * (1.7 + 1.3 * bruit(x / 4.4, z / 4, 3)) + (z < -10 ? (-10 - z) * 0.17 * (1 + bruit(x / 6, 1, 8)) : 0)
      p.setXYZ(i, x, h - 0.02 + 0.02 * bruit(x * 1.7, z * 1.7, 1), z)
      const t = 0.5 + 0.5 * bruit(x / 1.3, z / 1.1, 5) + 0.25 * bruit(x * 2, z * 2, 6)
      k.copy(a).lerp(t > 0.5 ? b : d, Math.min(1, Math.abs(t - 0.5) * 1.3))
      c.set([k.r, k.g, k.b], i * 3)
    }
    g.setAttribute('color', new BufferAttribute(c, 3))
    g.computeVertexNormals()
    const sol = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, roughness: 1 }))
    sol.receiveShadow = true
    this.racine.add(sol)
    const haut = (x: number, z: number) => {
      const loin = Math.max(0, Math.max((Math.abs(x) - 6.6) / 5, (-2.2 - z) / 5))
      return Math.min(1, loin) ** 1.4 * (1.7 + 1.3 * bruit(x / 4.4, z / 4, 3)) + (z < -10 ? (-10 - z) * 0.17 * (1 + bruit(x / 6, 1, 8)) : 0)
    }
    // un bois sur les collines
    const m = new Modele()
    const r = hasard(12)
    for (let i = 0; i < 34; i++) {
      const x = (r() - 0.5) * 32, z = -5 - r() * 9
      if (Math.abs(x) < 3 && z > -6) continue
      const s = 1.5 + r() * 1.3
      m.dans([x, haut(x, z) - 0.05, z], [0, r() * 6, 0], s)
      if (i % 3 === 0) sapin(m, VERTS.sapin, i)
      else if (i % 3 === 1) arbreRond(m, i % 2 ? VERTS.pre : VERTS.fonce, i)
      else peuplier(m, VERTS.fonce, i)
    }
    // des montagnes au fond
    for (const [x, z, h, l] of [[-13, -21, 9, 7], [-5, -23, 7, 6], [8, -22, 10, 8], [16, -20, 7, 6]]) {
      const c0 = F.cone(1, 1, 9)
      const q = c0.attributes.position
      for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * (1 + 0.22 * bruit(q.getX(i) * 2.2, q.getZ(i) * 2.2, h)), q.getY(i), q.getZ(i) * (1 + 0.22 * bruit(q.getX(i) * 2.2 + 9, q.getZ(i) * 2.2, h)))
      c0.computeVertexNormals()
      m.dans([0, 0, 0]).add(c0, '#8fa3b8', { p: [x, h / 2, z], s: [l, h, l], haut: '#eef4fb' })
    }
    const bois = m.fini(false)
    this.racine.add(bois)
    // nuages
    for (let i = 0; i < 5; i++) {
      const n = new Modele()
      for (let j = 0; j < 6; j++) n.add(F.boule(0.5 + r() * 0.45, 14), '#eaf3fb', { p: [(j - 2.5) * 0.55, r() * 0.35, r() * 0.3], haut: '#ffffff', m: 'laine' })
      const o = n.fini(false)
      o.position.set(-14 + i * 7, 7.2 + (i % 3) * 1.1, -12 - i)
      this.nuages.push(o)
      this.racine.add(o)
    }
    for (let i = 0; i < 70; i++) {
      const s = new Mesh(new SphereGeometry(0.03 + r() * 0.05, 6, 4), new MeshBasicMaterial({ color: '#fff7d6' }))
      s.position.set((r() - 0.5) * 34, 5.5 + r() * 10, -18)
      this.etoiles.add(s)
    }
  }

  private interieur(): void {
    const R = this.racine
    // planchers, plafonds, murs de côté (la coupe montre leur épaisseur, en crème)
    const m = new Modele()
    const tranche = '#f6e6cb'
    m.add(F.boite(2 * L + 0.28, 0.24, COUPE - FOND + 0.2, 0.04), '#a99a8c', { p: [0, -0.13, (COUPE + FOND) / 2], haut: '#cfc3b5' })
    m.add(F.boite(2 * L + 0.2, 0.15, COUPE - FOND, 0.03), tranche, { p: [0, ETAGE - 0.085, (COUPE + FOND) / 2] })
    m.add(F.boite(2 * L + 0.2, 0.12, COUPE - FOND, 0.03), tranche, { p: [0, 2 * ETAGE - 0.05, (COUPE + FOND) / 2] })
    // le mur du milieu, percé d'une arche à chaque étage
    for (const y of [0, ETAGE]) {
      m.add(F.planche((s) => {
        s.moveTo(FOND, 0).lineTo(-0.55, 0).lineTo(-0.55, 0.85)
        s.absarc(-0.05, 0.85, 0.5, Math.PI, 0, true)
        s.lineTo(0.45, 0).lineTo(COUPE, 0).lineTo(COUPE, HP).lineTo(FOND, HP).closePath()
      }, 2 * MIL, 0.004), tranche, { p: [MIL, y, 0], r: [0, -Math.PI / 2, 0] })
      for (const s of [1, -1]) m.add(F.anneau(0.5, 0.035, Math.PI), '#b98a5c', { p: [s * MIL, y + 0.85, -0.05], r: [0, Math.PI / 2, 0] })
    }
    // plinthes
    for (const y of [0, ETAGE]) m.paire((s) => m.add(F.boite(L - MIL, 0.09, 0.03, 0.01), '#fffaf0', { p: [(s * (L + MIL)) / 2, y + 0.045, FOND + 0.02] }))
    R.add(m.fini())
    R.add(
      plan(2 * L, COUPE - FOND, parquet(), [0, 0.001, (COUPE + FOND) / 2], [-Math.PI / 2, 0, 0], 0.5),
      plan(L - MIL, COUPE - FOND, carrelage('#fffaf0', '#a9d8d2', 4, 3), [(L + MIL) / 2, 0.004, (COUPE + FOND) / 2], [-Math.PI / 2, 0, 0], 0.35),
      plan(2 * L, COUPE - FOND, parquet('#e2b47e', '#c08a52'), [0, ETAGE + 0.001, (COUPE + FOND) / 2], [-Math.PI / 2, 0, 0], 0.55),
      plan(2 * L, COUPE - FOND, parquet('#c79a6a', '#9a6e44'), [0, 2 * ETAGE + 0.015, (COUPE + FOND) / 2], [-Math.PI / 2, 0, 0], 0.8),
    )
    // tapis
    const rond = (r: number, c: string[], p: V3) => {
      const t = new Mesh(new CircleGeometry(r, 48).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: tapis(c, true), roughness: 1 }))
      t.position.set(...p)
      t.receiveShadow = true
      R.add(t)
    }
    rond(0.72, ['#f7a8bd', '#fff3e0', '#f28ab2', '#ffe08a'], [-1.25, ETAGE + 0.012, 0.32])
    rond(0.86, ['#8fd3c1', '#fff3e0', '#6fa8e8', '#ffe08a', '#f39c4a'], [1.85, ETAGE + 0.012, 0.28])
    R.add(plan(1.95, 1.05, tapis(['#c9563f', '#ffd98a', '#fff3e0', '#2f8f9a'], false), [-1.85, 0.012, 0.36], [-Math.PI / 2, 0, 0]))

    // les fenêtres et leurs rideaux
    this.fenetre([RIDEAU.x, ETAGE + 1.12], '#f7a8bd')
    this.fenetre([FENETRE.x + 0.35, ETAGE + 1.12], '#8fd3c1')
    this.fenetre([-1.72, 1.2], '#ffd98a', true)
    this.fenetre([0.92, 1.28], '#ef8a7a', true)

    const d = new Modele()
    this.chambre(d)
    this.jeux(d)
    this.salon(d)
    this.cuisine(d)
    this.grenier(d)
    R.add(d.fini())
    // tableaux au mur
    const cadre = (x: number, y: number, l: number, h: number, k: number, c = '#c98f55') => {
      const f = new Modele().add(F.boite(l + 0.08, h + 0.08, 0.04, 0.018), c, { p: [x, y, FOND + 0.03], haut: melange(c, '#ffffff', 0.4) }).fini()
      R.add(f, plan(l, h, tableau(k), [x, y, FOND + 0.055]))
    }
    cadre(-2.72, ETAGE + 1.42, 0.34, 0.26, 2)
    cadre(-2.25, ETAGE + 1.5, 0.22, 0.28, 1, '#fffaf0')
    cadre(-0.5, ETAGE + 1.45, 0.26, 0.32, 0)
    cadre(-2.75, 1.4, 0.46, 0.34, 0, '#ffd23f')
    cadre(-2.28, 1.5, 0.2, 0.26, 3)
    // les flammes
    for (let i = 0; i < 5; i++) {
      const f = new Mesh(new PlaneGeometry(0.26, 0.34), new MeshBasicMaterial({ map: vignette('flamme'), transparent: true, depthWrite: false, toneMapped: false }))
      f.renderOrder = 2
      this.flammes.push(f)
      R.add(f)
    }
  }

  private fenetre([x, y]: [number, number], rideau: string, petite = false): void {
    const l = petite ? 0.56 : 0.8, h = petite ? 0.62 : 0.86, z = FOND
    const m = new Modele()
    m.add(F.boite(l + 0.12, h + 0.12, 0.06, 0.025), '#ffffff', { p: [x, y, z + 0.03] })
    const v = new Mesh(new PlaneGeometry(l, h), new MeshBasicMaterial({ color: '#bfe9fb' }))
    v.position.set(x, y, z + 0.065)
    this.vitres.push(v)
    m.add(F.boite(0.035, h, 0.03, 0.01), '#ffffff', { p: [x, y, z + 0.075] }).add(F.boite(l, 0.035, 0.03, 0.01), '#ffffff', { p: [x, y, z + 0.075] })
    m.add(F.boite(l + 0.24, 0.05, 0.16, 0.02), '#fffaf0', { p: [x, y - h / 2 - 0.07, z + 0.08] })
    m.add(F.cylindre(0.018, l + 0.5, 0.018, 8), '#b98a5c', { p: [x, y + h / 2 + 0.11, z + 0.12], r: [0, 0, Math.PI / 2] })
    m.paire((s) => {
      m.add(F.boule(0.035, 10), '#b98a5c', { p: [x + s * (l / 2 + 0.26), y + h / 2 + 0.11, z + 0.12] })
      // le tissu : des plis en tuyaux d'orgue
      for (let i = 0; i < 5; i++) m.add(F.tuyau([[0, h / 2 + 0.1, 0], [0.01, 0, 0.02], [s * 0.05 * (i - 2) * 0.35, -h / 2 - (petite ? 0.02 : 0.12), 0]], 0.034, 10), i % 2 ? rideau : melange(rideau, '#ffffff', 0.28), { p: [x + s * (l / 2 - 0.04 + i * 0.052), y, z + 0.12], m: 'laine' })
      m.add(F.anneau(0.12, 0.018), '#ffd23f', { p: [x + s * (l / 2 + 0.065), y - 0.14, z + 0.12], r: [Math.PI / 2, 0, 0], s: [1.15, 0.55, 1] })
    })
    this.racine.add(m.fini(), v)
  }

  private chambre(d: Modele): void {
    const y = ETAGE
    // table de nuit, lampe, réveil
    d.dans([-1.42, y, -1.0])
    d.add(F.boite(0.36, 0.38, 0.32, 0.03), '#fff3e0', { p: [0, 0.21, 0], haut: '#ffffff' }).add(F.boite(0.4, 0.04, 0.36, 0.015), '#c98f55', { p: [0, 0.41, 0] }).add(F.boule(0.022, 8), '#ffd23f', { p: [0, 0.24, 0.17], m: 'metal' })
    d.add(F.tour([[0.06, 0], [0.03, 0.04], [0.04, 0.1], [0.015, 0.16]], 14), '#f28ab2', { p: [-0.05, 0.43, 0], m: 'brillant' }).add(F.tour([[0.12, 0], [0.07, 0.14]], 20), '#ffe9b8', { p: [-0.05, 0.57, 0], m: 'lumiere' })
    d.add(F.cylindre(0.05, 0.035, 0.05, 18), '#ef6b6b', { p: [0.11, 0.49, 0.06], r: [Math.PI / 2, 0, 0] }).add(F.cylindre(0.04, 0.04, 0.04, 18), '#ffffff', { p: [0.11, 0.49, 0.063], r: [Math.PI / 2, 0, 0] })
    // étagère de livres et mobile d'étoiles
    d.dans([-0.52, y + 1.02, FOND + 0.12])
    d.add(F.boite(0.78, 0.035, 0.2, 0.01), '#c98f55')
    const c = ['#ef6b6b', '#ffd23f', '#6fa8e8', '#7cc35a', '#b79cf0', '#f39c4a', '#fffaf0']
    for (let i = 0; i < 9; i++) d.add(F.boite(0.045, 0.17 + (i % 3) * 0.02, 0.13, 0.006), c[i % 7], { p: [-0.32 + i * 0.05, 0.105 + (i % 3) * 0.01, 0], r: [0, 0, i === 8 ? -0.25 : 0] })
    d.add(F.boule(0.06, 14), '#c98f55', { p: [0.24, 0.08, 0] }).add(F.boule(0.048, 14), '#c98f55', { p: [0.24, 0.165, 0.01] }) // un ourson
    d.paire((s) => d.add(F.boule(0.02, 8), '#c98f55', { p: [0.24 + s * 0.035, 0.205, 0] }).add(F.boule(0.006, 6), '#222', { p: [0.24 + s * 0.016, 0.172, 0.055] }))
    d.dans([-2.75, y, 0.5]).add(F.boite(0.16, 0.05, 0.26, 0.025), '#f28ab2', { p: [0.9, 0.03, 0.1], r: [0, 0.2, 0], m: 'laine' }).add(F.boite(0.16, 0.05, 0.26, 0.025), '#f28ab2', { p: [1.1, 0.03, 0.06], r: [0, -0.1, 0], m: 'laine' })
    d.dans([0, 0, 0])
    this.lustre(d, -1.9, 2 * ETAGE - 0.12, '#f7a8bd')
  }
  private jeux(d: Modele): void {
    const y = ETAGE
    // le coffre à jouets, plein à craquer
    d.dans([COFFRE.x, y, COFFRE.z])
    d.add(F.boite(0.66, 0.34, 0.42, 0.04), '#6fa8e8', { p: [0, 0.18, 0], haut: '#9cc4f2' })
    for (const x of [-0.26, 0.26]) d.add(F.boite(0.06, 0.36, 0.44, 0.02), '#ffd23f', { p: [x, 0.18, 0] })
    d.add(F.boite(0.66, 0.05, 0.4, 0.02), '#6fa8e8', { p: [0, 0.55, -0.26], r: [-1.2, 0, 0] })
    d.add(F.boule(0.12, 18), '#ef6b6b', { p: [-0.16, 0.4, 0.02], haut: '#ffd23f' }).add(F.boite(0.13, 0.13, 0.13, 0.02), '#7cc35a', { p: [0.08, 0.38, 0.06], r: [0.3, 0.5, 0.2] }).add(F.cone(0.07, 0.2, 14), '#f39c4a', { p: [0.22, 0.42, -0.05], r: [0, 0, -0.4] })
    // un télescope près de la fenêtre
    d.dans([1.62, y, -0.86])
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; d.add(F.tuyau([[0, 0.62, 0], [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2]], 0.014, 4), '#a8703f') }
    d.add(F.cylindre(0.05, 0.36, 0.05, 16), '#8f73d6', { p: [0.0, 0.72, -0.04], r: [-1.05, 0, 0], m: 'brillant' }).add(F.cylindre(0.036, 0.2, 0.036, 16), '#ffd23f', { p: [0, 0.6, 0.18], r: [-1.05, 0, 0], m: 'metal' }).add(F.anneau(0.052, 0.012), '#ffd23f', { p: [0, 0.81, -0.19], r: [0.52, 0, 0], m: 'metal' })
    // un cheval à bascule
    d.dans([0.55, y, -0.78], [0, 0.5, 0], 0.95)
    for (const z of [-0.1, 0.1]) d.add(F.tuyau([[-0.32, 0.1, z], [-0.15, 0.02, z], [0.15, 0.02, z], [0.32, 0.1, z]], 0.02, 14), '#ef6b6b')
    for (const [x, z] of [[-0.14, 0.09], [-0.14, -0.09], [0.14, 0.09], [0.14, -0.09]]) d.add(F.cylindre(0.026, 0.3, 0.032, 8), '#e2b47e', { p: [x, 0.17, z], r: [0, 0, x * -1.2] })
    d.add(F.boule(0.15, 18), '#e2b47e', { p: [0, 0.38, 0], s: [1.5, 0.8, 0.85], haut: '#f7dcb4' }).add(F.boite(0.18, 0.05, 0.27, 0.02), '#6fa8e8', { p: [-0.02, 0.5, 0] })
    d.add(F.cylindre(0.06, 0.26, 0.05, 12), '#e2b47e', { p: [0.22, 0.53, 0], r: [0, 0, -0.5] }).add(F.boule(0.08, 14), '#f0cfa4', { p: [0.34, 0.65, 0], s: [1.5, 0.85, 0.8], r: [0, 0, -0.4] })
    for (let i = 0; i < 5; i++) d.add(F.boule(0.045, 8), '#8a5a35', { p: [0.27 - i * 0.045, 0.74 - i * 0.07, 0], m: 'laine' })
    d.add(F.tuyau([[-0.21, 0.42, 0], [-0.32, 0.38, 0], [-0.35, 0.22, 0]], 0.03, 8), '#8a5a35', { m: 'laine' }).add(F.boule(0.012, 6), '#222', { p: [0.36, 0.68, 0.062] })
    // fanions
    d.dans([0, 0, 0])
    const c = ['#ef6b6b', '#ffd23f', '#7cc35a', '#6fa8e8', '#b79cf0', '#f39c4a']
    for (let i = 0; i < 13; i++) {
      const u = i / 12, x = 0.2 + u * 3.05, Y = 2 * ETAGE - 0.22 - 0.2 * Math.sin(u * Math.PI)
      d.add(F.planche((s) => s.moveTo(-0.09, 0).lineTo(0.09, 0).lineTo(0, -0.17).closePath(), 0.008, 0.003), c[i % 6], { p: [x, Y, FOND + 0.08], r: [0, 0, 0.22 * Math.cos(u * Math.PI) * -1] })
    }
    d.add(F.tuyau([[0.1, 2 * ETAGE - 0.2, FOND + 0.08], [1.72, 2 * ETAGE - 0.42, FOND + 0.08], [3.3, 2 * ETAGE - 0.2, FOND + 0.08]], 0.008, 24), '#fffaf0')
    // dessins d'enfant punaisés
    for (const [x, Y, a, k] of [[1.18, 1.32, 0.08, '#ef6b6b'], [0.98, 0.95, -0.1, '#6fa8e8'], [1.3, 0.92, 0.05, '#7cc35a']] as const) {
      d.add(F.boite(0.24, 0.2, 0.01, 0.003), '#ffffff', { p: [x, y + Y, FOND + 0.02], r: [0, 0, a] })
      coeur(d, [x, y + Y, FOND + 0.026], 0.045, k)
    }
    this.lustre(d, 1.75, 2 * ETAGE - 0.12, '#8fd3c1')
  }
  private salon(d: Modele): void {
    // la bibliothèque, contre le mur du milieu
    d.dans([-0.22, 0, -0.98])
    d.add(F.boite(0.26, 1.35, 0.44, 0.02), '#a8703f', { p: [0, 0.68, 0], haut: '#c98f55' })
    // une plante, une corbeille de laine, un lampadaire
    d.dans([-3.12, 0, 0.3])
    d.add(F.tour([[0.11, 0], [0.15, 0.24], [0.16, 0.26], [0.13, 0.25]], 20), '#e07a4a', { haut: '#f39c6a' })
    for (let i = 0; i < 9; i++) { const a = i * 0.7; d.add(F.planche((s) => { s.moveTo(0, 0); s.quadraticCurveTo(-0.09, 0.2, 0, 0.42); s.quadraticCurveTo(0.09, 0.2, 0, 0) }, 0.006, 0.003), i % 2 ? '#4f9d55' : '#74bd62', { p: [Math.cos(a) * 0.04, 0.24, Math.sin(a) * 0.04], r: [0.55 * Math.sin(a), 0, -0.55 * Math.cos(a)] }) }
    d.dans([-3.15, 0, -1.0])
    d.add(F.cylindre(0.13, 0.03, 0.14, 20), '#a8703f', { p: [0, 0.015, 0] }).add(F.cylindre(0.018, 1.25, 0.018, 8), '#c98f55', { p: [0, 0.63, 0] }).add(F.tour([[0.2, 0], [0.12, 0.24]], 24), '#ffe2a0', { p: [0, 1.2, 0], m: 'lumiere' })
    d.dans([-1.68, 0, -0.95])
    d.add(F.tour([[0.12, 0], [0.16, 0.16], [0.15, 0.17]], 18), '#c08a4e', { haut: '#e2b47e' })
    for (const [x, z, k] of [[-0.05, 0.04, '#ef6b6b'], [0.06, 0.03, '#6fa8e8'], [0, -0.05, '#ffd23f']] as const) d.add(F.boule(0.07, 14), k, { p: [x, 0.17, z], m: 'laine' })
    // table basse, tasse, livre
    d.dans([-2.3, 0, 0.5])
    d.add(F.cylindre(0.3, 0.05, 0.3, 32), '#c98f55', { p: [0, 0.23, 0], s: [1.4, 1, 0.85], haut: '#e2b47e' })
    for (const [x, z] of [[-0.25, 0.1], [0.25, 0.1], [0, -0.16]]) d.add(F.cylindre(0.02, 0.22, 0.028, 8), '#8a5a35', { p: [x, 0.11, z] })
    d.add(F.boite(0.2, 0.03, 0.15, 0.008), '#6fa8e8', { p: [0.16, 0.27, 0.02], r: [0, 0.3, 0] }).add(F.boite(0.17, 0.03, 0.13, 0.008), '#ffd23f', { p: [0.17, 0.3, 0.02], r: [0, -0.2, 0] })
    d.dans([0, 0, 0])
    const c = ['#ef6b6b', '#ffd23f', '#6fa8e8', '#7cc35a', '#b79cf0', '#f39c4a']
    for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) d.add(F.boite(0.02, 0.2 - (i % 3) * 0.025, 0.05, 0.005), c[(i + j * 2) % 6], { p: [-0.36, 0.2 + j * 0.31 - (i % 3) * 0.012, -1.14 + i * 0.055] })
    this.lustre(d, -2.0, ETAGE - 0.18, '#ffd98a')
  }
  private cuisine(d: Modele): void {
    // le plan de travail, l'évier, les placards
    d.dans([1.18, 0, -0.95])
    d.add(F.boite(1.95, 0.56, 0.52, 0.03), '#fff3e0', { p: [0, 0.32, 0], haut: '#ffffff' }).add(F.boite(2.02, 0.05, 0.58, 0.018), '#c98f55', { p: [0, 0.62, 0], haut: '#e2b47e' })
    for (let i = 0; i < 4; i++) d.add(F.boite(0.44, 0.44, 0.03, 0.02), '#a9d8d2', { p: [-0.73 + i * 0.485, 0.31, 0.255], haut: '#cdebe6' }).add(F.boule(0.02, 8), '#ffd23f', { p: [-0.73 + i * 0.485 + (i % 2 ? -0.16 : 0.16), 0.4, 0.285], m: 'metal' })
    d.add(F.boite(0.44, 0.06, 0.32, 0.03), '#d5dde6', { p: [-0.26, 0.64, 0.03], m: 'metal' }).add(F.tuyau([[0, 0, 0], [0, 0.2, 0], [0, 0.25, 0.08], [0, 0.19, 0.14]], 0.016, 14), '#d5dde6', { p: [-0.26, 0.64, -0.16], m: 'metal' })
    // des bocaux, un pain, un saladier de fruits
    for (const [x, k] of [[0.3, '#f7c948'], [0.45, '#ef6b6b'], [0.6, '#7cc35a']] as const) d.add(F.cylindre(0.055, 0.15, 0.055, 16), k, { p: [x, 0.72, -0.12], m: 'brillant' }).add(F.cylindre(0.05, 0.035, 0.05, 16), '#c98f55', { p: [x, 0.81, -0.12] })
    d.add(F.boule(0.1, 16), '#d9a15a', { p: [0.42, 0.7, 0.1], s: [1.7, 0.7, 0.9], haut: '#f0cf96' })
    d.add(F.tour([[0.05, 0], [0.14, 0.08], [0.15, 0.1], [0.12, 0.08]], 20), '#6fa8e8', { p: [-0.75, 0.65, 0.04], m: 'brillant' })
    for (const [x, y, z, k] of [[-0.8, 0.75, 0.05, '#ef5350'], [-0.7, 0.75, 0.06, '#7cc35a'], [-0.75, 0.8, 0.0, '#f39c4a'], [-0.75, 0.75, 0.1, '#ffd23f']] as const) d.add(F.boule(0.055, 12), k, { p: [x, y, z], m: 'brillant' })
    // l'étagère et ses assiettes, les casseroles pendues
    d.dans([1.9, 1.22, FOND + 0.12]).add(F.boite(0.9, 0.035, 0.22, 0.01), '#c98f55')
    for (let i = 0; i < 4; i++) d.add(F.cylindre(0.1, 0.015, 0.075, 24), ['#ffffff', '#cdebe6', '#ffe3ee', '#fff0c4'][i], { p: [-0.33 + i * 0.12, 0.12, -0.03], r: [1.35, 0, 0], m: 'brillant' })
    for (let i = 0; i < 3; i++) d.add(F.cylindre(0.04, 0.07, 0.045, 16), ['#ef6b6b', '#6fa8e8', '#ffd23f'][i], { p: [0.16 + i * 0.12, 0.055, 0.02], m: 'brillant' })
    d.dans([2.92, 1.52, FOND + 0.14]).add(F.cylindre(0.014, 0.76, 0.014, 8), '#5b5b66', { r: [0, 0, Math.PI / 2], m: 'metal' })
    for (let i = 0; i < 3; i++) d.add(F.boite(0.02, 0.16, 0.015, 0.006), '#6b4a37', { p: [-0.25 + i * 0.25, -0.09, 0.02] }).add(F.cylindre(0.07 + i * 0.015, 0.035, 0.07 + i * 0.015, 20), i % 2 ? '#e0884a' : '#5b5b66', { p: [-0.25 + i * 0.25, -0.23, 0.03], r: [Math.PI / 2, 0, 0], m: 'metal' })
    // le tabouret du goûter
    d.dans([TABLE.x, 0, TABLE.z - 0.6]).add(F.cylindre(0.2, 0.06, 0.2, 24), '#ef6b6b', { p: [0, 0.31, 0], m: 'laine' })
    for (let i = 0; i < 4; i++) d.add(F.cylindre(0.022, 0.3, 0.018, 8), '#c98f55', { p: [Math.cos(i * 1.57 + 0.8) * 0.15, 0.15, Math.sin(i * 1.57 + 0.8) * 0.15] })
    d.dans([0, 0, 0])
    this.lustre(d, 1.3, ETAGE - 0.18, '#ef8a7a')
  }
  private grenier(d: Modele): void {
    const y = 2 * ETAGE + 0.02
    // cartons, malle, vieux cadre, toile d'araignée
    d.dans([-1.4, y, -0.4], [0, 0.3, 0]).add(F.boite(0.5, 0.34, 0.4, 0.015), '#cfa06a', { p: [0, 0.17, 0], haut: '#e2bb88' }).add(F.boite(0.08, 0.35, 0.41, 0.004), '#efdcb8', { p: [0, 0.17, 0] })
    d.dans([-1.05, y, 0.15], [0, -0.2, 0]).add(F.boite(0.36, 0.26, 0.32, 0.015), '#cfa06a', { p: [0, 0.13, 0], haut: '#e2bb88' })
    d.dans([0.35, y, -0.35], [0, -0.15, 0]).add(F.boite(0.7, 0.3, 0.42, 0.04), '#8a5a35', { p: [0, 0.16, 0], haut: '#a8703f' }).add(F.cylindre(0.21, 0.7, 0.21, 20), '#a8703f', { p: [0, 0.3, 0], r: [0, 0, Math.PI / 2] })
    for (const x of [-0.25, 0.25]) d.add(F.boite(0.05, 0.34, 0.44, 0.01), '#ffd23f', { p: [x, 0.18, 0], m: 'metal' })
    d.dans([1.35, y, -0.1]).add(F.tour([[0.12, 0], [0.03, 0.04], [0.03, 0.5], [0.16, 0.56], [0.19, 0.7], [0.12, 0.84], [0.0, 0.88]], 18), '#c98f55', { haut: '#f28ab2' }) // un mannequin de couture
    d.dans([-0.35, y, 0.1]).add(F.boule(0.13, 16), '#6fa8e8', { p: [0, 0.32, 0], m: 'brillant' }).add(F.anneau(0.16, 0.012, Math.PI), '#ffd23f', { p: [0, 0.32, 0], r: [0, 0, -1.2], m: 'metal' }).add(F.tour([[0.09, 0], [0.02, 0.04], [0.02, 0.17]], 14), '#a8703f') // un globe
    d.dans([0, 0, 0])
  }
  private lustre(d: Modele, x: number, y: number, c: string): void {
    d.add(F.cylindre(0.008, 0.16, 0.008, 6), '#6b4a37', { p: [x, y - 0.06, 0] }).add(F.tour([[0.17, 0], [0.13, 0.07], [0.03, 0.12]], 24), c, { p: [x, y - 0.26, 0], haut: melange(c, '#ffffff', 0.5) }).add(F.boule(0.055, 14), '#fff3c8', { p: [x, y - 0.25, 0], m: 'lumiere' })
    const h = new Mesh(new PlaneGeometry(1.5, 1.5), new MeshBasicMaterial({ map: vignette('fumee'), color: '#ffcf7a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }))
    h.position.set(x, y - 0.25, 0.1)
    this.halos.push(h)
    this.racine.add(h)
  }

  private jardin(): void {
    const m = new Modele()
    // le chemin de pierres jusqu'à la maison
    const r = hasard(4)
    for (let i = 0; i < 9; i++) m.dans([0.1 + Math.sin(i * 0.9) * 0.16, 0, 1.45 + i * 0.36], [0, r() * 3, 0]).add(F.cylindre(0.21 + r() * 0.05, 0.05, 0.19, 9), '#cdbfae', { p: [0, 0.012, 0], s: [1.2, 1, 0.85], haut: '#e8ddcf' })
    m.dans([0, 0, COUPE + 0.16]).add(F.boite(1.1, 0.1, 0.3, 0.03), '#b9aa9a', { p: [0.05, -0.02, 0], haut: '#d6cabc' })
    // barrière blanche au fond et sur les côtés
    for (const [x, z, a] of [[-6.7, 1.2, 1.35], [-6.5, -0.2, 1.7], [6.9, 1.6, -1.35], [6.7, 0.1, -1.7], [4.35, -1.35, 0], [5.6, -1.35, 0]]) barriere(m.dans([x, 0, z], [0, a, 0], 1.5), 3, '#fff6e6')
    // buissons, champignons, fleurs contre la maison
    buisson(m.dans([BUISSON.x, -0.03, BUISSON.z], [0, 0, 0], 2.6), VERTS.pre, 3, '#f28ab2')
    buisson(m.dans([-3.85, 0, -0.7], [0, 0, 0], 1.7), VERTS.fonce, 5, '#ffd23f')
    buisson(m.dans([3.9, 0, -0.9], [0, 0, 0], 1.6), VERTS.pre, 7, '#ffffff')
    champignon(m.dans([-4.65, 0, 1.05], [0, 0, 0], 1.3))
    champignon(m.dans([-4.4, 0, 1.2], [0, 0, 0.12], 0.85), '#f0a04a')
    for (const [x, z, g] of [[-3.7, 3.4, 1], [-5.4, 2.2, 2], [3.75, 3.6, 3], [6.1, 2.9, 4], [0.9, 3.9, 5], [-1.0, 4.1, 6], [3.8, 0.4, 7], [-3.75, 0.7, 8]]) fleurs(m.dans([x, 0, z], [0, 0, 0], 1.5), ['#ffffff', '#ffd23f', '#f28ab2', '#b79cf0', '#ef6b6b'].slice(g % 3), g, 6)
    // le potager magique
    m.dans([POTAGER.x, 0, POTAGER.z]).add(F.cylindre(0.6, 0.12, 0.52, 30), '#7a4e2e', { p: [0, 0.03, 0], s: [1.2, 1, 0.8], haut: '#96633c' })
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; m.add(F.boite(0.07, 0.22, 0.06, 0.025), i % 2 ? '#e2b47e' : '#f0cfa4', { p: [Math.cos(a) * 0.72, 0.09, Math.sin(a) * 0.48] }) }
    m.dans([POTAGER.x - 0.95, 0, POTAGER.z + 0.1]).add(F.cylindre(0.025, 0.5, 0.025, 8), '#a8703f', { p: [0, 0.25, 0] }).add(F.boite(0.36, 0.2, 0.04, 0.03), '#fff3d6', { p: [0, 0.48, 0.02] })
    coeur(m, [0, 0.48, 0.045], 0.05, '#7cc35a')
    // la lanterne du jardin
    m.dans([-5.9, 0, 2.9]).add(F.cylindre(0.03, 1.1, 0.025, 8), '#5b5570', { p: [0, 0.55, 0] }).add(F.boule(0.1, 14), '#ffe08a', { p: [0, 1.18, 0], m: 'lumiere' }).add(F.cone(0.13, 0.1, 12), '#5b5570', { p: [0, 1.3, 0] })
    this.racine.add(m.dans([0, 0, 0]).fini())
    // le parterre qu'on arrose
    const p = new Modele()
    p.add(F.boite(1.5, 0.1, 0.5, 0.05), '#7a4e2e', { haut: '#96633c' })
    for (let i = 0; i < 9; i++) p.add(F.boule(0.09, 10), '#c9bcae', { p: [-0.76 + i * 0.19, 0.03, 0.28], haut: '#eae0d4' })
    const socle = p.fini()
    socle.position.set(-2.95, 0.02, 2.85)
    this.racine.add(socle)
    const q = new Modele()
    const c = ['#ef6b6b', '#ffd23f', '#f28ab2', '#b79cf0', '#ffffff', '#f39c4a']
    for (let i = 0; i < 14; i++) fleur(q.dans([-0.66 + (i % 7) * 0.22, 0, i < 7 ? -0.09 : 0.11], [0, 0, 0], 2.1), [0, 0, 0], 0.12 + ((i * 7) % 5) * 0.012, c[(i * 5) % 6])
    this.parterre.add(q.dans([0, 0, 0]).fini())
    this.parterre.position.set(-2.95, 0.06, 2.85)
    // les poissons
    for (let i = 0; i < 3; i++) {
      const f = new Modele().add(F.boule(0.07, 14), ['#ff8a3d', '#ffd23f', '#ef6b6b'][i], { s: [1.5, 0.8, 0.6], m: 'brillant' }).add(F.cone(0.055, 0.09, 8), '#ffb27a', { p: [-0.13, 0, 0], r: [0, 0, -Math.PI / 2], s: [1, 1, 0.4] }).add(F.boule(0.013, 6), '#222', { p: [0.07, 0.02, 0.035] }).fini()
      this.poissons.push(f)
      this.racine.add(f)
    }
  }

  /** La boule à facettes de la fête (rangée au grenier le reste du temps). */
  private fete(): void {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { g.fillStyle = `hsl(${(i * 47 + j * 83) % 360} 60% ${70 + ((i * 7 + j * 3) % 5) * 6}%)`; g.fillRect(i * 8, j * 8, 7, 7) }
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    t.magFilter = NearestFilter
    const m = new Mesh(new SphereGeometry(0.42, 24, 16), new MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.5, roughness: 0.15, metalness: 0.3 }))
    const f = new Mesh(F.cylindre(0.012, 3, 0.012, 6), matiere('mat'))
    f.geometry.setAttribute('color', f.geometry.attributes.normal.clone())
    f.position.y = 1.9
    this.boule.add(m, f)
    this.boule.position.set(0, 12, 2.6)
    this.racine.add(this.boule)
  }

  /** Pose les meubles choisis ; seuls ceux qui changent sont refaits. */
  decorer(deco: Deco): void {
    for (const id of Object.keys(deco) as FurnitureId[]) {
      const ch = deco[id]
      const v = `${ch.model.id}:${ch.color.id}`
      const avant = this.meubles.get(id)
      if (avant?.v === v) continue
      if (avant) {
        avant.o.removeFromParent()
        avant.o.traverse((o) => (o as Mesh).geometry?.dispose())
      }
      const o = this.meuble(id, ch)
      this.meubles.set(id, { v, o })
      this.racine.add(o)
    }
  }
  /** Cache un meuble du jardin qui passerait devant la pièce regardée. */
  montrer(id: FurnitureId, oui: boolean): void {
    const m = this.meubles.get(id)
    if (m) m.o.visible = oui
    if (id === 'pond') for (const o of [this.eau, ...this.poissons, ...this.canards]) o.visible = oui
  }
  private meuble(id: FurnitureId, ch: Choice): Object3D {
    const G = new Group()
    if (id.startsWith('wp-')) {
      const gauche = id === 'wp-bedroom' || id === 'wp-living', y = id === 'wp-bedroom' || id === 'wp-playroom' ? ETAGE : 0
      const s = gauche ? -1 : 1, l = L - MIL
      const t = papier(ch, id === 'wp-kitchen' ? '#e4f4f1' : '#fffaf0')
      const cote = t.clone()
      cote.repeat.set((COUPE - FOND) / l, 1)
      cote.needsUpdate = true
      G.add(plan(l, HP + 0.12, t, [(s * (L + MIL)) / 2, y + HP / 2 + 0.04, FOND]), plan(COUPE - FOND, HP + 0.12, cote, [s * (L - 0.001), y + HP / 2 + 0.04, (COUPE + FOND) / 2], [0, -s * (Math.PI / 2), 0]))
      return G
    }
    if (id === 'walls') {
      const { main, dark, light } = ch.color
      const m = new Modele()
      m.paire((s) => {
        for (let i = 0; i < 22; i++) m.add(F.boite(0.13, 0.196, COUPE - FOND + 0.16, 0.018), i % 2 ? main : melange(main, light, 0.4), { p: [s * (L + 0.075), 0.09 + i * 0.192, (COUPE + FOND) / 2], haut: light })
        m.add(F.boite(0.2, 2 * ETAGE + 0.05, 0.14, 0.03), dark, { p: [s * (L + 0.08), ETAGE, COUPE + 0.02], haut: main })
        // jardinière et lierre au coin
        m.add(F.boite(0.18, 0.18, 0.7, 0.03), '#b5713f', { p: [s * (L + 0.24), 0.95, 0.1] })
        for (let i = 0; i < 5; i++) m.add(F.boule(0.085, 10), ['#f28ab2', '#ffd23f', '#ef6b6b', '#ffffff', '#b79cf0'][i], { p: [s * (L + 0.25), 1.1, -0.16 + i * 0.13] })
      })
      m.add(F.boite(2 * L + 0.3, 0.11, 0.1, 0.03), dark, { p: [0, ETAGE - 0.085, COUPE + 0.02], haut: main }).add(F.boite(2 * L + 0.3, 0.11, 0.1, 0.03), dark, { p: [0, 2 * ETAGE - 0.05, COUPE + 0.02], haut: main }).add(F.boite(0.17, 2 * ETAGE, 0.06, 0.02), main, { p: [0, ETAGE, COUPE + 0.01], haut: light })
      G.add(m.fini())
      return G
    }
    if (id === 'roof') {
      const { main, dark, light } = ch.color
      const y = 2 * ETAGE - 0.02, H = 1.75, l = 2 * L + 0.9, z = (COUPE + FOND) / 2 - 0.05, p = COUPE - FOND + 0.3
      const m = new Modele().dans([0, 0, z])
      if (ch.model.id === 'chaume') {
        const pente = Math.atan2(H, l / 2), long = Math.hypot(H, l / 2)
        m.paire((s) => {
          for (let i = 0; i < 5; i++) m.add(F.boite(long / 5 + 0.2, 0.24, p + 0.06, 0.1), i % 2 ? main : melange(main, dark, 0.35), { p: [s * (l / 2) * (1 - (i + 0.5) / 5), y + H * ((i + 0.5) / 5) + 0.06, 0], r: [0, 0, -s * (pente - 0.05)], haut: light, m: 'laine' })
        })
        m.add(F.cylindre(0.17, p + 0.12, 0.17, 14), dark, { p: [0, y + H + 0.1, 0], r: [Math.PI / 2, 0, 0], haut: main, m: 'laine' })
      } else toitTuiles(m, l, H, p, y, main, dark, ch.model.id === 'ardoise' ? 13 : 9)
      // la charpente, le fond du grenier et sa lucarne ronde
      m.add(F.planche((s) => s.moveTo(-L, 0).lineTo(L, 0).lineTo(0, H - 0.1).closePath(), 0.03, 0.002), '#e6c79c', { p: [0, y + 0.02, -p / 2 + 0.16] })
      for (let i = -5; i <= 5; i++) { const x = i * 0.56, h = (H - 0.12) * (1 - Math.abs(x) / L); if (h > 0.1) m.add(F.boite(0.03, h, 0.02, 0.004), '#c79f6e', { p: [x, y + 0.02 + h / 2, -p / 2 + 0.21] }) }
      m.add(F.cylindre(0.3, 0.05, 0.3, 32), '#fffaf0', { p: [0, y + 0.88, -p / 2 + 0.23], r: [Math.PI / 2, 0, 0] }).add(F.cylindre(0.24, 0.06, 0.24, 32), '#bfe9fb', { p: [0, y + 0.88, -p / 2 + 0.232], r: [Math.PI / 2, 0, 0], m: 'lumiere' }).add(F.boite(0.03, 0.48, 0.03, 0.01), '#fffaf0', { p: [0, y + 0.88, -p / 2 + 0.265] }).add(F.boite(0.48, 0.03, 0.03, 0.01), '#fffaf0', { p: [0, y + 0.88, -p / 2 + 0.265] })
      m.paire((s) => m.add(F.boite(Math.hypot(H, L) - 0.1, 0.09, 0.12, 0.02), '#a8703f', { p: [(s * L) / 2, y + H / 2 - 0.07, p / 2 - 0.2], r: [0, 0, -s * Math.atan2(H, L)] }))
      // la cheminée du toit
      m.add(F.boite(0.42, 1.1, 0.42, 0.03), '#b98a74', { p: [-1.35, y + H * 0.78, -0.45], haut: '#d6ab92' }).add(F.boite(0.54, 0.1, 0.54, 0.03), '#8f6552', { p: [-1.35, y + H * 0.78 + 0.58, -0.45] })
      // une girouette
      m.add(F.cylindre(0.015, 0.5, 0.015, 6), '#5b5570', { p: [0, y + H + 0.35, 0.3] })
      coeur(m, [0, y + H + 0.62, 0.28], 0.09, '#ef6b6b')
      G.add(m.fini())
      return G
    }
    const o = MEUBLES[id]!(ch)
    if (id === 'bed') {
      this.couette = couette(ch)
      o.add(this.couette)
    }
    if (id === 'swing') this.balancoire = o
    if (id === 'pond') {
      this.canards.length = 0
      this.jet = null
      if (ch.model.id === 'canards') for (let i = 0; i < 3; i++) {
        const k = canard(i ? ch.color.main : ch.color.light)
        k.scale.setScalar(i ? 0.8 : 1.15)
        this.canards.push(k)
        o.add(k)
      }
      if (ch.model.id === 'fontaine') {
        this.jet = new Mesh(F.tour([[0.012, 0], [0.02, 0.2], [0.07, 0.3], [0.2, 0.27], [0.27, 0.02], [0.28, -0.12]], 24), new MeshStandardMaterial({ color: '#d5f3ff', transparent: true, opacity: 0.55, roughness: 0.1, side: DoubleSide, depthWrite: false }))
        this.jet.position.set(BASSIN.x, 0.7, BASSIN.z)
        o.add(this.jet)
      }
    }
    return o
  }

  regler(nuit: boolean): void {
    this.nuit = nuit
    ;(this.dome.material as MeshBasicMaterial).map = ciel(nuit)
    ;(this.dome.material as MeshBasicMaterial).needsUpdate = true
    this.soleil.color.set(nuit ? '#8fa6ff' : '#fff0d4')
    this.soleil.intensity = nuit ? 0.7 : 2.7
    this.hemi.color.set(nuit ? '#5868b8' : '#eaf6ff')
    this.hemi.groundColor.set(nuit ? '#4a3a5c' : '#e6c9a0')
    this.hemi.intensity = nuit ? 0.75 : 1.5
    this.doux.intensity = nuit ? 0.3 : 0.85
    this.appoint.intensity = nuit ? 0.25 : 1.1
    for (const l of this.lampes) l.intensity = nuit ? 5 : 0
    for (const h of this.halos) (h.material as MeshBasicMaterial).opacity = nuit ? 0.16 : 0
    for (const v of this.vitres) (v.material as MeshBasicMaterial).color.set(nuit ? '#2f3d86' : '#c4ebfb')
    this.etoiles.visible = nuit
    for (const n of this.nuages) n.visible = !nuit
    this.astre.clear()
    const m = new Mesh(new CircleGeometry(nuit ? 0.75 : 0.9, 40), new MeshBasicMaterial({ color: nuit ? '#fff6d0' : '#fff2a8' }))
    const h = new Mesh(new PlaneGeometry(6, 6), new MeshBasicMaterial({ map: vignette('fumee'), color: nuit ? '#cfd6ff' : '#ffeeb0', transparent: true, opacity: 0.35, depthWrite: false }))
    h.position.z = -0.1
    this.astre.add(m, h)
    this.astre.position.set(nuit ? 7.5 : -8.5, nuit ? 9.2 : 9, -17)
  }

  /** Le jardin magique : ce qui pousse, selon l'étape (0 : rien, 4 : à récolter). */
  pousser(etape: number, genre?: string): void {
    this.plante.clear()
    this.plante.position.set(POTAGER.x, 0.09, POTAGER.z)
    if (!etape) return
    const m = new Modele()
    m.add(F.boule(0.13, 14), '#6b4226', { s: [1.3, 0.5, 1] })
    const feuille = (x: number, y: number, a: number, k = 1) => m.add(F.planche((s) => { s.moveTo(0, 0); s.quadraticCurveTo(-0.09, 0.12, 0, 0.27); s.quadraticCurveTo(0.09, 0.12, 0, 0) }, 0.012, 0.006), '#5fae52', { p: [x, y, 0], r: [0, 0, a], s: k, haut: '#9fdc78' })
    if (etape === 2 || etape === 3) {
      const h = etape === 2 ? 0.22 : 0.5
      m.add(F.tuyau([[0, 0, 0], [0.03, h / 2, 0], [0, h, 0]], 0.022, 10), '#4e9a4a')
      for (let i = 0; i < etape * 2; i++) feuille(0, h * (0.45 + i * 0.14), (i % 2 ? 1 : -1) * 1.0, 0.8 + etape * 0.15)
      if (etape === 3) m.add(F.boule(0.09, 14), '#9ccb6e', { p: [0, h + 0.06, 0], s: [1, 1.3, 1], haut: '#ffd0e0' })
    }
    if (etape >= 4) {
      if (genre === 'citrouille') {
        for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; m.add(F.boule(0.3, 18), i % 2 ? '#ef8f35' : '#f7a94e', { p: [Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17], s: [0.75, 1, 0.75], haut: '#ffc87a', m: 'brillant' }) }
        m.add(F.tuyau([[0, 0.55, 0], [0.02, 0.7, 0], [0.12, 0.76, 0]], 0.04, 8), '#5a8a3c')
        feuille(0.05, 0.6, -1.3, 1.4)
      } else if (genre === 'fraisier') {
        for (let i = 0; i < 11; i++) { const a = i * 0.57; m.add(F.boule(0.17, 12), '#5fa85a', { p: [Math.cos(a) * 0.32, 0.12 + (i % 3) * 0.07, Math.sin(a) * 0.22], haut: '#9ccb63' }) }
        for (let i = 0; i < 9; i++) {
          const a = i * 0.7, x = Math.cos(a) * 0.4, z = 0.1 + Math.abs(Math.sin(a)) * 0.27, y = 0.12 + (i % 3) * 0.11
          m.add(F.tour([[0, -0.11], [0.05, -0.05], [0.075, 0.03], [0.05, 0.065], [0, 0.07]], 16), '#ee3f50', { p: [x, y, z], m: 'brillant', haut: '#ff7a7a' }).add(F.cone(0.06, 0.03, 6), '#4e9a4a', { p: [x, y + 0.08, z] })
        }
      } else {
        const arc = genre === 'arc'
        m.add(F.tuyau([[0, 0, 0], [0.06, 0.6, 0], [-0.03, 1.15, 0.04]], 0.04, 16), '#4e9a4a')
        for (let i = 0; i < 4; i++) feuille(0, 0.25 + i * 0.2, (i % 2 ? 1 : -1) * 1.05, 1.5)
        const n = arc ? 7 : 16, c = arc ? ['#EE6B6B', '#F39C4A', '#F7C948', '#7CC35A', '#6FA8E8', '#8f73d6', '#F28AB2'] : ['#ffd23f', '#f7b928']
        for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; m.add(F.boule(0.13, 14), c[i % c.length], { p: [-0.03 + Math.sin(a) * 0.27, 1.25 + Math.cos(a) * 0.27, 0.06], r: [0, 0, -a], s: [arc ? 0.95 : 0.5, 1.35, 0.3], haut: melange(c[i % c.length], '#ffffff', 0.4) }) }
        m.add(F.boule(0.19, 20), arc ? '#fff6d8' : '#8a5426', { p: [-0.03, 1.25, 0.09], s: [1, 1, 0.45], haut: arc ? '#ffffff' : '#b0733c' })
      }
    }
    this.plante.add(m.fini())
  }

  /** La vie du décor. */
  image(t: number, dt: number): void {
    const f = this.braise
    for (const [i, m] of this.flammes.entries()) {
      const k = (0.75 + 0.25 * Math.sin(t * (9 + i * 1.7) + i * 2)) * f
      m.scale.set(0.8 + 0.2 * Math.sin(t * 7 + i), k * (1 - Math.abs(i - 2) * 0.16), 1)
      m.position.set(FEU.x + (i - 2) * 0.075, 0.2 + 0.17 * m.scale.y, FEU.z + 0.17 + (i % 2) * 0.03)
    }
    this.feu.intensity = (this.nuit ? 5 : 2.4) * f * (0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3))
    gonfler(this.couette, this.bosse, t)
    for (const [i, n] of this.nuages.entries()) {
      n.position.x += dt * (0.12 + i * 0.03)
      if (n.position.x > 18) n.position.x = -18
    }
    for (const [i, p] of this.poissons.entries()) {
      if (p.userData.saute) continue
      const a = t * (0.4 + i * 0.13) + i * 2.1
      p.position.set(BASSIN.x + Math.cos(a) * 0.6, 0.045, BASSIN.z + Math.sin(a) * 0.4)
      p.rotation.set(0, -a - Math.PI / 2, 0.0)
    }
    for (const [i, c] of this.canards.entries()) {
      const a = t * 0.22 - i * 0.62
      c.position.set(BASSIN.x + Math.cos(a) * 0.55, 0.06 + 0.012 * Math.sin(t * 2 + i), BASSIN.z + Math.sin(a) * 0.36)
      c.rotation.set(0.05 * Math.sin(t * 2 + i), -a, 0)
    }
    if (this.jet) this.jet.scale.set(1 + 0.05 * Math.sin(t * 9), 1 + 0.08 * Math.sin(t * 6), 1)
    this.parterre.rotation.x = 0.03 * Math.sin(t * 1.4)
    for (const [i, s] of this.etoiles.children.entries()) s.scale.setScalar(0.8 + 0.4 * Math.sin(t * 1.5 + i * 1.9))
    this.boule.rotation.y = t * 0.9
  }
}
