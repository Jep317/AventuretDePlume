// Planer d'un courant d'air à l'autre (22/12) : ce qu'on voit et ce qu'on touche. Le vol : planer-vol.ts ; les courants d'un
// lieu : planer-trajets.ts. La page donne Plume, le sol et ses voix ; rien ici ne connaît l'alpage.
//   - Tourbillon : une colonne d'air qui monte (rubans blancs qui tournent, pétales, feuilles, graines ou flocons) ;
//   - Celui qui n'a pas d'ailes (une mascotte) plane sous une grande enveloppe (enveloppe-volante.ts), rangée au sol ;
//   - Planeur : la pose de Plume (couchée sur l'air, ailes ouvertes, penchée dans les virages), deux filets de vent au bout
//     des ailes, la caméra qui la suit, et le toucher : le courant le plus près du doigt ; ailleurs, elle fait une vrille.
// Les courants proposés sont pareils : aucun n'est montré du doigt, aucun n'est mauvais.
import { boucheEnCours } from './bouche'
import {
  BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, Quaternion, RepeatWrapping, Vector3, type PerspectiveCamera,
} from 'three'
import { sEnvole } from './envolee'
import { EnveloppeVolante } from './enveloppe-volante'
import { jouerSon } from './farces'
import type { Personnage } from './personnage'
import { RAYON, Vol, type Courant, type Evenement, type Grains, type Trajet } from './planer-vol'
import type { Rendu } from './rendu'
import { vivre, type Vivant } from './vie'

const lisse = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x) }
const hasard = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }

