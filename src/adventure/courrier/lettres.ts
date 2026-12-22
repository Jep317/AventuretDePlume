import type { LettreDuJour } from '../socle/courrier'

/**
 * Les 38 lettres du courrier du jour, validées par Jérémie le 22/12. Un test vérifie qu'elles sont, mot pour mot,
 * celles du fichier de relecture (outils/aventure/lettres-brouillon.json).
 */
const lettre = (id: string, texte: string, ...mots: string[]): LettreDuJour => {
  const m = mots.map((x) => ({ dictee: x.split('/')[0], mot: x.split('/')[1] }))
  return { id, dictees: [...new Set(m.map((x) => x.dictee))], mots: m, texte }
}

export const LETTRES_DU_JOUR: LettreDuJour[] = [
  lettre('d1-1', 'Plume, mardi, il y a un repas à la fontaine. Passe le soir !', 'd1/mardi', 'd1/il-y-a', 'd1/repas'),
  lettre('d1-2', 'Mon frère, il y a un lit pour toi chez moi. Ferme la poste et arrive mardi avec ton sac.', 'd1/il-y-a', 'd1/lit', 'd1/mardi', 'd1/avec'),
  lettre('d1-3', 'Plume, mardi, un âne arrive au port avec un sac. Va le voir !', 'd1/mardi', 'd1/ane', 'd1/avec'),
  lettre('d2-1', 'Plume, va écouter : il y a beaucoup de bruit dans la rue !', 'd2/ecouter', 'd2/beaucoup', 'd2/rue'),
  lettre('d2-2', 'Un jour, tout à coup, tu es parti sur ton bateau. Tu ne m’écris plus ?', 'd2/jour', 'd2/tout-a-coup', 'd2/plus'),
  lettre('d2-3', 'Plume, le jour, je dors beaucoup. Passe le soir, pas plus tôt !', 'd2/jour', 'd2/beaucoup', 'd2/plus'),
  lettre('d3-1', 'Plume, mon ballon est dans la fontaine ! Alors, tu vas m’aider ?', 'd3/ballon', 'd3/alors'),
  lettre('d3-2', 'Tu es un bon garçon. Je te donne une belle fleur pour Mila.', 'd3/garcon', 'd3/belle', 'd3/fleur'),
  lettre('d3-3', 'Plume, la nature est belle le matin. Passe au port : un bateau va arriver !', 'd3/nature', 'd3/belle', 'd3/arriver'),
  lettre('m-123-1', 'Mardi, il y a beaucoup de lettres. Alors passe à la poste avec ta sacoche, le matin !', 'd1/mardi', 'd1/il-y-a', 'd1/avec', 'd2/beaucoup', 'd3/alors'),
  lettre('d4-1', 'Plume, le bateau des loutres est à l\'eau. Il fait beau : passe au ponton le matin !', 'd4/bateau', 'd4/eau', 'd4/beau'),
  lettre('d4-2', 'Hector, ton corps est trop grand pour mon auto. Alors, samedi, je vais te voir à vélo !', 'd4/corps', 'd4/trop', 'd4/auto'),
  lettre('d4-3', 'Plume, il fait beau. Le soir, passe au bout du port : je te dirai une histoire de bateau.', 'd4/beau', 'd4/bateau'),
  lettre('d5-1', 'Plume, j\'ai encore trente gâteaux pour les vacances. Passe au four le matin !', 'd5/encore', 'd5/trente', 'd5/vacances'),
  lettre('d5-2', 'Ma petite Mila, au bord de la mer, il fait beau tout le temps. À mardi ! Tes parents', 'd5/temps', 'd5/parents'),
  lettre('d5-3', 'Plume, je suis un enfant, mais je cours vite ! Encore une course sur la place, le soir ?', 'd5/enfant', 'd5/encore'),
  lettre('d6-1', 'Plume, un cheval et un chien sont arrivés au port ce matin ! Va les voir, vite !', 'd6/cheval', 'd6/chien'),
  lettre('d6-2', 'Barnabé, ma chienne a trois petits ! Viens les voir chez moi : il fait chaud près du feu.', 'd6/chienne', 'd6/chez', 'd6/chaud'),
  lettre('d6-3', 'Plume, viens chercher une tarte chaude, le soir, sur la place. Et on va chanter !', 'd6/chercher', 'd6/chaude', 'd6/chanter'),
  lettre('d7-1', 'Plume, quand il fait froid sur le ponton, mets ton anorak. Passe à quinze heures !', 'd7/quand', 'd7/anorak', 'd7/quinze'),
  lettre('d7-2', 'Capitaine, qui se souvient de nous ? Nous avions quarante ans, un sac et un petit bateau.', 'd7/qui', 'd7/quarante', 'd7/sac'),
  lettre('d7-3', 'Plume, il y a un sac de lettres à la poste. Qui va m\'aider ? Passe quand tu veux !', 'd7/sac', 'd7/qui', 'd7/quand'),
  lettre('d7p-1', 'Plume, il y a un cadeau pour toi dans mon jardin, devant ma porte, rue de Mirabou. Passe le matin !', 'd7-plus/cadeau', 'd7-plus/jardin', 'd7-plus/devant'),
  lettre('d7p-2', 'Milo, tes tableaux sont dans ta chambre. Le plus beau est sur ton lit : ne mets rien dessus !', 'd7-plus/tableaux', 'd7-plus/chambre', 'd7-plus/beau', 'd7-plus/dessus'),
  lettre('d7p-3', 'Plume, il y a beaucoup de vent dehors ! Va bien voir si le bateau des loutres est attaché, au ponton.', 'd7-plus/beaucoup', 'd7-plus/dehors', 'd7-plus/bien'),
  lettre('d8-1', 'Plume, j\'ai perdu mes lunettes ! Elles sont par terre, au bout du port. Viens le matin !', 'd8/lunettes', 'd8/terre'),
  lettre('d8-2', 'Perle, je vais te demander une aide : mon chapeau est tombé à l\'eau. Tu peux l\'attraper ?', 'd8/demander', 'd8/attraper'),
  lettre('d8-3', 'Plume, j\'ai perdu une dent ! Elle est dehors, sur la place, près de la fontaine. Tu m\'aides ?', 'd8/dent', 'd8/dehors'),
  lettre('d9-1', 'Plume, une branche est tombée sur ma porte, rue de Mirabou ! Passe le soir, après le repas.', 'd9/branche', 'd9/apres'),
  lettre('d9-2', 'Margot, tu peux m\'apporter des nouvelles du port ? Pendant l\'hiver, je reste dans ma chambre.', 'd9/apporter', 'd9/pendant', 'd9/chambre'),
  lettre('d9-3', 'Plume, après le repas, viens à la poste : j\'ai un gros colis, trop lourd pour mes bras !', 'd9/apres', 'd9/bras'),
  lettre('d10-1', 'Plume, quelle journée ! Il y a un téléphone au port, sur les caisses. Va voir le matin !', 'd10/journee', 'd10/telephone'),
  lettre('d10-2', 'Capitaine, bonne année ! Dans mon cahier, j\'ai écrit toutes tes histoires de mer.', 'd10/annee', 'd10/cahier'),
  lettre('d10-3', 'Plume, ce soir, tu vas entrer dans la ronde, sur la place. Mets un faux nez !', 'd10/entrer', 'd10/nez'),
  lettre('m-456-1', 'Plume, il fait trop chaud pour un enfant. Après le repas, viens chez moi, à la poste, boire une eau froide !', 'd4/trop', 'd4/eau', 'd5/enfant', 'd6/chaud', 'd6/chez'),
  lettre('m-7-1', 'Plume, qui veut un tour de bateau ? Mets ton anorak et passe au ponton, devant le bateau des loutres, le matin.', 'd7/qui', 'd7/anorak', 'd7-plus/devant'),
  lettre('m-8910-1', 'Plume, pendant la journée, je vais attraper des poissons. Passe le soir, après le repas, devant ma porte !', 'd8/attraper', 'd9/pendant', 'd9/apres', 'd10/journee'),
  lettre('m-3610-1', 'Plume, pour la nouvelle année, la place sera belle. Viens chanter avec nous, le soir !', 'd3/belle', 'd6/chanter', 'd10/annee'),
]
