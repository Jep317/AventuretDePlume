import { AmbientLight, CanvasTexture, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer, type Camera } from 'three'
import type { CompanionId } from '../data/companions'
import type { Mood } from '../components/Plume'
import { Acteur } from './acteur'
import { chargerCompagnon, FINESSE, teindre } from './chargement'
import { Effets } from './effets'
import { N, reaction, VISAGE, type NomNumero } from './numeros'
import { habiller } from './tenues'

/**
 * Les mascottes en 3D dans les écrans du jeu : une seule scène et un seul moteur de dessin pour tous les portraits,
 * dessinés l'un après l'autre et recopiés chacun dans son canvas (un navigateur n'accepte que quelques moteurs 3D).
 */

/** Le canvas déborde du dessin d'origine : place pour les sauts, les bras et les effets (en parts de la taille). */
export const CADRE = { l: 1.9, h: 1.75, bas: 0.12 }
/** Hauteur du dessin d'origine (aigrettes comprises), en mètres. */
const HAUT = 1.03

export interface Etat { id: CompanionId; couleur: string; tenue: string[]; mood: Mood; parle: boolean }
export class Portrait {
  acteur: Acteur | null = null
  readonly effets = new Effets()
  private mort = false
  private vu = false
  private cle = ''
  constructor(readonly canvas: HTMLCanvasElement, private etat: Etat, private readonly pret: (oui: boolean) => void) {
    void this.regler(etat)
    portraits.add(this)
    lancer()
  }
  async regler(e: Etat): Promise<void> {
    this.etat = e
    const cle = e.id
    try {
      if (this.cle !== cle) {
        this.cle = cle
        const b = await chargerCompagnon(e.id, e.couleur)
        if (this.mort || this.cle !== cle) return
        await habiller(b, this.etat.id, this.etat.tenue).catch(() => {})
        if (this.mort || this.cle !== cle) return
        const neuf = !this.acteur
        this.acteur = new Acteur(e.id, b)
        this.acteur.effets = this.effets
        this.visage()
        if (neuf && this.attend) this.reagir()
        dessiner(this)
      } else if (this.acteur) {
        const b = this.acteur.b
        this.visage()
        await Promise.all([teindre(b, e.id, e.couleur), habiller(b, e.id, e.tenue)])
      }
    } catch {
      if (!this.mort && this.cle === cle && !this.acteur) this.pret(false) // le dessin 2D reste
    }
  }
  /** Une première image est là : le canvas peut se montrer. */
  montrer(): void {
    if (this.vu) return
    this.vu = true
    this.pret(true)
  }
  private visage(): void {
    this.acteur!.humeur = VISAGE[this.etat.mood] ?? {}
    this.acteur!.parle = this.etat.parle
  }
  private attend = false
  reagir(): void {
    if (!this.acteur) {
      this.attend = true
      return
    }
    this.attend = false
    const n = reaction(this.etat.mood)
    if (n) this.acteur.jouer(n)
  }
  /** Joue un numéro précis, tourné de ce côté (radians). */
  jouer(nom: NomNumero, tour = 0): void {
    this.acteur?.jouer(N[nom])
    this.tour = tour
  }
  tour = 0
  detruire(): void {
    this.mort = true
    portraits.delete(this)
    this.effets.vider()
  }
}

const portraits = new Set<Portrait>()
let moteur: WebGLRenderer | null = null
/** Moteurs perdus et non rendus : au-delà de trois, on garde la dernière image. */
let perdus = 0
/**
 * Le moteur, ou null si la carte graphique vient de le reprendre (téléphone saturé, retour d'une autre application).
 * Chaque canvas garde alors sa dernière image, au lieu de se vider, jusqu'à ce que le moteur revienne ou soit refait.
 */
function prendre(): WebGLRenderer | null {
  moteur ??= preparer()
  return moteur.getContext().isContextLost() ? null : moteur
}
const scene = new Scene()
const camera = new PerspectiveCamera(18, 1, 0.5, 20)
const doigt = { x: 0, y: 0, a: -1e9 }
let ombre: Mesh | null = null
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function preparer(): WebGLRenderer {
  const r = new WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true })
  r.domElement.addEventListener('webglcontextlost', () => {
    setTimeout(() => {
      if (moteur !== r || !r.getContext().isContextLost() || ++perdus > 3) return
      r.dispose()
      moteur = null
    }, 2000)
  })
  r.setPixelRatio(1)
  r.setClearColor(0, 0)
  r.shadowMap.enabled = true
  r.shadowMap.type = PCFSoftShadowMap
  r.localClippingEnabled = true
  if (ombre) return r // la scène est déjà éclairée
  const cle = new DirectionalLight('#fff3df', 2.1)
  cle.position.set(-2, 4, 5)
  const contre = new DirectionalLight('#cfe4ff', 1.1)
  contre.position.set(3, 3, -4)
  scene.add(new HemisphereLight('#ffffff', '#d5c4ae', 1.5), new AmbientLight('#ffffff', 0.4), cle, contre)
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const d = g.createRadialGradient(32, 32, 4, 32, 32, 32)
  d.addColorStop(0, 'rgba(50,40,70,.34)')
  d.addColorStop(1, 'rgba(50,40,70,0)')
  g.fillStyle = d
  g.fillRect(0, 0, 64, 64)
  ombre = new Mesh(new PlaneGeometry(0.62, 0.5).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }))
  ombre.renderOrder = -1
  scene.add(ombre)
  addEventListener('pointermove', (e) => { doigt.x = e.clientX; doigt.y = e.clientY; doigt.a = performance.now() }, { passive: true })
  addEventListener('pointerdown', (e) => { doigt.x = e.clientX; doigt.y = e.clientY; doigt.a = performance.now() }, { passive: true })
  return r
}

