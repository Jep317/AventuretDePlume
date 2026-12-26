import type { Capacite, Condition, Element, FaitDef, Lieu, Melange, Objet, Personnage, Recompense, Temps, VueDef } from '../noyau/types'

/**
 * Le monde du début de l'aventure : prologue (le courrier envolé) et pont du moulin.
 * Source : « Aventure de Plume — fiches du prologue et du pont » (relecture du 19/12).
 * Tranches : 1 = prologue ; 2 = pont, solutions A et B ; 3 = pont, solutions C, D et E.
 * Aucun texte n'est inventé ici : ce qui manque est marqué « à écrire ».
 */

// ─── Le temps ───────────────────────────────────────────────────────
export const TEMPS: Temps = {
  moments: ['matin', 'apres-midi', 'soir'],
  boutons: { matin: 'Dormir jusqu’à demain matin', 'apres-midi': 'Attendre l’après-midi', soir: 'Attendre le soir' },
  boutonDormir: 'Dormir jusqu’à demain matin',
  // La marée haute est à 4 heures de l'après-midi, tous les jours.
  reperes: [{ id: 'maree-haute', moment: 'apres-midi', bouton: 'Attendre jusqu’à la prochaine marée haute' }],
  jours: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'],
}

// ─── Les lieux ──────────────────────────────────────────────────────
const franchissable = { vue: 'pont.franchissable', vaut: true } as const
const radeau = { fait: 'radeau', vaut: 'au-ponton' } as const
const corde = { fait: 'galerie.corde-guide', vaut: 'posee' } as const
/** La galerie se traverse avec la corde-guide, ou par le passage du terrier une fois ouvert (mystere.ts). */
const galerieOuverte: Condition = { un: [corde, { fait: 'passage.terrier' }] }

export const LIEUX: Lieu[] = [
  { id: 'port.quai', region: 'port', tranche: 1, sorties: [{ vers: 'village.place' }, { vers: 'port.bout-du-quai' }, { vers: 'port.ponton' }] },
  { id: 'port.bout-du-quai', region: 'port', tranche: 1, sorties: [{ vers: 'port.quai' }] },
  // Le bateau (vers la plage est) part par un moment, pour proposer d'attendre la marée haute.
  { id: 'port.ponton', region: 'port', tranche: 1, sorties: [{ vers: 'port.quai' }] },
  {
    id: 'village.place',
    region: 'village',
    tranche: 1,
    sorties: [
      { vers: 'port.quai' },
      { vers: 'village.poste' },
      { vers: 'village.boulangerie' },
      { vers: 'village.rue-de-mirabou' },
      // Point ouvert des fiches : chemin du moulin fermé avant la fin du prologue (proposé, pas encore validé).
      { vers: 'riviere.rive-ouest', si: { evenement: 'prologue.fini' } },
    ],
  },
  { id: 'village.poste', region: 'village', tranche: 1, sorties: [{ vers: 'village.place' }] },
  { id: 'village.rue-de-mirabou', region: 'village', tranche: 1, sorties: [{ vers: 'village.place' }] },
  { id: 'village.boulangerie', region: 'village', tranche: 1, sorties: [{ vers: 'village.place' }] },
  {
    id: 'riviere.rive-ouest',
    region: 'riviere',
    tranche: 2,
    sorties: [
      { vers: 'village.place' },
      { vers: 'riviere.hutte' },
      // Le grenier du moulin (trois voies, 21/12) : Lola y appelle Plume à la fin de la découverte.
      { vers: 'riviere.grenier', si: { evenement: 'pont.decouvert' } },
      { vers: 'riviere.berge-aux-saules' },
      { vers: 'grottes.entree' },
      { vers: 'riviere.rive-est', si: franchissable, par: 'pont' },
    ],
  },
  // Lot RM : la passerelle des castors (en amont, près de la hutte) mène à la rive est par le chemin de berge.
  { id: 'riviere.hutte', region: 'riviere', tranche: 2, sorties: [{ vers: 'riviere.rive-ouest' }, { vers: 'riviere.rive-est', si: { fait: 'passerelle' }, par: 'passerelle' }] },
  { id: 'riviere.grenier', region: 'riviere', tranche: 2, sorties: [{ vers: 'riviere.rive-ouest' }] },
  { id: 'riviere.berge-aux-saules', region: 'riviere', tranche: 3, sorties: [{ vers: 'riviere.rive-ouest' }, { vers: 'riviere.rive-est', si: radeau, par: 'radeau' }] },
  {
    id: 'riviere.rive-est',
    region: 'riviere',
    tranche: 2,
    sorties: [
      { vers: 'riviere.rive-ouest', si: franchissable, par: 'pont' },
      // Ajout : le retour en radeau arrive à la berge d'où il est parti.
      { vers: 'riviere.berge-aux-saules', si: radeau, par: 'radeau' },
      // Lot RM : le chemin de berge vers la passerelle des castors, en amont.
      { vers: 'riviere.hutte', si: { fait: 'passerelle' }, par: 'passerelle' },
      { vers: 'foret.lisiere' },
    ],
  },
  { id: 'foret.plage-est', region: 'foret', tranche: 3, sorties: [{ vers: 'foret.lisiere' }] },
  // Lot RM (Jérémie, 21/12 21 h 56) : pour l'instant, seule Mamie Bérénice guide dans le noir ; le compagnon qui éclaire
  // viendra plus tard (la capacité « éclairer » est gardée, elle n'ouvre plus la galerie). Sans Mamie, Plume n'ose pas
  // entrer : elle reste au seuil, la cloche reste là.
  { id: 'grottes.entree', region: 'grottes', tranche: 3, sorties: [{ vers: 'riviere.rive-ouest' }, { vers: 'grottes.galerie', si: { un: [{ capacite: 'guide-dans-le-noir' }, galerieOuverte] } }] },
  { id: 'grottes.galerie', region: 'grottes', tranche: 3, sorties: [{ vers: 'grottes.entree' }, { vers: 'foret.lisiere', si: galerieOuverte }] },
  // La forêt n'est ici qu'un point d'arrivée : le début du chapitre suivant.
  { id: 'foret.lisiere', region: 'foret', tranche: 2, sorties: [{ vers: 'riviere.rive-est' }, { vers: 'foret.plage-est' }, { vers: 'grottes.galerie', si: galerieOuverte }] },
]

