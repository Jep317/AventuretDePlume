// Geste commun « tourner une corde » (lot TQ de la nuit de tempête, 21/12 : le nœud d'amarrage du bateau des loutres
// au ponton). Deuxième usage d'une attache par la corde après le radeau des écureuils (lot RS, attache.corde) : il naît
// donc commun. Une corde va d'un BOUT fixé à quelque chose qui bouge (la pince d'amarre du bateau, un tronc) jusqu'à un
// POTEAU (prise « poteau » de l'atelier : centre, axe, rayon, bas, haut — la bitte du ponton, ou un tronc couché).
//   - `Corde` : la corde dessinée par le jeu (un tube qui suit un chemin) : pendante et lovée sur le sol tant qu'elle
//     n'est pas tournée, puis enroulée tour après tour autour du poteau, croisée par-dessus (la clé), serrée (le mou
//     disparaît) ; ou bien lâchée, qui traîne derrière le bateau qui dérive. Elle bouge un peu dans le vent.
//   - `Nouer` : le nœud se fait ÉTAPE par étape (`tour`, `croiser`, `tirer`), chacune animée ; on les ajoute à mesure que
//     l'enfant les demande (`ajouter`), et un nœud mal fait `glisse`. Jamais de geste à dessiner au doigt : Jérémie
//     lui-même restait bloqué (23/12). Ce qui est juste ou faux est dit par les fiches, pas ici.
import { CatmullRomCurve3, Mesh, MeshStandardMaterial, TubeGeometry, Vector3 } from 'three'
import type { Objet } from './tableau'

/** Un poteau où la corde s'enroule, en coordonnées du monde. */
export interface Poteau { centre: Vector3; axe: Vector3; rayon: number; bas: number; haut: number }

/** Le poteau d'un meuble (prise de genre `poteau` de l'atelier : bitte du ponton…), en coordonnées du monde. */
export function poteauDe(o: Objet, nom = 'poteau'): Poteau {
  const p = o.fiche.prises.find((x) => x.genre === 'poteau' && x.nom === nom) as { centre: number[]; axe: number[]; rayon: number; bas: number; haut: number } | undefined
  if (!p) throw new Error(`« ${o.id} » n'a pas de prise « ${nom} » de genre poteau`)
  o.racine.updateMatrixWorld(true)
  const M = o.racine.matrixWorld, s = o.racine.getWorldScale(new Vector3()).x
  const centre = new Vector3(...p.centre).applyMatrix4(M)
  const axe = new Vector3(...p.axe).transformDirection(M).normalize()
  // bas et haut sont donnés le long de l'axe dans le repère de l'objet : on les ramène au centre
  const c = new Vector3(...p.centre).dot(new Vector3(...p.axe).normalize())
  return { centre, axe, rayon: p.rayon * s, bas: (p.bas - c) * s, haut: (p.haut - c) * s }
}

/** Où en est le nœud : tours faits (peut être fractionnaire pendant le geste), clé croisée (0 à 1), corde serrée (0 à 1). */
export interface Noeud { tours: number; croise: number; serre: number }
export type Etape = { genre: 'tour' } | { genre: 'croiser' } | { genre: 'tirer' }

export interface OptionsCorde {
  /** Le rayon de la corde (m). */
  rayon?: number
  couleur?: string
  /** La hauteur du sol où la corde lovée et son bout reposent (les planches). */
  sol?: number
  /** Où la corde est lovée sur le sol avant d'être tournée (x, z) ; par défaut, à côté du poteau. */
  rouleau?: [number, number]
  /** Le bord des planches (z) : quand le bateau est plus bas qu'elles, la corde passe par-dessus au lieu de les traverser. */
  bord?: number
  /** La hauteur de l'eau (pour une corde lâchée qui traîne derrière le bateau). */
  eau?: number
}

export class Corde {
  readonly mesh: Mesh
  noeud: Noeud = { tours: 0, croise: 0, serre: 0 }
  /** `lachee` : la corde ne tient plus au poteau ; elle suit le bout (le bateau qui part) et traîne dans l'eau. */
  lachee = false
  /** Où quelqu'un tient la corde (monde) : lovée avant de la tourner, puis par son bout libre ; null : elle est au sol. */
  tenue: Vector3 | null = null
  private readonly r: number
  private readonly sol: number
  private readonly rouleau: Vector3
  private readonly u = new Vector3()       // du poteau vers le bout, perpendiculaire à l'axe
  private readonly w = new Vector3()
  private vent = 0

  constructor(readonly bout: () => Vector3, readonly poteau: Poteau, readonly o: OptionsCorde = {}) {
    this.r = o.rayon ?? 0.014
    this.sol = o.sol ?? 0
    const P = poteau.centre
    this.rouleau = o.rouleau ? new Vector3(o.rouleau[0], this.sol, o.rouleau[1]) : P.clone().add(new Vector3(0.28, 0, 0.2)).setY(this.sol)
    this.mesh = new Mesh(undefined, new MeshStandardMaterial({ color: o.couleur ?? '#D8BE86', roughness: 0.95, metalness: 0 }))
    this.mesh.castShadow = true
    this.mesh.name = 'corde'
    this.refaire()
  }

