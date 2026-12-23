// Le chemin de l'histoire pour la page de relecture : un tableau = une case, dans l'ordre où l'enfant les joue, et des
// flèches (`suites`) selon ses choix. Ce qui se dit, se lit et s'entend dans chaque tableau n'est PAS écrit ici : c'est pris
// dans les fiches (src/adventure), les *.textes.ts, la table des sons et les fichiers de décor (fabriquer.ts).
// Un tableau NOUVEAU : une case ici ; un moment ou un fichier de textes que personne ne réclame fait échouer fabriquer.ts.
export interface Case {
  id: string
  chapitre: string
  titre: string
  /** Ce qui s'y passe, en une phrase. */
  resume: string
  /** Joué au début d'un moment d'une autre case : [moment, le pas qui commence la suite]. */
  debutDe?: [string, RegExp]
  /** Reste sur le chemin principal, même quand il vient d'un choix. */
  tronc?: boolean
  /** Les moments des fiches (src/adventure/histoire) joués ici. */
  moments?: RegExp
  /** Les fichiers src/<nom>.textes.ts dits ici ; `nom#CLE,CLE` : seulement ces exports. */
  textes?: string[]
  /** Les exports des fiches dits ici hors des moments : [module, export, filtre sur le lieu]. */
  hors?: [string, string, RegExp?][]
  /** Les relevés des robots rangés ici : page, lieu, voie (premier arrivé, premier servi, dans l'ordre des cases). */
  vu?: { page: RegExp; lieu?: RegExp; voie?: RegExp; etape?: RegExp }[]
  /** Les lieux de la table des sons (LIEUX_SONORES). */
  sons?: string[]
  /** Musiques et bruits demandés par la page. */
  musiques?: string[]
  /** scene/<nom>.decor.json : les animations au toucher. */
  farces?: string[]
  /** Pour l'essayer : ce qui suit jouer.html#. */
  essai?: string
  /** Les tableaux qui peuvent suivre ; `si` : le choix de l'enfant qui y mène. */
  suites?: { vers: string; si?: string }[]
  /** Joué seulement par cette mascotte. */
  heros?: string
}
export const CHAPITRES: { id: string; titre: string; aCote?: true }[] = [
  { id: 'prologue', titre: '1. Le courrier envolé' },
  { id: 'pont', titre: '2. Le pont du moulin' },
  { id: 'rive', titre: '3. La rive est' },
  { id: 'nuit', titre: '4. La nuit de tempête' },
  { id: 'lahaut', titre: '5. Là-haut' },
  { id: 'courrier', titre: 'Le courrier du jour', aCote: true },
  { id: 'passages', titre: 'Le passage de chaque mascotte', aCote: true },
  { id: 'jeux', titre: 'Les jeux à côté', aCote: true },
  { id: 'partout', titre: 'Partout dans le jeu', aCote: true },
]
const T = /^tournee$/
export const CASES: Case[] = [
  // ─── Le passage d'une mascotte (d'abord : ses relevés viennent de sa propre voie) ───
  { id: 'p-pistache', chapitre: 'passages', heros: 'pistache', titre: 'Pistache : le brasero des grottes', resume: 'Pistache allume le brasero et trouve la salle peinte.', textes: ['passages#BRASERO,PEINT'], vu: [], essai: 'tableau=grottes-jeu&seulement&brasero' },
  { id: 'p-rubis', chapitre: 'passages', heros: 'rubis', titre: 'Rubis : l’horloge à oiseau', resume: 'À la poste, Rubis chante et l’horloge s’ouvre.', textes: ['passages#HORLOGE,MUR_HORLOGE'], vu: [{ page: /./, voie: /^horloge$/ }], essai: 'tableau=tournee&seulement&horloge' },
  { id: 'p-caramel', chapitre: 'passages', heros: 'caramel', titre: 'Caramel : le jardin caché', resume: 'Dans la forêt, Caramel saute le ravin.', textes: ['passages#RAVIN,PANCARTE_JARDIN'], vu: [{ page: /./, voie: /^ravin$/ }], essai: 'tableau=montagne&seulement&ravin' },
  { id: 'p-paillette', chapitre: 'passages', heros: 'paillette', titre: 'Paillette : la salle des cristaux', resume: 'Dans les grottes, la corne de Paillette éveille les cristaux.', textes: ['passages#CRISTAUX,MOTS_CRISTAUX'], vu: [{ page: /./, voie: /^cristaux$/ }], essai: 'tableau=grottes-jeu&seulement&cristaux' },
  { id: 'p-boulon', chapitre: 'passages', heros: 'boulon', titre: 'Boulon : l’atelier du phare', resume: 'Au bout du quai, Boulon remet en marche la vieille machine.', textes: ['passages#MACHINE,TABLEAU_NOIR'], vu: [{ page: /./, voie: /^machine$/ }], essai: 'tableau=tournee&seulement&machine' },
  { id: 'p-gribouille', chapitre: 'passages', heros: 'gribouille', titre: 'Gribouille : la cascade cachée', resume: 'Près du pont, Gribouille pousse le rocher.', textes: ['passages#ROCHER,PANNEAU_CASCADE'], vu: [{ page: /./, voie: /^rocher$/ }], essai: 'tableau=pont&seulement&rocher' },
  { id: 'p-roussette', chapitre: 'passages', heros: 'roussette', titre: 'Roussette : le terrier', resume: 'Dans la forêt, Roussette suit une piste sous les fougères.', textes: ['passages#PISTE,MOT_TERRIER'], vu: [{ page: /./, voie: /^piste$/ }], essai: 'tableau=montagne&seulement&piste' },

  // ─── 1. Le prologue ───
  { id: 'mer', chapitre: 'prologue', debutDe: ['arrivee', /saute sur le quai/], titre: 'La traversée en bateau', resume: 'Ondine amène la mascotte vers l’île. Elle parle de la lettre violette.', vu: [{ page: /^arrivee$/, etape: /^(mer|port)$/ }], musiques: ['musique-traversee', 'accoste'], essai: 'tableau=arrivee', suites: [{ vers: 'quai' }] },
  { id: 'quai', chapitre: 'prologue', titre: 'L’arrivée au quai', resume: 'Margot apporte les nouvelles, le vent emporte les lettres, on lit la lettre violette.', moments: /^arrivee$/, vu: [{ page: /^arrivee$/ }], sons: ['port.quai'], musiques: ['musique-arrivee', 'saut', 'ailes', 'rafale'], farces: ['quai'], essai: 'tableau=arrivee&sansmer', suites: [{ vers: 'poste' }] },
  { id: 'poste', chapitre: 'prologue', titre: 'La poste : Barnabé et le tri', resume: 'Barnabé est blessé. Il confie la sacoche, puis on trie trois lettres.', moments: /^(la-sacoche|trier\.|fin-du-tri|colis-de-milo)/, vu: [{ page: /^tri$/ }], sons: ['village.poste'], musiques: ['ailes'], farces: ['poste'], essai: 'tableau=tri', suites: [{ vers: 'place' }] },
  { id: 'place', chapitre: 'prologue', titre: 'La place du village', resume: 'Le carrefour de la tournée. Une lettre se cache sous le banc.', moments: /^lettre-sous-le-banc$/, hors: [['prologue', 'ARRIVEES_PROLOGUE', /place/], ['prologue', 'BUTS_PROLOGUE', /place/], ['prologue', 'CHOIX_DE_LA_PLACE']], vu: [{ page: T, lieu: /^village\.place$/, voie: /^(guidee|tournee|lettres|droles)$/ }], sons: ['village.place'], farces: ['place'], essai: 'tableau=tournee', suites: [{ vers: 'rue', si: 'aller rue de Mirabou' }, { vers: 'boulangerie', si: 'aller à la boulangerie' }, { vers: 'port', si: 'aller au port' }, { vers: 'soir', si: 'rentrer à la poste, tournée finie' }] },
  { id: 'rue', chapitre: 'prologue', titre: 'La rue de Mirabou', resume: 'Lire chaque enveloppe et la glisser dans la bonne boîte.', moments: /^(livrer\.l|lettre-du-tilleul)/, hors: [['prologue', 'ARRIVEES_PROLOGUE', /rue/], ['prologue', 'BUTS_PROLOGUE', /rue/]], vu: [{ page: T, lieu: /rue-de-mirabou/, voie: /^(guidee|tournee|lettres|droles)$/ }], sons: ['village.rue-de-mirabou'], farces: ['rue'], essai: 'tableau=tournee&seulement&livrer', suites: [{ vers: 'place', si: 'revenir sur la place' }] },
  { id: 'boulangerie', chapitre: 'prologue', titre: 'La boulangerie de Rosalie', resume: 'Une lettre au vent sur le rebord, et la recette de Rosalie.', moments: /^(lettre-de-la-fenetre|remettre\.recette)$/, hors: [['prologue', 'ARRIVEES_PROLOGUE', /boulangerie/], ['prologue', 'BUTS_PROLOGUE', /boulangerie/]], vu: [{ page: T, lieu: /boulangerie/, voie: /^(guidee|tournee|lettres|droles)$/ }], sons: ['village.boulangerie'], farces: ['boulangerie'], essai: 'tableau=tournee&lieu=village.boulangerie', suites: [{ vers: 'place', si: 'revenir sur la place' }] },
  { id: 'port', chapitre: 'prologue', titre: 'Le port et le bout du quai', resume: 'La lettre des caisses, le filet, le Capitaine sur son banc.', moments: /^(lettre-des-caisses|lettre-du-filet|remettre\.l8)$/, hors: [['prologue', 'ARRIVEES_PROLOGUE', /port/], ['prologue', 'BUTS_PROLOGUE', /port/]], vu: [{ page: T, lieu: /^port\./, voie: /^(guidee|tournee|lettres|droles)$/ }], sons: ['port.quai', 'port.bout-du-quai'], essai: 'tableau=tournee&lieu=port.quai', suites: [{ vers: 'place', si: 'revenir sur la place' }] },
  { id: 'soir', chapitre: 'prologue', tronc: true, titre: 'Le soir à la poste', resume: 'La tournée est finie. La casquette de Barnabé, puis il est l’heure de dormir.', moments: /^(remettre\.l7|tournee-finie|tournee-complete|fin-du-prologue)$/, hors: [['prologue', 'RELANCES_PROLOGUE'], ['prologue', 'RAPPEL_DU_MOT'], ['prologue', 'LIS_L_ENVELOPPE'], ['prologue', 'QUI_EST_QUI'], ['prologue', 'BUTS_PROLOGUE']], vu: [{ page: T, lieu: /^village\.poste$/, voie: /^(guidee|tournee|lettres|droles|soir)$/ }], sons: ['village.poste'], farces: ['poste'], essai: 'tableau=tournee&choix', suites: [{ vers: 'auberge' }] },
  { id: 'auberge', chapitre: 'prologue', tronc: true, titre: 'L’heure de dormir : trouver l’auberge', resume: 'Le soir, sur la place. L’enfant cherche la porte de l’auberge ; on l’accueille, et la journée finit.', moments: /^a-l-auberge$/, hors: [['prologue', 'CHERCHE_L_AUBERGE'], ['prologue', 'TROP_TARD']], vu: [{ page: T, voie: /^soir$/ }], sons: ['village.place'], musiques: ['musique-soir'], essai: 'tableau=tournee&choix', suites: [{ vers: 'gazette' }] },

  // ─── 2. Le pont ───
  { id: 'gazette', chapitre: 'pont', titre: 'Le matin : la gazette et les cris', resume: 'Sur la place, l’enfant lit le journal de Margot ou part tout de suite. Puis des cris au loin, vers le moulin.', moments: /^(gazette-1|des-cris-au-loin)$/, textes: ['matin-place'], vu: [{ page: T, voie: /^matin$/ }], sons: ['village.place'], suites: [{ vers: 'dispute' }] },
  { id: 'dispute', chapitre: 'pont', titre: 'Le pont emporté et la dispute', resume: 'Augustin et Firmin veulent les mêmes poutres. Ici, l’enfant choisit sa voie.', moments: /^(le-pont-emporte|la-dispute|riviere-traversee|le-moulin-ralentit)$/, hors: [['pont', 'PAROLES_PONT']], vu: [{ page: /^pont$/, lieu: /rive-ouest/, voie: /^pont(A|C|GR|PO|TR)$/, etape: /.*/ }], sons: ['riviere.rive-ouest'], farces: ['riviere-ouest'], essai: 'tableau=pont', suites: [{ vers: 'augustin', si: 'aider Augustin' }, { vers: 'barrage', si: 'aider Firmin' }, { vers: 'grenier', si: 'monter au grenier avec Lola' }, { vers: 'radeau', si: 'descendre à la berge' }, { vers: 'grottes', si: 'prendre le sentier des grottes' }, { vers: 'bateau', si: 'revenir au port' }] },
  { id: 'augustin', chapitre: 'pont', titre: 'Réparer le pont avec Augustin', resume: 'Lire la notice et poser cinq planches dans l’ordre. Le petit train roule ensuite.', moments: /^(lire-la-notice|prendre-une-planche|poser-une-planche|pont-repare)$/, hors: [['pont', 'RAPPELS_DU_PONT']], sons: ['riviere.rive-ouest'], essai: 'tableau=pont', suites: [{ vers: 'halte', si: 'par le pont ou le train' }] },
  { id: 'barrage', chapitre: 'pont', titre: 'Le barrage avec Firmin', resume: 'Trouver les fagots de saule, puis bâtir le barrage d’après le plan.', moments: /^(chez-firmin|poser-un-fagot|le-plan-du-barrage|monter\.|passerelle-des-castors|la-farine-manque)/, hors: [['pont', 'PAROLES_BARRAGE'], ['pont', 'PAROLES_FIRMIN']], vu: [{ page: /^pont$/, lieu: /hutte/ }, { page: /^pont$/, voie: /^pontB/ }], sons: ['riviere.hutte'], farces: ['hutte'], essai: 'tableau=pont', suites: [{ vers: 'halte', si: 'par la passerelle' }] },
  { id: 'grenier', chapitre: 'pont', titre: 'Le grenier et le vieux plan', resume: 'Recoller le plan déchiré : la fin d’un mot contre son début.', moments: /^(au-grenier|recoller\.|plan-recolle)/, vu: [{ page: /^pont$/, lieu: /grenier/ }], sons: ['riviere.grenier'], farces: ['grenier'], essai: 'tableau=pont', suites: [{ vers: 'passe', si: 'proposer l’idée du plan' }] },
  { id: 'passe', chapitre: 'pont', titre: 'La passe : Augustin et Firmin ensemble', resume: 'Le vieux plan montre une passe à eau. Les deux voisins s’entendent.', moments: /^proposer-la-passe$/, vu: [{ page: /^pont$/, voie: /^pont(G|PG)$/ }], sons: ['riviere.rive-ouest'], suites: [{ vers: 'halte', si: 'par le pont' }] },
  { id: 'radeau', chapitre: 'pont', titre: 'Le radeau des écureuils', resume: 'À la berge, bâtir le radeau de Noisette et Moka, puis traverser.', moments: /^(berge-aux-saules|poser-un-tronc|attacher-|pousser-le-radeau)/, vu: [{ page: /^pont$/, lieu: /berge/ }], sons: ['riviere.berge-aux-saules'], farces: ['berge'], essai: 'tableau=pont&corde', suites: [{ vers: 'halte', si: 'en radeau' }] },
  { id: 'grottes', chapitre: 'pont', titre: 'L’entrée des grottes', resume: 'Sonner la cloche le bon nombre de fois. Mamie Bérénice arrive.', moments: /^entree-des-grottes$/, hors: [['pont', 'PAROLES_ECHO']], vu: [{ page: /^grottes-jeu$/, lieu: /entree/ }], sons: ['grottes.entree'], farces: ['grottes-entree'], essai: 'tableau=grottes-jeu', suites: [{ vers: 'galerie' }] },
  { id: 'galerie', chapitre: 'pont', titre: 'La galerie dans le noir', resume: 'Suivre Mamie Bérénice et lire les plaques du carrefour.', moments: /^la-galerie$/, vu: [{ page: /^grottes-jeu$/ }], sons: ['grottes.galerie'], essai: 'tableau=grottes-jeu', suites: [{ vers: 'lisiere', si: 'par la sortie de la forêt' }] },
  { id: 'bateau', chapitre: 'pont', titre: 'Le bateau des loutres', resume: 'Au ponton, lire l’heure de la marée et choisir qui conduit.', moments: /^(au-ponton|choisir-qui-conduit|larguer-l-amarre|navette-)/, vu: [{ page: /^bateau$/ }], sons: ['port.ponton', 'foret.plage-est'], farces: ['ponton', 'plage'], essai: 'tableau=bateau', suites: [{ vers: 'lisiere', si: 'par la crique' }] },

  // ─── 3. La rive est ───
  { id: 'lisiere', chapitre: 'rive', titre: 'La lisière et la crique', resume: 'L’arrivée par les grottes ou par la mer, puis le chemin de la halte.', moments: /^vers-la-halte\./, vu: [{ page: /^rive-est$/, lieu: /lisiere|plage/ }], sons: ['foret.lisiere', 'foret.plage-est'], farces: ['plage'], essai: 'tableau=rive-est&arrivee=grottes', suites: [{ vers: 'halte' }] },
  { id: 'halte', chapitre: 'rive', titre: 'La halte : longue-vue et poteau', resume: 'Regarder au loin et trouver le chemin de chaque lettre sur le poteau.', moments: /^(a-la-halte|regarder-au-loin|poteau-de-l-est|adresse\.|chemins-trouves)/, textes: ['poteau'], hors: [['rive-est', 'RIVE_EST']], vu: [{ page: /^rive-est$/ }], sons: ['riviere.rive-est'], farces: ['halte'], essai: 'tableau=rive-est', suites: [{ vers: 'barometre' }] },
  { id: 'barometre', chapitre: 'rive', titre: 'Le baromètre et l’hirondelle', resume: 'Le soir, la tempête s’annonce. Un mot part prévenir Margot ou Ondine.', moments: /^(le-barometre|margot-annonce-la-tempete|retour-a-la-poste)$/, sons: ['riviere.rive-est'], essai: 'tableau=rive-est', suites: [{ vers: 'qg' }] },

  // ─── 4. La nuit ───
  { id: 'qg', chapitre: 'nuit', titre: 'La poste, quartier général', resume: 'Lire les appels et envoyer chacun au bon endroit. On ne peut pas tout sauver.', moments: /^(le-quartier-general|placer\.|partir-en-veille|prevenir-la-haut|tous-prevenus-la-haut)/, vu: [{ page: /^(nuit|qg)$/, lieu: /poste/ }], sons: ['village.poste@nuit'], musiques: ['musique-tempete', 'tonnerre-1', 'tonnerre-2', 'tonnerre-3'], farces: ['qg'], essai: 'tableau=nuit&voie=A', suites: [{ vers: 'veille-port', si: 'veiller au port' }, { vers: 'veille-boulangerie', si: 'veiller à la boulangerie' }, { vers: 'veille-riviere', si: 'veiller à la rivière' }] },
  { id: 'veille-port', chapitre: 'nuit', titre: 'La veille au port', resume: 'Nouer l’amarre du bateau avec Ondine.', moments: /^veille\.port$/, vu: [{ page: /^(nuit|ponton)$/, lieu: /^port/ }], sons: ['port.ponton@nuit'], essai: 'tableau=nuit&voie=A', suites: [{ vers: 'fin-nuit' }] },
  { id: 'veille-boulangerie', chapitre: 'nuit', titre: 'La veille à la boulangerie', resume: 'Tenir les volets avec Rosalie.', moments: /^veille\.boulangerie$/, vu: [{ page: /^(nuit|boulangerie-nuit)$/, lieu: /boulangerie/ }], sons: ['village.boulangerie@nuit'], essai: 'tableau=nuit&voie=A', suites: [{ vers: 'fin-nuit' }] },
  { id: 'veille-riviere', chapitre: 'nuit', titre: 'La veille à la rivière', resume: 'Garder le barrage quand l’eau monte.', moments: /^veille\.riviere$/, vu: [{ page: /^(nuit|tempete-barrage)$/, lieu: /riviere\.hutte/ }], sons: ['riviere.hutte@nuit'], essai: 'tableau=nuit&voie=B', suites: [{ vers: 'fin-nuit' }] },
  { id: 'fin-nuit', chapitre: 'nuit', titre: 'La fin de la nuit et le lendemain', resume: 'Ce qui a tenu, ce qui a cassé, et la gazette du matin.', moments: /^(fin-de-la-nuit|le-matin-d-apres|gazette-2|matin\.|germe-|ils-chantent)/, vu: [{ page: /^nuit$/ }], sons: ['village.place'], musiques: ['musique-soir'], essai: 'tableau=nuit&voie=A', suites: [{ vers: 'reconciliation', si: 'rivière pas encore réglée, voisins ensemble cette nuit' }, { vers: 'enquete', si: 'sinon' }] },
  { id: 'reconciliation', chapitre: 'nuit', titre: 'Le matin : les voisins réconciliés', resume: 'Les deux mots d’Augustin et de Firmin, puis un barrage bas avec sa passe.', moments: /^(voisins-apres-la-tempete|les-deux-mots)$/, vu: [{ page: /^pont$/, voie: /^pontT[SP]$/ }], sons: ['riviere.rive-ouest'], essai: 'tableau=pont&seulement&apres-tempete', suites: [{ vers: 'enquete' }] },

  // ─── 5. Là-haut ───
  { id: 'enquete', chapitre: 'lahaut', titre: 'Le tableau d’enquête', resume: 'Une deuxième lettre violette. On range les indices : qui, comment, pourquoi.', moments: /^(deuxieme-lettre-violette|lire-la-lettre-violette|le-tableau-d-enquete|en-route-pour-la-haut|au-tableau\.)/, vu: [{ page: /^(montagne|enquete)$/, lieu: /poste/ }], sons: ['village.poste'], essai: 'tableau=montagne', suites: [{ vers: 'deux-chemins' }] },
  { id: 'deux-chemins', chapitre: 'lahaut', titre: 'La halte : par où monter', resume: 'Après la tempête, l’enfant choisit la lettre à porter d’abord.', moments: /^(la-halte-apres-la-tempete|deux-chemins)$/, vu: [{ page: /^montagne(-halte)?$/, lieu: /rive-est/ }], sons: ['riviere.rive-est'], essai: 'tableau=montagne', suites: [{ vers: 'foret', si: 'd’abord Gisèle ou d’abord Anatole' }] },
  { id: 'foret', chapitre: 'lahaut', titre: 'La forêt des Murmures', resume: 'La cabane de Pépin, sa flûte et le poème bleu.', moments: /^(dans-les-murmures|poeme-bleu|le-tronc-creux)$/, vu: [{ page: /^montagne(-foret)?$/, lieu: /murmures/ }], sons: ['foret.murmures'], musiques: ['flute-pepin'], farces: ['murmures'], essai: 'tableau=montagne', suites: [{ vers: 'alpage', si: 'lettre de Gisèle' }, { vers: 'observatoire', si: 'lettre d’Anatole' }] },
  { id: 'alpage', chapitre: 'lahaut', titre: 'L’alpage de Gisèle', resume: 'Les brebis, Chevrette et sa pomme, le mot de Gisèle.', moments: /^(a-l-alpage|livrer\.gisele|mot-de-gisele|la-pomme-de-chevrette|par-la-crete\.alpage)$/, vu: [{ page: /^montagne(-alpage)?$/, lieu: /alpage/ }], sons: ['montagne.alpage'], farces: ['alpage'], essai: 'tableau=montagne', suites: [{ vers: 'crete', si: 'par la crête' }, { vers: 'retour', si: 'les deux lettres sont données' }] },
  { id: 'crete', chapitre: 'lahaut', titre: 'La crête : voler, glisser ou marcher', resume: 'Entre l’alpage et l’observatoire : vol plané, luge ou sentier.', vu: [{ page: /^montagne(-luge)?$/, lieu: /luge/ }], sons: ['montagne.haut-de-la-luge', 'montagne.luge'], musiques: ['musique-luge', 'musique-vol'], essai: 'tableau=montagne', suites: [{ vers: 'alpage', si: 'vers l’alpage' }, { vers: 'observatoire', si: 'vers l’observatoire' }] },
  { id: 'observatoire', chapitre: 'lahaut', titre: 'L’observatoire d’Anatole', resume: 'Réveiller le professeur, lui donner sa lettre, regarder la Lanterne.', moments: /^(par-la-crete\.observatoire|a-l-observatoire|reveiller-anatole|anatole-se-reveille|livrer\.anatole|au-telescope)$/, vu: [{ page: /^montagne(-observatoire)?$/, lieu: /observatoire/ }], sons: ['montagne.observatoire'], farces: ['observatoire'], essai: 'tableau=montagne', suites: [{ vers: 'crete', si: 'par la crête' }, { vers: 'retour', si: 'les deux lettres sont données' }] },
  { id: 'retour', chapitre: 'lahaut', titre: 'Le retour à la poste', resume: 'Les nouveaux indices, puis un bruit sous le plancher. À suivre.', moments: /^(retour-de-la-montagne|la-pomme-pas-oubliee|de-retour-a-la-poste|bruit-sous-le-plancher|mot-pour-rosalie)$/, vu: [{ page: /^montagne$/ }], sons: ['village.poste'], musiques: ['musique-soir'], essai: 'tableau=montagne' },

  // ─── À côté ───
  { id: 'courrier', chapitre: 'courrier', titre: 'Le courrier du jour', resume: '38 lettres et petits mots, 11 colis. Trois courriers par jour, dans le village.', vu: [{ page: T, voie: /^courrier/ }], sons: ['village.poste', 'port.ponton'], essai: 'courrier' },
  { id: 'train', chapitre: 'jeux', titre: 'Le petit train', resume: 'Lire les wagons et charger le bon, puis partir.', vu: [{ page: /^train$/ }, { page: /./, voie: /^train$/ }], farces: ['train'], essai: 'tableau=pont' },
  { id: 'j-poste', chapitre: 'jeux', titre: 'À la poste : objets trouvés, carte postale, pelotes', resume: 'Milo cherche les propriétaires, Barnabé fait écrire une carte.', textes: ['objets-trouves', 'carte-postale', 'pelotes', 'bateau-papier'], vu: [{ page: /./, voie: /^(jeux|bateauPapier|recroiser)/ }], essai: 'tableau=tournee&annexe=objets-trouves' },
  { id: 'j-mila', chapitre: 'jeux', titre: 'Les mots doux de Mila', resume: 'Choisir un mot doux et à qui le donner.', textes: ['mot-doux'], vu: [{ page: /./, voie: /^motdoux$/ }], essai: 'tableau=tournee&annexe=mot-doux' },
  { id: 'j-boulangerie', chapitre: 'jeux', titre: 'À la boulangerie : l’ardoise et le goûter', resume: 'Inventer un menu, servir les billets et compter les gemmes.', textes: ['ardoise', 'gouter'], vu: [{ page: /./, voie: /^(ardoise|gouter|offrir)$/ }], sons: ['village.dedans'], essai: 'tableau=tournee&annexe=boulangerie' },
  { id: 'j-theatre', chapitre: 'jeux', titre: 'Le petit théâtre d’Hector', resume: 'Choisir une histoire, écrire les mots qui manquent, lever le rideau.', textes: ['theatre'], vu: [{ page: /./, voie: /^theatre$/ }], sons: ['village.theatre'], essai: 'tableau=tournee&annexe=theatre' },
  { id: 'j-jardin', chapitre: 'jeux', titre: 'Le jardin des mots et les rêves de Lucien', resume: 'Écrire un mot pour faire pousser une plante, ou souffler un rêve.', textes: ['jardin', 'reves'], vu: [{ page: /./, voie: /^(jardin|reves)$/ }], sons: ['village.jardin'], farces: ['jardin'], essai: 'tableau=tournee&annexe=jardin' },
  { id: 'j-couleurs', chapitre: 'jeux', titre: 'Le village après la tempête', resume: 'Repeindre les façades avec Lili, écrire les enseignes, choisir un souhait.', textes: ['facades', 'souhaits'], vu: [{ page: /./, voie: /^(facades|enseigne|rosalie|souhaits|kiosque|table)$/ }], essai: 'apres-tempete' },
  { id: 'j-lahaut', chapitre: 'jeux', titre: 'Là-haut : les étoiles et les pancartes', resume: 'Relier les lettres du ciel avec Anatole, ranger les pancartes de Chevrette.', textes: ['etoiles', 'panneaux'], vu: [{ page: /./, voie: /^annMont$/ }], essai: 'tableau=montagne&annexe=etoiles' },
  { id: 'chemins', chapitre: 'partout', titre: 'Les chemins : par où aller', resume: 'Ce que la mascotte dit des chemins ouverts et fermés de chaque lieu.', textes: ['chemins-dits'] },
  { id: 'toucher', chapitre: 'partout', titre: 'Toucher un personnage', resume: 'Les présentations et les répliques drôles, au toucher.', textes: ['drole'] },
  { id: 'noms', chapitre: 'partout', titre: 'Les noms et les caractères', resume: 'Chaque personnage, son nom et sa façon de parler.' },
  { id: 'attente', chapitre: 'partout', titre: 'Entre deux tableaux et fin de journée', resume: 'Les phrases d’attente, les gemmes, le carnet de la fête, les timbres.', textes: ['attente', 'fin-journee', 'annexes', 'passages#SOUVENIR_GAGNE'], vu: [{ page: /./, voie: /^fin$/ }], musiques: ['musique-soir'] },
]
