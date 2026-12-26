import type { Emotion } from '../noyau/emotions'
import type { Condition, Defi, Effet, Element, FaitDef, Issue, Lieu, Moment, Objet, Pas } from '../noyau/types'
import { ECRITURE_DE_BERENICE, GARDIENS } from './gardiens'
import { auTableau, casesChoisies, nomme, pose, type Indice } from './montagne'
import type { But } from './prologue'

/**
 * Le chapitre « Qui écrit en violet ? » (lot EM, 24/12) : une journée d'enquête, une nuit de guet, puis une descente sous
 * la poste. Il suit le soir de « Là-haut » (`bruit-sous-le-plancher`). Déroulé, textes à lire et répliques qui comptent :
 * chapitre 1 du document de Jérémie (accepté le 24/12) ; ce qui est fixé : /mnt/project-files/aventure/fin/lots-mystere.md.
 *
 * Les répliques marquées `FIXE` sont celles du document, mot pour mot. Les AUTRES (relances, aides, petites réactions) sont
 * PROPOSÉES : écrites ici, à juger en jeu. La voix ne lit jamais un texte à lire.
 *
 * - Tableaux 1 à 5, dans l'ordre que l'enfant veut : le vieux meuble (comment), les écritures et Rosalie (qui), l'album du
 *   Capitaine (pourquoi). Seul le guet demande quelque chose : le meuble poussé.
 * - Tableau 6, le guet : `guet.fait` et `trappe.ouverte` s'écrivent juste avant de dormir (`depuisNuits: 1` dès le lendemain).
 * - Tableau 7, deviner : un portrait, puis deux indices. Un autre nom : une scène drôle, puis relire son papier. Personne
 *   n'est accusé, rien n'est perdu ; l'enquête peut se laisser là (`enquete.laissee`) et se reprendre.
 * - Tableaux 8 et 9 : le tunnel, le terrier, le secret, et le passage poste ↔ terrier ↔ grottes, ouvert pour toujours.
 * - Pépin, le deuxième auteur : à part, dès que le poème bleu est dans la sacoche et l'enquête commencée.
 *
 * Plusieurs moments partagent une ancre (la loupe, le panneau des suspects) : leur identifiant dit lequel jouer selon ce que
 * l'enfant touche (`comparer.gisele`, `deviner.flute`…).
 */
const A = 2
const POSTE = 'village.poste', BOULANGERIE = 'village.boulangerie', TUNNEL = 'village.sous-la-poste', TERRIER = 'grottes.terrier', MURMURES = 'foret.murmures', ALBUM = 'port.bout-du-quai'

// ─── Les conditions qui reviennent ───
const vrai = (fait: string): Condition => ({ fait })
const non = (c: Condition): Condition => ({ non: c })
const tous = (...c: Condition[]): Condition => ({ tous: c })
const sait = (i: string): Condition => ({ sait: `indice.${i}` })
/** Su d'une tranche suivante (les grottes) : sans que ce chapitre en dépende. */
const saitPeutEtre = (i: string): Condition => non(non(sait(i)))
const COMMENCE: Condition = { joue: 'trois-pistes' }
const MEUBLE = vrai('meuble.pousse'), GUET = vrai('guet.fait'), DEVINE = vrai('mystere.devine'), RESOLU = vrai('mystere.resolu')
const auSoir: Condition = { moment: ['soir'] }
/** À la fête (fete.ts), Mamie dit son secret à tout le monde : après cela, plus personne n'enquête ni ne garde de secret. */
const SECRET_DIT: Condition = { joue: 'le-secret-de-mamie' }
/** Le chapitre de l'horloge (horloge.ts) se joue quand on veut, même avant celui-ci. */
const HORLOGE_ARRETEE: Condition = { fait: 'horloge.etat', vaut: 'arretee' }
const EN_ENQUETE = tous(COMMENCE, non(SECRET_DIT))
const PEPIN = vrai('pepin.rencontre')
/** Avant la page des gardiens et avant le terrier, l'enfant ne sait pas pourquoi. */
const POURQUOI = sait('regle-des-gardiens')

const dit = (cle: string, qui: string, texte: string, emotion: Emotion, plus: { consigne?: true; si?: Condition } = {}): Pas => ({ t: 'dit', qui, texte, emotion, cle, ...plus })
const temps = (montre: string, si?: Condition): Pas => ({ t: 'temps', montre, ...(si ? { si } : {}) })
const BOUGON: Emotion = { nom: 'curiosite', force: 1, nuance: 'bougon' }

// ─── Les lieux ───
export const LIEUX_MYSTERE: Lieu[] = [
  { id: TUNNEL, region: 'village', tranche: A, sorties: [{ vers: POSTE }, { vers: TERRIER }] },
  // Derrière la vieille porte en bois des grottes : elle s'ouvre quand Mamie Bérénice a parlé.
  { id: TERRIER, region: 'grottes', tranche: A, sorties: [{ vers: TUNNEL }, { vers: 'grottes.galerie', si: vrai('passage.terrier') }] },
]
/** Les sorties ajoutées aux lieux d'avant. On ne descend pas sans savoir chez qui l'on va. */
export const SORTIES_MYSTERE: Record<string, Lieu['sorties']> = {
  [POSTE]: [{ vers: TUNNEL, si: tous(vrai('trappe.ouverte'), DEVINE, { un: [RESOLU, non(SECRET_DIT)] }) }],
  'grottes.galerie': [{ vers: TERRIER, si: vrai('passage.terrier') }],
}

// ─── Les suspects et les indices ───
/** Les quatre portraits du panneau, dans l'ordre où ils y sont. Le nom du joueur de flûte vient quand on l'a rencontré. */
export const SUSPECTS = { gisele: 'Gisèle', flute: 'Le joueur de flûte', berenice: 'Bérénice', rosalie: 'Rosalie' } as const
export type Suspect = keyof typeof SUSPECTS

/** Ce que Plume épingle au tableau d'enquête, en plus des indices de « Là-haut » (`TABLEAU`). */
export const TABLEAU_MYSTERE: Record<string, Indice> = {
  'indice.merci-pour-la-nuit': { question: 'qui', aussi: 'pourquoi', nom: 'la deuxième lettre, qui dit merci pour la nuit de la tempête' },
  'indice.terre-fraiche': { question: 'comment', nom: 'une pincée de terre fraîche, trouvée sous le vieux meuble' },
  'indice.regle-des-gardiens': { question: 'pourquoi', nom: 'la règle des gardiens de la Lanterne' },
  'indice.derniere-gardienne': { question: 'qui', nom: 'le nom de la dernière gardienne' },
  'indice.patte-violette': { question: 'qui', nom: 'la patte aux doigts violets' },
  'indice.clochette': { question: 'qui', aussi: 'comment', nom: 'la clochette, entendue sous le plancher' },
}
export const CONNAISSANCES_MYSTERE = [...Object.keys(TABLEAU_MYSTERE), 'indice.gisele-ecartee', 'indice.poeme-ecarte', 'indice.rosalie-ecartee', 'indice.encre-de-mure']

/** Les indices qui parlent de Bérénice : il en faut deux. */
export const COLLE_A_BERENICE = ['berenice-etoiles', 'grosses-lettres', 'merci-pour-la-nuit', 'derniere-gardienne', 'regle-des-gardiens', 'patte-violette', 'clochette', 'odeur-de-mure', 'tache-violette']
/** Ceux qui n'en parlent pas : ce que Barnabé répond (une aide, jamais « tu as faux »). PROPOSÉ. */
const NE_COLLE_PAS: Record<string, string> = {
  'encre-violette': 'Hmpf. L’encre est violette, oui. Mais qui a de l’encre violette ?',
  'porte-fermee': 'Hmpf. Ça, ça dit COMMENT. Moi, je veux savoir QUI.',
  'terre-fraiche': 'Hmpf. Ça, ça dit par où on passe. Moi, je veux savoir QUI.',
  'poeme-bleu': 'Relis ce poème. Ses lettres sont-elles grosses ?',
  'laine-violette': 'Hmpf. Cette laine-là, c’est celle de Gisèle.',
  'lettres-attachees': 'Relis ce mot. Regarde bien qui l’a signé.',
}

