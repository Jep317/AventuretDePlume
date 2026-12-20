// De la scène écrite en intentions au mouvement.
//
// Une scène est une liste d'actions (« aller », « s'asseoir », « prendre »…) qui ne nomment que
// des personnages, des meubles, des objets et des lieux. Ce fichier en fait un déroulé : à
// chaque instant, où est le bassin de chacun, où vont ses mains et ses pieds, ce qu'il regarde,
// où sont les objets. Il ne dessine rien et ne sait pas comment on affichera : chaque piste
// (3D, pantin 2D, Godot) reçoit ces mêmes cibles et les résout avec ses propres moyens.
import { Quaternion, Vector3 } from 'three'
import { clamp, lerp, lerpAngle, smooth } from '../../../personnages-libres/src/mathx'
import { makePath, planWalk, restArms, walkPose, type Path } from '../../../personnages-libres/src/poses'
import { copyPose, mixPose, newPose, type Pose } from '../../../personnages-libres/src/rig'
import { shift } from '../../../personnages-libres/src/stage'
import { chemin, type Rond } from './chemin'
import type { Corps, Cote } from './corps'
import {
  ancre, aplomb, aPortee, autourDe, choisirTour, cote, courbe, debout, effort, epauleY, garderJambes, mainAuRepos, mainSur, passage, pencher, priseMonde, prisesDe, sensMonde, rayonMain, tailleVue,
  type Place, type Pose3, type PriseDef, type Role,
} from './gestes'
import { dansBoite, Monde, Refus, yawQuat, type AssiseDef, type BancDef, type Boite, type MeubleDef } from './monde'

export interface Action {
  qui: string
  fait: 'aller' | 's-asseoir' | 'se-lever' | 'ramasser' | 'prendre' | 'poser' | 'tendre' | 'saisir' | 'lacher' | 'attendre'
  vers?: string
  sur?: string
  objet?: string
  a?: string
  de?: string
  contourne?: string
  duree?: number
}

export interface SceneDef {
  nom: string
  acteurs: Record<string, string>
  places: Record<string, string>
  actions: Action[]
}

export interface PriseActive {
  acteur: string
  main: Cote
  objet: string
  point: Vector3
  /** Vrai tant que la main tient l'objet ; faux quand elle ne fait que le toucher (elle arrive ou repart). */
  tenu: boolean
}

/** Tout ce qui se passe à un instant donné. */
export interface Moment {
  t: number
  poses: Record<string, Pose>
  objets: Record<string, Pose3>
  prises: PriseActive[]
  /** Pour chaque personnage : est-il assis, et sur quoi. */
  assis: Record<string, string | null>
}

type CorpsFn = (t: number, out: Pose) => void
type MainsFn = (t: number, p: Pose, m: Moment) => void
type ObjFn = (t: number, m: Moment, out: Pose3) => void
type RegardFn = (t: number, m: Moment, p: Pose, out: Vector3) => void

interface Seg {
  t0: number
  t1: number
  corps: CorpsFn
  mains: MainsFn | null
  /** Ce que fait le personnage une fois le geste fini, tant qu'on ne lui demande rien. */
  repos: CorpsFn
  mainsRepos: MainsFn | null
  assis: string | null
  assisApres: string | null
}

interface Regard {
  t: number
  f: RegardFn
  tete: number
  yeux: number
}

interface Tenue {
  objet: string
  role: Role
  tour: number
  prises: PriseDef[]
}

interface Assis {
  meuble: MeubleDef
  def: AssiseDef
  /** Où est le bassin assis, où il était debout juste avant, et si les pieds touchent le sol. */
  bassin: Vector3
  devant: Place
  /** Un peu plus loin du siège : c'est là qu'on arrive et qu'on se retourne, avant de reculer. */
  avant: Place
  pieds: number
  /** Pieds posés au sol, jambes qui pendent, ou siège si haut qu'il faut y sauter. */
  mode: 'pose' | 'pend' | 'saut'
}

interface Acteur {
  id: string
  corps: Corps
  place: Place
  siege: Assis | null
  tient: Tenue | null
  segs: Seg[]
  regards: Regard[]
}

export interface Evenement {
  t0: number
  t1: number
  texte: string
}

const DBG = !!(globalThis as { process?: { env?: Record<string, string> } }).process?.env?.DBG
const _a = new Vector3()
const _b = new Vector3()
const _c = new Vector3()
const _s = new Vector3()
const _s2 = new Vector3()
const P3 = (): Pose3 => ({ pos: new Vector3(), quat: new Quaternion() })
const turn = (a: number, b: number) => lerpAngle(a, b, 1) - a

const TOURNE = 0.75
const GLISSE = 0.55

export class Scene {
  duree = 0
  readonly evenements: Evenement[] = []
  readonly acteurs: Acteur[] = []
  private readonly objSegs = new Map<string, { t0: number; f: ObjFn }[]>()
  private readonly moment: Moment = { t: 0, poses: {}, objets: {}, prises: [], assis: {} }
  private readonly prev = newPose()
  private readonly cur = new Vector3()
  private readonly old = new Vector3()

  constructor(readonly monde: Monde) {}

  acteur(id: string): Acteur {
    const a = this.acteurs.find((x) => x.id === id)
    if (!a) throw new Refus(`La scène ne contient pas de personnage « ${id} ».`)
    return a
  }

  objSeg(id: string, t0: number, f: ObjFn): void {
    if (!this.objSegs.has(id)) this.objSegs.set(id, [])
    this.objSegs.get(id)!.push({ t0, f })
  }

  /** La scène à l'instant t. L'objet rendu est réutilisé d'un appel à l'autre. */
  at(t: number): Moment {
    const m = this.moment
    m.t = t
    m.prises.length = 0
    const segs: { a: Acteur; s: Seg; fini: boolean }[] = []
    for (const a of this.acteurs) {
      let s = a.segs[0]
      for (const x of a.segs) if (x.t0 <= t) s = x
      const fini = t > s.t1
      const p = (m.poses[a.id] ??= newPose())
      p.holdL = p.holdR = 0
      p.palmL.set(0, 0, 0)
      p.palmR.set(0, 0, 0)
      p.axisL.set(0, 0, 0)
      p.axisR.set(0, 0, 0)
      p.avoid = 1
      if (fini) s.repos(t, p)
      else s.corps(t, p)
      garderJambes(a.corps, p)
      p.breath = 0.5 + 0.5 * Math.sin(t * 1.9 + a.id.length * 1.7)
      m.assis[a.id] = fini ? s.assisApres : s.assis
      segs.push({ a, s, fini })
    }
    for (const [id, list] of this.objSegs) {
      let s = list[0]
      for (const x of list) if (x.t0 <= t) s = x
      s.f(t, m, (m.objets[id] ??= P3()))
    }
    for (const { a, s, fini } of segs) {
      const p = m.poses[a.id]
      const f = fini ? s.mainsRepos : s.mains
      if (f) f(t, p, m)
      this.regard(a, t, p, m)
    }
    return m
  }

  /** Le regard glisse d'une chose à l'autre en une demi-seconde. */
  private regard(a: Acteur, t: number, p: Pose, m: Moment): void {
    let i = -1
    for (let k = 0; k < a.regards.length; k++) if (a.regards[k].t <= t) i = k
    if (i < 0) {
      p.lookHead = 0
      p.lookEyes = 0
      return
    }
    // On repart du dernier regard tout à fait installé, et l'on glisse vers chacun des suivants :
    // deux regards demandés coup sur coup ne font jamais sauter la tête.
    let j = i
    while (j > 0 && t - a.regards[j].t < GLISSE) j--
    const r0 = a.regards[j]
    r0.f(t, m, p, this.cur)
    const k0 = j === 0 ? smooth((t - r0.t) / GLISSE) : 1
    let tete = r0.tete * k0
    let yeux = r0.yeux * k0
    for (let n = j + 1; n <= i; n++) {
      const r = a.regards[n]
      const k = smooth((t - r.t) / GLISSE)
      r.f(t, m, p, this.old)
      this.cur.lerp(this.old, k)
      tete = lerp(tete, r.tete, k)
      yeux = lerp(yeux, r.yeux, k)
    }
    p.look.copy(this.cur)
    p.lookHead = tete
    p.lookEyes = yeux
  }
}

