// Geste commun « tourner une corde » (lot TQ de la nuit de tempête, 21/12 : le nœud d'amarrage du bateau des loutres
// au ponton). Deuxième usage d'une attache par la corde après le radeau des écureuils (lot RS, attache.corde) : il naît
// donc commun. Une corde va d'un BOUT fixé à quelque chose qui bouge (la pince d'amarre du bateau, un tronc) jusqu'à un
// POTEAU (prise « poteau » de l'atelier : centre, axe, rayon, bas, haut — la bitte du ponton, ou un tronc couché).
//   - `Corde` : la corde dessinée par le jeu (un tube qui suit un chemin) : pendante et lovée sur le sol tant qu'elle
//     n'est pas tournée, puis enroulée tour après tour autour du poteau, croisée par-dessus (la clé), serrée (le mou
//     disparaît) ; ou bien lâchée, qui traîne derrière le bateau qui dérive. Elle bouge un peu dans le vent.
//   - `Nouer` : l'enfant fait le nœud au doigt ou à la souris, en suivant des ÉTAPES (celles qu'Ondine a dessinées :
//     `tour`, `croiser`, `tirer`). Un tour : tourner autour du poteau, dans le sens de l'étape ; croiser : glisser le
//     bout par-dessus, vers le bateau ; tirer : glisser le bout loin du bateau. Seule l'étape en cours répond ; un geste
//     lâché avant la fin revient doucement en arrière (rien ne gronde, rien ne désigne). Ce qui est juste ou faux pour
//     l'histoire (le nœud tient-il la nuit ?) est décidé par le moteur, pas ici.
import { CatmullRomCurve3, Mesh, MeshStandardMaterial, Plane, Raycaster, TubeGeometry, Vector2, Vector3, type PerspectiveCamera } from 'three'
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
export type Etape = { genre: 'tour'; sens?: 1 | -1 } | { genre: 'croiser' } | { genre: 'tirer' }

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

/** L'enfant fait le nœud en suivant les étapes : à brancher sur la toile de la page. */
export class Nouer {
  /** L'étape en cours (index dans `etapes`) ; égale à leur nombre quand le nœud est fini. */
  etape = 0
  private progres = 0                       // de 0 à 1 dans l'étape en cours
  private retour: { de: number; t0: number } | null = null
  private demo: { t0: number; duree: number; fin: () => void } | null = null
  /** Appelé quand une étape est faite (`i`), et à chaque mouvement de l'étape en cours. */
  quandEtape: ((i: number, faite: boolean) => void) | null = null

  constructor(readonly corde: Corde, readonly etapes: Etape[]) {}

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

  /** Recommence (corde lovée). */
  defaire(): void { this.etape = 0; this.progres = 0; this.retour = null; this.montrer(0) }

  /** Fait l'étape en cours d'un coup, animée (une démonstration, ou le robot) ; `duree` en s, horloge de la page. */
  faire(duree = 1.6): Promise<void> {
    if (this.fini) return Promise.resolve()
    return new Promise((fin) => { this.demo = { t0: -1, duree, fin } })
  }

  /** À chaque image : la démonstration, ou le geste lâché trop tôt qui revient doucement. */
  image(t: number): void {
    if (this.demo) {
      if (this.demo.t0 < 0) this.demo.t0 = t
      const k = Math.min(1, (t - this.demo.t0) / this.demo.duree)
      this.progres = k * k * (3 - 2 * k)
      this.montrer(this.progres)
      if (k >= 1) { const f = this.demo.fin; this.demo = null; this.avancer(); f() }
    } else if (this.retour) {
      if (this.retour.t0 < 0) this.retour.t0 = t
      const k = Math.min(1, (t - this.retour.t0) / 0.6)
      this.progres = this.retour.de * (1 - k * k * (3 - 2 * k))
      this.montrer(this.progres)
      if (k >= 1) this.retour = null
    }
  }

  private avancer(): void {
    const i = this.etape
    this.etape++
    this.progres = 0
    this.montrer(0)
    this.quandEtape?.(i, true)
  }

