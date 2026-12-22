import { describe, expect, it } from 'vitest'
import { begin, listActions, open, play, waiting } from '../noyau/actions'
import { repairGame } from '../noyau/etat'
import { finishMoment } from '../noyau/robot'
import type { Contexte, Etat } from '../noyau/types'
import { sanitizeAdventure } from '../sauvegarde'
import { AVENTURE as h } from './index'

/**
 * Parties types du chapitre « Là-haut » (lot MM, 22/12), gardées telles quelles dans `parties-types/la-haut/`.
 * RÈGLE (comme parties-types.test.ts) : on ne modifie jamais ces fichiers, on n'en régénère aucun ; on en AJOUTE.
 *
 * `avant-la-haut-2026-12-22.json` : enregistrées avec les fiches d'AVANT ce chapitre (commit 3a3bf2a) : owl et dragon au
 * matin d'après la tempête (voie A, montagne protégée ; par les grottes, montagne abîmée), robot sur la rive est l'après-midi
 * avant la tempête (poteau lu). Elles doivent entrer dans le nouveau chapitre sans rien perdre.
 * `la-haut-2026-12-22.json` : enregistrées avec les fiches du chapitre : owl fermée en plein réveil d'Anatole après une
 * heure mal mise ; dragon à l'alpage, Chevrette échappée, la lettre de Gisèle livrée ; robot la journée finie, à la poste.
 */
const fichiers = import.meta.glob<string>('./parties-types/la-haut/*.json', { query: '?raw', import: 'default', eager: true })

/** Finit la journée là-haut depuis n'importe où, comme un enfant guidé (la bonne réponse à chaque geste). */
function finirLaJournee(depart: Etat, ctx: Contexte): Etat {
  const fin = (e: Etat) => finishMoment(h, e, ctx)
  const jouer = (e: Etat, m: string) => {
    const a = listActions(h, e, ctx).find((x) => x.type === 'jouer' && x.moment === m)
    if (!a) throw new Error(`pas proposé : ${m} à ${e.lieu} (${e.moment})`)
    return fin(begin(h, e, ctx, a))
  }
  const aller = (e: Etat, ...vers: string[]) => { for (const v of vers) if (e.lieu !== v) e = fin(begin(h, e, ctx, { type: 'aller', vers: v })); return e }
  const soir = (e: Etat) => { while (e.moment !== 'soir') e = fin(play(h, e, ctx, { type: 'attendre', jusqua: e.moment === 'matin' ? 'apres-midi' : 'soir' })); return e }
  const finiLaHaut = (e: Etat) => !!e.joues['retour-de-la-montagne']
  let e = fin(depart)
  // Avant la tempête : le baromètre le soir, puis trois veilles au port, sans placer personne ; le matin arrive.
  if (!e.faits['tempete.passee']) {
    if (!e.faits['tempete.commencee']) e = jouer(soir(aller(e, 'riviere.rive-est')), 'le-barometre')
    while (!e.faits['tempete.passee']) e = jouer(jouer(e, 'partir-en-veille'), 'veille.port')
  }
  if (!e.joues['lire-la-lettre-violette']) e = jouer(aller(e, 'village.poste'), 'lire-la-lettre-violette')
  if (finiLaHaut(e)) return e
  // Jusqu'à la halte, par le chemin de la partie.
  if (['village.poste', 'village.place', 'riviere.rive-ouest'].includes(e.lieu)) {
    e = aller(e, 'village.place', 'riviere.rive-ouest')
    e = e.faits['pont.etat'] === 'repare' ? aller(e, 'riviere.rive-est') : aller(e, 'grottes.entree', 'grottes.galerie', 'foret.lisiere', 'riviere.rive-est')
  }
  if (!e.joues['mot-de-gisele']) {
    e = e.lieu === 'riviere.rive-est' ? aller(e, 'foret.lisiere', 'foret.murmures', 'montagne.alpage') : aller(e, 'montagne.alpage')
    if (e.sacoche.includes('lettre.gisele')) e = jouer(e, 'livrer.gisele')
    e = jouer(e, 'mot-de-gisele')
  }
  if (!finiLaHaut(e)) {
    e = soir(aller(e, 'montagne.observatoire'))
    if (!e.joues['reveiller-anatole']) e = jouer(e, 'reveiller-anatole')
    if (!e.joues['livrer.anatole']) e = jouer(e, 'livrer.anatole')
    e = jouer(e, 'au-telescope')
  }
  // Le retour attend la pomme de Lucie (Jérémie, 22/12) : Plume le dit, l'enfant retourne la poser.
  if (!finiLaHaut(e) && e.sacoche.includes('pomme')) e = jouer(aller(e, 'montagne.alpage'), 'la-pomme-de-chevrette')
  return e
}

for (const [nom, texte] of Object.entries(fichiers)) {
  const brut = JSON.parse(texte) as { parties: Record<string, Etat> }
  const relu = sanitizeAdventure(brut)

  describe(`parties types du chapitre « Là-haut » : ${nom.replace('./parties-types/la-haut/', '')}`, () => {
    it('toutes les parties se relisent, aucune n’est mise de côté', () => {
      expect(relu.ecartees).toEqual([])
      expect(Object.keys(relu.parties)).toEqual(Object.keys(brut.parties))
    })

    for (const [compagnon, enregistree] of Object.entries(brut.parties)) {
      const ctx: Contexte = { compagnon, portes: [], outils: [] }
      const partie = relu.parties[compagnon]

      describe(`la partie de ${compagnon} (jour ${enregistree.jour}, ${enregistree.moment}, ${enregistree.lieu})`, () => {
        it('se relit sans rien perdre, sans aucune réparation', () => {
          expect(partie.journal).toEqual(enregistree.journal)
          expect(partie).toMatchObject({ faits: enregistree.faits, sait: enregistree.sait, sacoche: enregistree.sacoche, joues: enregistree.joues, textes: enregistree.textes })
          expect(repairGame(h, partie).corrections).toEqual([])
        })

        it('reprend là où elle s’était arrêtée', () => {
          const e = open(h, repairGame(h, partie).etat, ctx)
          if (enregistree.enCours) {
            const w = waiting(h, e, ctx)
            expect([w?.moment.id, w?.rang, w?.aides]).toEqual([enregistree.enCours.moment, enregistree.enCours.pas, enregistree.enCours.aides])
          } else if (enregistree.faits['tempete.passee'] && !enregistree.joues['deuxieme-lettre-violette']) {
            // Enregistrée avant ce chapitre, au matin d'après la tempête : à la reprise, la 2e lettre violette commence.
            expect(waiting(h, e, ctx)?.moment.id).toBe('deuxieme-lettre-violette')
          } else {
            expect(waiting(h, e, ctx)).toBeNull()
            expect(listActions(h, e, ctx).length).toBeGreaterThan(0)
          }
        })

        it('finit la journée là-haut, sans perdre ce qui était fait', () => {
          const e = finirLaJournee(open(h, repairGame(h, partie).etat, ctx), ctx)
          expect(e.joues['retour-de-la-montagne']).toBe(1)
          expect(e.sacoche).not.toContain('lettre.gisele')
          expect(e.sacoche).not.toContain('lettre.anatole')
          expect(e.journal.slice(0, enregistree.journal.length)).toEqual(enregistree.journal)
          expect(e.textes).toMatchObject(enregistree.textes)
          // Le passé de la nuit est figé : les bilans ne changent pas.
          for (const [f, v] of Object.entries(enregistree.faits)) if (f.startsWith('tempete.bilan.') && v !== 'aucun') expect(e.faits[f]).toBe(v)
        }, 120000)
      })
    }
  })
}
