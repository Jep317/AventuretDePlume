import type { Defi, Effet, Moment, Pas } from '../noyau/types'

/**
 * La rive est, la première fois (lot RM, 21/12). Décisions de Jérémie du 21/12 (~21 h 40 à 21 h 58) :
 * - la halte (le lieu `riviere.rive-est`) est le carrefour de la rive est : TOUTES les arrivées y mènent (pont, passerelle,
 *   radeau au débarcadère juste dessous, sortie des grottes à la lisière, bateau à la crique de la plage est) ;
 * - la halte est le terminus des promeneurs : un panneau au butoir ; après, c'est la forêt sauvage, à pied ;
 *   forêt et montagne restent fermées jusqu'après la tempête ;
 * - C, D, E (radeau, grottes, bateau) ne touchent pas la dispute : `riviere.voie` reste où elle est, A, B et la passe
 *   restent jouables. ACCROCHE (nuit de tempête, hors de ce lot) : une quatrième voie, Augustin et Firmin ensemble au
 *   barrage, réconciliés, poutres partagées, sans chenal ;
 * - le secret de l'île du lac (voie B seulement) : le VIEUX FANAL DES GARDIENS (une lumière de plus pour la fête, une
 *   couleur à elle ; une inscription gravée sur son pied dit le « pourquoi ») et le TRÉSOR DES ÉCUREUILS (cachette de
 *   noisettes et d'objets brillants ; ils offrent un objet du vestiaire). Accès : le radeau, porté au lac par les
 *   écureuils, sinon les palmes. Ici, seulement l'accroche : on aperçoit l'île et le fanal à la longue-vue.
 *
 * Toutes les répliques, étiquettes et textes de défi de ce fichier sont PROPOSÉS : à relire en jeu par Jérémie.
 * La voix ne lit jamais le texte d'un défi, ni le panneau, ni les bras du poteau.
 */
const A = 2
const C = 3

/** Les deux lettres de la rive est : la lettre → le bras du poteau qui mène chez son destinataire. */
const ADRESSES: Record<string, string> = {
  'lettre.gisele': 'alpage',
  'lettre.anatole': 'observatoire',
}
/** Les mots du baromètre du professeur, du beau temps à la tempête (identifiant → étiquette sous le cadran). */
const MOTS_DU_BAROMETRE: Record<string, string> = { beau: 'beau', variable: 'variable', pluie: 'pluie', tempete: 'tempête' }
/** À qui l'hirondelle peut porter le mot (l'ordre des boutons ne met pas la bonne réponse en premier). */
const DESTINATAIRES = [['ondine', 'Ondine'], ['margot', 'Margot'], ['rosalie', 'Rosalie']] as const
/** Le mot de l'hirondelle : le début est déjà écrit, l'enfant écrit la fin (un mot de ses dictées ; choix de Jérémie). */
const MOT_HIRONDELLE = { debut: 'Attention, tempête ! Ne reste pas', mot: 'dehors' }
export const RIVE_EST = { ADRESSES, MOTS_DU_BAROMETRE, DESTINATAIRES, MOT_HIRONDELLE }

/** La première arrivée par la lisière ou la crique : le sentier mène à la halte (Jérémie, 21 h 53). */
const versLaHalte = (id: string, tranche: number, lieu: string, montre: string): Moment => ({
  id,
  tranche,
  lieu,
  fois: 'une',
  auto: true,
  si: { non: { evenement: 'halte.atteinte' } },
  pas: [
    { t: 'temps', montre },
    { t: 'effets', effets: [{ aller: 'riviere.rive-est' }] },
  ],
})

