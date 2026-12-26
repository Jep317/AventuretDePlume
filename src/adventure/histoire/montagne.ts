import type { Condition, Defi, Effet, Element, FaitDef, Issue, Lieu, Moment, Objet, Personnage, VueDef } from '../noyau/types'
import { ECRITURE_DE_BERENICE } from './gardiens'

/**
 * Le chapitre « Là-haut » (lot MM, 22/12) : le lendemain de la tempête, une journée dans la montagne (forêt des
 * Murmures, alpage, observatoire) qui OUVRE le mystère des lettres violettes. Préparation : plume-montagne-prepa.md et
 * /mnt/project-files/aventure/montagne/preparation.md.
 *
 * Jérémie a dit « lance et on verra les questions demain » (22/12 0 h 42) : là où ses questions Q1 à Q6 ne sont pas
 * tranchées, ce fichier prend l'option recommandée de la préparation, rangée dans `CHOIX` ci-dessous pour être changée
 * d'une ligne. TOUTES les répliques, étiquettes et textes de défi de ce fichier sont PROPOSÉS : à relire par Jérémie.
 * La voix ne lit jamais le texte d'un défi.
 *
 * Déroulé :
 * - L0, le matin d'après, à la poste : une 2e lettre violette par terre près du vieux meuble ; on la lit ; Barnabé ouvre
 *   le TABLEAU D'ENQUÊTE (Qui ? Comment ? Pourquoi ?) et dit le but (porter les deux lettres là-haut) ;
 * - la forêt et la montagne s'ouvrent (`tempete.passee`) ; à la halte, deux boutons écrits « Vers l'alpage » et « Vers
 *   l'observatoire » ; alpage et observatoire dans l'ordre que l'enfant veut (un sentier de crête les relie) ;
 * - forêt des Murmures : une flûte, Pépin entrevu, un poème bleu tombé ;
 * - alpage : Gisèle (lettre de Rosalie, écharpe violette, mot en lettres attachées, invitation), Chevrette et la pomme
 *   (deux suites selon la nuit) ;
 * - observatoire : le jour, Anatole dort (le mot de la porte) ; le soir, régler son réveil, livrer la lettre d'Hector,
 *   la Lanterne au télescope, « Bérénice ne voit plus les étoiles », la lumière de la fête selon les miroirs ;
 * - le retour : Plume redescend ; à la poste, Barnabé fait poser au tableau ce qu'elle rapporte.
 */
const A = 2

// ─── Les choix pris sans Jérémie (à confirmer : une ligne à changer) ───
export const CHOIX = {
  /** Q2 : les bêtes que garde Gisèle (des brebis : VALIDÉ par Jérémie le 22/12). Le mot montré à l'écran. */
  betes: 'brebis',
  /** Q4 : régler le réveil d'Anatole sur l'heure du mot de la porte (défi « lire l'heure »). Sinon, Plume frappe au carreau. */
  reveilARegler: true,
  /** Q6 : ce que devient la clochette de Chevrette : un objet pour la fête (sinon, plus tard, un objet du vestiaire). */
  clochette: 'fete' as 'fete' | 'vestiaire',
}

// ─── Les lieux (ouverts après la tempête) ───
const ouvert: Condition = { fait: 'tempete.passee' }
export const LIEUX_MONTAGNE: Lieu[] = [
  // La forêt des Murmures : le sentier en lacets qui monte de la lisière à l'alpage.
  { id: 'foret.murmures', region: 'foret', tranche: A, sorties: [{ vers: 'foret.lisiere' }, { vers: 'montagne.alpage' }] },
  // Un sentier de crête relie l'alpage et l'observatoire : on fait les deux dans l'ordre qu'on veut (gardé par Jérémie, 22/12).
  { id: 'montagne.alpage', region: 'montagne', tranche: A, sorties: [{ vers: 'foret.murmures' }, { vers: 'montagne.observatoire' }] },
  // L'observatoire, sur la colline en face de la montagne : le chemin en escalier part de la halte.
  { id: 'montagne.observatoire', region: 'montagne', tranche: A, sorties: [{ vers: 'riviere.rive-est' }, { vers: 'montagne.alpage' }] },
]
/** Les sorties ajoutées aux lieux d'avant (monde.ts) : fermées jusqu'après la tempête. */
export const SORTIES_MONTAGNE: Record<string, Lieu['sorties']> = {
  'foret.lisiere': [{ vers: 'foret.murmures', si: ouvert }],
  'riviere.rive-est': [{ vers: 'montagne.observatoire', si: ouvert }],
}

// ─── Les personnages ───
const partout = (lieu: string) => ({ matin: lieu, 'apres-midi': lieu, soir: lieu })
export const PERSONNAGES_MONTAGNE: Personnage[] = [
  { id: 'gisele', nom: 'Gisèle', espece: 'chèvre', ou: partout('montagne.alpage'), veut: 'que ses bêtes soient bien ; tricoter pour la fête', parle: 'franche, chaleureuse' },
  { id: 'chevrette', nom: 'Chevrette', espece: 'chèvre', ou: partout('montagne.alpage'), veut: 'grimper tout en haut', parle: 'rit, n’en fait qu’à sa tête' },
  // Il dort le jour : on ne lui parle que le soir (les moments le disent).
  { id: 'anatole', nom: 'Professeur Anatole', espece: 'marmotte', ou: partout('montagne.observatoire'), veut: 'regarder les étoiles ; une nouvelle lumière pour la Lanterne', parle: 'lent, savant, bâille' },
  // Seulement entrevu dans ce chapitre (Q5) : il est le deuxième auteur du mystère suivant.
  { id: 'pepin', nom: 'Pépin', espece: 'hérisson', veut: 'jouer de la flûte sans qu’on le voie', parle: 'timide, toute petite voix' },
]

// ─── Le tableau d'enquête : quel indice répond à quelle question (données simples) ───
export const QUESTIONS = { qui: 'Qui ?', comment: 'Comment ?', pourquoi: 'Pourquoi ?' } as const
type Question = keyof typeof QUESTIONS
/** La petite phrase sous chaque titre court : de quoi l'on parle (Jérémie, 25/12 : « qui, comment, pourquoi, mais de quoi ? »). */
export const SOUS_QUESTIONS: Record<Question, string> = {
  qui: 'Qui les envoie ?',
  comment: 'Comment elles arrivent jusqu’à nous ?',
  pourquoi: 'Pourquoi on nous les envoie ?',
}
/** Un indice qu'on épingle : sa question (et une autre, quand les deux se défendent), et ce que Plume y pose. */
export interface Indice { question: Question; aussi?: Question; nom: string; tranche?: number }
/**
 * Indice (une connaissance) → la case du tableau où il va, et ce que Plume y épingle. Les indices d'avant (la 1re lettre
 * violette, les grottes) s'y posent aussi, dès qu'on les a. `aussi` : une deuxième case est acceptée (proposé).
 */
