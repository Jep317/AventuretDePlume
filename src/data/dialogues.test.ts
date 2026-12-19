import { describe, expect, it } from 'vitest'
import { DIALOGUES, PERSONAS, line, variantsOf, type LineId } from './dialogues'
import { COMPANIONS } from './companions'

const VARS = { item: 'le chapeau', g: 3, n: 2, place: 'Ici.', title: 'x', island: 'l’île', letters: 'a b', part: 'x', badge: 'x', slot: 'x', pronoun: 'le', color: 'bleu', name: 'Toto', kind: 'le petit x' }
const ids = Object.keys(DIALOGUES) as LineId[]

describe('répliques des compagnons', () => {
  it('les répliques communes ne parlent d’aucune espèce', () => {
    for (const id of ids) for (const t of DIALOGUES[id]) expect(t).not.toMatch(/chouette|hibou|plumes|ailes|cornes|queue|bip|carotte|licorne|renard|dragon/i)
  })

  it('la renarde ne parle pas de chouette, les garçons sont accordés au masculin', () => {
    for (let i = 0; i < 60; i++) {
      expect(line('confirmBuy', { item: 'x', g: 1 }, 'fox', 'f')).not.toMatch(/chouette|hibou/)
      for (const who of ['dragon', 'robot', 'dino', 'robin', 'rabbit']) {
        expect(line('wearItem', { item: 'x' }, who, 'm')).not.toMatch(/toute belle/)
        expect(line('confirmBuy', { item: 'x', g: 1 }, who, 'm')).not.toMatch(/élégante|belle|chouette|hibou/)
      }
    }
    expect(line('companionBought', { name: 'Roussette', kind: 'la petite renarde' }, 'fox', 'f')).toContain('adoptée')
    expect(line('companionBought', { name: 'Pistache', kind: 'le petit dragon' }, 'dragon', 'm')).toContain('adopté !')
  })

  it('chaque compagnon a son caractère', () => {
    for (const c of COMPANIONS) {
      const p = PERSONAS[c.id]
      expect(p, c.id).toBeDefined()
      for (const id of ['splash', 'mapWelcome', 'success', 'buyCompliment'] as LineId[]) expect(p[id]?.length, `${c.id}/${id}`).toBeGreaterThan(0)
    }
  })

  it('les répliques fréquentes ont au moins 4 variantes', () => {
    for (const id of ['mapWelcome', 'nextWord', 'success', 'error1', 'buyCompliment', 'wearItem', 'firstStepsGapOk', 'challengeSuccess'] as LineId[])
      expect(DIALOGUES[id].length, id).toBeGreaterThanOrEqual(4)
  })

  it('aucun marqueur oublié', () => {
    for (const who of Object.keys(PERSONAS))
      for (const id of ids)
        for (let i = 0; i < variantsOf(id, who).length * 2; i++) expect(line(id, VARS, who, 'm'), `${who}/${id}`).not.toMatch(/[{}]/)
  })

  it('ne redit pas la même phrase deux fois de suite', () => {
    let prev = ''
    for (let i = 0; i < 80; i++) {
      const t = line('success', {}, 'robot', 'm')
      expect(t).not.toBe(prev)
      prev = t
    }
  })
})
