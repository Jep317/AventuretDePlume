import type { Emotion } from '../noyau/emotions'
import { QUI_CASE, type Condition, type Defi, type Effet, type Moment, type Pas } from '../noyau/types'
import { ECRITURE_DE_BERENICE } from './gardiens'
import { LETTRES } from './monde'

/**
 * Prologue : le courrier envolé (tranche 1). Jour 1, du matin au soir.
 * Textes repris mot pour mot des fiches ; ce qui n'y est pas est « à écrire ».
 */
const T = 1

const nom: Record<string, string> = { mila: 'Mila', lucien: 'Lucien', hector: 'Hector', milo: 'Milo', lucie: 'Lucie' }

/**
 * Tournée du village : répliques V1 à V19, validées provisoirement par Jérémie le 21/12 (« Je verrai les répliques
 * en phase de test. Valide pour le moment »). Règles : la voix ne lit jamais le mot de Margot ni un nom de boîte ;
 * personne ne dit où est la lettre avant que l'enfant ait lu.
 */
const MERCI: Record<string, { cle: string; texte: string; emotion: Emotion }> = {
  'lettre.l1': { cle: 'V7', texte: 'Une lettre pour moi ? Merci, petite chouette !', emotion: { nom: 'joie', force: 2, nuance: 'polie' } },
  'lettre.l2': { cle: 'V8', texte: 'Hmm… du courrier ? Je dormais… Merci !', emotion: { nom: 'joie', force: 1, nuance: 'bâille, ensommeillé' } },
  'lettre.l3': { cle: 'V9', texte: 'Enfin ! J’attendais cette lettre depuis trois jours. Merci bien.', emotion: { nom: 'joie', force: 1, nuance: 'soulagé, digne, un rien impatient' } },
  'lettre.l4': { cle: 'V10', texte: 'Ma lettre ! Mila l’a cherchée partout ! Merci !', emotion: { nom: 'enthousiasme', force: 2 } },
  'lettre.l5': { cle: 'V11', texte: 'Merci, Plume ! Tiens, une pomme pour la route.', emotion: { nom: 'tendresse', force: 2, nuance: 'douce, ensommeillée' } },
}

/** Tri au casier : à la première lettre, Barnabé dit le prénom et l'enfant lit les cases ; ensuite l'enfant lit aussi l'enveloppe
 *  (Jérémie, 26/12). Des noms très différents. */
const trier = (n: number, lettre: string, avant?: string): Moment => ({
  id: `trier.l${n}`,
  tranche: T,
  lieu: 'village.poste',
  fois: 'une',
  si: avant ? { joue: avant } : { evenement: 'sacoche.recue' },
  pas: [
    ...(n === 1 ? [{ t: 'temps', montre: 'trois lettres sur le bureau ; le casier a six cases : Mila, Hector, Lucien, Rosalie, Augustin, Firmin' } as Pas] : []),
    n === 1
      ? { t: 'dit', qui: 'barnabe', texte: `Celle-ci est pour ${nom[LETTRES[lettre]]}.`, emotion: { nom: 'calme', force: 1, nuance: 'bougon, lit l’enveloppe' } }
      : { t: 'dit', qui: 'barnabe', texte: 'Et celle-ci ? Lis l’enveloppe.', emotion: { nom: 'curiosite', force: 1, nuance: 'bougon, tend l’enveloppe' }, consigne: true, cle: 'R11b' },
    ...(n === 1 ? [{ t: 'dit', qui: 'plume', texte: 'Lis les prénoms sur le casier. Touche la bonne case !', emotion: { nom: 'determination', force: 1 }, consigne: true, cle: 'R11' } as Pas] : []),
    {
      t: 'geste',
      geste: 'glisser',
      sur: 'casier-de-tri',
      objet: lettre,
      defi: 'nom-sur-enveloppe',
      issues: [
        { id: 'bonne-case', montre: 'la lettre se range, petit bruit de papier', dit: { qui: 'plume', texte: 'Bravo ! Oui, c’est là !', emotion: { nom: 'joie', force: 2 }, cle: 'R12' }, effets: [{ evenement: 'lettre.triee', avec: { lettre } }] },
        { id: 'mauvaise-case', aide: true, dit: { qui: 'barnabe', texte: 'Hmpf. Regarde bien.', emotion: { nom: 'colere', force: 1, nuance: 'bougon, sans méchanceté' } } },
      ],
    },
  ],
})

/** Livrer une lettre dans la rue : enveloppe en lettres attachées, boîtes en lettres d'imprimerie. */
const livrer = (lettre: string, apres: Pas[] = [], recompense?: string): Moment => ({
  id: `livrer.${lettre.slice(-2)}`,
  tranche: T,
  lieu: 'village.rue-de-mirabou',
  fois: 'une',
  si: { possede: lettre },
  pas: [
    {
      t: 'geste',
      geste: 'glisser',
      sur: 'boites-aux-lettres',
      objet: lettre,
      defi: 'nom-sur-enveloppe',
      issues: [
        {
          id: 'bonne-boite',
          montre: 'le drapeau se lève ; l’habitant sort',
          effets: [{ retirer: lettre }, { evenement: 'lettre.livree', avec: { lettre, habitant: LETTRES[lettre] } }, ...(recompense ? [{ recompense }] : [])],
        },
        // La lettre n'est jamais perdue : elle revient dans la sacoche. QUI_CASE : l'habitant de la boîte touchée
        // parle à sa fenêtre (la sixième boîte n'a personne : l'écran ne fait rien dire).
        {
          id: 'mauvaise-boite',
          aide: true,
          montre: 'l’habitant ouvre la fenêtre ; la lettre revient dans la sacoche ; aide de lecture (comparer les deux noms)',
          dit: { qui: QUI_CASE, texte: 'Ce n’est pas pour moi ! Regarde bien le nom.', emotion: { nom: 'surprise', force: 1, nuance: 'amusé, pas fâché' }, cle: 'V12' },
        },
      ],
    },
    { t: 'dit', qui: LETTRES[lettre], texte: MERCI[lettre].texte, cle: MERCI[lettre].cle, emotion: MERCI[lettre].emotion },
    ...apres,
  ],
})

/** Trouver une lettre envolée. */
const trouver = (id: string, lieu: string, sur: string, lettre: string, montre: string, dit?: { cle: string; texte: string; emotion?: Emotion }, si = { evenement: 'sacoche.recue' }): Moment => ({
  id,
  tranche: T,
  lieu,
  fois: 'une',
  si,
  pas: [{ t: 'geste', geste: 'toucher', sur, issues: [{ id: 'trouvee', montre, ...(dit ? { dit: { qui: 'plume', ...dit } } : {}), effets: [{ donner: lettre }] }] }],
})

// Pour les indices du prologue (arrivées et relances).
const LETTRES_DU_PROLOGUE = ['lettre.l1', 'lettre.l2', 'lettre.l3', 'lettre.l4', 'lettre.l5', 'lettre.l7', 'lettre.l8', 'lettre-recette']
/** Une lettre pour la rue de Mirabou dans la sacoche. */
const LETTRES_DE_LA_RUE: Condition = { un: ['lettre.l1', 'lettre.l2', 'lettre.l3', 'lettre.l4', 'lettre.l5'].map((l) => ({ possede: l })) }
/** Les deux lettres de la rive est, que Barnabé donne à la fin du prologue (données quand elle a tout dit : un effet ne
 *  passe jamais avant un geste). */
const DEUX_LETTRES: Effet[] = [{ donner: 'lettre.gisele' }, { donner: 'lettre.anatole' }]

/** Remises : de quoi finir la tournée. Celles du mot de Margot (le banc, le port) doivent être trouvées (Jérémie, 23/12 :
 *  « Faudrait quand même qu'il trouve celle du port et sous le banc ») ; l'arbre, la fenêtre et le filet sont en plus. */
export const TOURNEE_PRETE: Condition = { tous: [{ evenement: 'lettre.livree', min: 5 }, { joue: 'lettre-sous-le-banc' }, { joue: 'lettre-des-caisses' }] }

