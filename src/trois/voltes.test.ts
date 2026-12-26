import { describe, expect, it } from 'vitest'
import type { Numero } from './acteur'
import { Pose } from './pose'
import { choisirVolte, equipement, V, voltes } from './voltes'

const seul = { dos: false, chapeau: false, vol: null }
describe('voltes des mascottes', () => {
  it('finit chaque volte de face, à sa place et le chapeau sur la tête', () => {
    for (const [nom, n] of Object.entries(V as Record<string, Numero>)) {
      const p = new Pose()
      n.pose(p, n.duree, null as never)
      const pres = (x: number) => expect(Math.abs(x), nom).toBeLessThan(0.02)
      for (const a of [p.rx, p.ry, p.rz, p.chapeau.ry]) pres(Math.sin(a / 2))
      for (const x of [p.x, p.y, p.z, p.flamme, p.chapeau.prise, p.chapeau.x, p.chapeau.y, p.chapeau.rz]) pres(x)
    }
  })
  it('ne sort que ce que la tenue permet', () => {
    expect(voltes(seul)).not.toContain('salut')
    expect(voltes(seul)).not.toContain('envol')
    expect(equipement('fox', ['jetpack:rouge', 'cap:bleu'])).toEqual({ dos: true, chapeau: true, vol: 'fusee' })
    expect(equipement('dragon', []).vol).toBe('envol')
    expect(equipement('rabbit', ['bow:rose'])).toEqual(seul)
  })
  it('ne rejoue pas la même deux fois de suite', () => {
    for (let i = 0; i < 50; i++) expect(choisirVolte(seul, 'roue', () => i / 50)).not.toBe('roue')
  })
})
