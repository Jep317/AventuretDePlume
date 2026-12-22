// Les jeux annexes 4 et 13 (lot JA6) : les mots se comprennent, aucune couleur n'est refusée, les traces se relisent.
import { describe, expect, it } from 'vitest'
import { aPeindre, reaction } from './facades'
import { ENSEIGNES, HABITANTS, MOTS, POTS, REACTIONS, type Pot } from './facades.textes'
import { estFacades } from './peindre'
import { motAEcrire } from './ecrire'
import { estConstruction, ordre } from './souhaits'
import { CONSTRUCTIONS, NOM, SOUHAITS } from './souhaits.textes'

const pots = Object.keys(POTS) as Pot[]
describe('Mirabou en couleurs', () => {
  it('chaque mot aime et redoute au moins un pot, jamais le même', () => {
    for (const h of HABITANTS) {
      expect(MOTS[h].aime.length && MOTS[h].craint.length).toBeTruthy()
      expect(MOTS[h].aime.some((p) => MOTS[h].craint.includes(p))).toBe(false)
    }
  })
  it('toute couleur a sa réaction : aimée, redoutée, autre', () => {
    for (const h of HABITANTS) for (const p of pots) expect(Object.values(REACTIONS[h])).toContain(reaction(h, { mur: p, volet: p, porte: p }))
    expect(reaction('mila', { mur: 'mer', volet: 'lait', porte: 'rose' })).toBe(REACTIONS.mila.bien)
    expect(reaction('mila', { mur: 'mer', volet: 'nuit', porte: 'rose' })).toBe(REACTIONS.mila.oups)
    expect(reaction('mila', { mur: 'lait', volet: 'lait', porte: 'rose' })).toBe(REACTIONS.mila.autre)
  })
  it('propose d’abord les maisons sales, puis recommence en tournant', () => {
    expect(aPeindre({})).toEqual(['mila', 'lucien', 'hector'])
    expect(aPeindre({ mila: 1, lucien: 1, hector: 1, milo: 1, lucie: 1 })).toEqual(['rosalie'])
    const tout = Object.fromEntries(HABITANTS.map((h) => [h, 1]))
    expect(new Set([...aPeindre(tout, 0), ...aPeindre(tout, 1)]).size).toBe(6)
  })
  it('n’écrit aux enseignes que des mots des dictées', () => {
    for (const e of Object.values(ENSEIGNES)) for (const m of e.mots) expect(motAEcrire(m).text).toBe(m)
  })
  it('relit sa trace, et laisse une trace abîmée', () => {
    expect(estFacades({ maisons: { mila: { mur: 'mer', volet: 'lait', porte: 'rose' } }, enseignes: ['rosalie'] })).toBe(true)
    expect(estFacades({ maisons: { mila: { mur: 'gris', volet: 'lait', porte: 'rose' } }, enseignes: [] })).toBe(false)
    expect(estFacades('bleu')).toBe(false)
  })
})
describe('la boîte à souhaits', () => {
  it('un souhait ne nomme jamais la chose à construire', () => {
    for (const c of CONSTRUCTIONS) expect(SOUHAITS[c].texte.toLowerCase()).not.toContain(NOM[c].split(' ').at(-1))
  })
  it('les images changent d’ordre et n’ont jamais l’ordre des cartes', () => {
    for (const f of [0, 1]) { expect([...ordre(f)].sort()).toEqual([...CONSTRUCTIONS].sort()); expect(ordre(f)).not.toEqual([...CONSTRUCTIONS]) }
    expect(estConstruction('piscine')).toBe(false)
  })
})
