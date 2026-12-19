import { describe, expect, it } from 'vitest'
import { line } from './dialogues'

describe('répliques des compagnons', () => {
  it('la renarde ne parle pas de chouette, le dragon est accordé au masculin', () => {
    for (let i = 0; i < 40; i++) {
      expect(line('confirmBuy', { item: 'x', g: 1 }, 'f', false)).not.toMatch(/chouette|hibou/)
      expect(line('wearItem', { item: 'x' }, 'm', false)).not.toMatch(/toute belle/)
    }
    expect(line('companionBought', { name: 'Roussette', kind: 'la petite renarde', e: 'e' }, 'f', false)).toContain('adoptée')
  })
})
