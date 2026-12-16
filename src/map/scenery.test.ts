import { describe, expect, it } from 'vitest'
import { layoutArchipelago, type LayoutActivity } from './layout'
import { LAYERS, edgeAt, islandShape, sceneryOf, seedOf } from './scenery'

const ISL = [{ id: 'dictees' }, { id: 'syllabes' }]
const W = 340
const px = (x: number) => (x / 100) * W
const acts: LayoutActivity[] = [
  ...Array.from({ length: 7 }, (_, i) => ({ id: `d${i + 1}`, island: 'dictees', order: i + 1 })),
  { id: 'd7-plus', island: 'dictees', order: 7.1, branchOf: 'd7' },
]

describe('habillage des îles', () => {
  for (const [label, list] of [
    ['îles actuelles', acts],
    ['syllabes remplies', [...acts, ...Array.from({ length: 15 }, (_, i) => ({ id: `s${i + 1}`, island: 'syllabes', order: i + 1 }))]],
  ] as const) {
    it(`détails sur la terre, loin des pastilles, lieux et chemins (${label})`, () => {
      const L = layoutArchipelago(ISL, [...list])
      const { details } = sceneryOf(L)
      expect(details.length).toBeGreaterThan(0)
      for (const d of details) {
        const isl = L.islands.find((i) => i.id === d.island)!
        const e = edgeAt(d.y, isl.top, isl.bottom, LAYERS.land, seedOf(isl.id))
        expect(d.x).toBeGreaterThan(e.l)
        expect(d.x).toBeLessThan(e.r)
        for (const n of L.nodes) {
          const far = Math.abs(px(d.x - n.x)) > 70 || Math.abs(d.y - n.y) > 70
          expect(far).toBe(true)
          if (n.art) expect(Math.abs(px(d.x - n.art.x)) > 80 || Math.abs(d.y - n.art.y) > 60).toBe(true)
        }
        for (const p of L.paths) for (const [x, y] of p.pts) expect(Math.abs(px(d.x - x)) > 30 || Math.abs(d.y - y) > 25).toBe(true)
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
