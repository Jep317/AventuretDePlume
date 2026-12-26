import { describe, expect, it } from 'vitest'
import { listActions, open, play, waiting } from '../noyau/actions'
import { repairGame } from '../noyau/etat'
import { search } from '../noyau/explorer'
import { finishMoment, playByStep } from '../noyau/robot'
import { upToTranche } from '../noyau/tranche'
import type { Contexte, Etat } from '../noyau/types'
import { sanitizeAdventure } from '../sauvegarde'
import { AVENTURE } from './index'

/**
 * Parties types : de vraies sauvegardes, gardées telles quelles dans
 * `parties-types/`. Elles jouent le rôle des parties que l'enfant a déjà
 * commencées. À chaque changement des fiches ou du moteur, elles doivent
 * toujours se relire, garder tout leur passé, et pouvoir finir le prologue.
 *
 * RÈGLE : on ne modifie jamais un fichier de partie type, on ne le régénère
 * jamais. Quand les fiches changent, on AJOUTE un fichier enregistré avec les
 * nouvelles fiches ; les anciens restent, comme les parties déjà commencées.
 * Si un test casse ici, c'est le code qu'il faut corriger (une migration qui
 * ajoute), pas la partie type.
 *
 * `essai-2026-12-20.json` : sept parties, une par compagnon, enregistrées avec
 * les fiches du 20 décembre 2026 (fermée pendant l'arrivée ; en plein tri après
 * une erreur ; en tournée ; après une nuit au milieu ; cinq lettres livrées le
 * soir ; prologue fini avec huit lettres ; prologue fini avec cinq lettres).
 */
const fichiers = import.meta.glob<string>('./parties-types/*.json', { query: '?raw', import: 'default', eager: true })
const h = upToTranche(AVENTURE, 1)
const fini = (e: Etat) => e.faits.prologue === 'fini'
const livrees = (e: Etat) => e.journal.flatMap((x) => x.evenements).filter((x) => x.id === 'lettre.livree').length

describe('parties types : les sauvegardes gardées', () => {
  it('le fichier du 20 décembre est là, avec ses sept parties', () => {
    const noms = Object.keys(fichiers)
    expect(noms).toContain('./parties-types/essai-2026-12-20.json')
    const brut = JSON.parse(fichiers['./parties-types/essai-2026-12-20.json'])
    expect(Object.keys(brut.parties)).toEqual(['owl', 'dragon', 'robot', 'dino', 'fox', 'robin', 'rabbit'])
    // Deux parties ont été fermées en plein moment.
    expect([brut.parties.owl.enCours.moment, brut.parties.dragon.enCours.moment]).toEqual(['arrivee', 'trier.l2'])
  })
})

for (const [nom, texte] of Object.entries(fichiers)) {
  const brut = JSON.parse(texte) as { parties: Record<string, Etat> }
  const relu = sanitizeAdventure(brut)

  describe(`parties types : ${nom.replace('./parties-types/', '')}`, () => {
    it('toutes les parties se relisent, aucune n’est mise de côté', () => {
      expect(relu.ecartees).toEqual([])
      expect(Object.keys(relu.parties)).toEqual(Object.keys(brut.parties))
    })

    for (const [compagnon, enregistree] of Object.entries(brut.parties)) {
      const ctx: Contexte = { compagnon, portes: [], outils: [] }
      const partie = relu.parties[compagnon]

      describe(`la partie de ${compagnon} (jour ${enregistree.jour}, ${enregistree.moment}, ${enregistree.lieu})`, () => {
        it('se relit sans rien perdre : journal, faits, sacoche, textes déjà montrés', () => {
          expect(partie.journal).toEqual(enregistree.journal)
          expect(partie).toMatchObject({ faits: enregistree.faits, sait: enregistree.sait, sacoche: enregistree.sacoche, joues: enregistree.joues, textes: enregistree.textes, melanges: enregistree.melanges })
          expect([partie.jour, partie.moment, partie.lieu]).toEqual([enregistree.jour, enregistree.moment, enregistree.lieu])
        })

        it('n’a besoin d’aucune réparation, avec le début livré comme avec toute l’histoire', () => {
          expect(repairGame(h, partie).corrections).toEqual([])
          const entiere = repairGame(AVENTURE, partie)
          expect(entiere.corrections).toEqual([])
          expect(entiere.etat.journal).toEqual(enregistree.journal)
        })

        it('reprend là où elle s’était arrêtée', () => {
          const e = open(h, repairGame(h, partie).etat, ctx)
          const w = waiting(h, e, ctx)
          if (enregistree.enCours) {
            expect([w?.moment.id, w?.rang, w?.aides]).toEqual([enregistree.enCours.moment, enregistree.enCours.pas, enregistree.enCours.aides])
          } else {
            expect(w).toBeNull()
            expect(listActions(h, e, ctx).length).toBeGreaterThan(0)
          }
        })

        it('va jusqu’à la fin du prologue, jouée pas à pas, sans perdre ce qui était fait', () => {
          const depart = finishMoment(h, open(h, repairGame(h, partie).etat, ctx), ctx)
          const chemin = search(h, ctx, { depuis: depart, but: fini, jourMax: depart.jour + 1 })
          expect(chemin).not.toBeNull()
          let pas = depart
          let trait = depart
          for (const a of chemin ?? []) {
            pas = playByStep(h, pas, ctx, a)
            trait = play(h, trait, ctx, a)
          }
          expect(fini(pas)).toBe(true)
          expect(pas).toEqual(trait)
          expect(livrees(pas)).toBeGreaterThanOrEqual(5)
          // Le passé est figé : le journal d'avant est toujours le début du journal.
          expect(pas.journal.slice(0, enregistree.journal.length)).toEqual(enregistree.journal)
          // Un texte déjà montré garde sa version.
          expect(pas.textes).toMatchObject(enregistree.textes)
        })
      })
    }
  })
}