/** Toutes les lettres trouvées ET remises, celles qu'on peut manquer comprises (l'arbre, la fenêtre, le filet). */
const TOUT_REMIS: Condition = { tous: ['livrer.l1', 'livrer.l2', 'livrer.l3', 'livrer.l4', 'livrer.l5', 'remettre.l7', 'remettre.l8', 'remettre.recette'].map((m) => ({ joue: m })) }

/** Barnabé a tout dit, le soir est tombé : il ne reste qu'à trouver l'auberge, sur la place (moment « a-l-auberge »). */
export const HEURE_DE_DORMIR: Condition = { tous: [{ joue: 'fin-du-prologue' }, { non: { evenement: 'prologue.fini' } }] }

/** Qui accueille à l'auberge : Suzette, la femme de Barnabé (Jérémie, 23/12) ; la même tient le jeu de l'ardoise. */
export const AUBERGISTE = 'suzette'

type DitPrologue = { qui: string; texte: string; consigne: true; cle: string; emotion?: Emotion }

/** Comment remettre une lettre : une seule fois, là où l'on peut en remettre une. */
const SACOCHE: DitPrologue = { qui: 'plume', texte: 'Je range les lettres dans ma sacoche. Touche une lettre, puis touche à qui la donner.', emotion: { nom: 'calme', force: 1 }, consigne: true, cle: 'V2a' }
/**
 * Les petits indices des lettres cachées, dits une fois en arrivant (seulement à l'oral, Jérémie, 23/12). Ils ne désignent
 * rien et ce n'est pas grave de passer à côté. `seul` : le but suivant ne se dit pas en plus (il attend la relance).
 * `geste` : se dit aussi sur place, juste après un geste (sinon, seulement en arrivant).
 */
export const ARRIVEES_PROLOGUE: { lieu: string; si: Condition; seul?: true; geste?: true; dit: DitPrologue }[] = [
  {
    // Une fois toutes les lettres en main dans leur boîte (Jérémie, 23/12) : avant, l'enfant distribue.
    lieu: 'village.rue-de-mirabou',
    si: { tous: [{ evenement: 'lettre.livree' }, { non: LETTRES_DE_LA_RUE }, { non: { joue: 'lettre-du-tilleul' } }] },
    seul: true,
    geste: true,
    dit: { qui: 'plume', texte: 'Oh, je crois que j’ai vu quelque chose dans l’arbre…', emotion: { nom: 'curiosite', force: 1 }, consigne: true, cle: 'V6a' },
  },
  {
    // Une fois le premier courrier distribué : à la première arrivée, il n'y a qu'une chose à faire, aller dans la rue.
    lieu: 'village.place',
    si: { tous: [{ evenement: 'lettre.livree' }, { non: { joue: 'lettre-de-la-fenetre' } }] },
    dit: { qui: 'plume', texte: 'Ah, je crois voir quelque chose du côté de la boulangerie… On va voir ?', emotion: { nom: 'curiosite', force: 1 }, consigne: true, cle: 'V3b' },
  },
  {
    lieu: 'village.boulangerie',
    si: { tous: [{ evenement: 'sacoche.recue' }, { non: { joue: 'lettre-de-la-fenetre' } }] },
    seul: true,
    dit: { qui: 'plume', texte: 'Tiens, quelque chose bouge avec le vent…', emotion: { nom: 'curiosite', force: 1 }, consigne: true, cle: 'V12a' },
  },
  // La lettre du filet, au bout du quai (Jérémie, 23/12 : « il y en a deux. Rien n’indique la seconde ? »).
  {
    lieu: 'port.quai',
    si: { tous: [{ joue: 'lettre-des-caisses' }, { non: { joue: 'lettre-du-filet' } }] },
    seul: true,
    geste: true,
    dit: { qui: 'plume', texte: 'Et là-bas, au bout du quai, je crois voir autre chose…', emotion: { nom: 'curiosite', force: 1 }, consigne: true, cle: 'V15a' },
  },
  {
    lieu: 'port.bout-du-quai',
    si: { tous: [{ evenement: 'sacoche.recue' }, { non: { joue: 'lettre-du-filet' } }] },
    seul: true,
    dit: { qui: 'plume', texte: 'Tiens, le filet a attrapé quelque chose…', emotion: { nom: 'curiosite', force: 1 }, consigne: true, cle: 'V16a' },
  },
]

/** Les lettres en plus, qu'on peut manquer, et leur indice du lieu (V6a, V3b, V15a). */
const EN_PLUS = { 'lettre-du-tilleul': 'V6a', 'lettre-de-la-fenetre': 'V3b', 'lettre-du-filet': 'V15a' }
/** Chez Barnabé, quand il ne reste qu'UNE lettre à trouver : son indice est redit, mot pour mot (Jérémie, 26/12 : « rappelle
 *  l'indice directement au niveau de Barnabé »). Pas plus fort qu'en route ; à deux ou trois, rien de plus. */
const INDICE_DE_LA_DERNIERE: Pas[] = Object.entries(EN_PLUS).map(([lettre, cle]) => {
  const { qui, texte, emotion } = ARRIVEES_PROLOGUE.find((a) => a.dit.cle === cle)!.dit
  const autres = Object.keys(EN_PLUS).filter((l) => l !== lettre)
  return { t: 'dit', qui, texte, emotion, si: { tous: [{ non: { joue: lettre } }, ...autres.map((l) => ({ joue: l }))] }, cle: `V18d.${cle}` }
})

/**
 * Le but suivant de la tournée, pas à pas (Jérémie, 23/12 : « que l'enfant soit vraiment un peu guidé pas à pas pour le
 * début »). Le premier de la liste qui tient, dans ce lieu, est LE but : dit quand il devient nouveau (en arrivant, ou
 * après un geste), redit si l'enfant ne touche à rien ou prend un autre chemin. Il dit où aller, jamais où est cachée une
 * lettre. `etape` : la même d'un lieu à l'autre ; dite une fois, elle ne se redit pas à chaque lieu traversé (Jérémie, 23/12).
 * Ordre : la lettre pour quelqu'un d'ici ; distribuer dans la rue ; le mot de Margot (le banc) ; le port ; la poste.
 */
export interface But { lieu: string; si: Condition; vers?: string; mot?: true; etape?: string; dit: DitPrologue }
/** L'étape d'un but (sans `etape` : il est seul de la sienne). */
export const etapeDuBut = (b: But): string => b.etape ?? b.dit.cle
const EN_TOURNEE: Condition[] = [{ sait: 'indices-de-margot.lus' }, { non: { sait: 'tournee.finie' } }, { non: { joue: 'fin-du-prologue' } }]
/** Le chemin qui ramène vers la place, de chaque lieu. */
const VERS_LA_PLACE: Record<string, string> = { 'village.poste': 'village.place', 'village.rue-de-mirabou': 'village.place', 'village.boulangerie': 'village.place', 'port.quai': 'village.place', 'port.bout-du-quai': 'port.quai' }
/** Une étape : sa condition, et ce que Plume dit selon le lieu : [lieux, texte, chemin à prendre s'il y en a un autre que
 *  celui de la place, condition en plus, `neuf` : elle apprend quelque chose de plus, à dire même si l'étape est dite]. */
type Dire = [lieux: string[], texte: string, vers?: string, si?: Condition, neuf?: true]
const etape = (cle: string, si: Condition, emotion: Emotion, dires: Dire[], mot?: true): But[] =>
  dires.flatMap(([lieux, texte, vers, plus, neuf], i) => lieux.map((lieu): But => ({
    lieu, si: { tous: [...EN_TOURNEE, si, ...(plus ? [plus] : [])] }, vers: vers ?? VERS_LA_PLACE[lieu], ...(mot ? { mot } : {}), etape: neuf ? `${cle}.${i}` : cle, dit: { qui: 'plume', texte, emotion, consigne: true, cle: `${cle}.${i}.${lieu}` },
  })))
const DECIDEE: Emotion = { nom: 'determination', force: 1 }, CURIEUSE: Emotion = { nom: 'curiosite', force: 1 }

/** Cinq, pas une de plus : avec Rosalie ou le Capitaine, on peut en avoir remis six ou sept. */
const CINQ_REMISES: Condition = { tous: [{ evenement: 'lettre.livree', min: 5 }, { non: { evenement: 'lettre.livree', min: 6 } }] }