// ─── Les éléments qui changent ──────────────────────────────────────
/** Des cases qui portent chacune un prénom (l'identifiant est le prénom en minuscules). */
const auNom = (...prenoms: string[]) => prenoms.map((p) => ({ id: p.toLowerCase(), etiquette: p }))

/**
 * Ce qui est écrit en grand dans le village, que l'enfant lit (mots demandés par Jérémie le 21/12 à 12 h 36) :
 * l'enseigne d'un lieu, et le bras du poteau indicateur de la place qui y mène. Clé : le lieu (l'auberge n'en est pas
 * encore un : on y dort).
 */
export const ECRITEAUX: Record<string, string> = {
  'village.poste': 'POSTE',
  'village.boulangerie': 'BOULANGERIE',
  auberge: 'AUBERGE',
  'village.theatre': 'THÉÂTRE',
  'port.quai': 'PORT',
  'village.rue-de-mirabou': 'RUE DE MIRABOU',
  'village.gare': 'GARE',
  'riviere.rive-ouest': 'MOULIN',
}

export const ELEMENTS: Element[] = [
  {
    id: 'pont',
    lieu: 'riviere.rive-ouest',
    etats: [
      { id: 'repare', si: { fait: 'pont.etat', vaut: 'repare' } },
      { id: 'passerelle', si: { fait: 'passerelle' } },
      ...[5, 4, 3, 2, 1].map((n) => ({ id: `planches-${n}`, si: { fait: 'pont.planches', min: n } })),
      { id: 'emporte' },
    ],
    emplacements: '5 emplacements de planche, numérotés de la rive ouest vers l’est',
    gestes: 'glisser une planche sur un emplacement',
  },
  { id: 'pile-de-planches', lieu: 'riviere.rive-ouest', etats: [{ id: 'vide', si: { fait: 'pile', max: 0 } }, { id: 'pleine', si: { fait: 'pile', min: 5 } }, { id: 'diminue' }], gestes: 'toucher une planche pour la prendre' },
  { id: 'moulin', lieu: 'riviere.rive-ouest', etats: [{ id: 'roue-lente', si: { vue: 'moulin.roue', vaut: 'lente' } }, { id: 'roue-normale' }], gestes: 'toucher pour parler à Augustin' },
  { id: 'notice', lieu: 'riviere.rive-ouest', etats: [{ id: 'clouee' }] },
  {
    id: 'barrage',
    lieu: 'riviere.hutte',
    etats: [
      { id: 'avec-passe', si: { fait: 'barrage', vaut: 'avec-passe' } },
      { id: 'ferme', si: { fait: 'barrage', vaut: 'ferme' } },
      ...[3, 2, 1].map((n) => ({ id: `cran-${n}`, si: { fait: 'barrage.crans', min: n } })),
      { id: 'ouvert' },
    ],
    emplacements: '4 crans, un par élément bien placé d’après le plan',
    gestes: 'traîner un fagot jusqu’à l’eau',
  },
  { id: 'tas-de-fagots', lieu: 'riviere.hutte', etats: [{ id: 'six-fagots' }] },
  // Trois voies (21/12) : le chantier du barrage d'après le plan (quatre places, nommées par des mots de position).
  {
    id: 'chantier-du-barrage',
    lieu: 'riviere.hutte',
    etats: [{ id: 'fini', si: { fait: 'barrage.crans', min: 4 } }, { id: 'en-cours' }],
    emplacements: 'quatre places : en bas, dessus, entre, devant',
    gestes: 'glisser l’élément apporté par les castors à sa place',
    // Les étiquettes nomment les places ; la page du pont (lot J2) les écrit sur les plaquettes des quatre piquets :
    // les piquets sont alignés devant le barrage, sans place « en bas » ou « devant » visible d'elle-même ; l'enfant lit
    // dans le plan où va l'élément apporté, puis le mot du piquet. Choix à confirmer par Jérémie (sinon plaquettes vierges).
    ecriture: 'imprimerie',
    cases: [{ id: 'en-bas', etiquette: 'bas' }, { id: 'dessus', etiquette: 'dessus' }, { id: 'entre', etiquette: 'entre' }, { id: 'devant', etiquette: 'devant' }],
  },
  // Le tas de grosses poutres du vieux pont, sur la berge : réclamé par les deux voisins.
  {
    id: 'tas-de-poutres',
    lieu: 'riviere.rive-ouest',
    etats: [
      { id: 'au-pont', si: { fait: 'riviere.voie', vaut: 'augustin' } },
      { id: 'au-barrage', si: { fait: 'riviere.voie', vaut: 'firmin' } },
      { id: 'partagees', si: { fait: 'riviere.voie', vaut: 'partagee' } },
      { id: 'sur-la-berge' },
    ],
    gestes: 'toucher pour proposer une idée (étiquettes)',
  },
  // Le vieux plan déchiré, au grenier : le cadre porte le début des mots, chaque morceau la fin.
  {
    id: 'plan-dechire',
    lieu: 'riviere.grenier',
    etats: [{ id: 'recolle', si: { fait: 'plan.morceaux', min: 6 } }, { id: 'en-morceaux' }],
    emplacements: 'six places sur le cadre, chacune avec un début de mot',
    gestes: 'glisser un morceau contre son début de mot',
    ecriture: 'imprimerie',
    cases: ['mou', 'ri', 'pas', 'bar', 'grot', 'che'].map((id) => ({ id, etiquette: id })),
  },
  {
    id: 'chantier-du-radeau',
    lieu: 'riviere.berge-aux-saules',
    etats: [
      { id: 'a-l-eau', si: radeau },
      { id: 'attache', si: { fait: 'radeau.attache' } },
      ...[5, 4, 3, 2, 1].map((n) => ({ id: `troncs-${n}`, si: { fait: 'radeau.troncs', min: n } })),
      { id: 'vide' },
    ],
    emplacements: '5 emplacements de tronc, 2 de corde',
    gestes: 'glisser un tronc, glisser la corde, maintenir pour pousser',
  },
  {
    id: 'boites-aux-lettres',
    lieu: 'village.rue-de-mirabou',
    etats: [{ id: 'drapeau-leve', si: { evenement: 'lettre.livree', aujourdhui: true } }, { id: 'fermees' }],
    emplacements: 'une fente par boîte',
    gestes: 'toucher pour ouvrir, glisser l’enveloppe',
    // Six boîtes identiques, en lettres d'imprimerie. Les fiches ne nomment que cinq habitants de la rue.
    ecriture: 'imprimerie',
    cases: [...auNom('Mila', 'Lucien', 'Hector', 'Milo', 'Lucie'), { id: 'sixieme' }],
  },
  {
    id: 'casier-de-tri',
    lieu: 'village.poste',
    etats: [{ id: 'rempli', si: { joue: 'trier.l3' } }, { id: 'vide' }],
    emplacements: '6 cases avec un nom écrit',
    gestes: 'glisser une lettre dans une case',
    // Des noms très différents : les pièges proches (Mila et Milo, Lucie et Lucien) n'arrivent que dans la rue.
    ecriture: 'imprimerie',
    cases: auNom('Mila', 'Hector', 'Lucien', 'Rosalie', 'Augustin', 'Firmin'),
  },
  // Ajouts : le bureau (où Barnabé tend la sacoche), la fenêtre de la boulangerie (L6), le comptoir.
  // Le tiroir (sous le casier de tri) où Barnabé range sa vieille casquette (fin du prologue) ; il est plâtré, c'est Plume qui l'ouvre.
  { id: 'tiroir-du-casier', lieu: 'village.poste', etats: [{ id: 'ferme' }], gestes: 'toucher pour l’ouvrir' },
  { id: 'bureau', lieu: 'village.poste', etats: [{ id: 'range', si: { joue: 'la-sacoche' } }, { id: 'lettres-en-vrac' }] },
  { id: 'tilleul', lieu: 'village.rue-de-mirabou', etats: [{ id: 'sans-lettre', si: { joue: 'lettre-du-tilleul' } }, { id: 'lettre-coincee' }], gestes: 'toucher : Plume fait un petit vol' },
  { id: 'banc', lieu: 'village.place', etats: [{ id: 'sans-lettre', si: { joue: 'lettre-sous-le-banc' } }, { id: 'lettre-cachee' }], gestes: 'toucher pour regarder dessous, derrière, devant' },
  { id: 'fontaine', lieu: 'village.place', etats: [{ id: 'fontaine' }] },
  { id: 'auberge', lieu: 'village.place', etats: [{ id: 'auberge' }], gestes: 'le soir, toucher la porte pour aller dormir' },
  { id: 'fenetre', lieu: 'village.boulangerie', etats: [{ id: 'sans-lettre', si: { joue: 'lettre-de-la-fenetre' } }, { id: 'lettre-sur-le-rebord' }] },
  { id: 'comptoir', lieu: 'village.boulangerie', etats: [{ id: 'comptoir' }] },
  { id: 'caisses', lieu: 'port.quai', etats: [{ id: 'sans-lettre', si: { joue: 'lettre-des-caisses' } }, { id: 'lettre-entre-les-caisses' }] },
  { id: 'filet-de-peche', lieu: 'port.bout-du-quai', etats: [{ id: 'sans-lettre', si: { joue: 'lettre-du-filet' } }, { id: 'lettre-prise' }] },
  { id: 'banc-du-capitaine', lieu: 'port.bout-du-quai', etats: [{ id: 'banc' }] },
  { id: 'panneau-des-marees', lieu: 'port.ponton', etats: [{ id: 'panneau' }] },
  { id: 'horloge-du-ponton', lieu: 'port.ponton', etats: [{ id: 'horloge' }] },
  { id: 'bateau-des-loutres', lieu: 'port.ponton', etats: [{ id: 'navette', si: { fait: 'bateau.navette' } }, { id: 'amarre' }], gestes: 'toucher l’amarre pour la larguer' },
  { id: 'petite-crique', lieu: 'foret.plage-est', etats: [{ id: 'bateau-echoue', si: { fait: 'tempete.bilan.port', vaut: 'abime' } }, { id: 'bateau-arrive', si: { fait: 'bateau.navette' } }, { id: 'vide' }] },
  { id: 'cloche-des-grottes', lieu: 'grottes.entree', etats: [{ id: 'immobile' }], gestes: 'toucher la corde (ou la tirer vers le bas), autant de fois que l’inscription le dit' },
  { id: 'carrefour', lieu: 'grottes.galerie', etats: [{ id: 'deux-plaques' }] },
  { id: 'porte-en-bois', lieu: 'grottes.galerie', etats: [{ id: 'fermee' }] },
  // ─── La halte de la rive est (lot RM) : étiquettes PROPOSÉES, à relire en jeu ───
  // Le terminus des promeneurs : le panneau du butoir (Jérémie, 21/12 21 h 54).
  {
    id: 'butoir',
    lieu: 'riviere.rive-est',
    etats: [{ id: 'train-arrive', si: { vue: 'train.roule', vaut: true } }, { id: 'vide' }],
    ecriture: 'imprimerie',
    cases: [{ id: 'panneau', etiquette: 'Fin de la ligne. La suite, à pied !' }],
  },
  { id: 'longue-vue', lieu: 'riviere.rive-est', etats: [{ id: 'longue-vue' }], gestes: 'toucher pour regarder au loin' },
  // Le poteau à quatre bras : seulement des mots, aucun dessin (la page les écrit sur les bras).
  {
    id: 'poteau',
    lieu: 'riviere.rive-est',
    etats: [{ id: 'quatre-bras' }],
    gestes: 'toucher le bras qui mène chez le destinataire de la lettre tenue',
    ecriture: 'imprimerie',
    cases: [{ id: 'foret', etiquette: 'forêt' }, { id: 'alpage', etiquette: 'alpage' }, { id: 'montagne', etiquette: 'montagne' }, { id: 'observatoire', etiquette: 'observatoire' }],
  },
  // La station du professeur : le baromètre à mots ; l'aiguille montre « tempête » le soir (avant : « variable »).
  {
    id: 'station',
    lieu: 'riviere.rive-est',
    etats: [{ id: 'tempete', si: { tous: [{ moment: ['soir'] }, { evenement: 'halte.atteinte' }] } }, { id: 'variable' }],
    gestes: 'toucher le mot que montre l’aiguille',
    ecriture: 'imprimerie',
    cases: [{ id: 'beau', etiquette: 'beau' }, { id: 'variable', etiquette: 'variable' }, { id: 'pluie', etiquette: 'pluie' }, { id: 'tempete', etiquette: 'tempête' }],
  },
  // Le nid sur le toit de l'abri (déjà une farce) : le soir de la tempête, l'hirondelle va chercher Margot (22/12).
  { id: 'hirondelle', lieu: 'riviere.rive-est', etats: [{ id: 'au-nid' }], gestes: 'toucher pour l’envoyer chercher Margot' },
  { id: 'panneau-d-affichage', lieu: 'village.place', etats: [{ id: 'gazette', si: { fait: 'prologue', vaut: 'fini', depuisNuits: 1 } }, { id: 'vide' }], gestes: 'toucher pour lire la gazette' },
]

