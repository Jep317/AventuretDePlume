import type { Emotion } from '../noyau/emotions'
import type { Condition, Defi, Effet, Element, FaitDef, Issue, Moment, Pas, Personnage, VueDef } from '../noyau/types'

/**
 * La nuit de tempête (lot TM, 21/12 ; simplifiée au lot CR3, 22/12). Préparation validée par Jérémie le 21/12 (Q1-Q3, Q5-Q7) :
 * - l'alerte vient du baromètre (rive-est.ts, `tempete.annoncee`) ; le retour à la poste est une courte cinématique,
 *   quelle que soit la traversée ; la nuit se joue depuis la poste (quartier général, Barnabé plâtré, grand plan de l'île) ;
 * - Plume pose les portraits des aides sur le plan ; trois veilles ; à chacune, Margot apporte une nouvelle (à lire),
 *   repart, et Plume va au lieu que le message dit (23/12), y fait sa tâche, puis revient ; entre deux veilles, on
 *   propose de changer l'équipe seulement si un lieu où elle est allée n'a pas assez d'aide ;
 * - voie A : le danger à la rivière, c'est la hutte inondée ; voie B : le grand barrage tient ou cède (le lac baisse) ;
 * - au matin, chaque poste est protégé ou abîmé, jamais puni : deux suites de même valeur, figées pour toujours.
 *
 * NUIT SIMPLIFIÉE (critique du 22/12, décisions D1 et D4 de Jérémie ; textes 1 à 48 relus : « Merge tout ») :
 * - CINQ aides, toujours là, même fâchés : le Capitaine, Hector, Bérénice (elle vient s'abriter à la poste), Augustin
 *   et Firmin ; Ondine, Rosalie et Lola sont celles qui appellent (le nom ne donne pas la réponse : il faut lire) ;
 * - TROIS lieux sur le plan, ceux où Plume va : le port, la boulangerie, la rivière. Chacun a son petit mot d'appel ;
 *   chaque aide a son mot très court (ce qu'il sait faire, ce qu'il ne sait pas faire) ;
 * - un lieu est protégé s'il a quelqu'un qui sait faire et assez de monde (`MAINS` ; Plume compte là où elle est venue) :
 *   8 paires d'ailes et de pattes en tout, cinq aides et trois veilles : les trois lieux peuvent TOUS être sauvés si
 *   l'enfant lit bien et si Plume va partout ;
 * - l'alpage et l'observatoire ne sont plus sur le plan : Margot ne peut prévenir que Gisèle OU le professeur (deux
 *   boutons) ; « on ne peut pas tout sauver » (règle du 21/12) tient là, sauf si l'hirondelle a porté le mot tout droit à
 *   Margot (rive-est.ts, `tempete.mot`) : elle a alors le temps de prévenir les deux (Jérémie, 22/12) ;
 * - la vieille remise suit le sort du port.
 * Chaque poste protégé OU abîmé ouvre une suite à lui (une piste, un objet, une quête), jamais la même chose deux fois.
 * Toute la règle d'une nuit tient dans les tableaux ci-dessous. Réconciliations personnalisées (Q4) : plus bas.
 * La voix ne lit jamais un texte à lire (appels, mots des aides, nouvelles de Margot, nœud, gazette).
 */
const A = 2

// ─── La règle de la nuit ──────────────────────────────────────────
export const POSTES = ['port', 'remise', 'boulangerie', 'riviere', 'alpage', 'observatoire'] as const
export type Poste = (typeof POSTES)[number]

/** Les lieux du plan : ceux où l'on pose les portraits, et où Plume va elle-même pendant une veille. */
const POSTES_DE_PLUME = {
  port: { lieu: 'port.ponton', sur: 'bitte-d-amarrage', geste: 'tourner' },
  boulangerie: { lieu: 'village.boulangerie', sur: 'volets', geste: 'toucher' },
  riviere: { lieu: 'riviere.hutte', sur: 'grosse-branche', geste: 'toucher' },
} as const
type PosteDePlume = keyof typeof POSTES_DE_PLUME
const LIEUX = Object.keys(POSTES_DE_PLUME) as PosteDePlume[]
/** Là-haut : Margot prévient l'un ou l'autre. */
const LA_HAUT = { alpage: 'Gisèle, à l’alpage', observatoire: 'Le professeur, à l’observatoire' } as const
type LaHaut = keyof typeof LA_HAUT

const voie = (v: string): Condition => ({ fait: 'riviere.voie', vaut: v })
const place = (aide: string) => `tempete.place.${aide}`

/**
 * Les cinq aides (un portrait chacun). `qui` : le personnage ; `sait` : ce qu'il sait faire ; `mot` : son mot, à LIRE
 * (texte relu, n° 4 à 8) ; `lieu` : là où son mot l'envoie ; `surPlace` : ce qu'il dit quand Plume arrive (n° 31 à 35).
 */
interface Aide { qui: string; nom: string; sait: string[]; lieu: PosteDePlume; mot: string; surPlace: string; emotion: Emotion }
const AIDES: Record<string, Aide> = {
  capitaine: { qui: 'capitaine', nom: 'Capitaine Écaille', sait: ['noeuds'], lieu: 'port', mot: 'J’attache bien les cordes. Je marche à petits pas.', surPlace: 'Doucement, petite… Une corde, ça se respecte.', emotion: { nom: 'tendresse', force: 1, nuance: 'lent, sûr de lui' } },
  hector: { qui: 'hector', nom: 'Hector', sait: ['en-haut'], lieu: 'boulangerie', mot: 'J’attrape tout, même en haut. Je n’aime pas la boue.', surPlace: 'D’ici, j’attrape le volet. Et je reste très digne.', emotion: { nom: 'fierte', force: 2, nuance: 'digne, trempé' } },
  berenice: { qui: 'mamie-berenice', nom: 'Bérénice', sait: ['dans-le-noir'], lieu: 'boulangerie', mot: 'Je vais bien dans le noir. Je ne vois pas de loin.', surPlace: 'Écoute… Ça grince, là-haut !', emotion: { nom: 'tendresse', force: 1, nuance: 'écoute, la main en cornet' } },
  augustin: { qui: 'augustin', nom: 'Augustin', sait: ['tirer'], lieu: 'riviere', mot: 'Je tire très fort. Je ne sais pas nager.', surPlace: 'Un, deux, trois… Tirez !', emotion: { nom: 'determination', force: 3 } },
  firmin: { qui: 'firmin', nom: 'Firmin', sait: ['bois', 'nager'], lieu: 'riviere', mot: 'Je nage et je coupe le bois. J’ai peur en haut.', surPlace: 'Cette branche ? En une minute, c’est réglé !', emotion: { nom: 'fierte', force: 2, nuance: 'vantard' } },
}
/** Les aides de la nuit à dix (avant le 22/12) : leurs faits restent, pour les parties déjà enregistrées. */
const ANCIENS_AIDES = ['rosalie', 'ondine', 'perle', 'lola', 'castors', 'ecureuils']

/** Les petits mots d'appel, à LIRE (n° 1 à 3) : qui appelle, et ce qu'il faut. */
const APPELS: Record<PosteDePlume, { de: string; texte: string }> = {
  port: { de: 'Ondine', texte: 'Le bateau tire sur sa corde ! Il faut bien l’attacher.' },
  boulangerie: { de: 'Rosalie', texte: 'Il fait tout noir ici ! Un volet claque, tout en haut.' },
  riviere: { de: 'Lola', texte: 'Une grosse branche arrive sur l’eau ! Il faut tirer fort.' },
}

/** Ce dont chaque lieu a besoin : au moins un aide qui sait faire l'une de ces choses, et assez de monde (`MAINS`). */
const BESOINS: Record<PosteDePlume, string[]> = {
  port: ['noeuds'],
  // Le volet est à l'étage : sans quelqu'un qui attrape tout là-haut, personne ne l'arrête (Jérémie, 23/12 : « le héron doit
  // être utile »). Bérénice aide dans le noir (elle entend d'où ça vient) et fait nombre, mais ne remplace pas Hector.
  boulangerie: ['en-haut'],
  riviere: ['tirer', 'bois'],
}

/**
 * Combien il faut être à chaque lieu (Plume compte pour une, là où elle est venue pendant une veille). 8 en tout : cinq
 * aides et trois veilles de Plume. Tout peut être sauvé, tout juste : chacun à sa place, et Plume partout.
 */
const MAINS: Record<PosteDePlume, number> = { port: 2, boulangerie: 3, riviere: 3 }

/** Ceux qui se disputent s'ils sont au même poste sans Plume. */
const FACHES: { a: string; b: string; si: Condition }[] = [{ a: 'augustin', b: 'firmin', si: { non: { fait: 'voisins.reconcilies' } } }]

export const TEMPETE = { POSTES, POSTES_DE_PLUME, LIEUX, LA_HAUT, AIDES, APPELS, BESOINS, MAINS, FACHES }

