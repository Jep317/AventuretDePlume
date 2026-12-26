// Le film d'une traversée (Jérémie, 24/12 : « bien la collision animée ? Avec une seconde avant et après »).
//
// La sonde ne sait qu'il fallait filmer qu'une fois la traversée là : la seconde d'avant est déjà passée, et rien n'a été
// dessiné (le pas fin, src/sonde.ts). Ici, on retient donc à chaque relevé où était chaque chose (sa place dans son
// parent, sa visibilité, ses formes, la caméra), pendant deux secondes ; une seconde après le pire moment, la scène
// est remise dans chacun de ces états, dessinée, puis rendue à l'instant présent. Le jeu ne s'en aperçoit pas.
//
// Une image par relevé (dix par seconde de jeu), deux autour du contact. Chacune porte l'instant (`@350` : 0,35 s après
// le contact) et part en deux dessins :
// `<nom>/v<k>` la vue de l'enfant, `<nom>/d<k>` le détail (le tiers de l'image autour du contact). Le cercle rouge
// n'est là qu'au moment du contact. outils/relecture/films.py en fait deux images animées.
import { Quaternion, Vector3, type Camera, type Mesh, type Object3D, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three'

/** Secondes de jeu avant et après, largeur des images, finesse du dessin (le détail en est un tiers). */
const AVANT = 1, APRES = 1, LARGE = 480, FINESSE = 1.5
/** Autour du contact, une image de plus entre deux relevés : c'est là qu'on regarde au ralenti. Un dessin coûte 0,4 s. */
const FIN = 0.4
/** Un contact qui s'aggrave repousse le milieu du film, pas plus que cela (s). */
const PATIENCE = 2
/** Une traversée déjà filmée ne l'est de nouveau que si elle s'aggrave d'autant (m) ; le nouveau film remplace l'autre. */
const AGGRAVEE = 0.02

interface Etat { t: number; o: Object3D[]; parent: (Object3D | null)[]; n: Float32Array; formes: Map<Mesh, number[]>; cam: { p: Vector3; q: Quaternion; fov: number; zoom: number } }
interface Voulu { nom: string; depuis: number; t: number; ou: Vector3; max: number }

export class Films {
  private readonly passe: Etat[] = []
  private readonly voulus = new Map<string, Voulu>()
  private readonly faits = new Map<string, number>()
  private readonly toile = document.createElement('canvas')
  constructor(
    private readonly monde: Scene, private readonly r: WebGLRenderer, private readonly cam: PerspectiveCamera,
    private readonly dessiner: (s: Scene, c: Camera) => void, private readonly voir: (nom: string, image: string) => void,
  ) {}

  private etat(t: number): Etat {
    const o: Object3D[] = [], formes = new Map<Mesh, number[]>()
    this.monde.traverse((x) => { if (x !== this.monde) { o.push(x); const f = (x as Mesh).morphTargetInfluences; if (f) formes.set(x as Mesh, [...f]) } })
    const n = new Float32Array(o.length * 11)
    o.forEach((x, i) => { x.position.toArray(n, 11 * i); x.quaternion.toArray(n, 11 * i + 3); x.scale.toArray(n, 11 * i + 7); n[11 * i + 10] = +x.visible })
    return { t, o, parent: o.map((x) => x.parent), n, formes, cam: { p: this.cam.position.clone(), q: this.cam.quaternion.clone(), fov: this.cam.fov, zoom: this.cam.zoom } }
  }
  /** Retient l'instant. À appeler à chaque relevé. */
  noter(t: number): void {
    this.passe.push(this.etat(t))
    while (this.passe[0].t < t - AVANT - APRES - PATIENCE) this.passe.shift()
  }
  /** Il faudra un film autour de cet instant : le pire moment de la traversée `nom`, là. */
  demander(nom: string, t: number, ou: Vector3, max: number): void {
    const v = this.voulus.get(nom)
    if (v) { if (t - v.depuis < PATIENCE) { v.t = t; v.ou.copy(ou); v.max = max } }
    else if (max > (this.faits.get(nom) ?? -1) + AGGRAVEE) this.voulus.set(nom, { nom, depuis: t, t, ou: ou.clone(), max })
  }
  /** Tourne les films dont la seconde d'après est passée. */
  tourner(t: number): void {
    const prets = [...this.voulus.values()].filter((v) => t >= v.t + APRES)
    if (!prets.length) return
    const present = this.etat(t)
    const la = this.r.getPixelRatio()
    if (la !== FINESSE) this.r.setPixelRatio(FINESSE)
    try { for (const v of prets) { this.voulus.delete(v.nom); this.faits.set(v.nom, v.max); this.film(v) } }
    finally { this.remettre(present); if (la !== FINESSE) this.r.setPixelRatio(la); this.dessiner(this.monde, this.cam) }
  }
  /** La scène telle qu'elle était à cet instant (ou `k` du chemin vers `b`). */
  private remettre(a: Etat, b?: Etat, k = 0): void {
    const la = new Set(a.o), v = new Vector3(), q = new Quaternion()
    // Arrivé depuis : il n'y était pas.
    this.monde.traverse((x) => { if (x !== this.monde && !la.has(x)) x.visible = false })
    const pareil = b && b.o.length === a.o.length && b.o.every((x, i) => x === a.o[i] && b.parent[i] === a.parent[i])
    a.o.forEach((x, i) => {
      if (x.parent !== a.parent[i]) a.parent[i]?.add(x)
      x.position.fromArray(a.n, 11 * i); x.quaternion.fromArray(a.n, 11 * i + 3); x.scale.fromArray(a.n, 11 * i + 7); x.visible = !!a.n[11 * i + 10]
      if (pareil && k) { x.position.lerp(v.fromArray(b.n, 11 * i), k); x.quaternion.slerp(q.fromArray(b.n, 11 * i + 3), k); x.scale.lerp(v.fromArray(b.n, 11 * i + 7), k) }
    })
    for (const [m, f] of a.formes) { const g = pareil ? b.formes.get(m) : undefined; m.morphTargetInfluences!.forEach((_, i, l) => { l[i] = f[i] + (g ? (g[i] - f[i]) * k : 0) }) }
    const c = this.cam
    c.position.copy(a.cam.p); c.quaternion.copy(a.cam.q); c.fov = a.cam.fov; c.zoom = a.cam.zoom
    if (b && k) { c.position.lerp(b.cam.p, k); c.quaternion.slerp(b.cam.q, k); c.fov += (b.cam.fov - a.cam.fov) * k }
    c.updateProjectionMatrix(); c.updateMatrixWorld()
    this.monde.updateMatrixWorld()
  }
  private film({ nom, t, ou }: Voulu): void {
    const l = this.passe.filter((e) => e.t >= t - AVANT - 0.01 && e.t <= t + APRES + 0.01), src = this.r.domElement
    if (!l.length) return
    const L = LARGE, H = 2 * Math.round(L * src.height / src.width / 2), x2 = this.toile.getContext('2d')!, p = new Vector3()
    this.toile.width = L; this.toile.height = H
    // Le détail reste au même endroit de l'image pendant tout le film : là où le contact a lieu.
    const pire = l.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a))
    this.remettre(pire)
    p.copy(ou).project(this.cam)
    const cx = (p.x + 1) / 2, cy = (1 - p.y) / 2, w = src.width / 3, h = src.height / 3
    const sx = Math.min(src.width - w, Math.max(0, cx * src.width - w / 2)), sy = Math.min(src.height - h, Math.max(0, cy * src.height - h / 2))
    const cercle = (x: number, y: number, r: number) => { for (const [g, c] of [[4, '#fff'], [2, '#e02020']] as const) { x2.lineWidth = g; x2.strokeStyle = c; x2.beginPath(); x2.arc(x, y, r, 0, 7); x2.stroke() } }
    let n = 0
    for (let i = 0; i < l.length; i++) for (const k of i + 1 < l.length && Math.abs(l[i].t + 0.05 - t) < FIN ? [0, 0.5] : [0]) {
      this.remettre(l[i], l[i + 1], k)
      this.dessiner(this.monde, this.cam)
      const quand = l[i].t + (k ? (l[i + 1].t - l[i].t) * k : 0) - t, contact = Math.abs(quand) < 0.12, nb = `${String(n++).padStart(2, '0')}${contact ? 'c' : ''}@${Math.round(quand * 1000)}`
      x2.drawImage(src, 0, 0, L, H)
      if (contact) cercle(cx * L, cy * H, 20)
      this.voir(`${nom}/v${nb}`, this.toile.toDataURL('image/webp', 0.8))
      x2.drawImage(src, sx, sy, w, h, 0, 0, L, H)
      if (contact) cercle((cx * src.width - sx) / w * L, (cy * src.height - sy) / h * H, 34)
      this.voir(`${nom}/d${nb}`, this.toile.toDataURL('image/webp', 0.8))
    }
  }
}
