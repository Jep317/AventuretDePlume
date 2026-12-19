/**
 * Toutes les paroles de Plume sont ici, pour pouvoir les modifier facilement.
 * Chaque réplique peut avoir plusieurs variantes : l'une est choisie au hasard.
 * Pour remplacer la synthèse vocale par un enregistrement, ajouter l'URL du
 * fichier audio dans `RECORDINGS` avec le même identifiant (voir audio/voice.ts).
 *
 * Les marqueurs {x} sont remplacés à l'exécution.
 */
export const DIALOGUES = {
  // Accueil
  splash: ['Coucou ! Je suis {name}. Touche le gros bouton pour commencer !'],
  mapWelcome: ['Coucou ! Choisis une étape sur la carte.', 'Te revoilà ! Où est-ce qu’on va aujourd’hui ?'],
  mapFirstTime: ['Coucou ! Je suis {name}, {kind}. On part à l’aventure ensemble ? Touche la dictée numéro {n} pour commencer.'],

  mapFly: ['En route pour {island} !', 'Je m’envole vers {island} !'],

  // Écran d'une dictée
  levelIntroList: ['{place} Voici des mots en plus, à côté de la dictée numéro {n}. On s’entraîne avec ces mots ?'],
  levelIntro: ['{place} Dictée numéro {n} : {title}. On s’entraîne avec les mots ?'],
  levelChallengeReady: ['Tu es prêt pour le défi ! Touche le trophée. Tu peux aussi t’entraîner encore.'],
  levelChallengeLocked: ['Pour ouvrir le défi, remplis la jauge en t’entraînant.'],

  // Entraînement
  // Premier pas : montrer, lire, puis compléter les trous
  firstStepsIntro: ['Premier pas ! Je te montre tous les mots et je les lis. Ensuite, tu complètes des trous.'],
  firstStepsLook: ['Regarde bien ce mot.', 'Voici le mot suivant. Regarde bien.'],
  firstStepsYourTurn: ['À toi ! Écoute le mot et complète le trou.'],
  firstStepsGapOk: ['Oui !', 'Bravo !', 'C’est ça !', 'Super !'],
  firstStepsWrong: ['Presque ! Regarde, ça s’écrit comme ça : {letters}. Recopie-le.'],
  firstStepsEnd: ['Tu as vu tous les mots ! On passe à l’entraînement ?'],
  trainingIntro: ['On apprend les mots ! Écoute bien, puis écris le mot avec les lettres. Pour le réécouter, touche le haut-parleur.'],
  nextWord: ['Écoute bien !', 'Voici un nouveau mot.', 'On continue ! Écoute bien.'],
  emptyAnswer: ['Touche les lettres pour écrire le mot.'],
  success: ['Bravo ! Tu as trouvé !', 'Super ! C’est juste !', 'Génial ! Bien écrit !', 'Oui ! Bravo !'],
  successAfterHelp: ['Bravo ! Tu as réussi !', 'C’est juste ! Tu as bien persévéré.'],
  successRevealed: ['Voilà le mot ! On le retrouvera plus tard pour s’entraîner.'],
  error1: ['Presque ! Tu peux essayer encore.', 'Pas tout à fait. Essaie encore !'],
  errorAt: ['Le début est juste ! Regarde la case orange : c’est là qu’il faut changer.'],
  errorFirst: ['Regarde la case orange : la première lettre n’est pas la bonne.'],
  errorMissing: ['Le début est juste ! Il manque des lettres à la fin.'],
  errorExtra: ['Tout est juste, mais il y a trop de lettres à la fin.'],
  hintIntro: ['Je t’aide un peu.'],
  slowListen: ['Écoute bien chaque son.'],
  plural: ['Attention : ce mot est au pluriel.'],
  reveal: ['Je te montre une lettre. À toi de continuer !'],
  revealAll: ['Regarde bien comment on l’écrit, puis touche Valider.'],
  gaugeFull: ['Super ! On est prêts pour le défi !'],
  roundDone: ['Tu as écrit tous les mots ! On continue pour remplir la jauge ?'],

  // Défi
  // Dictée complète (étoile bleue)
  levelDictationReady: ['Tu as fini le défi ! Tu peux essayer la grande dictée pour gagner l’étoile bleue.'],
  levelDictationLocked: ['La grande dictée s’ouvre après le défi. Touche d’abord le trophée !'],
  dictationIntro: ['C’est la grande dictée ! J’écris une partie, et toi, tu écris les morceaux gris. Écoute bien la phrase.'],
  dictationListen: ['Écoute la phrase.', 'Nouvelle phrase. Écoute bien.'],
  dictationStart: ['Commence par écrire : {part}'],
  dictationContinue: ['Continue avec : {part}'],
  dictationWrite: ['Écris : {part}'],
  dictationRetryWord: ['Un mot n’est pas juste. Je l’ai effacé : réécris-le dans la case orange.', 'Réécris le mot de la case orange.'],
  dictationRetryExtra: ['Il y a un mot en trop à la fin, dans la case orange. Efface-le.'],
  dictationShowWord: ['Ce mot-là, je te montre comment il s’écrit.'],
  dictationMiss: ['Ce n’est pas grave ! Voici comment on l’écrit.'],
  dictationSuccess: ['Bravo !', 'Juste !', 'Bien écrit !'],
  dictationBlue: ['Incroyable ! Toute la dictée est juste. Tu gagnes l’étoile bleue !'],
  dictationBlueAgain: ['Encore toute la dictée juste ! Bravo, champion de l’écriture !'],
  dictationEnd: ['Tu as fini la grande dictée ! Pour l’étoile bleue, il faut tout juste. Tu y es presque, tu pourras réessayer.'],
  challengeIntro: ['C’est le défi ! Je dis les mots, et tu les écris tout seul. Tu peux réécouter le mot autant que tu veux.'],
  challengeRetry: ['Pas tout à fait. Tu as encore un essai.'],
  challengeMiss: ['Ce n’est pas grave ! Voici comment on l’écrit.'],
  challengeSuccess: ['Bravo !', 'Juste !', 'Bien joué !'],
  result0: ['Défi terminé ! Ces mots sont difficiles. On s’entraîne encore un peu et on réessaie ?'],
  result1: ['Défi terminé ! Tu gagnes une étoile. On peut réessayer pour en gagner plus.'],
  result2: ['Très bien ! Tu gagnes deux étoiles !'],
  result3: ['Incroyable ! Tous les mots sans faute ! Trois étoiles !'],
  newChest: ['Oh ! Un coffre ! Touche-le pour l’ouvrir.'],
  newChestsWon: ['Oh ! Tu as {n} coffres à ouvrir !'],
  newChests: ['Oh ! {n} coffres ! Touche-les un par un pour les ouvrir.'],

  // Récompenses
  chestGems: ['Tu gagnes {g} gemmes !'],
  chestItem: ['Tu as trouvé : {item} ! Regarde, je l’ai déjà mis !'],
  chestItemChoice: ['Tu as trouvé : {item} ! Tu veux que je {pronoun} mette tout de suite ? Touche le bouton vert pour {pronoun} mettre, ou « plus tard » pour {pronoun} garder dans le vestiaire.'],
  chestItemWorn: ['Et voilà, je {pronoun} porte !'],
  chestItemLater: ['D’accord, je {pronoun} range dans le vestiaire. Tu pourras {pronoun} mettre quand tu veux.'],
  chestOneLeft: ['Il te reste encore un coffre ! Touche-le pour l’ouvrir.'],
  chestManyLeft: ['Il te reste encore {n} coffres à ouvrir !'],
  chestAllOpen: ['Tu as ouvert tous les coffres !'],
  badge: ['Nouveau badge : {badge} !'],
  collectionIntro: ['Voici mon vestiaire ! Choisis une famille en haut, puis touche un objet pour me l’essayer.'],
  slotPick: ['{slot} !'],
  confirmBuy: [
    'Regarde comme je suis élégante avec ça ! Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.',
    'Waouh ! Je suis la plus belle chouette de la forêt ! Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.',
    'Hi hi ! Ça me va à merveille, non ? Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.',
    'Oh là là, quelle classe ! On dirait une star ! Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.',
    'Tu as vu ? Même le hibou du voisin va être jaloux ! Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.',
    'Je me trouve trop jolie comme ça ! Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.',
  ],
  cancelBuy: ['D’accord, on garde tes gemmes !'],
  buyItem: ['Merci ! J’adore : {item} !'],
  notEnoughGems: ['Il faut encore quelques gemmes. Continue à jouer pour en gagner !'],
  wearItem: ['{item} ! Ça me va bien ?', '{item} ! Je suis toute belle !', '{item} ! J’adore !'],
  wearItemColors: ['{item} ! Touche les ronds en bas pour changer la couleur.'],
  colorLocked: ['Cette couleur coûte {g} gemmes. Tu peux aussi la trouver dans un coffre !'],
  removeItem: ['D’accord, je l’enlève.'],
  companionsPick: ['Les compagnons ! Touche un ami pour jouer avec lui.'],
  companionSwitch: ['Coucou ! C’est moi, {name}, {kind} ! On continue l’aventure ensemble ?'],
  companionConfirm: ['Tu veux adopter {name}, {kind}, pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non. Tu pourras toujours revenir avec moi.'],
  companionBought: ['Bonjour ! Je suis {name}, {kind} ! Merci de m’avoir adopté{e} ! Tu peux m’habiller dans le vestiaire.'],
  companionTooExpensive: ['{name} coûte {g} gemmes. Continue à jouer pour en gagner !'],
  companionCurrent: ['C’est moi, {name} ! Touche les ronds en bas pour changer ma couleur.'],
  companionColorConfirm: ['Tu veux me mettre en {color} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.'],
  companionColorWear: ['Me voici en {color} ! Ça me va bien ?', 'Tadam ! {name} en {color} !'],
  companionColorLocked: ['Cette couleur coûte {g} gemmes. Continue à jouer pour en gagner !'],

  // Réglages
  settingsIntro: ['Ici, tu peux changer le volume.'],
  voiceTest: ['Bonjour ! Je suis {name}. Tu m’entends bien ?'],
} as const satisfies Record<string, readonly string[]>