// ─── Un courant d'air ────────────────────────────────────────────────────────────────────────────────
/** Ce que porte un courant, et la teinte de ses rubans (assez franche pour se lire sur un nuage comme sur un pré). */
const GRAINS: Record<Grains, { couleurs: string[]; ruban: string; taille: number; long: number }> = {
  petales: { couleurs: ['#F58FB3', '#FFC2D8', '#EC6F9C'], ruban: '#FFD9E8', taille: 0.2, long: 1.5 },
  feuilles: { couleurs: ['#F2B632', '#C9D44A', '#EE8A2E'], ruban: '#FFF0B8', taille: 0.21, long: 1.8 },
  graines: { couleurs: ['#FFFFFF', '#FFE98A', '#FFF6D8'], ruban: '#FFFFFF', taille: 0.2, long: 1 },
  flocons: { couleurs: ['#8FC7F5', '#D9EEFF', '#6FAEEA'], ruban: '#C4E4FF', taille: 0.21, long: 1 },
}
let bande: CanvasTexture | null = null
/** La matière d'un ruban de vent : des traits doux, qui s'effacent aux bords. */
function vent(): CanvasTexture {
  if (bande) return bande
  const c = document.createElement('canvas')
  c.width = 256; c.height = 32
  const g = c.getContext('2d')!, im = g.createImageData(256, 32)
  for (let y = 0; y < 32; y++) for (let x = 0; x < 256; x++) {
    const u = x / 256, bord = Math.sin((Math.PI * (y + 0.5)) / 32) ** 1.5
    const trait = Math.max(0, Math.sin(2 * Math.PI * u)) ** 0.8 * 0.85 + Math.max(0, Math.sin(6 * Math.PI * u + 1)) * 0.15
    im.data.set([255, 255, 255, 255 * bord * trait], (y * 256 + x) * 4)
  }
  g.putImageData(im, 0, 0)
  bande = new CanvasTexture(c)
  bande.wrapS = RepeatWrapping
  return bande
}
const N = 44
export class Tourbillon {
  readonly groupe = new Group()
  private readonly rubans: { m: Mesh; mat: MeshBasicMaterial; map: CanvasTexture; v: number }[] = []
  private readonly grains: InstancedMesh
  private readonly h: number
  /** Combien on le voit (0 à 1), et combien on veut le voir. */
  dose = 0
  but = 0
  /** Survolé à la souris, ou choisi : il souffle un peu plus fort. */
  vif = 0
  constructor(readonly c: Courant) {
    this.h = c.haut - c.bas + 3
    this.groupe.position.set(c.x, c.bas - 1.5, c.z)
    for (let k = 0; k < 4; k++) {
      const n = 90, tours = 2.2 + 0.4 * k, pos = new Float32Array((n + 1) * 6), uv = new Float32Array((n + 1) * 4), ix: number[] = []
      for (let i = 0; i <= n; i++) {
        const s = i / n, a = k * 1.57 + s * tours * 2 * Math.PI, r = (0.75 + 0.35 * s) * (k % 2 ? 1 : 0.72) * RAYON, y = s * this.h, l = 0.5 * Math.sin(Math.PI * s) + 0.03
        pos.set([Math.cos(a) * r, y - l, Math.sin(a) * r, Math.cos(a) * r, y + l, Math.sin(a) * r], i * 6)
        uv.set([s * 5, 0, s * 5, 1], i * 4)
        if (i < n) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2)
      }
      const g = new BufferGeometry()
      g.setAttribute('position', new BufferAttribute(pos, 3))
      g.setAttribute('uv', new BufferAttribute(uv, 2))
      g.setIndex(ix)
      const map = vent().clone()
      const mat = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: DoubleSide, opacity: 0, fog: false, color: GRAINS[c.grains].ruban })
      const m = new Mesh(g, mat)
      this.groupe.add(m)
      this.rubans.push({ m, mat, map, v: 0.5 + 0.12 * k })
    }
    const G = GRAINS[c.grains]
    this.grains = new InstancedMesh(new CircleGeometry(1, 12), new MeshBasicMaterial({ side: DoubleSide }), N)
    for (let i = 0; i < N; i++) this.grains.setColorAt(i, new Color(G.couleurs[i % G.couleurs.length]))
    this.grains.frustumCulled = false
    this.groupe.add(this.grains)
    this.groupe.visible = false
  }
  /** `oeil` : la caméra ; ce qui vole s'efface juste devant elle (un pétale ne cache jamais Plume). */
  image(t: number, dt: number, oeil: Vector3): void {
    this.dose += Math.sign(this.but - this.dose) * Math.min(Math.abs(this.but - this.dose), dt * 1.6)
    this.groupe.visible = this.dose > 0.01
    if (!this.groupe.visible) return
    for (const r of this.rubans) { r.map.offset.x = -t * r.v; r.m.rotation.y = -t * 1.1; r.mat.opacity = this.dose * (0.82 + 0.18 * this.vif) }
    const m = new Matrix4(), q = new Quaternion(), p = new Vector3(), e = new Vector3(), axe = new Vector3(), G = GRAINS[this.c.grains]
    for (let i = 0; i < N; i++) {
      const s = (hasard(i, 1) + t * (0.09 + 0.06 * hasard(i, 2))) % 1, a = hasard(i, 3) * 6.28 + t * (1.5 + hasard(i, 4)), r = RAYON * (0.35 + 0.8 * hasard(i, 5)) * (0.8 + 0.35 * s)
      p.set(Math.cos(a) * r, s * this.h, Math.sin(a) * r)
      q.setFromAxisAngle(axe.set(hasard(i, 6) - 0.5, hasard(i, 7) - 0.5, hasard(i, 8) - 0.5).normalize(), t * (2 + 3 * hasard(i, 9)) + i)
      const pres = Math.min(1, Math.max(0, (Math.hypot(p.x + this.groupe.position.x - oeil.x, p.y + this.groupe.position.y - oeil.y, p.z + this.groupe.position.z - oeil.z) - 2.5) / 4))
      const k = G.taille * (0.7 + 0.6 * hasard(i, 10)) * this.dose * pres * Math.min(1, 8 * s, 8 * (1 - s))
      m.compose(p, q, e.set(k, k * G.long, k))
      this.grains.setMatrixAt(i, m)
    }
    this.grains.instanceMatrix.needsUpdate = true
  }
}

