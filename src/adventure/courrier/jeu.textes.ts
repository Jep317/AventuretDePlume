import type { Replique } from './fiches'

/**
 * Ce qui se dit pendant une journée de courrier. PROPOSÉ par Claude le 22/12, à relire par Jérémie.
 * Personne ne dit à qui est une lettre, ni ne répète ce qu'elle raconte avant qu'elle soit remise : c'est ce que l'enfant lit.
 */
const dit = (qui: string, texte: string, nom: NonNullable<Replique['emotion']>['nom'], force: 1 | 2 | 3 = 1): Replique => ({ qui, texte, emotion: { nom, force } })

export const DU_JOUR_AVANT = [dit('barnabe', 'Hmpf. Voilà le courrier du jour !', 'calme')]
export const DU_JOUR_APRES = [dit('barnabe', 'La pluie a effacé les noms. Lis chaque lettre : tu trouveras à qui la porter.', 'calme')]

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
}

/** Les relances (la direction, jamais la réponse) : aucune lettre lue ; une lettre en main ; la sacoche vide. */
export const LIRE = dit('plume', 'Je touche une lettre dans ma sacoche, pour la lire.', 'calme')
export const PORTER = dit('plume', 'À qui est cette lettre ? Je la relis, puis je vais voir la bonne personne.', 'curiosite')
export const RENTRER = dit('plume', 'Toutes les lettres sont données ! Je retourne voir Barnabé à la poste.', 'joie', 2)

export const BILAN = dit('barnabe', 'Pas une lettre oubliée. Hmpf… C’est du beau travail.', 'joie')
export const PLUS_RIEN = dit('barnabe', 'Plus de courrier pour l’instant. Il y en aura après tes prochaines dictées !', 'calme')
