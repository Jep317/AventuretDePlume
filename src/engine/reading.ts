/**
 * Lecture à voix haute : comparer ce que le micro a entendu avec ce que l'enfant doit lire.
 *
 * Principe : on compare des « clés sonores » (orthographe simplifiée : eau → o, ai → è,
 * lettres muettes finales retirées…). La reconnaissance vocale se trompe souvent sur les
 * mots isolés (« lait » → « les », « seize » → « 16 »), donc on est tolérant :
 * - toute la phrase entendue est parcourue, on cherche le mot n'importe où ;
 * - on essaie aussi de coller deux ou trois mots entendus (« anti vol » → « antivol ») ;
 * - une petite différence est acceptée sur les mots longs.
 * Ce qui ne correspond pas est simplement ignoré : jamais de reproche
 * (l'enfant peut réfléchir à voix haute ou parler à quelqu'un).
 * Seule exception : les paires de mots proches (poule / boule), où la clé doit être exacte.
 */

const NUMBERS: Record<string, string> = {
  '0': 'zéro', '1': 'un', '2': 'deux', '3': 'trois', '4': 'quatre', '5': 'cinq', '6': 'six', '7': 'sept', '8': 'huit',
  '9': 'neuf', '10': 'dix', '11': 'onze', '12': 'douze', '13': 'treize', '14': 'quatorze', '15': 'quinze', '16': 'seize',
  '17': 'dix-sept', '18': 'dix-huit', '19': 'dix-neuf', '20': 'vingt', '30': 'trente', '40': 'quarante', '50': 'cinquante',
  '60': 'soixante', '100': 'cent',
}

/** Découpe un texte en mots (minuscules, apostrophes séparées, chiffres écrits en lettres). */
export function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\d+/g, (n) => ` ${NUMBERS[n] ?? n} `)
    .split(/[^a-zàâäéèêëîïôöùûüçœæ0-9]+/)
    .filter(Boolean)
}

const VOWEL = 'aeiouyAEIOUW'

/** Clé sonore approximative d'un mot français. */
export function soundKey(word: string): string {
  let s = word
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[éèêë]/g, 'é')
    .replace(/[àâä]/g, 'a')
    .replace(/[îï]/g, 'i')
    .replace(/[ôö]/g, 'o')
    .replace(/[ùûü]/g, 'u')
    .replace(/[^a-zéç]/g, '')
  if (!s) return ''
  // Petits mots en « -es » (les, des, mes…) et « est » : son è/é
  if (/^[ldmtsc]es$|^est$/.test(s)) return s[0] === 'e' ? 'é' : s[0] + 'é'
  // Fins muettes
  s = s.replace(/(er|ez|et)$/, 'é')
  if (s.length > 3) s = s.replace(/ent$/, 'e') // ils chantent (on garde « lent » à peu près)
  if (s.length > 2) s = s.replace(/[sx]$/, '')
  if (s.length > 2) s = s.replace(/[tdpgz]$/, '')
  if (s.length > 2) s = s.replace(/e$/, '')
  s = s
    .replace(/eau|au/g, 'o')
    .replace(/ph/g, 'f')
    .replace(/qu/g, 'k')
    .replace(/ch/g, 'S')
    .replace(/gn/g, 'N')
    .replace(/oe?u/g, 'U')
    .replace(/oi/g, 'W')
    .replace(/eu/g, 'E')
    .replace(/(ai|ei)/g, 'é')
    .replace(/g(?=[ei])/g, 'j')
    .replace(/gu(?=[eiéy])/g, 'g')
    .replace(/c(?=[eiéy])/g, 's')
    .replace(/ç/g, 's')
    .replace(/c/g, 'k')
    .replace(/h/g, '')
    .replace(/y/g, 'i')
  // Nasales (pas devant une voyelle ni un m/n doublé)
  const nasal = (re: RegExp, to: string) => {
    s = s.replace(re, (m, _a, off: number, all: string) => {
      const next = all[off + m.length]
      return next && VOWEL.includes(next) ? m : to
    })
  }
  nasal(/(ain|ein|in|im|un|um)(?!n|m)/g, 'I')
  nasal(/(an|am|en|em)(?!n|m)/g, 'A')
  nasal(/(on|om)(?!n|m)/g, 'O')
  // s entre deux voyelles = z ; lettres doublées
  s = s.replace(/([aeiouéAEIOUW])s(?=[aeiouéAEIOUW])/g, '$1z')
  s = s.replace(/(.)\1+/g, '$1')
  return s
}

/** Distance d'édition (nombre de lettres à changer). */
export function distance(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)])
  for (let j = 1; j <= n; j++) d[0][j] = j
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[m][n]
}