export const TABLEAU: Record<string, Indice> = {
  'indice.encre-violette': { question: 'qui', aussi: 'pourquoi', nom: 'la première lettre violette' },
  'indice.grosses-lettres': { question: 'qui', nom: 'les grosses lettres de la première lettre' },
  'indice.odeur-de-mure': { question: 'qui', nom: 'l’odeur de mûre des grottes', tranche: 3 },
  'indice.tache-violette': { question: 'qui', aussi: 'comment', nom: 'la tache violette sur la corde des grottes', tranche: 3 },
  'indice.porte-fermee': { question: 'comment', aussi: 'pourquoi', nom: 'la deuxième lettre violette, arrivée porte fermée' },
  'indice.poeme-bleu': { question: 'qui', nom: 'le poème bleu signé d’une note de musique' },
  'indice.laine-violette': { question: 'qui', nom: 'un brin de la laine violette de Gisèle' },
  'indice.lettres-attachees': { question: 'qui', nom: 'le mot de Gisèle, en lettres attachées' },
  'indice.berenice-etoiles': { question: 'pourquoi', aussi: 'qui', nom: 'ce qu’a dit Anatole : Bérénice ne voit plus les étoiles' },
}
/** Quand Plume se trompe de case, Barnabé pose la question de cette case (aide, jamais punition). PROPOSÉ. */
const AIDES_DU_TABLEAU: Record<Question, string> = {
  qui: 'Hmpf. Est-ce que ça nous dit QUI envoie les lettres ?',
  comment: 'Hmpf. Est-ce que ça nous dit COMMENT les lettres arrivent ?',
  pourquoi: 'Hmpf. Est-ce que ça nous dit POURQUOI on nous les envoie ?',
}

/** Les deux lettres de la rive est (§ 7 de la préparation) : validés par Jérémie le 22/12 (textes 52 et 53), que l'écran montre quand on les livre. */
export const LETTRES_LA_HAUT: Record<string, { de: string; texte: string }> = {
  'lettre.gisele': { de: 'rosalie', texte: 'Chère Gisèle, il me faut du lait pour le gâteau de la fête. Garde un grand pot pour moi ! Rosalie' },
  'lettre.anatole': { de: 'hector', texte: 'Cher professeur, à quelle heure arrive la première étoile ? Je veux être à l’heure à la fête. Hector' },
}

export const OBJETS_MONTAGNE: Objet[] = [
  { id: 'lettre-violette-2', nom: 'la deuxième lettre violette', encombrant: false, usage: 'un indice pour le tableau d’enquête' },
  { id: 'poeme-bleu', nom: 'le poème bleu', encombrant: false, usage: 'trouvé dans la forêt des Murmures, sans signature' },
  { id: 'mot-de-gisele', nom: 'le mot de Gisèle', encombrant: false, usage: 'à porter à Rosalie (le lait du gâteau)' },
  { id: 'clochette-de-chevrette', nom: 'la clochette de Chevrette', encombrant: false, usage: CHOIX.clochette === 'fete' ? 'pour la fête' : 'à dessiner pour le vestiaire' },
]

export const CONNAISSANCES_MONTAGNE = ['indice.porte-fermee', 'indice.poeme-bleu', 'indice.laine-violette', 'indice.lettres-attachees', 'indice.berenice-etoiles', 'lanterne.vue-de-pres']

// ─── Les faits et les vues ───
export const nomme = (id: string, libelle: string): FaitDef => ({ id, valeurs: 'oui-non', depart: false, definitif: [true], libelle })
export const pose = (indice: string) => `enquete.pose.${indice.slice(7)}`
/** La case choisie par l'enfant, pour les indices qui en ont deux. */
const choisie = (indice: string) => `enquete.case.${indice.slice(7)}`
export const casesChoisies = (indices: Record<string, Indice>): FaitDef[] =>
  Object.entries(indices).flatMap(([i, { question, aussi }]) => (aussi ? [{ id: choisie(i), valeurs: [question, aussi], depart: question, pourLaFete: true }] : []))
/** Où est épinglé un indice : la case que l'enfant a choisie, sinon la sienne. */
export const caseEpinglee = (faits: Record<string, unknown>, indice: string, { question }: Indice): Question => (faits[choisie(indice)] as Question | undefined) ?? question
export const FAITS_MONTAGNE: FaitDef[] = [
  { id: 'enquete.ouverte', valeurs: 'oui-non', depart: false, definitif: [true] },
  ...Object.keys(TABLEAU).map((i): FaitDef => ({ id: pose(i), valeurs: 'oui-non', depart: false, definitif: [true], pourLaFete: true })),
  ...casesChoisies(TABLEAU),
  // Chevrette : à l'abri, elle joue et donne sa clochette ; échappée, elle remonte au sommet (retrouvée à la fête).
  { id: 'chevrette', valeurs: ['aucune', 'clochette', 'au-sommet'], depart: 'aucune', definitif: ['clochette', 'au-sommet'], pourLaFete: true },
  // La case « lumière » du carnet de la fête : une piste selon les miroirs de l'observatoire.
  // Par la crête, entre l'alpage et l'observatoire : à pied, ou en planant (le dernier choix de l'enfant).
  { id: 'crete.facon', valeurs: ['sentier', 'vent'], depart: 'sentier' },
  // De la forêt à l'alpage : par la balançoire des écureuils ou par le sentier (24/12) ; la première fois, ils y sont.
  { id: 'montee.facon', valeurs: ['sentier', 'ecureuils', 'sac'], depart: 'sentier' },
  { id: 'balancoire.connue', valeurs: 'oui-non', depart: false, definitif: [true] },
  { id: 'fete.lumiere', valeurs: ['aucune', 'rose', 'guirlande'], depart: 'aucune', definitif: ['rose', 'guirlande'], pourLaFete: true },
  nomme('fete.invite.gisele', 'Gisèle viendra à la fête'),
  nomme('gisele.promet-le-lait', 'Gisèle a promis son lait pour le gâteau'),
  nomme('rosalie.a-le-mot-de-gisele', 'Rosalie sait que le lait arrive'),
]
export const VUES_MONTAGNE: VueDef[] = [{ id: 'montagne.ouverte', valeurs: 'oui-non', regles: [{ si: ouvert, vaut: true }], defaut: false }]

