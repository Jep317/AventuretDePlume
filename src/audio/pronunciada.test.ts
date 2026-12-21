import { describe, expect, it } from 'vitest'
import { confuseWord, targetOf, trapAt, trimSilence, type Target, type TWord, type WordScore } from './pronunciada'
import { confused } from './confusions'
import { findFault, LIMITS } from './decide'

const wordOf = (text: string) => (targetOf(text) as Target).words[0]
const phones = (w: TWord) => w.syllables.flatMap((s) => s.phones)
const alts = (w: TWord, i: number) => ((phones(w)[i].alts ?? []) as [string, number][]).map((a) => a[0])

describe('mot « avec confusions »', () => {
  it('lettre muette : son facultatif à la fin', () => {
    const c = confused(wordOf('loup'))
    expect(c.extra).toBe(1)
    expect(phones(c.word).map((p) => p.ipa)).toEqual(['l', 'u', 'p'])
    expect(alts(c.word, 2)).toEqual([''])
    // s final : « troisse » ou « troize »
    const t = confused(wordOf('trois'))
    expect(alts(t.word, phones(t.word).length - 1)).toEqual(['', 'z'])
    expect(t.extraLabels[0]).toContain('s de « trois »')
  })
  it('pas de son ajouté si la lettre se prononce, ni avec noSilent', () => {
    expect(confused(wordOf('ogre')).extra).toBe(0)
    expect(confused(wordOf('loup'), { noSilent: true }).extra).toBe(0)
  })
  it('« -er » lu « ère » : r facultatif', () => {
    const c = confused(wordOf('gronder'))
    expect(c.extra).toBe(1)
    expect(phones(c.word).slice(-1)[0].ipa).toBe('ʁ')
  })
  it('chaque son accepte ses confusions, sans perdre les variantes du dictionnaire', () => {
    const c = confused(wordOf('vivre'))
    expect(alts(c.word, 0)).toContain('b')
    expect(alts(c.word, 0)).toContain('f')
    const g = confused(wordOf('gros'))
    // r roulé du dictionnaire gardé, l ajouté
    expect(alts(g.word, 1)).toContain('ʀ')
    expect(alts(g.word, 1)).toContain('l')
    expect(c.confusions[0]).toContain('b')
  })
  it('petit mot : seulement la lettre muette', () => {
    const c = confused(wordOf('gris'), { silentOnly: true })
    expect(c.extra).toBe(1)
    expect(c.confusions.every((x) => x.length === 0)).toBe(true)
  })
})

describe('mots pièges', () => {
  it('autre mot de la paire, de même longueur : jugé son par son', () => {
    const { cf, same, other } = confuseWord('chaud', wordOf('chaud'))
    expect(same.map((x) => x.label)).toContain('seau')
    expect(other.length).toBe(0)
    expect(alts(cf.word, 0)).toContain('s')
    expect(trapAt(wordOf('chaud'), same, 0)).toBe('seau')
    expect(trapAt(wordOf('chaud'), same, 1)).toBeUndefined()
  })
  it('piège de longueur différente : analyse à part', () => {
    const { other } = confuseWord('trou', wordOf('trou'))
    expect(other.map((x) => x.label)).toContain('trois')
    expect(targetOf('treize')).toBeTruthy()
  })
})

describe('décision sur un mot', () => {
  const score = (ps: [string, number, number][]): WordScore => ({ text: 'x', prob: 0.9, phones: ps.map(([ipa, llr_sub, llr_del]) => ({ ipa, prob: 0.9, llr_sub, llr_del })) })
  const cf = confused(wordOf('loup'))
  it('bonne lecture', () => {
    const a = score([['l', -0.3, 5], ['u', -0.5, 6]])
    const b = score([['l', -0.2, 5], ['u', -0.4, 6], ['p', -1, 0]])
    expect(findFault(a, b, cf, LIMITS.word)).toBeNull()
  })
  it('« lo » : une voyelle proche explique mieux le son', () => {
    const a = score([['l', -0.3, 5], ['u', -7, 6]])
    const b = score([['l', -0.2, 5], ['u', -0.4, 6], ['p', -1, 0]])
    expect(findFault(a, b, cf, LIMITS.word)?.kind).toBe('confusion')
  })
  it('« loupe » : la lettre muette est entendue', () => {
    const a = score([['l', -0.3, 5], ['u', -0.5, 6]])
    const b = score([['l', -0.2, 5], ['u', -0.4, 6], ['p', -1, 3.5]])
    expect(findFault(a, b, cf, LIMITS.word)?.kind).toBe('ajout')
    expect(findFault(a, b, cf, LIMITS.word, { skipExtra: true })).toBeNull()
  })
  it('« ou » : consonne oubliée', () => {
    const a = score([['l', -6, -7], ['u', -0.5, 6]])
    expect(findFault(a, undefined, null, LIMITS.word)?.kind).toBe('oubli')
  })
  it('« grou » pour « gros » : le « o » est jugé contre « ou », noté à sa place', () => {
    const g = confused(wordOf('gros'), { contrast: true })
    expect(phones(g.word).map((p) => p.ipa)).toEqual(['g', 'ʁ', 'u', 's'])
    expect(g.contrast).toEqual([false, false, true])
    // Sans l'option (phrases) : le « o » reste, « ou » est seulement accepté en plus.
    expect(phones(confused(wordOf('gros')).word)[2].ipa).toBe('o')
    const a = score([['g', -0.2, 5], ['ʁ', -0.1, 6], ['o', -0.4, 4]])
    // Bien lu : « ou » est nettement moins bon que « o ».
    expect(findFault(a, score([['g', -0.2, 5], ['ʁ', -0.1, 6], ['u', -4.5, 1], ['s', -1, 0]]), g, LIMITS.word)).toBeNull()
    // « grou » : « ou » est presque aussi bon.
    // (limite du banc, -0,85 ; coupée dans le jeu le 20/12 : refus à tort sur la voix de Jérémie)
    const f = findFault(a, score([['g', -0.2, 5], ['ʁ', -0.1, 6], ['u', -0.9, 3], ['s', -1, 0]]), g, { ...LIMITS.word, contrast: -0.85 })
    expect(f?.kind).toBe('confusion')
    expect(findFault(a, score([['g', -0.2, 5], ['ʁ', -0.1, 6], ['u', -0.3, 3], ['s', -1, 0]]), g, LIMITS.word)).toBeNull()
    expect(f?.slot).toBe(2)
    // Dans une phrase, ce jugement n'est pas fait.
    expect(findFault(a, score([['g', -0.2, 5], ['ʁ', -0.1, 6], ['u', -0.9, 3], ['s', -1, 0]]), g, LIMITS.sentence)).toBeNull()
  })
})

describe('silences retirés', () => {
  it('garde la voix et un peu de marge', () => {
    const x = new Float32Array(16000 * 2)
    for (let i = 16000; i < 16000 + 8000; i++) x[i] = Math.sin(i / 5) * 0.3
    const y = trimSilence(x)
    expect(y.length).toBeGreaterThan(8000 + 1600)
    expect(y.length).toBeLessThan(8000 + 1600 + 4000 + 700)
    expect(trimSilence(new Float32Array(100))).toHaveLength(100)
  })
})
