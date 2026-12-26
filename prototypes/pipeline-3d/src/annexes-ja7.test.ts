// Les jeux 8, 11 et 20 (lot JA7), sans écran : Lino lit, les blagues, la marelle.
import { describe, expect, it } from 'vitest'
import { BIEN, Ecoute, estLino } from './lino-lit'
import { HISTOIRES, lirePhrase } from './lino-lit.textes'
import { estBlagues, ordreDesFins } from './blagues'
import { PUBLIC, RIRES, SERIES } from './blagues.textes'
import { estMarelle, Saut } from './marelle'
import { MARELLES } from './marelle.textes'
import { places } from './marelle-place'

describe('Lino lit', () => {
  it('sait quel mot est lu de travers, même au milieu de la phrase', () => {
    expect(lirePhrase('Il met sa [patte|natte] dans la crème !')).toEqual({ mots: ['Il', 'met', 'sa', 'patte', 'dans', 'la', 'crème\u00a0!'], faux: 3, juste: 'Il met sa patte dans la crème !', lu: 'Il met sa natte dans la crème !' })
    expect(lirePhrase('Papi dort.').faux).toBeNull()
  })
  it('se trompe de moins en moins : 4, 3, puis 2 erreurs ; le mot dit n’est jamais le mot écrit', () => {
    const l = HISTOIRES.map((h) => h.phrases.map(lirePhrase))
    expect(l.map((h) => h.filter((p) => p.faux !== null).length)).toEqual([4, 3, 2])
    for (const p of l.flat()) {
      expect(p.lu === p.juste).toBe(p.faux === null)
      if (p.faux !== null) expect(p.lu.replace(/ ([!?])/g, '\u00a0$1').split(' ').findIndex((m, i) => m !== p.mots[i])).toBe(p.faux)
    }
  })
  it('aide de plus en plus, et met de côté ce qui a été essayé', () => {
    const e = new Ecoute(lirePhrase('Le [mouton|bouton] rit fort.'))
    expect([e.essayer(BIEN), e.essayer(0), e.essayer(2)]).toEqual(['bien', 'suivre', 'ecarte'])
    expect(e.ecartes).toEqual([BIEN, 0, 2])
    expect(e.essayer(1)).toBe('juste')
    expect(new Ecoute(lirePhrase('Il rit.')).essayer(BIEN)).toBe('juste')
    expect(new Ecoute(lirePhrase('Il rit.')).essayer(0)).toBe('mot')
  })
})
describe('Barnabé doit rire', () => {
  it('quatre blagues par tournée, trois fins différentes, un rire pour chacun de ceux qui entrent', () => {
    for (const s of SERIES) { expect(s).toHaveLength(PUBLIC.length + 1); for (const b of s) expect(new Set([b.drole, b.serieuse, b.rien]).size).toBe(3) }
    expect(PUBLIC.every((q) => RIRES[q]?.qui === q)).toBe(true)
  })
  it('la fin drôle n’est pas toujours à la même place', () => {
    for (const s of [0, 1]) expect(new Set([0, 1, 2, 3].map((i) => ordreDesFins(s, i).indexOf('drole'))).size).toBe(3)
  })
})
describe('la marelle', () => {
  it('chaque phrase a une case par mot, mélangées, une seule majuscule et un seul point', () => {
    for (const { phrase, cases } of MARELLES.flat()) {
      const mots = phrase.split(' ')
      expect([...cases].sort()).toEqual(mots.map((_, i) => i))
      expect(cases.some((k, i) => k !== i)).toBe(true)
      expect(mots.map((m) => /^\p{Lu}/u.test(m)).lastIndexOf(true)).toBe(0)
      expect(mots.findIndex((m) => m.endsWith('.'))).toBe(mots.length - 1)
      expect(new Set(mots).size).toBe(mots.length)          // deux cases pareilles : on ne saurait pas laquelle
      expect(places(mots.length)).toHaveLength(mots.length)
    }
  })
  it('on avance mot à mot ; les aides : la majuscule, relire, le point, puis ce qui est essayé s’efface jusqu’au saut suivant', () => {
    const s = new Saut('Les petits mulots sautent.')
    expect([s.essayer(1), s.essayer(3), s.essayer(2)]).toEqual(['debut', 'fin', 'ecarte'])
    expect(s.ecartes).toEqual([1, 3, 2])
    expect(s.essayer(0)).toBe('juste')
    expect(s.ecartes).toEqual([])
    expect(s.essayer(2)).toBe('suite')
    for (const i of [1, 2, 3]) expect(s.essayer(i)).toBe('juste')
    expect(s.fini).toBe(true)
    expect(s.debut).toBe('Les petits mulots sautent.')
  })
})
it('une trace de la mauvaise forme est refusée', () => {
  expect([estLino({ histoires: 2 }), estBlagues({ series: 1 }), estMarelle({ finies: 1 })]).toEqual([true, true, true])
  expect([estLino([1]), estLino({ histoires: -1 }), estBlagues('x'), estMarelle({ finies: 0.5 })]).toEqual([false, false, false, false])
})
