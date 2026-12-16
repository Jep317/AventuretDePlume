import { describe, expect, it } from 'vitest'
import { ALL_KEYS, ITEMS, itemName, normalizeKey, onePerSlot } from './wardrobe'
import { defaultSave, sanitize } from '../state/store'

describe('vestiaire', () => {
  it('a des identifiants uniques et beaucoup d’objets', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length)
    expect(ITEMS.length).toBeGreaterThanOrEqual(40)
    expect(new Set(ALL_KEYS).size).toBe(ALL_KEYS.length)
  })
  it('accorde la couleur avec l’objet', () => {
    expect(itemName('boots:vert')).toBe('les bottes de pluie vertes')
    expect(itemName('cap:blanc')).toBe('')
    expect(itemName('beanie:bleu')).toBe('le bonnet à pompon bleu')
    expect(itemName('slippers:blanc')).toBe('les chaussons blancs')
  })
  it('garde une seule chose par emplacement', () => {
    expect(onePerSlot(['hat:violet', 'beanie:rouge', 'scarf:rouge'])).toEqual(['beanie:rouge', 'scarf:rouge'])
    expect(normalizeKey('hat')).toBe('hat:violet')
    expect(normalizeKey('nope')).toBeNull()
  })
  it('migre une sauvegarde version 1 sans rien perdre', () => {
    const v1 = { ...defaultSave(), version: 1, gems: 42, owned: ['hat', 'scarf', 'glasses', 'bag'], equipped: ['hat', 'bag'] }
    const s = sanitize(JSON.parse(JSON.stringify(v1)))
    expect(s.version).toBe(2)
    expect(s.gems).toBe(42)
    expect(s.owned).toEqual(['hat:violet', 'scarf:rouge', 'glasses:marine', 'bag:rouge'])
    expect(s.equipped).toEqual(['hat:violet', 'bag:rouge'])
    // relire une sauvegarde déjà migrée ne change rien
    expect(sanitize(JSON.parse(JSON.stringify(s))).owned).toEqual(s.owned)
  })
})
