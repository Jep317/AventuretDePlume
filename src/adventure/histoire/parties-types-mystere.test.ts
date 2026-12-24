import { describe, expect, it } from 'vitest'
import { listActions, open, waiting } from '../noyau/actions'
import { repairGame } from '../noyau/etat'
import type { Contexte, Etat } from '../noyau/types'
import { sanitizeAdventure } from '../sauvegarde'
import { AVENTURE as h } from './index'

/**
 * Parties types du chapitre « Qui écrit en violet ? » (lot EM, 24/12), gardées telles quelles dans `parties-types/mystere/`.
 * RÈGLE (comme parties-types.test.ts) : on ne modifie jamais ces fichiers, on n'en régénère aucun ; on en AJOUTE.
 *
 * `avant-le-mystere-2026-12-24.json` : enregistrées avec les fiches d'AVANT ce chapitre (commit ad1372c4) : owl (pont) et
 * dragon (grottes) le lendemain de « Là-haut », robot (grottes) le soir même, ses indices pas encore au tableau.
 * `le-mystere-2026-12-24.json` : enregistrées avec les fiches du chapitre : owl fermée en pleine comparaison, après une
 * aide ; dragon après le guet, un premier indice posé sous Bérénice, l'enquête laissée ; robot le mystère résolu, le poème
 * signé de Pépin dans la sacoche.
 */
const fichiers = import.meta.glob<string>('./parties-types/mystere/*.json', { query: '?raw', import: 'default', eager: true })

it('les deux fichiers sont là', () => { expect(Object.keys(fichiers)).toHaveLength(2) })

for (const [nom, texte] of Object.entries(fichiers)) {
  const brut = JSON.parse(texte) as { parties: Record<string, Etat> }
  const relu = sanitizeAdventure(brut)
  describe(nom.replace('./parties-types/mystere/', ''), () => {
    it('toutes les parties se relisent, aucune n’est mise de côté', () => {
      expect([relu.ecartees, Object.keys(relu.parties)]).toEqual([[], Object.keys(brut.parties)])
    })
    for (const [compagnon, enregistree] of Object.entries(brut.parties)) it(`${compagnon} (jour ${enregistree.jour}, ${enregistree.lieu}) : rien de perdu, et la partie reprend`, () => {
      const ctx: Contexte = { compagnon, portes: [], outils: [] }
      const { etat, corrections } = repairGame(h, relu.parties[compagnon])
      expect(corrections).toEqual([])
      expect(etat).toMatchObject({ faits: enregistree.faits, sait: enregistree.sait, sacoche: enregistree.sacoche, joues: enregistree.joues, textes: enregistree.textes, journal: enregistree.journal })
      const e = open(h, etat, ctx), w = waiting(h, e, ctx)
      if (enregistree.enCours) expect([w?.moment.id, w?.rang, w?.aides]).toEqual([enregistree.enCours.moment, enregistree.enCours.pas, enregistree.enCours.aides])
      // Enregistrée avant ce chapitre, la journée là-haut finie : à la reprise, l'enquête commence.
      else if (enregistree.joues['bruit-sous-le-plancher'] && !enregistree.joues['trois-pistes']) expect(w?.moment.id).toBe('trois-pistes')
      else { expect(w).toBeNull(); expect(listActions(h, e, ctx).length).toBeGreaterThan(0) }
    })
  })
}
