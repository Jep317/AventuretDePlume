import { describe, expect, it } from 'vitest'
import { adjacentRun, checkPart, earnsBlueStar, spanFor, spanText, expected, hasDictation, parseDictation, plainText, sentenceOf } from './dictation'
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
  it('les dictées 3 à 10 ont une dictée complète écrivable au clavier', () => {
    const withText = DEFAULT_DICTEES.filter((d) => hasDictation(d.text))
    expect(withText.map((d) => d.number)).toEqual([3, 4, 5, 6, 7, 8, 9, 10])
    for (const d of withText)
      for (const p of parseDictation(d.text!))
        if (p.kind === 'blank') for (const c of chars(expected(p.text))) expect(ALL_KEYS.has(c), `${d.id} « ${c} »`).toBe(true)
  })
  it('correction mot par mot : une chance par mot faux', () => {
    let c = checkPart('un garcon arive', 'Un garçon arrive')
    expect(c).toMatchObject({ kind: 'fix', words: ['un', '', 'arive'], hole: 1, used: [1] })
    // garçon corrigé : arrive a encore sa chance
    c = checkPart('un garçon arive', 'Un garçon arrive', [1])
    expect(c).toMatchObject({ kind: 'fix', words: ['un', 'garçon', ''], hole: 2, used: [1, 2], revealed: [] })
    // garçon toujours faux après sa chance : montré, puis arrive vidé
    c = checkPart('un garsson arive', 'Un garçon arrive', [1])
    expect(c).toMatchObject({ kind: 'fix', words: ['un', 'garçon', ''], hole: 2, revealed: [1], newlyRevealed: [1] })
    // tout juste
    expect(checkPart('un garçon arrive', 'Un garçon arrive', [1, 2], [1])).toEqual({ kind: 'correct', revealed: [1] })
  })
  it('mot oublié, mot en trop', () => {
    expect(checkPart('un arrive', 'Un garçon arrive')).toMatchObject({ kind: 'fix', words: ['un', '', 'arrive'], hole: 1 })
    expect(checkPart('un garçon arrive vite', 'Un garçon arrive')).toMatchObject({ kind: 'extra', word: 3 })
    expect(checkPart('un garçon arrive vite', 'Un garçon arrive', [3])).toEqual({ kind: 'correct', revealed: [3] })
    expect(checkPart('un garçon', 'Un garçon arrive')).toMatchObject({ kind: 'fix', words: ['un', 'garçon', ''], hole: 2 })
  })
  it('l’enfant peut continuer sur le trou suivant s’il est collé', () => {
    const p = parseDictation('Nélya a une [belle robe] [avec des fleurs]. [Il] part.')
    expect(adjacentRun(p, 0)).toEqual([2, 5])
    expect(adjacentRun(p, 2)).toEqual([1])
    expect(spanFor([2, 5], 2)).toBe(1)
    expect(spanFor([2, 5], 3)).toBe(2)
    expect(spanFor([2, 5], 2, 2)).toBe(2)
    expect(spanText(p, 0, 2)).toBe('belle robe avec des fleurs')
  })
})
