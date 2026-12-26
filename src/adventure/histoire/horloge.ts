import type { Emotion } from '../noyau/emotions'
import { evalCondition } from '../noyau/etat'
import type { Capacite, Case, Condition, Contexte, Defi, Effet, Element, Etat, FaitDef, Garantie, Histoire, Lieu, Moment, Objet, Repere, VueDef } from '../noyau/types'

/**
 * Le chapitre « L'horloge détraquée » (lot HM, 24/12) : une journée à la gare. Trouver l'heure vraie avec deux montres,
 * trouver une roue de douze dents (quatre façons), remonter l'horloge et la mettre à l'heure.
 * Conception : chapitre 2 de « La fin de l'histoire de Plume », ACCEPTÉ par Jérémie le 24/12 (« Oui, comme proposé »).
 *
 * Les textes à lire et les répliques HO1, HO3, HO4, HO15, HO18, HO19, HO35 et HO36 sont ceux du document. Les autres
 * répliques (buts, aides, réactions) sont PROPOSÉES par ce lot, à juger en jeu.
 *
 * Déroulé :
 * - 1. la place de la gare : Hector affolé, le pain brûlé de Rosalie ;
 * - 2. l'heure vraie, le MATIN : la montre d'Hector dit 10 heures, il l'avance d'une heure ; celle du Capitaine est arrêtée ;
 * - 3. dans la tour : l'axe vide, la notice (recopiée dans la sacoche : on la relit chez les écureuils) ;
 * - 4. la roue : Hector demande chez qui aller (boutons écrits) ; l'enfant peut aussi y aller de lui-même ;
 * - 5. les trois gestes dans l'ordre de la notice ; puis, l'APRÈS-MIDI, la montre dit 5 heures : on met 4 heures ;
 * - 6. l'horloge sonne, le train part, le pain est doré, Margot apporte la réponse d'Anatole : l'heure de la fête.
 *
 * Le chapitre est FACULTATIF : rien d'autre dans l'histoire ne dépend de lui. La fête lit `horloge.etat` et `fete.heure`.
 */
const A = 2
/** La berge aux saules, où sont Noisette et Moka, est un lieu de la tranche 3. */
const C = 3

const GARE = 'village.gare'
const TOUR = 'village.tour-de-l-horloge'

// ─── Les lieux ──────────────────────────────────────────────────────
/** Après la journée « Là-haut » : le professeur a la lettre d'Hector, il peut donc lui répondre. */
const ouvert: Condition = { evenement: 'la-haut.fini' }
const heureVraie: Condition = { fait: 'heure.vraie' }
export const LIEUX_HORLOGE: Lieu[] = [
  { id: GARE, region: 'village', tranche: A, sorties: [{ vers: 'village.rue-de-mirabou' }, { vers: TOUR, si: heureVraie }] },
  { id: TOUR, region: 'village', tranche: A, sorties: [{ vers: GARE }] },
]
/** Les sorties ajoutées aux lieux d'avant (monde.ts). */
export const SORTIES_HORLOGE: Record<string, Lieu['sorties']> = { 'village.rue-de-mirabou': [{ vers: GARE, si: ouvert }] }

/** Le train de 4 heures : comme la marée haute, le jeu propose de l'attendre dès que quelque chose arrive par lui. */
const TRAIN = 'train-de-4-heures'
export const REPERES_HORLOGE: Repere[] = [{ id: TRAIN, moment: 'apres-midi', bouton: 'Attendre le train de 4 heures' }]

// ─── Les façons de trouver la roue ──────────────────────────────────
export const FACONS = ['augustin', 'ecureuils', 'commande', 'boulon'] as const
export type Facon = (typeof FACONS)[number]
/** D'où vient la roue posée : la valeur de `horloge.roue` pour chaque façon. */
const ROUE_DE: Record<Facon, string> = { augustin: 'augustin', ecureuils: 'bois', commande: 'achetee', boulon: 'boulon' }

/** Boulon seulement : l'enfant joue avec le robot, c'est lui qui répare. */
export const CAPACITES_HORLOGE: Capacite[] = [{ id: 'redresser-une-roue', libelle: 'redresser une roue tordue', donnePar: [{ compagnon: 'robot' }] }]

export const OBJETS_HORLOGE: Objet[] = [
  { id: 'roue-d-horloge', nom: 'la roue de l’horloge', encombrant: false, usage: 'à poser dans la tour (son dessin dépend de horloge.roue)' },
  // La notice se relit loin de la tour : chez les écureuils, devant les colis.
  { id: 'notice-recopiee', nom: 'la notice recopiée', encombrant: false, usage: 'à relire quand on cherche la roue', defi: 'notice-de-l-horloge' },
]

// ─── Les faits et les vues ──────────────────────────────────────────
export const FAITS_HORLOGE: FaitDef[] = [
  { id: 'horloge.etat', valeurs: ['arretee', 'juste', 'lente'], depart: 'arretee', definitif: ['juste', 'lente'], pourLaFete: true },
  { id: 'horloge.roue', valeurs: ['aucune', ...Object.values(ROUE_DE)], depart: 'aucune', definitif: Object.values(ROUE_DE), pourLaFete: true },
  { id: 'heure.vraie', valeurs: 'oui-non', depart: false, definitif: [true], pourLaFete: true },
  // L'heure de la première étoile est connue (la réponse d'Anatole est lue).
  { id: 'fete.heure', valeurs: 'oui-non', depart: false, definitif: [true], pourLaFete: true },
  // L'enfant est parti préparer la fête sans réparer (LAISSER_L_HORLOGE, plus bas).
  { id: 'horloge.laissee', valeurs: 'oui-non', depart: false, definitif: [true], pourLaFete: true },
  // Chez qui l'enfant a choisi d'aller, le dernier choix : il sert à lui redire le but, jamais à fermer une autre façon.
  { id: 'horloge.facon', valeurs: ['aucune', ...FACONS], depart: 'aucune' },
  // La roue est payée : elle arrive par le train, on n'en cherche plus d'autre.
  { id: 'horloge.commandee', valeurs: 'oui-non', depart: false, definitif: [true] },
  // Combien des trois gestes de la notice sont faits.
  { id: 'horloge.remontage', valeurs: 'nombre', depart: 0 },
]
/** Joué par la fête, là où elle commence (COMMENCER, fete.ts) : sans effet si l'horloge marche. Elle reste à réparer après, si l'enfant le veut. */
export const LAISSER_L_HORLOGE: Effet[] = [{ si: { fait: 'horloge.etat', vaut: 'arretee' }, alors: [{ mettre: 'horloge.laissee', a: true }] }]

