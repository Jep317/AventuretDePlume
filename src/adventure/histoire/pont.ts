import type { Emotion } from '../noyau/emotions'
import type { Condition, Defi, Effet, Moment } from '../noyau/types'

/**
 * Le pont du moulin. Tranche 2 : la découverte, puis TROIS VOIES EXCLUSIVES (logique validée par Jérémie le 21/12 à
 * 19 h 40) : A (le pont avec Augustin, rivière libre), B (le barrage et la passerelle des castors, rivière retenue) et
 * la passe (cachée derrière le puzzle du grenier : poutres partagées). Un seul tas de grosses poutres, réclamé par les
 * deux : c'est le fait `riviere.voie`, posé au premier pas d'une voie et jamais défait. Aucun chemin ne bloque la fin.
 * Tranche 3 : solutions C (radeau), D (grottes) et E (bateau des loutres).
 * Chaque solution ouvre un passage qui ne se défait jamais ; seule l'arrivée
 * sur la rive est, la première fois, écrit « riviere.traversee ».
 */
const A = 2
const C = 3

/**
 * Le vieux plan déchiré du grenier (à relire en jeu) : sur chaque morceau, la fin d'un mot ; sur le cadre, son début.
 * Morceau (`morceau.<fin>`) → début (la case du cadre).
 */
const MORCEAUX: Record<string, string> = {
  'morceau.lin': 'mou',
  'morceau.viere': 'ri',
  'morceau.se': 'pas',
  'morceau.rage': 'bar',
  'morceau.tes': 'grot',
  'morceau.min': 'che',
}
/** Le barrage d'après le plan de Firmin, de la base vers l'avant : l'élément → sa place (à relire en jeu). */
const PLACES_DU_BARRAGE: Record<string, string> = {
  'barrage.poutre': 'en-bas',
  'barrage.fagots': 'dessus',
  'barrage.boue': 'entre',
  'barrage.pierres': 'devant',
}
const ELEMENTS_DU_BARRAGE = Object.keys(PLACES_DU_BARRAGE)
/** Le plan recollé après le pont ou la passerelle (la passe n'est plus possible). */
const apresUneVoie: Condition = { non: { fait: 'riviere.voie', vaut: 'aucune' } }
export const PONT_TROIS_VOIES = { MORCEAUX, PLACES_DU_BARRAGE }

const ONDINE_CONDUIT: Condition = { fait: 'bateau.conductrice', vaut: 'ondine' }
const PERLE_CONDUIT: Condition = { fait: 'bateau.conductrice', vaut: 'perle' }

