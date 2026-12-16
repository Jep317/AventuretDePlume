import { describe, expect, it } from 'vitest'
import { layoutArchipelago, type LayoutActivity } from './layout'
import { LAYERS, borderOf, edgeAt, islandShape, sceneryOf, seedOf } from './scenery'

const ISL = [{ id: 'dictees' }, { id: 'syllabes' }]
const acts: LayoutActivity[] = [
  ...Array.from({ length: 7 }, (_, i) => ({ id: `d${i + 1}`, island: 'dictees', order: i + 1 })),
  { id: 'd7-plus', island: 'dictees', order: 7.1, branchOf: 'd7' },
]

describe('habillage des îles', () => {
  for (const [label, list] of [
    ['îles actuelles', acts],
    ['syllabes remplies', [...acts, ...Array.from({ length: 15 }, (_, i) => ({ id: `s${i + 1}`, island: 'syllabes', order: i + 1 }))]],
  ] as const) {
    for (const W of [340, 560])
      it(`lisière sur la terre, loin des pastilles, scènes et chemins (${label}, ${W} px)`, () => {
        const L = layoutArchipelago(ISL, [...list])
        const X = (x: number) => (x / 100) * W
        const border = borderOf(L, W)
        const { scenes } = sceneryOf(L)
        expect(border.length).toBeGreaterThan(10)
        for (const b of border) {
          const isl = L.islands.find((i) => i.id === b.island)!
          const e = edgeAt(b.y, isl.top, isl.bottom, LAYERS.land, seedOf(isl.id))
          expect(b.x).toBeGreaterThan(X(e.l))
          expect(b.x).toBeLessThan(X(e.r))
          const cy = b.y - 22 * b.k
          for (const n of L.nodes) expect(Math.abs(b.x - X(n.x)) > 55 || Math.abs(cy - n.y) > 55).toBe(true)
          for (const c of scenes) expect(Math.abs(b.x - X(c.x)) > 60 || Math.abs(cy - c.y) > 45).toBe(true)
          for (const p of L.paths) for (const [x, y] of p.pts) expect(Math.abs(b.x - X(x)) > 15 || Math.abs(cy - y) > 15).toBe(true)
        }
      })
  }

  it('la côte ne rentre jamais sur les étapes au bord de l’île', () => {
    const L = layoutArchipelago(ISL, acts)
    for (const n of L.nodes) {
      const isl = L.islands.find((i) => i.id === n.island)!
      const e = edgeAt(n.y, isl.top, isl.bottom, LAYERS.ridge, seedOf(isl.id))
      expect(e.l).toBeLessThan(n.x)
      expect(e.r).toBeGreaterThan(n.x)
    }
    expect(islandShape(0, 600, 5, 1)).toMatch(/^M[\d.,-]+ C.* Z$/)
  })
})