/** Ce que montre le cadran, partout où l'on voit la tour : elle marche jusqu'à la tempête. */
export const VUES_HORLOGE: VueDef[] = [
  {
    id: 'horloge.cadran',
    valeurs: ['juste', 'lente', 'arretee'],
    regles: [{ si: { fait: 'horloge.etat', vaut: 'lente' }, vaut: 'lente' }, { si: { tous: [{ fait: 'tempete.passee' }, { fait: 'horloge.etat', vaut: 'arretee' }] }, vaut: 'arretee' }],
    defaut: 'juste',
  },
]

const reparee: Condition = { fait: 'horloge.etat', parmi: ['juste', 'lente'] }
const roueTrouvee: Condition = { non: { fait: 'horloge.roue', vaut: 'aucune' } }
const roueVaut = (f: Facon): Condition => ({ fait: 'horloge.roue', vaut: ROUE_DE[f] })
const gestesFaits = (n: number): Condition => ({ fait: 'horloge.remontage', min: n })
const matin: Condition = { moment: ['matin'] }, apresMidi: Condition = { moment: ['apres-midi'] }
/** La notice est lue, et l'on n'a encore ni roue, ni commande. */
const cherche: Condition = { tous: [{ joue: 'lire-la-notice-de-l-horloge' }, { fait: 'horloge.roue', vaut: 'aucune' }, { non: { fait: 'horloge.commandee' } }] }
/** Augustin n'a plus besoin de sa roue de rechange (les castors ont fermé le barrage au moins une nuit). */
const roueLibre: Condition = { vue: 'roue-de-rechange', vaut: 'libre' }
const saitRedresser: Condition = { capacite: 'redresser-une-roue' }

// ─── Ce qui se lit sur les choses ───────────────────────────────────
export const GESTES_DE_LA_NOTICE = ['poser-la-roue', 'fermer-la-porte', 'tourner-la-manivelle'] as const
/** Les trois roues taillées par les écureuils, et les trois colis du train : leurs étiquettes. */
export const ROUES_EN_BOIS: Case[] = [{ id: 'huit-dents', etiquette: 'huit dents' }, { id: 'dix-dents', etiquette: 'dix dents' }, { id: 'douze-dents', etiquette: 'douze dents' }]
export const COLIS_DU_TRAIN: Case[] = [{ id: 'roue-de-velo', etiquette: 'Roue de vélo' }, { id: 'roue-d-horloge', etiquette: 'Roue d’horloge' }, { id: 'roue-de-moulin', etiquette: 'Roue de moulin' }]
/** Le prix de la roue et la bourse des courses de Barnabé, en gemmes (jamais celles de l'enfant). */
export const PRIX_DE_LA_ROUE = 12
export const BOURSE_DE_BARNABE = 20
/** Ce que montrent les montres, en minutes depuis midi ou minuit (src/montres.ts de pipeline-3d). */
export const MONTRES = { hectorMatin: 600, hectorApresMidi: 300, capitaine: 180 }

// ─── Les éléments ───────────────────────────────────────────────────
export const ELEMENTS_HORLOGE: Element[] = [
  // Hector habite la rue (sa fiche ne change pas) : à la gare, c'est ici qu'on le touche.
  { id: 'chef-de-gare', lieu: GARE, etats: [{ id: 'content', si: reparee }, { id: 'affole' }], gestes: 'toucher Hector pour lui parler' },
  { id: 'grande-horloge', lieu: GARE, etats: [{ id: 'lente', si: { vue: 'horloge.cadran', vaut: 'lente' } }, { id: 'arretee', si: { vue: 'horloge.cadran', vaut: 'arretee' } }, { id: 'juste' }] },
  { id: 'table-d-hector', lieu: GARE, etats: [{ id: 'une-montre', si: { joue: 'les-deux-montres' } }, { id: 'deux-montres' }], emplacements: 'deux places côte à côte', gestes: 'toucher une montre pour la voir de près' },
  { id: 'cadran-d-essai', lieu: GARE, etats: [{ id: 'regle', si: heureVraie }, { id: 'a-regler' }], gestes: 'tourner les aiguilles' },
  { id: 'guichet', lieu: GARE, etats: [{ id: 'paye', si: { fait: 'horloge.commandee' } }, { id: 'ouvert' }], gestes: 'lire le catalogue, poser les gemmes sur le comptoir' },
  {
    id: 'colis-du-train',
    lieu: GARE,
    etats: [{ id: 'ouvert', si: roueVaut('commande') }, { id: 'trois-colis', si: { tous: [{ fait: 'horloge.commandee' }, { repere: TRAIN }] } }, { id: 'absents' }],
    gestes: 'toucher un colis',
    ecriture: 'imprimerie',
    cases: COLIS_DU_TRAIN,
  },
  { id: 'notice-de-l-horloge', lieu: TOUR, etats: [{ id: 'collee' }], gestes: 'toucher pour la lire de près' },
  {
    id: 'mecanisme',
    lieu: TOUR,
    etats: [{ id: 'tourne', si: gestesFaits(3) }, { id: 'porte-fermee', si: gestesFaits(2) }, { id: 'roue-posee', si: gestesFaits(1) }, { id: 'axe-vide' }],
    gestes: 'poser la roue, fermer la porte, tourner la manivelle',
  },
  { id: 'grandes-aiguilles', lieu: TOUR, etats: [{ id: 'a-l-heure', si: reparee }, { id: 'arretees' }], gestes: 'tourner les aiguilles' },
  // La roue que la tempête a fait sauter : tordue, par terre. Seul Boulon sait la redresser.
  { id: 'vieille-roue', lieu: TOUR, etats: [{ id: 'absente', si: roueVaut('boulon') }, { id: 'tordue' }] },
  {
    id: 'roues-en-bois',
    lieu: 'riviere.berge-aux-saules',
    etats: [{ id: 'absentes', si: { non: { joue: 'lire-la-notice-de-l-horloge' } } }, { id: 'deux-restent', si: roueVaut('ecureuils') }, { id: 'trois-roues' }],
    gestes: 'toucher une roue pour l’essayer',
    ecriture: 'imprimerie',
    cases: ROUES_EN_BOIS,
  },
]

