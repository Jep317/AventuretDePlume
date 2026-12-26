import { Color, PCFSoftShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Object3D } from 'three'
import { sfx, type Sfx } from '../../audio/sfx'
import type { CompanionId } from '../../data/companions'
import type { Deco } from '../../house/catalog'
import { Acteur, type Numero } from '../acteur'
import { chargerCompagnon } from '../chargement'
import { Effets } from '../effets'
import { habiller } from '../tenues'
import type { V3 } from '../modeler'
import { Decor } from './decor'
import { LIEUX, type Lieu, type NomLieu } from './lieux'

export type Vue = 'tout' | 'chambre' | 'jeux' | 'salon' | 'cuisine' | 'arbre' | 'jardin' | 'potager'
interface Cadre { c: V3; l: number; h: number; inc: number; tour?: number }
/** Les cadrages : le point regardé, la largeur et la hauteur à montrer, l'inclinaison. */
export const VUES: Record<Vue, Cadre> = {
  tout: { c: [-0.35, 2.25, 0.8], l: 12.4, h: 8.4, inc: 0.215 },
  chambre: { c: [-1.72, 3.02, -0.1], l: 3.5, h: 2.15, inc: 0.09 },
  jeux: { c: [1.72, 3.02, -0.1], l: 3.5, h: 2.15, inc: 0.09 },
  salon: { c: [-1.72, 0.9, -0.1], l: 3.5, h: 2.15, inc: 0.12 },
  cuisine: { c: [1.72, 0.9, -0.1], l: 3.5, h: 2.15, inc: 0.12 },
  arbre: { c: [-4.5, 1.5, 0.3], l: 3.9, h: 3.7, inc: 0.1 },
  jardin: { c: [-0.3, 0.7, 2.5], l: 6.9, h: 2.7, inc: 0.24 },
  potager: { c: [4.75, 0.75, 1.3], l: 3.2, h: 2.4, inc: 0.2 },
}
/** D'une pièce à l'autre, avec les flèches. */
export const TOUR: Vue[] = ['tout', 'chambre', 'jeux', 'cuisine', 'salon', 'arbre', 'jardin', 'potager']
const DEDANS: Vue[] = ['chambre', 'jeux', 'salon', 'cuisine']

export interface Habitant { a: Acteur; lieu: Lieu | null; nom: NomLieu | null; libre: boolean; objets: Object3D[] }
interface Trajet { a: Acteur; de: Vector3; a2: Vector3; ry0: number; ry1: number; t: number; d: number; haut: number; fini: () => void }
interface Anime { t: number; d: number; f: (u: number, t: number) => void; fini: () => void }

/**
 * La maison jouée : une scène, une caméra qui va d'une pièce à l'autre, les habitants dans leurs activités,
 * et de quoi écrire les gags comme un petit script (actions.ts) : `await T.bondir(…)`, `await T.jouer(…)`.
 */
export class Theatre {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(28, 1, 0.1, 90)
  readonly effets = new Effets()
  readonly decor: Decor
  readonly habitants = new Map<CompanionId, Habitant>()
  private readonly r: WebGLRenderer
  private mort = false
  /** Le temps s'arrête (les essais avancent image par image). */
  pause = false
  private avant = 0
  private images = 0
  private lent = 0
  private nettete: number
  t = 0
  private readonly trajets: Trajet[] = []
  private readonly animes: Anime[] = []
  private attentes: { t: number; fini: () => void }[] = []
  /** À chaque image (fête, cache-cache). */
  readonly toujours = new Set<(dt: number) => void>()
  private cadre: Cadre = VUES.tout
  private readonly vu = { c: new Vector3(...VUES.tout.c), l: VUES.tout.l, h: VUES.tout.h, inc: VUES.tout.inc, tour: 0 }
  private secousse = 0
  vue: Vue = 'tout'
  private L = 1
  private H = 1

