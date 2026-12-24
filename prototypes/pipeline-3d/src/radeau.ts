// Le radeau des écureuils (lot RS, solution C du pont), propre à la berge aux saules : ses états (ceux du moteur,
// histoire/pont.ts : radeau.troncs 0 à 5 ; le plan en demande quatre, radeau.attache, radeau = « au-ponton »), la poussée jusqu'à l'eau (avancée
// donnée par le geste commun « maintenir », src/maintenir.ts) et la dérive jusqu'au débarcadère de la rive est.
//   vide, troncs-1…5 : les troncs posés sur le chantier (les autres restent au tas, bien empilés) ;
//   attache          : les deux attaches (corde du Capitaine, ou lianes des écureuils) ;
//   a-l-eau          : poussé dans l'eau, il flotte et DÉRIVE un peu vers l'aval en traversant (trajet()) ;
//   au-ponton        : amarré au débarcadère de la rive est (il y reste pour les traversées suivantes).
// La traversée retour (rive est → berge) est le même trajet à l'envers (`traverser(u, 'ouest')`).
import { CatmullRomCurve3, Group, Quaternion, Vector3 } from 'three'
import type { Objet } from './tableau'

export const ETATS_RADEAU = ['vide', 'troncs-1', 'troncs-2', 'troncs-3', 'troncs-4', 'troncs-5', 'attache', 'a-l-eau', 'au-ponton'] as const
export type EtatRadeau = (typeof ETATS_RADEAU)[number]
/** Les places du chantier : une de plus que ce que demande le plan. */
export const PLACES_CHANTIER = 5
/** Pour combien de troncs les attaches sont dessinées (atelier : _berge.N), et le radeau du plan. */
export const TRONCS_DU_RADEAU = 4
export type Attache = 'corde' | 'lianes'

/** Le n-ième tronc posé va à la place 5 - n : le bord de l'eau d'abord. Plume pose depuis la berge, sans marcher sur les troncs déjà là. */
export const placeDuRang = (n: number): number => 5 - n

const RAIL_H = 0.1            // atelier/objets/_berge.py
const TRONC_R = 0.085
const ENFONCE = 0.07          // de combien les troncs sont dans l'eau quand il flotte

export class Radeau {
  readonly groupe = new Group()
  /** Le radeau sur l'eau ou au chantier ; où il est le long de la traversée (0 : au départ, 1 : au débarcadère). */
  etat: EtatRadeau = 'vide'
  attache: Attache = 'corde'
  /** Combien de troncs a le radeau une fois attaché. */
  nombre = TRONCS_DU_RADEAU
  private poussee = 0
  private u = 0
  /** Les places du tas, du bas vers le haut : le tas reste empilé, quel que soit le tronc pris. */
  private readonly tas: { p: Vector3; q: Quaternion; parent: Group | null }[]
  private readonly depart: Vector3
  private readonly courbe: CatmullRomCurve3
  private readonly qChantier: Quaternion
  private readonly qPonton: Quaternion

