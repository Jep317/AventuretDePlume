import type { Replique } from './fiches'

/**
 * Ce qui se dit pendant une journée de courrier. Écrit par Claude, validé par Jérémie le 22/12.
 * Personne ne dit à qui est une lettre, ni ne répète ce qu'elle raconte avant qu'elle soit remise : c'est ce que l'enfant lit.
 */
const dit = (qui: string, texte: string, nom: NonNullable<Replique['emotion']>['nom'], force: 1 | 2 | 3 = 1): Replique => ({ qui, texte, emotion: { nom, force } })

export const DU_JOUR_AVANT = [dit('barnabe', 'Hmpf. Voilà le courrier du jour !', 'calme')]
export const DU_JOUR_APRES = [
  dit('barnabe', 'La pluie a effacé les noms. Lis chaque lettre : tu trouveras à qui la porter.', 'calme'),
  dit('barnabe', 'Et ouvre l’œil : il y a peut-être un petit mot pour toi.', 'malice'),
]

/** Les colis à étiqueter : Barnabé dicte un mot des dictées ; l'enfant l'écrit sur l'étiquette. Personne n'écrit ni n'épelle le mot. */
export const COLIS = {
  la: dit('barnabe', 'Hmpf. J’ai aussi un colis. Il lui manque une étiquette : tu m’aideras à l’écrire ?', 'calme'),
  fait: [
    dit('barnabe', 'Hmpf. Belle étiquette ! Ce colis peut partir.', 'joie'),
    dit('barnabe', 'Un mot secret bien gardé. Hmpf… Moi, je n’ai rien vu !', 'malice'),
    dit('barnabe', 'Et un colis de moins dans mes pattes ! Merci, Plume.', 'joie'),
  ],
}
/** Au premier colis : pourquoi un mot, n'importe lequel. */
export const MOT_SECRET = dit('barnabe', 'Sur chaque colis, je mets un mot secret. Pour l’avoir, il faudra me le dire !', 'malice')
/** Les lettres sont finies, un colis attend encore. */
export const COLIS_RESTE = dit('barnabe', 'Il reste un colis sans étiquette. On l’écrit maintenant ?', 'calme')

export const MERCI: Record<string, Replique> = {
  'd1-2': dit('barnabe', 'Hmpf… Ma sœur m’invite ! Je vais préparer mes affaires.', 'joie'),
  'd2-2': dit('capitaine', 'Mon vieil ami pense encore à moi ! Ce soir, je lui réponds.', 'joie', 2),
  'd3-2': dit('milo', 'Une fleur pour Mila ? Je cours la lui porter !', 'enthousiasme', 2),
  'd4-2': dit('hector', 'Mon cousin arrive à vélo ? Je vais guetter la route !', 'joie'),
  'd5-2': dit('mila', 'Mes parents vont bientôt rentrer ! Youpi !', 'joie', 3),
  'd6-2': dit('barnabe', 'Trois petits chiens ! Hmpf… Je n’ai pas souri, hein.', 'joie'),
  'd7-2': dit('capitaine', 'Moi, je me souviens de tout. Quel beau voyage c’était !', 'joie'),
  'd7p-2': dit('milo', 'Mamie a rangé mes tableaux ! Je ferai bien attention.', 'joie', 2),
  'd10-2': dit('capitaine', 'Mes histoires dans un cahier ? Quel beau cadeau !', 'joie', 2),
  'd8-2': dit('perle', 'Un chapeau à l’eau ? Je regarde bien le courant… et je plonge !', 'joie'),
  'd9-2': dit('margot', 'Des nouvelles du port ? J’en ai plein le bec ! Je file tout raconter !', 'enthousiasme', 2),
}

export const REFUS: Record<string, Replique> = {
  barnabe: dit('barnabe', 'Hmpf. Ce n’est pas pour moi. Relis bien la lettre.', 'calme'),
  rosalie: dit('rosalie', 'Ah non, mon petit chou, cette lettre n’est pas pour moi.', 'tendresse'),
  hector: dit('hector', 'Voyons, voyons… Non, ce n’est pas mon courrier.', 'calme'),
  capitaine: dit('capitaine', 'Non, moussaillon. Cette lettre cherche quelqu’un d’autre.', 'calme'),
  mila: dit('mila', 'Oh, ce n’est pas pour moi ! Relis-la, tu vas trouver.', 'tendresse'),
  milo: dit('milo', 'Pas pour moi ! Dommage !', 'malice'),
  lucie: dit('lucie', 'Non, ce n’est pas pour moi. Regarde bien ce qu’elle raconte.', 'tendresse'),
  lucien: dit('lucien', 'Hmm… non… pas pour moi. Je peux me rendormir ?', 'calme'),
  ondine: dit('ondine', 'Ce n’est pas pour moi… Dommage, j’aime tant recevoir des lettres !', 'calme'),
  perle: dit('perle', 'Attends, je vérifie… Non, ce n’est pas pour moi.', 'calme'),
  margot: dit('margot', 'Non, non, non ! Ce n’est pas pour moi ! Relis vite !', 'malice'),
}

