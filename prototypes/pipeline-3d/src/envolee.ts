// S'envoler pour aller quelque part (commun, 22/12 ; Jérémie : « Plume, elle vole, elle peut accélérer, voleter jusqu'à
// une position, c'est plus marrant […] n'importe quel animal équipé d'un jetpack ou d'ailes dans le dos »).
//   - Envolee : le même contrat que Sautiller (vie.ts) : une page donne des points au sol, lit a(t) à chaque image. Une
//     envolée décolle, suit le chemin en l'air et se pose. Quatre manières : voleter (bas, en zigzag), filer (vite, elle
//     freine et rebondit), planer (haut, ailes ouvertes), vrille (un tour sur elle-même en route).
//   - enRoute : choisit la manière selon la distance et la place : trop court ou trop étroit (une porte, entre deux
//     caisses), ce sont les petits sauts d'avant. Jamais deux fois de suite la même manière.
//   - accélérer : toucher l'image pendant un vol donne un coup d'ailes (jusqu'à trois fois plus vite, puis ça retombe).
//   - Le moyen de voler : ses ailes à lui (Plume, Margot), ou un équipement sur le dos (equipement-vol.ts).
// Le corps (ailes, pente, pattes) est posé par vivre() d'après `Vivant.vol`. Rien ici ne connaît l'histoire ni un lieu.
import { Box3, BoxGeometry, CatmullRomCurve3, Matrix4, Mesh, MeshBasicMaterial, SphereGeometry, Vector3, type BufferGeometry, type Object3D } from 'three'
import { equipementPorte } from './equipement-vol'
import { AILES } from './heros'
import { aPied, Marche } from './marche'
import { NATUREL, type Personnage } from './personnage'
import { solidesSous } from './solides'
import { tourner, VIF, type FormeSaut, type ImageSaut, type Vivant } from './vie'

/** Ce qu'une page fait avancer : des petits sauts ou une envolée. `temps` : le temps du trajet (un coup d'ailes le presse). */
export interface Trajet {
  readonly duree: number
  a(t: number): ImageSaut & { lacet: number; fini: boolean }
  temps?(dt: number): number
}
export const avance = (s: Trajet, dt: number): number => s.temps?.(dt) ?? dt

export type Maniere = 'voleter' | 'filer' | 'planer' | 'vrille'
interface Forme { vitesse: number; haut: number; elan: number; recue: number; accroupi: number; pente: number }
const FORMES: Record<Maniere, Forme> = {
  voleter: { vitesse: 1.7, haut: 0.32, elan: 0.18, recue: 0.18, accroupi: 0.4, pente: 0.22 },
  filer: { vitesse: 3.4, haut: 0.42, elan: 0.42, recue: 0.42, accroupi: 0.75, pente: 0.62 },
  planer: { vitesse: 2.1, haut: 0.75, elan: 0.24, recue: 0.22, accroupi: 0.5, pente: 0.3 },
  vrille: { vitesse: 2.4, haut: 0.65, elan: 0.28, recue: 0.24, accroupi: 0.55, pente: 0.35 },
}

const lisse = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }

// ─── Le coup d'ailes : toucher l'image pendant un vol ───
const enVol = new Set<Envolee>()
if (typeof window !== 'undefined') addEventListener('pointerdown', () => { for (const e of enVol) e.accelerer() })

export class Envolee implements Trajet {
  readonly duree: number
  private readonly c: CatmullRomCurve3
  private readonly f: Forme
  private readonly d: number          // la durée du vol, sans l'élan ni la réception
  private readonly centre: number     // la hauteur du milieu du corps : c'est autour de lui qu'on se penche et qu'on tourne
  private coup = 0
  private pose = false
  private lacet: number
  private vu = 0
  private tVu = -1
  constructor(points: Vector3[], readonly maniere: Maniere, readonly b: Personnage, readonly vie: Vivant, readonly haut = FORMES[maniere].haut, private readonly serres: Vector3[] = []) {
    this.c = new CatmullRomCurve3(points.map((p) => p.clone()), false, 'centripetal')
    this.f = FORMES[maniere]
    this.d = Math.max(0.55, this.c.getLength() / this.f.vitesse)
    this.duree = this.f.elan + this.d + this.f.recue
    this.centre = b.fiche.taille * 0.45
    this.lacet = b.racine.rotation.y
  }

