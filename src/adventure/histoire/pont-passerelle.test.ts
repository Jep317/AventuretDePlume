import { describe, expect, it } from 'vitest'
import { begin, leave, listActions, play, start, step, waiting } from '../noyau/actions'
import { newGame } from '../noyau/etat'
import { issueAt, issueInOrder, type Geste } from '../noyau/gestes'
import { search } from '../noyau/explorer'
import { upToTranche } from '../noyau/tranche'
import type { Contexte, Etat } from '../noyau/types'
import { CHANTIER_A_TROIS } from './chantier'
import { AVENTURE } from './index'
import { PONT_TROIS_VOIES } from './pont'
import { viewValue } from '../noyau/etat'

/** Les trois voies exclusives du pont (21/12), jouées comme à l'écran : l'écran dit quel fagot est apporté, quelle
 *  place ou quelle étiquette est visée ; le moteur juge. */
const h = upToTranche(AVENTURE, 2)
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const jusqua = (e: Etat, arret?: string) => { while (waiting(h, e, ctx) && !['geste', 'choix'].includes(waiting(h, e, ctx)!.pas.t) && waiting(h, e, ctx)!.moment.id !== arret) e = step(h, e, ctx); return e }
const jouer = (e: Etat, moment: string) => {
  const a = listActions(h, e, ctx).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`pas proposé : ${moment} (${listActions(h, e, ctx).map((x) => (x.type === 'jouer' ? x.moment : x.type)).join(', ')})`)
  return jusqua(begin(h, e, ctx, a))
}
const aller = (e: Etat, vers: string) => jusqua(begin(h, e, ctx, { type: 'aller', vers }))
/** Le chantier à trois, tous les bons morceaux dans l'ordre. */
const construire = (e: Etat): Etat => {
  for (const p of CHANTIER_A_TROIS) {
    if (e.lieu !== p.lieu) e = aller(e, p.lieu)
    e = jouer(e, p.plan)
    for (const { bon } of p.etapes) e = jusqua(step(h, jouer(e, `chantier.${bon}`), ctx, bon))
  }
  return e
}

function auPont(): Etat {
  let e = start(h, newGame(h, 'owl', 7), ctx)
  for (const a of search(h, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 2 })!) e = play(h, e, ctx, a)
  if (e.lieu !== 'village.place') e = play(h, e, ctx, { type: 'aller', vers: 'village.place' })
  // Les deux appels, puis la dispute entendue de près : les voies s'ouvrent.
  return jouer(aller(e, 'riviere.rive-ouest'), 'la-dispute')
}
function fagot(e: Etat, bois: string): Etat {
  e = jouer(e, 'poser-un-fagot')
  e = step(h, e, ctx, bois)
  if (e.enCours?.moment === 'poser-un-fagot') e = leave(h, e, ctx)
  return jusqua(e)
}
/** Un geste « par objet » : l'écran dit seulement quelle case est visée ; le moteur juge (noyau/gestes.ts). */
function viser(e: Etat, moment: string, caseVisee: string): Etat {
  e = jouer(e, moment)
  e = step(h, e, ctx, issueAt(h, waiting(h, e, ctx)!.pas as Geste, caseVisee))
  if (e.enCours?.moment === moment && waiting(h, e, ctx)?.pas.t === 'geste') e = leave(h, e, ctx)
  return jusqua(e)
}
function passerelle(e: Etat): Etat {
  e = aller(e, 'riviere.hutte')
  e = jouer(e, 'chez-firmin')
  e = fagot(e, 'sureau')
  expect(e.faits['barrage.fagots'] ?? 0).toBe(0)
  e = fagot(e, 'bouleau')
  for (let i = 0; i < 3; i++) e = fagot(e, 'saule')
  expect(e.faits['riviere.voie']).toBe('firmin')
  // Le barrage d'après le plan : un élément à la fois ; une mauvaise place ne monte pas de cran.
  e = jouer(e, 'le-plan-du-barrage')
  e = viser(e, 'monter.poutre', 'devant')
  expect(e.faits['barrage.crans'] ?? 0).toBe(0)
  for (const [x, place] of Object.entries(PONT_TROIS_VOIES.PLACES_DU_BARRAGE)) e = viser(e, `monter.${x.slice(8)}`, place)
  return jusqua(e)
}
function reparer(e: Etat): Etat {
  e = jouer(e, 'lire-la-notice')
  for (const nom of ['leo', 'lola', 'lili', 'lino', 'lulu']) {
    if (!e.enCours) e = jouer(e, 'prendre-une-planche')
    e = jusqua(step(h, e, ctx, 'prise'))
    e = jouer(e, 'poser-une-planche')
    e = jusqua(step(h, e, ctx, issueInOrder(h, e, waiting(h, e, ctx)!.pas as Geste, nom)))
  }
  return e
}
function grenier(e: Etat, combien = 6): Etat {
  e = aller(e, 'riviere.grenier')
  e = jouer(e, 'au-grenier')
  e = viser(e, 'recoller.lin', 'ri')
  expect(e.faits['plan.morceaux'] ?? 0).toBe(0)
  for (const [m, debut] of Object.entries(PONT_TROIS_VOIES.MORCEAUX).slice(0, combien)) e = viser(e, `recoller.${m.slice(8)}`, debut)
  return e
}
const propose = (e: Etat, m: string) => listActions(h, e, ctx).some((a) => a.type === 'jouer' && a.moment === m)

