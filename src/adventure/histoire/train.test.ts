import { describe, expect, it } from 'vitest'
import { begin, listActions, play, start, step, waiting } from '../noyau/actions'
import { newGame } from '../noyau/etat'
import { search } from '../noyau/explorer'
import type { Contexte, Etat } from '../noyau/types'
import { AVENTURE as h } from './index'
import { GARES, garesOuvertes, REPLIQUES, WAGONS, wagonsPour, type Gare } from './train'

/** Le petit train, de gare en gare (22/12) : quand il roule, jusqu'où, et ce qu'il faut lire. */
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const jusqua = (e: Etat) => { while (waiting(h, e, ctx) && !['geste', 'choix'].includes(waiting(h, e, ctx)!.pas.t)) e = step(h, e, ctx); return e }
const jouer = (e: Etat, moment: string) => jusqua(begin(h, e, ctx, listActions(h, e, ctx).find((a) => a.type === 'jouer' && a.moment === moment)!))
const avec = (e: Etat, faits: Etat['faits']): Etat => ({ ...structuredClone(e), faits: { ...e.faits, ...faits } })

let place = start(h, newGame(h, 'owl', 7), ctx)
for (const a of search(h, ctx, { depuis: place, but: (x) => x.faits.prologue === 'fini', jourMax: 2 })!) place = play(h, place, ctx, a)
if (place.lieu !== 'village.place') place = play(h, place, ctx, { type: 'aller', vers: 'village.place' })
const auPont = jusqua(begin(h, place, ctx, { type: 'aller', vers: 'riviere.rive-ouest' }))
let repare = jouer(jouer(auPont, 'la-dispute'), 'lire-la-notice')
for (let i = 0; i < 5; i++) repare = jusqua(step(h, jouer(jusqua(step(h, jouer(repare, 'prendre-une-planche'), ctx, 'prise')), 'poser-une-planche'), ctx, 'bonne'))

describe('le petit train', () => {
  it('ne part pas avant que le pont cassé soit découvert', () => {
    expect(garesOuvertes(h, place, ctx)).toEqual([])
  })
  it('s’arrête au moulin tant que la voie est coupée', () => {
    expect(garesOuvertes(h, auPont, ctx)).toEqual(['mirabou', 'moulin'])
  })
  it('passe la rivière sur le pont d’Augustin, pas sur les autres passages', () => {
    expect(garesOuvertes(h, repare, ctx)).toEqual(['mirabou', 'moulin', 'rive-est'])
    expect(garesOuvertes(h, avec(auPont, { 'riviere.voie': 'firmin', passerelle: true }), ctx)).toEqual(['mirabou', 'moulin'])
    expect(garesOuvertes(h, avec(auPont, { 'riviere.voie': 'partagee', 'pont.etat': 'repare' }), ctx)).toEqual(['mirabou', 'moulin'])
  })
  it('ne roule pas pendant la nuit de tempête, puis repart', () => {
    expect(garesOuvertes(h, avec(repare, { 'tempete.commencee': true }), ctx)).toEqual([])
    expect(garesOuvertes(h, avec(repare, { 'tempete.commencee': true, 'tempete.passee': true }), ctx)).toHaveLength(3)
  })
  it('a un seul bon wagon sur trois, à n’importe quelle place, et des mots qui commencent pareil', () => {
    for (const g of GARES) {
      const places = new Set<number>()
      for (let k = 0; k < 60; k++) {
        const w = wagonsPour(g.id)
        expect(w).toHaveLength(3)
        expect(w.filter((x) => x.charge === null).map((x) => x.mot)).toEqual([g.nom])
        places.add(w.findIndex((x) => x.charge === null))
      }
      expect(places.size).toBe(3)
      const debut = (m: string) => m.replace(/^Le /, '')[0]
      for (const w of WAGONS[g.id]) { expect(debut(w.mot)).toBe(debut(g.nom)); expect(GARES.map((x) => x.nom)).not.toContain(w.mot) }
    }
  })
  it('ne dit jamais à voix haute le nom d’une gare', () => {
    const noms = GARES.map((g) => g.nom.replace(/^Le /, '').toLowerCase())
    for (const r of Object.values(REPLIQUES)) for (const n of noms) expect(r.texte.toLowerCase()).not.toContain(n)
  })
  it('a une surprise dite pour chaque wagon où il ne fallait pas monter', () => {
    for (const g of Object.keys(WAGONS) as Gare[]) for (const w of WAGONS[g]) expect(REPLIQUES).toHaveProperty(w.charge)
  })
})
