// Un plateau de choses à poser dans l'image (né au sommet de la fête, 24/12) : une rangée de jetons en bas, chacun avec l'image
// de la chose. L'enfant touche un jeton, les endroits où il peut aller se voient, il en touche un ; ou il fait glisser le jeton
// jusque-là. Ici rien n'est faux : ce n'est pas un exercice, c'est pour cela que les endroits se montrent.
// La page donne les jetons, les endroits (un point du monde) et reçoit « ce jeton, à cet endroit ».
import { AmbientLight, Box3, Color, DirectionalLight, PerspectiveCamera, Scene, Sphere, Vector3, type Object3D } from 'three'
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'
import type { Rendu } from './rendu'

export interface Jeton { id: string; nom: string; image: string; /** Une ligne le sépare de ceux d'avant. */ groupe?: string }
export interface Endroit { id: string; p: Vector3; /** Le rayon du rond (points d'écran), 26 par défaut. */ rayon?: number }

const STYLE = `
#plateau { position: fixed; z-index: 8; left: 50%; transform: translateX(-50%); bottom: max(10px, env(safe-area-inset-bottom)); display: flex; align-items: center; gap: 8px; padding: 7px 10px; border-radius: 18px;
  background: rgba(255, 246, 229, .93); border: 2px solid #C9A97E; box-shadow: 0 3px 12px rgba(40, 25, 10, .3); max-width: 96vw; box-sizing: border-box; touch-action: none; }
#plateau[hidden] { display: none; }
#plateau .jeton { width: clamp(46px, 7.6vw, 72px); aspect-ratio: 1; padding: 0; border-radius: 14px; border: 2px solid #E2CFA8; background: #FFFDF7 center / 88% no-repeat; cursor: grab; touch-action: none; flex: 0 1 auto; min-width: 40px; }
#plateau .jeton.pris { border-color: #E0A526; background-color: #FFF1C4; box-shadow: 0 0 0 4px rgba(255, 201, 60, .5); }
#plateau .trait { width: 2px; align-self: stretch; margin: 4px 1px; background: #DCC59B; }
#plateau .pret { font: 600 20px Andika, sans-serif; padding: 9px 16px; border-radius: 12px; border: 2px solid #4B8239; background: #5C9A4A; color: #fff; cursor: pointer; white-space: nowrap; box-shadow: 0 3px 0 #3D6B2E; }
.enchaine #plateau { left: calc(var(--coin, 180px) + 4px); right: 76px; transform: none; width: max-content; margin: 0 auto; max-width: calc(100vw - var(--coin, 180px) - 84px); }
@media (max-height: 480px) { #plateau { padding: 4px 8px; gap: 6px; } #plateau .jeton { width: 48px; } #plateau .pret { font-size: 17px; padding: 6px 12px; } }
.endroit { position: fixed; z-index: 6; border-radius: 50%; border: 3px solid #FFE08A; background: radial-gradient(rgba(255, 224, 138, .55), rgba(255, 224, 138, .12)); box-shadow: 0 0 10px rgba(120, 70, 0, .55), inset 0 0 6px rgba(120, 70, 0, .35); padding: 0; cursor: pointer; transform: translate(-50%, -50%); animation: endroit 1.6s ease-in-out infinite; }
@keyframes endroit { 50% { transform: translate(-50%, -50%) scale(1.14); } }
.jeton-tire { position: fixed; z-index: 30; width: 64px; height: 64px; pointer-events: none; transform: translate(-50%, -60%); background: center / contain no-repeat; filter: drop-shadow(0 4px 6px rgba(40, 25, 10, .4)); }
`

/** Une petite image de chaque objet, prise avec le rendu de la page avant sa première image (rien à dessiner à l'avance). */
export function vignettes(R: Rendu, objets: Record<string, Object3D[]>, cote = 144): Record<string, string> {
  const scene = new Scene(), camera = new PerspectiveCamera(28, 1, 0.01, 50), r = R.renderer
  const soleil = new DirectionalLight('#FFF3DC', 2.2)
  soleil.position.set(1.5, 3, 2.5)
  scene.background = new Color('#FFFDF7')
  scene.add(soleil, new AmbientLight('#FFFFFF', 1.3))
  const avant = r.getPixelRatio(), ombres = r.shadowMap.enabled
  r.shadowMap.enabled = false
  r.setPixelRatio(1)
  r.setSize(cote, cote, false)
  const out: Record<string, string> = {}
  for (const [id, l] of Object.entries(objets)) {
    const copies = l.map((o) => { const c = o.clone(); c.visible = true; return c })
    scene.add(...copies)
    const s = new Box3().setFromObject(copies[0]).getBoundingSphere(new Sphere())
    for (const c of copies.slice(1)) s.union(new Box3().setFromObject(c).getBoundingSphere(new Sphere()))
    // Une chose toute en longueur (une guirlande) : on n'en montre que le milieu, sinon elle est toute petite.
    const t = new Box3().setFromObject(copies[0]).getSize(new Vector3()), long = copies.length === 1 && t.x > 3 * t.y ? 0.5 : 0.92
    const d = (s.radius * long) / Math.sin((14 * Math.PI) / 180)
    camera.position.copy(s.center).add(new Vector3(0.35, 0.45, 1).normalize().multiplyScalar(d))
    camera.lookAt(s.center)
    r.render(scene, camera)
    out[id] = r.domElement.toDataURL('image/webp', 0.9)
    scene.remove(...copies)
  }
  r.shadowMap.enabled = ombres
  r.setPixelRatio(avant)
  dispatchEvent(new Event('resize'))
  return out
}

