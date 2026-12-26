import { Vector3 } from 'three'
import type { Personnage } from '../../prototypes/pipeline-3d/src/personnage'

/**
 * La pose d'une image, en langage de dessin animé : tout part de zéro (debout, au repos) et s'ajoute.
 * Un numéro (numeros.ts) remplit une Pose à l'instant t ; l'acteur (acteur.ts) la joue sur le squelette.
 * Angles en radians, distances en mètres (une mascotte mesure environ 0,8 m).
 */
export interface Bras {
  /** Levé sur le côté (0 : le long du corps, 1,2 : à l'horizontale, 2,4 : en l'air). */
  cote: number
  /** Levé vers l'avant (1,5 : à l'horizontale). */
  avant: number
  /** Le coude plié. */
  pli: number
}
export class Pose {
  x = 0
  y = 0
  z = 0
  /** Le corps entier, autour du ventre : salto (rx), toupie (ry), roue (rz). */
  rx = 0
  ry = 0
  rz = 0
  /** Écrasé (négatif) ou étiré (positif) : le volume est gardé. */
  q = 0
  /** Largeur en plus, sans toucher à la hauteur (ventre gonflé). */
  large = 0
  accroupi = 0
  buste = { x: 0, y: 0, z: 0 }
  tete = { x: 0, y: 0, z: 0 }
  /** La tête gonfle (joues pleines). */
  grosseTete = 0
  L: Bras = { cote: 0, avant: 0, pli: 0 }
  R: Bras = { cote: 0, avant: 0, pli: 0 }
  /** Jambes lancées vers l'avant (elles quittent alors le sol). */
  jambes = { L: 0, R: 0 }
  /** Oreilles, aigrettes, antenne : positif, dressées et écartées ; `bout` : le bout qui retombe. */
  oreilles = 0
  bout = 0
  queue = { x: 0, y: 0 }
  ailes = 0
  /** Les flammes de la fusée portée au dos, en plus de leur longueur au repos. */
  flamme = 0
  /**
   * Le chapeau, décalé de sa place sur la tête (0 partout : posé), et `prise` : la main droite va le tenir (0 à 1).
   * Il penche (rx, rz) autour de cette main, et tourne (ry) sur lui-même.
   */
  chapeau = { prise: 0, x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }
  bouche = 0
  /** 0 : ouverts, 1 : fermés. */
  yeux = 0
  humeur: Record<string, number> = {}
  /** Où regarder (repère de l'acteur) ; sinon la cible donnée par la scène. */
  regard: Vector3 | null = null

  bras(b: Partial<Bras>, poids = 1): this {
    for (const c of ['L', 'R'] as const) for (const k of ['cote', 'avant', 'pli'] as const) this[c][k] += (b[k] ?? 0) * poids
    return this
  }
  joie(k: number): this {
    this.humeur.content = Math.max(this.humeur.content ?? 0, k)
    return this
  }
}

const X = new Vector3(1, 0, 0)
const Y = new Vector3(0, 1, 0)
const Z = new Vector3(0, 0, 1)
const ax = new Vector3()

/** Joue sur le squelette ce qui vient des os (le reste, corps entier, est à l'acteur). */
export function poserOs(b: Personnage, p: Pose): void {
  b.ajouter('chest', X, p.buste.x)
  if (p.buste.y) b.ajouter('chest', Y, p.buste.y)
  if (p.buste.z) b.ajouter('chest', Z, p.buste.z)
  for (const [n, s] of [['L', 1], ['R', -1]] as const) {
    const m = p[n]
    const h = b.fiche.bras[n].charniere
    if (m.pli) b.ajouter('foreArm' + n, ax.set(h[0], h[1], h[2]), m.pli)
    if (m.cote) b.ajouter('upperArm' + n, Z, s * m.cote)
    if (m.avant) b.ajouter('upperArm' + n, X, -m.avant)
    if (p.oreilles) b.ajouter('ear' + n, Z, -s * p.oreilles)
    if (p.bout) b.ajouter('oreille2' + n, X, p.bout)
    if (p.ailes) b.ajouter('aile' + n, Y, s * p.ailes)
  }
  if (p.oreilles || p.bout) b.ajouter('antenne', Z, p.oreilles + p.bout)
  if (p.queue.y) for (const [o, k] of [['tail', 1], ['queue2', 0.7], ['queue3', 0.7]] as const) b.ajouter(o, Y, p.queue.y * k)
  if (p.queue.x) for (const [o, k] of [['tail', 1], ['queue2', 0.5], ['queue3', 0.5]] as const) b.ajouter(o, X, p.queue.x * k)
}

