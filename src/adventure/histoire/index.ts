import type { Histoire, Lieu } from '../noyau/types'
import { CARACTERES } from './caracteres'
import { CAPACITES_HORLOGE, DEFIS_HORLOGE, ELEMENTS_HORLOGE, FAITS_HORLOGE, GARANTIES_HORLOGE, LIEUX_HORLOGE, MOMENTS_HORLOGE, OBJETS_HORLOGE, REPERES_HORLOGE, SORTIES_HORLOGE, VUES_HORLOGE } from './horloge'
import { CAPACITES, CONNAISSANCES, ELEMENTS, FAITS, LIEUX, MELANGES, OBJETS, PERSONNAGES, RECOMPENSES, TEMPS, VUES } from './monde'
import { CONNAISSANCES_MONTAGNE, DEFIS_MONTAGNE, ELEMENTS_MONTAGNE, FAITS_MONTAGNE, LIEUX_MONTAGNE, MOMENTS_MONTAGNE, OBJETS_MONTAGNE, PERSONNAGES_MONTAGNE, SORTIES_MONTAGNE, VUES_MONTAGNE } from './montagne'
import { CONNAISSANCES_MYSTERE, DEFIS_MYSTERE, ELEMENTS_MYSTERE, FAITS_MYSTERE, LIEUX_MYSTERE, MOMENTS_MYSTERE, OBJETS_MYSTERE, SORTIES_MYSTERE } from './mystere'
import { DEFIS_CHANTIER, FAITS_CHANTIER, MOMENTS_CHANTIER } from './chantier'
import { CONNAISSANCES_FETE, DEFIS_FETE, ELEMENTS_FETE, FAITS_ATTENDUS, FAITS_FETE, LIEUX_FETE, MOMENTS_FETE, OBJETS_FETE, RECOMPENSES_FETE, SORTIES_FETE, VUES_FETE } from './fete'
import { DEFIS_PONT, MOMENTS_PONT } from './pont'
import { DEFIS_PROLOGUE, MOMENTS_PROLOGUE } from './prologue'
import { DEFIS_RIVE_EST, MOMENTS_RIVE_EST } from './rive-est'
import { CONNAISSANCES_TEMPETE, DEFIS_TEMPETE, ELEMENTS_TEMPETE, FAITS_TEMPETE, MOMENTS_TEMPETE, PERSONNAGES_TEMPETE, VUES_TEMPETE } from './tempete'

const faits = [...FAITS, ...FAITS_CHANTIER, ...FAITS_TEMPETE, ...FAITS_MONTAGNE, ...FAITS_MYSTERE, ...FAITS_HORLOGE, ...FAITS_FETE]
/** Un chapitre ouvre des sorties dans les lieux d'un autre. */
const SORTIES_AJOUTEES = [SORTIES_MONTAGNE, SORTIES_MYSTERE, SORTIES_HORLOGE, SORTIES_FETE]
const avecSorties = (l: Lieu): Lieu => ({ ...l, sorties: [...l.sorties, ...SORTIES_AJOUTEES.flatMap((s) => s[l.id] ?? [])] })