// ─── Les personnages ────────────────────────────────────────────────
const partout = (lieu: string) => ({ matin: lieu, 'apres-midi': lieu, soir: lieu })
export const PERSONNAGES: Personnage[] = [
  { id: 'barnabe', nom: 'Barnabé', espece: 'blaireau', ou: partout('village.poste'), veut: 'que son courrier soit livré ; ne pas paraître vieux', parle: 'bougon, phrases courtes, « Hmpf. » puis un compliment caché' },
  { id: 'rosalie', nom: 'Rosalie', espece: 'ourse', ou: { matin: 'village.boulangerie', 'apres-midi': 'village.boulangerie', soir: 'village.place' }, veut: 'retrouver la recette de sa grand-mère', parle: 'chaleureuse, parle de nourriture' },
  // La femme de Barnabé (Jérémie, 23/12) : elle n'a jamais appris à lire. AUCUNE réplique ne doit la faire lire ou écrire.
  { id: 'suzette', nom: 'Suzette', espece: 'blaireau', ou: partout('village.place'), veut: 'que chacun mange et dorme bien chez elle ; que Barnabé guérisse', parle: 'vive, tendre, taquine Barnabé' },
  { id: 'margot', nom: 'Margot', espece: 'mouette', ou: { matin: 'port.quai', 'apres-midi': 'village.place', soir: null }, veut: 'savoir ce qui se passe', parle: 'rapide, exclamations, répète les nouvelles' },
  { id: 'augustin', nom: 'Augustin', espece: 'mulot', ou: partout('riviere.rive-ouest'), veut: 'réparer son pont ; que la roue tourne', parle: 'inquiet, précis, parle de ses cinq enfants' },
  // Lola, une des cinq enfants d'Augustin (lot PA) : elle appelle Plume au grenier.
  { id: 'lola', nom: 'Lola', espece: 'mulot', ou: { matin: 'riviere.rive-ouest', 'apres-midi': 'riviere.rive-ouest', soir: 'riviere.rive-ouest' }, veut: 'grimper partout, montrer ce qu’elle trouve', parle: 'vive, enthousiaste' },
  { id: 'lili', nom: 'Lili', espece: 'mulot', ou: { matin: 'riviere.rive-ouest', 'apres-midi': 'riviere.rive-ouest', soir: 'riviere.rive-ouest' }, veut: 'que tout le monde s’entende', parle: 'timide, parle peu, mais juste' },
  { id: 'firmin', nom: 'Firmin', espece: 'castor', ou: partout('riviere.hutte'), veut: 'fermer son barrage avant l’hiver', parle: 'enthousiaste, adore les plans' },
  // La « cabane » du soir n'est pas un lieu des fiches.
  { id: 'noisette', nom: 'Noisette', espece: 'écureuil', ou: { matin: 'riviere.berge-aux-saules', 'apres-midi': 'riviere.berge-aux-saules', soir: null }, veut: 'construire des choses qui flottent ou qui volent', parle: 'parlent à deux, se coupent la parole' },
  { id: 'moka', nom: 'Moka', espece: 'écureuil', ou: { matin: 'riviere.berge-aux-saules', 'apres-midi': 'riviere.berge-aux-saules', soir: null }, veut: 'construire des choses qui flottent ou qui volent', parle: 'parlent à deux, se coupent la parole' },
  { id: 'ondine', nom: 'Ondine', espece: 'loutre', ou: { matin: 'port.ponton', 'apres-midi': 'port.ponton', soir: 'port.quai' }, veut: 'naviguer loin', parle: 'rêveuse' },
  { id: 'perle', nom: 'Perle', espece: 'loutre', ou: { matin: 'port.ponton', 'apres-midi': 'port.ponton', soir: 'port.quai' }, veut: 'garder le bateau du port', parle: 'prudente' },
  { id: 'capitaine', nom: 'Capitaine Écaille', espece: 'tortue', ou: partout('port.bout-du-quai'), veut: 'des nouvelles d’un vieil ami', parle: 'lent, histoires de mer' },
  { id: 'mamie-berenice', nom: 'Mamie Bérénice', espece: 'taupe', veut: 'trouver qui rallumera la Lanterne, sans se dévoiler', parle: 'douce, mystérieuse, parle des sons' },
  { id: 'lucie', nom: 'Lucie', espece: 'loir', ou: partout('village.rue-de-mirabou'), veut: 'recevoir son courrier' },
  { id: 'lucien', nom: 'Lucien', espece: 'loir', ou: partout('village.rue-de-mirabou'), veut: 'recevoir son courrier' },
  { id: 'mila', nom: 'Mila', espece: 'souris', ou: partout('village.rue-de-mirabou'), veut: 'recevoir son courrier' },
  { id: 'milo', nom: 'Milo', espece: 'souris', ou: partout('village.rue-de-mirabou'), veut: 'recevoir son courrier' },
  { id: 'hector', nom: 'Hector', espece: 'héron', ou: partout('village.rue-de-mirabou'), veut: 'recevoir son courrier' },
  { id: 'plume', nom: 'Plume', espece: 'chouette' },
]

