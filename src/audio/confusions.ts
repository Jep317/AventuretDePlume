import type { Phone, TWord } from './pronunciada'

/**
 * Sons qu'un lecteur débutant dit à la place d'un autre (consonnes sourdes/sonores, lettres miroir,
 * voyelles voisines, voyelle nasale lue « voyelle + n »…). Pour chaque son attendu, la liste des
 * sons à comparer. Le mot « avec confusions » accepte n'importe lequel de ces sons à chaque place :
 * en le notant sur le même enregistrement que le mot exact, on mesure combien une erreur explique
 * mieux ce qui a été dit que le mot attendu (voir decide.ts).
 */
export const CONFUSIONS: Record<string, string[]> = {
  p: ['b', 't', 'k'],
  b: ['p', 'd', 'v', 'm'],
  t: ['d', 'p', 'k'],
  d: ['t', 'b', 'g'],
  k: ['g', 't', 'p'],
  g: ['k', 'ʒ', 'd'],
  f: ['v', 's'],
  v: ['f', 'b', 'z'],
  s: ['z', 'ʃ', 'f'],
  z: ['s', 'ʒ', 'v'],
  ʃ: ['ʒ', 's'],
  ʒ: ['ʃ', 'z', 'g'],
  m: ['n', 'b'],
  n: ['m', 'l', 'd'],
  l: ['ʁ', 'n'],
  ʁ: ['l'],
  w: ['ɥ', 'v'],
  ɥ: ['w'],
  j: ['l'],
  u: ['o', 'y', 'ø'],
  o: ['u', 'ɔ̃', 'a', 'ø'],
  ɔ: ['u', 'a', 'œ'],
  y: ['u', 'i', 'ø'],
  i: ['y', 'e'],
  e: ['ə', 'i', 'a'],
  ɛ: ['a', 'i', 'œ'],
  a: ['ɑ̃', 'o', 'ɛ'],
  ə: ['e', 'o', 'a'],
  'ɑ̃': ['an', 'ɔ̃', 'a', 'ɛ̃'],
  'ɛ̃': ['in', 'ɑ̃', 'ɛn', 'ɛ'],
  'ɔ̃': ['on', 'ɑ̃', 'o'],
  ø: ['u', 'e', 'o', 'y'],
  œ: ['u', 'ɛ', 'ɔ'],
}

/**
 * Sons jugés « l'un contre l'autre » : dans le mot avec confusions, le son attendu est REMPLACÉ par
 * celui-ci (au lieu de l'accepter en plus). Le modèle note un vrai « ou » comme un bon /o/ (« trou »
 * dit pour « trop » : /o/ 98 %) : accepter « ou » en plus ne montre aucun écart. Noté à part, « ou »
 * reste nettement moins bon que /o/ quand c'est bien un « o » qui est dit (40 vraies voix : écart
 * de -8,3 à -1,0) et presque aussi bon quand c'est un « ou » (5 vraies voix : -1,0 à -0,3).
 */
export const CONTRAST: Record<string, string> = { o: 'u', ɔ: 'u' }

/** Son d'une lettre muette finale si l'enfant la prononce. */
export const SILENT_LETTER: Record<string, string> = { s: 's', x: 's', z: 'z', t: 't', d: 'd', p: 'p', g: 'g' }

const plain = (w: string) =>
  w
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^.*[’']/, '')
    .replace(/[^a-z]/g, '')

export interface Confused {
  word: TWord
  /** Nombre de sons facultatifs ajoutés à la fin (lettre muette) : ce sont les derniers sons du mot. */
  extra: number
  /** Étiquette de chaque son ajouté (« s de trois »). */
  extraLabels: string[]
  /** Pour chaque son du mot, les sons acceptés à sa place dans cette version (pour l'adulte). */
  confusions: string[][]
  /** Sons jugés « l'un contre l'autre » (CONTRAST) : le son attendu n'est pas dans cette version. */
  contrast: boolean[]
}

export interface ConfuseOptions {
  /** Ne pas ajouter la lettre muette (liaison permise avec le mot suivant). */
  noSilent?: boolean
  /** Table de confusions à utiliser (par défaut CONFUSIONS). */
  table?: Record<string, string[]>
  /** Son facultatif à ajouter à la fin, quelle que soit l'orthographe (banc d'essai). */
  extra?: string
  /** Mots pièges de même longueur (autre mot d'une paire : « boule » pour « poule ») : leurs sons sont acceptés aussi. */
  traps?: TWord[]
  /** Seulement la lettre muette, pas de confusions de sons (petits mots). */
  silentOnly?: boolean
  /** Juger « l'un contre l'autre » les sons de CONTRAST (mots seuls ; pas réglé pour les phrases). */
  contrast?: boolean
}

const flat = (w: TWord) => w.syllables.flatMap((sy) => sy.phones)

/**
 * Le mot où chaque son accepte aussi ses confusions, plus la lettre muette finale en son facultatif.
 * Les variantes déjà admises par le dictionnaire (r roulé, o ouvert ou fermé…) sont gardées.
 */
export function confused(w: TWord, opts: ConfuseOptions = {}): Confused {
  const table = opts.table ?? CONFUSIONS
  const c = structuredClone(w)
  const name = plain(w.text)
  const phones = flat(c)
  const n = phones.length
  const traps = (opts.traps ?? []).map(flat).filter((t) => t.length === n)
  const confusions: string[][] = []
  const contrast: boolean[] = []
  phones.forEach((ph, i) => {
    // Son jugé contre un autre (« o » contre « ou ») : seul l'autre son reste à cette place.
    const versus = opts.contrast && !opts.silentOnly ? CONTRAST[ph.ipa] : undefined
    if (versus && traps.every((t) => t[i].ipa === ph.ipa)) {
      ph.ipa = versus
      ph.alts = []
      confusions.push([versus])
      contrast.push(true)
      return
    }
    contrast.push(false)
    const have = new Set([ph.ipa, ...((ph.alts ?? []) as [string, number][]).map((a) => a[0])])
    const more: string[] = []
    const add = (x: string) => {
      if (have.has(x)) return
      have.add(x)
      more.push(x)
    }
    for (const t of traps) add(t[i].ipa)
    if (!opts.silentOnly) (table[ph.ipa] ?? []).forEach(add)
    confusions.push(more)
    ph.alts = [...((ph.alts ?? []) as [string, number][]), ...more.map((x) => [x, 0] as [string, number])]
  })
  const lastSy = c.syllables[c.syllables.length - 1]
  const last = phones[n - 1]
  const extraLabels: string[] = []
  const add = (ipa: string, label: string, also: string[] = []) => {
    const p: Phone = { ipa, nucleus: false, alts: [['', 0], ...also.map((x) => [x, 0])], tense: null, length: null }
    lastSy.phones.push(p)
    extraLabels.push(label)
  }
  if (opts.extra) add(opts.extra, `/${opts.extra}/ après « ${name} »`)
  else if (!opts.noSilent && last) {
    const letter = name.slice(-1)
    const sound = SILENT_LETTER[letter]
    // « s » ou « x » final : dit /s/ (« troisse ») ou /z/ (« troize », liaison sans le mot suivant).
    if (sound && last.ipa !== sound && !(sound === 's' && last.ipa === 'z')) add(sound, `${letter} de « ${name} »`, sound === 's' ? ['z'] : [])
    // Verbe ou mot en « -er » lu « ère » (gronder → « grondère ») : un r final en plus.
    else if (!sound && name.endsWith('er') && last.ipa === 'e') add('ʁ', `r de « ${name} »`)
  }
  return { word: c, extra: extraLabels.length, extraLabels, confusions, contrast }
}
