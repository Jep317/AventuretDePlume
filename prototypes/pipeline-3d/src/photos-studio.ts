// L'outil des vieilles photos de l'album du Capitaine (jeu annexe 17, lot JA9) : chaque photo est une petite scène montée
// avec les vrais modèles, prise une fois, passée en brun. outils/photos-capitaine.cjs ouvre cette page et écrit
// src/attente/photo-<id>.webp : le jeu ne charge que les images. Victor et Olga ne vivent plus sur l'île : ce sont ici
// des silhouettes simples, aux couleurs et aux habits de leurs portraits du terrier (atelier/objets/_terrier.py).
// L'album ne montre ni encre violette ni tunnel (fin/lots-mystere.md, « Pour JA9 »).
import { Color, CylinderGeometry, DoubleSide, Fog, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry, type Object3D, type PerspectiveCamera } from 'three'
import { lueur } from './grande-lanterne'
import type { PhotoId } from './photos-capitaine.textes'
import type { Personnage } from './personnage'
import { octets, rendu } from './rendu'
import { Tableau, type Ressources } from './tableau'

const GLB = import.meta.glob(['../modele/{capitaine,berenice,rosalie,hector,mila,lucie}/{capitaine,berenice,rosalie,hector,mila,lucie}.glb', '../modele/objets/{halte_lanterne,grenier_lanterne,murmures_ile,quai_phare}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{capitaine,berenice,rosalie,hector,mila,lucie}/*.png', '../modele/objets/{halte_lanterne,grenier_lanterne,murmures_ile,quai_phare}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{capitaine,berenice,rosalie,hector,mila,lucie}/{capitaine,berenice,rosalie,hector,mila,lucie}.json', '../modele/objets/{halte_lanterne,grenier_lanterne,murmures_ile,quai_phare}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }

const L = 640, H = 590                             // les proportions de l'étiquette « photo » (quai_album)
const canvas = document.querySelector<HTMLCanvasElement>('#vue')!
const R = rendu(canvas, true)
R.orbit.enabled = false
R.renderer.setPixelRatio(1)
R.renderer.setSize(L, H, false)
const cam = R.camera as PerspectiveCamera
cam.aspect = L / H
cam.far = 200

// ─── Des formes simples ──────────────────────────────────────────────────────────────────────────────────────────
type P3 = [number, number, number]
const mat = (c: string) => new MeshStandardMaterial({ color: c, roughness: 0.85 })
function forme(g: BufferGeometry, c: string, en: P3, taille: P3 = [1, 1, 1], tour: P3 = [0, 0, 0]): Mesh {
  const m = new Mesh(g, mat(c))
  m.position.set(...en)
  m.scale.set(...taille)
  m.rotation.set(...tour)
  m.castShadow = m.receiveShadow = true
  return m
}
const boule = (c: string, en: P3, r: P3, tour?: P3) => forme(new SphereGeometry(1, 28, 20), c, en, r, tour)
/** Un bras (ou un pied) d'un point à l'autre. */
function membre(c: string, a: P3, b: P3, r: number): Group {
  const de = new Vector3(...a), au = new Vector3(...b), g = new Group()
  const m = forme(new CylinderGeometry(r, r, de.distanceTo(au), 14), c, [0, 0, 0])
  m.position.copy(de).add(au).multiplyScalar(0.5)
  m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), au.clone().sub(de).normalize())
  g.add(m, boule(c, a, [r, r, r]), boule(c, b, [r * 1.25, r * 1.25, r * 1.25]))
  return g
}
const oeil = (x: number, y: number, z: number, r = 0.02) => [boule('#231A14', [x, y, z], [r, r * 1.15, r * 0.6]), boule('#FFFFFF', [x + r * 0.3, y + r * 0.45, z + r * 0.5], [r * 0.3, r * 0.3, r * 0.2])]
const groupe = (...o: Object3D[]) => { const g = new Group(); g.add(...o); return g }

