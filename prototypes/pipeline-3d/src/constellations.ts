// Le ciel étoilé, et les constellations trouvées avec Anatole (jeu annexe 7) : commun à toutes les pages 3D qui ont un
// soir ou une nuit. Le crépuscule (src/attendre.ts) et la météo (src/meteo.ts) s'en servent d'eux-mêmes : une page
// nouvelle qui prend l'un des deux a ses étoiles sans rien faire. `force` (0 le jour ou sous les nuages, 1 la nuit claire).
//   - Le ciel tourne avec la caméra comme un vrai ciel : il la suit, à l'infini ; les montagnes le cachent.
//   - Les constellations sont rangées en face de l'image (`cap`, l'azimut de la vue quand le ciel s'allume la première
//     fois), la dernière trouvée au milieu, puis de part et d'autre.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Group, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, SRGBColorSpace, Vector3, type PerspectiveCamera, type Scene } from 'three'
import { annexes } from './annexes'
import { estCiel, figureDe, HAUT, LARGE, TRACE_CIEL, type Figure } from './etoiles.figures'

const RAD = Math.PI / 180
/** Où va la k-ième (0 : la dernière trouvée) : [écart au cap, hauteur], en degrés. Deux rangs, en quinconce. */
const PLACES: [number, number][] = [[0, 18], [-23, 19], [23, 19], [-12, 30], [12, 30], [-35, 31], [35, 31], [0, 42], [-24, 43], [24, 43]]
/** La largeur d'une figure dans le ciel (degrés). */
const TAILLE = 20

function peindre(f: Figure): HTMLCanvasElement {
  const k = 3, marge = 10
  const c = document.createElement('canvas')
  c.width = (LARGE + 2 * marge) * k
  c.height = (HAUT + 2 * marge) * k
  const g = c.getContext('2d')!
  g.setTransform(k, 0, 0, k, marge * k, marge * k)
  g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = 'rgba(150, 180, 255, 0.55)'
  g.lineWidth = 1.6
  for (const t of f.traits) g.stroke(new Path2D(t))
  g.strokeStyle = 'rgba(255, 236, 180, 0.8)'
  g.lineWidth = 1.2
  g.beginPath()
  f.points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.stroke()
  for (const [x, y] of f.points) {
    const h = g.createRadialGradient(x, y, 0, x, y, 9)
    h.addColorStop(0, 'rgba(255, 252, 235, 1)'); h.addColorStop(0.3, 'rgba(255, 240, 190, 0.85)'); h.addColorStop(1, 'rgba(255, 230, 160, 0)')
    g.fillStyle = h
    g.fillRect(x - 9, y - 9, 18, 18)
  }
  return c
}

export class CielEtoile {
  private readonly groupe = new Group()
  private readonly points: Points<BufferGeometry, PointsMaterial>
  private readonly figures = new Map<string, Mesh<PlaneGeometry, MeshBasicMaterial>>()
  private mots: string[]
  private neuve: string | null = null
  private t = 0
  private cap: number | null
  force = 0

  constructor(readonly monde: Scene, readonly camera: PerspectiveCamera, o: { cap?: number } = {}) {
    this.cap = o.cap ?? null
    this.mots = annexes.trace(TRACE_CIEL, estCiel) ?? []
    // Des étoiles sans nom, au-dessus de l'horizon ; toujours les mêmes.
    const n = 420, pos = new Float32Array(n * 3)
    let s = 41
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, h = Math.asin(0.05 + 0.95 * r())
      pos.set([Math.cos(h) * Math.sin(a), Math.sin(h), Math.cos(h) * Math.cos(a)], i * 3)
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(pos, 3))
    this.points = new Points(geo, new PointsMaterial({ color: '#FFF6DC', size: 2.2, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending }))
    this.points.frustumCulled = false
    this.points.renderOrder = -9
    this.groupe.add(this.points)
    this.groupe.name = 'ciel-etoile'
    this.groupe.visible = false
    monde.add(this.groupe)
  }

  /** Change ce qui se voit (le jeu : rien pendant qu'on relie, puis la nouvelle qui s'allume). */
  montrer(mots: string[], neuve: string | null = null): void {
    this.mots = mots
    this.neuve = neuve
    this.t = 0
    if (this.cap !== null) this.ranger()
  }
  get visibles(): string[] { return this.groupe.visible ? [...this.mots] : [] }

  private ranger(): void {
    for (const m of this.figures.values()) m.visible = false
    ;[...this.mots].reverse().slice(0, PLACES.length).forEach((mot, k) => {
      const f = figureDe(mot)
      if (!f) return
      let m = this.figures.get(mot)
      if (!m) {
        const carte = new CanvasTexture(peindre(f))
        carte.colorSpace = SRGBColorSpace
        carte.minFilter = LinearFilter
        carte.generateMipmaps = false
        const l = 2 * Math.tan((TAILLE / 2) * RAD)
        m = new Mesh(new PlaneGeometry(l, (l * (HAUT + 20)) / (LARGE + 20)), new MeshBasicMaterial({ map: carte, transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, toneMapped: false }))
        m.renderOrder = -8
        m.frustumCulled = false
        this.figures.set(mot, m)
        this.groupe.add(m)
      }
      const [da, dh] = PLACES[k], a = this.cap! + da * RAD, h = dh * RAD
      m.position.set(Math.cos(h) * Math.sin(a), Math.sin(h), Math.cos(h) * Math.cos(a))
      m.visible = true
    })
    this.tourner()
  }
  /** Chaque figure regarde le centre du ciel (la caméra), debout. */
  private tourner(): void {
    this.groupe.updateMatrixWorld(true)
    const c = this.groupe.getWorldPosition(new Vector3())
    for (const m of this.figures.values()) if (m.visible) m.lookAt(c)
  }

  /** À chaque image. */
  image(dt: number, force: number): void {
    this.force = force
    const voit = force > 0.02
    if (voit !== this.groupe.visible) this.groupe.visible = voit
    if (!voit) return
    this.t += dt
    if (this.cap === null) {
      const d = this.camera.getWorldDirection(new Vector3())
      this.cap = Math.atan2(d.x, d.z)
      this.groupe.position.copy(this.camera.position)
      this.groupe.scale.setScalar(this.camera.far * 0.8)
      this.ranger()
    }
    this.groupe.position.copy(this.camera.position)
    this.groupe.scale.setScalar(this.camera.far * 0.8)
    this.points.material.opacity = 0.75 * force
    for (const [mot, m] of this.figures) {
      if (!m.visible) continue
      // La nouvelle s'allume, puis bat doucement ; les autres scintillent à peine.
      const k = mot === this.neuve ? Math.min(1, this.t / 1.5) * (1 + 0.25 * Math.sin(this.t * 2.4)) : 0.8 + 0.08 * Math.sin(this.t * 1.1 + m.position.x * 9)
      m.material.opacity = Math.min(1, k * force)
    }
  }
}
