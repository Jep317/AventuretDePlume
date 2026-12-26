/**
 * La matière des aides de lecture « comparer » et « découper » : deux calculs
 * sur les mots, sans rien savoir de l'histoire ni de l'écran.
 * - comparer : deux mots mis lettre sous lettre, les lettres qui diffèrent repérées ;
 * - découper : un mot coupé en syllabes écrites (celles qu'on colore dans un livre de lecture).
 */

const VOYELLES = 'aeiouyàâäéèêëîïôöùûüœæ'
/** Deux consonnes qui ne se séparent pas : elles ouvrent ensemble la syllabe suivante. */
const SOUDEES = new Set(['bl', 'br', 'ch', 'cl', 'cr', 'dr', 'fl', 'fr', 'gl', 'gn', 'gr', 'ph', 'pl', 'pr', 'th', 'tr', 'vr'])
const TREMAS = 'äëïöü'

const isVowel = (c: string) => VOYELLES.includes(c.toLowerCase())
/** Un seul mot, fait de lettres seulement. */
export const isWord = (texte: string) => /^\p{L}+$/u.test(texte)

/** Deux voyelles voisines qui ne se disent pas ensemble : « é » puis « a », « o » ou « u » (océan), « a » ou « o » puis « é » (poète), ou un tréma (Noël). */
function hiatus(avant: string, apres: string): boolean {
  const [a, b] = [avant.toLowerCase(), apres.toLowerCase()]
  if (TREMAS.includes(b)) return true
  if ('éè'.includes(a) && 'aâoôu'.includes(b)) return true
  return 'ao'.includes(a) && 'éèê'.includes(b)
}

/**
 * Un mot coupé en syllabes écrites : « Augustin » → Au, gus, tin.
 * Règles de l'école : une consonne entre deux voyelles ouvre la syllabe suivante ;
 * deux consonnes se séparent, sauf celles qui vont ensemble (br, ch, gn…) ; les
 * voyelles voisines restent ensemble (ou, eau, ien), sauf hiatus marqué.
 * `exceptions` : les mots que ces règles coupent mal, donnés tout coupés.
 */
export function cutSyllables(mot: string, exceptions: Record<string, string[]> = {}): string[] {
  const connu = exceptions[mot.toLowerCase()]
  if (connu && connu.join('').toLowerCase() === mot.toLowerCase()) {
    // La coupe est donnée en minuscules : on la reporte sur le mot tel qu'il est écrit.
    let i = 0
    return connu.map((s) => mot.slice(i, (i += s.length)))
  }
  const lettres = Array.from(mot)
  // Les suites de voyelles et de consonnes, dans l'ordre.
  const suites: { v: boolean; t: string[] }[] = []
  for (const c of lettres) {
    const v = isVowel(c)
    const derniere = suites[suites.length - 1]
    if (derniere && derniere.v === v && !(v && hiatus(derniere.t[derniere.t.length - 1], c))) derniere.t.push(c)
    else suites.push({ v, t: [c] })
  }
  if (!suites.some((s) => s.v)) return [mot]
  const syllabes: string[] = []
  let courante = ''
  let aVoyelle = false
  suites.forEach((s, rang) => {
    if (s.v) {
      // Une deuxième voyelle sans consonne entre les deux (hiatus) : nouvelle syllabe.
      if (aVoyelle) {
        syllabes.push(courante)
        courante = ''
      }
      courante += s.t.join('')
      aVoyelle = true
      return
    }
    const derniereSuite = !suites.slice(rang + 1).some((x) => x.v)
    if (!aVoyelle || derniereSuite) {
      // Les consonnes du début, ou celles de la fin : avec leur syllabe.
      courante += s.t.join('')
      return
    }
    const n = s.t.length
    const deux = n >= 2 ? (s.t[n - 2] + s.t[n - 1]).toLowerCase() : ''
    const quiPartent = n >= 2 && SOUDEES.has(deux) ? 2 : 1
    syllabes.push(courante + s.t.slice(0, n - quiPartent).join(''))
    courante = s.t.slice(n - quiPartent).join('')
    aVoyelle = false
  })
  syllabes.push(courante)
  return syllabes.filter(Boolean)
}

/** Un texte en morceaux : les mots coupés en syllabes, le reste (espaces, chiffres, ponctuation) tel quel. */
export function cutText(texte: string, exceptions: Record<string, string[]> = {}): { syllabes?: string[]; autre?: string }[] {
  return (texte.match(/\p{L}+|[^\p{L}]+/gu) ?? []).map((m) => (isWord(m) ? { syllabes: cutSyllables(m, exceptions) } : { autre: m }))
}

export interface LettreComparee {
  c: string
  /** Cette lettre n'est pas la même dans l'autre mot, au même rang. */
  autre: boolean
}

/** Deux mots lettre sous lettre, depuis la gauche. Majuscule ou minuscule : même lettre ; un accent compte. */
export function compareLetters(a: string, b: string): { a: LettreComparee[]; b: LettreComparee[] } {
  const [x, y] = [Array.from(a), Array.from(b)]
  const differe = (i: number) => x[i]?.toLowerCase() !== y[i]?.toLowerCase()
  return { a: x.map((c, i) => ({ c, autre: differe(i) })), b: y.map((c, i) => ({ c, autre: differe(i) })) }
}