/** Les petits mots : ce qui se dit quand c'est fait (la chose elle-même se voit : prototypes/pipeline-3d/src/petits-mots.ts). */
export const FAIT: Record<string, Replique> = {
  'd2-1': dit('plume', 'Oh, une chorale de moineaux ! Quel concert !', 'joie', 2),
  'd3-1': dit('plume', 'Et hop, sorti de l’eau ! Il est tout mouillé.', 'joie', 2),
  'd7-3': dit('barnabe', 'Hmpf. Déjà rangé ? Tu vas plus vite que moi.', 'joie'),
  'd8-3': dit('plume', 'La voilà ! Je la garde pour la petite souris.', 'joie', 2),
  'd3-3': dit('plume', 'Ohé, le bateau ! Bienvenue à Mirabou !', 'enthousiasme', 2),
  'd5-1': dit('rosalie', 'Prends, mon petit chou, ils sortent du four !', 'tendresse', 2),
  'd7p-1': dit('plume', 'Un cadeau pour moi ? Oh, merci, merci !', 'joie', 3),
  'd8-1': dit('plume', 'Les voilà ! Et elles ne sont même pas cassées.', 'joie', 2),
  'd2-3': dit('lucien', 'Bonsoir, Plume ! Tu vois, le soir, je ne dors plus du tout.', 'joie', 2),
  'd4-3': dit('capitaine', 'Il était une fois un petit bateau qui suivait la lune… Elle l’a ramené au port.', 'tendresse', 2),
  'd5-3': dit('milo', 'J’ai gagné ! Non, c’est toi ! On a gagné tous les deux !', 'enthousiasme', 3),
  'd6-3': dit('rosalie', 'Goûte ma tarte, mon petit chou… et maintenant, on chante !', 'joie', 2),
  'd1-1': dit('rosalie', 'À table, mon petit chou ! Il y en a pour tout le monde.', 'joie', 2),
  'm-123-1': dit('barnabe', 'Hmpf. Juste à l’heure ! Voilà de quoi remplir ta sacoche.', 'joie'),
  'd9-1': dit('lucien', 'Ah, ma porte s’ouvre ! Merci, Plume !', 'joie', 2),
  'd9-3': dit('barnabe', 'Hmpf. À deux, il est bien moins lourd !', 'joie'),
  'd10-1': dit('plume', 'Allô ? Allô ? Oh, on entend la mer !', 'joie', 2),
  'd10-3': dit('rosalie', 'Et on tourne, et on tourne ! Quel joli nez, mon petit chou !', 'joie', 3),
  'm-456-1': dit('barnabe', 'Bois doucement, elle est bien froide. Hmpf… À ta santé !', 'tendresse'),
  'm-8910-1': dit('hector', 'Voyons, voyons… Trois beaux poissons ! Ils sont pour toi.', 'joie', 2),
  'm-3610-1': dit('rosalie', 'Bonne année, mon petit chou ! Tous en chœur !', 'joie', 3),
  'd1-3': dit('plume', 'Bonjour, l’âne ! Oh, des pommes et des carottes pour tout le village !', 'joie', 2),
  'd6-1': dit('plume', 'Ils galopent déjà partout ! Bienvenue à Mirabou, vous deux !', 'enthousiasme', 2),
  'd4-1': dit('ondine', 'Bonjour, Plume ! Regarde comme il danse sur les vagues !', 'joie', 2),
  'd7-1': dit('perle', 'Pile à l’heure ! Et bien au chaud. J’aime les gens prudents.', 'joie'),
  'd7p-3': dit('plume', 'La corde est bien serrée. Il ne partira pas tout seul !', 'joie'),
  'm-7-1': dit('ondine', 'Et voilà, un grand tour ! Tu reviens quand tu veux.', 'joie', 2),
}
/** Le tour en bateau (m-7-1) : ce que Perle dit quand Ondine prend la barre, selon celle qui a conduit Plume dans
 *  l'histoire (rien si Plume n'a pas pris le bateau). PROPOSÉES, à relire en jeu. */