// ─── Les faits et les vues ──────────────────────────────────────────
const plumeAAide = (p: string) => `tempete.plume-a-aide.${p}`
const bilan = (p: string) => `tempete.bilan.${p}`
const resultat = (p: string) => `tempete.resultat.${p}`
const ici = (aide: string, p: string): Condition => ({ fait: place(aide), vaut: p })
const quelquUn = (p: string): Condition => ({ un: Object.keys(AIDES).map((a) => ici(a, p)) })
const dispute = (p: string): Condition => ({ un: FACHES.map((f) => ({ tous: [f.si, ici(f.a, p), ici(f.b, p)] })) })
const sait = (p: PosteDePlume): Condition => ({ un: Object.entries(AIDES).filter(([, x]) => x.sait.some((s) => BESOINS[p].includes(s))).map(([a]) => ici(a, p)) })

export const FAITS_TEMPETE: FaitDef[] = [
  // La nuit commence au retour à la poste, finit au matin d'après ; ni l'un ni l'autre ne se défait.
  { id: 'tempete.commencee', valeurs: 'oui-non', depart: false, definitif: [true] },
  { id: 'tempete.passee', valeurs: 'oui-non', depart: false, definitif: [true] },
  { id: 'tempete.veilles', valeurs: 'nombre', depart: 0 },
  // Où Plume est partie pour la veille en cours (« aucun » : au quartier général).
  { id: 'tempete.plume', valeurs: ['aucun', ...LIEUX], depart: 'aucun' },
  ...LIEUX.map((p): FaitDef => ({ id: plumeAAide(p), valeurs: 'oui-non', depart: false })),
  // Où chaque portrait est posé. (Les lieux d'avant restent des valeurs possibles : parties enregistrées avant le 22/12.)
  ...[...Object.keys(AIDES), ...ANCIENS_AIDES].map((a): FaitDef => ({ id: place(a), valeurs: ['aucun', ...POSTES], depart: 'aucun' })),
  // Là-haut, Margot n'a que deux ailes : elle prévient Gisèle (l'alpage) ou le professeur (l'observatoire).
  { id: 'tempete.prevenu', valeurs: ['aucun', ...Object.keys(LA_HAUT), 'les-deux'], depart: 'aucun', definitif: [...Object.keys(LA_HAUT), 'les-deux'] },
  // À qui l'hirondelle a porté le mot de Plume (« aucun » : pas de mot, ou une partie d'avant le 22/12 au soir).
  { id: 'tempete.mot', valeurs: ['aucun', 'margot', 'ondine', 'rosalie'], depart: 'aucun', definitif: ['margot', 'ondine', 'rosalie'] },
  // Le passé ne change plus : figés au matin.
  ...POSTES.map((p): FaitDef => ({ id: bilan(p), valeurs: ['aucun', 'protege', 'abime'], depart: 'aucun', definitif: ['protege', 'abime'], pourLaFete: true })),
  // Figé au matin : les deux fâchés ont travaillé ensemble, avec Plume venue à leur poste (réconciliations, Q4).
  { id: 'tempete.voisins-ensemble', valeurs: 'oui-non', depart: false, definitif: [true], libelle: 'Augustin et Firmin ont travaillé ensemble pendant la tempête' },
  // (Nuit à dix aides, avant le 22/12 : Perle n'est plus une aide ; le fait reste pour les parties enregistrées.)
  { id: 'tempete.loutres-ensemble', valeurs: 'oui-non', depart: false, definitif: [true], libelle: 'Ondine et Perle ont amarré le bateau ensemble pendant la tempête' },
  // La réconciliation de la tempête (C, D, E sans le vieux plan) : les poutres partagées, sans le chenal du vieux plan.
  { id: 'riviere.sans-chenal', valeurs: 'oui-non', depart: false, definitif: [true], libelle: 'Augustin et Firmin se sont réconciliés après la tempête' },
]

/** Au moins `n` de ces conditions sont vraies. */
function auMoins(n: number, cs: Condition[]): Condition {
  const combis = (k: number, de: number): Condition[][] => (k === 0 ? [[]] : cs.slice(de).flatMap((c, i) => combis(k - 1, de + i + 1).map((r) => [c, ...r])))
  return { un: combis(n, 0).map((t) => ({ tous: t })) }
}
const plumeVenue = (p: PosteDePlume): Condition => ({ fait: plumeAAide(p) })
/** L'équipe posée là suffit, une fois Plume venue. */
const equipeBonne = (p: PosteDePlume): Condition => ({ tous: [sait(p), auMoins(MAINS[p] - 1, Object.keys(AIDES).map((a) => ici(a, p)))] })
/** Ceux qui comptent à un lieu : les aides posés là, et Plume si elle y est venue. */
const mains = (p: PosteDePlume): Condition[] => [...Object.keys(AIDES).map((a) => ici(a, p)), plumeVenue(p)]

/**
 * Le résultat d'un lieu du plan : deux fâchés ensemble sans Plume → abîmé (avec elle, ils travaillent ensemble) ;
 * quelqu'un qui sait faire, et assez de monde → protégé ; sinon abîmé. La remise suit le port.
 */
const reglesDuLieu = (p: PosteDePlume): VueDef['regles'] => [
  { si: { tous: [dispute(p), { non: plumeVenue(p) }] }, vaut: 'abime' },
  { si: { tous: [sait(p), auMoins(MAINS[p], mains(p))] }, vaut: 'protege' },
]
const LIEU_DU_POSTE: Partial<Record<Poste, PosteDePlume>> = { port: 'port', remise: 'port', boulangerie: 'boulangerie', riviere: 'riviere' }
/** Les messages de Margot, à LIRE : une seule phrase, qui dit ce qui se passe et pas où (Jérémie, 26/12 : le mot à lire était
 *  aussi sur le bouton). L'enfant l'a déjà lu dans les petits mots d'appel ; chaque phrase ne va qu'à un lieu (« sur l'eau »
 *  irait aussi au port : la branche menace donc la hutte). Un prénom seul ne suffit pas à trouver le lieu, tous les enfants ne
 *  les retiennent pas : le message dit ce qu’on y fait ou qui y vit (Jérémie, 26/12). */
const NOUVELLES: Record<PosteDePlume | 'tout-tient', string> = {
  riviere: 'Une branche arrive sur la hutte des castors !',
  port: 'Le bateau tire sur sa corde !',
  boulangerie: 'Un volet claque là où Rosalie fait le pain !',
  'tout-tient': 'Tout tient bon ! Va où tu veux.',
}
/** Où un message envoie Plume (null : partout tient bon, elle va où elle veut). La page s'en sert pour faire relire. */
export const lieuDeLaNouvelle = (n: string): PosteDePlume | null => LIEUX.find((p) => p === n) ?? null
/** Dans cet ordre : la rivière, le port, la boulangerie. */
const ORDRE_DU_PIRE: PosteDePlume[] = ['riviere', 'port', 'boulangerie']

export const VUES_TEMPETE: VueDef[] = [
  ...POSTES.map((p): VueDef => ({
    id: resultat(p),
    valeurs: ['protege', 'abime'],
    regles: LIEU_DU_POSTE[p] ? reglesDuLieu(LIEU_DU_POSTE[p]) : [{ si: { un: [{ fait: 'tempete.prevenu', vaut: p }, { fait: 'tempete.prevenu', vaut: 'les-deux' }] }, vaut: 'protege' }],
    defaut: 'abime',
  })),
  // Le lieu où ça va le plus mal, sinon « aucun ».
  {
    id: 'tempete.pire',
    valeurs: ['aucun', ...LIEUX],
    regles: ORDRE_DU_PIRE.map((p) => ({ si: { vue: resultat(p), vaut: 'abime' }, vaut: p })),
    defaut: 'aucun',
  },
  // Là où Plume est déjà venue sans que cela suffise : l'équipe ne convient pas (Barnabé propose d'en changer).
  {
    id: 'tempete.manque',
    valeurs: ['aucun', ...LIEUX],
    regles: ORDRE_DU_PIRE.map((p) => ({ si: { tous: [plumeVenue(p), { vue: resultat(p), vaut: 'abime' }] }, vaut: p })),
    defaut: 'aucun',
  },
  // Où Margot envoie Plume : d'abord là où même avec elle l'équipe ne suffira pas (on s'en aperçoit tant qu'il reste une
  // veille pour en changer), puis là où il ne manque qu'elle ; y retourner n'ajoute personne : en dernier.
  {
    id: 'tempete.nouvelle',
    valeurs: Object.keys(NOUVELLES),
    regles: [
      ...ORDRE_DU_PIRE.map((p) => ({ si: { tous: [{ non: plumeVenue(p) }, { non: equipeBonne(p) }] }, vaut: p })),
      ...ORDRE_DU_PIRE.map((p) => ({ si: { tous: [{ non: plumeVenue(p) }, { vue: resultat(p), vaut: 'abime' }] }, vaut: p })),
      ...ORDRE_DU_PIRE.map((p) => ({ si: { vue: resultat(p), vaut: 'abime' }, vaut: p })),
    ],
    defaut: 'tout-tient',
  },
]

/**
 * Les suites, une par poste et par issue (jamais la même chose deux fois). Chaque piste ouvre un chapitre plus tard.
 * Poste → [protégé, abîmé].
 */
