# Le poids de la page d'aperçu et l'allègement des modèles

Mesuré le 20/12 sur la branche `claude/project-thread-4glcsd` (Barnabé et Plume avec 17 mouvements
chacun, leurs pièces, six objets).

## Pourquoi la page est si lourde

`dist/index.html` fait **7,5 Mo** (3,2 Mo en gzip). Ce n'est pas un personnage, c'est TOUT le
dossier `modele/` :

- `src/main.ts` charge `../modele/**/*.glb` et `*.png` avec `import.meta.glob(…, '?inline', eager)` :
  chaque fichier fabriqué entre dans la page, qu'il soit montré ou non (Barnabé 2,3 Mo, Plume
  2,6 Mo, objets 0,24 Mo, pièces et tenues comprises) ;
- et il y entre **en base64**, qui grossit tout d'un tiers : 5,1 Mo de fichiers deviennent 6,8 Mo ;
- le reste (three.js, le code, les fiches) ne pèse que 0,7 Mo.

Dans un modèle de personnage (`barnabe.glb`, 1,8 Mo), tout est en flottants de 32 bits : poids de
peau 321 ko, positions 241 ko, normales 241 ko, mouvements 226 ko (17 clips, une clé par image et
par os), triangles 179 ko, coordonnées d'image 160 ko, os 80 ko. Chaque mouvement de la
bibliothèque coûte de 3 à 45 ko par personnage.

Dans le jeu, rien de cela ne serait en base64 ni chargé d'avance : chaque tableau ne lirait que
ses personnages et ses objets, en fichiers servis compressés. Le gros de l'écart est donc propre à
la page d'aperçu en un seul fichier.

## La quantification (essayée, NON branchée)

Chaîne essayée, avec `@gltf-transform/cli` 4.5.1, SANS `prune` ni `optimize` (ils enlèvent la peau) :

```sh
L="--vertex-layout separate"
npx gltf-transform quantize  barnabe.glb   b.q.glb   $L   # flottants → entiers 8 à 16 bits
npx gltf-transform sparse    b.q.glb       b.qs.glb  $L   # remet les retouches de forme en clairsemé
npx gltf-transform resample  b.qs.glb      b.qsr.glb $L   # (facultatif) enlève les clés inutiles des mouvements
```

`sparse` est indispensable : `quantize` seul rend denses les deux retouches de forme (272 points
chacune) et leur fait passer 0 → 329 ko, ce qui mange la moitié du gain.

| | Barnabé | Plume | en gzip (Barnabé) |
|---|---|---|---|
| fabriqué | 1 807 ko | 1 892 ko | 835 ko |
| quantize | 1 608 ko | 1 676 ko | |
| quantize + sparse | 1 283 ko | 1 326 ko | 574 ko |
| quantize + sparse + resample | 1 195 ko | 1 238 ko | 540 ko |
| page d'aperçu entière | 7,5 Mo → 5,8 Mo | | 3,2 → 2,7 Mo |

**Rien ne change** : `outils/personnage.ts` rejoué sur les deux personnages quantifiés (relus en
flottants par `gltf-transform dequantize`, voir plus bas) donne 25 essais propres sur 25 comme
avant, les mêmes amplitudes propres à toutes les articulations, des pliures à 0,3 mm près.
Écart des points de la peau : 0,06 mm au plus (après le changement d'échelle que la quantification
reporte sur le squelette), poids de peau 0,005, coordonnées d'image 0,0001.

**Attention** : les outils de contrôle (`src/controle.ts`) lisent les tableaux de la géométrie tels
quels (`attribute.array`). Sur un fichier quantifié ils se trompent (entiers normalisés) ou
plantent (données entrelacées, mise en page par défaut de gltf-transform). D'où la relecture en
flottants pour le contrôle. Si un jour on branche la quantification : contrôler les fichiers
fabriqués, puis quantifier seulement ce qui part dans la page ou le jeu ; ou bien faire lire la
géométrie à `controle.ts` par `getX/getY/getZ`. three.js lit ces fichiers sans réglage
(`KHR_mesh_quantization`).

