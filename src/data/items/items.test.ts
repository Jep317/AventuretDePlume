import { describe, expect, it } from 'vitest'
import { ITEMS } from '../wardrobe'
import { OWL_ITEMS } from './owl'
import { DRAGON_ITEMS } from './dragon'
import { ROBOT_ITEMS } from './robot'
import { DINO_ITEMS } from './dino'
import { FOX_ITEMS } from './fox'
import { ROBIN_ITEMS } from './robin'
import { RABBIT_ITEMS } from './rabbit'
import { UNICORN_ITEMS } from './unicorn'
import { COLORS } from '../wardrobeKit'

const BY_COMPANION = {
  owl: OWL_ITEMS,
  dragon: DRAGON_ITEMS,
  robot: ROBOT_ITEMS,
  dino: DINO_ITEMS,
  fox: FOX_ITEMS,
  robin: ROBIN_ITEMS,
  rabbit: RABBIT_ITEMS,
  unicorn: UNICORN_ITEMS,
}

describe('objets réservés aux compagnons', () => {
  it('chaque fichier ne contient que des objets de son compagnon', () => {
    for (const [who, items] of Object.entries(BY_COMPANION)) for (const i of items) expect(i.only, i.id).toBe(who)
  })
  it('identifiants uniques, couleurs connues, au moins un dessin', () => {
    const ids = ITEMS.map((i) => i.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const i of ITEMS) {
      expect(i.colors.length, i.id).toBeGreaterThan(0)
      for (const c of i.colors) expect(COLORS[c], `${i.id}:${c}`).toBeDefined()
      expect(Object.keys(i.parts).length, i.id).toBeGreaterThan(0)
    }
  })
})
