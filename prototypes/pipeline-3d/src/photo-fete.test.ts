import { describe, expect, it } from 'vitest'
import { lumieresEcrites } from './lanterne-rallumee'
import { lireCarte } from './photo-fete'

describe('la carte postale gardée', () => {
  const image = 'data:image/jpeg;base64,AAAA'
  it('se relit telle quelle', () => expect(lireCarte(JSON.stringify({ cadre: 'fleurs', image }))).toEqual({ cadre: 'fleurs', image }))
  it('rien, abîmée ou étrangère : pas de carte, jamais d’erreur', () => {
    for (const t of [null, '', '{', 'null', JSON.stringify({ cadre: 'or', image }), JSON.stringify({ cadre: 'bois' }), JSON.stringify({ cadre: 'bois', image: 'https://ailleurs/x.jpg' })]) expect(lireCarte(t)).toBeNull()
  })
})
describe('les lumières écrites dans l’adresse', () => {
  it('deux au plus, et seulement celles qui existent', () => {
    expect(lumieresEcrites('miroir,lucioles,lentille')).toEqual(['miroir', 'lucioles'])
    expect(lumieresEcrites('toString,soleil')).toEqual([])
    expect(lumieresEcrites(null)).toEqual([])
  })
})