export type Reponse = { pose: string; en: string } | { pret: true }

export class Plateau {
  private readonly boite = document.createElement('div')
  private ronds: { e: Endroit; o: HTMLButtonElement }[] = []
  private pris: string | null = null
  private tire: HTMLElement | null = null
  private rendre: ((r: Reponse) => void) | null = null

  /** `endroits(jeton)` : où il peut aller ; `surPris` : l'enfant vient de prendre ce jeton (la caméra peut s'approcher), ou de le reposer. */
  constructor(readonly R: Rendu, readonly endroits: (jeton: string) => Endroit[], readonly surPris: (jeton: string | null) => void = () => {}) {
    const st = document.createElement('style')
    st.textContent = STYLE
    document.head.append(st)
    this.boite.id = 'plateau'
    this.boite.hidden = true
    document.body.append(this.boite)
    preterOuverture(() => this.ouvert)
    addEventListener('pointermove', (e) => this.suivre(e))
    addEventListener('pointerup', (e) => this.lacher(e))
    addEventListener('pointercancel', () => { this.depart = null; this.tire?.remove(); this.tire = null })
  }
  get ouvert(): boolean { return !this.boite.hidden && !!this.rendre }
  get choisi(): string | null { return this.pris }

  /** Montre les jetons (et le bouton `pret`) ; rend ce que l'enfant a fait. */
  montrer(jetons: Jeton[], pret?: string): Promise<Reponse> {
    this.boite.innerHTML = ''
    let groupe: string | undefined = jetons[0]?.groupe
    for (const j of jetons) {
      if (j.groupe !== groupe) { const t = document.createElement('span'); t.className = 'trait'; this.boite.append(t); groupe = j.groupe }
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'jeton'
      b.dataset.jeton = j.id
      b.title = b.ariaLabel = j.nom
      b.style.backgroundImage = `url(${j.image})`
      b.onpointerdown = (e) => {
        e.preventDefault()
        if (b.hasPointerCapture?.(e.pointerId)) b.releasePointerCapture(e.pointerId)
        this.depart = { x: e.clientX, y: e.clientY, id: j.id, deja: this.pris === j.id, image: j.image }
        this.prendre(j.id)
      }
      this.boite.append(b)
    }
    if (pret) {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'pret'
      b.dataset.choix = 'pret'
      b.textContent = pret
      b.onclick = () => this.finir({ pret: true })
      this.boite.append(b)
    }
    this.boite.hidden = false
    donnerLaMain()
    return new Promise((ok) => (this.rendre = ok))
  }
  cacher(): void { this.prendre(null); this.boite.hidden = true; this.rendre = null }

  private depart: { x: number; y: number; id: string; deja: boolean; image: string } | null = null
  private finir(r: Reponse): void {
    const f = this.rendre
    if (!f) return
    signalerAgi()
    this.prendre(null)
    this.rendre = null
    f(r)
  }
  private prendre(id: string | null): void {
    const change = id !== this.pris
    this.pris = id
    this.boite.querySelectorAll<HTMLElement>('.jeton').forEach((b) => b.classList.toggle('pris', b.dataset.jeton === id))
    for (const { o } of this.ronds) o.remove()
    this.ronds = (id ? this.endroits(id) : []).map((e) => {
      const o = document.createElement('button'), d = 2 * (e.rayon ?? 26)
      o.type = 'button'
      o.className = 'endroit'
      o.dataset.endroit = e.id
      o.style.width = o.style.height = d + 'px'
      document.body.append(o)
      return { e, o }
    })
    this.image()
    if (change) this.surPris(id)
  }
  private lacher(e: PointerEvent): void {
    const d = this.depart
    this.depart = null
    this.tire?.remove()
    this.tire = null
    if (!this.pris || !this.rendre) return
    const bouge = d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14
    // Un simple toucher sur le jeton : il est pris (ou reposé, s'il l'était déjà).
    if (d && !bouge) { if (d.deja) this.prendre(null); return }
    if (!d && (e.target as HTMLElement | null)?.closest?.('#plateau')) return
    // L'endroit le plus proche du doigt, pas trop loin.
    const r = this.ronds.map(({ e: x, o }) => { const b = o.getBoundingClientRect(); return { x, l: Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) - b.width / 2 } }).sort((a, b) => a.l - b.l)[0]
    if (r && r.l < 34) this.finir({ pose: this.pris, en: r.x.id })
  }
  /** À chaque image : les ronds suivent la caméra. */
  image(): void {
    const c = this.R.renderer.domElement.getBoundingClientRect()
    for (const { e, o } of this.ronds) {
      const s = e.p.clone().project(this.R.camera)
      o.style.left = c.left + ((s.x + 1) / 2) * c.width + 'px'
      o.style.top = c.top + ((1 - s.y) / 2) * c.height + 'px'
    }
  }
  /** Le jeton suit le doigt dès qu'il quitte sa place. */
  private suivre(e: PointerEvent): void {
    const d = this.depart
    if (!this.tire) {
      if (!d || !this.rendre || Math.hypot(e.clientX - d.x, e.clientY - d.y) <= 14) return
      this.tire = document.createElement('div')
      this.tire.className = 'jeton-tire'
      this.tire.style.backgroundImage = `url(${d.image})`
      document.body.append(this.tire)
    }
    this.tire.style.left = e.clientX + 'px'
    this.tire.style.top = e.clientY + 'px'
  }
}