// ─── Les éléments (étiquettes PROPOSÉES) ───
const bilan = (poste: string, v: string): Condition => ({ fait: `tempete.bilan.${poste}`, vaut: v })
export const ELEMENTS_MONTAGNE: Element[] = [
  // À la poste (le quartier général de la nuit) : le tableau d'enquête, à côté du plan de l'île.
  {
    id: 'tableau-d-enquete',
    lieu: 'village.poste',
    etats: [{ id: 'ouvert', si: { fait: 'enquete.ouverte' } }, { id: 'absent' }],
    emplacements: 'trois cases, chacune avec sa question ; on y épingle les papiers et les cartes d’indice',
    gestes: 'glisser un indice dans une case',
    ecriture: 'imprimerie',
    cases: (Object.keys(QUESTIONS) as Question[]).map((q) => ({ id: q, etiquette: `${QUESTIONS[q]} ${SOUS_QUESTIONS[q]}` })),
  },
  // Poussé au chapitre suivant (mystere.ts) : la planche coupée est dessous.
  { id: 'vieux-meuble', lieu: 'village.poste', etats: [{ id: 'pousse', si: { fait: 'meuble.pousse' } }, { id: 'vieux-meuble' }], gestes: 'pousser, en trois fois' },
  // La poste est un lieu du prologue : ses états ne citent que des faits (les moments de ce chapitre n'y sont pas encore).
  { id: 'lettre-par-terre', lieu: 'village.poste', etats: [{ id: 'ramassee', si: { sait: 'indice.porte-fermee' } }, { id: 'par-terre', si: ouvert }, { id: 'absente' }], gestes: 'toucher pour la ramasser et la lire' },
  // La forêt des Murmures.
  { id: 'papier-bleu', lieu: 'foret.murmures', etats: [{ id: 'ramasse', si: { joue: 'poeme-bleu' } }, { id: 'par-terre' }], gestes: 'toucher pour le ramasser et le lire de près' },
  { id: 'tronc-creux', lieu: 'foret.murmures', etats: [{ id: 'tronc' }], gestes: 'toucher : une boule à piquants file' },
  // La balançoire de Noisette et Moka : on s'assoit en bas, un poids saute dans le panier d'en haut, et l'on monte (24/12).
  { id: 'balancoire', lieu: 'foret.murmures', etats: [{ id: 'sac-de-noisettes', si: { fait: 'balancoire.connue' } }, { id: 'ecureuils' }], gestes: 'toucher pour monter' },
  // L'alpage.
  { id: 'enclos', lieu: 'montagne.alpage', etats: [{ id: 'debout', si: bilan('alpage', 'protege') }, { id: 'couche' }] },
  { id: 'rochers', lieu: 'montagne.alpage', etats: [{ id: 'chevrette-tout-en-haut', si: bilan('alpage', 'abime') }, { id: 'rochers' }] },
  { id: 'pierre-plate', lieu: 'montagne.alpage', etats: [{ id: 'pomme-croquee', si: { joue: 'la-pomme-de-chevrette' } }, { id: 'vide' }], gestes: 'glisser la pomme sur la pierre' },
  // Le bord de la crête, des deux côtés : là où souffle le vent, là où part le sentier.
  { id: 'crete.alpage', lieu: 'montagne.alpage', etats: [{ id: 'crete' }], gestes: 'toucher pour partir vers l’observatoire' },
  { id: 'crete.observatoire', lieu: 'montagne.observatoire', etats: [{ id: 'crete' }], gestes: 'toucher pour partir vers l’alpage' },
  // L'observatoire.
  { id: 'mot-de-la-porte', lieu: 'montagne.observatoire', etats: [{ id: 'epingle' }], gestes: 'toucher pour le lire de près' },
  { id: 'reveil', lieu: 'montagne.observatoire', etats: [{ id: 'sonne', si: { joue: 'reveiller-anatole' } }, { id: 'arrete' }], gestes: 'tourner les aiguilles' },
  { id: 'telescope', lieu: 'montagne.observatoire', etats: [{ id: 'ouvert', si: { joue: 'reveiller-anatole' } }, { id: 'ferme' }], gestes: 'toucher pour regarder au loin' },
  { id: 'miroirs', lieu: 'montagne.observatoire', etats: [{ id: 'feles', si: bilan('observatoire', 'abime') }, { id: 'intacts' }] },
]

// ─── Les moments ───
const livre = (lettre: string, habitant: string): Effet[] => [{ retirer: lettre }, { evenement: 'lettre.livree', avec: { lettre, habitant } }]
const auSoir: Condition = { moment: ['soir'] }

/** Poser un indice au tableau : la bonne case l'épingle ; une autre case, Barnabé pose sa question (aide). */
export const auTableau = ([indice, { question, aussi, nom, tranche }]: [string, Indice]): Moment => ({
  id: `au-tableau.${indice.slice(7)}`,
  // Les indices des grottes (solution D) sont de la tranche 3.
  tranche: tranche ?? A,
  lieu: 'village.poste',
  fois: 'une',
  ancre: 'tableau-d-enquete',
  si: { tous: [{ fait: 'enquete.ouverte' }, { sait: indice }] },
  pas: [
    {
      t: 'geste',
      geste: 'glisser',
      sur: 'tableau-d-enquete',
      issues: (Object.keys(QUESTIONS) as Question[]).map((q): Issue =>
        q === question || q === aussi
          ? { id: q, montre: `Plume épingle ${nom} dans la case « ${QUESTIONS[q]} »`, effets: [{ mettre: pose(indice), a: true }, ...(aussi ? [{ mettre: choisie(indice), a: q }] : []), { evenement: 'indice.au-tableau', avec: { indice, question: q } }] }
          : { id: q, aide: true, dit: { qui: 'barnabe', texte: AIDES_DU_TABLEAU[q], emotion: { nom: 'curiosite', force: 1, nuance: 'bougon' } } },
      ),
    },
  ],
})

/** Entre l'alpage et l'observatoire, dans les deux sens : l'enfant choisit de planer ou de marcher ; il arrive pareil. */
const parLaCrete = (de: string, arrivee: string, vers: string): Moment => ({
  id: `par-la-crete.${de.slice(9)}`,
  tranche: A,
  lieu: de,
  fois: 'repetable',
  ancre: `crete.${de.slice(9)}`,
  si: { joue: arrivee },
  pas: [
    { t: 'dit', qui: 'plume', texte: 'Le vent souffle fort, ici ! On plane, ou on marche ?', emotion: { nom: 'curiosite', force: 2 }, consigne: true, cle: 'MO30' },
    {
      t: 'choix',
      options: [
        { id: 'planer', bouton: 'Planer avec le vent', effets: [{ mettre: 'crete.facon', a: 'vent' }] },
        { id: 'sentier', bouton: 'Prendre le sentier', effets: [{ mettre: 'crete.facon', a: 'sentier' }] },
      ],
    },
    { t: 'dit', si: { fait: 'crete.facon', vaut: 'vent' }, qui: 'plume', texte: 'Touche un courant d’air : il me porte plus haut !', emotion: { nom: 'joie', force: 2 }, consigne: true, cle: 'MO31' },
    { t: 'temps', si: { fait: 'crete.facon', vaut: 'vent' }, montre: 'Plume se laisse porter d’un courant d’air à l’autre, très haut au-dessus des prés' },
    { t: 'temps', si: { fait: 'crete.facon', vaut: 'sentier' }, montre: 'Plume prend le sentier de crête' },
    { t: 'effets', effets: [{ aller: vers }] },
  ],
})

const premiereMontee: Condition = { non: { fait: 'balancoire.connue' } }, avecEux: Condition = { fait: 'montee.facon', vaut: 'ecureuils' }

