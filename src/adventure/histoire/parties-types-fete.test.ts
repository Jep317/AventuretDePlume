import { describe, expect, it } from 'vitest'
import { open, waiting } from '../noyau/actions'
import { repairGame } from '../noyau/etat'
import type { Contexte } from '../noyau/types'
import { sanitizeAdventure } from '../sauvegarde'
import { avancerLaFete } from './fete-partie'
import { AVENTURE as h } from './index'
import texte from './parties-types/fete/fete-2026-12-24.json?raw'

/**
 * Parties types de la fête (lot FM, 24/12), gardées telles quelles dans `parties-types/fete/`.
 * RÈGLE (comme parties-types.test.ts) : on ne modifie jamais ces fichiers, on n'en régénère aucun ; on en AJOUTE.
 *
 * `fete-2026-12-24.json` : owl fermée au deuxième carrefour, après une mauvaise planche ; dragon au sommet, l'étoile trouvée,
 * la lumière pas encore posée ; robot au lendemain de la fête. Les faits du mystère et de l'horloge y sont posés à la main :
 * leurs chapitres n'étaient pas encore écrits.
 */
const brut = JSON.parse(texte)
const relu = sanitizeAdventure(brut)

describe('parties types de la fête', () => {
  it('toutes se relisent, aucune n’est mise de côté', () => {
    expect(relu.ecartees).toEqual([])
    expect(Object.keys(relu.parties)).toEqual(['owl', 'dragon', 'robot'])
  })
  for (const compagnon of ['owl', 'dragon', 'robot']) {
    it(`${compagnon} : reprend où elle s’était arrêtée, sans rien perdre, et la fête se finit`, () => {
      const ctx: Contexte = { compagnon, portes: [], outils: [] }
      const avant = brut.parties[compagnon], { etat, corrections } = repairGame(h, relu.parties[compagnon])
      expect(corrections).toEqual([])
      expect(etat).toMatchObject({ faits: avant.faits, sait: avant.sait, sacoche: avant.sacoche, joues: avant.joues, textes: avant.textes, lieu: avant.lieu })
      const e = open(h, etat, ctx), w = waiting(h, e, ctx)
      expect(w && [w.moment.id, w.rang, w.aides]).toEqual(avant.enCours && [avant.enCours.moment, avant.enCours.pas, avant.enCours.aides])
      const fin = avancerLaFete(h, e, ctx, (x) => x.faits['fete.faite'] === true && !x.enCours)
      expect(fin.journal.slice(0, avant.journal.length)).toEqual(avant.journal)
      expect(fin.lieu).toBe('village.poste')
    })
  }
})
