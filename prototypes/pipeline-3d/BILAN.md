# Bilan de la chaîne de production 3D

État au 20 décembre, 23 h. Tout est réuni dans la branche `claude/project-thread-va3m0f` : la chaîne,
la correction du regard et du bec, le vestiaire d'essai (détail dans `VESTIAIRE-ESSAI.md`), les
nouveaux mouvements et objets, l'étude du poids (`POIDS.md`). Ce bilan dit ce qui est fait et vérifié, et ce qui n'est pas commencé.
La même chose, avec la comparaison des rôles de Blender, est dans le document
« Chaîne de production 3D : bilan et rôle de Blender » (https://claude.ai/artifact/2wzdK6mKi54RvVx1yevggy).

## Ce que la chaîne sait produire

| Quoi | Comment | Mesure |
|---|---|---|
| Un personnage à partir de sa description | `atelier/personnages/<nom>.py`, environ 190 lignes | 50 à 60 s, 1,8 à 1,9 Mo, 30 000 triangles, 39 os, un seul tracé |
| Son visage | yeux qui regardent, paupières, mâchoire qui s'ouvre, sourcils, six expressions nommées | les mêmes noms pour tous |
| Une tenue peinte | une seconde image sur la même peau (pyjama de Barnabé) | 170 ko, aucune traversée possible |
| Une pièce portée | `atelier/pieces/<nom>.py`, 20 à 55 lignes, taillée sur les ancres du personnage ; huit existent (bonnet, pyjama en relief, casquette, lunettes, écharpe, sac à dos, sacoche, bottes) | 1 à 3,5 s, 130 à 210 ko |
| Un objet ou un meuble | `atelier/objets/<nom>.py`, 20 à 35 lignes ; sept existent (pomme, table, table basse, lettre, colis, chaise, boîte aux lettres) | moins d'une seconde, 2 à 106 ko |
| Dix-sept mouvements du corps | écrits une fois, refaits pour chaque personnage | repos, pencher, saluer, oui, non, joie, triste, hausser, étirer, sursauter, incliner, accroupir, montrer (gauche, droite), trépigner, balancer, mains derrière |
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

Résultats vérifiés sur les fabrications finales, tout réuni et tout refabriqué (20/12, 23 h) :

| | Barnabé | Plume |
|---|---|---|
| Seul, dans sa tenue d'habitude : 17 mouvements, 6 expressions, bouche, regard | 25 essais propres sur 25 | 25 sur 25 |
| Seul, avec chaque pièce du vestiaire d'essai | casquette, lunettes, sac à dos, bottes : 25 sur 25 ; écharpe 24 ; sacoche 23 | les six : 25 sur 25 |
| Tableau de la pomme | propre | propre |
| Neuf variantes du tableau | 8 propres | 7 propres |

Variantes refusées : pour Barnabé la grosse pomme (trop grosse pour une main) ; pour Plume la pomme
plus loin sur la table et la pomme devant elle (hors de portée de ses ailes courtes devant son corps
rond). Dans les trois cas le contrôle refuse le tableau, il ne laisse rien passer.

Les deux pièces en défaut sur Barnabé : l'écharpe, quand il ouvre grand la bouche tête baissée (la
mâchoire entre de 6,6 cm dans les pans : son menton entre déjà dans son buste sans écharpe) ; la
sacoche, avec deux des nouveaux mouvements (accroupi, le sac entre de 1,4 cm dans la cuisse ; mains
derrière le dos, le bras entre de 1,0 cm dans la sangle). Ces deux derniers défauts ne sont apparus
qu'en réunissant le vestiaire et les nouveaux mouvements, faits séparément : c'est le contrôle du
personnage seul, rejoué pièce par pièce, qui les a vus. Propre au contrôle ne veut pas dire beau :
sur Plume, la casquette est traversée par ses aigrettes, l'écharpe est énorme et les bottes sont
réduites à des bracelets (voir `VESTIAIRE-ESSAI.md`).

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
- **Le vestiaire** : l'essai est fait (six pièces, une par emplacement, `VESTIAIRE-ESSAI.md`). Une
  pièce coûte 30 à 55 lignes et passe d'un personnage à l'autre quand les corps se ressemblent. Il
  reste à enrichir les ancres (place disponible au cou, doigts de pied, ce qui dépasse de la tête),
  à faire éviter un bras aux pièces souples, et à corriger la sacoche de Barnabé sur les deux
  mouvements où elle le traverse. Rien du vestiaire du jeu n'a été converti.
- **Les gestes avec les nouveaux objets** : la lettre, le colis, la chaise et la boîte aux lettres
  sont fabriqués avec leurs points de prise déclarés (pince, deux mains, assise, fente), mais aucun
  geste ne s'en sert encore.
- **Le poids** : la page d'aperçu fait 10,2 Mo (4,3 Mo compressée) parce qu'elle contient tout le
  dossier `modele/`, vestiaire compris. Un allègement des modèles est essayé et mesuré (`POIDS.md` :
  Barnabé 1 807 ko vers 1 195 ko, contrôle identique), pas branché.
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
4. L'avis de Jérémie sur l'aspect de Plume en un seul maillage, et sur ses accessoires tels que la
   chaîne les taille aujourd'hui (casquette, écharpe, sacoche sont dans l'aperçu, avec leurs défauts).
