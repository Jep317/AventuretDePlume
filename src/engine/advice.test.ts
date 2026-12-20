import { describe, expect, it } from 'vitest'
import { ADVICE_GAP_MS, AdviceBook, adviceFor } from './advice'

describe('adviceFor', () => {
  it('lettre muette prononcée', () => {
    const a = adviceFor({ label: 'loup avec le p prononcé', llr: 4 })!
    expect(a.key).toBe('muette:p')
    expect(a.text).toContain('la lettre p')
    expect(a.text).toContain('muette')
    expect(a.text).not.toContain('loup')
  })
  it('-er lu ère', () => {
    expect(adviceFor({ label: 'gronder lu « grondère »', llr: 2 })!.key).toBe('er')
  })
  it('consonne remplacée', () => {
    const a = adviceFor({ label: 'poule : /p/ dit /b/', sub: { exp: 'p', got: 'b' } })!
    expect(a.key).toBe('son:p>b')
    expect(a.text).toContain('« b » au lieu du son « p »')
    expect(a.text).not.toContain('poule')
  })
  it('voyelle remplacée, dite comme un enfant la lit', () => {
    const a = adviceFor({ label: 'loup : /u/ dit /o/', sub: { exp: 'u', got: 'o' } })!
    expect(a.text).toContain('« o » au lieu de « ou »')
  })
  it('son oublié et voyelle pas reconnue', () => {
    expect(adviceFor({ label: 'son /ʁ/ pas entendu (indice -4,0)', fault: true })!.text).toContain('« r »')
    expect(adviceFor({ label: 'voyelle /ɔ̃/ pas reconnue (indice -6,0)', fault: true })!.text).toContain('« on »')
  })
  it('mot piège : ne dit aucun des deux mots', () => {
    const a = adviceFor({ label: 'vivre' })!
    expect(a.key).toBe('piege')
    expect(a.text).not.toContain('vivre')
  })
  it('dans une phrase, désigne le mot souligné', () => {
    expect(adviceFor({ label: 'trop avec le p prononcé', llr: 3 }, 'le mot souligné en orange')!.text).toContain(
      'le mot souligné en orange',
    )
  })
})

describe('AdviceBook', () => {
  const muette = adviceFor({ label: 'loup avec le p prononcé', llr: 4 })
  const son = adviceFor({ label: 'poule : /p/ dit /b/', sub: { exp: 'p', got: 'b' } })
  const piege = adviceFor({ label: 'vivre' })
  it('un seul conseil par sorte d’erreur et par mot, écart minimal, deux au plus', () => {
    const b = new AdviceBook()
    expect(b.pick(muette, 0, 0)).toBe(muette!.text)
    expect(b.pick(muette, 0, ADVICE_GAP_MS * 2)).toBeNull()
    expect(b.pick(son, 0, 1000)).toBeNull() // trop tôt
    expect(b.pick(son, 0, ADVICE_GAP_MS)).toBe(son!.text)
    expect(b.pick(piege, 0, ADVICE_GAP_MS * 3)).toBeNull() // deux déjà pour ce mot
  })
  it('version courte la 2e fois dans l’exercice', () => {
    const b = new AdviceBook()
    b.pick(muette, 0, 0)
    expect(b.pick(muette, 1, ADVICE_GAP_MS)).toBe(muette!.short)
    b.reset()
    expect(b.pick(muette, 0, 0)).toBe(muette!.text)
  })
})
