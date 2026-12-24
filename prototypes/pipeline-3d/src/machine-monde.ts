// L'atelier de Noisette et Moka, au pied de leur cabane, et leur machine à inventions (jeu annexe 3, lot JA8), faits dans le
// code. Une terrasse de planches sur la butte de la cabane, de l'autre côté du ravin (on la voit du sentier, on n'y va qu'en
// étant invité) ; la machine : une caisse de bois, trois rouleaux qui tournent, un levier, des engrenages, un entonnoir ;
// à côté, le rond de bois où l'invention sort. Repère de la terrasse : la machine à l'origine, elle regarde vers +z.
// La page (montagne-foret.ts) pose les gens ; ici, rien ne connaît le jeu.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3, type Object3D, type WebGLRenderer } from 'three'
import { alea, lisse, mat, pose, toile } from './coin-formes'
import type { Son } from './farces'
import { Invention } from './invention'
import { PANCARTE, ROULEAUX, type Phrase } from './machine.textes'
import { ATELIER, PANNEAU_ATELIER } from './murmures-relief'
import { plaque } from './etiquette'
import { Volants } from './objets-volants'
import type { Hauteur } from './relief'

/** La terrasse : du bord gauche au bord droit, du fond au devant (repère de la machine). */
const BORD = { x0: -3.1, x1: 3.7, z0: -0.95, z1: 1.75 }
/** Où l'on se tient (x, z, lacet, dans ce repère) ; Moka est sur le toit de la machine. */
export const PLACES = { plume: [-1.75, 0.75, 0.75], noisette: [3.05, 0.35, -0.75], moka: [0, -0.1, 0.15], rond: [1.95, 0.35, 0] } as const
export const TOIT = 1.42
const JAUNE = '#E9BE3E', ROUGE = '#C8483A', CUIVRE = '#C17F45', GRIS = '#8E979D', SARCELLE = '#3E8E9E'
const COULEURS = ['#FFF3DC', '#E6F1E2', '#FBE6DC']
const TOUR = Math.PI * 2, RAYON = 0.26

/** Un rouleau : les six morceaux écrits autour. */
function rouleau(r: number): Mesh {
  const l = ROULEAUX[r], h = 1536
  const t = toile(512, h, (g) => {
    l.forEach((m, i) => {
      const y = (h * i) / l.length, c = h / l.length
      g.fillStyle = i % 2 ? '#FFFDF6' : COULEURS[r]
      g.fillRect(0, y, 512, c)
      g.fillStyle = '#B98552'
      g.fillRect(0, y, 512, 5)
      g.fillStyle = '#3B2A1A'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      let k = 88
      do g.font = `${(k -= 2)}px Andika, sans-serif`; while (g.measureText(m.texte).width > 470)
      g.fillText(m.texte, 256, y + c / 2)
    })
  })
  t.anisotropy = 4
  const g = new CylinderGeometry(RAYON, RAYON, 0.5, 48, 1, true)
  // L'image s'enroule autour de l'axe (la hauteur du dessin suit le tour), l'axe est couché sur x.
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) { uv.setXY(i, 1 - uv.getY(i), uv.getX(i)) }
  g.rotateZ(Math.PI / 2)
  const m = new Mesh(g, new MeshStandardMaterial({ map: t, roughness: 0.8 }))
  return m
}
/** L'angle qui met le morceau `k` devant. */
export const angle = (k: number, n: number) => (1 - (k + 0.5) / n) * TOUR

export class Atelier {
  readonly groupe = new Group()
  /** La machine et ce qui sort d'elle. */
  private readonly machine = new Group()
  private readonly rouleaux: { m: Mesh; a: number; vers: number; n: number }[] = []
  private readonly levier = new Group()
  private readonly engrenages: Object3D[] = []
  private readonly lampes: MeshStandardMaterial[] = []
  private readonly bouffees: { m: Mesh; t: number; de: Vector3 }[] = []
  private readonly volants = new Volants()
  private marche = 0
  invention: Invention | null = null
  son: (s: Son) => void = () => {}

  constructor(readonly sol: Hauteur) {
    const { x, z, lacet } = ATELIER
    this.groupe.position.set(x, ATELIER.y(), z)
    this.groupe.rotation.y = lacet
    this.groupe.updateMatrixWorld(true)
    this.terrasse()
    this.caisse()
    this.groupe.add(this.machine)
  }
  /** Un point de la terrasse, dans le monde. */
  point(x: number, y: number, z: number): Vector3 { return this.groupe.localToWorld(new Vector3(x, y, z)) }
  /** Le sol pour qui marche ici : les planches ; ailleurs, la forêt. */
  solIci = (x: number, z: number): number => { const p = this.groupe.worldToLocal(new Vector3(x, 0, z)); return p.x > BORD.x0 && p.x < BORD.x1 && p.z > BORD.z0 && p.z < BORD.z1 ? this.groupe.position.y : this.sol(x, z) }

