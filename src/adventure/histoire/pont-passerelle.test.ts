import { describe, expect, it } from 'vitest'
import { begin, leave, listActions, play, start, step, waiting } from '../noyau/actions'
import { newGame } from '../noyau/etat'
import { issueInOrder, type Geste } from '../noyau/gestes'
import { search } from '../noyau/explorer'
import { upToTranche } from '../noyau/tranche'
import type { Contexte, Etat } from '../noyau/types'
import { AVENTURE } from './index'

/** La passerelle des castors (solution B), joué comme à l'écran (lot PF2) : l'écran dit quel fagot est apporté,
 *  quelle étiquette est montrée ; les nuits passent par « dormir ». Aussi : A puis B. */
const h = upToTranche(AVENTURE, 2)
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const jusqua = (e: Etat, arret?: string) => { while (waiting(h, e, ctx) && !['geste', 'choix'].includes(waiting(h, e, ctx)!.pas.t) && waiting(h, e, ctx)!.moment.id !== arret) e = step(h, e, ctx); return e }
const jouer = (e: Etat, moment: string) => {
  const a = listActions(h, e, ctx).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`pas proposé : ${moment} (${listActions(h, e, ctx).map((x) => (x.type === 'jouer' ? x.moment : x.type)).join(', ')})`)
  return jusqua(begin(h, e, ctx, a))
}
const aller = (e: Etat, vers: string) => jusqua(begin(h, e, ctx, { type: 'aller', vers }))
const dormir = (e: Etat) => play(h, e, ctx, { type: 'dormir' })

function auPont(): Etat {
  let e = start(h, newGame(h, 'owl', 7), ctx)
  for (const a of search(h, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 2 })!) e = play(h, e, ctx, a)
  if (e.lieu !== 'village.place') e = play(h, e, ctx, { type: 'aller', vers: 'village.place' })
  return aller(e, 'riviere.rive-ouest')
}
function fagot(e: Etat, bois: string): Etat {
  e = jouer(e, 'poser-un-fagot')
  e = step(h, e, ctx, bois)
  if (e.enCours?.moment === 'poser-un-fagot') e = leave(h, e, ctx)
  return jusqua(e)
}
function passerelle(e: Etat): Etat {
  e = aller(e, 'riviere.hutte')
  e = jouer(e, 'chez-firmin')
  e = fagot(e, 'sureau')
  expect(e.faits['barrage.crans'] ?? 0).toBe(0)
  e = fagot(e, 'bouleau')
  for (let i = 0; i < 3; i++) e = fagot(e, 'saule')
  return jusqua(e)
}
function reconcilier(e: Etat): Etat {
  // Le lendemain : la roue lente, la farine qui manque, le vieux plan d'Augustin, puis la passe.
  e = dormir(e)
  e = play(h, e, ctx, { type: 'aller', vers: 'riviere.rive-ouest' })
  e = play(h, e, ctx, { type: 'aller', vers: 'village.place' })
  e = aller(e, 'village.boulangerie')
  expect(e.joues['la-farine-manque']).toBe(1)
  e = play(h, e, ctx, { type: 'aller', vers: 'village.place' })
  e = aller(e, 'riviere.rive-ouest')
  expect(e.joues['le-moulin-ralentit']).toBe(1)
  e = jouer(e, 'augustin-montre-son-plan')
  expect(e.sait).toContain('passe-a-eau')
  e = aller(e, 'riviere.hutte')
  e = jouer(e, 'reconcilier')
  e = jusqua(step(h, e, ctx, 'montrer'))
  e = step(h, e, ctx, 'un-mur')
  expect(e.faits['voisins.reconcilies']).toBeFalsy()
  return jusqua(step(h, e, ctx, 'une-passe'))
}

describe('le pont du moulin, solution B, pas à pas', () => {
  it('B seul : les trois saules montent le barrage, la passerelle apparaît, on traverse', () => {
    let e = passerelle(auPont())
    expect(e.faits.passerelle).toBe(true)
    expect(e.faits.barrage).toBe('ferme')
    e = play(h, e, ctx, { type: 'aller', vers: 'riviere.rive-ouest' })
    e = play(h, e, ctx, { type: 'aller', vers: 'riviere.rive-est' })
    expect(e.journal.some((j) => j.evenements.some((v) => v.id === 'riviere.traversee'))).toBe(true)
  })

  it('B puis réconciliation : la passe, deux nuits, le pont reconstruit ensemble', () => {
    let e = reconcilier(passerelle(auPont()))
    expect(e.faits.barrage).toBe('avec-passe')
    expect(e.faits['voisins.reconcilies']).toBe(true)
    e = dormir(dormir(e))
    e = aller(e, 'riviere.rive-ouest')
    expect(e.joues['pont-reconstruit-ensemble']).toBe(1)
    expect(e.faits['pont.etat']).toBe('repare')
    expect(e.faits['pont.solidite']).toBe('forte')
  })

  it('A puis B : le pont réparé, puis la passerelle ; la réconciliation sans reconstruire', () => {
    let e = auPont()
    e = jouer(e, 'lire-la-notice')
    for (const nom of ['leo', 'lola', 'lili', 'lino', 'lulu']) {
      if (!e.enCours) e = jouer(e, 'prendre-une-planche')
      e = jusqua(step(h, e, ctx, 'prise'))
      e = jouer(e, 'poser-une-planche')
      e = jusqua(step(h, e, ctx, issueInOrder(h, e, waiting(h, e, ctx)!.pas as Geste, nom)))
    }
    expect(e.faits['pont.etat']).toBe('repare')
    e = reconcilier(passerelle(e))
    expect(e.faits['voisins.reconcilies']).toBe(true)
    e = dormir(dormir(e))
    e = aller(e, 'riviere.rive-ouest')
    expect(e.joues['pont-reconstruit-ensemble']).toBeUndefined()
  })
})