export const SUITES: Record<Poste, [string, string]> = {
  // Le capitaine garde la lentille dans sa remise : une quête avec lui, plus tard / le toit envolé la découvre tout de suite.
  remise: ['piste.lentille-du-capitaine', 'lentille.trouvee'],
  // Le bateau reste au ponton / il a dérivé jusqu'à la crique de la plage est : le renflouer avec les loutres.
  port: ['bateau.au-ponton', 'piste.bateau-a-la-crique'],
  // Le gâteau de la fête habituel / une autre recette à inventer avec Rosalie.
  boulangerie: ['gateau.habituel', 'recette.a-inventer'],
  // Le barrage ou la hutte tiennent / le lac baisse (voie B) ou la hutte est inondée (les autres voies).
  riviere: ['riviere.a-tenu', 'riviere.a-deborde'],
  // Les brebis sont à l'abri, Gisèle remercie / Chevrette s'échappe : on l'aperçoit chaque jour, retrouvée au sommet.
  alpage: ['chevres.a-l-abri', 'piste.chevrette'],
  // Les miroirs intacts : une lumière rose pour la fête / les éclats : une guirlande qui scintille.
  observatoire: ['lumiere.rose', 'eclats.guirlande'],
}
export const CONNAISSANCES_TEMPETE = [...Object.values(SUITES).flat(), 'germe.hutte-perchee', 'germe.moulin-a-vent']

const enCours: Condition = { tous: [{ fait: 'tempete.commencee' }, { non: { fait: 'tempete.passee' } }] }

// ─── Les éléments ───────────────────────────────────────────────────
const ETIQUETTES: Record<Poste, string> = { port: 'port', remise: 'remise', boulangerie: 'boulangerie', riviere: 'rivière', alpage: 'alpage', observatoire: 'observatoire' }
const A_CE_LIEU: Record<PosteDePlume, string> = { port: 'Au port', boulangerie: 'À la boulangerie', riviere: 'À la rivière' }
const bilanVaut = (p: Poste, v: string): Condition => ({ fait: bilan(p), vaut: v })

export const ELEMENTS_TEMPETE: Element[] = [
  // Le grand plan de l'île, au mur du quartier général : les trois lieux où l'on pose les portraits.
  {
    id: 'plan-de-l-ile',
    lieu: 'village.poste',
    etats: [{ id: 'nuit', si: enCours }, { id: 'range' }],
    emplacements: 'un emplacement par lieu (le port, la boulangerie, la rivière), avec son nom et son mot d’appel ; les portraits des cinq aides en bas, chacun avec son mot',
    gestes: 'toucher un portrait, puis un lieu (ou le reprendre)',
    ecriture: 'imprimerie',
    cases: LIEUX.map((p) => ({ id: p, etiquette: ETIQUETTES[p] })),
  },
  { id: 'porte-de-la-poste', lieu: 'village.poste', etats: [{ id: 'porte' }], gestes: 'toucher pour partir à un poste' },
  // Margot entre par là avec ses nouvelles ; après la première veille, elle y attend qu'on lui dise qui prévenir là-haut.
  { id: 'fenetre-de-la-poste', lieu: 'village.poste', etats: [{ id: 'margot', si: { tous: [enCours, { fait: 'tempete.veilles', min: 1 }, { fait: 'tempete.prevenu', vaut: 'aucun' }] } }, { id: 'fenetre' }], gestes: 'toucher Margot sur le rebord' },
  { id: 'bitte-d-amarrage', lieu: 'port.ponton', etats: [{ id: 'nuit', si: enCours }, { id: 'calme' }], gestes: 'tourner la corde autour (nœud d’amarrage)' },
  {
    id: 'volets',
    lieu: 'village.boulangerie',
    etats: [{ id: 'claquent', si: enCours }, { id: 'accroches', si: bilanVaut('boulangerie', 'protege') }, { id: 'ouverts' }],
    gestes: 'toucher le volet qui claque, à l’étage : Hector l’attrape (sans lui, c’est trop haut)',
  },
  { id: 'corde-du-volet', lieu: 'village.boulangerie', etats: [{ id: 'pend', si: enCours }, { id: 'accrochee', si: bilanVaut('boulangerie', 'protege') }, { id: 'rangee' }], gestes: 'toucher le crochet du mur : Plume y accroche la corde du volet' },
  {
    id: 'grosse-branche',
    lieu: 'riviere.hutte',
    etats: [{ id: 'dans-l-eau', si: enCours }, { id: 'tiree', si: bilanVaut('riviere', 'protege') }, { id: 'absente' }],
    gestes: 'toucher la lanterne : Plume la lève, on y voit, l’équipe tire la branche',
  },
  {
    id: 'vieille-remise',
    lieu: 'port.quai',
    etats: [{ id: 'toit-envole', si: bilanVaut('remise', 'abime') }, { id: 'fermee' }],
    gestes: 'toucher pour regarder dedans (la lentille du vieux phare)',
  },
]

// ─── Les moments ────────────────────────────────────────────────────
const auQG: Condition = { tous: [enCours, { joue: 'le-quartier-general' }, { fait: 'tempete.plume', vaut: 'aucun' }] }

/** Figer le résultat d'un poste au matin. */
const figer = (p: Poste): Effet[] => ['protege', 'abime'].map((v) => ({ si: { vue: resultat(p), vaut: v }, alors: [{ mettre: bilan(p), a: v }] }))

const VIGNETTES: Record<PosteDePlume, { dans: string; tache: string; fait: string }> = {
  port: { dans: 'au ponton, les vagues secouent le bateau des loutres', tache: 'Plume tourne la corde autour de la bitte, comme Ondine l’a dessiné', fait: 'le nœud tient' },
  boulangerie: { dans: 'à la boulangerie, il fait tout noir ; un volet claque à l’étage', tache: 'Hector tient le volet, Plume accroche sa corde au crochet du mur', fait: 'le volet ne claque plus' },
  riviere: { dans: 'à la rivière, une grosse branche fonce vers la hutte', tache: 'Plume lève la lanterne bien haut pendant que l’équipe tire la branche', fait: 'la branche est sur la berge' },
}

/** Ce que disent les aides quand Plume arrive : chacun à sa place, sa réplique ; ailleurs, une seule réplique pour tous
 *  (le premier qui n'est pas à sa place la dit : on comprend, sans être grondé, qu'il serait mieux ailleurs). */
const PAS_A_SA_PLACE = 'Je ne sais pas trop faire ça… Mais je reste avec toi.'
const surPlace = (p: PosteDePlume): Pas[] => {
  const ailleurs = Object.entries(AIDES).filter(([, x]) => x.lieu !== p)
  return [
    ...Object.entries(AIDES).filter(([a, x]) => x.lieu === p && !(p === 'boulangerie' && a === 'hector')).map(([a, x]): Pas => ({ t: 'dit', qui: x.qui, si: ici(a, p), texte: x.surPlace, emotion: x.emotion })),
    ...ailleurs.map(([a, x], i): Pas => ({ t: 'dit', qui: x.qui, si: { tous: [ici(a, p), ...ailleurs.slice(0, i).map(([b]): Condition => ({ non: ici(b, p) }))] }, texte: PAS_A_SA_PLACE, emotion: { nom: 'gene', force: 1, nuance: 'de bonne volonté' } })),
    { t: 'dit', qui: 'plume', si: { non: quelquUn(p) }, texte: 'Il n’y a personne… Alors je fais de mon mieux !', emotion: { nom: 'determination', force: 2, nuance: 'un peu seule' } },
  ]
}

/** À la rivière, avant le geste. PROPOSÉ (23/12), à relire par Jérémie. */
const LANTERNE: Pas[] = [
  { t: 'dit', qui: 'plume', texte: 'Il fait trop noir ! On ne voit plus la branche.', emotion: { nom: 'peur', force: 1 }, cle: 'LA1' },
  { t: 'dit', qui: 'plume', consigne: true, texte: 'Touche ma lanterne : je la lève bien haut !', emotion: { nom: 'determination', force: 2 }, cle: 'LA2' },
]

/** Le nœud d'Ondine (Jérémie, 23/12 : « oui avec des répliques quand on loupe comme dans les autres exos »). Le nombre de
 *  tours n'est jamais dit : on renvoie au mot. PROPOSÉ, à relire en jeu. */
export const PAROLES_NOEUD = {
  annonce: { qui: 'plume', texte: 'Ondine a écrit comment faire le nœud. Lis bien, dans l’ordre !', emotion: { nom: 'determination', force: 1 } },
  geste: { qui: 'plume', texte: 'Je tiens la corde ! Touche le poteau pour faire un tour, et la corde pour tirer.', emotion: { nom: 'determination', force: 1 } },
  relance: { qui: 'plume', texte: 'Relis bien le mot d’Ondine : il dit comment faire le nœud !', emotion: { nom: 'tendresse', force: 1 } },
  trop: { qui: 'plume', texte: 'Oh là là, quel sac de nœuds ! Relis le mot d’Ondine, puis on recommence depuis le début !', emotion: { nom: 'malice', force: 2 } },
  tropPeu: { qui: 'plume', texte: 'Oups, le nœud a glissé ! On relit le mot d’Ondine, et on recommence depuis le début.', emotion: { nom: 'surprise', force: 1 } },
} satisfies Record<string, { qui: string; texte: string; emotion: Emotion }>
const RATES_DU_NOEUD: Issue[] = [
  { id: 'trop', aide: true, montre: 'trop de tours : le nœud glisse, la corde retombe', dit: PAROLES_NOEUD.trop },
  { id: 'trop-peu', aide: true, montre: 'pas assez de tours : le nœud glisse, la corde retombe', dit: PAROLES_NOEUD.tropPeu },
]