  /** Un coup d'ailes : tout va plus vite un instant ; plusieurs touches s'ajoutent. */
  accelerer(): void {
    if (performance.now() - this.vu > 300) { enVol.delete(this); return }          // un trajet coupé par la page
    if (this.coup < 0.3) soufflet(this.b, this.vie, 3)
    this.coup = Math.min(1, this.coup + 0.5)
  }
  temps(dt: number): number {
    const v = 1 + 2 * this.coup
    this.coup = Math.max(0, this.coup - dt * 0.9)
    return dt * v
  }

  a(t: number): ImageSaut & { lacet: number; fini: boolean } {
    const { f, d } = this
    this.vu = performance.now()
    const fini = t >= this.duree
    const s = Math.min(Math.max(t - f.elan, 0), d), u = s / d
    // Où elle en est du chemin : filer part comme une flèche et freine tard ; les autres vont régulièrement.
    const k = this.maniere === 'filer' ? lisse(u ** 0.85) : 0.35 * lisse(u) + 0.65 * u
    const pos = this.c.getPointAt(Math.min(1, Math.max(0, k)))
    const tan = this.c.getTangentAt(Math.min(0.999, Math.max(0.001, k)))
    // Elle se tourne vers où elle va en prenant son élan, au lieu de pivoter d'un coup au départ.
    const dt = this.tVu < 0 ? 0 : Math.max(0, Math.min(0.1, t - this.tVu))
    this.tVu = t
    if (Math.hypot(tan.x, tan.z) > 1e-3) this.lacet = NATUREL.vol ? tourner(this.lacet, Math.atan2(tan.x, tan.z), dt, 13) : Math.atan2(tan.x, tan.z)
    // Elle monte en quittant le sol, redescend avant le but.
    const monte = lisse(s / Math.min(0.5, d * 0.4)), descend = lisse((d - s) / Math.min(0.6, d * 0.45))
    const air = t < f.elan ? 0 : monte * descend
    let h = this.haut * air, pente = f.pente * Math.sin(Math.PI * u ** 0.8), roulis = 0
    // Le freinage : le corps se redresse, les ailes devant.
    const pose = lisse((u - 0.7) / 0.18)
    pente -= NATUREL.vol ? 0.42 * pose * lisse((1 - u) / 0.09) : 0.3 * lisse((u - 0.72) / 0.14) * lisse((1 - u) / 0.14)
    if (this.maniere === 'voleter') {
      const z = Math.sin(s * 7.5)
      pos.x += Math.cos(this.lacet) * 0.07 * z * air
      pos.z -= Math.sin(this.lacet) * 0.07 * z * air
      roulis = -0.2 * z * air
      h += 0.05 * Math.sin(s * 15) * air
    } else if (this.maniere === 'planer') { roulis = 0.14 * Math.sin(s * 2.6) * air; h += 0.04 * Math.sin(s * 3.3) * air }
    else if (this.maniere === 'vrille') roulis = 2 * Math.PI * lisse((u - 0.28) / 0.42)
    // Filer : elle arrive trop vite, deux petits rebonds.
    const r = t - f.elan - d
    if (this.maniere === 'filer' && r > 0) h = 0.09 * Math.abs(Math.sin((Math.PI * Math.min(r, f.recue)) / (f.recue / 2))) * (1 - r / f.recue)
    // Se pencher et tourner autour du milieu du corps, pas des pieds (ordre YXZ de la racine : lacet, pente, roulis).
    const c = this.centre
    const x = c * Math.sin(roulis), y1 = c * Math.cos(roulis), y = y1 * Math.cos(pente), z = y1 * Math.sin(pente)
    const sl = Math.sin(this.lacet), cl = Math.cos(this.lacet)
    pos.add(new Vector3(x * cl - z * sl, h + c - y, -x * sl - z * cl))
    if (t > f.elan && !this.pose && !fini) { this.pose = true; enVol.add(this); soufflet(this.b, this.vie) }
    if (fini || s >= d) { if (enVol.delete(this)) soufflet(this.b, this.vie) }
    const accroupi = t < f.elan ? f.accroupi * lisse(t / f.elan) : r > 0 ? 0.8 * f.accroupi * Math.sin(Math.PI * Math.min(1, r / f.recue)) : f.accroupi * (1 - lisse(s / 0.12))
    // Les ailes : pendant l'élan de « filer », elles frémissent déjà ; en planant, elles restent ouvertes.
    // Près d'un mur ou d'un réverbère, elle les replie et file sur son élan (comme Margot à la porte : voler.ts).
    let replie = 1
    for (const p of this.serres) replie = Math.min(replie, lisse((Math.hypot(p.x - pos.x, p.z - pos.z) - 0.15) / 0.35))
    // Pour se poser, elles restent grandes ouvertes jusqu'au sol (elles freinent), puis se referment une fois posée.
    const frein = !NATUREL.vol || t < f.elan ? 0 : r > 0 ? 1 - 0.4 * lisse(r / f.recue) : pose
    const ailes = replie * Math.max(frein, this.maniere === 'filer' ? Math.max(air, 0.7 * lisse(t / f.elan) * (t < f.elan ? 1 : 0)) : air)
    const plane = (this.maniere === 'planer' && u > 0.25 && u < 0.78) || (NATUREL.vol && r > 0)
    this.vie.vol = fini ? null : { air, ailes, pente, roulis, phase: plane ? null : t, coup: this.coup, pose: r > 0 ? 1 : pose }
    return { pos, accroupi: Math.max(0, accroupi), enLair: air > 0, lacet: this.lacet, fini }
  }
}