  constructor(readonly canvas: HTMLCanvasElement, deco: Deco, nuit: boolean) {
    this.r = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.nettete = Math.min(2, devicePixelRatio || 1)
    this.r.shadowMap.enabled = true
    this.r.shadowMap.type = PCFSoftShadowMap
    this.r.shadowMap.autoUpdate = false
    this.scene.background = new Color('#8fcff0')
    this.decor = new Decor(deco, nuit)
    this.scene.add(this.decor.racine, this.effets.groupe)
    this.dimension()
    this.avant = performance.now()
    requestAnimationFrame(this.boucle)
  }

  dimension(): void {
    const l = this.canvas.clientWidth, h = this.canvas.clientHeight
    if (!l || !h) return
    this.L = l
    this.H = h
    this.r.setPixelRatio(this.nettete)
    this.r.setSize(l, h, false)
    this.camera.aspect = l / h
  }

  /** Fait entrer un compagnon (un à la fois : chacun apparaît dès qu'il est prêt). */
  async entrer(id: CompanionId, couleur: string, tenue: string[]): Promise<void> {
    if (this.habitants.has(id)) return
    const b = await chargerCompagnon(id, couleur)
    if (this.mort || this.habitants.has(id)) return
    await habiller(b, id, tenue).catch(() => {})
    if (this.mort) return
    const a = new Acteur(id, b)
    a.effets = this.effets
    this.scene.add(a.racine)
    this.habitants.set(id, { a, lieu: null, nom: null, libre: true, objets: [] })
  }

  /** Installe un habitant dans une activité, sur-le-champ. */
  installer(id: CompanionId, nom: NomLieu): void {
    const h = this.habitants.get(id)
    if (!h) return
    this.quitter(id)
    const l = LIEUX[nom]
    h.lieu = l
    h.nom = nom
    const p = nom === 'swing' ? this.decor.balancoire : this.scene
    p.add(h.a.racine)
    h.a.racine.position.set(...l.p)
    h.a.racine.rotation.set(0, l.ry, 0)
    h.a.asseoir(l.assis ?? null, l.pieds)
    h.a.fond = l.fond
    l.installe?.(h.a, this, h)
  }
  /** Change les meubles ; qui est sur la balançoire descend le temps de la remplacer. */
  meubler(deco: Deco): void {
    const la = [...this.habitants].find(([, h]) => h.nom === 'swing' && h.lieu)
    if (la) this.quitter(la[0])
    this.decor.decorer(deco)
    if (la) this.installer(la[0], 'swing')
  }
  /** Range les accessoires de son activité et le met debout, à la même place. */
  quitter(id: CompanionId): void {
    const h = this.habitants.get(id)
    if (!h) return
    if (h.lieu) h.lieu.quitte?.(h.a, this)
    for (const o of h.objets) o.removeFromParent()
    h.objets = []
    h.a.lacher()
    h.a.arreter()
    h.a.fond = null
    h.a.asseoir(null)
    const r = h.a.racine
    if (r.parent !== this.scene) this.scene.attach(r)
    r.rotation.set(0, r.rotation.y, 0)
    r.scale.setScalar(1)
    h.lieu = null
    r.visible = true
  }
  poser(o: Object3D, h: Habitant, p: V3, r: V3 = [0, 0, 0]): Object3D {
    o.position.set(...p)
    o.rotation.set(...r)
    this.scene.add(o)
    h.objets.push(o)
    return o
  }

