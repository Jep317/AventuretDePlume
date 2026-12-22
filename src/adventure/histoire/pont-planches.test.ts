import { describe, expect, it } from 'vitest'
import { begin, leave, listActions, play, step, waiting } from '../noyau/actions'
import { newGame } from '../noyau/etat'
import { issueInOrder, type Geste } from '../noyau/gestes'
import { search } from '../noyau/explorer'
import { upToTranche } from '../noyau/tranche'
import type { Contexte, Etat } from '../noyau/types'
import { start } from '../noyau/actions'
import { AVENTURE } from './index'
import { PAROLES_PONT } from './pont'
import { mayBeSpoken } from '../noyau/voix'

/** Le pont réparé avec Augustin, joué comme à l'écran (lot PF1) : l'écran dit seulement quelle planche est apportée. */
const h = upToTranche(AVENTURE, 2)
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }

function auPont(): Etat {
  let e = start(h, newGame(h, 'owl', 7), ctx)
  for (const a of search(h, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 2 })!) e = play(h, e, ctx, a)
  if (e.lieu !== 'village.place') e = play(h, e, ctx, { type: 'aller', vers: 'village.place' })
  e = begin(h, e, ctx, { type: 'aller', vers: 'riviere.rive-ouest' })
  expect(e.enCours?.moment).toBe('le-pont-emporte')
  while (waiting(h, e, ctx)) e = step(h, e, ctx)
  // Les voies ne s'ouvrent qu'après la dispute entendue de près.
  expect(listActions(h, e, ctx).some((a) => a.type === 'jouer' && a.moment === 'lire-la-notice')).toBe(false)
  e = jouer(e, 'la-dispute')
  while (waiting(h, e, ctx)) e = step(h, e, ctx)
  return e
}
const jouer = (e: Etat, moment: string) => begin(h, e, ctx, listActions(h, e, ctx).find((a) => a.type === 'jouer' && a.moment === moment)!)
function apporter(e: Etat, nom: string): { e: Etat; issue: string } {
  if (!e.enCours) e = jouer(e, 'poser-une-planche')
  const w = waiting(h, e, ctx)!
  const issue = issueInOrder(h, e, w.pas as Geste, nom)
  e = step(h, e, ctx, issue)
  while (waiting(h, e, ctx) && waiting(h, e, ctx)!.pas.t !== 'geste') e = step(h, e, ctx)
  return { e, issue }
}

describe('le pont du moulin, solution A, pas à pas', () => {
  it('la notice lue, cinq planches dans l’ordre réparent le pont ; une mauvaise planche ne change rien', () => {
    let e = auPont()
    e = jouer(e, 'lire-la-notice')
    while (waiting(h, e, ctx)) e = step(h, e, ctx)
    // Prendre une planche, apporter Lola en premier : l'aide, rien n'est posé.
    e = jouer(e, 'prendre-une-planche')
    e = step(h, e, ctx, 'prise')
    let r = apporter(e, 'lola')
    expect(r.issue).toBe('mauvaise')
    expect(r.e.faits['pont.planches']).toBe(0)
    e = r.e
    expect(e.mains).toContain('planche')
    if (e.enCours) e = leave(h, e, ctx)
    for (const nom of ['leo', 'lola', 'lili', 'lino', 'lulu']) {
      // Après une mauvaise planche, Plume en tient toujours une (pour le moteur, elles sont identiques) : l'écran en
      // fait reprendre une autre au râtelier sans rien demander au moteur.
      if (!e.mains.includes('planche')) { e = jouer(e, 'prendre-une-planche'); e = step(h, e, ctx, 'prise') }
      r = apporter(e, nom)
      expect(r.issue).toBe('bonne')
      e = r.e
      while (waiting(h, e, ctx)) e = step(h, e, ctx)
    }
    expect(e.faits['pont.etat']).toBe('repare')
    expect(e.faits['pont.solidite']).toBe('forte')
  })
  it('les répliques dites en passant peuvent être dites par la voix', () => {
    const toutes = [PAROLES_PONT.prendre.texte, ...PAROLES_PONT.toc, PAROLES_PONT.plusQueDeux, ...Object.values(PAROLES_PONT.enfants), ...PAROLES_PONT.repare.map((d) => d.texte)]
    for (const t of toutes) expect(mayBeSpoken(h, t)).toBe(true)
  })
})
