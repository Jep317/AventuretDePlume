import type { Hint, Outcome, Word } from './types'
import { chars, correctPrefix, diagnose, type Diagnosis } from './spelling'
import type { LineId } from '../data/dialogues'

/**
 * Moteur de correction progressive d'un mot (entraînement).
 *  1re erreur : encouragement, la réponse est conservée.
 *  2e erreur : position de l'erreur (lettres justes verrouillées en vert, case orange).
 *  3e erreur et suivantes : indices du mot (définis dans les données), puis
 *  écoute lente si le mot n'a pas d'indice, puis révélation lettre par lettre.
 * L'enfant peut donc toujours finir le mot.
 */
export interface WordAttempt {
  input: string[]
  locked: number
  errorIndex: number | null
  showLength: boolean
  errors: number
  hintsGiven: number
  slowGiven: boolean
  revealed: number
  located: boolean
}

export type Feedback =
  | { type: 'empty'; line: LineId }
  | { type: 'success'; outcome: Outcome; line: LineId }
  | { type: 'retry'; line: LineId }
  | { type: 'locate'; line: LineId; diagnosis: Diagnosis }
  | { type: 'hint'; line: LineId; hint: Hint }
  | { type: 'slow'; line: LineId }
  | { type: 'reveal'; line: LineId; complete: boolean }

export function newAttempt(): WordAttempt {
  return {
    input: [],
    locked: 0,
    errorIndex: null,
    showLength: false,
    errors: 0,
    hintsGiven: 0,
    slowGiven: false,
    revealed: 0,
    located: false,
  }
}

export function typeChar(a: WordAttempt, c: string, maxLen = 40): WordAttempt {
  if (a.input.length >= maxLen) return a
  return { ...a, input: [...a.input, c], errorIndex: null }
}

export function eraseLast(a: WordAttempt): WordAttempt {
  if (a.input.length <= a.locked) return a
  return { ...a, input: a.input.slice(0, -1), errorIndex: null }
}

export function eraseAll(a: WordAttempt): WordAttempt {
  return { ...a, input: a.input.slice(0, a.locked), errorIndex: null }
}

export function outcomeOf(a: WordAttempt): Outcome {
  if (a.revealed > 0) return 'revealed'
  if (a.hintsGiven > 0 || a.slowGiven) return 'hinted'
  if (a.located) return 'located'
  if (a.errors > 0) return 'retry'
  return 'perfect'
}

/** Garde le début juste de la réponse et le verrouille. */
function lockPrefix(a: WordAttempt, word: Word): WordAttempt {
  const p = Math.max(a.locked, correctPrefix(a.input, word.text))
  const t = chars(word.text)
  return { ...a, locked: p, input: t.slice(0, p), showLength: true }
}

/** Aide suivante : indice, écoute lente ou révélation d'une lettre. */
export function nextHelp(a0: WordAttempt, word: Word): { attempt: WordAttempt; feedback: Feedback } {
  const a = lockPrefix(a0, word)
  const hints = word.hints ?? []
  if (a.hintsGiven < hints.length) {
    return {
      attempt: { ...a, hintsGiven: a.hintsGiven + 1, errorIndex: null },
      feedback: { type: 'hint', line: 'hintIntro', hint: hints[a.hintsGiven] },
    }
  }
  if (hints.length === 0 && !a.slowGiven) {
    return { attempt: { ...a, slowGiven: true, errorIndex: null }, feedback: { type: 'slow', line: 'slowListen' } }
  }
  const t = chars(word.text)
  const locked = Math.min(t.length, a.locked + 1)
  const complete = locked >= t.length
  return {
    attempt: { ...a, locked, input: t.slice(0, locked), revealed: a.revealed + 1, errorIndex: null },
    feedback: { type: 'reveal', line: complete ? 'revealAll' : 'reveal', complete },
  }
}

/** Validation de la réponse en entraînement. */
export function validate(a: WordAttempt, word: Word): { attempt: WordAttempt; feedback: Feedback } {
  const d = diagnose(a.input, word.text)
  if (d.kind === 'empty') return { attempt: a, feedback: { type: 'empty', line: 'emptyAnswer' } }
  if (d.kind === 'correct') {
    const outcome = outcomeOf(a)
    const line: LineId = outcome === 'perfect' || outcome === 'retry' ? 'success' : outcome === 'revealed' ? 'successRevealed' : 'successAfterHelp'
    return { attempt: { ...a, errorIndex: null }, feedback: { type: 'success', outcome, line } }
  }
  const b = { ...a, errors: a.errors + 1 }
  if (b.errors === 1) return { attempt: b, feedback: { type: 'retry', line: 'error1' } }
  if (b.errors === 2) {
    const locked = lockPrefix(b, word)
    const idx = d.index
    const line: LineId =
      d.kind === 'missing' ? 'errorMissing' : d.kind === 'extra' ? 'errorExtra' : idx === 0 ? 'errorFirst' : 'errorAt'
    return {
      attempt: { ...locked, located: true, errorIndex: d.kind === 'extra' ? null : idx },
      feedback: { type: 'locate', line, diagnosis: d },
    }
  }
  return nextHelp(b, word)
}

// ─── Défi final ─────────────────────────────────────────────────────
/** Deux essais par mot, sans indice. Renvoie le résultat ou null s'il reste un essai. */
export function validateChallenge(input: string[], word: Word, errorsSoFar: number): Outcome | 'again' | 'empty' {
  const d = diagnose(input, word.text)
  if (d.kind === 'empty') return 'empty'
  if (d.kind === 'correct') return errorsSoFar === 0 ? 'perfect' : 'retry'
  return errorsSoFar === 0 ? 'again' : 'failed'
}