/** La tête, après le regard ; les jambes lancées, après les pieds au sol. */
export function poserTete(b: Personnage, p: Pose): void {
  if (p.tete.x) b.ajouter('head', X, p.tete.x)
  if (p.tete.y) b.ajouter('head', Y, p.tete.y)
  if (p.tete.z) b.ajouter('head', Z, p.tete.z)
  b.os.head.scale.set(1 + p.grosseTete * 1.15, 1 + p.grosseTete * 0.5, 1 + p.grosseTete)
  for (const n of ['L', 'R'] as const) if (p.jambes[n]) b.ajouter('thigh' + n, X, -p.jambes[n])
}

// ─── Les courbes ─────────────────────────────────────────────────────────────
export const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** De 0 à 1 entre a et b, en douceur. */
export const pas = (t: number, a: number, b: number) => {
  const u = borne((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
/** Monte entre a et b, tient, redescend entre c et d. */
export const plateau = (t: number, a: number, b: number, c: number, d: number) => pas(t, a, b) * (1 - pas(t, c, d))
/** Une cloche entre a et b (0 aux bords, 1 au milieu). */
export const cloche = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)))
/** Un ressort qui part à t0 et s'amortit : pour les réceptions, les oreilles, la gelée. */
export const ressort = (t: number, t0: number, vite = 14, frein = 5) => (t < t0 ? 0 : Math.exp(-(t - t0) * frein) * Math.sin((t - t0) * vite))
/** Dépasse un peu sa cible avant de s'y poser. */
export const elastique = (t: number, a: number, b: number) => {
  const u = borne((t - a) / (b - a))
  return u === 0 || u === 1 ? u : 1 - Math.pow(2, -9 * u) * Math.cos(u * 8.4)
}

/** Un saut de dessin animé de `a` à `b` : il se tasse, s'étire, vole, s'écrase et tremble. Rend la phase de vol (0 à 1). */
export function saut(p: Pose, t: number, a: number, b: number, haut: number): number {
  const elan = Math.min(0.22, (b - a) * 0.28)
  p.accroupi += 0.75 * plateau(t, a, a + elan * 0.8, a + elan, a + elan + 0.08)
  p.q -= 0.12 * plateau(t, a, a + elan * 0.8, a + elan, a + elan + 0.05)
  const d = a + elan
  const u = borne((t - d) / (b - d))
  p.y += 4 * haut * u * (1 - u)
  p.q += 0.16 * cloche(t, d, d + (b - d) * 0.5) + 0.05 * cloche(t, d + (b - d) * 0.6, b)
  p.q -= 0.24 * cloche(t, b, b + 0.16) - 0.07 * ressort(t, b + 0.14, 22, 8)
  p.accroupi += 0.5 * plateau(t, b - 0.03, b + 0.04, b + 0.1, b + 0.28)
  p.oreilles += 0.35 * cloche(t, d, b) - 0.4 * ressort(t, b, 20, 6)
  p.bout -= 0.7 * cloche(t, d, d + (b - d) * 0.5) - 0.9 * cloche(t, d + (b - d) * 0.5, b + 0.1) + 0.5 * ressort(t, b + 0.1, 18, 6)
  p.ailes += 0.5 * Math.sin(t * 40) * cloche(t, d, b)
  return u
}