// ─── Les moments ────────────────────────────────────────────────────
const e = (nom: Emotion['nom'], force: Emotion['force'], nuance?: string): Emotion => ({ nom, force, ...(nuance ? { nuance } : {}) })
/** La montre d'Hector avance : la première aide, aux deux cadrans (Jérémie, 26/12) ; les suivantes : src/aides.textes.ts de pipeline-3d. */
const RELIS_MON_MOT = { qui: 'hector', texte: 'Relis mon petit mot. Ma montre dit-elle l’heure vraie ?', emotion: e('gene', 1, 'digne, un peu honteux') }
/** La roue est trouvée, d'une façon ou d'une autre : Plume l'a dans sa sacoche. */
const trouver = (f: Facon): Effet[] => [{ mettre: 'horloge.facon', a: f }, { mettre: 'horloge.roue', a: ROUE_DE[f] }, { donner: 'roue-d-horloge' }, { evenement: 'horloge.roue-trouvee', avec: { facon: f } }]
const choisir = (f: Facon): Effet[] => [{ mettre: 'horloge.facon', a: f }]
const aChoisi = (f: Facon): Condition => ({ fait: 'horloge.facon', vaut: f })

export const MOMENTS_HORLOGE: Moment[] = [
  // ─── 1. La place de la gare ───
  {
    id: 'a-la-gare',
    tranche: A,
    lieu: GARE,
    fois: 'une',
    auto: true,
    si: ouvert,
    pas: [
      { t: 'temps', montre: 'la place de la gare ; en haut de la tour, les aiguilles de l’horloge ne bougent plus ; Hector court d’un bout à l’autre du quai' },
      { t: 'dit', qui: 'hector', texte: 'Mon train est parti tout seul ! Sans horloge, plus personne n’est à l’heure !', emotion: e('inquietude', 3, 'catastrophé, très digne'), cle: 'HO1' },
      { t: 'temps', montre: 'Rosalie arrive avec un pain tout noir, qui fume encore' },
      { t: 'dit', qui: 'rosalie', texte: 'Mon pain a brûlé ! Je ne sais plus quand le sortir du four.', emotion: e('tristesse', 2, 'désolée'), cle: 'HO3' },
      { t: 'dit', qui: 'plume', texte: 'On va les aider ! Touche Hector pour lui parler.', emotion: e('determination', 2), consigne: true, cle: 'HO2' },
    ],
  },

  // ─── 2. Quelle heure est-il ? (le matin) ───
  {
    id: 'hector-et-l-heure',
    tranche: A,
    lieu: GARE,
    fois: 'une',
    ancre: 'chef-de-gare',
    quand: { moment: ['matin'] },
    si: { joue: 'a-la-gare' },
    pas: [
      { t: 'dit', qui: 'hector', texte: 'Il me faut l’heure vraie, pour régler la grande horloge.', emotion: e('inquietude', 2, 'digne'), cle: 'HO5' },
      { t: 'dit', qui: 'hector', texte: 'Ma montre dit dix heures. Mais lis ce que j’ai écrit dedans.', emotion: e('gene', 1, 'un peu honteux'), cle: 'HO4' },
      { t: 'dit', qui: 'hector', texte: 'Le Capitaine m’a prêté la sienne. Viens voir, elles sont sur ma table !', emotion: e('inquietude', 1), consigne: true, cle: 'HO6' },
    ],
  },
  {
    id: 'les-deux-montres',
    tranche: A,
    lieu: GARE,
    fois: 'une',
    ancre: 'table-d-hector',
    quand: { moment: ['matin'] },
    si: { joue: 'hector-et-l-heure' },
    pas: [
      { t: 'temps', montre: 'sur la table, deux montres ouvertes : celle d’Hector dit 10 heures, celle du Capitaine dit 3 heures ; chacune a un petit mot' },
      { t: 'defi', defi: 'mot-d-hector' },
      { t: 'defi', defi: 'montre-du-capitaine' },
      { t: 'dit', qui: 'plume', texte: 'Deux montres, et deux heures ! Laquelle peut nous aider ?', emotion: e('curiosite', 2), consigne: true, cle: 'HO7' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'table-d-hector',
        defi: 'montre-du-capitaine',
        issues: [
          { id: 'montre-d-hector', montre: 'Plume rend la montre du Capitaine à Hector et garde l’autre devant elle' },
          { id: 'montre-du-capitaine', aide: true, montre: 'Plume colle son oreille à la montre du Capitaine : pas un bruit', dit: { qui: 'plume', texte: 'Je n’entends pas de tic-tac. Relis son étiquette.', emotion: e('curiosite', 1) } },
        ],
      },
    ],
  },
  {
    id: 'l-heure-vraie',
    tranche: A,
    lieu: GARE,
    fois: 'une',
    ancre: 'cadran-d-essai',
    quand: { moment: ['matin'] },
    si: { joue: 'les-deux-montres' },
    pas: [
      { t: 'dit', qui: 'plume', texte: 'Quelle heure est-il vraiment ? Tourne les aiguilles du cadran.', emotion: e('curiosite', 1), consigne: true, cle: 'HO8' },
      { t: 'defi', defi: 'mot-d-hector' },
      {
        t: 'geste',
        geste: 'tourner',
        sur: 'cadran-d-essai',
        defi: 'mot-d-hector',
        issues: [
          { id: 'neuf-heures', montre: 'Plume met le cadran sur 9 heures ; Hector compte sur ses plumes et hoche la tête', effets: [{ mettre: 'heure.vraie', a: true }, { evenement: 'heure.vraie-trouvee' }] },
          { id: 'autre-heure', aide: true, montre: 'Hector regarde sa montre, regarde le cadran, et fait non de la tête', dit: RELIS_MON_MOT },
        ],
      },
      { t: 'dit', qui: 'hector', texte: 'Neuf heures ! Voilà l’heure vraie. Merci bien, Plume.', emotion: e('joie', 2, 'soulagé'), cle: 'HO9' },
      { t: 'dit', qui: 'hector', texte: 'Maintenant, il faut réparer l’horloge. Monte dans la tour, la porte est ouverte !', emotion: e('determination', 1), consigne: true, cle: 'HO10' },
    ],
  },
  {
    // Arrivé trop tard pour lire la montre du matin : Hector le dit, et l'on peut aller dormir.
    id: 'l-heure-demain-matin',
    tranche: A,
    lieu: GARE,
    fois: 'repetable',
    ancre: 'chef-de-gare',
    si: { tous: [{ joue: 'a-la-gare' }, { non: heureVraie }, { non: matin }] },
    pas: [
      { t: 'dit', qui: 'hector', texte: 'Il est trop tard pour aujourd’hui. On cherchera l’heure vraie demain matin !', emotion: e('inquietude', 1, 'digne'), consigne: true, cle: 'HO11' },
      { t: 'choix', options: [{ id: 'dormir', bouton: 'Dormir jusqu’à demain matin', effets: [{ dormir: true }] }, { id: 'rester', bouton: 'Rester encore un peu' }] },
    ],
  },

  // ─── 3. Dans la tour ───
  {
    id: 'dans-la-tour',
    tranche: A,
    lieu: TOUR,
    fois: 'une',
    auto: true,
    pas: [
      { t: 'temps', montre: 'un escalier de bois monte jusqu’au grand mécanisme ; au milieu des roues, un axe est vide ; par terre, une roue toute tordue' },
      { t: 'dit', qui: 'plume', texte: 'Oh, que de roues ! Il en manque une, au milieu.', emotion: e('surprise', 2), cle: 'HO12' },
      { t: 'dit', qui: 'plume', texte: 'Il y a une notice sur le mur. Touche-la, on va la lire.', emotion: e('curiosite', 1), consigne: true, cle: 'HO13' },
    ],
  },
  {
    id: 'lire-la-notice-de-l-horloge',
    tranche: A,
    lieu: TOUR,
    fois: 'une',
    ancre: 'notice-de-l-horloge',
    pas: [
      { t: 'defi', defi: 'notice-de-l-horloge' },
      { t: 'geste', geste: 'toucher', sur: 'notice-de-l-horloge', issues: [{ id: 'lue', montre: 'Plume recopie la notice et la glisse dans la sacoche', effets: [{ donner: 'notice-recopiee' }, { evenement: 'horloge.notice-lue' }] }] },
      { t: 'dit', qui: 'plume', texte: 'Voilà la roue qu’il nous faut ! Hector sait peut-être où en trouver une.', emotion: e('determination', 1), consigne: true, cle: 'HO14' },
    ],
  },

  // ─── 4. Trouver la roue ───
  {
    // Hector dit qui peut aider ; on peut revenir changer d'avis tant qu'on n'a ni roue ni commande.
    id: 'qui-a-une-roue',
    tranche: A,
    lieu: GARE,
    fois: 'repetable',
    ancre: 'chef-de-gare',
    si: cherche,
    pas: [
      { t: 'dit', qui: 'hector', texte: 'Une roue comme celle-là ? Voyons… À qui veux-tu la demander ? Choisis !', emotion: e('curiosite', 1, 'réfléchit, digne'), consigne: true, cle: 'HO16' },
      {
        t: 'choix',
        options: [
          { id: 'augustin', bouton: 'Demander à Augustin', si: roueLibre, effets: choisir('augustin') },
          { id: 'ecureuils', bouton: 'Demander aux écureuils', effets: choisir('ecureuils') },
          { id: 'commande', bouton: 'Commander une roue neuve', effets: choisir('commande') },
          { id: 'boulon', bouton: 'Demander à Boulon', si: saitRedresser, effets: choisir('boulon') },
        ],
      },
      { t: 'dit', si: aChoisi('augustin'), qui: 'hector', texte: 'Augustin garde toujours une roue de rechange. Va le voir, au moulin !', emotion: e('determination', 1), consigne: true, cle: 'HO17a' },
      { t: 'dit', si: aChoisi('ecureuils'), qui: 'hector', texte: 'Noisette et Moka fabriquent de tout. Va les voir, à la berge, près du moulin !', emotion: e('determination', 1), consigne: true, cle: 'HO17b' },
      { t: 'dit', si: aChoisi('commande'), qui: 'hector', texte: 'Le guichet est ouvert ! Touche-le, on va passer la commande.', emotion: e('fierte', 1, 'digne'), consigne: true, cle: 'HO17c' },
      { t: 'dit', si: aChoisi('boulon'), qui: 'hector', texte: 'Un robot, voilà ce qu’il nous faut ! La vieille roue est restée dans la tour.', emotion: e('enthousiasme', 2), consigne: true, cle: 'HO17d' },
    ],
  },
  // La roue de rechange d'Augustin : le bon côté du choix des castors.
  {
    id: 'la-roue-d-augustin',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    ancre: 'augustin',
    si: { tous: [cherche, roueLibre] },
    pas: [
      { t: 'dit', si: { vue: 'moulin.roue', vaut: 'lente' }, qui: 'augustin', texte: 'Mon moulin tourne au ralenti. Ma roue de rechange ne sert à rien : prends-la !', emotion: e('tendresse', 2, 'un peu triste, puis généreux'), cle: 'HO15' },
      // Le barrage a reçu une passe depuis : le moulin tourne de nouveau (réconciliations, tempete.ts).
      { t: 'dit', si: { vue: 'moulin.roue', vaut: 'normale' }, qui: 'augustin', texte: 'Mon moulin tourne bien, maintenant. Je n’ai plus besoin de ma roue de rechange : prends-la !', emotion: e('joie', 2, 'généreux'), cle: 'HO15b' },
      { t: 'geste', geste: 'toucher', sur: 'augustin', issues: [{ id: 'prise', montre: 'Augustin tend sa roue de rechange ; Plume la glisse dans la sacoche', effets: trouver('augustin') }] },
      { t: 'dit', qui: 'plume', texte: 'Merci, Augustin ! Vite, à la tour de la gare !', emotion: e('joie', 2), consigne: true, cle: 'HO20a' },
    ],
  },
  // Les écureuils : trois roues en bois, une seule est la bonne ; elle fera retarder l'horloge.
  {
    id: 'les-roues-des-ecureuils',
    tranche: C,
    lieu: 'riviere.berge-aux-saules',
    fois: 'une',
    ancre: 'roues-en-bois',
    // Le soir, ils ne sont plus à la berge.
    quand: { moment: ['matin', 'apres-midi'] },
    si: cherche,
    pas: [
      { t: 'dit', qui: 'noisette', texte: 'Une roue ? On en a taillé trois !', emotion: e('enthousiasme', 3), cle: 'HO18' },
      { t: 'dit', qui: 'moka', texte: 'Lis bien, une seule a le bon nombre de dents.', emotion: e('malice', 1), consigne: true, cle: 'HO19' },
      { t: 'defi', defi: 'roues-en-bois' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'roues-en-bois',
        defi: 'roues-en-bois',
        issues: [
          { id: 'huit-dents', aide: true, montre: 'Moka essaie la roue sur une petite machine en bois : crouic ! elle se coince', dit: { qui: 'moka', texte: 'Crouic ! Ça se coince. Relis la notice, puis les étiquettes.', emotion: e('malice', 2, 'rit') } },
          { id: 'dix-dents', aide: true, montre: 'Noisette essaie la roue sur une petite machine en bois : cloc, cloc ! elle saute', dit: { qui: 'noisette', texte: 'Cloc, cloc ! Elle saute ! Relis la notice, puis les étiquettes.', emotion: e('malice', 2, 'rit') } },
          { id: 'douze-dents', montre: 'la roue tourne toute seule sur la petite machine ; les écureuils applaudissent', effets: trouver('ecureuils') },
        ],
      },
      { t: 'dit', qui: 'plume', texte: 'C’est la bonne ! Vite, à la tour de la gare !', emotion: e('joie', 2), consigne: true, cle: 'HO20b' },
    ],
  },
  // La commande à la gare : payer, attendre le train, lire les étiquettes des colis.
  {
    id: 'commander-une-roue',
    tranche: A,
    lieu: GARE,
    fois: 'une',
    ancre: 'guichet',
    si: cherche,
    pas: [
      { t: 'dit', qui: 'hector', texte: 'Barnabé m’a laissé la bourse des courses : ce n’est pas toi qui paies.', emotion: e('fierte', 1, 'digne'), cle: 'HO21' },
      { t: 'dit', qui: 'hector', texte: 'Lis le prix de la roue, et pose les gemmes sur le comptoir.', emotion: e('calme', 1), consigne: true, cle: 'HO22' },
      { t: 'defi', defi: 'catalogue-de-la-gare' },
      {
        t: 'geste',
        geste: 'glisser',
        sur: 'guichet',
        defi: 'catalogue-de-la-gare',
        issues: [
          { id: 'compte-juste', montre: 'Hector compte les gemmes, tamponne le bon de commande : tac !', effets: [{ mettre: 'horloge.facon', a: 'commande' }, { mettre: 'horloge.commandee', a: true }, { evenement: 'horloge.roue-commandee' }] },
          { id: 'autre-compte', aide: true, montre: 'Hector compte les gemmes, et les repousse doucement', dit: { qui: 'hector', texte: 'Ce n’est pas le compte. Relis le prix, dans le catalogue.', emotion: e('calme', 1, 'patient, digne') } },
        ],
      },
      { t: 'dit', qui: 'hector', texte: 'Commande envoyée ! Ta roue arrivera par le train. On l’attend ensemble ?', emotion: e('joie', 1, 'fier'), consigne: true, cle: 'HO23' },
    ],
  },
  {
    id: 'les-trois-colis',
    tranche: A,
    lieu: GARE,
    fois: 'une',
    ancre: 'colis-du-train',
    quand: { repere: TRAIN },
    si: { fait: 'horloge.commandee' },
    pas: [
      { t: 'temps', montre: 'le petit train entre en gare et siffle ; Hector pose trois colis sur le quai' },
      { t: 'dit', qui: 'hector', texte: 'Trois colis ! Un seul est pour nous. Lis les étiquettes.', emotion: e('curiosite', 1), consigne: true, cle: 'HO24' },
      { t: 'defi', defi: 'colis-de-la-gare' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'colis-du-train',
        defi: 'colis-de-la-gare',
        issues: [
          { id: 'roue-de-velo', aide: true, montre: 'Hector soulève un coin du papier : un rayon de vélo dépasse', dit: { qui: 'hector', texte: 'Celle-là, c’est pour rouler ! Relis les étiquettes.', emotion: e('surprise', 1, 'digne') } },
          { id: 'roue-d-horloge', montre: 'Plume ouvre le colis : une belle roue de laiton toute neuve', effets: trouver('commande') },
          { id: 'roue-de-moulin', aide: true, montre: 'Hector soulève un coin du papier : une grande pale en bois dépasse', dit: { qui: 'hector', texte: 'Celle-là, elle va dans l’eau ! Relis les étiquettes.', emotion: e('surprise', 1, 'digne') } },
        ],
      },
      { t: 'dit', qui: 'plume', texte: 'Elle brille ! Vite, dans la tour !', emotion: e('joie', 2), consigne: true, cle: 'HO20c' },
    ],
  },
  // Boulon, quand c'est lui la mascotte de la partie : il redresse la vieille roue, sans pièce neuve.
  {
    id: 'boulon-redresse-la-roue',
    tranche: A,
    lieu: TOUR,
    fois: 'une',
    ancre: 'vieille-roue',
    si: { tous: [cherche, saitRedresser] },
    pas: [
      { t: 'dit', qui: 'plume', texte: 'Bip bip ! Cette roue est toute tordue. J’ai ma clé, je vais la redresser !', emotion: e('determination', 2, 'fier de son idée'), cle: 'HO25' },
      { t: 'dit', qui: 'plume', texte: 'Garde ton doigt sur la roue, et je serre !', emotion: e('determination', 1), consigne: true, cle: 'HO26' },
      { t: 'geste', geste: 'maintenir', sur: 'vieille-roue', issues: [{ id: 'redressee', montre: 'Boulon donne des tours de clé ; la roue se redresse dent après dent : cric, cric, cling !', effets: trouver('boulon') }] },
      { t: 'dit', qui: 'plume', texte: 'Bip ! Comme neuve ! Je suis un robot réparateur !', emotion: e('fierte', 3), cle: 'HO27' },
    ],
  },

  // ─── 5. Remonter l'horloge ───
  {
    id: 'la-roue-dans-la-tour',
    tranche: A,
    lieu: TOUR,
    fois: 'une',
    auto: true,
    si: { tous: [{ possede: 'roue-d-horloge' }, { joue: 'dans-la-tour' }] },
    pas: [{ t: 'dit', qui: 'plume', texte: 'On a la roue ! Relis la notice, et fais les gestes dans l’ordre.', emotion: e('determination', 2), consigne: true, cle: 'HO28' }],
  },
  {
    // Les trois gestes, un par un : celui que l'enfant fait est jugé à son rang (noyau/gestes.ts, issueInOrder).
    id: 'remonter-l-horloge',
    tranche: A,
    lieu: TOUR,
    fois: 'repetable',
    ancre: 'mecanisme',
    si: { tous: [roueTrouvee, { fait: 'horloge.remontage', max: GESTES_DE_LA_NOTICE.length - 1 }] },
    pas: [
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'mecanisme',
        defi: 'notice-de-l-horloge',
        rang: 'horloge.remontage',
        issues: [
          { id: 'dans-l-ordre', montre: 'le geste de la notice se fait : la roue s’emboîte, ou la porte se ferme, ou la manivelle tourne', effets: [{ retirer: 'roue-d-horloge' }, { ajouter: 'horloge.remontage', de: 1 }] },
          { id: 'pas-encore', aide: true, montre: 'rien ne bouge ; Plume se gratte la tête', dit: { qui: 'plume', texte: 'Pas encore ! Relis la notice : quel geste vient maintenant ?', emotion: e('curiosite', 1) } },
        ],
      },
    ],
  },
  {
    id: 'tic-tac',
    tranche: A,
    lieu: TOUR,
    fois: 'une',
    auto: true,
    si: gestesFaits(GESTES_DE_LA_NOTICE.length),
    pas: [
      { t: 'temps', montre: 'toutes les roues se mettent à tourner : tic, tac, tic, tac' },
      { t: 'dit', qui: 'plume', texte: 'Tic, tac ! Elle marche !', emotion: e('joie', 3), cle: 'HO29' },
      { t: 'dit', si: apresMidi, qui: 'hector', texte: 'Bravo ! Il reste à la mettre à l’heure. Touche les grandes aiguilles.', emotion: e('joie', 2), consigne: true, cle: 'HO30' },
      { t: 'dit', si: { non: apresMidi }, qui: 'hector', texte: 'Bravo ! Laissons-la tourner un peu. On la mettra à l’heure dans l’après-midi.', emotion: e('joie', 2), consigne: true, cle: 'HO31' },
    ],
  },
  {
    id: 'mettre-l-horloge-a-l-heure',
    tranche: A,
    lieu: TOUR,
    fois: 'une',
    ancre: 'grandes-aiguilles',
    quand: { moment: ['apres-midi'] },
    si: { joue: 'tic-tac' },
    pas: [
      { t: 'temps', montre: 'Hector tend sa montre ouverte : elle dit 5 heures' },
      { t: 'dit', qui: 'hector', texte: 'Voici ma montre. N’oublie pas mon petit mot ! Quelle est l’heure vraie ?', emotion: e('malice', 1, 'digne'), consigne: true, cle: 'HO32' },
      { t: 'defi', defi: 'mise-a-l-heure' },
      {
        t: 'geste',
        geste: 'tourner',
        sur: 'grandes-aiguilles',
        defi: 'mise-a-l-heure',
        issues: [
          {
            id: 'quatre-heures',
            montre: 'Plume met les grandes aiguilles sur 4 heures',
            effets: [
              { si: roueVaut('ecureuils'), alors: [{ mettre: 'horloge.etat', a: 'lente' }], sinon: [{ mettre: 'horloge.etat', a: 'juste' }] },
              { retirer: 'notice-recopiee' },
              { evenement: 'horloge.reparee', public: true },
            ],
          },
          { id: 'autre-heure', aide: true, montre: 'Hector regarde les grandes aiguilles, puis sa montre, et fait non de la tête', dit: RELIS_MON_MOT },
        ],
      },
    ],
  },

  // ─── 6. Mirabou à l'heure ───
  {
    id: 'l-horloge-sonne',
    tranche: A,
    lieu: TOUR,
    fois: 'une',
    auto: true,
    si: reparee,
    pas: [
      { t: 'temps', montre: 'les cloches de la tour sonnent sur tout le village ; Plume redescend en courant' },
      { t: 'effets', effets: [{ aller: GARE }] },
    ],
  },
  {
    id: 'mirabou-a-l-heure',
    tranche: A,
    lieu: GARE,
    fois: 'une',
    auto: true,
    si: { joue: 'l-horloge-sonne' },
    pas: [
      { t: 'dit', qui: 'hector', texte: 'Ding, dong ! Mirabou est à l’heure. Merci, Plume !', emotion: e('joie', 3, 'digne, puis débordant'), cle: 'HO35' },
      { t: 'dit', si: { fait: 'horloge.etat', vaut: 'lente' }, qui: 'hector', texte: 'Elle retarde un tout petit peu… Chut, personne ne le verra !', emotion: e('malice', 2, 'chuchoté'), cle: 'HO36' },
      { t: 'temps', montre: 'le petit train siffle et part, avec Hector au garde-à-vous sur le quai' },
      { t: 'temps', montre: 'Rosalie arrive avec un pain tout doré' },
      { t: 'dit', qui: 'rosalie', texte: 'Mon pain est tout doré, parce que l’horloge a sonné juste quand il fallait !', emotion: e('joie', 3), parceQue: true, cle: 'HO37' },
    ],
  },
  {
    id: 'la-reponse-d-anatole',
    tranche: A,
    lieu: GARE,
    fois: 'une',
    auto: true,
    // Horloge réparée après la fête : la réponse n'a plus de sens, le chapitre finit au pain doré.
    si: { tous: [{ joue: 'mirabou-a-l-heure' }, { non: { fait: 'fete.faite' } }] },
    pas: [
      { t: 'temps', montre: 'Margot se pose sur la barrière du quai, une lettre dans le bec' },
      { t: 'dit', qui: 'margot', texte: 'Courrier, courrier ! Le professeur a répondu à Hector !', emotion: e('enthousiasme', 3), cle: 'HO38' },
      { t: 'dit', qui: 'hector', texte: 'Enfin ! Lis-la avec moi, Plume.', emotion: e('joie', 2, 'impatient, digne'), consigne: true, cle: 'HO39' },
      { t: 'defi', defi: 'reponse-d-anatole' },
      { t: 'dit', qui: 'hector', texte: 'Voilà l’heure de la première étoile ! Je ne serai pas en retard à la fête.', emotion: e('fierte', 2), cle: 'HO40' },
      { t: 'effets', effets: [{ mettre: 'fete.heure', a: true }, { evenement: 'horloge.finie', public: true }] },
    ],
  },
]