// ─── Les filets de vent au bout des ailes ────────────────────────────────────────────────────────────
class Filet {
  readonly mesh: Mesh
  /** Où l'aile est passée, et il y a combien de temps : le filet dure autant sur une machine lente. */
  private readonly pts: { p: Vector3; age: number }[] = []
  private readonly pos: BufferAttribute
  private dose = 0
  private static readonly N = 30
  constructor() {
    const g = new BufferGeometry(), n = Filet.N, ix: number[] = [], col = new Float32Array(n * 8)
    this.pos = new BufferAttribute(new Float32Array(n * 6), 3)
    this.pos.setUsage(DynamicDrawUsage)
    for (let i = 0; i < n; i++) { const a = 0.6 * (1 - i / (n - 1)) ** 1.4; col.set([1, 1, 1, a, 1, 1, 1, a], i * 8); if (i < n - 1) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2) }
    g.setAttribute('position', this.pos)
    g.setAttribute('color', new BufferAttribute(col, 4))
    g.setIndex(ix)
    this.mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, fog: false }))
    this.mesh.frustumCulled = false
  }
  image(p: Vector3, oeil: Vector3, visible: boolean, dt: number): void {
    this.dose += ((visible ? 1 : 0) - this.dose) * Math.min(1, dt * 4)
    this.mesh.visible = this.dose > 0.02
    ;(this.mesh.material as MeshBasicMaterial).opacity = this.dose
    if (!this.mesh.visible) { this.pts.length = 0; return }
    for (const x of this.pts) x.age += dt
    this.pts.unshift({ p: p.clone(), age: 0 })
    while (this.pts.length > Filet.N || (this.pts.length > 2 && this.pts[this.pts.length - 1].age > 0.6)) this.pts.pop()
    const en = (i: number) => this.pts[Math.max(0, Math.min(this.pts.length - 1, i))].p
    const d = new Vector3(), w = new Vector3()
    for (let i = 0; i < Filet.N; i++) {
      d.subVectors(en(i - 1), en(i + 1))
      w.subVectors(oeil, en(i)).cross(d)
      if (w.lengthSq() > 1e-9) w.normalize().multiplyScalar(0.03 * Math.max(0, 1 - i / this.pts.length))
      const q = en(i)
      this.pos.setXYZ(2 * i, q.x + w.x, q.y + w.y, q.z + w.z)
      this.pos.setXYZ(2 * i + 1, q.x - w.x, q.y - w.y, q.z - w.z)
    }
    this.pos.needsUpdate = true
  }
}

// ─── Plume qui plane ─────────────────────────────────────────────────────────────────────────────────
export interface OptionsPlaneur {
  R: Rendu
  plume: Personnage
  vie: Vivant
  trajet: Trajet
  sol(x: number, z: number): number
  /** Au sol au départ : la vue (œil puis point visé) où l'on voit Plume et le premier courant. */
  vueDepart?: number[]
  surEvenement?(e: Evenement): void
}
/** Le milieu du corps au-dessus des pieds : c'est lui qui suit le vol. */
const CORPS = 0.45

export class Planeur {
  readonly vol: Vol
  readonly groupe = new Group()
  readonly tourbillons = new Map<string, Tourbillon>()
  private readonly filets = [new Filet(), new Filet()]
  private horloge = 0
  private tangage = 0
  private roulis = 0
  private couche = 0
  private battre = 0
  private vrille = -1
  private joie = -1
  private oeil = new Vector3()
  private visee = new Vector3()
  private place = false
  private finir: (() => void) | null = null
  /** Sans ailes à lui, ni au vestiaire : de quoi planer. */
  private readonly voile: EnveloppeVolante | null
  /** Plume parle (la page le dit). */
  parle = false

