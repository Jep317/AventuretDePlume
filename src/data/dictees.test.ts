import { describe, expect, it } from 'vitest'
import { DEFAULT_DICTEES } from './dictees'
import { chars } from '../engine/spelling'

// Mêmes caractères que le clavier visuel (components/Keyboard.tsx)
const KEYS = new Set([...'abcdefghijklmnopqrstuvwxyz', ...'éèêàçùâîôûëïœ', "'", '-', ' '])

describe('dictées fournies', () => {
  it('ont des identifiants uniques et des mots saisissables au clavier', () => {
    const ids = new Set<string>()
    for (const d of DEFAULT_DICTEES) {
      expect(ids.has(d.id)).toBe(false)
      ids.add(d.id)
      const wordIds = new Set(d.words.map((w) => w.id))
      expect(wordIds.size).toBe(d.words.length)
      for (const w of d.words) {
        for (const c of chars(w.text)) expect(KEYS.has(c), `${w.text} : ${c}`).toBe(true)
        expect(w.sentence, w.text).toBeTruthy()
      }
    }
    expect(DEFAULT_DICTEES.filter((d) => !d.branchOf).map((d) => d.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    // Les listes en plus sont rattachées à une dictée existante.
    for (const d of DEFAULT_DICTEES.filter((x) => x.branchOf)) expect(DEFAULT_DICTEES.some((x) => x.id === d.branchOf)).toBe(true)
  })
})
