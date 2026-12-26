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

const levelFor = (acquises: number): Palier => SEUILS_PALIER.find(([, seuil]) => acquises >= seuil)?.[0] ?? 1

export function readingLevel(etoiles: Record<string, number>, reglage: ReglagePalier = 'auto', sources: Source[] = SOURCES): Palier {
  return reglage !== 'auto' ? reglage : levelFor(acquiredDictations(etoiles, sources))
}

/** La version d'un texte qui va avec un palier : courte (P1), moyenne (P3) ou longue (P5). */
export const versionOf = (palier: Palier): 'P1' | 'P3' | 'P5' => (palier <= 2 ? 'P1' : palier <= 4 ? 'P3' : 'P5')

// ─── Les textes de l'aventure, d'après la sauvegarde du jeu ───
export type VersionLue = ReturnType<typeof versionOf>
/** Le réglage du parent (`settings.textes`) : tout seul d'après les dictées, ou toujours cette longueur. */
export type ReglageTextes = 'auto' | VersionLue
export const LONGUEURS: [VersionLue, string][] = [['P1', 'courts'], ['P3', 'moyens'], ['P5', 'longs']]

/** Ce qu'il faut de la sauvegarde ; relu avec méfiance, l'aventure la lit telle quelle. */
interface SauvegardeLue { dictees?: unknown; progress?: unknown; settings?: unknown }

/** Dictées réussies (2 étoiles ou plus), celles ajoutées par le parent comprises ; ni les listes bonus, ni la lecture. */
export function passedDictations(s: SauvegardeLue): number {
  const progress = (s.progress ?? {}) as Record<string, { bestStars?: unknown } | null>
  const dictees = Array.isArray(s.dictees) ? (s.dictees as ({ id?: unknown; kind?: unknown } | null)[]) : []
  return dictees.filter((d) => typeof d?.id === 'string' && (d.kind ?? 'dictee') === 'dictee' && Number(progress[d.id]?.bestStars ?? 0) >= 2).length
}

/** La longueur que donnent `n` dictées réussies. */
export const versionFor = (n: number): VersionLue => versionOf(levelFor(n))
/** Nombre de dictées réussies à partir duquel les textes ont cette longueur. */
export const startOf = (v: VersionLue): number => Math.min(...SEUILS_PALIER.filter(([p]) => versionOf(p) === v).map(([, seuil]) => seuil), ...(v === 'P1' ? [0] : []))

/** La longueur des textes à lire : le réglage du parent, sinon d'après les dictées réussies. */
export function textVersion(s: SauvegardeLue): VersionLue {
  const r = (s.settings as { textes?: unknown } | null | undefined)?.textes
  return LONGUEURS.find(([v]) => v === r)?.[0] ?? versionFor(passedDictations(s))
}
