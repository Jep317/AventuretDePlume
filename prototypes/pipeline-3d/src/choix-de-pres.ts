// Lire de près POUR CHOISIR (lot CR1 de la critique du 22/12 ; le frère de `Lecture`, src/lire.ts, qui lit un seul
// écrit). Plusieurs mots écrits sur le décor (les noms du casier, les prénoms des planches, les étiquettes des fagots,
// les bras du poteau, les mots du baromètre) et l'enfant touche le bon :
//   - la caméra vient en face, au plus près où TOUS les mots tiennent dans la partie libre de l'écran (les panneaux de
//     la page sont laissés à côté) ;
//   - les personnages qui passeraient devant s'effacent doucement, et reviennent à la fin ;
//   - si, même là, un mot fait moins de SEUIL points (src/lisible.ts), les écriteaux grandissent, TOUS d'autant et sans
//     se recouvrir. Un seul écriteau agrandi désignerait une réponse : jamais.
// Rien ne brille, rien n'est désigné. La page garde ce qui se touche (navigation, cases) et ce qui se passe ensuite.
import { Box3, MathUtils, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Vector3, type Material, type Object3D, type Raycaster } from 'three'
import type { Camera, Vue } from './camera'
import { ENCHAINE } from './enchaine'
import { hauteurEcran, SEUIL } from './lisible'

/** Un mot à lire : la plaque écrite (etiquette.ts, `plaque`) ; `id` : ce que la page fait quand on la touche. */
export interface MotAChoisir { id: string; plaque: Mesh }
export interface Marges { gauche: number; droite: number; haut: number; bas: number }
interface Options {
  /** Ceux qui s'effacent (leurs racines). */
  cacher?: Object3D[]
  /** Ce qui doit tenir dans l'image avec les mots (les ouvertures du casier, l'aiguille du baromètre). */
  avec?: Object3D[]
  /** Les bords de l'écran pris par la page, en points. */
  marges?: Partial<Marges>
  duree?: number
  /** Le bouton « ◀ Revenir » (rien : on ne peut que choisir). */
  revenir?: () => void
}

/** On vise un peu plus que le seuil (l'arrondi, le biais), et plus encore sur un grand écran, regardé de plus loin. */
const viser = () => Math.max(SEUIL * 1.15, innerHeight * 0.055)
/** Les bords pris d'office : dans le prologue enchaîné, les deux boutons ronds en bas à gauche ; sinon la barre d'essai. */
const barre = () => (ENCHAINE ? 0 : document.querySelector<HTMLElement>('#barre')?.offsetHeight ?? 0)
const marges = (m: Partial<Marges> = {}): Marges => ({ gauche: Math.max(ENCHAINE ? 136 : 24, m.gauche ?? 0), droite: m.droite ?? 24, haut: m.haut ?? 16, bas: (m.bas ?? 16) + barre() })
const PLATEAU = { clair: '#E9CFA0', sombre: '#7A5232' }

/** Les quatre coins d'une plaque, dans le monde (`k` : si elle était agrandie d'autant). */
function coins(m: Mesh, k = 1): Vector3[] {
  const { width, height } = (m.geometry as PlaneGeometry).parameters
  m.updateWorldMatrix(true, false)
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new Vector3((x * k * width) / 2, (y * k * height) / 2, 0).applyMatrix4(m.matrixWorld))
}

/**
 * La vue en face de plusieurs plaques : tous leurs points dans la partie libre de l'écran, au plus près. Des plaques en
 * éventail (les bras d'un poteau) n'ont pas de « face » commune : on tourne vers la plus de biais jusqu'à ce qu'elle se lise.
 */