/** Jamais « une lettre » quand il peut y en avoir plusieurs, à trouver ou en main (Jérémie, 23/12) : une phrase juste
 *  quel que soit le nombre. */
export const BUTS_PROLOGUE: But[] = [
  // Une lettre pour quelqu'un d'ici (sans dire qui : l'enfant lit le nom sur l'enveloppe).
  ...([['village.boulangerie', 'lettre-recette'], ['port.bout-du-quai', 'lettre.l8'], ['village.poste', 'lettre.l7']] as const).map(([lieu, l]): But => ({ lieu, si: { possede: l }, dit: { qui: 'plume', texte: 'J’ai une lettre pour quelqu’un, ici !', emotion: DECIDEE, consigne: true, cle: `V5b.${lieu}` } })),
  {
    lieu: 'port.quai',
    si: { tous: [{ evenement: 'sacoche.recue' }, { non: { joue: 'lettre-des-caisses' } }] },
    dit: { qui: 'plume', texte: 'Une lettre est tombée par ici… Elle est peut-être coincée quelque part.', emotion: CURIEUSE, consigne: true, cle: 'V14a' },
  },
  // 1. Distribuer les lettres de la rue.
  {
    lieu: 'village.rue-de-mirabou',
    si: LETTRES_DE_LA_RUE,
    // Une seule chose à la fois (Jérémie, 23/12) : ici, lire un nom ; comment glisser la lettre se dit devant la boîte
    // (DEVANT_LA_BOITE). Ni laquelle, ni un doigt.
    dit: { qui: 'plume', texte: 'Touche une boîte pour lire son nom.', emotion: DECIDEE, consigne: true, cle: 'V5' },
  },
  ...etape('G1', LETTRES_DE_LA_RUE, { nom: 'enthousiasme', force: 1 }, [
    [['village.poste'], 'Nos lettres sont prêtes ! Touche la porte, on sort sur la place.'],
    [['village.place'], 'Oh, je vois des boîtes aux lettres, dans cette rue ! Touche la rue de Mirabou : on va distribuer nos lettres.', 'village.rue-de-mirabou', { non: { evenement: 'lettre.livree' } }, true],
    [['village.place'], 'J’ai encore du courrier pour la rue de Mirabou. Touche la rue pour y aller !', 'village.rue-de-mirabou'],
    [['village.boulangerie', 'port.quai', 'port.bout-du-quai'], 'J’ai encore du courrier pour la rue de Mirabou. On retourne au village ?'],
  ]),
  // 2. Celle du banc : le mot de Margot la dit, l'enfant le relit.
  ...etape('G2', { non: { joue: 'lettre-sous-le-banc' } }, CURIEUSE, [
    [['village.place'], 'Regarde le mot de Margot : il me semble qu’on n’a pas encore tout trouvé.', ''],
    [['village.rue-de-mirabou'], 'Nos lettres sont dans leur boîte ! Mais relis le mot de Margot : on n’a pas encore tout trouvé. On retourne sur la place ?'],
    [['village.poste'], 'On n’a pas encore tout trouvé. Relis le mot de Margot, puis touche la porte.'],
    [['village.boulangerie', 'port.quai', 'port.bout-du-quai'], 'Relis le mot de Margot : on n’a pas encore tout trouvé. On retourne au village ?'],
  ], true),
  // 3. Celle du port.
  ...etape('G3', { non: { joue: 'lettre-des-caisses' } }, DECIDEE, [
    [['village.place'], 'Margot a dit qu’une lettre file vers le port. Touche le chemin du port, on y va !', 'port.quai'],
    [['village.rue-de-mirabou'], 'Cinq lettres remises ! Et Margot en a vu une filer vers le port. On retourne sur la place ?', undefined, CINQ_REMISES],
    [['village.rue-de-mirabou', 'village.boulangerie'], 'Margot a vu une lettre filer vers le port. On retourne sur la place ?'],
    [['village.poste'], 'Margot a vu une lettre filer vers le port. Touche la porte, on y va !'],
    [['port.bout-du-quai'], 'Margot a vu une lettre filer vers le port. On cherche sur le quai ?'],
  ]),
  // 4. Celle de Barnabé (son nom est sur l'enveloppe) : retour à la poste.
  ...etape('G4', { possede: 'lettre.l7' }, DECIDEE, [
    [['village.place'], 'J’ai une lettre pour quelqu’un de la poste. Touche la poste, on y retourne !', 'village.poste'],
    [['village.rue-de-mirabou', 'village.boulangerie', 'port.quai', 'port.bout-du-quai'], 'J’ai une lettre pour quelqu’un de la poste. On retourne au village ?'],
  ]),
  // Une lettre trouvée pour quelqu'un d'ailleurs (Rosalie, le Capitaine) : où aller se lit sur l'enveloppe (Jérémie, 23/12).
  // Aucun chemin ne se montre : le lieu est écrit, c'est à l'enfant de le lire.
  ...etape('G6', { un: [{ possede: 'lettre-recette' }, { possede: 'lettre.l8' }] }, CURIEUSE, [
    [['village.place', 'village.rue-de-mirabou', 'village.poste', 'village.boulangerie', 'port.quai', 'port.bout-du-quai'], 'J’ai encore du courrier à donner. Lis l’enveloppe : c’est écrit où il faut aller.', ''],
  ]),
  // 5. Plus rien à donner ni à trouver : il ne manque que Barnabé (Jérémie, 26/12 : « ce qu'il faut qu'il aille faire, c'est
  // juste aller voir Barnabé pour valider sa tournée »). PROPOSÉES, à relire en jeu.
  ...etape('G8', TOUT_REMIS, { nom: 'joie', force: 1 }, [
    [['village.place'], 'Toutes mes lettres sont remises ! Touche la poste : on va le dire à Barnabé.', 'village.poste'],
    [['village.rue-de-mirabou', 'village.boulangerie', 'port.quai', 'port.bout-du-quai'], 'Toutes mes lettres sont remises ! On retourne à la poste, le dire à Barnabé ?'],
  ]),
  // 6. « Pas encore » : chercher ce qui reste, ou revenir voir Barnabé (c'est lui qui finit la tournée).
  ...etape('G5', TOURNEE_PRETE, DECIDEE, [
    [['village.place'], 'On peut encore se promener. Et pour finir ma tournée, touche la poste : on va voir Barnabé.', 'village.poste'],
    [['village.rue-de-mirabou', 'village.boulangerie', 'port.quai', 'port.bout-du-quai'], 'Pour finir ma tournée, on retourne voir Barnabé, à la poste.'],
  ]),
  // 7. Le soir : l'auberge (Jérémie, 23/12 : « on lui dit où aller précisément à l'oral »).
  { lieu: 'village.poste', si: HEURE_DE_DORMIR, vers: 'village.place', dit: { qui: 'plume', texte: 'On va dormir à l’auberge, sur la place. Touche la porte !', emotion: { nom: 'calme', force: 1 }, consigne: true, cle: 'G7.poste' } },
  { lieu: 'village.place', si: HEURE_DE_DORMIR, vers: 'jouer:a-l-auberge', dit: { qui: 'plume', texte: 'L’auberge est au fond de la place, juste à côté du théâtre. Touche sa porte !', emotion: { nom: 'calme', force: 1 }, consigne: true, cle: 'G7.place' } },
]

/** Au quai, le tout premier déplacement : comment le jeu marche. Dit cette fois-là seulement, jamais pour les flèches suivantes
 *  (Jérémie, 26/12 : « juste pour celle-là, pour lui expliquer comment le jeu fonctionne »). PROPOSÉE, à relire en jeu. */
export const PREMIERE_FLECHE: DitPrologue = { qui: 'plume', texte: 'C’est toi qui me guides ! Touche le rond jaune avec la flèche, et j’y vais.', emotion: { nom: 'joie', force: 1 }, consigne: true, cle: 'R8c' }

/** Sur la place, si l'enfant hésite encore après le but redit : les choix qu'il a (Jérémie, 23/12). */
export const CHOIX_DE_LA_PLACE: DitPrologue = { qui: 'plume', texte: 'D’ici, je peux aller à la poste, à la boulangerie, au port, ou dans la rue de Mirabou.', emotion: { nom: 'calme', force: 1 }, consigne: true, cle: 'G0' }