// ─── Les objets ─────────────────────────────────────────────────────
/** Les huit lettres du prologue : identifiant de l'objet → destinataire. */
export const LETTRES: Record<string, string> = {
  'lettre.l1': 'mila',
  'lettre.l2': 'lucien',
  'lettre.l3': 'hector',
  'lettre.l4': 'milo',
  'lettre.l5': 'lucie',
  'lettre-recette': 'rosalie',
  'lettre.l7': 'barnabe',
  'lettre.l8': 'capitaine',
}

export const OBJETS: Objet[] = [
  { id: 'sacoche', nom: 'la sacoche', encombrant: false, usage: 'contient les lettres et les petits objets' },
  { id: 'carnet-de-la-fete', nom: 'le carnet de la fête', encombrant: false, usage: 'quatre cases : une lumière, un gâteau, de la musique, des invités' },
  ...Object.keys(LETTRES).map((id) => ({ id, nom: id === 'lettre-recette' ? 'la lettre-recette' : `la lettre ${id.slice(-2).toUpperCase()}`, encombrant: false, usage: 'à livrer' })),
  { id: 'planche', nom: 'une planche', encombrant: true, usage: 'cinq planches identiques, chacune avec un prénom à la craie en lettres attachées' },
  { id: 'corde', nom: 'la corde', encombrant: false, usage: 'attacher le radeau ; devient ensuite un outil du vestiaire' },
  { id: 'vieux-plan-du-moulin', nom: 'le vieux plan du moulin', encombrant: false, usage: 'apprend « passe à eau » ; montre d’anciens passages sous le moulin' },
  // Trois voies (21/12) : les morceaux du plan déchiré (la fin d'un mot sur chacun) et les éléments du barrage.
  ...['lin', 'viere', 'se', 'rage', 'tes', 'min'].map((fin) => ({ id: `morceau.${fin}`, nom: `un morceau du plan (« ${fin} »)`, encombrant: false, usage: 'à recoller au grenier' })),
  ...['poutre', 'fagots', 'boue', 'pierres'].map((x) => ({ id: `barrage.${x}`, nom: `l’élément du barrage : ${x}`, encombrant: false, usage: 'apporté par les castors, placé d’après le plan' })),
  // Les deux lettres de la rive est (lot RM) : données par Barnabé à la fin du prologue ; textes dans montagne.ts.
  { id: 'lettre.gisele', nom: 'la lettre pour Gisèle', encombrant: false, usage: 'à porter à l’alpage (plus tard)' },
  { id: 'lettre.anatole', nom: 'la lettre pour le professeur Anatole', encombrant: false, usage: 'à porter à l’observatoire (plus tard)' },
  { id: 'pomme', nom: 'la pomme de Lucie', encombrant: false, usage: 'servira à attirer Chevrette, plus tard' },
  { id: 'casquette-de-facteur', nom: 'la casquette de facteur', encombrant: false, usage: 'décorative (à dessiner pour le vestiaire)' },
]

