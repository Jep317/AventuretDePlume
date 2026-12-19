import { describe, expect, it } from 'vitest'
import { defaultSave, getState, recordChallengeEnd, replaceAll, sanitize, spendHeart } from './store'
import { HEARTS_MAX } from '../data/rewards'

describe('cœurs de la maison', () => {
  it('une ancienne sauvegarde reçoit 0 cœur, sans rien perdre', () => {
    const old = { ...defaultSave(), gems: 42 } as Record<string, unknown>
    delete old.hearts
    delete old.houseLast
    const s = sanitize(JSON.parse(JSON.stringify(old)))
    expect(s.hearts).toBe(0)
    expect(s.houseLast).toEqual({})
    expect(s.gems).toBe(42)
  })
  it('sanitize borne les cœurs', () => {
    expect(sanitize({ ...defaultSave(), hearts: 999 }).hearts).toBe(HEARTS_MAX)
    expect(sanitize({ ...defaultSave(), hearts: -3 }).hearts).toBe(0)
  })
  it('le défi donne 2 cœurs, sans dépasser la réserve', () => {
    replaceAll({ ...defaultSave(), hearts: 0 })
    const id = getState().dictees[0].id
    expect(recordChallengeEnd(id, 1).hearts).toBe(2)
    expect(getState().hearts).toBe(2)
    replaceAll({ ...defaultSave(), hearts: HEARTS_MAX - 1 })
    const g = recordChallengeEnd(id, 3)
    expect(g.hearts).toBe(1)
    expect(g.heartsFull).toBe(true)
    expect(getState().hearts).toBe(HEARTS_MAX)
  })
  it('une action dépense un cœur, impossible à 0', () => {
    replaceAll({ ...defaultSave(), hearts: 1 })
    expect(spendHeart()).toBe(true)
    expect(getState().hearts).toBe(0)
    expect(spendHeart()).toBe(false)
  })
})
