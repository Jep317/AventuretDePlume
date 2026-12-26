import { SOURCES, type Source } from './sources'

/**
 * Le palier de lecture (1 à 5) : un seul palier, calculé d'après les étoiles
 * des dictées. Le réglage de l'espace parent a le dernier mot.
 * L'enfant ne voit jamais de « niveau ».
 */
export type Palier = 1 | 2 | 3 | 4 | 5
export type ReglagePalier = Palier | 'auto'

/**
 * Nombre de dictées acquises (2 étoiles ou plus) à partir duquel chaque palier
 * est atteint. Règle « montée prudente », choisie par le parent le 19/12 :
 * mieux vaut un premier essai trop facile que trop dur.
 * La liste bonus et les exercices de lecture ne comptent pas ici.
 */
export const SEUILS_PALIER: [Palier, number][] = [
  [5, 22],
  [4, 17],
  [3, 12],
  [2, 5],
]

export function acquiredDictations(etoiles: Record<string, number>, sources: Source[] = SOURCES): number {
  return sources.filter((s) => s.type === 'dictee' && (etoiles[s.id] ?? 0) >= 2).length
}

export function readingLevel(etoiles: Record<string, number>, reglage: ReglagePalier = 'auto', sources: Source[] = SOURCES): Palier {
  if (reglage !== 'auto') return reglage
  const n = acquiredDictations(etoiles, sources)
  return SEUILS_PALIER.find(([, seuil]) => n >= seuil)?.[0] ?? 1
}

/** La version d'un texte qui va avec un palier : courte (P1), moyenne (P3) ou longue (P5). */
export const versionOf = (palier: Palier): 'P1' | 'P3' | 'P5' => (palier <= 2 ? 'P1' : palier <= 4 ? 'P3' : 'P5')