export const MOMENTS_PONT: Moment[] = [
  // ─── Le matin, sur la place : une raison d'aller au moulin (revu le 21/12, validé par Jérémie à 0 h 11) ───
  // Au loin, des cris qu'on ne comprend pas ; Margot les a entendus ; le courrier de Plume est pour l'autre rive.
  // L'enfant trouve seul le chemin (le bras « MOULIN » du poteau, ou le chemin) : rien ne le désigne.
  {
    id: 'des-cris-au-loin',
    // Tranche 1 : la tournée (le village du prologue) le joue, juste avant de partir au moulin.
    tranche: 1,
    lieu: 'village.place',
    fois: 'une',
    ancre: 'fontaine',
    si: { fait: 'prologue', vaut: 'fini', depuisNuits: 1 },
    pas: [
      { t: 'temps', montre: 'le matin, Plume sort de l’auberge ; au loin, des cris étouffés, on ne comprend pas les mots' },
      { t: 'temps', montre: 'Margot se pose sur la fontaine' },
      { t: 'dit', qui: 'margot', texte: 'Plume ! Tu entends ? Ça crie, du côté du moulin !', emotion: { nom: 'inquietude', force: 2, nuance: 'intriguée, pressée' } },
      { t: 'dit', qui: 'plume', texte: 'Et mon courrier est pour l’autre rive… Je vais voir !', emotion: { nom: 'determination', force: 2 }, consigne: true, cle: 'P0' },
      { t: 'effets', effets: [{ evenement: 'cris.entendus' }] },
    ],
  },
  // ─── La découverte ───
  {
    id: 'le-pont-emporte',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    auto: true,
    si: { evenement: 'prologue.fini' },
    // Revu le 21/12 (Jérémie, 0 h 08, enchaînement validé à 0 h 11) : en arrivant, DEUX APPELS sans explication. De loin,
    // une dispute dont on ne comprend pas la raison ; à la lucarne, Lola appelle vers une lueur
    // bizarre ; Lili pousse Plume vers les grognons. L'explication du conflit ne vient qu'en s'approchant (la-dispute).
    pas: [
      { t: 'temps', montre: 'Plume arrive en courant, s’arrête net au bord de l’eau ; les restes du pont pendent' },
      { t: 'dit', qui: 'plume', texte: 'Oh non… Le pont est vraiment tombé.', emotion: { nom: 'surprise', force: 2, nuance: 'consternée' } },
      // Plume vole partout ailleurs (envolée) : elle dit pourquoi pas ici, sinon le pont n'a plus de sens (validée par Jérémie, 22/12).
      { t: 'dit', qui: 'plume', texte: 'Ma sacoche est trop lourde pour voler au-dessus de l’eau.', emotion: { nom: 'tristesse', force: 1, nuance: 'déçue' } },
      { t: 'temps', montre: 'plus loin, sur la berge, Augustin et Firmin, face à face, tirent chacun sur une grosse poutre ; on les voit de près' },
      // Revu le 22/12 (Jérémie : « on ne comprend pas qui [dit] non, si, non ») : chacun appelle l'autre par son nom et dit
      // ce qu'il fait ; Plume met des mots sur la scène. Le POURQUOI reste pour la dispute de près. À relire en jeu.
      { t: 'dit', qui: 'augustin', texte: 'Non, Firmin ! Ce sont mes poutres !', emotion: { nom: 'colere', force: 2, nuance: 'fâché, il tire sur la poutre' } },
      { t: 'dit', qui: 'firmin', texte: 'Si, Augustin ! Je les prends !', emotion: { nom: 'colere', force: 2, nuance: 'têtu, il tire sur la poutre' } },
      { t: 'dit', qui: 'augustin', texte: 'Non ! Tu ne les prends pas !', emotion: { nom: 'colere', force: 3, nuance: 'à bout, il trépigne' } },
      { t: 'temps', montre: 'Plume, au bout du chemin, se tourne vers nous ; les deux voisins se disputent toujours derrière elle' },
      { t: 'dit', qui: 'plume', texte: 'Oh là là… Augustin et Firmin se disputent. Mais pourquoi ?', emotion: { nom: 'inquietude', force: 2, nuance: 'étonnée, à mi-voix' } },
      { t: 'temps', montre: 'en haut du moulin, une fenêtre s’ouvre : Lola se penche, une lueur violette derrière elle' },
      { t: 'dit', qui: 'lola', texte: 'Plume ! Ici, en haut !', emotion: { nom: 'enthousiasme', force: 3, nuance: 'crie de la lucarne' } },
      { t: 'dit', qui: 'lola', texte: 'Laisse-les. Ce sont deux grognons, ils se disputent tout le temps.', emotion: { nom: 'malice', force: 2 } },
      { t: 'dit', qui: 'lola', texte: 'Moi, j’ai plus important : il y a une lueur bizarre au grenier !', emotion: { nom: 'enthousiasme', force: 2, nuance: 'mystérieuse' } },
      { t: 'temps', montre: 'Lili vient tirer l’aile de Plume' },
      { t: 'dit', qui: 'lili', texte: 'Non… Moi, je suis sûre que tu peux les aider.', emotion: { nom: 'gene', force: 1, nuance: 'timide mais sûre' } },
      { t: 'effets', effets: [{ evenement: 'pont.decouvert' }] },
    ],
  },
  // La dispute, comprise seulement quand Plume s'approche (on touche Augustin, Firmin ou le tas de poutres) : le
  // problème de chacun, les poutres que les deux réclament, puis le choix ANNONCÉ (la page le montre en boutons écrits).
  {
    id: 'la-dispute',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    ancre: 'tas-de-poutres',
    // Après la tempête, si les deux voisins ont veillé ensemble, ils se parlent déjà (tempete.ts) : plus de dispute à entendre.
    si: { tous: [{ evenement: 'pont.decouvert' }, { non: { joue: 'voisins-apres-la-tempete' } }] },
    pas: [
      { t: 'temps', montre: 'Plume s’approche du tas de poutres ; Augustin et Firmin s’arrêtent de tirer' },
      // Sans « cette nuit » : Barnabé a dit la veille que le pont était tombé.
      { t: 'dit', qui: 'augustin', texte: 'Mon pont… La crue l’a emporté !', emotion: { nom: 'tristesse', force: 3, nuance: 'désemparé' } },
      { t: 'temps', montre: 'plus haut sur la rivière : chez Firmin, le barrage est crevé, l’eau entre dans la hutte' },
      { t: 'dit', qui: 'firmin', texte: 'Ma hutte ! La crue a crevé mon barrage, l’eau entre partout !', emotion: { nom: 'peur', force: 3, nuance: 'affolé' } },
      { t: 'temps', montre: 'de retour au pont, Augustin et Firmin face à face, chacun à sa poutre' },
      { t: 'dit', qui: 'firmin', texte: 'Un pont ? Moi je fais ça en une heure !', emotion: { nom: 'fierte', force: 2, nuance: 'vantard' } },
      { t: 'dit', qui: 'augustin', texte: 'Toi, tu vas encore boucher ma rivière avec ton barrage !', emotion: { nom: 'colere', force: 2 } },
      { t: 'dit', qui: 'augustin', texte: 'Ces poutres sont à mon pont !', emotion: { nom: 'colere', force: 3, nuance: 'tire sur la poutre' } },
      { t: 'dit', qui: 'firmin', texte: 'Non, il me les faut pour mon barrage !', emotion: { nom: 'colere', force: 3, nuance: 'tire sur la poutre' } },
      { t: 'temps', montre: 'chacun pose la patte sur le tas de poutres et se tourne vers Plume' },
      { t: 'dit', qui: 'augustin', texte: 'Avec les poutres, je refais mon pont. Le petit train pourra passer !', emotion: { nom: 'determination', force: 2 } },
      { t: 'dit', qui: 'firmin', texte: 'Avec les poutres, je refais mon barrage. Ma hutte sera au sec !', emotion: { nom: 'determination', force: 2 } },
      { t: 'temps', montre: 'Plume regarde l’un, puis l’autre ; elle hésite' },
      // P2 : le choix est dit. La page propose ensuite « Aider Augustin : le pont », « Aider Firmin : le barrage », « Chercher une autre idée » (et
      // « Partager les poutres » si le vieux plan est recollé), selon ce que le moteur ouvre.
      { t: 'dit', qui: 'plume', texte: 'Les poutres, c’est pour le pont ou pour le barrage. Pas les deux… Qui est-ce que j’aide ?', emotion: { nom: 'inquietude', force: 1, nuance: 'elle hésite' }, consigne: true, cle: 'P2' },
      { t: 'effets', effets: [{ apprendre: 'dispute.augustin-firmin' }, { evenement: 'dispute.entendue' }] },
    ],
  },

  // ─── Le grenier du moulin : l'enveloppe violette et le vieux plan déchiré (le puzzle) ───
  // Grenier d'abord : réussi, Plume sait ce qu'est une passe et revient au pont avec la troisième idée. Quitté ou raté :
  // A et B restent ouverts, sans punition. Après une voie (pont d'abord) : le puzzle ne donne plus que l'indice.
  {
    id: 'au-grenier',
    tranche: A,
    lieu: 'riviere.grenier',
    fois: 'une',
    ancre: 'plan-dechire',
    si: { evenement: 'pont.decouvert' },
    pas: [
      { t: 'temps', montre: 'sous le toit du moulin, Lola tient une enveloppe violette ; l’encre brille comme sur les lettres mystérieuses' },
      // À relire en jeu (trois voies).
      { t: 'dit', qui: 'lola', texte: 'Elle était cachée dans les poutres ! Dedans, il y a un vieux plan tout déchiré.', emotion: { nom: 'enthousiasme', force: 2, nuance: 'chuchoté comme un secret' } },
      { t: 'temps', montre: 'les morceaux du plan sur la table ; au bord de chaque déchirure, une moitié de mot' },
      // À relire en jeu (trois voies).
      { t: 'dit', qui: 'plume', texte: 'Je recolle chaque moitié de mot avec son autre moitié.', emotion: { nom: 'determination', force: 1 }, consigne: true, cle: 'G1' },
      { t: 'effets', effets: [{ apprendre: 'indice.encre-violette' }, { evenement: 'enveloppe.trouvee' }] },
    ],
  },
  ...Object.entries(MORCEAUX).map(([morceau, debut]): Moment => ({
    id: `recoller.${morceau.slice(8)}`,
    tranche: A,
    lieu: 'riviere.grenier',
    fois: 'une',
    si: { joue: 'au-grenier' },
    pas: [
      {
        t: 'geste',
        geste: 'glisser',
        sur: 'plan-dechire',
        objet: morceau,
        defi: 'plan-dechire',
        issues: [
          { id: 'recolle', montre: `le morceau se recolle : « ${debut}${morceau.slice(8)} »`, effets: [{ ajouter: 'plan.morceaux', de: 1 }] },
          // À relire en jeu (trois voies).
          { id: 'ne-va-pas', aide: true, montre: 'les deux moitiés ne font pas un mot ; Plume reprend le morceau', dit: { qui: 'lola', texte: 'Ça ne fait pas un vrai mot…', emotion: { nom: 'gene', force: 1 } } },
        ],
      },
    ],
  })),
  {
    id: 'plan-recolle',
    tranche: A,
    lieu: 'riviere.grenier',
    fois: 'une',
    auto: true,
    si: { fait: 'plan.morceaux', min: Object.keys(MORCEAUX).length },
    pas: [
      { t: 'temps', montre: 'le vieux plan du moulin, entier : la roue, la rivière, une PASSE sur le côté du barrage, et d’anciens passages sous le moulin vers les grottes' },
      // Après une voie : ce qu'on a manqué (la passe) et l'indice du mystère. Proposé le 22/12, à relire en jeu.
      { t: 'dit', si: apresUneVoie, qui: 'plume', texte: 'Regarde, Lola ! Une passe, sur le côté du barrage !', emotion: { nom: 'surprise', force: 2 } },
      { t: 'dit', si: apresUneVoie, qui: 'lola', texte: 'Trop tard, la rivière est déjà traversée… Mais regarde : des chemins passent sous le moulin, vers les grottes !', emotion: { nom: 'malice', force: 1, nuance: 'déçue puis intriguée' } },
      { t: 'dit', si: apresUneVoie, qui: 'plume', texte: 'Je garde le plan. Il nous servira !', emotion: { nom: 'determination', force: 1 } },
      // Avant toute voie : la troisième idée (le texte du plan se lit ensuite au pont, en proposant la passe). Après
      // une voie : seulement l'indice du mystère (les passages vers les grottes).
      {
        t: 'effets',
        effets: [
          { donner: 'vieux-plan-du-moulin' },
          { apprendre: 'indice.passages-sous-le-moulin' },
          { si: { fait: 'riviere.voie', vaut: 'aucune' }, alors: [{ apprendre: 'passe-a-eau' }] },
          { evenement: 'plan.recolle' },
          { recompense: 'plan-recolle' },
        ],
      },
    ],
  },
  {
    id: 'riviere-traversee',
    tranche: A,
    fois: 'une',
    auto: true,
    // Le premier pas sur la rive est, quel que soit le chemin (pont, passerelle, radeau, grottes, bateau).
    si: { un: [{ lieu: 'riviere.rive-est' }, { lieu: 'foret.lisiere' }, { lieu: 'foret.plage-est' }] },
    pas: [{ t: 'effets', effets: [{ evenement: 'riviere.traversee' }] }],
  },

  // ─── Solution A : réparer le pont avec Augustin ───
  {
    id: 'lire-la-notice',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    // La notice est sur le poteau du pont.
    ancre: 'pont',
    si: { tous: [{ evenement: 'dispute.entendue' }, { fait: 'pont.etat', vaut: 'emporte' }, { fait: 'riviere.voie', parmi: ['aucune', 'augustin'] }] },
    pas: [
      // Pont d'abord : l'urgence (sans la passe, il faut choisir vite). À relire en jeu (trois voies).
      { t: 'temps', si: { non: { sait: 'passe-a-eau' } }, montre: 'l’eau monte encore ; les grosses poutres bougent, prêtes à repartir' },
      // Voie A : les poutres vont au pont, la rivière reste libre (fait posé à la fin du moment). Les castors boudent.
      { t: 'temps', montre: 'Augustin et ses enfants roulent les grosses poutres jusqu’au pont ; dans l’eau, les trois castors tournent le dos' },
      // P3
      { t: 'dit', qui: 'augustin', texte: 'Mes cinq enfants ont écrit leur nom sur les planches.', emotion: { nom: 'fierte', force: 2, nuance: 'papa fier' } },
      { t: 'dit', qui: 'augustin', texte: 'Je dois rester sur la poutre pour clouer. Tu m’apportes les planches ?', emotion: { nom: 'determination', force: 1, nuance: 'demande gentiment un coup de main' } },
      // Tout écrit à lire s'annonce (Jérémie, 24/12) : où il est, ce qu'il dit de faire ; jamais la réponse.
      { t: 'dit', qui: 'augustin', texte: 'Lis bien la notice : elle dit dans quel ordre.', emotion: { nom: 'calme', force: 1, nuance: 'encourage' }, consigne: true, cle: 'PN1' },
      { t: 'temps', montre: 'Plume s’approche du poteau et regarde la notice' },
      { t: 'defi', defi: 'notice-du-pont' },
      { t: 'effets', effets: [{ mettre: 'riviere.voie', a: 'augustin' }, { evenement: 'notice.lue' }] },
    ],
  },
  {
    id: 'prendre-une-planche',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'repetable',
    si: { tous: [{ joue: 'lire-la-notice' }, { fait: 'pile', min: 1 }, { mainsLibres: true }] },
    pas: [
      { t: 'geste', geste: 'toucher', sur: 'pile-de-planches', issues: [{ id: 'prise', montre: 'Plume soulève la planche dans ses ailes, marche plus lentement jusqu’au bord', effets: [{ prendre: 'planche' }, { ajouter: 'pile', de: -1 }] }] },
    ],
  },
  {
    id: 'poser-une-planche',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'repetable',
    si: { porte: 'planche' },
    pas: [
      {
        t: 'geste',
        geste: 'glisser',
        sur: 'pont',
        objet: 'planche',
        defi: 'notice-du-pont',
        // La planche apportée (son prénom) est jugée au rang suivant : noyau/gestes.ts, issueInOrder.
        rang: 'pont.planches',
        issues: [
          { id: 'bonne', montre: 'Augustin cloue (toc toc)', effets: [{ poser: 'planche' }, { ajouter: 'pont.planches', de: 1 }, { evenement: 'planche.posee' }] },
          // P5
          // Les castors boudent, mais Brindille repêche la planche en cachette (le germe de la réconciliation).
          { id: 'mauvaise', aide: true, montre: 'la planche glisse, tombe doucement à l’eau ; Brindille la repêche en cachette et la pousse vers la berge ; Plume se gratte la tête', dit: { qui: 'augustin', texte: 'Pas celle-là. Relis bien la notice.', emotion: { nom: 'calme', force: 1, nuance: 'patient' } } },
        ],
      },
    ],
  },
  {
    id: 'pont-repare',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    auto: true,
    si: { fait: 'pont.planches', min: 5 },
    pas: [
      { t: 'temps', montre: 'Augustin saute sur le pont, rebondit ; il rit pour la première fois' },
      { t: 'dit', qui: 'augustin', texte: 'À toi l’honneur, passe la première !', emotion: { nom: 'joie', force: 2 } },
      {
        t: 'effets',
        effets: [
          { mettre: 'pont.etat', a: 'repare' },
          { mettre: 'pont.solidite', a: 'forte' },
          { mettre: 'plume.a-repare-le-pont', a: true },
          { evenement: 'pont.repare-par-plume', public: true },
          { recompense: 'pont-repare' },
        ],
      },
      // ACCROCHES (voie A, hors de ce lot) : le petit train repasse (vue train.roule) ; la halte est, le village de
      // la côte, la farine, la fête chez Rosalie ; réconciliation tardive : la hutte perchée des castors.
    ],
  },

  // ─── Solution B : la passerelle des castors ───
  {
    id: 'chez-firmin',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    si: { tous: [{ evenement: 'dispute.entendue' }, { fait: 'riviere.voie', parmi: ['aucune', 'firmin'] }] },
    pas: [
      // Pont d'abord : l'urgence. À relire en jeu (trois voies).
      { t: 'temps', si: { non: { sait: 'passe-a-eau' } }, montre: 'l’eau monte encore ; les grosses poutres bougent, prêtes à repartir' },
      // Voie B : les poutres vont au barrage, la rivière est retenue (fait posé à la fin du moment).
      { t: 'temps', montre: 'Firmin montre fièrement le plan de son barrage ; Copeau et Brindille attendent dans l’eau' },
      { t: 'dit', qui: 'firmin', texte: 'Aide-moi à finir mon barrage et tu pourras passer dessus !', emotion: { nom: 'enthousiasme', force: 2 }, consigne: true, cle: 'CF1' },
      { t: 'temps', montre: 'il tend une liste' },
      { t: 'dit', qui: 'firmin', texte: 'Lis ma liste : elle dit quel bois il me faut !', emotion: { nom: 'enthousiasme', force: 1 }, consigne: true, cle: 'CF2' },
      { t: 'defi', defi: 'liste-des-fagots' },
      { t: 'effets', effets: [{ mettre: 'riviere.voie', a: 'firmin' }, { evenement: 'liste.lue' }] },
    ],
  },
  {
    id: 'poser-un-fagot',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'repetable',
    si: { tous: [{ joue: 'chez-firmin' }, { fait: 'barrage.fagots', max: 2 }] },
    pas: [
      {
        t: 'geste',
        geste: 'glisser',
        sur: 'barrage',
        defi: 'liste-des-fagots',
        issues: [
          { id: 'saule', montre: 'Copeau le tire jusqu’au tas du chantier', effets: [{ ajouter: 'barrage.fagots', de: 1 }, { evenement: 'fagot.pose' }] },
          { id: 'sureau', aide: true, montre: 'Firmin le repose sur le tas', dit: { qui: 'firmin', texte: 'Ça, c’est du sureau, il casse. Il me faut du saule !', emotion: { nom: 'calme', force: 1, nuance: 'explique, sans reproche' } } },
          // Proposée au lot PF2 (21/12), à relire par Jérémie en jeu.
          { id: 'bouleau', aide: true, montre: 'Firmin le repose sur le tas', dit: { qui: 'firmin', texte: 'Du bouleau ? Il est bien trop lourd ! Il me faut du saule.', emotion: { nom: 'surprise', force: 1 } } },
        ],
      },
    ],
  },
  // Étape 2 de la voie B (validée 21/12 19 h 44) : monter le barrage d'après le plan. Plume lit et décide, les castors
  // font le gros travail dans l'eau ; un cran par bonne pose.
  {
    id: 'le-plan-du-barrage',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    // On touche le chantier (les trois fagots y sont) : Firmin tend son plan.
    ancre: 'chantier-du-barrage',
    si: { fait: 'barrage.fagots', min: 3 },
    pas: [
      { t: 'temps', montre: 'Copeau et Brindille traînent une grosse poutre du tas jusqu’au barrage, à contre-courant' },
      // À relire en jeu (trois voies).
      { t: 'dit', qui: 'firmin', texte: 'Voilà mon plan ! Lis-le, Plume, et dis-nous où va chaque chose.', emotion: { nom: 'fierte', force: 2, nuance: 'déroule son plan' } },
      { t: 'temps', montre: 'Firmin tend le plan du barrage' },
      { t: 'defi', defi: 'plan-du-barrage' },
    ],
  },
  ...ELEMENTS_DU_BARRAGE.map((objet, k): Moment => ({
    id: `monter.${objet.slice(8)}`,
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    // Un élément à la fois, de la base vers l'avant : les castors l'apportent, Plume dit où il va.
    si: { tous: [{ joue: 'le-plan-du-barrage' }, { fait: 'barrage.crans', min: k, max: k }] },
    pas: [
      {
        t: 'geste',
        geste: 'glisser',
        sur: 'chantier-du-barrage',
        objet,
        defi: 'plan-du-barrage',
        issues: [
          { id: 'bien-place', montre: 'Copeau taille, Brindille cale sous l’eau, Firmin crie « Parfait ! » ; le barrage monte d’un cran', effets: [{ ajouter: 'barrage.crans', de: 1 }] },
          // À relire en jeu (trois voies).
          { id: 'mal-place', aide: true, montre: 'Brindille le pose, il glisse doucement et revient ; Firmin regarde son plan', dit: { qui: 'firmin', texte: 'Hum… relis mon plan : où est-ce qu’il va ?', emotion: { nom: 'curiosite', force: 1 } } },
        ],
      },
    ],
  })),
  {
    id: 'passerelle-des-castors',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    auto: true,
    si: { fait: 'barrage.crans', min: ELEMENTS_DU_BARRAGE.length },
    pas: [
      { t: 'temps', montre: 'le barrage est fini, l’eau monte derrière lui' },
      { t: 'temps', montre: 'les castors posent la passerelle : ils remontent les autres poutres de la dispute et les hissent sur le barrage, en trois coups' },
      { t: 'temps', montre: 'au loin, Augustin regarde depuis son moulin et secoue la tête' },
      { t: 'dit', qui: 'firmin', texte: 'Elle est à toi, passe quand tu veux !', emotion: { nom: 'joie', force: 2 } },
      {
        t: 'effets',
        effets: [
          { mettre: 'passerelle', a: true },
          { si: { fait: 'pont.solidite', vaut: 'aucune' }, alors: [{ mettre: 'pont.solidite', a: 'legere' }] },
          { mettre: 'barrage', a: 'ferme' },
          { mettre: 'plume.a-aide-firmin', a: true },
          { evenement: 'castors.passerelle', public: true },
        ],
      },
      // ACCROCHES (voie B, hors de ce lot) : le lac et son île (un secret, le radeau) ; réconciliation tardive : le
      // chantier du moulin à vent sur la colline (Copeau coupe le bois, Firmin dessine les ailes avec Augustin).
    ],
  },
  {
    id: 'le-moulin-ralentit',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    auto: true,
    scene: true,
    si: { vue: 'moulin.roue', vaut: 'lente' },
    pas: [
      { t: 'temps', montre: 'la roue du moulin tourne lentement ; Augustin soupire' },
      { t: 'dit', qui: 'augustin', texte: 'Depuis que Firmin a fermé son barrage, l’eau n’arrive plus jusqu’à ma roue.', emotion: { nom: 'tristesse', force: 1, nuance: 'amer' }, parceQue: true },
      { t: 'effets', effets: [{ evenement: 'moulin.ralenti.vu' }] },
    ],
  },
  {
    id: 'la-farine-manque',
    tranche: A,
    lieu: 'village.boulangerie',
    fois: 'une',
    auto: true,
    scene: true,
    si: { tous: [{ vue: 'village.farine', vaut: 'rare' }, { present: 'rosalie' }] },
    pas: [{ t: 'dit', qui: 'rosalie', texte: 'Plus de farine ! Le moulin tourne au ralenti depuis que le barrage est fermé.', emotion: { nom: 'tristesse', force: 2 }, parceQue: true }],
  },

  // ─── La passe (cachée derrière le puzzle du grenier) : les poutres partagées ───
  {
    id: 'proposer-la-passe',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    ancre: 'tas-de-poutres',
    si: { tous: [{ un: [{ evenement: 'dispute.entendue' }, { joue: 'voisins-apres-la-tempete' }] }, { sait: 'passe-a-eau' }, { fait: 'riviere.voie', vaut: 'aucune' }] },
    pas: [
      { t: 'temps', montre: 'Plume déroule le vieux plan entre Augustin et Firmin, devant le tas de poutres' },
      // À relire en jeu (trois voies).
      { t: 'dit', qui: 'augustin', texte: 'Qu’est-ce que tu proposes, Plume ?', emotion: { nom: 'curiosite', force: 1 } },
      { t: 'dit', qui: 'plume', texte: 'Je propose…', emotion: { nom: 'determination', force: 1 }, consigne: true, cle: 'G2' },
      // Ce qui est vérifié : Plume choisit ce qu'elle propose parmi trois étiquettes.
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'tas-de-poutres',
        defi: 'vieux-plan',
        issues: [
          {
            id: 'une-passe',
            effets: [
              { mettre: 'riviere.voie', a: 'partagee' },
              { mettre: 'voisins.reconcilies', a: true },
              { evenement: 'reconciliation.plan', public: true },
            ],
          },
          { id: 'un-trou', aide: true, dit: { qui: 'firmin', texte: 'Un trou ? Mon lac se viderait !', emotion: { nom: 'peur', force: 1 } } },
          // À relire en jeu (trois voies : dit maintenant par Augustin).
          { id: 'un-mur', aide: true, dit: { qui: 'augustin', texte: 'Un mur ? L’eau ne passerait plus du tout !', emotion: { nom: 'inquietude', force: 2 } } },
        ],
      },
      { t: 'dit', qui: 'firmin', texte: 'Une passe ! Génial !', emotion: { nom: 'enthousiasme', force: 3 } },
      // À relire en jeu (trois voies).
      { t: 'dit', qui: 'augustin', texte: 'Alors on partage les poutres.', emotion: { nom: 'joie', force: 1, nuance: 'apaisé' } },
      // La suite : le chantier à trois (chantier.ts), morceau par morceau, jusqu'à « pont-partage ».
    ],
  },

  // ─── Solution C : le radeau des écureuils ───
  {
    id: 'berge-aux-saules',
    tranche: C,
    lieu: 'riviere.berge-aux-saules',
    fois: 'une',
    pas: [
      { t: 'dit', qui: 'noisette', texte: 'Un radeau !', emotion: { nom: 'enthousiasme', force: 2 } },
      { t: 'dit', qui: 'moka', texte: 'Non, un radeau volant !', emotion: { nom: 'malice', force: 2, nuance: 'lui coupe la parole' } },
      { t: 'temps', montre: 'ils tendent leur plan à Plume' },
      { t: 'defi', defi: 'plan-du-radeau' },
      { t: 'effets', effets: [{ evenement: 'plan-du-radeau.lu' }] },
    ],
  },
  {
    id: 'poser-un-tronc',
    tranche: C,
    lieu: 'riviere.berge-aux-saules',
    fois: 'repetable',
    // Le plan demande quatre troncs ; il y a de la place pour cinq et six au tas : l'enfant lit le nombre et s'arrête seul.
    si: { tous: [{ joue: 'berge-aux-saules' }, { fait: 'radeau.troncs', max: 4 }, { non: { fait: 'radeau.attache' } }] },
    pas: [
      {
        t: 'geste',
        geste: 'glisser',
        sur: 'chantier-du-radeau',
        defi: 'plan-du-radeau',
        issues: [
          { id: 'pose', effets: [{ ajouter: 'radeau.troncs', de: 1 }] },
          { id: 'mauvais-ordre', aide: true, montre: 'les troncs roulent, rien ne casse' },
        ],
      },
    ],
  },
  {
    id: 'reprendre-un-tronc',
    tranche: C,
    lieu: 'riviere.berge-aux-saules',
    fois: 'repetable',
    si: { tous: [{ joue: 'berge-aux-saules' }, { fait: 'radeau.troncs', min: 1 }, { non: { fait: 'radeau.attache' } }] },
    pas: [{ t: 'geste', geste: 'toucher', sur: 'chantier-du-radeau', issues: [{ id: 'repris', montre: 'un tronc retourne au tas', effets: [{ ajouter: 'radeau.troncs', de: -1 }] }] }],
  },
  {
    id: 'attacher-avec-la-corde',
    tranche: C,
    lieu: 'riviere.berge-aux-saules',
    fois: 'une',
    si: { tous: [{ fait: 'radeau.troncs', min: 4, max: 4 }, { possede: 'corde' }, { non: { fait: 'radeau.attache' } }] },
    pas: [{ t: 'geste', geste: 'tourner', sur: 'chantier-du-radeau', objet: 'corde', defi: 'plan-du-radeau', issues: [{ id: 'serre', montre: 'Plume glisse la corde, puis la fait tourner pour serrer', effets: [{ mettre: 'radeau.attache', a: true }] }, { id: 'pas-assez', aide: true }] }],
  },
  {
    id: 'attacher-avec-des-lianes',
    tranche: C,
    lieu: 'riviere.berge-aux-saules',
    fois: 'une',
    si: { tous: [{ fait: 'radeau.troncs', min: 4, max: 4 }, { non: { possede: 'corde' } }, { non: { fait: 'radeau.attache' } }] },
    pas: [{ t: 'geste', geste: 'maintenir', sur: 'chantier-du-radeau', defi: 'plan-du-radeau', issues: [{ id: 'tresse', montre: 'les écureuils tressent des lianes pendant que Plume maintient', effets: [{ mettre: 'radeau.attache', a: true }] }] }],
  },
  {
    id: 'pousser-le-radeau',
    tranche: C,
    lieu: 'riviere.berge-aux-saules',
    fois: 'une',
    si: { fait: 'radeau.attache' },
    pas: [
      {
        t: 'geste',
        geste: 'maintenir',
        sur: 'chantier-du-radeau',
        defi: 'plan-du-radeau',
        issues: [
          {
            id: 'a-l-eau',
            montre: 'le radeau flotte, les écureuils dansent',
            effets: [{ mettre: 'radeau', a: 'au-ponton' }, { mettre: 'plume.a-construit-le-radeau', a: true }, { evenement: 'radeau.construit' }, { recompense: 'radeau-construit' }],
          },
        ],
      },
      { t: 'a-ecrire', quoi: 'réplique des écureuils « On l’essaie ? » et la proposition de traverser tout de suite' },
    ],
  },

  // ─── Solution D : par les grottes ───
  {
    id: 'entree-des-grottes',
    tranche: C,
    lieu: 'grottes.entree',
    fois: 'une',
    si: { fait: 'galerie.corde-guide', vaut: 'absente' },
    pas: [
      { t: 'temps', montre: 'Plume s’approche de l’ouverture noire, recule d’un pas ; elle hésite' },
      // Lot RM (Jérémie, 21/12 21 h 56) : sans Mamie, Plume et sa mascotte n'osent pas entrer. À relire en jeu (RM).
      { t: 'dit', qui: 'plume', texte: 'Il fait trop noir… Je n’ose pas y aller toute seule.', emotion: { nom: 'peur', force: 2 }, cle: 'RD1' },
      { t: 'temps', montre: 'une inscription gravée à côté d’une vieille cloche' },
      // La mascotte dit de lire, jamais le nombre (Jérémie, 23/12 : « pas d'indication pour dire de lire la consigne »).
      { t: 'dit', qui: 'plume', texte: 'Oh, une cloche ! Il y a un mot écrit sur la pierre. Lis-le, il dit quoi faire !', emotion: { nom: 'surprise', force: 1 } },
      { t: 'defi', defi: 'inscription-de-la-cloche' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'cloche-des-grottes',
        defi: 'inscription-de-la-cloche',
        issues: [
          { id: 'trois', montre: 'un écho, puis des petits pas ; Mamie Bérénice apparaît', effets: [{ accompagne: 'mamie-berenice' }, { evenement: 'mamie.venue' }] },
          // Elle ne vient qu'au bon compte (Jérémie, 23/12) : sinon on réussit en sonnant au hasard, sans lire.
          { id: 'trop', aide: true, montre: 'Mamie rit de loin, dans le noir', dit: { qui: 'mamie-berenice', texte: 'Hi hi, quel vacarme ! Relis bien la pierre, puis recommence depuis le début !', emotion: { nom: 'malice', force: 2, nuance: 'en riant, de loin' } } },
          { id: 'trop-peu', aide: true, montre: 'seul l’écho répond', dit: { qui: 'plume', texte: 'Hmm, seul l’écho répond. On relit la pierre, et on recommence depuis le début !', emotion: { nom: 'surprise', force: 1 } } },
        ],
      },
      { t: 'temps', montre: 'à l’entrée, un rouleau de corde pend à un crochet : c’est la corde-guide, à dérouler en avançant' },
    ],
  },
  {
    id: 'la-galerie',
    tranche: C,
    lieu: 'grottes.galerie',
    fois: 'une',
    // Avec Mamie : par le passage du terrier (mystere.ts), on peut arriver ici sans elle et sans la corde.
    si: { tous: [{ fait: 'galerie.corde-guide', vaut: 'absente' }, { avec: 'mamie-berenice' }] },
    pas: [
      { t: 'temps', si: { avec: 'mamie-berenice' }, montre: 'il fait tout noir ; Mamie passe devant, déroule la corde et sonne sa clochette ; Plume, qui a peur, suit l’écho à petits pas' },
      // ACCROCHE (plus tard) : un compagnon qui éclaire la galerie, Plume déroule la corde elle-même.
      { t: 'temps', montre: 'à un carrefour, deux plaques gravées' },
      { t: 'dit', qui: 'mamie-berenice', texte: 'Lis-moi les plaques, je n’ai pas mes lunettes.', emotion: { nom: 'malice', force: 1 } },
      { t: 'temps', montre: 'Mamie dit où elle veut aller : « Je veux revoir le jour, moi ! Par où passe-t-on ? » (versions courte et moyenne) ; « Je veux aller là où il y a des arbres. » (version longue)' },
      { t: 'defi', defi: 'plaques-du-carrefour' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'carrefour',
        defi: 'plaques-du-carrefour',
        issues: [
          {
            id: 'sortie',
            effets: [
              { si: { avec: 'mamie-berenice' }, alors: [{ mettre: 'mamie.a-guide-plume', a: true }] },
              { mettre: 'galerie.corde-guide', a: 'posee' },
              { apprendre: 'indice.odeur-de-mure' },
              { apprendre: 'indice.tache-violette' },
              { evenement: 'grottes.traversees' },
              { accompagne: null },
              { aller: 'foret.lisiere' },
            ],
          },
          { id: 'salle', aide: true },
        ],
      },
      { t: 'temps', montre: 'Plume sent une odeur de mûre ; à la sortie, elle remarque une tache violette sur la corde ; la corde est nouée au crochet de sortie' },
    ],
  },

  // ─── Solution E : le bateau des loutres ───
  {
    id: 'au-ponton',
    tranche: C,
    lieu: 'port.ponton',
    fois: 'une',
    si: { tous: [{ evenement: 'prologue.fini' }, { non: { fait: 'bateau.navette' } }] },
    pas: [
      { t: 'temps', montre: 'Ondine veut partir tout de suite' },
      // Le problème, puis quoi faire, sans dire l'heure (Jérémie, 23/12 : « on ne dit rien, la consigne n'est pas claire »).
      { t: 'dit', qui: 'perle', texte: 'Il n’y a pas assez d’eau pour partir ! Il faut attendre la marée haute.', emotion: { nom: 'inquietude', force: 1, nuance: 'index qui fait non' } },
      { t: 'dit', qui: 'perle', si: { moment: ['soir'] }, texte: 'Elle est passée. La prochaine, c’est demain à 4 heures.', emotion: { nom: 'calme', force: 1 } },
      { t: 'dit', qui: 'perle', texte: 'Lis le panneau : il dit à quelle heure la mer sera haute.', consigne: true, cle: 'BL1', emotion: { nom: 'calme', force: 1 } },
      { t: 'defi', defi: 'panneau-des-marees' },
      // La pancarte « Prochain départ » : un cadran en carton. L'enfant prévoit le départ, il ne change pas le temps.
      { t: 'dit', qui: 'perle', texte: 'Règle la pancarte : à quelle heure on peut partir ?', consigne: true, cle: 'BL2', emotion: { nom: 'curiosite', force: 1 } },
      {
        t: 'geste',
        geste: 'tourner',
        sur: 'horloge-du-ponton',
        defi: 'panneau-des-marees',
        issues: [
          // Le temps avance jusqu'à la marée haute (celle du lendemain si elle est passée). Jamais de chrono.
          { id: 'quatre-heures', effets: [{ attendre: 'maree-haute' }] },
          { id: 'trop-tot', aide: true, montre: 'Perle montre l’eau trop basse', dit: { qui: 'perle', texte: 'À cette heure-là, il n’y aura pas assez d’eau. Relis le panneau !', emotion: { nom: 'inquietude', force: 1, nuance: 'index qui fait non' } } },
        ],
      },
    ],
  },
  {
    id: 'choisir-qui-conduit',
    tranche: C,
    lieu: 'port.ponton',
    fois: 'repetable',
    ancre: 'bateau-des-loutres',
    si: { tous: [{ joue: 'au-ponton' }, { non: { fait: 'bateau.navette' } }] },
    pas: [{ t: 'choix', options: (['ondine', 'perle'] as const).map((p) => ({ id: p, bouton: p === 'ondine' ? 'Ondine conduit' : 'Perle conduit', si: { non: { fait: 'bateau.conductrice', vaut: p } }, effets: [{ mettre: 'bateau.conductrice', a: p }] })) }],
  },
  {
    id: 'larguer-l-amarre',
    tranche: C,
    lieu: 'port.ponton',
    fois: 'une',
    quand: { repere: 'maree-haute' },
    si: { fait: 'bateau.conductrice', parmi: ['ondine', 'perle'] },
    pas: [
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'bateau-des-loutres',
        issues: [
          {
            id: 'larguee',
            effets: [
              { si: { fait: 'bateau.conductrice', vaut: 'ondine' }, alors: [{ mettre: 'perle.a-vu-ondine-naviguer', a: true }], sinon: [{ mettre: 'perle.a-conduit-plume', a: true }] },
              { mettre: 'bateau.navette', a: true },
              { evenement: 'bateau.traversee' },
              { aller: 'foret.plage-est' },
            ],
          },
        ],
      },
      // Les deux routes ne montrent pas la même chose ; ni bon ni mauvais choix (Jérémie, 23/12). Les loutres en
      // reparlent au port, le matin après la tempête (tempete.ts, `matin.loutres.*`). Répliques PROPOSÉES, à relire en jeu.
      { t: 'temps', si: ONDINE_CONDUIT, montre: 'traversée rapide et joyeuse' },
      { t: 'dit', qui: 'ondine', si: ONDINE_CONDUIT, texte: 'Accroche-toi, Plume ! On file vers le large !', emotion: { nom: 'enthousiasme', force: 3, nuance: 'crie par-dessus le vent' }, cle: 'BO1' },
      { t: 'dit', qui: 'ondine', si: ONDINE_CONDUIT, texte: 'Vogue, vogue, mon bateau, tout là-bas, au bout de l’eau !', emotion: { nom: 'joie', force: 3, nuance: 'chantonne' }, cle: 'BO2' },
      { t: 'temps', si: ONDINE_CONDUIT, montre: 'du ponton, Perle regarde le bateau filer' },
      { t: 'dit', qui: 'perle', si: ONDINE_CONDUIT, texte: 'Oh ! Elle file tout droit. Elle sait vraiment naviguer !', emotion: { nom: 'surprise', force: 2, nuance: 'impressionnée' }, cle: 'BO3' },
      { t: 'temps', si: PERLE_CONDUIT, montre: 'traversée prudente le long de la côte' },
      { t: 'dit', qui: 'perle', si: PERLE_CONDUIT, texte: 'Doucement… Quand on va doucement, on voit plus de choses.', emotion: { nom: 'calme', force: 1, nuance: 'à voix basse' }, cle: 'BP1' },
      { t: 'temps', si: PERLE_CONDUIT, montre: 'un dauphin saute à côté du bateau' },
      { t: 'dit', qui: 'plume', si: PERLE_CONDUIT, texte: 'Oh ! Un dauphin !', emotion: { nom: 'surprise', force: 3, nuance: 'émerveillée' }, cle: 'BP2' },
      { t: 'dit', qui: 'perle', si: PERLE_CONDUIT, texte: 'Il vient me dire bonjour quand je ne fais pas de bruit.', emotion: { nom: 'fierte', force: 1, nuance: 'sourit en coin' }, cle: 'BP3' },
      { t: 'temps', montre: 'le bateau accoste à la crique de la plage est' },
    ],
  },
  ...navette('navette-aller', 'port.ponton', 'bateau-des-loutres', 'foret.plage-est'),
  ...navette('navette-retour', 'foret.plage-est', 'petite-crique', 'port.ponton'),
]