  /** `niveau(z)` : la hauteur de l'eau ; `chantier`, `debarcadere` : les meubles ; `troncs` : ceux du tas. */
  constructor(readonly chantier: Objet, readonly debarcadere: Objet, readonly troncs: Objet[], readonly attaches: Record<Attache, Objet>, readonly niveau: (z: number) => number) {
    chantier.racine.updateMatrixWorld(true)
    chantier.racine.parent!.add(this.groupe)
    this.groupe.position.copy(chantier.position)
    this.groupe.quaternion.copy(chantier.tour)
    this.qChantier = chantier.tour.clone()
    this.tas = troncs.map((t) => ({ p: t.position.clone(), q: t.tour.clone(), parent: t.racine.parent as Group }))
    for (const a of Object.values(attaches)) { this.groupe.add(a.racine); a.position.set(0, RAIL_H, 0); a.tour.identity() }
    // Pas d'attaches tant que rien n'est attaché : elles flottaient au-dessus du chantier vide, et disaient la suite (23/12).
    for (const a of Object.values(attaches)) a.racine.visible = false
    // Le départ sur l'eau : 1,1 m plus loin que le milieu du chantier (vers l'eau, +x du chantier).
    const devant = new Vector3(1, 0, 0).applyQuaternion(this.qChantier)
    this.depart = chantier.position.clone().addScaledVector(devant, 1.25)
    this.depart.y = niveau(this.depart.z) - ENFONCE - RAIL_H
    // L'arrivée : la place « radeau » du débarcadère.
    const pl = debarcadere.fiche.places?.radeau
    debarcadere.racine.updateMatrixWorld(true)
    const fin = new Vector3(pl?.en[0] ?? 0, 0, pl?.en[1] ?? 0).applyMatrix4(debarcadere.racine.matrixWorld)
    fin.y = niveau(fin.z) - ENFONCE - RAIL_H
    // La dérive : le courant l'emporte un peu vers l'aval au milieu, puis il remonte le long du ponton.
    const milieu = this.depart.clone().lerp(fin, 0.5).add(new Vector3(0, 0, 1.1))
    milieu.y = niveau(milieu.z) - ENFONCE - RAIL_H
    const presque = fin.clone().add(new Vector3(-0.5, 0, 0.6))
    presque.y = niveau(presque.z) - ENFONCE - RAIL_H
    this.courbe = new CatmullRomCurve3([this.depart.clone(), milieu, presque, fin], false, 'centripetal')
    // Amarré : les troncs le long du ponton (le chantier a ses troncs le long de z ; le ponton va vers l'ouest)
    this.qPonton = debarcadere.tour.clone()
  }

  /** Montre un état (et la sorte d'attache). */
  montrer(etat: EtatRadeau, attache: Attache = this.attache): void {
    this.etat = etat
    this.attache = attache
    const i = ETATS_RADEAU.indexOf(etat)
    const n = i > PLACES_CHANTIER ? this.nombre : i
    this.troncs.forEach((t, k) => (k < n ? this.poser(t, placeDuRang(k + 1)) : this.auTas(t, k - n)))
    for (const [nom, a] of Object.entries(this.attaches)) a.racine.visible = i > PLACES_CHANTIER && nom === attache
    // l'attache est faite pour quatre troncs : on la règle sur ceux qui sont là (posés à partir du bord de l'eau)
    const pas = this.place(2).x - this.place(1).x
    for (const a of Object.values(this.attaches)) { a.racine.scale.x = n > 0 ? n / TRONCS_DU_RADEAU : 1; a.position.x = ((TRONCS_DU_RADEAU - Math.max(1, n)) / 2) * pas }
    this.poussee = 0
    this.u = etat === 'au-ponton' ? 1 : 0
    this.placer(0)
  }

  /** Pousser (le geste « maintenir ») : p de 0 (au chantier) à 1 (il flotte au départ de la traversée). */
  pousser(p: number): void {
    this.poussee = Math.max(0, Math.min(1, p))
    this.placer(0)
  }

  /** Où il en est de la traversée (0 : départ, 1 : au débarcadère) ; `sens` ouest : retour vers la berge. */
  traverser(u: number, sens: 'est' | 'ouest' = 'est'): void {
    this.u = Math.max(0, Math.min(1, sens === 'est' ? u : 1 - u))
  }

  /** La durée d'une traversée (s) : elle dérive lentement. */
  static readonly DUREE = 11