/** Juste après le jeu du chat, tant que la lettre du banc attend : on était venu pour elle, et le jeu l'a fait oublier (Jérémie,
 *  26/12). Il a demandé que le banc soit nommé, et qu'on dise de le toucher. PROPOSÉE, à relire en jeu. */
export const ET_LE_BANC: Pick<But, 'lieu' | 'si' | 'dit'> = {
  lieu: 'village.place',
  si: { tous: [...EN_TOURNEE, { non: { joue: 'lettre-sous-le-banc' } }] },
  dit: { qui: 'plume', texte: 'Tiens… je n’étais pas là pour faire quelque chose avec ce banc ? Touche-le, pour voir !', emotion: CURIEUSE, consigne: true, cle: 'V4a' },
}

/** Comment glisser une lettre (Jérémie, 23/12) : `aChoisir`, devant une boîte lue de près (« déplace l'explication une fois devant
 *  la boîte ») ; `enMain`, une lettre touchée. Vrai devant toute boîte : on ne dit pas si c'est la bonne. PROPOSÉES, à relire en jeu. */
export const DEVANT_LA_BOITE: Record<'aChoisir' | 'enMain', DitPrologue> = {
  aChoisir: { qui: 'plume', texte: 'Tu as une lettre pour ce nom ? Touche la lettre, puis touche la boîte.', emotion: DECIDEE, consigne: true, cle: 'V5c' },
  enMain: { qui: 'plume', texte: 'Maintenant, touche la bonne boîte.', emotion: DECIDEE, consigne: true, cle: 'V5d' },
}

/** Le soir, si l'enfant cherche encore l'auberge ; puis s'il touche un autre chemin. */
export const CHERCHE_L_AUBERGE: DitPrologue = { qui: 'plume', texte: 'Cherche le mot AUBERGE, écrit au-dessus de la porte.', emotion: CURIEUSE, consigne: true, cle: 'G7a' }
export const TROP_TARD: DitPrologue = { qui: 'plume', texte: 'Il est tard. On ira demain ! Ce soir, on dort à l’auberge.', emotion: { nom: 'calme', force: 1 }, consigne: true, cle: 'G7b' }

/** L'enfant hésite, une lettre en main : pour quelqu'un d'ailleurs, puis pour quelqu'un d'ici (Jérémie, 23/12 : « il sait pas
 *  du tout à qui les donner »). PROPOSÉES, à relire en jeu. */
export const LIS_L_ENVELOPPE: DitPrologue = { qui: 'plume', texte: 'Lis l’enveloppe : c’est écrit où il faut aller.', emotion: CURIEUSE, consigne: true, cle: 'E1' }
export const QUI_EST_QUI: DitPrologue = { qui: 'plume', texte: 'Tu cherches qui est qui ? Touche quelqu’un : il te dira son nom.', emotion: CURIEUSE, consigne: true, cle: 'E2' }

/** Où habite chacun : la petite adresse sous le nom, sur l'enveloppe (Jérémie, 23/12). La voix ne la lit pas. */
export const ADRESSES_DES_LETTRES: Record<string, string> = {
  ...Object.fromEntries(['lettre.l1', 'lettre.l2', 'lettre.l3', 'lettre.l4', 'lettre.l5'].map((l) => [l, 'rue de Mirabou'])),
  'lettre.l7': 'à la poste', 'lettre.l8': 'au bout du quai', 'lettre-recette': 'à la boulangerie',
}

/**
 * Les relances : dites par l'écran une fois, quand la condition tient depuis `apres` secondes pendant lesquelles
 * l'enfant peut toucher (dans un des `lieux`, ou partout). Elles ne désignent rien. Validées par Jérémie le 21/12
 * (« garde oui », « rajoute tous ces indices oraux »), à relire en jeu.
 */
export interface Relance { lieux?: string[]; si: Condition; apres: number; dit: { qui: string; texte: string; cle: string; emotion?: Emotion }; survol?: boolean }
export const RELANCES_PROLOGUE: Relance[] = [
  // Comment remettre une lettre : là où l'on peut en remettre une à quelqu'un (dans la rue, c'est DEVANT_LA_BOITE).
  { lieux: ['village.boulangerie', 'port.bout-du-quai'], si: { un: LETTRES_DU_PROLOGUE.map((l) => ({ possede: l })) }, apres: 0, dit: SACOCHE },
  // L'enfant cherche longtemps la lettre du port sur le quai : Margot passe au-dessus et lance une devinette.
  { lieux: ['port.quai'], si: { tous: [{ evenement: 'sacoche.recue' }, { non: { joue: 'lettre-des-caisses' } }] }, apres: 45, survol: true, dit: { qui: 'margot', texte: 'Elle est cachée entre deux choses en bois, bien rangées !', emotion: { nom: 'malice', force: 1, nuance: 'passe en volant, donne un indice' }, cle: 'V14b' } },
]

/**
 * De temps en temps, tant qu'une lettre du mot de Margot (le banc, le port) manque et que celles de la rue sont remises :
 * Plume rappelle que le mot se relit, et son bouton s'allume (src/a-relire.ts de pipeline-3d). PROPOSÉ (23/12).
 */
export const RAPPEL_DU_MOT: { si: Condition; dit: { qui: string; texte: string; emotion: Emotion } } = {
  si: { tous: [...EN_TOURNEE, { non: LETTRES_DE_LA_RUE }, { un: [{ non: { joue: 'lettre-sous-le-banc' } }, { non: { joue: 'lettre-des-caisses' } }] }] },
  dit: { qui: 'plume', texte: 'Si tu ne te souviens plus du mot de Margot, touche ici : on peut le relire !', emotion: { nom: 'tendresse', force: 1 } },
}