Ce qui allégerait encore, sans rien perdre : ne mettre dans la page que les modèles montrés, ou les
charger à la demande (fichiers à côté au lieu de base64) ; c'est un choix pour la page d'aperçu,
pas pour la chaîne.

## Le décor du quai (21/12, lot A)

Page `quai.html` : 5,15 Mo avant le décor, 6,85 Mo après (gzip 2,05 → 2,59 Mo), pour 22 objets `quai_*`
(≈ 1,1 Mo de modèles, 25 ko d'images). Les plus lourds : la bitte, les paniers, les pots (anneaux et
boules) et l'île (136 ko). La page de l'arrivée prendra à peu près le même ajout quand elle chargera le décor.

## L'arrivée vivante (21/12, lot C)

Page `arrivee.html` : 8,3 Mo avant le décor du lot A, 10,0 Mo avec (gzip 3,5 → 4,1 Mo environ). Les modules
voix, caméra, vie et décor pèsent quelques ko ; le poids vient du décor. Elle s'ouvre sur un Pixel 7 émulé
sans erreur.

## La poste vivante et Ondine (21/12, lot D)

Page `tri.html` : 7,8 Mo avec le décor du lot B, 8,5 Mo (3,5 Mo gzip) avec la vie, la voix et les modules communs.
Page `arrivee.html` : 10,0 → 13,5 Mo (5,4 Mo gzip) avec Ondine (lot E). Les deux s'ouvrent sur un Pixel 7 émulé
sans erreur, mais c'est la limite : charger les modèles à côté de la page (au lieu du base64) avant le tableau suivant.

## L'allègement branché (21/12, pour toutes les pages)

La quantification n'est plus un essai : `vite.config.ts` allège à la construction (quantize sans `reorder` + Meshopt
pour les modèles, WebP sans perte pour les images de l'atelier) ; les fichiers fabriqués et les contrôles ne changent pas.

| page | avant | après | gzip avant → après |
|---|---|---|---|
| arrivee | 13,5 Mo | 5,6 Mo | 5,4 → 2,6 Mo |
| tri | 8,9 Mo | 4,0 Mo | 3,7 → 1,8 Mo |
| quai | 7,1 Mo | 3,0 Mo | 2,7 → 1,4 Mo |
| poste | 7,4 Mo | 3,4 Mo | 3,0 → 1,4 Mo |
| barre | 7,6 Mo | 3,4 Mo | 3,1 → 1,5 Mo |
| poste-decor | 8,0 Mo | 3,6 Mo | |
| atelier (index) | 21,6 Mo | 8,5 Mo | |

Un personnage : 1,9 Mo → 0,75 Mo (Plume). Dans l'arrivée, il reste 3,8 Mo de modèles et 1,3 Mo d'images (en base64) et
0,8 Mo de code. Le seul gain restant sans perte serait de sortir les modèles du base64 (fichiers à côté).

## La place et la rue (21/12, lot H)

Page `village` (deux lieux, 25 objets nouveaux, Plume) : 3,7 Mo, 1,7 Mo en gzip, après allègement.

## La boulangerie et le bout du quai (21/12, lot I)

Page `boulangerie.html` (neuve) : 2,58 Mo (gzip 1,14 Mo) ; la maison seule 7 300 triangles, 590 ko fabriqués.
Bout du quai : quatre objets `quai_*` de plus (jetée, filet, banc, corde : ≈ 400 ko fabriqués, 5 200 triangles).
Page `quai.html` 3,04 → 3,24 Mo (gzip 1,39 → 1,49) ; page `arrivee.html` 5,60 → 5,77 Mo (gzip 2,57 → 2,66), car elle
charge tout `quai_*`.
Port de nuit (lot TQ) : page `ponton.html` 3,10 → 3,28 Mo (gzip 1,37 → 1,45) avec la météo commune et sept objets `port_*`
(≈ 115 ko, 3 300 triangles ; la bâche ramenée de 2 960 à 550 triangles).