  /** Où elle est lovée sur le sol (monde). */
  get pied(): Vector3 { return this.rouleau.clone() }

  /** Le chemin de la corde (monde), du bout fixé (le bateau) à son bout libre. */
  chemin(t = 0): Vector3[] {
    const { centre: C, axe: A, rayon: R, bas, haut } = this.poteau
    const B = this.bout()
    const { tours, croise, serre } = this.noeud
    const ondule = (k: number) => this.vent * 0.04 * Math.sin(t * 3.1 + k * 5)
    // le repère du poteau : u vers le bout (perpendiculaire à l'axe), w à côté
    this.u.copy(B).sub(C).addScaledVector(A, -B.clone().sub(C).dot(A))
    if (this.u.lengthSq() < 1e-6) this.u.set(1, 0, 0)
    this.u.normalize()
    this.w.crossVectors(A, this.u)
    const pts: Vector3[] = []
    if (this.lachee) {
      // lâchée : elle pend du bateau, tombe à l'eau et traîne derrière lui
      const eau = this.o.eau ?? this.sol - 0.3
      const loin = B.clone().sub(C).setY(0).normalize()
      pts.push(B.clone(), B.clone().lerp(new Vector3(B.x, eau, B.z), 0.6).addScaledVector(loin, -0.15))
      for (let i = 1; i <= 5; i++) pts.push(new Vector3(B.x, eau + 0.005, B.z).addScaledVector(loin, -0.25 - i * 0.3).addScaledVector(this.w, Math.sin(t * 1.3 + i) * 0.08))
      return pts
    }
    const tour0 = (a: number, k: number) => {
      // un point de l'hélice : angle a (tours), à la hauteur k (0 = bas, 1 = haut) le long du fût
      const ang = a * Math.PI * 2
      const rr = R + this.r * 0.9
      return C.clone().addScaledVector(A, bas + (haut - bas) * k).addScaledVector(this.u, Math.cos(ang) * rr).addScaledVector(this.w, Math.sin(ang) * rr)
    }
    // du bateau au poteau : le mou pend, il disparaît quand on serre (et un peu quand on tourne)
    const arrivee = tour0(0, 0.15)
    const mou = tours > 0.05 ? 0.22 * (1 - serre) * (1 - Math.min(1, tours) * 0.3) : 0
    if (tours <= 0.05) {
      if (this.tenue) {
        // prise en main : elle pend du bateau jusqu'à la main, et le rouleau pend sous elle
        const H = this.tenue, creux = B.clone().lerp(H, 0.5)
        creux.y += -0.05 + ondule(1)
        pts.push(B.clone(), creux)
        for (let i = 0; i <= 16; i++) {
          const a = (i / 16) * Math.PI * 4, rr = 0.07 - i * 0.0015
          pts.push(H.clone().addScaledVector(this.u, Math.sin(a) * rr).addScaledVector(this.w, (i / 16 - 0.5) * 2 * this.r).add(new Vector3(0, Math.cos(a) * rr - 0.07, 0)))
        }
        return pts
      }
      // pas encore tournée : de la pince du bateau, elle pend jusqu'aux planches et finit lovée près du poteau
      const pied = this.rouleau.clone().lerp(C.clone().setY(this.sol), 0.35)
      const milieu = B.clone().lerp(pied, 0.5)
      milieu.y = Math.min(B.y, this.sol) - 0.18 + ondule(1)
      pts.push(B.clone(), milieu, pied.clone().setY(this.sol + this.r))
      // le rouleau : deux tours à plat
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI * 4, rr = 0.11 - i * 0.003
        pts.push(this.rouleau.clone().add(new Vector3(Math.cos(a) * rr, this.r + (i > 8 ? 2 * this.r : 0), Math.sin(a) * rr)))
      }
      return pts
    }
    const milieu = B.clone().lerp(arrivee, 0.5)
    milieu.y -= mou
    milieu.addScaledVector(this.w, ondule(2) * (1 - serre))
    const zb = this.o.bord
    if (zb !== undefined && B.y < this.sol && (B.z - zb) * (arrivee.z - zb) < 0) {
      const k = (B.z - zb) / (B.z - arrivee.z), x = B.x + (arrivee.x - B.x) * k, y = this.sol + this.r
      const dehors = Math.sign(B.z - zb)
      pts.push(B.clone(), B.clone().lerp(new Vector3(x, y, zb + dehors * 0.03), 0.5), new Vector3(x, y - 0.03, zb + dehors * 0.03), new Vector3(x, y, zb - dehors * 0.03))
    } else pts.push(B.clone(), milieu)
    // les tours autour du fût, en montant
    const n = Math.max(0.05, tours)
    const pas = Math.max(3, Math.round(n * 10))
    for (let i = 0; i <= pas; i++) {
      const a = (i / pas) * n
      pts.push(tour0(a, 0.15 + 0.6 * (a / Math.max(2, n))))
    }
    const fin = pts[pts.length - 1].clone()
    // la clé : le bout passe par-dessus, en croisant la corde, du côté du bateau
    if (croise > 0.02) {
      const dessus = C.clone().addScaledVector(A, haut + this.r * 2)
      pts.push(dessus.clone().addScaledVector(this.w, -R * 0.6).addScaledVector(this.u, R * 0.4 * croise))
      pts.push(dessus.clone().addScaledVector(this.u, (R + 0.03) * croise).addScaledVector(A, -0.01))
      pts.push(tour0(n + 0.5 * croise, 0.55))
    }
    // le bout libre, tenu : il va droit à la main, un peu mou tant qu'on ne tire pas
    if (this.tenue) {
      const d = pts[pts.length - 1], creux = d.clone().lerp(this.tenue, 0.5)
      creux.y -= 0.07 * (1 - serre) + ondule(3) * 0.3
      pts.push(creux, this.tenue.clone())
      return pts
    }
    // le bout libre : il retombe sur les planches, de plus en plus tendu quand on tire
    const dernier = pts[pts.length - 1]
    const loin = this.u.clone().negate().addScaledVector(this.w, 0.4).normalize()
    const posé = dernier.clone().addScaledVector(loin, 0.18 + 0.22 * serre).setY(this.sol + this.r)
    if (serre > 0.02) posé.y = this.sol + this.r + 0.06 * serre
    pts.push(dernier.clone().lerp(posé, 0.5).setY(Math.max(this.sol + this.r, (dernier.y + posé.y) / 2 - 0.03 * (1 - serre))), posé)
    if (serre < 0.6) pts.push(posé.clone().addScaledVector(this.w, 0.12).addScaledVector(loin, 0.05).setY(this.sol + this.r))
    void fin
    return pts
  }

  /** Redessine la corde (après un changement du nœud, ou quand le bout bouge). */
  refaire(t = 0): void {
    const pts = this.chemin(t)
    const courbe = new CatmullRomCurve3(pts, false, 'centripetal')
    const segs = Math.min(220, Math.max(24, Math.round(courbe.getLength() / 0.02)))
    this.mesh.geometry.dispose()
    this.mesh.geometry = new TubeGeometry(courbe, segs, this.r, 6, false)
  }

  /** À chaque image : la corde suit le bout (le bateau tangue) et ondule dans le vent (`vent` de 0 à 1). */
  image(t: number, vent = 0): void {
    this.vent = vent
    this.refaire(t)
  }
}

