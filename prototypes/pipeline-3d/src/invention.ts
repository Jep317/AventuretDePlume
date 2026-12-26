// Une invention de la machine de Noisette et Moka (jeu annexe 3, lot JA8) : l'objet du premier rouleau, qui vit et fait ce
// que dit le deuxième, avec ce qu'il porte d'après le troisième. 6 × 6 × 6 = 216 inventions, faites dans le code :
//   - l'objet vient de la collection commune (src/mots-objets.ts) ; ici il gagne un visage, et des ANCRES (visage, dessus,
//     cou, roues) : un accessoire se pose sur les ancres, une action bouge le tout ; aucun couple n'est écrit à la main ;
//   - la même classe sert à la forêt (elle sort de la machine) et sur la place (la préférée y vit).
import { CanvasTexture, CapsuleGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, CatmullRomCurve3, TubeGeometry, Vector3, AdditiveBlending, SRGBColorSpace, type BufferGeometry, type Object3D } from 'three'
import { lisse, pose } from './coin-formes'
import type { Son } from './farces'
import { ACCESSOIRES, ACTIONS, OBJETS, type Phrase } from './machine.textes'
import { objetDuMot, type MotObjet } from './mots-objets'

type V3 = [number, number, number]
interface Ancres {
  /** L'objet tourné pour nous regarder. */
  lacet?: number
  /** Le milieu des yeux, et la taille du visage (1 : des yeux écartés de 0,2). */
  visage: V3; taille: number
  /** Où se pose le chapeau, le manche du parapluie. */
  haut: V3
  /** Où passe l'écharpe : hauteur, demi-largeurs. */
  cou: [y: number, rx: number, rz: number]
  /** Où sont les roulettes (demi-écarts), et à quelle hauteur est le dessous à cet endroit. */
  roues: [x: number, z: number, y?: number]
}
type Id<T extends readonly { id: string }[]> = T[number]['id']
const ANCRES: Record<Id<typeof OBJETS>, Ancres> = {
  bateau: { visage: [0, 0.23, 0.235], taille: 0.85, haut: [0.02, 1.12, 0], cou: [0.33, 0.52, 0.22], roues: [0.2, 0.09, 0.07] },
  lit: { visage: [0.1, 0.37, 0.325], taille: 0.72, haut: [-0.5, 0.86, 0], cou: [0.25, 0.53, 0.33], roues: [0.42, 0.24] },
  téléphone: { visage: [0, 0.27, 0.235], taille: 0.75, haut: [0, 0.68, 0], cou: [0.46, 0.24, 0.17], roues: [0.27, 0.13] },
  auto: { lacet: -Math.PI / 2, visage: [0, 0.52, 0.36], taille: 0.75, haut: [0, 0.8, -0.08], cou: [0.42, 0.26, 0.58], roues: [0.2, 0.32] },
  ballon: { visage: [0, 0.98, 0.235], taille: 0.9, haut: [0, 1.2, 0], cou: [0.66, 0.15, 0.12], roues: [0.13, 0.1] },
  cadeau: { visage: [0, 0.32, 0.32], taille: 1, haut: [0, 0.72, 0], cou: [0.47, 0.39, 0.34], roues: [0.26, 0.2] },
}
const NOIR = '#2E2A28', BLANC = '#FFFDF6', ROUGE = '#C8483A', BOIS = '#8A5D36'
const M = new Map<string, MeshStandardMaterial>()
const de = (c: string) => { let m = M.get(c); if (!m) M.set(c, (m = lisse(c))); return m }
const boule = (r: number) => new SphereGeometry(r, 14, 10)
const tuyau = (pts: V3[], r: number) => new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), 20, r, 7)

/** Deux yeux et une bouche. */
class Visage {
  readonly groupe = new Group()
  private readonly yeux: Object3D[] = []
  private readonly clos: Object3D[] = []
  private readonly bouche: Mesh
  constructor() {
    for (const s of [-1, 1]) {
      const o = new Group()
      o.position.x = s * 0.1
      pose(o, boule(0.062), de(BLANC), 0, 0, 0).scale.z = 0.45
      pose(o, boule(0.034), de(NOIR), s * -0.008, -0.004, 0.022).scale.z = 0.4
      pose(o, boule(0.011), de(BLANC), s * -0.008 + 0.012, 0.012, 0.036)
      const c = pose(this.groupe, new TorusGeometry(0.045, 0.011, 6, 12, Math.PI), de(NOIR), s * 0.1, 0.005, 0.03)
      c.rotation.z = Math.PI
      this.yeux.push(o)
      this.clos.push(c)
      this.groupe.add(o)
    }
    this.bouche = pose(this.groupe, boule(0.05), de('#8E2F2A'), 0, -0.115, 0.012)
  }
  image(ouverts: number, bouche: number): void {
    const dort = ouverts < 0.15
    this.yeux.forEach((o) => { o.visible = !dort; o.scale.y = Math.max(0.15, ouverts) })
    this.clos.forEach((o) => (o.visible = dort))
    this.bouche.scale.set(1.15 - 0.35 * bouche, 0.22 + 0.9 * bouche, 0.4)
  }
}