export const MOMENTS_RIVE_EST: Moment[] = [
  versLaHalte('vers-la-halte.lisiere', A, 'foret.lisiere', 'sous les grands arbres, un sentier descend vers une petite halte au bout des rails'),
  versLaHalte('vers-la-halte.plage', C, 'foret.plage-est', 'de la crique, un sentier monte vers la lisière, puis vers une petite halte au bout des rails'),

  // ─── E1 : l'arrivée à la halte (la première fois, d'où qu'on vienne) ───
  {
    id: 'a-la-halte',
    tranche: A,
    lieu: 'riviere.rive-est',
    fois: 'une',
    auto: true,
    pas: [
      { t: 'temps', montre: 'une petite halte en hauteur : un quai de bois, un abri, un banc ; derrière, la montagne du Grand Sapin' },
      { t: 'temps', si: { vue: 'train.roule', vaut: true }, montre: 'le petit train attend au butoir, sa cheminée fume encore' },
      // Le terminus des promeneurs : le panneau du butoir (étiquette, lue par l'enfant, jamais par la voix).
      { t: 'temps', montre: 'au bout des rails, le butoir et son panneau ; après, la forêt sauvage' },
      // À relire en jeu (RM).
      { t: 'dit', qui: 'plume', texte: 'On voit toute la montagne d’ici !', emotion: { nom: 'joie', force: 3, nuance: 'émerveillée' }, cle: 'RE1' },
      // Les deux lettres de la rive est, que Barnabé a données la veille (fin du prologue, lot CR7). Une partie d'avant ce
      // lot ne les a pas encore : elle les reçoit ici.
      { t: 'temps', montre: 'Plume sort de la sacoche les deux lettres de Barnabé' },
      {
        t: 'effets',
        effets: [
          ...Object.keys(ADRESSES).map((l): Effet => ({ si: { non: { possede: l } }, alors: [{ donner: l }] })),
          { evenement: 'halte.atteinte', public: true },
        ],
      },
      // Validé par Jérémie le 22/12 (texte 50). On touche la longue-vue ou le poteau, dans l'ordre qu'on veut.
      { t: 'dit', qui: 'plume', texte: 'Voilà l’autre rive ! Où habitent les gens de mes deux lettres ?', emotion: { nom: 'curiosite', force: 2 }, consigne: true, cle: 'RE2' },
    ],
  },

  // ─── E2 : la longue-vue (la Grande Lanterne, son cristal fendu) ───
  {
    id: 'regarder-au-loin',
    tranche: A,
    lieu: 'riviere.rive-est',
    fois: 'une',
    ancre: 'longue-vue',
    si: { joue: 'a-la-halte' },
    pas: [
      { t: 'geste', geste: 'toucher', sur: 'longue-vue', issues: [{ id: 'regarde', montre: 'Plume met l’œil à la longue-vue ; tout se rapproche' }] },
      { t: 'temps', montre: 'tout là-haut, la Grande Lanterne ; son cristal est fendu, elle brille mal' },
      // À relire en jeu (RM).
      { t: 'dit', qui: 'plume', texte: 'La Grande Lanterne ! Son cristal est fendu…', emotion: { nom: 'surprise', force: 2, nuance: 'puis triste' }, cle: 'RE3' },
      { t: 'temps', montre: 'plus bas, l’alpage et ses prés ; sur une colline, le dôme de l’observatoire' },
      // Voie B seulement : l'accroche de l'île du lac (le fanal des gardiens).
      { t: 'temps', si: { fait: 'riviere.voie', vaut: 'firmin' }, montre: 'sur le lac du barrage, une petite île ; une vieille tour de pierre, avec un fanal éteint' },
      {
        t: 'effets',
        effets: [
          { apprendre: 'lanterne.fendue' },
          { si: { fait: 'riviere.voie', vaut: 'firmin' }, alors: [{ apprendre: 'piste.fanal-de-l-ile' }] },
          { evenement: 'lanterne.vue' },
        ],
      },
    ],
  },

  // ─── E3 : le poteau à quatre bras (lire l'adresse d'une lettre, toucher le bon bras) ───
  {
    id: 'poteau-de-l-est',
    tranche: A,
    lieu: 'riviere.rive-est',
    fois: 'une',
    ancre: 'poteau',
    si: { joue: 'a-la-halte' },
    pas: [
      { t: 'temps', montre: 'un poteau à quatre bras ; Plume sort les deux lettres de la sacoche' },
      // À relire en jeu (RM).
      { t: 'dit', qui: 'plume', texte: 'Je lis l’adresse, et je cherche le bon chemin.', emotion: { nom: 'determination', force: 1 }, consigne: true, cle: 'RE4' },
    ],
  },
  ...Object.entries(ADRESSES).map(([lettre, bras]): Moment => ({
    id: `adresse.${lettre.slice(7)}`,
    tranche: A,
    lieu: 'riviere.rive-est',
    fois: 'une',
    si: { tous: [{ joue: 'poteau-de-l-est' }, { possede: lettre }] },
    pas: [
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'poteau',
        objet: lettre,
        defi: 'poteau-de-l-est',
        issues: [
          { id: 'bon-bras', montre: `Plume regarde le chemin du bras « ${bras} » ; il monte loin`, effets: [{ apprendre: `chemin.${bras}` }, { evenement: 'adresse.lue', avec: { lettre } }] },
          { id: 'autre-bras', aide: true, montre: 'Plume compare l’adresse et le bras ; ce n’est pas le même mot' },
        ],
      },
    ],
  })),
  {
    id: 'chemins-trouves',
    tranche: A,
    lieu: 'riviere.rive-est',
    fois: 'une',
    auto: true,
    si: { tous: Object.keys(ADRESSES).map((l) => ({ joue: `adresse.${l.slice(7)}` })) },
    pas: [
      // On ne monte pas encore : forêt et montagne restent fermées jusqu'après la tempête. Validé le 22/12 (texte 51).
      { t: 'dit', qui: 'plume', texte: 'C’est loin, là-haut, et le soir va tomber. J’irai un autre jour.', emotion: { nom: 'inquietude', force: 1 }, cle: 'RE5' },
      { t: 'effets', effets: [{ evenement: 'adresses.trouvees' }] },
    ],
  },

  // ─── E4 : le soir, le baromètre du professeur et l'alerte de Margot (accroche : la nuit de tempête) ───
  {
    id: 'le-barometre',
    tranche: A,
    lieu: 'riviere.rive-est',
    fois: 'une',
    ancre: 'station',
    quand: { moment: ['soir'] },
    si: { tous: [{ joue: 'a-la-halte' }, { non: { evenement: 'tempete.annoncee' } }] },
    pas: [
      { t: 'temps', montre: 'le soir tombe ; le vent se lève ; l’aiguille du baromètre a tourné' },
      { t: 'temps', montre: 'sous le cadran, un mot du professeur est épinglé' },
      { t: 'dit', qui: 'plume', texte: 'Le professeur a laissé un mot. Lis-le !', emotion: { nom: 'curiosite', force: 1 }, consigne: true, cle: 'RE5a' },
      { t: 'defi', defi: 'barometre' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'station',
        defi: 'barometre',
        issues: [
          { id: 'tempete', montre: 'Plume suit l’aiguille du bout de l’aile : elle montre le dernier mot' },
          ...['beau', 'variable', 'pluie'].map((id) => ({ id, aide: true, montre: 'Plume regarde encore où pointe l’aiguille' })),
        ],
      },
      // À relire en jeu (RM).
      { t: 'dit', qui: 'plume', texte: 'Une tempête ! Il faut prévenir tout le village !', emotion: { nom: 'peur', force: 2 }, cle: 'RE6' },
      // Le mot de l'hirondelle (demande et règle de Jérémie, 22/12) : l'enfant écrit la fin du mot, puis choisit à
      // qui l'envoyer. Le mot du professeur dit à qui (Margot) : la voix ne le répète pas. Bien lu, Margot est prévenue tout de
      // suite et a le temps, la nuit, d'avertir l'alpage ET l'observatoire (tempete.ts, `tempete.mot`). Sinon, Ondine ou
      // Rosalie lui passe le mot : l'histoire continue, plus tard, sans avantage. Répliques PROPOSÉES, à relire en jeu.
      { t: 'dit', qui: 'plume', texte: 'L’hirondelle de l’abri vole vite. Et si elle portait un mot ?', emotion: { nom: 'curiosite', force: 1 }, consigne: true, cle: 'RE6a' },
      { t: 'geste', geste: 'toucher', sur: 'hirondelle', issues: [{ id: 'envoyee', montre: 'l’hirondelle sort la tête du nid ; elle est prête' }] },
      { t: 'defi', defi: 'mot-de-l-hirondelle' },
      { t: 'dit', qui: 'plume', texte: 'Elle ne peut aller que chez une personne. À qui j’envoie mon mot ?', emotion: { nom: 'curiosite', force: 1 }, consigne: true, cle: 'RE6e' },
      { t: 'choix', options: DESTINATAIRES.map(([id, nom]) => ({ id, bouton: `À ${nom}`, effets: [{ mettre: 'tempete.mot', a: id }] })) },
      { t: 'dit', qui: 'plume', texte: 'Vole, petite hirondelle ! Porte vite mon mot !', emotion: { nom: 'enthousiasme', force: 2 }, cle: 'RE6b' },
      { t: 'temps', montre: 'l’hirondelle prend le mot et file vers le village' },
      { t: 'temps', si: { non: { fait: 'tempete.mot', vaut: 'margot' } }, montre: 'le temps passe ; le ciel reste vide' },
      { t: 'temps', montre: 'le vent souffle ; au loin, vers le village, deux ailes blanches grandissent' },
      { t: 'dit', qui: 'plume', texte: 'Là-bas ! La voilà !', emotion: { nom: 'joie', force: 2 }, cle: 'RE6c' },
      { t: 'temps', montre: 'Margot arrive à tire-d’aile ; l’hirondelle rentre au nid' },
      ...DESTINATAIRES.map(([id, nom]): Pas => ({
        t: 'dit',
        qui: 'margot',
        si: { fait: 'tempete.mot', vaut: id },
        texte: id === 'margot' ? 'Ton mot est arrivé tout droit chez moi, Plume !' : `${nom} ne pouvait pas prévenir tout le monde. Elle m’a passé ton mot, mais il est tard !`,
        emotion: id === 'margot' ? { nom: 'surprise', force: 2 } : { nom: 'inquietude', force: 1, nuance: 'essoufflée' },
        cle: `RE6d.${id}`,
      })),
      // À relire en jeu (RM).
      { t: 'dit', qui: 'margot', texte: 'Une tempête ? J’y vole ! Tout le monde doit savoir !', emotion: { nom: 'determination', force: 3 }, cle: 'RE7' },
      { t: 'temps', montre: 'Margot file vers le village en criant la nouvelle' },
      { t: 'effets', effets: [{ mettre: 'plume.a-prevenu-margot', a: true }, { evenement: 'tempete.annoncee', public: true }] },
      // La suite : la nuit de tempête (tempete.ts, lot TM).
    ],
  },
  // Si Plume n'est pas sur la rive est le soir (après y être venue) : Margot annonce elle-même la tempête.
  {
    id: 'margot-annonce-la-tempete',
    tranche: A,
    fois: 'une',
    auto: true,
    quand: { moment: ['soir'] },
    si: { tous: [{ evenement: 'halte.atteinte' }, { non: { evenement: 'tempete.annoncee' } }, { non: { lieu: 'riviere.rive-est' } }] },
    pas: [
      { t: 'temps', montre: 'le vent se lève ; Margot passe au-dessus des toits en criant' },
      // À relire en jeu (RM).
      { t: 'dit', qui: 'margot', texte: 'Le baromètre du professeur montre « tempête » ! Tout le monde à l’abri cette nuit !', emotion: { nom: 'peur', force: 2, nuance: 'crie l’alarme' }, cle: 'RE8' },
      { t: 'effets', effets: [{ evenement: 'tempete.annoncee', public: true }] },
    ],
  },
]

