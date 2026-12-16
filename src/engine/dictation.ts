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
