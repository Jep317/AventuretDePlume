import type { Hint, Word } from './types'
import { chars } from './spelling'
import { DEFAULT_DICTEES } from '../data/dictees'
import { HINT_FOCUS } from '../data/hintFocus'

/**
 * Choix de l'indice : quand un mot a plusieurs indices, on donne d'abord celui qui porte
 * sur une partie du mot que l'enfant n'a pas encore trouvée dans sa réponse.
 */

/** « b[eau]coup » → texte « beaucoup » et positions 1, 2, 3. */
export function parseFocus(at: string): { text: string; positions: number[] } {
  let text = ''
  const positions: number[] = []
  let inside = false
  for (const c of Array.from(at)) {
    if (c === '[') inside = true
    else if (c === ']') inside = false
    else {
      if (inside) positions.push(Array.from(text).length)
      text += c
    }
  }
  return { text, positions }
}

const sameHints = (a: Hint[], b: Hint[]) => a.length === b.length && a.every((h, i) => h.text === b[i].text)

/** Positions visées par chaque indice du mot, ou null si on ne les connaît pas (indices modifiés par le parent…). */
export function focusOf(word: Word): (number[] | null)[] {
  const hints = word.hints ?? []
  const none = hints.map(() => null)
  for (const d of DEFAULT_DICTEES)
    for (const w of d.words) {
      const ats = HINT_FOCUS[`${d.id}/${w.id}`]
      if (!ats || w.text !== word.text || !sameHints(w.hints ?? [], hints) || ats.length !== hints.length) continue
      const parsed = ats.map(parseFocus)
      if (parsed.some((p) => p.text !== word.text)) return none
      return parsed.map((p) => p.positions)
    }
  return none
}

/**
 * Lettres du mot que l'enfant a déjà bien placées : alignement (distance d'édition) entre sa réponse
 * et le mot. Une lettre fausse ou oubliée n'est pas trouvée ; une lettre en trop rend ses deux voisines
 * « pas trouvées » (« fleure » : le r final ne compte pas, il manque « sans e après »).
 */
export function foundPositions(answer: string[], target: string): Set<number> {
  const a = chars(answer.join(''))
  const t = chars(target)
  const n = a.length
  const m = t.length
  // D[i][j] = coût pour aligner a[i..] et t[j..]
  const D: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n; i >= 0; i--)
    for (let j = m; j >= 0; j--) {
      if (i === n) D[i][j] = m - j
      else if (j === m) D[i][j] = n - i
      else D[i][j] = Math.min(D[i + 1][j + 1] + (a[i] === t[j] ? 0 : 1), D[i + 1][j] + 1, D[i][j + 1] + 1)
    }
  const ok = new Array(m).fill(false)
  const bad = new Set<number>()
  let i = 0
  let j = 0
  while (i < n || j < m) {
    if (i < n && j < m && D[i][j] === D[i + 1][j + 1] + (a[i] === t[j] ? 0 : 1)) {
      ok[j] = a[i] === t[j]
      i++
      j++
    } else if (i < n && D[i][j] === D[i + 1][j] + 1) {
      // lettre en trop entre t[j-1] et t[j]
      bad.add(j - 1)
      bad.add(j)
      i++
    } else j++ // lettre oubliée
  }
  const found = new Set<number>()
  ok.forEach((v, k) => {
    if (v && !bad.has(k)) found.add(k)
  })
  return found
}

/**
 * Index du prochain indice à donner. Des indices voisins visant les mêmes lettres forment une suite,
 * donnée dans l'ordre. On prend la première suite dont les lettres ne sont pas toutes trouvées ;
 * sinon (ou si on ne sait pas), le premier indice pas encore donné, comme avant.
 */
export function chooseHint(word: Word, used: number[], answer: string[]): number | null {
  const hints = word.hints ?? []
  const focus = focusOf(word)
  // suites : indices voisins visant les mêmes lettres (connues)
  const group: number[] = []
  for (let i = 0; i < hints.length; i++) {
    const same = i > 0 && focus[i] !== null && JSON.stringify(focus[i]) === JSON.stringify(focus[i - 1])
    group.push(same ? group[i - 1] : i)
  }
  // dans chaque suite, le premier indice pas encore donné
  const candidates: number[] = []
  for (let i = 0; i < hints.length; i++) {
    if (used.includes(i)) continue
    if (!candidates.some((k) => group[k] === group[i])) candidates.push(i)
  }
  if (candidates.length === 0) return null
  const found = foundPositions(answer, word.text)
  const missing = candidates.find((k) => {
    const f = focus[k]
    return f === null || f.some((p) => !found.has(p))
  })
  return missing ?? candidates[0]
}
