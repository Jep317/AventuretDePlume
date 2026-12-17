import { describe, expect, it } from 'vitest'
import { DEFAULT_DICTEES } from '../data/dictees'
import { diagnose, normalize } from './spelling'
import { computeStars } from './scoring'
import { newAttempt, typeChar, validate, eraseLast, nextHelp, validateChallenge, askHelp, canAskHelp, type WordAttempt } from './training'

const W = Object.fromEntries(DEFAULT_DICTEES.flatMap((d) => d.words).map((w) => [w.id, w]))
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
    // indices suivants : un par essai raté (qu, an, puis la lettre muette en 3 temps)
    for (let k = 0; k < 3; k++) {
      r = validate(r.attempt, W.quand)
      expect(r.feedback.type).toBe('hint')
    }
    expect(r.feedback).toMatchObject({ hint: { text: 'La lettre muette est d, t ou s.' } })
    r = validate(r.attempt, W.quand)
    expect(r.feedback).toMatchObject({ hint: { text: 'La lettre muette est d.' } })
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

describe('une seule aide par essai', () => {
  it('ampoule : un indice, puis il faut réessayer', () => {
    let r = validate(typed('sa'), W.alors)
    expect(canAskHelp(r.attempt, W.alors)).toBe(true)
    r = askHelp(r.attempt, W.alors)
    expect(r.feedback).toMatchObject({ type: 'hint', hint: { text: 'Il y a une lettre muette à la fin du mot.' } })
    expect(canAskHelp(r.attempt, W.alors)).toBe(false)
    // essai raté après une aide demandée : pas d'aide automatique en plus, l'ampoule revient
    r = validate(typeChar(r.attempt, 'x'), W.alors)
    expect(r.feedback.type).toBe('locate')
    r = validate(typeChar(r.attempt, 'x'), W.alors)
    expect(r.feedback.type).toBe('hint') // pas d'ampoule utilisée à cet essai : aide automatique
    expect(canAskHelp(r.attempt, W.alors)).toBe(false)
    // 3e erreur avec l'ampoule utilisée : simple encouragement, puis l'ampoule est de nouveau disponible
    const b = askHelp(validate(validate(typed('x'), W.alors).attempt, W.alors).attempt, W.alors)
    const c = validate(typeChar(validate(typeChar(b.attempt, 'x'), W.alors).attempt, 'x'), W.alors)
    expect(c.feedback.type).toBe('hint')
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
    // Réussi au 2e essai = point vert : ne coûte pas d'étoile.
    expect(computeStars(['perfect', 'retry', 'retry', 'perfect', 'retry', 'perfect'])).toBe(3)
    expect(computeStars(['perfect', 'retry', 'perfect', 'perfect', 'failed', 'perfect'])).toBe(2)
    expect(computeStars(['perfect', 'retry', 'perfect', 'perfect', 'failed', 'failed'])).toBe(1)
    expect(computeStars(['failed', 'retry', 'failed', 'failed', 'failed', 'failed'])).toBe(1)
    expect(computeStars(['failed', 'failed', 'failed', 'failed', 'failed', 'failed'])).toBe(0)
  })
})