  /** Le geste au doigt ou à la souris sur `toile` : on pose le doigt près du poteau, puis on tourne, on croise ou on
   *  tire selon l'étape. Pendant le geste, la caméra ne bouge pas. Rend de quoi arrêter. */
  saisir(toile: HTMLElement, camera: PerspectiveCamera, orbite?: { enabled: boolean }, marge = 0.4): () => void {
    const rayon = new Raycaster(), ndc = new Vector2()
    const P = this.corde.poteau
    const plan = new Plane().setFromNormalAndCoplanarPoint(P.axe, P.centre.clone().addScaledVector(P.axe, P.haut))
    const surPlan = (e: PointerEvent): Vector3 | null => {
      const b = toile.getBoundingClientRect()
      ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1)
      rayon.setFromCamera(ndc, camera)
      return rayon.ray.intersectPlane(plan, new Vector3())
    }
    const base = () => {
      // u : du poteau vers le bateau ; w : à côté (dans le plan du poteau)
      const B = this.corde.bout().sub(P.centre)
      const u = B.addScaledVector(P.axe, -B.dot(P.axe)).normalize()
      return { u, w: new Vector3().crossVectors(P.axe, u) }
    }
    const angle = (p: Vector3) => { const { u, w } = base(); const d = p.clone().sub(P.centre); return Math.atan2(d.dot(w), d.dot(u)) }
    let prise: { id: number; a: number; cumul: number; depart: Vector3 } | null = null
    const bas = (e: PointerEvent) => {
      if (this.fini || this.demo) return
      const p = surPlan(e)
      if (!p || p.distanceTo(P.centre.clone().addScaledVector(P.axe, P.haut)) > marge) return
      this.retour = null
      prise = { id: e.pointerId, a: angle(p), cumul: 0, depart: p }
      if (orbite) orbite.enabled = false
      toile.setPointerCapture?.(e.pointerId)
      e.stopPropagation()
    }
    const bouge = (e: PointerEvent) => {
      if (!prise || e.pointerId !== prise.id) return
      const p = surPlan(e)
      if (!p) return
      const et = this.etapes[this.etape]
      if (et.genre === 'tour') {
        const a = angle(p)
        let d = a - prise.a
        if (d > Math.PI) d -= Math.PI * 2
        if (d < -Math.PI) d += Math.PI * 2
        prise.a = a
        // sens 1 : dans le sens des aiguilles d'une montre vu d'en haut (axe vers le haut : angle qui diminue)
        prise.cumul += -d * (et.sens ?? 1)
        this.progres = Math.min(1, Math.max(0, prise.cumul / (Math.PI * 2)))
      } else {
        const { u } = base()
        const glisse = p.clone().sub(prise.depart).dot(u) * (et.genre === 'croiser' ? 1 : -1)
        this.progres = Math.min(1, Math.max(0, glisse / (et.genre === 'croiser' ? 0.18 : 0.28)))
      }
      this.montrer(this.progres)
      this.quandEtape?.(this.etape, false)
      if (this.progres >= 1) { this.avancer(); prise = null; if (orbite) orbite.enabled = true }
    }
    const haut = (e: PointerEvent) => {
      if (!prise || e.pointerId !== prise.id) return
      prise = null
      if (orbite) orbite.enabled = true
      if (this.progres > 0) this.retour = { de: this.progres, t0: -1 }
    }
    toile.addEventListener('pointerdown', bas, true)
    toile.addEventListener('pointermove', bouge)
    toile.addEventListener('pointerup', haut)
    toile.addEventListener('pointercancel', haut)
    return () => {
      toile.removeEventListener('pointerdown', bas, true)
      toile.removeEventListener('pointermove', bouge)
      toile.removeEventListener('pointerup', haut)
      toile.removeEventListener('pointercancel', haut)
      if (orbite) orbite.enabled = true
    }
  }

  /** Le centre du poteau à l'écran et son rayon de prise (px) : pour le robot qui fait le nœud comme un doigt. */
  ecran(camera: PerspectiveCamera, toile: HTMLElement): { x: number; y: number; versBout: [number, number] } {
    const P = this.corde.poteau
    const c = P.centre.clone().addScaledVector(P.axe, P.haut)
    const w = toile.clientWidth, h = toile.clientHeight
    const px = (v: Vector3) => { const q = v.clone().project(camera); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h] }
    const [x, y] = px(c)
    const B = this.corde.bout().sub(P.centre)
    const u = B.addScaledVector(P.axe, -B.dot(P.axe)).normalize()
    const [bx, by] = px(c.clone().addScaledVector(u, 0.1))
    return { x, y, versBout: [bx - x, by - y] }
  }
}
