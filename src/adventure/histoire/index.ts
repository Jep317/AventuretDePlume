import type { Histoire } from '../noyau/types'
import { CAPACITES, CONNAISSANCES, ELEMENTS, FAITS, LIEUX, MELANGES, OBJETS, PERSONNAGES, RECOMPENSES, TEMPS, VUES } from './monde'
import { DEFIS_PONT, MOMENTS_PONT } from './pont'
import { DEFIS_PROLOGUE, MOMENTS_PROLOGUE } from './prologue'
import { DEFIS_RIVE_EST, MOMENTS_RIVE_EST } from './rive-est'

/** Les fiches du début de l'aventure : prologue, pont du moulin et rive est. */
export const AVENTURE: Histoire = {
  id: 'plume-et-la-grande-lanterne',
  depart: { lieu: 'port.quai', jour: 1, moment: 'matin' },
  temps: TEMPS,
  portage: { max: 1, avec: { capacite: 'porter-lourd', max: 2 } },
  faits: FAITS,
  vues: VUES,
  lieux: LIEUX,
  elements: ELEMENTS,
  personnages: PERSONNAGES,
  objets: OBJETS,
  connaissances: CONNAISSANCES,
  capacites: CAPACITES,
  recompenses: RECOMPENSES,
  melanges: MELANGES,
  moments: [...MOMENTS_PROLOGUE, ...MOMENTS_PONT, ...MOMENTS_RIVE_EST],
  defis: [...DEFIS_PROLOGUE, ...DEFIS_PONT, ...DEFIS_RIVE_EST],
  garanties: [
    { type: 'seul-auteur', evenement: 'riviere.traversee', moment: 'riviere-traversee', libelle: 'seule l’arrivée sur la rive est résout la rivière' },
    { type: 'ouvre', moment: 'pont-repare', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'le pont réparé ouvre la rive est' },
    { type: 'ouvre', moment: 'passerelle-des-castors', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'la passerelle ouvre la rive est' },
    { type: 'ouvre', moment: 'pousser-le-radeau', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'le radeau ouvre la rive est' },
    { type: 'ouvre', moment: 'la-galerie', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'la corde-guide ouvre la rive est' },
    { type: 'ouvre', moment: 'larguer-l-amarre', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'la navette ouvre la rive est' },
    { type: 'ouvre', moment: 'a-la-halte', alors: { possede: 'lettre.anatole' }, libelle: 'la halte donne les lettres de la rive est' },
    { type: 'seul-auteur', evenement: 'halte.atteinte', moment: 'a-la-halte', libelle: 'seule l’arrivée à la halte la marque' },
    { type: 'ouvre', moment: 'proposer-la-passe', alors: { fait: 'voisins.reconcilies' }, libelle: 'la passe réconcilie les voisins' },
    { type: 'ouvre', moment: 'proposer-la-passe', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'le pont partagé ouvre la rive est' },
  ],
}