// ─── La poussière et le vent ───
const BOUFFEE = new SphereGeometry(0.045, 8, 6), TRAIT = new BoxGeometry(0.012, 0.012, 0.5)
/** Des bouffées au sol (décollage, atterrissage), ou `traits` traits de vent derrière elle (coup d'ailes). */
function soufflet(b: Personnage, vie: Vivant, traits = 0): void {
  const lieu = b.racine.parent
  if (!lieu) return
  const n = traits || 6
  const c = Math.cos(b.racine.rotation.y), s = Math.sin(b.racine.rotation.y)
  const grains = Array.from({ length: n }, (_, i) => {
    const m = new Mesh<BufferGeometry, MeshBasicMaterial>(traits ? TRAIT : BOUFFEE, new MeshBasicMaterial({ color: traits ? '#FFFFFF' : '#EFE3CC', transparent: true, opacity: 0.6, depthWrite: false }))
    const p = b.racine.position.clone()
    let v: Vector3
    if (traits) {
      const cote = (i - (n - 1) / 2) * 0.2
      p.add(new Vector3(cote * c - 0.45 * s, 0.25 + 0.12 * (i % 2), -cote * s - 0.45 * c))
      m.rotation.y = b.racine.rotation.y
      v = new Vector3(-s, 0, -c)
    } else { const a = (i / n) * Math.PI * 2; p.y += 0.04; v = new Vector3(Math.cos(a) * 0.55, 0.12, Math.sin(a) * 0.55) }
    m.position.copy(p)
    lieu.add(m)
    return { m, v }
  })
  let t = 0
  vie.effets.push((dt) => {
    t += dt
    const u = Math.min(1, t / 0.45)
    for (const g of grains) {
      g.m.position.addScaledVector(g.v, dt * (1 - 0.6 * u))
      if (!traits) g.m.scale.setScalar(1 + 1.6 * u)
      g.m.material.opacity = 0.6 * (1 - u)
      if (u >= 1) { g.m.removeFromParent(); g.m.material.dispose() }
    }
    return u < 1
  })
}