  private terrasse(): void {
    const g = this.groupe, larg = 0.34, n = Math.round((BORD.x1 - BORD.x0) / larg)
    for (let i = 0; i < n; i++) {
      const l = BORD.z1 - BORD.z0 + 0.16 * (alea(i, 3) - 0.5)
      pose(g, new BoxGeometry(larg - 0.025, 0.07, l), mat('planche', 1.1 + alea(i, 1) * 0.8), BORD.x0 + (i + 0.5) * larg, -0.036, (BORD.z0 + BORD.z1) / 2 + 0.05 * (alea(i, 2) - 0.5))
    }
    for (const z of [BORD.z0 + 0.3, BORD.z1 - 0.3]) pose(g, new BoxGeometry(BORD.x1 - BORD.x0, 0.12, 0.14), mat('bois', 0.9), (BORD.x0 + BORD.x1) / 2, -0.13, z)
    // Les pieds, chacun jusqu'au sol de la butte.
    for (const x of [BORD.x0 + 0.25, 0.3, BORD.x1 - 0.25]) for (const z of [BORD.z0 + 0.3, BORD.z1 - 0.3]) {
      const p = this.point(x, 0, z), h = Math.max(0.1, p.y - this.sol(p.x, p.z)) + 0.35
      pose(g, new CylinderGeometry(0.075, 0.09, h, 7), mat('bois', 1), x, -h / 2 - 0.05, z)
    }
    // Le bric-à-brac du fond : des tonneaux de boulons, une caisse, un ressort ; au bord droit, une lanterne.
    pose(g, new CylinderGeometry(0.2, 0.17, 0.42, 10), mat('planche', 0.8), -2.55, 0.21, -0.45)
    for (let i = 0; i < 7; i++) pose(g, new CylinderGeometry(0.045, 0.045, 0.05, 6), lisse([GRIS, CUIVRE, JAUNE][i % 3]), -2.55 + 0.1 * Math.cos(i * 0.9), 0.44 + 0.02 * (i % 2), -0.45 + 0.1 * Math.sin(i * 0.9)).rotation.set(i, 0, i * 0.7)
    pose(g, new BoxGeometry(0.5, 0.34, 0.4), mat('planche', 1.6), 2.0, 0.17, -0.62).rotation.y = 0.2
    pose(g, new TorusGeometry(0.17, 0.035, 6, 10), lisse(GRIS), 1.95, 0.39, -0.6).rotation.x = Math.PI / 2
    for (let i = 0; i < 4; i++) pose(g, new TorusGeometry(0.09, 0.016, 5, 14), lisse(GRIS), 2.5, 0.05 + i * 0.07, -0.55).rotation.x = Math.PI / 2 - 0.12
    // Le rond de bois où l'invention sort.
    const [rx, rz] = PLACES.rond
    pose(g, new CylinderGeometry(0.72, 0.78, 0.1, 24), mat('bois', 1.6), rx, 0.05, rz)
    pose(g, new TorusGeometry(0.68, 0.025, 6, 32), lisse(JAUNE), rx, 0.1, rz).rotation.x = Math.PI / 2
  }

