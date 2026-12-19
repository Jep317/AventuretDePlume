import { describe, expect, it } from 'vitest'

/**
 * Le noyau ne connaît rien de l'histoire : il lit des fiches.
 * Aucun nom de lieu, de personnage ou d'objet de l'aventure dans son code.
 */
const NOMS_DE_L_HISTOIRE = [
  'pont', 'planche', 'fagot', 'radeau', 'barrage', 'moulin', 'marée', 'maree', 'grotte', 'lanterne', 'gazette', 'enveloppe', 'casier',
  'mirabou', 'barnabé', 'barnabe', 'augustin', 'firmin', 'rosalie', 'margot', 'ondine', 'perle', 'bérénice', 'berenice', 'noisette', 'moka', 'écaille', 'milo', 'mila', 'lucie', 'lucien', 'hector',
  'plume', 'pistache', 'boulon', 'gribouille', 'roussette', 'caramel', 'paillette', 'rubis',
]

const sources = import.meta.glob<string>(['./*.ts', '!./*.test.ts'], { query: '?raw', import: 'default', eager: true })
const fichiers = Object.keys(sources)

describe('le noyau ne contient aucun nom de l’histoire', () => {
  it('trouve bien les fichiers du noyau', () => {
    expect(fichiers.length).toBeGreaterThan(4)
  })
  for (const f of fichiers) {
    it(f, () => {
      const code = sources[f].toLowerCase()
      const trouves = NOMS_DE_L_HISTOIRE.filter((n) => new RegExp(`(^|[^a-zà-ÿ])${n}`, 'u').test(code))
      expect(trouves).toEqual([])
    })
  }
})