/** Ce que l'invention porte, posé sur ses ancres (`g` : le corps, qui bouge). Rend la hauteur gagnée (les roulettes). */
function habiller(g: Group, quoi: Id<typeof ACCESSOIRES>, a: Ancres): number {
  const o = new Group()
  if (quoi === 'lunettes') {
    for (const s of [-1, 1]) pose(o, new TorusGeometry(0.083, 0.015, 8, 22), de(NOIR), s * 0.1, 0, 0.05)
    pose(o, tuyau([[-0.03, 0.02, 0.05], [0, 0.04, 0.055], [0.03, 0.02, 0.05]], 0.012), de(NOIR), 0, 0, 0)
    for (const s of [-1, 1]) pose(o, tuyau([[s * 0.18, 0.01, 0.05], [s * 0.21, 0.01, 0.01], [s * 0.21, 0.0, -0.06]], 0.012), de(NOIR), 0, 0, 0)
    o.position.set(...a.visage)
    o.scale.setScalar(a.taille)
  } else if (quoi === 'moustache') {
    for (const s of [-1, 1]) {
      pose(o, tuyau([[s * 0.01, -0.068, 0.05], [s * 0.08, -0.088, 0.055], [s * 0.15, -0.07, 0.045], [s * 0.19, -0.025, 0.03]], 0.021), de('#5A3A22'), 0, 0, 0)
      pose(o, new ConeGeometry(0.021, 0.05, 7), de('#5A3A22'), s * 0.198, -0.004, 0.027).rotation.z = s * -0.4
    }
    pose(o, boule(0.024), de(ROUGE), 0, -0.045, 0.06)
    o.position.set(...a.visage)
    o.scale.setScalar(a.taille * 1.15)
  } else if (quoi === 'chapeau') {
    pose(o, new CylinderGeometry(0.21, 0.21, 0.022, 20), de('#2F5D62'), 0, 0.01, 0)
    pose(o, new CylinderGeometry(0.135, 0.12, 0.21, 20), de('#2F5D62'), 0, 0.12, 0)
    pose(o, new CylinderGeometry(0.126, 0.124, 0.045, 20), de('#E9BE3E'), 0, 0.045, 0)
    o.position.set(...a.haut)
    o.rotation.z = -0.12
  } else if (quoi === 'parapluie') {
    pose(o, new CylinderGeometry(0.012, 0.012, 0.5, 7), de(BOIS), 0, 0.2, 0)
    const n = 8
    for (let i = 0; i < n; i++) {
      const t = pose(o, new ConeGeometry(0.46, 0.2, 3, 1, true, (i / n) * Math.PI * 2, (Math.PI * 2) / n), de(i % 2 ? '#F3E6C8' : ROUGE), 0, 0.42, 0)
      t.castShadow = true
    }
    pose(o, boule(0.022), de(BOIS), 0, 0.535, 0)
    o.position.set(...a.haut).y -= 0.05
    o.rotation.z = 0.1
  } else if (quoi === 'écharpe') {
    const [y, rx, rz] = a.cou, r = 0.045
    const anneau = pose(o, new TorusGeometry(1, 1, 8, 30), de('#3F78B5'), 0, y, 0)
    anneau.geometry.dispose()
    anneau.geometry = tuyauFerme(rx + r * 0.6, rz + r * 0.6, r)
    for (const [dx, l] of [[0.0, 0.24], [0.085, 0.17]]) {
      const p = pose(o, new CapsuleGeometry(0.038, l, 4, 8), de('#3F78B5'), rx * 0.45 + dx, y - l / 2 - 0.02, rz * 0.9 + r * 1.3)
      p.rotation.z = dx ? 0.16 : -0.05
      pose(p, new CylinderGeometry(0.0395, 0.0395, 0.035, 8), de('#F3E6C8'), 0, -l / 2, 0)
    }
  } else {
    const [x, z, bas = 0] = a.roues, r = 0.07
    for (const [i, j] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const w = pose(o, new CylinderGeometry(r, r, 0.05, 14), de(NOIR), i * x, bas - r, j * z)
      w.rotation.z = Math.PI / 2
      w.name = 'roue'
      pose(w, new CylinderGeometry(r * 0.45, r * 0.45, 0.056, 10), de('#E9BE3E'), 0, 0, 0)
      pose(o, new CylinderGeometry(0.014, 0.014, 0.08, 6), de('#9AA3AD'), i * x, bas, j * z)
    }
    g.add(o)
    return r * 2 - bas
  }
  g.add(o)
  return 0
}
const tuyauFerme = (rx: number, rz: number, r: number): BufferGeometry => {
  const p = new CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const u = (i / 24) * Math.PI * 2; return new Vector3(Math.cos(u) * rx, Math.sin(u * 3) * 0.008, Math.sin(u) * rz) }), true)
  return new TubeGeometry(p, 48, r, 8, true)
}

