// Le chapitre « Là-haut » joué (lot JLM, 22/12) : la partie que la page de la montée (montagne.html) fabrique pour
// commencer à la halte, le matin d'après la tempête. Même recette que les tests du moteur (montagne.test.ts) : la
// nuit de `nuit-partie.ts` selon la voie du pont, Gisèle ou le professeur prévenu par Margot (protégé) ou personne
// (abîmés), trois veilles ; au matin, la 2e lettre violette lue à la poste (la page JL0 la joue), puis le chemin du
// moteur jusqu'à la halte de la rive est (les lieux traversés ne sont pas montrés).
import { begin, listActions, step } from '../../../src/adventure/noyau/actions'
import type { Action, Etat } from '../../../src/adventure/noyau/types'
import { cheminVers, ctx, filer, H, jouerMoment, partieDeNuit, type VoieNuit } from './nuit-partie'

export interface Nuit {
  voie: VoieNuit
  /** Ce que la nuit a laissé là-haut : l'alpage (les bêtes à l'abri) et l'observatoire (les miroirs couverts). */
  alpage: 'protege' | 'abime'
  observatoire: 'protege' | 'abime'
  /** La pomme de Lucie est dans la sacoche (sinon, pas de moment avec Chevrette). */
  pomme: boolean
}

const faire = (e: Etat, moment: string, issue: string) => filer(step(H, filer(jouerMoment(e, moment)), ctx, issue))

/** La partie juste avant d'arriver à la halte, au matin d'après la tempête (les deux lettres de là-haut dans la
 *  sacoche), et le dernier pas du chemin (la page le joue : Plume arrive à la halte, la consigne du chapitre est dite). */
export function partieDeLaHaut(n: Nuit): { etat: Etat; arrivee: Action } {
  let e = filer(partieDeNuit(n.voie))
  // Nuit simplifiée (lot CR3) : Margot prévient Gisèle (l'alpage) OU le professeur (l'observatoire), après la 1re veille.
  const prevenu = n.alpage === 'protege' ? 'alpage' : n.observatoire === 'protege' ? 'observatoire' : null
  for (const [i, poste] of ['port', 'boulangerie', 'riviere'].entries()) {
    e = faire(faire(e, 'partir-en-veille', poste), `veille.${poste}`, 'fait')
    if (i === 0 && prevenu) e = faire(e, 'prevenir-la-haut', prevenu)
  }
  // Les deux protégés (une partie d'avant le 22/12, où des aides montaient ; les robots la jouent encore) : l'observatoire
  // est posé à la main, avec sa suite.
  if (n.alpage === 'protege' && n.observatoire === 'protege')
    e = { ...e, faits: { ...e.faits, 'tempete.bilan.observatoire': 'protege' }, sait: e.sait.map((x) => (x === 'eclats.guirlande' ? 'lumiere.rose' : x)) }
  e = faire(e, 'lire-la-lettre-violette', 'lue')
  const ch = cheminVers(e, 'riviere.rive-est')
  for (const a of ch.slice(0, -1)) e = filer(begin(H, e, ctx, a))
  // La pomme : posée ou retirée à la main (comme les voies B et la passe), pour jouer Chevrette ou pas.
  const sacoche = e.sacoche.filter((o) => o !== 'pomme')
  if (n.pomme) sacoche.push('pomme')
  return { etat: { ...e, sacoche }, arrivee: ch.at(-1)! }
}

/** Ce que le moteur propose (pour le robot et le journal). */
export const proposes = (e: Etat) => listActions(H, e, ctx).map((a) => (a.type === 'jouer' ? a.moment : a.type === 'aller' ? `→${a.vers}` : a.type))