  // ─── Le langage des gags ───────────────────────────────────────────────────
  attendre(s: number): Promise<void> {
    return new Promise((fini) => this.attentes.push({ t: this.t + s, fini }))
  }
  jouer(a: Acteur, n: Numero): Promise<void> {
    a.jouer(n)
    return this.attendre(n.duree)
  }
  bondir(a: Acteur, vers: V3 | Vector3, o: { d?: number; haut?: number; ry?: number; numero?: Numero } = {}): Promise<void> {
    const a2 = Array.isArray(vers) ? new Vector3(...vers) : vers.clone()
    const de = a.racine.position.clone()
    const loin = de.distanceTo(a2)
    const d = o.d ?? Math.min(0.95, 0.42 + loin * 0.12)
    if (o.numero) a.jouer(o.numero)
    sfx('vent')
    return new Promise((fini) => this.trajets.push({ a, de, a2, ry0: a.racine.rotation.y, ry1: o.ry ?? 0, t: 0, d, haut: o.haut ?? 0.3 + loin * 0.16, fini }))
  }
  animer(d: number, f: (u: number, t: number) => void): Promise<void> {
    return new Promise((fini) => this.animes.push({ t: 0, d, f, fini }))
  }
  objet<T extends Object3D>(o: T, p: V3 | Vector3): T {
    if (Array.isArray(p)) o.position.set(...p)
    else o.position.copy(p)
    this.scene.add(o)
    return o
  }
  /** Lance un objet en cloche. */
  lancer(o: Object3D, vers: Vector3 | (() => Vector3), d: number, haut: number, tour = 6): Promise<void> {
    const de = o.position.clone()
    return this.animer(d, (u) => {
      const b = typeof vers === 'function' ? vers() : vers
      o.position.lerpVectors(de, b, u)
      o.position.y += 4 * haut * u * (1 - u)
      o.rotation.x += tour * 0.03
      o.rotation.z += tour * 0.02
    })
  }
  son(n: Sfx): void {
    sfx(n)
  }
  secouer(k = 0.06): void {
    this.secousse = Math.max(this.secousse, k)
  }

  // ─── La caméra ─────────────────────────────────────────────────────────────
  voir(v: Vue): void {
    this.vue = v
    this.cadre = VUES[v]
  }
  /** Se rapproche d'un point (un acteur, un meuble). */
  approcher(p: Vector3 | V3, l = 2.3, h = 1.75, inc = 0.09): void {
    const c: V3 = Array.isArray(p) ? p : [p.x, p.y, p.z]
    this.cadre = { c, l, h, inc }
  }
  approcherActeur(a: Acteur, l = 2.4, h = 1.85): void {
    const p = a.racine.getWorldPosition(new Vector3())
    this.approcher([p.x, p.y + 0.62, p.z], l, h, 0.07)
  }
  /** La vitre du câlin : juste devant la caméra, dans l'axe d'un acteur tourné vers nous. */
  vitre(a: Acteur): { z: number; y: number } {
    const p = a.racine.getWorldPosition(new Vector3())
    const T = Math.tan((this.camera.fov * Math.PI) / 360)
    const D = Math.max(this.cadre.h / 2 / T, this.cadre.l / 2 / T / this.camera.aspect)
    return { z: Math.max(0.3, this.cadre.c[2] + D - p.z - 1.75), y: 0.0 + (this.cadre.c[1] - p.y - 0.5) * 0.9 }
  }
  private filmer(dt: number): void {
    const v = this.vu, c = this.cadre
    const k = 1 - Math.exp(-dt * 4.2)
    v.c.lerp(new Vector3(...c.c), k)
    v.l += (c.l - v.l) * k
    v.h += (c.h - v.h) * k
    v.inc += (c.inc - v.inc) * k
    const T = Math.tan((this.camera.fov * Math.PI) / 360)
    // écran étroit : on accepte de couper un peu les bords du jardin
    const l = c === VUES.tout && this.camera.aspect < 1.1 ? v.l * 0.78 : v.l
    const D = Math.max(v.h / 2 / T, l / 2 / T / this.camera.aspect)
    this.secousse *= Math.exp(-dt * 6)
    const s = this.secousse
    this.camera.position.set(v.c.x + Math.sin(this.t * 71) * s, v.c.y + D * Math.sin(v.inc) + Math.sin(this.t * 83) * s, v.c.z + D * Math.cos(v.inc))
    this.camera.lookAt(v.c)
    this.camera.updateProjectionMatrix()
  }
  /** Où tombe un point du monde, en pixels dans le canvas. */
  ecran(p: Vector3): { x: number; y: number } {
    const q = p.clone().project(this.camera)
    return { x: ((q.x + 1) / 2) * this.L, y: ((1 - q.y) / 2) * this.H }
  }
  /** Le compagnon touché, s'il y en a un sous le doigt. */
  toucher(x: number, y: number): CompanionId | null {
    let mieux: CompanionId | null = null, dm = 1e9
    for (const [id, h] of this.habitants) {
      if (!h.a.racine.visible) continue
      const m = h.a.os('chest').add(new Vector3(0, 0.12, 0))
      const a = this.ecran(m), b = this.ecran(m.clone().add(new Vector3(0, 0.42, 0)))
      const r = Math.max(30, Math.hypot(a.x - b.x, a.y - b.y) * 1.05)
      const d = Math.hypot(a.x - x, a.y - y) / r
      if (d < 1 && d < dm) {
        dm = d
        mieux = id
      }
    }
    return mieux
  }