// ─── Les défis (textes ACCEPTÉS par Jérémie, 24/12) ─────────────────
/** Un texte qui n'a qu'une version, la même à tous les niveaux. */
const partout = (texte: string) => ({ P1: { texte }, P3: { texte }, P5: { texte } })
const AVANCE = 'J’avance toujours ma montre d’une heure, pour ne jamais être en retard.'
const MOT_D_HECTOR = { P1: { texte: 'J’avance ma montre d’une heure.' }, P3: { texte: AVANCE }, P5: { texte: `${AVANCE} Hector, chef de gare.` } }
const CATALOGUE = `Roue d’horloge, douze dents : ${PRIX_DE_LA_ROUE} gemmes. Le colis arrive par le train de 4 heures.`
const REPONSE = 'Cher Hector, le soir de la fête, la première étoile se lève à 8 heures et demie. Anatole.'
const etiquettes = (cases: Case[]) => cases.map((c) => c.etiquette ?? '')
/** La montre d'Hector, le matin puis l'après-midi : le même mot, une autre heure. */
const heureDHector = (id: string, valeur: string, montre: string): Defi => ({
  id,
  tranche: A,
  but: `lire le mot d’Hector, puis mettre l’heure vraie : une heure de moins que sa montre (${montre})`,
  attendu: { type: 'heure', valeur },
  // Écrit de sa main dans le couvercle.
  consigne: 'attachee',
  reponse: 'aiguilles',
  mots: ['avance', 'montre', 'heure'],
  constantes: ['avance', 'montre d’une heure'],
  erreurs: ['l’heure de la montre recopiée, sans lire le mot', 'une heure ajoutée au lieu d’être enlevée', 'petite et grande aiguille inversées'],
  versions: MOT_D_HECTOR,
})

