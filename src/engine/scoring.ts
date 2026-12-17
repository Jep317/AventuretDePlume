import type { Outcome, WordStats } from './types'

/** Variation de la jauge de préparation (0 à 100) selon la façon dont le mot a été réussi. */
export const GAUGE_GAIN: Record<Outcome, number> = {
  perfect: 15, // sans aide
  retry: 10, // 2e essai, sans indication
  located: 7, // après indication de la position de l'erreur
  hinted: 5, // avec indice orthographique
  revealed: 3, // lettres révélées
  failed: 0,
}
/** Petite baisse à chaque validation fausse : jamais de remise à zéro. */
export const GAUGE_ERROR = -2

export const GEMS_FOR: Record<Outcome, number> = {
  perfect: 3,
  retry: 2,
  located: 2,
  hinted: 2,
  revealed: 1,
  failed: 0,
}

export const MASTERY_DELTA: Record<Outcome, number> = {
  perfect: 2,
  retry: 1,
  located: 1,
  hinted: 0,
  revealed: -1,
  failed: -1,
}

export const MASTERY_MAX = 5

export function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v))
}

export function emptyStats(): WordStats {
  return { mastery: 0, attempts: 0, successes: 0, perfects: 0, errors: 0, history: [] }
}

/**
 * Étoiles du défi final, selon les seuls mots manqués (points orange) :
 *  3 ★ : aucun mot manqué (un mot réussi au 2e essai compte comme réussi) ;
 *  2 ★ : un seul mot manqué ;
 *  1 ★ : plus d'un mot manqué ;
 *  0 ★ : tous les mots manqués.
 * Aucun chronomètre, la vitesse n'intervient pas.
 */
export function computeStars(results: Outcome[]): 0 | 1 | 2 | 3 {
  const missed = results.filter((r) => r === 'failed').length
  if (results.length > 0 && missed === results.length) return 0
  if (missed === 0) return 3
  if (missed === 1) return 2
  return 1
}

/** Score de difficulté d'un mot pour l'espace parent (plus haut = plus difficile). */
export function difficulty(s: WordStats): number {
  if (s.attempts === 0) return 0
  return s.errors / s.attempts + (MASTERY_MAX - s.mastery) / (MASTERY_MAX * 4)
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