function dessiner(p: Portrait): void {
  const a = p.acteur
  const L = p.canvas.clientWidth, H = p.canvas.clientHeight
  if (!a || !L || !H) return
  const moteur = prendre()
  if (!moteur) return
  const dpr = Math.min(FINESSE, devicePixelRatio || 1)
  const l = Math.round(L * dpr), h = Math.round(H * dpr)
  const T = moteur.domElement
  if (T.width < l || T.height < h) moteur.setSize(Math.max(T.width, l), Math.max(T.height, h), false)
  // tout le cadre mesure CADRE.h fois le dessin ; les pieds sont à `bas` du dessin d'origine
  const haut = HAUT * CADRE.h
  const milieu = haut / 2 - HAUT * CADRE.bas
  const loin = haut / 2 / Math.tan((camera.fov * Math.PI) / 360)
  camera.aspect = l / h
  camera.position.set(0, milieu + 0.12, loin)
  camera.lookAt(0, milieu, 0)
  camera.updateProjectionMatrix()
  scene.add(a.racine, p.effets.groupe)
  if (ombre) {
    const k = Math.max(0.35, 1 - a.corps.position.y + 0.36)
    ombre.position.set(a.corps.position.x, 0.002, 0.02 + a.corps.position.z)
    ombre.scale.setScalar(k)
  }
  moteur.setViewport(0, 0, l, h)
  moteur.setScissor(0, 0, l, h)
  moteur.setScissorTest(true)
  moteur.render(scene, camera)
  scene.remove(a.racine, p.effets.groupe)
  if (recopier(moteur, p.canvas, l, h)) p.montrer()
}

/** Recopie l'image dans son canvas en un seul geste (jamais vide entre deux), sauf si le moteur vient d'être perdu. */
function recopier(moteur: WebGLRenderer, canvas: HTMLCanvasElement, l: number, h: number): boolean {
  if (moteur.getContext().isContextLost()) return false
  if (canvas.width !== l || canvas.height !== h) {
    canvas.width = l
    canvas.height = h
  }
  const T = moteur.domElement
  const g = canvas.getContext('2d')!
  g.globalCompositeOperation = 'copy'
  g.drawImage(T, 0, T.height - h, l, h, 0, 0, l, h)
  return true
}

/** Dessine une autre scène avec le même moteur et la recopie dans son canvas (le ponton de la carte). Faux : pas d'image. */
export function dessinerScene(canvas: HTMLCanvasElement, sc: Scene, cam: Camera, l: number, h: number): boolean {
  const moteur = prendre()
  if (!moteur) return false
  const T = moteur.domElement
  if (T.width < l || T.height < h) moteur.setSize(Math.max(T.width, l), Math.max(T.height, h), false)
  moteur.setViewport(0, 0, l, h)
  moteur.setScissor(0, 0, l, h)
  moteur.setScissorTest(true)
  moteur.render(sc, cam)
  return recopier(moteur, canvas, l, h)
}

const regard = new Vector3()
let avant = 0
let marche = false
function lancer(): void {
  if (marche) return
  marche = true
  avant = performance.now()
  requestAnimationFrame(boucle)
}
function boucle(t: number): void {
  if (!portraits.size) {
    marche = false
    return
  }
  requestAnimationFrame(boucle)
  const dt = (t - avant) / 1000
  if (dt < 0.03) return // une trentaine d'images par seconde suffit
  avant = t
  const lent = calme()
  for (const p of portraits) {
    const a = p.acteur
    if (!a) continue
    const r = p.canvas.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight || !r.width) continue
    // elle suit le doigt (ou la souris) quelques secondes, sinon elle nous regarde
    if (t - doigt.a < 3500) regard.set(((doigt.x - r.left - r.width / 2) / r.height) * 2.6, 0.75 - ((doigt.y - r.top - r.height * 0.5) / r.height) * 2.2, 2.2)
    else regard.set(0, 0.72, 5)
    a.cible.copy(regard)
    if (lent) a.arreter()
    a.racine.rotation.y += (p.tour - a.racine.rotation.y) * Math.min(1, dt * 12)
    a.image(Math.min(0.1, dt))
    p.effets.image(Math.min(0.1, dt))
    dessiner(p)
  }
}