// ─── Les petits signes qui montent (une note, un « Z ») ─────────────────────────────────────────────────────────
const SIGNES = new Map<string, CanvasTexture>()
function signe(texte: string, couleur: string): CanvasTexture {
  let t = SIGNES.get(texte)
  if (!t) {
    const c = document.createElement('canvas')
    c.width = c.height = 96
    const g = c.getContext('2d')!
    g.font = 'bold 74px Andika, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineJoin = 'round'
    g.lineWidth = 10
    g.strokeStyle = '#FFFDF6'
    g.strokeText(texte, 48, 50)
    g.fillStyle = couleur
    g.fillText(texte, 48, 50)
    t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    SIGNES.set(texte, t)
  }
  return t
}
let HALO: CanvasTexture | null = null
function halo(): CanvasTexture {
  if (HALO) return HALO
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!, f = g.createRadialGradient(64, 64, 4, 64, 64, 62)
  f.addColorStop(0, 'rgba(255,240,170,1)')
  f.addColorStop(0.4, 'rgba(255,220,110,.5)')
  f.addColorStop(1, 'rgba(255,210,90,0)')
  g.fillStyle = f
  g.fillRect(0, 0, 128, 128)
  return (HALO = new CanvasTexture(c))
}

/** Ce que fait une action à l'instant t (secondes) : où est le corps, comment il est penché, écrasé ; l'œil, la bouche. */
interface Pose { y: number; x: number; z: number; lacet: number; roulis: number; sx: number; sy: number; oeil: number; bouche: number }
const repos = (): Pose => ({ y: 0, x: 0, z: 0, lacet: 0, roulis: 0, sx: 1, sy: 1, oeil: 1, bouche: 0.15 })
const TAU = Math.PI * 2
/** Toutes les combien de secondes l'action se fait entendre, et avec quel son. */
const SONS: Record<Id<typeof ACTIONS>, [Son, number]> = { chante: ['air', 4], vole: ['flap', 1.6], brille: ['scintille', 3], danse: ['air', 4], saute: ['boing', 1.05], ronfle: ['ronfle', 3] }
const GESTES: Record<Id<typeof ACTIONS>, (t: number) => Pose> = {
  chante: (t) => ({ ...repos(), roulis: 0.1 * Math.sin(t * TAU / 1.8), y: 0.02 * Math.abs(Math.sin(t * TAU / 0.9)), sy: 1 + 0.03 * Math.sin(t * TAU / 0.9), bouche: 0.35 + 0.55 * Math.abs(Math.sin(t * TAU / 1.15)) }),
  vole: (t) => ({ ...repos(), y: 0.42 + 0.1 * Math.sin(t * 2.2), x: 0.2 * Math.sin(t * 1.1), z: 0.1 * Math.cos(t * 1.1), roulis: -0.12 * Math.cos(t * 1.1), bouche: 0.4 }),
  brille: (t) => ({ ...repos(), y: 0.02 * Math.sin(t * 2), sx: 1 + 0.02 * Math.sin(t * 3), sy: 1 + 0.02 * Math.sin(t * 3), bouche: 0.2 }),
  danse: (t) => { const u = (t / 3.6) % 1, tour = u > 0.7 ? (u - 0.7) / 0.3 : 0; return { ...repos(), x: 0.13 * Math.sin(t * TAU / 1.8), roulis: 0.17 * Math.sin(t * TAU / 0.9), y: 0.05 * Math.abs(Math.sin(t * TAU / 0.9)), lacet: tour * tour * (3 - 2 * tour) * TAU, bouche: 0.35 } },
  saute: (t) => { const u = (t % 1.05) / 1.05, k = Math.min(1, Math.max(0, (u - 0.18) / 0.64)), h = 4 * k * (1 - k), e = u < 0.18 ? Math.sin((u / 0.18) * Math.PI) : u > 0.82 ? Math.sin(((u - 0.82) / 0.18) * Math.PI) : 0; return { ...repos(), y: 0.5 * h, sy: 1 - 0.2 * e + 0.05 * h, sx: 1 + 0.1 * e - 0.03 * h, bouche: 0.2 + 0.6 * h } },
  ronfle: (t) => { const u = 0.5 - 0.5 * Math.cos((t * TAU) / 3); return { ...repos(), sy: 1 + 0.07 * u, sx: 1 + 0.025 * u, roulis: 0.07, oeil: 0, bouche: 0.1 + 0.5 * (1 - u) } },
}

