import { describe, expect, it } from 'vitest'
import { defaultSave, getState, recordFirstStepsEnd, replaceAll } from './store'
import { GEMS_FIRST_STEPS } from '../data/rewards'

describe('premier pas terminé', () => {
  it('donne 5 gemmes à chaque fois, sans cœur ni coffre', () => {
    expect(GEMS_FIRST_STEPS).toBe(5)
    replaceAll({ ...defaultSave(), gems: 12, hearts: 3 })
    const g = recordFirstStepsEnd()
    expect(g.gems).toBe(5)
    expect(g.chest).toBe(false)
    expect(getState().gems).toBe(17)
    recordFirstStepsEnd()
    const s = getState()
    expect(s.gems).toBe(22)
    expect(s.hearts).toBe(3)
    expect(s.pendingChests).toBe(0)
  })
})
