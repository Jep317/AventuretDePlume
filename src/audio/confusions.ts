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
}

export interface ConfuseOptions {
  /** Ne pas ajouter la lettre muette (liaison permise avec le mot suivant). */
  noSilent?: boolean
  /** Table de confusions à utiliser (par défaut CONFUSIONS). */
  table?: Record<string, string[]>
}

/**
 * Le mot où chaque son accepte aussi ses confusions, plus la lettre muette finale en son facultatif.
 * Les variantes déjà admises par le dictionnaire (r roulé, o ouvert ou fermé…) sont gardées.
 */
export function confused(w: TWord, opts: ConfuseOptions = {}): Confused {
  const table = opts.table ?? CONFUSIONS
  const c = structuredClone(w)
  const name = plain(w.text)
  for (const sy of c.syllables)
    for (const ph of sy.phones) {
      const have = new Set([ph.ipa, ...((ph.alts ?? []) as [string, number][]).map((a) => a[0])])
      const more = (table[ph.ipa] ?? []).filter((x) => !have.has(x))
      ph.alts = [...((ph.alts ?? []) as [string, number][]), ...more.map((x) => [x, 0] as [string, number])]
    }
  const lastSy = c.syllables[c.syllables.length - 1]
  const last = lastSy.phones[lastSy.phones.length - 1]
  const extraLabels: string[] = []
  const add = (ipa: string, label: string) => {
    const p: Phone = { ipa, nucleus: false, alts: [['', 0]], tense: null, length: null }
    lastSy.phones.push(p)
    extraLabels.push(label)
  }
  if (!opts.noSilent) {
    const letter = name.slice(-1)
    const sound = SILENT_LETTER[letter]
    if (sound && last.ipa !== sound) add(sound, `${letter} de « ${name} »`)
    // Verbe ou mot en « -er » lu « ère » (gronder → « grondère ») : un r final en plus.
    else if (!sound && name.endsWith('er') && last.ipa === 'e') add('ʁ', `r de « ${name} »`)
  }
  return { word: c, extra: extraLabels.length, extraLabels }
}