export class Invention {
  readonly groupe = new Group()
  /** Ce qui bouge (le groupe, lui, reste où la page le pose). */
  readonly corps = new Group()
  private readonly visage = new Visage()
  private readonly signes: Sprite[] = []
  private readonly ailes: Object3D[] = []
  private readonly roues: Object3D[] = []
  private readonly matiere: MeshStandardMaterial | null = null
  private halo: Sprite | null = null
  private t = 0
  private dernier = -1
  private readonly action: Id<typeof ACTIONS>
  private readonly sol: number
  readonly hauteur: number

  /** `son` : joue le bruit de ce qu'elle fait (la page le tait quand il faut). */
  constructor(readonly phrase: Phrase, private readonly son: (s: Son) => void = () => {}) {
    const objet = OBJETS[phrase[0]].id, a = ANCRES[objet]
    this.action = ACTIONS[phrase[1]].id
    const m = objetDuMot(objet as MotObjet)
    m.rotation.y = a.lacet ?? 0
    if (this.action === 'brille') {
      this.matiere = (m.material as MeshStandardMaterial).clone()
      this.matiere.emissive.set('#FFD873')
      m.material = this.matiere
      this.halo = new Sprite(new SpriteMaterial({ map: halo(), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }))
      this.halo.position.set(0, 0.5, -0.1)
      this.groupe.add(this.halo)
    }
    this.corps.add(m)
    this.visage.groupe.position.set(...a.visage)
    this.visage.groupe.scale.setScalar(a.taille)
    this.corps.add(this.visage.groupe)
    this.sol = habiller(this.corps, ACCESSOIRES[phrase[2]].id, a)
    this.corps.traverse((o) => { if (o.name === 'roue') this.roues.push(o) })
    if (this.action === 'vole') for (const s of [-1, 1]) {
      const aile = new Group()
      for (let i = 0; i < 3; i++) { const p = pose(aile, new CapsuleGeometry(0.05, 0.24 - i * 0.05, 4, 8), de(BLANC), s * (0.15 - i * 0.02), -i * 0.075, 0); p.rotation.z = s * (Math.PI / 2 + 0.2 + i * 0.25); p.scale.z = 0.35 }
      aile.position.set(s * a.cou[1] * 0.85, a.cou[0] + 0.12, -a.cou[2] * 0.5)
      this.ailes.push(aile)
      this.corps.add(aile)
    }
    if (this.action === 'chante' || this.action === 'ronfle') for (let i = 0; i < 3; i++) {
      const s = new Sprite(new SpriteMaterial({ map: this.action === 'chante' ? signe(i % 2 ? '♫' : '♪', '#C8483A') : signe('Z', '#3F78B5'), transparent: true, depthWrite: false }))
      this.signes.push(s)
      this.groupe.add(s)
    }
    this.hauteur = this.sol + a.haut[1] + 0.25
    this.groupe.add(this.corps)
    this.image(0)
  }

  image(dt: number): void {
    this.t += dt
    const t = this.t, p = GESTES[this.action](t), a = ANCRES[OBJETS[this.phrase[0]].id]
    const [bruit, chaque] = SONS[this.action], n = Math.floor(t / chaque)
    if (n !== this.dernier) { this.dernier = n; if (dt) this.son(bruit) }
    this.corps.position.set(p.x, this.sol + p.y, p.z)
    this.corps.rotation.set(0, p.lacet, p.roulis)
    this.corps.scale.set(p.sx, p.sy, p.sx)
    const cligne = p.oeil && t % 3.4 > 3.25 ? 0.2 : p.oeil
    this.visage.image(cligne, p.bouche)
    this.ailes.forEach((o, i) => (o.rotation.z = (i ? 1 : -1) * 0.55 * Math.sin(t * 9)))
    for (const r of this.roues) r.rotation.x = p.x * 12
    this.signes.forEach((s, i) => {
      const u = (t / 2.7 + i / 3) % 1
      s.position.set(a.visage[0] + 0.28 + 0.14 * Math.sin(u * 5 + i) + u * 0.12, this.sol + a.visage[1] + 0.12 + u * 0.85, 0.3)
      s.scale.setScalar(0.16 + 0.16 * u)
      s.material.opacity = Math.min(1, u * 6, (1 - u) * 3)
    })
    if (this.matiere) this.matiere.emissiveIntensity = 0.26 + 0.16 * Math.sin(t * 3)
    this.halo?.scale.setScalar(1.9 + 0.25 * Math.sin(t * 3))
  }
  liberer(): void { this.groupe.removeFromParent() }
}