## La foule (24/12, lot FT de la fête)

Dessin d'une image, banc `outils/foule.cjs`, sans carte graphique : les millisecondes ne valent que comparées entre elles (le
meilleur de sept essais) ; triangles et mémoire des images de peau sont exacts. Décor de l'observatoire compris.

| ce qu'on montre | dessin | triangles vus | triangles des ombres | images de peau |
|---|---|---|---|---|
| le décor seul | 148 ms | 576 000 | 289 000 | 23 Mo |
| 20, tous en modèles entiers | 561 ms | 1 328 000 | 1 042 000 | 247 Mo |
| 29, tous en modèles entiers | 706 ms | 1 645 000 | 1 359 000 | 347 Mo |
| 10, selon la règle (4 entiers) | 270 ms | 797 000 | 454 000 | 84 Mo |
| **20, selon la règle** | **300 ms** | 877 000 | 454 000 | 112 Mo |
| **29, selon la règle** | **333 ms** | 949 000 | 454 000 | 137 Mo |
| 20, tous légers | 242 ms | 752 000 | 329 000 | 79 Mo |
| 29, tous légers | 266 ms | 824 000 | 329 000 | 104 Mo |
| 20, tous légers, ombres du décor figées | 212 ms | 752 000 | 0 | 79 Mo |
| **20, et la moitié du décor semé** | **188 ms** | 551 000 | 0 | 79 Mo |
| 29, pareil | 215 ms | 623 000 | 0 | 104 Mo |
| pour comparer : le pont d'aujourd'hui, à l'arrivée (11 personnages) | 368 ms | 984 000 | 635 000 | 182 Mo |

Calcul des poses (tout le monde fait le même grand geste) : 0,9 ms pour 20, 1,3 ms pour 29. Sur le fil, un personnage léger pèse
environ 0,27 Mo (modèle 0,18, image 0,09) au lieu de 0,7. Page d'essai : 12 Mo de fichiers.

Sur le vrai téléphone (Redmi Note 11, 24/12, selon la règle à quatre entiers) :

| ce qu'on montre | images par seconde | au pire | calcul |
|---|---|---|---|
| 29 habitants | 15 | 13 | 34 ms |
| 20 habitants | 17 | 14 | 29 ms |
| 10 habitants | 18 | 16 | 23 ms |
| le décor seul | 30 | 27 | 16 ms |

Seconde mesure, les allègements ajoutés un par un (même téléphone, 24/12) :

| ce qu'on montre | images par seconde | au pire | calcul |
|---|---|---|---|
| 20, dont quatre entiers | 17 | 14 | 30 ms |
| 20, tous légers | 22 | 17 | 29 ms |
| et ombres du décor figées | 22 | 20 | 27 ms |
| et décor à moitié semé | 23 | 20 | 27 ms |
| **pareil, dont deux entiers** | **23** | **21** | 26 ms |
| **pareil, 29 tous légers** | **23** | **18** | 31 ms |

## Ce qu'une image envoie, avant et après (24/12, « l'aventure plus fluide »)

Ombres comprises, à image égale (`outils/fluidite-exacte.cjs`).

| tableau | commandes | triangles |
|---|---|---|
| forêt des Murmures | 1 584 → 415 | 1 353 000 → 1 038 000 |
| pont du moulin | 374 → 170 | 1 612 000 → 1 341 000 |
| ponton | 233 → 113 | 840 000 → 584 000 |
| tempête au barrage | 220 → 154 | 628 000 → 572 000 |
| heure du bain | 164 → 71 | 824 000 → 606 000 |
| vide-grenier | 184 → 94 | 975 000 → 723 000 |
| horloge, à la rivière | 218 → 106 | 1 148 000 → 883 000 |
| danse de la fête | 62 → 54 | 343 000 → 349 000 |
