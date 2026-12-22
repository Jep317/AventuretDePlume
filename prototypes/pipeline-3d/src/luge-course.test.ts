import { describe, expect, it } from 'vitest'
import { COULOIR, Course, LONGUEUR, RANGEES, TREMPLIN, type Couloir, type Evenement } from './luge-course'

const TOUS: Couloir[] = [-1, 0, 1]
const libres = (pris: Couloir[]) => TOUS.filter((c) => !pris.includes(c))
function jouer(piloter: (c: Course) => void, dt = 1 / 30): { c: Course; t: number; ev: Evenement[] } {
  const c = new Course(), ev: Evenement[] = []
  let t = 0
  while (!c.finie && t < 200) { piloter(c); ev.push(...c.avancer(dt)); t += dt }
  return { c, t, ev }
}
/** Un enfant qui regarde la prochaine rangée à moins de `vue` mètres et va vers le couloir libre le plus proche. */
const attentif = (vue: number) => (c: Course) => {
  const r = RANGEES.find(([u]) => u > c.u)
  if (!r || r[0] - c.u > vue || !r[1].includes(c.couloir)) return
  const but = libres(r[1]).sort((a, b) => Math.abs(a - c.couloir) - Math.abs(b - c.couloir))[0]
  c.toucher(Math.sign(but - c.couloir) as -1 | 1)
}

describe('la descente en luge', () => {
  it('chaque rangée laisse un passage, et rien sur le tremplin', () => {
    for (const [u, pris] of RANGEES) {
      expect(libres(pris).length).toBeGreaterThan(0)
      expect(u < TREMPLIN.de - 15 || u > TREMPLIN.a + 12).toBe(true)
    }
  })
  it('un enfant attentif passe partout, même en touchant tard', () => {
    for (const vue of [16, 12, 8]) expect(jouer(attentif(vue)).c.bosses).toBe(0)
  })
  it('sans rien toucher on arrive quand même, avec une relance', () => {
    const { c, t, ev } = jouer(() => {})
    expect(c.finie).toBe(true)
    expect(c.u).toBeGreaterThan(LONGUEUR - 1)
    expect(c.bosses).toBeGreaterThan(2)
    expect(ev.some((e) => e.quoi === 'relance')).toBe(true)
    expect(t).toBeLessThan(80)
  })
  it('elle dure entre trente secondes et une minute, avec un seul grand saut', () => {
    const { t, ev } = jouer(attentif(14))
    expect(t).toBeGreaterThan(30)
    expect(t).toBeLessThan(65)
    expect(ev.map((e) => e.quoi)).toEqual(['envol', 'pose', 'arrivee'])
  })
  it('on ne sort jamais de la piste, et une image lente donne la même course', () => {
    const c = new Course()
    for (let i = 0; i < 6; i++) c.toucher(1)
    for (let i = 0; i < 60; i++) { c.avancer(1 / 30); expect(Math.abs(c.ecart)).toBeLessThan(COULOIR * 1.1) }
    expect(Math.abs(jouer(attentif(14), 0.2).t - jouer(attentif(14), 1 / 60).t)).toBeLessThan(4)
  })
})