/**
 * La boulangerie (Jérémie, 23/12 : le volet est en haut, et rester appuyé n'est pas clair) : deux touchers. Le volet qui
 * claque : Hector déplie son long cou et le ferme ; puis le crochet : Hector ne peut pas lâcher, Plume accroche la corde.
 * Sans Hector : Plume essaie, c'est trop haut ; elle rentre, et Barnabé propose de changer l'équipe.
 * Répliques VB1 à VB4 et celle de Bérénice (« là-haut ») : PROPOSÉES, à relire par Jérémie avant les voix.
 */
const hectorEstLa = ici('hector', 'boulangerie')
const VOLET: Pas[] = [
  { t: 'dit', qui: 'hector', si: hectorEstLa, texte: 'Moi, j’attrape tout ! Touche le volet qui claque.', emotion: { nom: 'fierte', force: 2, nuance: 'digne, trempé' }, consigne: true, cle: 'VB1' },
  { t: 'dit', qui: 'plume', si: { non: hectorEstLa }, texte: 'Un volet claque ! Touche-le, je vais essayer de l’attraper.', emotion: { nom: 'determination', force: 2 }, consigne: true, cle: 'VB2' },
  {
    t: 'geste', geste: 'toucher', sur: 'volets',
    issues: [
      { id: 'attrape', si: hectorEstLa, montre: 'Hector déplie son long cou, prend le volet dans son bec et le ferme' },
      { id: 'trop-haut', si: { non: hectorEstLa }, montre: 'Plume saute, les bras en l’air ; le volet est bien trop haut' },
    ],
  },
  { t: 'dit', qui: 'hector', si: hectorEstLa, texte: AIDES.hector.surPlace, emotion: AIDES.hector.emotion },
  { t: 'dit', qui: 'hector', si: hectorEstLa, texte: 'Mais si je le lâche, il repart ! Touche le crochet pour attacher la corde.', emotion: { nom: 'inquietude', force: 2, nuance: 'il tient bon, pressé' }, consigne: true, cle: 'VB3' },
  { t: 'geste', geste: 'toucher', sur: 'corde-du-volet', si: hectorEstLa, issues: [{ id: 'fait', montre: `${VIGNETTES.boulangerie.tache} ; ${VIGNETTES.boulangerie.fait}` }] },
  { t: 'dit', qui: 'plume', si: { non: hectorEstLa }, texte: 'C’est trop haut pour moi ! Il faut quelqu’un qui attrape tout, même en haut.', emotion: { nom: 'inquietude', force: 2, nuance: 'essoufflée, cherche une idée' }, cle: 'VB4' },
]

const tache = (p: PosteDePlume): Moment => {
  const { lieu, sur, geste } = POSTES_DE_PLUME[p]
  const v = VIGNETTES[p]
  return {
    id: `veille.${p}`,
    tranche: A,
    lieu,
    fois: 'repetable',
    ancre: sur,
    si: { tous: [enCours, { fait: 'tempete.plume', vaut: p }] },
    pas: [
      { t: 'temps', montre: `dans la nuit et la pluie, ${v.dans}` },
      // Deux fâchés au même poste : avec Plume, ils tirent ensemble (la suite au matin).
      { t: 'temps', si: dispute(p), montre: 'les deux fâchés se regardent de travers ; Plume se met entre eux, et ils tirent ensemble' },
      ...surPlace(p),
      // Le nœud du bateau, écrit par Ondine : à lire (n° 9), puis à faire ; la mascotte dit de le lire, jamais ce qu'il dit.
      ...(p === 'port' ? [{ t: 'defi' as const, defi: 'noeud-d-ondine' }, { t: 'dit' as const, ...PAROLES_NOEUD.annonce, consigne: true, cle: 'NO1' }] : []),
      // La lanterne : d'abord pourquoi (on ne voit rien), puis quoi toucher (Jérémie, 23/12 : « mécanique pas claire »).
      ...(p === 'riviere' ? LANTERNE : []),
      ...(p === 'boulangerie' ? VOLET : [{ t: 'geste' as const, geste, sur, issues: [{ id: 'fait', montre: `${v.tache} ; ${v.fait}` }, ...(p === 'port' ? RATES_DU_NOEUD : [])] }]),
      { t: 'temps', montre: 'Plume rentre à la poste, ruisselante' },
      {
        t: 'effets',
        effets: [
          { mettre: plumeAAide(p), a: true },
          { ajouter: 'tempete.veilles', de: 1 },
          { mettre: 'tempete.plume', a: 'aucun' },
          { evenement: 'tempete.veille', avec: { poste: p } },
          { aller: 'village.poste' },
        ],
      },
    ],
  }
}

/** Un portrait posé sur le plan : son mot (à lire) d'abord, puis une issue par lieu, et « reprendre » (le portrait revient
 *  en bas du plan). Aucune issue n'est refusée : c'est le matin qui dit ce que la nuit a donné. */
const placer = ([aide, x]: [string, Aide]): Moment => ({
  id: `placer.${aide}`,
  tranche: A,
  lieu: 'village.poste',
  fois: 'repetable',
  ancre: 'plan-de-l-ile',
  si: { tous: [auQG, { fait: 'tempete.veilles', max: 2 }] },
  pas: [
    { t: 'defi', defi: `mot.${aide}` },
    {
      t: 'geste',
      geste: 'glisser',
      sur: 'plan-de-l-ile',
      issues: [
        ...LIEUX.map((p) => ({ id: p, si: { non: ici(aide, p) }, montre: `le portrait de ${x.nom} sur « ${ETIQUETTES[p]} »`, effets: [{ mettre: place(aide), a: p }] })),
        { id: 'reprendre', si: { non: ici(aide, 'aucun') }, montre: `le portrait de ${x.nom} revient en bas du plan`, effets: [{ mettre: place(aide), a: 'aucun' }] },
      ],
    },
  ],
})

/** Au matin, chaque poste se voit, avec sa raison (scènes « parce que » ; port, boulangerie, là-haut : textes relus n° 40 à 47). */
const SCENES: { poste: Poste; lieu?: string; qui: string; protege: string; abime: string; ressenti: Record<'protege' | 'abime', Emotion> }[] = [
  { poste: 'port', lieu: 'port.ponton', qui: 'ondine', protege: 'Mon bateau est resté au ponton, parce que la corde était bien attachée !', abime: 'Mon bateau est parti tout seul, parce que la corde a glissé. On le retrouvera !', ressenti: { protege: { nom: 'joie', force: 2, nuance: 'soulagée' }, abime: { nom: 'tristesse', force: 1, nuance: 'vite courageuse' } } },
  { poste: 'remise', lieu: 'port.quai', qui: 'capitaine', protege: 'Ma vieille remise a tenu, parce que quelqu’un a accroché le toit. Un jour, je te montrerai ce que j’y garde…', abime: 'Le toit s’est envolé, parce que personne n’a pu l’accrocher. Mais regarde ce qui brille là-dessous : la lentille du vieux phare !', ressenti: { protege: { nom: 'tendresse', force: 1, nuance: 'mystérieux' }, abime: { nom: 'surprise', force: 2, nuance: 'tristesse puis émerveillement' } } },
  { poste: 'boulangerie', lieu: 'village.boulangerie', qui: 'rosalie', protege: 'Ma farine est au sec, parce que le volet a tenu. Le gâteau de la fête est sauvé !', abime: 'Ma farine est mouillée, parce que le volet s’est ouvert. J’inventerai un autre gâteau !', ressenti: { protege: { nom: 'joie', force: 3 }, abime: { nom: 'tristesse', force: 1, nuance: 'courageuse' } } },
  { poste: 'alpage', qui: 'margot', protege: 'Là-haut, les brebis sont à l’abri, parce que Gisèle les a rentrées à temps !', abime: 'Chevrette s’est échappée, parce que je n’ai pas pu prévenir Gisèle ! Elle saute sur les rochers !', ressenti: { protege: { nom: 'joie', force: 2 }, abime: { nom: 'inquietude', force: 2, nuance: 'bavarde, exagère' } } },
  { poste: 'observatoire', qui: 'margot', protege: 'Les miroirs du professeur sont entiers, parce qu’il les a couverts à temps !', abime: 'Des miroirs se sont fêlés, parce que je n’ai pas pu prévenir le professeur. Mais les éclats brillent partout !', ressenti: { protege: { nom: 'joie', force: 2 }, abime: { nom: 'tristesse', force: 1, nuance: 'puis émerveillée' } } },
]
/** La rivière dépend de la voie du pont (Q5) : voie A, la hutte ; voie B, le grand barrage ; sinon la hutte et le barrage bas. */
const SCENES_RIVIERE: { si: Condition; id: string; protege: string; abime: string; ressenti: Record<'protege' | 'abime', Emotion> }[] = [
  { id: 'firmin', si: voie('firmin'), protege: 'Mon grand barrage a tenu, parce qu’on a tiré la branche à temps !', abime: 'Mon grand barrage a cédé, parce que la branche l’a frappé. Le lac a baissé…', ressenti: { protege: { nom: 'fierte', force: 3, nuance: 'vantard, soulagé' }, abime: { nom: 'tristesse', force: 2 } } },
  { id: 'autres', si: { non: voie('firmin') }, protege: 'Notre hutte est au sec, parce qu’on a tiré la branche à temps !', abime: 'Notre hutte est inondée, parce que la branche a bouché la rivière. Tout est mouillé…', ressenti: { protege: { nom: 'joie', force: 2, nuance: 'soulagé' }, abime: { nom: 'tristesse', force: 2 } } },
]

