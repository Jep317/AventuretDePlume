// Piste « pantin 2D » : de la scène écrite en intentions aux poses du pantin.
//
// La scène, le banc (meubles, objets, lieux) et la recherche de chemin sont ceux des autres
// pistes. Ce qui est propre au pantin, c'est la façon de se placer : il est toujours vu de face,
// ne se tourne jamais, et ses gestes se jouent dans le plan de l'image. Il prend donc les choses
// sur ses côtés (en se penchant de côté s'il le faut), s'assoit face à nous et donne un objet à
// quelqu'un qui se tient à côté de lui. Aucune de ces places n'est écrite : elles sont cherchées
// à partir de ce que déclarent le corps, les meubles et les objets.
import { chemin, type Rond } from '../actions/chemin'
import { Monde, Refus, type BancDef, type EtatObjet, type MeubleDef } from '../actions/monde'
import type { Action, Evenement, SceneDef } from '../actions/plan'
import { AUTRE, K, SIGNE, type Cote, type Pantin } from './corps2d'
import { clamp, copie, debout, duCorps, epauleMonde, figure, lerp, mixV, reposMain, smooth, v3, type Figure, type P2, type PoseP, type V3 } from './pantin'

/** Un volume de meuble, rangé le long des axes de la pièce. */
export interface Boite2 { id: string; meuble: string; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; rond: boolean }

export interface ObjP {
  /** Le milieu de l'objet, dans la pièce. */
  pos: V3
  /** 0 : à plat (on voit son dessus) ; 1 : dressé face à nous. */
  dresse: number
  /** Largeur dessinée, de -1 à 1 : l'objet tourne comme une porte autour de la main qui le tient. */
  large: number
  porteur: string | null
  main: Cote | null
  sur: string | null
  /** Vrai si l'objet se dessine devant la main qui le tient. */
  devantMain: boolean
}

/** Une main et un objet : `tenu` quand elle le porte, `touche` quand elle est posée dessus, sinon elle arrive ou repart. */
export interface Prise2 { acteur: string; main: Cote; objet: string; point: V3; tenu: boolean; touche: boolean; devant: boolean }

export interface Moment2 {
  t: number
  poses: Record<string, PoseP>
  figures: Record<string, Figure>
  objets: Record<string, ObjP>
  prises: Prise2[]
  assis: Record<string, string | null>
}

interface Piste { t0: number; t1: number; de: P2; vers: P2 }
interface Tenue { objet: string; main: Cote; off: V3; devant: boolean; pistes: Piste[]; prise: PriseSeg }
interface PriseSeg { t0: number; t1: number; acteur: string; main: Cote; objet: string; point: (m: Moment2) => V3; tenu: boolean; touche: boolean; devant: boolean }
interface Seg { t0: number; t1: number; f: (k: number) => PoseP; fin: PoseP; assis: string | null; assisApres: string | null }
interface Regard { t: number; f: (m: Moment2) => V3 | null }
interface Offre { objet: string; dir: number; centre: V3; paumeB: V3; mainB: Cote }
interface Siege { meuble: string; devant: P2; h: number }

export interface Acteur2 {
  id: string
  P: Pantin
  pose: PoseP
  segs: Seg[]
  regards: Regard[]
  tient: Tenue | null
  siege: Siege | null
  offre: Offre | null
}

interface Lieu { x: number; z: number; main: Cote; roule: number; cout: number }
interface Passage { voie: (k: number) => V3; coude: (k: number) => number; sur: (k: number) => string | null }

const NOMS: Record<string, string> = { chaise: 'la chaise', tabouret: 'le tabouret', banc: 'le banc', table: 'la table', coffre: 'le coffre', lettre: 'la lettre', colis: 'le colis', pomme: 'la pomme' }
const nom = (id: string) => NOMS[id] ?? id
const GLISSE = 0.45
const dist3 = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

/** Les volumes des meubles, rangés le long des axes. */
export function boitesDe(monde: Monde): Boite2[] {
  const out: Boite2[] = []
  for (const m of monde.def.meubles) {
    const c = Math.abs(Math.cos(m.tourne))
    const s = Math.abs(Math.sin(m.tourne))
    m.volumes.forEach((v, i) => {
      const hx = v.boite ? v.boite[0] / 2 : v.cylindre![0]
      const hy = v.boite ? v.boite[1] / 2 : v.cylindre![1] / 2
      const hz = v.boite ? v.boite[2] / 2 : v.cylindre![0]
      const p = monde.point(m, v.centre[0], v.centre[1], v.centre[2])
      const ex = c * hx + s * hz
      const ez = s * hx + c * hz
      out.push({ id: `${m.id}.${i}`, meuble: m.id, x0: p.x - ex, x1: p.x + ex, y0: p.y - hy, y1: p.y + hy, z0: p.z - ez, z1: p.z + ez, rond: !v.boite })
    })
  }
  return out
}

/** Une ligne brisée arrondie, parcourue de 0 à 1. */
function lisse(points: V3[]): (k: number) => V3 {
  let p = points.filter((q, i) => i === 0 || dist3(q, points[i - 1]) > 1e-4)
  for (let it = 0; it < 3 && p.length > 2; it++) {
    const q = [p[0]]
    for (let i = 0; i < p.length - 1; i++) q.push(mixV(p[i], p[i + 1], 0.25), mixV(p[i], p[i + 1], 0.75))
    q.push(p[p.length - 1])
    p = q
  }
  const cum = [0]
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + dist3(p[i], p[i - 1]))
  const total = cum[cum.length - 1]
  return (k) => {
    if (total < 1e-6) return { ...p[0] }
    const s = clamp(k, 0, 1) * total
    let i = 1
    while (i < p.length - 1 && cum[i] < s) i++
    return mixV(p[i - 1], p[i], (s - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]))
  }
}

export class Scene2 {
  duree = 0
  readonly evenements: Evenement[] = []
  readonly acteurs: Acteur2[] = []
  readonly boites: Boite2[]
  readonly objSegs = new Map<string, { t0: number; f: (t: number, m: Moment2, o: ObjP) => void }[]>()
  readonly prises: PriseSeg[] = []

  constructor(readonly monde: Monde) {
    this.boites = boitesDe(monde)
  }

  acteur(id: string): Acteur2 {
    const a = this.acteurs.find((x) => x.id === id)
    if (!a) throw new Refus(`La scène ne contient pas de personnage « ${id} ».`)
    return a
  }

  /** La scène à l'instant t. */
  at(t: number): Moment2 {
    const m: Moment2 = { t, poses: {}, figures: {}, objets: {}, prises: [], assis: {} }
    for (const a of this.acteurs) {
      let s = a.segs[0]
      for (const x of a.segs) if (x.t0 <= t) s = x
      const fini = t >= s.t1
      const p = fini ? copie(s.fin) : s.f((t - s.t0) / (s.t1 - s.t0))
      // Un peu de vie : le corps respire, les yeux clignent.
      const ph = a.id.length * 1.7 + a.P.u * 900
      p.ecrase *= 1 + 0.006 * Math.sin(t * 1.9 + ph)
      p.clin = (t + ph) % 3.9 < 0.13 ? 1 : 0
      m.poses[a.id] = p
      m.figures[a.id] = figure(a.P, p)
      m.assis[a.id] = fini ? s.assisApres : s.assis
    }
    for (const [id, list] of this.objSegs) {
      let s = list[0]
      for (const x of list) if (x.t0 <= t) s = x
      const o: ObjP = { pos: v3(0, 0, 0), dresse: 0, large: 1, porteur: null, main: null, sur: null, devantMain: false }
      s.f(t, m, o)
      m.objets[id] = o
    }
    for (const a of this.acteurs) {
      m.poses[a.id].regard = this.regard(a, t, m)
    }
    for (const k of this.prises) if (k.t0 <= t && t < k.t1) m.prises.push({ acteur: k.acteur, main: k.main, objet: k.objet, point: k.point(m), tenu: k.tenu, touche: k.touche, devant: k.devant })
    return m
  }

  /** Les yeux glissent d'une chose à l'autre en une demi-seconde. */
  private regard(a: Acteur2, t: number, m: Moment2): P2 {
    const vers = (r: Regard): P2 => {
      const c = r.f(m)
      if (!c) return [0, 0]
      const p = m.poses[a.id]
      const [ex, ey] = duCorps(p, 0, a.P.yeux.y)
      return [clamp((c.x - ex) / 0.7, -1, 1), clamp((c.y - K * (c.z - p.z) - ey) / 0.7, -1, 1)]
    }
    let i = -1
    for (let k = 0; k < a.regards.length; k++) if (a.regards[k].t <= t) i = k
    if (i < 0) return [0, 0]
    let j = i
    while (j > 0 && t - a.regards[j].t < GLISSE) j--
    let cur = vers(a.regards[j])
    if (j === 0) {
      const k0 = smooth((t - a.regards[0].t) / GLISSE)
      cur = [cur[0] * k0, cur[1] * k0]
    }
    for (let n = j + 1; n <= i; n++) {
      const k = smooth((t - a.regards[n].t) / GLISSE)
      const v = vers(a.regards[n])
      cur = [lerp(cur[0], v[0], k), lerp(cur[1], v[1], k)]
    }
    return cur
  }
}