  constructor(readonly o: OptionsPlaneur) {
    this.vol = new Vol(o.trajet, o.sol)
    for (const c of o.trajet.etapes.flat()) { const t = new Tourbillon(c); this.tourbillons.set(c.id, t); this.groupe.add(t.groupe) }
    for (const f of this.filets) this.groupe.add(f.mesh)
    o.R.monde.add(this.groupe)
    o.plume.racine.rotation.order = 'YXZ'
    this.voile = sEnvole(o.plume, o.vie) ? null : new EnveloppeVolante(o.plume)
    if (this.voile && !this.vol.auSol) this.voile.ouverte = 1
  }
  /** Tenu quand le vol est fini (posée, ou partie au loin). */
  jouer(): Promise<void> { return new Promise((ok) => (this.finir = ok)) }
  enlever(): void {
    this.o.R.monde.remove(this.groupe)
    this.voile?.enlever()
    this.groupe.traverse((x) => { const m = x as Mesh; m.geometry?.dispose(); (m.material as MeshBasicMaterial | undefined)?.dispose() })
    this.o.plume.racine.rotation.set(0, this.vol.lacet, 0)
  }

  private evenements(l: Evenement[]): void {
    for (const e of l) {
      if (e.quoi === 'choisi') { jouerSon('flap'); this.battre = 1.1 }
      else if (e.quoi === 'entre') jouerSon('fiou')
      else if (e.quoi === 'glisse') { this.joie = 0; jouerSon('scintille') }
      this.o.surEvenement?.(e)
      if (e.quoi === 'fini') { const f = this.finir; this.finir = null; f?.() }
    }
  }
  choisir(id: string): void { this.evenements(this.vol.choisir(id)) }

  /** Où est un courant à l'écran : trois points de sa colonne (pixels), ceux qui sont devant la caméra. */
  private ecran(c: Courant): [number, number][] {
    const r = this.o.R.renderer.domElement.getBoundingClientRect()
    return [0.15, 0.5, 0.85].flatMap((k) => {
      const p = new Vector3(c.x, c.bas + (c.haut - c.bas) * k, c.z).project(this.o.R.camera)
      return p.z < 1 ? [[r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height] as [number, number]] : []
    })
  }
  ou(id: string): [number, number] | null {
    const t = this.tourbillons.get(id), l = t ? this.ecran(t.c).filter(([x, y]) => x > 0 && y > 0 && x < innerWidth && y < innerHeight) : []
    return l[Math.floor(l.length / 2)] ?? null
  }
  /** Le courant sous le doigt : le plus proche, à moins d'un septième de l'écran de sa colonne. */
  private sous(x: number, y: number): Courant | null {
    let best: Courant | null = null, d0 = Math.max(70, innerWidth / 7)
    for (const c of this.vol.offerts) {
      const l = this.ecran(c)
      for (let i = 0; i < l.length; i++) {
        const [ax, ay] = l[i], [bx, by] = l[Math.min(l.length - 1, i + 1)], dx = bx - ax, dy = by - ay
        const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
        const d = Math.hypot(x - ax - k * dx, y - ay - k * dy)
        if (d < d0) { d0 = d; best = c }
      }
    }
    return best
  }
  toucher(x: number, y: number): string | null {
    const c = this.sous(x, y)
    if (c) { this.choisir(c.id); return c.id }
    if (!this.vol.auSol && this.vol.phase !== 'pose' && this.vrille < 0) { this.vrille = 0; jouerSon('fiou') }
    return null
  }
  survoler(x: number, y: number): boolean {
    const c = this.sous(x, y)
    for (const t of this.tourbillons.values()) t.vif = t.c === c ? 1 : 0
    return !!c
  }
  /** Les flèches du clavier : le courant de gauche, de droite (à l'écran) ; en haut ou Entrée : le seul, ou le premier. */
  touche(k: string): void {
    const l = this.vol.offerts.map((c) => ({ c, x: this.ecran(c)[1]?.[0] ?? 0 })).sort((a, b) => a.x - b.x)
    if (!l.length) return
    if (k === 'ArrowLeft' || ((k === 'ArrowUp' || k === 'Enter') && l.length === 1)) this.choisir(l[0].c.id)
    else if (k === 'ArrowRight') this.choisir(l[l.length - 1].c.id)
  }