// ─── Les faits (tous gardés jusqu'à la fête, sauf ceux du guet en cours) ───
const garde = (id: string): FaitDef => ({ id, valeurs: 'oui-non', depart: false, definitif: [true], pourLaFete: true })
const enCours = (id: string): FaitDef => ({ id, valeurs: 'oui-non', depart: false, definitif: [true] })
export const FAITS_MYSTERE: FaitDef[] = [
  ...Object.keys(TABLEAU_MYSTERE).map((i) => garde(pose(i))),
  ...casesChoisies(TABLEAU_MYSTERE),
  garde('meuble.pousse'),
  garde('guet.fait'),
  garde('trappe.ouverte'),
  garde('mystere.devine'),
  garde('mystere.resolu'),
  garde('secret.barnabe'),
  garde('secret.garde'),
  garde('passage.terrier'),
  // L'album du Capitaine (jeu 17) : l'enfant y a lu la clochette d'Olga. Un bonus.
  garde('album.clochette-lue'),
  ...Object.keys(SUSPECTS).map((s) => garde(`enquete.propose.${s}`)),
  // Partie à l'horloge sans avoir deviné ; redevient faux quand Bérénice est nommée.
  { id: 'enquete.laissee', valeurs: 'oui-non', depart: false, pourLaFete: true },
  nomme('rosalie.tarte-offerte', 'Rosalie a promis sa tarte aux mûres pour la fête'),
  garde('pepin.rencontre'),
  { id: 'pepin.poeme', valeurs: ['aucun', 'sans-nom', 'signe'], depart: 'aucun', definitif: ['sans-nom', 'signe'], pourLaFete: true },
  nomme('fete.invite.pepin', 'Pépin jouera de la flûte à la fête'),
  enCours('guet.prevu'),
  { id: 'guet.cachette', valeurs: ['aucune', 'sac', 'comptoir', 'porte'], depart: 'aucune' },
  enCours('guet.lampe-eteinte'),
  enCours('devine.portrait'),
  { id: 'devine.premier', valeurs: ['aucun', ...COLLE_A_BERENICE], depart: 'aucun' },
]

export const OBJETS_MYSTERE: Objet[] = [
  { id: 'lettre-violette-3', nom: 'la troisième lettre violette', encombrant: false, usage: 'elle dit de venir', defi: 'lettre-violette-3' },
  { id: 'poeme-signe', nom: 'le poème signé de Pépin', encombrant: false, usage: 'à porter à Rosalie', defi: 'poeme-signe' },
]

// ─── Le geste « comparer deux écritures » (lot EG) : phrases acceptées par Jérémie le 24/12 ───
/** Les mêmes que `ecritures` de prototypes/pipeline-3d/scene/comparer.textes.json. Les aides viennent une par une. */
export const COMPARER = {
  choisir: 'Touche deux papiers : on va les comparer.',
  encore: 'Touche un autre papier.',
  question: 'Est-ce la même écriture ? Touche un papier pour le voir à la loupe.',
  relance: 'Regarde bien les deux papiers. Est-ce la même écriture ?',
  boutons: { 'la-meme': 'La même écriture', 'pas-la-meme': 'Pas la même' },
  aides: ['Regarde encore. Touche un papier, puis l’autre : la loupe les montre en grand.', 'Regarde la taille des lettres, sur un papier et sur l’autre.', 'Regarde si les lettres sont attachées ou détachées.'],
  fin: { 'la-meme': 'Oui. La même main a écrit les deux.', 'pas-la-meme': 'Oui. Ce sont deux mains différentes.' },
} as const
type Verdict = keyof typeof COMPARER.boutons

/** Deux papiers côte à côte : l'enfant dit si c'est la même écriture. L'autre réponse mène à l'aide suivante. */
const comparer = (id: string, m: { lieu: string; sur: string; si: Condition; bon: Verdict; montre: string; apprend?: string; suite?: Pas[] }): Moment => ({
  id: `comparer.${id}`,
  tranche: A,
  lieu: m.lieu,
  fois: 'une',
  ancre: m.sur,
  si: tous(EN_ENQUETE, m.si),
  pas: [
    temps(m.montre),
    dit(`MY-comparer.${id}`, 'plume', COMPARER.question, { nom: 'curiosite', force: 1 }, { consigne: true }),
    {
      t: 'geste',
      geste: 'toucher',
      sur: m.sur,
      issues: (Object.keys(COMPARER.boutons) as Verdict[]).map((v): Issue =>
        v === m.bon
          ? { id: v, dit: { qui: 'plume', texte: COMPARER.fin[v], emotion: { nom: 'joie', force: 1 }, cle: `MY-fin.${v}` }, effets: [...(m.apprend ? [{ apprendre: `indice.${m.apprend}` }] : []), { evenement: 'ecritures.comparees', avec: { papier: id } }] }
          : { id: v, aide: true, dit: { qui: 'plume', texte: COMPARER.aides[0], emotion: { nom: 'curiosite', force: 1 }, cle: 'MY-aide' } },
      ),
    },
    ...(m.suite ?? []),
  ],
})

// ─── Les éléments ───
// La poste, la boulangerie et le bout du quai sont des lieux du prologue : leurs états ne citent que des faits et des savoirs.
const enEnquete = sait('merci-pour-la-nuit')
const boutonsDeComparaison = (Object.keys(COMPARER.boutons) as Verdict[]).map((id) => ({ id, etiquette: COMPARER.boutons[id] }))
export const ELEMENTS_MYSTERE: Element[] = [
  { id: 'panneau-des-suspects', lieu: POSTE, etats: [{ id: 'devine', si: DEVINE }, { id: 'ouvert', si: enEnquete }, { id: 'absent' }], emplacements: 'quatre portraits, deux places d’indice sous chacun', gestes: 'toucher un portrait, puis glisser deux indices dessous', cases: Object.entries(SUSPECTS).map(([id, etiquette]) => ({ id, etiquette })), ecriture: 'imprimerie' },
  { id: 'loupe', lieu: POSTE, etats: [{ id: 'sortie', si: enEnquete }, { id: 'rangee' }], gestes: 'toucher deux papiers, puis un bouton', cases: boutonsDeComparaison, ecriture: 'imprimerie' },
  { id: 'planche', lieu: POSTE, etats: [{ id: 'ouverte', si: vrai('trappe.ouverte') }, { id: 'fermee', si: MEUBLE }, { id: 'cachee' }], gestes: 'toucher pour descendre, une fois ouverte' },
  { id: 'cachettes', lieu: POSTE, etats: [{ id: 'fini', si: GUET }, { id: 'choisie', si: { fait: 'guet.cachette', parmi: ['sac', 'comptoir', 'porte'] } }, { id: 'a-choisir', si: vrai('guet.prevu') }, { id: 'rien' }], emplacements: 'derrière un gros sac, sous le comptoir, derrière la porte', gestes: 'toucher celle qu’on veut' },
  { id: 'lampe', lieu: POSTE, etats: [{ id: 'eteinte', si: tous(vrai('guet.lampe-eteinte'), non(GUET)) }, { id: 'allumee' }], gestes: 'toucher pour l’éteindre' },
  { id: 'lettre-du-guet', lieu: POSTE, etats: [{ id: 'ramassee', si: GUET }, { id: 'posee', si: sait('patte-violette') }, { id: 'absente' }], gestes: 'toucher pour la ramasser et la lire' },
  { id: 'carnet-de-commandes', lieu: BOULANGERIE, etats: [{ id: 'ouvert', si: enEnquete }, { id: 'range' }], gestes: 'toucher un mot ; puis le comparer à la lettre' },
  { id: 'album', lieu: ALBUM, etats: [{ id: 'ouvert', si: POURQUOI }, { id: 'ferme' }], gestes: 'toucher un nom sur la page des gardiens' },
  { id: 'corde-du-tunnel', lieu: TUNNEL, etats: [{ id: 'tachee-de-violet' }], gestes: 'la suivre jusqu’au terrier' },
  { id: 'table-de-mamie', lieu: TERRIER, etats: [{ id: 'lue', si: sait('encre-de-mure') }, { id: 'brouillon' }], gestes: 'toucher le brouillon pour le lire de près' },
  { id: 'fauteuil', lieu: TERRIER, etats: [{ id: 'mamie-berenice' }], gestes: 'toucher pour parler à Mamie' },
  { id: 'porte-du-terrier', lieu: TERRIER, etats: [{ id: 'ouverte', si: vrai('passage.terrier') }, { id: 'fermee' }], gestes: 'toucher pour passer dans les grottes' },
]