export const MOMENTS_MONTAGNE: Moment[] = [
  // ─── L0 : le matin d'après, à la poste ───
  {
    id: 'deuxieme-lettre-violette',
    tranche: A,
    lieu: 'village.poste',
    fois: 'une',
    auto: true,
    si: ouvert,
    pas: [
      { t: 'temps', montre: 'sur le plancher, près du vieux meuble, une enveloppe violette' },
      { t: 'dit', qui: 'barnabe', texte: 'Encore une lettre violette ! Et la porte était fermée à clé…', emotion: { nom: 'surprise', force: 2 }, cle: 'MO1' },
      { t: 'dit', qui: 'plume', texte: 'Je la ramasse, et je la lis.', emotion: { nom: 'curiosite', force: 1 }, consigne: true, cle: 'MO1a' },
    ],
  },
  {
    id: 'lire-la-lettre-violette',
    tranche: A,
    lieu: 'village.poste',
    fois: 'une',
    ancre: 'lettre-par-terre',
    si: { joue: 'deuxieme-lettre-violette' },
    pas: [
      { t: 'defi', defi: 'lettre-violette-2' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'lettre-par-terre',
        issues: [{ id: 'lue', montre: 'Plume ramasse la lettre ; la même encre violette que la première', effets: [{ donner: 'lettre-violette-2' }, { apprendre: 'indice.porte-fermee' }, { evenement: 'lettre-violette.trouvee', avec: { numero: '2' } }] }],
      },
    ],
  },
  {
    id: 'le-tableau-d-enquete',
    tranche: A,
    lieu: 'village.poste',
    fois: 'une',
    auto: true,
    si: { joue: 'lire-la-lettre-violette' },
    pas: [
      // La grande question se dit, elle ne s'écrit pas : Plume et Barnabé raisonnent tout haut, chacun son tour demande et
      // répond, et ils écrivent les titres sous nos yeux (Jérémie, 25/12). Le titre s'écrit pendant la réplique. PROPOSÉ.
      { t: 'temps', montre: 'Barnabé accroche un grand panneau au mur, à côté du plan de l’île : trois cases, sans un mot' },
      { t: 'dit', qui: 'barnabe', texte: 'Deux lettres violettes, déjà ! Il faut comprendre. On s’organise ?', emotion: { nom: 'determination', force: 2, nuance: 'bougon' }, cle: 'MO2' },
      { t: 'temps', montre: 'sur le tableau, Plume écrit un titre : « Qui ? »' },
      { t: 'dit', qui: 'plume', texte: 'Oui ! D’abord : qui nous les envoie ?', emotion: { nom: 'curiosite', force: 2, nuance: 'vive' }, cle: 'MO2b' },
      { t: 'dit', qui: 'barnabe', texte: 'Hmpf. Il n’y a pas de nom. Quelqu’un se cache !', emotion: { nom: 'curiosite', force: 2, nuance: 'bougon' }, cle: 'MO2c' },
      { t: 'temps', montre: 'sur le tableau, Barnabé écrit un titre : « Comment ? »' },
      { t: 'dit', qui: 'barnabe', texte: 'Et comment elles arrivent jusqu’à nous ?', emotion: { nom: 'curiosite', force: 2, nuance: 'réfléchit' }, cle: 'MO2d' },
      { t: 'dit', qui: 'plume', texte: 'C’est vrai, ça ! On ne voit jamais passer personne.', emotion: { nom: 'surprise', force: 2 }, cle: 'MO2e' },
      { t: 'dit', qui: 'barnabe', texte: 'Et toi, qu’est-ce que tu veux savoir encore ?', emotion: { nom: 'curiosite', force: 1 }, cle: 'MO2f' },
      { t: 'temps', montre: 'sur le tableau, Plume écrit un titre : « Pourquoi ? »' },
      { t: 'dit', qui: 'plume', texte: 'Pourquoi on nous les envoie, à nous ?', emotion: { nom: 'curiosite', force: 2, nuance: 'intriguée' }, cle: 'MO2g' },
      { t: 'dit', qui: 'barnabe', texte: 'Bonne question. On a peut-être quelque chose à nous dire.', emotion: { nom: 'curiosite', force: 1, nuance: 'réfléchit' }, cle: 'MO2h' },
      { t: 'dit', qui: 'plume', texte: 'Alors, cherchons ! Chaque indice nous aidera à répondre.', emotion: { nom: 'enthousiasme', force: 2 }, cle: 'MO2i' },
      // Lot JL0 (22/12) : l'enfant épingle d'abord la lettre (le but tout près) ; MO3, le but de la journée, vient après.
      { t: 'dit', qui: 'barnabe', texte: 'Épingle la lettre dans la bonne case.', emotion: { nom: 'determination', force: 1 }, consigne: true, cle: 'MO2a' },
      { t: 'effets', effets: [{ mettre: 'enquete.ouverte', a: true }, { evenement: 'enquete.ouverte', public: true }] },
    ],
  },
  {
    // La lettre épinglée : Barnabé dit le but de la journée (sans elle, la halte le dit aussi : MO17).
    id: 'en-route-pour-la-haut',
    tranche: A,
    lieu: 'village.poste',
    fois: 'une',
    auto: true,
    si: { fait: 'enquete.pose.porte-fermee' },
    pas: [{ t: 'dit', qui: 'barnabe', texte: 'Et ces deux lettres-là attendent là-haut. Va, Plume !', emotion: { nom: 'determination', force: 2 }, consigne: true, cle: 'MO3' }],
  },
  ...Object.entries(TABLEAU).map(auTableau),

  // ─── L1 : la halte, deux chemins (boutons écrits, en plus des sorties qu'on touche) ───
  {
    id: 'la-halte-apres-la-tempete',
    tranche: A,
    lieu: 'riviere.rive-est',
    fois: 'une',
    auto: true,
    si: ouvert,
    pas: [
      { t: 'temps', montre: 'la halte luit au soleil ; les deux chemins du poteau sont ouverts' },
      { t: 'dit', qui: 'plume', texte: 'L’alpage ou l’observatoire ? Je choisis mon chemin.', emotion: { nom: 'curiosite', force: 1 }, consigne: true, cle: 'MO17' },
    ],
  },
  {
    id: 'deux-chemins',
    tranche: A,
    lieu: 'riviere.rive-est',
    fois: 'repetable',
    ancre: 'poteau',
    si: { tous: [ouvert, { un: [{ possede: 'lettre.gisele' }, { possede: 'lettre.anatole' }] }] },
    pas: [
      {
        t: 'choix',
        options: [
          { id: 'alpage', bouton: 'Vers l’alpage', si: { possede: 'lettre.gisele' }, effets: [{ aller: 'foret.murmures' }] },
          { id: 'observatoire', bouton: 'Vers l’observatoire', si: { possede: 'lettre.anatole' }, effets: [{ aller: 'montagne.observatoire' }] },
        ],
      },
    ],
  },

  // ─── F1 : la forêt des Murmures ───
  {
    id: 'dans-les-murmures',
    tranche: A,
    lieu: 'foret.murmures',
    fois: 'une',
    auto: true,
    pas: [
      { t: 'temps', montre: 'un sentier en lacets monte entre de grands arbres ; un ruisseau saute de pierre en pierre' },
      { t: 'temps', montre: 'une petite flûte joue quelque part ; elle s’arrête quand Plume approche' },
      { t: 'dit', qui: 'plume', texte: 'Tu entends ? Quelqu’un joue de la flûte.', emotion: { nom: 'curiosite', force: 2, nuance: 'chuchoté' }, cle: 'MO4' },
      { t: 'temps', montre: 'une boule à piquants file derrière un tronc creux' },
      { t: 'temps', si: { fait: 'riviere.voie', vaut: 'firmin' }, montre: 'entre les arbres, on voit l’île du lac et son vieux fanal' },
      { t: 'temps', montre: 'par terre, sur le sentier, un papier bleu' },
      { t: 'effets', effets: [{ evenement: 'pepin.entrevu' }] },
    ],
  },
  {
    id: 'poeme-bleu',
    tranche: A,
    lieu: 'foret.murmures',
    fois: 'une',
    ancre: 'papier-bleu',
    pas: [
      // Pas une consigne : elle serait redite plus tard, le papier déjà rangé.
      { t: 'dit', qui: 'plume', texte: 'Oh, un papier bleu ! Lis-le avec moi.', emotion: { nom: 'curiosite', force: 2 }, cle: 'MO4a' },
      { t: 'defi', defi: 'poeme-bleu' },
      { t: 'geste', geste: 'toucher', sur: 'papier-bleu', issues: [{ id: 'ramasse', montre: 'Plume plie le papier bleu dans la sacoche', effets: [{ donner: 'poeme-bleu' }, { apprendre: 'indice.poeme-bleu' }] }] },
      { t: 'dit', qui: 'plume', texte: 'Pas de nom… Juste une petite note de musique.', emotion: { nom: 'curiosite', force: 2 }, cle: 'MO5' },
    ],
  },
  {
    id: 'le-tronc-creux',
    tranche: A,
    lieu: 'foret.murmures',
    fois: 'repetable',
    ancre: 'tronc-creux',
    // Une fois Pépin rencontré (mystere.ts), il ne file plus.
    si: { tous: [{ joue: 'dans-les-murmures' }, { non: { fait: 'pepin.rencontre' } }] },
    pas: [{ t: 'geste', geste: 'toucher', sur: 'tronc-creux', issues: [{ id: 'file', montre: 'une boule à piquants roule hors du tronc et file sous les fougères' }] }],
  },

  // Monter à l'alpage (Jérémie, 24/12 : « Rien de rigolo pour monter plus vite ? ») : la balançoire à contrepoids des
  // écureuils, ou le sentier. Noisette et Moka ne servent de poids que la première fois : ensuite, leur sac de noisettes.
  // Ce qui se dit PENDANT la montée est dans la page (prototypes/pipeline-3d/src/balancoire-monte.textes.ts).
  {
    id: 'monter-a-l-alpage',
    tranche: A,
    lieu: 'foret.murmures',
    fois: 'repetable',
    ancre: 'balancoire',
    si: { joue: 'dans-les-murmures' },
    pas: [
      { t: 'temps', si: premiereMontee, montre: 'en haut de la pente, deux écureuils font de grands signes' },
      { t: 'dit', si: premiereMontee, qui: 'moka', texte: 'Ohé, Plume ! Tu veux monter en volant ?', emotion: { nom: 'joie', force: 3 }, cle: 'BA1' },
      { t: 'dit', si: premiereMontee, qui: 'noisette', texte: 'Nous, on saute dans le panier, et toi, tu montes !', emotion: { nom: 'enthousiasme', force: 2 }, consigne: true, cle: 'BA2' },
      { t: 'dit', si: { fait: 'balancoire.connue' }, qui: 'plume', texte: 'Les écureuils ont laissé leur sac de noisettes. Je monte comment ?', emotion: { nom: 'curiosite', force: 1 }, consigne: true, cle: 'BA3' },
      {
        t: 'choix',
        options: [
          { id: 'balancoire', bouton: 'Monter en balançoire', si: premiereMontee, effets: [{ mettre: 'montee.facon', a: 'ecureuils' }, { mettre: 'balancoire.connue', a: true }] },
          { id: 'balancoire-du-sac', bouton: 'Monter en balançoire', si: { fait: 'balancoire.connue' }, effets: [{ mettre: 'montee.facon', a: 'sac' }] },
          { id: 'sentier', bouton: 'Prendre le sentier', effets: [{ mettre: 'montee.facon', a: 'sentier' }] },
        ],
      },
      { t: 'temps', si: avecEux, montre: 'Noisette et Moka sautent dans le panier : il descend, et Plume monte' },
      { t: 'dit', si: avecEux, qui: 'moka', texte: 'Encore ! Encore !', emotion: { nom: 'joie', force: 3 }, cle: 'BA7' },
      { t: 'dit', si: avecEux, qui: 'noisette', texte: 'On te laisse notre sac de noisettes : il est très lourd !', emotion: { nom: 'joie', force: 2 }, cle: 'BA8' },
      { t: 'temps', si: { fait: 'montee.facon', vaut: 'sac' }, montre: 'Plume tire la corde : le sac de noisettes tombe dans le panier, et Plume monte' },
      { t: 'temps', si: { fait: 'montee.facon', vaut: 'sentier' }, montre: 'Plume monte par le sentier' },
      { t: 'effets', effets: [{ aller: 'montagne.alpage' }] },
    ],
  },

  // ─── A1 : l'alpage, l'arrivée (deux états selon la nuit) ───
  {
    id: 'a-l-alpage',
    tranche: A,
    lieu: 'montagne.alpage',
    fois: 'une',
    auto: true,
    pas: [
      { t: 'temps', montre: 'des prés en pente, de gros rochers, la ferme de Gisèle ; au-dessus, la montagne dans les nuages et la Grande Lanterne' },
      { t: 'temps', si: bilan('alpage', 'protege'), montre: `les ${CHOIX.betes} broutent dans l’enclos ; Gisèle sourit` },
      { t: 'temps', si: bilan('alpage', 'abime'), montre: 'l’enclos est vide, la clôture couchée ; tout en haut d’un rocher, Chevrette' },
      { t: 'temps', si: { sait: 'piste.bateau-a-la-crique' }, montre: 'tout en bas, sur la mer, Ondine et Perle ramènent leur bateau' },
      { t: 'dit', qui: 'gisele', si: bilan('alpage', 'protege'), texte: 'Mes bêtes ont dormi au sec. Merci, Plume !', emotion: { nom: 'joie', force: 2 }, cle: 'MO6' },
      { t: 'dit', qui: 'gisele', si: bilan('alpage', 'abime'), texte: 'Ma Chevrette est partie tout là-haut… Elle n’en fait qu’à sa tête !', emotion: { nom: 'inquietude', force: 2 }, cle: 'MO7' },
      { t: 'dit', qui: 'plume', si: { possede: 'lettre.gisele' }, texte: 'Bonjour, Gisèle ! J’ai une lettre pour vous.', emotion: { nom: 'joie', force: 1 }, consigne: true, cle: 'MO18' },
    ],
  },
  // A2 : Gisèle.
  {
    id: 'livrer.gisele',
    tranche: A,
    lieu: 'montagne.alpage',
    fois: 'une',
    si: { possede: 'lettre.gisele' },
    pas: [
      {
        t: 'geste',
        geste: 'glisser',
        sur: 'gisele',
        objet: 'lettre.gisele',
        issues: [{ id: 'donnee', montre: 'Gisèle lit la lettre de Rosalie, ses aiguilles à tricoter sous le bras', effets: [...livre('lettre.gisele', 'gisele'), { mettre: 'fete.invite.gisele', a: true }, { apprendre: 'indice.laine-violette' }] }],
      },
      { t: 'temps', montre: 'elle tricote une longue écharpe… toute violette' },
      { t: 'dit', qui: 'gisele', texte: 'Viens à la fête avec nous ? Je tricote une écharpe pour l’occasion.', emotion: { nom: 'joie', force: 2 }, cle: 'MO8' },
      { t: 'temps', montre: 'Gisèle griffonne une réponse pour Rosalie et la tend à Plume' },
      { t: 'dit', qui: 'plume', texte: 'Je lis votre mot, et je le porte à Rosalie.', emotion: { nom: 'determination', force: 1 }, consigne: true, cle: 'MO19' },
    ],
  },
  {
    id: 'mot-de-gisele',
    tranche: A,
    lieu: 'montagne.alpage',
    fois: 'une',
    ancre: 'gisele',
    si: { joue: 'livrer.gisele' },
    pas: [
      { t: 'defi', defi: 'mot-de-gisele' },
      { t: 'geste', geste: 'toucher', sur: 'gisele', issues: [{ id: 'lu', montre: 'Plume range le petit mot dans la sacoche', effets: [{ donner: 'mot-de-gisele' }, { mettre: 'gisele.promet-le-lait', a: true }, { apprendre: 'indice.lettres-attachees' }] }] },
      { t: 'dit', qui: 'plume', si: { possede: 'lettre.anatole' }, texte: 'Il reste la lettre du professeur.', emotion: { nom: 'determination', force: 1 }, consigne: true, cle: 'MO20' },
    ],
  },
  // La pomme de Lucie, reçue la première journée, est encore dans la sacoche : Plume dit d'où elle vient et pour qui elle est
  // (Jérémie, 24/12). Quand tout le reste est fini, c'est « la-pomme-pas-oubliee » qui le dit.
  {
    id: 'la-pomme-de-lucie',
    tranche: A,
    lieu: 'montagne.alpage',
    fois: 'une',
    auto: true,
    si: { tous: [{ joue: 'mot-de-gisele' }, { possede: 'pomme' }, { non: { joue: 'au-telescope' } }] },
    pas: [
      { t: 'dit', qui: 'plume', texte: 'J’ai aussi une pomme ! Lucie me l’a donnée pendant ma tournée au village.', emotion: { nom: 'surprise', force: 1, nuance: 'se souvient' }, cle: 'MO32' },
      { t: 'dit', qui: 'plume', texte: 'Elle fera plaisir à Chevrette. Touche la pomme dans ma sacoche.', emotion: { nom: 'joie', force: 1 }, consigne: true, cle: 'MO33' },
    ],
  },
  // A3 : Chevrette et la pomme de Lucie (rien ne punit : les deux suites sont jolies).
  {
    id: 'la-pomme-de-chevrette',
    tranche: A,
    lieu: 'montagne.alpage',
    fois: 'une',
    ancre: 'pierre-plate',
    si: { possede: 'pomme' },
    pas: [
      { t: 'temps', si: bilan('alpage', 'protege'), montre: 'Chevrette joue à cache-cache entre les rochers' },
      { t: 'temps', si: bilan('alpage', 'abime'), montre: 'Chevrette saute de rocher en rocher, tout en haut' },
      {
        t: 'geste',
        geste: 'glisser',
        sur: 'pierre-plate',
        objet: 'pomme',
        issues: [
          {
            id: 'posee',
            montre: 'Plume pose la pomme de Lucie sur la pierre plate',
            effets: [
              { retirer: 'pomme' },
              {
                si: bilan('alpage', 'protege'),
                alors: [{ mettre: 'chevrette', a: 'clochette' }, { donner: 'clochette-de-chevrette' }],
                sinon: [{ mettre: 'chevrette', a: 'au-sommet' }],
              },
              { evenement: 'chevrette.pomme' },
            ],
          },
        ],
      },
      { t: 'temps', si: bilan('alpage', 'protege'), montre: 'Chevrette croque la pomme, puis décroche sa clochette et la donne à Plume' },
      { t: 'temps', si: bilan('alpage', 'abime'), montre: 'Chevrette descend d’un bond, croque la pomme, et remonte en riant' },
      { t: 'dit', qui: 'margot', si: bilan('alpage', 'abime'), texte: 'Elle sera au sommet le jour de la fête, je te le dis !', emotion: { nom: 'malice', force: 1 }, cle: 'MO9' },
    ],
  },

  // ─── Entre l'alpage et l'observatoire (22/12, Jérémie : « Fait les toutes ») : planer d'un courant d'air à l'autre, ou le sentier ───
  parLaCrete('montagne.alpage', 'a-l-alpage', 'montagne.observatoire'),
  parLaCrete('montagne.observatoire', 'a-l-observatoire', 'montagne.alpage'),

  // ─── O1 : l'observatoire (la première fois ; le jour, Anatole dort) ───
  {
    id: 'a-l-observatoire',
    tranche: A,
    lieu: 'montagne.observatoire',
    fois: 'une',
    auto: true,
    pas: [
      { t: 'temps', montre: 'un escalier de pierre grimpe la colline jusqu’au dôme ; en face, la montagne' },
      { t: 'temps', si: bilan('observatoire', 'protege'), montre: 'les grands miroirs, encore couverts, sont intacts' },
      { t: 'temps', si: bilan('observatoire', 'abime'), montre: 'des miroirs sont fêlés ; des éclats brillent dans l’herbe' },
      { t: 'temps', montre: 'par la fenêtre, Anatole ronfle sous son bonnet de nuit ; sur le rebord, un réveil arrêté ; sur la porte, un mot' },
      { t: 'dit', qui: 'plume', si: { tous: [{ non: auSoir }, { possede: 'lettre.gisele' }] }, texte: 'Il dort jusqu’au soir. On va voir Gisèle en attendant ?', emotion: { nom: 'curiosite', force: 1, nuance: 'chuchoté' }, consigne: true, cle: 'MO10' },
      { t: 'dit', qui: 'plume', si: { tous: [{ non: auSoir }, { non: { possede: 'lettre.gisele' } }] }, texte: 'Il dort jusqu’au soir. On attend sur le banc ?', emotion: { nom: 'curiosite', force: 1, nuance: 'chuchoté' }, consigne: true, cle: 'MO21' },
      { t: 'dit', qui: 'plume', si: auSoir, texte: 'C’est le soir. Il faut le réveiller !', emotion: { nom: 'determination', force: 1 }, consigne: true, cle: 'MO22' },
    ],
  },
  // O2 : le soir, régler le réveil d'après le mot de la porte (Q4). Le jeu propose d'attendre le soir.
  {
    id: 'reveiller-anatole',
    tranche: A,
    lieu: 'montagne.observatoire',
    fois: 'une',
    ancre: 'reveil',
    quand: { moment: ['soir'] },
    si: { joue: 'a-l-observatoire' },
    pas: [
      { t: 'temps', montre: 'le ciel du soir ; le réveil arrêté sur le rebord de la fenêtre' },
      ...(CHOIX.reveilARegler
        ? [
            { t: 'temps' as const, montre: 'sur la porte, le mot du professeur' },
            { t: 'dit' as const, qui: 'plume', texte: 'Il y a un mot sur la porte. Lis-le : à quelle heure faut-il le réveiller ?', emotion: { nom: 'curiosite' as const, force: 1 as const }, consigne: true, cle: 'MO22a' },
            { t: 'defi' as const, defi: 'mot-de-la-porte' },
            {
              t: 'geste' as const,
              geste: 'tourner' as const,
              sur: 'reveil',
              defi: 'mot-de-la-porte',
              issues: [
                { id: 'sept-heures', montre: 'Plume met les aiguilles sur 7 heures ; le réveil sonne à tue-tête', effets: [{ evenement: 'anatole.reveille' }] },
                { id: 'autre-heure', aide: true, montre: 'le réveil reste muet ; Plume relit le mot de la porte', dit: { qui: 'plume', texte: 'La petite aiguille montre l’heure. La grande, tout en haut, dit que c’est l’heure pile.', emotion: { nom: 'curiosite' as const, force: 1 as const } } },
              ],
            },
          ]
        : [{ t: 'geste' as const, geste: 'toucher' as const, sur: 'reveil', issues: [{ id: 'sonne', montre: 'Plume remonte le réveil ; il sonne à tue-tête', effets: [{ evenement: 'anatole.reveille' }] }] }]),
    ],
  },
  // O3 : Anatole.
  {
    id: 'anatole-se-reveille',
    tranche: A,
    lieu: 'montagne.observatoire',
    fois: 'une',
    auto: true,
    si: { joue: 'reveiller-anatole' },
    pas: [
      { t: 'temps', montre: 'Anatole bâille, met ses lunettes et ouvre la porte' },
      { t: 'dit', qui: 'anatole', texte: 'Qui me réveille ? Ah, c’est l’heure des étoiles !', emotion: { nom: 'surprise', force: 2, nuance: 'ensommeillé puis ravi' }, cle: 'MO11' },
      { t: 'dit', qui: 'plume', si: { possede: 'lettre.anatole' }, texte: 'Bonsoir, professeur ! J’ai une lettre pour vous.', emotion: { nom: 'joie', force: 1 }, consigne: true, cle: 'MO23' },
    ],
  },
  {
    id: 'livrer.anatole',
    tranche: A,
    lieu: 'montagne.observatoire',
    fois: 'une',
    si: { tous: [{ joue: 'anatole-se-reveille' }, { possede: 'lettre.anatole' }] },
    pas: [
      { t: 'geste', geste: 'glisser', sur: 'anatole', objet: 'lettre.anatole', issues: [{ id: 'donnee', montre: 'Anatole lit la lettre d’Hector en hochant la tête', effets: livre('lettre.anatole', 'anatole') }] },
      { t: 'dit', qui: 'anatole', texte: 'L’heure de la première étoile ? Viens, je vais te montrer le ciel.', emotion: { nom: 'enthousiasme', force: 2 }, consigne: true, cle: 'MO24' },
    ],
  },
  {
    id: 'au-telescope',
    tranche: A,
    lieu: 'montagne.observatoire',
    fois: 'une',
    ancre: 'telescope',
    si: { joue: 'livrer.anatole' },
    pas: [
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'telescope',
        issues: [
          {
            id: 'regarde',
            montre: 'Plume met l’œil au télescope : la Grande Lanterne, toute proche ; son cristal fendu de haut en bas',
            effets: [
              { apprendre: 'lanterne.vue-de-pres' },
              { apprendre: 'indice.berenice-etoiles' },
              { si: { sait: 'lumiere.rose' }, alors: [{ mettre: 'fete.lumiere', a: 'rose' }] },
              { si: { sait: 'eclats.guirlande' }, alors: [{ mettre: 'fete.lumiere', a: 'guirlande' }] },
              { evenement: 'lanterne.vue-de-pres' },
            ],
          },
        ],
      },
      { t: 'dit', qui: 'anatole', texte: 'Regarde la Lanterne. Son cristal est fendu, il faut une nouvelle lumière.', emotion: { nom: 'inquietude', force: 1 }, cle: 'MO12' },
      { t: 'dit', qui: 'anatole', texte: 'Bérénice montait voir les étoiles avec moi. Maintenant, elle ne les voit plus.', emotion: { nom: 'tristesse', force: 2, nuance: 'nostalgique' }, cle: 'MO13' },
      { t: 'dit', qui: 'anatole', si: { sait: 'lumiere.rose' }, texte: 'Mes miroirs ont tenu ! Leur lumière est toute rose.', emotion: { nom: 'joie', force: 2 }, cle: 'MO14' },
      { t: 'dit', qui: 'anatole', si: { sait: 'eclats.guirlande' }, texte: 'Mes miroirs sont cassés… Mais les éclats brillent encore.', emotion: { nom: 'tristesse', force: 1, nuance: 'puis une lueur d’espoir' }, cle: 'MO15' },
      { t: 'temps', si: { sait: 'lumiere.rose' }, montre: 'dans le carnet de la fête, la case « lumière » reçoit un petit miroir rose' },
      { t: 'temps', si: { sait: 'eclats.guirlande' }, montre: 'Anatole ramasse les éclats « pour une guirlande » ; dans le carnet, la case « lumière » reçoit un éclat' },
      { t: 'dit', qui: 'plume', si: { possede: 'lettre.gisele' }, texte: 'Il reste la lettre de Gisèle.', emotion: { nom: 'determination', force: 1 }, consigne: true, cle: 'MO25' },
    ],
  },

  // ─── L9 : le retour (les deux lettres livrées, la Lanterne vue de près) ───
  {
    id: 'retour-de-la-montagne',
    tranche: A,
    lieu: ['foret.murmures', 'montagne.alpage', 'montagne.observatoire'],
    fois: 'une',
    auto: true,
    // Jérémie (22/12) : le retour attend que la pomme de Lucie soit donnée à Chevrette.
    si: { tous: [{ joue: 'au-telescope' }, { joue: 'mot-de-gisele' }, { non: { possede: 'pomme' } }] },
    pas: [
      { t: 'temps', montre: 'une luge attend au bord de la neige' },
      { t: 'dit', qui: 'plume', texte: 'Une luge ! On redescend au village ?', emotion: { nom: 'joie', force: 2 }, cle: 'MO28' },
      { t: 'dit', qui: 'plume', texte: 'Touche à gauche ou à droite pour éviter les bosses.', emotion: { nom: 'joie', force: 1 }, consigne: true, cle: 'MO29' },
      { t: 'temps', si: auSoir, montre: 'la nuit tombe ; Plume glisse en luge vers le village sous les premières étoiles' },
      { t: 'temps', si: { non: auSoir }, montre: 'Plume glisse en luge vers le village' },
      { t: 'dit', qui: 'plume', texte: 'Qui écrit ces lettres violettes ? Je vais trouver !', emotion: { nom: 'determination', force: 2, nuance: 'intriguée' }, cle: 'MO16' },
      { t: 'effets', effets: [{ aller: 'village.poste' }, { evenement: 'la-haut.fini', public: true }] },
    ],
  },
  // Les deux lettres sont remises mais la pomme est encore dans la sacoche : Plume le dit (guidage).
  {
    id: 'la-pomme-pas-oubliee',
    tranche: A,
    lieu: 'montagne.alpage',
    fois: 'une',
    auto: true,
    si: { tous: [{ joue: 'au-telescope' }, { joue: 'mot-de-gisele' }, { possede: 'pomme' }] },
    pas: [
      { t: 'dit', qui: 'plume', texte: 'Attends ! J’ai encore la pomme de Lucie. Je la pose sur la pierre plate, pour Chevrette.', emotion: { nom: 'surprise', force: 1, nuance: 'se souvient' }, consigne: true, cle: 'MO16a' },
    ],
  },
  // Ailleurs, elle y retourne ; arrivée à l'alpage, le moment d'au-dessus dit quoi y faire.
  {
    id: 'la-pomme-pas-oubliee.ailleurs',
    tranche: A,
    lieu: ['foret.murmures', 'montagne.observatoire'],
    fois: 'une',
    auto: true,
    si: { tous: [{ joue: 'au-telescope' }, { joue: 'mot-de-gisele' }, { possede: 'pomme' }] },
    pas: [
      { t: 'dit', qui: 'plume', texte: 'Attends ! J’ai encore la pomme de Lucie. Je retourne à l’alpage, pour Chevrette.', emotion: { nom: 'surprise', force: 1, nuance: 'se souvient' }, consigne: true, cle: 'MO16b' },
    ],
  },
  {
    id: 'de-retour-a-la-poste',
    tranche: A,
    lieu: 'village.poste',
    fois: 'une',
    auto: true,
    si: { joue: 'retour-de-la-montagne' },
    pas: [
      { t: 'temps', montre: 'Barnabé attend devant le tableau d’enquête' },
      { t: 'dit', qui: 'barnabe', texte: 'Hmpf. Montre-moi ce que tu as trouvé là-haut. On le met au tableau.', emotion: { nom: 'curiosite', force: 1, nuance: 'bougon' }, consigne: true, cle: 'MO26' },
    ],
  },
  // L'accroche du chapitre suivant, une fois au tableau ce qu'elle rapporte (textes 63 à 66, validés le 22/12) ; puis la nuit.
  {
    id: 'bruit-sous-le-plancher',
    tranche: A,
    lieu: 'village.poste',
    fois: 'une',
    auto: true,
    si: { tous: [{ joue: 'de-retour-a-la-poste' }, ...['indice.poeme-bleu', 'indice.lettres-attachees', 'indice.berenice-etoiles'].map((i): Condition => ({ un: [{ non: { sait: i } }, { fait: pose(i) }] }))] },
    pas: [
      { t: 'dit', qui: 'barnabe', texte: 'De l’encre violette. De grosses lettres. Hmpf. Qui écrit comme ça, sur l’île ?', emotion: { nom: 'curiosite', force: 2, nuance: 'bougon' }, cle: 'AC1' },
      { t: 'temps', montre: 'grat, grat, grat : un petit bruit monte du plancher' },
      { t: 'dit', qui: 'plume', texte: 'Chut ! Tu entends ? Ça vient de dessous !', emotion: { nom: 'surprise', force: 2, nuance: 'à voix basse' }, cle: 'AC2' },
      { t: 'dit', qui: 'barnabe', texte: 'Sous le plancher ? Il n’y a rien, sous le plancher.', emotion: { nom: 'surprise', force: 1, nuance: 'bougon' }, cle: 'AC3' },
      { t: 'dit', qui: 'plume', texte: 'Demain, toi et moi, on mène l’enquête !', emotion: { nom: 'determination', force: 3 }, cle: 'AC4' },
      // « Demain… » : la nuit passe toujours ; l'enquête (mystere.ts) commence au matin.
      { t: 'effets', effets: [{ dormir: true }] },
    ],
  },

  // ─── Le mot de Gisèle porté à Rosalie (le lait du gâteau) ───
  {
    id: 'mot-pour-rosalie',
    tranche: A,
    lieu: ['village.boulangerie', 'village.place'],
    fois: 'une',
    si: { possede: 'mot-de-gisele' },
    pas: [
      { t: 'geste', geste: 'glisser', sur: 'rosalie', objet: 'mot-de-gisele', issues: [{ id: 'donne', montre: 'Rosalie lit le mot de Gisèle', effets: [{ retirer: 'mot-de-gisele' }, { mettre: 'rosalie.a-le-mot-de-gisele', a: true }, { evenement: 'mot.livre', avec: { de: 'gisele', habitant: 'rosalie' } }] }] },
      { t: 'dit', qui: 'rosalie', texte: 'Le lait de Gisèle arrive ! Mon gâteau sera parfait.', emotion: { nom: 'joie', force: 2 }, cle: 'MO27' },
    ],
  },
]