const passee: Condition = { fait: 'tempete.passee' }
const scene = (id: string, lieu: string | undefined, si: Condition, qui: string, texte: string, emotion: Emotion, poste: string, etat: string): Moment => ({
  id,
  tranche: A,
  ...(lieu ? { lieu } : {}),
  fois: 'une',
  auto: true,
  scene: true,
  si: { tous: [passee, si] },
  pas: [{ t: 'dit', qui, texte, emotion, parceQue: true }, { t: 'effets', effets: [{ evenement: 'tempete.trace', avec: { poste, etat } }] }],
})

/** Au matin, au ponton : ce que la conductrice du bateau a changé entre les deux loutres (`fait` : posé en larguant). */
const loutres = (id: string, fait: string, paroles: { qui: string; texte: string; emotion: Emotion; cle: string }[]): Moment => ({
  id: `matin.loutres.${id}`,
  tranche: A,
  lieu: 'port.ponton',
  fois: 'une',
  auto: true,
  scene: true,
  si: { tous: [passee, { fait }] },
  pas: [{ t: 'temps', montre: 'les deux loutres se tournent vers Plume' }, ...paroles.map((p, i) => ({ t: 'dit' as const, ...p, ...(i ? {} : { parceQue: true }) })), { t: 'effets', effets: [{ evenement: 'loutres.reparlent', avec: { conductrice: id } }] }],
})

// ─── Les réconciliations, personnalisées selon les choix d'avant (Q4, validée le 21/12 à 22 h 37) ───
// - dispute encore ouverte (C, D, E : `riviere.voie` vaut « aucune ») et Augustin et Firmin ont travaillé ensemble cette
//   nuit avec Plume : AVEC le vieux plan (Plume sait « passe à eau »), elle leur montre la passe (le moment
//   `proposer-la-passe` du pont, inchangé) ; SANS le plan, c'est plus dur : un exercice en plus (lire leurs deux mots,
//   choisir le dessin de barrage qui convient aux deux) ; les poutres sont partagées, sans le chenal du vieux plan ;
// - voie A : la hutte inondée ; Brindille (qui avait repêché la planche) convainc Augustin de prêter ses planches :
//   le germe de la hutte perchée (la réconciliation tardive) ;
// - voie B : Augustin est venu sauver le barrage de Firmin (Lola avait appelé) : le germe du moulin à vent ;
// - la passe : déjà réconciliés ; côte à côte à la rivière, ils chantent.
// Répliques NR1 à NR10 : PROPOSÉES au lot TM, à relire en jeu.
const nuitPassee: Condition = { fait: 'tempete.passee' }
const ouverte: Condition = { tous: [nuitPassee, { fait: 'tempete.voisins-ensemble' }, voie('aucune')] }
export const DESSINS_DE_BARRAGE = ['grand-barrage', 'pas-de-barrage', 'barrage-bas-avec-passe'] as const

export const PERSONNAGES_TEMPETE: Personnage[] = [
  { id: 'brindille', nom: 'Brindille', espece: 'castor', ou: { matin: 'riviere.hutte', 'apres-midi': 'riviere.hutte', soir: 'riviere.hutte' }, veut: 'que tout le monde s’entende', parle: 'timide, gentille' },
]

const RECONCILIATIONS: Moment[] = [
  // C, D, E : le matin, sur la berge.
  {
    id: 'voisins-apres-la-tempete',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    auto: true,
    si: ouverte,
    pas: [
      { t: 'temps', montre: 'Augustin et Firmin sont sur la berge, côte à côte, à regarder l’eau redescendre' },
      { t: 'dit', qui: 'augustin', texte: 'Cette nuit, on a tiré la même branche, Firmin.', emotion: { nom: 'tendresse', force: 1, nuance: 'las, après la nuit' }, cle: 'NR1' },
      { t: 'dit', qui: 'firmin', texte: 'Oui… Mais toi, tu veux que l’eau coule, et moi, qu’elle reste.', emotion: { nom: 'tristesse', force: 1 }, cle: 'NR2' },
      { t: 'dit', qui: 'plume', si: { sait: 'passe-a-eau' }, texte: 'J’ai une idée : le vieux plan du grenier !', emotion: { nom: 'enthousiasme', force: 2 }, consigne: true, cle: 'NR3' },
      { t: 'dit', qui: 'plume', si: { non: { sait: 'passe-a-eau' } }, texte: 'Écrivez-moi ce que vous voulez, chacun. Je vais trouver.', emotion: { nom: 'determination', force: 2 }, consigne: true, cle: 'NR4' },
      { t: 'effets', effets: [{ evenement: 'voisins.apres-la-tempete' }] },
    ],
  },
  // SANS le vieux plan : un exercice en plus.
  {
    id: 'les-deux-mots',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    ancre: 'tas-de-poutres',
    si: { tous: [ouverte, { joue: 'voisins-apres-la-tempete' }, { non: { sait: 'passe-a-eau' } }] },
    pas: [
      { t: 'temps', montre: 'Augustin et Firmin écrivent chacun un mot ; Plume les lit, puis regarde trois dessins de barrage' },
      { t: 'dit', qui: 'plume', texte: 'Ils ont écrit chacun un mot. Lis-les : quel barrage leur plaira à tous les deux ?', emotion: { nom: 'curiosite', force: 1 }, consigne: true, cle: 'NR4a' },
      { t: 'defi', defi: 'les-deux-mots' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'tas-de-poutres',
        defi: 'les-deux-mots',
        issues: [
          { id: 'barrage-bas-avec-passe', montre: 'Plume montre le barrage bas, avec une passe pour l’eau' },
          { id: 'grand-barrage', aide: true, dit: { qui: 'augustin', texte: 'Un grand barrage ? L’eau ne coulerait plus jusqu’à ma roue !', emotion: { nom: 'inquietude', force: 2 } } },
          { id: 'pas-de-barrage', aide: true, dit: { qui: 'firmin', texte: 'Pas de barrage ? L’eau ne resterait pas !', emotion: { nom: 'inquietude', force: 2 } } },
        ],
      },
      { t: 'dit', qui: 'firmin', texte: 'L’eau reste, et elle coule… C’est ça !', emotion: { nom: 'enthousiasme', force: 2, nuance: 'comprend tout à coup' }, cle: 'NR5' },
      { t: 'dit', qui: 'augustin', texte: 'Alors on partage les poutres.', emotion: { nom: 'joie', force: 1, nuance: 'apaisé' }, cle: 'NR6' },
      // La suite : le chantier à trois (chantier.ts), comme pour la passe.
      {
        t: 'effets',
        effets: [
          { mettre: 'riviere.voie', a: 'partagee' },
          { mettre: 'voisins.reconcilies', a: true },
          { mettre: 'riviere.sans-chenal', a: true },
          { evenement: 'reconciliation.tempete', public: true },
        ],
      },
    ],
  },
  // Voie A : la hutte inondée, Brindille convainc Augustin (germe de la hutte perchée).
  {
    id: 'germe-de-la-hutte-perchee',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    auto: true,
    si: { tous: [nuitPassee, voie('augustin'), bilanVaut('riviere', 'abime')] },
    pas: [
      { t: 'temps', montre: 'la hutte des castors est sous l’eau ; Augustin arrive avec une planche sous le bras ; Brindille le tire doucement par la manche' },
      { t: 'dit', qui: 'brindille', texte: 'Augustin… notre hutte est sous l’eau. Tu as des planches ?', emotion: { nom: 'gene', force: 2, nuance: 'timide, demande quand même' }, cle: 'NR7' },
      { t: 'dit', qui: 'augustin', texte: 'Hum. Prenez-les. Et cette fois, on la construit plus haut, votre hutte.', emotion: { nom: 'tendresse', force: 1, nuance: 'bourru puis généreux' }, cle: 'NR8' },
      { t: 'effets', effets: [{ apprendre: 'germe.hutte-perchee' }, { evenement: 'germe.reconciliation', avec: { voie: 'augustin' } }] },
    ],
  },
  // Voie B : Augustin est venu sauver le barrage de Firmin, à l'appel de Lola (germe du moulin à vent).
  {
    id: 'germe-du-moulin-a-vent',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    auto: true,
    si: { tous: [nuitPassee, voie('firmin'), ici('augustin', 'riviere')] },
    pas: [
      { t: 'temps', montre: 'Lola dort sur le barrage, roulée en boule ; Augustin et Firmin, trempés, regardent le lac' },
      { t: 'dit', qui: 'firmin', texte: 'Tu es venu, cette nuit. Merci, Augustin.', emotion: { nom: 'tendresse', force: 2, nuance: 'ému' }, cle: 'NR9' },
      { t: 'dit', qui: 'augustin', texte: 'Et si on mettait un moulin à vent, là-haut sur la colline ? Pour nous deux.', emotion: { nom: 'enthousiasme', force: 1, nuance: 'propose doucement' }, cle: 'NR10' },
      { t: 'effets', effets: [{ apprendre: 'germe.moulin-a-vent' }, { evenement: 'germe.reconciliation', avec: { voie: 'firmin' } }] },
    ],
  },
  // La passe : déjà réconciliés ; côte à côte, ils chantent.
  {
    id: 'ils-chantent',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    auto: true,
    si: { tous: [nuitPassee, voie('partagee'), { non: { fait: 'riviere.sans-chenal' } }, ici('augustin', 'riviere'), ici('firmin', 'riviere')] },
    pas: [
      { t: 'temps', montre: 'Augustin et Firmin, côte à côte sur le barrage bas, chantent à tue-tête pendant que l’eau redescend' },
      { t: 'effets', effets: [{ evenement: 'voisins.chantent' }] },
    ],
  },
]


