/** Variantes à un son près d'un mot (pour explorer ce que le modèle distingue) : substitutions, oublis, sons ajoutés. */
import type { TWord, Phone } from '../../src/audio/pronunciada.ts'

export const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'y', 'ɛ', 'ɔ', 'ə', 'ø', 'œ', 'ɑ', 'ɑ̃', 'ɛ̃', 'ɔ̃', 'œ̃'])
const CONS: Record<string, string[]> = {
  p: ['b', 't', 'k'], b: ['p', 'd', 'v', 'm'], t: ['d', 'p', 'k'], d: ['t', 'b', 'g'], k: ['g', 't', 'p'], g: ['k', 'ʒ', 'd'],
  f: ['v', 's'], v: ['f', 'b', 'z'], s: ['z', 'ʃ', 'f'], z: ['s', 'ʒ', 'v'], ʃ: ['ʒ', 's'], ʒ: ['ʃ', 'z', 'g'],
  m: ['n', 'b'], n: ['m', 'l', 'd'], l: ['ʁ', 'n'], ʁ: ['l'], w: ['ɥ', 'v'], ɥ: ['w'], j: ['l'],
}
const VOW: Record<string, string[][]> = {
  u: [['o'], ['y'], ['ø']], o: [['u'], ['ɔ̃'], ['a'], ['ø']], ɔ: [['u'], ['a'], ['œ']], y: [['u'], ['i'], ['ø']], i: [['y'], ['e']],
  e: [['ə'], ['i'], ['a']], ɛ: [['a'], ['i'], ['œ']], a: [['ɑ̃'], ['o'], ['ɛ']], ə: [['e'], ['o'], ['a']],
  'ɑ̃': [['a', 'n'], ['ɔ̃'], ['a'], ['ɛ̃']], 'ɛ̃': [['i', 'n'], ['ɑ̃'], ['ɛ', 'n'], ['ɛ']], 'ɔ̃': [['o', 'n'], ['ɑ̃'], ['o']],
  ø: [['u'], ['e'], ['o'], ['y']], œ: [['u'], ['ɛ'], ['ɔ']],
}
const FINAL_ADD = ['s', 't', 'z', 'd', 'p', 'ʁ', 'l', 'n', 'k']

export interface Variant { type: 'sub-c' | 'sub-v' | 'del' | 'add'; label: string; ipas: string[]; word: TWord; at: number }

const mk = (ipa: string, nucleus = false): Phone => ({ ipa, nucleus, alts: [], tense: null, length: null })

export function flat(w: TWord) {
  return w.syllables.flatMap((sy, si) => sy.phones.map((ph, pi) => ({ ph, si, pi })))
}
export const ipasOf = (w: TWord) => flat(w).map((x) => x.ph.ipa)

/** Le mot avec le son `i` remplacé par `to` (vide = retiré). */
export function edit(w: TWord, i: number, to: string[]): TWord {
  const c = structuredClone(w)
  const { si, pi, ph } = flat(w)[i]
  c.syllables[si].phones.splice(pi, 1, ...to.map((x, k) => mk(x, !!ph.nucleus && k === 0)))
  c.syllables = c.syllables.filter((sy) => sy.phones.length)
  return c
}
export function append(w: TWord, ipa: string): TWord {
  const c = structuredClone(w)
  c.syllables[c.syllables.length - 1].phones.push(mk(ipa))
  return c
}

export function variantsOf(w: TWord): Variant[] {
  const all = flat(w)
  const base = all.map((x) => x.ph.ipa)
  const out: Variant[] = []
  const seen = new Set([base.join(' ')])
  const push = (v: Variant) => {
    const k = v.ipas.join(' ')
    if (seen.has(k)) return
    seen.add(k)
    out.push(v)
  }
  all.forEach(({ ph }, i) => {
    const alts = new Set((ph.alts ?? []).map((a) => (a as [string, number])[0]))
    for (const to of CONS[ph.ipa] ?? [])
      if (!alts.has(to)) push({ type: 'sub-c', label: `${ph.ipa}→${to}@${i}`, at: i, word: edit(w, i, [to]), ipas: [...base.slice(0, i), to, ...base.slice(i + 1)] })
    for (const to of VOW[ph.ipa] ?? [])
      if (!alts.has(to.join(''))) push({ type: 'sub-v', label: `${ph.ipa}→${to.join('')}@${i}`, at: i, word: edit(w, i, to), ipas: [...base.slice(0, i), ...to, ...base.slice(i + 1)] })
    const rest = [...base.slice(0, i), ...base.slice(i + 1)]
    if (!alts.has('') && base.length >= 3 && rest.some((x) => VOWELS.has(x)))
      push({ type: 'del', label: `-${ph.ipa}@${i}`, at: i, word: edit(w, i, []), ipas: rest })
  })
  for (const a of FINAL_ADD)
    if (base[base.length - 1] !== a) push({ type: 'add', label: `+${a}`, at: base.length, word: append(w, a), ipas: [...base, a] })
  return out
}
