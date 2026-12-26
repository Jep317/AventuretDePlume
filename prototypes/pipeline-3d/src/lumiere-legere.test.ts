import { describe, expect, it } from 'vitest'
import { ShaderChunk } from 'three'
import { retouches } from './lumiere-legere'

describe('la lumière allégée', () => {
  it('reconnaît encore le texte de three.js (sinon, elle ne fait rien)', () => {
    const r = retouches(ShaderChunk as unknown as Record<string, string>)
    expect(r).not.toBeNull()
    for (const [k, t] of Object.entries(r!)) expect(t).not.toBe((ShaderChunk as unknown as Record<string, string>)[k])
  })
  it('lit les ombres sur 9 cases avec le même résultat que les 17 points de three.js', () => {
    for (let essai = 0; essai < 3000; essai++) {
      const case_ = Array.from({ length: 25 }, () => (Math.random() < 0.5 ? 0 : 1)), x = 2 + Math.random(), y = 2 + Math.random()
      const lire = (dx: number, dy: number) => case_[Math.floor(y + dy) * 5 + Math.floor(x + dx)]
      let dixSept = lire(0, 0)
      for (const pas of [1, 0.5]) for (const i of [-pas, 0, pas]) for (const j of [-pas, 0, pas]) if (i || j) dixSept += lire(i, j)
      const dx = x % 1 >= 0.5 ? 1 : 0, dy = y % 1 >= 0.5 ? 1 : 0, gx = 1 - dx, gy = 1 - dy, c = (i: number, j: number) => case_[(2 + j) * 5 + 2 + i]
      const neuf = c(0, 0) * 4 + c(-1, 0) * (1 + 2 * gx) + c(1, 0) * (1 + 2 * dx) + c(0, -1) * (1 + 2 * gy) + c(0, 1) * (1 + 2 * dy)
        + c(-1, -1) * (1 + gx * gy) + c(1, -1) * (1 + dx * gy) + c(-1, 1) * (1 + gx * dy) + c(1, 1) * (1 + dx * dy)
      expect(neuf).toBe(dixSept)
    }
  })
})