// ─── Voler ou sautiller ? ───
const solidesDe = new WeakMap<Object3D, ReturnType<typeof solidesSous>>()
/** Ce que porte un personnage (une sacoche, un béret) n'est pas un obstacle. */
const porte = (o: Object3D | null): boolean => { for (; o; o = o.parent) if ((o.userData?.sonde as { genre?: string } | undefined)?.genre === 'perso') return true; return false }
const nomDe = (m: Object3D): string => { for (let o: Object3D | null = m; o; o = o.parent) { const n = (o.userData?.sonde as { nom?: string } | undefined)?.nom ?? o.name; if (n) return n === 'Scene' ? `page ${m.type} ${m.getWorldPosition(new Vector3()).toArray().map((v) => v.toFixed(1))}` : n } return m.type }
/** Tout ce qui est solide et visible dans un lieu, sauf les gens et ce qu'ils portent (pour voler, et pour `contourner`). */
export function solidesDuLieu(lieu: Object3D): ReturnType<typeof solidesSous> {
  let l = solidesDe.get(lieu)
  if (!l) solidesDe.set(lieu, (l = solidesSous([lieu]).filter((s) => !porte(s.mesh) && !(s.mesh as unknown as { isInstancedMesh?: boolean }).isInstancedMesh)))
  return l.filter((s) => {
    let vu: Object3D | null = s.mesh
    while (vu && vu.visible) vu = vu.parent
    return !vu
  })
}
/** Le plus haut qu'elle vole pour passer par-dessus quelque chose (une fontaine, un banc). */
const HAUT_MAX = 1.15
/** Le plus bas qu'elle vole pour passer sous quelque chose (un feuillage) ; plus bas, ce sont les petits sauts. */
const BAS_MIN = 0.15
/**
 * Y a-t-il la place de voler ailes ouvertes le long de ces points ? Rend la hauteur du vol (au moins `haut`, plus s'il
 * faut passer par-dessus une chose basse) et les endroits serrés, où elle replie ses ailes ; ou null si quelque chose barre
 * le chemin, ou si presque tout est serré. `rayon` : du milieu du corps au bout de l'aile ; `corps` : sa taille.
 * `bas` : le plus haut qu'elle monte pour ouvrir ses ailes ; plus haut que ça (un panneau à côté), elle les replie en passant,
 * même si presque tout est serré : le vol reste dans un cadre serré.
 */
export function place(points: Vector3[], lieu: Object3D, rayon: number, haut: number, corps: number, bas = Infinity): { haut: number; serres: Vector3[] } | null {
  // Chaque morceau dans son propre repère (une maison de biais ne barre pas toute la rue).
  const gene: { inv: Matrix4; box: Box3; e: number; nom: string }[] = []
  for (const s of solidesDuLieu(lieu)) {
    s.mesh.updateWorldMatrix(true, false)
    const e = s.mesh.matrixWorld.getMaxScaleOnAxis(), inv = s.mesh.matrixWorld.clone().invert()
    for (const m of s.morceaux) {
      // Un sol ou un relief d'un seul morceau n'est pas un obstacle : on vole au-dessus.
      if ((m.box.max.x - m.box.min.x) * e > 9 && (m.box.max.z - m.box.min.z) * e > 9) continue
      gene.push({ inv, box: m.box, e, nom: nomDe(s.mesh) })
    }
  }
  const p = new Vector3(), q = new Vector3()
  // `mini` : ce qu'il faut pour passer par-dessus ; `plafond` : ce qu'il ne faut pas dépasser pour passer dessous.
  // `large` : ce qu'il faudrait pour que les ailes ouvertes passent aussi par-dessus ce qui est à côté.
  let mini = 0, large = 0, plafond = Infinity, vus = 0
  const serres: Vector3[] = [], aCote: { dessus: number; ici: Vector3 }[] = []
  // Tout près du départ et du but, elle a encore les ailes contre elle.
  const bouts = [points[0], points[points.length - 1]].map((x) => x.clone().applyMatrix4(lieu.matrixWorld))
  for (let i = 1; i < points.length; i++) for (let k = i === 1 ? 0 : 1; k <= 4; k++) {
    p.lerpVectors(points[i - 1], points[i], k / 4).applyMatrix4(lieu.matrixWorld)
    const d = Math.min(...bouts.map((x) => x.distanceTo(p)))
    if (d < 0.1) continue
    const r = 0.18          // le corps, ailes repliées : ce que `contourner` laisse aux petits sauts
    let serre = false
    vus++
    for (const g of gene) {
      q.copy(p).applyMatrix4(g.inv)
      const b = g.box
      const loin = Math.hypot(Math.max(b.min.x - q.x, 0, q.x - b.max.x), Math.max(b.min.z - q.z, 0, q.z - b.max.z)) * g.e
      if (loin > rayon) continue
      const dessus = (b.max.y - q.y) * g.e, dessous = (b.min.y - q.y) * g.e
      if (dessus < 0.1 || dessous > Math.max(haut, mini, large) + corps + 0.1) continue
      // Assez loin des deux bouts pour être déjà en l'air, et assez bas : elle passe par-dessus.
      if (d > 0.25 + dessus && dessus + 0.12 <= HAUT_MAX) {
        if (loin > r) { large = Math.max(large, dessus + 0.12); aCote.push({ dessus: dessus + 0.12, ici: points[i - 1].clone().lerp(points[i], k / 4).setY(0) }) }
        else if (dessus >= 0.45 || d <= 0.3) mini = Math.max(mini, dessus + 0.12)
        else large = Math.max(large, dessus + 0.12)
        continue
      }
      // Un feuillage, une enseigne au-dessus de sa tête : elle vole plus bas et passe dessous.
      if (dessous - corps - 0.05 >= BAS_MIN) { plafond = Math.min(plafond, dessous - corps - 0.05); continue }
      if (loin > r) { serre = true; continue }
      if (d > 0.3 && dessus < 0.45) continue          // un rail, une bordure, un bac : elle a déjà ou encore de la hauteur
      const qui = `${g.nom} ${dessous.toFixed(1)}-${dessus.toFixed(1)} à ${d.toFixed(1)} m`
      genes[qui] = (genes[qui] ?? 0) + 1
      return null
    }
    if (serre) serres.push(points[i - 1].clone().lerp(points[i], k / 4).setY(0))
  }
  if (mini > plafond) return null
  const h = Math.min(plafond, Math.max(haut, mini, Math.min(large, bas)))
  for (const c of aCote) if (c.dessus > h) serres.push(c.ici)          // trop bas pour passer les ailes ouvertes : repliées
  return bas === Infinity && serres.length > 0.7 * vus ? null : { haut: h, serres }
}
/** Pour régler : ce qui a empêché de voler. */
const genes: Record<string, number> = {}