// ─── Les capacités ──────────────────────────────────────────────────
export const CAPACITES: Capacite[] = [
  { id: 'porter-lourd', libelle: 'porter lourd', donnePar: [{ compagnon: 'dino' }, { porte: 'bag', achat: true }] },
  { id: 'guide-dans-le-noir', libelle: 'être guidée dans le noir', donnePar: [{ avec: 'mamie-berenice' }] },
  // La lampe frontale de Plume (owlheadlamp) n'est pas citée dans les fiches : à trancher.
  { id: 'eclairer', libelle: 'éclairer', donnePar: [{ compagnon: 'dragon' }, { porte: 'foxHeadlamp', achat: true }] },
  { id: 'petit-vol', libelle: 'petit vol', donnePar: [{ toujours: true }] },
]

// ─── Les faits et les vues ──────────────────────────────────────────
const nomme = (id: string, libelle: string): FaitDef => ({ id, valeurs: 'oui-non', depart: false, definitif: [true], libelle })

export const FAITS: FaitDef[] = [
  { id: 'prologue', valeurs: ['en-cours', 'fini'], depart: 'en-cours', definitif: ['fini'] },
  { id: 'pont.etat', valeurs: ['emporte', 'repare'], depart: 'emporte', definitif: ['repare'] },
  { id: 'pont.planches', valeurs: 'nombre', depart: 0 },
  { id: 'pile', valeurs: 'nombre', depart: 5 },
  { id: 'pont.solidite', valeurs: ['aucune', 'legere', 'forte'], depart: 'aucune', definitif: ['legere', 'forte'], pourLaFete: true },
  // Ajustement du format : la passerelle est un fait à part, pour qu'un pont réparé ne redevienne pas passerelle.
  { id: 'passerelle', valeurs: 'oui-non', depart: false, definitif: [true] },
  { id: 'barrage', valeurs: ['ouvert', 'ferme', 'avec-passe'], depart: 'ouvert' },
  { id: 'barrage.crans', valeurs: 'nombre', depart: 0 },
  // Trois voies (21/12) : le tas de poutres va à une seule voie, pour toujours (aucune tant qu'on n'a pas choisi).
  { id: 'riviere.voie', valeurs: ['aucune', 'augustin', 'firmin', 'partagee'], depart: 'aucune', definitif: ['augustin', 'firmin', 'partagee'], pourLaFete: true },
  { id: 'barrage.fagots', valeurs: 'nombre', depart: 0 },
  { id: 'plan.morceaux', valeurs: 'nombre', depart: 0 },
  { id: 'galerie.corde-guide', valeurs: ['absente', 'posee'], depart: 'absente', definitif: ['posee'] },
  { id: 'radeau', valeurs: ['aucun', 'au-ponton'], depart: 'aucun', definitif: ['au-ponton'] },
  { id: 'radeau.troncs', valeurs: 'nombre', depart: 0 },
  { id: 'radeau.attache', valeurs: 'oui-non', depart: false, definitif: [true] },
  { id: 'bateau.navette', valeurs: 'oui-non', depart: false, definitif: [true] },
  { id: 'bateau.conductrice', valeurs: ['aucune', 'ondine', 'perle'], depart: 'aucune', pourLaFete: true },
  // Faits nommés : un personnage peut les dire.
  nomme('rosalie.a-retrouve-sa-recette', 'Rosalie a retrouvé sa recette'),
  nomme('capitaine.a-des-nouvelles', 'le capitaine a eu des nouvelles de son ami'),
  nomme('plume.a-repare-le-pont', 'Plume a réparé le pont avec Augustin'),
  nomme('plume.a-aide-firmin', 'Plume a aidé Firmin pour ses fagots'),
  nomme('voisins.reconcilies', 'Augustin et Firmin sont réconciliés'),
  nomme('plume.a-construit-le-radeau', 'Plume a construit le radeau avec les écureuils'),
  nomme('mamie.a-guide-plume', 'Mamie Bérénice a guidé Plume'),
  nomme('perle.a-vu-ondine-naviguer', 'Perle a vu qu’Ondine sait naviguer'),
  nomme('perle.a-conduit-plume', 'Perle a conduit Plume'),
  nomme('plume.a-prevenu-margot', 'Plume a prévenu Margot de la tempête'),
]

