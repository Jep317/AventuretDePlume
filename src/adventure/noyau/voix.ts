import type { Emotion } from './emotions'
import type { Histoire, Pas } from './types'

/**
 * Ce que la voix a le droit de dire.
 * Règle centrale : la voix dit les répliques, jamais un texte à lire. Un texte
 * de défi n'est lu à voix haute qu'à la dernière aide, « lire ensemble », et
 * l'enfant fait quand même le dernier geste.
 */

/** L'échelle d'aides, toujours la même : la première après une première erreur, et ainsi de suite. */
export const AIDES = ['situer', 'comparer', 'decouper', 'lire-ensemble'] as const
export type Aide = (typeof AIDES)[number]

/** L'aide à donner après ce nombre d'erreurs (`null` : aucune encore). La dernière aide reste ensuite. */
export const aidAfter = (aides: number): Aide | null => (aides <= 0 ? null : AIDES[Math.min(aides, AIDES.length) - 1])

const loose = (t: string) => t.replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/gi, ' ').replace(/\s+/g, ' ').trim().toLowerCase()

const cache = new WeakMap<Histoire, string[]>()

const mots = (t: string) => t.split(' ').length

/**
 * Les textes à lire de l'histoire (toutes les versions), sous une forme
 * comparable : chaque texte entier, et chacune de ses phrases d'au moins cinq
 * mots. Un seul mot (un prénom sur une étiquette) n'est pas retenu (un personnage peut le
 * dire, c'est prévu), ni un bout de phrase courant de trois ou quatre mots.
 */
export function readingTexts(h: Histoire): string[] {
  let textes = cache.get(h)
  if (!textes) {
    const tous = h.defis.flatMap((d) => Object.values(d.versions).flatMap((v) => [v?.texte, ...Object.values(v?.parObjet ?? {})])).filter((t): t is string => !!t)
    const entiers = tous.map(loose).filter((t) => mots(t) >= 3)
    const phrases = tous.flatMap((t) => t.split(/[.!?…]+/)).map(loose).filter((t) => mots(t) >= 5)
    textes = [...new Set([...entiers, ...phrases])]
    cache.set(h, textes)
  }
  return textes
}

/** La voix peut-elle dire ce texte ? Non s'il contient une phrase à lire, sauf pendant « lire ensemble ». */
export function mayBeSpoken(h: Histoire, texte: string, lireEnsemble = false): boolean {
  if (lireEnsemble) return true
  const dit = loose(texte)
  return !readingTexts(h).some((t) => dit.includes(t))
}

export interface Parole {
  qui: string
  texte: string
  emotion?: Emotion
}

/** Ce que la voix dit pour un pas : la réplique d'un personnage. Rien pour un texte à lire. */
export function speechOf(h: Histoire, pas: Pas): Parole | null {
  if (pas.t !== 'dit') return null
  if (!mayBeSpoken(h, pas.texte)) throw new Error(`La voix ne lit pas un texte à lire : « ${pas.texte} »`)
  return { qui: pas.qui, texte: pas.texte, ...(pas.emotion ? { emotion: pas.emotion } : {}) }
}