  /** La caméra : devant Plume au sol ; derrière elle quand elle plane ; dans un courant, tournée vers les prochains. */
  private camera(dt: number): void {
    const V = this.vol, a = this.o.R.camera.aspect, etroit = Math.min(3, Math.max(1, 1.5 / a)), p = new Vector3(V.x, V.y, V.z)
    const oeil = new Vector3(), but = new Vector3()
    if (V.auSol && V.phase === 'attente' && this.o.vueDepart) {
      const v = this.o.vueDepart
      but.fromArray(v, 3)
      oeil.fromArray(v).sub(but).multiplyScalar(Math.min(1.6, etroit)).add(but)
    } else if (V.phase === 'attente' || V.phase === 'monte') {
      // les prochains courants (ou la suite de la glissade) devant, Plume qui tourne au premier plan
      const suite = V.phase === 'attente' ? V.offerts : this.o.trajet.etapes[V.etape + 1]
      const l = suite?.length ? suite.map((c) => [c.x, (c.bas + c.haut) / 2, c.z]) : [this.o.trajet.fin[1]]
      const m = l.reduce((s, q) => s.add(new Vector3(q[0], q[1], q[2])), new Vector3()).multiplyScalar(1 / l.length)
      const [cx, cz] = V.milieu, d = new Vector3(m.x - cx, 0, m.z - cz), loin = d.length()
      d.normalize()
      oeil.set(cx, p.y + 1.7, cz).addScaledVector(d, -7.2 * etroit)
      const haut = V.phase === 'attente' ? 1 : lisse((V.y - V.courant!.haut + 6) / 6)
      but.set(cx, p.y - 0.2, cz).lerp(new Vector3(cx, p.y - 0.4, cz).addScaledVector(d, loin * 0.8), haut * 0.9)
    } else {
      const d = new Vector3(Math.sin(V.lacet), 0, Math.cos(V.lacet)), pose = V.phase === 'pose' ? lisse(V.t / 1.4) : 0
      const fin = V.phase === 'fin' ? lisse(V.t / 2) : 0
      oeil.copy(p).addScaledVector(d, -(4.6 + 1.4 * fin) * Math.min(1.7, etroit)).add(new Vector3(0, 1.5 + 0.5 * fin, 0))
      but.copy(p).addScaledVector(d, 7 * (1 - pose)).add(new Vector3(0, V.phase === 'fin' ? -0.6 : 0.2, 0))
    }
    oeil.y = Math.max(oeil.y, this.o.sol(oeil.x, oeil.z) + 1.3)
    if (!this.place) { this.place = true; const c = this.o.R; this.oeil.copy(c.camera.position); this.visee.copy(c.orbit.target); if (!V.auSol) { this.oeil.copy(oeil); this.visee.copy(but) } }
    const k = 1 - Math.exp(-dt * (V.phase === 'vers' || V.phase === 'fin' ? 2.6 : 1.9))
    this.oeil.lerp(oeil, k)
    this.visee.lerp(but, 1 - Math.exp(-dt * 3.2))
    this.oeil.y = Math.max(this.oeil.y, this.o.sol(this.oeil.x, this.oeil.z) + 0.9)
    this.o.R.camera.position.copy(this.oeil)
    this.o.R.orbit.target.copy(this.visee)
    this.o.R.camera.lookAt(this.visee)
  }