/** Les fiches de l'aventure : prologue, pont du moulin, rive est, nuit de tempête, « Là-haut », « Qui écrit en violet ? », l'horloge détraquée et la fête de la Grande Lanterne. */
export const AVENTURE: Histoire = {
  id: 'plume-et-la-grande-lanterne',
  depart: { lieu: 'port.quai', jour: 1, moment: 'matin' },
  temps: { ...TEMPS, reperes: [...TEMPS.reperes, ...REPERES_HORLOGE] },
  portage: { max: 1, avec: { capacite: 'porter-lourd', max: 2 } },
  // Les faits que la fête attend d'un autre chapitre : la vraie fiche passe devant dès qu'elle existe.
  faits: [...faits, ...FAITS_ATTENDUS.filter((a) => !faits.some((f) => f.id === a.id))],
  vues: [...VUES, ...VUES_TEMPETE, ...VUES_MONTAGNE, ...VUES_HORLOGE, ...VUES_FETE],
  lieux: [...LIEUX, ...LIEUX_MONTAGNE, ...LIEUX_MYSTERE, ...LIEUX_HORLOGE, ...LIEUX_FETE].map(avecSorties),
  elements: [...ELEMENTS, ...ELEMENTS_TEMPETE, ...ELEMENTS_MONTAGNE, ...ELEMENTS_MYSTERE, ...ELEMENTS_HORLOGE, ...ELEMENTS_FETE],
  personnages: [...PERSONNAGES, ...PERSONNAGES_TEMPETE, ...PERSONNAGES_MONTAGNE],
  objets: [...OBJETS, ...OBJETS_MONTAGNE, ...OBJETS_MYSTERE, ...OBJETS_HORLOGE, ...OBJETS_FETE],
  connaissances: [...CONNAISSANCES, ...CONNAISSANCES_TEMPETE, ...CONNAISSANCES_MONTAGNE, ...CONNAISSANCES_MYSTERE, ...CONNAISSANCES_FETE],
  capacites: [...CAPACITES, ...CAPACITES_HORLOGE],
  recompenses: [...RECOMPENSES, ...RECOMPENSES_FETE],
  melanges: MELANGES,
  moments: [...MOMENTS_PROLOGUE, ...MOMENTS_PONT, ...MOMENTS_CHANTIER, ...MOMENTS_RIVE_EST, ...MOMENTS_TEMPETE, ...MOMENTS_MONTAGNE, ...MOMENTS_MYSTERE, ...MOMENTS_HORLOGE, ...MOMENTS_FETE],
  defis: [...DEFIS_PROLOGUE, ...DEFIS_PONT, ...DEFIS_CHANTIER, ...DEFIS_RIVE_EST, ...DEFIS_TEMPETE, ...DEFIS_MONTAGNE, ...DEFIS_MYSTERE, ...DEFIS_HORLOGE, ...DEFIS_FETE],
  caracteres: CARACTERES,
  garanties: [
    { type: 'seul-auteur', evenement: 'riviere.traversee', moment: 'riviere-traversee', libelle: 'seule l’arrivée sur la rive est résout la rivière' },
    { type: 'ouvre', moment: 'pont-repare', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'le pont réparé ouvre la rive est' },
    { type: 'ouvre', moment: 'passerelle-des-castors', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'la passerelle ouvre la rive est' },
    { type: 'ouvre', moment: 'pousser-le-radeau', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'le radeau ouvre la rive est' },
    { type: 'ouvre', moment: 'la-galerie', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'la corde-guide ouvre la rive est' },
    { type: 'ouvre', moment: 'larguer-l-amarre', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'la navette ouvre la rive est' },
    { type: 'ouvre', moment: 'fin-du-prologue', alors: { possede: 'lettre.gisele' }, libelle: 'Barnabé donne les lettres de la rive est' },
    { type: 'ouvre', moment: 'a-la-halte', alors: { possede: 'lettre.anatole' }, libelle: 'à la halte, Plume a les lettres de la rive est' },
    { type: 'seul-auteur', evenement: 'halte.atteinte', moment: 'a-la-halte', libelle: 'seule l’arrivée à la halte la marque' },
    { type: 'seul-auteur', evenement: 'tempete.passee', moment: 'le-matin-d-apres', libelle: 'seul le matin d’après fait passer la tempête' },
    { type: 'ouvre', moment: 'proposer-la-passe', alors: { fait: 'voisins.reconcilies' }, libelle: 'la passe réconcilie les voisins' },
    { type: 'ouvre', moment: 'pont-partage', alors: { vue: 'rive-est.accessible', vaut: true }, libelle: 'le pont partagé ouvre la rive est' },
    { type: 'ouvre', moment: 'le-matin-d-apres', alors: { vue: 'montagne.ouverte', vaut: true }, libelle: 'le matin d’après ouvre la forêt et la montagne' },
    { type: 'ouvre', moment: 'le-tableau-d-enquete', alors: { fait: 'enquete.ouverte' }, libelle: 'Barnabé ouvre le tableau d’enquête' },
    { type: 'seul-auteur', evenement: 'la-haut.fini', moment: 'retour-de-la-montagne', libelle: 'seul le retour de la montagne finit la journée là-haut' },
    { type: 'seul-auteur', evenement: 'guet.fait', moment: 'apres-le-guet', libelle: 'seule la nuit de guet ouvre la planche' },
    { type: 'ouvre', moment: 'apres-le-guet', alors: { fait: 'trappe.ouverte' }, libelle: 'après le guet, la planche est ouverte' },
    { type: 'seul-auteur', evenement: 'mystere.devine', moment: 'un-indice-pour-berenice', libelle: 'Bérénice n’est trouvée qu’avec des indices' },
    { type: 'ouvre', moment: 'le-secret-du-terrier', alors: { fait: 'passage.terrier' }, libelle: 'le secret de Mamie ouvre le passage vers les grottes' },
    { type: 'seul-auteur', evenement: 'mystere.resolu', moment: 'le-secret-du-terrier', libelle: 'le mystère ne se résout que chez Mamie' },
    ...GARANTIES_HORLOGE,
    { type: 'seul-auteur', evenement: 'lanterne.rallumee', moment: 'rallumer-la-lanterne', libelle: 'seul l’appui long de l’enfant rallume la Grande Lanterne' },
    { type: 'seul-auteur', evenement: 'fete.faite', moment: 'la-carte-postale', libelle: 'seule la carte postale finit la fête' },
  ],
}
