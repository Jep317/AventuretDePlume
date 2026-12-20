# Vestiaire d'essai : ce que coûte un accessoire avec la chaîne

Six pièces portées, une par emplacement, écrites dans `atelier/pieces/` sur le modèle du bonnet,
fabriquées et contrôlées sur Barnabé, puis refaites sur Plume **sans changer une ligne des pièces**.
Rien n'a été converti du vestiaire du jeu.

Règle tenue : une pièce ne lit que les ancres (`p.info['ancres']`), les mesures (`p.mes`,
`p.WAIST`) et les formes du personnage (`p.parts()`, par leurs os communs). Aucun nom de forme ni
nombre d'un personnage. Les quelques nombres restants sont des proportions (« la tige monte à
mi-jambe ») ou des couleurs.

## Ce qui a été ajouté

- `atelier/pieces/_outils.py` (47 lignes, commun) : la surface d'un personnage lue sur ses formes
  (`peau`), et poser un point dessus (`sortir`, `poser`), un repère (`repere`). C'est ce qui permet
  aux sangles et aux bretelles d'épouser un corps sans connaître ses mesures.
- Trois ancres, dans `barnabe.py` et `plume.py` (8 à 13 lignes chacun) :
  - `yeux` : par côté, le sommet de l'œil paupière comprise, le regard, le haut, le rayon visible ;
  - `dos` : le milieu du dos sur le buste, sa normale, les rayons du buste ;
  - `pieds` : par côté, l'œuf du pied, la cheville, le genou, les rayons de la jambe.

## Le tableau

Temps de fabrication : 1 à 3,5 s par pièce. Contrôle du personnage seul avec la pièce
(`outils/personnage.ts`, 15 essais : 7 mouvements, 6 expressions, bouche, regard) : 26 à 31 s sur
Barnabé, 36 à 43 s sur Plume. Poids du `.glb` non compressé (gzip : environ la moitié).

| Pièce | Lignes | Barnabé : .glb, contrôle | Plume : .glb, contrôle | Défauts vus à l'œil |
|---|---|---|---|---|
| casquette (tête) | 28 | 160 ko, 15/15 | 160 ko, 15/15 | Plume : ses aigrettes passent à travers la casquette (le contrôle ne le voit pas : même partie « tête »). Barnabé : bord du dessus un peu ondulé. |
| lunettes (yeux) | 47 | 136 ko, 15/15 | 132 ko, 15/15 | Bonnes sur les deux. Sur Plume, les branches dépassent nettement de la tête large. Pas de volume de contrôle : rien ne vérifie la monture contre les paupières ou les sourcils. |
| écharpe (cou, 2 pans souples) | 41 | 136 ko, 14/15 | 140 ko, 15/15 | Barnabé : en « bouche grande ouverte, tête baissée », la mâchoire entre de 6,6 cm dans les pans (sans écharpe, son menton entre déjà de 8 cm dans le buste : c'est son corps sans cou). Plume : écharpe énorme, car son ancre « cou » a le rayon du buste (19,8 cm) et l'épaisseur en dépend. |
| sac à dos (dos) | 44 | 176 ko, 15/15 | 172 ko, 15/15 | Bretelles en V depuis le haut du sac, plutôt que parallèles. Sur Plume, sac petit pour son dos. |
| sacoche (corps, sac souple) | 54 | 200 ko, 15/15 | 204 ko, 15/15 | La plus réussie sur les deux. Il a fallu ramener le sac vers l'avant : à la hanche, la main gauche le traversait en se penchant (2,2 cm). |
| bottes (pieds) | 34 | 148 ko, 15/15 | 136 ko, 15/15 | Barnabé : bonnes après correction (le bas arrondi de la tige passait 3,4 cm sous le sol). Plume : ce ne sont plus des bottes mais deux petits bracelets ; ses doigts de pied restent dehors (l'ancre ne décrit que l'œuf du pied). |

## Ce qui manquait à la fabrique

1. **Des ancres à plusieurs niveaux.** La fiche n'écrit une ancre que sur un niveau : les ancres
   par côté sont donc écrites à plat (`sommetL`, `sommetR`…).
2. **Des ancres qui disent la forme, pas seulement un point.** `cou` n'a qu'un rayon : pour Plume
   (sans cou) c'est le buste, et l'écharpe triple. Il faudrait aussi l'épaisseur disponible. `pieds`
   ne décrit pas les doigts de pied d'un oiseau.
3. **Ce qui dépasse de la tête** (aigrettes, oreilles) : l'ancre `tete` de Plume dit déjà
   `large` et `evite`, mais la casquette ne sait pas encore s'en servir (la pièce n'a pas été changée,
   comme demandé).
4. **Les chaînes souples n'évitent que des œufs.** Le sac de la sacoche ne peut pas éviter un bras
   (une capsule) ; il a fallu le déplacer.
5. **Le contrôle ne voit pas une pièce contre sa propre partie** (casquette contre aigrettes,
   lunettes contre sourcils) : à regarder à l'œil.
6. Bug déjà corrigé par le fil de la chaîne (34a92bc) : une pièce sur un seul os faisait planter
   le contrôle de fabrication.

## En une phrase

Écrire un accessoire coûte 30 à 55 lignes et quelques minutes de calcul ; il passe tout seul
d'un personnage à l'autre quand les deux corps se ressemblent (sacoche, lunettes, sac à dos), et
casse visiblement quand la morphologie change (cou absent, pied d'oiseau, aigrettes) : ce sont les
ancres qu'il faut enrichir, pas les pièces.
