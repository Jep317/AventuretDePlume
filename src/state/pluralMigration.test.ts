import { describe, expect, it } from 'vitest'
import { DEFAULT_DICTEES } from '../data/dictees'
import { sanitize } from './store'

const find = (s: ReturnType<typeof sanitize>, id: string) => s.dictees.flatMap((d) => d.words).find((x) => x.id === id)!

describe('sanitize : mots déjà au pluriel', () => {
  it('marque « parents » et « tableaux » dans une ancienne sauvegarde, sans rien perdre', () => {
    const old = structuredClone(DEFAULT_DICTEES)
    for (const w of old.flatMap((d) => d.words)) delete w.plural
    const s = sanitize({ dictees: old, gems: 42, owned: ['hat:violet'], badges: ['b1'] })
    expect(find(s, 'parents').plural).toBe(true)
    expect(find(s, 'tableaux').plural).toBe(true)
    expect(find(s, 'enfant').plural).toBeUndefined()
    expect(s.gems).toBe(42)
    expect(s.owned).toEqual(['hat:violet'])
    expect(s.badges).toEqual(['b1'])
  })
  it('respecte un mot décoché par le parent', () => {
    const old = structuredClone(DEFAULT_DICTEES)
    old.flatMap((d) => d.words).find((x) => x.id === 'parents')!.plural = false
    expect(find(sanitize({ dictees: old }), 'parents').plural).toBe(false)
  })
})