export const DEPART_DU_TOUR = {
  ondine: dit('perle', 'Vas-y toute seule, Ondine. Je te fais confiance !', 'fierte', 2),
  perle: dit('perle', 'Va doucement, Ondine ! Tu verras peut-être un dauphin.', 'joie'),
}
/** L'horloge du ponton (d7-1) : ce qu'il faut faire, puis deux aides ; la méthode, jamais l'heure à mettre. */
export const HORLOGE = dit('plume', 'Je tourne la grande aiguille pour mettre l’heure de mon petit mot.', 'curiosite')
export const HORLOGE_AIDE = [
  dit('perle', 'Pas encore ! La petite aiguille montre l’heure. La grande doit être tout en haut.', 'calme'),
  dit('perle', 'L’après-midi, on continue de compter après midi : à treize heures, la petite aiguille est sur le un.', 'calme'),
]
/** La bonne personne, mais pas au moment que dit le mot : elle renvoie au mot, sans dire l'heure (c'est à lire). */
export const TROP_TOT: Record<string, Replique> = {
  'd5-1': dit('rosalie', 'Ah non, mon petit chou, le four est froid. Relis bien mon mot.', 'tendresse'),
  'd2-3': dit('lucien', 'Zzz… Hmm ? Pas maintenant… Relis bien mon mot…', 'calme'),
  'd4-3': dit('capitaine', 'Pas maintenant, moussaillon. Relis bien mon mot.', 'calme'),
  'd5-3': dit('milo', 'Pas tout de suite ! Relis bien mon mot !', 'malice'),
  'd6-3': dit('rosalie', 'Ma tarte n’est pas prête, mon petit chou. Relis bien mon mot.', 'tendresse'),
  'm-123-1': dit('barnabe', 'Hmpf. Pas maintenant. Relis bien mon mot.', 'calme'),
  'm-456-1': dit('barnabe', 'Hmpf. Pas maintenant. Relis bien mon mot.', 'calme'),
  'm-8910-1': dit('hector', 'Voyons, voyons… Pas maintenant. Relis bien mon mot.', 'calme'),
  'd10-3': dit('rosalie', 'Pas maintenant, mon petit chou. Relis bien mon mot.', 'tendresse'),
  'm-3610-1': dit('rosalie', 'Pas maintenant, mon petit chou. Relis bien mon mot.', 'tendresse'),
}
export const TROP_TOT_ICI = dit('plume', 'Ce n’est pas le bon moment. Je relis le petit mot.', 'curiosite')
export const RIEN_ICI = dit('plume', 'Non, rien ici. Je relis le petit mot.', 'curiosite')

/** Les relances (la direction, jamais la réponse) : aucune lettre lue ; une lettre en main ; la sacoche vide. */
export const LIRE = dit('plume', 'Je touche une lettre dans ma sacoche, pour la lire.', 'calme')
export const PORTER = dit('plume', 'À qui est cette lettre ? Je la relis, puis je vais voir la bonne personne.', 'curiosite')
export const SUIVRE = dit('plume', 'Ce mot est pour moi ! Je le relis, puis je fais ce qu’il demande.', 'curiosite')
export const RENTRER = dit('plume', 'Tout mon courrier est fini ! Je retourne voir Barnabé à la poste.', 'joie', 2)

export const BILAN = dit('barnabe', 'Pas une lettre oubliée. Hmpf… C’est du beau travail.', 'joie')
/** Les lettres sont remises, un petit mot attend encore : on peut finir quand même. */
export const MOT_RESTE = dit('barnabe', 'Il te reste un petit mot. Tu le fais maintenant, ou demain ?', 'calme')
/** Le même, tant qu'il fait jour : attendre le soir est un des choix. */
export const MOT_RESTE_JOUR = dit('barnabe', 'Il te reste un petit mot. Relis-le bien : tu le fais maintenant, ce soir ou demain ?', 'calme')
/** Le bouton de l'heure (« Attendre le soir ») : dit une fois, au premier petit mot lu. */
export const HEURE = dit('plume', 'Un petit mot dit parfois quand venir. Si ce n’est pas l’heure, je peux attendre.', 'curiosite')
export const LETTRES_DABORD = dit('plume', 'Je porte d’abord toutes mes lettres. Après, je pourrai attendre le soir.', 'calme')
export const LE_SOIR = dit('plume', 'Voilà le soir ! Je relis mon petit mot : où faut-il aller ?', 'curiosite')
export const NOUVEAU_JOUR = dit('plume', 'C’est le matin ! Je relis mon petit mot, puis j’irai voir Barnabé à la poste.', 'joie')
/** Un mot qui dit un jour, et ce jour est passé : le bouton de l'heure devient « Attendre la semaine prochaine ». */
export const JOUR_PASSE = dit('plume', 'Oh, le jour de mon petit mot est passé ! Je peux attendre la semaine prochaine.', 'curiosite')
export const PLUS_RIEN = dit('barnabe', 'Plus de courrier pour l’instant. Il y en aura après tes prochaines dictées !', 'calme')
