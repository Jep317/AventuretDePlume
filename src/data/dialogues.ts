/**
 * Toutes les paroles de Plume (et des autres compagnons) sont ici, pour pouvoir
 * les modifier facilement.
 *
 * - `DIALOGUES` : répliques communes à tous les compagnons, avec plusieurs
 *   variantes. L'une est choisie au hasard, sans redire les dernières utilisées.
 * - `PERSONAS` : répliques propres à un compagnon (son caractère, ses petites
 *   blagues). Elles s'ajoutent aux répliques communes du même identifiant.
 *
 * Marqueurs remplacés à l'exécution :
 * - {x} : variable passée par l'écran ({item}, {g}, {n}…) ;
 * - {name}, {kind} : prénom et espèce du compagnon choisi ;
 * - {e}, {tout}, {beau}, {le} : accord au genre du compagnon
 *   (« content{e} », « {tout} {beau} », « {le} plus {beau} ») ;
 * - {@autreId} : une variante d'une autre réplique (ex. un compliment).
 *
 * Les répliques communes ne parlent jamais d'une espèce (pas de « chouette »,
 * « plumes », « hibou ») : ce qui est propre à un animal va dans `PERSONAS`.
 * Humour : gentil, jamais moqueur envers l'enfant (élève de CE1).
 */