/** La navette, ensuite : à marée haute on part ; à une autre heure, le jeu propose d'attendre. */
function navette(id: string, lieu: string, sur: string, vers: string): Moment[] {
  const si: Condition = { fait: 'bateau.navette' }
  const effets: Effet[] = [{ aller: vers }]
  return [{ id, tranche: C, lieu, fois: 'repetable', si, quand: { repere: 'maree-haute' }, pas: [{ t: 'geste', geste: 'toucher', sur, issues: [{ id: 'part', effets }] }] }]
}

/**
 * Les répliques du pont dites en passant (validées pour l'essai par Jérémie le 21/12, « on verra ça en jeu ») :
 * P1 en arrivant au pont ; P15 devant le râtelier, la première fois ; P4 tour à tour à chaque bonne planche
 * (avant-dernière : « Plus que deux ! » n'est dit que quand il en reste deux) ; E1 à E5, une phrase d'Augustin sur
 * l'enfant dont la planche vient d'être posée (une seule par planche) ; E6 quand le pont est réparé.
 */
export const PAROLES_PONT = {
  prendre: { qui: 'plume', texte: 'Je prends une planche.', emotion: { nom: 'determination', force: 1 } },
  toc: ['Et toc !', 'Encore une !'],
  plusQueDeux: 'Plus que deux !',
  enfants: {
    leo: 'Léo, c’est mon grand. Il voudrait déjà faire tourner le moulin tout seul.',
    lola: 'Lola grimpe partout. Hier, elle était sur le toit du moulin !',
    lili: 'Lili ne dit pas grand-chose, mais elle dessine très bien les nuages.',
    lino: 'Lino ? S’il manque de la confiture, c’est lui.',
    lulu: 'Et Lulu, la plus petite. Elle applaudit tout ce qui bouge.',
  } as Record<string, string>,
  /** Le ton d'Augustin pour les répliques sans personnage ci-dessus (toc, plus que deux, ses enfants). */
  ton: {
    toc: { nom: 'joie', force: 1 },
    plusQueDeux: { nom: 'enthousiasme', force: 1 },
    enfants: { nom: 'tendresse', force: 2, nuance: 'papa fier, un peu dépassé' },
  } satisfies Record<string, Emotion>,
  repare: [
    { qui: 'lola', texte: 'Hourra !', emotion: { nom: 'enthousiasme', force: 3 } },
    { qui: 'lino', texte: 'On peut sauter dessus ?', emotion: { nom: 'malice', force: 2 } },
    { qui: 'augustin', texte: 'Lino !', emotion: { nom: 'colere', force: 1, nuance: 'gronde pour rire' } },
  ],
} as const

