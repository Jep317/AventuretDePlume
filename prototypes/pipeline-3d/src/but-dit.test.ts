import { describe, expect, it } from 'vitest'
import { ButDit, DETOUR, ENCORE } from './but-dit'
import { DELAIS } from './relance'

const rien = async () => {}
const delais = (b: ButDit, aides = 0) => b.relances(rien, Array(aides).fill(rien)).map((r) => r.apres)

describe('quand redire où aller', () => {
  it('une fois, puis silence tant que l’enfant suit le chemin', () => {
    const b = new ButDit()
    expect(b.aDire('G4', true)).toBe(true)
    b.dit('G4')
    for (const [vers, attendu] of [['port.quai', 'port.quai'], ['village.place', 'village.place']]) {
      b.deplacer(vers, attendu)
      expect(b.aDire('G4')).toBe(false)
      expect(delais(b)).toEqual([DELAIS[0], DELAIS[1]])
    }
  })
  it('un détour : redit plus tôt ; au troisième, dès l’arrivée', () => {
    const b = new ButDit()
    b.dit('G4')
    b.deplacer('village.boulangerie', 'village.poste')
    expect(b.aDire('G4')).toBe(false)
    expect(delais(b)[0]).toBe(DETOUR)
    b.deplacer('village.place', 'village.place')
    expect(delais(b)[0]).toBe(DELAIS[0])
    b.deplacer('port.quai', 'village.poste')
    b.deplacer('port.bout-du-quai', 'village.place')
    expect(b.aDire('G4')).toBe(true)
    b.dit('G4')
    expect(b.aDire('G4')).toBe(false)
  })
  it('toucher autre chose ne fait pas tout redire', async () => {
    const b = new ButDit()
    b.dit('G4')
    await b.relances(rien, [rien])[0].dire()
    expect(delais(b, 1)).toEqual([DELAIS[1]])
    await b.relances(rien, [rien])[0].dire()
    expect(delais(b, 1)).toEqual([ENCORE])
    b.deplacer('port.quai', 'port.quai')
    expect(delais(b, 1)).toEqual([DELAIS[0], DELAIS[1]])
  })
  it('une étape déjà entendue ne se redit pas en passant, mais après un geste oui', () => {
    const b = new ButDit()
    b.dit('G3')
    b.deplacer('port.quai', 'port.quai')
    expect(b.aDire('V14a')).toBe(true)
    b.dit('V14a')
    b.deplacer('village.place')
    expect(b.aDire('G3')).toBe(false)
    b.deplacer('port.quai', 'port.quai')
    expect(b.aDire('V14a')).toBe(false)
    expect(b.aDire('G3', true)).toBe(true)
  })
})
