import type { Histoire } from '../noyau/types'
import { CARACTERES } from './caracteres'
import { CAPACITES, CONNAISSANCES, ELEMENTS, FAITS, LIEUX, MELANGES, OBJETS, PERSONNAGES, RECOMPENSES, TEMPS, VUES } from './monde'
import { DEFIS_PONT, MOMENTS_PONT } from './pont'
import { DEFIS_PROLOGUE, MOMENTS_PROLOGUE } from './prologue'
import { DEFIS_RIVE_EST, MOMENTS_RIVE_EST } from './rive-est'
import { CONNAISSANCES_TEMPETE, DEFIS_TEMPETE, ELEMENTS_TEMPETE, FAITS_TEMPETE, MOMENTS_TEMPETE, PERSONNAGES_TEMPETE, VUES_TEMPETE } from './tempete'

/** Les fiches du début de l'aventure : prologue, pont du moulin, rive est et nuit de tempête. */
export const AVENTURE: Histoire = {
  id: 'plume-et-la-grande-lanterne',
  depart: { lieu: 'port.quai', jour: 1, moment: 'matin' },
  temps: TEMPS,
  portage: { max: 1, avec: { capacite: 'porter-lourd', max: 2 } },
  faits: [...FAITS, ...FAITS_TEMPETE],
  vues: [...VUES, ...VUES_TEMPETE],
  lieux: LIEUX,
  elements: [...ELEMENTS, ...ELEMENTS_TEMPETE],
  personnages: [...PERSONNAGES, ...PERSONNAGES_TEMPETE],
  objets: OBJETS,
  connaissances: [...CONNAISSANCES, ...CONNAISSANCES_TEMPETE],
  capacites: CAPACITES,
  recompenses: RECOMPENSES,
  melanges: MELANGES,
  moments: [...MOMENTS_PROLOGUE, ...MOMENTS_PONT, ...MOMENTS_RIVE_EST, ...MOMENTS_TEMPETE],
  defis: [...DEFIS_PROLOGUE, ...DEFIS_PONT, ...DEFIS_RIVE_EST, ...DEFIS_TEMPETE],
  caracteres: CARACTERES,
  garanties: [
    { type: 'seul-auteur', evenement: 'riviere.traversee', moment: 'riviere-traversee', libelle: 'seule l’arrivée sur la rive est résout la rivière' },
    { type: 'ouvre', moment: 'pont-repare', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'le pont réparé ouvre la rive est' },
    { type: 'ouvre', moment: 'passerelle-des-castors', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'la passerelle ouvre la rive est' },
    { type: 'ouvre', moment: 'pousser-le-radeau', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'le radeau ouvre la rive est' },
    { type: 'ouvre', moment: 'la-galerie', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'la corde-guide ouvre la rive est' },
    { type: 'ouvre', moment: 'larguer-l-amarre', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'la navette ouvre la rive est' },
    { type: 'ouvre', moment: 'a-la-halte', alors: { possede: 'lettre.anatole' }, libelle: 'la halte donne les lettres de la rive est' },
    { type: 'seul-auteur', evenement: 'halte.atteinte', moment: 'a-la-halte', libelle: 'seule l’arrivée à la halte la marque' },
    { type: 'seul-auteur', evenement: 'tempete.passee', moment: 'le-matin-d-apres', libelle: 'seul le matin d’après fait passer la tempête' },
    { type: 'ouvre', moment: 'proposer-la-passe', alors: { fait: 'voisins.reconcilies' }, libelle: 'la passe réconcilie les voisins' },
    { type: 'ouvre', moment: 'proposer-la-passe', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'le pont partagé ouvre la rive est' },
  ],
}
