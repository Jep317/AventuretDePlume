# Bilan de la chaîne de production 3D

État au 20 décembre, 22 h 30. Ce bilan dit ce qui est fait et vérifié, et ce qui n'est pas commencé.
La même chose, avec la comparaison des rôles de Blender, est dans le document
« Chaîne de production 3D : bilan et rôle de Blender » (https://claude.ai/artifact/2wzdK6mKi54RvVx1yevggy).

## Ce que la chaîne sait produire

| Quoi | Comment | Mesure |
|---|---|---|
| Un personnage à partir de sa description | `atelier/personnages/<nom>.py`, 150 à 175 lignes | 50 à 60 s, 1,5 Mo, 30 000 triangles, 39 os, un seul tracé |
| Son visage | yeux qui regardent, paupières, mâchoire qui s'ouvre, sourcils, six expressions nommées | les mêmes noms pour tous |
| Une tenue peinte | une seconde image sur la même peau (pyjama de Barnabé) | 170 ko, aucune traversée possible |
| Une pièce portée | `atelier/pieces/<nom>.py`, 20 à 40 lignes, taillée sur les ancres du personnage | 1 à 2 s, 130 à 140 ko |
| Un objet ou un meuble | `atelier/objets/<nom>.py`, 20 lignes | moins d'une seconde, 5 à 27 ko |
| Sept mouvements du corps | écrits une fois, refaits pour chaque personnage | repos, pencher, saluer, oui, non, joie, triste |
| Un geste avec contact | prendre un objet sur un meuble, le montrer, le reposer | le contrôle choisit lui-même la façon de faire en 20 à 50 essais (25 à 60 s) |
| Un contrôle sans navigateur | fabrication, personnage seul, tableau, variantes | 24 000 points de peau relus 60 fois par seconde de scène |

## Ce qui est reproductible : l'essai sur Plume

Plume a été fabriquée avec la même fabrique, **sans y toucher** : mêmes os, mêmes mouvements, mêmes
expressions, même code côté jeu. Le bonnet de nuit de Barnabé se retaille sur elle sans changer sa
description (il se pose plus haut et plus petit, entre ses aigrettes, parce que l'ancre de sa tête
dit la place libre).

Ce qu'il a fallu régler pour elle, dans SA description seulement :

- les doigts un peu plus étroits (le contrôle de fabrication a vu leurs peaux se souder) ;
- les sourcils sortis du masque (le contrôle de fabrication les a vus entièrement cachés) ;
- les épaules descendues de 3 cm (la tête frottait sur le haut de l'aile dès qu'elle tournait) ;
- `p.aisance` : elle lève les ailes moins haut, et plie au buste plutôt qu'au bassin.

Ce que Plume a révélé et qui a été corrigé **dans le code commun** (donc pour tous) :

1. un corps fait d'œufs emboîtés (la tête coiffe le corps, le haut des pattes est dans les plumes) :
   le contrôle reconnaît maintenant les parties emboîtées au repos et les traite comme des voisines ;
2. des membres plats (les ailes) : leur volume de contrôle a maintenant leur vraie forme ;
3. des doigts longs : ils ne passent plus sous un objet posé sur un appui ;
4. des bras courts devant un corps rond : le point où le personnage montre l'objet se rapproche
   jusqu'à être à sa portée, et reste au-dessus du meuble.

Résultats vérifiés sur les fabrications finales (20/12, 22 h 15) :

| | Barnabé | Plume |
|---|---|---|
| Seul : 7 mouvements, 6 expressions, bouche, regard | 15 essais propres sur 15 | 15 sur 15 |
| Tableau de la pomme | propre | propre |
| Neuf variantes du tableau | 8 propres | 7 propres |

Variantes refusées : pour Barnabé la grosse pomme (trop grosse pour une main) ; pour Plume la pomme
plus loin sur la table et la pomme devant elle (hors de portée de ses ailes courtes devant son corps
rond). Dans les trois cas le contrôle refuse le tableau, il ne laisse rien passer.

Une correction faite pour Plume avait d'abord cassé une variante de Barnabé (la recherche pas à pas
du plan, qui dépend de son point de départ, ne retrouvait plus un plan pourtant propre). Depuis, la
recherche essaie d'abord les plans qui ont déjà réussi ailleurs (`scene/plans-connus.json`, qui
s'enrichit tout seul) : les variantes de Barnabé se jugent en 12 à 18 s au lieu de 25 à 55 s.

## Les faiblesses de l'essai Barnabé (5 variantes en défaut sur 9)

