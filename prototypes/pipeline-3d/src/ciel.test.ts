import { describe, expect, it } from 'vitest'
import { Color } from 'three'
import { partDeJour } from './ciel'

describe('le ciel du jour', () => {
  it('se montre sur le bleu du jour et ses variantes', () => {
    for (const c of ['#CFE7F3', '#C6E2F2', '#BFDDF1', '#BFE0EE']) expect(partDeJour(new Color(c))).toBeGreaterThan(0.95)
  })
  it('se cache dedans, le soir, la nuit, sous un ciel couvert et sur une image de fond', () => {
    for (const c of ['#E9D9BE', '#F3C9A4', '#2B3A5E', '#141A28', '#B9C7CF', '#F3E6C8', '#040306']) expect(partDeJour(new Color(c))).toBe(0)
    expect(partDeJour(null)).toBe(0)
    expect(partDeJour({ isTexture: true })).toBe(0)
  })
})
