import { describe, expect, it } from 'vitest'
import { ADVICE_GAP_MS, AdviceBook, adviceFor, bubbleOnSuccess, confirmLine } from './advice'

describe('adviceFor', () => {
  it('lettre muette prononcée', () => {
    const a = adviceFor({ kind: 'ajout', label: 'p de « loup » prononcé (indice +4,0)' })!
    expect(a.key).toBe('muette:p')
    expect(a.text).toContain('la lettre p')
    expect(a.text).toContain('muette')
    expect(a.text).not.toContain('loup')
  })
  it('-er lu ère', () => {
    expect(adviceFor({ kind: 'ajout', label: 'r de « gronder » prononcé (indice +2,0)' })!.key).toBe('er')
  })
  it('consonne remplacée (un seul son possible)', () => {
    const a = adviceFor({ kind: 'confusion', label: '/p/ dit autrement (b ?)', ipa: 'p', others: ['b'] })!
    expect(a.key).toBe('son:p>b')
    expect(a.text).toContain('« b » au lieu du son « p »')
    expect(a.text).not.toContain('poule')
  })
  it('voyelle remplacée, dite comme un enfant la lit', () => {
    const a = adviceFor({ kind: 'confusion', label: '/o/ dit à la place de /u/', ipa: 'u', others: ['o'] })!
    expect(a.text).toContain('« o » au lieu de « ou »')
  })
  it('plusieurs sons possibles : seulement le son attendu', () => {
    const a = adviceFor({ kind: 'confusion', label: '/v/ dit autrement (b, f ?)', ipa: 'v', others: ['b', 'f'] })!
    expect(a.key).toBe('son:v')
    expect(a.text).toContain('« v »')
    expect(a.text).not.toContain('« b »')
  })
  it('son oublié et son pas reconnu', () => {
    expect(adviceFor({ kind: 'oubli', label: 'son /ʁ/ pas entendu', ipa: 'ʁ' })!.text).toContain('« r »')
    expect(adviceFor({ kind: 'autre', label: 'son /ɔ̃/ pas reconnu', ipa: 'ɔ̃' })!.text).toContain('« on »')
  })
  it('mot piège : ne dit aucun des deux mots', () => {
    const a = adviceFor({ kind: 'piege', label: 'plus proche de « vivre » (82 %)' })!
    expect(a.key).toBe('piege')
    expect(a.text).not.toContain('vivre')
  })
  it('bruit : pas de conseil', () => {
    expect(adviceFor({ kind: 'bruit', label: 'bruit' })).toBeNull()
  })
  it('dans une phrase, désigne le mot souligné', () => {
    expect(adviceFor({ kind: 'ajout', label: 'p de « trop » prononcé' }, 'le mot souligné en orange')!.text).toContain(
      'le mot souligné en orange',
    )
  })
})

describe('AdviceBook', () => {
  const muette = adviceFor({ kind: 'ajout', label: 'p de « loup » prononcé' })
  const son = adviceFor({ kind: 'confusion', label: '', ipa: 'p', others: ['b'] })
  const piege = adviceFor({ kind: 'piege', label: 'plus proche de « vivre »' })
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

describe('bubbleOnSuccess (bulle quand le mot est bien lu)', () => {
  it('conseil « Presque ! » déjà fini de dire, puis le mot relu et validé : la bulle félicite', () => {
    // Capture de Jérémie (« imprudent », avant : « impuni » accepté) : le conseil restait affiché.
    expect(bubbleOnSuccess({ speaking: false, advising: false, aboutItem: true })).toBe('cheer')
  })
  it('conseil pas encore commencé (court délai avant la voix) : remplacé aussi', () => {
    expect(bubbleOnSuccess({ speaking: false, advising: true, aboutItem: true })).toBe('cheer')
  })
  it('lu pendant que Plume parle : la bulle félicite', () => {
    expect(bubbleOnSuccess({ speaking: true, advising: false, aboutItem: false })).toBe('cheer')
  })
  it('bulle neutre (consigne déjà dite) : rien ne change', () => {
    expect(bubbleOnSuccess({ speaking: false, advising: false, aboutItem: false })).toBe('keep')
  })
})

describe('confirmLine', () => {
  const seq = (...v: number[]) => () => v.shift() ?? 0
  it('petit mot puis le mot', () => {
    expect(confirmLine('chat', null, seq(0.9, 0))).toEqual({ text: 'Oui, chat.', lead: 'Oui' })
  })
  it('parfois le mot seul, jamais deux fois de suite', () => {
    expect(confirmLine('chat', 'Oui', seq(0.1))).toEqual({ text: 'chat.', lead: '' })
    expect(confirmLine('chat', '', seq(0.1, 0)).lead).not.toBe('')
  })
  it('jamais deux fois le même petit mot', () => {
    for (let i = 0; i < 50; i++) expect(confirmLine('chat', 'Super').lead).not.toBe('Super')
  })
  it('phrase : seulement le petit mot', () => {
    const c = confirmLine(null, null, seq(0.1, 0.99))
    expect(c.text).toMatch(/^(Oui|Bien|Super|Voilà) !$/)
  })
})
