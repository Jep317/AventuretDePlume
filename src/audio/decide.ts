import type { Confused } from './confusions'
import type { WordScore } from './pronunciada'

/**
 * Décision sur un mot à partir de deux notes du même enregistrement :
 *  - A : le mot exact (ce que donne Pronunciada d'habitude) ;
 *  - B : le mot « avec confusions » (confusions.ts), où chaque son accepte aussi les sons qu'un
 *    lecteur débutant dit à sa place, et où la lettre muette finale est un son facultatif.
 *
 * Pronunciada donne pour chaque son deux indices (log-vraisemblances) :
 *  - llr_sub : « le son attendu plutôt que n'importe quel autre » (0 = c'est lui, négatif = un autre) ;
 *  - llr_del : « le son est là plutôt qu'absent ».
 * Comme A et B portent sur le même son entendu, llr_sub(B) − llr_sub(A) mesure exactement de combien
 * une confusion explique mieux l'enregistrement que le son attendu. Et llr_del du son facultatif de B
 * dit si la lettre muette a été prononcée. Deux analyses suffisent donc pour toutes les erreurs
 * proches d'un mot (ou de tous les mots d'une phrase), au lieu d'une analyse par erreur.
 *
 * Les limites ont été réglées sur le banc d'essai (bench/) : vraies voix (Lingua Libre, Common
 * Voice) d'abord, voix de synthèse ensuite. Voir bench/README.md.
 */
export interface Limits {
  /** Confusion d'une consonne, d'une voyelle : écart à partir duquel le mot est refusé. */
  gainC: number
  gainV: number
  /** Consonne qui claque (p b t d k g) confondue, à partir du 2e essai du même mot (`retry`). */
  gainStopRetry: number
  /** Lettre muette prononcée : indice du son ajouté à partir duquel le mot est refusé. */
  extra: number
  /** Lettre muette prononcée, 2e regard : note du son quand il est obligatoire (3e analyse) à partir de laquelle il est dit. */
  extraForced: number
  /** Son attendu absent : indice (llr_del) sous lequel le mot est refusé, pour une consonne et pour une voyelle. */
  del: number
  delV: number
  /** Son jugé contre un autre (confusions.ts, CONTRAST : « ou » dit pour « o ») : écart à partir duquel c'est l'autre. */
  contrast: number
  /** Ni le son attendu ni une confusion connue (autre chose a été dit) : llr_sub de B sous cette limite. */
  other: number
  /** Le e final (« é » des verbes, e ouvert ou fermé) n'est pas jugé par `other` (phrases : souvent avalé). */
  skipFinalE: boolean
}

export const LIMITS: { word: Limits; sentence: Limits } = {
  // Mots seuls. Réglé sur 988 enregistrements de vraies voix (Lingua Libre, 301 bonnes lectures) :
  // 296 bonnes lectures acceptées ; refusés : 95 % des consonnes confondues, 82 % des voyelles,
  // 91 % des sons oubliés, les 12 lettres muettes dites. Plus serré (2,0 partout) : 5 bonnes lectures
  // refusées de plus pour 3 erreurs trouvées. Vérifié aussi sur 183 bonnes lectures de synthèse.
  // contrast (« ou » dit pour « o ») : -0,85 au banc, mais la voix de Jérémie (20/12, « bateau » bien lu,
  // bruit de fond) donnait -0,3, autant qu'un vrai « ou » : refus à tort. Coupé (99) en attendant
  // des enregistrements de son micro ; « trou » pour « trop » n'est plus repéré.
  word: { gainC: 2.2, gainV: 2.5, gainStopRetry: 4.2, contrast: 99, extra: 0.8, extraForced: 0.5, del: -3.6, delV: -4.5, other: -5, skipFinalE: false },
  // Réglé sur 300 phrases de vraies voix (Common Voice, 2 219 mots bien lus, erreurs fabriquées en
  // changeant le mot attendu) : 3 % de mots bien lus refusés (2,1 % par le seuil seul), erreurs
  // refusées : consonne confondue 97 %, voyelle 94 %, son oublié 98 %, lettre muette dite 80 %.
  sentence: { gainC: 4, gainV: 4, gainStopRetry: 4, contrast: 99, extra: 0.9, extraForced: 99, del: -5, delV: -99, other: -8, skipFinalE: true },
}

export type FaultKind = 'oubli' | 'confusion' | 'ajout' | 'autre' | 'piege' | 'bruit'
export interface Fault {
  kind: FaultKind
  /** Explication pour l'adulte. */
  label: string
  /** Indice qui a déclenché le refus. */
  llr: number
  /** Place du son en cause dans le mot (confusion, oubli, autre). */
  slot?: number
  /** Son attendu en cause (API), et sons connus qui peuvent l'avoir remplacé (conseils de Plume). */
  ipa?: string
  others?: string[]
}

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'y', 'ɛ', 'ɔ', 'ə', 'ø', 'œ', 'ɑ', 'ɑ̃', 'ɛ̃', 'ɔ̃', 'œ̃'])
export const isVowel = (ipa: string) => VOWELS.has(ipa)
export const fmtLlr = (x: number) => (x > 0 ? '+' : '') + x.toFixed(1).replace('.', ',')

