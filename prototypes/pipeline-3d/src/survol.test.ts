// La carte à survoler (src/survol.ts) : le passage du repère d'un décor à celui de l'île, et le calcul des raccords.
import { describe, expect, it } from 'vitest'
import VILLAGE from '../scene/village.json'
import { DECORS, parId, RUE_DANS_PLACE, surIle } from './survol-lieux'
import { memesObjets, sortiesVues, vent, vus } from './survol-raccords'
import { BATIMENTS } from './ile-plan'
import { DEPLACES } from './survol-essais'
import { entrees } from './survol-raccords'

describe('la carte à survoler', () => {
  it('pose la rue là où scene/village.json la met', () => {
    const r = VILLAGE.lieux['village.rue-de-mirabou']
    expect(RUE_DANS_PLACE.en).toEqual(r.en)
    expect(RUE_DANS_PLACE.lacet).toBeCloseTo(r.lacet, 3)
  })
  it('tourne comme three : la jetée du ponton (+x) avance vers la mer (+z), le quai regarde la mer', () => {
    const p = parId('ponton'), q = parId('quai')
    expect(surIle(p, [5, 0])[1] - p.en[1]).toBeCloseTo(5)
    expect(surIle(q, [0, -5])[1] - q.en[1]).toBeCloseTo(5)
  })
  it('dit les vents : le nord est vers -z', () => {
    expect(vent([0, -1])).toBe('au nord')
    expect(vent([1, 1])).toBe('au sud-est')
    expect(vent([-1, 0])).toBe("à l'ouest")
  })
  it('la halte voit la Grande Lanterne et l\'observatoire à leur place', () => {
    for (const v of vus().filter((x) => x.decor === 'halte')) expect(v.grave, v.quoi).toBe(false)
  })
  it('le quai et le ponton voient le phare à sa place', () => {
    const l = vus().filter((x) => x.quoi === 'le phare')
    expect(l.map((x) => x.decor).sort()).toEqual(['ponton', 'quai'])
    for (const v of l) expect(v.grave, v.decor).toBe(false)
  })
  it('chaque lieu a des sorties ou des objets lus dans les fichiers, et des distances vraies', () => {
    expect(sortiesVues().length).toBeGreaterThan(20)
    for (const o of memesObjets(BATIMENTS)) expect(Number.isFinite(o.ecart)).toBe(true)
    expect(new Set(DECORS.map((d) => d.id)).size).toBe(DECORS.length)
  })
  it("l'essai d'aménagement ne déplace que des objets qui sont dans les décors", () => {
    for (const { decor, cle } of DEPLACES) expect(entrees(parId(decor).fichiers).some((e) => e.id === cle || `${e.objet}@${e.en?.join(',')}` === cle), `${decor} ${cle}`).toBe(true)
  })
})
