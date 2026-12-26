import { describe, expect, it } from 'vitest'
import { SAVE_KEY } from '../state/store'
import codeSauvegarde from './sauvegarde.ts?raw'
import { petiteHistoire } from './epreuves/petite-histoire'
import { play, start } from './noyau/actions'
import { newGame } from './noyau/etat'
import type { Recompense } from './noyau/types'
import { ADVENTURE_TRIAL_KEY, emptyAdventure, loadAdventure, payRewards, resetAdventure, rewardsSince, saveAdventure, type Stockage } from './sauvegarde'

function fauxStockage(depart: Record<string, string> = {}): Stockage & { data: Record<string, string> } {
  const data = { ...depart }
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = v },
    removeItem: (k) => { delete data[k] },
  }
}

const ctx = { compagnon: 'plain', portes: [], outils: [] }
const unePartie = () => {
  const h = petiteHistoire()
  return play(h, start(h, newGame(h, 'plain', 3), ctx), ctx, { type: 'jouer', moment: 'ouvrir', branches: ['bon'] })
}

describe('sauvegarde d’essai : totalement isolée du jeu habituel', () => {
  it('a sa propre clé, différente de celle du jeu', () => {
    expect(ADVENTURE_TRIAL_KEY).not.toBe(SAVE_KEY)
  })

  it('n’importe rien de la sauvegarde du jeu habituel', () => {
    expect(codeSauvegarde).not.toMatch(/from\s+['"][^'"]*state\//)
  })

  it('écrire, charger et effacer ne touchent jamais à la sauvegarde du jeu', () => {
    const jeu = JSON.stringify({ version: 2, gems: 42 })
    const s = fauxStockage({ [SAVE_KEY]: jeu })
    const data = emptyAdventure()
    data.parties.plain = unePartie()
    expect(saveAdventure(s, data)).toBe(true)
    expect(loadAdventure(s)).toEqual(data)
    resetAdventure(s)
    expect(s.data).toEqual({ [SAVE_KEY]: jeu })
  })

  it('repart vide si rien n’est enregistré', () => {
    expect(loadAdventure(fauxStockage())).toEqual(emptyAdventure())
  })

  it('un texte illisible est mis de côté, pas détruit', () => {
    const r = loadAdventure(fauxStockage({ [ADVENTURE_TRIAL_KEY]: '{pas du json' }))
    expect(r.parties).toEqual({})
    expect(r.ecartees).toEqual(['{pas du json'])
  })

  it('une partie abîmée est mise de côté, les autres se chargent', () => {
    const data = emptyAdventure()
    data.parties.plain = unePartie()
    const brut = JSON.parse(JSON.stringify(data))
    brut.parties.costaud = { compagnon: 'costaud', jour: 'mardi' }
    const r = loadAdventure(fauxStockage({ [ADVENTURE_TRIAL_KEY]: JSON.stringify(brut) }))
    expect(Object.keys(r.parties)).toEqual(['plain'])
    expect(r.ecartees).toHaveLength(1)
  })

  it('le stockage qui refuse d’écrire ne fait pas planter', () => {
    const s = fauxStockage()
    s.setItem = () => { throw new Error('plein') }
    expect(saveAdventure(s, emptyAdventure())).toBe(false)
  })

  it('la partie rechargée est identique, mélanges compris', () => {
    const s = fauxStockage()
    const data = emptyAdventure()
    data.parties.plain = unePartie()
    saveAdventure(s, data)
    expect(loadAdventure(s).parties.plain.melanges).toEqual(data.parties.plain.melanges)
  })
})

describe('registre des récompenses', () => {
  const coffre: Recompense = { id: 'fin', gemmes: 10, coffres: 1, objets: ['casquette'], uneFois: true }
  const course: Recompense = { id: 'course', gemmes: 2, uneFois: false, parJourReel: 1 }

  it('une récompense unique n’est versée qu’une fois, toutes parties confondues', () => {
    let d = emptyAdventure()
    d = payRewards(d, [coffre], '2026-12-19').data
    const again = payRewards(d, [coffre], '2026-12-20')
    expect(again.versees).toEqual([])
    expect(again.data.gains).toEqual({ gemmes: 10, coffres: 1, objets: ['casquette'] })
  })

  it('une récompense rejouable est plafonnée par jour réel', () => {
    let d = emptyAdventure()
    for (let i = 0; i < 10; i++) d = payRewards(d, [course], '2026-12-19').data
    expect(d.gains.gemmes).toBe(2)
    d = payRewards(d, [course], '2026-12-20').data
    expect(d.gains.gemmes).toBe(4)
  })

  it('lit les récompenses écrites par la dernière action', () => {
    const e = unePartie()
    expect(rewardsSince(e, 0)).toEqual(['r1'])
    expect(rewardsSince(e, e.journal.length)).toEqual([])
  })
})
