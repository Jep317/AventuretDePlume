import { describe, expect, it } from 'vitest'
import { rivalsOf, targetOf } from './pronunciada'

const ipa = (t: object) =>
  (t as { words: { syllables: { phones: { ipa: string }[] }[] }[] }).words[0].syllables.flatMap((s) => s.phones.map((p) => p.ipa)).join('')

describe('Pronunciada : erreurs proches', () => {
  it('lettre muette prononcée', () => {
    const r = rivalsOf('loup', targetOf('loup')!).map((x) => ipa(x.target))
    expect(r).toContain('lup')
    expect(rivalsOf('gris', targetOf('gris')!).map((x) => ipa(x.target))).toContain('gʁis')
    expect(rivalsOf('trop', targetOf('trop')!).map((x) => ipa(x.target))).toContain('tʁop')
  })
  it('v / b', () => {
    const r = rivalsOf('vivre', targetOf('vivre')!).map((x) => ipa(x.target))
    expect(r).toContain('bivʁ')
  })
  it('tous les mots ont une cible', () => {
    expect(targetOf('poule')).toBeTruthy()
  })
  it('pas de lettre muette ajoutée si elle se prononce', () => {
    expect(rivalsOf('ogre', targetOf('ogre')!).some((x) => x.label.includes('prononcé'))).toBe(false)
  })
})

describe('Pronunciada : mots pièges', () => {
  it('PIEGES et autre mot de la paire', () => {
    expect(rivalsOf('trou', targetOf('trou')!).map((x) => x.label)).toContain('trois')
    expect(rivalsOf('poule', targetOf('poule')!).map((x) => x.label)).toContain('boule')
    expect(targetOf('treize')).toBeTruthy()
  })
})

describe('tandem', () => {
  it('répète le morceau avec des silences', async () => {
    const { tandem } = await import('./pronunciada')
    const x = tandem(new Float32Array([1, 2]), 3)
    expect(x.length).toBe((2 + 5600) * 3)
    expect(x[5602]).toBe(1)
  })
})
