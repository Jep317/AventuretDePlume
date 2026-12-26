import { DEFAULT_DICTEES } from '../../data/dictees'
import type { Dictee, Word } from '../../engine/types'

/**
 * Les dictées telles que le parent les a laissées dans son espace (sauvegarde du jeu, `plume.save`) : mots changés, indices
 * réécrits, dictées ajoutées ou retirées. L'aventure les lit, elle ne les écrit jamais. Relues avec méfiance : ce qui est
 * illisible est laissé de côté, et sans sauvegarde ce sont les dictées fournies.
 */
export function dicteesDuParent(sauvegarde: unknown): Dictee[] {
  const s = (sauvegarde ?? {}) as { dictees?: unknown; removedDefaults?: unknown }
  if (!Array.isArray(s.dictees)) return DEFAULT_DICTEES
  const gardees = (s.dictees as (Partial<Dictee> | null)[]).flatMap((d) =>
    typeof d?.id === 'string' && Array.isArray(d.words)
      ? [{ ...d, words: d.words.filter((w: Partial<Word> | null) => typeof w?.id === 'string' && typeof w.text === 'string' && w.text.trim()) } as Dictee]
      : [],
  )
  // Une dictée fournie depuis la dernière ouverture du jeu n'est pas encore dans la sauvegarde (src/state/store.ts, sanitize).
  const retirees = Array.isArray(s.removedDefaults) ? s.removedDefaults : []
  return [...gardees, ...DEFAULT_DICTEES.filter((d) => !retirees.includes(d.id) && !gardees.some((g) => g.id === d.id))]
}

function lues(): Dictee[] {
  try { return dicteesDuParent(JSON.parse(localStorage.getItem('plume.save') ?? 'null')) } catch { return DEFAULT_DICTEES }
}
/** Celles de cette page, lues une fois à son ouverture (l'espace parent est dans une autre page). */
export const DICTEES_DU_PARENT = lues()
