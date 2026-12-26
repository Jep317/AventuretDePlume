# Banc d'essai des personnages

Banc séparé du jeu et du film. Il sert à comparer trois façons d'animer les personnages de
l'aventure : pantin 2D articulé, 3D légère dans le navigateur, Godot. Rien n'est importé par
le jeu.

## Ce qui est commun aux trois pistes (`commun/`)

- `banc.json` : la pièce, les meubles, les objets et les lieux. Chaque meuble déclare ses
  volumes et ses points d'appui (où l'on s'assoit, par où on le tient, quelle surface reçoit
  un objet). Chaque objet déclare sa taille et sa prise.
- `scene-a.json` : la scène de la preuve A, écrite en intentions, sans aucune coordonnée.
- `matrice-c.json` : les remplacements de la preuve C.

Une piste lit ces fichiers et joue la scène avec ses propres moyens.

## Méthode de mesure (figée le 20 décembre 2026, à ne pas changer en cours de route)

La scène est rejouée en entier à 60 images par seconde. À chaque image, la piste écrit un
relevé dans le même format (`releve.json`), puis le même programme de contrôle le lit.

Pour une piste en volume (3D légère, Godot), le relevé contient, pour chaque image :

- les volumes affichés de chaque personnage : ventre, buste, tête, museau ou bec, bras,
  avant-bras, paume, chaque doigt, cuisse, jambe, pied, et chaque habit ou accessoire porté ;
- les volumes de chaque objet et de chaque meuble ;
- pour chaque main qui tient un objet : la position de la prise et celle de la paume ;
- pour chaque pied posé : sa position au sol.

Le contrôle calcule :

1. la profondeur de chaque traversée entre deux volumes qui ne sont pas voisins par
   construction, et sa durée ;
2. l'écart entre la paume et la prise tant que l'objet est tenu ;
3. le glissement d'un pied posé ;
4. les pieds sous le sol, les mains ou les pieds demandés hors de portée, les sauts d'une
   image à l'autre.

Pour le pantin 2D, le relevé contient les segments dessinés (longueur au repos et longueur
affichée), l'angle de chaque articulation, l'ordre des couches, la position de la prise et
celle de la main. Le contrôle calcule l'étirement des segments, les angles hors limites,
l'ordre des couches contre l'ordre déclaré par la pose, l'écart main-prise et le glissement
des pieds.

## Seuils (proposés dans l'étude, en vigueur tant que Jérémie n'en donne pas d'autres)

| Preuve | Réussie si |
| --- | --- |
| A | Aucune traversée de plus de 1 cm pendant plus de 0,1 s. Paume à moins de 0,5 cm de la prise. Pied posé qui glisse de moins de 0,5 cm. En 2D : aucun segment étiré de plus de 3 %, aucun ordre de couches faux. |
| B | 200 cibles pour la main autour du corps : aucune ratée (traversée, saut, pose cassée). Aucune coordonnée dans la scène. |
| C | Au moins 9 combinaisons sur 10 passent sans code particulier. |
| D | Le système n'est pas modifié pour le troisième personnage. Un objet du vestiaire se change sans toucher au personnage. |
| E | Sur le Redmi Note 11 : au moins 30 images par seconde avec 2 personnages et leurs ombres. Première image en moins de 3 s. |

Un chiffre bon ne garantit pas un geste naturel : chaque preuve se termine aussi par des
images et une courte vidéo, à juger à l'œil.