// ─── Les défis (textes PROPOSÉS, § 7 de la préparation) ───
export const DEFIS_MONTAGNE: Defi[] = [
  {
    id: 'lettre-violette-2',
    tranche: A,
    but: 'lecture d’accroche, sans piège : Plume la lit avec l’enfant ; elle dit où monter',
    attendu: { type: 'accompagne' },
    // La même écriture que la première lettre violette.
    consigne: ECRITURE_DE_BERENICE,
    reponse: 'aucune',
    constantes: ['Merci', 'Lanterne'],
    versions: {
      P1: { texte: 'Merci pour cette nuit. Monte voir la Lanterne.' },
      P3: { texte: 'Merci pour cette nuit. Tu as bon cœur. Maintenant, monte voir la Lanterne de près.' },
      P5: { texte: 'Merci pour cette nuit. Tu as bon cœur. Maintenant, monte voir la Lanterne de près. Le professeur te la montrera.' },
    },
  },
  {
    id: 'poeme-bleu',
    tranche: A,
    but: 'lire de près un poème tombé, sans signature (sans piège : lu avec Plume)',
    attendu: { type: 'accompagne' },
    // De toutes petites lettres d'imprimerie, à l'encre bleue (pas l'écriture des lettres violettes).
    consigne: 'imprimerie',
    reponse: 'aucune',
    constantes: ['pain', 'pense'],
    versions: {
      P1: { texte: 'Ton pain est doux. Je pense à toi. ♪' },
      P3: { texte: 'Ton pain est doux comme la lune. Je pense à toi. ♪' },
      P5: { texte: 'Ton pain est doux comme la lune. Je pense à toi, mais je n’ose pas te le dire. ♪' },
    },
  },
  {
    id: 'mot-de-gisele',
    tranche: A,
    but: 'lire le petit mot de Gisèle pour Rosalie (écrit en lettres attachées ; sans piège : lu avec Plume)',
    attendu: { type: 'accompagne' },
    consigne: 'attachee',
    reponse: 'aucune',
    constantes: ['lait', 'demain'],
    versions: {
      P1: { texte: 'Le lait sera là demain. Gisèle.' },
      P3: { texte: 'Chère Rosalie, le lait sera là demain. Gisèle.' },
      P5: { texte: 'Chère Rosalie, merci pour ta lettre. Le lait sera là demain matin. Gisèle.' },
    },
  },
  {
    id: 'mot-de-la-porte',
    tranche: A,
    but: 'lire l’heure écrite sur le mot de la porte et mettre les aiguilles du réveil (heures entières)',
    attendu: { type: 'heure', valeur: '19:00' },
    consigne: 'imprimerie',
    reponse: 'aiguilles',
    mots: ['heures', 'soir'],
    constantes: ['7 heures', 'soir'],
    erreurs: ['petite et grande aiguille inversées', '7 heures du soir mis comme 7 heures du matin (le réveil n’a qu’un cadran : sans effet)'],
    versions: {
      P1: { texte: 'Réveille-moi à 7 heures du soir.' },
      P3: { texte: 'Je dors le jour. Réveille-moi à 7 heures du soir.' },
      P5: { texte: 'Je dors le jour et je regarde les étoiles la nuit. Réveille-moi à 7 heures du soir, pas avant !' },
    },
  },
]