/** Fabrique le déroulé d'une scène pour des pantins. Lève un `Refus` si une action est impossible. */
export function planifier2(banc: BancDef, def: SceneDef, troupe: Record<string, Pantin>): Scene2 {
  const monde = new Monde(banc)
  const sc = new Scene2(monde)
  const piece = banc.piece
  let T = 0.6

  for (const [id, qui] of Object.entries(def.acteurs)) {
    const P = troupe[qui]
    if (!P) throw new Refus(`Le personnage « ${qui} » n'a pas déclaré son corps de pantin.`)
    const lieu = banc.lieux[def.places[id]]
    if (!lieu) throw new Refus(`Le lieu « ${def.places[id]} » n'existe pas.`)
    const pose = debout(P, lieu.en[0], lieu.en[1])
    sc.acteurs.push({ id, P, pose, segs: [{ t0: 0, t1: 0, f: () => copie(pose), fin: copie(pose), assis: null, assisApres: null }], regards: [], tient: null, siege: null, offre: null })
  }
  const objSeg = (id: string, t0: number, f: (t: number, m: Moment2, o: ObjP) => void) => {
    if (!sc.objSegs.has(id)) sc.objSegs.set(id, [])
    sc.objSegs.get(id)!.push({ t0, f })
  }
  const fixe = (o: EtatObjet, large = 1) => {
    const pos = v3(o.pos.x, o.pos.y, o.pos.z)
    const sur = o.sur === 'sol' ? null : o.sur
    return (_t: number, _m: Moment2, out: ObjP) => {
      out.pos = { ...pos }
      out.dresse = 0
      out.large = large
      out.sur = sur
    }
  }
  for (const [id, o] of monde.objets) objSeg(id, 0, fixe(o))

  // ─── Petits outils ─────────────────────────────────────────────────────────
  const cle = (c: Cote) => (c === 'L' ? 'mainL' : 'mainR') as 'mainL' | 'mainR'
  const fer = (c: Cote) => (c === 'L' ? 'fermeL' : 'fermeR') as 'fermeL' | 'fermeR'
  const pie = (c: Cote) => (c === 'L' ? 'piedL' : 'piedR') as 'piedL' | 'piedR'
  const cou = (c: Cote) => (c === 'L' ? 'coudeL' : 'coudeR') as 'coudeL' | 'coudeR'
  const sur_ = (c: Cote) => (c === 'L' ? 'surL' : 'surR') as 'surL' | 'surR'
  const L = (P: Pantin) => P.bras[0] + P.bras[1]
  /** La pose courante, bras libres. */
  const socle = (a: Acteur2): PoseP => ({ ...copie(a.pose), mainL: null, mainR: null, fermeL: 0, fermeR: 0, coudeL: 0, coudeR: 0, surL: null, surR: null, roule: 0, pivot: 0, ecrase: 1 })
  const etat = (tn: Tenue, t: number): P2 => {
    let s: Piste | null = null
    for (const p of tn.pistes) if (p.t0 <= t) s = p
    if (!s) return [1, 0]
    const k = smooth((t - s.t0) / Math.max(1e-6, s.t1 - s.t0))
    return [lerp(s.de[0], s.vers[0], k), lerp(s.de[1], s.vers[1], k)]
  }
  /** Où se tient la main qui porte, par rapport au corps. */
  function porteCible(P: Pantin, pose: PoseP, tn: Tenue): V3 {
    const sg = SIGNE[tn.main]
    const pince = monde.objet(tn.objet).def.prise === 'pince'
    const [x, y] = duCorps(pose, sg * (pince ? 0.95 : 0.72) * P.epaule.x, (pince ? 0.58 : 0.6) * P.corps.cy)
    return v3(x, y, pose.z + 0.03)
  }
  function jouer(a: Acteur2, duree: number, f: (k: number) => PoseP, texte?: string): void {
    const tn = a.tient
    const P = a.P
    const g = (k: number) => {
      const p = f(clamp(k, 0, 1))
      if (tn && !p[cle(tn.main)]) {
        p[cle(tn.main)] = porteCible(P, p, tn)
        p[fer(tn.main)] = 1
      }
      return p
    }
    const assis = a.siege ? a.siege.meuble : null
    const fin = g(1)
    a.segs.push({ t0: T, t1: T + duree, f: g, fin, assis, assisApres: assis })
    if (texte) sc.evenements.push({ t0: T, t1: T + duree, texte })
    a.pose = copie(fin)
    T += duree
  }
  const regarde = (a: Acteur2, f: Regard['f'], t = T) => void a.regards.push({ t, f })
  const versObjet = (id: string): Regard['f'] => (m) => m.objets[id].pos
  const versActeur = (b: Acteur2): Regard['f'] => (m) => {
    const p = m.poses[b.id]
    const [x, y] = duCorps(p, 0, b.P.yeux.y)
    return v3(x, y, p.z)
  }

  // ─── La place au sol ───────────────────────────────────────────────────────
  /** Le rectangle que le pantin occupe au sol est-il libre ? */
  function solLibre(a: Acteur2, x: number, z: number, marge = 0.03): boolean {
    const hx = a.P.demi.x + marge
    const hz = a.P.demi.z + marge
    if (x - hx < piece.x0 || x + hx > piece.x1 || z - hz < piece.z0 || z + hz > piece.z1) return false
    for (const b of sc.boites) if (b.y0 < 0.9 * a.P.corps.cy * 2 && x + hx > b.x0 && x - hx < b.x1 && z + hz > b.z0 && z - hz < b.z1) return false
    for (const o of sc.acteurs) {
      if (o === a) continue
      if (Math.abs(o.pose.x - x) < hx + o.P.demi.x && Math.abs(o.pose.z - z) < hz + o.P.demi.z) return false
    }
    return true
  }
  /** Le corps penché touche-t-il un meuble qui se trouve à sa profondeur ? */
  function corpsLibre(a: Acteur2, pose: PoseP): boolean {
    const P = a.P
    for (let i = 0; i < 20; i++) {
      const an = (i / 20) * Math.PI * 2
      const [X, Y] = duCorps(pose, Math.cos(an) * (P.corps.rx + 0.02), P.corps.cy + Math.sin(an) * (P.corps.ry + 0.02))
      if (X < piece.x0 || X > piece.x1) return false
      for (const b of sc.boites) {
        if (pose.z + P.demi.z < b.z0 || pose.z - P.demi.z > b.z1) continue
        if (X > b.x0 && X < b.x1 && Y > b.y0 && Y < b.y1) return false
      }
    }
    return true
  }
  /** Un point de l'image tombe-t-il sur le corps (élargi de `marge`) ? */
  function surCorps(P: Pantin, pose: PoseP, X: number, Y: number, marge: number): boolean {
    const c = Math.cos(pose.roule)
    const s = Math.sin(pose.roule)
    const dx = X - pose.x - pose.pivot
    const dy = Y - pose.leve
    const bx = dx * c - dy * s + pose.pivot
    const by = (dx * s + dy * c) / pose.ecrase
    return (bx / (P.corps.rx + marge)) ** 2 + ((by - P.corps.cy) / (P.corps.ry + marge)) ** 2 < 1
  }
  /** Le corps penché de `r` autour du pied du côté où il penche ; l'autre pied suit le corps. */
  function penche(P: Pantin, base: PoseP, r: number, pivot: number): PoseP {
    const p = copie(base)
    p.roule = r
    p.pivot = pivot
    if (Math.abs(r) > 1e-4) {
      const leve: Cote = pivot > 0 ? 'L' : 'R'
      const [x, y] = duCorps(p, SIGNE[leve] * P.hanche.x, 0)
      p[pie(leve)] = v3(x, Math.max(0, y) + base[pie(leve)].y, base.z)
    }
    return p
  }

  /** D'ici, peut-on atteindre ce point avec cette main, et en se penchant de combien ? */
  function evaluer(a: Acteur2, x: number, z: number, cible: V3, cote: Cote, taille: number, meuble: string | null): { roule: number; cout: number } | null {
    const P = a.P
    const dir = Math.sign(cible.x - x) || SIGNE[cote]
    const base = debout(P, x, z)
    // On triche sur la profondeur seulement là où cela ne se voit pas : derrière le meuble qui
    // porte l'objet, les pieds sont cachés. Partout ailleurs le corps se tient à la profondeur de
    // ce qu'il touche, sinon la main semblerait saisir une chose posée plus loin que lui.
    const dz = cible.z - z
    if (Math.abs(dz) > 0.06 && !(meuble && derriere(a, x, z, meuble) && dz < 1.3 * L(P))) return null
    for (let r = 0; r <= 0.701; r += 0.05) {
      const pose = penche(P, base, dir * r, dir * P.hanche.x)
      // C'est dans l'image que le bras doit atteindre sa cible ; en profondeur, il suffit que
      // l'écart reste celui d'un bras qui s'avance.
      const e = epauleMonde(P, pose, cote)
      const d = Math.hypot(cible.x - e.x, cible.y - e.y - K * (cible.z - z))
      if (d > 0.92 * L(P) || d < 0.32 * L(P)) continue
      if (r > 0 && !corpsLibre(a, pose)) return null
      // L'objet doit rester visible : pas derrière le corps, pas devant les yeux.
      const X = cible.x
      const Y = cible.y - K * (cible.z - z)
      if (z > cible.z + 0.03) {
        if (surCorps(P, pose, X, Y, taille + 0.03)) return null
      } else if (surCorps(P, pose, X, Y, taille) && Y > pose.leve + (P.yeux.y - P.yeux.r - 0.04) * Math.cos(pose.roule)) return null
      let cout = 1.2 * r + 0.35 * Math.abs(z - cible.z) + (SIGNE[cote] === dir ? 0 : 0.2) + 0.05 * (d / L(P))
      // À côté d'un meuble qui arrive à l'épaule, le coude n'a pas la place de passer : mieux vaut se tenir derrière.
      if (meuble && aCote(a, z, meuble)) cout += 0.6
      // Derrière un meuble, la main dont l'épaule dépasse du meuble arrive sans détour.
      if (meuble && derriere(a, x, z, meuble) && !coteLibre(P, x, cote, meuble)) cout += 0.5
      // Le bras ne doit pas passer, dans l'image, par-dessus une autre chose posée sur le meuble.
      if (meuble) {
        const ax = e.x
        const ay = e.y - K * z
        const bx = cible.x
        const by = cible.y - K * cible.z
        for (const [, q] of monde.objets) {
          if (q.sur !== meuble || Math.hypot(q.pos.x - cible.x, q.pos.z - cible.z) < 0.03) continue
          const qx = q.pos.x
          const qy = q.pos.y - K * q.pos.z
          const u = clamp(((qx - ax) * (bx - ax) + (qy - ay) * (by - ay)) / Math.max(1e-9, (bx - ax) ** 2 + (by - ay) ** 2), 0, 1)
          const pres = Math.hypot(qx - ax - (bx - ax) * u, qy - ay - (by - ay) * u)
          const large = Math.max(q.def.taille[0], q.def.taille[1] + q.def.taille[2] * K) / 2 + P.main
          if (pres < large) cout += 0.8 * (1 - pres / large) + 0.2
        }
      }
      return { roule: dir * r, cout }
    }
    return null
  }

  /** Se tient-on à côté d'un meuble (à sa profondeur) dont le dessus arrive près de l'épaule ? */
  function aCote(a: Acteur2, z: number, meuble: string): boolean {
    const bs = sc.boites.filter((b) => b.meuble === meuble)
    const haut = Math.max(...bs.map((b) => b.y1))
    if (haut < a.P.epaule.y - 0.3) return false
    return z + a.P.demi.z > Math.min(...bs.map((b) => b.z0)) && z - a.P.demi.z < Math.max(...bs.map((b) => b.z1))
  }

  /** Se tient-on derrière un meuble, les pieds cachés par lui ? */
  function derriere(a: Acteur2, x: number, z: number, meuble: string): boolean {
    const bs = sc.boites.filter((b) => b.meuble === meuble)
    const l = a.P.hanche.x + a.P.pied.rx
    return z + a.P.demi.z <= Math.min(...bs.map((b) => b.z0)) && x - l >= Math.min(...bs.map((b) => b.x0)) && x + l <= Math.max(...bs.map((b) => b.x1))
  }

  /**
   * Derrière un meuble, l'épaule de cette main dépasse-t-elle du meuble ? Alors le bras monte à
   * côté de lui, sans rien recouvrir, et la main vient au-dessus par le bord.
   */
  function coteLibre(P: Pantin, x: number, main: Cote, meuble: string): boolean {
    const bs = sc.boites.filter((b) => b.meuble === meuble)
    const ex = x + SIGNE[main] * P.epaule.x
    return main === 'L' ? ex + 0.04 <= Math.min(...bs.map((b) => b.x0)) : ex - 0.04 >= Math.max(...bs.map((b) => b.x1))
  }

  /** Cherche où se tenir pour atteindre un point (qui peut dépendre du côté d'où l'on vient). */
  function placePour(a: Acteur2, cible: (x: number, c: Cote) => V3, cotes: Cote[], taille: number, quoi: string, meuble: string | null = null): Lieu {
    let best: Lieu | null = null
    const essai = (x: number, z: number, bonus: number) => {
      for (const c of cotes) {
        const e = evaluer(a, x, z, cible(x, c), c, taille, meuble)
        if (!e) continue
        const cout = e.cout + 0.15 * Math.hypot(x - a.pose.x, z - a.pose.z) - bonus + (c === a.P.usuelle ? 0 : 0.02)
        if (!best || cout < best.cout) best = { x, z, main: c, roule: e.roule, cout }
      }
    }
    if (solLibre(a, a.pose.x, a.pose.z, 0)) essai(a.pose.x, a.pose.z, 0.12)
    const c0 = cible(a.pose.x, cotes[0])
    for (let x = c0.x - 1.2; x <= c0.x + 1.2; x += 0.04) {
      for (let z = c0.z - 0.84; z <= c0.z + 0.0401; z += 0.02) {
        if (solLibre(a, x, z)) essai(x, z, 0)
      }
    }
    if (!best) throw new Refus(`${a.P.nom} ne trouve aucune place d'où atteindre ${quoi} sans passer derrière ou devant son corps.`)
    return best
  }

  // ─── Marcher ───────────────────────────────────────────────────────────────
  const etires = new Map<number, Monde>()
  /** Le chemin commun aux pistes, pour un corps large et mince : on resserre la pièce en largeur. */
  function cheminPantin(a: Acteur2, de: P2, vers: P2): P2[] {
    const s = a.P.demi.z / a.P.demi.x
    let me = etires.get(s)
    if (!me) {
      me = new Monde({
        nom: 'resserré', piece: { ...piece, x0: piece.x0 * s, x1: piece.x1 * s }, objets: [], lieux: {},
        meubles: monde.def.meubles.map((m): MeubleDef => ({
          id: m.id, genre: m.genre, en: [0, 0], tourne: 0, appuis: {},
          volumes: sc.boites.filter((b) => b.meuble === m.id).map((b) => ({ boite: [(b.x1 - b.x0) * s, b.y1 - b.y0, b.z1 - b.z0], centre: [((b.x0 + b.x1) / 2) * s, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2] })),
        })),
      })
      etires.set(s, me)
    }
    const autres: Rond[] = sc.acteurs.filter((o) => o !== a).map((o) => ({ x: o.pose.x * s, z: o.pose.z, r: Math.max(o.P.demi.x * s, o.P.demi.z) - 0.04 }))
    // `chemin` ajoute 6 cm de marge de son côté : resserrés, ils en feraient 20 en largeur. On les retire d'avance.
    return chemin(me, a.P.demi.z - 0.045, [de[0] * s, de[1]], [vers[0] * s, vers[1]], autres).map((p): P2 => [p[0] / s, p[1]])
  }

  function marcher(a: Acteur2, vers: P2, texte?: string): void {
    if (a.siege) seLever(a)
    const P = a.P
    const de: P2 = [a.pose.x, a.pose.z]
    const droit = Math.hypot(vers[0] - de[0], vers[1] - de[1])
    if (droit < 0.012) return
    const pts = droit < 0.15 ? [de, vers] : cheminPantin(a, de, vers)
    pts[pts.length - 1] = vers
    const cum = [0]
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    const total = cum[cum.length - 1]
    const n = Math.max(2, Math.ceil(total / P.foulee))
    const duree = n * P.pas
    const pos = (s: number): P2 => {
      let i = 1
      while (i < pts.length - 1 && cum[i] < s) i++
      const k = clamp((s - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1]), 0, 1)
      return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)]
    }
    // On part et l'on s'arrête sur un pas : la vitesse monte, tient, puis redescend.
    const e = Math.min(0.5, 1 / n)
    const av = (k: number) => total * (k < e ? (k * k) / (2 * e * (1 - e)) : k > 1 - e ? 1 - ((1 - k) * (1 - k)) / (2 * e * (1 - e)) : (k - e / 2) / (1 - e))
    const base = socle(a)
    const premier: Cote = Math.abs(vers[0] - de[0]) > 0.02 ? (vers[0] > de[0] ? 'R' : 'L') : 'R'
    const pas: Record<Cote, { k0: number; k1: number; de: V3; vers: V3 }[]> = { L: [], R: [] }
    const depart: Record<Cote, V3> = { L: { ...a.pose.piedL, y: 0 }, R: { ...a.pose.piedR, y: 0 } }
    const dernier: Record<Cote, V3> = { ...depart }
    for (let i = 0; i < n; i++) {
      const c: Cote = i % 2 === 0 ? premier : AUTRE[premier]
      const [px, pz] = i >= n - 2 ? vers : pos(av(Math.min(1, (i + 1.5) / n)))
      const but = v3(px + SIGNE[c] * P.hanche.x, 0, pz)
      pas[c].push({ k0: i / n, k1: (i + 1) / n, de: dernier[c], vers: but })
      dernier[c] = but
    }
    const sens = clamp((vers[0] - de[0]) / 0.6, -1, 1)
    regarde(a, () => null)
    jouer(a, duree, (k) => {
      const [x, z] = pos(av(k))
      const p: PoseP = { ...base, x, z, piedL: base.piedL, piedR: base.piedR }
      const i = Math.min(n - 1, Math.floor(k * n))
      const ph = k * n - i
      const leve: Cote = i % 2 === 0 ? premier : AUTRE[premier]
      // Le corps se dandine vers le pied d'appui et monte un peu à chaque pas.
      p.roule = -SIGNE[leve] * 0.045 * Math.sin(Math.PI * ph)
      p.leve = 0.008 * Math.sin(Math.PI * ph)
      for (const c of ['L', 'R'] as const) {
        let f: V3 = depart[c]
        for (const s of pas[c]) {
          if (k >= s.k1) f = s.vers
          else if (k > s.k0) {
            const u = (k - s.k0) / (s.k1 - s.k0)
            f = mixV(s.de, s.vers, smooth(u))
            f.y = 0.03 * Math.sin(Math.PI * u)
          }
        }
        p[pie(c)] = { ...f }
      }
      p.regard = [sens, 0]
      return p
    }, texte)
    a.pose.x = vers[0]
    a.pose.z = vers[1]
  }

  // ─── S'asseoir, se lever ───────────────────────────────────────────────────
  /** Le dessus du siège, rangé le long des axes, et la place devant lui. */
  function siegeDe(a: Acteur2, id: string): Siege & { x: number; z: number } {
    const m = monde.meuble(id)
    const as = m.appuis.assise
    if (!as) throw new Refus(`On ne peut pas s'asseoir sur ${nom(id)}.`)
    const c = monde.point(m, as.centre[0], 0, as.centre[1])
    const ez = Math.abs(Math.sin(m.tourne)) * as.largeur / 2 + Math.abs(Math.cos(m.tourne)) * as.profondeur / 2
    const z = c.z + ez - 0.08
    // Le pantin s'assoit toujours face à nous : rien du siège ne doit se dresser devant lui.
    for (const b of sc.boites) if (b.meuble === id && b.y1 > as.hauteur + 0.05 && b.z1 > z + 0.02) throw new Refus(`${nom(id)} tourne le dos au regard : le pantin ne peut pas s'y asseoir face à nous.`)
    return { meuble: id, h: as.hauteur, x: c.x, z, devant: [c.x, c.z + ez + a.P.demi.z + 0.06] }
  }
  function saut(a: Acteur2, de: PoseP, vers: PoseP, texte: string, assisFin: number): void {
    const P = a.P
    const base = socle(a)
    const pieds = (p: PoseP, k: number) => {
      // Assis, les pattes reposent devant le corps, un peu écartées.
      p.piedL = v3(p.x - P.hanche.x * (1 + 0.15 * k), p.leve + (P.corps.cy - P.corps.ry) * k, p.z + 0.05 * k)
      p.piedR = v3(p.x + P.hanche.x * (1 + 0.15 * k), p.leve + (P.corps.cy - P.corps.ry) * k, p.z + 0.05 * k)
    }
    const k0 = 1 - assisFin
    sc.evenements.push({ t0: T, t1: T + 1.02, texte })
    jouer(a, 0.22, (k) => {
      const p = { ...base, ...{ x: de.x, z: de.z, leve: de.leve }, ecrase: 1 - 0.07 * smooth(k) }
      pieds(p, k0)
      return p
    })
    jouer(a, 0.5, (k) => {
      const p = { ...base, x: lerp(de.x, vers.x, k), z: lerp(de.z, vers.z, k), leve: lerp(de.leve, vers.leve, k) + 0.17 * 4 * k * (1 - k), ecrase: lerp(0.93, 1.03, Math.sin(Math.PI * k)) }
      pieds(p, lerp(k0, assisFin, smooth(k)))
      return p
    })
    jouer(a, 0.3, (k) => {
      const p = { ...base, x: vers.x, z: vers.z, leve: vers.leve, ecrase: 1 - 0.06 * Math.sin(Math.PI * k) * (1 - k) }
      pieds(p, assisFin)
      return p
    })
  }
  function sAsseoir(a: Acteur2, id: string): void {
    const P = a.P
    const s = siegeDe(a, id)
    marcher(a, s.devant)
    regarde(a, () => null)
    const de = socle(a)
    const vers = { ...de, x: s.x, z: s.z, leve: s.h - (P.corps.cy - P.corps.ry) }
    saut(a, de, vers, `${P.nom} s'assoit sur ${nom(id)}`, 1)
    a.segs[a.segs.length - 1].assisApres = id
    a.siege = s
    T += 0.9
  }
  function seLever(a: Acteur2): void {
    const s = a.siege
    if (!s) return
    const de = socle(a)
    const vers = { ...de, x: s.devant[0], z: s.devant[1], leve: 0 }
    saut(a, de, vers, `${a.P.nom} se lève`, 0)
    a.siege = null
    a.segs[a.segs.length - 1].assis = null
    a.segs[a.segs.length - 1].assisApres = null
  }

  // ─── Prendre et poser ──────────────────────────────────────────────────────
  /** Où va la paume pour tenir cet objet, selon le côté d'où vient la main. */
  function prise(o: EtatObjet, x: number): V3 {
    const [w, h] = o.def.taille
    if (o.def.prise === 'pince') return v3(o.pos.x + (x < o.pos.x ? -1 : 1) * (w / 2 - 0.02), o.pos.y + 0.004, o.pos.z)
    return v3(o.pos.x, o.pos.y - 0.25 * h, o.pos.z)
  }
  const hautDe = (o: EtatObjet) => (o.sur && o.sur !== 'sol' ? monde.meuble(o.sur).appuis.dessus?.hauteur ?? 0 : 0)
  const tenuFn = (a: Acteur2, tn: Tenue) => (t: number, m: Moment2, out: ObjP) => {
    const pm = m.figures[a.id].paumeMonde[tn.main]
    const [large, dresse] = etat(tn, t)
    out.pos = v3(pm.x + tn.off.x * large, pm.y + tn.off.y, pm.z + tn.off.z)
    out.large = large
    out.dresse = dresse
    out.porteur = a.id
    out.main = tn.main
    out.devantMain = tn.devant
  }

  /**
   * Par où passe une main qui va au-dessus d'un meuble (ou en revient), et quand son coude se lève.
   *
   * Derrière le meuble (comme à un comptoir), la main sort d'abord sur le côté, bras presque
   * tendu, plus haut que le dessus du meuble : c'est là, quand rien du bras ne recouvre le
   * meuble, qu'il passe devant lui dans l'ordre du dessin. Puis la main vient se poser par le
   * haut. À côté du meuble, la main monte le long du corps, hors du meuble, puis passe par-dessus
   * coude levé.
   */
  function parDessus(a: Acteur2, base: PoseP, main: Cote, de: V3, vers: V3, meuble: string, bas: number, sauf: string): Passage {
    const P = a.P
    const bs = sc.boites.filter((b) => b.meuble === meuble)
    const x0 = Math.min(...bs.map((b) => b.x0))
    const x1 = Math.max(...bs.map((b) => b.x1))
    const z0 = Math.min(...bs.map((b) => b.z0))
    const z1 = Math.max(...bs.map((b) => b.z1))
    const haut = monde.meuble(meuble).appuis.dessus?.hauteur ?? Math.max(...bs.map((b) => b.y1))
    const libre = haut + P.main + 0.03 + bas
    let y = libre
    for (const [id, q] of monde.objets) {
      if (id === sauf || q.sur !== meuble) continue
      const l = q.def.taille[0] / 2 + P.main + 0.03
      if (q.pos.x + l > Math.min(de.x, vers.x) && q.pos.x - l < Math.max(de.x, vers.x)) y = Math.max(y, haut + q.def.taille[1] + P.main + 0.02 + bas)
    }
    const dessus = v3(vers.x, Math.max(vers.y + 0.085, y), vers.z)
    if (base.z + P.demi.z <= z0 && coteLibre(P, base.x, main, meuble)) {
      // Le bras monte à côté du meuble, hors de son image : c'est là qu'il passe devant lui dans
      // l'ordre du dessin. Puis la main entre au-dessus du plateau par le bord.
      const sg = SIGNE[main]
      const cote = sauf && monde.objets.has(sauf) ? Math.max(P.main, monde.objet(sauf).def.taille[0] / 2) : P.main
      const bord = (main === 'L' ? x0 : x1) + sg * (cote + 0.015)
      const xo = main === 'L' ? Math.min(de.x, bord) : Math.max(de.x, bord)
      // La main entre à la hauteur où elle se posera, à peine relevée : dans l'image elle reste
      // sur le plateau, jamais devant le bord avant du meuble, et passe au-dessus de ce qui s'y trouve.
      let yi = Math.max(vers.y + 0.03 - K * vers.z, haut - K * z1 + P.main + 0.02 + bas)
      for (const [id, q] of monde.objets) {
        if (id === sauf || q.sur !== meuble) continue
        const l = q.def.taille[0] / 2 + P.main - 0.005
        if (q.pos.x + l > Math.min(bord, vers.x) && q.pos.x - l < Math.max(bord, vers.x)) yi = Math.max(yi, haut + q.def.taille[1] - K * (q.pos.z - q.def.taille[2] / 2) + P.main + 0.02 + bas)
      }
      const dehors = v3(xo, Math.min(de.y, yi + K * de.z), de.z)
      const monte = v3(xo, yi + K * de.z, de.z)
      const entre = v3(vers.x + sg * 0.03, yi + K * vers.z, vers.z)
      const avant = lisse([de, dehors])
      const apres = lisse([dehors, monte, entre, vers])
      const la = dist3(de, dehors)
      const f = la < 1e-4 ? 0 : la / (la + dist3(dehors, monte) + dist3(monte, entre) + dist3(entre, vers))
      return { voie: (k) => (k < f ? avant(k / f) : apres((k - f) / (1 - f))), coude: () => 0, sur: (k) => (k >= f ? meuble : null) }
    }
    if (base.z + P.demi.z <= z0) {
      const e = epauleMonde(P, base, main)
      const yc = libre + 0.03
      const croise = v3(e.x + SIGNE[main] * Math.sqrt(Math.max(0.01, (0.95 * L(P)) ** 2 - (yc - e.y) ** 2)), yc, base.z + 0.02)
      const f = dist3(de, croise) / Math.max(1e-6, dist3(de, croise) + dist3(croise, dessus) + dist3(dessus, vers))
      const avant = lisse([de, croise])
      const apres = lisse([croise, dessus, vers])
      const doux = (u: number) => 0.45 * u + 0.55 * smooth(u)
      return { voie: (k) => (k < f ? avant(doux(k / f)) : apres(doux((k - f) / (1 - f)))), coude: () => 0, sur: (k) => (k >= f ? meuble : null) }
    }
    const r = P.main + 0.015
    let x = de.x
    if (de.z > z0 - 0.02 && de.z < z1 + 0.02 && x > x0 - r && x < x1 + r) x = base.x < (x0 + x1) / 2 ? x0 - r : x1 + r
    const pts = [de]
    if (de.y < y - 0.02 || x !== de.x) pts.push(v3(x, Math.max(de.y, y), de.z))
    pts.push(dessus, vers)
    return { voie: lisse(pts), coude: () => 0, sur: () => null }
  }

  function prendre(a: Acteur2, id: string, verbe: string): void {
    if (a.siege) seLever(a)
    const P = a.P
    const o = monde.objet(id)
    if (o.porteur) throw new Refus(`${nom(id)} est déjà dans les mains de quelqu'un.`)
    if (o.def.prise === 'deux-mains') throw new Refus(`La piste 2D ne sait pas encore porter ${nom(id)} à deux mains.`)
    const cotes: Cote[] = a.tient ? [AUTRE[a.tient.main]] : [P.usuelle, AUTRE[P.usuelle]]
    const taille = Math.max(o.def.taille[0], o.def.taille[1]) / 2
    const meuble = o.sur && o.sur !== 'sol' ? o.sur : null
    const pl = placePour(a, (x) => prise(o, x), cotes, taille, nom(id), meuble)
    marcher(a, [pl.x, pl.z])
    const main = pl.main
    const but = prise(o, pl.x)
    const centre = v3(o.pos.x, o.pos.y, o.pos.z)
    const base = socle(a)
    const pivot = Math.sign(pl.roule || 1) * P.hanche.x
    const m0 = reposMain(P, base, main)
    const haut = hautDe(o)
    const aller: Passage = meuble ? parDessus(a, base, main, m0, but, meuble, 0, id) : { voie: lisse([m0, v3(but.x, but.y + 0.085, but.z), but]), coude: () => 0, sur: () => null }
    const pince = o.def.prise === 'pince'
    regarde(a, versObjet(id))
    const dA = 0.95 + Math.abs(pl.roule) * 0.9 + (meuble ? 0.25 : 0)
    // Dès que la main part vers l'objet, leur ordre dans l'image est fixé : il ne changera plus.
    sc.prises.push({ t0: T, t1: T + dA, acteur: a.id, main, objet: id, point: () => but, tenu: false, touche: false, devant: !pince })
    jouer(a, dA, (k) => {
      const p = penche(P, base, pl.roule * smooth(k / 0.85), pivot)
      p[cle(main)] = aller.voie(smooth(k))
      p[cou(main)] = aller.coude(smooth(k))
      p[sur_(main)] = aller.sur(smooth(k))
      return p
    }, `${P.nom} ${verbe} ${nom(id)}`)
    sc.prises.push({ t0: T, t1: T + 0.25, acteur: a.id, main, objet: id, point: () => but, tenu: false, touche: true, devant: !pince })
    jouer(a, 0.25, (k) => {
      const p = penche(P, base, pl.roule, pivot)
      p[cle(main)] = { ...but }
      p[fer(main)] = smooth(k)
      p[cou(main)] = aller.coude(1)
      p[sur_(main)] = aller.sur(1)
      return p
    })
    const off = v3(centre.x - but.x, centre.y - but.y, 0.012)
    const tn: Tenue = { objet: id, main, off, devant: !pince, pistes: [], prise: { t0: T, t1: Infinity, acteur: a.id, main, objet: id, point: (m) => m.figures[a.id].paumeMonde[main], tenu: true, touche: true, devant: !pince } }
    const dC = 0.9 + Math.abs(pl.roule) * 0.9 + (meuble ? 0.25 : 0)
    const dresse = pince ? 1 : 0
    const large = pince && off.x * SIGNE[main] > 0 ? -1 : 1
    tn.pistes.push({ t0: T, t1: T + dC * 0.5, de: [1, 0], vers: [1, dresse] }, { t0: T + dC * 0.5, t1: T + dC, de: [1, dresse], vers: [large, dresse] })
    sc.prises.push(tn.prise)
    objSeg(id, T, tenuFn(a, tn))
    a.tient = tn
    o.porteur = a.id
    o.sur = null
    const porte = porteCible(P, base, tn)
    const bas = Math.max(0, o.def.taille[1] / 2 - off.y)
    const retour: Passage = meuble ? parDessus(a, base, main, porte, but, meuble, bas, id) : { voie: lisse([porte, v3(but.x, but.y + 0.1, but.z), but]), coude: () => 0, sur: () => null }
    jouer(a, dC, (k) => {
      const p = penche(P, base, pl.roule * (1 - smooth(k / 0.9)), pivot)
      p[cle(main)] = mixV(retour.voie(1 - smooth(k)), porteCible(P, p, tn), smooth((k - 0.6) / 0.4))
      p[fer(main)] = 1
      p[cou(main)] = retour.coude(1 - smooth(k))
      p[sur_(main)] = retour.sur(1 - smooth(k))
      return p
    })
    regarde(a, () => null)
  }

  /** Une place libre sur un meuble, et l'endroit d'où y poser l'objet. */
  function depot(a: Acteur2, tn: Tenue, m: MeubleDef, main: Cote = tn.main): { x: number; z: number; pl: Lieu; large: number } {
    const offx = main === tn.main ? tn.off.x : -tn.off.x
    const o = monde.objet(tn.objet)
    const d = m.appuis.dessus
    if (!d) throw new Refus(`On ne peut rien poser sur ${nom(m.id)}.`)
    const [w, h, p] = o.def.taille
    const tour = Math.abs(Math.sin(m.tourne)) > 0.7
    const hx = (tour ? d.profondeur : d.largeur) / 2 - w / 2 - 0.03
    const hz = (tour ? d.largeur : d.profondeur) / 2 - p / 2 - 0.03
    const [large0] = etat(tn, T)
    const large = large0 >= 0 ? 1 : -1
    let best: { x: number; z: number; pl: Lieu; large: number } | null = null
    for (let lx = -hx; lx <= hx + 1e-6; lx += 0.05) {
      for (let lz = -hz; lz <= hz + 1e-6; lz += 0.05) {
        const x = m.en[0] + lx
        const z = m.en[1] + lz
        let libre = true
        for (const [, q] of monde.objets) {
          if (q === o || q.sur !== m.id) continue
          if (Math.abs(q.pos.x - x) < (q.def.taille[0] + w) / 2 + 0.04 && Math.abs(q.pos.z - z) < (q.def.taille[2] + p) / 2 + 0.03) libre = false
        }
        if (!libre) continue
        const paume = v3(x - offx * large, d.hauteur + h / 2 - tn.off.y, z)
        let pl: Lieu
        try {
          pl = placePour(a, () => paume, [main], Math.max(w, h) / 2, nom(m.id), m.id)
        } catch {
          continue
        }
        // Poser l'objet entre soi et ce qui est déjà là obligerait ensuite à passer par-dessus.
        for (const [, q] of monde.objets) {
          if (q === o || q.sur !== m.id) continue
          if ((x - pl.x) * (q.pos.x - x) > 0 && Math.abs(q.pos.z - z) < (q.def.taille[2] + p) / 2 + 0.05) pl.cout += 0.4
        }
        if (!best || pl.cout < best.pl.cout) best = { x, z, pl, large }
      }
    }
    if (!best) throw new Refus(`${a.P.nom} ne trouve aucune place libre sur ${nom(m.id)} qu'il puisse atteindre.`)
    return best
  }

  /** Où poser, et de quelle main : si l'autre main arrive bien plus simplement, l'objet change de main d'abord. */
  function depotMain(a: Acteur2, m: MeubleDef): { x: number; z: number; pl: Lieu; large: number } {
    const tn = a.tient!
    const essai = (main: Cote) => {
      try {
        return depot(a, tn, m, main)
      } catch (e) {
        if (!(e instanceof Refus)) throw e
        return null
      }
    }
    const ici = essai(tn.main)
    const autre = monde.objet(tn.objet).def.prise === 'deux-mains' ? null : essai(AUTRE[tn.main])
    if (autre && (!ici || autre.pl.cout + 0.3 < ici.pl.cout)) {
      changerDeMain(a)
      return depot(a, a.tient!, m)
    }
    return ici ?? depot(a, tn, m)
  }

  function poser(a: Acteur2, id: string, sur: string): void {
    const P = a.P
    if (!a.tient || a.tient.objet !== id) throw new Refus(`${P.nom} ne tient pas ${nom(id)}.`)
    const o = monde.objet(id)
    const m = monde.meuble(sur)
    const dp = depotMain(a, m)
    const tn = a.tient
    marcher(a, [dp.pl.x, dp.pl.z])
    const main = tn.main
    const haut = m.appuis.dessus!.hauteur
    const but = v3(dp.x - tn.off.x * dp.large, haut + o.def.taille[1] / 2 - tn.off.y, dp.z - tn.off.z)
    const base = socle(a)
    const pivot = Math.sign(dp.pl.roule || 1) * P.hanche.x
    const aller = parDessus(a, base, main, porteCible(P, base, tn), but, sur, Math.max(0, o.def.taille[1] / 2 - tn.off.y), id)
    const dA = 1.3 + Math.abs(dp.pl.roule) * 0.9
    const [l0, d0] = etat(tn, T)
    tn.pistes.push({ t0: T + dA * 0.45, t1: T + dA * 0.95, de: [l0, d0], vers: [dp.large, 0] })
    regarde(a, versObjet(id))
    jouer(a, dA, (k) => {
      const p = penche(P, base, dp.pl.roule * smooth(k / 0.85), pivot)
      p[cle(main)] = aller.voie(smooth(k))
      p[fer(main)] = 1
      p[cou(main)] = aller.coude(smooth(k))
      p[sur_(main)] = aller.sur(smooth(k))
      return p
    }, `${P.nom} pose ${nom(id)} sur ${nom(sur)}`)
    // L'objet repose : la main s'ouvre, puis s'en va par le haut.
    tn.prise.t1 = T
    a.tient = null
    const c = Math.cos(m.tourne)
    const s = Math.sin(m.tourne)
    const dx = dp.x - m.en[0]
    const dz = dp.z - m.en[1]
    monde.poser(o, sur, dx * c - dz * s, dx * s + dz * c)
    objSeg(id, T, fixe(o, dp.large))
    sc.prises.push({ t0: T, t1: T + 0.22, acteur: a.id, main, objet: id, point: () => but, tenu: false, touche: true, devant: tn.devant })
    jouer(a, 0.22, (k) => {
      const p = penche(P, base, dp.pl.roule, pivot)
      p[cle(main)] = { ...but }
      p[fer(main)] = 1 - smooth(k)
      p[cou(main)] = aller.coude(1)
      p[sur_(main)] = aller.sur(1)
      return p
    })
    const dC = 1.0 + Math.abs(dp.pl.roule) * 0.9
    sc.prises.push({ t0: T, t1: T + dC * 0.5, acteur: a.id, main, objet: id, point: () => but, tenu: false, touche: false, devant: tn.devant })
    const retour = parDessus(a, base, main, reposMain(P, base, main), but, sur, 0, id)
    jouer(a, dC, (k) => {
      const p = penche(P, base, dp.pl.roule * (1 - smooth(k / 0.9)), pivot)
      p[cle(main)] = mixV(retour.voie(1 - smooth(k)), reposMain(P, p, main), smooth((k - 0.6) / 0.4))
      p[cou(main)] = retour.coude(1 - smooth(k))
      p[sur_(main)] = retour.sur(1 - smooth(k))
      return p
    })
    regarde(a, () => null)
  }

  // ─── Donner ────────────────────────────────────────────────────────────────
  /** Comment deux pantins côte à côte se partagent l'espace entre leurs épaules. */
  function remise(a: Acteur2, b: Acteur2, tn: Tenue, xa: number, za: number): { ok: boolean; dir: number; paumeA: V3; centre: V3; paumeB: V3; mainB: Cote; xa: number } {
    const o = monde.objet(tn.objet)
    const dir = SIGNE[tn.main]
    const mainB: Cote = dir > 0 ? 'L' : 'R'
    const Sb = epauleMonde(b.P, { ...debout(b.P, b.pose.x, b.pose.z), leve: b.pose.leve }, mainB)
    const ya = a.P.epaule.y
    const ym = lerp(ya, Sb.y, 0.5) - 0.03
    const large = o.def.taille[0] - 0.04
    const ra0 = Math.sqrt(Math.max(0, (0.8 * L(a.P)) ** 2 - (ya - ym) ** 2))
    const rb0 = Math.sqrt(Math.max(0, (0.78 * L(b.P)) ** 2 - (Sb.y - ym) ** 2))
    const ideal = Sb.x - dir * (rb0 + large + ra0 + a.P.epaule.x)
    const x = Number.isNaN(xa) ? ideal : xa
    const Sa = v3(x + dir * a.P.epaule.x, ya, za)
    const libre = Math.abs(Sb.x - Sa.x) - large
    const ra = (libre * L(a.P)) / (L(a.P) + L(b.P))
    const paumeA = v3(Sa.x + dir * ra, ym, za + 0.03)
    const centre = v3(paumeA.x + dir * (o.def.taille[0] / 2 - 0.02), ym, paumeA.z + tn.off.z)
    const paumeB = v3(centre.x + dir * (o.def.taille[0] / 2 - 0.02), ym, paumeA.z)
    const ok = libre > 0.1 && dist3(Sa, paumeA) < 0.9 * L(a.P) && dist3(Sb, paumeB) < 0.9 * L(b.P) && dist3(Sa, paumeA) > 0.35 * L(a.P) && dist3(Sb, paumeB) > 0.35 * L(b.P) && Math.abs(za - b.pose.z) < 0.12
    return { ok, dir, paumeA, centre, paumeB, mainB, xa: x }
  }
  function placeRemise(a: Acteur2, b: Acteur2, tn: Tenue): P2 {
    const g = remise(a, b, tn, NaN, b.pose.z)
    if (!solLibre(a, g.xa, b.pose.z, 0.01)) throw new Refus(`${a.P.nom} n'a pas la place de se tenir à côté de ${b.P.nom}, du côté de la main qui porte ${nom(tn.objet)}.`)
    return [g.xa, b.pose.z]
  }

  /** Le côté voulu est-il libre pour donner ? Sinon l'objet change de main, devant le ventre. */
  function placeOuChange(a: Acteur2, b: Acteur2): P2 {
    try {
      return placeRemise(a, b, a.tient!)
    } catch (e) {
      if (!(e instanceof Refus)) throw e
      changerDeMain(a)
      return placeRemise(a, b, a.tient!)
    }
  }

  /** Passe un objet pincé d'une main à l'autre, devant soi. */
  function changerDeMain(a: Acteur2): void {
    const P = a.P
    const tn = a.tient
    if (!tn) return
    const o = monde.objet(tn.objet)
    const pince = o.def.prise === 'pince'
    if (o.def.prise === 'deux-mains') throw new Refus(`${P.nom} ne sait pas changer ${nom(tn.objet)} de main.`)
    const H = tn.main
    const O = AUTRE[H]
    const base = socle(a)
    const [large, dresse] = etat(tn, T)
    const [cx, cy] = duCorps(base, 0, 0.6 * P.corps.cy)
    const centre = v3(cx, cy, base.z + 0.03 + tn.off.z)
    const paumeH = v3(centre.x - tn.off.x * large, centre.y - tn.off.y, base.z + 0.03)
    // Un objet pincé se reprend par l'autre bord ; un objet posé dans la paume passe dans l'autre paume, glissée contre la première.
    const paumeO = pince ? v3(2 * centre.x - paumeH.x, paumeH.y, paumeH.z) : v3(paumeH.x + SIGNE[O] * 0.6 * P.main, paumeH.y, paumeH.z)
    if (dist3(epauleMonde(P, base, O), paumeO) > 0.93 * L(P) || dist3(epauleMonde(P, base, H), paumeH) > 0.93 * L(P)) throw new Refus(`${P.nom} a les bras trop courts pour changer ${nom(tn.objet)} de main.`)
    const h0 = porteCible(P, base, tn)
    const o0 = reposMain(P, base, O)
    regarde(a, versObjet(tn.objet))
    sc.prises.push({ t0: T, t1: T + 0.65, acteur: a.id, main: O, objet: tn.objet, point: () => paumeO, tenu: false, touche: false, devant: tn.devant })
    jouer(a, 0.65, (k) => {
      const p = copie(base)
      p[cle(H)] = mixV(h0, paumeH, smooth(k))
      p[fer(H)] = 1
      p[cle(O)] = lisse([o0, v3(lerp(o0.x, paumeO.x, 0.4), lerp(o0.y, paumeO.y, 0.3), paumeO.z), paumeO])(smooth(k))
      return p
    }, `${P.nom} change ${nom(tn.objet)} de main`)
    sc.prises.push({ t0: T, t1: T + 0.2, acteur: a.id, main: O, objet: tn.objet, point: () => paumeO, tenu: false, touche: true, devant: tn.devant })
    jouer(a, 0.2, (k) => {
      const p = copie(base)
      p[cle(H)] = { ...paumeH }
      p[fer(H)] = 1
      p[cle(O)] = { ...paumeO }
      p[fer(O)] = smooth(k)
      return p
    })
    tn.prise.t1 = T
    const tnO: Tenue = {
      objet: tn.objet, main: O, off: v3((centre.x - paumeO.x) / large, centre.y - paumeO.y, tn.off.z), devant: tn.devant,
      pistes: [{ t0: T, t1: T, de: [large, dresse], vers: [large, dresse] }],
      prise: { t0: T, t1: Infinity, acteur: a.id, main: O, objet: tn.objet, point: (m) => m.figures[a.id].paumeMonde[O], tenu: true, touche: true, devant: tn.devant },
    }
    sc.prises.push(tnO.prise)
    objSeg(tn.objet, T, tenuFn(a, tnO))
    a.tient = tnO
    sc.prises.push({ t0: T, t1: T + 0.45, acteur: a.id, main: H, objet: tn.objet, point: () => paumeH, tenu: false, touche: false, devant: tn.devant })
    // La première main s'ouvre et retombe ; l'autre ramène l'objet de son côté.
    const dedans = pince && tnO.off.x * large * SIGNE[O] > 0 ? -large : large
    tnO.pistes.push({ t0: T + 0.3, t1: T + 0.9, de: [large, dresse], vers: [dedans, dresse] })
    jouer(a, 0.95, (k) => {
      const p = copie(base)
      const recul = v3(paumeH.x + SIGNE[H] * 0.04 * smooth(k / 0.25), paumeH.y, paumeH.z)
      p[cle(H)] = mixV(recul, reposMain(P, p, H), smooth((k - 0.15) / 0.6))
      p[fer(H)] = Math.max(0, 1 - k / 0.15)
      p[cle(O)] = mixV(paumeO, porteCible(P, p, tnO), smooth((k - 0.25) / 0.75))
      p[fer(O)] = 1
      return p
    })
    regarde(a, () => null)
  }

  function tendre(a: Acteur2, id: string, bId: string): void {
    const P = a.P
    let tn = a.tient
    if (!tn || tn.objet !== id) throw new Refus(`${P.nom} ne tient pas ${nom(id)}.`)
    if (monde.objet(id).def.prise !== 'pince') throw new Refus(`La piste 2D ne sait donner pour l'instant qu'un objet tenu du bout des doigts.`)
    const b = sc.acteur(bId)
    let g = remise(a, b, tn, a.pose.x, a.pose.z)
    if (!g.ok) {
      marcher(a, placeOuChange(a, b))
      tn = a.tient!
      g = remise(a, b, tn, a.pose.x, a.pose.z)
      if (!g.ok) throw new Refus(`${P.nom} et ${b.P.nom} ne peuvent pas se passer ${nom(id)} : leurs bras ne se rejoignent pas.`)
    }
    const main = tn.main
    const base = socle(a)
    const m0 = porteCible(P, base, tn)
    const voie = lisse([m0, v3(lerp(m0.x, g.paumeA.x, 0.5), Math.max(m0.y, g.paumeA.y) + 0.05, g.paumeA.z), g.paumeA])
    const [l0, d0] = etat(tn, T)
    const sens = Math.sign(tn.off.x) * g.dir
    tn.pistes.push({ t0: T + 0.15, t1: T + 0.8, de: [l0, d0], vers: [sens, 1] })
    regarde(a, versActeur(b))
    regarde(b, versObjet(id), T + 0.3)
    jouer(a, 0.95, (k) => {
      const p = copie(base)
      p[cle(main)] = voie(smooth(k))
      p[fer(main)] = 1
      return p
    }, `${P.nom} tend ${nom(id)} à ${b.P.nom}`)
    a.offre = { objet: id, dir: g.dir, centre: g.centre, paumeB: g.paumeB, mainB: g.mainB }
    // La main reste tendue jusqu'à ce que l'autre ait pris.
    const tenu = { ...g.paumeA }
    const tient = copie(base)
    tient[cle(main)] = tenu
    tient[fer(main)] = 1
    a.pose = tient
    a.segs[a.segs.length - 1].fin = copie(tient)
  }

  function saisir(b: Acteur2, id: string, aId: string): void {
    const a = sc.acteur(aId)
    const of = a.offre
    if (!of || of.objet !== id) throw new Refus(`${a.P.nom} ne tend pas ${nom(id)}.`)
    const P = b.P
    const main = of.mainB
    const base = socle(b)
    if (dist3(epauleMonde(P, base, main), of.paumeB) > 0.93 * L(P)) throw new Refus(`${P.nom} est trop loin pour saisir ${nom(id)}.`)
    const m0 = reposMain(P, base, main)
    const voie = lisse([m0, v3(lerp(m0.x, of.paumeB.x, 0.6), lerp(m0.y, of.paumeB.y, 0.5) - 0.02, of.paumeB.z), of.paumeB])
    const bord = (m: Moment2) => {
      const o = m.objets[id]
      return v3(o.pos.x + of.dir * Math.abs(o.large) * (monde.objet(id).def.taille[0] / 2 - 0.02), o.pos.y, of.paumeB.z)
    }
    sc.prises.push({ t0: T, t1: T + 0.75, acteur: b.id, main, objet: id, point: bord, tenu: false, touche: false, devant: false })
    jouer(b, 0.75, (k) => {
      const p = copie(base)
      p[cle(main)] = voie(smooth(k))
      return p
    }, `${P.nom} saisit ${nom(id)}`)
    sc.prises.push({ t0: T, t1: Infinity, acteur: b.id, main, objet: id, point: bord, tenu: false, touche: true, devant: false })
    const recu = sc.prises[sc.prises.length - 1]
    jouer(b, 0.25, (k) => {
      const p = copie(base)
      p[cle(main)] = { ...of.paumeB }
      p[fer(main)] = smooth(k)
      return p
    })
    const tenu = copie(base)
    tenu[cle(main)] = { ...of.paumeB }
    tenu[fer(main)] = 1
    b.pose = tenu
    b.segs[b.segs.length - 1].fin = copie(tenu)
    ;(b as Acteur2 & { recu?: PriseSeg }).recu = recu
  }

  function lacher(a: Acteur2, id: string): void {
    const P = a.P
    const tn = a.tient
    const of = a.offre
    if (!tn || tn.objet !== id) throw new Refus(`${P.nom} ne tient pas ${nom(id)}.`)
    const b = of ? sc.acteurs.find((x) => x !== a && x.pose[cle(of.mainB)] && dist3(x.pose[cle(of.mainB)]!, of.paumeB) < 0.01) : undefined
    if (!of || !b) throw new Refus(`Personne ne tient ${nom(id)} avec ${P.nom} : la lâcher la ferait tomber.`)
    const main = tn.main
    const base = socle(a)
    const tendu = { ...a.pose[cle(main)]! }
    jouer(a, 0.2, (k) => {
      const p = copie(base)
      p[cle(main)] = { ...tendu }
      p[fer(main)] = 1 - smooth(k)
      return p
    }, `${P.nom} lâche ${nom(id)}`)
    // L'objet passe à l'autre main, sans bouger.
    const [large] = etat(tn, T)
    tn.prise.t1 = T
    a.tient = null
    a.offre = null
    const recu = (b as Acteur2 & { recu?: PriseSeg }).recu
    if (recu) recu.t1 = T
    const mainB = of.mainB
    const tnB: Tenue = {
      objet: id, main: mainB, off: v3((of.centre.x - of.paumeB.x) / large, of.centre.y - of.paumeB.y, of.centre.z - of.paumeB.z), devant: false,
      pistes: [{ t0: T, t1: T, de: [large, 1], vers: [large, 1] }],
      prise: { t0: T, t1: Infinity, acteur: b.id, main: mainB, objet: id, point: (m) => m.figures[b.id].paumeMonde[mainB], tenu: true, touche: true, devant: false },
    }
    sc.prises.push(tnB.prise)
    objSeg(id, T, tenuFn(b, tnB))
    monde.objet(id).porteur = b.id
    const t0 = T
    sc.prises.push({ t0: T, t1: T + 0.4, acteur: a.id, main, objet: id, point: () => tendu, tenu: false, touche: false, devant: false })
    jouer(a, 0.75, (k) => {
      const p = copie(base)
      const recul = v3(tendu.x - of.dir * 0.05 * smooth(k / 0.3), tendu.y, tendu.z)
      p[cle(main)] = mixV(recul, reposMain(P, p, main), smooth((k - 0.1) / 0.9))
      return p
    })
    regarde(a, () => null)
    // Celui qui a reçu ramène l'objet contre lui (en même temps que l'autre retire sa main).
    const baseB = socle(b)
    b.tient = tnB
    const dB = 0.9
    const versDedans = tnB.off.x * large * SIGNE[mainB] > 0 ? -large : large
    tnB.pistes.push({ t0: t0 + 0.25, t1: t0 + 0.25 + dB * 0.8, de: [large, 1], vers: [versDedans, 1] })
    const fB = (k: number) => {
      const p = copie(baseB)
      p[cle(mainB)] = mixV(of.paumeB, porteCible(b.P, p, tnB), smooth(k))
      p[fer(mainB)] = 1
      return p
    }
    b.segs.push({ t0: t0 + 0.25, t1: t0 + 0.25 + dB, f: fB, fin: fB(1), assis: null, assisApres: null })
    b.pose = copie(fB(1))
    regarde(b, versActeur(a), t0 + 0.9)
    T = Math.max(T, t0 + 0.25 + dB)
  }

  // ─── Le déroulé ────────────────────────────────────────────────────────────
  /** Ce que le personnage fera ensuite : c'est pour cela qu'il se place. */
  const suite = (i: number): Action | undefined => def.actions.slice(i + 1).find((x) => x.qui === def.actions[i].qui)

  def.actions.forEach((ac, i) => {
    const a = sc.acteur(ac.qui)
    const P = a.P
    switch (ac.fait) {
      case 'aller': {
        const vers = ac.vers ?? ''
        const texte = `${P.nom} va vers ${def.acteurs[vers] ? troupe[def.acteurs[vers]].nom : nom(vers)}`
        const t0 = T
        const nx = suite(i)
        if (banc.lieux[vers]) marcher(a, banc.lieux[vers].en as P2)
        else if (def.acteurs[vers]) {
          const b = sc.acteur(vers)
          if (a.tient && nx?.fait === 'tendre') marcher(a, placeOuChange(a, b))
          else marcher(a, [b.pose.x + (a.pose.x < b.pose.x ? -1 : 1) * (a.P.demi.x + b.P.demi.x + 0.25), b.pose.z])
        } else if (monde.objets.has(vers)) {
          const o = monde.objet(vers)
          const cotes: Cote[] = a.tient ? [AUTRE[a.tient.main]] : [P.usuelle, AUTRE[P.usuelle]]
          const pl = placePour(a, (x) => prise(o, x), cotes, Math.max(o.def.taille[0], o.def.taille[1]) / 2, nom(vers), o.sur && o.sur !== 'sol' ? o.sur : null)
          marcher(a, [pl.x, pl.z])
        } else {
          const m = monde.meuble(vers)
          if (m.appuis.assise) marcher(a, siegeDe(a, vers).devant)
          else if (nx?.fait === 'poser' && nx.sur === vers && a.tient) marcher(a, (({ pl }) => [pl.x, pl.z] as P2)(depotMain(a, m)))
          else if ((nx?.fait === 'prendre' || nx?.fait === 'ramasser') && nx.objet && monde.objet(nx.objet).sur === vers) {
            const o = monde.objet(nx.objet)
            const pl = placePour(a, (x) => prise(o, x), [P.usuelle, AUTRE[P.usuelle]], Math.max(o.def.taille[0], o.def.taille[1]) / 2, nom(nx.objet), vers)
            marcher(a, [pl.x, pl.z])
          } else {
            const bs = sc.boites.filter((b) => b.meuble === vers)
            const x0 = Math.min(...bs.map((b) => b.x0))
            const x1 = Math.max(...bs.map((b) => b.x1))
            const z = (Math.min(...bs.map((b) => b.z0)) + Math.max(...bs.map((b) => b.z1))) / 2
            const g: P2 = [x0 - P.demi.x - 0.08, z]
            const d: P2 = [x1 + P.demi.x + 0.08, z]
            const pres = (p: P2) => Math.hypot(p[0] - a.pose.x, p[1] - a.pose.z)
            marcher(a, [g, d].filter((p) => solLibre(a, p[0], p[1])).sort((p, q) => pres(p) - pres(q))[0] ?? g)
          }
        }
        if (T > t0) sc.evenements.push({ t0, t1: T, texte })
        break
      }
      case 's-asseoir':
        sAsseoir(a, ac.sur ?? '')
        break
      case 'se-lever':
        seLever(a)
        break
      case 'ramasser':
        prendre(a, ac.objet ?? '', 'ramasse')
        break
      case 'prendre':
        prendre(a, ac.objet ?? '', 'prend')
        break
      case 'poser':
        poser(a, ac.objet ?? '', ac.sur ?? '')
        break
      case 'tendre':
        tendre(a, ac.objet ?? '', ac.a ?? '')
        break
      case 'saisir':
        saisir(a, ac.objet ?? '', ac.de ?? '')
        break
      case 'lacher':
        lacher(a, ac.objet ?? '')
        break
      case 'attendre':
        T += ac.duree ?? 1
        break
    }
    T += 0.15
  })
  sc.duree = T + 1.2
  return sc
}