// ─── Tableau 1 : les trois questions, chacune donne une piste ───
const piste = (question: 'qui' | 'comment' | 'pourquoi', dits: [si: Condition, texte: string, emotion?: Emotion][]): Moment => ({
  id: `piste.${question}`,
  tranche: A,
  lieu: POSTE,
  fois: 'repetable',
  ancre: 'tableau-d-enquete',
  si: tous(EN_ENQUETE, non(DEVINE)),
  pas: dits.map(([si, texte, emotion], i) => dit(`MY-piste.${question}.${i}`, 'barnabe', texte, emotion ?? BOUGON, { consigne: true, si })),
})
const ecrituresAComparer: Condition = { un: [non(sait('gisele-ecartee')), tous(sait('poeme-bleu'), non(sait('poeme-ecarte')))] }

// ─── Tableau 7 : deviner ───
/** Un autre nom que le bon : Plume imagine la scène (drôle), puis Barnabé fait relire le papier. Rien n'est perdu. */
const devinerAutre = (qui: Exclude<Suspect, 'berenice'>, ecarte: string, scene: string, plume: string, suite: Pas[]): Moment => ({
  id: `deviner.${qui}`,
  tranche: A,
  lieu: POSTE,
  fois: 'repetable',
  ancre: 'panneau-des-suspects',
  si: tous(EN_ENQUETE, GUET, non(DEVINE), non(sait(ecarte))),
  pas: [
    temps(scene),
    dit(`MY-deviner.${qui}`, 'plume', plume, { nom: 'malice', force: 2, nuance: 'imagine la scène, rit' }),
    ...suite,
    { t: 'effets', effets: [{ mettre: `enquete.propose.${qui}`, a: true }, { evenement: `enquete.propose.${qui}` }] },
  ],
})
/** Un portrait déjà écarté : Barnabé dit ce qu'on a vu, sans refaire la scène. */
const dejaEcarte = (qui: Suspect, ecarte: string, texte: string): Moment => ({
  id: `relire.${qui}`,
  tranche: A,
  lieu: POSTE,
  fois: 'repetable',
  ancre: 'panneau-des-suspects',
  si: tous(EN_ENQUETE, non(DEVINE), sait(ecarte)),
  pas: [dit(`MY-relire.${qui}`, 'barnabe', texte, BOUGON)],
})
/** Sous le portrait de Bérénice : le premier indice qui colle se note, le deuxième suffit. Le même ne compte pas deux fois. */
const issueIndice = (i: string): Issue => {
  const su = saitPeutEtre(i)
  if (NE_COLLE_PAS[i]) return { id: i, si: su, aide: true, dit: { qui: 'barnabe', texte: NE_COLLE_PAS[i], emotion: BOUGON } }
  const deuxieme: Effet[] = [{ mettre: 'mystere.devine', a: true }, { mettre: 'enquete.laissee', a: false }, { evenement: 'mystere.devine' }]
  return { id: i, si: tous(su, non({ fait: 'devine.premier', vaut: i })), montre: 'Plume pose l’indice sous le portrait de Bérénice', effets: [{ si: { fait: 'devine.premier', vaut: 'aucun' }, alors: [{ mettre: 'devine.premier', a: i }], sinon: deuxieme }] }
}

// ─── Le poème de Pépin, porté à Rosalie (le jour à la boulangerie, le soir sur la place) ───
const porter = (facon: 'sans-nom' | 'signe', objet: string, montre: string, effets: Effet[], suite: Pas[]): Moment => ({
  id: `porter-le-poeme.${facon}`,
  tranche: A,
  lieu: [BOULANGERIE, 'village.place'],
  fois: 'une',
  si: tous({ possede: objet }, { fait: 'pepin.poeme', vaut: facon }, { present: 'rosalie' }),
  pas: [
    { t: 'geste', geste: 'glisser', sur: 'rosalie', objet, issues: [{ id: 'donne', montre, effets: [{ retirer: objet }, ...effets, { evenement: 'poeme.livre', avec: { facon } }] }] },
    ...suite,
  ],
})

