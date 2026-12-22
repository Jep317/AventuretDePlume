// Marcher (commun, 22/12 ; Jérémie : « j'ai même l'impression que les souris sautent […] les oiseaux ça va mais les autres
// doivent marcher », « je veux un ensemble cohérent sur le corps »).
//   - Marche : le même contrat que Sautiller (vie.ts) et Envolee (envolee.ts) : une page donne des points au sol, lit a(t)
//     à chaque image. Le chemin est arrondi, on part et on s'arrête en douceur, on se tourne peu à peu vers où l'on va.
//   - marcher : le corps entier d'une image de marche, d'après `Vivant.marche` (posé par Marche.a, lu par vivre()) : les
//     pieds se posent et se lèvent (ils ne glissent pas : le pas suit la distance parcourue), le bassin monte, descend et
//     passe d'un pied sur l'autre, le buste tourne à l'inverse du bassin, les bras balancent à l'inverse des jambes, la
//     queue et les oreilles suivent avec un temps de retard.
//   - sauter en entier : `Vivant.saut` (posé par Sautiller) : les pattes se replient en l'air et se tendent vers le sol,
//     le corps bascule, les ailes s'écartent pour l'équilibre.
// Tout se déduit des mesures de la fiche (longueur des jambes, largeur du bassin) : rien n'est réglé par personnage.
import { CatmullRomCurve3, Vector3 } from 'three'
import type { Trajet } from './envolee'
import type { Cote, Personnage } from './personnage'
import { Sautiller, VIF, type FormeSaut, type ImageSaut, type Vivant } from './vie'

/** Le corps en marche à cette image. `phase` : en cycles (deux pas) ; `k` : 0 à l'arrêt, 1 en pleine marche ; `pas` : la
 *  longueur d'un pas (m) ; `vire` : la vitesse à laquelle il tourne (rad/s, à gauche si positif). */
export interface PoseMarche { phase: number; k: number; pas: number; vire: number }
/** Le corps pendant un petit saut. `air` : 0 au sol, 1 en l'air ; `u` : où il en est du vol (0 à 1). */
export interface PoseSaut { air: number; u: number }

/** Les petits oiseaux sautillent ; tous les autres marchent. */
export const SAUTILLENT = new Set(['plume', 'margot', 'rubis'])
export const sautille = (b: Personnage): boolean => SAUTILLENT.has(b.fiche.id.replace(/_jeu$|vrai$|bas$|avant$/, ''))

const lisse = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }
const frac = (x: number) => x - Math.floor(x)
/** La part du cycle où un pied est au sol. */
const APPUI = 0.56
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1)

/** Les mesures d'une jambe : sa longueur dépliée, la hauteur de la hanche au-dessus de la cheville, la demi-largeur. */
function jambe(b: Personnage): { l: number; h: number; large: number } {
  const p = b.fiche.pieds.L
  const d = (a: number[], c: number[]) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])
  return { l: d(p.hanche, p.genou) + d(p.genou, p.cheville), h: p.hanche[1] - p.cheville[1], large: Math.abs(p.hanche[0]) }
}
/** Le pas d'un personnage : aussi long que ses jambes le permettent en pliant un peu les genoux. */
export const longueurPas = (b: Personnage): number => 1.02 * jambe(b).l
/** Sa vitesse de marche : au plus `voulue`, au plus 4,4 pas par seconde (les petites pattes trottinent). */
export const vitesseMarche = (b: Personnage, voulue = 0.95): number => Math.min(voulue, 4.4 * longueurPas(b))

/** Aller à pied par ces points : les petits oiseaux en petits sauts, les autres en marchant. */
export const aPied = (points: Vector3[], b: Personnage, vie: Vivant, f: FormeSaut = VIF, pause = 0.03): Trajet =>
  sautille(b) ? new Sautiller(points, f, pause, vie) : new Marche(points, b, vie)