export const DIALOGUES = {
  // Accueil
  splash: [
    'Coucou ! Je suis {name}. Touche le gros bouton pour commencer !',
    'Bonjour ! C’est moi, {name} ! Touche le gros bouton, on y va !',
    'Te voilà ! Je t’attendais. Touche le gros bouton pour jouer !',
    'Coucou ! Prêt pour une aventure ? Touche le gros bouton !',
  ],
  mapWelcome: [
    'Coucou ! Choisis une étape sur la carte.',
    'Te revoilà ! Où est-ce qu’on va aujourd’hui ?',
    'Youpi, c’est toi ! Choisis une étape sur la carte.',
    'Ah, te voilà ! J’avais hâte de jouer avec toi. Où va-t-on ?',
    'Bonjour, champion ! Quelle étape on visite aujourd’hui ?',
    'Hop, on reprend l’aventure ! Touche une étape sur la carte.',
  ],
  mapFirstTime: ['Coucou ! Je suis {name}, {kind}. On part à l’aventure ensemble ? Touche la dictée numéro {n} pour commencer.'],

  mapFly: ['En route pour {island} !', 'Je m’envole vers {island} !', 'Direction {island} !'],

  // Écran d'une dictée
  levelIntroList: [
    '{place} Voici des mots en plus, à côté de la dictée numéro {n}. On s’entraîne avec ces mots ?',
    '{place} Des mots bonus, près de la dictée numéro {n} ! On s’entraîne ?',
  ],
  levelIntro: [
    '{place} Dictée numéro {n} : {title}. On s’entraîne avec les mots ?',
    '{place} C’est la dictée numéro {n} : {title}. On commence par s’entraîner ?',
    '{place} Dictée numéro {n} : {title}. Prêt à apprendre ces mots ?',
    '{place} Voici la dictée numéro {n} : {title}. On y va ?',
  ],
  levelChallengeReady: [
    'Tu es prêt pour le défi ! Touche le trophée. Tu peux aussi t’entraîner encore.',
    'Le défi t’attend ! Touche le trophée quand tu veux. Ou entraîne-toi encore un peu.',
    'Le trophée brille : le défi est ouvert ! Tu peux aussi t’entraîner encore.',
  ],
  levelChallengeLocked: [
    'Pour ouvrir le défi, remplis la jauge en t’entraînant.',
    'Le défi est encore fermé. Entraîne-toi pour remplir la jauge, et il s’ouvrira !',
    'D’abord l’entraînement ! Quand la jauge est pleine, le défi s’ouvre.',
  ],

  // Premier pas : montrer, lire, puis compléter les trous
  firstStepsIntro: [
    'Premier pas ! Je te montre tous les mots et je les lis. Ensuite, tu complètes des trous.',
    'On fait connaissance avec les mots ! Je te les montre et je les lis. Après, tu complètes des trous.',
  ],
  firstStepsLook: [
    'Regarde bien ce mot.',
    'Voici le mot suivant. Regarde bien.',
    'Un nouveau mot ! Ouvre grand les yeux.',
    'Et maintenant, ce mot-là.',
    'Regarde bien comment il s’écrit.',
  ],
  firstStepsYourTurn: [
    'À toi ! Écoute le mot et complète le trou.',
    'À ton tour ! Écoute bien et remplis le trou.',
    'C’est à toi de jouer ! Complète le trou.',
  ],
  firstStepsGapOk: ['Oui !', 'Bravo !', 'C’est ça !', 'Super !', 'Exactement !', 'Bien vu !', 'Parfait !'],
  firstStepsWrong: [
    'Presque ! Regarde, ça s’écrit comme ça : {letters}. Recopie-le.',
    'Pas tout à fait. Regarde bien : {letters}. À toi de le recopier.',
    'Oups ! C’est comme ça : {letters}. Recopie-le.',
  ],
  firstStepsEnd: [
    'Tu as vu tous les mots ! On passe à l’entraînement ?',
    'Tous les mots sont vus ! On va s’entraîner ?',
    'Bravo, premier pas terminé ! On continue avec l’entraînement ?',
  ],

  // Entraînement
  trainingIntro: [
    'On apprend les mots ! Écoute bien, puis écris le mot avec les lettres. Pour le réécouter, touche le haut-parleur.',
    'C’est parti pour l’entraînement ! Écoute le mot, puis écris-le avec les lettres. Le haut-parleur te le redit.',
  ],
  nextWord: [
    'Écoute bien !',
    'Voici un nouveau mot.',
    'On continue ! Écoute bien.',
    'Mot suivant ! Ouvre grand les oreilles.',
    'Allez, un autre mot !',
    'Et maintenant, écoute celui-là.',
    'Attention, voici le mot !',
  ],
  emptyAnswer: [
    'Touche les lettres pour écrire le mot.',
    'Les cases sont vides ! Touche les lettres pour écrire.',
    'Écris le mot avec les lettres du clavier.',
  ],
  success: [
    'Bravo ! Tu as trouvé !',
    'Super ! C’est juste !',
    'Génial ! Bien écrit !',
    'Oui ! Bravo !',
    'Impeccable !',
    'Trop fort ! C’est parfait !',
    'Waouh, pas une seule faute !',
    'Exactement ! Bien joué !',
  ],
  successAfterHelp: [
    'Bravo ! Tu as réussi !',
    'C’est juste ! Tu as bien persévéré.',
    'Et voilà ! Tu n’as rien lâché, bravo !',
    'Tu l’as eu ! Bien joué.',
    'Juste ! Petit à petit, tu y es arrivé.',
  ],
  successRevealed: [
    'Voilà le mot ! On le retrouvera plus tard pour s’entraîner.',
    'Voilà comment il s’écrit. Pas de souci, on le reverra bientôt !',
    'C’était un mot difficile. On le retravaillera plus tard !',
  ],
  error1: [
    'Presque ! Tu peux essayer encore.',
    'Pas tout à fait. Essaie encore !',
    'Oups ! Encore un petit essai ?',
    'Tu y es presque. Réessaie !',
    'Hmm, pas encore. Allez, encore une fois !',
  ],
  errorAt: [
    'Le début est juste ! Regarde la case orange : c’est là qu’il faut changer.',
    'Bien commencé ! Le souci est dans la case orange.',
    'Le début est bon. Regarde la case orange, c’est là qu’il faut changer.',
  ],
  errorFirst: [
    'Regarde la case orange : la première lettre n’est pas la bonne.',
    'C’est la première lettre qui ne va pas. Regarde la case orange.',
  ],
  errorMissing: [
    'Le début est juste ! Il manque des lettres à la fin.',
    'Tout ce que tu as écrit est juste ! Mais il manque la fin du mot.',
    'Bien ! Encore quelques lettres à la fin, et c’est fini.',
  ],
  errorExtra: [
    'Tout est juste, mais il y a trop de lettres à la fin.',
    'C’est presque ça ! Il y a des lettres en trop à la fin.',
    'Le mot est bon, mais il est un peu trop long. Enlève des lettres à la fin.',
  ],
  hintIntro: ['Je t’aide un peu.', 'Un petit indice ?', 'Écoute mon indice.', 'Je te donne un coup de pouce.'],
  slowListen: ['Écoute bien chaque son.', 'Je le redis doucement.', 'Écoute, je le dis lentement.'],
  plural: ['Attention : ce mot est au pluriel.'],
  reveal: [
    'Je te montre une lettre. À toi de continuer !',
    'Voici une lettre pour t’aider. Continue !',
    'Je t’ai mis une lettre. La suite, c’est toi !',
  ],
  revealAll: [
    'Regarde bien comment on l’écrit, puis touche Valider.',
    'Voilà le mot en entier. Regarde-le bien, puis touche Valider.',
  ],
  gaugeFull: [
    'Super ! On est prêts pour le défi !',
    'La jauge est pleine ! Le défi est ouvert !',
    'Jauge remplie ! Tu peux tenter le défi !',
  ],
  roundDone: [
    'Tu as écrit tous les mots ! On continue pour remplir la jauge ?',
    'Tous les mots sont passés ! On continue un peu pour remplir la jauge ?',
  ],

  // Grande dictée (étoile bleue)
  levelDictationReady: [
    'Tu as fini le défi ! Tu peux essayer la grande dictée pour gagner l’étoile bleue.',
    'Le défi est fait ! Et si on tentait la grande dictée ? Il y a une étoile bleue à gagner.',
    'La grande dictée est ouverte ! L’étoile bleue t’attend.',
  ],
  levelDictationLocked: [
    'La grande dictée s’ouvre après le défi. Touche d’abord le trophée !',
    'D’abord le défi, ensuite la grande dictée ! Touche le trophée.',
  ],
  dictationIntro: [
    'C’est la grande dictée ! J’écris une partie, et toi, tu écris les morceaux gris. Écoute bien la phrase.',
    'Grande dictée ! J’écris un bout, et toi, tu écris les morceaux gris. Écoute bien.',
  ],
  dictationListen: ['Écoute la phrase.', 'Nouvelle phrase. Écoute bien.', 'Voici la phrase suivante.', 'Écoute bien cette phrase.'],
  dictationStart: ['Commence par écrire : {part}'],
  dictationContinue: ['Continue avec : {part}'],
  dictationWrite: ['Écris : {part}'],
  dictationRetryWord: [
    'Un mot n’est pas juste. Je l’ai effacé : réécris-le dans la case orange.',
    'Réécris le mot de la case orange.',
    'Oups, un mot à corriger ! Réécris-le dans la case orange.',
  ],
  dictationRetryExtra: [
    'Il y a un mot en trop à la fin, dans la case orange. Efface-le.',
    'Un mot de trop s’est glissé à la fin, dans la case orange. Efface-le.',
  ],
  dictationShowWord: ['Ce mot-là, je te montre comment il s’écrit.', 'Regarde comment s’écrit ce mot.'],
  dictationMiss: [
    'Ce n’est pas grave ! Voici comment on l’écrit.',
    'Pas de souci ! Regarde comment on l’écrit.',
    'Celui-là était difficile. Voici comment on l’écrit.',
  ],
  dictationSuccess: ['Bravo !', 'Juste !', 'Bien écrit !', 'Parfait !', 'Oui !', 'Super !'],
  dictationBlue: [
    'Incroyable ! Toute la dictée est juste. Tu gagnes l’étoile bleue !',
    'Pas une seule faute dans toute la dictée ! L’étoile bleue est à toi !',
  ],
  dictationBlueAgain: [
    'Encore toute la dictée juste ! Bravo, champion de l’écriture !',
    'Encore zéro faute ! Tu es un vrai champion de la dictée !',
  ],
  dictationEnd: [
    'Tu as fini la grande dictée ! Pour l’étoile bleue, il faut tout juste. Tu y es presque, tu pourras réessayer.',
    'Grande dictée terminée ! L’étoile bleue, c’est quand tout est juste. Tu pourras réessayer, tu y es presque !',
  ],

  // Défi
  challengeIntro: [
    'C’est le défi ! Je dis les mots, et tu les écris tout seul. Tu peux réécouter le mot autant que tu veux.',
    'Place au défi ! Je dis les mots, tu les écris tout seul. Le haut-parleur te les redit autant que tu veux.',
  ],
  challengeRetry: [
    'Pas tout à fait. Tu as encore un essai.',
    'Presque ! Il te reste un essai.',
    'Oups ! Encore une chance, réessaie.',
  ],
  challengeMiss: [
    'Ce n’est pas grave ! Voici comment on l’écrit.',
    'Pas de souci ! Regarde comment on l’écrit.',
    'Celui-là était difficile. Le voici.',
  ],
  challengeSuccess: ['Bravo !', 'Juste !', 'Bien joué !', 'Parfait !', 'Exactement !', 'Trop fort !'],
  result0: [
    'Défi terminé ! Ces mots sont difficiles. On s’entraîne encore un peu et on réessaie ?',
    'Défi fini ! Ces mots sont coriaces. Un peu d’entraînement, et on réessaie ?',
  ],
  result1: [
    'Défi terminé ! Tu gagnes une étoile. On peut réessayer pour en gagner plus.',
    'Une étoile ! Bien joué. Tu pourras réessayer pour en gagner plus.',
  ],
  result2: ['Très bien ! Tu gagnes deux étoiles !', 'Deux étoiles ! Tu y es presque, bravo !', 'Super défi ! Deux étoiles pour toi !'],
  result3: [
    'Incroyable ! Tous les mots sans faute ! Trois étoiles !',
    'Trois étoiles ! Pas une seule faute, quel champion !',
    'Parfait ! Trois étoiles ! Je suis {tout} content{e} pour toi !',
  ],
  newChest: ['Oh ! Un coffre ! Touche-le pour l’ouvrir.', 'Regarde, un coffre ! Qu’est-ce qu’il y a dedans ? Touche-le !'],
  newChestsWon: ['Oh ! Tu as {n} coffres à ouvrir !', 'Waouh ! {n} coffres à ouvrir !'],
  newChests: ['Oh ! {n} coffres ! Touche-les un par un pour les ouvrir.', '{n} coffres ! Ouvre-les un par un.'],

  // Récompenses
  chestGems: ['Tu gagnes {g} gemmes !', '{g} gemmes pour toi !', 'Des gemmes ! {g} de plus !'],
  chestItem: [
    'Tu as trouvé : {item} ! Regarde, je l’ai déjà mis !',
    'Oh ! {item} ! Hop, je l’ai mis tout de suite !',
  ],
  chestItemChoice: [
    'Tu as trouvé : {item} ! Tu veux que je {pronoun} mette tout de suite ? Touche le bouton vert pour {pronoun} mettre, ou « plus tard » pour {pronoun} garder dans le vestiaire.',
  ],
  chestItemWorn: ['Et voilà, je {pronoun} porte !', 'Hop, c’est mis !', 'Tadam ! Je {pronoun} porte !'],
  chestItemLater: [
    'D’accord, je {pronoun} range dans le vestiaire. Tu pourras {pronoun} mettre quand tu veux.',
    'Pas de souci, je {pronoun} garde au vestiaire pour plus tard.',
  ],
  chestOneLeft: ['Il te reste encore un coffre ! Touche-le pour l’ouvrir.', 'Encore un coffre ! Ouvre-le vite.'],
  chestManyLeft: ['Il te reste encore {n} coffres à ouvrir !', 'Encore {n} coffres !'],
  chestAllOpen: ['Tu as ouvert tous les coffres !', 'Tous les coffres sont ouverts !'],
  badge: ['Nouveau badge : {badge} !', 'Un badge pour toi : {badge} !'],

  // Vestiaire
  collectionIntro: [
    'Voici mon vestiaire ! Choisis une famille en haut, puis touche un objet pour me l’essayer.',
    'Bienvenue dans mon vestiaire ! Choisis une famille en haut, puis touche un objet pour me l’essayer.',
    'Le vestiaire ! Choisis une famille en haut, et habille-moi comme tu veux.',
  ],
  slotPick: ['{slot} !'],
  /** Compliment que le compagnon se fait avant de demander s'il peut acheter (voir confirmBuy). */
  buyCompliment: [
    'Regarde comme je suis élégant{e} avec ça !',
    'Hi hi ! Ça me va à merveille, non ?',
    'Oh là là, quelle classe ! On dirait une star !',
    'Je me trouve trop {beau} comme ça !',
    'Waouh ! Je ne me reconnais plus !',
    'C’est exactement mon style !',
  ],
  confirmBuy: ['{@buyCompliment} Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.'],
  cancelBuy: ['D’accord, on garde tes gemmes !', 'Pas de souci, tes gemmes restent au chaud.', 'D’accord ! Une autre fois, peut-être.'],
  buyItem: ['Merci ! J’adore : {item} !', 'Youpi ! {item}, rien que pour moi ! Merci !', 'Merci beaucoup ! C’est mon nouveau trésor !'],
  notEnoughGems: [
    'Il faut encore quelques gemmes. Continue à jouer pour en gagner !',
    'Pas encore assez de gemmes. Encore quelques mots, et on y est !',
    'Il manque des gemmes. Une petite dictée, et ça viendra !',
  ],
  wearItem: ['{item} ! Ça me va bien ?', '{item} ! Je suis {tout} {beau} !', '{item} ! J’adore !', '{item} ! Alors, comment tu me trouves ?', '{item} ! Trop chic !'],
  wearItemColors: ['{item} ! Touche les ronds en bas pour changer la couleur.', '{item} ! Les ronds en bas changent la couleur.'],
  colorLocked: ['Cette couleur coûte {g} gemmes. Tu peux aussi la trouver dans un coffre !'],
  /** Couleur pas encore à soi, déjà expliquée pendant cette visite : très court. */
  colorLockedAgain: ['Pas encore celle-là !', 'Celle-là, pas encore.', 'Encore cachée, celle-ci !', 'Pas encore à nous !', 'Une autre fois, celle-là !'],
  removeItem: ['D’accord, je l’enlève.', 'Hop, enlevé !', 'Je l’enlève. On essaie autre chose ?'],
  companionsPick: ['Les compagnons ! Touche un ami pour jouer avec lui.', 'Voici mes amis ! Touche celui avec qui tu veux jouer.'],
  companionSwitch: [
    'Coucou ! C’est moi, {name}, {kind} ! On continue l’aventure ensemble ?',
    'Me voilà ! {name}, {kind}, à ton service !',
    'Youpi ! C’est mon tour de jouer avec toi !',
  ],
  /** Sur la carte : un compagnon touché devant la maison pose la question (mots de Jérémie). */
  companionAsk: ['Veux-tu changer de mascotte ?'],
  companionKeep: ['D’accord, on reste ensemble !', 'D’accord ! On continue tous les deux !'],
  companionConfirm: ['Tu veux adopter {name}, {kind}, pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non. Tu pourras toujours revenir avec moi.'],
  companionBought: ['Bonjour ! Je suis {name}, {kind} ! Merci de m’avoir adopté{e} ! Tu peux m’habiller dans le vestiaire.'],
  companionTooExpensive: ['{name} coûte {g} gemmes. Continue à jouer pour en gagner !'],
  companionCurrent: ['C’est moi, {name} ! Touche les ronds en bas pour changer ma couleur.'],
  companionColorConfirm: ['Tu veux me mettre en {color} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.'],
  companionColorWear: ['Me voici en {color} ! Ça me va bien ?', 'Tadam ! {name} en {color} !', 'En {color} ! Tu me reconnais ?'],
  companionColorLocked: ['Cette couleur coûte {g} gemmes. Continue à jouer pour en gagner !'],

  // Lecture à voix haute (île de la lecture)
  readingIntroWords: ['À toi de lire ! Lis chaque mot à voix haute, je t’écoute. Si tu bloques, touche le haut-parleur.'],
  readingIntroPairs: ['Ces mots se ressemblent beaucoup. Lis-les bien, lettre par lettre, je t’écoute !'],
  readingIntroFamilies: ['Ces mots se ressemblent : regarde la partie en couleur. Lis-les à voix haute, je t’écoute !'],
  readingIntroSentences: ['À toi de lire ! Lis chaque phrase à voix haute, je t’écoute. Si tu bloques, touche le haut-parleur.'],
  // Consignes courtes : dites à la place des consignes entières quand elles ont déjà été entendues.
  readingIntroShort: ['À toi de lire !'],
  readingIntroPairsShort: ['Regarde bien toutes les lettres !'],
  readingIntroFamiliesShort: ['Regarde bien la partie en couleur !'],
  readingIntroNoMic: ['À toi de lire ! Lis à voix haute, puis touche le bouton vert pour passer à la suite.'],
  readingNudge: ['Prends ton temps. Si tu veux, je peux t’aider : touche le haut-parleur.'],
  readingPairWatch: ['Attention, regarde bien toutes les lettres, et relis-le.'],
  readingCheer: ['Bravo !', 'Super !', 'Tu lis très bien !', 'Continue comme ça !'],
  readingEnd: ['Bravo, tu as tout lu !', 'Bravo ! Quelle belle lecture !'],
  readingCalm: ['Avant de commencer : installe-toi dans un endroit calme, comme ça je t’entends bien.'],
  readingNoisy: [
    'J’entends beaucoup de bruit autour de toi. Si tu peux, va dans un endroit plus calme : je t’entendrai mieux !',
  ],
  readingTapMic: ['Touche le micro violet pour que je t’écoute.'],

  // Réglages
  settingsIntro: ['Ici, tu peux changer le volume et le micro.'],
  voiceTest: ['Bonjour ! Je suis {name}. Tu m’entends bien ?'],
} as const satisfies Record<string, readonly string[]>