export const MOMENTS_MYSTERE: Moment[] = [
  // ─── 1. La poste, le matin ───
  {
    id: 'trois-pistes',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    si: { joue: 'bruit-sous-le-plancher' },
    pas: [
      temps('Barnabé est déjà devant le tableau d’enquête ; à côté, quatre portraits et une loupe'),
      dit('MY1', 'barnabe', 'La deuxième lettre te remercie pour la nuit de la tempête. Qui était là, cette nuit-là ?', { nom: 'curiosite', force: 2, nuance: 'réfléchit' }),
      dit('MY2', 'barnabe', 'Et l’horloge de la gare qui ne marche plus ! Hmpf. Rien ne va, ici.', { nom: 'colere', force: 1, nuance: 'bougon' }, { si: HORLOGE_ARRETEE }),
      dit('MY3', 'barnabe', 'Trois questions : qui, comment, pourquoi. Par laquelle on commence ?', { nom: 'determination', force: 1 }), // FIXE
      dit('MY3a', 'plume', 'Touche une question du tableau : Barnabé nous donnera une piste.', { nom: 'enthousiasme', force: 1 }, { consigne: true }),
      { t: 'effets', effets: [{ apprendre: 'indice.merci-pour-la-nuit' }, { evenement: 'enquete.commencee' }] },
    ],
  },
  piste('comment', [
    [non(MEUBLE), 'Le bruit d’hier venait du vieux meuble. Pousse-le, on verra bien.'],
    [tous(MEUBLE, non(GUET)), 'Quelqu’un passe par en dessous. Il faut guetter, ce soir.', { nom: 'determination', force: 1 }],
    [GUET, 'La planche est ouverte. Dis-moi chez qui elle mène, et on descend.'],
  ]),
  piste('qui', [
    [tous(ecrituresAComparer, non(GUET)), 'Prends ma loupe, et compare les écritures du tableau.'],
    [tous(non(ecrituresAComparer), non(sait('rosalie-ecartee')), non(GUET)), 'Et Rosalie ? On dit que ses pattes sont toutes violettes. Va voir, à la boulangerie.'],
    [tous(non(ecrituresAComparer), sait('rosalie-ecartee'), non(MEUBLE)), 'Alors, ce n’est pas eux. Et si on regardait sous le vieux meuble ?'],
    [tous(non(ecrituresAComparer), sait('rosalie-ecartee'), MEUBLE, non(GUET)), 'Alors, ce n’est pas eux. Ce soir, on guette, et on verra qui vient.'],
    [GUET, 'Touche un portrait : à ton avis, qui écrit ?'],
  ]),
  piste('pourquoi', [
    [non(POURQUOI), 'Ces lettres parlent toujours de la Lanterne. Va voir le Capitaine, au bout du quai : il connaît les vieilles histoires.'],
    [POURQUOI, 'Hmpf. Quelqu’un cherche un gardien pour la Lanterne. Reste à trouver qui.'],
  ]),
  ...Object.entries(TABLEAU_MYSTERE).map(auTableau),

  // ─── 2. Comment ? Le vieux meuble, en trois fois ───
  {
    id: 'pousser-le-meuble',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    ancre: 'vieux-meuble',
    si: COMMENCE,
    pas: [
      dit('MY4', 'barnabe', 'Pousse-le, toi. Moi, j’ai la patte dans le plâtre !', { nom: 'gene', force: 1, nuance: 'bougon' }), // FIXE
      dit('MY4a', 'plume', 'Touche le meuble pour le pousser. Il est lourd : touche-le plusieurs fois !', { nom: 'determination', force: 1 }, { consigne: true }),
      { t: 'geste', geste: 'toucher', sur: 'vieux-meuble', issues: [{ id: 'pousse', montre: 'Plume pousse de toutes ses forces : le meuble grince et bouge un peu' }] },
      temps('Barnabé glisse sa béquille sous le meuble pour aider'),
      dit('MY4b', 'plume', 'Barnabé m’aide ! Touche encore le meuble.', { nom: 'joie', force: 1 }, { consigne: true }),
      { t: 'geste', geste: 'toucher', sur: 'vieux-meuble', issues: [{ id: 'pousse', montre: 'le meuble glisse encore' }] },
      { t: 'geste', geste: 'toucher', sur: 'vieux-meuble', issues: [{ id: 'pousse', montre: 'le meuble est contre l’autre mur ; dessous, une planche coupée, et de la terre tout autour', effets: [{ mettre: 'meuble.pousse', a: true }, { apprendre: 'indice.terre-fraiche' }, { evenement: 'meuble.pousse' }] }] },
      dit('MY5', 'plume', 'De la terre toute fraîche ! Quelqu’un passe par en dessous.', { nom: 'surprise', force: 3 }), // FIXE
      temps('Barnabé tire sur la planche : elle ne bouge pas'),
      dit('MY6', 'barnabe', 'Fermée par en dessous ! Épingle ta trouvaille au tableau.', { nom: 'surprise', force: 2, nuance: 'bougon' }, { consigne: true }),
    ],
  },

  // ─── 3. Qui ? Les écritures, sur le tableau ───
  comparer('lettres-violettes', { lieu: POSTE, sur: 'loupe', si: { possede: 'lettre-violette-2' }, bon: 'la-meme', montre: 'les deux lettres violettes, côte à côte' }),
  comparer('gisele', { lieu: POSTE, sur: 'loupe', si: sait('lettres-attachees'), bon: 'pas-la-meme', montre: 'la lettre violette et le mot de Gisèle, côte à côte', apprend: 'gisele-ecartee', suite: [dit('MY7', 'barnabe', 'Gisèle attache ses lettres. Ce n’est donc pas elle.', { nom: 'joie', force: 1, nuance: 'bougon, soulagé' })] }),
  comparer('poeme', { lieu: POSTE, sur: 'loupe', si: tous(sait('poeme-bleu'), non(PEPIN)), bon: 'pas-la-meme', montre: 'la lettre violette et le poème bleu, côte à côte', apprend: 'poeme-ecarte', suite: [dit('MY8', 'plume', 'Le poème est écrit tout petit. C’est quelqu’un d’autre !', { nom: 'surprise', force: 1 })] }),

  // ─── 4. Qui ? Chez Rosalie ───
  {
    id: 'chez-rosalie',
    tranche: A,
    lieu: BOULANGERIE,
    fois: 'une',
    ancre: 'carnet-de-commandes',
    si: tous(COMMENCE, { present: 'rosalie' }),
    pas: [
      temps('Rosalie a les pattes toutes violettes ; sur le comptoir, une tarte au glaçage violet et un carnet ouvert'),
      dit('MY9', 'plume', 'Oh, Rosalie… Tes pattes !', { nom: 'surprise', force: 2, nuance: 'chuchoté' }),
      dit('MY9a', 'plume', 'Lis son carnet avec moi. Touche le mot qui dit d’où vient le violet.', { nom: 'curiosite', force: 1 }, { consigne: true }),
      { t: 'defi', defi: 'carnet-de-rosalie' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'carnet-de-commandes',
        defi: 'carnet-de-rosalie',
        issues: [
          { id: 'tarte', aide: true, dit: { qui: 'plume', texte: 'Une tarte, oui. Mais qu’est-ce qu’il y a dedans ?', emotion: { nom: 'curiosite', force: 1 } } },
          { id: 'mures', montre: 'Rosalie éclate de rire et coupe une part de tarte', effets: [{ mettre: 'rosalie.tarte-offerte', a: true }, { evenement: 'rosalie.tarte-offerte' }] },
          { id: 'pattes', aide: true, dit: { qui: 'plume', texte: 'Ses pattes sont tachées, oui. Mais par quoi ?', emotion: { nom: 'curiosite', force: 1 } } },
        ],
      },
      dit('MY10', 'rosalie', 'Moi, écrire en violet ? Ha ha ! Ce sont mes mûres. Tiens, goûte ma tarte.', { nom: 'joie', force: 3 }), // FIXE
      dit('MY10a', 'rosalie', 'J’en ferai une énorme pour la fête !', { nom: 'enthousiasme', force: 2 }),
      dit('MY11', 'plume', 'Maintenant, on compare son carnet et la lettre violette. Touche le carnet.', { nom: 'determination', force: 1 }, { consigne: true }),
    ],
  },
  comparer('rosalie', { lieu: BOULANGERIE, sur: 'carnet-de-commandes', si: { joue: 'chez-rosalie' }, bon: 'pas-la-meme', montre: 'le carnet de Rosalie et la lettre violette, côte à côte', apprend: 'rosalie-ecartee', suite: [dit('MY12', 'plume', 'Rosalie écrit tout petit. Ce n’est pas elle !', { nom: 'joie', force: 2, nuance: 'soulagée' })] }),

  // ─── 5. Pourquoi ? L'album du Capitaine ───
  {
    id: 'la-page-des-gardiens',
    tranche: A,
    lieu: ALBUM,
    fois: 'une',
    ancre: 'album',
    si: COMMENCE,
    pas: [
      dit('MY13', 'capitaine', 'La Lanterne ? Il y a si longtemps… Regarde mon vieil album, petite.', { nom: 'tendresse', force: 2, nuance: 'nostalgique' }),
      temps('le Capitaine ouvre l’album à la page des gardiens'),
      dit('MY13a', 'plume', 'Lis la page avec moi. Touche le nom de celle qui garde la Lanterne aujourd’hui.', { nom: 'curiosite', force: 1 }, { consigne: true }),
      { t: 'defi', defi: 'page-des-gardiens' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'album',
        defi: 'page-des-gardiens',
        issues: GARDIENS.map((g, i): Issue =>
          i === GARDIENS.length - 1
            ? { id: g.id, montre: `le Capitaine pose sa patte sur le portrait de ${g.nom}`, effets: [{ apprendre: 'indice.regle-des-gardiens' }, { apprendre: 'indice.derniere-gardienne' }, { evenement: 'page-des-gardiens.lue' }] }
            : { id: g.id, aide: true, dit: { qui: 'capitaine', texte: i === 0 ? `${g.nom}… C’était le tout premier. Et qui est venu après ?` : `${g.nom} est venue ensuite. Et qui l’a remplacée ?`, emotion: { nom: 'tendresse', force: 1, nuance: 'nostalgique' } } }),
      },
      dit('MY14', 'capitaine', 'Un gardien doit savoir lire et avoir bon cœur. C’est la règle, depuis toujours.', { nom: 'fierte', force: 2, nuance: 'lent, digne' }), // FIXE
      dit('MY14a', 'plume', 'Merci, Capitaine ! J’épingle tout ça au tableau de la poste.', { nom: 'joie', force: 2 }, { consigne: true }),
    ],
  },

  {
    // Un bonus, jamais nécessaire : l'enfant a lu, dans l'album (jeu annexe 17), qu'Olga sonnait la clochette des gardiens. La page
    // joue ce moment quand le jeu le lui dit (`clochetteLue`) ; il ne se montre pas.
    id: 'la-clochette-de-l-album',
    tranche: A,
    lieu: ALBUM,
    fois: 'une',
    ancre: 'album',
    si: { joue: 'la-page-des-gardiens' },
    pas: [{ t: 'effets', effets: [{ mettre: 'album.clochette-lue', a: true }] }],
  },

  // ─── 6. La nuit de guet ───
  {
    // Le bouton écrit, dès que le meuble est poussé. Le guet reste possible tous les soirs.
    id: 'guetter-ce-soir',
    tranche: A,
    lieu: POSTE,
    fois: 'repetable',
    ancre: 'planche',
    si: tous(MEUBLE, non(vrai('guet.prevu'))),
    pas: [
      dit('MY15', 'plume', 'On guette ce soir, ou on cherche encore ?', { nom: 'curiosite', force: 2 }, { consigne: true }),
      {
        t: 'choix',
        options: [
          { id: 'guetter', bouton: 'Guetter ce soir', effets: [{ mettre: 'guet.prevu', a: true }, { si: non(auSoir), alors: [{ attendre: 'soir' }] }] },
          { id: 'continuer', bouton: 'Continuer l’enquête' },
        ],
      },
    ],
  },
  {
    id: 'se-cacher',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    ancre: 'cachettes',
    quand: { moment: ['soir'] },
    si: vrai('guet.prevu'),
    pas: [
      temps('le soir ; Barnabé s’installe dans son fauteuil et ferme un œil'),
      dit('MY16', 'barnabe', 'Moi, je fais semblant de dormir. Toi, cache-toi !', { nom: 'malice', force: 1, nuance: 'à voix basse' }),
      dit('MY16a', 'plume', 'Où je me cache ? Touche le gros sac, le comptoir ou la porte.', { nom: 'enthousiasme', force: 1, nuance: 'chuchoté' }, { consigne: true }),
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'cachettes',
        issues: [
          { id: 'sac', montre: 'Plume se glisse derrière le gros sac de courrier', effets: [{ mettre: 'guet.cachette', a: 'sac' }] },
          { id: 'comptoir', montre: 'Plume se glisse sous le comptoir', effets: [{ mettre: 'guet.cachette', a: 'comptoir' }] },
          { id: 'porte', montre: 'Plume se glisse derrière la porte', effets: [{ mettre: 'guet.cachette', a: 'porte' }] },
        ],
      },
      dit('MY17', 'plume', 'Maintenant, touche la lampe du plafond pour l’éteindre.', { nom: 'determination', force: 1, nuance: 'chuchoté' }, { consigne: true }),
    ],
  },
  {
    id: 'eteindre-la-lampe',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    ancre: 'lampe',
    quand: { moment: ['soir'] },
    si: { joue: 'se-cacher' },
    pas: [{ t: 'geste', geste: 'toucher', sur: 'lampe', issues: [{ id: 'eteinte', montre: 'clic ; il ne reste que la lune, par la fenêtre', effets: [{ mettre: 'guet.lampe-eteinte', a: true }] }] }],
  },
  {
    id: 'la-patte-violette',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    si: { joue: 'eteindre-la-lampe' },
    pas: [
      temps('Barnabé fait semblant de dormir… puis il ronfle pour de bon'),
      temps('grat, grat, grat : la planche se soulève'),
      temps('une patte aux doigts violets pose une lettre sur le plancher, et disparaît'),
      dit('MY18', 'plume', 'Une patte toute violette !', { nom: 'surprise', force: 3, nuance: 'chuchoté' }),
      temps('sous la terre, une clochette s’éloigne : ding, ding, ding…'),
      dit('MY19', 'plume', 'Cette clochette… Je la connais ! Je l’ai suivie dans les grottes.', { nom: 'surprise', force: 2, nuance: 'chuchoté, se souvient' }, { si: vrai('mamie.a-guide-plume') }),
      dit('MY20', 'plume', 'Une clochette, sous la terre… Comme c’est bizarre !', { nom: 'curiosite', force: 2, nuance: 'chuchoté' }, { si: tous(non(vrai('mamie.a-guide-plume')), non(vrai('album.clochette-lue'))) }),
      dit('MY20b', 'plume', 'Une clochette… Comme celle des gardiens, dans l’album !', { nom: 'surprise', force: 2, nuance: 'chuchoté, se souvient' }, { si: tous(non(vrai('mamie.a-guide-plume')), vrai('album.clochette-lue')) }),
      dit('MY20a', 'plume', 'Vite, la lettre ! Touche-la, je la ramasse.', { nom: 'enthousiasme', force: 1 }, { consigne: true }),
      { t: 'effets', effets: [{ apprendre: 'indice.patte-violette' }, { si: { un: [vrai('mamie.a-guide-plume'), vrai('album.clochette-lue')] }, alors: [{ apprendre: 'indice.clochette' }] }] },
    ],
  },
  {
    id: 'lire-la-troisieme-lettre',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    ancre: 'lettre-du-guet',
    si: { joue: 'la-patte-violette' },
    pas: [
      dit('MY20c', 'plume', 'Lis la lettre avec moi. Quand tu as fini, touche le bouton vert.', { nom: 'calme', force: 1 }, { consigne: true }), // la même qu'à la première lettre (R7)
      { t: 'defi', defi: 'lettre-violette-3' },
      { t: 'geste', geste: 'toucher', sur: 'lettre-du-guet', issues: [{ id: 'lue', montre: 'Plume range la troisième lettre violette dans la sacoche', effets: [{ donner: 'lettre-violette-3' }, { evenement: 'lettre-violette.trouvee', avec: { numero: '3' } }] }] },
    ],
  },
  {
    id: 'apres-le-guet',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    si: { joue: 'lire-la-troisieme-lettre' },
    pas: [
      temps('Barnabé se réveille en sursaut'),
      dit('MY21', 'barnabe', 'Hein ? Quoi ? Je ne dormais pas !', { nom: 'gene', force: 2, nuance: 'réveillé en sursaut' }), // FIXE
      temps('la planche est restée ouverte ; dessous, un trou tout noir'),
      dit('MY21a', 'plume', 'Regarde, Barnabé : un tunnel ! On ira demain.', { nom: 'enthousiasme', force: 2 }),
      { t: 'effets', effets: [{ mettre: 'guet.fait', a: true }, { mettre: 'trappe.ouverte', a: true }, { evenement: 'guet.fait' }, { si: auSoir, alors: [{ dormir: true }] }] },
    ],
  },

  // ─── 7. Deviner ───
  {
    id: 'le-matin-du-nom',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    si: { joue: 'apres-le-guet' },
    pas: [
      dit('MY22', 'barnabe', 'Un tunnel sous MA poste ! On ne va pas chez les gens sans savoir qui c’est.', { nom: 'surprise', force: 2, nuance: 'bougon' }),
      dit('MY23', 'barnabe', 'Dis-moi qui c’est, et on descend.', { nom: 'determination', force: 1 }), // FIXE
      dit('MY23a', 'plume', 'Qui écrit en violet ? Touche un portrait.', { nom: 'curiosite', force: 2 }, { consigne: true }),
    ],
  },
  {
    // Les deux boutons écrits qui restent à la poste : laisser l'enquête est permis, y revenir aussi.
    id: 'enquete-ou-horloge',
    tranche: A,
    lieu: POSTE,
    fois: 'repetable',
    ancre: 'barnabe',
    si: tous(EN_ENQUETE, { joue: 'le-matin-du-nom' }, non(DEVINE), HORLOGE_ARRETEE),
    pas: [
      {
        t: 'choix',
        options: [
          { id: 'continuer', bouton: 'Continuer l’enquête', effets: [{ mettre: 'enquete.laissee', a: false }] },
          { id: 'horloge', bouton: 'Aller voir l’horloge', effets: [{ mettre: 'enquete.laissee', a: true }, { aller: 'village.place' }] },
        ],
      },
    ],
  },
  {
    // Un portrait touché avant le guet : ce n'est pas une erreur, c'est trop tôt.
    id: 'pas-encore-de-nom',
    tranche: A,
    lieu: POSTE,
    fois: 'repetable',
    ancre: 'panneau-des-suspects',
    si: tous(COMMENCE, non(GUET)),
    pas: [dit('MY24', 'barnabe', 'Pas si vite ! D’abord, on cherche des indices.', { nom: 'malice', force: 1, nuance: 'bougon' })],
  },
  devinerAutre('gisele', 'gisele-ecartee', 'Plume imagine : Gisèle, à quatre pattes dans le tunnel, son tricot coincé dans les cornes', 'Gisèle, sous le plancher ? Avec ses cornes ?', [
    dit('MY25', 'barnabe', 'Relis son mot. Ses lettres sont-elles attachées ?', BOUGON, { consigne: true }),
  ]),
  devinerAutre('rosalie', 'rosalie-ecartee', 'Plume imagine : Rosalie, bien trop ronde, coincée dans le trou du plancher, une tarte sur la tête', 'Rosalie, dans ce petit trou ? Elle resterait coincée !', [
    dit('MY26', 'barnabe', 'Va relire son carnet, à la boulangerie. Ses lettres sont-elles grosses ?', BOUGON, { consigne: true }),
  ]),
  devinerAutre('flute', 'poeme-ecarte', 'Plume imagine : une boule à piquants roule dans le tunnel en jouant de la flûte, et reste accrochée partout', 'Le joueur de flûte ? Ses piquants s’accrocheraient partout !', [
    dit('MY27', 'barnabe', 'Relis son mot. Ses lettres sont-elles grosses ?', BOUGON, { consigne: true, si: sait('poeme-bleu') }), // FIXE
    dit('MY27a', 'barnabe', 'On n’a rien lu de lui. Va l’écouter, dans la forêt des Murmures.', BOUGON, { consigne: true, si: non(sait('poeme-bleu')) }),
  ]),
  dejaEcarte('gisele', 'gisele-ecartee', 'On a comparé : Gisèle attache ses lettres. Cherchons quelqu’un d’autre.'),
  dejaEcarte('rosalie', 'rosalie-ecartee', 'On a comparé : Rosalie écrit tout petit. Cherchons quelqu’un d’autre.'),
  dejaEcarte('flute', 'poeme-ecarte', 'On l’a vu : lui, il écrit tout petit. Cherchons quelqu’un d’autre.'),
  {
    id: 'deviner.berenice',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    ancre: 'panneau-des-suspects',
    si: tous(EN_ENQUETE, GUET, non(DEVINE)),
    pas: [
      temps('Plume avance le portrait de Bérénice'),
      dit('MY28', 'barnabe', 'Bérénice ? Montre-moi deux indices qui parlent d’elle.', { nom: 'curiosite', force: 2, nuance: 'bougon, intéressé' }, { consigne: true }),
      { t: 'effets', effets: [{ mettre: 'devine.portrait', a: true }, { mettre: 'enquete.propose.berenice', a: true }, { evenement: 'enquete.propose.berenice' }] },
    ],
  },
  {
    id: 'un-indice-pour-berenice',
    tranche: A,
    lieu: POSTE,
    fois: 'repetable',
    ancre: 'panneau-des-suspects',
    si: tous(EN_ENQUETE, vrai('devine.portrait'), non(DEVINE)),
    pas: [
      { t: 'geste', geste: 'glisser', sur: 'panneau-des-suspects', issues: [...COLLE_A_BERENICE, ...Object.keys(NE_COLLE_PAS)].map(issueIndice) },
      dit('MY29', 'barnabe', 'Hmpf. Ça colle. Il m’en faut encore un.', { nom: 'curiosite', force: 2, nuance: 'bougon' }, { consigne: true, si: non(DEVINE) }),
    ],
  },
  {
    id: 'bien-devine',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    si: DEVINE,
    pas: [
      dit('MY30', 'barnabe', 'Bérénice… Hmpf. Tout colle. Descends lui demander pourquoi.', { nom: 'fierte', force: 2, nuance: 'bougon qui cache sa fierté' }), // FIXE
      dit('MY30a', 'plume', 'Touche le trou du plancher : je descends !', { nom: 'determination', force: 2 }, { consigne: true }),
    ],
  },

  // ─── 8. Sous la poste ───
  {
    id: 'dans-le-tunnel',
    tranche: A,
    lieu: TUNNEL,
    fois: 'une',
    auto: true,
    pas: [
      temps('un tunnel de terre, étroit ; une corde court le long du mur, tachée de violet'),
      dit('MY31', 'plume', 'Il fait noir, mais je n’ai pas peur. Touche la corde : je la suis.', { nom: 'determination', force: 2, nuance: 'se donne du courage' }, { consigne: true }),
    ],
  },
  {
    id: 'chez-mamie-berenice',
    tranche: A,
    lieu: TERRIER,
    fois: 'une',
    auto: true,
    pas: [
      temps('un terrier tout rond : une table, de grandes feuilles, une plume d’oie, un pot d’encre ; Mamie Bérénice est dans son fauteuil'),
      dit('MY32', 'mamie-berenice', 'Je reconnais ton pas, petit facteur. Je t’attendais.', { nom: 'tendresse', force: 3 }), // FIXE
      dit('MY33', 'plume', 'La clochette des grottes ! C’était toi !', { nom: 'surprise', force: 2 }, { si: vrai('mamie.a-guide-plume') }),
      dit('MY34', 'mamie-berenice', 'Regarde donc ce qu’il y a sur ma table.', { nom: 'malice', force: 1 }, { consigne: true }),
    ],
  },
  {
    id: 'le-brouillon',
    tranche: A,
    lieu: TERRIER,
    fois: 'une',
    ancre: 'table-de-mamie',
    si: { joue: 'chez-mamie-berenice' },
    pas: [
      { t: 'defi', defi: 'brouillon-de-mamie' },
      { t: 'geste', geste: 'toucher', sur: 'table-de-mamie', issues: [{ id: 'lu', montre: 'à côté du brouillon, un pot d’encre qui sent la mûre', effets: [{ apprendre: 'indice.encre-de-mure' }] }] },
      dit('MY35', 'plume', 'C’est ma toute première lettre violette ! Et ton encre sent la mûre.', { nom: 'surprise', force: 2, nuance: 'émue' }),
    ],
  },
  {
    id: 'le-secret-du-terrier',
    tranche: A,
    lieu: TERRIER,
    fois: 'une',
    auto: true,
    si: { joue: 'le-brouillon' },
    pas: [
      // La page des gardiens lue : c'est l'enfant qui sait. Sinon, Mamie le raconte.
      dit('MY36', 'plume', 'Tu cherches un nouveau gardien !', { nom: 'enthousiasme', force: 2 }, { si: POURQUOI }), // FIXE
      dit('MY37', 'mamie-berenice', 'Je suis la gardienne de la Grande Lanterne. Et je cherche qui la gardera après moi.', { nom: 'fierte', force: 1, nuance: 'douce' }, { si: non(POURQUOI) }),
      dit('MY38', 'mamie-berenice', 'Mes yeux sont trop vieux pour la Lanterne. Il me fallait quelqu’un qui sait lire et qui a bon cœur.', { nom: 'tristesse', force: 1, nuance: 'puis un sourire' }), // FIXE
      dit('MY39', 'mamie-berenice', 'Je me cachais pour voir si tu es gentille avec tout le monde, même quand personne ne regarde.', { nom: 'tendresse', force: 2 }), // FIXE
      dit('MY40', 'mamie-berenice', 'Chut ! Garde mon secret jusqu’à la fête. Tu peux le dire à Barnabé, ce vieux bougon sait se taire.', { nom: 'malice', force: 2, nuance: 'à voix basse' }), // FIXE
      temps('Mamie ouvre sa vieille porte en bois : derrière, ce sont les grottes'),
      dit('MY41', 'mamie-berenice', 'Par là, tu arrives dans les grottes. Passe quand tu veux, ma porte reste ouverte.', { nom: 'tendresse', force: 2 }),
      dit('MY42', 'plume', 'Je remonte tout dire à Barnabé !', { nom: 'joie', force: 2 }, { consigne: true }),
      {
        t: 'effets',
        effets: [
          { apprendre: 'indice.regle-des-gardiens' },
          { apprendre: 'indice.derniere-gardienne' },
          { mettre: 'mystere.resolu', a: true },
          { mettre: 'passage.terrier', a: true },
          // Un secret : jamais un événement public (Margot et le journal n'en disent rien).
          { evenement: 'mystere.resolu' },
        ],
      },
    ],
  },
  {
    id: 'revoir-mamie',
    tranche: A,
    lieu: TERRIER,
    fois: 'repetable',
    ancre: 'fauteuil',
    si: RESOLU,
    pas: [dit('MY43', 'mamie-berenice', 'Écoute… Toute l’île prépare la fête. Et toi, tu sais garder un secret.', { nom: 'tendresse', force: 2 })],
  },

  // ─── 9. Le secret ───
  {
    id: 'le-dire-a-barnabe',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    si: tous(RESOLU, non(SECRET_DIT)),
    pas: [
      temps('Plume sort du trou, de la terre plein les plumes, et chuchote à l’oreille de Barnabé'),
      dit('MY44', 'barnabe', 'La gardienne de la Lanterne… sous MA poste ! Hmpf. Je ne dirai rien. Foi de facteur.', { nom: 'fierte', force: 2, nuance: 'ému, à voix basse' }),
      { t: 'effets', effets: [{ mettre: 'secret.barnabe', a: true }] },
    ],
  },
  {
    id: 'margot-veut-savoir',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    si: tous({ joue: 'le-dire-a-barnabe' }, non(SECRET_DIT)),
    pas: [
      temps('Margot passe la tête par la fenêtre'),
      dit('MY45', 'margot', 'Alors ? Alors ? C’est qui ?', { nom: 'curiosite', force: 3 }, { consigne: true }), // FIXE
    ],
  },
  {
    id: 'c-est-un-secret',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    ancre: 'fenetre-de-la-poste',
    si: tous({ joue: 'margot-veut-savoir' }, non(SECRET_DIT)),
    pas: [
      // Plume répond toute seule : un bouton seul n'est pas un choix (Jérémie, 26/12).
      dit('MY46', 'plume', 'C’est un secret !', { nom: 'malice', force: 3 }), // FIXE
      { t: 'effets', effets: [{ mettre: 'secret.garde', a: true }, { evenement: 'secret.garde' }] },
      dit('MY47', 'margot', 'Un secret ? Oh, un secret ! Tout le monde va vouloir savoir !', { nom: 'enthousiasme', force: 3 }),
    ],
  },
  {
    // Le deuxième auteur : le poème bleu reste au tableau tant que Pépin n'est pas rencontré.
    id: 'et-celui-la',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    si: tous({ joue: 'c-est-un-secret' }, non(SECRET_DIT), sait('poeme-bleu'), non(PEPIN)),
    pas: [
      temps('Barnabé montre le poème bleu, resté au tableau'),
      dit('MY48', 'barnabe', 'Et celui-là, qui l’a écrit ?', { nom: 'curiosite', force: 2, nuance: 'bougon' }), // FIXE
      dit('MY49', 'plume', 'Quelqu’un jouait de la flûte, dans la forêt des Murmures. J’y retourne !', { nom: 'enthousiasme', force: 2 }, { consigne: true }),
    ],
  },

  // ─── Pépin, le deuxième auteur ───
  {
    id: 'la-flute-du-tronc',
    tranche: A,
    lieu: MURMURES,
    fois: 'une',
    auto: true,
    si: tous(COMMENCE, { joue: 'dans-les-murmures' }, { possede: 'poeme-bleu' }),
    pas: [
      temps('la flûte joue tout près ; elle vient du tronc creux'),
      dit('MY50', 'plume', 'La flûte est dans le tronc ! Pose le poème devant, et je recule.', { nom: 'curiosite', force: 2, nuance: 'chuchoté' }, { consigne: true }),
    ],
  },
  {
    id: 'poser-le-poeme',
    tranche: A,
    lieu: MURMURES,
    fois: 'une',
    ancre: 'tronc-creux',
    si: tous({ joue: 'la-flute-du-tronc' }, { possede: 'poeme-bleu' }),
    pas: [
      { t: 'geste', geste: 'glisser', sur: 'tronc-creux', objet: 'poeme-bleu', issues: [{ id: 'pose', montre: 'Plume pose le poème devant le tronc et recule de trois pas ; un museau sort, puis tout un hérisson', effets: [{ mettre: 'pepin.rencontre', a: true }, { apprendre: 'indice.poeme-ecarte' }, { evenement: 'pepin.rencontre' }] }] },
      dit('MY51', 'pepin', 'Oh… Mon poème ! C’est… c’est moi qui l’ai écrit.', { nom: 'gene', force: 3, nuance: 'rougit, toute petite voix' }),
      dit('MY52', 'pepin', 'Il est pour Rosalie. Mais je n’ai pas osé signer.', { nom: 'gene', force: 2, nuance: 'toute petite voix' }),
      dit('MY53', 'plume', 'On peut le porter comme ça, ou t’aider à signer. Que fait-on ?', { nom: 'tendresse', force: 2 }, { consigne: true }),
    ],
  },
  {
    id: 'poeme-de-pepin',
    tranche: A,
    lieu: MURMURES,
    fois: 'une',
    ancre: 'tronc-creux',
    si: { joue: 'poser-le-poeme' },
    pas: [
      {
        t: 'choix',
        options: [
          { id: 'sans-nom', bouton: 'Porter le poème sans nom', effets: [{ mettre: 'pepin.poeme', a: 'sans-nom' }] },
          { id: 'signer', bouton: 'L’aider à signer', effets: [{ mettre: 'pepin.poeme', a: 'signe' }, { retirer: 'poeme-bleu' }, { donner: 'poeme-signe' }] },
        ],
      },
    ],
  },
  {
    id: 'pepin-confie-son-poeme',
    tranche: A,
    lieu: MURMURES,
    fois: 'une',
    auto: true,
    si: { joue: 'poeme-de-pepin' },
    pas: [
      temps('Pépin rend le poème et se cache derrière ses piquants', { fait: 'pepin.poeme', vaut: 'sans-nom' }),
      dit('MY54', 'pepin', 'Merci… Tu ne lui diras pas que c’est moi, hein ?', { nom: 'gene', force: 2 }, { si: { fait: 'pepin.poeme', vaut: 'sans-nom' } }),
      temps('Pépin s’applique, la langue tirée, et écrit son nom', { fait: 'pepin.poeme', vaut: 'signe' }),
      { t: 'defi', defi: 'poeme-signe', si: { fait: 'pepin.poeme', vaut: 'signe' } },
      dit('MY55', 'pepin', 'Voilà ! J’ai osé ! Mon cœur fait boum, boum, boum.', { nom: 'joie', force: 2, nuance: 'timide et fier' }, { si: { fait: 'pepin.poeme', vaut: 'signe' } }),
      dit('MY56', 'plume', 'Je porte le poème à Rosalie.', { nom: 'determination', force: 1 }, { consigne: true }),
    ],
  },
  porter('sans-nom', 'poeme-bleu', 'Rosalie lit le poème et serre le papier contre son cœur', [], [
    dit('MY57', 'rosalie', 'Comme c’est joli… Mais qui m’écrit donc de si jolies choses ?', { nom: 'tendresse', force: 3, nuance: 'touchée, rêveuse' }),
    temps('au loin, dans les arbres, une petite flûte se met à jouer'),
  ]),
  porter('signe', 'poeme-signe', 'Rosalie lit le poème et sourit jusqu’aux oreilles', [{ mettre: 'fete.invite.pepin', a: true }], [
    dit('MY58', 'rosalie', 'C’est Pépin ! Dis-lui de venir à la fête avec sa flûte. Je lui garde une place, et une part de tarte !', { nom: 'joie', force: 3, nuance: 'émue' }),
  ]),
]

