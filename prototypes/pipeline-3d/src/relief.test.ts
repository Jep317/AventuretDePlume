import { expect, test } from 'vitest'
import { Color } from 'three'
import { terrain, varierHerbe } from './relief'

const couleurs = (teinte: (x: number) => string) => {
  const g = terrain(() => 0, (x) => teinte(x), { x0: -2, x1: 2, z0: -2, z1: 2, pas: 0.5 }).geometry, p = g.attributes.position, c = g.attributes.color
  return Array.from({ length: p.count }, (_, i) => ({ x: p.getX(i), z: p.getZ(i), c: new Color(c.getX(i), c.getY(i), c.getZ(i)) }))
}

test('deux matières voisines se fondent, et un même point a partout la même couleur', () => {
  const pts = couleurs((x) => (x < 0 ? '#A88A66' : '#BCB5A7')), A = new Color('#A88A66'), B = new Color('#BCB5A7')
  for (const { x, c } of pts) {
    if (x < 0) expect(c.b).toBeCloseTo(A.b, 5)
    else if (x > 0) expect(c.b).toBeCloseTo(B.b, 5)
    else { expect(c.b).toBeGreaterThan(A.b); expect(c.b).toBeLessThan(B.b) }
  }
  const vus = new Map<string, number>()
  for (const { x, z, c } of pts) { const k = `${x},${z}`; expect(c.b).toBeCloseTo(vus.get(k) ?? c.b, 6); vus.set(k, c.b) }
})

test('le noir du fond d’un trou ne bave pas sur ce qui l’entoure', () => {
  for (const { x, c } of couleurs((x) => (x < 0 ? '#050507' : '#BCB5A7'))) if (x > 0) expect(c.b).toBeCloseTo(new Color('#BCB5A7').b, 5); else expect([new Color('#050507').b, new Color('#BCB5A7').b].some((b) => Math.abs(b - c.b) < 1e-5)).toBe(true)
})

test('seule l’herbe varie d’une place à l’autre', () => {
  for (const t of ['#A88A66', '#9E978B', '#DDCBA2', '#E6EAEC']) expect(varierHerbe(new Color(t), 12, 7).getHexString()).toBe(new Color(t).getHexString())
  expect(new Set(Array.from({ length: 9 }, (_, i) => varierHerbe(new Color('#62904A'), i * 6, i * 4).getHexString())).size).toBeGreaterThan(5)
})

test('une falaise garde sa pierre : l’herbe du haut ne coule pas dessus', () => {
  const pierre = new Color('#9E978B')
  const g = terrain((x) => (x < 0 ? 0 : 5), (_x, _y, _z, p) => (p > 1 ? '#9E978B' : '#62904A'), { x0: -2, x1: 2, z0: -2, z1: 2, pas: 0.5 }).geometry
  const p = g.attributes.position, c = g.attributes.color
  let raides = 0
  for (let i = 0; i < p.count; i += 3) {
    const y = [0, 1, 2].map((k) => p.getY(i + k))
    if (Math.max(...y) - Math.min(...y) < 1) continue
    raides++
    for (let k = 0; k < 3; k++) expect(c.getX(i + k)).toBeCloseTo(pierre.r, 5)
  }
  expect(raides).toBeGreaterThan(0)
})
