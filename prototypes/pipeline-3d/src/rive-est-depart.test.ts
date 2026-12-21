import { describe, expect, it } from 'vitest'
import { begin, step, waiting } from '../../../src/adventure/noyau/actions'
import { upToTranche } from '../../../src/adventure/noyau/tranche'
import { AVENTURE } from '../../../src/adventure/histoire'
import { ARRIVEES, depart } from './rive-est-depart'

/** La rive est jouable (lot JR) : chacune des cinq arrivées, jouée par le moteur, mène à la halte. */
const H = upToTranche(AVENTURE, 3)
const c = { compagnon: 'owl', portes: [], outils: [] }
describe('la rive est jouable : les cinq arrivées', () => {
  for (const a of ARRIVEES) it(`par ${a} : le dernier pas mène à la halte`, () => {
    const d = depart(H, c, a)
    let e = 'aller' in d.dernier ? begin(H, d.etat, c, { type: 'aller', vers: d.dernier.aller }) : step(H, d.etat, c, d.dernier.issue)
    const lieux = [d.etat.lieu, e.lieu]
    while (waiting(H, e, c) && !['geste', 'choix'].includes(waiting(H, e, c)!.pas.t)) { e = step(H, e, c); if (lieux.at(-1) !== e.lieu) lieux.push(e.lieu) }
    expect(lieux[0]).toBe(d.depuis)
    expect(e.lieu).toBe('riviere.rive-est')
    expect(e.sacoche).toEqual(expect.arrayContaining(['lettre.gisele', 'lettre.anatole']))
    expect(e.joues['a-la-halte']).toBe(1)
  }, 60000)
})