// ─── Les buts, lieu par lieu (redits quand l'enfant tourne en rond) ───
const AILLEURS = ['village.rue-de-mirabou', 'port.quai', ALBUM, BOULANGERIE]
const VERS: Record<string, string> = { 'village.rue-de-mirabou': 'village.place', 'port.quai': 'village.place', [ALBUM]: 'port.quai', [BOULANGERIE]: 'village.place', 'village.place': POSTE, [TERRIER]: TUNNEL, [TUNNEL]: POSTE }
/** Le poème de Pépin peut encore se porter après la fête ; l'enquête, elle, est finie. */
const BUTS_DU_POEME = ['MB1', 'MB2', 'MB3', 'MB23', 'MB24', 'MB28']
const but = (cle: string, lieux: string[], si: Condition, texte: string, vers?: string): But[] =>
  lieux.map((lieu) => ({ lieu, si: tous(BUTS_DU_POEME.includes(cle.split('.')[0]) ? COMMENCE : EN_ENQUETE, si), ...(vers ?? VERS[lieu] ? { vers: vers ?? VERS[lieu] } : {}), etape: cle, dit: { qui: 'plume', texte, emotion: { nom: 'determination', force: 1 }, consigne: true, cle: lieux.length > 1 ? `${cle}.${lieu}` : cle } }))