export const MOMENTS_PROLOGUE: Moment[] = [
  {
    id: 'arrivee',
    tranche: T,
    lieu: 'port.quai',
    fois: 'une',
    // La partie commence par là : l'arrivée se lance toute seule, l'enfant la suit avant de choisir quoi faire.
    auto: true,
    // Répliques M1 à M10 et R5 à R8 : validées par Jérémie le 21/12 (prologue vivant). Le dialogue en mer dit
    // pourquoi Plume vient ; personne ne dit le nom de l'île ni le contenu de la lettre avant qu'on la lise.
    pas: [
      { t: 'temps', montre: 'en mer : le bateau d’Ondine la loutre file vers l’île ; Plume est à l’avant' },
      { t: 'dit', qui: 'ondine', texte: 'Terre en vue ! Regarde, Plume : voilà mon île !', emotion: { nom: 'enthousiasme', force: 3, nuance: 'crie par-dessus le vent' }, cle: 'M1' },
      { t: 'dit', qui: 'plume', texte: 'Oh, qu’elle est jolie ! Je vois un phare… et des petites maisons !', emotion: { nom: 'joie', force: 3, nuance: 'émerveillée' }, cle: 'M2' },
      { t: 'dit', qui: 'ondine', texte: 'Dis-moi, pourquoi viens-tu chez nous ?', emotion: { nom: 'curiosite', force: 2 }, cle: 'M3' },
      { t: 'dit', qui: 'plume', texte: 'J’ai reçu une lettre. Une lettre toute violette !', emotion: { nom: 'enthousiasme', force: 2 }, cle: 'M4' },
      { t: 'dit', qui: 'ondine', texte: 'Une lettre violette ? Qui l’a écrite ?', emotion: { nom: 'surprise', force: 2 }, cle: 'M5' },
      { t: 'dit', qui: 'plume', texte: 'Je ne sais pas. C’est un mystère !', emotion: { nom: 'curiosite', force: 2, nuance: 'mystérieuse' }, cle: 'M6' },
      { t: 'dit', qui: 'plume', texte: 'Et toi, tu m’aides à le découvrir ?', emotion: { nom: 'tendresse', force: 1 }, cle: 'M7' },
      // Ondine répond d'abord à la question (critique du jeu, lot CR7). PROPOSÉ le 22/12, à relire en jeu.
      { t: 'dit', qui: 'ondine', texte: 'Bien sûr ! Je navigue partout, j’ouvrirai l’œil.', emotion: { nom: 'enthousiasme', force: 1 }, cle: 'M7a' },
      { t: 'dit', qui: 'ondine', texte: 'Moi, je rêve de naviguer loin, très loin… Mais d’abord, je te dépose au port. Accroche-toi !', emotion: { nom: 'joie', force: 2, nuance: 'rêveuse, puis entraînante' }, cle: 'M8' },
      { t: 'temps', montre: 'le bateau des loutres accoste' },
      { t: 'dit', qui: 'ondine', texte: 'Et voilà, tu es arrivée. Bonne chance, Plume !', emotion: { nom: 'tendresse', force: 2 }, cle: 'M9' },
      { t: 'dit', qui: 'plume', texte: 'Merci, Ondine ! À bientôt !', emotion: { nom: 'joie', force: 2 }, cle: 'M10' },
      { t: 'temps', montre: 'Plume saute sur le quai, regarde autour d’elle' },
      { t: 'dit', qui: 'margot', texte: 'Une nouvelle ! Une nouvelle !', emotion: { nom: 'enthousiasme', force: 3, nuance: 'crie' } },
      { t: 'dit', qui: 'plume', texte: 'Bonjour ! Je m’appelle Plume.', emotion: { nom: 'joie', force: 2, nuance: 'polie, un peu intimidée' }, cle: 'R5' },
      { t: 'dit', qui: 'plume', texte: 'Regarde, j’ai reçu cette lettre.', emotion: { nom: 'curiosite', force: 1 }, cle: 'R6' },
      { t: 'temps', montre: 'Plume sort de sa poche la lettre violette' },
      { t: 'dit', qui: 'plume', texte: 'Lis la lettre avec moi. Quand tu as fini, touche le bouton vert.', emotion: { nom: 'calme', force: 1 }, consigne: true, cle: 'R7' },
      { t: 'defi', defi: 'lettre-violette-1' },
      { t: 'dit', qui: 'margot', texte: 'Mirabou ? Tu y es ! Va voir Barnabé à la poste, il a des ennuis.', emotion: { nom: 'enthousiasme', force: 2, nuance: 'parle déjà en repartant' } },
      { t: 'dit', qui: 'plume', texte: 'Merci ! En route pour la poste !', emotion: { nom: 'determination', force: 2 }, cle: 'R8' },
      // Le coup de vent du quai (validé par Jérémie le 21/12 à 15 h 09) : on voit les lettres de Barnabé s'envoler et
      // Margot partir derrière elles ; c'est pour cela qu'elle ne fait que passer à la poste, avec son mot (fin-du-tri).
      { t: 'temps', montre: 'un coup de vent : des lettres passent au-dessus du quai' },
      { t: 'dit', qui: 'margot', texte: 'Oh ! Des lettres qui volent ! Je les suis !', emotion: { nom: 'surprise', force: 3 }, cle: 'R8a' },
      { t: 'temps', montre: 'Margot s’envole derrière les lettres' },
      { t: 'dit', qui: 'plume', texte: 'Margot, attends !', emotion: { nom: 'inquietude', force: 2 }, cle: 'R8b' },
      { t: 'effets', effets: [{ evenement: 'arrivee' }, { apprendre: 'indice.encre-violette' }, { apprendre: 'indice.grosses-lettres' }] },
    ],
  },
  {
    id: 'la-sacoche',
    tranche: T,
    lieu: 'village.poste',
    fois: 'une',
    si: { evenement: 'arrivee' },
    // R9 et R10 : validées par Jérémie le 21/12 (prologue vivant). B1 à B9 et PB1 à PB4 (Barnabé dit sa blessure,
    // sa peine, et qu'il n'a pas écrit la lettre violette) : validées par Jérémie le 21/12 à 8 h 59.
    pas: [
      { t: 'dit', qui: 'plume', texte: 'Bonjour ! Il y a quelqu’un ?', emotion: { nom: 'inquietude', force: 1, nuance: 'hésitante, dans la pénombre' }, cle: 'R9' },
      { t: 'temps', montre: 'Barnabé assis dans son fauteuil, la jambe plâtrée sur un tabouret, une béquille à côté ; il grogne' },
      { t: 'dit', qui: 'barnabe', texte: 'Hmpf. Par ici. Attention à ma jambe.', emotion: { nom: 'colere', force: 1, nuance: 'bougon' }, cle: 'B1' },
      { t: 'dit', qui: 'plume', texte: 'Oh ! Qu’est-ce qui t’est arrivé ?', emotion: { nom: 'inquietude', force: 2 }, cle: 'PB1' },
      { t: 'dit', qui: 'barnabe', texte: 'Le grand coup de vent, hier. Une lettre s’est envolée. J’ai couru derrière… et j’ai raté une marche. Crac !', emotion: { nom: 'tristesse', force: 1, nuance: 'raconte d’un ton bourru ; « Crac ! » plus fort' }, cle: 'B2' },
      { t: 'dit', qui: 'barnabe', texte: 'Le docteur m’a mis ce plâtre. Six semaines sans marcher.', emotion: { nom: 'tristesse', force: 1, nuance: 'résigné' }, cle: 'B3' },
      { t: 'dit', qui: 'plume', texte: 'Oh non… Ça fait mal ?', emotion: { nom: 'inquietude', force: 2 }, cle: 'PB2' },
      { t: 'dit', qui: 'barnabe', texte: 'Un peu. Mais le pire, c’est ça.', emotion: { nom: 'tristesse', force: 2, nuance: 'baisse la voix' }, cle: 'B4' },
      { t: 'temps', montre: 'il montre les lettres en vrac sur le bureau' },
      { t: 'dit', qui: 'barnabe', texte: 'Quarante ans que je porte le courrier. Jamais un jour de retard. Et aujourd’hui, tout le monde attend ses lettres…', emotion: { nom: 'tristesse', force: 2, nuance: 'fierté blessée' }, cle: 'B5' },
      { t: 'dit', qui: 'barnabe', texte: 'Une lettre qui n’arrive pas, c’est quelqu’un qui attend pour rien. Moi aussi, j’attends une lettre. Ma sœur ne m’écrit plus.', emotion: { nom: 'tristesse', force: 3, nuance: 'presque à voix basse, regarde ailleurs' }, cle: 'B6' },
      { t: 'temps', montre: 'il soupire et regarde par la fenêtre' },
      { t: 'dit', qui: 'plume', texte: 'On peut l’aider, toi et moi ! Je porte les lettres, et tu m’aides à les lire.', emotion: { nom: 'determination', force: 2, nuance: 'chaleureuse' }, cle: 'PB3' },
      { t: 'dit', qui: 'barnabe', texte: 'Une chouette facteur ? … Bon. On n’a pas le choix.', emotion: { nom: 'gene', force: 1, nuance: 'bougon, accepte à contrecœur' }, cle: 'B7' },
      { t: 'temps', montre: 'Plume lui montre la lettre violette' },
      { t: 'dit', qui: 'plume', texte: 'Dis, Barnabé, c’est toi qui m’as écrit ?', emotion: { nom: 'curiosite', force: 2 }, cle: 'PB4' },
      { t: 'dit', qui: 'barnabe', texte: 'Moi ? Je n’écris pas en violet.', emotion: { nom: 'surprise', force: 1, nuance: 'un peu vexé' }, cle: 'B8a' },
      { t: 'temps', montre: 'il regarde la lettre de près' },
      { t: 'dit', qui: 'barnabe', texte: 'Mais celui qui t’a écrit savait que j’étais coincé ici.', emotion: { nom: 'curiosite', force: 1, nuance: 'songeur' }, cle: 'B8b' },
      { t: 'dit', qui: 'barnabe', texte: '… Merci d’être venue. Hmpf.', emotion: { nom: 'tendresse', force: 1, nuance: 'ému, se reprend avec « Hmpf »' }, cle: 'B9' },
      { t: 'temps', montre: 'il tend la sacoche' },
      { t: 'dit', qui: 'plume', texte: 'Il me tend sa sacoche. Touche-la pour la prendre !', emotion: { nom: 'calme', force: 1 }, consigne: true, cle: 'R10' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'bureau',
        issues: [{ id: 'prise', montre: 'Plume met la sacoche en bandoulière', effets: [{ donner: 'sacoche' }, { donner: 'carnet-de-la-fete' }, { evenement: 'sacoche.recue' }] }],
      },
      { t: 'dit', qui: 'barnabe', texte: 'La Grande Lanterne est fendue. Pour la fête, il faudra une lumière, un gâteau, de la musique et des invités.', emotion: { nom: 'inquietude', force: 1 } },
      { t: 'temps', montre: 'il ouvre le carnet de la fête : quatre cases vides' },
    ],
  },
  trier(1, 'lettre.l1'),
  trier(2, 'lettre.l2', 'trier.l1'),
  trier(3, 'lettre.l3', 'trier.l2'),
  {
    id: 'fin-du-tri',
    tranche: T,
    lieu: 'village.poste',
    fois: 'une',
    si: { joue: 'trier.l3' },
    pas: [
      // Margot a suivi les lettres depuis le quai (R8a) : elle passe en volant par la porte ouverte, sans se poser,
      // parce qu'elle court encore après la dernière ; c'est pour cela qu'elle écrit (validé par Jérémie le 21/12 à 15 h 09).
      { t: 'dit', qui: 'barnabe', texte: 'Pas mal. Le vent a emporté les autres.', emotion: { nom: 'fierte', force: 1, nuance: 'compliment caché' } },
      { t: 'dit', qui: 'plume', texte: 'Je les ai vues voler ! Margot les a suivies !', emotion: { nom: 'enthousiasme', force: 2 }, cle: 'V0' },
      { t: 'temps', montre: 'Margot entre en volant par la porte ouverte, sans se poser' },
      { t: 'dit', qui: 'margot', texte: 'Je ne peux pas m’arrêter, il y en a une qui file vers le port ! Tout est dans mon mot !', emotion: { nom: 'enthousiasme', force: 2, nuance: 'essoufflée, en vol' }, cle: 'V1' },
      { t: 'temps', montre: 'le mot tombe de son bec ; Margot repart par la porte' },
      { t: 'dit', qui: 'plume', texte: 'Un mot de Margot ! Lis-le : où sont les lettres envolées ?', emotion: { nom: 'curiosite', force: 2 }, consigne: true, cle: 'V2' },
      { t: 'defi', defi: 'indices-de-margot' },
      { t: 'effets', effets: [{ donner: 'lettre.l1' }, { donner: 'lettre.l2' }, { donner: 'lettre.l3' }, { apprendre: 'indices-de-margot.lus' }] },
    ],
  },
  {
    id: 'colis-de-milo',
    tranche: T,
    lieu: 'village.poste',
    fois: 'une',
    // C'est Barnabé qui dicte le mot.
    ancre: 'barnabe',
    si: { evenement: 'sacoche.recue' },
    pas: [
      { t: 'temps', montre: 'Barnabé dicte le mot à écrire sur l’étiquette du colis' },
      { t: 'defi', defi: 'colis-de-milo' },
      { t: 'a-ecrire', quoi: 'ce que devient le colis de Milo une fois l’étiquette écrite' },
      { t: 'effets', effets: [{ evenement: 'colis.etiquete' }] },
    ],
  },
  // Les lettres envolées.
  {
    id: 'lettre-sous-le-banc',
    tranche: T,
    lieu: 'village.place',
    fois: 'une',
    // Le banc devient touchable quand l'enfant a lu l'indice.
    si: { sait: 'indices-de-margot.lus' },
    pas: [
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'banc',
        // Le geste répond au mot de Margot : il reste sous les yeux (« Relis le mot de Margot »).
        defi: 'indices-de-margot',
        issues: [
          { id: 'dessous', montre: 'Plume se penche, regarde dessous, attrape la lettre', dit: { qui: 'plume', texte: 'Une lettre ! Elle était bien cachée.', emotion: { nom: 'joie', force: 2 }, cle: 'V4' }, effets: [{ donner: 'lettre.l4' }] },
          { id: 'ailleurs', aide: true, montre: 'Plume regarde derrière le banc ou la fontaine : rien', dit: { qui: 'plume', texte: 'Relis le mot de Margot.', emotion: { nom: 'calme', force: 1 } } },
        ],
      },
    ],
  },
  { ...trouver('lettre-du-tilleul', 'village.rue-de-mirabou', 'tilleul', 'lettre.l5', 'Plume fait un petit vol et attrape la lettre coincée', { cle: 'V6', texte: 'Oh ! Une lettre tout en haut de l’arbre. Je m’envole !', emotion: { nom: 'enthousiasme', force: 2 } }), si: { tous: [{ evenement: 'sacoche.recue' }, { capacite: 'petit-vol' }] } },
  trouver('lettre-de-la-fenetre', 'village.boulangerie', 'fenetre', 'lettre-recette', 'Plume prend la lettre posée sur le rebord de la fenêtre', { cle: 'V13', texte: 'Une lettre sur le rebord de la fenêtre !', emotion: { nom: 'surprise', force: 1 } }),
  // Les fiches disent « entre les caisses » ici, et « entre les sacs du port » dans l'indice de Margot.
  trouver('lettre-des-caisses', 'port.quai', 'caisses', 'lettre.l7', 'Plume trouve une lettre entre les caisses du quai', { cle: 'V15', texte: 'Une lettre, coincée entre les caisses !', emotion: { nom: 'joie', force: 2 } }),
  trouver('lettre-du-filet', 'port.bout-du-quai', 'filet-de-peche', 'lettre.l8', 'Plume dégage la lettre prise dans le filet', { cle: 'V16', texte: 'Une lettre prise dans le filet ! Doucement…', emotion: { nom: 'determination', force: 1, nuance: 'concentrée, à mi-voix' } }),
  // Livrer dans la rue.
  livrer('lettre.l1', [], 'merci.l1'),
  livrer('lettre.l2', [], 'merci.l2'),
  livrer('lettre.l3', [], 'merci.l3'),
  livrer('lettre.l4'),
  {
    ...livrer('lettre.l5'),
    // Lucie offre une pomme (elle servira à attirer Chevrette, plus tard).
    pas: livrer('lettre.l5').pas.map((p) =>
      p.t === 'geste' ? { ...p, issues: p.issues.map((o) => (o.id === 'bonne-boite' ? { ...o, effets: [...(o.effets ?? []), { donner: 'pomme' }] } : o)) } : p,
    ),
  },
  // En main propre.
  {
    id: 'remettre.recette',
    tranche: T,
    lieu: ['village.boulangerie', 'village.place'],
    fois: 'une',
    si: { tous: [{ possede: 'lettre-recette' }, { present: 'rosalie' }] },
    pas: [
      {
        t: 'geste',
        geste: 'glisser',
        // En main propre : Rosalie est à la boulangerie le jour, sur la place le soir.
        sur: 'rosalie',
        objet: 'lettre-recette',
        issues: [
          {
            id: 'donnee',
            montre: 'la recette de sa grand-mère',
            effets: [{ retirer: 'lettre-recette' }, { mettre: 'rosalie.a-retrouve-sa-recette', a: true }, { evenement: 'recette.rendue' }, { evenement: 'lettre.livree', avec: { lettre: 'lettre-recette', habitant: 'rosalie' } }],
          },
        ],
      },
      { t: 'dit', qui: 'rosalie', texte: 'La recette de ma grand-mère ! Je la croyais perdue… Ce soir, je fais son gâteau au miel. Tu en auras une part !', emotion: { nom: 'joie', force: 3, nuance: 'ému aux larmes' }, cle: 'V14' },
    ],
  },
  {
    id: 'remettre.l7',
    tranche: T,
    lieu: 'village.poste',
    fois: 'une',
    si: { possede: 'lettre.l7' },
    pas: [
      { t: 'geste', geste: 'glisser', sur: 'bureau', objet: 'lettre.l7', issues: [{ id: 'donnee', montre: 'une invitation de sa sœur : Barnabé sourit pour la première fois', effets: [{ retirer: 'lettre.l7' }, { evenement: 'lettre.livree', avec: { lettre: 'lettre.l7', habitant: 'barnabe' } }] }] },
      { t: 'dit', qui: 'barnabe', texte: 'Ma sœur… Elle m’invite chez elle. Hmpf. Ça fait longtemps. … Merci, Plume.', emotion: { nom: 'tendresse', force: 2, nuance: 'ému, voix qui tremble' }, cle: 'V18' },
    ],
  },
  {
    id: 'remettre.l8',
    tranche: T,
    lieu: 'port.bout-du-quai',
    fois: 'une',
    si: { possede: 'lettre.l8' },
    pas: [
      {
        t: 'geste',
        geste: 'glisser',
        sur: 'banc-du-capitaine',
        objet: 'lettre.l8',
        issues: [
          {
            id: 'donnee',
            montre: 'des nouvelles de son vieil ami ; il donne une corde',
            effets: [{ retirer: 'lettre.l8' }, { mettre: 'capitaine.a-des-nouvelles', a: true }, { donner: 'corde' }, { evenement: 'lettre.livree', avec: { lettre: 'lettre.l8', habitant: 'capitaine' } }],
          },
        ],
      },
      { t: 'dit', qui: 'capitaine', texte: 'Des nouvelles… de mon vieil ami. On a navigué ensemble… il y a si longtemps. Tiens, petite. Une bonne corde, ça sert toujours.', emotion: { nom: 'tristesse', force: 1, nuance: 'nostalgique, lent, puis tendre' }, cle: 'V17' },
    ],
  },
  {
    // L'enfant dit lui-même que sa tournée est finie (Jérémie, 21/12 : « choix clair écrit avec bouton sur l'écran »),
    // pour ne pas passer à la suite par erreur. « Pas encore » : on ressort, Barnabé redemandera à la visite suivante.
    id: 'tournee-finie',
    tranche: T,
    lieu: 'village.poste',
    fois: 'repetable',
    si: { tous: [TOURNEE_PRETE, { non: TOUT_REMIS }, { non: { sait: 'tournee.finie' } }] },
    pas: [
      // La question en dernier : c'est elle que l'enfant doit entendre en voyant les boutons.
      { t: 'dit', qui: 'plume', texte: 'Il en reste encore à trouver…', emotion: { nom: 'determination', force: 1 }, si: { un: ['lettre-sous-le-banc', 'lettre-du-tilleul', 'lettre-de-la-fenetre', 'lettre-des-caisses', 'lettre-du-filet'].map((m) => ({ non: { joue: m } })) }, cle: 'V18d' },
      ...INDICE_DE_LA_DERNIERE,
      { t: 'dit', qui: 'barnabe', texte: 'Alors, ta tournée est finie ?', emotion: { nom: 'curiosite', force: 1, nuance: 'bourru' }, consigne: true, cle: 'V18c' },
      {
        t: 'choix',
        options: [
          { id: 'fini', bouton: 'Oui, c’est fini !', effets: [{ apprendre: 'tournee.finie' }] },
          { id: 'pas-encore', bouton: 'Pas encore' },
        ],
      },
    ],
  },
  {
    // Plus rien à donner (Jérémie, 23/12 : « pas la peine de demander, mais félicite différemment ») : ni question ni
    // boutons, la casquette suit.
    id: 'tournee-complete',
    tranche: T,
    lieu: 'village.poste',
    fois: 'une',
    si: { tous: [TOURNEE_PRETE, TOUT_REMIS, { non: { sait: 'tournee.finie' } }] },
    pas: [
      { t: 'dit', qui: 'barnabe', texte: 'Toutes les lettres ? Toutes ? Hmpf. Même moi, j’en oubliais toujours une. Bravo, Plume.', emotion: { nom: 'fierte', force: 2, nuance: 'bourru, étonné puis tendre' }, cle: 'V18e' },
      { t: 'effets', effets: [{ apprendre: 'tournee.finie' }] },
    ],
  },
  {
    id: 'fin-du-prologue',
    tranche: T,
    lieu: 'village.poste',
    fois: 'une',
    si: { tous: [{ evenement: 'lettre.livree', min: 5 }, { sait: 'tournee.finie' }] },
    pas: [
      // La casquette (validé par Jérémie, 21/12) : Barnabé, plâtré, ne peut pas se lever ; Plume ouvre le tiroir pour lui.
      { t: 'dit', qui: 'barnabe', texte: 'Plume… Ouvre le tiroir du casier, s’il te plaît.', consigne: true, emotion: { nom: 'gene', force: 1, nuance: 'bourru, demande un service' }, cle: 'C1' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'tiroir-du-casier',
        issues: [{ id: 'ouvert', montre: 'Plume ouvre le tiroir, en sort une vieille casquette poussiéreuse et la donne à Barnabé' }],
      },
      { t: 'temps', montre: 'Barnabé tourne la casquette dans ses mains et souffle la poussière' },
      { t: 'dit', qui: 'barnabe', texte: 'Je l’ai portée quarante ans. Sous le vent, sous la pluie… pour chaque lettre.', emotion: { nom: 'tendresse', force: 2, nuance: 'nostalgique, à mi-voix' }, cle: 'C2' },
      { t: 'dit', qui: 'barnabe', texte: 'Avec ma jambe, je ne peux plus faire la tournée. Toi, tu l’as faite comme une vraie factrice. Hmpf. Elle est à toi.', emotion: { nom: 'fierte', force: 2, nuance: 'bourru, ému, cache son émotion' }, cle: 'C3' },
      { t: 'temps', montre: 'Plume se penche ; Barnabé lui pose la casquette sur la tête' },
      { t: 'dit', qui: 'barnabe', texte: 'Elle est un peu grande. Tu grandiras dedans.', emotion: { nom: 'tendresse', force: 1, nuance: 'bourru, cache son émotion' }, cle: 'C4' },
      { t: 'dit', qui: 'plume', texte: 'Merci, Barnabé. J’en prendrai soin.', emotion: { nom: 'tendresse', force: 2, nuance: 'émue' }, cle: 'C5' },
      { t: 'dit', qui: 'barnabe', texte: 'Demain, il y a du courrier pour l’autre rive… mais le pont est tombé.', emotion: { nom: 'inquietude', force: 1 } },
      // Les deux lettres de la rive est, données ici (critique du jeu, lot CR7) : la raison de traverser. Texte validé par
      // Jérémie le 22/12 (texte 49).
      { t: 'dit', qui: 'barnabe', texte: 'Deux lettres pour l’autre rive. Garde-les bien au sec.', emotion: { nom: 'calme', force: 1, nuance: 'bourru, tend les deux lettres' }, cle: 'C6' },
      // Plus de choix (Jérémie, 23/12 : « Plus le choix, il est l'heure de dormir, mais c'est l'enfant qui va trouver
      // l'auberge sur la place, où il est accueilli »). Le soir tombe ; le but suivant (BUTS_PROLOGUE, G7) dit où aller.
      { t: 'dit', qui: 'plume', texte: 'Quelle journée ! Il est l’heure de dormir.', emotion: { nom: 'joie', force: 1, nuance: 'un peu fatiguée' }, cle: 'V19' },
      { t: 'effets', effets: [...DEUX_LETTRES, { attendre: 'soir' }] },
    ],
  },
  {
    // L'enfant a trouvé l'auberge : AUBERGISTE l'accueille. C'est ici que le prologue finit et que la nuit passe.
    id: 'a-l-auberge',
    tranche: T,
    lieu: 'village.place',
    fois: 'une',
    si: HEURE_DE_DORMIR,
    pas: [
      { t: 'geste', geste: 'toucher', sur: 'auberge', issues: [{ id: 'trouvee', montre: 'Plume va à la porte de l’auberge ; on l’attend sur le seuil' }] },
      { t: 'dit', qui: AUBERGISTE, texte: 'Bonsoir ! Entre vite, il fait bon ici. Ton lit est prêt.', emotion: { nom: 'tendresse', force: 2, nuance: 'chaleureuse, voix du soir' }, cle: 'AU1' },
      { t: 'dit', qui: AUBERGISTE, texte: 'Notre chambre est à l’étage. Avec sa jambe, Barnabé ne peut pas monter : il dort à la poste.', emotion: { nom: 'tendresse', force: 1 }, cle: 'AU1b' },
      { t: 'dit', qui: AUBERGISTE, texte: 'Sans ses ronflements, c’est trop calme ici !', emotion: { nom: 'malice', force: 2, nuance: 'taquine, tendre' }, cle: 'AU1c' },
      { t: 'dit', qui: 'plume', texte: 'Merci ! Je dors déjà debout…', emotion: { nom: 'joie', force: 1, nuance: 'bâille' }, cle: 'AU2' },
      { t: 'temps', montre: 'Plume entre à l’auberge' },
      { t: 'effets', effets: [{ recompense: 'fin-du-prologue' }, { mettre: 'prologue', a: 'fini' }, { evenement: 'prologue.fini', public: true }, { dormir: true }] },
    ],
  },
  {
    id: 'gazette-1',
    tranche: T,
    lieu: 'village.place',
    fois: 'une',
    ancre: 'panneau-d-affichage',
    // Le matin qui suit la fin du prologue (ou plus tard).
    si: { fait: 'prologue', vaut: 'fini', depuisNuits: 1 },
    pas: [
      { t: 'temps', montre: 'la première gazette de Margot est affichée ; Plume s’approche, la regarde' },
      { t: 'defi', defi: 'gazette-1' },
      { t: 'dit', qui: 'plume', texte: 'Qu’est-ce qui est tombé ?', emotion: { nom: 'curiosite', force: 2 }, consigne: true, cle: 'GZ1' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'panneau-d-affichage',
        defi: 'gazette-1',
        issues: [
          { id: 'pont', montre: 'le dessin du pont tombé' },
          { id: 'phare', aide: true, montre: 'Plume regarde encore la gazette' },
          { id: 'poste', aide: true, montre: 'Plume regarde encore la gazette' },
        ],
      },
      { t: 'dit', qui: 'plume', texte: 'Le pont est tombé… Viens, on va voir !', emotion: { nom: 'surprise', force: 2, nuance: 'inquiète' }, consigne: true, cle: 'GZ2' },
      { t: 'effets', effets: [{ evenement: 'gazette.lue', avec: { numero: '1' } }, { apprendre: 'piste.bateau' }, { apprendre: 'piste.radeau' }] },
    ],
  },
]