let derniere: Maniere | null = null
let tour = 0
const FORCE = typeof location === 'undefined' ? null : new URLSearchParams(location.hash.slice(1)).get('maniere')

/** Peut-il voler ? Ses ailes à lui, ou de quoi voler sur le dos : posé par la page, ou choisi au vestiaire (ailes, réacteur). */
export function sEnvole(b: Personnage, vie: Vivant): boolean {
  equipementPorte(b, vie)
  return AILES.has(b.fiche.id) || !!vie.equipement
}

/**
 * En route par ces points (au sol) : une envolée s'il y a la distance et la place, sinon les petits sauts. `vole` : la
 * page dit si ce personnage vole ici (dehors, les ailes libres) ; `bas` : sans monter plus haut (en mètres), pour un cadre serré ; `#maniere=sauts` ou `#maniere=vrille` force, pour comparer.
 */
export function enRoute(points: Vector3[], b: Personnage, vie: Vivant, o: { vole: boolean; f?: FormeSaut; pause?: number; maniere?: Maniere; bas?: number }): Trajet {
  // Sans voler : les petits oiseaux sautillent, tous les autres marchent (src/marche.ts).
  const sauts = () => noter(aPied(points, b, vie, o.f ?? VIF, o.pause ?? 0.03))
  if (!sEnvole(b, vie) || !o.vole || FORCE === 'sauts' || points.length < 2 || !b.racine.parent) return sauts()
  let long = 0
  for (let i = 1; i < points.length; i++) long += points[i].distanceTo(points[i - 1])
  if (long < 1) return sauts()
  const envergure = b.fiche.taille * 0.62
  const hauteur = (m: Maniere) => place(points, b.racine.parent!, envergure, FORMES[m].haut, b.fiche.taille, o.bas)
  let m = o.maniere ?? (FORCE as Maniere | null)
  if (!m) {
    const choix: Maniere[] = long < 1.9 ? ['voleter'] : long < 3 ? ['voleter', 'filer', 'planer'] : ['filer', 'planer', 'vrille', 'voleter']
    const reste = choix.length > 1 ? choix.filter((x) => x !== derniere) : choix
    m = reste[tour++ % reste.length]
  }
  let libre = hauteur(m)
  if (!libre) { m = 'voleter'; libre = hauteur(m) }
  if (!libre) return sauts()
  derniere = m
  return noter(new Envolee(points, m, b, vie, libre.haut, libre.serres))
}

/** Pour les robots : combien de trajets de chaque manière depuis l'ouverture de la page. */
const compte: Record<string, number> = {}
if (typeof window !== 'undefined') Object.assign(window, { envolees: compte, genes })
function noter<T extends Trajet>(s: T): T { const m = s instanceof Envolee ? s.maniere : s instanceof Marche ? 'marche' : 'sauts'; compte[m] = (compte[m] ?? 0) + 1; return s }