/** De temps en temps, pendant qu'on choisit : Plume rappelle que le papier se relit, et son bouton s'allume (src/a-relire.ts
 *  de pipeline-3d). Jamais quelle planche, quel fagot ni quelle place. PROPOSÉES (23/12). */
export const RAPPELS_DU_PONT = {
  notice: { qui: 'plume', texte: 'Si tu ne te souviens plus de l’ordre des planches, touche ici : on peut relire la notice !', emotion: { nom: 'tendresse', force: 1 } },
  liste: { qui: 'plume', texte: 'Si tu ne te souviens plus de la liste de Firmin, touche ici : on peut la relire !', emotion: { nom: 'tendresse', force: 1 } },
  plan: { qui: 'plume', texte: 'Si tu ne te souviens plus du plan du barrage, touche ici : on peut le relire !', emotion: { nom: 'tendresse', force: 1 } },
} satisfies Record<string, { qui: string; texte: string; emotion: Emotion }>

/** Traverser sur le dos de Firmin, une fois les voisins réconciliés (22/12, pour le plaisir). PROPOSÉES, à relire en jeu. */
/** Voie B : Firmin nomme ce que les castors apportent (Jérémie, 22/12) : l'enfant sait ce que c'est, le plan dit où ça va. */
export const PAROLES_BARRAGE = {
  poutre: { qui: 'firmin', texte: 'Voilà la grosse poutre !', emotion: { nom: 'enthousiasme', force: 2 } },
  fagots: { qui: 'firmin', texte: 'Voilà les fagots !', emotion: { nom: 'enthousiasme', force: 1 } },
  boue: { qui: 'firmin', texte: 'Voilà de la boue !', emotion: { nom: 'joie', force: 2 } },
  pierres: { qui: 'firmin', texte: 'Voilà les pierres !', emotion: { nom: 'enthousiasme', force: 1 } },
} satisfies Record<string, { qui: string; texte: string; emotion: Emotion }>

