import { describe, expect, it } from 'vitest'
import { defaultSave, getState, recordChallengeEnd, recordReadingEnd, replaceAll, sanitize, spendHeart } from './store'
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
  it('une lecture finie donne 2 cœurs, 1 seul sans étoile, sans dépasser la réserve', () => {
    replaceAll({ ...defaultSave(), hearts: 0 })
    expect(recordReadingEnd('lecture-test', 1).hearts).toBe(2)
    expect(recordReadingEnd('lecture-test', 0).hearts).toBe(1)
    expect(getState().hearts).toBe(3)
    replaceAll({ ...defaultSave(), hearts: HEARTS_MAX })
    const g = recordReadingEnd('lecture-test', 3)
    expect(g.hearts).toBe(0)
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

describe('boutique de la maison', () => {
  it('acheter un modèle, puis une autre couleur moins chère', async () => {
    const { buyHouseItem } = await import('./store')
    replaceAll({ ...defaultSave(), gems: 40 })
    expect(buyHouseItem('sofa', 'nuage', 'rose')).toBe(true)
    expect(getState().gems).toBe(10)
    expect(getState().houseChosen.sofa).toBe('nuage:rose')
    expect(buyHouseItem('sofa', 'nuage', 'bleu')).toBe(true)
    expect(getState().gems).toBe(4)
    expect(buyHouseItem('bed', 'bateau', 'bleu')).toBe(false)
  })
  it('sanitize écarte les objets inconnus et les choix non achetés', () => {
    const s = sanitize({ ...defaultSave(), houseOwned: ['sofa:nuage:rose', 'sofa:licorne:rose'], houseChosen: { sofa: 'nuage:rose', bed: 'bateau:bleu', chat: 'x:y' } })
    expect(s.houseOwned).toEqual(['sofa:nuage:rose'])
    expect(s.houseChosen).toEqual({ sofa: 'nuage:rose' })
  })
})