export const DEFIS_HORLOGE: Defi[] = [
  heureDHector('mot-d-hector', '09:00', 'elle dit 10 heures'),
  {
    id: 'montre-du-capitaine',
    tranche: A,
    but: 'lire l’étiquette de la montre du Capitaine, puis garder celle qui marche',
    attendu: { type: 'un', parmi: ['montre-d-hector', 'montre-du-capitaine'], bon: 'montre-d-hector' },
    consigne: 'imprimerie',
    reponse: 'image',
    erreurs: ['la montre choisie au hasard, sans lire l’étiquette'],
    versions: partout('Arrêtée depuis la tempête.'),
  },
  {
    id: 'notice-de-l-horloge',
    tranche: A,
    but: 'savoir quelle roue chercher, puis faire les trois gestes dans l’ordre',
    attendu: { type: 'ordre', elements: [...GESTES_DE_LA_NOTICE] },
    consigne: 'imprimerie',
    reponse: 'geste',
    mots: ['roue', 'douze', 'dents', 'Pose', 'Ferme', 'porte', 'Tourne', 'manivelle'],
    erreurs: ['ordre des gestes', 'nombre de dents oublié devant les roues (la notice recopiée se relit)'],
    versions: partout('Roue de douze dents.\n1. Pose la roue.\n2. Ferme la porte.\n3. Tourne la manivelle.'),
  },
  {
    id: 'roues-en-bois',
    tranche: C,
    but: 'lire les trois étiquettes et prendre la roue que demande la notice',
    attendu: { type: 'un', parmi: ROUES_EN_BOIS.map((c) => c.id), bon: 'douze-dents' },
    consigne: 'imprimerie',
    reponse: 'geste',
    mots: etiquettes(ROUES_EN_BOIS),
    erreurs: ['dix et douze confondus (le même début)'],
    versions: partout(`${etiquettes(ROUES_EN_BOIS).join('. ')}.`),
  },
  {
    id: 'catalogue-de-la-gare',
    tranche: A,
    but: `lire le prix de la roue, puis payer ${PRIX_DE_LA_ROUE} gemmes avec la bourse de Barnabé (${BOURSE_DE_BARNABE} gemmes)`,
    attendu: { type: 'nombre', valeur: PRIX_DE_LA_ROUE },
    consigne: 'imprimerie',
    reponse: 'geste',
    mots: ['Roue d’horloge', 'gemmes'],
    constantes: ['Roue d’horloge', `${PRIX_DE_LA_ROUE} gemmes`],
    versions: { P1: { texte: `Roue d’horloge : ${PRIX_DE_LA_ROUE} gemmes.` }, P3: { texte: CATALOGUE }, P5: { texte: CATALOGUE } },
  },
  {
    id: 'colis-de-la-gare',
    tranche: A,
    but: 'lire les étiquettes des trois colis et ouvrir celui de l’horloge',
    attendu: { type: 'un', parmi: COLIS_DU_TRAIN.map((c) => c.id), bon: 'roue-d-horloge' },
    consigne: 'imprimerie',
    reponse: 'geste',
    mots: etiquettes(COLIS_DU_TRAIN),
    erreurs: ['le début « Roue » lu sans la fin'],
    versions: partout(`${etiquettes(COLIS_DU_TRAIN).join('. ')}.`),
  },
  heureDHector('mise-a-l-heure', '16:00', 'elle dit 5 heures'),
  {
    id: 'reponse-d-anatole',
    tranche: A,
    but: 'lire la réponse du professeur : l’heure de la première étoile, qui servira à la fête (sans piège : lue avec Plume)',
    attendu: { type: 'accompagne' },
    consigne: 'imprimerie',
    reponse: 'aucune',
    constantes: ['la première étoile se lève à 8 heures et demie'],
    versions: { P1: { texte: 'La première étoile se lève à 8 heures et demie.' }, P3: { texte: REPONSE }, P5: { texte: REPONSE } },
  },
]

