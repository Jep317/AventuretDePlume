/**
 * Comparaison orthographique. On compare des suites de caractères après
 * normalisation (Unicode NFC, minuscules, apostrophe typographique → droite,
 * espaces multiples réduits). Les accents comptent : « a » ≠ « à ».
 */
export function normalize(s: string): string {
  return s
    .normalize('NFC')
    .replace(/[’ʼ‘`´]/g, "'")
    .replace(/[‐‑‒–]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('fr-FR')
}

export function chars(s: string): string[] {
  return Array.from(normalize(s))
}

export type Diagnosis =
  | { kind: 'correct' }
  | { kind: 'empty' }
  | { kind: 'wrongAt'; index: number } // la lettre à `index` est fausse (le début est juste)
  | { kind: 'missing'; index: number } // le début est juste mais il manque la fin
  | { kind: 'extra'; index: number } // le mot est complet mais il y a des lettres en trop

export function diagnose(answer: string[], target: string): Diagnosis {
  const t = chars(target)
  const a = chars(answer.join(''))
  if (a.length === 0) return { kind: 'empty' }
  let p = 0
  while (p < a.length && p < t.length && a[p] === t[p]) p++
  if (p === a.length && p === t.length) return { kind: 'correct' }
  if (p === a.length) return { kind: 'missing', index: p }
  if (p === t.length) return { kind: 'extra', index: p }
  return { kind: 'wrongAt', index: p }
}

/** Nombre de lettres justes au début de la réponse. */
export function correctPrefix(answer: string[], target: string): number {
  const d = diagnose(answer, target)
  if (d.kind === 'correct') return chars(target).length
  if (d.kind === 'empty') return 0
  return d.index
}

/** Caractères nécessaires pour écrire un ensemble de mots (sert à adapter le clavier). */
export function charsNeeded(words: string[]): Set<string> {
  const s = new Set<string>()
  for (const w of words) for (const c of chars(w)) s.add(c)
  return s
}