  // ─── Image par image ───────────────────────────────────────────────────────
  private boucle = (n: number): void => {
    if (this.mort) return
    requestAnimationFrame(this.boucle)
    const dt = (n - this.avant) / 1000
    if (dt < 0.022) return
    this.avant = n
    if (this.pause || document.hidden || !this.canvas.clientWidth) return
    // trop lent : on dessine moins fin, puis on espace les ombres
    this.lent += ((dt > 0.045 ? 1 : 0) - this.lent) * 0.04
    if (this.lent > 0.7 && this.nettete > 0.8 && this.images > 60) {
      this.nettete = Math.max(0.8, this.nettete - 0.35)
      this.lent = 0
      this.dimension()
    }
    this.avancer(Math.min(dt, 0.08))
    this.dessiner()
  }
  /** Avance le temps (les essais l'appellent à la main). */
  avancer(dt: number): void {
    this.t += dt
    const mur = this.attentes.filter((x) => x.t <= this.t)
    if (mur.length) {
      this.attentes = this.attentes.filter((x) => x.t > this.t)
      for (const x of mur) x.fini()
    }
    for (const j of [...this.trajets]) {
      j.t = Math.min(j.d, j.t + dt)
      const u = j.t / j.d
      const p = j.a.racine.position.lerpVectors(j.de, j.a2, u * u * (3 - 2 * u))
      p.y += 4 * j.haut * u * (1 - u)
      const e = Math.atan2(Math.sin(j.ry1 - j.ry0), Math.cos(j.ry1 - j.ry0))
      j.a.racine.rotation.y = j.ry0 + e * Math.min(1, u * 1.4)
      if (u >= 1) {
        this.trajets.splice(this.trajets.indexOf(j), 1)
        j.fini()
      }
    }
    for (const x of [...this.animes]) {
      x.t = Math.min(x.d, x.t + dt)
      x.f(x.t / x.d, x.t)
      if (x.t >= x.d) {
        this.animes.splice(this.animes.indexOf(x), 1)
        x.fini()
      }
    }
    for (const f of this.toujours) f(dt)
    this.decor.image(this.t, dt)
    this.decor.balancoire.rotation.x = 0.03 * Math.sin(this.t * 1.1)
    const dedans = DEDANS.includes(this.vue)
    this.decor.montrer('pond', !dedans)
    for (const h of this.habitants.values()) {
      const l = h.lieu
      l?.vie?.(h.a, dt, this, h)
      if (l) h.a.racine.visible = !(dedans && l.vue !== this.vue && ['arbre', 'jardin', 'potager'].includes(l.vue))
      if (!l || l.nous !== false) h.a.cible.copy(this.camera.position)
      h.a.image(dt)
    }
    this.effets.image(dt)
    this.filmer(dt)
  }
  dessiner(): void {
    this.images++
    this.r.shadowMap.needsUpdate = this.images % (this.nettete < 1 ? 4 : 2) === 0 || this.images < 4
    this.r.render(this.scene, this.camera)
  }
  /** Une image de la maison telle qu'elle est cadrée (photo). */
  photo(l: number, h: number): string {
    const [L, H, n] = [this.L, this.H, this.nettete]
    this.r.setPixelRatio(1)
    this.r.setSize(l, h, false)
    this.camera.aspect = l / h
    this.filmer(10)
    this.r.shadowMap.needsUpdate = true
    this.r.render(this.scene, this.camera)
    const u = this.canvas.toDataURL('image/jpeg', 0.85)
    this.nettete = n
    this.L = L
    this.H = H
    this.dimension()
    return u
  }

  detruire(): void {
    this.mort = true
    this.r.dispose()
    this.r.forceContextLoss()
  }
}