export const DEFIS_RIVE_EST: Defi[] = [
  {
    id: 'mot-de-l-hirondelle',
    tranche: A,
    but: `écrire la fin du mot que l’hirondelle emporte : « ${MOT_HIRONDELLE.debut}… »`,
    attendu: { type: 'ecrire-mot-dicte', parmi: [MOT_HIRONDELLE.mot], impose: true },
    consigne: 'dite',
    reponse: 'ecrite',
    versions: {},
  },
  {
    id: 'poteau-de-l-est',
    tranche: A,
    but: 'lire l’adresse écrite sur une lettre et toucher le bras du poteau qui mène chez son destinataire (on ne monte pas encore)',
    attendu: { type: 'par-objet', reponses: ADRESSES },
    // L'adresse est écrite à la main sur l'enveloppe ; les bras du poteau en imprimerie.
    consigne: 'attachee',
    reponse: 'etiquette-imprimerie',
    mots: ['forêt', 'alpage', 'montagne', 'observatoire'],
    // g doux et gn : aucune dictée ne les apporte, mais les fiches sons de l'école les apportent en lecture (21/12).
    erreurs: ['nom du destinataire lu à la place du lieu', 'version longue : un autre lieu cité dans l’adresse (« au-dessus de la forêt »)'],
    versions: {
      // Proposées (RM, 21/12), à relire.
      P1: { parObjet: { 'lettre.gisele': 'Gisèle, alpage', 'lettre.anatole': 'Anatole, observatoire' } },
      P3: { parObjet: { 'lettre.gisele': 'Madame Gisèle, la ferme de l’alpage', 'lettre.anatole': 'Professeur Anatole, à l’observatoire' } },
      P5: {
        parObjet: {
          'lettre.gisele': 'Madame Gisèle, la ferme de l’alpage, au-dessus de la forêt',
          'lettre.anatole': 'Professeur Anatole, à l’observatoire, sur la colline en face de la montagne',
        },
      },
    },
  },
  {
    id: 'barometre',
    tranche: A,
    but: 'lire le mot du professeur, puis le mot que montre l’aiguille du baromètre (beau, variable, pluie, tempête)',
    attendu: { type: 'un', parmi: Object.keys(MOTS_DU_BAROMETRE), bon: 'tempete' },
    // Le mot du professeur est écrit à la main ; les mots du cadran en imprimerie.
    consigne: 'attachee',
    reponse: 'geste',
    mots: ['tempête', 'pluie', 'variable', 'beau', 'Margot'],
    constantes: ['tempête', 'Margot'],
    erreurs: ['aiguille lue sur le mot voisin', 'condition « si » (version longue)'],
    versions: {
      // Proposées (RM, 21/12), à relire.
      P1: { texte: 'Si l’aiguille montre « tempête », préviens Margot !' },
      P3: { texte: 'Regarde l’aiguille. Si elle montre « tempête », préviens vite Margot : elle dira à tout le monde de rentrer.' },
      P5: {
        texte:
          'Chaque soir, regarde l’aiguille. Beau temps ou variable : tout va bien. Pluie : prends ton parapluie. Si l’aiguille montre « tempête », préviens vite Margot : elle dira à tout le village de rentrer.',
      },
    },
  },
]
