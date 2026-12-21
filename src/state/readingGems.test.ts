import { describe, expect, it } from 'vitest'
import { defaultSave, getState, recordReadingEnd, replaceAll } from './store'

describe('lecture terminée : gemmes', () => {
  it('8, 16 puis 25 gemmes selon les étoiles', () => {
    for (const [stars, gems] of [[1, 8], [2, 16], [3, 25]]) {
      replaceAll({ ...defaultSave(), gems: 10 })
      expect(recordReadingEnd('p26-1a', stars).gems).toBe(gems)
      expect(getState().gems).toBe(10 + gems)
    }
  })
})
