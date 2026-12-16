import { describe, expect, it } from 'vitest'
import { layoutArchipelago, type LayoutActivity, type MapLayout } from './layout'

const ISL = [{ id: 'dictees' }, { id: 'syllabes' }]
const W = 340 // largeur d'un petit téléphone (px)
const NODE_R = 48 // rayon d'une pastille principale
const ART = { w: 120, h: 90 } // taille d'un décor

const px = (x: number) => (x / 100) * W

function dictees(n: number, branches: Record<number, number> = {}): LayoutActivity[] {
  const out: LayoutActivity[] = []
  for (let i = 1; i <= n; i++) {
    out.push({ id: `d${i}`, island: 'dictees', order: i })
    for (let j = 1; j <= (branches[i] ?? 0); j++) out.push({ id: `d${i}-b${j}`, island: 'dictees', order: i + j / 10, branchOf: `d${i}` })
  }
  return out
}
const syllabes = (n: number): LayoutActivity[] =>
  Array.from({ length: n }, (_, i) => ({ id: `s${i + 1}`, island: 'syllabes', order: i + 1 }))

function segIntersect(a: [number, number], b: [number, number], c: [number, number], d: [number, number]) {
  const o = (p: [number, number], q: [number, number], r: [number, number]) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0
}

function check(L: MapLayout, label = '') {
  const nodes = L.nodes.map((n) => ({ ...n, X: px(n.x) }))
  // Pastilles : jamais superposées, toujours dans la carte et sur leur île.
  for (const n of nodes) {
    expect(n.X - NODE_R * 0.75).toBeGreaterThanOrEqual(0)
    expect(n.X + NODE_R * 0.75).toBeLessThanOrEqual(W)
    const isl = L.islands.find((i) => i.id === n.island)!
    expect(n.y).toBeGreaterThan(isl.top)
    expect(n.y).toBeLessThan(isl.bottom)
  }
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i]
      const b = nodes[j]
      expect(Math.hypot(a.X - b.X, a.y - b.y), `${a.id} / ${b.id}`).toBeGreaterThan(NODE_R * 2)
    }
  // Décors : ne touchent aucune pastille.
  for (const n of nodes) {
    if (!n.art) continue
    for (const m of nodes) {
      const dx = Math.abs(px(n.art.x) - m.X) - ART.w / 2
      const dy = Math.abs(n.art.y - m.y) - ART.h / 2
      expect(dx > NODE_R * 0.6 || dy > NODE_R * 0.6, `décor de ${n.id} / ${m.id}`).toBe(true)
    }
  }
  // Chemins : aucun croisement entre deux chemins différents (hors extrémités communes).
  const segs = L.paths.flatMap((p, k) =>
    p.pts.slice(1).map((q, i) => ({ k, a: [px(p.pts[i][0]), p.pts[i][1]] as [number, number], b: [px(q[0]), q[1]] as [number, number] })),
  )
  const bad: string[] = []
  for (let i = 0; i < segs.length; i++)
    for (let j = i + 1; j < segs.length; j++) {
      const s = segs[i]
      const t = segs[j]
      if (s.k === t.k) continue
      if (Math.max(s.a[1], s.b[1]) < Math.min(t.a[1], t.b[1]) || Math.max(t.a[1], t.b[1]) < Math.min(s.a[1], s.b[1])) continue
      // Deux chemins peuvent partir de la même étape (branche, vol) : ce n'est pas un croisement.
      if ([s.a, s.b].some((p) => [t.a, t.b].some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < NODE_R))) continue
      if (segIntersect(s.a, s.b, t.a, t.b)) bad.push(`${label} ${L.paths[s.k].kind}/${L.paths[t.k].kind} à y=${Math.round(s.a[1])}`)
    }
  expect(bad).toEqual([])
}

describe('carte de l’archipel', () => {
  it('carte actuelle : 7 dictées, une liste en branche de la 7, île des syllabes vide', () => {
    const L = layoutArchipelago(ISL, dictees(7, { 7: 1 }))
    check(L)
    expect(L.islands.map((i) => i.empty)).toEqual([false, true])
    expect(L.nodes.find((n) => n.id === 'd7-b1')?.role).toBe('branch')
    expect(L.paths.filter((p) => p.kind === 'branch')).toHaveLength(1)
  })

  it('reste lisible pour beaucoup de combinaisons (dictées, branches, syllabes)', () => {
    for (const n of [1, 2, 3, 8, 15, 30])
      for (const br of [{}, { 1: 1 }, { [n]: 3 }, { 2: 2, 3: 1, 5: 4 }, { 1: 1, 2: 1, 3: 1, 4: 1 }] as Record<number, number>[])
        for (const s of [0, 1, 15]) check(layoutArchipelago(ISL, [...dictees(n, br), ...syllabes(s)]), `${n} ${JSON.stringify(br)} ${s}`)
  })

  it('un ajout ne déplace pas les étapes déjà connues', () => {
    const before = layoutArchipelago(ISL, [...dictees(7, { 7: 1 }), ...syllabes(3)])
    const after = layoutArchipelago(ISL, [...dictees(8, { 7: 1 }), ...syllabes(4)])
    // Positions mesurées depuis le bas de chaque île.
    const rel = (L: MapLayout) =>
      Object.fromEntries(L.nodes.map((n) => [n.id, [n.x, L.islands.find((i) => i.id === n.island)!.bottom - n.y]]))
    const a = rel(before)
    const b = rel(after)
    for (const id of Object.keys(a)) expect(b[id], id).toEqual(a[id])
    // L'île du bas ne bouge pas du tout par rapport au bas de la carte.
    const fromBottom = (L: MapLayout, id: string) => L.height - L.nodes.find((n) => n.id === id)!.y
    expect(fromBottom(after, 'd3')).toBe(fromBottom(before, 'd3'))
  })

  it('une branche sans activité de départ rejoint le chemin principal', () => {
    const L = layoutArchipelago(ISL, [{ id: 'x', island: 'dictees', order: 1, branchOf: 'absent' }])
    expect(L.nodes[0].role).toBe('main')
  })

  it('une activité d’une île inconnue va sur la première île', () => {
    const L = layoutArchipelago(ISL, [{ id: 'x', island: 'nulle-part', order: 1 }])
    expect(L.nodes[0].island).toBe('dictees')
  })
})