/**
 * Écart toléré selon la longueur de la clé : aucun pour les mots courts (maman / mamie,
 * beaucoup / beaucoupe sont refusés), une lettre pour les mots moyens, deux pour les longs.
 * Le début du mot doit toujours être le même.
 */
const tolerance = (key: string, strict: boolean) => (strict || key.length <= 4 ? 0 : key.length <= 7 ? 1 : 2)

/** Le mot attendu se trouve-t-il dans ce qui a été entendu ? */
/** Mot écrit sans accents (le micro choisit lui-même « fraîche » ou « fraiche »). */
const plain = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe')

/**
 * `exact` : aucune indulgence ajoutée par le jeu. Le mot écrit par le micro doit être
 * exactement le mot attendu (seuls les accents sont ignorés). Le micro a sa propre
 * indulgence : il écrit toujours un vrai mot (« souse » devient « sous »).
 */
export function heardWord(target: string, heard: string[], opts: { strict?: boolean; exact?: boolean } = {}): boolean {
  const tk = tokens(target)
  if (opts.exact) {
    const want = plain(tk.join(''))
    return heard.some((h) => {
      const t = tokens(h).map(plain)
      for (let i = 0; i < t.length; i++)
        for (let len = 1; len <= 3 && i + len <= t.length; len++) if (t.slice(i, i + len).join('') === want) return true
      return false
    })
  }
  const want = soundKey(tk.join(''))
  if (!want) return false
  const tol = tolerance(want, !!opts.strict)
  for (const h of heard) {
    const t = tokens(h)
    for (let i = 0; i < t.length; i++)
      for (let len = 1; len <= 3 && i + len <= t.length; len++) {
        const k = soundKey(t.slice(i, i + len).join(''))
        if (k === want || (tol > 0 && k[0] === want[0] && Math.abs(k.length - want.length) <= tol && distance(k, want) <= tol)) return true
      }
  }
  return false
}

/** Petits mots qu'on ne compte pas pour valider une phrase (souvent mal entendus). */
const SMALL = new Set(['le', 'la', 'les', 'l', 'de', 'des', 'd', 'du', 'un', 'une', 'j', 'a', 'à', 'au', 'aux', 'et', 'me', 'sa', 'il', 'y', 'en', 'je', 'mon', 'ils'])

/**
 * Mots d'une phrase, avec ceux qui comptent pour la valider.
 * Ne comptent pas : les petits mots (souvent mal entendus) et les prénoms
 * (majuscule au milieu de la phrase : le micro les écrit rarement bien).
 */
export function sentenceWords(sentence: string, exact = false): { text: string; key: string; counts: boolean }[] {
  return sentence
    .split(/\s+/)
    .filter(Boolean)
    .map((w, i) => {
      const parts = tokens(w)
      const main = parts[parts.length - 1] ?? ''
      const raw = w.replace(/^.*['’]/, '')
      const name = i > 0 && /^[A-ZÀ-Ý]/.test(raw)
      return { text: w, key: main, counts: !!main && (exact || !SMALL.has(main)) && !name }
    })
}

/** Mots de la phrase reconnus dans ce qui a été entendu (indices), en gardant ceux déjà trouvés. */
export function heardInSentence(sentence: string, heard: string[], already: Set<number> = new Set(), exact = false): Set<number> {
  const out = new Set(already)
  sentenceWords(sentence, exact).forEach((w, i) => {
    if (!out.has(i) && w.key && heardWord(w.key, heard, { exact })) out.add(i)
  })
  return out
}

/**
 * Une phrase est lue quand tous les mots qui comptent ont été entendus, jusqu'au dernier
 * (on ne valide pas une phrase à moitié lue). Pour une longue phrase (6 mots qui comptent
 * ou plus), un seul mot peut manquer, jamais le dernier : le micro en rate parfois un.
 */
export function sentenceDone(sentence: string, found: Set<number>, exact = false): boolean {
  const ws = sentenceWords(sentence, exact)
  const counting = ws.map((w, i) => (w.counts ? i : -1)).filter((i) => i >= 0)
  if (counting.length === 0) return found.size > 0
  if (!found.has(counting[counting.length - 1])) return false
  const missing = counting.filter((i) => !found.has(i)).length
  return missing <= (!exact && counting.length >= 6 ? 1 : 0)
}

/** Étoiles d'une lecture : selon la part d'éléments lus sans l'aide de Plume (jamais zéro). */
export function readingStars(helped: number, total: number): number {
  if (total <= 0) return 1
  const r = helped / total
  return r <= 0.1 ? 3 : r <= 0.34 ? 2 : 1
}