// ─── Le but suivant, pas à pas ──────────────────────────────────────
/** Le premier de la liste qui tient est LE but : à redire quand l'enfant tourne en rond. `vers` : le lieu où il se fait. */
export interface ButHorloge { id: string; si: Condition; vers: string; dit: { qui: string; texte: string; emotion: Emotion } }
const but = (id: string, vers: string, si: Condition, texte: string): ButHorloge => ({ id, vers, si, dit: { qui: 'plume', texte, emotion: e('determination', 1) } })
export const BUTS_HORLOGE: ButHorloge[] = [
  but('parler-a-hector', GARE, { tous: [{ non: { joue: 'hector-et-l-heure' } }, matin] }, 'Hector a besoin de nous. On va lui parler, à la gare.'),
  but('deux-montres', GARE, { tous: [{ non: { joue: 'les-deux-montres' } }, matin] }, 'Les deux montres sont sur la table d’Hector, à la gare.'),
  but('heure-vraie', GARE, { tous: [{ non: heureVraie }, matin] }, 'On cherche l’heure vraie. Le cadran est sur la table d’Hector.'),
  but('demain-matin', GARE, { non: heureVraie }, 'On cherchera l’heure vraie demain matin, avec Hector.'),
  but('la-notice', TOUR, { non: { joue: 'lire-la-notice-de-l-horloge' } }, 'On monte dans la tour, et on lit la notice.'),
  but('les-colis', GARE, { tous: [{ fait: 'horloge.commandee' }, { non: roueTrouvee }] }, 'Notre roue arrive à la gare, par le train.'),
  but('chez-augustin', 'riviere.rive-ouest', { tous: [cherche, aChoisi('augustin')] }, 'On va voir Augustin, au moulin, pour sa roue de rechange.'),
  but('chez-les-ecureuils', 'riviere.berge-aux-saules', { tous: [cherche, aChoisi('ecureuils')] }, 'On va voir Noisette et Moka, à la berge, près du moulin.'),
  but('au-guichet', GARE, { tous: [cherche, aChoisi('commande')] }, 'On va commander la roue au guichet de la gare.'),
  but('la-vieille-roue', TOUR, { tous: [cherche, aChoisi('boulon')] }, 'La vieille roue est dans la tour. Je peux la redresser !'),
  but('qui-a-une-roue', GARE, cherche, 'Il nous faut une roue. Hector sait à qui la demander.'),
  but('remonter', TOUR, { non: { joue: 'tic-tac' } }, 'On retourne dans la tour, et on suit la notice.'),
  but('a-l-heure', TOUR, { tous: [{ non: reparee }, apresMidi] }, 'Il reste à mettre l’horloge à l’heure, dans la tour.'),
  but('cet-apres-midi', TOUR, { non: reparee }, 'On mettra l’horloge à l’heure dans l’après-midi. On attend un peu ?'),
]
/** Le but du moment ; null : le chapitre n'est pas commencé, ou il est fini. */
export function butDeLHorloge(h: Histoire, etat: Etat, ctx: Contexte): ButHorloge | null {
  if (!etat.joues['a-la-gare']) return null
  return BUTS_HORLOGE.find((b) => evalCondition(h, etat, ctx, b.si)) ?? null
}

export const GARANTIES_HORLOGE: Garantie[] = [
  { type: 'seul-auteur', evenement: 'horloge.reparee', moment: 'mettre-l-horloge-a-l-heure', libelle: 'seule la mise à l’heure répare l’horloge' },
  { type: 'ouvre', moment: 'l-heure-vraie', alors: heureVraie, libelle: 'l’heure vraie ouvre la tour' },
  { type: 'ouvre', moment: 'les-trois-colis', alors: roueVaut('commande'), libelle: 'le train apporte la roue commandée' },
  { type: 'ouvre', moment: 'mettre-l-horloge-a-l-heure', alors: reparee, libelle: 'l’horloge mise à l’heure marche' },
  { type: 'ouvre', moment: 'la-reponse-d-anatole', alors: { fait: 'fete.heure' }, libelle: 'la réponse d’Anatole dit l’heure de la fête' },
]