export type LineId = keyof typeof DIALOGUES

/**
 * Répliques d'un compagnon au masculin (le dragon) : elles remplacent celles de
 * Plume qui sont accordées au féminin (« toute belle », « la plus belle chouette »).
 */
const MASCULINE: Partial<Record<LineId, readonly string[]>> = {
  confirmBuy: [
    'Regarde comme je suis élégant avec ça ! Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.',
    'Waouh ! Je suis le plus beau de tous ! Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.',
    'Hi hi ! Ça me va à merveille, non ? Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.',
    'Oh là là, quelle classe ! On dirait une star ! Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.',
    'Tu as vu ? Mes copains vont être jaloux ! Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.',
    'Je me trouve trop beau comme ça ! Tu veux m’acheter {item} pour {g} gemmes ? Touche le bouton vert pour dire oui, ou la croix pour dire non.',
  ],
  wearItem: ['{item} ! Ça me va bien ?', '{item} ! Je suis tout beau !', '{item} ! J’adore !'],
}

/** Répliques d'une autre compagne que Plume (la renarde) : sans « chouette » ni « hibou ». */
const FEMININE: Partial<Record<LineId, readonly string[]>> = {
  confirmBuy: DIALOGUES.confirmBuy.filter((t) => !/chouette|hibou/.test(t)),
}

/** `g` : genre du compagnon ; `owl` : c'est Plume (ses répliques d'origine). */
export function line(id: LineId, vars: Record<string, string | number> = {}, g: 'm' | 'f' = 'f', owl = true): string {
  const variants = (g === 'm' ? MASCULINE[id] : owl ? undefined : FEMININE[id]) || DIALOGUES[id]
  const raw = variants[Math.floor(Math.random() * variants.length)]
  return raw.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))
}
