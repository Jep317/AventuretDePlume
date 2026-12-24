// La balançoire qui monte (Jérémie, 24/12 : « Rien de rigolo pour monter plus vite ? ») : l'invention de Noisette et Moka
// dans la forêt des Murmures. Deux lianes côte à côte le long de la pente, une corde qui fait le tour d'une roue en haut
// et d'une roue en bas : d'un côté un siège, de l'autre un panier. Un poids saute dans le panier d'en haut, le panier
// descend, et celui qui est assis en bas monte. Au milieu, ils se croisent.
//   - la première fois, le poids, ce sont les deux écureuils (Moka finit pendue par les pieds à la perche du panier) ;
//   - ensuite, leur sac de noisettes.
// Ce module tient les lianes, les roues, le siège, le panier, le sac, et où est chacun à chaque image ; la page
// (montagne-foret.ts) dit quand, bouge les personnages et fait parler. On ne peut pas tomber.
import { CatmullRomCurve3, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Quaternion, TorusGeometry, Vector2, Vector3, DoubleSide } from 'three'
import { alea, branche, feuille, gabarit, lisse, matFeuille, PEND, siege, teinte, type Gabarit } from './balancoire'
import { jouerSon } from './farces'
import { ton } from './matieres'
import { BALANCOIRE } from './murmures-relief'
import type { Personnage } from './personnage'

const HAUT = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1)
/** La montée entière (s), et la part du temps où l'on part et où l'on s'arrête en douceur. */
export const DUREE = 9
const DOUX = 0.2
/** Où se tient la fourche qui porte les lianes : avant le milieu, pour ne pas cacher le croisement. */
const FOURCHE = 0.32
/** Les lianes au-dessus du sol (m), du bas en haut : on part au ras de l'herbe, on passe haut au milieu. */
const PROFIL = [1.5, 2.1, 3.0, 3.3, 3.0, 2.1, 1.5]
/** Le fond du panier sous le crochet, sa demi-largeur et sa demi-longueur ; la perche où Moka se pend, derrière lui (vers le haut : on la voit mieux quand il s'éloigne). */
const FOND = PEND - 0.03, LARGE = 0.5, LONG = 0.36, PERCHE = -0.74

/** La part du chemin faite à la part `k` du temps : départ et arrivée doux, vitesse égale au milieu. */
export function avancee(k: number): number {
  const t = Math.max(0, Math.min(1, k)), v = 1 / (1 - DOUX)
  if (t < DOUX) return (v * t * t) / (2 * DOUX)
  if (t > 1 - DOUX) return 1 - (v * (1 - t) ** 2) / (2 * DOUX)
  return v * (t - DOUX / 2)
}

export class BalancoireMonte {
  readonly groupe = new Group()
  /** Vers le haut de la pente, et vers la droite quand on monte (le côté du panier). */
  readonly sens: Vector3
  readonly droite: Vector3
  readonly lacet: number
  /** Le siège (reconstruit à la taille de qui s'y assoit) et le panier. */
  readonly siege = new Group()
  readonly panier = new Group()
  readonly sac = new Group()
  g: Gabarit | null = null
  /** 0 en bas, 1 en haut (le siège ; le panier fait l'inverse). */
  u = 0
  enRoute = false
  toupies = 0
  private temps = 0
  private toupie = 0
  private rebond = 0
  private fini: (() => void) | null = null
  private readonly lianes: [CatmullRomCurve3, CatmullRomCurve3]
  private readonly roues: Group[] = []
  private oeil: Vector3 | null = null
  private readonly vise = new Vector3()