export function vueDeFace(plaques: Mesh[], camera: PerspectiveCamera, bords: Marges, avec: Object3D[] = [], k = 1): Vue {
  const n = new Vector3(), haut = new Vector3()
  for (const m of plaques) {
    m.updateWorldMatrix(true, false)
    n.add(new Vector3(0, 0, 1).transformDirection(m.matrixWorld))
    haut.add(new Vector3(0, 1, 0).transformDirection(m.matrixWorld))
  }
  n.normalize()
  haut.normalize()
  // Des écrits couchés (des planches, le cadre du plan) se lisent presque à la verticale, du côté du bas du texte : plus de
  // biais (0,55 dans lire.ts, pour un seul écrit) couche les mots des bords.
  if (Math.abs(n.y) > 0.7) n.addScaledVector(haut, -0.25).normalize()
  // La caméra commune ne passe pas sous l'horizontale (rendu.ts, maxPolarAngle) : on regarde de très peu au-dessus.
  n.y = Math.max(n.y, 0.08)
  n.normalize()
  const biais = (v: Vue) => plaques.map((m) => {
    const normale = new Vector3(0, 0, 1).transformDirection(m.matrixWorld)
    return { normale, cos: normale.dot(new Vector3().fromArray(v).sub(new Vector3().setFromMatrixPosition(m.matrixWorld)).normalize()) }
  }).reduce((a, b) => (b.cos < a.cos ? b : a))
  let v = cadrer(plaques, camera, bords, avec, n, k)
  for (let tour = 0; tour < 12; tour++) {
    const pire = biais(v)
    if (pire.cos > 0.5) break
    n.addScaledVector(pire.normale, 0.15).setY(Math.max(n.y, 0.08)).normalize()
    v = cadrer(plaques, camera, bords, avec, n, k)
  }
  return v
}
function cadrer(plaques: Mesh[], camera: PerspectiveCamera, bords: Marges, avec: Object3D[], n: Vector3, agrandi: number): Vue {
  const points = plaques.flatMap((m) => coins(m, agrandi))
  for (const o of avec) {
    const b = new Box3().setFromObject(o)
    for (let k = 0; k < 8; k++) points.push(new Vector3(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z))
  }
  const vise = new Box3().setFromPoints(points).getCenter(new Vector3())
  const c = new PerspectiveCamera(camera.fov, camera.aspect, 0.01, 200)
  const libreL = Math.max(120, innerWidth - bords.gauche - bords.droite), libreH = Math.max(80, innerHeight - bords.haut - bords.bas)
  const droite = new Vector3(), dessus = new Vector3(), q = new Vector3()
  const PAS = 0.4
  let d = 1
  for (let tour = 0; tour < 80; tour++) {
    c.position.copy(vise).addScaledVector(n, d)
    c.lookAt(vise)
    c.updateMatrixWorld()
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, derriere = false
    for (const p of points) {
      q.copy(p).project(c)
      if (q.z > 1) derriere = true
      const x = ((q.x + 1) / 2) * innerWidth, y = ((1 - q.y) / 2) * innerHeight
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
    }
    if (derriere) { d *= 1.6; continue }
    // Points d'écran → mètres, à la distance de ce qu'on vise ; on glisse de côté (toujours de face), puis on (re)cule.
    const m = (2 * d * Math.tan(MathUtils.degToRad(c.fov / 2))) / innerHeight
    droite.setFromMatrixColumn(c.matrixWorld, 0)
    dessus.setFromMatrixColumn(c.matrixWorld, 1)
    vise.addScaledVector(droite, ((x0 + x1) / 2 - (bords.gauche + libreL / 2)) * m * PAS)
    vise.addScaledVector(dessus, -((y0 + y1) / 2 - (bords.haut + libreH / 2)) * m * PAS)
    // À petits pas : tout près d'un éventail (le poteau), le bras le plus proche grossit bien plus vite que les autres, et un
    // pas entier saute d'un côté à l'autre de la bonne distance sans jamais s'y poser.
    d = Math.max(0.42, d * Math.max((x1 - x0) / libreL, (y1 - y0) / libreH) ** PAS)
  }
  const p = vise.clone().addScaledVector(n, d)
  return [p.x, p.y, p.z, vise.x, vise.y, vise.z]
}

