import { describe, expect, it } from 'vitest'
import { DEFAULT_DICTEES } from '../../data/dictees'
import { dictableWords, type DicteeDuJeu } from './dictables'

const dictees: DicteeDuJeu[] = [
  { id: 'd1', words: [{ id: 'il-y-a', text: 'il y a' }, { id: 'repas', text: 'repas' }, { id: 'ami', text: 'ami' }] },
  { id: 'd2', words: [{ id: 'ballon', text: 'ballon' }, { id: 'ami', text: 'ami' }] },
  { id: 'd3', words: [{ id: 'lune', text: 'lune' }] },
]

describe('socle : les mots à dicter', () => {
  it('ne prend que les dictées réussies à deux étoiles ou plus', () => {
    expect(dictableWords(dictees, { d1: 1, d2: 2, d3: 3 }).sort()).toEqual(['ami', 'ballon', 'lune'])
    expect(dictableWords(dictees, {})).toEqual([])
  })

  it('ne dicte qu’un mot seul, et chaque mot une seule fois', () => {
    const mots = dictableWords(dictees, { d1: 2, d2: 2 })
    expect(mots).not.toContain('il y a')
    expect(mots.filter((m) => m === 'ami')).toHaveLength(1)
  })

  it('commence par les mots les moins sûrs', () => {
    const mots = dictableWords(dictees, { d1: 2, d2: 2, d3: 2 }, { d1: { repas: 5, ami: 4 }, d2: { ballon: 1 }, d3: { lune: 3 } })
    expect(mots).toEqual(['ballon', 'lune', 'ami', 'repas'])
  })

  it('garde le même ordre pour une même graine, à sûreté égale', () => {
    const etoiles = { d1: 2, d2: 2, d3: 2 }
    expect(dictableWords(dictees, etoiles, {}, 7)).toEqual(dictableWords(dictees, etoiles, {}, 7))
    expect(new Set(dictableWords(dictees, etoiles, {}, 7))).toEqual(new Set(dictableWords(dictees, etoiles, {}, 8)))
  })

  it('trouve des mots dans les dictées du jeu dès la première réussie', () => {
    const mots = dictableWords(DEFAULT_DICTEES, { [DEFAULT_DICTEES[0].id]: 2 })
    expect(mots.length).toBeGreaterThan(3)
    for (const m of mots) expect(m).not.toMatch(/\s/)
  })
})