export const PAROLES_FIRMIN = {
  invite: { qui: 'firmin', texte: 'Hé, Plume ! Monte sur mon dos, je fais le bateau !', emotion: { nom: 'enthousiasme', force: 2 } },
  promets: { qui: 'plume', texte: 'Tu ne plonges pas, hein ?', emotion: { nom: 'inquietude', force: 1 } },
  jamais: { qui: 'firmin', texte: 'Moi ? Jamais !', emotion: { nom: 'malice', force: 2 } },
  encoreUnTour: { qui: 'firmin', texte: 'Encore un tour ? Accroche-toi !', emotion: { nom: 'enthousiasme', force: 2 } },
  poisson: { qui: 'firmin', texte: 'Oh ! Un poisson !', emotion: { nom: 'malice', force: 2 } },
  appelle: { qui: 'plume', texte: 'Firmin ? Où es-tu ?', emotion: { nom: 'surprise', force: 2 } },
  coucou: { qui: 'firmin', texte: 'Coucou ! C’était pour rire !', emotion: { nom: 'joie', force: 3 } },
  rit: { qui: 'plume', texte: 'Je suis toute mouillée !', emotion: { nom: 'joie', force: 2, nuance: 'elle rit' } },
  terminus: { qui: 'firmin', texte: 'Terminus ! Tout le monde descend !', emotion: { nom: 'joie', force: 2 } },
} satisfies Record<string, { qui: string; texte: string; emotion: Emotion }>