/** De combien grandir les plaques, vues de `v`, pour qu'aucune ne soit sous le seuil et qu'aucune n'en touche une autre. */
function agrandissement(plaques: Mesh[], c: PerspectiveCamera): number {
  const petite = Math.min(...plaques.map((m) => hauteurEcran(m, c)).filter((x) => x > 0))
  const vise = viser()
  if (!(petite < vise)) return 1
  const r = plaques.map((m) => {
    const q = coins(m).map((p) => p.project(c)), xs = q.map((p) => (p.x * innerWidth) / 2), ys = q.map((p) => (p.y * innerHeight) / 2)
    const l = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys)
    return { x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, l, h }
  })
  let place = 4
  for (let i = 0; i < r.length; i++) for (let j = 0; j < i; j++) {
    const a = r[i], b = r[j]
    place = Math.min(place, 0.94 * Math.max(Math.abs(a.x - b.x) / ((a.l + b.l) / 2), Math.abs(a.y - b.y) / ((a.h + b.h) / 2)))
  }
  return Math.max(1, Math.min(vise / petite, place))
}

interface Efface { racine: Object3D; mats: { m: Material; transparent: boolean; opacity: number }[] }

export class ChoixDePres {
  private mots: MotAChoisir[] = []
  private grandies: { m: Mesh; p: Vector3; e: Vector3; plateau: Mesh | null }[] = []
  private k = 1
  private bords: Marges = marges()
  private u = 0
  private effaces: Efface[] = []
  private voile = 0                 // 0 : tout le monde est là ; 1 : effacés
  private readonly bouton: HTMLButtonElement
  private quandRevenir: (() => void) | null = null

  constructor(private readonly cam: Camera) {
    const b = (this.bouton = document.createElement('button'))
    b.id = 'revenir-de-pres'
    b.type = 'button'
    b.textContent = '◀ Revenir'
    b.hidden = true
    // En bas à droite : en haut à gauche il y a la bulle et « relire », en bas à gauche les boutons du prologue enchaîné.
    Object.assign(b.style, { position: 'fixed', right: 'max(12px, env(safe-area-inset-right))', bottom: 'max(60px, env(safe-area-inset-bottom))', zIndex: '6', fontSize: '18px', padding: '10px 16px' })
    b.onclick = () => this.quandRevenir?.()
    document.body.append(b)
  }

  get ouvert(): boolean { return this.mots.length > 0 }

  /** S'approche. Appelé de nouveau pendant qu'on lit déjà (après une erreur) : recadre, sans rien faire revenir. */
  async ouvrir(mots: MotAChoisir[], o: Options = {}): Promise<void> {
    if (this.cam.libre) return              // l'adulte tient la caméra
    this.rapetisser()
    this.cam.figee = true
    this.mots = mots
    this.quandRevenir = o.revenir ?? null
    this.bouton.hidden = !o.revenir
    const camera = this.cam.R.camera, plaques = mots.map((x) => x.plaque)
    this.bords = marges(o.marges)
    const la = new PerspectiveCamera(camera.fov, camera.aspect, 0.01, 200)
    // Des écriteaux agrandis débordent de la vue faite pour leur taille : on recule pour eux, et ainsi de suite.
    let v: Vue
    this.k = 1
    for (let tour = 0; ; tour++) {
      v = vueDeFace(plaques, camera, this.bords, o.avec, this.k)
      la.position.fromArray(v)
      la.lookAt(new Vector3().fromArray(v, 3))
      la.updateMatrixWorld()
      const k = agrandissement(plaques, la)
      if (tour === 6 || k <= this.k * 1.01) break
      this.k = k
    }
    this.u = 0
    if (this.k > 1.01) this.grandies = plaques.map((m) => ({ m, p: m.position.clone(), e: m.scale.clone(), plateau: this.plateau(m) }))
    for (const r of o.cacher ?? []) if (r.visible && !this.effaces.some((x) => x.racine === r)) this.effaces.push(this.preparer(r))
    await this.cam.aller(v, o.duree ?? 1.1, { brute: true })
  }

  /** Les écriteaux reprennent leur taille, les personnages reviennent (la page déplace la caméra). */
  fermer(): void {
    this.rapetisser()
    this.cam.figee = false
    this.mots = []
    this.quandRevenir = null
    this.bouton.hidden = true
  }

  /** L'écriteau sous le doigt (agrandi, il dépasse de la zone que la page a déclarée). */
  touche(rayon: Raycaster): string | null {
    const t = rayon.intersectObjects(this.mots.map((x) => x.plaque), false)[0]
    return t ? this.mots.find((x) => x.plaque === t.object)!.id : null
  }