/** Victor, un vieux blaireau à lunettes rondes, écharpe et manteau ; `main` : où va sa main gauche. */
function victor(main: P3): Group {
  const g = groupe(boule('#6A4F37', [0, 0.34, 0], [0.2, 0.28, 0.17]), boule('#5C7A4A', [0, 0.59, 0.02], [0.15, 0.05, 0.14]), boule('#EFEAE0', [0, 0.76, 0.02], [0.17, 0.17, 0.155]), boule('#EFEAE0', [0, 0.7, 0.15], [0.07, 0.055, 0.08]), boule('#2B2320', [0, 0.73, 0.225], [0.028, 0.022, 0.02]))
  for (const s of [-1, 1]) {
    g.add(boule('#3A3632', [s * 0.12, 0.9, 0], [0.045, 0.045, 0.03]), boule('#3A3632', [s * 0.075, 0.79, 0.1], [0.042, 0.12, 0.075], [0, s * 0.3, -s * 0.16]), boule('#EFEAE0', [s * 0.075, 0.775, 0.165], [0.034, 0.036, 0.02]), ...oeil(s * 0.073, 0.775, 0.183))
    g.add(forme(new TorusGeometry(0.047, 0.006, 8, 28), '#C79A4A', [s * 0.075, 0.775, 0.195]), boule('#3A3632', [s * 0.09, 0.04, 0.04], [0.065, 0.045, 0.1]))
  }
  g.add(membre('#6A4F37', [0.17, 0.48, 0.03], main, 0.045), membre('#6A4F37', [-0.17, 0.48, 0.03], [-0.24, 0.27, 0.08], 0.045))
  return g
}
/** Olga, une oie blanche au chapeau de paille, collier de laine ; `aile` : où va le bout de son aile. */
function olga(aile: P3): Group {
  const g = groupe(boule('#F7F3EA', [0, 0.36, -0.02], [0.21, 0.25, 0.23]), boule('#DDD5C6', [0, 0.36, -0.24], [0.1, 0.07, 0.12], [0.5, 0, 0]), membre('#F7F3EA', [0, 0.5, 0.05], [0, 0.82, 0.08], 0.072), forme(new TorusGeometry(0.085, 0.024, 10, 28), '#C8573F', [0, 0.62, 0.062], [1, 1, 1], [Math.PI / 2 - 0.1, 0, 0]),
    boule('#F7F3EA', [0, 0.9, 0.1], [0.115, 0.11, 0.115]), boule('#E39A3C', [0, 0.875, 0.235], [0.05, 0.03, 0.075]), boule('#D9B45E', [0, 0.985, 0.07], [0.23, 0.022, 0.21], [0.12, 0, 0]), boule('#D9B45E', [0, 1.02, 0.06], [0.11, 0.075, 0.11]), boule('#B8432F', [0, 1.0, 0.065], [0.118, 0.022, 0.118]))
  for (const s of [-1, 1]) g.add(...oeil(s * 0.055, 0.915, 0.195, 0.021), membre('#E39A3C', [s * 0.07, 0.16, 0.02], [s * 0.07, 0.03, 0.03], 0.018), boule('#E39A3C', [s * 0.07, 0.015, 0.08], [0.055, 0.016, 0.08]))
  g.add(membre('#F7F3EA', [-0.17, 0.46, 0.02], aile, 0.05), boule('#DDD5C6', [0.2, 0.36, -0.02], [0.055, 0.17, 0.14]))
  return g
}
/** Une petite cloche de bronze, son anneau en 0. */
const clochette = () => groupe(forme(new TorusGeometry(0.025, 0.008, 8, 18), '#8A6A3A', [0, 0, 0]), boule('#C79A4A', [0, -0.055, 0], [0.05, 0.04, 0.05]), forme(new CylinderGeometry(0.05, 0.085, 0.09, 24), '#C79A4A', [0, -0.1, 0]), forme(new TorusGeometry(0.085, 0.01, 8, 28), '#8A6A3A', [0, -0.145, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), boule('#5B4A2E', [0.02, -0.165, 0], [0.022, 0.025, 0.022]))
/** Une étoile à cinq branches, bien visible. */
function etoile(en: P3, k: number): Group {
  const g = new Group()
  for (let i = 0; i < 5; i++) { const m = new Mesh(new SphereGeometry(1, 10, 8), new MeshBasicMaterial({ color: '#FFFFFF', fog: false })), a = (i * 2 * Math.PI) / 5; m.scale.set(k * 0.2, k * 0.62, k * 0.1); m.position.set(Math.sin(a) * k * 0.42, Math.cos(a) * k * 0.42, 0); m.rotation.z = -a; g.add(m) }
  g.position.set(...en)
  return g
}
/** Une barque ouverte, la pointe vers +x, le bord à y = 0. */
function barque(): Group {
  const coque = forme(new SphereGeometry(1, 40, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#E9E2CC', [0, 0, 0], [0.95, 0.36, 0.4])
  ;(coque.material as MeshStandardMaterial).side = DoubleSide
  return groupe(coque, forme(new TorusGeometry(1, 0.03, 8, 48), '#8E6A42', [0, 0, 0], [0.95, 0.4, 1], [Math.PI / 2, 0, 0]), forme(new CylinderGeometry(0.33, 0.33, 0.03, 24), '#B98F62', [-0.45, -0.06, 0]))
}
const rame = (a: P3, b: P3) => groupe(membre('#C9A06A', a, b, 0.018), boule('#C9A06A', b, [0.06, 0.12, 0.03]))
const sol = (c: string, y = 0) => { const m = new Mesh(new CylinderGeometry(60, 60, 0.02, 48), mat(c)); m.position.y = y - 0.01; m.receiveShadow = true; return m }
const colline = (c: string, en: P3, r: P3) => boule(c, en, r)

// ─── Les six photos ──────────────────────────────────────────────────────────────────────────────────────────────
interface Scene { ciel: string; vue: number[]; objets?: string[]; gens?: { id: string; en: [number, number]; lacet: number; geste?: string; avec?: string; quand?: number; echelle?: number }[]; monter: (g: Group, o: (id: string) => Object3D, gens: (id: string) => Personnage) => void }
const SCENES: Record<PhotoId, Scene> = {
  // Il tend sa perche vers la Lanterne ; une seule étoile dans le ciel du soir.
  victor: { ciel: '#6E7C94', objets: ['halte_lanterne'], vue: [0.35, 0.8, 3.7, 0.35, 0.95, 0, 38], monter: (g, o) => {
    const b = victor([0.27, 0.72, 0.2]); b.position.set(-0.3, 0, 0.5); b.rotation.y = 0.3
    const l = o('halte_lanterne'); l.scale.setScalar(0.22); l.position.set(0.85, 0, -0.6)
    g.add(sol('#7E8A62'), colline('#5E6C5A', [-4, -0.5, -9], [5, 2.2, 3]), b, etoile([-0.75, 2.1, -3], 0.26), membre('#8E6A42', [-0.02, 0.5, 0.62], [0.42, 1.32, 0.3], 0.016), boule('#FFF6D8', [0.44, 1.38, 0.29], [0.045, 0.075, 0.045]))
  } },
  // Une cloche au bout de l'aile, dans la brume.
  olga: { ciel: '#C9CDCF', vue: [0.0, 0.85, 2.5, -0.1, 0.68, 0, 38], monter: (g) => {
    const x = olga([-0.42, 0.78, 0.16]); x.rotation.y = 0.15
    const c = clochette(); c.scale.setScalar(1.6); c.position.set(-0.4, 0.74, 0.24); c.rotation.z = 0.35
    for (const s of [0, 1, 2]) g.add(forme(new TorusGeometry(0.24 + s * 0.09, 0.006, 6, 40, 0.9), '#FFFFFF', [-0.4, 0.56, 0.24], [1, 1, 1], [0, 0, Math.PI - 0.45]))
    g.add(sol('#A9AB9E'), x, c, colline('#8E948E', [2.4, -0.3, -4], [1.7, 1.5, 1]), colline('#8E948E', [-2.6, -0.3, -5], [2, 1.9, 1]))
    R.monde.fog = new Fog('#C9CDCF', 2.4, 7)
  } },
  // L'île du lac de la forêt, avec son fanal allumé.
  fanal: { ciel: '#76849A', objets: ['murmures_ile'], vue: [0, 1.2, 4.4, 0, 0.45, 0, 38], monter: (g, o) => { g.add(sol('#54708A'), colline('#4D5E50', [-5, -0.6, -9], [6, 2.4, 3]), colline('#4D5E50', [5, -0.6, -10], [6, 3, 3])); const i = o('murmures_ile'); i.scale.setScalar(0.2); i.position.set(0, 0, 0); const h = lueur('#FFFFFF'); h.position.set(0.2, 1.17, 0); h.scale.setScalar(1.1); g.add(h) } },
  // Olga tend la lanterne ; Bérénice, encore petite, ouvre les pattes.
  berenice: { ciel: '#D8D2BE', objets: ['grenier_lanterne'], gens: [{ id: 'berenice', en: [0.46, 0.2], lacet: -0.85, geste: 'joie', quand: 0.5, echelle: 0.78 }], vue: [0.0, 0.8, 2.6, 0.0, 0.6, 0, 38], monter: (g, o) => {
    const x = olga([0.0, 0.56, 0.52]); x.position.set(-0.42, 0, 0); x.rotation.y = 0.95
    const l = o('grenier_lanterne'); l.scale.setScalar(1.5); l.position.set(0.03, 0.55, 0.42)
    g.add(sol('#A3A77E'), colline('#8A9470', [-3, -0.4, -6], [4, 1.8, 2]), colline('#7C8866', [3.4, -0.4, -7], [4, 2.3, 2]), x)
  } },
  // Le Capitaine rame ; le phare au loin.
  capitaine: { ciel: '#B9C6CC', objets: ['quai_phare'], gens: [{ id: 'capitaine', en: [-0.05, 0], lacet: 0.6, geste: 'montrerL', avec: 'montrerR', quand: 1 }], vue: [0.35, 1.0, 3.3, 0.3, 0.62, 0, 40], monter: (g, o, gens) => {
    const p = o('quai_phare'), b = barque(), c = gens('capitaine')
    p.scale.setScalar(0.85); p.position.set(2.5, 0.2, -6)
    b.position.set(0.02, 0.24, 0); b.rotation.y = -0.12
    c.racine.position.y = -0.06
    c.racine.updateMatrixWorld(true)
    g.add(sol('#6F93A6'), b)
    for (const cote of ['L', 'R'] as const) { const m = c.paume(cote).centre; g.add(rame([m.x + (cote === 'R' ? 0.09 : 0), m.y, m.z], cote === 'L' ? [0.95, 0.02, 0.75] : [-0.75, 0.02, 0.85])) }
  } },
  // Tout le monde danse sous la Lanterne allumée.
  fete: { ciel: '#5E6A84', objets: ['halte_lanterne'], gens: [{ id: 'rosalie', en: [-1.05, 0.35], lacet: 0.5, geste: 'joie', quand: 0.55 }, { id: 'mila', en: [-0.4, 0.8], lacet: 0.2, geste: 'joie', quand: 0.4 }, { id: 'lucie', en: [0.42, 0.8], lacet: -0.2, geste: 'joie', quand: 0.7 }, { id: 'hector', en: [1.05, 0.35], lacet: -0.5, geste: 'joie', quand: 0.5 }], vue: [0, 1.0, 4.6, 0, 1.0, 0, 38], monter: (g, o) => {
    g.add(sol('#7E8A62'), colline('#4E5A50', [-6, -0.6, -9], [6, 2.4, 3]), colline('#4E5A50', [6, -0.6, -9], [6, 2.8, 3]))
    const l = o('halte_lanterne'); l.scale.setScalar(0.33); l.position.set(0, 0, -1.6)
    for (const [x, y] of [[-1.5, 2.15], [-0.8, 2.35], [0.9, 2.3], [1.55, 2.1]]) g.add(etoile([x, y, -2], 0.09))
  } },
}

/** La photo passée en brun, un peu pâlie aux bords, avec sa marge blanche. */
function vieillir(): string {
  const c = document.createElement('canvas')
  c.width = L; c.height = H
  const p = c.getContext('2d')!
  p.filter = 'grayscale(1) contrast(1.12) brightness(0.97) sepia(0.62)'
  p.drawImage(canvas, 0, 0, L, H)
  p.filter = 'none'
  const v = p.createRadialGradient(L / 2, H / 2, H * 0.42, L / 2, H / 2, H * 0.78)
  v.addColorStop(0, 'rgba(90, 60, 30, 0)')
  v.addColorStop(1, 'rgba(70, 44, 20, 0.45)')
  p.fillStyle = v
  p.fillRect(0, 0, L, H)
  p.strokeStyle = '#F7F1E2'
  p.lineWidth = 36
  p.strokeRect(0, 0, L, H)
  return c.toDataURL('image/webp', 0.88)
}

async function photo(id: PhotoId): Promise<string> {
  const s = SCENES[id], g = new Group()
  R.monde.background = new Color(s.ciel)
  R.monde.fog = null
  const T = await Tableau.monter({ nom: id, meubles: (s.objets ?? []).map((o) => ({ id: o, objet: o, en: [0, 0] as [number, number] })), objets: [], personnages: (s.gens ?? []).map((x) => ({ id: x.id, modele: x.id, porte: ((FICHES[`../modele/${x.id}/${x.id}.json`] as { tenue?: string[] }).tenue ?? []), en: x.en, lacet: x.lacet })), jeu: 0.002 }, res)
  // (Le châle violet de Bérénice est pour plus tard : sa peau de nuit n'en a pas.)
  await R.habiller(T, (c) => PNG['../modele/' + (c === 'berenice/berenice.png' ? 'berenice/berenice_nuit.png' : c)])
  const lampe = T.meubles.get('halte_lanterne')
  for (const x of s.gens ?? []) {
    const b = T.persos.get(x.id)!
    if (x.echelle) b.racine.scale.setScalar(x.echelle)
    b.mouvoir(0, x.geste ? [{ nom: x.geste, u: x.quand ?? 0.5 }, ...(x.avec ? [{ nom: x.avec, u: x.quand ?? 0.5 }] : [])] : [])
    b.poserPieds()
    b.racine.updateMatrixWorld(true)
    b.exprimer({ content: 0.8 }, { paupieres: 0, machoire: x.geste ? 0.3 : 0 })
  }
  s.monter(g, (o) => T.meubles.get(o)!.racine, (x) => T.persos.get(x)!)
  R.monde.add(g)
  if (lampe) {
    const c = lampe.fiche.accroches?.find((a) => /cristal|flamme|lumiere|fanal/.test(a.nom))?.centre
    // (Le cristal d'autrefois n'est pas fendu : une petite lueur forte cache la fente du modèle.)
    if (c) for (const k of [1.6, 0.55, 0.45]) { const h = lueur('#FFFFFF'); h.position.copy(lampe.racine.localToWorld(new Vector3(...c))); h.position.z += 0.85; h.scale.setScalar(k); g.add(h) }
  }
  cam.fov = s.vue[6]
  cam.position.set(s.vue[0], s.vue[1], s.vue[2])
  cam.lookAt(s.vue[3], s.vue[4], s.vue[5])
  cam.updateProjectionMatrix()
  R.monde.updateMatrixWorld(true)
  R.renderer.render(R.monde, cam)
  const url = vieillir()
  g.removeFromParent()
  for (const x of [...T.meubles.values(), ...T.persos.values()]) x.racine.removeFromParent()
  return url
}

declare global { interface Window { photo: (id: PhotoId) => Promise<string> } }
window.photo = photo
