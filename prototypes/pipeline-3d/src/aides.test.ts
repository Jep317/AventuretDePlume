import { describe, expect, it } from 'vitest'
import { AVENTURE } from '../../../src/adventure/histoire'
import { AIDES, Aides } from './aides'
import * as T from './aides.textes'
import { peutSeDire } from './permis'

const base = { qui: 'augustin', texte: 'Pas celle-là. Relis bien la notice.' }

describe('les aides en trois temps', () => {
  it('relire, un indice, relire ensemble ; puis jamais deux fois de suite la même phrase', () => {
    const a = new Aides()
    const dits = [1, 2, 3, 4, 5].map(() => a.erreur('notice-du-pont', base))
    expect(dits.map((x) => x.texte)).toEqual([base.texte, T.PLANCHES[0].texte, T.ENSEMBLE.texte, T.PLANCHES[0].texte, T.ENSEMBLE.texte])
    expect(dits.map((x) => x.relire)).toEqual([false, false, true, false, true])
  })
  it('une réussite remet le compte à zéro ; chaque défi a le sien', () => {
    const a = new Aides()
    a.erreur('notice-du-pont', base)
    expect(a.erreur('liste-des-fagots', base).texte).toBe(base.texte)
    a.reussi('notice-du-pont')
    expect(a.erreur('notice-du-pont', base).texte).toBe(base.texte)
  })
  it('sans relecture ensemble, l’indice et la réplique des fiches alternent', () => {
    const a = new Aides()
    expect([1, 2, 3, 4].map(() => a.erreur('poteau-de-l-est', base).texte)).toEqual([base.texte, T.POTEAU[0].texte, base.texte, T.POTEAU[0].texte])
  })
  it('un défi sans aides garde sa réplique', () => {
    const a = new Aides()
    expect([a.erreur('vieux-plan', base).texte, a.erreur('vieux-plan', base).texte]).toEqual([base.texte, base.texte])
  })
  it('chaque défi existe dans les fiches, et la voix peut dire ses aides (jamais le texte à lire)', () => {
    const defis = new Set(AVENTURE.defis.map((d) => d.id))
    expect(Object.keys(AIDES).filter((d) => !defis.has(d))).toEqual([])
    for (const a of Object.values(AIDES).flat()) expect(peutSeDire(AVENTURE, a.texte), a.texte).toBe(true)
  })
})