/** Pépin a choisi : son poème attend Rosalie dans la sacoche. */
const POEME_A_PORTER: Condition = tous(non({ fait: 'pepin.poeme', vaut: 'aucun' }), { un: [{ possede: 'poeme-bleu' }, { possede: 'poeme-signe' }] })
/** Un seul but à la fois : le premier dont la condition est vraie, dans le lieu où l'on est. PROPOSÉS. */
export const BUTS_MYSTERE: But[] = [
  // Le poème de Pépin passe devant : il est court, et Rosalie est tout près.
  ...but('MB1', [BOULANGERIE], tous(POEME_A_PORTER, { present: 'rosalie' }), 'J’ai le poème pour Rosalie, dans ma sacoche.'),
  ...but('MB23', ['village.place'], tous(POEME_A_PORTER, non(auSoir)), 'Rosalie est à la boulangerie. Je lui porte le poème.', BOULANGERIE),
  ...but('MB24', ['village.place'], tous(POEME_A_PORTER, auSoir), 'Rosalie est là ! Donne-lui le poème, dans ma sacoche.'),
  ...but('MB2', [MURMURES], tous({ joue: 'poser-le-poeme' }, { fait: 'pepin.poeme', vaut: 'aucun' }), 'Pépin nous attend. On l’aide comment ?'),
  // Revenu écouter le joueur de flûte sans avoir vu son poème (PROPOSÉ, lot RE).
  ...but('MB30', [MURMURES], tous(non(PEPIN), non(sait('poeme-bleu'))), 'Il y a un papier bleu par terre, sur le sentier. Touche-le.'),
  ...but('MB3', [MURMURES], tous(non(PEPIN), { possede: 'poeme-bleu' }), 'Pose le poème bleu devant le tronc creux.'),
  // Le jour de l'enquête.
  ...but('MB4', [BOULANGERIE], tous(non(DEVINE), { present: 'rosalie' }, non({ joue: 'chez-rosalie' })), 'Le carnet de Rosalie est ouvert. Touche-le, on va le lire.'),
  ...but('MB5', [BOULANGERIE], tous(non(DEVINE), { joue: 'chez-rosalie' }, non(sait('rosalie-ecartee'))), 'On compare le carnet et la lettre violette ? Touche le carnet.'),
  ...but('MB6', [ALBUM], tous(non(DEVINE), non(POURQUOI)), 'Touche l’album du Capitaine : il parle de la Lanterne.'),
  ...but('MB7', [POSTE], tous(non(MEUBLE)), 'Touche le vieux meuble pour le pousser, ou une question du tableau pour une piste.'),
  ...but('MB8', [POSTE], tous(vrai('guet.prevu'), non({ joue: 'se-cacher' })), 'Il me faut une cachette ! Touche le gros sac, le comptoir ou la porte.'),
  ...but('MB9', [POSTE], tous({ joue: 'se-cacher' }, non({ joue: 'eteindre-la-lampe' })), 'Il faut qu’il fasse tout noir. Touche la lampe, au plafond.'),
  ...but('MB10', [POSTE], tous({ joue: 'la-patte-violette' }, non({ joue: 'lire-la-troisieme-lettre' })), 'La lettre est par terre. Touche-la.'),
  ...but('MB11', [POSTE], tous(MEUBLE, non(vrai('guet.prevu'))), 'Touche la planche pour guetter ce soir, ou une question du tableau pour une piste.'),
  ...but('MB12', [POSTE], tous(vrai('devine.portrait'), non(DEVINE)), 'Pose sous le portrait un indice qui parle de Bérénice.'),
  ...but('MB13', [POSTE], tous(GUET, non(DEVINE)), 'Qui écrit en violet ? Touche un portrait.'),
  ...but('MB14', [POSTE], tous(DEVINE, non(RESOLU)), 'On descend ! Touche le trou du plancher.', TUNNEL),
  ...but('MB15', ['village.place'], tous(non(GUET), non(sait('rosalie-ecartee')), non(POURQUOI)), 'On cherche des indices : Rosalie est à la boulangerie, et le Capitaine au bout du quai.'),
  ...but('MB25', ['village.place'], tous(non(GUET), non(sait('rosalie-ecartee')), POURQUOI), 'On cherche encore un indice : Rosalie est à la boulangerie.', BOULANGERIE),
  ...but('MB26', ['village.place'], tous(non(GUET), sait('rosalie-ecartee'), non(POURQUOI)), 'On cherche encore un indice : le Capitaine est au bout du quai.', 'port.quai'),
  ...but('MB27', ['port.quai'], tous(non(GUET), non(POURQUOI)), 'Le Capitaine est au bout du quai, avec son vieil album.', ALBUM),
  ...but('MB16', ['village.place', ...AILLEURS], tous(non(RESOLU), non(vrai('enquete.laissee'))), 'Je retourne à la poste, voir Barnabé.'),
  // Sous la poste.
  ...but('MB17', [TUNNEL], non(RESOLU), 'Touche la corde : elle mène tout au bout du tunnel.', TERRIER),
  ...but('MB18', [TERRIER], tous(non(RESOLU), non({ joue: 'le-brouillon' })), 'Touche la feuille, sur la table de Mamie.'),
  ...but('MB19', [TERRIER, TUNNEL], tous(RESOLU, non(vrai('secret.barnabe'))), 'Je remonte à la poste, voir Barnabé.'),
  ...but('MB20', [POSTE], tous({ joue: 'margot-veut-savoir' }, non({ joue: 'c-est-un-secret' })), 'Margot attend une réponse.'),
  // Une fois le passage ouvert, il mène à la forêt de Pépin, et il en ramène.
  ...([[POSTE, TUNNEL], [TUNNEL, TERRIER], [TERRIER, 'grottes.galerie'], ['grottes.galerie', 'foret.lisiere'], ['foret.lisiere', MURMURES]] as const).flatMap(([de, vers]) => but(`MB21.${de}`, [de], tous({ joue: 'et-celui-la' }, non(PEPIN)), 'Le passage de Mamie mène jusqu’à la forêt des Murmures.', vers)),
  ...([[MURMURES, 'foret.lisiere'], ['foret.lisiere', 'grottes.galerie'], ['grottes.galerie', TERRIER], [TERRIER, TUNNEL], [TUNNEL, POSTE], [POSTE, 'village.place']] as const).flatMap(([de, vers]) => but(`MB22.${de}`, [de], tous(RESOLU, POEME_A_PORTER), 'Je porte le poème à Rosalie, au village.', vers)),
  // Le passage de Mamie n'est pas encore ouvert : par la halte et le pont, comme à l'aller.
  ...([[MURMURES, 'foret.lisiere'], ['foret.lisiere', 'riviere.rive-est'], ['riviere.rive-est', 'riviere.rive-ouest'], ['riviere.rive-ouest', 'village.place']] as const).flatMap(([de, vers]) => but(`MB28.${de}`, [de], tous(non(RESOLU), POEME_A_PORTER), 'Je porte le poème à Rosalie, au village.', vers)),
]