**Défauts de structure, corrigés** :

- des constantes du geste réglées sur une seule scène : le geste n'en contient plus, tout ce qui
  varie est dans un plan de huit réglages choisi par le contrôle (« proposer puis contrôler ») ;
- pas de gestion de la portée : le plan peut faire avancer le personnage ou le pencher davantage,
  et le contrôle refuse le tableau s'il n'existe aucun plan propre ;
- un contrôle lié à la scène d'essai : il est maintenant générique (référence prise debout au
  repos, pièces portées comprises, voisinage déduit du squelette) ;
- des morceaux détachés retirés en silence à la fabrication : ils sont signalés ;
- regard fixe et bouche fermée : os des yeux, mâchoire à part ;
- vêtements fondus dans le corps : tenue peinte et pièces portées ;
- la chaîne souple du bonnet touchait la tête pendant deux images : marge élargie.

**Défauts particuliers, à traiter dans chaque scène** : un objet trop gros pour une main (la grosse
pomme reste refusée : il faudrait une prise à deux mains) ; un meuble trop haut ou un objet trop
loin pour un personnage (le contrôle le dit, on déplace l'objet ou on change de meuble).

**Limites acceptées, à regarder à l'œil** : les pliures aux articulations (mesurées, signalées
au-delà de 3 cm, jamais comptées) ; les doigts d'une même main entre eux ; la paupière contre
l'œil ; ce qui passe entre deux points de la peau ; les retouches de forme.

## Ce qui reste à construire

- **Le rôle de Blender pour le reste** (décors, mobilier, éclairages) : la comparaison est écrite
  dans le document de bilan. Recommandation, à confirmer par Jérémie : hybride. Tout ce qui est une
  chose avec une forme (personnages, pièces, objets, meubles, éléments de décor qui se répètent) se
  fabrique à l'atelier, avec sa fiche ; la mise en scène (placement, sol, ciel, lumières, ombres)
  reste dans three.js, décrite dans le fichier du tableau. La roue Blender utilisée n'a pas de
  moteur de rendu : pas d'éclairage précalculé par cette voie. Aucun décor n'a été fabriqué.
- **D'autres gestes** : seul « prendre, montrer, reposer » existe. Manquent tendre, poser ailleurs,
  prise en pince (lettre), prise à deux mains (colis), s'asseoir, marcher.
- **Le vestiaire** : deux pièces portées et une tenue peinte existent. Le coût par emplacement
  (yeux, cou, dos, pieds) n'est pas mesuré : fil Opus lancé puis mis en pause (branche
  `claude/project-thread-3cyso1`).
- **Plus de mouvements et d'objets** : fil Opus lancé puis mis en pause.
- **Le poids** : la page d'aperçu fait 6,4 Mo (2,9 Mo compressée) pour deux personnages ; la
  compression des modèles n'est pas branchée.
- Du bruit dans la peinture des plumes de l'aile gauche de Plume.
- **Corrigé le 20/12 (retour de Jérémie)** : le regard faisait partir les yeux chacun de son côté
  (chaque œil visait seul puis était borné seul ; les yeux de Plume s'écartent de 20° chacun).
  `Personnage.yeux()` calcule maintenant UNE direction depuis le milieu des yeux, bornée en douceur
  (côté au plus la marge de l'œil le moins libre, 0,4 rad maximum ; haut/bas 60 % de cela), et
  applique la même rotation aux deux yeux. « Suit du regard » saute d'un point à l'autre à distance
  de conversation au lieu de balayer de près. La bouche qui parle vient de `Personnage.parole(t)`
  (syllabes inégales, pauses), commune à tous. Le bas du bec de Plume est avancé sous la pointe
  pour qu'on le voie s'abaisser de face ; la fabrique peint l'intérieur de toute bouche d'un sombre
  par défaut si la description ne donne pas de couleur `bouche`. Vue « profil » ajoutée, vue
  « visage » reculée pour les petits personnages.
- **Aucun essai sur un vrai téléphone.**

## Ce qui empêcherait encore de commencer la production

1. Les gestes : un seul existe. Chaque tableau de l'aventure en demandera d'autres, et chacun est
   un travail de conception (une demi-journée à une journée), pas de la saisie.
2. La décision sur les décors (Blender ou three.js) n'est pas prise.
3. Rien n'est branché dans le jeu : ni le chargement des modèles, ni le poids sur téléphone.
4. L'avis de Jérémie sur l'aspect de Plume en un seul maillage (elle n'a encore ni casquette, ni
   écharpe, ni sacoche).