const P3_RADEAU = 'Mets quatre troncs côte à côte. Attache-les avec deux tours de corde. Quand c’est solide, pousse le radeau dans l’eau.'
const P3_PLAN = 'Un barrage arrête l’eau. Mais si on laisse un passage sur le côté, une passe, l’eau continue de couler. La roue du moulin peut tourner, et le lac reste plein.'

export const DEFIS_PONT: Defi[] = [
  {
    id: 'notice-du-pont',
    tranche: A,
    but: 'poser les cinq planches dans l’ordre (planches identiques, un prénom à la craie en lettres attachées)',
    attendu: { type: 'ordre', elements: ['leo', 'lola', 'lili', 'lino', 'lulu'] },
    consigne: 'imprimerie',
    reponse: 'etiquette-attachee',
    mots: ['Mets', 'planches', 'Léo', 'Lola', 'Lili', 'Lino', 'Lulu'],
    constantes: ['Léo', 'Lola', 'Lili', 'Lino', 'Lulu'],
    erreurs: ['confusion de voyelle (Lola/Lulu, Lino/Lili)', 'ordre mal compris (« pas avant Lola », « juste après Lili »)'],
    versions: {
      P1: { texte: 'Mets les planches\ndans cet ordre :\n1. Léo\n2. Lola\n3. Lili\n4. Lino\n5. Lulu' },
      P3: { texte: 'D’abord la planche de Léo. Puis celle de Lola. Ensuite Lili, puis Lino. Lulu va en dernier.' },
      P5: { texte: 'Commence par la planche de Léo, puis celle de Lola. Ensuite pose Lili, mais pas avant Lola ! Lino vient juste après Lili. Lulu se pose en dernier.' },
    },
  },
  {
    id: 'liste-des-fagots',
    tranche: A,
    but: 'trouver les trois fagots de saule parmi six fagots identiques sauf l’étiquette',
    attendu: { type: 'choisir', parmi: ['saule-1', 'saule-2', 'saule-3', 'sureau-1', 'sureau-2', 'bouleau-1'], bons: ['saule-1', 'saule-2', 'saule-3'], combien: 3 },
    consigne: 'attachee',
    reponse: 'etiquette-imprimerie',
    mots: ['fagots', 'saule', 'sureau', 'bouleau'],
    constantes: ['3', 'saule', 'sureau'],
    erreurs: ['négation', 'confusion saule/sureau (même début)', 'pronoms « en » et « les » (version longue)'],
    versions: {
      P1: { texte: 'Il me faut 3 fagots de saule. Pas le sureau !' },
      P3: { texte: 'Apporte 3 fagots de saule. Pas le sureau : il casse ! Pas le bouleau : il est trop lourd.' },
      P5: { texte: 'Pour mon barrage, il me faut le bois le plus souple : le saule. Apporte-m’en 3 fagots. Le sureau casse et le bouleau est trop lourd : ne les apporte pas.' },
    },
  },
  {
    id: 'plan-dechire',
    tranche: A,
    but: 'recoller les six morceaux du vieux plan : lire la fin d’un mot au bord de chaque morceau et la poser contre son début (mou-lin, ri-vière, pas-se, bar-rage, grot-tes, che-min)',
    attendu: { type: 'par-objet', reponses: MORCEAUX },
    // Le vieux plan est écrit à la main (attachée) ; les débuts de mots du cadre en imprimerie.
    consigne: 'attachee',
    reponse: 'etiquette-imprimerie',
    // Les débuts de mots du cadre (ce qu'on vise) ; les fins sont sur les morceaux.
    mots: ['mou', 'ri', 'pas', 'bar', 'grot', 'che'],
    erreurs: ['syllabe lue sans former de mot', 'confusion entre deux débuts proches'],
    versions: {
      // Proposées (trois voies, 21/12), à relire.
      P1: { texte: 'Recolle les morceaux du plan.' },
      P3: { texte: 'Le plan est déchiré. Recolle chaque morceau : les deux moitiés doivent faire un mot.' },
      P5: { texte: 'Le vieux plan du moulin est déchiré en six morceaux. Sur chaque bord, il reste une moitié de mot. Recolle chaque morceau à la bonne place : les deux moitiés doivent faire un vrai mot.' },
    },
  },
  {
    id: 'plan-du-barrage',
    tranche: A,
    but: 'lire les consignes de position du plan de Firmin et dire où va chaque élément (en bas, dessus, entre, devant)',
    attendu: { type: 'par-objet', reponses: PLACES_DU_BARRAGE },
    consigne: 'attachee',
    reponse: 'geste',
    mots: ['bas', 'dessus', 'entre', 'devant'],
    erreurs: ['mots de position (dessus/devant, entre)'],
    versions: {
      // Proposées (trois voies, 21/12), à relire.
      P1: { texte: 'La grosse poutre en bas. Les fagots dessus. La boue entre les fagots. Les pierres devant.' },
      P3: { texte: 'D’abord, la grosse poutre en bas. Mets les fagots dessus. Bouche les trous avec la boue, entre les fagots. Pour finir, les pierres devant.' },
      P5: { texte: 'Mon barrage : la grosse poutre va tout en bas, au fond de l’eau. Les fagots se posent dessus. La boue se glisse entre les fagots pour boucher les trous. Les pierres se mettent devant, pour que le courant ne les arrache pas.' },
    },
  },
  {
    id: 'vieux-plan',
    tranche: A,
    but: 'comprendre la passe à eau, puis choisir parmi trois étiquettes ce que Plume propose à Firmin (une passe, un trou, un mur)',
    attendu: { type: 'un', parmi: ['une-passe', 'un-trou', 'un-mur'], bon: 'une-passe' },
    consigne: 'imprimerie',
    reponse: 'etiquette-attachee',
    mots: ['passe', 'trou', 'mur'],
    constantes: ['passe'],
    versions: {
      // Proposée au lot PF2 (21/12), à relire.
      P1: { texte: 'Un barrage arrête l’eau. Avec une passe sur le côté, l’eau coule encore.' },
      P3: { texte: P3_PLAN },
      P5: { aEcrire: 'texte de 8 à 10 lignes, avec le dictionnaire de Barnabé pour « passe »' },
    },
  },
  {
    id: 'plan-du-radeau',
    tranche: C,
    but: 'construire le radeau avec le bon nombre de troncs, dans le bon ordre',
    attendu: { type: 'ordre', elements: ['troncs', 'attacher', 'pousser'] },
    consigne: 'imprimerie',
    reponse: 'geste',
    mots: ['Mets', 'troncs', 'Attache', 'corde', 'Pousse', 'radeau'],
    constantes: ['quatre', 'troncs', 'attache', 'pousse'],
    erreurs: ['ordre', 'quantité (quatre troncs, deux tours)', 'condition (version longue)'],
    versions: {
      P1: { texte: '1. Mets quatre troncs. 2. Attache-les. 3. Pousse le radeau.' },
      P3: { texte: P3_RADEAU },
      P5: { texte: `${P3_RADEAU} Si tu n’as pas de corde, demande-nous des lianes. Ne pousse pas le radeau avant d’avoir serré les nœuds, sinon il se défait !` },
    },
  },
  {
    id: 'inscription-de-la-cloche',
    tranche: C,
    but: 'tirer la corde le bon nombre de fois',
    attendu: { type: 'nombre', valeur: 3 },
    consigne: 'gravee',
    reponse: 'geste',
    mots: ['Tire', 'FEU'],
    constantes: ['tire'],
    versions: {
      P1: { texte: 'Tire vite 3 fois.' },
      P3: { texte: 'Pour appeler de l’aide, tire vite 3 fois la corde.' },
      P5: { texte: 'Voyageur, pour appeler de l’aide, tire vite la corde autant de fois qu’il y a de lettres dans le mot FEU.' },
    },
  },
  {
    id: 'plaques-du-carrefour',
    tranche: C,
    but: 'Mamie Bérénice dit où elle veut aller ; l’enfant lit les plaques et choisit',
    attendu: { type: 'un', parmi: ['sortie', 'salle'], bon: 'sortie' },
    consigne: 'gravee',
    reponse: 'geste',
    mots: ['sortie', 'salle', 'haut', 'cristaux', 'forêt', 'lac'],
    versions: {
      P1: { parObjet: { sortie: 'sortie', salle: 'salle' } },
      P3: { parObjet: { sortie: 'Sortie du haut', salle: 'Salle des cristaux' } },
      P5: { parObjet: { sortie: 'Vers la forêt, par la sortie du haut', salle: 'Vers le lac, par la salle des cristaux' } },
    },
  },
  {
    id: 'panneau-des-marees',
    tranche: C,
    but: 'lire l’heure de la marée haute (heures entières et demi-heures) et mettre les aiguilles',
    attendu: { type: 'heure', valeur: '16:00' },
    consigne: 'imprimerie',
    reponse: 'aiguilles',
    mots: ['marée', 'haute', 'basse', 'heures', 'matin', 'après', 'midi', 'demie'],
    constantes: ['4 heures'],
    erreurs: ['lecture de l’heure (petite et grande aiguille)', 'mauvaise ligne du tableau'],
    versions: {
      P1: { texte: 'Marée haute : 4 heures de l’après-midi.' },
      P3: { texte: 'Aujourd’hui, la marée est haute à 4 heures de l’après-midi. Le bateau part à ce moment-là.' },
      P5: { texte: 'Marée basse : 10 heures et demie du matin. Marée haute : 4 heures de l’après-midi.' },
    },
  },
]