  /** L'image à l'instant t : il tangue un peu dès qu'il est sur l'eau. */
  placer(t: number): void {
    const g = this.groupe
    const surEau = this.etat === 'a-l-eau' || this.etat === 'au-ponton'
    if (!surEau && this.poussee === 0) {
      g.position.copy(this.chantier.position)
      g.quaternion.copy(this.qChantier)
      return
    }
    if (!surEau) {
      // Poussé le long des rondins, puis il glisse dans l'eau (il bascule un peu, nez en bas, puis se remet à plat).
      const p = this.poussee, glisse = Math.min(1, p / 0.7), tombe = Math.max(0, (p - 0.7) / 0.3)
      const s = this.chantier.position.clone().lerp(this.depart, glisse * 0.55 + tombe * 0.45)
      s.y = this.chantier.position.y + (this.depart.y - this.chantier.position.y) * tombe ** 1.5
      g.position.copy(s)
      g.quaternion.copy(this.qChantier).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -0.18 * Math.sin(Math.PI * tombe)))
      return
    }
    const u = this.u, e = u * u * (3 - 2 * u)
    const p = this.courbe.getPointAt(e)
    g.position.copy(p)
    g.position.y = this.niveau(p.z) - ENFONCE - RAIL_H + 0.012 * Math.sin(t * 2.1) + 0.006 * Math.sin(t * 3.7 + 1)
    // il tourne un peu en dérivant, puis se range le long du ponton
    const q = this.qChantier.clone().slerp(this.qPonton, e)
    q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.5 * Math.sin(Math.PI * e)))
    q.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.025 * Math.sin(t * 1.7)))
    q.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), 0.02 * Math.sin(t * 1.3 + 2)))
    g.quaternion.copy(q)
  }

  /** Le dessus du radeau, au milieu (monde) : où se tiennent Plume et les écureuils pendant la traversée. */
  dessus(): Vector3 {
    this.groupe.updateMatrixWorld(true)
    return new Vector3(0, RAIL_H + 2 * TRONC_R, 0).applyMatrix4(this.groupe.matrixWorld)
  }

  /** Le milieu d'une place du chantier (0 : côté berge, 4 : côté eau), dans le repère du radeau. */
  place(k: number): Vector3 { return new Vector3(...this.chantier.fiche.prises.find((x) => x.nom === `place.${k}`)!.centre) }

  /** Rend le dernier tronc posé au tas : à jouer de 0 (sur le chantier) à 1 (au tas), en l'air entre les deux. */
  rendre(): (k: number) => void {
    const n = ETATS_RADEAU.indexOf(this.etat), t = this.troncs[n - 1]
    t.racine.updateWorldMatrix(true, false)
    const p0 = t.racine.getWorldPosition(new Vector3()), q0 = t.racine.getWorldQuaternion(new Quaternion())
    this.troncs.push(...this.troncs.splice(n - 1, 1))          // en haut du tas
    this.montrer(ETATS_RADEAU[n - 1])
    const parent = t.racine.parent!, { p, q } = this.tas[this.troncs.length - n]
    const de = parent.worldToLocal(p0), dq = parent.getWorldQuaternion(new Quaternion()).invert().multiply(q0)
    return (k) => {
      const e = k * k * (3 - 2 * k)
      t.position.lerpVectors(de, p, e)
      t.position.y += 0.45 * Math.sin(Math.PI * k)
      t.tour.slerpQuaternions(dq, q, e)
    }
  }

  /** Prend au tas le tronc `t`, le n-ième du radeau. Celui du haut descend à sa place (rien ne reste en l'air) : à jouer de
   *  0 à 1, une fois `t` soulevé. */
  prendre(t: Objet, n: number): (k: number) => void {
    const i = this.troncs.indexOf(t), haut = this.troncs[this.troncs.length - 1]
    this.troncs.pop()
    if (haut !== t) this.troncs[i] = haut
    this.troncs.splice(n - 1, 0, t)
    if (haut === t) return () => {}
    const p = haut.position.clone(), q = haut.tour.clone(), a = this.tas[i - (n - 1)]
    return (k) => { haut.position.lerpVectors(p, a.p, k * k); haut.tour.slerpQuaternions(q, a.q, k) }
  }

  private poser(t: Objet, k: number): void {
    this.groupe.add(t.racine)
    t.position.copy(this.place(k))
    t.tour.setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2)        // la longueur du tronc (x) le long du chantier (z)
  }

  private auTas(t: Objet, i: number): void {
    const d = this.tas[i]
    d.parent?.add(t.racine)
    t.position.copy(d.p)
    t.tour.copy(d.q)
  }
}