  image(dt: number): void {
    if (this.grandies.length && this.u < 1) {
      this.u = Math.min(1, this.u + dt / 0.8)
      const k = 1 + (this.k - 1) * MathUtils.smoothstep(this.u, 0, 1)
      for (const g of this.grandies) {
        g.m.scale.copy(g.e).multiplyScalar(k)
        // Devant, d'autant plus qu'il est grand, pour ne pas entrer dans ce qui l'entoure (le bord d'un cadre).
        g.m.position.copy(g.p).addScaledVector(new Vector3(0, 0, 1).applyQuaternion(g.m.quaternion), 0.012 * k * this.u)
      }
    }
    if (!this.effaces.length) return
    const vers = this.mots.length ? 1 : 0
    this.voile = MathUtils.clamp(this.voile + Math.sign(vers - this.voile) * (dt / 0.35), 0, 1)
    for (const e of this.effaces) {
      e.racine.visible = this.voile < 1
      for (const x of e.mats) x.m.opacity = x.opacity * (1 - this.voile)
    }
    if (this.voile === 0) {
      for (const e of this.effaces) for (const x of e.mats) { x.m.transparent = x.transparent; x.m.opacity = x.opacity; x.m.needsUpdate = true }
      this.effaces = []
    }
  }

  /** Pour les robots : la hauteur de chaque mot à l'écran, en points, s'il est tout entier dans la partie libre, et l'agrandissement. */
  etat(): { k: number; pret: boolean; mots: { id: string; px: number; entier: boolean }[] } | null {
    if (!this.mots.length) return null
    const c = this.cam.R.camera
    c.updateMatrixWorld()
    return { k: this.k, pret: !this.grandies.length || this.u === 1, mots: this.mots.map((x) => ({ id: x.id, px: Math.round(hauteurEcran(x.plaque, c) * 10) / 10, entier: this.entier(x.plaque, c) })) }
  }

  /** L'écriteau est-il tout entier dans la partie libre de l'écran (au bord près : 16 points) ? */
  private entier(m: Mesh, c: PerspectiveCamera): boolean {
    const b = this.bords, jeu = 16
    return coins(m).every((p) => {
      p.project(c)
      const x = ((p.x + 1) / 2) * innerWidth, y = ((1 - p.y) / 2) * innerHeight
      return p.z < 1 && x > b.gauche - jeu && x < innerWidth - b.droite + jeu && y > Math.max(0, b.haut - jeu) && y < innerHeight - Math.max(barre(), b.bas - jeu)
    })
  }

  private rapetisser(): void {
    for (const g of this.grandies) {
      g.m.position.copy(g.p)
      g.m.scale.copy(g.e)
      if (g.plateau) { g.plateau.removeFromParent(); g.plateau.geometry.dispose(); (g.plateau.material as Material).dispose() }
    }
    this.grandies = []
    this.k = 1
  }

  /** Un écrit peint à même le bois ou la pierre n'a pas de fond : agrandi, il lui faut un écriteau derrière lui. */
  private plateau(m: Mesh): Mesh | null {
    const mat = m.material as MeshStandardMaterial
    if (!mat.transparent) return null
    const { width, height } = (m.geometry as PlaneGeometry).parameters
    const craie = (m.userData.ecrit as { clair?: boolean }).clair
    const f = new Mesh(new PlaneGeometry(width, height), new MeshStandardMaterial({ color: craie ? PLATEAU.sombre : PLATEAU.clair, roughness: 0.9 }))
    f.position.z = -0.003
    m.add(f)
    return f
  }

  private preparer(racine: Object3D): Efface {
    const mats = new Set<Material>()
    racine.traverse((o) => { const m = (o as Mesh).material; if (m) for (const x of [m].flat()) mats.add(x) })
    const l = [...mats].map((m) => ({ m, transparent: m.transparent, opacity: m.opacity }))
    for (const x of l) { x.m.transparent = true; x.m.needsUpdate = true }
    return { racine, mats: l }
  }
}
