// Du geste demandé à l'image : où se dessinent le corps, les bras et les pattes d'un pantin.
//
// Rien ici ne sait ce que joue la scène. On reçoit une pose (où est le corps, de combien il penche,
// où doivent aller les paumes et les pieds dans la pièce) et l'on rend la figure à dessiner, en
// mètres dans l'image (x vers la droite, y vers le haut). Les segments d'un bras ont une longueur
// fixe : si la cible est trop loin, la main ne l'atteint pas et l'écart est rendu tel quel.
import { K, SIGNE, type Cote, type Pantin } from './corps2d'

export interface V3 { x: number; y: number; z: number }
export type P2 = [number, number]

export interface PoseP {
  /** Le point au sol sous le milieu du corps, quand il est droit. */
  x: number
  z: number
  /** Hauteur de ce point (un saut, un siège). */
  leve: number
  /** Bascule dans le plan de l'image, positive vers la droite, autour du point `pivot` (décalage en x). */
  roule: number
  pivot: number
  /** 1 au naturel ; moins quand le corps se tasse. */
  ecrase: number
  /** Cibles des paumes dans la pièce ; `null` : le bras pend. */
  mainL: V3 | null
  mainR: V3 | null
  fermeL: number
  fermeR: number
  /** 0 : le coude plie de son côté habituel ; 1 : de l'autre. */
  coudeL: number
  coudeR: number
  /**
   * Côté du coude imposé pour ce geste : 1 ou -1, à gauche ou à droite de la ligne épaule → main.
   * Absent : la règle du pôle décide (voir `figure`). Posé par la boucle de reparer.ts.
   */
  plieL?: number | null
  plieR?: number | null
  /** Le meuble au-dessus duquel la main s'est avancée (le bras se dessine alors devant lui). */
  surL: string | null
  surR: string | null
  /** Les semelles, dans la pièce. */
  piedL: V3
  piedR: V3
  /** Où vont les yeux, de -1 à 1 dans chaque sens. */
  regard: P2
  clin: number
}

export interface Figure {
  /** Matrice du repère du corps (mètres, y vers le haut, origine au sol) vers l'image : x' = a x + c y + e, y' = b x + d y + f. */
  m: [number, number, number, number, number, number]
  centre: P2
  epaule: Record<Cote, P2>
  coude: Record<Cote, P2>
  paume: Record<Cote, P2>
  /** La paume dans la pièce (à la profondeur de sa cible). */
  paumeMonde: Record<Cote, V3>
  cible: Record<Cote, V3>
  /** Distance entre la paume et sa cible, dans l'image. */
  ecart: Record<Cote, number>
  /** Longueur dessinée de chaque segment rapportée à sa vraie longueur (1 = intact). */
  bras: Record<Cote, number>
  hanche: Record<Cote, P2>
  cheville: Record<Cote, P2>
  /** Longueur demandée à la patte, rapportée à ce dont elle dispose. */
  jambe: Record<Cote, number>
}

export const v3 = (x: number, y: number, z: number): V3 => ({ x, y, z })
export const image = (p: V3): P2 => [p.x, p.y - K * p.z]
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const smooth = (k: number) => {
  const c = clamp(k, 0, 1)
  return c * c * (3 - 2 * c)
}
export const mixV = (a: V3, b: V3, k: number): V3 => v3(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k))

/** Un point du repère du corps, placé dans le plan du personnage (x et y de la pièce). */
export function duCorps(pose: PoseP, bx: number, by: number): P2 {
  const c = Math.cos(pose.roule)
  const s = Math.sin(pose.roule)
  const dx = bx - pose.pivot
  const y = by * pose.ecrase
  return [pose.x + pose.pivot + dx * c + y * s, pose.leve - dx * s + y * c]
}

export function epauleMonde(P: Pantin, pose: PoseP, cote: Cote): V3 {
  const [x, y] = duCorps(pose, SIGNE[cote] * P.epaule.x, P.epaule.y)
  return v3(x, y, pose.z)
}

/** Où pend la main quand le bras ne fait rien : sous l'épaule, à peine écartée, quel que soit le penché. */
export function reposMain(P: Pantin, pose: PoseP, cote: Cote): V3 {
  const e = epauleMonde(P, pose, cote)
  const L = P.bras[0] + P.bras[1]
  return v3(e.x + SIGNE[cote] * 0.16 * L, e.y - 0.955 * L, pose.z)
}