export interface FaultOptions {
  /** Ne pas juger la lettre muette (liaison permise avec le mot suivant). */
  skipExtra?: boolean
  /** Petit mot (« de », « le ») : seulement la lettre muette, le modèle y est moins sûr des sons. */
  small?: boolean
  /** Le même mot a déjà été refusé : consonnes qui claquent jugées avec `gainStopRetry`. */
  retry?: boolean
}

/** Consonnes qui claquent : sur une voix d'enfant, le modèle (appris sur des adultes) entend souvent k pour t, p pour b. */
const STOPS = new Set(['p', 'b', 't', 'd', 'k', 'g'])

/** Écart « confusion contre son attendu » pour chaque son du mot. */
export function gains(a: WordScore, b: WordScore): number[] {
  const pa = a.phones ?? []
  const pb = b.phones ?? []
  return pa.map((p, i) => (typeof p.llr_sub === 'number' && typeof pb[i]?.llr_sub === 'number' ? pb[i].llr_sub! - p.llr_sub : 0))
}

/** Première erreur trouvée dans le mot, ou null s'il est bien lu. */
export function findFault(a: WordScore, b: WordScore | undefined, cf: Confused | null, lim: Limits, opts: FaultOptions = {}): Fault | null {
  const pa = a.phones ?? []
  const n = pa.length
  // Lettre muette prononcée : le son facultatif ajouté à la fin de B est entendu.
  if (b && cf && cf.extra && !opts.skipExtra) {
    const pb = b.phones ?? []
    for (let j = 0; j < cf.extra; j++) {
      const p = pb[n + j]
      if (p && typeof p.llr_del === 'number' && p.llr_del >= lim.extra)
        return { kind: 'ajout', label: `${cf.extraLabels[j]} prononcé (indice ${fmtLlr(p.llr_del)})`, llr: p.llr_del }
    }
  }
  if (opts.small) return null
  // Son oublié (« abrio », « poule » pour « poulet ») : un son attendu manque.
  for (let i = 0; i < n; i++) {
    const p = pa[i]
    if (typeof p.llr_del === 'number' && p.llr_del < (isVowel(p.ipa) ? lim.delV : lim.del))
      return { kind: 'oubli', label: `son /${p.ipa}/ pas entendu (indice ${fmtLlr(p.llr_del)})`, llr: p.llr_del, slot: i, ipa: p.ipa }
  }
  if (!b) return null
  // Son confondu (« bouche » pour « mouche », « lo » pour « loup ») : le plus net d'abord.
  const g = gains(a, b)
  const versus = (i: number) => !!cf?.contrast?.[i]
  const limit = (i: number) =>
    versus(i) ? lim.contrast : isVowel(pa[i].ipa) ? lim.gainV : opts.retry && STOPS.has(pa[i].ipa) ? Math.max(lim.gainC, lim.gainStopRetry) : lim.gainC
  let worst = -1
  for (let i = 0; i < n; i++) {
    const over = g[i] - limit(i)
    if (over >= 0 && (worst < 0 || over > g[worst] - limit(worst))) worst = i
  }
  if (worst >= 0) {
    const p = pa[worst]
    const list = cf?.confusions[worst] ?? []
    const others = list.join(', ')
    const why = { slot: worst, ipa: p.ipa, others: list }
    if (versus(worst)) return { kind: 'confusion', label: `/${others}/ dit à la place de /${p.ipa}/ (écart ${fmtLlr(g[worst])})`, llr: g[worst], ...why }
    return { kind: 'confusion', label: `/${p.ipa}/ dit autrement${others ? ` (${others} ?)` : ''}, écart ${fmtLlr(g[worst])}`, llr: g[worst], ...why }
  }
  // Autre chose : ni le son attendu ni une confusion connue.
  const pb = b.phones ?? []
  for (let i = 0; i < n; i++) {
    // Son jugé contre un autre : B n'a pas le son attendu à cette place, c'est la note de A qui compte.
    const p = versus(i) ? pa[i] : pb[i]
    const last = i === n - 1
    if (!p || typeof p.llr_sub !== 'number') continue
    if (lim.skipFinalE && last && 'eɛə'.includes(pa[i].ipa)) continue
    if (p.llr_sub < lim.other) return { kind: 'autre', label: `son /${pa[i].ipa}/ pas reconnu (indice ${fmtLlr(p.llr_sub)})`, llr: p.llr_sub, slot: i, ipa: pa[i].ipa }
  }
  return null
}