export const VUES: VueDef[] = [
  { id: 'pont.franchissable', valeurs: 'oui-non', regles: [{ si: { un: [{ fait: 'pont.etat', vaut: 'repare' }, { fait: 'passerelle' }] }, vaut: true }], defaut: false },
  // Le petit train : seulement sur le pont solide d'Augustin (voie A).
  { id: 'train.roule', valeurs: 'oui-non', regles: [{ si: { tous: [{ fait: 'riviere.voie', vaut: 'augustin' }, { fait: 'pont.etat', vaut: 'repare' }] }, vaut: true }], defaut: false },
  { id: 'moulin.roue', valeurs: ['normale', 'lente'], regles: [{ si: { fait: 'barrage', vaut: 'ferme', depuisNuits: 1 }, vaut: 'lente' }], defaut: 'normale' },
  { id: 'village.farine', valeurs: ['normale', 'rare'], regles: [{ si: { vue: 'moulin.roue', vaut: 'lente' }, vaut: 'rare' }], defaut: 'normale' },
  // Libre dès que la roue a été lente une fois, et le reste (Augustin la garde pour l'horloge).
  { id: 'roue-de-rechange', valeurs: ['prise', 'libre'], regles: [{ si: { aDure: 'barrage', vaut: 'ferme', nuits: 1 }, vaut: 'libre' }], defaut: 'prise' },
  { id: 'rive-est.accessible', valeurs: 'oui-non', regles: [{ si: { un: [{ vue: 'pont.franchissable', vaut: true }, radeau, corde, { fait: 'bateau.navette' }] }, vaut: true }], defaut: false },
  { id: 'riviere.resolue', valeurs: 'oui-non', regles: [{ si: { evenement: 'riviere.traversee' }, vaut: true }], defaut: false },
]