/** Debout, immobile, les pieds à plat sous les hanches. */
export function debout(P: Pantin, x: number, z: number): PoseP {
  return {
    x, z, leve: 0, roule: 0, pivot: 0, ecrase: 1,
    mainL: null, mainR: null, fermeL: 0, fermeR: 0, coudeL: 0, coudeR: 0, surL: null, surR: null,
    piedL: v3(x - P.hanche.x, 0, z), piedR: v3(x + P.hanche.x, 0, z),
    regard: [0, 0], clin: 0,
  }
}

export const copie = (p: PoseP): PoseP => ({
  ...p,
  mainL: p.mainL && { ...p.mainL },
  mainR: p.mainR && { ...p.mainR },
  piedL: { ...p.piedL },
  piedR: { ...p.piedR },
  regard: [p.regard[0], p.regard[1]],
})

const COTES: Cote[] = ['L', 'R']

export function figure(P: Pantin, pose: PoseP): Figure {
  const c = Math.cos(pose.roule)
  const s = Math.sin(pose.roule)
  const e = pose.x + pose.pivot - pose.pivot * c
  const f = pose.leve + pose.pivot * s - K * pose.z
  const m: Figure['m'] = [c, -s, s * pose.ecrase, c * pose.ecrase, e, f]
  const pt = (bx: number, by: number): P2 => [m[0] * bx + m[2] * by + m[4], m[1] * bx + m[3] * by + m[5]]
  const fig = { m, centre: pt(0, P.corps.cy) } as Figure
  fig.epaule = {} as Figure['epaule']
  fig.coude = {} as Figure['coude']
  fig.paume = {} as Figure['paume']
  fig.paumeMonde = {} as Figure['paumeMonde']
  fig.cible = {} as Figure['cible']
  fig.ecart = {} as Figure['ecart']
  fig.bras = {} as Figure['bras']
  fig.hanche = {} as Figure['hanche']
  fig.cheville = {} as Figure['cheville']
  fig.jambe = {} as Figure['jambe']
  const [l1, l2] = P.bras
  for (const k of COTES) {
    const sg = SIGNE[k]
    const S = pt(sg * P.epaule.x, P.epaule.y)
    const cible = (k === 'L' ? pose.mainL : pose.mainR) ?? reposMain(P, pose, k)
    const T = image(cible)
    let dx = T[0] - S[0]
    let dy = T[1] - S[1]
    const d0 = Math.hypot(dx, dy) || 1e-6
    const d = clamp(d0, Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-5)
    dx /= d0
    dy /= d0
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a))
    // De quel côté plie le coude : vers l'extérieur quand la main est plus bas que l'épaule ou
    // passe devant le corps, vers le bas quand elle se tend sur le côté, jamais vers le visage.
    // Entre les deux (main tendue de côté, un peu vers le bas) le bras est presque droit : c'est
    // là que le coude change de côté, en traversant la ligne du bras au lieu de sauter.
    const px = -dy
    const py = dx
    const pole = px * sg * 0.82 + py * -0.57
    const impose = k === 'L' ? pose.plieL : pose.plieR
    const sens = impose ?? clamp(pole / 0.3, -1, 1) * (1 - 2 * (k === 'L' ? pose.coudeL : pose.coudeR))
    const coude: P2 = [S[0] + dx * a + px * h * sens, S[1] + dy * a + py * h * sens]
    const paume: P2 = [S[0] + dx * d, S[1] + dy * d]
    fig.epaule[k] = S
    fig.coude[k] = coude
    fig.paume[k] = paume
    fig.cible[k] = cible
    fig.ecart[k] = Math.hypot(paume[0] - T[0], paume[1] - T[1])
    fig.bras[k] = Math.min(Math.hypot(coude[0] - S[0], coude[1] - S[1]) / l1, Math.hypot(paume[0] - coude[0], paume[1] - coude[1]) / l2)
    fig.paumeMonde[k] = v3(paume[0], paume[1] + K * cible.z, cible.z)
    const pied = k === 'L' ? pose.piedL : pose.piedR
    const H = pt(sg * P.hanche.x, P.hanche.y)
    const C: P2 = [pied.x, pied.y + P.cheville - K * pied.z]
    fig.hanche[k] = H
    fig.cheville[k] = C
    fig.jambe[k] = Math.hypot(C[0] - H[0], C[1] - H[1]) / P.jambe
  }
  return fig
}