export class Marche implements Trajet {
  readonly duree: number
  private readonly c: CatmullRomCurve3
  private readonly long: number
  private readonly v: number
  private readonly ta: number
  private readonly pas: number
  private lacet: number
  private vire = 0
  private vu = -1
  constructor(points: Vector3[], readonly b: Personnage, readonly vie: Vivant, o: { vitesse?: number } = {}) {
    const pts = points.filter((p, i) => i === 0 || p.distanceTo(points[i - 1]) > 1e-4)
    this.c = new CatmullRomCurve3((pts.length > 1 ? pts : [points[0], points[0].clone().add(new Vector3(0, 0, 1e-3))]).map((p) => p.clone()), false, 'centripetal')
    this.long = pts.length > 1 ? this.c.getLength() : 0
    this.pas = longueurPas(b)
    this.v = vitesseMarche(b, o.vitesse)
    // On part et on s'arrête en un pas environ ; un chemin très court se fait d'un seul élan.
    this.ta = Math.min(0.32, this.long / this.v)
    this.duree = this.long <= 0 ? 0 : this.long / this.v + this.ta
    this.lacet = b.racine.rotation.y
  }

  /** La distance parcourue à l'instant t : on accélère, on va d'un pas égal, on ralentit. */
  private fait(t: number): number {
    const { v, ta, duree: T, long } = this
    if (t <= 0 || long <= 0) return 0
    if (t >= T) return long
    if (t < ta) return (v * t * t) / (2 * ta)
    if (t > T - ta) return long - (v * (T - t) * (T - t)) / (2 * ta)
    return v * (t - ta / 2)
  }

  a(t: number): ImageSaut & { lacet: number; fini: boolean } {
    const fini = t >= this.duree
    const d = this.fait(t), u = this.long > 0 ? d / this.long : 1
    const pos = this.c.getPointAt(Math.min(1, Math.max(0, u)))
    const tan = this.c.getTangentAt(Math.min(0.999, Math.max(0.001, u)))
    // Il se tourne peu à peu vers où il va (au départ, il pivote en faisant son premier pas).
    const dt = this.vu < 0 ? 0 : Math.max(0, Math.min(0.1, t - this.vu))
    this.vu = t
    if (Math.hypot(tan.x, tan.z) > 1e-3 && dt > 0) {
      const vers = Math.atan2(tan.x, tan.z)
      const e = Math.atan2(Math.sin(vers - this.lacet), Math.cos(vers - this.lacet))
      const pasLacet = e * Math.min(1, dt * 9)
      this.lacet += pasLacet
      this.vire += (pasLacet / dt - this.vire) * Math.min(1, dt * 8)
    }
    const k = lisse(d / (0.9 * this.pas)) * lisse((this.long - d) / (0.9 * this.pas))
    this.vie.marche = fini ? null : { phase: d / (2 * this.pas), k, pas: this.pas, vire: this.vire }
    return { pos, accroupi: 0, enLair: false, lacet: this.lacet, fini }
  }
}

/** Où va un pied (par rapport à sa place de repos, repère du personnage) et de combien sa pointe baisse. */
function pied(u: number, e: number, leve: number): { ou: Vector3; pointe: number } {
  if (u < APPUI) {
    // Au sol : le talon touche, le pied se met à plat, puis le talon se lève pour pousser.
    const s = u / APPUI, pousse = lisse((s - 0.72) / 0.28)
    return { ou: new Vector3(0, 0.25 * leve * pousse, e * (1 - 2 * s)), pointe: -0.22 * (1 - lisse(s / 0.18)) + 0.4 * pousse }
  }
  // En l'air : il se lève, passe devant, et se présente par le talon.
  const w = (u - APPUI) / (1 - APPUI)
  return { ou: new Vector3(0, leve * (0.25 * (1 - lisse(w / 0.3)) + Math.sin(Math.PI * w) ** 0.8), e * (2 * lisse(w) - 1)), pointe: 0.4 + (-0.22 - 0.4) * lisse(w) + 0.15 * Math.sin(Math.PI * w) }
}

/**
 * Le corps entier d'une image de marche. À appeler après Personnage.mouvoir (les gestes restent par-dessous) et à la
 * place de poserPieds().
 */