  image(dt: number): void {
    this.horloge += dt
    const V = this.vol, { plume, vie } = this.o
    this.evenements(V.avancer(dt))
    const offerts = new Set(V.offerts.map((c) => c.id))
    for (const t of this.tourbillons.values()) {
      t.but = offerts.has(t.c.id) || (V.courant === t.c && (V.phase === 'vers' || V.phase === 'monte')) ? 1 : 0
      if (V.courant === t.c && V.phase !== 'attente') t.vif = 1
      t.image(this.horloge, dt, this.o.R.camera.position)
    }
    // La pose : couchée sur l'air quand elle file, un peu redressée dans un courant ; penchée dans les virages.
    const enLair = !V.auSol, pose = V.phase === 'pose' ? 1 - lisse(V.t / 1.2) : 1
    const couche = enLair ? (V.phase === 'vers' ? 1.12 : V.phase === 'fin' ? 1.2 : 0.95) * Math.min(1, V.v / 4) * pose : 0
    this.couche += (couche - this.couche) * Math.min(1, dt * 3.5)
    const pente = enLair && V.phase !== 'pose' ? -Math.atan2(V.vy, Math.max(3, V.v)) * 0.7 : 0
    this.tangage += (pente - this.tangage) * Math.min(1, dt * 4)
    this.roulis += ((enLair && V.phase !== 'pose' ? -V.virage * 0.26 : 0) - this.roulis) * Math.min(1, dt * 4)
    let tour = 0
    if (this.vrille >= 0) { this.vrille += dt / 0.95; if (this.vrille >= 1) this.vrille = -1; else tour = lisse(this.vrille) * 2 * Math.PI }
    const r = plume.racine
    r.rotation.set(this.couche + this.tangage, V.lacet, 0)
    // le roulis tourne autour du sens du vol, pas du corps couché
    const file = new Vector3(Math.sin(V.lacet), 0, Math.cos(V.lacet))
    r.quaternion.premultiply(new Quaternion().setFromAxisAngle(file, this.roulis + tour))
    const h = Math.min(1, this.couche)
    r.position.set(V.x, V.y + CORPS * h, V.z).sub(new Vector3(0, CORPS * h, 0).applyQuaternion(r.quaternion))
    r.updateMatrixWorld(true)
    // Les ailes : ouvertes (planer) ; elles battent au départ, pour se poser, et de temps en temps.
    this.battre = Math.max(0, this.battre - dt)
    const bat = !this.voile && (this.battre > 0 || V.phase === 'pose' || (V.phase === 'vers' && V.t < 1) || (V.phase === 'fin' && V.t % 5 > 4))
    if (this.joie >= 0) { this.joie += dt; if (this.joie > 2.5) this.joie = -1 }
    // la pose en l'air est la commune (vie.ts) : l'orientation d'ici, relue en lacet, pente et roulis
    if (enLair) vie.vol = { air: h, ailes: 1, pente: r.rotation.x, roulis: r.rotation.z, phase: bat ? this.horloge : null, coup: 0 }
    const regard = enLair ? new Vector3(V.x, V.y + 0.6, V.z).addScaledVector(file, 9) : this.o.R.camera.position
    vivre(plume, vie, { t: this.horloge, regard, humeur: this.joie >= 0 || this.vrille >= 0 ? { content: 1, surpris: 0.35 } : { content: 1 }, bouche: this.parle ? boucheEnCours() : 0 })
    vie.image(dt)
    if (this.voile) {
      // Elle se déplie d'un coup au départ, et se range pendant qu'il se pose.
      const veut = enLair && !(V.phase === 'pose' && V.t > 0.45) ? 1 : 0
      this.voile.ouverte += Math.sign(veut - this.voile.ouverte) * Math.min(Math.abs(veut - this.voile.ouverte), dt * 2.6)
      this.voile.image(this.horloge)
    }
    this.camera(dt)
    const cam = this.o.R.camera as PerspectiveCamera
    ;(['L', 'R'] as const).forEach((c, i) => this.filets[i].image(this.voile ? this.voile.bout(c) : plume.versMonde(plume.position('hand' + c)), cam.position, enLair && V.phase !== 'pose' && V.v > 3, dt))
  }
}
