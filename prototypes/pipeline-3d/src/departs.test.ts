import { describe, expect, it } from 'vitest'
import { listActions } from '../../../src/adventure/noyau/actions'
import { upToTranche } from '../../../src/adventure/noyau/tranche'
import { DEPARTS } from './departs'
import { ctx, H } from './nuit-partie'

/** Ce que l'enfant est venu jouer : le moteur le propose dès le départ. */
const PREMIER: Record<string, string> = {
  casier: 'trier.l1', 'lettres-envolees': 'lettre-sous-le-banc', 'lettres-a-rendre': 'livrer.l1', notice: 'prendre-une-planche', fagots: 'poser-un-fagot',
  barrage: 'monter.poutre', grenier: 'recoller.lin', radeau: 'poser-un-tronc', passe: 'proposer-la-passe', 'chantier-a-trois': 'chantier.plan-de-firmin', 'deux-mots': 'les-deux-mots', barometre: 'le-barometre',
  'plan-de-la-nuit': 'placer.capitaine', 'deuxieme-lettre': 'lire-la-lettre-violette', foret: 'poeme-bleu', balancoire: 'monter-a-l-alpage', alpage: 'livrer.gisele', observatoire: 'par-la-crete.observatoire',
  luge: 'au-telescope', 'poeme-de-pepin': 'poser-le-poeme', indices: 'au-tableau.encre-violette',
}
describe('jouer un seul défi (jouer.html#depart=…)', () => {
  it('chaque départ dit ici ce qu’il fait jouer', () => expect(Object.keys(PREMIER).sort()).toEqual(Object.keys(DEPARTS).sort()))
  for (const [id, d] of Object.entries(DEPARTS)) it(id, () => {
    const e = d.etat(), h = /^(tri|tournee)/.test(d.page) ? upToTranche(H, 1) : /^(pont|rive)/.test(d.page) ? upToTranche(H, 3) : H
    expect(e.enCours).toBeFalsy()                 // un point de reprise : le moteur au repos
    expect(d.fini?.(e) ?? false).toBe(false)
    expect(listActions(h, e, ctx).flatMap((a) => (a.type === 'jouer' ? [a.moment] : []))).toContain(PREMIER[id])
  })
})
