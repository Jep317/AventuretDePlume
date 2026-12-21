import type { Condition, Defi, Effet, Moment } from '../noyau/types'

/**
 * Le pont du moulin. Tranche 2 : la découverte, solutions A (le pont avec
 * Augustin) et B (la passerelle des castors, puis la réconciliation).
 * Tranche 3 : solutions C (radeau), D (grottes) et E (bateau des loutres).
 * Chaque solution ouvre un passage qui ne se défait jamais ; seule l'arrivée
 * sur la rive est, la première fois, écrit « riviere.traversee ».
 */
const A = 2
const C = 3

export const MOMENTS_PONT: Moment[] = [
  // ─── La découverte ───
  {
    id: 'le-pont-emporte',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    auto: true,
    si: { evenement: 'prologue.fini' },
    // Lot PF3 (21/12) : la découverte EXPOSE le problème de chacun (le pont emporté, la hutte de Firmin), puis la
    // dispute ; plus de question fermée : la rive devient un carrefour libre (on touche Augustin, Firmin ou le chemin).
    // La cause commune (la crue) et ce qu'on voit chez Firmin restent PROVISOIRES (Jérémie y reviendra) : tout tient
    // dans ces pas, faciles à changer. Répliques nouvelles marquées « à relire en jeu ».
    pas: [
      { t: 'temps', montre: 'Plume arrive en courant, s’arrête net au bord de l’eau ; les restes du pont pendent' },
      { t: 'temps', montre: 'Augustin, assis sur la pile de planches, se tient la tête' },
      // À relire en jeu (PF3).
      { t: 'dit', qui: 'augustin', texte: 'Mon pont… La crue de cette nuit l’a emporté !' },
      { t: 'temps', montre: 'plus haut sur la rivière : chez Firmin, le barrage est crevé, l’eau entre dans la hutte' },
      // À relire en jeu (PF3).
      { t: 'dit', qui: 'firmin', texte: 'Ma hutte ! La crue a crevé mon barrage, l’eau entre partout !' },
      { t: 'temps', montre: 'Firmin sort la tête de l’eau, près du pont' },
      { t: 'dit', qui: 'firmin', texte: 'Un pont ? Moi je fais ça en une heure !' },
      { t: 'dit', qui: 'augustin', texte: 'Toi, tu vas encore boucher ma rivière avec ton barrage !' },
      { t: 'temps', montre: 'Plume regarde l’un, puis l’autre ; elle hésite' },
      // P2, à relire en jeu (PF3 : remplace « Qui est-ce que j’aide ? », question fermée). On touche Augustin, Firmin
      // ou le chemin du village, dans l'ordre qu'on veut.
      { t: 'dit', qui: 'plume', texte: 'Ils ont besoin d’aide, tous les deux…', consigne: true, cle: 'P2' },
      { t: 'effets', effets: [{ evenement: 'pont.decouvert' }, { apprendre: 'dispute.augustin-firmin' }] },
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
    si: { tous: [{ evenement: 'pont.decouvert' }, { fait: 'pont.etat', vaut: 'emporte' }] },
    pas: [
      // P3
      { t: 'dit', qui: 'augustin', texte: 'Mes cinq enfants ont écrit leur nom sur les planches. La notice dit dans quel ordre les poser.' },
      { t: 'temps', montre: 'Plume s’approche du poteau et regarde la notice' },
      { t: 'defi', defi: 'notice-du-pont' },
      { t: 'effets', effets: [{ evenement: 'notice.lue' }] },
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
          { id: 'mauvaise', aide: true, montre: 'la planche glisse, tombe doucement à l’eau, Firmin la renvoie d’un coup de queue ; Plume se gratte la tête', dit: { qui: 'augustin', texte: 'Pas celle-là. Relis bien la notice.' } },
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
      { t: 'dit', qui: 'augustin', texte: 'À toi l’honneur, passe la première !' },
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
    ],
  },

  // ─── Solution B : la passerelle des castors ───
  {
    id: 'chez-firmin',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    si: { evenement: 'pont.decouvert' },
    pas: [
      { t: 'temps', montre: 'Firmin montre fièrement le plan de son barrage' },
      { t: 'dit', qui: 'firmin', texte: 'Aide-moi à finir mon barrage et je te fais une passerelle !' },
      { t: 'temps', montre: 'il tend une liste' },
      { t: 'defi', defi: 'liste-des-fagots' },
      { t: 'effets', effets: [{ evenement: 'liste.lue' }] },
    ],
  },
  {
    id: 'poser-un-fagot',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'repetable',
    si: { tous: [{ joue: 'chez-firmin' }, { fait: 'barrage.crans', max: 2 }] },
    pas: [
      {
        t: 'geste',
        geste: 'glisser',
        sur: 'barrage',
        defi: 'liste-des-fagots',
        issues: [
          { id: 'saule', montre: 'les castors le poussent en place ; le barrage monte d’un cran', effets: [{ ajouter: 'barrage.crans', de: 1 }, { evenement: 'fagot.pose' }] },
          { id: 'sureau', aide: true, montre: 'Firmin le repose sur le tas', dit: { qui: 'firmin', texte: 'Ça, c’est du sureau, il casse. Il me faut du saule !' } },
          // Proposée au lot PF2 (21/12), à relire par Jérémie en jeu.
          { id: 'bouleau', aide: true, montre: 'Firmin le repose sur le tas', dit: { qui: 'firmin', texte: 'Du bouleau ? Il est bien trop lourd ! Il me faut du saule.' } },
        ],
      },
    ],
  },
  {
    id: 'passerelle-des-castors',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    auto: true,
    si: { fait: 'barrage.crans', min: 3 },
    pas: [
      { t: 'temps', montre: 'le barrage est fini, l’eau monte derrière lui' },
      { t: 'temps', montre: 'les castors posent la passerelle un peu plus bas, en trois coups de queue : elle apparaît d’un coup' },
      { t: 'temps', montre: 'au loin, Augustin regarde depuis son moulin et secoue la tête' },
      { t: 'dit', qui: 'firmin', texte: 'Elle est à toi, passe quand tu veux !' },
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
      { t: 'dit', qui: 'augustin', texte: 'Depuis que Firmin a fermé son barrage, l’eau n’arrive plus jusqu’à ma roue.', parceQue: true },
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
    pas: [{ t: 'dit', qui: 'rosalie', texte: 'Plus de farine ! Le moulin tourne au ralenti depuis que le barrage est fermé.', parceQue: true }],
  },
  {
    id: 'augustin-montre-son-plan',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    si: { vue: 'moulin.roue', vaut: 'lente' },
    pas: [
      { t: 'dit', qui: 'augustin', texte: 'Tu as aidé Firmin. Alors aide-moi aussi.' },
      { t: 'temps', montre: 'il déroule le vieux plan du moulin' },
      { t: 'defi', defi: 'vieux-plan' },
      { t: 'effets', effets: [{ apprendre: 'passe-a-eau' }, { donner: 'vieux-plan-du-moulin' }, { evenement: 'plan.lu' }] },
    ],
  },
  {
    id: 'reconcilier',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    si: { tous: [{ sait: 'passe-a-eau' }, { fait: 'barrage', vaut: 'ferme' }, { fait: 'plume.a-aide-firmin' }] },
    pas: [
      { t: 'choix', options: [{ id: 'montrer', bouton: 'Montrer le plan à Firmin' }] },
      { t: 'dit', qui: 'firmin', texte: 'Tu m’as aidé pour mes fagots, je t’écoute.' },
      // Ce qui est vérifié : Plume choisit ce qu'elle propose parmi trois étiquettes.
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'barrage',
        defi: 'vieux-plan',
        issues: [
          { id: 'une-passe', effets: [{ mettre: 'barrage', a: 'avec-passe' }, { mettre: 'voisins.reconcilies', a: true }, { evenement: 'reconciliation.plan', public: true }] },
          // Les aides : proposées au lot PF2 (21/12), à relire en jeu.
          { id: 'un-trou', aide: true, dit: { qui: 'firmin', texte: 'Un trou ? Mon lac se viderait !' } },
          { id: 'un-mur', aide: true, dit: { qui: 'firmin', texte: 'Un mur ? L’eau ne passerait plus du tout !' } },
        ],
      },
      { t: 'dit', qui: 'firmin', texte: 'Une passe ! Génial !' },
      { t: 'temps', montre: 'Firmin, nez collé au papier ; castors et Augustin creusent ensemble ; l’eau repart' },
    ],
  },
  {
    id: 'pont-reconstruit-ensemble',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    auto: true,
    // « Quelques jours plus tard » : deux nuits (à confirmer).
    si: { tous: [{ fait: 'voisins.reconcilies', depuisNuits: 2 }, { fait: 'passerelle' }, { fait: 'pont.etat', vaut: 'emporte' }] },
    pas: [
      // La scène : proposée au lot PF2 (21/12), à relire en jeu.
      { t: 'temps', montre: 'Augustin et les castors reconstruisent le pont ensemble : les castors plantent les pieux, Augustin cloue les planches' },
      { t: 'dit', qui: 'firmin', texte: 'Avec mes pieux de castor, il ne bougera plus !' },
      { t: 'dit', qui: 'augustin', texte: 'Ce pont est solide parce que nous l’avons construit ensemble.', parceQue: true },
      { t: 'dit', qui: 'augustin', texte: 'Passe la première, Plume !' },
      { t: 'effets', effets: [{ mettre: 'pont.etat', a: 'repare' }, { mettre: 'pont.solidite', a: 'forte' }, { evenement: 'pont.reconstruit-ensemble', public: true }] },
    ],
  },

  // ─── Solution C : le radeau des écureuils ───
  {
    id: 'berge-aux-saules',
    tranche: C,
    lieu: 'riviere.berge-aux-saules',
    fois: 'une',
    pas: [
      { t: 'dit', qui: 'noisette', texte: 'Un radeau !' },
      { t: 'dit', qui: 'moka', texte: 'Non, un radeau volant !' },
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
    si: { tous: [{ joue: 'berge-aux-saules' }, { fait: 'radeau.troncs', max: 3 }] },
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
    id: 'attacher-avec-la-corde',
    tranche: C,
    lieu: 'riviere.berge-aux-saules',
    fois: 'une',
    si: { tous: [{ fait: 'radeau.troncs', min: 4 }, { possede: 'corde' }, { non: { fait: 'radeau.attache' } }] },
    pas: [{ t: 'geste', geste: 'tourner', sur: 'chantier-du-radeau', objet: 'corde', defi: 'plan-du-radeau', issues: [{ id: 'serre', montre: 'Plume glisse la corde, puis la fait tourner pour serrer', effets: [{ mettre: 'radeau.attache', a: true }] }, { id: 'pas-assez', aide: true }] }],
  },
  {
    id: 'attacher-avec-des-lianes',
    tranche: C,
    lieu: 'riviere.berge-aux-saules',
    fois: 'une',
    si: { tous: [{ fait: 'radeau.troncs', min: 4 }, { non: { possede: 'corde' } }, { non: { fait: 'radeau.attache' } }] },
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
      { t: 'temps', montre: 'une inscription gravée à côté d’une vieille cloche' },
      { t: 'defi', defi: 'inscription-de-la-cloche' },
      {
        t: 'geste',
        geste: 'maintenir',
        sur: 'cloche-des-grottes',
        defi: 'inscription-de-la-cloche',
        issues: [
          { id: 'trois', montre: 'un écho, puis des petits pas ; Mamie Bérénice apparaît', effets: [{ accompagne: 'mamie-berenice' }, { evenement: 'mamie.venue' }] },
          { id: 'trop', montre: 'Mamie arrive quand même, en riant', dit: { qui: 'mamie-berenice', texte: 'Trois, pas quatre !' }, effets: [{ accompagne: 'mamie-berenice' }, { evenement: 'mamie.venue' }] },
          { id: 'trop-peu', aide: true, montre: 'seul l’écho répond' },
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
    si: { fait: 'galerie.corde-guide', vaut: 'absente' },
    pas: [
      { t: 'temps', si: { avec: 'mamie-berenice' }, montre: 'il fait tout noir ; Mamie tient Plume par l’aile, avance en tâtant la paroi et déroule la corde' },
      { t: 'temps', si: { non: { avec: 'mamie-berenice' } }, montre: 'le compagnon éclaire la galerie ; Plume déroule la corde elle-même' },
      { t: 'temps', montre: 'à un carrefour, deux plaques gravées' },
      { t: 'dit', si: { avec: 'mamie-berenice' }, qui: 'mamie-berenice', texte: 'Lis-moi les plaques, je n’ai pas mes lunettes.' },
      { t: 'temps', montre: 'Mamie dit où elle veut aller : « Il faut sortir. » (versions courte et moyenne) ; « Je veux aller là où il y a des arbres. » (version longue)' },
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
      { t: 'dit', qui: 'perle', texte: 'Pas avant la marée haute !' },
      { t: 'dit', qui: 'perle', si: { moment: ['soir'] }, texte: 'Elle est passée. La prochaine, c’est demain à 4 heures.' },
      { t: 'defi', defi: 'panneau-des-marees' },
      {
        t: 'geste',
        geste: 'tourner',
        sur: 'horloge-du-ponton',
        defi: 'panneau-des-marees',
        issues: [
          // Le temps avance jusqu'à la marée haute (celle du lendemain si elle est passée). Jamais de chrono.
          { id: 'quatre-heures', effets: [{ attendre: 'maree-haute' }] },
          { id: 'trop-tot', aide: true, montre: 'Perle montre l’eau trop basse ; aide de lecture de l’heure' },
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
      { t: 'temps', si: { fait: 'bateau.conductrice', vaut: 'ondine' }, montre: 'traversée rapide et joyeuse' },
      { t: 'temps', si: { fait: 'bateau.conductrice', vaut: 'perle' }, montre: 'traversée prudente le long de la côte' },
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
  arrivee: { qui: 'plume', texte: 'Allons voir le pont !' },
  prendre: { qui: 'plume', texte: 'Je prends une planche.' },
  toc: ['Et toc !', 'Encore une !'],
  plusQueDeux: 'Plus que deux !',
  enfants: {
    leo: 'Léo, c’est mon grand. Il voudrait déjà faire tourner le moulin tout seul.',
    lola: 'Lola grimpe partout. Hier, elle était sur le toit du moulin !',
    lili: 'Lili ne dit pas grand-chose, mais elle dessine très bien les nuages.',
    lino: 'Lino ? S’il manque de la confiture, c’est lui.',
    lulu: 'Et Lulu, la plus petite. Elle applaudit tout ce qui bouge.',
  } as Record<string, string>,
  repare: [
    { qui: 'lola', texte: 'Hourra !' },
    { qui: 'lino', texte: 'On peut sauter dessus ?' },
    { qui: 'augustin', texte: 'Lino !' },
  ],
} as const

const P3_RADEAU = 'Mets les quatre troncs côte à côte. Attache-les avec deux tours de corde. Quand c’est solide, pousse le radeau dans l’eau.'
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
      P1: { texte: 'Mets les planches dans cet ordre : 1. Léo 2. Lola 3. Lili 4. Lino 5. Lulu' },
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
    but: 'construire le radeau dans le bon ordre',
    attendu: { type: 'ordre', elements: ['troncs', 'attacher', 'pousser'] },
    consigne: 'imprimerie',
    reponse: 'geste',
    mots: ['Mets', 'troncs', 'Attache', 'corde', 'Pousse', 'radeau'],
    constantes: ['troncs', 'attache', 'pousse'],
    erreurs: ['ordre', 'quantité (deux tours)', 'condition (version longue)'],
    versions: {
      P1: { texte: '1. Mets les troncs. 2. Attache-les. 3. Pousse le radeau.' },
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
      P1: { texte: 'Tire 3 fois.' },
      P3: { texte: 'Pour appeler de l’aide, tire 3 fois la corde.' },
      P5: { texte: 'Voyageur, pour appeler de l’aide, tire la corde autant de fois qu’il y a de lettres dans le mot FEU.' },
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
