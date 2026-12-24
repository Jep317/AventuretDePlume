import { describe, expect, it } from 'vitest'
import { affichee } from './gare-monde'
import { etatDeLHorloge, heureDuMoment, horlogeReparee } from './horloge-partout'

const souvenir = (faits: Record<string, string>) => ({ fait: (id: string) => faits[id] ?? null, bilan: (l: string) => (faits[`tempete.bilan.${l}`] ?? null) as 'protege' | 'abime' | null })
describe('la grande horloge, partout où on la voit', () => {
  it('va juste avant la tempête, s’arrête après, puis suit la réparation', () => {
    expect(etatDeLHorloge(false, souvenir({}))).toBe('juste')
    expect(etatDeLHorloge(true, souvenir({}))).toBe('arretee')
    expect(etatDeLHorloge(false, souvenir({ 'tempete.bilan.alpage': 'abime' }))).toBe('arretee')
    for (const e of ['juste', 'lente'] as const) expect(etatDeLHorloge(true, souvenir({ 'tempete.bilan.port': 'protege', 'horloge.etat': e }))).toBe(e)
  })
  it('ne sonne que réparée ; la roue de bois retarde de dix minutes', () => {
    expect([{}, { 'horloge.etat': 'arretee' }, { 'horloge.etat': 'lente' }, { 'horloge.etat': 'juste' }].map((f) => horlogeReparee(souvenir(f as Record<string, string>)))).toEqual([false, false, true, true])
    expect(affichee('lente', heureDuMoment('apres-midi'))).toBe(3 * 60 + 50 + 720)
  })
})
