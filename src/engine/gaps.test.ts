import { describe, expect, it } from 'vitest'
import { DEFAULT_DICTEES } from '../data/dictees'
import { GAP_TEMPLATES, gapLabel, gapsOf, parseGaps } from './gaps'
import { chars } from './spelling'

describe('premier pas : mots à trous', () => {
  it('lit un modèle', () => {
    expect(parseGaps('ch[au|o][d|muette]')).toEqual({
      text: 'chaud',
      gaps: [
        { start: 2, end: 4, kind: 'son:o' },
        { start: 4, end: 5, kind: 'muette' },
      ],
    })
    expect(parseGaps('tou[t|muette] [à|accent] cou[p|muette]').text).toBe('tout à coup')
  })

  it('chaque mot fourni a au moins un trou, et chaque modèle correspond à un mot', () => {
    const words = new Set(DEFAULT_DICTEES.flatMap((d) => d.words.map((w) => w.text)))
    for (const w of words) expect(gapsOf(w).length, w).toBeGreaterThan(0)
    for (const t of GAP_TEMPLATES) expect(words.has(parseGaps(t).text), t).toBe(true)
  })

  it('les trous sont dans le mot, dans l’ordre, sans chevauchement ni espace', () => {
    for (const t of GAP_TEMPLATES) {
      const { text, gaps } = parseGaps(t)
      const c = chars(text)
      let last = 0
      for (const g of gaps) {
        expect(g.start).toBeGreaterThanOrEqual(last)
        expect(g.end).toBeGreaterThan(g.start)
        expect(g.end).toBeLessThanOrEqual(c.length)
        expect(c.slice(g.start, g.end)).not.toContain(' ')
        expect(gapLabel(g.kind).text.length).toBeGreaterThan(3)
        last = g.end
      }
    }
  })

  it('un mot inconnu n’a pas de trou', () => {
    expect(gapsOf('maison')).toEqual([])
  })
})