/** Un texte à lire qui n'a qu'une version, la même à tous les niveaux (textes 1 à 17). */
const partout = (texte: string) => ({ P1: { texte }, P3: { texte }, P5: { texte } })
const GAZETTE_2 = 'La tempête est partie ! Cette nuit, une chouette a guidé toute l’équipe. Merci à tous ! Mauvaise nouvelle : l’horloge de la gare est arrêtée.'
export const IMAGES_DE_LA_GAZETTE = ['horloge', 'moulin', 'bateau'] as const

export const DEFIS_TEMPETE: Defi[] = [
  // Les petits mots d'appel : on les lit pour savoir ce qu'il faut à chaque lieu.
  ...LIEUX.map((p): Defi => ({
    id: `appel.${p}`,
    tranche: A,
    but: `lire le petit mot d’appel de ${APPELS[p].de} : ce qu’il faut à ce lieu (${ETIQUETTES[p]})`,
    attendu: { type: 'accompagne' },
    consigne: 'imprimerie',
    reponse: 'aucune',
    versions: partout(APPELS[p].texte),
  })),
  // Le mot de chaque aide : ce qu'il sait faire, ce qu'il ne sait pas faire ; la réponse est le lieu où on le pose.
  ...Object.entries(AIDES).map(([a, x]): Defi => ({
    id: `mot.${a}`,
    tranche: A,
    but: `lire le mot de ${x.nom}, puis poser son portrait là où il sera utile`,
    attendu: { type: 'lieu', valeur: [x.lieu] },
    consigne: 'imprimerie',
    reponse: 'geste',
    erreurs: ['le portrait posé d’après le nom ou le dessin, sans lire le mot', 'la deuxième phrase (ce qu’il ne sait pas faire) prise pour ce qu’il sait faire'],
    versions: partout(x.mot),
  })),
  {
    id: 'noeud-d-ondine',
    tranche: A,
    but: 'lire le mot d’Ondine : prendre la corde, toucher le poteau autant de fois qu’il y a de tours, puis tirer la corde',
    attendu: { type: 'nombre', valeur: 2 },
    consigne: 'imprimerie',
    reponse: 'geste',
    versions: partout('Fais deux tours autour du poteau. Passe la corde dessous. Tire fort !'),
  },
  // Les nouvelles de Margot : une seule à la fois ; l'enfant la lit, puis choisit où Plume va.
  ...Object.entries(NOUVELLES).map(([n, texte]): Defi => ({
    id: `nouvelle.${n}`,
    tranche: A,
    but: 'lire la nouvelle que Margot apporte, puis choisir où Plume va',
    attendu: n === 'tout-tient' ? { type: 'accompagne' } : { type: 'lieu', valeur: [n === 'dispute' ? 'riviere' : n.split('.')[0]] },
    consigne: 'imprimerie',
    reponse: n === 'tout-tient' ? 'aucune' : 'geste',
    versions: partout(texte),
  })),
  {
    id: 'gazette-2',
    tranche: A,
    but: 'lire la gazette de Margot du matin d’après la tempête, puis toucher l’image de ce qui est arrêté',
    attendu: { type: 'un', parmi: [...IMAGES_DE_LA_GAZETTE], bon: 'horloge' },
    consigne: 'imprimerie',
    reponse: 'image',
    constantes: ['tempête', 'horloge'],
    versions: {
      P1: { texte: 'La tempête est partie. Tout le monde a aidé. Merci ! L’horloge de la gare est arrêtée.' },
      P3: { texte: GAZETTE_2 },
      P5: { texte: `${GAZETTE_2} Hector ne sait plus l’heure, et il n’aime pas ça du tout. Et la fête ? Elle aura lieu ! On cherche encore de la musique et des invités.` },
    },
  },
  {
    id: 'les-deux-mots',
    tranche: A,
    but: 'lire le mot d’Augustin et celui de Firmin, puis choisir le dessin de barrage qui convient aux deux',
    attendu: { type: 'un', parmi: [...DESSINS_DE_BARRAGE], bon: 'barrage-bas-avec-passe' },
    // Écrits à la main par chacun ; la réponse est un dessin.
    consigne: 'attachee',
    reponse: 'image',
    mots: ['eau', 'coule', 'reste'],
    constantes: ['coule', 'reste'],
    erreurs: ['un seul des deux mots lu', 'version longue : la raison de chacun prise pour ce qu’il veut'],
    versions: {
      // Proposées (TM, 21/12), à relire.
      P1: { texte: 'Augustin : il faut que l’eau coule. Firmin : il faut que l’eau reste.' },
      P3: { texte: 'Augustin : il faut que l’eau coule jusqu’à ma roue. Firmin : il faut que l’eau reste dans mon lac.' },
      P5: {
        texte:
          'Augustin : il faut que l’eau coule jusqu’à ma roue, sinon le moulin s’arrête. Firmin : il faut que l’eau reste derrière le barrage, sinon ma hutte est à sec.',
      },
    },
  },
]

/** Entre deux veilles, à la poste : personne n'est encore prévenu là-haut. */
const LA_HAUT_A_PREVENIR: Condition = { tous: [auQG, { fait: 'tempete.veilles', min: 1, max: 2 }, { fait: 'tempete.prevenu', vaut: 'aucun' }] }
const MOT_BIEN_ENVOYE: Condition = { fait: 'tempete.mot', vaut: 'margot' }

const veillesFaites = (n: number): Condition => ({ fait: 'tempete.veilles', min: n, max: n })