  private caisse(): void {
    const g = this.machine
    for (const [x, z] of [[-0.85, 0.3], [0.85, 0.3], [-0.85, -0.45], [0.85, -0.45]]) pose(g, new CylinderGeometry(0.07, 0.09, 0.24, 8), mat('bois', 0.7), x, 0.12, z)
    // Le corps : bas, haut et côtés ; au milieu, la fenêtre des rouleaux.
    pose(g, new BoxGeometry(2.0, 0.42, 1.0), mat('planche', 1.9), 0, 0.44, -0.08)
    pose(g, new BoxGeometry(2.0, 0.2, 1.0), mat('planche', 1.9), 0, 1.3, -0.08)
    pose(g, new BoxGeometry(2.0, 0.6, 0.4), mat('bois', 0.5), 0, 0.93, -0.38)
    for (const x of [-0.94, 0.94]) pose(g, new BoxGeometry(0.12, 0.62, 1.0), mat('planche', 1.9), x, 0.93, -0.08)
    pose(g, new BoxGeometry(2.12, 0.06, 1.1), lisse(SARCELLE), 0, 1.39, -0.08)
    for (const y of [0.66, 1.2]) pose(g, new BoxGeometry(2.02, 0.05, 0.05), lisse(CUIVRE), 0, y, 0.43)
    for (let r = 0; r < 3; r++) {
      const m = rouleau(r)
      m.position.set((r - 1) * 0.57, 0.93, 0.14)
      m.castShadow = true
      g.add(m)
      const n = ROULEAUX[r].length, a = angle(r + 1, n)
      this.rouleaux.push({ m, a, vers: a, n })
      if (r) pose(g, new BoxGeometry(0.045, 0.56, 0.1), lisse(CUIVRE), (r - 1.5) * 0.57, 0.93, 0.38)
    }
    // Les engrenages, sur le devant du bas ; trois lampes au-dessus des rouleaux.
    for (const [x, y, r, s] of [[-0.55, 0.42, 0.17, 1], [-0.24, 0.47, 0.13, -1.31], [0.5, 0.43, 0.16, -1]] as const) {
      const e = new Group()
      pose(e, new CylinderGeometry(r, r, 0.05, 20), lisse(s > 0 ? CUIVRE : GRIS), 0, 0, 0).rotation.x = Math.PI / 2
      const dents = Math.round(r * 60)
      for (let i = 0; i < dents; i++) { const b = pose(e, new BoxGeometry(0.035, 0.045, 0.045), lisse(s > 0 ? CUIVRE : GRIS), Math.cos((i / dents) * TOUR) * (r + 0.012), Math.sin((i / dents) * TOUR) * (r + 0.012), 0); b.rotation.z = (i / dents) * TOUR + Math.PI / 2 }
      pose(e, new CylinderGeometry(0.03, 0.03, 0.08, 8), lisse(JAUNE), 0, 0, 0.01).rotation.x = Math.PI / 2
      e.position.set(x, y, 0.45)
      e.userData.sens = s
      this.engrenages.push(e)
      g.add(e)
    }
    for (let i = 0; i < 3; i++) {
      const m = new MeshStandardMaterial({ color: [ROUGE, JAUNE, '#5C9A4A'][i], emissive: [ROUGE, JAUNE, '#5C9A4A'][i], emissiveIntensity: 0.1, roughness: 0.4 })
      this.lampes.push(m)
      pose(g, new SphereGeometry(0.052, 12, 8), m, (i - 1) * 0.57, 1.3, 0.45)
    }
    // L'entonnoir, la cheminée coudée, le tuyau qui descend vers le rond de bois.
    pose(g, new ConeGeometry(0.24, 0.34, 14, 1, true), lisse(CUIVRE), -0.72, 1.72, -0.3).rotation.x = Math.PI
    pose(g, new CylinderGeometry(0.06, 0.06, 0.3, 10), lisse(CUIVRE), -0.72, 1.48, -0.3)
    pose(g, new CylinderGeometry(0.075, 0.075, 0.62, 10), lisse(GRIS), 0.78, 1.72, -0.35)
    pose(g, new CylinderGeometry(0.11, 0.09, 0.1, 10), lisse(ROUGE), 0.78, 2.06, -0.35)
    const t = pose(g, new CylinderGeometry(0.24, 0.3, 0.5, 14, 1, true), lisse(CUIVRE), 1.2, 0.5, 0.05)
    t.rotation.z = Math.PI / 2 + 0.25
    pose(g, new TorusGeometry(0.3, 0.035, 8, 20), lisse(JAUNE), 1.44, 0.44, 0.05).rotation.set(0, Math.PI / 2, 0.25)
    // Le levier, du côté de Plume.
    pose(g, new CylinderGeometry(0.09, 0.09, 0.1, 12), lisse(CUIVRE), -1.05, 0.75, 0.2).rotation.z = Math.PI / 2
    pose(this.levier, new CylinderGeometry(0.028, 0.032, 0.72, 8), lisse(GRIS), 0, 0.36, 0)
    pose(this.levier, new SphereGeometry(0.095, 14, 10), lisse(ROUGE), 0, 0.76, 0)
    this.levier.position.set(-1.13, 0.75, 0.2)
    g.add(this.levier)
  }

