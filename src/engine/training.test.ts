import { describe, expect, it } from 'vitest'
import { DEFAULT_DICTEES } from '../data/dictees'
import { diagnose, normalize } from './spelling'
import { computeStars } from './scoring'
import { newAttempt, typeChar, validate, eraseLast, nextHelp, validateChallenge, type WordAttempt } from './training'

const W = Object.fromEntries(DEFAULT_DICTEES.find((d) => d.id === 'd7')!.words.map((w) => [w.id, w]))
const typed = (s: string) => Array.from(s).reduce((a, c) => typeChar(a, c), newAttempt())

describe('spelling', () => {
  it('normalise et compare exactement', () => {
    expect(normalize('  Quand ')).toBe('quand')
    expect(normalize('aujourd’hui')).toBe("aujourd'hui")
    expect(diagnose(Array.from('quand'), 'quand').kind).toBe('correct')
    expect(diagnose(Array.from('qand'), 'quand')).toEqual({ kind: 'wrongAt', index: 1 })
    expect(diagnose(Array.from('quan'), 'quand')).toEqual({ kind: 'missing', index: 4 })
    expect(diagnose(Array.from('quandd'), 'quand')).toEqual({ kind: 'extra', index: 5 })
    expect(diagnose(Array.from('a'), 'à').kind).toBe('wrongAt')
    expect(diagnose(Array.from('été'), 'été').kind).toBe('correct')
  })
})

describe('correction progressive', () => {
  it('réussite directe = perfect', () => {
    const r = validate(typed('sac'), W.sac)
    expect(r.feedback).toMatchObject({ type: 'success', outcome: 'perfect' })
  })
  it('suit les paliers : encouragement, position, indices, révélation', () => {
    let a = typed('kan')
    let r = validate(a, W.quand)
    expect(r.feedback.type).toBe('retry')
    expect(r.attempt.input.join('')).toBe('kan') // réponse conservée
    r = validate(r.attempt, W.quand)
    expect(r.feedback).toMatchObject({ type: 'locate', line: 'errorFirst' })
    expect(r.attempt.locked).toBe(0)
    expect(r.attempt.errorIndex).toBe(0)
    a = ['q', 'a'].reduce((x, c) => typeChar(x, c), r.attempt)
    r = validate(a, W.quand)
    expect(r.feedback.type).toBe('hint')
    expect(r.attempt.locked).toBe(1) // « q » conservé
    r = validate(r.attempt, W.quand)
    expect(r.feedback.type).toBe('hint')
    r = validate(r.attempt, W.quand)
    expect(r.feedback).toMatchObject({ type: 'reveal' })
    expect(r.attempt.input.join('')).toBe('qu')
    // on ne peut pas effacer une lettre verrouillée
    expect(eraseLast(r.attempt).input.join('')).toBe('qu')
    let x = r.attempt
    for (let i = 0; i < 10; i++) x = nextHelp(x, W.quand).attempt
    expect(x.input.join('')).toBe('quand')
    expect(validate(x, W.quand).feedback).toMatchObject({ type: 'success', outcome: 'revealed' })
  })
  it('deuxième essai juste = retry', () => {
    const r = validate(typed('cac'), W.sac)
    const start: WordAttempt = { ...r.attempt, input: [] }
    const b = validate(['s', 'a', 'c'].reduce((x, c) => typeChar(x, c), start), W.sac)
    expect(b.feedback).toMatchObject({ type: 'success', outcome: 'retry' })
  })
  it('indique les lettres manquantes / en trop', () => {
    let r = validate(typed('qui'), W.quinze)
    r = validate(r.attempt, W.quinze)
    expect(r.feedback).toMatchObject({ line: 'errorMissing' })
    expect(r.attempt.locked).toBe(3)
    let s = validate(typed('sacc'), W.sac)
    s = validate(s.attempt, W.sac)
    expect(s.feedback).toMatchObject({ line: 'errorExtra' })
  })
})

describe('défi et étoiles', () => {
  it('deux essais sans indice', () => {
    expect(validateChallenge(Array.from('qui'), W.qui, 0)).toBe('perfect')
    expect(validateChallenge(Array.from('ki'), W.qui, 0)).toBe('again')
    expect(validateChallenge(Array.from('qui'), W.qui, 1)).toBe('retry')
    expect(validateChallenge(Array.from('ki'), W.qui, 1)).toBe('failed')
  })
  it('attribue les étoiles', () => {
    expect(computeStars(['perfect', 'perfect', 'perfect', 'perfect', 'perfect', 'perfect'])).toBe(3)
    expect(computeStars(['perfect', 'retry', 'perfect', 'perfect', 'failed', 'failed'])).toBe(2)
    expect(computeStars(['perfect', 'retry', 'perfect', 'failed', 'failed', 'failed'])).toBe(1)
  })
})
