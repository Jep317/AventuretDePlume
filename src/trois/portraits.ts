import { AmbientLight, CanvasTexture, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, Vector3, type Camera } from 'three'
import type { CompanionId } from '../data/companions'
import type { Mood } from '../components/Plume'
import { Acteur } from './acteur'
import { chargerCompagnon, teindre } from './chargement'
import { Effets } from './effets'
import { N, reaction, VISAGE, type NomNumero } from './numeros'
import { absence, CADENCE, cadrer, COUPURE, FINESSE, prendre, recopier } from './moteur'
import { habiller } from './tenues'
import { choisirVolte, equipement, estAuDos, V, type NomVolte } from './voltes'

/**
 * Les mascottes en 3D dans les écrans du jeu : une seule scène et un seul moteur de dessin pour tous les portraits,
 * dessinés l'un après l'autre et recopiés chacun dans son canvas (un navigateur n'accepte que quelques moteurs 3D).
 */

/** Le canvas déborde du dessin d'origine : place pour les sauts, les bras et les effets (en parts de la taille). */
export const CADRE = { l: 1.9, h: 1.75, bas: 0.12 }
/** Hauteur du dessin d'origine (aigrettes comprises), en mètres. */
const HAUT = 1.03

export interface Etat { id: CompanionId; couleur: string; tenue: string[]; mood: Mood; parle: boolean; montre?: string }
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
    // un objet du dos qu'on vient de mettre (ou qu'on propose d'acheter) : la mascotte se tourne pour le montrer
    const neufs = this.cle ? (this.cle === e.id ? e.tenue.filter((k) => !this.etat.tenue.includes(k)) : []) : e.montre ? [e.montre] : []
    if (neufs.some(estAuDos)) this.montrera = true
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
        if (!this.montrer3D() && neuf && this.attend) this.reagir()
        dessiner(this)
      } else if (this.acteur) {
        const b = this.acteur.b
        this.visage()
        await Promise.all([teindre(b, e.id, e.couleur), habiller(b, e.id, e.tenue)])
        this.montrer3D()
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
  /** Le moteur ne revient pas : le dessin 2D prend le relais. */
  cacher(): void {
    if (!this.vu) return
    this.vu = false
    this.pret(false)
  }
  private visage(): void {
    this.acteur!.humeur = VISAGE[this.etat.mood] ?? {}
    this.acteur!.parle = this.etat.parle
  }
  private montrera = false
  /** L'objet du dos est porté : place au défilé. */
  private montrer3D(): boolean {
    if (!this.montrera || !this.acteur || this.mort) return false
    this.montrera = this.attend = false
    this.acteur.jouer(V.defile)
    return true
  }
  /** Quand jouer la prochaine volte, si l'écran est calme (ms). */
  private prochaine = performance.now() + 6000 + Math.random() * 6000
  private derniere: NomVolte | null = null
  /** Un temps calme : une petite volte, de temps en temps, une seule mascotte à la fois. */
  flaner(t: number): void {
    const a = this.acteur
    if (!a || t < this.prochaine) return
    // il parle, on touche l'écran, il est triste ou il marche : plus tard
    if (a.occupe || this.etat.parle || t - touche < 5000 || t < libre || this.etat.mood === 'sad' || Math.abs(this.tour) > 0.05) {
      this.prochaine = t + 2000 + Math.random() * 2000
      return
    }
    const nom = (this.derniere = choisirVolte(equipement(this.etat.id, this.etat.tenue), this.derniere))
    a.jouer(V[nom])
    libre = t + V[nom].duree * 1000 + 3000
    this.prochaine = t + 14000 + Math.random() * 10000
  }
  private attend = false
  reagir(): void {
    if (this.montrera) return
    if (!this.acteur) {
      this.attend = true
      return
    }
    this.attend = false
    const n = reaction(this.etat.mood, equipement(this.etat.id, this.etat.tenue))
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
/** Dernier toucher de l'écran, et l'heure où une autre mascotte peut faire sa volte (ms). */
let touche = 0, libre = 0
const scene = new Scene()
const camera = new PerspectiveCamera(18, 1, 0.5, 20)
const doigt = { x: 0, y: 0, a: -1e9 }
let ombre: Mesh | null = null
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** La lumière et l'ombre au sol, une fois. */
function eclairer(): void {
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
  addEventListener('pointerdown', (e) => { touche = performance.now(); doigt.x = e.clientX; doigt.y = e.clientY; doigt.a = performance.now() }, { passive: true })
}

function dessiner(p: Portrait): void {
  const a = p.acteur
  const L = p.canvas.clientWidth, H = p.canvas.clientHeight
  if (!a || !L || !H) return
  const moteur = prendre()
  if (!moteur) return
  const dpr = Math.min(FINESSE, devicePixelRatio || 1)
  const l = Math.round(L * dpr), h = Math.round(H * dpr)
  if (!ombre) eclairer()
  cadrer(moteur, l, h)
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
  moteur.render(scene, camera)
  scene.remove(a.racine, p.effets.groupe)
  if (recopier(moteur, p.canvas, l, h)) p.montrer()
}

/** Dessine une autre scène avec le même moteur et la recopie dans son canvas (le ponton de la carte). Faux : pas d'image. */
export function dessinerScene(canvas: HTMLCanvasElement, sc: Scene, cam: Camera, l: number, h: number): boolean {
  const moteur = prendre()
  if (!moteur) return false
  cadrer(moteur, l, h)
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
  if (dt < CADENCE) return
  avant = t
  const lent = calme()
  if (absence() > COUPURE) for (const p of portraits) p.cacher()
  for (const p of portraits) {
    const a = p.acteur
    if (!a) continue
    const r = p.canvas.getBoundingClientRect()
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || !r.width) continue
    // elle suit le doigt (ou la souris) quelques secondes, sinon elle nous regarde
    if (t - doigt.a < 3500) regard.set(((doigt.x - r.left - r.width / 2) / r.height) * 2.6, 0.75 - ((doigt.y - r.top - r.height * 0.5) / r.height) * 2.2, 2.2)
    else regard.set(0, 0.72, 5)
    a.cible.copy(regard)
    if (lent) a.arreter()
    else p.flaner(t)
    a.racine.rotation.y += (p.tour - a.racine.rotation.y) * Math.min(1, dt * 12)
    a.image(Math.min(0.1, dt))
    p.effets.image(Math.min(0.1, dt))
    dessiner(p)
  }
}
