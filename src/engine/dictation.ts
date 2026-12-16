import { normalize } from './spelling'

/**
 * Dictée complète (étoile bleue).
 * Le texte de la dictée marque entre crochets ce que l'enfant écrit seul
 * (surligné en gris sur la feuille de l'école) :
 *   « [Un garçon arrive] à l'école [avec son ballon]. »
 * Le reste est déjà écrit à l'écran.
 */
export type DictationPart = { kind: 'given'; text: string } | { kind: 'blank'; text: string; index: number }

export function parseDictation(text: string): DictationPart[] {
  const parts: DictationPart[] = []
  let n = 0
  const re = /\[([^\]]*)\]/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ kind: 'given', text: text.slice(last, m.index) })
    if (m[1].trim()) parts.push({ kind: 'blank', text: m[1].trim(), index: n++ })
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push({ kind: 'given', text: text.slice(last) })
  return parts
}

export function hasDictation(text?: string): boolean {
  return !!text && parseDictation(text).some((p) => p.kind === 'blank')
}

/** Texte sans crochets (pour l'affichage parent et la lecture à voix haute). */
export function plainText(text: string): string {
  return text.replace(/[[\]]/g, '')
}

/**
 * Réponse attendue pour un morceau : en minuscules, sans ponctuation
 * (majuscules et ponctuation sont écrites par le jeu, l'enfant se concentre sur les mots).
 * Apostrophes et traits d'union sont gardés.
 */
export function expected(segment: string): string {
  return normalize(segment.replace(/[.,;:!?«»"…]/g, ' '))
}

/** Phrase qui contient un morceau (pour la faire réécouter). */
export function sentenceOf(parts: DictationPart[], blank: number): string {
  const full = parts.map((p) => p.text).join('')
  let start = 0
  for (const p of parts) {
    if (p.kind === 'blank' && p.index === blank) break
    start += p.text.length
  }
  const before = full.slice(0, start)
  const from = Math.max(before.search(/[.!?][^.!?]*$/) + 1, 0)
  const rest = full.slice(start)
  const to = rest.search(/[.!?]/)
  return full.slice(from, to < 0 ? full.length : start + to + 1).trim()
}

/** Étoile bleue : tous les morceaux réussis (au 1er ou au 2e essai). */
export function earnsBlueStar(results: boolean[]): boolean {
  return results.length > 0 && results.every(Boolean)
}

/**
 * Correction d'un morceau, mot par mot : chaque mot faux a UNE chance d'être corrigé.
 *  - premier mot faux pas encore corrigé : il est vidé (case orange) et l'enfant le réécrit ;
 *  - mot déjà corrigé une fois et encore faux : Plume le montre (révélé), on passe au suivant.
 * `used` : mots (par position dans la réponse attendue) qui ont déjà eu leur chance.
 */
export type PartCheck =
  | { kind: 'empty' }
  | { kind: 'correct'; revealed: number[] }
  | { kind: 'fix'; words: string[]; hole: number; used: number[]; revealed: number[]; newlyRevealed: number[] }
  /** Mot(s) en trop à la fin : l'enfant les efface lui-même (case orange sur le premier). */
  | { kind: 'extra'; word: number; used: number[]; revealed: number[]; newlyRevealed: number[] }

export function checkPart(answer: string, segment: string, used: number[] = [], revealed: number[] = []): PartCheck {
  const target = expected(segment).split(' ')
  const a = normalize(answer)
  if (!a) return { kind: 'empty' }
  const words = a.split(' ')
  const u = [...used]
  const r = [...revealed]
  const newly: number[] = []
  for (let guard = 0; guard <= target.length + words.length; guard++) {
    let k = 0
    while (k < target.length && k < words.length && words[k] === target[k]) k++
    if (k === target.length && k === words.length) return { kind: 'correct', revealed: r }
    // Mots en trop à la fin : une chance de les effacer, sinon on les retire.
    if (k === target.length) {
      if (!u.includes(k)) {
        u.push(k)
        return { kind: 'extra', word: k, used: u, revealed: r, newlyRevealed: newly }
      }
      words.splice(k)
      r.push(k)
      newly.push(k)
      continue
    }
    // Même nombre de mots : on corrige le mot k. Sinon, mot manquant ou fusionné : on corrige à la position k.
    const missing = words.length < target.length && (k >= words.length || words[k + 0] === target[k + 1])
    if (!u.includes(k)) {
      u.push(k)
      if (missing) words.splice(k, 0, '')
      else words[k] = ''
      return { kind: 'fix', words, hole: k, used: u, revealed: r, newlyRevealed: newly }
    }
    // Déjà corrigé une fois : on montre le mot.
    if (missing) words.splice(k, 0, target[k])
    else words[k] = target[k]
    r.push(k)
    newly.push(k)
  }
  return { kind: 'correct', revealed: r }
}

/**
 * Morceaux qui se suivent sans rien entre eux (seulement des espaces) à partir du morceau `i` :
 * si l'enfant continue d'écrire la suite, on accepte et on remplit les trous suivants.
 * Renvoie le nombre cumulé de mots : [mots du 1er, du 1er + 2e, …].
 */
export function adjacentRun(parts: DictationPart[], i: number): number[] {
  const start = parts.findIndex((p) => p.kind === 'blank' && p.index === i)
  const cum: number[] = []
  let total = 0
  for (let k = start; k < parts.length; k++) {
    const p = parts[k]
    if (p.kind === 'given') {
      if (p.text.trim()) break
      continue
    }
    total += expected(p.text).split(' ').length
    cum.push(total)
  }
  return cum
}

/** Nombre de morceaux couverts par une réponse de `words` mots (au moins `min`). */
export function spanFor(cum: number[], words: number, min = 1): number {
  let m = 1
  while (m < cum.length && cum[m - 1] < words) m++
  return Math.max(m, Math.min(min, cum.length))
}

/** Texte attendu pour les morceaux i … i+span-1 (mis bout à bout). */
export function spanText(parts: DictationPart[], i: number, span: number): string {
  return parts
    .filter((p): p is Extract<DictationPart, { kind: 'blank' }> => p.kind === 'blank' && p.index >= i && p.index < i + span)
    .map((p) => p.text)
    .join(' ')
}