export type LineId = keyof typeof DIALOGUES
type Lines = Partial<Record<LineId, readonly string[]>>

/**
 * Le caractère de chaque compagnon : des répliques en plus, qui s'ajoutent aux
 * répliques communes. Clé = id du compagnon (companions.ts).
 */
export const PERSONAS: Record<string, Lines> = {
  // Plume, la chouette : coquette, un peu théâtrale, fière de ses plumes.
  owl: {
    splash: ['Hou hou ! C’est moi, Plume ! Touche le gros bouton pour commencer !'],
    mapWelcome: ['Hou hou ! J’ai lissé mes plumes, on peut partir ! Choisis une étape.', 'Hou hou ! Je ne dormais que d’un œil, je t’attendais ! Où va-t-on ?'],
    nextWord: ['Hou hou ! Écoute bien.', 'Ouvre grand les oreilles, comme une chouette !'],
    success: ['Hou hou ! Bravo !', 'Même les grands hiboux n’écrivent pas aussi bien !', 'Ça me donne des frissons dans les plumes !'],
    successAfterHelp: ['Bravo ! Tu as l’œil d’une chouette !'],
    error1: ['Hou hou… pas tout à fait. Essaie encore !'],
    hintIntro: ['Ma petite plume me souffle un indice.'],
    result3: ['Trois étoiles ! Je fais une pirouette dans le ciel !'],
    buyCompliment: [
      'Je suis la plus belle chouette de la forêt !',
      'Tu as vu ? Même le hibou du voisin va être jaloux !',
      'Ça va avec mes plumes, c’est parfait !',
    ],
    wearItem: ['{item} ! Ça va très bien avec mes plumes !'],
    notEnoughGems: ['Il manque des gemmes dans mon nid. Continue à jouer pour en gagner !'],
    gaugeFull: ['Hou hou ! La jauge est pleine ! En route pour le défi !'],
  },
  // Pistache, le petit dragon : enthousiaste, fait des étincelles quand il est content, adore les pistaches.
  dragon: {
    splash: ['Grrr… non, je rigole ! C’est moi, Pistache ! Touche le gros bouton !'],
    mapWelcome: ['Salut ! J’ai chauffé mes ailes, on peut décoller ! Choisis une étape.', 'Pistache au rapport ! Où est-ce qu’on vole aujourd’hui ?'],
    nextWord: ['Ouvre bien les oreilles, moi j’ouvre les ailes !'],
    success: ['Bravo ! Ça me fait des étincelles dans le ventre !', 'Trop fort ! Je crache une petite flamme de joie !', 'Génial ! Même un grand dragon ne ferait pas mieux !'],
    error1: ['Oups, pas tout à fait. Souffle un coup, et réessaie !'],
    hintIntro: ['Un indice tout chaud, sorti du four !'],
    result3: ['Trois étoiles ! Je fais un looping dans le ciel !'],
    buyCompliment: ['Je suis le dragon le plus chic de la montagne !', 'Avec ça, les chevaliers vont m’applaudir !', 'Ça brille encore plus que mon trésor !'],
    wearItem: ['{item} ! Attention, je ne dois pas le brûler !'],
    notEnoughGems: ['Mon trésor n’a pas encore assez de gemmes. Continue à jouer !'],
    cancelBuy: ['D’accord ! Je garde les gemmes dans mon trésor.'],
  },
  // Boulon, le petit robot : précis, fait bip, parle un peu comme un ordinateur.
  robot: {
    splash: ['Bip bip ! Boulon est allumé ! Touche le gros bouton pour commencer !'],
    mapWelcome: ['Bip bip ! Batterie pleine ! Choisis une étape sur la carte.', 'Bip ! Bonjour, humain préféré ! Où va-t-on ?'],
    nextWord: ['Bip ! Nouveau mot en cours de chargement.', 'Bip bip ! Écoute bien.'],
    success: ['Bip bip ! Réponse correcte !', 'Calcul terminé : cent pour cent juste !', 'Mes antennes clignotent de joie !'],
    successAfterHelp: ['Bip ! Mission réussie !'],
    error1: ['Bip… petite erreur détectée. Réessaie !', 'Bzzt ! Presque. Nouvel essai ?'],
    hintIntro: ['J’active le mode indice !', 'Bip ! J’envoie un indice.'],
    result3: ['Trois étoiles ! Mes circuits font la fête ! Bip bip bip !'],
    buyCompliment: ['Analyse : je suis très, très élégant !', 'Bip ! Niveau de classe : maximum !', 'Mes boulons brillent de bonheur !'],
    wearItem: ['{item} ! Installation réussie !', '{item} ! Bip ! Ça me va ?'],
    notEnoughGems: ['Bip ! Gemmes insuffisantes. Continue à jouer pour recharger !'],
    removeItem: ['Bip ! Objet retiré.'],
  },
  // Gribouille, le petit tricératops : gourmand, un peu maladroit, fier de ses cornes.
  dino: {
    splash: ['Boum boum ! C’est Gribouille ! Touche le gros bouton pour commencer !'],
    mapWelcome: ['Salut ! J’ai mangé trois fougères, j’ai plein d’énergie ! Choisis une étape.', 'Boum boum ! Gribouille est là ! Où on va ?'],
    nextWord: ['Écoute bien, j’arrête de mâcher ma fougère.'],
    success: ['Bravo ! Je tape des pattes de joie ! Boum boum !', 'Waouh ! Ça mérite une fougère géante !', 'C’est juste ! Mes trois cornes sont contentes !'],
    error1: ['Oups ! Moi aussi je me trompe, surtout avant le goûter. Réessaie !'],
    hintIntro: ['J’ai trouvé un indice sous un caillou !'],
    result3: ['Trois étoiles ! Je danse la danse des dinosaures !'],
    buyCompliment: ['Je suis le tricératops le plus chic depuis la préhistoire !', 'Ça va super bien avec mes cornes !', 'Même un tyrannosaure serait jaloux !'],
    wearItem: ['{item} ! Ça tient bien avec mes cornes ?'],
    notEnoughGems: ['Pas assez de gemmes… Continue à jouer, on en trouvera !'],
  },
  // Roussette, la petite renarde : maligne, un peu taquine, fière de sa queue touffue.
  fox: {
    splash: ['Psst ! C’est moi, Roussette ! Touche le gros bouton, vite !'],
    mapWelcome: ['Psst ! J’ai repéré une super étape. Laquelle tu choisis ?', 'Coucou ! Ma queue frétille, on part à l’aventure ?'],
    nextWord: ['Ouvre grand tes oreilles… les miennes sont déjà pointues !'],
    success: ['Bravo ! Tu es plus malin qu’un renard !', 'Bien joué ! Ma queue fait des tourbillons de joie !', 'Rusé ! C’est parfaitement écrit !'],
    error1: ['Hé hé, ce mot essaie de te piéger ! Réessaie.'],
    hintIntro: ['Psst… je te glisse un indice à l’oreille.'],
    result3: ['Trois étoiles ! Même le plus malin des renards est impressionné !'],
    buyCompliment: ['Je suis la renarde la plus chic de la forêt !', 'Ça va parfaitement avec ma queue touffue !', 'Tu as vu ? Les autres renards vont être jaloux !'],
    wearItem: ['{item} ! Ça va bien avec mon pelage ?'],
    notEnoughGems: ['Il manque des gemmes… Même une renarde ne peut pas les inventer ! Continue à jouer.'],
  },
  // Rubis, le petit rouge-gorge : chanteur, léger, toujours de bonne humeur.
  robin: {
    splash: ['Cui cui ! C’est Rubis ! Touche le gros bouton pour commencer !'],
    mapWelcome: ['Cui cui ! Je chante le chant du matin ! Choisis une étape.', 'Cui cui ! Je suis prêt à voler ! Où va-t-on ?'],
    nextWord: ['Cui cui ! Écoute bien.'],
    success: ['Cui cui ! Ça mérite une chanson !', 'Bravo ! Mon cœur fait cui cui !', 'Parfait ! Je gonfle mon petit ventre rouge de fierté !'],
    error1: ['Cui ? Pas tout à fait. Réessaie !'],
    hintIntro: ['Un petit oiseau m’a soufflé un indice !'],
    result3: ['Trois étoiles ! Je chante à tue-tête !'],
    buyCompliment: ['Je suis le plus chic des petits oiseaux !', 'Ça va super bien avec mon ventre rouge !', 'Je vais chanter tellement je suis content !'],
    wearItem: ['{item} ! Cui cui, j’adore !'],
    notEnoughGems: ['Il manque des gemmes. Continue à jouer, cui cui !'],
  },
  // Caramel, le petit lapin : sautillant, rapide, adore les carottes.
  rabbit: {
    splash: ['Hop hop ! C’est Caramel ! Touche le gros bouton pour commencer !'],
    mapWelcome: ['Hop hop ! J’ai des fourmis dans les pattes ! Choisis une étape.', 'Coucou ! J’ai fini ma carotte, on y va ?'],
    nextWord: ['Hop ! Écoute bien, j’ai dressé mes grandes oreilles.'],
    success: ['Hop hop hop ! Bravo !', 'Super ! Je fais trois bonds de joie !', 'Bravo ! Ça mérite une carotte !'],
    error1: ['Oups ! Même les lapins trébuchent. Réessaie !'],
    hintIntro: ['J’ai déterré un indice dans mon terrier !'],
    result3: ['Trois étoiles ! Je saute jusqu’aux nuages !'],
    buyCompliment: ['Je suis le lapin le plus chic du pré !', 'Ça va super bien avec mes grandes oreilles !', 'Même ma carotte en est jalouse !'],
    wearItem: ['{item} ! Hop, ça me va ?'],
    notEnoughGems: ['Il manque des gemmes. Continue à jouer, hop hop !'],
  },
  // Paillette, la petite licorne : rêveuse, scintillante, aime les arcs-en-ciel.
  unicorn: {
    splash: ['Tadam ! C’est Paillette ! Touche le gros bouton pour commencer !'],
    mapWelcome: ['Coucou ! J’ai brossé ma crinière arc-en-ciel. Choisis une étape !', 'Tadam ! Une journée pleine de paillettes commence ! Où va-t-on ?'],
    nextWord: ['Écoute bien… ma corne capte tous les sons !'],
    success: ['Bravo ! Ça fait des paillettes partout !', 'Magique ! C’est juste !', 'Tu as écrit ça comme par magie !'],
    error1: ['Oups ! Même la magie a besoin d’un deuxième essai. Réessaie !'],
    hintIntro: ['Je te donne un indice magique !'],
    result3: ['Trois étoiles ! Je fais un arc-en-ciel rien que pour toi !'],
    buyCompliment: ['Je suis la licorne la plus chic de l’arc-en-ciel !', 'Ça brille autant que ma corne !', 'Ça va parfaitement avec ma crinière !'],
    wearItem: ['{item} ! C’est magique, non ?'],
    notEnoughGems: ['Il manque des gemmes. Même avec ma magie, je ne peux pas en faire apparaître !'],
  },
}

