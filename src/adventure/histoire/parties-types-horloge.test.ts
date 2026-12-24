import { describe, expect, it } from 'vitest'
import { listActions, open, waiting } from '../noyau/actions'
import { repairGame } from '../noyau/etat'
import type { Etat } from '../noyau/types'
import { sanitizeAdventure } from '../sauvegarde'
import { contexte, suivreLesButs } from './horloge-joueur'
import { AVENTURE as h } from './index'

/**
 * Parties types du chapitre « L'horloge détraquée » (lot HM, 24/12), gardées telles quelles dans `parties-types/horloge/`.
 * RÈGLE (comme parties-types.test.ts) : on ne modifie jamais ces fichiers, on n'en régénère aucun ; on en AJOUTE.
 *
 * `avant-l-horloge-2026-12-24.json` : enregistrées avec les fiches d'AVANT ce chapitre, à la poste, la journée « Là-haut »
 * finie : owl (voie A, le soir), robot et dino (voie B), fox (la passe), dragon (par les grottes), le matin d'après.
 * `horloge-2026-12-24.json` : enregistrées avec les fiches du chapitre : owl fermée devant le cadran, après une heure
 * fausse ; dino, la roue en bois posée, porte encore ouverte ; robot, horloge remontée le matin par Boulon, pas encore à
 * l'heure ; fox, la roue commandée, avant le train ; dragon, le chapitre fini avec la roue en bois.
 */
const fichiers = import.meta.glob<string>('./parties-types/horloge/*.json', { query: '?raw', import: 'default', eager: true })

for (const [nom, texte] of Object.entries(fichiers)) {
  const brut = JSON.parse(texte) as { parties: Record<string, Etat> }
  const relu = sanitizeAdventure(brut)

  describe(`parties types du chapitre de l’horloge : ${nom.replace('./parties-types/horloge/', '')}`, () => {
    it('toutes les parties se relisent, aucune n’est mise de côté', () => {
      expect(relu.ecartees).toEqual([])
      expect(Object.keys(relu.parties)).toEqual(Object.keys(brut.parties))
    })

    for (const [compagnon, enregistree] of Object.entries(brut.parties)) {
      const ctx = contexte(compagnon)
      const partie = relu.parties[compagnon]

      describe(`la partie de ${compagnon} (jour ${enregistree.jour}, ${enregistree.moment}, ${enregistree.lieu})`, () => {
        it('se relit sans rien perdre, sans aucune réparation', () => {
          expect(partie.journal).toEqual(enregistree.journal)
          expect(partie).toMatchObject({ faits: enregistree.faits, sait: enregistree.sait, sacoche: enregistree.sacoche, joues: enregistree.joues, textes: enregistree.textes })
          expect(repairGame(h, partie).corrections).toEqual([])
        })

        it('reprend là où elle s’était arrêtée', () => {
          const e = open(h, repairGame(h, partie).etat, ctx)
          const w = waiting(h, e, ctx)
          if (enregistree.enCours) expect([w?.moment.id, w?.rang, w?.aides]).toEqual([enregistree.enCours.moment, enregistree.enCours.pas, enregistree.enCours.aides])
          // Enregistrée avant le chapitre du mystère, la journée là-haut finie : au matin, l'enquête commence (lot EM).
          else if (enregistree.joues['bruit-sous-le-plancher'] && !enregistree.joues['trois-pistes'] && enregistree.lieu === 'village.poste') expect(w?.moment.id).toBe('trois-pistes')
          else {
            expect(w).toBeNull()
            expect(listActions(h, e, ctx).length).toBeGreaterThan(0)
          }
        })

        it('finit le chapitre en suivant les buts, sans perdre ce qui était fait', () => {
          const e = suivreLesButs(open(h, repairGame(h, partie).etat, ctx), ctx, 'commande')
          expect(e.faits['fete.heure']).toBe(true)
          expect(e.journal.slice(0, enregistree.journal.length)).toEqual(enregistree.journal)
          expect(e.textes).toMatchObject(enregistree.textes)
          const roue = enregistree.faits['horloge.roue']
          if (roue && roue !== 'aucune') expect(e.faits['horloge.roue']).toBe(roue)
        })
      })
    }
  })
}