/** À la cloche des grottes (23/12) : le geste expliqué, puis la relance. Jamais le nombre de coups. À relire en jeu. */
export const PAROLES_CLOCHE = {
  geste: { qui: 'plume', texte: 'Touche la corde pour tirer !', emotion: { nom: 'joie', force: 1 } },
  relance: { qui: 'plume', texte: 'Lis bien la pierre, puis tire sur la corde !', emotion: { nom: 'tendresse', force: 1 } },
} as const

/** Avancer à l'écho dans la galerie (22/12) : ce qui se dit pendant le déplacement. PROPOSÉ, à relire en jeu. */
export const PAROLES_ECHO = {
  noir: { qui: 'plume', texte: 'Oh là là… On ne voit plus rien du tout !', emotion: { nom: 'peur', force: 2 } },
  devant: { qui: 'mamie-berenice', texte: 'Écoute… Je passe devant avec ma clochette. Suis l’écho !', emotion: { nom: 'tendresse', force: 2 } },
  consigne: { qui: 'plume', texte: 'Touche du côté où la clochette a sonné : j’irai à petits pas.', emotion: { nom: 'peur', force: 1 } },
  flaque: { qui: 'plume', texte: 'Brrr ! Une flaque !', emotion: { nom: 'surprise', force: 2 } },
  encore: { qui: 'plume', texte: 'Oups… Encore les pattes mouillées !', emotion: { nom: 'malice', force: 1 } },
  yeux: { qui: 'plume', texte: 'Il y a des yeux… partout !', emotion: { nom: 'peur', force: 2 } },
  voisines: { qui: 'mamie-berenice', texte: 'Ce sont mes voisines, les chauves-souris. Elles te disent bonsoir !', emotion: { nom: 'malice', force: 2 } },
  moins: { qui: 'plume', texte: 'Tiens… J’ai un peu moins peur !', emotion: { nom: 'joie', force: 1 } },
  parIci: { qui: 'mamie-berenice', texte: 'Ding, ding ! Je suis par ici, Plume !', emotion: { nom: 'tendresse', force: 1 } },
  brille: { qui: 'mamie-berenice', texte: 'Touche le côté où la lumière commence. Je t’attends.', emotion: { nom: 'tendresse', force: 1 } },
  fin: { qui: 'mamie-berenice', texte: 'Tu vois ? Le noir, ça s’écoute.', emotion: { nom: 'tendresse', force: 2 } },
} as const