/** Répliques après lesquelles le compagnon pousse son petit cri (voir sfx.ts). */
export const CRY_LINES: ReadonlySet<LineId> = new Set<LineId>([
  'splash',
  'mapWelcome',
  'mapFirstTime',
  'companionSwitch',
  'companionBought',
  'companionCurrent',
  'companionColorWear',
  'buyItem',
  'result3',
  'dictationBlue',
  'dictationBlueAgain',
  'voiceTest',
])

/** Les variantes d'une réplique pour un compagnon : communes + les siennes. */
export function variantsOf(id: LineId, who = 'owl'): readonly string[] {
  return [...DIALOGUES[id], ...(PERSONAS[who]?.[id] ?? [])]
}

// Dernières variantes dites, pour ne pas répéter la même phrase trop tôt.
const recent = new Map<string, string[]>()

function pick(id: LineId, who: string): string {
  const all = variantsOf(id, who)
  if (all.length === 1) return all[0]
  const key = `${who}/${id}`
  const last = recent.get(key) ?? []
  // On écarte jusqu'à la moitié des variantes, les plus récentes.
  const avoid = last.slice(-Math.floor(all.length / 2))
  const pool = all.filter((t) => !avoid.includes(t))
  const raw = pool[Math.floor(Math.random() * pool.length)]
  recent.set(key, [...last, raw].slice(-all.length))
  return raw
}

/**
 * Une réplique prête à dire. `who` : id du compagnon ; `g` : son genre (accords).
 * Les variables passées l'emportent sur les accords par défaut.
 */
export function line(id: LineId, vars: Record<string, string | number> = {}, who = 'owl', g: 'm' | 'f' = 'f'): string {
  const agree = g === 'f' ? { e: 'e', tout: 'toute', beau: 'belle', le: 'la' } : { e: '', tout: 'tout', beau: 'beau', le: 'le' }
  const all: Record<string, string | number> = { ...agree, ...vars }
  return pick(id, who)
    .replace(/\{@(\w+)\}/g, (_, k: string) => (k in DIALOGUES ? pick(k as LineId, who) : ''))
    .replace(/\{(\w+)\}/g, (_, k: string) => String(all[k] ?? ''))
}
