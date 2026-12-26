import { describe, expect, it } from 'vitest'
import { begin, leave, listActions, step, waiting } from '../../../src/adventure/noyau/actions'
import type { Etat } from '../../../src/adventure/noyau/types'
import { CARREFOURS, composerFete } from '../../../src/adventure/histoire/fete'
import { ctx, H, type VoieNuit } from './nuit-partie'
import { partieDuSentier, SENTIER } from './sentier-partie'

/** Passe ce qui se dit et se montre sur le sentier ; rend les répliques. */
function filer(e: Etat): { e: Etat; dits: string[] } {
  const dits: string[] = []
  for (let w = waiting(H, e, ctx); w && e.lieu === SENTIER && w.pas.t !== 'geste' && w.pas.t !== 'choix'; w = waiting(H, e, ctx)) { if (w.pas.t === 'dit') dits.push(w.pas.cle!); e = step(H, e, ctx) }
  return { e, dits }
}
const jouer = (e: Etat, id: string) => begin(H, e, ctx, listActions(H, e, ctx).find((a) => a.type === 'jouer' && a.moment === id)!)

describe('la montée au sommet, comme la page la joue', () => {
  for (const voie of ['A', 'B', 'passe', 'aucune'] as VoieNuit[]) for (const chevrette of ['abri', 'echappee'] as const) it(`voie ${voie}, Chevrette ${chevrette}`, () => {
    let e = partieDuSentier({ voie, chevrette, devine: voie === 'A' })
    expect([e.lieu, e.faits['fete.etape']]).toEqual([SENTIER, 'montee'])
    expect(composerFete({ faits: e.faits }).decor.provisions).toBe({ A: 'charrette', passe: 'deux-familles', B: 'castors', aucune: 'castors' }[voie])
    const debut = filer(e)
    expect(debut.dits).toEqual([voie === 'A' ? 'FE21' : 'FE20', 'FE22'])
    e = step(H, filer(jouer(debut.e, 'qui-marche-devant')).e, ctx, 'gisele')
    e = filer(e).e
    CARREFOURS.forEach((c, n) => {
      // La page rend la main au moteur après une planche fausse : l'aide se demande entre deux essais.
      const faux = c.planches.find(([id]) => id !== c.bon)![0]
      const rate = step(H, filer(jouer(e, `carrefour.${c.id}`)).e, ctx, faux)
      e = leave(H, rate, ctx)
      expect(e.faits['montee.carrefour']).toBe(n)
      const aide = filer(jouer(e, `demander-de-l-aide.${c.id}`))
      expect(aide.dits).toEqual([`FE27.${c.id}.gisele`])
      e = step(H, filer(jouer(aide.e, `carrefour.${c.id}`)).e, ctx, c.bon)
      const suite = filer(e)
      expect(suite.dits).toEqual(n === 0 && chevrette === 'echappee' ? ['FE28'] : [])
      e = suite.e
    })
    expect([e.lieu, e.faits['fete.etape'], e.enCours?.moment]).toEqual(['montagne.sommet', 'sommet', 'au-sommet'])
  })
})
