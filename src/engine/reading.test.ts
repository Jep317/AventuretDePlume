import { describe, expect, it } from 'vitest'
import { heardInSentence, heardWord, readingStars, sentenceDone, soundKey } from './reading'
import { LECTURES, itemsOf } from '../data/lectures'

describe('lecture à voix haute', () => {
  it('reconnaît le mot lu, même mal transcrit', () => {
    expect(heardWord('lait', ['les'])).toBe(true)
    expect(heardWord('nez', ['né'])).toBe(true)
    expect(heardWord('seize', ['16'])).toBe(true)
    expect(heardWord('antivol', ['anti vol'])).toBe(true)
    expect(heardWord('bateau', ['le bato'])).toBe(true)
    expect(heardWord('important', ['importants'])).toBe(true)
    expect(heardWord('chanter', ['chanté'])).toBe(true)
    expect(heardWord('frite', ['frites'])).toBe(true)
    expect(heardWord('ânon', ['anon'])).toBe(true)
    expect(heardWord('poisson', ['poissons'])).toBe(true)
    expect(heardWord('apprendre', ['euh apprendre'])).toBe(true)
  })
  it('ignore ce qui n’a rien à voir', () => {
    expect(heardWord('tigre', ['maman je veux un gâteau'])).toBe(false)
    expect(heardWord('cri', ['gris'])).toBe(false)
    expect(heardWord('maman', ['mamie'])).toBe(false)
    expect(heardWord('beaucoup', ['beaucoupe'])).toBe(false)
    expect(heardWord('tigre', ['tigré'])).toBe(false)
  })
  it('paires : exige le bon mot', () => {
    expect(heardWord('poule', ['boule'], { strict: true })).toBe(false)
    expect(heardWord('boule', ['boule'], { strict: true })).toBe(true)
    expect(heardWord('poisson', ['boisson'], { strict: true })).toBe(false)
    expect(heardWord('mouche', ['mousse'], { strict: true })).toBe(false)
    expect(heardWord('chaud', ['seau'], { strict: true })).toBe(false)
    expect(heardWord('chaud', ['chaud'], { strict: true })).toBe(true)
    expect(heardWord('gant', ['camp'], { strict: true })).toBe(false)
  })
  it('les deux mots de chaque paire ont des clés différentes', () => {
    const pairs = LECTURES.find((l) => l.kind === 'paires')!.rows
    for (const p of pairs) expect(soundKey(p.items[0]), p.items.join('/')).not.toBe(soundKey(p.items[1]))
  })
  it('chaque mot se reconnaît lui-même', () => {
    for (const l of LECTURES) for (const it of itemsOf(l)) if (l.kind !== 'phrases') expect(heardWord(it.text, [it.text]), it.text).toBe(true)
  })
  it('phrase : validée avec la plupart des mots', () => {
    const s = 'Le frère de Tara adore les fruits.'
    const found = heardInSentence(s, ['le frère'])
    expect(sentenceDone(s, found)).toBe(false)
    const more = heardInSentence(s, ['adore les fruits'], found)
    expect(sentenceDone(s, more)).toBe(true)
  })
  it('phrase : pas validée tant que la fin n’est pas lue', () => {
    const s = 'L’animal préféré de Briac est le tigre.'
    let f = heardInSentence(s, ['l’animal préféré de Briac i'])
    f = heardInSentence(s, ['est'], f)
    expect(sentenceDone(s, f)).toBe(false)
    f = heardInSentence(s, ['le tigre'], f)
    expect(sentenceDone(s, f)).toBe(true)
    // Le prénom mal compris ne bloque pas
    expect(sentenceDone(s, heardInSentence(s, ['l’animal préféré de Brillant est le tigre']))).toBe(true)
  })
  it('longue phrase : un mot raté au milieu est pardonné', () => {
    const s = 'J’ai dégusté une gaufre au sucre et trois gros bonbons.'
    expect(sentenceDone(s, heardInSentence(s, ['j’ai dégoûté une gaufre au sucre et trois gros bonbons']))).toBe(true)
    expect(sentenceDone(s, heardInSentence(s, ['j’ai dégusté une gaufre au sucre et trois gros']))).toBe(false)
  })
  it('chaque phrase se reconnaît elle-même', () => {
    for (const l of LECTURES) for (const it of itemsOf(l)) if (l.kind === 'phrases') expect(sentenceDone(it.text, heardInSentence(it.text, [it.text])), it.text).toBe(true)
  })
  it('mode exact : seul le bon mot passe', () => {
    expect(heardWord('sous', ['sous'], { exact: true })).toBe(true)
    expect(heardWord('fraiche', ['fraîche'], { exact: true })).toBe(true)
    expect(heardWord('antivol', ['anti vol'], { exact: true })).toBe(true)
    expect(heardWord('seize', ['16'], { exact: true })).toBe(true)
    expect(heardWord('une', ['un'], { exact: true })).toBe(false)
    expect(heardWord('frite', ['frites'], { exact: true })).toBe(false)
    const s = 'Le soir, maman me lit une histoire sous les étoiles.'
    expect(sentenceDone(s, heardInSentence(s, ['le soir maman me lit un histoire sous les étoiles'], new Set(), true), true)).toBe(false)
    expect(sentenceDone(s, heardInSentence(s, ['le soir maman me lit une histoire sous les étoiles'], new Set(), true), true)).toBe(true)
  })
  it('mode exact : chaque phrase se reconnaît elle-même', () => {
    for (const l of LECTURES) for (const it of itemsOf(l)) if (l.kind === 'phrases') expect(sentenceDone(it.text, heardInSentence(it.text, [it.text], new Set(), true), true), it.text).toBe(true)
  })
  it('étoiles jamais à zéro', () => {
    expect(readingStars(0, 15)).toBe(3)
    expect(readingStars(4, 15)).toBe(2)
    expect(readingStars(15, 15)).toBe(1)
  })
})
