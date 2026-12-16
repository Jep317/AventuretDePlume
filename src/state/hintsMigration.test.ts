import { describe, expect, it } from 'vitest'
import { DEFAULT_DICTEES } from '../data/dictees'
import { sanitize } from './store'

describe('sanitize : indices enrichis', () => {
  it('reprend les nouveaux indices de « fleur » dans une ancienne sauvegarde', () => {
    const old = structuredClone(DEFAULT_DICTEES)
    const w = old.flatMap((d) => d.words).find((x) => x.id === 'fleur')!
    w.hints = [{ text: 'Le son [eu] s\u2019écrit eu.', speech: 'Le son « eu » s\u2019écrit E, U.' }]
    const s = sanitize({ dictees: old })
    expect(s.dictees.flatMap((d) => d.words).find((x) => x.id === 'fleur')!.hints!.length).toBe(3)
  })
  it('garde les indices modifiés par un parent', () => {
    const old = structuredClone(DEFAULT_DICTEES)
    const w = old.flatMap((d) => d.words).find((x) => x.id === 'fleur')!
    w.hints = [{ text: 'Indice perso' }]
    const s = sanitize({ dictees: old })
    expect(s.dictees.flatMap((d) => d.words).find((x) => x.id === 'fleur')!.hints).toEqual([{ text: 'Indice perso' }])
  })
})