// ─── Les défis ───
const partout = (texte: string) => ({ P1: { texte }, P3: { texte }, P5: { texte } })
const page = (debut: string, entre: string, fin = '') => ({ texte: `${debut} ${GARDIENS.map((g) => g.nom).join(entre)}. Le gardien choisit le suivant.${fin}` })
export const DEFIS_MYSTERE: Defi[] = [
  {
    id: 'lettre-violette-3',
    tranche: A,
    but: 'lire la lettre du guet, sans piège : elle dit de venir quand on sait qui écrit',
    attendu: { type: 'accompagne' },
    consigne: ECRITURE_DE_BERENICE,
    reponse: 'aucune',
    constantes: ['Tu cherches bien', 'viens me voir'],
    versions: {
      P1: { texte: 'Tu cherches bien. Viens me voir.' },
      P3: { texte: 'Tu cherches bien, petit facteur. Si tu sais qui je suis, viens me voir.' },
      P5: { texte: 'Tu cherches bien, petit facteur. Si tu sais qui je suis, viens me voir. Ma porte est sous le vieux meuble.' },
    },
  },
  {
    id: 'carnet-de-rosalie',
    tranche: A,
    but: 'lire le carnet de commandes et toucher le mot qui dit d’où vient le violet',
    attendu: { type: 'un', parmi: ['tarte', 'mures', 'pattes'], bon: 'mures' },
    // De toutes petites lettres attachées, comme sur le carnet accepté par Jérémie (lot ED3) : ce n'est pas l'écriture de la lettre violette.
    consigne: 'attachee',
    reponse: 'geste',
    mots: ['tarte', 'mûres', 'pattes'],
    // « û » : aucune source ne l'apporte encore ; Plume lit le carnet avec l'enfant.
    horsSocle: ['mûres'],
    constantes: ['mûres', 'violettes'],
    erreurs: ['touche ce qui est taché (les pattes) au lieu de ce qui tache', 'touche la tarte entière'],
    versions: {
      P1: { texte: 'Tarte aux mûres. Mes pattes sont violettes !' },
      P3: { texte: 'Mardi : une tarte aux mûres pour Hector. Mes pattes sont toutes violettes !' },
      P5: { texte: 'Mardi : une tarte aux mûres pour Hector. Mes pattes sont toutes violettes ! Ne pas oublier le sucre.' },
    },
  },
  {
    id: 'page-des-gardiens',
    tranche: A,
    but: 'lire la page des gardiens et toucher le nom de celle qui garde la Lanterne aujourd’hui (la dernière de la liste)',
    attendu: { type: 'un', parmi: GARDIENS.map((g) => g.id), bon: 'berenice' },
    consigne: 'imprimerie',
    reponse: 'geste',
    mots: GARDIENS.map((g) => g.nom),
    constantes: [...GARDIENS.map((g) => g.nom), 'suivant'],
    erreurs: ['touche le premier nom de la liste au lieu du dernier'],
    versions: {
      P1: page('Gardiens de la Lanterne :', ', '),
      P3: page('Les gardiens de la Lanterne :', ', puis '),
      P5: page('Les gardiens de la Lanterne :', ', puis ', ' Il choisit quelqu’un qui sait lire et qui a bon cœur.'),
    },
  },
  {
    id: 'brouillon-de-mamie',
    tranche: A,
    but: 'reconnaître la toute première lettre violette (sans piège : lu avec Plume)',
    attendu: { type: 'accompagne' },
    consigne: ECRITURE_DE_BERENICE,
    reponse: 'aucune',
    constantes: ['Mirabou', 'besoin'],
    versions: partout('Viens à Mirabou. On a besoin de toi.'),
  },
  {
    id: 'poeme-signe',
    tranche: A,
    but: 'relire le poème bleu, maintenant signé (sans piège : lu avec Plume)',
    attendu: { type: 'accompagne' },
    consigne: 'imprimerie',
    reponse: 'aucune',
    constantes: ['pain', 'Pépin'],
    versions: partout('Ton pain est doux comme la lune. Je pense à toi. Pépin ♪'),
  },
]