/** Fait le nœud, une étape après l'autre. */
export class Nouer {
  /** L'étape en cours (index dans `etapes`) ; égale à leur nombre quand le nœud est fini. */
  etape = 0
  private enCours: { t0: number; duree: number; fin: () => void; glisse?: Noeud } | null = null

  constructor(readonly corde: Corde, private etapes: Etape[]) {}

  get fini(): boolean { return this.etape >= this.etapes.length }

  /** Le nœud que montrent les étapes faites et l'étape en cours (`p` de 0 à 1). */
  private montrer(p: number): void {
    const n: Noeud = { tours: 0, croise: 0, serre: 0 }
    this.etapes.forEach((e, i) => {
      const k = i < this.etape ? 1 : i === this.etape ? p : 0
      if (e.genre === 'tour') n.tours += k
      else if (e.genre === 'croiser') n.croise = Math.max(n.croise, k)
      else n.serre = Math.max(n.serre, k)
    })
    this.corde.noeud = n
  }

  /** Recommence (corde lovée), avec ces étapes à faire ; aucune : on les ajoute une à une. */
  defaire(etapes: Etape[] = []): void { this.etapes = [...etapes]; this.etape = 0; this.enCours = null; this.montrer(0) }

  /** Ajoute une étape et la fait. */
  ajouter(e: Etape, duree?: number): Promise<void> { this.etapes.push(e); return this.faire(duree) }

  /** Le nœud ne tient pas : la corde se déroule du poteau ; tenu quand il n'en reste rien. */
  glisser(duree = 1.1): Promise<void> {
    return new Promise((fin) => { this.enCours = { t0: -1, duree, fin, glisse: { ...this.corde.noeud } } })
  }

  /** Fait l'étape en cours, animée ; `duree` en s, horloge de la page. */
  faire(duree = 1.6): Promise<void> {
    if (this.fini) return Promise.resolve()
    return new Promise((fin) => { this.enCours = { t0: -1, duree, fin } })
  }

  /** À chaque image : l'étape en cours avance. */
  image(t: number): void {
    const e = this.enCours
    if (!e) return
    if (e.t0 < 0) e.t0 = t
    const k = Math.min(1, (t - e.t0) / e.duree)
    if (e.glisse) {
      const reste = 1 - k * k
      this.corde.noeud = { tours: e.glisse.tours * reste, croise: 0, serre: 0 }
      if (k >= 1) { this.defaire(); e.fin() }
      return
    }
    this.montrer(k * k * (3 - 2 * k))
    if (k >= 1) { this.enCours = null; this.etape++; this.montrer(0); e.fin() }
  }
}