describe('le pont du moulin : trois voies exclusives, pas à pas', () => {
  it('B : les fagots, le barrage d’après le plan, la passerelle ; on traverse ; le pont et la passe sont fermés', () => {
    let e = passerelle(auPont())
    expect([e.faits.passerelle, e.faits.barrage, e.faits['barrage.crans']]).toEqual([true, 'ferme', 4])
    e = aller(e, 'riviere.rive-ouest')
    expect(propose(e, 'lire-la-notice')).toBe(false)
    e = play(h, e, ctx, { type: 'aller', vers: 'riviere.rive-est' })
    expect(e.journal.some((j) => j.evenements.some((v) => v.id === 'riviere.traversee'))).toBe(true)
  })

  it('A : le pont réparé, le train ; Firmin ne propose plus rien', () => {
    let e = reparer(auPont())
    expect([e.faits['pont.etat'], e.faits['riviere.voie']]).toEqual(['repare', 'augustin'])
    expect(viewValue(h, e, ctx, 'train.roule')).toBe(true)
    e = aller(e, 'riviere.hutte')
    expect(propose(e, 'chez-firmin')).toBe(false)
  })

  it('grenier d’abord : le plan recollé ouvre la passe ; les poutres partagées, le pont piéton, la passe', () => {
    let e = grenier(auPont())
    expect(e.sait).toContain('passe-a-eau')
    e = aller(e, 'riviere.rive-ouest')
    e = jouer(e, 'proposer-la-passe')
    e = step(h, e, ctx, 'un-trou')
    expect(e.faits['riviere.voie']).toBe('aucune')
    e = jusqua(step(h, e, ctx, 'une-passe'))
    // D'accord, mais rien n'est construit : c'est l'enfant qui choisit les morceaux.
    expect([e.faits.barrage, e.faits['pont.etat'], propose(e, 'lire-la-notice')]).toEqual(['ouvert', 'emporte', false])
    const essai = jouer(aller(e, 'riviere.hutte'), 'chantier.plan-de-firmin')
    for (const faux of ['petite-poutre', 'petite-passe', 'grande-passe']) expect(step(h, jouer(essai, 'chantier.grosse-poutre'), ctx, faux).faits['chantier.crans'] ?? 0).toBe(0)
    e = construire(e)
    expect([e.faits['riviere.voie'], e.faits.barrage, e.faits['pont.etat'], e.faits['pont.solidite'], e.faits['voisins.reconcilies']]).toEqual(['partagee', 'avec-passe', 'repare', 'legere', true])
    expect([propose(e, 'lire-la-notice'), viewValue(h, e, ctx, 'train.roule')]).toEqual([false, false])
    e = play(h, e, ctx, { type: 'aller', vers: 'riviere.rive-est' })
    expect(e.journal.some((j) => j.evenements.some((v) => v.id === 'riviere.traversee'))).toBe(true)
  })

  it('grenier quitté en route : pas de passe, A et B restent ouverts', () => {
    let e = grenier(auPont(), 3)
    e = aller(e, 'riviere.rive-ouest')
    expect([propose(e, 'proposer-la-passe'), propose(e, 'lire-la-notice')]).toEqual([false, true])
    e = reparer(e)
    expect(e.faits['riviere.voie']).toBe('augustin')
  })

  it('pont d’abord : après A, le plan recollé ne donne plus que l’indice des passages', () => {
    let e = reparer(auPont())
    e = grenier(e)
    expect(e.sait).toContain('indice.passages-sous-le-moulin')
    expect(e.sait).not.toContain('passe-a-eau')
    e = aller(e, 'riviere.rive-ouest')
    expect(propose(e, 'proposer-la-passe')).toBe(false)
  })
})