const P3_VIOLETTE = 'Viens vite à Mirabou. On a besoin de quelqu’un qui sait lire et qui a bon cœur.'
const GRANDE_NOUVELLE = 'Grande nouvelle : une chouette porte le courrier ! Elle a déjà rendu le sourire à Barnabé. Mauvaise nouvelle : le pont du moulin est tombé. Augustin est très triste.'
const POUR_LA_FETE = 'La fête est pour bientôt : il faut une lumière, un gâteau, de la musique et des invités.'

export const DEFIS_PROLOGUE: Defi[] = [
  {
    id: 'lettre-violette-1',
    tranche: T,
    but: 'lecture d’accroche, sans piège : Plume la lit avec l’enfant, mot à mot',
    attendu: { type: 'accompagne' },
    consigne: ECRITURE_DE_BERENICE,
    reponse: 'aucune',
    mots: ['Mirabou'],
    constantes: ['Mirabou', 'besoin'],
    horsSocle: ['Viens', 'besoin'],
    versions: {
      P1: { texte: 'Viens à Mirabou. On a besoin de toi.' },
      P3: { texte: P3_VIOLETTE },
      P5: { texte: `${P3_VIOLETTE} Ne cherche pas qui je suis. Pas encore.` },
    },
  },
  {
    id: 'nom-sur-enveloppe',
    tranche: T,
    but: 'mettre chaque lettre au bon endroit, sans jamais comparer deux écritures identiques',
    // Les lettres trouvées hors de la rue portent aussi un nom (retour de Jérémie le 21/12 : enveloppes sans nom).
    attendu: { type: 'par-objet', reponses: { 'lettre.l1': 'mila', 'lettre.l2': 'lucien', 'lettre.l3': 'hector', 'lettre.l4': 'milo', 'lettre.l5': 'lucie', 'lettre.l7': 'barnabe', 'lettre.l8': 'capitaine', 'lettre-recette': 'rosalie' } },
    consigne: 'attachee',
    reponse: 'etiquette-imprimerie',
    mots: ['Mila', 'Milo', 'Hector', 'Lucie', 'Lucien', 'Rosalie', 'Augustin', 'Firmin'],
    // 19/12 : Rosalie, Lucie et Lucien étaient hors socle (s = [z], c devant i inconnus). Depuis le 21/12, les
    // fiches sons de l'école apportent ces écritures en lecture : ils redeviennent des mots du socle.
    erreurs: ['confusion de voyelle (Mila/Milo, la piste occitane du « o »)'],
    versions: {
      P1: { parObjet: { 'lettre.l1': 'Mila', 'lettre.l2': 'Lucien', 'lettre.l3': 'Hector', 'lettre.l4': 'Milo', 'lettre.l5': 'Lucie', 'lettre.l7': 'Barnabé', 'lettre.l8': 'Capitaine Écaille', 'lettre-recette': 'Rosalie' } },
      P3: { parObjet: { 'lettre.l2': 'Lucien Loir, 4 rue de Mirabou' }, aEcrire: 'nom et adresse des enveloppes de Mila, Hector, Milo et Lucie (seule celle de Lucien est écrite)' },
      P5: { parObjet: { 'lettre.l2': 'Pour le frère de Lucie', 'lettre.l1': 'Pour la sœur jumelle de Milo' }, aEcrire: 'enveloppes à déduction pour Hector, Milo et Lucie (seules celles de Lucien et Mila sont écrites)' },
    },
  },
  {
    id: 'indices-de-margot',
    tranche: T,
    but: 'trouver les lettres envolées (à partir du palier 2, remettre d’abord les morceaux du mot dans l’ordre)',
    attendu: { type: 'lieu', valeur: ['village.place'] },
    consigne: 'imprimerie',
    reponse: 'geste',
    mots: ['lettre', 'sous', 'banc', 'place', 'grand', 'arbre', 'rue', 'port', 'sacs'],
    constantes: ['sous le banc'],
    erreurs: ['négation (« pas sous celui du port »)', 'lieu mal lu'],
    versions: {
      // « Une autre est au port » : la piste de la lettre de Barnabé dès le premier palier (Jérémie, 21/12).
      P1: { texte: 'Une lettre est sous le banc. Une autre est au port.' },
      P3: { texte: 'Une lettre est sous le banc de la place. Une autre est dans le grand arbre de la rue. La dernière est au port.' },
      P5: { texte: 'La lettre de Milo est sous le banc de la place, pas sous celui du port. Celle de Lucie s’est envolée dans le grand arbre de la rue. Et une lettre pour toi, Barnabé, est tombée entre les sacs du port.' },
    },
  },
  {
    id: 'colis-de-milo',
    tranche: T,
    but: 'écrire sur l’étiquette le mot dicté par Barnabé (un mot d’une dictée réussie à deux étoiles, les moins sûrs d’abord)',
    attendu: { type: 'ecrire-mot-dicte' },
    consigne: 'dite',
    reponse: 'ecrite',
    facultatif: true,
    versions: {},
  },
  {
    id: 'gazette-1',
    tranche: T,
    but: 'lire le premier journal de Margot, qui parle de Plume et donne les pistes pour traverser',
    // Plume demande : « Qu'est-ce qui est tombé ? » ; l'enfant touche une image.
    attendu: { type: 'un', parmi: ['pont', 'phare', 'poste'], bon: 'pont' },
    consigne: 'imprimerie',
    reponse: 'image',
    constantes: ['chouette', 'pont'],
    versions: {
      // Textes 54 à 56, validés par Jérémie le 22/12.
      P1: { texte: 'Une chouette est arrivée. Elle porte le courrier. Le pont est tombé ! La fête est pour bientôt.' },
      P3: { texte: `${GRANDE_NOUVELLE} ${POUR_LA_FETE}` },
      P5: { texte: `${GRANDE_NOUVELLE} Les castors disent qu’ils peuvent tout réparer. Les écureuils dessinent un radeau. Et Ondine répète que son bateau peut faire le tour par la mer, à marée haute. Mais qui écoutera Ondine ? ${POUR_LA_FETE} Et toi, qu’est-ce que tu apportes ?` },
    },
  },
]