  constructor(readonly sol: (x: number, z: number) => number) {
    const { bas, haut, ecart } = BALANCOIRE
    this.sens = new Vector3(haut[0] - bas[0], 0, haut[1] - bas[1]).normalize()
    this.droite = new Vector3(-this.sens.z, 0, this.sens.x)
    this.lacet = Math.atan2(this.sens.x, this.sens.z)
    const ligne = (d: number) => new CatmullRomCurve3(PROFIL.map((h, i) => {
      const u = i / (PROFIL.length - 1), x = bas[0] + (haut[0] - bas[0]) * u + this.droite.x * d, z = bas[1] + (haut[1] - bas[1]) * u + this.droite.z * d
      return new Vector3(x, sol(x, z) + h, z)
    }), false, 'centripetal')
    this.lianes = [ligne(0), ligne(ecart)]
    for (const l of this.lianes) this.liane(l)
    this.poteaux()
    this.faireLePanier()
    this.faireLeSac()
    this.groupe.add(this.siege, this.panier, this.sac)
    this.placer(0)
  }

  // ─── Ce qui se voit ───
  private liane(c: CatmullRomCurve3): void {
    const n = 70, pts = Array.from({ length: n + 1 }, (_, i) => c.getPointAt(i / n))
    this.groupe.add(branche(pts, () => 0.02, 'feuillage', 120, 7))
    this.groupe.add(branche(pts.map((p, i) => p.clone().add(new Vector3(Math.cos(i * 1.1), Math.sin(i * 1.1), 0).multiplyScalar(0.024))), () => 0.008, 'bois', 200, 5))
    const nf = 120, F = new InstancedMesh(feuille(0.11, 0.032), matFeuille(), nf)
    for (let i = 0; i < nf; i++) {
      const q = new Quaternion().setFromAxisAngle(HAUT, alea(i + 5) * 6.3).multiply(new Quaternion().setFromAxisAngle(X, 1.7 + 0.9 * alea(i + 9)))
      F.setMatrixAt(i, new Matrix4().compose(c.getPointAt((i + alea(i)) / (nf + 1)).add(new Vector3(0, -0.02, 0)), q, new Vector3(1, 1, 1).multiplyScalar(0.7 + 0.6 * alea(i + 2))))
      F.setColorAt(i, teinte(i))
    }
    this.groupe.add(F)
  }
  /** Une roue de bois à chaque bout, couchée sur son poteau ; en chemin, une grande fourche porte les deux lianes. */
  private poteaux(): void {
    const { ecart } = BALANCOIRE, bois = (h: number) => new MeshStandardMaterial({ color: ton('bois', h), roughness: 0.9 })
    for (const [u, s] of [[0, -1], [1, 1]] as const) {
      const a = this.lianes[0].getPointAt(u), b = this.lianes[1].getPointAt(u), c = a.clone().add(b).multiplyScalar(0.5).addScaledVector(this.sens, 0.85 * s)
      c.y += 0.06
      const pied = new Vector3(c.x + 0.05, this.sol(c.x, c.z) - 0.25, c.z)
      this.groupe.add(branche([pied, pied.clone().lerp(c, 0.5).add(new Vector3(-0.05, 0, 0.03)), c.clone().add(new Vector3(0, 0.14, 0))], (t) => 0.1 - 0.035 * t, 'bois', 20, 10))
      const roue = new Group(), jante = new Mesh(new TorusGeometry(ecart / 2, 0.035, 8, 40).rotateX(Math.PI / 2), bois(1.1))
      roue.add(jante)
      for (let i = 0; i < 3; i++) roue.add(new Mesh(new CylinderGeometry(0.022, 0.022, ecart, 7).rotateZ(Math.PI / 2).rotateY((i * Math.PI) / 3), bois(0.8)))
      roue.add(new Mesh(new CylinderGeometry(0.09, 0.09, 0.1, 12), bois(1.4)))
      roue.position.copy(c)
      roue.traverse((o) => { o.castShadow = true })
      this.roues.push(roue)
      this.groupe.add(roue)
      // la corde quitte la liane pour faire le tour de la roue
      const g = a.clone().lerp(b, 0.5).sub(c).setY(0), t = this.droite.clone().multiplyScalar(ecart / 2)
      const tour = Array.from({ length: 9 }, (_, i) => { const w = (i / 8) * Math.PI; return c.clone().addScaledVector(t, -Math.cos(w)).addScaledVector(this.sens, (s * Math.sin(w) * ecart) / 2) })
      this.groupe.add(branche([a, a.clone().sub(g.clone().multiplyScalar(0.5)), ...tour, b.clone().sub(g.clone().multiplyScalar(0.5)), b], () => 0.016, 'feuillage', 60, 6))
    }
    const a = this.lianes[0].getPointAt(FOURCHE), b = this.lianes[1].getPointAt(FOURCHE), m = a.clone().add(b).multiplyScalar(0.5)
    const noeud = m.clone().add(new Vector3(0, -1.5, 0)), pied = new Vector3(m.x, this.sol(m.x, m.z) - 0.3, m.z)
    this.groupe.add(branche([pied, pied.clone().lerp(noeud, 0.5).add(new Vector3(0.06, 0, 0.05)), noeud], (t) => 0.14 - 0.05 * t, 'bois', 20, 10))
    // Les bras passent entre les deux lianes, puis par-dessus : le siège et le panier, dessous, ont la place de passer.
    for (const [p, s] of [[a, -1], [b, 1]] as const) {
      const dehors = this.droite.clone().multiplyScalar(s)
      this.groupe.add(branche([noeud.clone().add(new Vector3(0, -0.08, 0)), m.clone().addScaledVector(dehors, 0.1).add(new Vector3(0, -0.5, 0)), m.clone().addScaledVector(dehors, 0.22).add(new Vector3(0, 0.32, 0)), p.clone().add(new Vector3(0, 0.3, 0)), p.clone().add(new Vector3(0, 0.02, 0))], (t) => 0.075 - 0.045 * t, 'bois', 28, 9))
    }
  }
  private faireLePanier(): void {
    const osier = (h: number) => new MeshStandardMaterial({ color: ton('bois', h), roughness: 0.95, side: DoubleSide })
    const P = this.panier, y0 = -FOND, h = 0.2
    // le fond, puis des tresses empilées et des montants
    P.add(new Mesh(new CylinderGeometry(1, 1, 0.025, 28).scale(LARGE, 1, LONG).translate(0, y0 - 0.012, 0), osier(1.3)))
    for (let i = 0; i < 6; i++) {
      const o = 1 + 0.07 * (i / 5), t = new Mesh(new TorusGeometry(1, 0.045, 6, 36).rotateX(Math.PI / 2).scale(LARGE * o, 0.42, LONG * o), osier(i % 2 ? 1.5 : 1.15))
      t.position.y = y0 + 0.01 + (h * i) / 5
      P.add(t)
    }
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, m = new Mesh(new CylinderGeometry(0.011, 0.011, h + 0.03, 5), osier(0.9))
      m.position.set(Math.cos(a) * LARGE * 1.07, y0 + h / 2, Math.sin(a) * LONG * 1.07)
      P.add(m)
    }
    // les cordes : du bord au crochet, écartées par une traverse (la tête des écureuils passe dessous)
    P.add(branche([new Vector3(0, -0.02, -0.045), new Vector3(0, 0.045, 0), new Vector3(0, -0.02, 0.035), new Vector3(0, -0.14, 0)], () => 0.015, 'bois', 14, 7))
    P.add(branche([new Vector3(-LARGE, -0.16, 0), new Vector3(0, -0.13, 0), new Vector3(LARGE, -0.16, 0)], () => 0.018, 'bois', 12, 7))
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.add(branche([new Vector3(sx * LARGE, -0.16, 0), new Vector3(sx * LARGE * 0.98, -0.7, sz * LONG * 0.4), new Vector3(sx * LARGE * 0.86, y0 + h, sz * LONG * 0.66)], () => 0.009, 'feuillage', 14, 6))
    // la perche, derrière : Moka s'y pend par les pieds
    P.add(branche([new Vector3(0, -0.13, 0.1), new Vector3(0, -0.12, PERCHE / 2), new Vector3(0, -0.13, PERCHE)], () => 0.017, 'bois', 12, 7))
    P.add(branche([new Vector3(-0.17, -0.13, PERCHE), new Vector3(0, -0.125, PERCHE), new Vector3(0.17, -0.13, PERCHE)], () => 0.016, 'bois', 10, 7))
    P.traverse((o) => { o.castShadow = o.receiveShadow = true })
  }
  /** Le sac de noisettes : ventru, le col noué, quelques noisettes qui dépassent. */
  private faireLeSac(): void {
    const toile = new MeshStandardMaterial({ color: '#C9A873', roughness: 1, side: DoubleSide })
    const prof: [number, number][] = [[0.001, 0], [0.17, 0.005], [0.235, 0.09], [0.24, 0.2], [0.19, 0.32], [0.09, 0.39], [0.075, 0.415], [0.12, 0.47], [0.13, 0.5]]
    const corps = new LatheGeometry(prof.map(([r, y]) => new Vector2(r, y)), 18), Q = corps.attributes.position
    for (let i = 0; i < Q.count; i++) { const k = 1 + 0.05 * Math.sin(Math.atan2(Q.getZ(i), Q.getX(i)) * 5 + Q.getY(i) * 9); Q.setX(i, Q.getX(i) * k); Q.setZ(i, Q.getZ(i) * k) }
    corps.computeVertexNormals()
    this.sac.add(new Mesh(corps, toile))
    const lien = new Mesh(new TorusGeometry(0.082, 0.014, 6, 18).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: '#B5483A', roughness: 0.9 }))
    lien.position.y = 0.41
    this.sac.add(lien)
    for (let i = 0; i < 6; i++) {
      const n = new Mesh(new IcosahedronGeometry(0.036, 1), new MeshStandardMaterial({ color: ton('bois', 1.2 + 0.2 * (i % 3)), roughness: 0.7 }))
      n.position.set(Math.cos(i * 1.05) * 0.06 * (i ? 1 : 0), 0.49 + 0.02 * (i % 2), Math.sin(i * 1.05) * 0.06)
      this.sac.add(n)
    }
    this.sac.traverse((o) => { o.castShadow = o.receiveShadow = true })
    this.sac.visible = false
  }

  // ─── Où est chacun ───
  /** Le siège à la taille de `b` (une fois). */
  pour(b: Personnage): void {
    if (this.g) return
    this.g = gabarit(b)
    this.siege.add(siege(this.g))
  }
  /** Où sauter pour s'asseoir (ses pieds), le siège où il en est. */
  assise(): Vector3 { return new Vector3(0, -PEND, 0).applyQuaternion(this.siege.quaternion).add(this.siege.position) }
  /** Une place du panier (x : de côté, z : devant), dans le monde. */
  dansLePanier(x: number, z = 0): Vector3 { return new Vector3(x, -FOND, z).applyQuaternion(this.panier.quaternion).add(this.panier.position) }
  /** Où sont les pieds de Moka, pendue à la perche, et comment elle est tournée (vers le siège). */
  pendue(): { p: Vector3; q: Quaternion } {
    return { p: new Vector3(0, -0.12, PERCHE).applyQuaternion(this.panier.quaternion).add(this.panier.position), q: this.panier.quaternion.clone().multiply(new Quaternion().setFromAxisAngle(HAUT, Math.PI / 2)).multiply(new Quaternion().setFromAxisAngle(Z, Math.PI)) }
  }
  /** Au sol : à `long` m du bout (0 : en bas, 1 : en haut) le long de la pente, à `cote` m du siège vers le panier. */
  auSol(bout: 0 | 1, long: number, cote: number): Vector3 {
    const [x, z] = bout ? BALANCOIRE.haut : BALANCOIRE.bas
    const p = new Vector3(x, 0, z).addScaledVector(this.sens, long).addScaledVector(this.droite, cote)
    return p.setY(this.sol(p.x, p.z))
  }
  /** Quelqu'un (ou le sac) tombe dans le panier, ou s'assoit : il balance. */
  secouer(k = 1): void { this.rebond = k }

  partir(): Promise<void> {
    this.temps = 0
    this.toupies = 0
    this.enRoute = true
    this.oeil = null
    jouerSon('fiou')
    return new Promise((ok) => (this.fini = ok))
  }
  /** Un toucher pendant la montée : un tour complet (deux au plus d'avance ; pas tout près de l'arrivée). */
  tourner(): boolean {
    if (!this.enRoute || this.toupie > Math.PI * 2 || this.temps > DUREE - 2.6) return false
    this.toupie += Math.PI * 2
    this.toupies++
    jouerSon('boing')
    return true
  }
  private placer(t: number): void {
    const poser = (o: Group, c: CatmullRomCurve3, u: number, cap: number, i: number) => {
      o.position.copy(c.getPointAt(u))
      const vite = this.enRoute ? Math.min(1, 4 * u * (1 - u) + 0.1) : 0
      o.quaternion.setFromAxisAngle(HAUT, cap)
        .multiply(new Quaternion().setFromAxisAngle(Z, 0.02 * Math.sin(t * 1.6 + i) + 0.09 * vite * Math.sin(this.temps * 2.3 + i)))
        .multiply(new Quaternion().setFromAxisAngle(X, 0.025 * Math.sin(t * 1.3 + i * 2) + 0.05 * vite + 0.13 * this.rebond * Math.sin(t * 9)))
    }
    poser(this.siege, this.lianes[0], this.u, this.lacet, 0)
    this.siege.quaternion.multiply(new Quaternion().setFromAxisAngle(HAUT, this.toupie))
    poser(this.panier, this.lianes[1], 1 - this.u, this.lacet + Math.PI, 2)
  }
  image(t: number, dt: number): void {
    if (this.enRoute) {
      this.temps += dt
      const avant = this.u
      this.u = avancee(this.temps / DUREE)
      for (const r of this.roues) r.rotation.y -= ((this.u - avant) * this.lianes[0].getLength()) / (BALANCOIRE.ecart / 2)
    }
    if (this.toupie > 0) this.toupie = Math.max(0, this.toupie - dt * (2.5 + 1.6 * this.toupie))
    this.rebond = Math.max(0, this.rebond - dt * 1.4)
    this.placer(t)
    if (this.enRoute && this.temps >= DUREE) { this.enRoute = false; const f = this.fini; this.fini = null; f?.() }
  }
  /** La caméra qui monte devant Plume, à sa gauche : on voit son visage, la pente qui descend derrière elle, et le panier
   *  qui la croise puis s'éloigne. Tout en bas, elle part de face, entre les deux lianes (à gauche, il y a le terrier et ses fougères). */
  vue(dt: number): number[] {
    const p = this.assise(), k = lisse((this.u - 0.1) / 0.25), f = lisse((this.u - 0.8) / 0.2)
    const oeil = p.clone().addScaledVector(this.droite, 0.65 - 2.75 * k).addScaledVector(this.sens, 2.5 - 0.7 * k - 1.0 * f).add(new Vector3(0, 1.4 - 0.25 * k, 0))
    const vise = p.clone().addScaledVector(this.droite, 0.35).add(new Vector3(0, 0.58, 0))
    if (!this.oeil) { this.oeil = oeil.clone(); this.vise.copy(vise) }
    const a = 1 - Math.exp(-dt * 5)
    this.oeil.lerp(oeil, a)
    this.vise.lerp(vise, Math.min(1, a * 1.4))
    return [...this.oeil.toArray(), ...this.vise.toArray()]
  }
}