// ─── Récompenses et mélanges ────────────────────────────────────────
export const RECOMPENSES: Recompense[] = [
  { id: 'merci.l1', gemmes: 4, uneFois: true },
  { id: 'merci.l2', gemmes: 4, uneFois: true },
  { id: 'merci.l3', gemmes: 4, uneFois: true },
  { id: 'fin-du-prologue', gemmes: 20, coffres: 1, objets: ['casquette-de-facteur'], uneFois: true },
  { id: 'pont-repare', gemmes: 20, coffres: 1, uneFois: true },
  { id: 'radeau-construit', coffres: 1, uneFois: true },
  // Le vieux plan recollé au grenier, avant ou après une voie (choix de Jérémie, 22/12).
  { id: 'plan-recolle', gemmes: 10, coffres: 1, uneFois: true },
]

export const MELANGES: Melange[] = [
  { id: 'tas-de-fagots', elements: ['saule-1', 'saule-2', 'saule-3', 'sureau-1', 'sureau-2', 'bouleau-1'] },
]

export const CONNAISSANCES = [
  'indice.encre-violette',
  'indice.grosses-lettres',
  'indice.odeur-de-mure',
  'indice.tache-violette',
  'passe-a-eau',
  'indice.passages-sous-le-moulin',
  'dispute.augustin-firmin',
  'indices-de-margot.lus',
  'tournee.finie',
  'piste.bateau',
  'piste.radeau',
  // Lot RM : la rive est.
  'lanterne.fendue',
  'piste.fanal-de-l-ile',
  'chemin.alpage',
  'chemin.observatoire',
]