export function marcher(b: Personnage, m: PoseMarche): void {
  const { l, h, large } = jambe(b)
  const k = m.k, p = m.phase, tour = 2 * Math.PI * p
  const e = APPUI * m.pas * k
  // Le bassin descend assez pour que la jambe arrière reste un peu pliée, et rebondit deux fois par cycle : au plus haut
  // quand il passe au-dessus du pied d'appui, au plus bas quand les deux pieds touchent.
  const plie = Math.max(0, h - Math.sqrt(Math.max(0, (0.965 * l) ** 2 - e * e)))
  const rebond = (0.3 * plie + 0.012 * l) * k
  const milieu = tour - Math.PI * APPUI          // 0 quand le pied gauche porte tout le poids
  const cote = Math.cos(milieu)
  b.decalerBassin(new Vector3(0.34 * large * k * cote, -plie - rebond + rebond * Math.cos(2 * milieu), 0.02 * l * k))
  // Le bassin tourne avec la jambe qui avance et penche du côté du pied levé ; il s'incline dans les virages.
  const vire = Math.max(-0.13, Math.min(0.13, m.vire * 0.045)) * k
  b.ajouter('hips', Y, -0.13 * k * Math.cos(tour))
  b.ajouter('hips', Z, 0.05 * k * cote - vire)
  b.ajouter('hips', X, 0.05 * k)
  // Le buste et les épaules à l'inverse, pour que la tête reste droite.
  b.ajouter('chest', Y, 0.2 * k * Math.cos(tour - 0.25))
  b.ajouter('chest', Z, -0.045 * k * cote)
  b.ajouter('chest', X, 0.035 * k * (1 + Math.cos(2 * milieu - 0.6)))
  b.ajouter('head', X, -0.03 * k * Math.cos(2 * milieu - 1.1))
  b.racine.updateMatrixWorld(true)
  b.poserPieds({ L: pied(frac(p), e, 0.3 * l * k), R: pied(frac(p + 0.5), e, 0.3 * l * k) })
  // Les bras balancent à l'inverse des jambes, le coude plie quand la main passe devant.
  const bras = 0.4 * k * Math.cos(tour - 0.35)
  for (const c of ['L', 'R'] as Cote[]) {
    const s = c === 'L' ? 1 : -1, [haut, avant] = b.fiche.bras[c].os
    b.ajouter(haut, X, s * bras)
    b.ajouter(avant, X, -k * (0.14 + 0.36 * Math.max(0, -s * bras / (0.4 * k + 1e-6))))
  }
  // Ce qui suit avec un temps de retard : la queue, les oreilles.
  b.ajouter('tail', Y, 0.3 * k * Math.cos(tour - 1.3))
  b.ajouter('tail', X, 0.1 * k * Math.cos(2 * milieu - 1.5))
  for (const o of ['earL', 'earR']) b.ajouter(o, X, 0.09 * k * Math.cos(2 * milieu - 1.6))
  b.racine.updateMatrixWorld(true)
}

/**
 * Le corps entier pendant un petit saut : les pattes se replient puis se tendent vers le sol, le corps bascule vers
 * l'avant au départ et se redresse pour se poser, la queue fait balancier. À appeler après mouvoir, à la place de
 * poserPieds(). (Les ailes qui s'écartent sont une couche « battre » donnée par vivre().)
 */
export function bondir(b: Personnage, s: PoseSaut): void {
  const { l } = jambe(b)
  const a = s.air, u = s.u
  const replie = Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.8 * a
  const bascule = a * (0.2 * (1 - lisse(u / 0.55)) - 0.14 * lisse((u - 0.5) / 0.4) * (1 - lisse((u - 0.92) / 0.08)))
  b.ajouter('hips', X, bascule)
  b.ajouter('chest', X, 0.4 * bascule)
  b.ajouter('head', X, -0.9 * bascule)
  b.ajouter('tail', X, -1.6 * bascule + 0.25 * a * Math.sin(Math.PI * u))
  b.racine.updateMatrixWorld(true)
  // Les pattes traînent en arrière en quittant le sol, puis passent devant pour se recevoir.
  const z = l * a * (-0.35 * (1 - lisse(u / 0.5)) + 0.3 * lisse((u - 0.45) / 0.45)) * Math.sin(Math.PI * Math.min(1, u * 1.05))
  const cible = (dec: number) => ({ ou: new Vector3(0, 0.42 * l * replie, z + dec * l * a * 0.06), pointe: a * (0.55 * (1 - lisse(u / 0.45)) - 0.3 * lisse((u - 0.55) / 0.4)) })
  b.poserPieds({ L: cible(1), R: cible(-1) })
  b.racine.updateMatrixWorld(true)
}
