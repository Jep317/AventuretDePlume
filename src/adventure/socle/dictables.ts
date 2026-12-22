import { shuffle } from '../noyau/hasard'

/**
 * Les mots qu'un personnage peut dicter à l'enfant : ceux des dictées réussies
 * à deux étoiles ou plus, les moins sûrs d'abord. Tout est lu dans le jeu
 * habituel (étoiles, sûreté de chaque mot), rien n'y est écrit.
 */
export interface DicteeDuJeu {
  id: string
  words: { id: string; text: string }[]
}

/** Sûreté d'un mot dans le jeu, de 0 (jamais réussi) à 5 (très sûr), par dictée puis par mot. */
export type Surete = Record<string, Record<string, number>>

/** Un mot à écrire sur une étiquette : un seul mot, sans espace ni trait d'union. */
export const single = (texte: string) => /^[^\s'’-]+$/.test(texte.trim())

/**
 * La liste des mots à dicter, dans l'ordre où les proposer.
 * À sûreté égale, l'ordre est tiré une fois d'après la graine : il ne change
 * pas d'une ouverture à l'autre.
 */
export function dictableWords(dictees: DicteeDuJeu[], etoiles: Record<string, number>, surete: Surete = {}, graine = 0): string[] {
  const vus = new Set<string>()
  const mots: { texte: string; surete: number }[] = []
  for (const d of dictees) {
    if ((etoiles[d.id] ?? 0) < 2) continue
    for (const w of d.words) {
      const texte = w.text.trim()
      if (!single(texte) || vus.has(texte)) continue
      vus.add(texte)
      mots.push({ texte, surete: surete[d.id]?.[w.id] ?? 0 })
    }
  }
  const rang = new Map(shuffle(mots.map((m) => m.texte), graine, 'mots-dictes').map((t, i) => [t, i]))
  return mots.sort((a, b) => a.surete - b.surete || (rang.get(a.texte) ?? 0) - (rang.get(b.texte) ?? 0)).map((m) => m.texte)
}
