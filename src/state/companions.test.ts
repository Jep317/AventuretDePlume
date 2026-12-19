import { describe, expect, it } from 'vitest'
import { buyCompanion, chooseCompanion, defaultSave, gainFromChest, getState, replaceAll, sanitize, wear } from './store'

describe('compagnons', () => {
  it('une sauvegarde d’avant les compagnons garde Plume et sa tenue', () => {
    const { companion, companions, outfits, ...old } = { ...defaultSave(), owned: ['beanie:rouge'], equipped: ['beanie:rouge'] }
    void companion, companions, outfits
    const s = sanitize(JSON.parse(JSON.stringify(old)))
    expect(s.companion).toBe('owl')
    expect(s.companions).toEqual(['owl'])
    expect(s.equipped).toEqual(['beanie:rouge'])
  })

  it('un compagnon inconnu ou non acheté revient à Plume', () => {
    const s = sanitize({ ...defaultSave(), companion: 'dragon', companions: ['owl', 'licorne'] })
    expect(s.companion).toBe('owl')
    expect(s.companions).toEqual(['owl'])
  })

  it('acheter le dragon, l’habiller, revenir à Plume : chacun garde sa tenue', () => {
    replaceAll({ ...defaultSave(), gems: 60, owned: ['beanie:rouge', 'scarf:bleu', 'tailbow:rouge'], equipped: ['beanie:rouge'] })
    expect(buyCompanion('dragon')).toBe(true)
    expect(getState()).toMatchObject({ companion: 'dragon', gems: 10, equipped: [] })
    wear('scarf:bleu')
    wear('tailbow:rouge')
    chooseCompanion('owl')
    expect(getState().equipped).toEqual(['beanie:rouge'])
    wear('tailbow:rouge') // réservé au dragon : ne se met pas à la chouette
    expect(getState().equipped).toEqual(['beanie:rouge'])
    chooseCompanion('dragon')
    expect(getState().equipped.sort()).toEqual(['scarf:bleu', 'tailbow:rouge'])
    // aller-retour par l'export JSON
    expect(sanitize(JSON.parse(JSON.stringify(getState()))).outfits.owl).toEqual(['beanie:rouge'])
  })

  it('pas assez de gemmes : pas de dragon', () => {
    replaceAll({ ...defaultSave(), gems: 10 })
    expect(buyCompanion('dragon')).toBe(false)
    expect(getState().companion).toBe('owl')
  })

  it('objet du dragon trouvé avec Plume : gardé, pas mis', () => {
    const g = gainFromChest(defaultSave(), 'hornpompoms:rose')
    expect(g.equipped).toBe(false)
    expect(g.s.owned).toContain('hornpompoms:rose')
    expect(g.s.equipped).toEqual([])
  })
})

describe('autres compagnons', () => {
  it('chaque compagnon a ses objets réservés', () => {
    replaceAll({ ...defaultSave(), gems: 200, owned: ['antennastar:jaune', 'tailribbon:rose'] })
    buyCompanion('robot')
    wear('tailribbon:rose')
    wear('antennastar:jaune')
    expect(getState().equipped).toEqual(['antennastar:jaune'])
    buyCompanion('fox')
    expect(getState()).toMatchObject({ companion: 'fox', equipped: [], gems: 100 })
    wear('tailribbon:rose')
    expect(getState().equipped).toEqual(['tailribbon:rose'])
  })
})

describe('couleurs des compagnons', () => {
  it('acheter une couleur (15 gemmes), changer, revenir à la couleur d’origine', async () => {
    const { buyCompanionColor, chooseCompanionColor } = await import('./store')
    replaceAll({ ...defaultSave(), gems: 40 })
    expect(buyCompanionColor('owl', 'rose')).toBe(true)
    expect(getState()).toMatchObject({ gems: 25, colorOf: { owl: 'rose' }, companionColors: ['owl:rose'] })
    chooseCompanionColor('owl', 'turquoise')
    expect(getState().colorOf.owl).toBeUndefined()
    chooseCompanionColor('owl', 'violet') // pas achetée
    expect(getState().colorOf.owl).toBeUndefined()
    expect(buyCompanionColor('dragon', 'bleu')).toBe(false) // dragon pas adopté
  })

  it('sanitize écarte les couleurs inconnues et garde les bonnes', () => {
    const s = sanitize({ ...defaultSave(), companionColors: ['owl:rose', 'owl:licorne', 'owl:turquoise', 'chat:noir'], colorOf: { owl: 'rose', dragon: 'bleu' } })
    expect(s.companionColors).toEqual(['owl:rose'])
    expect(s.colorOf).toEqual({ owl: 'rose' })
  })
})
