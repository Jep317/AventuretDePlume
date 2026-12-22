import { describe, expect, it } from 'vitest'
import { HAUT, borner, echelleDeLoin, echelleDePres, zoomer } from './atlas'

const monde = { w: 1330, h: 1640 }
const ecrans = [{ w: 412, h: 780 }, { w: 915, h: 412 }, { w: 640, h: 360 }, { w: 360, h: 640 }]

describe('la carte au téléphone', () => {
  it('de loin, tout tient sous les compteurs', () => {
    for (const e of ecrans) {
      const z = echelleDeLoin(e, monde)
      const v = borner({ x: 999, y: -999, z }, e, monde)
      expect(v.x).toBeGreaterThanOrEqual(0)
      expect(v.y).toBeGreaterThanOrEqual(HAUT)
      expect(v.x + monde.w * z).toBeLessThanOrEqual(e.w)
      expect(v.y + monde.h * z).toBeLessThanOrEqual(e.h)
    }
  })
  it('de près, la plus petite étape (78 px) fait au moins 48 points', () => {
    for (const e of ecrans) expect(78 * echelleDePres(e)).toBeGreaterThanOrEqual(48)
  })
  it('on ne perd jamais les îles en glissant', () => {
    for (const e of ecrans) {
      const z = echelleDePres(e)
      const a = borner({ x: 1e5, y: 1e5, z }, e, monde), b = borner({ x: -1e5, y: -1e5, z }, e, monde)
      expect(a.x).toBeLessThan(e.w / 2)
      expect(b.x + monde.w * z).toBeGreaterThan(e.w / 2)
      expect(b.y + monde.h * z).toBeGreaterThan(e.h / 2)
    }
  })
  it('pincer garde le point sous les doigts', () => {
    const v = { x: -40, y: 12, z: 0.5 }
    const n = zoomer(v, 0.8, 200, 100)
    expect((200 - n.x) / n.z).toBeCloseTo((200 - v.x) / v.z)
    expect((100 - n.y) / n.z).toBeCloseTo((100 - v.y) / v.z)
  })
})
