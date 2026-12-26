import { describe, expect, it } from 'vitest'
import { composerFete } from '../../../src/adventure/histoire/fete'
import { annexes } from './annexes'
import { souvenirsDeLaFete } from './fete-souvenirs'

describe('la fête relit la partie et les jeux annexes', () => {
  it('sans rien : une fête quand même', () => {
    expect(souvenirsDeLaFete()).toEqual({ faits: {}, jeux: { gourmandise: null, piece: false, constellations: [], facades: 0, chanson: null, invention: false } })
    expect(composerFete(souvenirsDeLaFete()).lumieres).toEqual(['lentille'])
  })
  it('avec les traces des jeux, chacune par son lecteur ; une trace illisible est laissée de côté', () => {
    annexes.noter('gouter', { offerts: { brioche: 2 } })
    annexes.noter('facades', 'n’importe quoi')
    const { jeux } = souvenirsDeLaFete()
    expect(jeux?.facades).toBe(0)
    expect(jeux?.piece).toBe(false)
  })
})