/** Fabrique le déroulé d'une scène. Lève un `Refus` si une action est impossible. */
export function planifier(banc: BancDef, def: SceneDef, corps: Record<string, Corps>): Scene {
  const monde = new Monde(banc)
  const sc = new Scene(monde)
  const boites = monde.boites()
  let T = 0.6
  const tmp = newPose()
  const tmp2 = newPose()

  // ─── Les personnages et les objets au départ ───────────────────────────────
  for (const [id, nom] of Object.entries(def.acteurs)) {
    const c = corps[nom]
    if (!c) throw new Refus(`Le personnage « ${nom} » n'a pas déclaré son corps.`)
    const lieu = banc.lieux[def.places[id]]
    if (!lieu) throw new Refus(`Le lieu « ${def.places[id]} » n'existe pas.`)
    const place: Place = { x: lieu.en[0], z: lieu.en[1], yaw: lieu.tourne }
    const f = deboutFn(c, place)
    sc.acteurs.push({ id, corps: c, place, siege: null, tient: null, segs: [{ t0: 0, t1: 0, corps: f, mains: null, repos: f, mainsRepos: null, assis: null, assisApres: null }], regards: [] })
  }
  for (const [id, o] of monde.objets) {
    const fixe: Pose3 = { pos: o.pos.clone(), quat: yawQuat(o.yaw) }
    sc.objSeg(id, 0, (_t, _m, out) => copie(fixe, out))
  }

  // ─── Petits outils ─────────────────────────────────────────────────────────
  function copie(a: Pose3, out: Pose3): Pose3 {
    out.pos.copy(a.pos)
    out.quat.copy(a.quat)
    return out
  }
  function deboutFn(c: Corps, pl: Place): CorpsFn {
    const p = { ...pl }
    return (_t, out) => void debout(c, p, out)
  }
  function tenirFn(a: Acteur, tn: Tenue | null): MainsFn | null {
    if (!tn) return null
    const id = a.id
    return (_t, p, m) => {
      const at = m.objets[tn.objet]
      for (const pr of tn.prises) {
        priseMonde(at, pr.local, tn.tour, _a)
        mainSur(p, pr.cote, _a, 1, pr.ferme, sensMonde(at, pr.paume, tn.tour, _s), 1, sensMonde(at, pr.doigts, tn.tour, _s2))
        m.prises.push({ acteur: id, main: pr.cote, objet: tn.objet, point: _a.clone(), tenu: true })
      }
    }
  }
  /** Ajoute un geste à un personnage ; rend l'instant où il finit. */
  function geste(a: Acteur, duree: number, corpsF: CorpsFn, mains: MainsFn | null, repos: CorpsFn, mainsRepos: MainsFn | null, texte?: string, t0 = T): number {
    const assis = a.siege ? a.siege.meuble.id : null
    a.segs.push({ t0, t1: t0 + duree, corps: corpsF, mains, repos, mainsRepos, assis, assisApres: assis })
    if (DBG) console.log('seg', a.id, t0.toFixed(2), (t0 + duree).toFixed(2), (new Error().stack ?? '').split('\n').slice(2, 5).map((l) => l.trim().split(' ')[1]).join(' < '))
    if (texte) sc.evenements.push({ t0, t1: t0 + duree, texte })
    return t0 + duree
  }
  function regarde(a: Acteur, t: number, f: RegardFn, tete = 0.6, yeux = 1): void {
    a.regards.push({ t, f, tete, yeux })
  }
  const devant: RegardFn = (_t, _m, p, out) => void out.set(p.hip.x + Math.sin(p.yaw) * 3, p.hip.y + 0.35, p.hip.z + Math.cos(p.yaw) * 3)
  const versObjet = (id: string): RegardFn => (_t, m, _p, out) => void out.copy(m.objets[id].pos)
  const versActeur = (b: Acteur): RegardFn => (_t, m, _p, out) => {
    const q = m.poses[b.id]
    out.set(q.hip.x, q.hip.y + b.corps.shape.waist + b.corps.shape.neck + 0.12, q.hip.z)
  }
  const autres = (a: Acteur): Rond[] => sc.acteurs.filter((x) => x !== a).map((x) => ({ x: x.place.x, z: x.place.z, r: x.corps.rayon }))

  // ─── Marcher ───────────────────────────────────────────────────────────────
  function tourner(a: Acteur, yaw: number): void {
    const c = a.corps
    const d = turn(a.place.yaw, yaw)
    if (Math.abs(d) < 0.03) return
    const n = Math.ceil(Math.abs(d) / 1.1)
    const mains = tenirFn(a, a.tient)
    for (let i = 0; i < n; i++) {
      const de = { ...a.place, yaw: a.place.yaw + (d * i) / n }
      const vers = { ...a.place, yaw: a.place.yaw + (d * (i + 1)) / n }
      const A = debout(c, de, newPose())
      const B = debout(c, vers, newPose())
      const t0 = T
      const premier: Cote = d > 0 ? 'L' : 'R'
      T = geste(a, TOURNE, (t, out) => void restArms(shift(A, B, (t - t0) / TOURNE, premier, out, Math.min(0.04, 0.25 * c.shape.shin)), c.shape), mains, deboutFn(c, vers), mains)
    }
    a.place = { ...a.place, yaw: a.place.yaw + d }
  }

  // ─── Ce que l'on porte prend de la place ────────────────────────────────────
  /** Ce que le personnage porte, en boules dans son propre repère (x à sa gauche, z devant lui). */
  function charge(a: Acteur): { x: number; y: number; z: number; r: number }[] {
    const tn = a.tient
    if (!tn) return []
    const o = monde.objet(tn.objet).def
    const at = ancre(a.corps, o, tn.role, tn.tour, debout(a.corps, { x: 0, z: 0, yaw: 0 }, tmp), P3(), tn.prises)
    const out = [{ x: at.pos.x, y: at.pos.y, z: at.pos.z, r: Math.max(...o.taille) / 2 }]
    for (const pr of tn.prises) {
      priseMonde(at, pr.local, tn.tour, _a)
      out.push({ x: _a.x, y: _a.y, z: _a.z, r: rayonMain(a.corps) })
    }
    return out
  }
  /** La place qu'il faut autour de soi pour marcher et se retourner, charge comprise. */
  const rayonMarche = (a: Acteur): number => Math.max(a.corps.envergure, ...charge(a).map((b) => Math.abs(b.x) + b.r))
  /** Debout à cette place, ce que l'on porte ne touche-t-il ni meuble ni objet posé ? */
  function chargeLibre(a: Acteur, pl: Place, marge = 0.02): boolean {
    if (!a.tient) return true
    const gene = [...boites, ...boitesObjets(a.tient.objet)]
    const cs = Math.cos(pl.yaw)
    const sn = Math.sin(pl.yaw)
    return charge(a).every((b) => {
      _a.set(pl.x + cs * b.x + sn * b.z, b.y, pl.z - sn * b.x + cs * b.z)
      return !gene.some((g) => dansBoite(g, _a, b.r + marge) > 0)
    })
  }
  const margeDe = (a: Acteur): number => Math.max(a.corps.rayon + 0.12, a.corps.envergure + 0.03)
  /** Peut-on se tourner ici de yaw0 à yaw1 sans que ce que l'on porte balaie un meuble ou un objet ? */
  function tourLibre(a: Acteur, x: number, z: number, yaw0: number, yaw1: number): boolean {
    if (!a.tient) return true
    const n = Math.max(1, Math.ceil(Math.abs(yaw1 - yaw0) / 0.3))
    for (let i = 0; i <= n; i++) if (!chargeLibre(a, { x, z, yaw: yaw0 + ((yaw1 - yaw0) * i) / n })) return false
    return true
  }
  function dedans(x: number, z: number, marge: number): boolean {
    return monde.emprises(marge).some((e) => {
      const cs = Math.cos(e.yaw)
      const sn = Math.sin(e.yaw)
      return Math.abs((x - e.cx) * cs - (z - e.cz) * sn) < e.hx && Math.abs((x - e.cx) * sn + (z - e.cz) * cs) < e.hz
    })
  }
  /**
   * On n'arrive pas en marchant jusque contre un meuble, les bras qui balancent : la marche
   * s'arrête un pas avant, on s'y tourne, et l'on finit à petits pas, droit devant ou à reculons.
   */
  function avantDe(a: Acteur, dest: Place): Place | null {
    const marge = margeDe(a)
    const libre = (x: number, z: number) => !dedans(x, z, marge) && tourLibre(a, x, z, dest.yaw - Math.PI, dest.yaw + Math.PI)
    if (libre(dest.x, dest.z)) return null
    for (const d of [0.12, -0.12, 0.2, -0.2, 0.3, -0.3, 0.4, -0.4, 0.5, -0.5]) {
      const x = dest.x + Math.sin(dest.yaw) * d
      const z = dest.z + Math.cos(dest.yaw) * d
      if (libre(x, z)) return { x, z, yaw: dest.yaw }
    }
    return null
  }
  function petitsPas(a: Acteur, dest: Place): void {
    for (let n = 0; n < 8 && Math.hypot(a.place.x - dest.x, a.place.z - dest.z) > 1e-4; n++) {
      const reste = Math.hypot(dest.x - a.place.x, dest.z - a.place.z)
      const k = Math.min(1, (a.corps.gait.step * 1.2) / reste)
      pasVers(a, { x: lerp(a.place.x, dest.x, k), z: lerp(a.place.z, dest.z, k), yaw: dest.yaw })
    }
  }

  function marcher(a: Acteur, dest: Place, texte?: string): void {
    if (a.siege) seLever(a)
    const debut = T
    const dist = Math.hypot(dest.x - a.place.x, dest.z - a.place.z)
    if (dist < a.corps.gait.step * 1.5) trajet(a, dest)
    else {
      degager(a, dest)
      const pre = avantDe(a, dest)
      trajet(a, pre ?? dest)
      if (pre) petitsPas(a, dest)
    }
    regarde(a, debut, devant, 0.2, 0.6)
    if (texte) sc.evenements.push({ t0: debut, t1: T, texte })
  }
  /** Un déplacement d'un seul tenant : se tourner, faire deux pas de côté, ou marcher. */
  function trajet(a: Acteur, dest: Place): void {
    const c = a.corps
    const dist = Math.hypot(dest.x - a.place.x, dest.z - a.place.z)
    const mains = tenirFn(a, a.tient)
    if (dist < 0.02) {
      tourner(a, dest.yaw)
    } else if (dist < c.gait.step * 1.5) {
      // Tout près : deux pas de côté suffisent.
      const A = debout(c, a.place, newPose())
      const B = debout(c, dest, newPose())
      const vx = (dest.x - a.place.x) * Math.cos(a.place.yaw) - (dest.z - a.place.z) * Math.sin(a.place.yaw)
      const premier: Cote = vx > 0 ? 'L' : 'R'
      const t0 = T
      const d = 0.55 + dist * 1.2
      T = geste(a, d, (t, out) => void restArms(shift(A, B, (t - t0) / d, premier, out, 0.045), c.shape), mains, deboutFn(c, dest), mains)
      a.place = { ...dest }
    } else {
      const rayon = rayonMarche(a)
      // Le chemin passe un peu au large des meubles : on peut alors arrondir ses angles sans les frôler.
      let pts = chemin(monde, rayon + 0.06, [a.place.x, a.place.z], [dest.x, dest.z], autres(a).map((o) => ({ ...o, r: o.r - 0.06 })))
      // Tout près d'un meuble, le chemin commence ou finit par un tout petit bout pour s'en écarter
      // ou s'en approcher : il se fait d'un pas de côté, sans se tourner.
      const court = (i: number) => Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) < c.gait.step * 1.5
      if (pts.length > 2 && court(0)) {
        petitsPas(a, { x: pts[1][0], z: pts[1][1], yaw: a.place.yaw })
        pts = pts.slice(1)
      }
      if (pts.length > 2 && court(pts.length - 2)) pts = pts.slice(0, -1)
      if (DBG) console.log('chemin', a.id, pts.map((q) => q.map((v) => v.toFixed(2)).join(',')).join(' → '))
      // Près d'un meuble, on se tourne d'abord vers le chemin, sur place et les bras le long du corps.
      const cap0 = Math.atan2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])
      if (Math.abs(turn(a.place.yaw, cap0)) > 0.5 && dedans(a.place.x, a.place.z, c.rayon + 0.3)) tourner(a, cap0)
      const emp = monde.emprises(rayon + 0.005)
      let path: Path = makePath(pts, 0)
      for (let rounds = 3; rounds >= 0; rounds--) {
        path = makePath(pts, rounds)
        // Un chemin arrondi coupe les angles : on vérifie qu'il ne frôle rien de trop près.
        const ok = path.pts.slice(1, -1).every((q) => !emp.some((e) => {
          const cs = Math.cos(e.yaw)
          const sn = Math.sin(e.yaw)
          const x = (q.x - e.cx) * cs - (q.z - e.cz) * sn
          const z = (q.x - e.cx) * sn + (q.z - e.cz) * cs
          return Math.abs(x) < e.hx - 0.03 && Math.abs(z) < e.hz - 0.03 && !pres(q, pts)
        }))
        if (ok) break
        if (DBG) console.log('   arrondi refusé', rounds)
      }
      // On arrive dans le sens de la marche ; s'il faut se retourner, c'est à petits pas, sur place.
      const n = path.pts.length
      const cap = Math.atan2(path.pts[n - 1].x - path.pts[n - 2].x, path.pts[n - 1].z - path.pts[n - 2].z)
      const fin = Math.abs(turn(cap, dest.yaw)) > 0.9 ? cap : dest.yaw
      const w = planWalk(path, c.gait, a.place.yaw, fin, 'L')
      const t0 = T
      const d = w.steps * c.pas
      // Le chemin peut s'arrêter un rien avant le but (quelqu'un s'y tient) : on finit alors d'un pas.
      const bout = pts[pts.length - 1]
      const arrivee = { x: bout[0], z: bout[1], yaw: fin }
      T = geste(a, d, (t, out) => void walkPose(w, c.shape, (t - t0) / c.pas, out), mains, deboutFn(c, arrivee), mains)
      a.place = arrivee
      tourner(a, dest.yaw)
      if (Math.hypot(bout[0] - dest.x, bout[1] - dest.z) > 0.001) petitsPas(a, dest)
    }
  }
  /** Deux pas pour passer d'une place à une place voisine, sans se retourner. */
  function pasVers(a: Acteur, dest: Place): void {
    const c = a.corps
    const mains = tenirFn(a, a.tient)
    const dist = Math.hypot(dest.x - a.place.x, dest.z - a.place.z)
    const A = debout(c, a.place, newPose())
    const B = debout(c, dest, newPose())
    const vx = (dest.x - a.place.x) * Math.cos(a.place.yaw) - (dest.z - a.place.z) * Math.sin(a.place.yaw)
    const premier: Cote = vx > 0 ? 'L' : 'R'
    const t0 = T
    const d = 0.55 + dist * 1.2
    T = geste(a, d, (t, out) => void restArms(shift(A, B, (t - t0) / d, premier, out, Math.min(0.045, 0.3 * c.shape.shin)), c.shape), mains, deboutFn(c, dest), mains)
    a.place = { ...dest }
  }
  /**
   * Collé à un meuble (devant une table, dos à un siège), on ne se retourne pas sur place : les
   * coudes et les genoux balaieraient le meuble. On s'en écarte d'abord d'un pas, droit devant
   * ou droit derrière soi.
   */
  function degager(a: Acteur, dest: Place): void {
    const c = a.corps
    const cap = Math.atan2(dest.x - a.place.x, dest.z - a.place.z)
    if (Math.abs(turn(a.place.yaw, cap)) < 0.6) return
    const marge = margeDe(a)
    const vers = a.place.yaw + turn(a.place.yaw, cap)
    const libre = (x: number, z: number) => !dedans(x, z, marge) && tourLibre(a, x, z, a.place.yaw, vers)
    if (libre(a.place.x, a.place.z)) return
    for (const d of [0.12, -0.12, 0.2, -0.2, 0.3, -0.3, 0.4, -0.4, 0.5, -0.5]) {
      const x = a.place.x + Math.sin(a.place.yaw) * d
      const z = a.place.z + Math.cos(a.place.yaw) * d
      if (!libre(x, z)) continue
      for (let reste = Math.abs(d); reste > 1e-6; ) {
        const pas = Math.min(reste, c.gait.step * 1.2)
        reste -= pas
        pasVers(a, { x: a.place.x + Math.sin(a.place.yaw) * pas * Math.sign(d), z: a.place.z + Math.cos(a.place.yaw) * pas * Math.sign(d), yaw: a.place.yaw })
      }
      return
    }
  }
  /** Un point du chemin arrondi est-il près d'un point de passage voulu (départ, arrivée) ? */
  function pres(q: Vector3, pts: [number, number][]): boolean {
    const a = pts[0]
    const b = pts[pts.length - 1]
    return Math.hypot(q.x - a[0], q.z - a[1]) < 0.45 || Math.hypot(q.x - b[0], q.z - b[1]) < 0.45
  }

  // ─── Où se mettre ──────────────────────────────────────────────────────────
  function assise(a: Acteur, m: MeubleDef): Assis {
    const c = a.corps
    const s = c.shape
    const d = m.appuis.assise
    if (!d) throw new Refus(`On ne peut pas s'asseoir sur « ${m.id} ».`)
    if (d.largeur < 2 * s.hipX + 0.06) throw new Refus(`« ${m.id} » est trop étroit pour ${c.id}.`)
    const yaw = m.tourne + d.regarde
    const cs = Math.cos(d.regarde)
    const sn = Math.sin(d.regarde)
    const local = (k: number, y: number, out = new Vector3()) => monde.point(m, d.centre[0] + sn * k, y, d.centre[1] + cs * k, out)
    const hy = d.hauteur + c.dessous - 0.006
    const jambe = s.legR ?? 0.035
    // Le long de la direction où l'on regarde une fois assis : le dos s'appuie au dossier s'il y en a un.
    let fond = d.fond !== undefined ? Math.max(0, d.fond + c.dos + 0.012) : 0
    const bord = () => d.profondeur / 2 - fond
    // Les pieds à plat : le genou doit dépasser le bord du siège, et la cuisse passer au-dessus.
    const v = hy - s.hipDrop - s.ankle
    const chute = Math.max(0, v - 0.98 * s.shin)
    let mode: Assis['mode'] = hy > s.stand + 0.02 ? 'saut' : 'pend'
    let pieds = 0
    if (chute < s.thigh * 0.9 && mode === 'pend') {
      const course = Math.sqrt(s.thigh * s.thigh - chute * chute)
      const libre = c.dessous - s.hipDrop - 0.006 - jambe + 0.015
      const max = Math.min(course - jambe - 0.012, chute > 1e-4 ? (libre * course) / chute : Infinity)
      if (max >= 0.06) {
        mode = 'pose'
        if (bord() > max) fond = d.profondeur / 2 - max
        pieds = course + 0.01
      }
    }
    if (mode !== 'pose') {
      // Les jambes pendent : on s'avance assez pour que le genou dépasse du bord.
      const max = Math.max(0.03, s.thigh * 0.97 - jambe - 0.012)
      if (bord() > max) fond = d.profondeur / 2 - max
      // Debout juste devant : les mollets (ou tout le corps, s'il faut sauter) à côté du bord.
      pieds = mode === 'saut' ? bord() + c.dos + 0.04 : bord() + jambe + 0.035
    }
    const bassin = local(fond, hy)
    const dv = local(fond + pieds, 0)
    const av = local(fond + pieds + Math.max(0.15, d.profondeur / 2 + c.ventre + 0.05 - fond - pieds), 0)
    return { meuble: m, def: d, bassin, devant: { x: dv.x, z: dv.z, yaw }, avant: { x: av.x, z: av.z, yaw }, pieds, mode }
  }

  function assisFn(a: Acteur, si: Assis): CorpsFn {
    const c = a.corps
    const s = c.shape
    const yaw = si.devant.yaw
    const fx = Math.sin(yaw)
    const fz = Math.cos(yaw)
    return (_t, p) => {
      debout(c, si.devant, p)
      p.hip.copy(si.bassin)
      p.bend = 0.07
      p.kneeOut = 0.2
      if (si.mode !== 'pose') {
        // Les jambes pendent : la cuisse à plat sur le siège, le pied sous le genou.
        for (const [k, foot] of [[1, p.footL], [-1, p.footR]] as const) {
          foot.set(si.bassin.x + Math.cos(yaw) * s.hipX * k + fx * s.thigh * 0.95, si.bassin.y - s.hipDrop - s.shin * 0.92 - s.ankle, si.bassin.z - Math.sin(yaw) * s.hipX * k + fz * s.thigh * 0.95)
        }
        p.hangL = p.hangR = 1
      }
      mainsAssis(c, p)
    }
  }
  /** Assis, les mains se posent sur les genoux si les cuisses dépassent du ventre. */
  function mainsAssis(c: Corps, p: Pose, k = 1): void {
    const s = c.shape
    restArms(p, s)
    if (s.thigh * 1.5 < c.ventre + 0.03 || k <= 0) return
    const y = p.hip.y - s.hipDrop + (s.legR ?? 0.05) + rayonMain(c) + 0.012
    const ex = Math.max(s.hipX * 1.3, rayonMain(c) * 3)
    for (const [sd, hand] of [[1, p.handL], [-1, p.handR]] as const) {
      _a.set(p.hip.x + Math.cos(p.yaw) * ex * sd + Math.sin(p.yaw) * s.thigh * 1.45, y, p.hip.z - Math.sin(p.yaw) * ex * sd + Math.cos(p.yaw) * s.thigh * 1.45)
      hand.lerp(_a, k)
    }
  }

  /** Où se tenir pour atteindre un point (sur une table, ou au sol), la main à `mainX` de l'axe du corps. */
  function placePour(a: Acteur, o: { pos: Vector3; sur: string | null }, mainX: number, quoi = 'cet endroit'): Place {
    const c = a.corps
    if (o.sur && o.sur !== 'sol') {
      const m = monde.meuble(o.sur)
      const d = m.appuis.dessus!
      // Devant le bord déclaré, le ventre à trois centimètres, le point devant l'épaule qui le prend.
      const cs = Math.cos(m.tourne)
      const sn = Math.sin(m.tourne)
      const lx = (o.pos.x - m.en[0]) * cs - (o.pos.z - m.en[1]) * sn
      const lz = (o.pos.x - m.en[0]) * sn + (o.pos.z - m.en[1]) * cs
      const n = Math.hypot(d.abord[0], d.abord[1]) || 1
      const ax = d.abord[0] / n
      const az = d.abord[1] / n
      const yawL = Math.atan2(-ax, -az)
      // La gauche du personnage, dans le repère du meuble.
      const gx = Math.cos(yawL)
      const gz = -Math.sin(yawL)
      const demi = Math.abs(gx) * (d.largeur / 2) + Math.abs(gz) * (d.profondeur / 2) - 0.08
      const along = clamp(lx * gx + lz * gz - mainX, -demi, demi)
      const dist = Math.abs(ax) * (d.largeur / 2) + Math.abs(az) * (d.profondeur / 2) + c.ventre + 0.03
      const p = monde.point(m, ax * dist + gx * along, 0, az * dist + gz * along)
      return { x: p.x, z: p.z, yaw: yawL + m.tourne }
    }
    // Au sol : on arrive par où l'on vient, et l'on s'arrête juste avant.
    // Accroupi, les genoux s'écartent : il faut la place des bras autour de soi.
    const emp = monde.emprises(c.envergure)
    const base = Math.atan2(o.pos.x - a.place.x, o.pos.z - a.place.z)
    for (const dev of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
      const yaw = base + dev
      // Ce qui est au sol se ramasse d'aplomb sous l'épaule, une fois accroupi et penché.
      const dist = aplomb(c, 0.85, 0.3, tmp) + 0.1
      const x = o.pos.x - Math.sin(yaw) * dist - Math.cos(yaw) * mainX
      const z = o.pos.z - Math.cos(yaw) * dist + Math.sin(yaw) * mainX
      const libre = !emp.some((e) => {
        const cs = Math.cos(e.yaw)
        const sn = Math.sin(e.yaw)
        return Math.abs((x - e.cx) * cs - (z - e.cz) * sn) < e.hx && Math.abs((x - e.cx) * sn + (z - e.cz) * cs) < e.hz
      })
      if (libre) return { x, z, yaw }
    }
    throw new Refus(`Il n'y a pas la place de se mettre devant ${quoi}.`)
  }

  function destination(a: Acteur, vers: string): Place {
    if (banc.lieux[vers]) return { x: banc.lieux[vers].en[0], z: banc.lieux[vers].en[1], yaw: banc.lieux[vers].tourne }
    if (monde.meubles.has(vers)) {
      const m = monde.meuble(vers)
      if (m.appuis.assise) return assise(a, m).avant
      if (m.appuis.dessus) {
        const base = placePour(a, { pos: monde.point(m, 0, 0, 0), sur: m.id }, 0)
        // Les mains pleines, on se place là où ce que l'on porte ne heurte rien de ce qui est posé.
        const demi = Math.max(m.appuis.dessus.largeur, m.appuis.dessus.profondeur) / 2 - 0.08
        for (const recul of [0, 0.05, 0.1, 0.15, 0.2, 0.3]) {
          for (const lat of [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3, 0.4, -0.4]) {
            if (Math.abs(lat) > demi) continue
            const pl = { x: base.x + Math.cos(base.yaw) * lat - Math.sin(base.yaw) * recul, z: base.z - Math.sin(base.yaw) * lat - Math.cos(base.yaw) * recul, yaw: base.yaw }
            if (chargeLibre(a, pl)) return pl
          }
        }
        return base
      }
      throw new Refus(`« ${vers} » n'offre aucun appui : on ne peut que le contourner.`)
    }
    if (monde.objets.has(vers)) {
      const o = monde.objet(vers)
      return placePour(a, o, cote(a.corps.main) * a.corps.shape.shoulderX * lateral(o.sur), `« ${vers} »`)
    }
    const b = sc.acteurs.find((x) => x.id === vers)
    if (b) return faceA(a, b)
    throw new Refus(`« ${vers} » n'est ni un lieu, ni un meuble, ni un objet, ni un personnage.`)
  }

  // ─── Donner : où se mettre et où tendre l'objet ─────────────────────────────
  /** Jusqu'où la main s'avance devant le bassin pour tenir un objet à la hauteur h. */
  function avance(c: Corps, h: number): number {
    const R = 0.85 * (c.portee + (c.shape.handOff ?? 0.05))
    const dy = h - epauleY(c)
    const dx = c.shape.shoulderX * 0.8
    const hr = rayonMain(c)
    // Jamais plus près que ce qui dépasse du corps à cette hauteur (le ventre, le museau).
    const devantSoi = Math.max(c.profil(h - 2 * hr), c.profil(h), c.profil(h + 2 * hr)) + hr + 0.04
    return Math.max(devantSoi, Math.sqrt(Math.max(0, R * R - dy * dy - dx * dx)))
  }
  /** Les hauteurs où chacun tient confortablement quelque chose devant soi : sous sa tête, pas plus bas que son coude. */
  const bande = (c: Corps): [number, number] => [epauleY(c) - 0.5 * c.portee, Math.min(epauleY(c) + 0.1, c.teteBas - rayonMain(c) - 0.03)]
  function hauteurEchange(a: Corps, b: Corps): number {
    const [la, ha] = bande(a)
    const [lb, hb] = bande(b)
    const lo = Math.max(la, lb)
    const hi = Math.min(ha, hb)
    // S'il n'y a pas de hauteur commune, c'est le plus grand qui se penche vers le plus petit.
    return lo <= hi ? clamp((la + ha + lb + hb) / 4, lo, hi) : hi
  }
  function ecart(a: Acteur, b: Acteur): number {
    const h = hauteurEchange(a.corps, b.corps)
    let entre = 0
    if (a.tient) {
      const o = monde.objet(a.tient.objet).def
      // D'une main à l'autre : l'objet, et ce dont chaque main reste au-delà de son bout.
      if (o.prise === 'pince') entre = Math.abs(a.tient.prises[0].local.x) + Math.abs(prisesDe(o, 'receveur', b.corps, a.tient.tour)[0].local.x)
    }
    return avance(a.corps, h) + entre + avance(b.corps, h)
  }
  function faceA(a: Acteur, b: Acteur): Place {
    const d = ecart(a, b)
    const yawBA = Math.atan2(a.place.x - b.place.x, a.place.z - b.place.z)
    const emp = monde.emprises(a.corps.rayon)
    for (const dev of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3]) {
      const x = b.place.x + Math.sin(yawBA + dev) * d
      const z = b.place.z + Math.cos(yawBA + dev) * d
      const libre = !emp.some((e) => {
        const cs = Math.cos(e.yaw)
        const sn = Math.sin(e.yaw)
        return Math.abs((x - e.cx) * cs - (z - e.cz) * sn) < e.hx && Math.abs((x - e.cx) * sn + (z - e.cz) * cs) < e.hz
      })
      if (libre) return { x, z, yaw: Math.atan2(b.place.x - x, b.place.z - z) }
    }
    throw new Refus(`${a.corps.id} n'a pas la place de se mettre en face de ${b.corps.id}.`)
  }

  // ─── S'asseoir, se lever ────────────────────────────────────────────────────
  function sAsseoir(a: Acteur, id: string): void {
    const m = monde.meuble(id)
    const si = assise(a, m)
    if (a.tient && prisesDe(monde.objet(a.tient.objet).def, a.tient.role, a.corps, a.tient.tour).length > 1) throw new Refus(`${a.corps.id} a les deux mains prises.`)
    const pl = si.devant
    if (Math.hypot(a.place.x - pl.x, a.place.z - pl.z) > 0.02 || Math.abs(turn(a.place.yaw, pl.yaw)) > 0.03) {
      marcher(a, si.avant)
      petitsPas(a, pl)
    }
    const c = a.corps
    const mains = tenirFn(a, a.tient)
    const A = deboutFn(c, pl)
    const B = assisFn(a, si)
    const t0 = T
    const D = si.mode === 'saut' ? 1.25 : 1.5
    const corpsF: CorpsFn = (t, out) => bascule(c, si, A, B, (t - t0) / D, out)
    regarde(a, T, devant, 0.3, 0.6)
    T = geste(a, D, corpsF, mains, B, mains, `${c.id} s'assoit sur ${id}`)
    a.siege = si
    // Le geste se termine assis.
    const s = a.segs[a.segs.length - 1]
    s.assisApres = id
    s.assis = id
  }

  function seLever(a: Acteur): void {
    const si = a.siege
    if (!si) return
    const c = a.corps
    const mains = tenirFn(a, a.tient)
    const A = deboutFn(c, si.devant)
    const B = assisFn(a, si)
    const t0 = T
    const D = si.mode === 'saut' ? 1.05 : 1.3
    a.siege = null
    T = geste(a, D, (t, out) => bascule(c, si, A, B, 1 - (t - t0) / D, out), mains, A, mains, `${c.id} se lève`)
    a.place = { ...si.devant }
  }

  /** Entre debout (u = 0) et assis (u = 1) : le buste se penche, le bassin recule et descend. */
  function bascule(c: Corps, si: Assis, A: CorpsFn, B: CorpsFn, u: number, out: Pose): void {
    const k = clamp(u)
    A(0, tmp)
    B(0, tmp2)
    const s = c.shape
    if (si.mode !== 'saut') {
      const kh = smooth(clamp(k / 0.85))
      const kv = smooth(clamp((k - 0.12) / 0.88))
      copyPose(tmp, out)
      out.hip.x = lerp(tmp.hip.x, tmp2.hip.x, kh)
      out.hip.z = lerp(tmp.hip.z, tmp2.hip.z, kh)
      out.hip.y = lerp(tmp.hip.y, tmp2.hip.y, kv)
      const penche = Math.sin(Math.PI * clamp(k * 1.05))
      out.pitch = 0.3 * penche
      out.bend = lerp(tmp.bend, tmp2.bend, k) + 0.34 * penche
      out.kneeOut = lerp(tmp.kneeOut, tmp2.kneeOut, k)
      if (si.mode === 'pend') {
        // Les pieds restent au sol tant que le poids est dessus, puis quittent le sol.
        const leve = smooth(clamp((k - 0.55) / 0.4))
        out.footL.lerp(tmp2.footL, leve)
        out.footR.lerp(tmp2.footR, leve)
        out.hangL = out.hangR = leve
      }
      restArms(out, s)
      mainsAssis(c, out, smooth(clamp((k - 0.25) / 0.6)))
      return
    }
    // Siège haut : un petit élan, puis un saut en arrière jusque sur le siège.
    const elan = smooth(clamp(k / 0.3)) * (1 - smooth(clamp((k - 0.3) / 0.15)))
    const saut = smooth(clamp((k - 0.32) / 0.5))
    mixPose(tmp, tmp2, saut, out)
    out.hip.y = lerp(tmp.hip.y, tmp2.hip.y, saut) - 0.05 * elan + 0.07 * Math.sin(Math.PI * saut)
    out.bend = lerp(tmp.bend, tmp2.bend, saut) + 0.25 * elan
    out.hangL = out.hangR = smooth(clamp((k - 0.36) / 0.2))
    restArms(out, s)
    mainsAssis(c, out, saut)
  }

  // ─── Prendre, poser ─────────────────────────────────────────────────────────
  /** Les autres objets posés quelque part, pris comme des obstacles pour la main. */
  const boitesObjets = (sauf: string): Boite[] => [...monde.objets.values()].filter((x) => x.def.id !== sauf && !x.porteur).map((x) => ({ id: x.def.id, c: x.pos.clone(), h: new Vector3(x.def.taille[0] / 2, x.def.taille[1] / 2, x.def.taille[2] / 2), yaw: x.yaw }))
  const reposDe = (id: string): Pose3 => {
    const o = monde.objet(id)
    return { pos: o.pos.clone(), quat: yawQuat(o.yaw) }
  }
  const part = (sur: string | null) => (sur && sur !== 'sol' ? 0.15 : 0.3)
  /** Où se trouve la prise par rapport à l'axe du corps : devant l'épaule sur un meuble, à l'aplomb de l'épaule au sol. */
  const lateral = (sur: string | null) => (sur && sur !== 'sol' ? 0.7 : 1)

  function ciblesDe(at: Pose3, tn: Tenue): { cote: Cote; point: Vector3; paume: Vector3; doigts: Vector3; ferme: number }[] {
    return tn.prises.map((pr) => ({
      cote: pr.cote, ferme: pr.ferme,
      point: priseMonde(at, pr.local, tn.tour, new Vector3()),
      paume: sensMonde(at, pr.paume, tn.tour, new Vector3()),
      doigts: sensMonde(at, pr.doigts, tn.tour, new Vector3()),
    }))
  }

  function prendre(a: Acteur, id: string): void {
    const c = a.corps
    const o = monde.objet(id)
    if (a.tient) throw new Refus(`${c.id} tient déjà « ${a.tient.objet} ».`)
    if (o.porteur) throw new Refus(`« ${id} » est déjà dans les mains de quelqu'un.`)
    if (a.siege) seLever(a)
    const repos = reposDe(id)
    const bas = part(o.sur)
    const essai = (pl: Place): { tn: Tenue; e: number } | null => {
      const tour = choisirTour(c, o.def, 'donneur', repos, debout(c, pl, tmp))
      const tn: Tenue = { objet: id, role: 'donneur', tour, prises: prisesDe(o.def, 'donneur', c, tour) }
      const e = aPortee(c, pl, ciblesDe(repos, tn), bas, tmp, boites)
      return e === null ? null : { tn, e }
    }
    // D'où l'on est si c'est à portée sans trop d'effort ; sinon on va se placer devant la prise.
    let r = essai(a.place)
    const face = Math.abs(turn(a.place.yaw, Math.atan2(o.pos.x - a.place.x, o.pos.z - a.place.z)))
    // La prise doit aussi se trouver du côté de la main qui la prend, pas en travers du corps.
    const deCote = (x: { tn: Tenue } | null): boolean => !!x && x.tn.prises.length === 1 && (() => {
      const g = priseMonde(repos, x.tn.prises[0].local, x.tn.tour, _a)
      const lx = (g.x - a.place.x) * Math.cos(a.place.yaw) - (g.z - a.place.z) * Math.sin(a.place.yaw)
      return Math.abs(lx - cote(x.tn.prises[0].cote) * c.shape.shoulderX * lateral(o.sur)) > 0.16
    })()
    if (!r || r.e > 0.5 || face > 0.6 || deCote(r)) {
      const pl0 = placePour(a, o, 0, `« ${id} »`)
      const tn0 = essaiTenue(c, id, repos, pl0)
      let pl1 = pl0
      if (tn0.prises.length === 1) {
        const g = priseMonde(repos, tn0.prises[0].local, tn0.tour, new Vector3())
        pl1 = placePour(a, { pos: g, sur: o.sur }, cote(tn0.prises[0].cote) * c.shape.shoulderX * lateral(o.sur), `« ${id} »`)
      }
      marcher(a, pl1)
      r = essai(a.place)
    }
    if (!r) {
      effort(c, a.place, ciblesDe(repos, essaiTenue(c, id, repos, a.place)), bas, tmp, `« ${id} »`, boites)
      return
    }
    const { tn, e } = r
    const pl = { ...a.place }
    const cibles = ciblesDe(repos, tn)
    const E = Math.max(e, 0.06)
    // Par où passent les mains : au-dessus de ce qui se trouve entre elles et la prise.
    const D1 = 0.95 + 0.5 * E
    const gene = [...boites, ...boitesObjets(id)]
    // Le corps bouge pendant que la main descend : à chaque point de son trajet, on regarde où
    // sont le ventre et les genoux à ce moment-là.
    const soi = (u: number) => {
      let lo = 0
      let hi = 1
      for (let n = 0; n < 20; n++) {
        const mid = (lo + hi) / 2
        if (smooth(mid) < u) lo = mid
        else hi = mid
      }
      const quand = 0.22 + 0.78 * lo
      return autourDe(c, pencher(c, pl, E * smooth(clamp(quand / 0.8)), bas, tmp2), rayonMain(c) + 0.02)
    }
    pencher(c, pl, E, bas, tmp)
    const vias = cibles.map((k) => passage(mainAuRepos(c, tmp, k.cote, new Vector3()), k.point, rayonMain(c) + 0.03, gene, 0.08, soi))
    // L'objet rejoint sa place devant le corps par un chemin fixé d'avance, qui évite meubles et objets.
    const arr = ancre(c, o.def, 'donneur', tn.tour, debout(c, pl, tmp), P3(), tn.prises)
    const viaO = passage(repos.pos, arr.pos, Math.max(...o.def.taille) / 2, gene, 0.04)
    const D2 = 0.3
    const D3 = 0.9 + 0.4 * E
    const t0 = T
    const t1 = t0 + D1
    const t2 = t1 + D2
    const t3 = t2 + D3
    // Le corps part le premier et la main le suit ; au retour, l'objet remonte avant que le corps se redresse.
    const corpsF: CorpsFn = (t, out) => {
      const k = t < t1 ? smooth(clamp((t - t0) / (D1 * 0.8))) : t < t2 ? 1 : 1 - smooth(clamp((t - t2 - D3 * 0.25) / (D3 * 0.75)))
      pencher(c, pl, E * k, bas, out)
    }
    const tenir = tenirFn(a, tn)!
    const mains: MainsFn = (t, p, m) => {
      if (t >= t2) return tenir(t, p, m)
      const u = smooth(clamp((t - t0 - D1 * 0.22) / (D1 * 0.78)))
      cibles.forEach((k, i) => {
        mainAuRepos(c, p, k.cote, _b)
        courbe(_b, vias[i], k.point, u, _c)
        const ferme = t < t1 ? lerp(0.3, 0.08, smooth(clamp(u / 0.5))) : lerp(0.08, k.ferme, smooth((t - t1) / D2))
        mainSur(p, k.cote, _c, smooth(clamp(u / 0.3)), ferme, k.paume, smooth(clamp(u / 0.6)), k.doigts)
        if (u > 0.8) m.prises.push({ acteur: a.id, main: k.cote, objet: id, point: k.point.clone(), tenu: t >= t1 })
      })
    }
    const porte: ObjFn = (_t, m, out) => void ancre(c, o.def, 'donneur', tn.tour, m.poses[a.id], out, tn.prises)
    // Il part d'un point fixe et rejoint le corps qui se redresse : son milieu de trajet évite les obstacles.
    const tmpO = P3()
    sc.objSeg(id, t2, (t, m, out) => {
      const k = smooth(clamp((t - t2) / (D3 * 0.75)))
      porte(t, m, tmpO)
      courbe(repos.pos, viaO, tmpO.pos, k, out.pos)
      out.quat.copy(repos.quat).slerp(tmpO.quat, k)
    })
    sc.objSeg(id, t3, porte)
    regarde(a, t0 - 0.25, versObjet(id), o.sur === 'sol' ? 0.45 : 0.8, 1)
    T = geste(a, t3 - t0, corpsF, mains, deboutFn(c, pl), tenir, `${c.id} ${o.sur === 'sol' ? 'ramasse' : 'prend'} ${id}`)
    regarde(a, T, devant, 0.2, 0.6)
    a.tient = tn
    o.porteur = a.id
    o.sur = null
  }
  function essaiTenue(c: Corps, id: string, repos: Pose3, pl: Place): Tenue {
    const o = monde.objet(id)
    const tour = choisirTour(c, o.def, 'donneur', repos, debout(c, pl, tmp))
    return { objet: id, role: 'donneur', tour, prises: prisesDe(o.def, 'donneur', c, tour) }
  }

  function poser(a: Acteur, id: string, sur: string): void {
    const c = a.corps
    const tn = a.tient
    if (!tn || tn.objet !== id) throw new Refus(`${c.id} ne tient pas « ${id} ».`)
    const o = monde.objet(id)
    const bas = part(sur)
    // Où poser : l'endroit libre le plus facile à atteindre d'ici ; sinon on s'approche d'abord.
    type Cand = { at: Pose3; x: number; z: number }
    const candidats = (pl: Place): Cand[] => placesLibres(id, sur, ancre(c, o.def, tn.role, tn.tour, debout(c, pl, tmp), P3(), tn.prises).quat.clone(), c)
    const cherche = (pl: Place, liste: Cand[] = candidats(pl)): { at: Pose3; e: number; x: number; z: number } | null => {
      let best: { at: Pose3; e: number; x: number; z: number } | null = null
      const gene = boitesObjets(id)
      const hr = rayonMain(c)
      for (const cand of liste) {
        const cibles = ciblesDe(cand.at, tn)
        const e = aPortee(c, pl, cibles, bas, tmp, boites)
        if (DBG) console.log('cand', cand.x.toFixed(2), cand.z.toFixed(2), 'e', e)
        if (e === null || (best && e >= best.e - 1e-6)) continue
        // Il faut aussi de la place pour la main et l'avant-bras qui viennent poser.
        pencher(c, pl, e, bas, tmp)
        const libre = cibles.every((k) => {
          // Pas en travers du corps : la main pose de son côté.
          const lx = (k.point.x - pl.x) * Math.cos(pl.yaw) - (k.point.z - pl.z) * Math.sin(pl.yaw)
          if (lx * cote(k.cote) < -0.04) return false
          mainAuRepos(c, tmp, k.cote, _b)
          _b.y = Math.max(_b.y, k.point.y + 0.1)
          for (let i = 0; i <= 4; i++) {
            _c.copy(k.point).lerp(_b, i / 8)
            if (gene.some((g) => dansBoite(g, _c, hr + 0.05) > 0)) return false
          }
          return true
        })
        if (DBG) console.log('   libre', libre)
        if (libre) best = { ...cand, e }
      }
      return best
    }
    let r = cherche(a.place)
    if (!r || r.e > 0.35) {
      // Rien de commode d'ici : pour chaque endroit libre, où faudrait-il se tenir ? On prend le plus proche.
      const face = destination(a, sur)
      const mainX = tn.prises.length === 1 ? cote(tn.prises[0].cote) * c.shape.shoulderX * 0.7 : 0
      let mieux: { pl: Place; cout: number } | null = null
      for (const cand of candidats(face)) {
        const g = tn.prises.length === 1 ? ciblesDe(cand.at, tn)[0].point : cand.at.pos
        const pl = placePour(a, { pos: g, sur }, mainX, `« ${sur} »`)
        if (!chargeLibre(a, pl)) continue
        const rr = cherche(pl, [cand])
        if (!rr) continue
        const cout = Math.hypot(pl.x - a.place.x, pl.z - a.place.z) + 1.2 * rr.e
        if (!mieux || cout < mieux.cout) mieux = { pl, cout }
      }
      if (mieux) {
        marcher(a, mieux.pl)
        r = cherche(a.place)
      }
    }
    if (!r) throw new Refus(`${c.id} ne trouve pas où poser « ${id} » sur « ${sur} » à portée de main.`)
    const { at, e } = r
    const pl = { ...a.place }
    const E = Math.max(e, 0.06)
    const cibles = ciblesDe(at, tn)
    const D1 = 1.0 + 0.5 * E
    const D2 = 0.3
    const D3 = 0.8 + 0.4 * E
    const t0 = T
    const t1 = t0 + D1
    const t2 = t1 + D2
    const t3 = t2 + D3
    const corpsF: CorpsFn = (t, out) => {
      const k = t < t1 ? smooth(clamp((t - t0) / (D1 * 0.75))) : t < t2 ? 1 : 1 - smooth(clamp((t - t2 - D3 * 0.3) / (D3 * 0.7)))
      pencher(c, pl, E * k, bas, out)
    }
    // L'objet passe au-dessus du bord avant de descendre, par un chemin fixé d'avance.
    const dep = ancre(c, o.def, tn.role, tn.tour, debout(c, pl, tmp), P3(), tn.prises)
    const gene = [...boites, ...boitesObjets(id)]
    const viaO = passage(dep.pos, at.pos, Math.max(...o.def.taille) / 2, gene, 0.04)
    sc.objSeg(id, t0, (t, _m, out) => {
      const k = smooth(clamp((t - t0 - D1 * 0.1) / (D1 * 0.9)))
      courbe(dep.pos, viaO, at.pos, k, out.pos)
      out.quat.copy(dep.quat).slerp(at.quat, k)
    })
    sc.objSeg(id, t1, (_t, _m, out) => copie(at, out))
    const tenir = tenirFn(a, tn)!
    pencher(c, pl, E, bas, tmp)
    const soi = autourDe(c, tmp, rayonMain(c) + 0.02)
    const vias = cibles.map((k) => passage(k.point, mainAuRepos(c, tmp, k.cote, new Vector3()), rayonMain(c) + 0.03, gene, 0.05, soi))
    const mains: MainsFn = (t, p, m) => {
      if (t < t1) return tenir(t, p, m)
      const u = t < t2 ? 0 : smooth(clamp((t - t2) / (D3 * 0.75)))
      cibles.forEach((k, i) => {
        mainAuRepos(c, p, k.cote, _b)
        courbe(k.point, vias[i], _b, u, _c)
        const ferme = t < t2 ? lerp(k.ferme, 0.1, smooth((t - t1) / D2)) : lerp(0.1, 0.3, u)
        mainSur(p, k.cote, _c, 1 - smooth(clamp((u - 0.7) / 0.3)), ferme, k.paume, 1 - smooth(clamp(u / 0.6)), k.doigts)
        if (u < 0.2) m.prises.push({ acteur: a.id, main: k.cote, objet: id, point: k.point.clone(), tenu: t < t2 })
      })
    }
    regarde(a, t0 - 0.2, (_t, _m, _p, out) => void out.copy(at.pos), 0.8, 1)
    T = geste(a, t3 - t0, corpsF, mains, deboutFn(c, pl), null, `${c.id} pose ${id} sur ${sur}`)
    regarde(a, T, devant, 0.2, 0.6)
    a.tient = null
    o.porteur = null
    o.sur = sur
    o.pos.copy(at.pos)
    o.yaw = Math.atan2(2 * (at.quat.w * at.quat.y), 1 - 2 * at.quat.y * at.quat.y)
  }

  /** Les endroits libres d'une surface (ou du sol devant soi), l'objet gardant le sens où on le porte. */
  function placesLibres(id: string, sur: string, porteQ: Quaternion, monde_corps: Corps): { at: Pose3; x: number; z: number }[] {
    const o = monde.objet(id)
    const out: { at: Pose3; x: number; z: number }[] = []
    if (sur === 'sol') throw new Refus('Poser au sol n\'est pas encore une action du banc.')
    const m = monde.meuble(sur)
    const d = m.appuis.dessus
    if (!d) throw new Refus(`On ne peut rien poser sur « ${sur} ».`)
    // L'objet se pose droit sur le meuble, dans le sens le plus proche de celui où on le porte.
    const yawP = Math.atan2(2 * (porteQ.w * porteQ.y + porteQ.x * porteQ.z), 1 - 2 * (porteQ.y * porteQ.y + porteQ.x * porteQ.x))
    const quart = Math.round((yawP - m.tourne) / (Math.PI / 2))
    const yaw = m.tourne + (quart * Math.PI) / 2
    const [w, h, dp] = quart % 2 === 0 ? o.def.taille : [o.def.taille[2], o.def.taille[1], o.def.taille[0]]
    const pris = [...monde.objets.values()].filter((x) => x.sur === sur && x.def.id !== id).map((x) => {
      const cs = Math.cos(m.tourne)
      const sn = Math.sin(m.tourne)
      const lx = (x.pos.x - m.en[0]) * cs - (x.pos.z - m.en[1]) * sn
      const lz = (x.pos.x - m.en[0]) * sn + (x.pos.z - m.en[1]) * cs
      // L'emprise de l'autre objet, tel qu'il est tourné sur le meuble.
      const quartX = Math.round((x.yaw - m.tourne) / (Math.PI / 2))
      const [gw, gd] = quartX % 2 === 0 ? [x.def.taille[0], x.def.taille[2]] : [x.def.taille[2], x.def.taille[0]]
      return { lx, lz, gw, gd }
    })
    // Entre deux objets, on laisse la place d'une main : il faudra bien les reprendre.
    const entre = rayonMain(monde_corps) + 0.005
    const mx = d.largeur / 2 - w / 2 - 0.02
    const mz = d.profondeur / 2 - dp / 2 - 0.02
    for (let x = -mx; x <= mx + 1e-6; x += 0.025) {
      for (let z = -mz; z <= mz + 1e-6; z += 0.025) {
        if (pris.some((p) => Math.abs(p.lx - x) < (p.gw + w) / 2 + entre && Math.abs(p.lz - z) < (p.gd + dp) / 2 + entre)) continue
        out.push({ at: { pos: monde.point(m, x, d.hauteur + h / 2, z), quat: yawQuat(yaw) }, x, z })
      }
    }
    return out
  }

  // ─── Tendre, saisir, lâcher ──────────────────────────────────────────────────
  /** Ce qui est tendu, en attendant qu'on le saisisse. */
  const offres = new Map<string, { a: Acteur; b: Acteur; at: Pose3; E: number; pl: Place }>()

  function tendre(a: Acteur, id: string, vers: string): void {
    const c = a.corps
    const tn = a.tient
    if (!tn || tn.objet !== id) throw new Refus(`${c.id} ne tient pas « ${id} ».`)
    const b = sc.acteur(vers)
    if (a.siege) seLever(a)
    const o = monde.objet(id)
    // Assez près et de face ? Sinon on va se placer.
    const voulu = ecart(a, b)
    const d = Math.hypot(a.place.x - b.place.x, a.place.z - b.place.z)
    const face = Math.abs(turn(a.place.yaw, Math.atan2(b.place.x - a.place.x, b.place.z - a.place.z)))
    if (Math.abs(d - voulu) > 0.04 || face > 0.05) marcher(a, faceA(a, b))
    const pl = { ...a.place }
    const h = hauteurEchange(c, b.corps)
    // L'objet tendu : la main du donneur à la hauteur de l'échange, devant lui.
    const s = cote(tn.prises[0].cote)
    const q = yawQuat(pl.yaw)
    if (o.def.prise === 'pince') q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2))
    const z = avance(c, h)
    // Une main seule tend l'objet devant sa propre épaule : le bras ne passe pas en travers du corps.
    const lat = tn.prises.length === 1 ? s * c.shape.shoulderX * 0.7 : 0
    const main = new Vector3(pl.x + Math.cos(pl.yaw) * lat + Math.sin(pl.yaw) * z, h, pl.z - Math.sin(pl.yaw) * lat + Math.cos(pl.yaw) * z)
    const at = P3()
    if (tn.prises.length === 1) at.pos.copy(main).sub(_a.copy(tn.prises[0].local).applyQuaternion(q))
    else at.pos.copy(main)
    at.quat.copy(q).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), (-tn.tour * Math.PI) / 2))
    const E = Math.max(0.05, effort(c, pl, ciblesDe(at, tn), 0.2, tmp, `la main de ${b.corps.id}`))
    const D = 0.95
    const t0 = T
    const porte: ObjFn = (_t, m, out) => void ancre(c, o.def, tn.role, tn.tour, m.poses[a.id], out, tn.prises)
    const tmpO = P3()
    sc.objSeg(id, t0, (t, m, out) => {
      const k = smooth(clamp((t - t0 - D * 0.2) / (D * 0.8)))
      porte(t, m, tmpO)
      out.pos.copy(tmpO.pos).lerp(at.pos, k)
      out.quat.copy(tmpO.quat).slerp(at.quat, k)
    })
    const tenir = tenirFn(a, tn)!
    const tendu: CorpsFn = (_t, out) => void pencher(c, pl, E, 0.2, out)
    regarde(a, t0 - 0.3, versActeur(b), 0.85, 1)
    regarde(b, t0 + 0.2, versObjet(id), 0.8, 1)
    T = geste(a, D, (t, out) => void pencher(c, pl, E * smooth(clamp((t - t0) / (D * 0.75))), 0.2, out), tenir, tendu, tenir, `${c.id} tend ${id} à ${b.corps.id}`)
    offres.set(id, { a, b, at, E, pl })
  }

  function saisir(b: Acteur, id: string): void {
    const of = offres.get(id)
    if (!of || of.b !== b) throw new Refus(`Personne ne tend « ${id} » à ${b.corps.id}.`)
    const c = b.corps
    if (b.tient) throw new Refus(`${c.id} a déjà les mains prises.`)
    if (b.siege) seLever(b)
    const o = monde.objet(id)
    // Se tourner vers celui qui donne.
    const yaw = Math.atan2(of.a.place.x - b.place.x, of.a.place.z - b.place.z)
    if (Math.abs(turn(b.place.yaw, yaw)) > 0.12) tourner(b, yaw)
    const pl = { ...b.place }
    // Le receveur prend l'objet tel qu'il est tendu : même sens pour une pince, face à face sinon.
    const tour = o.def.prise === 'pince' ? of.a.tient!.tour : (of.a.tient!.tour + 2) % 4
    // De la main qui se trouve du côté de l'objet.
    const lat = (of.at.pos.x - pl.x) * Math.cos(pl.yaw) - (of.at.pos.z - pl.z) * Math.sin(pl.yaw)
    const main: Cote = Math.abs(lat) < 0.02 ? c.main : lat > 0 ? 'L' : 'R'
    const tn: Tenue = { objet: id, role: 'receveur', tour, prises: prisesDe(o.def, 'receveur', c, tour, main) }
    const cibles = ciblesDe(of.at, tn)
    const E = Math.max(0.05, effort(c, pl, cibles, 0.2, tmp, `« ${id} » que tend ${of.a.corps.id}`))
    pencher(c, pl, E, 0.2, tmp)
    const soi = autourDe(c, tmp, rayonMain(c) + 0.02)
    const vias = cibles.map((k) => passage(mainAuRepos(c, tmp, k.cote, new Vector3()), k.point, rayonMain(c), boites, 0.02, soi))
    const D1 = 0.9
    const D2 = 0.3
    const t0 = T
    const t1 = t0 + D1
    const corpsF: CorpsFn = (t, out) => void pencher(c, pl, E * smooth(clamp((t - t0) / (D1 * 0.75))), 0.2, out)
    const tenir = tenirFn(b, tn)!
    const mains: MainsFn = (t, p, m) => {
      const u = smooth(clamp((t - t0 - D1 * 0.22) / (D1 * 0.78)))
      cibles.forEach((k, i) => {
        mainAuRepos(c, p, k.cote, _b)
        courbe(_b, vias[i], k.point, u, _c)
        const ferme = t < t1 ? lerp(0.3, 0.08, u) : lerp(0.08, k.ferme, smooth((t - t1) / D2))
        mainSur(p, k.cote, _c, smooth(clamp(u / 0.3)), ferme, k.paume, smooth(clamp(u / 0.6)), k.doigts)
        if (u > 0.8) m.prises.push({ acteur: b.id, main: k.cote, objet: id, point: k.point.clone(), tenu: t >= t1 })
      })
    }
    regarde(b, t0 - 0.1, versObjet(id), 0.8, 1)
    T = geste(b, D1 + D2, corpsF, mains, (_t, out) => void pencher(c, pl, E, 0.2, out), tenir, `${c.id} saisit ${id}`)
    b.tient = tn
    saisies.set(id, { b, tn, E, pl })
  }
  const saisies = new Map<string, { b: Acteur; tn: Tenue; E: number; pl: Place }>()

  function lacher(a: Acteur, id: string): void {
    const of = offres.get(id)
    const sa = saisies.get(id)
    if (!of || of.a !== a || !a.tient) throw new Refus(`${a.corps.id} ne tend pas « ${id} ».`)
    if (!sa) throw new Refus(`Personne n'a saisi « ${id} » : le lâcher le ferait tomber.`)
    const c = a.corps
    const b = sa.b
    const o = monde.objet(id)
    const tnA = a.tient
    const D1 = 0.3
    const D2 = 0.9
    const t0 = T
    const t1 = t0 + D1
    const cibles = ciblesDe(of.at, tnA)
    pencher(c, of.pl, of.E, 0.2, tmp)
    const soi = autourDe(c, tmp, rayonMain(c) + 0.02)
    const vias = cibles.map((k) => passage(k.point, mainAuRepos(c, tmp, k.cote, new Vector3()), rayonMain(c), boites, 0.02, soi))
    // Celui qui donne ouvre la main, puis la retire et se redresse.
    const corpsA: CorpsFn = (t, out) => void pencher(c, of.pl, of.E * (1 - smooth(clamp((t - t1 - D2 * 0.3) / (D2 * 0.7)))), 0.2, out)
    const mainsA: MainsFn = (t, p, m) => {
      const u = t < t1 ? 0 : smooth(clamp((t - t1) / (D2 * 0.75)))
      cibles.forEach((k, i) => {
        mainAuRepos(c, p, k.cote, _b)
        courbe(k.point, vias[i], _b, u, _c)
        const ferme = t < t1 ? lerp(k.ferme, 0.1, smooth((t - t0) / D1)) : lerp(0.1, 0.3, u)
        mainSur(p, k.cote, _c, 1 - smooth(clamp((u - 0.7) / 0.3)), ferme, k.paume, 1 - smooth(clamp(u / 0.6)), k.doigts)
        if (u < 0.2) m.prises.push({ acteur: a.id, main: k.cote, objet: id, point: k.point.clone(), tenu: t < t1 })
      })
    }
    geste(a, D1 + D2, corpsA, mainsA, deboutFn(c, of.pl), null, `${c.id} lâche ${id}`)
    // Celui qui reçoit ramène l'objet à lui.
    const cb = b.corps
    const tenirB = tenirFn(b, sa.tn)!
    const corpsB: CorpsFn = (t, out) => void pencher(cb, sa.pl, sa.E * (1 - smooth(clamp((t - t1 - D2 * 0.3) / (D2 * 0.7)))), 0.2, out)
    geste(b, D1 + D2, corpsB, tenirB, deboutFn(cb, sa.pl), tenirB)
    const porteB: ObjFn = (_t, m, out) => void ancre(cb, o.def, 'receveur', sa.tn.tour, m.poses[b.id], out, sa.tn.prises)
    const tmpO = P3()
    sc.objSeg(id, t1, (t, m, out) => {
      const k = smooth(clamp((t - t1) / (D2 * 0.75)))
      porteB(t, m, tmpO)
      out.pos.copy(of.at.pos).lerp(tmpO.pos, k)
      out.quat.copy(of.at.quat).slerp(tmpO.quat, k)
    })
    sc.objSeg(id, t1 + D2, porteB)
    T = t0 + D1 + D2
    regarde(a, t1, versActeur(b), 0.7, 1)
    regarde(b, t1 + D2 - 0.2, versObjet(id), 0.9, 1)
    regarde(b, t1 + D2 + 0.9, versActeur(a), 0.7, 1)
    a.tient = null
    o.porteur = b.id
    offres.delete(id)
    saisies.delete(id)
  }

  // ─── La scène, action après action ──────────────────────────────────────────
  for (const [i, act] of def.actions.entries()) {
    const a = sc.acteur(act.qui)
    const nom = a.corps.id
    try {
      if (act.fait === 'aller') marcher(a, destination(a, act.vers!), `${nom} va vers ${sc.acteurs.find((x) => x.id === act.vers)?.corps.id ?? act.vers}`)
      else if (act.fait === 's-asseoir') sAsseoir(a, act.sur!)
      else if (act.fait === 'se-lever') seLever(a)
      else if (act.fait === 'ramasser' || act.fait === 'prendre') prendre(a, act.objet!)
      else if (act.fait === 'poser') poser(a, act.objet!, act.sur!)
      else if (act.fait === 'tendre') tendre(a, act.objet!, act.a!)
      else if (act.fait === 'saisir') saisir(a, act.objet!)
      else if (act.fait === 'lacher') lacher(a, act.objet!)
      else if (act.fait === 'attendre') T += act.duree ?? 1
      else throw new Refus(`L'action « ${act.fait} » n'existe pas.`)
    } catch (err) {
      if (err instanceof Refus) throw new Refus(`Action ${i + 1} (${act.qui} : ${act.fait}) refusée. ${err.message}`)
      throw err
    }
    T += 0.25
  }
  sc.duree = T + 1.6
  return sc
}