  /** Le rouleau `r` tourne jusqu'au morceau `k`, par le plus court. */
  tourner(r: number, k: number): void {
    const x = this.rouleaux[r], a = angle(k, x.n)
    x.vers += ((((a - x.vers) % TOUR) + TOUR * 1.5) % TOUR) - TOUR / 2
    this.son('roule')
  }
  /** Le levier, la machine qui tremble et fume, puis l'invention saute sur le rond de bois. */
  async fabriquer(p: Phrase): Promise<void> {
    p.forEach((k, r) => { const x = this.rouleaux[r]; x.vers += ((((angle(k, x.n) - x.vers) % TOUR) + TOUR * 1.5) % TOUR) - TOUR / 2 })
    const avant = this.invention
    if (avant) void this.volants.animer(0.4, (u) => avant.groupe.scale.setScalar(Math.max(0.001, 1 - u))).then(() => avant.liberer())
    this.invention = null
    this.son('grince')
    await this.volants.animer(0.45, (u) => (this.levier.rotation.x = 1.75 * u * u))
    this.son('tchou')
    void this.volants.animer(1.0, (u) => (this.levier.rotation.x = 1.75 * (1 - u)))
    let k = -1
    await this.volants.animer(1.9, (u) => {
      this.marche = Math.min(1, u * 5, (1 - u) * 6 + 0.1)
      const n = Math.floor(u * 6)
      if (n !== k) { k = n; this.son(n % 2 ? 'toc' : 'tchou'); this.bouffee(new Vector3(0.78, 2.15, -0.35)) }
    })
    this.marche = 0
    this.machine.position.y = 0
    this.machine.rotation.z = 0
    this.son('ding')
    this.son('boing')
    const i = new Invention(p, (s) => this.son(s)), [x, z] = PLACES.rond
    this.groupe.add(i.groupe)
    this.invention = i
    for (let n = 0; n < 4; n++) this.bouffee(new Vector3(1.55 + 0.12 * n, 0.45, 0.1 * n))
    const de = new Vector3(1.4, 0.4, 0.05), a = new Vector3(x, 0.1, z)
    await this.volants.animer(0.75, (u) => {
      i.groupe.position.lerpVectors(de, a, u).y += 1.1 * 4 * u * (1 - u) * 0.6
      i.groupe.scale.setScalar(0.25 + 0.75 * u)
      i.groupe.rotation.y = (1 - u) * -5
    })
    i.groupe.rotation.y = -0.1
  }
  /** Tout est rangé (on quitte l'atelier). */
  vider(): void { this.invention?.liberer(); this.invention = null }

  private bouffee(de: Vector3): void {
    const m = pose(this.groupe, new SphereGeometry(0.13, 8, 6), new MeshStandardMaterial({ color: '#FBF7EC', transparent: true, opacity: 0.85, roughness: 1, flatShading: true }), de.x, de.y, de.z)
    m.castShadow = false
    this.bouffees.push({ m, t: 0, de })
  }
  image(t: number, dt: number): void {
    this.volants.image(dt)
    for (const x of this.rouleaux) {
      x.a += (x.vers - x.a) * Math.min(1, dt * 9)
      x.m.rotation.x = x.a
    }
    for (const e of this.engrenages) e.rotation.z += dt * (e.userData.sens as number) * (0.25 + 7 * this.marche)
    this.lampes.forEach((m, i) => (m.emissiveIntensity = this.marche ? 0.2 + 1.2 * this.marche * (Math.sin(t * 16 + i * 2) > 0 ? 1 : 0) : 0.12))
    if (this.marche) { this.machine.position.y = 0.025 * this.marche * Math.abs(Math.sin(t * 31)); this.machine.rotation.z = 0.018 * this.marche * Math.sin(t * 27) }
    this.invention?.image(dt)
    for (const b of [...this.bouffees]) {
      b.t += dt
      const u = b.t / 1.3
      b.m.position.set(b.de.x + 0.15 * Math.sin(b.t * 3 + b.de.x * 9), b.de.y + 0.8 * u, b.de.z)
      b.m.scale.setScalar(0.6 + 1.6 * u)
      ;(b.m.material as MeshStandardMaterial).opacity = 0.85 * (1 - u)
      if (u >= 1) { b.m.removeFromParent(); b.m.geometry.dispose(); this.bouffees.splice(this.bouffees.indexOf(b), 1) }
    }
  }
}

/** Le panneau de bois au bord du sentier, en flèche vers la cabane ; sans `renderer` (la carte à survoler), rien n'y est écrit. */
export function monterPanneau(sol: Hauteur, renderer?: WebGLRenderer): Group {
  const g = new Group(), [x, z, lacet] = PANNEAU_ATELIER
  pose(g, new CylinderGeometry(0.055, 0.07, 1.5, 8), mat('bois', 1.1), 0, 0.6, 0)
  const p = new Group()
  pose(p, new BoxGeometry(2.0, 0.76, 0.07), mat('planche', 2), 0, 0, 0)
  const b = pose(p, new BoxGeometry(0.538, 0.538, 0.068), mat('planche', 2), -1, 0, 0)
  b.rotation.z = Math.PI / 4
  for (const s of [-0.9, 0.9]) pose(p, new SphereGeometry(0.03, 8, 6), lisse(GRIS), s, 0.28, 0.04)
  if (renderer) { const m = plaque(renderer, PANCARTE.replace(' et ', '\net '), 'Andika', 1.95, 0.72, '#3B2A1A', null, 2); m.position.set(0, 0, 0.038); p.add(m) }
  p.position.set(0, 1.25, 0.06)
  p.rotation.z = -0.03
  g.add(p)
  g.position.set(x, sol(x, z), z)
  g.rotation.y = lacet
  return g
}