export const MOMENTS_TEMPETE: Moment[] = [
  // ─── Le retour à la poste (courte cinématique, quelle que soit la traversée) ───
  {
    id: 'retour-a-la-poste',
    tranche: A,
    fois: 'une',
    auto: true,
    si: { tous: [{ evenement: 'tempete.annoncee' }, { non: { fait: 'tempete.commencee' } }, { moment: ['soir'] }] },
    pas: [
      { t: 'temps', montre: 'le ciel noircit, le vent se lève ; Plume rentre en hâte au village' },
      { t: 'temps', si: { vue: 'pont.franchissable', vaut: true }, montre: 'elle traverse le pont au-dessus de l’eau qui gronde' },
      { t: 'temps', si: { tous: [{ vue: 'pont.franchissable', vaut: false }, { fait: 'radeau', vaut: 'au-ponton' }] }, montre: 'les écureuils la ramènent sur le radeau, en s’agrippant aux cordes' },
      { t: 'temps', si: { tous: [{ vue: 'pont.franchissable', vaut: false }, { fait: 'radeau', vaut: 'aucun' }, { fait: 'galerie.corde-guide', vaut: 'posee' }] }, montre: 'elle repasse par les grottes en suivant la corde-guide' },
      { t: 'temps', si: { tous: [{ vue: 'pont.franchissable', vaut: false }, { fait: 'radeau', vaut: 'aucun' }, { fait: 'galerie.corde-guide', vaut: 'absente' }, { fait: 'bateau.navette' }] }, montre: 'le bateau des loutres la ramène au port en dansant sur les vagues' },
      { t: 'temps', montre: 'les premières gouttes tombent quand elle pousse la porte de la poste' },
      { t: 'effets', effets: [{ mettre: 'tempete.commencee', a: true }, { evenement: 'tempete.commencee', public: true }, { aller: 'village.poste' }] },
    ],
  },

  // ─── Le quartier général : Bérénice vient s'abriter (D4), les appels arrivent, on pose les portraits ───
  {
    id: 'le-quartier-general',
    tranche: A,
    lieu: 'village.poste',
    fois: 'une',
    auto: true,
    si: enCours,
    pas: [
      { t: 'temps', montre: 'à la poste, la lampe est allumée ; la pluie frappe les vitres ; Barnabé, son plâtre sur un tabouret, a fixé le grand plan de l’île au mur' },
      // N1, N2 : proposées au lot TM, à relire en jeu.
      { t: 'dit', qui: 'barnabe', texte: 'Hmpf. Je ne peux pas bouger avec ce plâtre. C’est toi le chef, cette nuit.', emotion: { nom: 'colere', force: 1, nuance: 'bougon, mais fait confiance' }, cle: 'N1' },
      { t: 'temps', montre: 'on frappe à la porte' },
      { t: 'dit', qui: 'barnabe', texte: 'Hmpf. Qui frappe, par ce temps ?', emotion: { nom: 'surprise', force: 1, nuance: 'bougon' }, cle: 'N18' },
      { t: 'temps', montre: 'la porte s’ouvre : une vieille taupe entre, toute mouillée' },
      // Déjà vue aux grottes (tranche 3), ou jamais : « pas jamais vue » se dit par deux « non » (les grottes sont d'une tranche suivante).
      { t: 'dit', qui: 'mamie-berenice', si: { non: { evenement: 'mamie.venue' } }, texte: 'Bonsoir… Je m’appelle Bérénice. Il pleut jusque dans ma maison. Je peux m’abriter ici ?', emotion: { nom: 'gene', force: 1, nuance: 'douce, trempée' }, cle: 'N19' },
      { t: 'dit', qui: 'mamie-berenice', si: { non: { non: { evenement: 'mamie.venue' } } }, texte: 'C’est moi, petite chouette. Il pleut jusque dans ma maison… Je peux m’abriter ici ?', emotion: { nom: 'tendresse', force: 1, nuance: 'douce, trempée' }, cle: 'N20' },
      { t: 'dit', qui: 'barnabe', texte: 'Entre, Bérénice. Mets-toi près du poêle.', emotion: { nom: 'tendresse', force: 1, nuance: 'bourru, accueillant' }, cle: 'N21' },
      { t: 'dit', qui: 'mamie-berenice', texte: 'Je ne vois plus très bien. Alors j’écoute… Et cette nuit, je peux aider.', emotion: { nom: 'determination', force: 1, nuance: 'douce' }, cle: 'N22' },
      { t: 'temps', montre: 'Mila et Milo trient les petits mots d’appel qui arrivent ; en bas du plan, les portraits de ceux qui peuvent aider, chacun avec son mot' },
      { t: 'temps', montre: 'sur la porte, un mot des loirs : ils dorment, ils ne viendront pas' },
      // Les fâchés du pont viennent quand même.
      { t: 'dit', qui: 'firmin', si: voie('augustin'), texte: 'Je boude encore. Mais ma queue, elle, veut bien aider !', emotion: { nom: 'colere', force: 1, nuance: 'boudeur, de bonne volonté' }, cle: 'N23' },
      { t: 'dit', qui: 'augustin', si: voie('firmin'), texte: 'Hum. Je suis encore fâché. Mais une tempête, c’est une tempête.', emotion: { nom: 'colere', force: 1, nuance: 'bourru, de bonne volonté' }, cle: 'N24' },
      // Le but, dit avant le plan (Jérémie, 22/12 : « on explique que c'est une création d'équipe pour gérer les dégâts »). PROPOSÉES, à relire.
      { t: 'dit', qui: 'barnabe', texte: 'La tempête va faire des dégâts, cette nuit. Toute seule, tu ne peux pas tout protéger.', emotion: { nom: 'inquietude', force: 1, nuance: 'grave, posé' }, cle: 'N1b' },
      { t: 'dit', qui: 'barnabe', texte: 'Alors on forme une équipe ! Chacun part protéger un lieu.', emotion: { nom: 'determination', force: 2, nuance: 'bourru, entraînant' }, cle: 'N1c' },
      // Le choix compte (Jérémie, 22/12 : « on a l'impression qu'il faut juste remplir les trous »). PROPOSÉE, à relire.
      { t: 'dit', qui: 'barnabe', texte: 'Choisis bien, Plume. Lis ce qu’il faut à chaque lieu, et ce que chacun sait faire. Sinon, le lieu sera abîmé.', emotion: { nom: 'inquietude', force: 2, nuance: 'sérieux, appuyé' }, cle: 'N1d' },
      // Les trois appels, à lire sur le plan.
      ...LIEUX.map((p): Pas => ({ t: 'defi', defi: `appel.${p}` })),
      { t: 'dit', qui: 'plume', texte: 'Qui va où ? Je lis leurs mots, et je pose les portraits sur le plan.', emotion: { nom: 'determination', force: 2 }, consigne: true, cle: 'N2' },
      { t: 'effets', effets: [{ evenement: 'tempete.qg' }] },
    ],
  },
  ...Object.entries(AIDES).map(placer),

  // Entre deux veilles, le plan ne se rouvre plus tout seul (Jérémie, 23/12 : « c'était pas déjà fait ? ») : Barnabé propose
  // de changer l'équipe seulement si Plume est allée à un lieu et que cela n'a pas suffi. Répliques PROPOSÉES, à relire.
  {
    id: 'changer-l-equipe',
    tranche: A,
    lieu: 'village.poste',
    fois: 'repetable',
    ancre: 'plan-de-l-ile',
    si: { tous: [auQG, { fait: 'tempete.veilles', min: 1, max: 2 }, { non: { vue: 'tempete.manque', vaut: 'aucun' } }] },
    pas: [
      ...LIEUX.map((p): Pas => ({ t: 'dit', qui: 'barnabe', si: { vue: 'tempete.manque', vaut: p }, texte: `${A_CE_LIEU[p]}, il faut encore de l’aide. Tu veux changer l’équipe ?`, emotion: { nom: 'inquietude', force: 1, nuance: 'bourru, sans reproche' }, consigne: true, cle: `N63.${p}` })),
      { t: 'choix', options: [{ id: 'changer', bouton: 'Changer l’équipe' }, { id: 'garder', bouton: 'Garder l’équipe' }] },
    ],
  },

  // ─── Les veilles : Margot apporte un message (à lire), Plume va où il le dit ───
  {
    id: 'partir-en-veille',
    tranche: A,
    lieu: 'village.poste',
    fois: 'repetable',
    ancre: 'porte-de-la-poste',
    si: { tous: [auQG, { fait: 'tempete.veilles', max: 2 }] },
    pas: [
      // Sans le plan entre deux veilles, Margot revient aussitôt : un petit temps passe.
      { t: 'temps', si: { fait: 'tempete.veilles', min: 1 }, montre: 'un peu plus tard, dans la nuit' },
      // C'est Plume qui part, pas Margot : elle laisse son message, dit pourquoi elle repart, et s'en va avant qu'on lise
      // (Jérémie, 23/12). « Je te laisse mon message… » : sa phrase validée ; le reste PROPOSÉ, à relire avant les voix.
      { t: 'temps', montre: 'Margot entre par la fenêtre, trempée, un petit papier dans le bec' },
      { t: 'dit', qui: 'margot', si: veillesFaites(0), texte: 'Quelqu’un a besoin de ton aide ! Je te laisse mon message ! Moi, je repars vite surveiller l’île !', emotion: { nom: 'inquietude', force: 2, nuance: 'essoufflée' }, cle: 'N25' },
      { t: 'dit', qui: 'margot', si: veillesFaites(1), texte: 'Encore un message pour toi ! Il est tout mouillé. Moi aussi ! Je repars surveiller l’île !', emotion: { nom: 'inquietude', force: 2, nuance: 'essoufflée, drôle' }, cle: 'N26' },
      { t: 'dit', qui: 'margot', si: veillesFaites(2), texte: 'Dernier message pour toi ! … Atchoum ! Allez, je repars !', emotion: { nom: 'inquietude', force: 1, nuance: 'enrhumée, drôle' }, cle: 'N27' },
      { t: 'temps', montre: 'Margot laisse son message et repart par la fenêtre' },
      ...Object.keys(NOUVELLES).map((n): Pas => ({ t: 'defi', defi: `nouvelle.${n}`, si: { vue: 'tempete.nouvelle', vaut: n } })),
      { t: 'dit', qui: 'plume', texte: 'C’est à moi d’y aller ! Où est-ce qu’on a besoin de moi ?', emotion: { nom: 'determination', force: 1 }, consigne: true, cle: 'N3' },
      {
        t: 'choix',
        options: LIEUX.map((p) => ({
          id: p,
          bouton: ETIQUETTES[p],
          effets: [{ mettre: 'tempete.plume', a: p }, { aller: POSTES_DE_PLUME[p].lieu }],
        })),
      },
    ],
  },
  ...LIEUX.map(tache),
  // Après la première veille : là-haut aussi, ça souffle. Margot ne peut prévenir que l'un des deux (on ne peut pas tout
  // sauver). Un choix de l'enfant : le moment n'est pas automatique ; la page le lance dès le retour à la poste.
  {
    id: 'prevenir-la-haut',
    tranche: A,
    lieu: 'village.poste',
    fois: 'une',
    ancre: 'fenetre-de-la-poste',
    si: { tous: [LA_HAUT_A_PREVENIR, { non: MOT_BIEN_ENVOYE }] },
    pas: [
      { t: 'temps', montre: 'Margot entre par la fenêtre et regarde vers la montagne' },
      { t: 'dit', qui: 'margot', texte: 'Là-haut aussi, ça souffle ! Et je n’ai que deux ailes. Je préviens qui ?', emotion: { nom: 'inquietude', force: 2 }, consigne: true, cle: 'N28' },
      { t: 'choix', options: (Object.keys(LA_HAUT) as LaHaut[]).map((p) => ({ id: p, bouton: LA_HAUT[p], effets: [{ mettre: 'tempete.prevenu', a: p }, { evenement: 'tempete.prevenu', avec: { qui: p } }] })) },
      { t: 'dit', qui: 'margot', texte: 'J’y vole ! J’y vole !', emotion: { nom: 'determination', force: 3, nuance: 'file déjà' }, cle: 'N30' },
    ],
  },
  // Le mot de l'hirondelle est arrivé tout droit chez Margot : elle a déjà pu prévenir les deux (rien à choisir).
  {
    id: 'tous-prevenus-la-haut',
    tranche: A,
    lieu: 'village.poste',
    fois: 'une',
    ancre: 'fenetre-de-la-poste',
    si: { tous: [LA_HAUT_A_PREVENIR, MOT_BIEN_ENVOYE] },
    pas: [
      { t: 'temps', montre: 'Margot entre par la fenêtre et regarde vers la montagne' },
      { t: 'dit', qui: 'margot', texte: 'Là-haut aussi, ça souffle ! Mais j’ai eu le temps : Gisèle et le professeur sont prévenus !', emotion: { nom: 'fierte', force: 2 }, cle: 'N28b' },
      { t: 'effets', effets: [{ mettre: 'tempete.prevenu', a: 'les-deux' }, { evenement: 'tempete.prevenu', avec: { qui: 'les-deux' } }] },
    ],
  },
  {
    id: 'fin-de-la-nuit',
    tranche: A,
    lieu: 'village.poste',
    fois: 'une',
    auto: true,
    si: { tous: [enCours, { fait: 'tempete.veilles', min: 3 }] },
    pas: [
      { t: 'temps', montre: 'le vent faiblit ; Margot s’ébroue près du poêle' },
      { t: 'dit', qui: 'mamie-berenice', texte: 'Écoute… Le vent s’en va. Moi aussi, je rentre.', emotion: { nom: 'tendresse', force: 1, nuance: 'écoute, puis sourit' }, cle: 'N38' },
      { t: 'temps', montre: 'Bérénice sort dans la nuit qui se calme' },
      { t: 'dit', qui: 'barnabe', texte: 'Tout le monde est parti ? Ferme la porte à clé, Plume. Et au lit.', emotion: { nom: 'tendresse', force: 1, nuance: 'bougon, fatigué' }, cle: 'N39' },
      { t: 'effets', effets: [{ dormir: true }] },
    ],
  },

  // ─── Le matin d'après : les bilans figés (même si l'on a dormi avant la fin des veilles) ───
  {
    id: 'le-matin-d-apres',
    tranche: A,
    fois: 'une',
    auto: true,
    si: { tous: [enCours, { moment: ['matin'] }] },
    pas: [
      { t: 'temps', montre: 'au matin, le ciel est lavé ; le village est mouillé, des branches et des tuiles partout' },
      {
        t: 'effets',
        effets: [
          ...POSTES.flatMap(figer),
          // Une suite par poste, selon son issue.
          ...POSTES.map((p): Effet => ({ si: { vue: resultat(p), vaut: 'protege' }, alors: [{ apprendre: SUITES[p][0] }], sinon: [{ apprendre: SUITES[p][1] }] })),
          // Deux fâchés qui ont travaillé ensemble, avec Plume venue à leur poste.
          {
            si: { tous: [{ fait: plumeAAide('riviere') }, ici('augustin', 'riviere'), ici('firmin', 'riviere'), { non: { fait: 'voisins.reconcilies' } }] },
            alors: [{ mettre: 'tempete.voisins-ensemble', a: true }],
          },
          { mettre: 'tempete.passee', a: true },
          { evenement: 'tempete.passee', public: true },
          { evenement: 'horloge.arretee', public: true },
        ],
      },
    ],
  },
  // La gazette de Margot du matin (textes 59 à 62), sur le panneau de la place ; Hector annonce l'horloge arrêtée (48) :
  // l'accroche du chapitre de l'horloge.
  {
    id: 'gazette-2',
    tranche: A,
    lieu: 'village.place',
    fois: 'une',
    ancre: 'panneau-d-affichage',
    si: passee,
    pas: [
      { t: 'temps', montre: 'sur la place, la gazette de Margot est affichée ; Plume s’approche' },
      { t: 'dit', qui: 'plume', texte: 'Le journal de Margot ! Lis la nouvelle avec moi.', emotion: { nom: 'curiosite', force: 2 }, consigne: true, cle: 'N61a' },
      { t: 'defi', defi: 'gazette-2' },
      { t: 'dit', qui: 'plume', texte: 'Qu’est-ce qui est arrêté ?', emotion: { nom: 'surprise', force: 1, nuance: 'curieuse' }, consigne: true, cle: 'N62' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'panneau-d-affichage',
        defi: 'gazette-2',
        issues: [
          { id: 'horloge', montre: 'Plume montre l’image de l’horloge' },
          { id: 'moulin', aide: true },
          { id: 'bateau', aide: true },
        ],
      },
      { t: 'dit', qui: 'hector', texte: 'L’horloge de la gare s’est arrêtée ! Je ne sais plus l’heure. C’est affreux.', emotion: { nom: 'inquietude', force: 3, nuance: 'catastrophé, très digne' }, cle: 'N48' },
      { t: 'effets', effets: [{ evenement: 'gazette.lue', avec: { numero: '2' } }] },
    ],
  },
  ...SCENES.flatMap((s) =>
    (['protege', 'abime'] as const).map((v) => scene(`matin.${s.poste}.${v}`, s.lieu, bilanVaut(s.poste, v), s.qui, s[v], s.ressenti[v], s.poste, v)),
  ),
  // Les loutres reparlent de la traversée (Jérémie, 23/12) : la phrase dépend de celle qui a conduit ; rien si l'on est
  // passé ailleurs que par le bateau. Le bateau perdu dans la tempête ou non, elles vont. Répliques PROPOSÉES.
  loutres('ondine', 'perle.a-vu-ondine-naviguer', [
    { qui: 'perle', texte: 'Ondine, la prochaine fois, tu conduiras toute seule, parce que tu as filé tout droit jusqu’à la crique !', emotion: { nom: 'fierte', force: 2, nuance: 'solennelle, puis un sourire' }, cle: 'BO4' },
    { qui: 'ondine', texte: 'Toute seule ? Oh, merci, Perle ! J’irai loin, très loin… et je reviendrai à l’heure !', emotion: { nom: 'enthousiasme', force: 3 }, cle: 'BO5' },
  ]),
  loutres('perle', 'perle.a-conduit-plume', [
    { qui: 'perle', texte: 'Avec Plume, on a vu un dauphin, parce qu’on allait tout doucement. Je l’ai raconté à tout le village !', emotion: { nom: 'fierte', force: 3 }, cle: 'BP4' },
    { qui: 'ondine', texte: 'Un dauphin ? Moi, je vais trop vite, je n’en vois jamais ! La prochaine fois, j’irai doucement.', emotion: { nom: 'surprise', force: 2, nuance: 'rit d’elle-même' }, cle: 'BP5' },
  ]),
  // Le mot de l'hirondelle bien envoyé (rive-est.ts) : ce qu'il a changé, dit au matin.
  {
    id: 'matin.mot-bien-envoye',
    tranche: A,
    fois: 'une',
    auto: true,
    scene: true,
    si: { tous: [passee, { fait: 'tempete.prevenu', vaut: 'les-deux' }] },
    pas: [
      { t: 'dit', qui: 'margot', texte: 'J’ai pu prévenir tout le monde, parce que ton mot est arrivé vite !', emotion: { nom: 'joie', force: 2, nuance: 'reconnaissante' }, parceQue: true, cle: 'N47b' },
      { t: 'effets', effets: [{ evenement: 'tempete.mot-utile' }] },
    ],
  },
  ...SCENES_RIVIERE.flatMap((s) =>
    (['protege', 'abime'] as const).map((v) =>
      scene(`matin.riviere.${s.id}.${v}`, 'riviere.hutte', { tous: [s.si, bilanVaut('riviere', v)] }, 'firmin', s[v], s.ressenti[v], 'riviere', v),
    ),
  ),
  ...RECONCILIATIONS,
]
