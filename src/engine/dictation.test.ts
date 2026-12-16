import { describe, expect, it } from 'vitest'
import { earnsBlueStar, expected, hasDictation, parseDictation, plainText, sentenceOf } from './dictation'
import { DEFAULT_DICTEES } from '../data/dictees'
import { ALL_KEYS } from '../components/Keyboard'
import { chars } from './spelling'

describe('dictée complète', () => {
  const t = '[Un garçon arrive] à l\u2019école [avec son ballon]. Éléna lit. [Qui a chaud], [quand] ?'
  it('découpe les morceaux à écrire', () => {
    const p = parseDictation(t)
    expect(p.filter((x) => x.kind === 'blank').map((x) => x.text)).toEqual(['Un garçon arrive', 'avec son ballon', 'Qui a chaud', 'quand'])
    expect(p.map((x) => x.text).join('')).toBe(plainText(t))
  })
  it('réponse attendue sans majuscule ni ponctuation', () => {
    expect(expected('Un garçon arrive')).toBe('un garçon arrive')
    expect(expected('anorak, quand')).toBe('anorak quand')
    expect(expected('L\u2019eau')).toBe("l'eau")
  })
  it('phrase contenant un morceau', () => {
    const p = parseDictation(t)
    expect(sentenceOf(p, 1)).toBe('Un garçon arrive à l\u2019école avec son ballon.')
    expect(sentenceOf(p, 3)).toBe('Qui a chaud, quand ?')
  })
  it('étoile bleue seulement si tout est juste', () => {
    expect(earnsBlueStar([true, true])).toBe(true)
    expect(earnsBlueStar([true, false])).toBe(false)
    expect(earnsBlueStar([])).toBe(false)
  })
  it('les dictées 3 à 7 ont une dictée complète écrivable au clavier', () => {
    const withText = DEFAULT_DICTEES.filter((d) => hasDictation(d.text))
    expect(withText.map((d) => d.number)).toEqual([3, 4, 5, 6, 7])
    for (const d of withText)
      for (const p of parseDictation(d.text!))
        if (p.kind === 'blank') for (const c of chars(expected(p.text))) expect(ALL_KEYS.has(c), `${d.id} « ${c} »`).toBe(true)
  })
})
