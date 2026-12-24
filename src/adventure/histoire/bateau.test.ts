import { describe, expect, it } from 'vitest'
import { begin, listActions, play, start, step, waiting } from '../noyau/actions'
import { newGame } from '../noyau/etat'
import { issueForValue, type Geste } from '../noyau/gestes'
import { search } from '../noyau/explorer'
import type { Contexte, Etat } from '../noyau/types'
import { AVENTURE as h } from './index'

/** La solution E joué pas à pas comme la page du bateau (lot JE, 21/12) : l'heure mise sur l'horloge est jugée par
 *  le moteur ; une mauvaise heure laisse au même geste ; à 4 heures, la marée monte ; on choisit qui conduit. */
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const jusqua = (e: Etat) => { while (waiting(h, e, ctx) && !['geste', 'choix'].includes(waiting(h, e, ctx)!.pas.t)) e = step(h, e, ctx); return e }
const jouer = (e: Etat, moment: string) => {
  const a = listActions(h, e, ctx).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`pas proposé : ${moment}`)
  return jusqua(begin(h, e, ctx, a))
}
const heure = (e: Etat, valeur: string) => jusqua(step(h, e, ctx, issueForValue(h, waiting(h, e, ctx)!.pas as Geste, valeur)))

function auPonton(): Etat {
  let e = start(h, newGame(h, 'owl', 7), ctx)
  for (const a of search(h, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 3 })!) e = play(h, e, ctx, a)
  // Le lendemain matin (le prologue finit le soir) : la marée est basse au ponton.
  if (e.moment !== 'matin') e = play(h, e, ctx, { type: 'dormir' })
  for (const v of ['village.place', 'port.quai', 'port.ponton']) if (e.lieu !== v) e = jusqua(begin(h, e, ctx, { type: 'aller', vers: v }))
  return e
}

describe('le bateau des loutres, pas à pas (page du lot JE)', () => {
  it('une mauvaise heure : l’aide, au même geste ; 4 heures : la marée haute, l’après-midi', () => {
    let e = jouer(auPonton(), 'au-ponton')
    expect(waiting(h, e, ctx)!.pas).toMatchObject({ t: 'geste', sur: 'horloge-du-ponton' })
    e = heure(e, '15:30')
    expect(waiting(h, e, ctx)!.pas).toMatchObject({ t: 'geste', sur: 'horloge-du-ponton' })
    expect(e.enCours?.aides).toBe(1)
    e = heure(e, '16:00')
    expect([e.enCours, e.moment]).toEqual([null, 'apres-midi'])
  })

  it('Perle conduit : on largue l’amarre, la crique, puis la halte la première fois', () => {
    let e = heure(jouer(auPonton(), 'au-ponton'), '16:00')
    e = jusqua(step(h, jouer(e, 'choisir-qui-conduit'), ctx, 'perle'))
    expect(e.faits['bateau.conductrice']).toBe('perle')
    e = jouer(e, 'larguer-l-amarre')
    e = jusqua(step(h, e, ctx, 'larguee'))
    expect(e.faits['perle.a-conduit-plume']).toBe(true)
    expect(e.lieu).toBe('riviere.rive-est')
  })

  it('chaque route a la sienne : Ondine chante et Perle, au ponton, l’admire ; Perle montre le dauphin', () => {
    const dites = (qui: string) => {
      let e = heure(jouer(auPonton(), 'au-ponton'), '16:00')
      e = jouer(jusqua(step(h, jouer(e, 'choisir-qui-conduit'), ctx, qui)), 'larguer-l-amarre')
      e = step(h, e, ctx, 'larguee')
      const l: string[] = []
      for (let w = waiting(h, e, ctx); w?.moment.id === 'larguer-l-amarre'; w = waiting(h, e, ctx)) { if (w.pas.t === 'dit') l.push(w.pas.cle!); e = step(h, e, ctx) }
      return l
    }
    expect(dites('ondine')).toEqual(['BO1', 'BO2', 'BO3'])
    expect(dites('perle')).toEqual(['BP1', 'BP2', 'BP3'])
  })

  it('une valeur pour un geste qui n’en attend pas est refusée', () => {
    expect(() => issueForValue(h, { t: 'geste', geste: 'toucher', sur: 'bateau-des-loutres', issues: [{ id: 'x' }] } as Geste, '16:00')).toThrow()
  })
})
