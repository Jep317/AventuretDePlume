# La chaîne de production 3D de l'aventure

Ce dossier fabrique les personnages, leurs vêtements, les objets et les meubles de l'aventure, les
contrôle, puis les donne à three.js. Il est indépendant du jeu : rien ici ne touche `src/`, et rien
n'est branché.

Il y a deux côtés, à ne pas confondre :

- **l'atelier** (`atelier/`, Python + Blender sans écran) : on y DÉCRIT une ressource dans un
  fichier, et un script la fabrique. Il ne tourne jamais dans le jeu ;
- **le jeu** (`src/`, TypeScript + three.js) : il lit les fichiers fabriqués, pose les
  personnages dans un tableau, joue les gestes, et sait se contrôler lui-même.

Entre les deux, pour chaque ressource, trois fichiers : `nom.glb` (la forme, le squelette, les
mouvements), `nom.png` (les couleurs) et `nom.json` (la **fiche** : tout ce que le jeu doit savoir
et qu'un fichier 3D ne dit pas : où sont les mains, où poser un chapeau, par où se prend un objet).

Le bilan (ce qui est acquis, ce qui manque) est dans [BILAN.md](BILAN.md). Le poids de la page et
l'allègement des modèles : [POIDS.md](POIDS.md).

## Installer

```sh
python3 -m venv ~/bpyenv && ~/bpyenv/bin/pip install bpy==5.3.1 numpy pillow scikit-image   # Blender sans écran (Python 3.13)
npm install                                                                    # three.js, vite, tsx
```

La roue `bpy` n'a ni Cycles (pas de rendu d'image), ni Draco, ni Meshopt. Les images de contrôle
sont donc faites par three.js dans Chromium (`outils/vues.cjs`).

## Les commandes

| Pour | Commande | Durée |
|---|---|---|
| fabriquer un personnage | `~/bpyenv/bin/python atelier/fabriquer.py personnage barnabe` | 1 min |
| fabriquer une pièce pour un personnage | `~/bpyenv/bin/python atelier/fabriquer.py piece bonnet_nuit barnabe` | 1 s |
| fabriquer un objet ou un meuble | `~/bpyenv/bin/python atelier/fabriquer.py objet pomme` | 1 s |
| tout refaire | `~/bpyenv/bin/python atelier/fabriquer.py tout` | 3 min |
| essayer un personnage seul | `npx tsx outils/personnage.ts barnabe [pièces\|aucune] [--detail]` : sans précision il porte sa tenue d'habitude (`p.pieces` de sa description) ; pour essayer une pièce du vestiaire, la nommer (`barnabe sacoche`) | 30 à 45 s |
| contrôler un tableau | `npx tsx outils/controle.ts scene/pomme.json [--plan] [--ecrire] [--detail]` | 30 à 45 s |
| contrôler les trajets dans la poste (porte, Margot, gestes près du casier) | `VOLUME=1 npx tsx outils/trajets.ts [--seulement entree,margot,mot,gestes]` | 4 min (45 s par étape) |
| rejouer les variantes d'un tableau | `npx tsx outils/variantes.ts scene/pomme.json` | 6 min |
| vérifier les types | `npx tsc --noEmit` | 5 s |
| construire la page d'aperçu | `npx vite build` (un seul fichier, `dist/index.html`) | 3 s |
| jouer un tableau avec le robot | `CHROMIUM=… node outils/jouer-arrivee.cjs` (ou `jouer-tri.cjs`) | 30 s |
| construire la page d'un tableau | `PAGE=poste npx vite build` (`dist-poste/poste.html`, seulement les fichiers du tableau) | 3 s |
| voir toute l'île du dessus, avec les écarts entre décors | `PAGE=survol npx vite build` (`dist-survol/survol.html`) | 5 s |
| prendre des images de la page | `node outils/vues.cjs dist/index.html /tmp/vues face 1.5` (voir l'en-tête du fichier) | 10 s |

Chaque fabrication finit par un **contrôle de fabrication** et sort avec le code 1 s'il trouve une
erreur. Les deux contrôles du jeu sortent avec le code 1 s'il reste une traversée.

## Les dossiers

```
atelier/fabrique/      la fabrique commune (ne dépend d'aucun personnage)
  base.py                formes (œuf, capsule, tore, boîte), peintures (uni, rayures, écailles…)
  ouvrage.py             ce que l'on décrit : Personnage, Piece, Objet
  atelier.py             la fabrication : peau, dépliage, peinture, squelette, poids, export
  mouvements.py          la bibliothèque de mouvements, écrite une fois pour tous
  verifier.py            le contrôle de fabrication
atelier/personnages/   une description par personnage (barnabe, plume, margot, ondine, rosalie, hector, capitaine, suzette ;
                       rongeur.py est une base commune appelée par mila.py, milo.py, lucie.py, lucien.py, augustin.py,
                       leo.py, lola.py, lili.py, lino.py, lulu.py, noisette.py, moka.py (écureuils), berenice.py (taupe),
                       anatole.py (marmotte), gisele.py, chevrette.py (chèvres : la base sert aussi hors rongeurs),
                       pepin.py (hérisson), ane.py, cheval.py, chien.py (les visiteurs du port) ;
                       mascotte.py est le gabarit des mascottes du vestiaire, par pistache.py, boulon.py, gribouille.py,
                       roussette.py, rubis.py, caramel.py, paillette.py ;
                       castor.py, par firmin.py, brindille.py, copeau.py ; perle.py est partie d'ondine.py)
atelier/pieces/        une description par vêtement en relief ou accessoire
atelier/objets/        une description par objet ou meuble
modele/<personnage>/   ce qui est fabriqué pour lui : lui, ses tenues peintes, ses pièces
modele/objets/         les objets et les meubles fabriqués
scene/                 les tableaux (nom.json), leur plan (nom.plan.json), leur contrôle
src/                   le côté jeu : personnage.ts, tableau.ts, prise.ts, controle.ts, juger.ts
outils/                les contrôles en ligne de commande et les captures
```

## Ranger le code (24/12, demande de Jérémie) : à lire avant d'écrire une page ou un robot

- **Un fichier, un but**, dit par sa première ligne. S'il faut « et aussi » pour le dire, il en faut deux. Vers 600 lignes, on
  se demande ce qui peut sortir.
- **Une page qui grandit se découpe par morceaux.** `tournee.ts` et `pont.ts` montent leur lieu, gardent l'état et l'image ;
  chaque jeu, voie ou moment a son fichier (`tournee-theatre.ts`, `pont-radeau.ts`). Le morceau exporte une fonction
  `monter…(page)` : il reçoit la page (`PageTournee`, `PagePont` : l'interface est dans `tournee-page.ts`, `pont-page.ts`) et rend
  seulement ce que les autres appellent. L'état se lit au moment où l'on s'en sert (`page.etat`), jamais recopié dans une constante.
  Un nouveau jeu du village commence donc par un nouveau fichier, et deux lignes dans la page.
- **Ce que les pages partagent est déjà écrit**, ne pas le recopier :
  `page.ts` (`$`, paramètres de l'adresse, erreurs, journal, bulle, plein écran), `polices.ts`, `temps-page.ts` (attendre, animer),
  `parole.ts` (dire une réplique), `courbes.ts` (`lisse`, le faux hasard : ne plus les réécrire dans chaque fichier), `chapitre.ts` (rideau, intertitre, barre, départ), `page-moteur.ts` (la page entière d'un chapitre).
- **Un robot** commence par `outils/robot.cjs` (options, navigateur, `verif`) ; un jeu annexe, par `outils/robot-annexe.cjs` (il ouvre
  la page, touche, choisit, attend, photographie, et dit ce que l'on voyait quand ça rate).
- **À la deuxième copie, on met en commun** ; à la première, non.
- **`export` seulement si un autre fichier s'en sert.** `npx tsc --noEmit` refuse une variable, un paramètre ou un import inutile.
  Deux exceptions : tout ce qu'exporte un `*.textes.ts` (les voix le lisent sans le nommer), et les fichiers que des outils lisent
  comme du texte (`farces.ts`, `voix.ts`, `paquets.ts`, `passages.textes.ts`, `pause.ts`) : chercher leur nom dans `outils/` avant d'y toucher.
- **Prouver qu'un rangement ne change rien** : compilation, tests, puis les robots des tableaux touchés, comparés à ceux d'avant. Un
  robot rouge après un rangement se rejoue avec la version d'avant : il était peut-être déjà rouge.

### Le plan du code (24/12)

Tout est dans `src/`, à plat : des outils et des essais lisent ces fichiers par leur nom. Le nom dit la famille.

| Famille | Fichiers | Rôle |
|---|---|---|
| L'enchaînement | `jouer.ts`, `enchaine.ts`, `reprise.ts`, `attente.ts` | charge les pages l'une après l'autre, garde la partie |
| Les pages du jeu | la liste `PAGES` de `outils/lien.cjs` (39) ; `page-moteur.ts` sert de base aux chapitres récents | montrent ce que dit le moteur (`src/adventure`, à la racine), lui renvoient ce que l'enfant touche |
| Les morceaux d'une page | `tournee-*.ts`, `pont-*.ts`, `horloge-*.ts` ; `fete-soir.ts` pour `fete-sommet.ts` | un jeu, une voie, un moment |
| Les lieux | `*-monde.ts` (le décor monté), `*-relief.ts` (la forme du sol) | sans histoire : la page du jeu et la page d'atelier montent le même |
| Les textes | `*.textes.ts` | ce qui est dit ou écrit et qui n'est pas dans les fiches du moteur ; les voix les lisent |
| L'image | `rendu.ts`, `camera.ts`, `tableau.ts`, `decor.ts`, `personnage.ts`, `vie.ts`, `marche.ts`, `matieres.ts`, `ombres.ts`, `regrouper.ts` | commun à toutes les pages : le toucher, c'est toucher tout le jeu |
| La lecture et les gestes | `lire.ts`, `etiquette.ts`, `panneau.ts`, `navigation.ts`, `farces.ts`, `voix.ts`, `relance.ts`, `gestes.ts`… | communs aussi |
| L'atelier | pages hors de `PAGES` : un décor seul (`quai.ts`, `halte.ts`, `hutte.ts`, `boulangerie.ts`…), un banc d'essai (`*-banc.ts`, `*-essai.ts`), la carte (`survol*.ts`) | jamais jouées par l'enfant, absentes du ★ |

- **Le sens des dépendances** : page → morceaux → lieux et communs. Une page n'importe jamais une autre page ; un commun
  n'importe jamais une page. Un seul cercle, sans danger : `vie.ts` et `marche.ts` (le corps et ses pas).
- **Les plus gros** : `tournee.ts` (2 800 lignes) et `pont.ts` (1 900). On en sort un morceau quand on doit y ajouter quelque
  chose, pas avant : chaque découpe demande de rejouer leurs robots.
- **Un décor d'atelier et sa page jouée** portent presque le même nom (`grottes.ts` et `grottes-jeu.ts`, `sommet.ts` et
  `fete-sommet.ts`) : la première ligne du fichier dit lequel est joué.

## 1. Décrire un personnage

Un personnage est un fichier `atelier/personnages/<nom>.py` avec une fonction `decrire()` qui rend
un `Personnage`. On n'y sculpte rien : on y pose des **mesures** et des **formes simples**, et la
fabrique les fond en une peau. Lire `barnabe.py` en entier avant d'en écrire un autre.

Dans l'ordre :

1. **Les couleurs** : `K = p.couleurs(poil='#9A9BA8', …)`.
2. **Le squelette**, par ses mesures en mètres : `p.bipede(cheville=, hanche=(écart, descente),
   cuisse=, jambe=, taille=, cou=, epaule=(écart, hauteur), bras=, avantbras=)`. Tous les
   personnages ont LES MÊMES NOMS D'OS (`hips, chest, head, upperArmL, foreArmL, handL,
   finger1aL…, thumbL, thighL, shinL, footL, jaw, eyeL, lidL, browL, earL, tail`) : c'est ce qui
   permet de rejouer les mêmes mouvements et le même code sur tous. Des os en plus sont permis
   (`p.os(nom, tête, bout, parent)`).
3. **Les formes** : `p.forme(E(nom, os, centre, rayons, …))` pour un œuf, `C(nom, os, a, b, ra, rb)`
   pour une capsule, `T` pour un tore, `Bo` pour une boîte, `Prisme` pour un contour étiré (un pignon). Chaque forme dit quel os la porte, sa
   couleur (`couleur=`) ou sa peinture (`paint=` : une fonction qui reçoit des points et rend des
   couleurs), et son rôle dans le contrôle :
   - `proxy='corps' | 'membre' | 'doigt'` : la forme est aussi un **volume** que le contrôle
     surveille. Sans `proxy`, c'est un détail (une mèche, un bouton) que l'on ne surveille pas ;
   - `partie=` : à quelle partie du corps elle appartient pour le contrôle (par défaut son os).
   Les formes d'un même morceau (`'corps'`, `'tete'`, `'machoire'`) sont FONDUES en une seule peau.
4. **Les mains** : `p.main(côté, style, paume=…, doigts=…)` : trois doigts à deux phalanges et un
   pouce, décrits par leurs écarts, longueurs et angles ouverts et fermés.
   **Un oiseau n'a pas de doigts (26/12)** : `plumes=dict(fond=, bout=, dessus=)` met à la place un bout d'aile
   (`Personnage._plumes` : trois grandes plumes qui se recouvrent, une petite devant qui sert de pouce, trois couvertures
   sur le dos de la main). Les os, les charnières et le rayon de prise ne changent pas : tout ce qui se tient en main se
   tient pareil. Chaque plume est un morceau à part (sinon la fusion les soude), pris sur le budget de triangles du corps.
   Les plumes ne dépassent pas la longueur des anciens doigts : 1 cm de plus et elles entrent dans la table et la manivelle.
   Pour Plume, Margot, Hector, Rubis et leurs copies du jeu ; à reprendre pour tout nouvel oiseau.
   Après un changement de Plume ou de Rubis : `outils/compagnons.ts` (exercices) et `outils/mascottes.ts` (lien ★).
   L'atelier dit maintenant combien de points de l'image servent à deux endroits de la peau (des taches) : au-delà de
   300, baisser `p.depliage` (50 pour les oiseaux à plumes).
5. **Le visage** : `p.oeil(…)` (une calotte de boule sur un os : il regarde ; une paupière sur
   charnière), `p.machoire(pivot, bout, ouverture, formes)` (un morceau à part : la bouche s'ouvre
   vraiment, l'intérieur est peint tout seul), les os `brow` et `p.sourcils()`, les os `ear`.
6. **Les retouches et les expressions** : `p.retouche('sourire', [(centre, rayon, déplacement)…])`
   déplace une zone de la peau ; `p.expression('content', retouches=…, sourcils=(haut, penché),
   paupieres=, machoire=)` mélange le tout sous un nom. Le jeu mélange ensuite les expressions.
7. **Les ancres** : `p.ancre('tete' | 'cou' | 'corps' | …, os, centre=, rayons=)` : où une pièce
   peut se poser. Une pièce se taille sur l'ancre, pas sur le personnage : la même description de
   bonnet va donc à une autre tête.
8. **Les amplitudes** : `p.amplitude(os, axe, de, à)` : jusqu'où une articulation tourne.
   `outils/personnage.ts` mesure ensuite jusqu'où elle reste réellement propre.
9. **Ce qu'il porte** : `p.tenues['pyjama'] = {forme: peinture}` (voir plus bas),
   `p.tenue_de_base`, `p.pieces = ['bonnet_nuit', …]`.
10. **Les réglages de ses mouvements** : `p.repos_bras`, `p.aisance`, `p.cou` (voir plus bas).

Ce que fait la fabrique, sans qu'on s'en occupe : fusion des formes (voxels), allègement,
dépliage, peinture de l'image (chaque point prend la couleur de la forme la plus proche), poids de
peau (chaque point suit les os des formes dont il est proche), paupières, intérieur de la bouche,
mouvements de la bibliothèque, fiche, fichier `.blend` retouchable à la main.

## 2. Vêtements et accessoires

Deux moyens, que l'on combine :

- **la tenue peinte** : `p.tenues['pyjama']` donne, forme par forme, une autre peinture. La
  fabrique sort une seconde image (`barnabe.pyjama.png`) pour la MÊME peau. Changer de tenue, c'est
  changer d'image : aucun coût, aucune traversée possible. Bon pour tout ce qui colle au corps
  (pyjama, maillot, motifs, plumage d'une autre couleur) ;
- **la pièce portée** : `atelier/pieces/<nom>.py`, fonction `decrire(p)` qui rend une `Piece(nom,
  p, emplacement)`. C'est un petit modèle à part (son `.glb`, son image, sa fiche), fabriqué POUR
  un personnage à partir de ses ancres et de ses mesures, qui reprend ses os par leur nom. Le jeu
  l'accroche au squelette du personnage (`personnage.porter(piece)`) sans refaire le personnage, et
  l'enlève de même. Bon pour tout ce qui a du relief (bonnet, col, boutons, écharpe, sac).
  Une pièce peut ajouter ses os (`a.os`) et déclarer une **chaîne souple** (`a.souple`) : la pointe
  d'un bonnet, un pan d'écharpe, qui pend vers le sol et s'écarte des volumes qu'on lui dit
  d'éviter. Ses formes marquées `proxy=` sont surveillées par le contrôle comme le corps.

Règle : une pièce se décrit avec les ancres et les mesures du personnage (`p.info['ancres']`,
`p.mes`, `p.membres`, `p.part('avantbrasL').rb`), jamais avec des nombres recopiés d'un personnage.
C'est ce qui la rend portable.

## 3. Les mouvements

`atelier/fabrique/mouvements.py` contient la bibliothèque. Un mouvement y est écrit UNE fois, en
poses sur le squelette commun, à partir des mesures du personnage : il est refait pour chacun à la
fabrication, pas recopié. Aujourd'hui : `repos` et `balancer` (boucles), `pencher`, `triste`,
`accroupir`, `montrerL`, `montrerR`, `derriere` (poses que l'on dose de 0 à 1), `saluer`, `oui`,
`non`, `joie`, `hausser`, `etirer`, `sursauter`, `incliner`, `trepigner`, `battre` (gestes). Leurs réglages
par défaut sont dans `AISANCE` en tête du fichier ; un personnage les change dans `p.aisance`.
Les pieds ne quittent jamais le sol (le jeu les y garde) : `trepigner` est donc fait par le bassin.

Pour en ajouter un : écrire ses poses dans `bibliotheque(p)` (partir de `N()`, la pose debout ;
tourner les os avec `_ajoute(pose, os, [(axe, angle)…], déplacement)` ; tout ce qui déplace le
bassin est multiplié par `k`, la longueur des jambes), refabriquer, puis
`npx tsx outils/personnage.ts <nom>` : le mouvement est joué image par image sur la peau, avec les
pièces portées, et doit sortir « propre ». Les réglages qui dépendent du corps (un bras court ne se
lève pas comme un bras long) vont dans `p.aisance`, pas dans le mouvement.

Un geste qui n'a besoin d'aucun réglage par personnage peut aussi s'apprendre dans la page, sans rien refabriquer :
`Personnage.apprendre` (voir « Les gestes de la fête »).

Dans le jeu, `personnage.mouvoir(t, couches)` pose le repos puis ajoute des couches
(`{nom, t}` pour un geste, `{nom, u}` pour une pose dosée). Les mains qui TOUCHENT quelque chose ne
sont jamais dans un mouvement : elles sont posées ensuite par cinématique inverse
(`poserMain`), sur la prise déclarée par l'objet.

## 4. Objets et meubles

`atelier/objets/<nom>.py`, fonction `decrire()` qui rend un `Objet`. Mêmes formes, même peinture.
Ce qui compte est dans la fiche :

- `o.prise('paume', 'paume', rayon=, centre=)` : par où et comment une main le prend ;
  genres déclarés (`paume`, `pince` et `fente` sont joués ; `deux-mains` pas encore) : `pince` (centre, axe de serrage,
  épaisseur, profondeur, approche : lettre, poignée), `deux-mains` (centre, écart, et pour chaque
  main son point et la direction de sa paume : colis), `fente` (centre, entrée, largeur, hauteur :
  boîte aux lettres) ;
- `o.appui('dessus', hauteur=, largeur=, profondeur=)` : une surface où poser des choses ;
- `o.info['pose']` : à quelle hauteur est son origine quand il est posé ;
- `proxy='objet' | 'meuble'` : les volumes surveillés.

`mode='assemble'` garde les formes telles quelles (arêtes vives d'une table) au lieu de les fondre.

## 5. Les tableaux

Un tableau est un fichier `scene/<nom>.json` : des meubles, des objets posés SUR un appui, des
personnages placés DEVANT un meuble avec leur tenue et leurs pièces, et un geste.

```json
{ "meubles": [{ "id": "table", "objet": "table", "en": [0, -0.7] }],
  "objets": [{ "id": "pomme", "objet": "pomme", "sur": "table", "en": [0.2, 0.11] }],
  "personnages": [{ "id": "barnabe", "modele": "barnabe", "tenue": "pyjama",
                    "porte": ["pyjama_relief", "bonnet_nuit"], "devant": "table", "recul": 0.3 }],
  "geste": { "qui": "barnabe", "fait": "prendre-montrer-reposer", "objet": "pomme", "main": "R" } }
```

Le geste (`src/prise.ts`) ne contient aucun réglage propre à une scène. Ce qui peut varier d'un
tableau à l'autre est rassemblé dans un **plan** de huit réglages (hauteur et côté par lesquels la
main arrive, vrille du poignet, coude, penché en plus, petit pas, part de la tête dans le regard,
hauteur où il montre). Le plan n'est pas écrit à la main : `--plan` fait essayer des plans au
contrôle, un réglage à la fois, et garde le premier qui ne traverse rien (« proposer puis
contrôler », `src/juger.ts`). Il essaie d'abord les plans qui ont déjà réussi dans d'autres tableaux
(`scene/plans-connus.json`, qui s'enrichit tout seul). Le plan retenu est écrit dans `scene/<nom>.plan.json` et rejoué tel
quel par le jeu. S'il n'existe aucun plan propre, le contrôle le dit : le tableau est à reprendre
(déplacer l'objet, le personnage, changer de main).

## 6. Les contrôles

| Quand | Quoi | Outil |
|---|---|---|
| à la fabrication | morceaux détachés, formes entièrement cachées, points sans os, os sans peau, peaux soudées entre deux os éloignés, image remplie ; **le pouce fermé à fond contre chaque doigt** (ouvert, à moitié, fermé), au rayon de la vraie peau (erreur au-delà de 2 mm) | `fabrique/verifier.py`, dans la fiche (`controle`) |
| avant de mettre en scène | chaque mouvement, chaque expression, la bouche, le regard ; jusqu'où chaque articulation reste propre | `outils/personnage.ts` |
| pour chaque tableau | la peau, point par point, à 60 images par seconde, contre les meubles, les objets, le sol, les autres personnages et les autres parties du corps ; la paume sur la prise ; les pieds ; les sauts | `outils/controle.ts` |
| pour savoir si ça se transporte | le même tableau avec l'objet ailleurs, plus petit, plus gros, l'autre main, le personnage plus loin | `outils/variantes.ts` |
| **en jeu, page jouable entière** | la peau de chaque personnage, à chaque image, contre la **vraie forme** de tout ce qui est solide (meubles, décor, objets, formes de la page) ; gros = échec, frôlement toléré | `src/sonde.ts`, robots avec `SONDE=dossier`, `outils/sonde-bilan.cjs` |

Le seuil est de 3 mm, même pendant une seule image. Le contrôle des tableaux garde aussi la
lecture commune du banc d'essai (`prototypes/banc-essai/outils/controle.cjs`) sur les volumes.

**Les objets minces** (lettre, carte, feuille : une demi-épaisseur sous 3 mm) ne peuvent pas être
jugés par ce seuil : un point de peau n'y est jamais enfoncé de plus de 2 mm. Jusqu'au 21 décembre,
la lettre n'était donc jugée par rien (« 0 traversée » à la poste, alors que la main de Plume avait
44 points de peau dedans à chaque image). Deux règles s'ajoutent, pour eux seuls (le seuil des
personnages ne change pas) :
- un point de peau compte dès qu'il est enfoncé de plus de la moitié de la demi-épaisseur (1 mm pour
  la lettre) ; c'est vrai pour tout objet, chacun a son seuil : 3 mm ou moins ;
- **une arête de la peau qui passe le plan du milieu** de l'objet, à l'intérieur de son contour, est une
  traversée : le doigt est entré jusqu'au cœur de la feuille, ou l'a traversée. Le défaut se lit
  « `plume : peau (handR) × lettre (tenu) (mince)` ». `OS=1 npx tsx outils/controle.ts …` dit en plus
  par quel os (quel doigt, le pouce).
Une pince propre (pouce d'un côté, doigt de l'autre) n'a aucune arête qui passe le plan : elle n'est pas
comptée. La lecture des volumes du banc entre une main et ce qu'elle tient reste écartée (la paume en
œuf est plus grosse que la pince), parce que la peau, maintenant, sait la juger.

Deux parties d'un même corps qui sont emboîtées l'une dans l'autre debout au repos (la tête de
Plume coiffe son corps) sont dites **jointes par construction** : le contrôle les trouve tout seul,
les annonce, et mesure entre elles des pliures au lieu de compter des traversées. Les membres
aplatis (une aile) sont lus à leur vraie forme par le contrôle de la peau ; le contrôle commun du
banc, lui, les voit ronds, et ce qu'il lit entre deux parties d'un même corps dont l'une est aplatie
n'est pas compté.

**Ce que le contrôle ne voit pas**, et qu'il faut regarder à l'œil : **les doigts d'une même main
entre eux, en scène** (ils sont voisins par construction : le contrôle ne les compare pas ; seul le
pouce fermé à fond est vérifié, à la fabrication : c'est ainsi qu'un pouce qui entrait de 19 mm dans
le doigt de Plume est passé inaperçu jusqu'à l'audit du 21 décembre) ; la paupière contre l'œil ; ce qui passe entre deux points de la peau ; les retouches
de forme (sourire) ; les **pliures** entre deux parties voisines (aisselle, coude, menton contre le
buste). Les pliures sont mesurées et signalées « à regarder » au-delà de 3 cm, mais jamais comptées
comme des traversées : à une articulation les deux peaux se fondent par construction.

### Les traversées en jeu : la sonde (22 décembre)

Jérémie, 21/12 : « Ta détection de collision laisse passer de trop grosses collisions trop souvent. Les petites ok,
mais là c'est trop gros et ce n'est pas la première. » Plume dans la table du grenier, dans la vitrine de la
boulangerie, à travers les boîtes de la rue ; le Capitaine dans son banc ; Plume et Margot dans la porte et le casier
de la poste ; Plume dans les objets du bout du quai.

**Pourquoi ça passait.** Trois trous, tous dans la chaîne, aucun dans un réglage :
1. *Le décor n'était jugé par rien.* Le contrôle ne voit que les volumes déclarés (`proxy=`) ; les objets de décor
   n'en ont pas (règle des lots A et B : « aucune forme surveillée, le contrôle ne le voit pas »). La table du grenier,
   la vitrine, les boîtes de la rue, le banc, la pièce de la poste étaient invisibles.
2. *Les pages jouables n'étaient jugées par personne.* `outils/controle.ts` rejoue un geste rangé (`scene/*.json`).
   Les marches, sauts, poses assises, livraisons, entrées par une porte se passent dans les pages (`tournee.ts`,
   `pont.ts`, `tri.ts`…) ; les robots ne vérifiaient que le déroulé (ce qui se touche, les répliques, les erreurs).
3. *Un volume simplifié n'est pas la forme.* Le casier est déclaré en un seul bloc « avec une fente » : le contrôle
   laisse passer tout ce qui suit la fente, même une main qui y entre de 10 cm.

**La règle.** Une page jouable n'est propre que si son robot, joué avec la sonde, ne relève **aucune grosse
traversée**. La sonde relit à chaque image tous les points de la peau de chaque personnage (os et formes appliqués)
contre la **vraie forme** de chaque chose solide de la scène : chaque morceau **fermé** d'un maillage (arêtes toutes
partagées, points confondus soudés). Un point est dedans si deux rayons en sortent un nombre impair de fois ; sa
profondeur est sa distance à la surface. Ce qui n'a pas d'intérieur (tapis, eau, sol, terrain, affiche, zones à
toucher invisibles, lueurs) n'est pas jugé.

| profondeur, même une seule image | verdict |
|---|---|
| moins de 5 mm | rien (un pied posé, une main qui touche) |
| 5 mm à 1,5 cm | **frôlement** : listé, toléré |
| 1,5 cm et plus | **grosse traversée** : la page est à reprendre |

Une paroi mince cache une grosse traversée derrière un petit chiffre : la profondeur ne dépasse jamais la moitié de
son épaisseur. À la halte, « 2 cm dans l'abri » était Plume passant à travers le mur (4 cm) pour aller au banc. Sur un
mur, une porte, une barrière, regarder le trajet, pas la profondeur.

```sh
PAGE=tournee npx vite build                                    # comme d'habitude
SONDE=/tmp/sonde CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-tournee.cjs
node outils/sonde-bilan.cjs /tmp/sonde --md /tmp/sonde.md        # la liste ; code 1 s'il reste une grosse traversée
npx tsx outils/sonde-essai.ts                                  # l'essai de la géométrie de la sonde (sans navigateur)
```

`SONDE_PART=0.4` : la sonde ne prend que 40 % du temps. Elle relit moins d'images, mais les longs robots (la nuit,
« Là-haut », le courrier) gardent leur allure et vont au bout. Une traversée d'une seule image peut alors lui échapper.

**Le pas fin (24 décembre).** Jérémie : « on trouve encore énormément de collisions, même après les passages ». Mesuré : un robot
joue 4 à 8 fois trop vite et la page dessine sans carte graphique, 2,5 à 5 images par seconde ; la sonde ne regardait donc
qu'une image par seconde de jeu, et un petit saut passait entre deux. Désormais `outils/relecture/collisions.sh <dossier> <voie…>`
avance de 0,1 s de jeu par image et ne dessine pas : dix images par seconde de jeu, pour le même temps de calcul, et un film de
chaque collision vue. Le résultat se trie dans l'onglet « Collisions » (« La page de relecture »). `SONDE=` reste l'essai rapide.
- Une chose de moins de 3 cm (planche, panneau) ne peut pas cacher 1,5 cm de peau : on mesure alors de combien le membre
  ressort des deux côtés (`transpercer`, `src/solides.ts`).
- Deux traversées à plus de 60 cm l'une de l'autre dans le même décor sont deux lignes, plus une seule.
- Un personnage réduit à un bras (`brasSeul`) n'est jugé que sur les points qui se voient.
- `collisions.sh` joue les pages d'`apercus/prologue`, pas `dist-*` : pour contrôler un changement avant `lien.cjs`, servir
  les pages neuves et donner leur adresse (`SERVEUR=http://localhost:8123/`).
- `collisions.sh` pose `HEROS=plume` : le robot sert alors `apercus/prologue`, même si `dist-*` existe. Sans `SERVEUR`, on rejoue
  l'ancien jeu et l'on croit la correction sans effet. Un relevé donne aussi `place` ([x, z, lacet]) : d'où le personnage touchait.
- Un lieu piloté (`LieuPilote.sautiller`) écarte Plume de ceux qui sont là, comme la tournée ; le but, lui, ne bouge pas. Pour un
  jeu avec quelqu'un d'une rangée serrée, c'est lui qui vient au bout de la rangée (Lino, au pont) : Plume n'y entre pas.
- Deux qui partent du même sentier : le premier a de l'avance (le sommet). Une porte étroite se passe à pied (`parLesPoints`).
- `vie.retenue.set('battre', 0)` ne replie pas les ailes d'un VOL : dans un passage étroit, aller à pied (`enRoute(…, { vole: false })`).
- Déplacer un habitant peut le mettre derrière une pancarte ou une flèche, qui ne se touche plus : rejouer le robot du lieu jusqu'au bout.
- Leçons du 24/12 : pour changer de maison dans la rue, passer par la chaussée, jamais au ras des boîtes ; ne pas pivoter sur une caisse à côté d'une autre.
- Leçons du 26/12 : le but d'un trajet n'est jamais déplacé par `contourner`, c'est à la page de l'arrêter assez loin (ailes
  ouvertes : 60 cm). S'asseoir plus haut que ses pattes n'arrivent (un banc) : `asseoir` ne sait que descendre le bassin, il faut
  d'abord sauter dessus (`bondir` avec un `lacet`, puis `asseoir` à la hauteur 0). Une pancarte se plante hors des chemins de sortie.

Un robot ne mesure un écran qu'une fois ses animations finies (`getAnimations`, outils/fin-journee-robot.cjs) : un dessin
agrandi un instant pendant qu'il se colle faisait dire, de temps en temps, que le carnet débordait.
À la main : `#sonde` dans l'adresse d'une page, puis `sonde.rapport()` dans la console. Chaque ligne dit qui (et
l'os le plus enfoncé : la main, la cuisse), dans quoi (l'id du meuble, ou `decor` pour la pièce), la profondeur, le
nombre d'images, le moment de la page (lieu, moment du moteur) et l'endroit (monde).

**Ce que la chaîne fait d'elle-même depuis (22/12)** :
- *La queue se range* (`Personnage.rangerQueue`, appelé par `pendre()`, donc par `vivre()` et les gestes) : une queue
  rigide passe derrière le personnage, là où l'on ne regarde pas en le plaçant (Mila sur son seuil, Lucien à sa
  fenêtre, Margot devant les caisses, le Capitaine et Barnabé assis). Si sa peau entre de plus de 5 mm dans un meuble
  ou le décor proche (2 m), elle se relève et s'écarte du plus petit tour qui l'en sort. Le tableau lui donne ses
  obstacles (`Tableau.monter`, solides des meubles) ; sans image (contrôle sans navigateur), rien ne change.
- *Le chemin contourne* (`contourner` de `navigation.ts`) : chaque point d'un trajet en petits sauts, sauf le départ
  et le but, est poussé hors de l'empreinte au sol de ce qui se dresse entre 8 cm et 1 m, gonflée de 22 cm (la
  demi-largeur de Plume). La tournée s'en sert pour tous les trajets de Plume ; une page qui fait marcher quelqu'un
  le passe à son `Sautiller` (`contourner(points, solidesSous(meubles))`). Les lieux de « Là-haut » aussi depuis le 23/12
  (`lieu-pilote.ts`) : sur un terrain qui monte, on lui donne `sol` ; `solidesDuLieu` (envolee.ts) rend ce qui est solide
  et visible dans une scène entière.
- *Le bras se retient* (`Personnage.rangerBras`, appelé par `pendre()`) : pendant un geste libre de la bibliothèque (joie,
  hausser, s'étirer, saluer, sursauter, battre des ailes, en vol compris…), si la main ou l'avant-bras entre de plus de 5 mm dans un meuble proche, ce bras
  seul revient vers sa pose sans le geste, du moins qu'il faut. Barnabé dans le casier (8 cm) et Hector dans sa boîte
  (11 cm) : sous 1,2 cm. Un geste qui vise (donner, montrer, poser) n'est pas touché ; un geste libre nouveau s'ajoute à
  `GESTES_LIBRES`. Les ailes d'un oiseau se serrent d'elles-mêmes contre lui là où c'est étroit (`repliAiles`, 24/12), geste
  ou pas, du moins qu'il faut : une porte, une trappe, deux caisses. Il suffit que la page donne `obstacles` à Plume ; elle ne
  l'a pas d'office quand elle est montée à part de son décor (tournee.ts, horloge-gare.ts : on le lui donne à la main). Serrée,
  elle fait encore 60 cm : passage plus étroit, ailes jointes devant elle (`joindreAiles`, deux-mains.ts : pont, portillon des jeux), 44 cm. Trou à sa taille :
  un saut `aplomb` (vie.ts), qui monte et tombe tout droit. Un objet qu'elle tient se suit dans SON repère (pont.ts, la
  corde) : suivi dans le monde, il lui passe à travers dès qu'elle se tourne.
- *Ce qui va dans ses ailes s'arrête devant elle* (26/12) : viser `versMonde(0, 0.4, 0.36)`, jamais `racine.position` plus un
  peu : un coquillage, une roue y entraient dans son ventre ou sa tête. Une feuille vue de la tranche s'avance de sa
  demi-largeur (`horsDuVentre`, pont-grenier.ts). Qui porte (`porter.ts`) se redresse avant que l'objet passe sous sa tête.
- *Trois vues par Jérémie en jouant* (26/12, rue de Mirabou). Les obstacles donnés à Plume sont ceux de TOUS les décors visibles :
  le mur de la poste est dans la place, et elle y entrait depuis la rue. Une main qui porte un papier se penche AVEC lui, doigts à
  plat (`fermer` à 0), et le papier ne paraît qu'une fois la main là (`imageEnveloppe`, tournee.ts). Un enclos se passe à pied,
  ailes jointes, à 35 cm de la barrière, sans rien poser sur ce passage (le ballon y était). Mesurer TOUTE la livraison, pas un seul geste.
- *La place où l'on s'arrête est libre* (`placeLibre` de `navigation.ts`) : devant une chose touchée, dehors, Plume recule
  jusqu'à ce que son corps, ailes au repos (36 cm), ne touche plus rien de solide.

**Les règles, pour qu'elles arrivent moins** (chaque fil 3D, à chaque nouveauté) :
1. *Une page jouable n'est finie que quand son robot, joué avec `SONDE=`, ne relève aucune grosse traversée « vue »
   (à l'écran, pas cachée)* ; les grosses traversées « hors champ » sont dites dans le compte rendu. Regarder les
   images `images/` : elles montrent l'instant exact, un rond rouge sur le point.
2. *Un robot touche tout ce qui se touche* : ce qu'il ne joue pas n'est jugé par personne.
3. *Un trajet ne se trace pas à travers le décor* : `contourner` le corrige, mais un chemin déclaré (`chemin` d'un
   lieu, `acces`) passe à 25 cm au moins de tout meuble ; une sortie par une porte passe par le milieu de l'ouverture.
4. *Une place se pose sur la vraie surface* : seuil, assise, fenêtre, place devant une chose (`o.place`, `places.plume`)
   se règlent sur le dessus et le devant réels de la forme, avec la place de la queue derrière ; jamais « devant le
   centre » d'une façade (le centre est dans la maison).
5. *Ce dans quoi une main entre a un vrai creux* (case du casier, boîte aux lettres, tiroir) ; sinon la main s'arrête
   sur la face : la prise (`fente`, `pince`) se déclare à la surface, pas au cœur du volume.
6. *Un geste près d'un meuble se place depuis la main au repos et le devant réel du meuble* (règle de la barre
   d'Ondine), jamais à l'œil depuis une vue de face : de face, un bras dans un casier ne se voit pas.
7. *Un personnage ne traverse pas un objet pour le prendre ou le poser* : s'il doit aller derrière, il en fait le tour
   (chemin), et ce qu'on lui tend vient à lui.

- *Pour chaque nouveau robot* : `await require('./sonde.cjs')(p, '<nom>')` juste après `newPage`. Tous les robots
  `jouer-*.cjs` l'ont.
- *Pour chaque nouveau décor ou meuble* : rien à faire, la sonde lit sa forme. Un meuble qu'on doit pouvoir
  « entrer » (une case, une boîte aux lettres, une porte) doit avoir un **vrai creux** dans sa forme, pas un creux
  peint : sinon la main qui y entre est (justement) une grosse traversée.
- *Un personnage assis* : la cuisse s'enfonce dans le coussin si l'assise est mal placée ; la place (`o.place`) se
  règle sur le dessus réel du siège, pas sur son volume.
- *Ce que la sonde ne voit pas* : deux bras qui se croisent, les propres parties d'un personnage (c'est
  `outils/controle.ts`) ; un terrain ouvert (Plume qui entrerait dans une colline) ; ce qui passe entre deux points
  de la peau (un doigt fin à travers une planche très mince) ; ce que le robot ne joue pas (chaque chemin pas joué
  n'est pas jugé : un robot qui joue tout ce qui se touche juge tout).

**Un personnage contre un autre** (Jérémie, 22/12, Plume collée à Rosalie : « ils sont trop près » ; `src/ecart.ts`) :
- *Le contrôle.* La sonde relève aussi, quatre fois par seconde, deux personnages qui se TRAVERSENT (un point de l'un entré
  de 2,5 cm ou plus dans le tronc ou la tête de l'autre) et deux personnages ARRÊTÉS TROP PRÈS (moins de 12 cm entre les
  corps, bras et queue non comptés). `sonde-bilan.cjs` en fait deux listes, avec les images `images/*--pres--*`.
  `ECARTS=1 SONDE=dossier node outils/jouer-X.cjs` ne fait que cela : presque gratuit, il suit même la nuit et Là-haut.
- *La cause.* Un recul écrit à la main (0,5 m) valait pour une souris comme pour une ourse, et la place « devant la boîte »
  ignorait qui se tenait à côté. `recul(a, b)` donne la distance pour se parler d'après la carrure des deux (fiches) ;
  `ecarter(points, moi, gens)` pousse un trajet, but compris, hors du tour de ceux qui sont là. La tournée s'en sert pour
  tous les trajets de Plume ; une page qui fait marcher quelqu'un vers quelqu'un fait de même.
- *Ce qui reste voulu* : assis côte à côte, un câlin, un objet porté à deux. Regarder l'image avant de corriger.
- quand l'un monte à bord (ou passe une porte) là où un autre attend, l'autre s'écarte D'ABORD, puis l'on passe (`embarquer`,
  src/bateau.ts) ; deux places voisines d'une fiche (`o.place`) se comptent avec `recul` aussi (carrefour des grottes).
  Les passages des mascottes se mesurent : `SONDE=dossier ECARTS=1 HEROS=rubis node outils/jouer-passages.cjs horloge`.
- *Le pont et le radeau (23/12).* Les trajets de Plume sur la rive passent par `ecarter`. Là où la place manque, on règle
  la scène, pas la distance : sur le passage du pont, une personne descend pour laisser passer l'autre, et Plume garde ses
  ailes (`vie.retenue`, 0 pour « battre » : le petit saut la lit aussi) ; un porteur choisit son côté par `par` (dernier
  point : de ce côté-là il pose), et un tas qu'on remplit depuis la berge commence par le bord le plus loin.

**Bilan de la nuit du 22/12** (base ★ w4beqs 3a3bf2a, 17 robots ; grottes et bateau exclus, leurs robots échouent déjà
sans la sonde). Avant : 118 grosses dont 93 vues. Après : 112 grosses dont 32 vues (la nuit compte désormais ses
quatre pages à part ; listes et images dans les fichiers du projet, `aventure/traversees/`). *Généralisé* : la sonde,
la queue qui se range, `contourner`. *Propre aux scènes* : Margot sur sa caisse, Copeau et les castors de la tempête.
*Reste* : surtout des places et des gestes (casier et porte de la poste, boîtes de la rue, pont, banc du bout du
quai, castors autour des huttes) ; les « hors champ » profonds (Lucien dans sa maison, queues dans les murs) ne se
voient pas mais disent une place fausse. *Ce qui a coûté* : savoir ce qui est « vu » (le rayon depuis la caméra, le
solide qui se cache lui-même) et faire rejouer à chaque robot un état où les voisins sont figés.

**Les dix dernières grosses traversées visibles (22/12), et ce qu'elles apprennent** :
- *Une ouverture où l'on entre est un vrai creux.* La bouche des grottes était bouchée par deux œufs noirs pleins :
  Mamie Bérénice sortait à travers (64 cm). C'est maintenant une coque vue du dedans (`o.coque`, faces retournées),
  le terrain y est noir, rien n'y est semé, et le personnage s'assombrit en s'enfonçant (`ombrer`, grottes-jeu.ts).
- *Une pièce basse se règle sur la tête, pas sur les pieds.* Au grenier, l'oreille de Plume passait dans la pente du
  toit : toit relevé de 30 cm, table rétrécie, un chemin par morceau de plan (`CHEMINS_G`, pont.ts) et des sauts bas.
- *Compter 60 cm de chaque côté de Plume* (ses ailes s'ouvrent en sautant) : à bord d'un bateau, la mettre du côté du
  large ; descendre d'un ponton par son bout ; faire glisser un bateau en biais, pas au ras des pieux.
- *Un objet posé au sol (plan, corde) a sa place à lui* : personne ne s'arrête dessus.

**La nuit, « Là-haut » et le courrier (23/12), sondés pour la première fois** :
- *Une hauteur en l'air se compte depuis les pattes* : un oiseau de 90 cm posé « à 1,18 m » avait la tête dans une poutre
  (dessous à 1,80 m). Entre deux poutres et sous 1,90 m, il plane à 0,92 m au plus.
- *Une ouverture plus basse que l'oiseau se passe allongé* : `couche` d'un passage (voler.ts), la fenêtre de la poste.
- *Celui qui se tourne vers quelqu'un tend les mains de ce côté-là* : Copeau, posé derrière les fagots et tourné vers
  Plume, avait les mains dedans. Regarder ce qu'il y a DEVANT lui une fois tourné, pas seulement sous ses pieds.
- *Un robot n'attend pas une étape qui passe toute seule* : le coffre de la fin de journée s'ouvre seul (1,2 s en accéléré) ;
  sous la sonde, le robot le manquait et s'arrêtait à la fin de la nuit. Il accepte maintenant le coffre déjà ouvert.

## 7. Mettre un personnage dans un tableau du jeu

```ts
const res: Ressources = …                        // d'où viennent les fichiers (outils/ressources.ts pour le disque)
const T = await Tableau.monter(def, res)         // lit les .glb, .png, .json ; pose tout le monde
const b = T.persos.get('barnabe')!
b.mouvoir(t, [{ nom: 'saluer', t }])             // la bibliothèque
b.exprimer({ content: 1 }, { machoire: 0.3 })    // le visage, la bouche qui parle
b.yeux(point)                                    // le regard
b.poserPieds(); b.pendre()                       // les pieds restent au sol, ce qui pend retombe
await b.porter(await Piece.lire(res, 'barnabe', 'bonnet_nuit')); b.retirer('bonnet_nuit')
```

À chaque image, dans cet ordre : `mouvoir`, le geste s'il y en a un (`geste.poser(t)`),
`poserPieds`, `exprimer`, `yeux`, `pendre`. `src/main.ts` est l'exemple complet (la page d'aperçu).
La page d'aperçu a deux modes. **Scène** : le geste de la pomme, avec le vestiaire à mettre ou enlever (non contrôlé hors de la tenue de nuit). **Atelier** : les 17 mouvements (un par un ou « Tous à la suite »), le vestiaire d'essai, les objets posés à côté (vue « Large »), expressions et tenues. Les objets ne sont pas manipulés : seul le geste de la pomme existe.

## 8. Les gestes à plusieurs et la pince (premier tableau réel : la poste)

`src/gestes.ts` rassemble ce qui sert à tous les gestes : l'interface `Geste` (un geste dit, à chaque
image, quelles mains tiennent quoi, et les objets qui passent par une ouverture) que juge
`src/juger.ts`, la **pince** (`Pince`), `atteindre` (de combien se pencher), `chemin` (la courbe d'une
main libre) et les fonctions de temps. `src/donner.ts` est le geste « donner, glisser » : un
personnage tend un objet plat tenu en pince, un autre le prend par l'autre bout et le glisse dans une
fente. Le tableau `scene/poste.json` le joue ; sa page est `poste.html`.

- **La pince** se calcule une fois par main et par épaisseur, au repos, depuis la fiche : la chose
  plate est serrée entre le bout du pouce et le côté du doigt le plus proche (une main de dessin
  animé n'a pas de bouts qui se rejoignent). Elle compte avec le rayon de la **vraie peau** des doigts
  (`rPeau`, mesuré par l'atelier), pas celui des formes. Son choix suit une règle fixe, la même pour
  tous : parmi les fermetures qui laissent juste l'épaisseur entre le pouce et le doigt, (1) celle où
  la chose entre le plus dans la main sans qu'un doigt, le pouce ou la paume passe de l'autre côté,
  (2) puis la plus proche du bout du doigt, (3) puis la plus douce. Les autres doigts se ferment
  autant que celui qui serre, sauf s'ils passeraient au travers. Si la main ne peut pas prendre la
  chose aussi loin que la prise le dit, elle la prend plus près du bord (`Pince.fond`, et le point
  serré avance d'autant) ; sous 5 mm, `Pince.gene` dit pourquoi : c'est la main qui est à reprendre.
  `Pince.main(point, axe, entre)` dit où poser la paume ; `Pince.serre()` relit où les doigts serrent
  vraiment. `Pince.depasse` : de combien les doigts dépassent le point serré.
- **Le tour de la chose dans la main** (autour de la mâchoire) n'est pas dit par la pince : le geste
  essaie cinq tours et les deux sens de serrage, et garde celui qui plie le moins le poignet, à la
  remise et (pour le receveur) à la fente (`donner.ts`, `TOURS`).
- Une pince **s'ouvre par le pouce** : les doigts restent où ils serrent, et la main arrive dans le
  plan de la chose (avant, 2 cm au-dessus : les doigts du dessous traversaient la lettre en se posant).
- **Placer un personnage** sans meuble : `"en": [x, z], "lacet": a` (0 : tourné vers le spectateur) ;
  l'avance d'un plan le fait aller droit devant lui, selon son lacet (corrigé le 21/12 : elle allait sur z
  monde, de signe contraire à la place « devant » un meuble).
- **Une fente** : `o.prise('fente', 'fente', centre=, entree=)`. L'objet y entre selon l'entrée ; tant
  qu'il y est, le geste le dit (`passages`) et la paire objet-meuble n'est pas jugée par les volumes
  (l'ouverture n'existe pas dans les volumes du meuble).
- **Passer un objet** demande deux prises en pince : on prend les deux plus éloignées (13 cm sur la
  lettre), sinon les mains se cognent.
- **À plusieurs**, chaque défaut du contrôle dit de qui est la peau (`plume : peau (handR) × boite`).
- Le contrôle de la peau juge seul ce que le contrôle commun du banc lit trop gros : une main contre
  l'objet qu'elle tient (la paume en œuf englobe la pince) et une aile contre un objet (lue ronde).

**Mettre en scène** (ce qui a coûté le plus) : personne ne pivote ni ne marche, donc tout doit être
à portée de bras depuis la place de chacun, et à la portée du plus petit. Pour Plume (épaule à
0,48 m, bras de 0,31 m, grosse tête basse) : ce qu'elle prend et la fente doivent être sur le côté
de la main qui sert, un peu devant, juste au-dessus de l'épaule ; plus haut, son bras passe devant
son visage. Méthode qui a marché : placer le personnage le plus contraint, puis les meubles et
l'autre personnage par rapport à son épaule (« à droite de 20 cm, devant de 18 cm »), et faire
juger chaque placement par le contrôle entier (`outils/controle.ts`, 30 s). (Le « contrôle rapide,
une image sur quatre » cité ici avant le 21 décembre n'existe dans aucun outil.)
Le donneur tend de la main qui est du côté du receveur (Barnabé, à gauche de Plume, tend de la main
gauche).

## 9. Les matières du décor : la charte (21/12, PROPOSÉE, attend le oui de Jérémie)

Jérémie (21/12 22 h 03, aux grottes) : « les textures sont plus nombreuses mais pas forcément harmonieuses ». Inventaire
au 21/12 : 687 teintes différentes écrites en dur dans `atelier/objets/*.py` et `src/*.ts`, dont 107 verts, 190 bruns,
124 gris et blancs ; chaque relief recopie ses tons (`grottes-relief.ts`, `riviere-relief.ts`, `_hutte.py`), chaque objet
invente les siens, et quatre peintures de pierre ou de bois coexistent (`_grottes.roche`, `_poutres.bois_vieux`,
`_village.planches`, `_quai.lattes`). Ce qui se voit (captures des grottes et de la halte) : trois registres mélangés
dans une image (terrain à facettes en patchwork de deux tons contrastés, roche peinte à grain serré et lichens en
points, rochers posés tout bruns et sombres, feuillus vert citron à côté de buissons vert sombre). Planche :
`/mnt/project-files/aventure/textures/charte-matieres.jpg`.

**Les règles** (tout décor, tout objet du décor ; les personnages et le vestiaire gardent leur grain à eux) :

1. **Une palette, des rampes.** `scene/palette.json` : une famille par matière (herbe, feuillage, sapin, terre, pierre,
   bois, planche, bouleau, sable, eau, neige, toit, fleur), quatre tons de l'ombre au clair. Une matière naturelle prend
   ses tons là, par `ton(famille, k)` (TS : `src/matieres.ts` ; atelier : `atelier/fabrique/matieres.py`). Pas de nouvel
   hex pour une pierre, une herbe, un bois. Les objets fabriqués par les habitants (volets, enseignes, étals) gardent leurs
   couleurs à eux, mais leurs bois et leurs pierres viennent de la palette.
2. **Un seul registre : facettes douces.** Les formes sont à facettes ; les couleurs sont de grandes taches douces
   (20 cm à quelques mètres selon la taille de l'objet). Le détail d'un décor vient de la **forme** (plus de pièces,
   bords cassés, objets posés), jamais d'un grain serré, de fissures fines ou de lichens en points. Deux voisins ne
   diffèrent pas de plus d'un ton de rampe.
3. **Une même matière se rend partout pareil.** Les rochers semés (`rochers()`), la bouche des grottes, les piles du pont,
   les murets : la même pierre (`pierre()` / `ton('pierre', …)`). Même chose pour le bois et l'herbe des touffes.
4. **Le terrain glisse, il ne clignote pas.** Pas de couleur tirée au hasard entre deux tons contrastés par triangle :
   `nappe(famille, bruit)` (grande échelle) et `pente(bruit, pente)` (herbe → terre → pierre, bords fondus) ; un chemin =
   un ton de `terre` ou de `sable`.
5. **Trois plans.** Près : la rampe entière. Moyen : tons 1-2. Loin (collines, montagnes) : deux tons et la brume
   (`lointain(couleur, distance)`), qui pousse aussi le relief au fond.
6. **Hiérarchie de couleur.** Personnages > objets à toucher > décor proche > lointain : le décor est moins saturé que
   les personnages. Sans désigner la réponse : tous les objets d'un même choix ont le même traitement.
7. **Le violet est réservé à l'histoire** (lettre, tache, lueur) : jamais dans le décor.
8. **Végétation.** Feuillage plus sombre que l'herbe (on lit les arbres sur la prairie) ; touffes un demi-ton plus claires
   que le sol, pas plus vives ; fleurs : quelques points de `fleur`, jamais en tapis.

**Revenir en arrière.** Un lieu passe à la charte dans un commit à lui (« charte : <lieu> ») ; la page des liens garde la
carte d'avant (« avant la charte ») tant que Jérémie n'a pas choisi. Aucun décor existant n'a été changé par cette
section : `src/matieres.ts` et `atelier/fabrique/matieres.py` ne sont encore utilisés par aucun lieu.

**Premier essai : l'entrée des grottes** (21/12, commit edbf32a, Jérémie : « lance un test sur l'entrée de la grotte »).
`grottes-relief.ts` `teinte` passe par `pente`/`nappe`/`lointain` ; `rochers`, `bosquet`, `touffes` par `hexton` ; objets
repeints : `grottes_bouche`, `grottes_cloche` (`pierre()`), `hutte_bouleau` (`ecorce_bouleau()`), `hutte_buisson`,
`hutte_fougere`, `hutte_souche`, `hutte_fleurs`, `hutte_roseaux`, `arbre_sapin`, `village_arbre` (ces derniers servent aussi
à la hutte, au village et à la rivière : ils y changent aussi sur cette branche). *Trouvé* : `rochers()` et `bosquet()`
teintaient deux fois (couleur du matériau × couleur de chaque copie) : rochers bruns presque noirs, sapins lointains noirs ;
le matériau est maintenant blanc (corrigé pour tous les lieux). *Réglé à l'œil* : pente herbe → terre plus tard (la colline
tournait au brun), mousse plus discrète, brume du lointain à 0,35.

**Plein de petits détails de forme : `src/details.ts`** (Jérémie, 21/12 22 h 21 : « le secret, c'est peut-être juste de
rajouter plein de petits détails […] tout en texture, ce n'est pas très pertinent ni très réussi » ; la version charte des
grottes est gardée, 22 h 22). Cinq familles semées sur un terrain, chacune en quelques formes répétées (InstancedMesh),
couleurs de la palette, forme tirée de la position : `arbustes` (boule, touffe haute, coussin, églantier, genêt),
`amas` (tas de 3 à 8 cailloux, moussus ou non, éboulis plat), `arbrisseaux` (deux jeunes feuillus, jeune sapin, fuseau),
`boisMort` (bûche moussue, branche, brindilles), `fleurettes`. `nature({…}, hauteur)` pose tout d'un coup. Aux grottes :
trois semis (près de la bouche ; pentes de la vallée et de la montagne, plus gros, éboulis sur les pentes raides ;
premier plan sur les côtés, bas). *Règles* : rien sur la terrasse ni le chemin, rien de haut entre la caméra et la bouche ;
le bois mort seulement sur le plat (couché sur une pente il flotte). *Piège* (Jérémie, 22 h 31 : « sur la montagne certains détails en flanc passent bizarre ») : le lointain est un terrain à
pas de 5 m, dont les triangles s'écartent de `hauteur()` ; posés sur `hauteur()`, les détails flottaient ou s'enfonçaient.
`surMaillage(h, zone)` (relief.ts) rend la hauteur des triangles dessinés ; `semis` enfonce aussi selon la pente ; au loin,
seulement les pentes douces (éboulis entre 0,3 et 0,7). Page : 3,6 Mo. *À reprendre* dans chaque lieu en plein
air (rive ouest, hutte, halte, berge aux saules) quand on y repasse.

**Passer un lieu à la charte** (dans cet ordre) : la fonction `teinte` du relief (règle 4) ; les `rochers`, `bosquet`,
`touffes` du lieu avec `ton(…)` ; les peintures des objets (`pierre()`, `bois(axe)`, `planche(axe)`,
`ecorce_bouleau()`, `feuillage()`) ; puis comparer avant/après sur les mêmes cadrages et ne garder que si c'est plus beau.
*Littoral (ponton et crique, 21/12, lot L)* : `teinteLittoral` en nappes (estran = sable mouillé tiré vers la terre,
haut de plage = sable 2-3) ; le sol semé par `semerSol` (littoral-monde.ts), commun aux deux lieux : rien sur le quai, son
pavé, le sable ni près du chemin de la crique. Page +15 ko.

**Lot V, le village et le quai passés à la charte (21/12, « oui, partout »).** Les sols posés (pavés, dalles, planches)
gardent leur dessin, mais leurs tons viennent d'une nappe : `k_nappe(P, a, z, taille)` (atelier/fabrique/matieres.py) rend
le ton en chaque point, une pièce sur trois un quart de ton plus sombre, les joints 1 à 1,3 ton plus bas (un trait de
forme, pas un grain). `k_nappe` n'a qu'une octave et des pas de 1/8 de ton : une image en grandes taches se compresse
bien (sans cela, place_sol pesait six fois plus). Ton ajouté à la palette : **`pave`** (pierre taillée, plus chaude que
`pierre`, pour les rues et places ; la face des quais reste `pierre`). Les petits détails des sols du village
(`src/sol-village.ts`, commun à village.ts et tournee.ts) : herbe au pied des murs, des arbres, des réverbères, le long des
bordures, quelques brins entre les pavés loin du milieu, fleurettes et buissons dans l'herbe, rien là où l'on joue.
Propre au lieu : les lignes de pied de façade (coordonnées des fichiers de décor). Poids : +1 % (quai, arrivée) à +4 %
(village).

**Un chemin de terre qui part d'un pavé (23/12, Jérémie : « liaison du chemin bizarre, terre sur pavés »).** Jamais de
coupe droite entre deux matières de sol : le tirage se fait pavé par pavé (par le centre du pavé, donc aucun n'est coupé),
de plus en plus rare vers le chemin, la terre remplit les vides et les joints ; bords du chemin irréguliers, liseré d'herbe
usée, quelques touffes. Un seul endroit aujourd'hui (`place_sol.py`, chemin du moulin) : à rendre commun si un second vient.

**Lot H, la hutte, le barrage et la nuit de tempête passés à la charte (22/12, « oui, partout »).** Le sol des berges
(`_hutte.terre()`, sans argument) : nappe d'herbe sur le dessus, qui glisse vers la terre sur les talus (bord fondu) et
la terre mouillée sous l'eau ; les mottes du bord prennent la même nappe (plus de plaques d'un autre vert). Rochers,
blocs et seuil = `pierre()` ; les amas de branches et de boue (hutte, bouts du barrage, hutte éboulée) gardent leur
dessin de branches croisées, mais leurs trois tons viennent de `boue_branchages()` (terre, bois). Saule, sapin, collines
et montagne du fond : `ton()` et `lointain()`. Objets de la tempête : `BOUE` de `_tempete.py` et les bois à la charte.
Petits détails : `solDetaille()` (hutte-monde.ts), posé par la page hutte et par toutes les pages qui montent le lieu
(pont, chantier, tempête) : touffes et fleurettes partout sur la terre ferme, amas, arbustes, jeunes arbres et bois mort
seulement loin de la zone de jeu et hors du premier plan. *Propre au lieu* : `hauteurHutte` recopie `_hutte.hauteur`
(bosses). *Laissé* : `barrage_poutre` (c'est la poutre du vieux pont : elle doit rester comme les poutres du pont,
`_poutres.bois_vieux`, à passer ensemble) ; les fagots des crans (objets à toucher, même traitement pour tous) ;
`qg_dehors_nuit` (un fond peint de nuit vu par la fenêtre, pas un sol). Poids : hutte +6 %, tempête +4 %.

### La roche sans facettes (26/12, entrée des grottes)

Jérémie (26/12, sur l'entrée des grottes) : « surface de grotte bizarre, texture de cailloux avec face visible ». Les
facettes vont aux arbres, aux buissons et au terrain ; sur une roche vue de près, elles font des ballons cousus.
La règle 2 de la charte (« facettes douces ») ne vaut donc plus pour la roche de près.

- **Généralisé** : `atelier/fabrique/roche.py`. Une roche est UNE peau continue et lisse (`o.coque`), pas des boules
  empilées : `relief(P)` (grosses masses au dessus presque plat séparées par des creux nets, bancs de strates, grain
  large), `poser(B, N, doux)` qui pousse une surface de base jusqu'à la roche, `rocher(c, r)` pour un bloc entier, et
  `peinture(mousse, haut)` qui relit le MÊME relief (creux et dessous des bancs plus sombres, mousse en haut) : la
  couleur tombe sur la forme, sans grain serré ni fissures peintes. Côté pages, `rochers(liste, h, couleur, true)`
  de `src/relief.ts` : des blocs lisses (une boule taillée par des plans, arêtes arrondies ; vingt triangles pour un
  caillou). Sans ce `true`, les rochers à facettes d'avant, inchangés dans tous les autres lieux.
- **Propre à la scène** : la forme de l'affleurement de `grottes_bouche` (un éventail autour de l'arche, qui passe
  par-dessus et replonge dans la colline ; le bord de l'arche reste franc, `doux`), ses six blocs tombés, le lierre
  qui suit la roche (`devant(x, y)`), et le dessus (`chapeau`) : passé la crête, la roche porte l'herbe de la colline, d'un seul tenant et de la teinte du terrain. Jérémie (26/12) : « le dessus fait bizarre, il y a de l'herbe, c'est abrupt ? On ne sait pas » ; une tache de mousse vive sur un flanc ne se lit pas, un dessus se lit quand il continue le sol voisin.
- **Inscrire la roche dans le paysage** (Jérémie, 27/12 : « c'est un monticule, ce n'est pas inscrit dans le paysage,
  c'est une bosse »). Une roche posée DEVANT une pente reste une bosse, même belle. Règle : une façade de roche est
  la coupe d'une pente. Le terrain monte donc à sa hauteur juste derrière elle (`talus`, `src/grottes-relief.ts` : raide
  sous la roche qui le couvre, en pente d'herbe sur les côtés, à plat dans la gorge), et l'herbe du dessus de la roche
  est celle du terrain. À vérifier sur tout affleurement : vu de la caméra, on ne doit jamais voir le ciel ou du vide
  derrière sa crête, mais la colline.
- **La pente au-dessus** (Jérémie, 27/12 : « on voit des triangles, manque de détails dessus »). Une pente raide en
  plein milieu de l'image montre chaque facette du terrain. Généralisé : `lisse: true` sur la zone d'un `terrain(...)`
  (`src/relief.ts`) : les sommets prennent la pente du sol, la lumière glisse ; les autres lieux gardent leurs facettes.
  Propre à la scène : la pente et la crête garnies comme le pré du bas (herbes, fleurettes, cailloux, blocs lisses à
  demi enterrés). Ce qui a coûté : les plantes entières clonées par `planter` (92 fougères, fleurs et buissons =
  +280 000 triangles dessinés) ; garder six fougères et faire le reste en formes répétées (+120 000, à mesurer au
  téléphone). Règle : garnir une pente avec `touffes`, `details` et `rochers`, presque jamais avec `planter`.
- **Coût** : l'objet passe de 13 000 à 23 600 triangles, la page de 6,70 à 6,86 Mo. Robot des grottes (voie D) et
  `fluidite-exacte` verts. Cadence au téléphone pas mesurée.
- **À la deuxième fois** (27/12, « tu as retravaillé les autres grottes ? Triceratops ? ») : la même roche dans la galerie et son
  carrefour, la salle peinte, la salle des cristaux, la sortie du haut à la lisière, le gros rocher et la cascade de Gribouille.
  - *Généralisé* : `src/roche.ts`, la même roche pour ce que la page tire elle-même : `peau` (toute surface devenue roche),
    `affleurement` (une façade autour d'une ouverture), `pierre` (un bloc), `dalle` (une table, une pierre à mots). Côté
    atelier, `affleurement` et `chapeau` sont sortis de `grottes_bouche`, dont le modèle n'a pas changé d'un octet. `galerie()` donne
    cette roche à toute galerie (elle se creuse derrière ce qu'elle doit laisser devant elle, `libre` : la corde, l'œil des caméras) et ferme son bout par un mur (`fond`).
    `talus` (`src/relief.ts`) fait monter le terrain derrière une façade ; `lisse` d'une zone peut être une règle `(x, z)` : lisse
    là où l'on regarde, facettes ailleurs.
  - *Leçons* : une peau vue des deux côtés fait un fil noir au bord de chaque bosse, son envers étant éclairé pour lui-même
    (`matiereRoche` garde la lumière de l'endroit). Des bancs de strates plus fins que le maillage font des dents : `marche` plus grand.
    Dans une bouche, le sol doit rester plat malgré la pente derrière (`dansLaSortie`, `gorge` de `talus`), sinon l'herbe y monte.
  - *Ce qui a cassé* : une paroi refaite peut passer devant une caméra collée contre elle : au brasero, elle couvrait un quart de
    l'image, et le robot était vert. Après toute paroi refaite, REGARDER chaque vue du tableau au format téléphone, marche comprise
    (`oeilQuiSuit`, `oeilDuBrasero`) ; `jouer-grottes` prend maintenant l'image du brasero avec toute mascotte.
  - *Pas touchés* : le tunnel et le terrier (de la terre, acceptés tels quels), les cristaux, les rochers semés des autres lieux.

## Carnet : ce que chaque tableau a appris

**Tableau 1, la poste (20 décembre)**. Annoncé propre : peau 0 traversée sur 612 images, pince sur
la prise 0,0 cm, rien hors de portée. **Ce « propre » était aveugle pour la lettre** (voir plus bas,
corrections du 21 décembre) : les tableaux suivants ne doivent pas s'y fier.

- *Généralisé* (resservira) : la pince, pour tout objet plat et toute poignée ; le pouce qui se ferme
  face à l'index, dans la fabrique (`ouvrage.py`, `main`), pour tous les personnages ; l'interface
  `Geste` et le jugement de plusieurs personnages ; la fente et les passages ; la place libre d'un
  personnage (`en`, `lacet`) ; la page d'un seul tableau (`PAGE=…`).
- *Propre à la scène* : le déroulé et les réglages de `donner.ts` (où l'objet est tenu au départ, où
  il est regardé, hauteurs et retraits des mains) : à rendre communs quand un deuxième geste à deux
  en aura besoin (« généraliser à la deuxième fois ») ; le placement de `poste.json`.
- *Faiblesse de structure trouvée et corrigée* : les mains ne pouvaient rien pincer (le pouce se
  fermait en travers de la paume, 2 cm d'air au mieux). Corrigé à la source.
- *Défauts ponctuels* : la boîte aux lettres était trop haute pour Plume, deux fois (0,78 puis
  0,62 m) ; elle a maintenant `faire(…, fente)` comme la table (deuxième meuble taillé pour un petit
  personnage). Une deuxième fois, le même besoin : la prochaine fois qu'un meuble doit servir à Plume,
  le tailler d'abord à sa hauteur d'épaule.
- *Ce qui a coûté le plus* : la mise en scène (cinq placements avant d'en trouver un lisible où le
  donneur, la remise et la fente se voient), puis les trajets des mains (une main qui arrive passe
  par l'autre main ou par le ventre).
- *Limites connues* : Barnabé est vu de profil (personne ne pivote) ; la lettre réapparaît dans sa main quand la boucle recommence ; le geste n'a pas de
  plan cherché par le contrôle (il n'en a pas eu besoin ici).

**Tableau 2, le tri au casier (21 décembre, premier tableau JOUABLE)**. `tri.html`, `src/tri.ts`,
`scene/tri.json`. Le vrai moteur de l'aventure (`src/adventure`) mène : la page montre chaque pas
(réplique, « ce qui se passe », geste) et lui renvoie la case touchée ; elle ne décide jamais si c'est
juste. Robot : `CHROMIUM=… node outils/jouer-tri.cjs [--taille 844x390] [--erreurs 2]` (il touche
l'écran là où la case est dessinée). Contrôle : les six cases, une par une
(`npx tsx outils/controle.ts scene/tri.json --fente case.N --ecrire`), toutes propres.

- *Généralisé* : un meuble à plusieurs fentes (une prise `fente` par case, `geste.fente`, et
  `new DonnerGlisser(T, fente)`) ; les **étiquettes** vierges déclarées par l'atelier
  (`o.etiquette(...)`, `fiche.etiquettes`) où le jeu écrit un texte des fiches (aucun nom peint) ;
  `src/rendu.ts`, le rendu commun des pages de tableau (deuxième page : la poste l'avait en double) ;
  le déroulé du geste exporté (`T`) pour s'arrêter en route (la lettre regardée, en attendant l'enfant).
- *Propre à la scène* : le casier (`atelier/objets/casier_tri.py`, cases de 13,5 cm, rangées à 0,37 et
  0,50 m), son placement, les deux caméras (et « de près » au moment de choisir sur un petit écran).
- *Ce qui a coûté le plus* : encore la mise en scène, avec une contrainte nouvelle : **que l'enfant
  lise**. Le premier placement était propre mais le casier regardait Plume, et sa grosse tête cachait
  les noms depuis toute caméra. Tourner le casier vers la caméra (lacet 0,6) mettait des cases hors
  de portée ou sur le chemin de la remise ; lacet 0,8 et cases plus étroites : les six propres. Règle :
  **un objet à lire se place d'abord pour la caméra, puis on vérifie la portée** (et pas l'inverse).
- *Limites* : la lettre rangée est une copie posée à 4,5 cm du bord (le geste la pousse au fond, où
  on ne la voit pas) ; personne ne pivote ; une mauvaise case ne fait aucun geste (la lettre reste
  dans la main de Plume) ; le prologue commence à la poste (l'arrivée et la sacoche sont jouées en
  coulisse par le moteur).

**Tableau 2 bis, la sacoche (21 décembre)**. La même page commence au moment `la-sacoche` (`#tri` : au
premier tri) : Barnabé tend sa sacoche (`scene/sacoche.json`, contrôle propre, `--ecrire`), l'enfant
la touche, Plume la prend, puis elle passe portée (pièce `sacoche` du vestiaire, chargée d'avance et
rangée, `remettre`). Le robot joue la sacoche puis les trois lettres.

- *Généralisé* : `DonnerGlisser` sans `dans` (le receveur garde l'objet devant lui) et avec un autre
  objet choisi par la page ; un objet tenu peut devenir une pièce portée (objet caché, pièce remise).
- *Ce qui a coûté le plus* : la remise d'un objet plus large que la lettre. Régler la remise (hauteur,
  devant, vers le donneur) ne suffit pas : Barnabé veut la remise haute, Plume basse, chaque essai
  déplace le défaut de l'un à l'autre. C'est **l'objet** qui s'est réglé : prises à 13 cm l'une de
  l'autre (sangle qui dépasse de 3 cm) et sac 14 cm sous la sangle (les doigts n'y entrent plus). Règle :
  **quand la remise coince, retailler d'abord les prises de l'objet** avant de toucher au geste commun.
- *Limites* : le passage « tenue → portée » est un échange net (pas de geste de bandoulière) ; Barnabé
  est debout (« assis, la patte bandée » reste un texte montré). Tri avec la sacoche portée : 5 cases
  sur 6 propres, la case 2 a 4 mm (0,2 s) entre l'avant-bras de Plume et la sangle sur son buste.

**Personnage 3, Margot la mouette (21 décembre)**. `atelier/personnages/margot.py`, partie de
`plume.py` (deuxième oiseau). 26 essais propres sur 26 ; tableau de la pomme `scene/pomme-margot.json`
propre (plan trouvé par le contrôle). Aperçu : `VITE_PERSO=margot VITE_MODE=seul npx vite build`.

- *Généralisé* : `battre` (battre des ailes ou des bras, pour annoncer une nouvelle) dans la
  bibliothèque, réglé par `battre_bas` / `battre_haut` ; le **rythme de parole** par personnage
  (`p.parole['rythme']`, `fiche.parole`, `Personnage.parole(t, rythme)`) : Margot parle 1,35 fois plus
  vite ; une page d'aperçu qui s'ouvre sur un personnage (`VITE_PERSO`, `VITE_MODE`) ; `CHROMIUM=` pour
  `outils/vues.cjs`. Barnabé et Plume auront `battre` à leur prochaine fabrication (pas refabriqués
  ici, pour ne pas croiser les fils qui touchent leurs modèles).
- *Propre à elle* : couleurs (tête et ventre blancs, dos gris perle, bouts d'ailes noirs, bec jaune
  à tache rouge), le bec long à crochet (trois formes et une mâchoire allongée), l'épi de deux plumes
  sur les os `ear`, des yeux un peu plus petits.
- *Ce qui a coûté* : des jambes plus longues que Plume (pour la faire plus grande) rentraient dans le
  ventre quand elle s'accroupit, même en réduisant la descente. Avec un ventre en œuf, garder les
  jambes courtes de Plume ; la grandir par la tête ou le cou si un jour il le faut. Le reste est venu
  en recopiant Plume puis en changeant couleurs et visage : **un nouvel oiseau part de plume.py**.
- *Limites* : voler sur place et se poser ne sont pas faits : les pieds ne quittent jamais le sol
  (`poserPieds`). Il faudra une piste de pied côté `src` si le quai en a vraiment besoin ; d'ici là,
  Margot arrive en marchant ou est déjà sur le quai, et bat des ailes.

**Personnages 5 à 8, les souris et les loirs de la rue (21 décembre, lot F)**. Une base commune
`atelier/personnages/rongeur.py` (partie d'`ondine.py`, réduite par une échelle `k`, tête plus grosse) et quatre
fichiers de dix lignes : `mila.py`, `milo.py` (souris jumelles, k 0,78), `lucie.py`, `lucien.py` (loirs, k 0,82 et
0,84). 26 essais propres sur 26 chacun ; tableaux de la pomme `scene/pomme-<nom>.json` propres. Aperçu léger des
quatre (page à boutons, 5,3 Mo, vérifiée Pixel 7 et 844x390).

- *Généralisé* : la **base d'espèce** : quand deux personnages (ou plus) partagent un corps, une fonction
  `rongeur(id, nom, espece=, couleurs=, tenue=, chapeau=, k=)` hors de `PERSONNAGES`, et un fichier par personnage
  qui ne dit que ses variantes (pelage, tenue peinte, accessoire en morceau à part). Les jumeaux se distinguent au
  premier coup d'œil par la tenue et le chapeau, pas par le corps. Dans la bibliothèque : `pencher_bras` (aisance,
  0,3 par défaut, inchangé pour les autres) : penché, de combien le bras part en avant.
- *Propre à eux* : souris (grandes oreilles rondes, museau pointu, truffe rose, queue fine en crochet, parole 1,15) ;
  loir (cernes sombres peints, paupières de la couleur des cernes, à demi baissées au repos, `repos` 0,024 ×k,
  panache touffu qui remonte contre le dos, parole 0,8). Tenues `robe`, `salopette`, `pull` ; motifs `pois`,
  `rayures` ; `col`, `echarpe` ; chapeaux `noeud`, `casquette`, `bonnet_nuit`, `fleur`.
- *Ce qui a coûté* : (1) la main réduite à l'échelle 0,78 : le pouce fermé entrait de 2 mm dans le doigt voisin
  (la fusion en voxels de 4 mm ne suit plus ; rapprocher ou raccourcir le pouce n'y fait rien) : **une main ne
  descend pas sous 0,92 fois celle d'Ondine** (`km`). (2) Avec ces grandes mains et des jambes courtes, « se
  pencher » mettait la main dans la cuisse : écarter les bras l'aggrave (la tête touche en s'étirant), raccourcir
  les bras met la main dans le ventre ; c'est le bras qui part plus en avant (`pencher_bras` 0,55) qui règle. (3) Les
  sourcils de la recette d'Ondine (`Rz(s*0,2)`) donnaient ici un air froncé : sur cette tête, `Rz(-s*0,2)` relève le
  bout intérieur. Toujours regarder le visage de près.
- *Limites* : la queue de la souris est en trois segments (un peu anguleuse de profil) ; le chapeau ne bouge pas
  avec les oreilles ; aucune réplique écrite (lot J, après relecture).

- *Reprise (même jour, « vêtements pas très détaillés, texture des mains et des poils pas assez »)* : **grain de
  matière commun** dans `base.py` : `bruit`, `poil_sur` (mèches étirées le long d'un axe, deux tailles et des
  touffes), `trame_sur` (toile ou sergé), `tricot_sur` (mailles en V), `piqure` (couture en pointillés). Ce sont des
  retouches sur des couleurs déjà peintes : elles gardent la teinte et ajoutent le grain. `p.main(doigts=dict(paint=))`
  peint la peau des doigts. Chez les rongeurs : mains à coussinets, pli du poignet, tendons ; pieds à orteils ;
  oreilles veinées ; truffe à narines et reflet ; queue annelée ou touffue à raie ; coutures, boutons, poches, dentelle
  en festons, jean, vichy, tricot à côtes, velours côtelé et pièce au genou. Le grain fait gonfler les images
  (77 ko → 1,6 Mo sans perte) : `vite.config.ts` passe en WebP à 90 % au-delà de 300 ko (page des quatre : 6,9 Mo).
  Barnabé, Plume, Margot, Ondine et le lot G pourront recevoir le même grain à leur prochaine fabrication.

**Personnage 9, Augustin le mulot meunier (21 décembre, lot PA du pont)**. `atelier/personnages/augustin.py`
(quinze lignes) sur la base `rongeur.py`, troisième usage : `espece='mulot'`, k 0,84. 26 essais propres sur 26 ;
`scene/pomme-augustin.json` propre. Aperçu léger (3,7 Mo, Pixel 7 et 844x390 sans erreur).

- *Généralisé (dans la base, utilisable par tout rongeur)* : l'espèce `mulot` (forme de la souris, oreilles un peu
  plus petites, nuque et dos plus sombres en fondu, queue bicolore : couleurs `queue`, `queueDessous`) ; dans `tenue` :
  `tablier=True` (bavette, cordons, ceinture, grande poche cousue, descend sur le haut des cuisses), `farine=True`
  (voile clair irrégulier et taches, sur le tablier, les avant-bras, les mains, le bonnet), `manches=<longueur>`
  (manches retroussées avec revers) ; chapeau `bonnet_meunier` ; `outil='marteau'` (morceau à part glissé dans la
  poche du tablier, attaché au bassin). Les quatre rongeurs du lot F refabriqués à l'identique (seul le temps change).
- *Propre à lui* : chemise rayée bleu-gris, pantalon de velours brun (`genre='chemise'`), parole 1,1.
- *Ce qui a coûté* : peu. La farine trop forte d'abord (taches blanches en grille sur les avant-bras) : seuil des
  taches relevé, force réduite hors du tablier. La nuque sombre en aplat faisait une marche nette de profil : fondu.
- *Limites* : le marteau ne quitte pas la poche (le prendre en main = geste à faire au besoin, lot PF) ; l'air
  « inquiet » vient de l'expression `triste` ou `surpris`, le repos reste aimable ; les cinq enfants pas faits
  (question de Jérémie en attente : même base, k plus petit, ce sera rapide).

**Personnages 10 à 14, les cinq enfants d'Augustin (21 décembre)**. Léo, Lola, Lili, Lino, Lulu : `leo.py`… `lulu.py`
sur la base `rongeur.py` (mulot). Demande de Jérémie : des caractères différents, pas des copies habillées
autrement ; des âges et des tailles différents. 28 essais propres sur 28 chacun (26 + leurs deux gestes).
Photo de famille aux vraies tailles et gestes : `/mnt/project-files/aventure/enfants-augustin/`.

| | âge | k | tête | jambes | caractère, signes | geste |
|---|---|---|---|---|---|---|
| Léo | 11 | 0,64 | 1,08 | 1,1 | l'aîné sérieux, mini-meunier (tablier fariné, béret), sourire retenu, sourcils plats | expliquer |
| Lola | 9 | 0,56 | 1,12 | 1,08 | casse-cou : short rouge, casquette à l'envers, taches de rousseur, pansement, parle vite | hourra |
| Lili | 7 | 0,5 | 1,15 | 1 | rêveuse, timide : grandes oreilles, paupières basses, fleur, robe à fleurettes | timide |
| Lino | 5 | 0,44 | 1,2 | 0,92 | farceur gourmand : rond, épi, confiture, un sourcil plus haut | rire |
| Lulu | 2 | 0,36 | 1,3 | 0,88 | bébé : museau court, grands yeux, grenouillère, bavoir, nœud | applaudir |

- *Généralisé (base `rongeur`)* : **proportions** `tete`, `jambes`, `ventre` (≤ 1 ; un tronc mince rapproche
  aussi les hanches), `oreilles` ; **petite taille** : `main=` fixe la taille de la main et la **taille de voxel suit
  la main** (`0,004 × main/0,92`) : la règle « jamais sous 0,92 » tombe, un bébé a des mains d'enfant ; **visage**
  `museau`, `grands_yeux`, `sourcils` (0 sérieux, 0,35 rêveur), `sourcil_haut` (gauche, droite), `sourire`,
  `paupiere` ; **tenue** `grenouillere`, `court`, `taches`, `pansement`, `confiture`, `bavoir` ; chapeaux `beret`,
  `epi`, `casquette_envers` ; `aisance=` passé tel quel ; une tête plus grosse que 1 baisse d'elle-même les bras
  levés (étirer, joie, saluer). Tous les anciens rongeurs refabriqués à l'identique (même fichier .glb).
- *Généralisé (bibliothèque)* : `pencher_ecart` (penché ou incliné, les bras s'écartent : corps mince, mains loin des
  cuisses ; 0 par défaut) ; **gestes de caractère** `caractere()` dans `mouvements.py` : `applaudir`, `expliquer`,
  `hourra`, `timide`, `rire`, **seulement chez qui les demande** (`p.gestes`), pour ne pas changer les essais des
  personnages déjà faits ; réglages `applaudir_*`, `timide_*`, `expliquer_*`. L'atelier les range sous « Son caractère ».
- *Ce qui a coûté* : (1) une grosse tête : les bras levés la traversent (réglé par la base) ; (2) jambes longues ou
  corps mince : mains dans les cuisses en se penchant (`pencher_ecart` et hanches plus serrées) ; (3) les mains qui
  se frôlent dans timide et rire (pli moins fort, bras plus écartés ; Lili qui se tortille : son propre réglage) ;
  (4) un paramètre nommé `yeux` écrasait le dictionnaire des yeux de la base : `grands_yeux`.
- *Limites* : **le tableau de la pomme est fait pour un adulte** (table basse trop haute, la pomme vers la bouche
  heurte une grosse tête) : leurs fichiers `scene/pomme-<nom>.json` servent seulement à ouvrir l'atelier, sans
  contrôle écrit ; leur premier vrai tableau (la fenêtre du moulin, lot PF) les contrôlera. Le poing de « hourra »
  n'est fermé qu'à 90 %. Répliques E1 à E6 proposées dans `repliques-pont-a-relire.md` (à relire).

**Personnages 18 à 21, Noisette, Moka, Mamie Bérénice, Perle (21 décembre, habitants des solutions C, D, E du pont)**.
Les écureuils et la taupe sur la base `rongeur.py` (deux espèces de plus : `ecureuil`, `taupe`), Perle en copie
d'`ondine.py`. 28 essais propres sur 28 pour les écureuils (26 + deux gestes), 27 sur 27 pour Bérénice et Perle ;
quatre `scene/pomme-<nom>.json` propres. Rien de jouable.
- *Généralisé (base `rongeur`)* : espèce **`ecureuil`** (oreilles dressées à pinceaux, grand panache en deux œufs,
  la pointe recourbée en arrière) et **`taupe`** (poil ras de velours, museau long, oreilles cachées, queue courte,
  griffes claires : couleur `griffe`, doigts sans peinture) ; tenue `longue` (robe aux genoux), `manches` pour la robe,
  `chale` (châle tricoté, pointe dans le dos, frange) ; chapeaux `lunettes_aviateur`, `bandeau`, `chignon`. La **bande
  autour de la tête** est un œuf aplati un peu plus large que la tête à cette hauteur : seul son bord dépasse (un
  bandeau, une sangle, sans suivre la forme). Les espèces existantes sont refabriquées à l'identique (même .glb).
- *Généralisé (bibliothèque)* : deux gestes de caractère de plus, `ecouter` (la main en cornet près de l'oreille, la tête
  penchée, un petit hochement) et `prevenir` (l'index levé qui fait non, « pas avant la marée haute ! ») ; réglages
  `ecouter_*`, `prevenir_doigt`.
- *Propre à eux* : Noisette roux vif, salopette verte, lunettes d'aviateur (l'inventeur fonceur : expliquer, hourra) ;
  Moka brun moka, pull rayé moutarde, bandeau rouge (le rêveur : applaudir, rire) ; Bérénice velours gris, robe bleu
  nuit à fleurettes, châle violet (la couleur des lettres sans signature), chignon gris, parole lente (écouter) ; Perle
  gris-beige, ciré jaune à boutons de corne, bonnet de laine vert d'eau à revers, sourcils attentifs (prévenir).
- *Ce qui a coûté* : (1) **des yeux plus petits que la base (`grands_yeux` < 0,8) font une paupière géante** : l'œil
  bombe à peine, son rayon de courbure explose et la paupière sort de la tête comme une capuche (Bérénice reste à
  0,8) ; (2) la pointe du panache dans la tête en se penchant (panache incliné vers l'arrière) ; (3) **la main en
  visière ne se fait pas avec les os actuels** (sans rotation du poignet de côté, la main reste un salut au bord de la
  tête) : remplacée par `prevenir` ; (4) jambes plus courtes sous un ventre plein : le ventre entre dans les tibias accroupi.
- *Limites* : la robe longue est peinte sur chaque jambe (on la lit comme une combinaison) ; le châle ne couvre que le
  haut du buste ; pas de répliques nouvelles ; la taupe tâte sans lunettes : aucun geste « tâter la paroi » encore.

**Personnages 22 à 24, Gisèle et Chevrette (chèvres), le professeur Anatole (marmotte) (21 décembre, nuit de tempête, lot TG)**.
`gisele.py`, `chevrette.py`, `anatole.py`, sur la base `rongeur.py`. Essais 28/28, 28/28, 27/27 ; `scene/pomme-<nom>.json` propres.
*Généralisé* : la base « petit rongeur » sert aussi à un mammifère qui n'est pas un rongeur (espèce `chevre` : museau long,
oreilles à l'horizontale, petite queue relevée, sabots peints, pas de moustaches) plutôt qu'une base quadrupède nouvelle :
les habitants de l'île sont tous debout, et une nouvelle base aurait coûté le squelette, les mains, les réglages. Nouveaux
réglages communs : `cornes=<taille>` (boutons chez le petit, belles cornes annelées chez l'adulte), `barbiche=True` (sur l'os
de la mâchoire), `lunettes=True` (rondes, cerclées, faites de petits bouts assemblés : trop fines pour la fusion),
`clochette=True` (collier et clochette sur la poitrine), espèce `marmotte` (petites oreilles plaquées, deux incisives peintes,
queue courte et touffue), motif `carreaux`. *Propre à eux* : couleurs, robe rouge de Chevrette (visible de loin sur
l'alpage), paupières lourdes et bonnet de nuit d'Anatole (il dort beaucoup), parole 1,0 / 1,3 / 0,8.
*Ce qui a coûté* : une chèvre faite d'un rongeur ressemble d'abord à un chat (moustaches, oreilles cachées dans la tête) :
enlever les moustaches et sortir les oreilles assez loin, mais pas trop (une forme qui ne touche plus la tête est retirée
par la fabrication) ; les longues oreilles à l'horizontale gênent les bras levés (joie, s'étirer) : la base abaisse
`etirer_haut` et `joie_haut` pour l'espèce ; une barbiche trop loin du menton flotte ; la clochette au cou est cachée par la
grosse tête : elle pend sur la poitrine. Une petite (k 0,62, tête 1,18) veut `main=0.72` et un ventre plus mince (0,86).
*Limites* : la chèvre a des mains (comme tous les habitants) ; pupilles rondes (une pupille de chèvre fait peur) ; aucune
réplique ; looks à valider.

**Personnage 25, Pépin le hérisson (22 décembre, chapitre « Là-haut », lot PP)**. `pepin.py` sur la base `rongeur.py`
(espèce `herisson`), k 0,62, tête 1,15, `main=0.72`, ventre 0,86 (les nombres de Chevrette). Essais 29/29 ;
`scene/pomme-pepin.json` propre (main droite). *Généralisé* : espèce `herisson` (museau pointu de la souris, truffe
sombre, petites oreilles devant la lisière, queue minuscule) et ses **piquants** : des centaines de petits cônes
plantés sur un ellipsoïde (points de Fibonacci, désordre à graine fixe), couchés dans le sens du poil, fondus en
deux morceaux à part (`piquants_tete` sur la tête, `piquants_dos` sur le buste et le bassin, pour que la tête
bouge sans tirer le dos) ; la peau dessous prend leur couleur (pas de trous clairs). `outil='flute'` : une flûte
tenue dans la main gauche. **Une main qui tient un objet en permanence** : `p.tient = 'L'` ferme cette main (pouce
compris) dans tous les mouvements de la bibliothèque (fin de `bibliotheque()`), pour qu'un objet ne flotte jamais
dans une main ouverte. Gestes de caractère `flute` (la main de `p.tient` sous le menton, flûte à la bouche, on se
balance ; réglages `flute_*`) et `cacher` (en boule, il risque un œil, puis se relève pour filer ; `boule_*`).
*Propre à lui* : couleurs, pull bleu ardoise, parole 0,95, `repos_bras['pli'] = 0.72` (le poing fermé passe devant
la cuisse), `derriere=0.4`, `pencher_ecart=0.42`. *Ce qui a coûté* : des piquants clairsemés font une coiffure
punk ; il en faut beaucoup (1 100 sur la tête, 1 350 sur le dos), courts, couchés, la pointe claire seulement au
bout. Les piquants des flancs touchent les bras pendants (le contrôle les compte comme peau du bassin) : seulement
sur le dos. **Le geste « prendre, montrer, reposer » de la main gauche n'est pas propre, même pour Chevrette** :
le plan est réglé pour la main droite ; d'où la flûte à gauche. En boule, le bassin doit RECULER (z positif :
le personnage regarde vers -z) sinon il s'assoit sur ses mollets. *Limites* : la flûte arrive au coin de la
bouche, pas au milieu ; l'autre main ne la tient pas ; le « file » n'est qu'un élan (le déplacement est au tableau) ;
look à valider.

**Personnages de passage : l'âne, le cheval et le chien (23 décembre, lot « animaux » du courrier)**. `ane.py`,
`cheval.py`, `chien.py` sur la base `rongeur.py` (espèces `ane`, `cheval`, `chien`). Essais 29/29 chacun ;
`scene/pomme-{ane,cheval,chien}.json` propres. *Généralisé* : dans la base, le museau long à deux naseaux, le sabot d'une
pièce, la crinière en touffes (morceau `criniere`), l'oreille tombante, la tache sur l'œil, la couleur du tour de l'œil
(`TOUR`) ; l'espèce décide, sans nom de personnage. *Propre à eux* : couleurs et habits ; le chien a `ventre` 0,86, `main` 0,82,
`pencher_ecart` 0,22, `timide_pli` 0,8, `timide_ecart` 0,27, et pas de geste `hourra` (les bras entraient dans la tête).
*Ce qui a coûté* : les quatre mouvements du chien, plus petit que la base. *Limites* : les autres habitants de la base ne sont pas
refabriqués ; cris jamais écoutés ; looks à valider.

**Suzette la blairelle, qui tient l'auberge (23 décembre)**. Femme de Barnabé ; elle n'a jamais appris à lire, donc aucune
réplique ne doit la faire lire ni écrire. `suzette.py` : le corps de `rosalie.py`, la tête de `barnabe.py`, un chignon tenu
par une cuillère, une robe à pois, un tablier à la clé. Essais 28/28, `scene/pomme-suzette.json` propre. *Propre à elle* :
`accroupi = 0.22` (sinon la cuisse rentre de 1,8 cm dans le tablier), parole 1,1. Dans le jeu (`tournee.ts`) : `AUBERGISTE`
habite la place, devant la porte (`SEUIL_AUBERGE`) ; elle vient près de l'ardoise pendant le jeu du menu, accueille Plume
le soir, et Barnabé a deux répliques de plus (`SUITES`, drole.textes.ts) une fois le menu écrit. *Leçon : un personnage de
plus dans un plan serré.* À sa place habituelle, elle était cachée par Hector puis coupée au bord ; près de l'ardoise, sa
main passait devant le menu quand elle parlait. On la fait venir, et la caméra recule avant qu'elle parle.
*Voix* : référence en deux temps (Piper, puis Chatterbox dit trois phrases vives). *Limites* : pas essayée sur un vrai téléphone.

**Personnage 26, Pistache le petit dragon, et le gabarit des mascottes (22 décembre)**. Les mascottes du vestiaire
vivent l'aventure à la place de Plume (une aventure par mascotte, choix de Jérémie). `mascotte.py` est leur gabarit
commun : le squelette, les yeux, les ancres et les réglages de `plume.py`, pour tenir partout où Plume tient et
recevoir les pièces du vestiaire. `pistache.py` n'écrit que ce qui est à lui (d'après `src/components/Dragon.tsx`).
Essais 26/26 ; `scene/pomme-pistache.json` propre. *Généralisé* : `gabarit()`, `tronc()`, `yeux()`, `pattes()`,
`expressions()`, `finir()` ; `o.depliage` (l'angle du dépliage, 78 par défaut). *Propre à lui* : cornes, crête,
membranes, queue, museau. *Ce qui a coûté* : des taches de couleur mouvantes sur un bras. Ce n'était pas la peinture :
à 78°, une zone de peau se repliait sur elle-même dans l'image ; 60° pour les mascottes. Le sourire peint doit
toucher le haut de la mâchoire, sinon on voit deux bouches quand il parle. *Limites* : pas encore placé dans un
tableau ; si une mesure change dans `plume.py`, la changer aussi dans `mascotte.py` ; look à valider.

**Personnages 27 à 32, les six autres mascottes (22 décembre)** : `boulon.py`, `gribouille.py`, `roussette.py`,
`rubis.py`, `caramel.py`, `paillette.py`, chacune d'après son dessin de `src/components`. Essais 26/26 et
`scene/pomme-<nom>.json` propre pour les sept. *Généralisé* (deuxième fois, dans `mascotte.py`) : `ventre_clair()`,
`bras()`, `tete()`, `museau()`, `queue()`, `chaussons()`. *Propre à chacune* : écran et antenne, collerette, queue
touffue, bec et plumes, oreilles et dents, crinière. *Ce qui a coûté* : le bas de la jambe doit s'arrêter 1 cm
au-dessus de la cheville (sinon elle entre dans le sol) ; un museau trop plat disparaît derrière le masque
(garder rz près de 0,07) ; ce qui dépasse sur les côtés de la tête limite les bras levés (`etirer_haut`) ;
ce qui est dressé sur la tête va dans un morceau à part (`cornes`). *Limites* : pas encore placées dans un tableau,
seule la couleur d'origine est faite, pièces du vestiaire pas essayées sur elles ; looks à valider.

**Personnages 9 à 11, Firmin et les castors du barrage (21 décembre, lot PB du pont)**. Une base commune
`atelier/personnages/castor.py` (partie de `rongeur.py` : même squelette, mêmes mains, même grain) et trois
fichiers : `firmin.py` (gilet moutarde ouvert sur le ventre, ceinture à outils, crayon à l'oreille, plan roulé
dans son étui sur le dos, parole 1,15), `brindille.py` et `copeau.py` (les deux aides, noms proposés : bretelles
rouges, short et foulard à pois ; pull rayé vert et bonnet). Corps de castor : trapu, tête large, museau court et
plat, grosse truffe, deux grandes dents orange, petites oreilles, ventre clair, queue plate en palette à écailles
en losanges, grands pieds palmés. 29 essais propres sur 29 chacun ; pommes `scene/pomme-<nom>.json` propres.

- *Généralisé* : **la nage**, pour tout personnage qui a `p.nage = True` (`mouvements.py`, réglages `NAGE`) :
  `nager` (boucle : couché dans l'eau, la tête dehors, les jambes battent), `plonger` (geste joué sur la nage :
  la queue claque, il disparaît, il remonte) et `queue` (debout, coup de queue sur le sol). **Règle de l'eau** :
  en nage, la surface passe à y = 0 du personnage ; un tableau pose le nageur à la hauteur de l'eau. Un
  mouvement peut avoir les **pieds libres** (`pieds: 'libres'` dans la fiche) : la fabrique coupe la contrainte
  qui tient les pieds au sol (influence clé par clé), `poserPieds()` ne les remet pas, le contrôle ne compte pas
  le sol pour ce corps. Un mouvement peut dire son **fond** (`fond: 'nager'`) : il se joue par-dessus lui.
  L'atelier montre l'eau (et descend la caméra) quand le mouvement est dans l'eau. Ondine pourra nager à sa
  prochaine fabrication (`p.nage = True`).
- *Défaut de la chaîne corrigé* : les mouvements en **boucle** (balancer) n'étaient jamais joués ni contrôlés :
  l'essai et l'atelier jouaient le repos à leur place. Ils sont maintenant joués comme fond. À la prochaine
  fabrication d'un autre personnage, « balancer » sera vraiment contrôlé (il peut révéler un défaut).
- *Propre à eux* : la palette (une `E` aplatie dans son propre repère, plus à plat que la racine), les dents (un
  œuf devant la mâchoire, fendu au milieu), le clair du museau fondu en dégradé (un masque net faisait une
  lisière carrée de profil), le crayon et l'étui en morceaux à part.
- *Ce qui a coûté* : en nage, les pieds tournés vers le haut entraient dans la cuisse (on les tend dans le fil de
  la jambe) ; chez les plus petits, les mains se touchaient devant (on écarte un peu les bras) ; penché, la main
  touchait le ventre (`pencher_bras` 0,7).
- *Limites* : la nage ne se déplace pas (le tableau fait avancer le nageur) ; pas d'éclaboussure ni de rides sur
  l'eau (au décor de la rivière) ; aucune réplique écrite.

**Objets du quai (21 décembre, avant le tableau 3)**. `atelier/objets/quai.py`, `caisses.py`,
`bateau_loutres.py`, `lettre_violette.py` ; aperçu `quai.html` (`PAGE=quai`, `scene/quai.json`, objets posés,
Plume pour l'échelle, pas de geste). Contrôle de fabrication propre pour les quatre.

- *Généralisé* : le **décor** (`o.decor()`, `fiche.decor` : reçoit les ombres sans en porter ; la poste
  l'utilise aussi, plus de nom en dur dans `rendu.ts`) ; un décor qui apporte son sol (`rendu(canvas, true)`) ;
  les **étiquettes couchées** (`o.etiquette(..., normale, haut)`) et l'écriture sur plusieurs lignes, sortie de
  `tri.ts` dans `src/etiquette.ts` (`plaque`, `poser`) au deuxième besoin ; les deux prises des petits côtés
  d'un objet plat (`lettre.prises_cotes`, commun à la lettre et à la lettre violette) ; le milieu d'un appui
  (`appui(..., centre=)`) enfin lu par `Tableau.pose`.
- *Faiblesse de structure trouvée et corrigée* : le relevé des volumes (`Releve`) ne savait pas lire un
  boudin d'objet (pieu, mât : la page plantait) et oubliait l'orientation d'une forme tournée dans un objet
  (la proue, la caisse de travers). Corrigé à la source, sans effet sur les tableaux existants (aucune forme
  tournée ni boudin dans leurs objets).
- *Propre à la scène* : le quai (planches, bord de pierre, eau à -0,32 m que le bateau importe), la pile de
  caisses (le jour de 4 cm entre les deux du bas est une fente debout, `entre`, pour la lettre cachée
  plus tard), le bateau (coque droite + proue tournée d'un quart de tour, sous l'eau ce qui ne se voit pas).
- *Défauts ponctuels* : les lattes des caisses peintes aussi sur le dessus (des points) ; corrigé dans la peinture.
- *Limites* : un objet posé `sur` un meuble ne suit pas son lacet (la lettre reste droite sur la caisse
  tournée) ; la lettre violette (4 mm) attend le contrôle des objets minces de l'audit pour être jugée en main.

**Corrections après l'audit de la poste (21 décembre)**. Deux angles morts du contrôle, un défaut de
la fabrique qu'ils cachaient, un bogue de placement.
- *Faiblesse de structure* : le contrôle ne jugeait pas les objets plus minces que son seuil (la
  lettre) ; corrigé à la source pour tous les objets minces (section 6). Rejouée avec la nouvelle
  règle, la poste d'avant les corrections montrait 6 endroits (doigts et pouce de Plume à travers la
  lettre pendant près de 5 s, paume de Barnabé pendant 3,6 s).
- *Faiblesse de structure* : le contrôle ne compare pas les doigts d'une même main ; le nouveau pouce
  visait l'axe du doigt voisin et, fermé à fond (pomme), y entrait de 19 à 23 mm chez Plume, 6 mm chez
  Barnabé. Corrigé dans la fabrique : le pouce s'arrête au contact (moitié du bout, rayons de forme +
  1 mm) ; le doigt voisin est le plus proche de la base du pouce (et non « le plus grand x ») ; la
  fiche porte le rayon de la vraie peau (`rPeau`) ; le contrôle de fabrication vérifie le pouce.
- *Généralisé* : la pince a une règle de choix fixe (section 8) au lieu d'une note qui faisait sauter
  le choix d'un personnage à l'autre ; elle sait tenir une chose plus près du bord quand la main ne
  peut pas la prendre plus loin (`fond`), et dit quand elle ne sait pas (`gene`) ; le geste choisit le
  tour de la chose dans la main par le poignet.
- *Défaut ponctuel* : `Tableau.placer` avec `en` ajoutait l'avance sur z monde (section 8).
- *Défaut de ressource corrigé à la source* : le pouce de Plume était trop court et partait de la paume
  tout près de son doigt : elle ne pouvait tenir la lettre qu'à 4 mm du bord, et la base du pouce
  touchait la lettre pendant 4,7 s. Son pouce passe de 4 à 4,8 cm, sa base 1 cm plus près du poignet
  (`plume.py`, `MAIN`) : la lettre tenue n'est plus touchée. Changement d'aspect discret, choisi la
  nuit sans Jérémie (image avant/après dans le dossier du projet) : à confirmer ou défaire.
- *Reste, signalé par le contrôle (la poste est « À REPRENDRE »)* : chez Plume, en arrivant sur la
  lettre (vers 2,4 s, 0,2 s en tout), ses doigts l'effleurent et son avant-bras frôle sa tête (4 mm).
  C'est le chemin d'approche de `donner.ts` qui est à reprendre (de plus loin, sa main passe par sa
  tête). Barnabé tient la lettre proprement selon la peau, bien que sa pince, calculée sur les formes,
  se dise gênée (1 mm) : l'estimation sur les formes est prudente, c'est la peau qui tranche.
- *Leçon* : un « 0 traversée » ne vaut que pour ce que le contrôle sait lire. Devant une chose nouvelle
  (plus mince, plus petite, plus souple que tout ce qui a été jugé), vérifier d'abord que le contrôle
  la voit : y enfoncer exprès un doigt et regarder s'il le dit.

**Tableau 3, l'arrivée au quai (21 décembre, nuit)**. `arrivee.html`, `src/arrivee.ts`, `scene/arrivee.json`
(contrôle propre), robot `outils/jouer-arrivee.cjs`. Le moteur ouvre la partie et l'arrivée commence d'elle-même
(`openSession` puis `waiting`, pas de `jumpToMoment`) : le bateau des loutres accoste (sans loutres), Plume saute
sur le quai, Margot bat des ailes et parle vite, Plume sort la lettre violette de sa poche et la montre, le texte
du défi (`lettre-violette-1`, selon la version) est écrit sur l'étiquette de la lettre et en grand à l'écran,
l'enfant le lit (« Lire avec Plume » pour la voix) et touche « J'ai lu », Margot l'envoie à la poste, puis un lien
mène au tableau de la poste. Construit en réunissant Margot, les objets du quai et les corrections de l'audit.

- *Généralisé* : le geste `sortir-montrer` (`src/sortir.ts`) : sortir une chose plate d'une poche et la montrer,
  face au spectateur, aussi loin que le bras atteint sans se tendre ; il sert à toute lettre, carte ou mot qu'un
  personnage sort pour le lire avec l'enfant. Le contrôle le connaît (`fait: "sortir-montrer"`).
- *Ce qui a coûté* : une chose « cachée » dans la poche reste là pour le contrôle. Il a fallu : la garder à sa
  place (pas de saut sous le sol, le contrôle le voit comme un déplacement de 10 m), la tenir hors de la pince
  pendant que la main arrive, puis la faire entrer dans la pince dans le sens de la prise ; et faire passer la main
  **du côté d'où elle prend**. Règle : **une main qui arrive sur une chose plate passe par le côté de la prise,
  et la chose entre dans la pince par son sens d'approche** (pas par le dessus).
- *Après la réunion* : le contrôle des objets minces et le pouce allongé font voir, sur la poste, le tri et la
  sacoche, un frôlement de la main de Plume en arrivant sur la chose (0,2 s, 4 mm) ; le tri case 2 (et 1, 4) a aussi
  l'avant-bras de Plume contre la lettre devant la fente (jusqu'à 1,2 s), la sacoche est effleurée pendant qu'elle
  est tenue (4 mm, la sangle mince). Le retrait de la main du receveur est enlevé (`donner.ts`) : l'avant-bras ne
  passe plus dans sa tête. Le reste est à reprendre avec la règle ci-dessus.
- *Limites* : le saut est une translation en arc avec « accroupir » (pas de vrai saut) ; Plume et Margot ne
  marchent pas ; la poche n'existe pas (la lettre apparaît dans la main) ; aucune loutre.

### Décor du quai et de la mer (lot A du prologue vivant, 21/12)

Le quai n'avait qu'une corde : 22 objets de décor `quai_*` (atelier/objets/quai_*.py), placés par
`scene/quai.decor.json` (liste `{ objet, en, y?, lacet?, echelle?, scene? }`, la page les ajoute à ses
meubles avant `Tableau.monter`). Coin du pêcheur (cabane, filet, casiers, tonneaux, seau et canne, ancre,
bitte), côté poste (réverbère, poteau à pictogrammes, paniers de poissons, fleurs, banc, la rive pavée
et ses maisons), sur l'eau (barque, bouées), au loin (phare, îlots, voiliers, nuages, mouettes), la
grande mer, et pour l'ouverture les entrées `"scene": "mer"` (l'île vue de loin, `quai_ile`, est remplacée depuis le 22/12 :
voir « L'île entière »).

- *Généralisé* : le **cylindre à fonds plats** (`Cy`, forme `'y'` de `fabrique/base.py`, tronc de cône
  si deux rayons) : il manquait pour tout ce qui est tonneau, poteau, seau, pot, phare (le boudin a des
  bouts ronds). La **maison** à toit à deux pentes (`maison()` de `objets/_quai.py`) : deuxième usage
  (île puis rive), ses tailles suivent la hauteur des murs, `fenetre` règle la taille des fenêtres.
  Peintures communes du décor : `lattes`, `douelles`, `mailles`, `bandes` (`objets/_quai.py`, le « _ »
  le fait sauter par `fabriquer.py tout`).
- *Règles du décor* : aucune forme surveillée (pas de `proxy`) : le contrôle ne le voit pas ; rien à
  moins de 0,5 m de la zone de jeu (x de -1,4 à 1,8 pour z de -1 à 1,3), rien sur la route du bateau
  (z -1,16 à -1,7, il vient de la gauche) ; les choses sur l'eau gardent le repère du bateau (origine
  au niveau du quai, flottaison à `EAU`) ; le lointain se règle avec la page (brouillard de 20 à 75 m,
  `camera.far` 150) ; `maille` 0,3 à 0,5 pour les boules et anneaux du décor (une boule pleine coûte
  1 000 triangles, soit 70 ko).
- *Ce qui a coûté* : le poids. La page du quai passe de 5,1 à 6,8 Mo (2,0 à 2,6 Mo en gzip) ; les
  anneaux et les boules en sont la moitié. L'eau du quai et la mer ne se raccordent pas parfaitement
  (motif plus fin près du quai), peu visible.
- *Propre à la scène* : les placements, le cadrage « large ».

### L'ouverture en mer et le quai vivant (lot C du prologue vivant, 21/12)

L'arrivée (`arrivee.html`) s'ouvre en mer : plan large, l'île au loin, Ondine (forme provisoire dans la page,
en attendant le lot E) mène le bateau et parle avec Plume (M1 à M8) ; au port, le décor du lot A, Margot sur
sa caisse, au revoir d'Ondine (M9, M10), saut, regard autour, Margot qui sautille, puis le moteur (R5 à R8).
Répliques : dans les fiches (`src/adventure/histoire/prologue.ts`, repères `cle` M1 à M10, R5 à R12), depuis le lot D ; la page ne les connaît que par leur repère.

- *Généralisé* (quatre communs neufs, chacun appelé par la page avec son horloge `image(dt)`) :
  `src/voix.ts` (file de paroles, promesse tenue à la FIN de la voix avec secours, bouche et « depuis quand »
  de celui qui parle, dernière consigne réentendue au haut-parleur, muet = durée estimée) ; `src/camera.ts`
  (travelling adouci entre deux vues, s'arrête si l'on tourne au doigt, `ajuster` recule l'œil sur un écran
  étroit : une vue réglée en 16/9 reste lisible sur un téléphone debout) ; `src/vie.ts` (`Vivant` : clins
  d'œil, coups d'œil autour, gestes à la demande ou d'un répertoire, poses qui s'installent ; `sauter` et
  `Sautiller` : le saut du bateau rendu commun au deuxième besoin, `GRAND` et `PETIT`) ; `src/decor.ts`
  (lire, ajouter, placer, animer le décor : né dans quai.ts, repris par l'arrivée, deuxième usage ; la poste
  le reprendra).
- *Règles apprises* : une séquence s’écrit en `async` qui attend la voix, le geste ou la caméra
  (`await dire(...)`), jamais des durées fixes ; une partie neuve invalide tout ce qui attendait (`encore(n)`).
  En mer, c'est la mer qui vient (le décor « mer » recule vers le bateau) : la caméra et les ombres restent
  autour de l'origine. Le geste contrôlé (sortir la lettre) se rejoue à l'envers pour ranger, et son début
  sert à « tapoter la poche ». Les textes « temps » ne vont qu'au journal.
- *Ce qui a coûté* : les cadrages à bord. Plume (0,9 m) est grande pour le bateau (1,3 m), le mât et le
  fanion passent devant elle : les vues « face » ont été remplacées par des vues de côté. Le champ-contrechamp
  se règle à l'œil, image par image (`window.arrivee.figer/avancer`).
- *Propre à la scène* : les vues, le chemin des sauts, la forme provisoire d'Ondine.

**Décor de la poste, d'après l'image 2D (21 décembre, matin, lot B du prologue vivant)**. Page `poste-decor.html`
(`src/poste-decor.ts`), placement `scene/poste.decor.json`. La pièce (`poste.py`) a trois murs, un plancher, un
plafond à poutres, la fenêtre à rideaux noués (le village peint derrière), la porte ouverte sur le village (chemin,
maison, arbre, ciel), un meuble à tiroirs sous les casiers, l'horloge, le tableau de liège, la patère (casquette,
parapluie), le paillasson. Dix objets posés autour : étagères (colis, balance, livres, encriers), bureau (lampe,
encrier et plume, tampon, papiers), fauteuil rouge, suspension, globe, plante, bottes, sac postal, corbeille,
pile de colis. Aucun texte peint. Rien de `tri.json`, `sacoche.json`, `poste.json` n'a bougé ; les contrôles
rejoués (poste, sacoche, tri case 0) disent les mêmes défauts qu'avant, aucun ne touche le décor.

- *Généralisé* : `atelier/objets/_poste.py` (un fichier en `_` n'est pas un objet pour la fabrique) : `colis()`
  (le colis ficelé sert aux étagères et à la pile) et `grossir()` (voir ci-dessous). Les murs de côté vont
  jusque derrière la caméra (`AVANT`) : en grand angle, on ne voit plus les bords du décor.
- *Le plan large* : il se fait **dans** la pièce, en grand angle (58° pour un écran 16/10), pas de loin (on voit
  alors une maison de poupée). Sur un écran plus étroit, l'ouverture s'élargit pour garder la même largeur de
  pièce (au plus 90°, `ajuster()` dans la page) : à reprendre dans `rendu.ts` au deuxième usage (lot D).
- *Ce qui a coûté : le poids*. En mode `assemble`, le modèle pèse environ 80 octets par triangle ; une boule
  pleine (32 × 16) en fait 1 000. La première pièce faisait 1,8 Mo. Règle : **dans un décor, les formes rondes
  prennent des mailles grossières** (`p.maille`, 0,35 à 0,7 selon la taille, plus fine pour le tapis plat qui
  se voit en entier) ; la couleur est dans l'image, pas dans les triangles. Les objets ronds prennent `lisse=True`
  (sinon facettes). Résultat : pièce 74 → 492 ko, dix objets 510 ko ; la page passe à 7,8 Mo (3,2 Mo en gzip).
- *Limites* : le village par la fenêtre est peint sur le mur (flou de près) ; Barnabé ne s'assoit pas dans le
  fauteuil (pas de pose assise) ; la page est un aperçu du lieu, sans geste ni voix (lot D).

**Personnage 4, Ondine la loutre, et le bateau en mer (21 décembre, lot E)**. `atelier/personnages/ondine.py`
(partie de `barnabe.py` : mammifère debout, plus petite et fine), 26 essais propres sur 26 (des plis « à voir »
comme chez les autres), tableau de la pomme `scene/pomme-ondine.json` propre.
Tableau contrôlé `scene/ondine-barre.json` (page `barre.html`, `PAGE=barre`) : en mer, Ondine tient la barre de la
main gauche, montre, acquiesce, salue ; Plume sur le pont avant sursaute, se réjouit, s'incline, salue ; chacune parle
à son tour et regarde l'autre. Propre : peau 0 traversée sur 540 images, paume sur la poignée 0,0 cm.

- *Généralisé* : le geste **`tenir`** (`src/tenir.ts`) : une main garde une prise `paume` d'un meuble (paume
  par-dessus, doigts refermés par `fermeturePour`) pendant que chacun joue des mouvements de la bibliothèque
  (`joue` : une pose se dose de `de` à `a`, un geste se lit depuis `de`), parle à son rythme et regarde qui parle
  (`parle`, `vers` : un personnage ou « spectateur » ; le regard glisse en 0,6 s). C'est le geste de toute scène de
  dialogue où quelqu'un tient une chose fixe. Les **places** d'un meuble (`o.place('barreur', en, lacet, main=)`,
  `fiche.places`) et un personnage posé à une place (`"sur": "bateau", "place": "barreur"`). Un meuble **levé**
  (`"y"` dans un tableau, lu aussi par `pose`) : le bateau à flot dont on met le pont au niveau du sol, pour que
  le contrôle du sol (y = 0) vaille sur le pont.
- *Propre à elle* : la marinière à rayures de travers (peinte par la hauteur, pas `rayures` qui fait des bandes
  autour d'un axe), le foulard peint, le béret en morceau à part (non surveillé), les **moustaches en morceau
  assemblé** (trop fines pour la fusion), la queue épaisse en cône, `penche_bassin` 0,7 (sinon sa main touche sa
  cuisse penchée), `ecart_bras` 49°, rythme de parole 0,85 (« rêveuse »).
- *Défaut de ressource corrigé à la source* : le bateau était trop petit pour porter une loutre debout et Plume
  (signalé par le lot C) ; agrandi de moitié (2,4 m, cabine plus haute et avancée, mât 1,15 m), pont toujours 10 cm
  sous le quai. Le quai et l'arrivée le placent 15 cm plus au large (`en` z -1,58) ; l'arrivée reste propre et le
  robot la joue jusqu'au bout. La caméra « bateau » de `quai.ts` vise encore l'ancienne place (lot A).
- *Ce qui a coûté* : placer la barreuse : une barre droite qui part du gouvernail croise son dos, sa queue ou sa
  cuisse. Méthode : mesurer la main au repos de la barreuse (`mainLibre`), mettre la poignée 6 cm devant et 5 cm
  au-dessus, la tourner vers la proue (lacet 1,2 : la barre passe sur son côté, la queue vers la poupe), puis
  faire juger par le contrôle. Règle : **une chose fixe que l'on tient se place depuis la main au repos**.
- *Limites* : la barre ne bouge pas (pas de coup de barre) ; la poignée est taillée pour la main d'Ondine (une
  autre barreuse demande de recalculer `POIGNEE`) ; Plume reste à sa place (pas de saut ici) ; aucune réplique écrite
  (le lot C les met, après relecture de Jérémie).

### La poste vivante et le prologue réuni (lot D du prologue vivant, 21/12) : bilan du prologue vivant

Réunit A (quai), B (poste), C (mer et quai), E (Ondine). Page `tri.html` : plan large de la pièce (grand angle),
Plume s'arrête sur le seuil et appelle (R9, Barnabé hors de l'image ; Jérémie, 23/12), il répond « Par ici » et elle le rejoint, Barnabé grogne et hausse les épaules, la caméra s'approche, la
sacoche tendue brille, Plume dit quoi faire (R10, 🔊 pour réentendre), un doigt tapote la cible après 6 s ; au tri,
R11 à la première lettre, les six cases brillent, R12 à chaque bonne case, Plume triste puis consolée à une
mauvaise ; retour au plan large à la fin. Les textes « temps » ne vont plus qu'au journal. Robot `jouer-tri.cjs`
(1280x720 et 844x390) vérifie R9 à R12, la cible qui brille et le doigt. L'arrivée a la vraie Ondine à la barre.

- *Répliques dans les fiches* : M1 à M10, R5 à R12 sont dans `src/adventure/histoire/prologue.ts`, avec un repère
  `cle` et `consigne` pour ce que l'enfant doit faire (types.ts) ; tests `prologue-vivant.test.ts`. Les pages ne
  connaissent que le repère : `replique('M3')` fait avancer le moteur jusqu'à elle et la dit. Le fichier
  `scene/repliques-a-relire.json` est supprimé (une seule source). Les parties types se relisent toujours (une
  partie fermée pendant l'arrivée reprend au même numéro de pas, donc un peu plus tôt dans le dialogue).
- *Généralisé (deuxième usage)* : `vivre()` (vie.ts : une image de repos vivant, quai et poste) ; `Camera.ouvrir`
  (dans une pièce on ouvre l'angle au lieu de reculer ; 7e nombre d'une vue = l'angle, interpolé) ; `decor.ts` pour
  la poste (poste-decor.ts et tri.ts ; ce qui pend se balance) ; `Tenir.poserMain()` (la main sur la barre pendant
  un repos joué par la page). Le bouton 🔊 ne recevait pas le toucher (`#tri-haut` laissait tout passer) : corrigé.
- *Propre à la scène* : le chemin d'entrée, les vues (la vue du casier passait derrière la tête de Plume : refaite
  de face ; la sacoche se montre devant le bureau), les vues en mer refaites pour le grand bateau du lot E.
- *Ce qui a coûté le plus* : les cadrages (encore), et faire passer la page du tri d'un enchaînement par minuteries à
  un fil `async` qui attend la voix. *Faiblesse de la chaîne* : les pages s'alourdissent (arrivée 13,5 Mo, 5,4 Mo
  gzip, avec Ondine) ; charger les modèles à côté de la page deviendra nécessaire avant le tableau suivant.
- *Méthode* : pour un tableau vivant, écrire d'abord le déroulé en répliques à repère dans les fiches, puis la
  page comme un fil `async` (dire, attendre, geste) ; vérifier chaque vue sur une capture figée (`figer`/`vue`).
- Contrôles : aucun tableau jugé ni geste n'a changé ; sacoche et tri case 0 rejoués, mêmes résultats qu'avant
  (vérifié sur la branche du lot B). Pixel 7 émulé et 844x390 sans erreur.

### La fluidité (21/12, « l'image est saccadée ou lente » sur un PC Windows)

- **Diagnostic** (banc `outils/fluidite.cjs`) : l'animation elle-même est juste (clés à 30 i/s interpolées,
  pas de temps réel, l'avancée d'une image coûte < 1 ms de JS). Le coût est dans le **rendu** : les ombres
  douces triplent le temps d'une image (sans carte graphique : 560 → 180 ms à l'arrivée, 730 → 160 ms à la
  poste), et il croît avec le nombre de pixels (finesse 2 sur un écran à 200 % = 4 fois plus qu'à 1).
  Les objets qui portent ombre (45 au quai) pèsent peu.
- **Fait, commun (`rendu.ts`)** : finesse plafonnée à 1,5 ; **cadence** qui baisse la finesse d'un cran
  (1,5 → 1,25 → 1 → 0,75) puis simplifie les ombres si la médiane d'une seconde passe sous 45 i/s (jamais
  remontée) ; textures envoyées à la carte graphique dès leur chargement (pas d'à-coup à la première
  apparition) ; touche F ou `#fps` : cadence et finesse affichées ; `#qualite=max` coupe le réglage.
  Dans les pages : pas de temps plafonné à 0,2 s au lieu de 0,1 s, pour qu'une machine lente saute des
  images au lieu de ralentir l'histoire.
- **Mesure sans carte graphique** (médiane entre deux images) : arrivée 153 → 111 ms, poste 405 → 190 ms,
  par la seule cadence. Les vraies millisecondes d'un PC sont à lire avec la touche F.

- **Au téléphone, la finesse s'arrête à 1** (23/12, Jérémie : « c'est complètement flou ») : `cadence` descendait à 0,75
  pixel par point sur un écran qui en a 2,6. Écran dense (2 et plus) et petit : 1,5 → 1,25 → 1, puis les ombres simples, et
  c'est tout. Coût mesuré sans carte graphique, dans la rue, ombres simples : une image à 1 coûte 20 % de plus qu'à 0,75.

- **Toute l'aventure plus légère à dessiner, à image égale** (24/12, « Oui sans dégradation »). Sur le téléphone de Jérémie, c'est le
  processeur qui retient (plus de la moitié d'une image à envoyer le décor, le reste aux poses), pas la carte graphique :
  baisser la finesse n'y ferait rien. Quatre communs, branchés par `rendu.ts` sur toutes les pages, rien à appeler :
  - `matrices.ts` : la place d'un objet n'est recalculée que s'il a bougé (identique au bit près) ;
  - `ombres.ts` : l'ombre de ce qui ne bouge pas est gardée ; à chaque image, seul ce qui bouge est redessiné par-dessus ;
  - `regrouper.ts` : les pièces immobiles de même matière partent en une seule commande, et un objet qui bouge, se cache ou change de
    couleur reprend son dessin à lui à cette image même. `#regrouper=non` dans l'adresse l'éteint, pour comparer ;
  - `solidesProches` (`solides.ts`) : la queue et les bras de Plume ne sont mesurés qu'aux pièces à leur portée. L'eau, elle,
    se dessine en une passe (`forceSinglePass`).
- **Commandes envoyées par image, avant → après** : forêt 1 584 → 415, pont 374 → 170, tempête au barrage 220 → 154, ponton 233 → 113,
  bain 164 → 71, danse de la fête 62 → 54 (là, ce sont les poses et l'ombre qui gagnent). Détail dans POIDS.md.
- **Contrôle** : `outils/fluidite-exacte.cjs` dessine la même image avec et sans, au même instant. 25 tableaux : au plus 35 pixels
  sur 204 800 qui diffèrent nettement, au bord de petites choses lointaines. À relancer sur un tableau neuf ou une matière neuve.
- **Pièges** : (1) ne jamais écrire dans `matrixWorld` ; une matrice écrite à la main demande `matrixAutoUpdate = false` ;
  (2) `monde.onBeforeRender` et `onAfterRender` sont pris ; (3) une matière avec son propre dessin (`onBeforeCompile`) n'est pas
  regroupée, et c'est voulu : la météo remplace le dessin des arbres pour les plier, et ce dessin-là, répété, les mettait tous au
  même point (vu au ponton, à la boulangerie de nuit et au barrage : c'est la comparaison d'images qui l'a montré) ;
  (4) `dist-fete-sommet`, `dist-pont`… peuvent être des raccourcis vers `apercus/prologue` : `PAGE=… npx vite build` vide alors
  tout le lien. Regarder `ls -l dist-*` avant, et supprimer le raccourci.

- **Deuxième lot : ce que le téléphone a dit** (24/12, après 15 images par seconde au pont, 21 à la danse, 22 en forêt). Les bancs d'ici, sans
  carte graphique, se trompaient de coupable. `outils/lien-prive.cjs … --mesure` pose un bouton « Mesurer »
  (`outils/mesure-telephone.js`) : la même vue sans les personnages, sans le décor, avec moitié moins de triangles, sans rien
  dessiner… et un tableau à photographier. Au pont : 66 ms par image, 41 sans les personnages, 62 sans le décor, 19 sans rien dessiner. **Commencer
  par là avant d'optimiser.** Trois communs de plus, rien à appeler :
  - `peaux.ts` : un personnage hors de l'image n'est pas dessiné (jugé sur la pose du moment), et chacun l'est à la finesse de l'écran :
    `outils/alleger.ts` range dans chaque modèle jusqu'à quatre listes de triangles plus courtes sur les mêmes points, avec leur
    écart au modèle entier ; on prend la plus courte dont l'écart reste sous 0,4 point de l'écran. `#niveaux=non` l'éteint. Les mascottes
    livrées à côté des pages ont leurs listes en relançant `npx tsx outils/mascottes.ts` ;
  - `semis.ts` : un semis immobile (InstancedMesh d'une page) ne dessine que les plants de la vue ;
  - les poses : dans une foule, le corps n'est remis à jour en entier qu'une fois par image, et ce que les queues évitent est gardé tant que rien ne bouge.
- **Triangles par image, avant → après** (écran du téléphone) : pont 1 340 000 → 450 000, forêt 1 040 000 → 720 000, danse 637 000 → environ 420 000. `fluidite-exacte.cjs`
  compare avec `#niveaux=non` (le reste doit être exact) ; les niveaux se jugent à l'œil, agrandis.

- **Troisième lot** (24/12, après 26 images par seconde au pont, 28 à 30 à la danse, 26 à 27 en forêt au téléphone). Ce qui reste : un tiers pour peindre les
  points, la moitié en calcul et en envoi. Fait, à image égale :
  - `lumiere-legere.ts` : le texte des ombres et de la lumière de three.js, sans ce qui donne zéro ou se répète (17 lectures d'ombre → 9).
    `#lumiere=non` l'éteint. **Leçon** : la version publiée de three.js n'a pas les lignes vides de ses sources ; la retouche ne se
    reconnaissait pas, ne faisait rien, et la comparaison d'images était donc parfaite. C'est le test (`lumiere-legere.test.ts`) qui l'a dit : une
    retouche de texte a toujours un test qui prouve qu'elle s'applique ;
  - `regrouper.ts` : des pièces de couleurs unies différentes se fondent (la couleur passe sur les points), et ce qui bouge d'un bloc porte son
    ombre d'un bloc. Forêt : 415 → 212 commandes par image.
  - Mesuré au téléphone (17 h 41) : pont 29, danse 31 à 32, forêt 29 à 30 images par seconde ; avec la lumière d'avant, 27, 28 et 27. Piste gardée pour
    plus tard : moitié moins de triangles donnerait 40 à 43 ; les arbres et les rochers n'ont pas encore de niveaux.
  - Écarté, mesuré : peindre d'abord ce qui est devant. Les points recouverts coûtent peu dans nos tableaux.
  - La page de mesure arrête l'histoire pendant les essais : au pont, la caméra changeait entre deux lignes du tableau (26 puis 18).

### Une page d'essai privée, quand githack ne s'ouvre pas (24/12)

Le lien githack est resté sur son titre blanc chez Jérémie, au téléphone et à l'ordinateur, sur la version du jour comme sur celle d'avant ; servies d'ici,
les deux s'ouvrent aussi vite. Cause exacte pas prouvée (githack n'est pas joignable d'ici) ; un tableau y demande de 100 à 400 fichiers.
Deuxième fois après les visites de l'enquête, donc un outil : `node outils/lien-prive.cjs <page> '<ce qu'on met après #>' '<titre>' '<description>'`
range le tableau dans 3 à 5 fichiers (`dist-prive/<page>/`, 6 à 19 Mo) à publier en Artifact privé avec publish_files. L'avancée du
chargement se voit en bas de la page. Ni voix enregistrées ni vestiaire dedans ; un seul tableau, pas l'histoire enchaînée.

### Barnabé assis, la patte plâtrée (21/12, « il doit avoir un plâtre et être assis »)

- **Commun, le geste s'asseoir** (`Personnage.asseoir`) : le bassin descend jusqu'à ce que le bas des volumes
  du bassin touche l'assise ; chaque pied va au sol sous le genou, ou là où on le pose (jambe tendue, la plante
  suit la jambe). `mouvoir()` et `poserPieds()` en tiennent compte : **tous les gestes existants (donner, tenir,
  la vie) se jouent assis sans rien savoir de la chaise**. Assis, les mouvements gardent leurs tours mais pas
  le déplacement ni la bascule du bassin (sinon « pencher » enfonce le ventre dans l'assise : 8 cm mesurés).
- **Commun, côté atelier et tableau** : un meuble déclare sa place assise, `o.place('assis', …, assise=hauteur)` ;
  le tableau y met le personnage avec `sur` / `place`, et `pieds: { R: 'tabouret' }` pose un pied sur l'appui
  d'un meuble (`Tableau.piedsPoses` : talon et épaisseur de la jambe, plâtre compris, lus dans les volumes).
- **Propre à la scène** : fauteuil refait à la taille de Barnabé (assise à 17,5 cm pour que ses courtes
  cuisses restent à plat, assise qui s'arrête avant les genoux, accoudoirs écartés à 47 cm de son axe pour ses
  bras qui pendent), tabouret, béquille fabriquée déjà penchée, pièce `platre` (une jambe, sur l'ancre pieds).
  Le fauteuil a quitté le décor (`poste.decor.json`) pour entrer dans les tableaux contrôlés (sacoche, tri).
- **Leçons** : (1) un `C` est une gélule : ses bouts arrondis ont le rayon du cylindre (un pouf en `C` de
  13 cm de rayon montait de 13 cm) ; pour un fond plat, `Cy` et un œuf plat comme volume. (2) Se caler en
  arrière (buste penché de 0,08) suffisait à forcer Plume à se pencher et à se cogner la tête : `dos` vaut 0.
  (3) Le fauteuil a été avancé de 8 cm (la main tendue touchait le casier). Contrôles rejoués : sacoche et six
  cases identiques à avant (restent les 4 mm connus de la main de Plume) ; une image de 3 mm en plus, case 2.
- **Visage plus doux** (deuxième besoin après Ondine, même recette, notée ici pour le prochain) : paupière au
  repos plus haute (Barnabé 0,024 → 0,04), sourcils montés et bout intérieur relevé (`Rz(s*0,14)` après le
  `Ry`), un reste de sourire au repos (`expression('neutre', retouches=dict(sourire=0.4))`), arcs du sourire
  peints plus larges ; côté page, humeur de fond `triste: 0.15` au lieu de `fache: 0.25`. Chaque visage a ses
  nombres : on n'en fait pas une fonction, la recette suffit.

### Le poids des pages (21/12, « la page de l'arrivée fait 13,5 Mo »)

- **Ce qui est généralisé** : la construction allège tout ce qui entre dans une page, pour toutes les pages d'un coup
  (`vite.config.ts`, greffon `modeles-alleges`) : chaque `.glb` est quantifié puis compressé Meshopt
  (`outils/alleger.ts` : pas de `reorder`, l'ordre des points est gardé ; pas de `prune`), chaque image de l'atelier passe en
  WebP SANS perte (mêmes pixels). Les fichiers fabriqués ne changent pas et les contrôles les lisent toujours : leurs
  résultats ne peuvent pas bouger. Un seul lecteur de modèles, `src/chargeur.ts` (GLTFLoader + décodeur Meshopt), à
  utiliser partout au lieu de `new GLTFLoader()`. Cache dans `node_modules/.cache/alleger` ; `ALLEGER=0` pour comparer.
- **Résultat** : arrivée 13,5 → 5,6 Mo (gzip 5,4 → 2,6), tri 8,9 → 4,0, quai 7,1 → 3,0, poste 7,4 → 3,4, barre 7,6 → 3,4,
  décor de la poste 8,0 → 3,6, atelier 21,6 → 8,5. Détail dans POIDS.md.
- **Vérifié** : mêmes images à l'œil, l'écart (comparé pixel par pixel sur l'atelier, quatre personnages) n'est qu'un liseré
  d'un pixel sur les bords (normales 8 bits) ; robots verts ; Pixel 7 sans erreur.
- **Pas fait, et pourquoi** : modèles « à côté » de la page au lieu du base64 (encore ≈ 25 % de moins) : il faudrait
  publier plusieurs fichiers par aperçu et changer les robots ; partage entre pages : chaque aperçu est une adresse à
  part, le navigateur ne partage rien. Dans le jeu, les deux viendront d'eux-mêmes (fichiers servis, cache).

### La boulangerie et le bout du quai (lot I de la tournée, 21/12)

Deux lieux de la tournée du village, en décor seulement (les tableaux T4 et T5 viendront au lot J) :
- **la boulangerie de Rosalie**, vue de la rue (`boulangerie.py`, page `boulangerie.html`, `scene/boulangerie.json` et
  `scene/boulangerie.decor.json`) : maison à étage, vitrine OUVERTE sur la boutique (une vraie pièce derrière : comptoir,
  caisse, cloche à biscuits, étagères de pains, gâteaux sur la tablette), porte vitrée et clochette, fenêtre de la
  cuisine et son rebord (tarte qui refroidit, lettre du jeu posée sur l'appui `rebord`), store rayé, enseigne à
  pictogramme, bandeau vierge (étiquette `enseigne`, le jeu y écrira le nom). La rue (`boulangerie_rue.py` : pavé,
  trottoir, quatre maisons voisines par `maison()`, arbre) et l'étal (`boulangerie_etal.py` : paniers, ardoise à
  pictogrammes, sacs de farine, bidon).
- **le bout du quai** (dans `scene/quai.decor.json`, x de -2,6 à -6,8) : la jetée (`quai_bout.py` : planches en travers,
  pieux, garde-corps de corde, échelle), le grand filet sur chevalet (`quai_filet_lettre.py`), le banc du capitaine
  (`quai_banc_capitaine.py` : place assise `assis`, lanterne, tasse, longue-vue), la corde enroulée (`quai_corde.py`).
  Page `quai.html`, vues « Bout du quai », « Filet », « Capitaine ».

- *Généralisé* : l'**accroche** (`o.accroche(nom, centre, normale, haut)`, `fiche.accroches`) : où un petit objet du jeu
  tient debout sur un meuble sans geste (la lettre prise dans les mailles du filet). La page l'y pose (quaternion
  `makeBasis` : le dessus de la lettre sur la normale, son haut sur `haut`) ; le tableau T5 n'aura qu'à la reprendre.
  Couchée sur un rebord, une lettre n'en a pas besoin : un **appui** suffit (`objets: [{ sur, en }]`).
- *Réutilisé sans rien refaire* : les objets du quai servent ailleurs (réverbère, banc, pots, tonneau, panier dans la rue
  de la boulangerie ; casier, bouée, bitte sur la jetée) ; `maison()` sert une troisième fois (rue). Un objet de décor
  n'appartient pas à un lieu : son préfixe dit seulement où il est né.
- *À savoir pour le lot J* : une `place` debout se tient sur le PREMIER appui du meuble (`appui()`) ; pour la boulangerie
  c'est le rebord : Rosalie et Plume y seront posées par `en`, pas par `place` (les places de `boulangerie.py` disent où,
  le bouton « Places » de la page les montre). La place assise du banc du capitaine, elle, marche comme le fauteuil.
- *Ce qui a coûté* : rien de difficile ; le poids reste raisonnable (boulangerie 2,6 Mo, gzip 1,1) ; les petites
  boules (pains, fleurs, choux) en sont l'essentiel : `maille` 0,35 partout.
- *Propre à la scène* : les placements, la vitrine sans verre (aucune transparence : on voit dedans), le filet opaque
  (mailles peintes).

### Personnages 5 à 7, Rosalie, Hector, le Capitaine Écaille (21/12, lot G de la tournée du village)

`atelier/personnages/rosalie.py` (ourse boulangère, partie de `barnabe.py`), `hector.py` (héron, parti de `margot.py`),
`capitaine.py` (vieille tortue, partie de `ondine.py`). 26 essais propres sur 26 pour chacun ; tableaux de la pomme
`scene/pomme-rosalie.json` (table de Barnabé : même carrure), `pomme-hector.json`, `pomme-capitaine.json` propres, plans
trouvés. Looks proposés, à valider par Jérémie. Aucun fichier commun touché : la recette suffit pour trois espèces.

- *Généralisé* : rien de neuf dans la fabrique. La règle « on part du plus proche » tient : un oiseau de `margot.py`, un
  mammifère trapu de `barnabe.py`, un mammifère moyen de `ondine.py` ; une espèce nouvelle (la tortue) = le plus proche
  + une forme de plus (la carapace, un œuf du corps sur `chest`, surveillé comme le reste).
- *Leçons* : (1) **le ventre ne grossit pas sans raccourcir l'accroupi** : Rosalie plus ronde que Barnabé (1 cm de plus) et
  le capitaine plus trapu (jambes 13 cm) rentraient dans le ventre accroupis ; on garde les rayons du ventre du personnage
  de départ, on arrondit par la peinture et les accessoires. (2) À l'inverse, des **pattes longues passent** si le corps est
  plus petit et plus haut (Hector : cuisse 16, jambe 22 cm, ventre 18 × 17 × 20 cm) : c'est le rapport ventre/jambes qui
  compte, pas la longueur. (3) Un **long cou** = `cou` de `bipede` allongé (33 cm) et une gélule `cou` sur `chest`, plus
  large en bas. (4) Deux plumes de crête sur les os `ear` se soudent si elles partent trop près : 5 cm d'écart au moins.
  (5) Une forme du dos qui descend jusqu'aux cuisses (la carapace) soude la peau du buste aux cuisses : la garder au-dessus
  du bassin. (6) Une **casquette à visière** couvre les sourcils quand ils montent : `p.sourcils(haut=0.007)` et sourcils un
  peu plus bas. (7) Paupière au repos près du bord visible (Rosalie 0,05 pour un œil de 0,055) : yeux grands ouverts,
  plus aimables ; `ferme` augmenté d'autant. (8) Un personnage sans oreilles garde ses os `ear` (avertissement « ne déforme
  aucun point », sans conséquence).
- *Propre à chacun* : Rosalie (robe rose, tablier peint avec bavette, poche et farine, fichu rouge à pois en morceau à
  part, oreilles rondes en haut, rythme 0,95) ; Hector (gris bleuté, cou blanc à « boutons », nœud papillon peint, bande
  noire de l'œil à la nuque, crête de deux plumes, bec poignard, rythme 0,85) ; le capitaine (plastron à plaques, carapace
  à écailles à six côtés peintes, taches de l'âge, gros sourcils blancs, casquette bleu marine à ancre dorée en morceau à
  part, pas d'oreilles, rythme 0,7).
- *Ce qui a coûté* : peu ; les deux ventres trop gros (un essai chacun) et la place de la casquette (trois essais à l'œil).
- *Limites* : « lent » n'existe que dans la parole : la bibliothèque n'a pas de vitesse par personnage (la page peut jouer
  ses mouvements plus lentement si un tableau le demande). Hector ne plie pas le cou en S (gélule droite) ; il ne vole pas.
  La barbiche du capitaine a été retirée (elle se lisait comme une dent).

### La hutte et le barrage des castors (lot PD du pont, 21/12)

Le lieu `riviere.hutte` (solution B du pont, tableau T3 et réconciliation à venir au lot PF), en décor seulement : page
`hutte.html` (`src/hutte.ts`), `scene/hutte.json` (la souche et le vieux plan), `scene/hutte.decor.json`, `scene/hutte.lieu.json`
(sortie vers la rive ouest par le chemin de la berge). Repère et mesures communes : `atelier/objets/_hutte.py` (la rivière vient
du fond -z, rive ouest à gauche où l'on joue, barrage en z = -2,6, lac des castors derrière, passerelle en z = 2,5 ; depuis le 22/12 elle est posée SUR le barrage, voir la fin du carnet).

- **Barrage à états** (ceux des fiches : ouvert, cran-1, cran-2, ferme, avec-passe) : seuil de pierres et pieux
  (`hutte_barrage`), trois crans de fagots de saule (`hutte_cran`), leur bout gauche à part (`hutte_cran_bout`) que la passe
  (`hutte_passe`) remplace. `src/barrage.ts` : `montrer(etat)` montre les crans, monte le lac (il affleure le haut du barrage),
  fait passer la chute par-dessus tout le barrage ou par la passe seule, et quand il est fermé l'eau d'aval baisse et ralentit
  (« l'eau n'arrive plus jusqu'à ma roue »). Ce qui flotte suit le niveau (roseaux, réserve de branches).
- **Commun : l'eau qui coule, `src/eau.ts`** (né ici, repris par le lot PC pour la rivière sous le pont). Une eau n'est pas
  fabriquée par l'atelier : c'est un ruban posé par la page le long de points, avec un motif dessiné au canvas (rides, filets,
  écume) qui défile. Trois genres : `nappe` (rivière, lac), `chute`, `ecume` (une transparence posée 1 cm au-dessus de la
  nappe). Un niveau qui change, une pente, un rapide : on repose les points (`poser`). Piège : `computeVertexNormals` garde
  l'ancienne taille de l'attribut quand le nombre de points change (eau noire) : supprimer `normal` avant.
- **Relief** (demande de Jérémie, 21/12 : « pas de grandes plaines plates », on est sur une île) : la zone de jeu reste plate,
  mais tout autour le sol monte (bosses `BOSSES` de `_hutte.py`, `hauteur(x, z)` donne le `y` des arbres du décor), la rive est
  est 40 cm plus haute que la rive ouest (blocs de roche au bord de l'eau), la passerelle monte de l'une à l'autre, l'eau
  d'aval descend d'une petite marche (rapide écumeux) et se brise derrière trois rochers ; au fond, la cascade du rocher,
  les collines, la montagne du Grand Sapin dans la brume.
- **Écritures** : les six fagots sont identiques, seule leur plaquette (étiquette `nom`) dit leur bois, remplie depuis le
  défi `liste-des-fagots` (identifiant sans son numéro, en imprimerie Andika) ; le vieux plan (`vieux_plan`) porte un dessin
  sans mot (rivière, barrage, passe, flèche, roue) et une étiquette `texte` remplie par le défi `vieux-plan`. Les défis du pont
  sont en tranche 2 : la page lit `AVENTURE` entière, pas `HISTOIRE` (coupée à la tranche 1).
- Places (sol de `hutte_rive`) : `plume` devant le tas, `firmin` au bout du barrage, `plan` devant la souche. Fagots : prise
  `deux-mains` par les liens, cœur surveillé (`proxy='objet'`), pour le geste « porter » du lot PE.
- **Nature plus détaillée** (Jérémie, 21/12 13 h 30 : « un niveau de détail supérieur, notamment sur la nature ») : fleurs des
  champs, fougères, buissons à baies, bouleaux, nénuphars (ils flottent avec le niveau), libellules au ras de l'eau (vol par
  à-coups) et papillons (`place_papillon` repris). Semés par un petit script autour de la zone de jeu, avec `hauteur(x, z)` ;
  rien de haut entre la caméra du plan large et le lieu (sinon un feuillage bouche l'image).
- *Propre à la scène* : les placements, la hutte (dôme de branches peint par `branchages()`), le lointain.
- *Ce qui a coûté* : l'eau noire (normales), le relief demandé en cours de route ; poids de la page 3,8 Mo (1,8 Mo gzip).

### Les lettres qu'on ne trouve pas (indices oraux et fin de tournée, 21/12)

Jérémie, en jouant : la lettre « vers le port » introuvable, celle du rebord invisible de la place, les enveloppes sans
nom, comment remettre une lettre, et rien ne disait de retourner à la poste (ni ne laissait dire « j'ai fini »).
- **Une piste se lit d'abord** : le mot de Margot (palier 1) dit aussi « Une autre est au port ». Les indices oraux
  disent où aller, jamais quoi toucher (pas de doigt, pas de lueur).
- **Commun, dans les fiches** : `ARRIVEES_PROLOGUE` (dit une fois en arrivant, si la condition tient) a servi une
  deuxième fois pour les indices (V3a, V3b, V12a, V14a, V18a, V5b.*) ; nouveau `RELANCES_PROLOGUE` : dit une fois quand
  la condition tient depuis `apres` secondes où l'enfant peut toucher (0 : à la première attente ; V2a comment donner
  une lettre, V14b Margot au quai après 45 s). La page compte le temps (`compterRelances`) ; `survol` = Margot passe
  au-dessus (`PassageMargot.survoler`, vol commun). `#calme` coupe les relances à délai pour les robots.
- **Fin de tournée** : moment `tournee-finie` (répétable, à la poste, dès 5 lettres remises) ; fin-du-prologue demande
  `sait tournee.finie`. Le choix est en **boutons écrits** (`CHOIX_EN_BOUTONS`, `#fin-tournee`), pas dans l'image
  (Jérémie : « choix clair écrit avec bouton »). « Pas encore » ressort par la porte, la question revient à la visite suivante.
- **La dernière lettre** (26/12) : quand il n'en reste qu'une à trouver, son indice du lieu (V6a, V3b ou V15a) est redit mot
  pour mot chez Barnabé, avant sa question (`INDICE_DE_LA_DERNIERE`, prologue.ts) : les voix enregistrées servent. À deux ou trois, rien de plus.
- **Propre à la scène** : la lettre du rebord agrandie (×2,2) qui frémit au vent (`venter`) ; noms des enveloppes l7,
  l8, recette dans `nom-sur-enveloppe` (P1).
- **Un lieu vu d'un autre est souvent une autre copie** (22/12, « on ne voit toujours pas la lettre depuis la place ») :
  la boulangerie vue de la place est la façade `facade.boulangerie` du décor de la place, pas le décor de la boulangerie.
  Ce qui doit se voir de loin se pose aussi sur la copie (`lettre` dans place.decor.json, même id : LETTRES_VUES la
  cache quand elle est trouvée). Une lettre à plat ne se voit que par la tranche : elle est debout contre la fenêtre.
  Vérifier d'où on la voit vraiment (hook `tournee.lettreRebord()`, capture au format téléphone) : un réverbère la cachait.
- Robots : jouer-tournee-lettres vérifie les indices dits, « pas encore » puis « oui » (buts et indices revus le 23/12 : « Guider pas à pas ») ; jouer-prologue clique « oui ».

### Guider pas à pas (début de la tournée, 23/12)

Jérémie : « on a des lettres, mais on sait pas du tout où aller […] que l'enfant soit vraiment un peu guidé pas à pas ».
- **Un seul but à la fois**, dans les fiches : `BUTS_PROLOGUE` (prologue.ts), par étape puis par lieu ; le premier qui tient
  est le but. Il se dit quand il devient nouveau (en arrivant, après un geste) et se redit après 20 s sans toucher ; sur la place, la relance d'après dit les choix (`CHOIX_DE_LA_PLACE`). `vers` : le chemin dont Plume parle.
- **Dire une fois, puis laisser faire** (Jérémie, 23/12 : « attends pour voir si l'enfant connaît la direction ») :
  `src/but-dit.ts`. Une étape (`etape`, la même dans tous les lieux) ne se redit pas à chaque lieu traversé ; elle se redit
  s'il s'arrête, plus tôt après un mauvais chemin, et dès l'arrivée au troisième détour. Toucher autre chose ne remet pas
  les relances à zéro. Une phrase qui apprend quelque chose de plus que celle du lieu d'avant est `neuf`.
- **Un indice n'est pas un but** : `ARRIVEES_PROLOGUE` ne garde que les petits indices oraux (arbre, fenêtre), dits une fois.
- **Obligatoire ou en plus** : la tournée ne se finit qu'avec les lettres du mot de Margot (banc, port) trouvées ; l'arbre,
  la fenêtre et le filet peuvent être manqués (l1 à l4 et celle de Barnabé font cinq).
- **Le robot qui se laisse guider** (`jouer-tournee-guidee`) ne connaît que `tournee.etat().but` : s'il se perd, l'enfant
  aussi. À refaire pour un autre chapitre qui reçoit des buts.
- `search` ne rend pas le chemin le plus court : une partie menée à un point précis s'écrit coup par coup (`TOURNEE_FAITE`).

### À qui est cette lettre ? (23/12)

Jérémie : « j'ai aucun moyen de savoir quel personnage s'appelle comment ». Trois aides, dans la tournée :
l'enveloppe porte une petite adresse sous le nom (`ADRESSES_DES_LETTRES`, `adresse` de `remplirSacoche`) ; le premier
toucher sur un habitant lui fait dire son nom (`PRESENTATIONS`, `new Droles(gens, true)`) ; Plume, si l'enfant hésite, dit
de lire l'enveloppe ou de toucher quelqu'un (`LIS_L_ENVELOPPE`, `QUI_EST_QUI`, but `G6`).

- Une personne touchée répond avant une farce et avant un chemin (sauf sous le rond doré) : de près dans la rue, la zone
  du chemin de la place couvrait Mila, et la toucher faisait quitter la rue. Derrière une boîte : la tête la plus près du doigt.
- La sacoche ne doit pas descendre : cinq enveloppes plus hautes cachaient une boîte, et le doigt touchait l'enveloppe.
- Robot : `jouer-droles.cjs [--telephone]` touche les sept et vérifie qu'ils disent leur nom.

### Les lettres du décor (23/12)

- Une lettre se cherche par son `id` (`lettre.l5`, `lettre`), jamais par son modèle : elles ont toutes le même. `parNom` rendait la lettre du tilleul ou du filet quand on demandait celle de la boulangerie ; l'une revenait, ou disparaissait, selon l'autre.
- `majDecor` passe avant l'image, pour toutes les parties : en reprenant, rien de déjà ramassé ne se voit pendant l'arrivée. Contrôlé par `etat().lettresVues` (jouer-tournee-lettres, jouer-reprise).
- Rue de Mirabou : la sacoche (V2a) se dit avant « Touche une boîte pour lire son nom… » (V5), le geste à faire venant en dernier.
- Le but se dit en dernier (`aDire` dans `promenade`) : ce qui se présente tout seul (horloge à oiseau, album, jeu) passe avant, puis « Touche la porte ». Devant les boîtes de près, V5 se redit jusqu’à la première boîte lue. Robot : jouer-tournee-ordre (avec les jeux annexes).
- Se faire couper la parole (23/12) : `voix.reste` dit combien de secondes il reste à la réplique en cours. À la poste, la remarque sur l'horloge à oiseau vient avant Margot, qui entre sur les derniers mots (`lHorloge(n, true)`, dans le temps « Margot entre » de `fin-du-tri`) : la phrase s'entend jusqu'au bout, sans blanc après elle. Avec Rubis, son choix (chanter, plus tard) se fait d'abord.
- Pas de bouton entre le tri et la tournée (`enchaine` dans jouer.ts) : on est toujours à la poste, il n'y a rien à valider.
- Ce que l'histoire attend passe devant un jeu annexe qui en cache un coin (`devant` : le filet et la vieille machine de Boulon).

### Les maisons de pêcheurs du port (23/12)
Jérémie, devant les trois maisons du quai du ponton : « maisons trop mal dessinées », « avec un aspect pêcheur en plus ». Elles
venaient de `_quai.maison`, une boîte à façade peinte faite pour être vue de LOIN, posée à cinq mètres de la caméra.
- **Une maison vue de près vient de `_village.facade`** (porte à la taille des personnages, volets et fenêtres en relief) ;
  `_quai.maison` ne sert plus que pour le lointain. Il en reste de près autour de la boulangerie (`boulangerie_rue`).
- *Commun* : `facade(bardage=(couleur, joint, y0))`, des planches à clins au-dessus de y0, pignons compris ; `_pecheur.py`, ce
  qu'on accroche aux murs d'un port (barques fleuries, flotteurs, rames, bouées de casier, poissons, enseigne, girouette, hublot).
- *Propre au port* : `port_maison_a`, `_b`, `_c`, posées par `scene/ponton.decor.json` (ponton, bateau, nuit, courrier).
- *Largeur à prévoir* : une fenêtre à volets prend 1,15 m, une porte 1 m. Plus étroit, les volets passent sur la porte.

### Le toit des maisons (23/12)
- Un toit fait d'une boîte tournée d'un huitième de tour est juste de face, faux de côté : son bout est un losange dont la moitié basse
  couvre le mur. Un décor se regarde aussi DE CÔTÉ avant d'être livré.
- Commun : `toit_deux_pans` (`atelier/objets/_toits.py`), deux pans épais et un pignon ; il sert à `_village.facade`, `_quai.maison`,
  `_quai.cabane`, la boulangerie, le théâtre. La forme `Prisme` (`base.py`) étire un contour convexe : à prendre pour tout ce qui a un profil.
- Le pignon est une forme à part (`pignon<n>`) : c'est lui, et non le toit, que « Mirabou en couleurs » repeint avec le mur.
- Une fenêtre plus haute que le mur devient d'elle-même une lucarne (`lucarne_`, `_village.py`) : avant, elle flottait devant le toit.
- Un modèle de bâtiment refait : relancer aussi `npx tsx outils/miniatures.ts` (île vue de loin, carte à survoler).

## Ce qui est commun, ce qui est propre à un personnage

- **Commun** (aucun nom de personnage dedans) : toute la fabrique, la bibliothèque de mouvements,
  tout `src/`, tous les outils, les pièces et les objets.
- **Propre à un personnage** : son fichier de description, les réglages `p.aisance`,
  `p.repos_bras`, `p.cou`, et le plan de chacun de ses tableaux (trouvé par le contrôle).
- **Pas encore fait** : voir [BILAN.md](BILAN.md).

### La place et la rue de Mirabou (lot H de la tournée, 21/12)

Deux lieux d'un coup, dans une seule page (`village.html`, `src/village.ts`) : la **place**, carrefour du village
(`scene/place.decor.json`) et la **rue de Mirabou** (`scene/rue.decor.json`). Aucun personnage nouveau (Plume pour
l'échelle) ; rien dans les scènes contrôlées.

- **Façade commune** (`atelier/objets/_village.py`, `facade()`) : neuf façades le demandaient d'un coup (poste,
  auberge, boulangerie, maisons de la place et de la rue), d'où un module dès le premier usage. Relief vrai (porte et
  chambranle, fenêtres à croisillons, volets, jardinières, balcon, store, lucarne, cheminée, enseigne pendue) ; seuls
  l'enduit, les pierres d'angle et les tuiles sont peints. Échelle : porte de 1,35 m (Barnabé 1,3 m, Plume 0,9 m).
  Pictogrammes peints communs (`picto()` : enveloppe, pain, lit, ancre, maison, roue, chope), jamais de texte.
- **Zones** (nouveau, `o.zone(nom, centre, demi)`, fiche `zones`) : la partie qu'on touche d'un gros objet (porte d'une
  façade, bras du poteau, bout d'un chemin sur le sol). Ce que le toucher fait n'est pas dans l'objet : le fichier de
  décor le dit dans `sorties` (`{ vers | choix, touche, zone }`), lu par `decor.sorties()`, pour la navigation (lot N).
- **Accroches** (`o.accroche(nom, centre, normale, haut)`, fiche `accroches`, nées en même temps au filet du lot I) :
  un objet accroché à un autre le suit et peut bouger seul. Décor : `{ "sur": id, "accroche": nom }` ; sens donné par
  `decor.orienter()` (dessus +y vers la normale, haut -z vers « haut » ; normale (0, 1, 0) et haut (0, 0, -1) gardent
  l'objet tel quel). Usages : le drapeau des boîtes (`rue_drapeau`, levé par `decor.lever()`), la lettre coincée dans
  le tilleul, la queue du chat, la lettre du filet. Les deux lots avaient écrit chacun leur accroche : réunies en une. `boite_lettres.faire`
  prend `drapeau=False` (la boîte de la poste ne change pas).
- **Ids dans le décor** (`"id"`) : ce que le jeu touche ou anime (`boite.mila`, `poteau`, `facade.poste`…) ; sans id,
  c'est `decor<i>` comme avant.
- **Place vivante** (demande de Jérémie : « des petits animaux, des objets animés, parfois cliquables ») : moineaux qui
  picorent et s'envolent au toucher, chat roux qui dort (queue qui bat) et lève la tête, papillons, girouette qui tourne
  d'un tour. Objets entiers animés par la page (position, échelle), pas de squelette : suffisant pour des bêtes de décor.
- **Les chemins de la place** (22/12, Jérémie) : le port à gauche, le moulin à droite, comme sur le plan de l'île. Le poteau est à
  droite au premier plan, hors des façades ; la flèche du jardin s'y accroche (même chemin que le moulin). Leçon : deux bras qui
  partent du même côté se superposent vus de la caméra (toucher la rue menait au port) ; le plus loin va en haut, le plus près en bas.
- Noms : les boîtes reçoivent les noms des fiches (`ELEMENTS` boites-aux-lettres, Andika) ; les bras du poteau restent
  vierges tant que les fiches ne nomment pas les lieux (**à écrire**).
- Coût : les sols (une boîte peinte de 28 × 22 m) demandent une image de 2048 pour des pavés nets ; le lointain
  (`village_fond`, maisons de `_quai.maison`) se règle petit et loin, sinon il fait des blocs roses au-dessus des toits.
- Page : 3,7 Mo (1,7 Mo gzip) pour les deux lieux.
- **Un seul village** (retour de Jérémie : « voir la boulangerie et la rue depuis la place, de manière cohérente ») :
  `scene/village.json` donne à chaque lieu sa place dans le village (`en`, `lacet` de son repère). La page monte chaque
  lieu dans un groupe posé là : depuis la place, la rue de Mirabou est la vraie rue qui part entre la poste et l'auberge ;
  depuis le bout de la rue, on voit la place. Les sols se raccordent (place jusqu'à z = -6, rue à partir de x = -8,4).
  La boulangerie de la place est l'objet du lot I (`boulangerie`). Une vue est écrite dans le repère du lieu et posée
  dans le village ; le soleil suit le lieu où l'on est. À reprendre par la navigation (lot N).
- Fontaine : bassin creux (fond bas + couronne de blocs), eau à part (`place_fontaine_eau`, accrochée) qui frémit, ronds
  (`place_fontaine_rond`) qui s'élargissent et s'effacent. Chat redessiné en quatre objets accrochés (corps sur
  l'accroche « chat » du banc, tête, pattes, queue) : au toucher il s'assoit, fait sa toilette, se recouche.
- Deuxième retour de Jérémie (« une rue qui mène sur rien, sur l'herbe, pas possible ») : la rue a ses maisons d'en face
  (z = 2,4, regardant la rue) et un bout fermé (petite place dallée et une maison) ; vue large en enfilade, angle
  ouvert (`cam.ouvrir`) dans la rue étroite au lieu de reculer dans les maisons. Leçon : dans un village en un seul
  monde, la caméra d'un lieu ne peut plus se mettre « où il n'y a rien » ; choisir les vues dans la rue, pas au-dessus.
  Un décor d'un lieu peut tomber dans un autre (un arbre de la rue devant la porte de la poste) : vérifier chaque lieu
  depuis les autres. Moineaux : ailes à part (accrochées), repliées au sol, battantes en vol. Jets de la fontaine à
  part, en arc depuis le bord de la vasque, translucides.
- Troisième retour (le fond de la rue), décision de Jérémie sur le plan de l'île (option A) : au fond, la rue
  **tourne** vers la gare (puis l'épicerie et l'école, plus tard). La maison du fond (`rue_maison_fond`, façon `fond`,
  aussi large que la rue, celle de la sixième boîte) fait le mur extérieur du virage ; la ruelle part vers +z puis +x,
  bordée de maisons ; la **tour de la gare** (`village_gare`) dépasse au-dessus du toit du fond, visible depuis la place. (Remplacé le 22/12
  par la place de la gare : « La place de la gare », plus bas.)
  Rien à toucher au fond pendant le prologue. Leçon : un bout de rue se ferme par des façades qui se touchent (jamais
  des maisons isolées avec de l'herbe entre elles) et on dit où elle va par un repère haut (tour, clocher) vu de loin.
- Lire les lieux (Jérémie : « on essaie que l'enfant lise ») : chaque devanture a un **bandeau** (`_village.bandeau()`,
  étiquette `enseigne` vierge) où la page écrit en grand POSTE, AUBERGE, BOULANGERIE ; les bras du poteau, élargis,
  portent PORT, RUE DE MIRABOU, MOULIN. Les mots sont ceux demandés par Jérémie ; les lieux n'ont pas encore de nom
  dans les fiches (monde.ts) : le lot J les y mettra. Encre sombre sur fond clair (bras beiges, bandeau de la
  boulangerie), claire sur fond de couleur. Un store au-dessus d'un bandeau le cache vu d'en bas : store baissé.
- L'aire de jeux de la rue (Jérémie : « l'arbre en plein milieu, la maison derrière reculée sans raison ») : le creux
  entre deux maisons devient un lieu **qui a une raison d'être** : clôture basse à portillon, sol de sable, muret au
  fond devant des maisons rapprochées, le tilleul (lettre, perchoir) dans le coin. Objets `rue_jeux_*` (atelier/objets/
  rue_jeux.py). Petites farces au toucher, comme sur la place : la balançoire part, l'ourson glisse puis remonte d'un
  bond, le seau fait la culbute, le ballon rebondit, l'escargot du muret rentre dans sa coquille. Leçon : un vide dans
  une rangée de façades se lit comme une erreur ; lui donner un usage (jeux, jardin, cour) et le fermer au fond.
- Toucher (retour « seuls les oiseaux réagissent ») : la réponse s'écrit dans une **bulle au doigt**, pas seulement en
  haut de l'écran ; sous le doigt, **la plus petite chose gagne** (bête, puis boîte, porte ou bras, puis le reste, le
  sol en dernier), sinon la boîte du banc avale le chat et celle du tilleul les boîtes ; les maisons de remplissage
  (sans id) n'ont pas de zone. Essai automatique : `essai.cibles()` donne où toucher chaque zone, `essai.dernier()` ce qui a répondu.

### Se déplacer en touchant l'image (lot N de la tournée, 21/12)

Décision de Jérémie (21/12 10 h 31) : plus aucune fenêtre « Aller à… » ; on touche la porte pour sortir de la poste,
les bras du poteau, les portes et les chemins sur la place. Page `tournee.html` (`src/tournee.ts`), branchée sur le
moteur : poste, place, quai, bout du quai, ponton, rue, boulangerie, « le choix du soir ».

- **Commun : `src/navigation.ts`.** Un lieu est un fichier `scene/<lieu>.lieu.json` : le plan large (`vue`, `angle`
  dans une pièce, `fov` dehors, `vueEtroite` pour un écran debout), la place où Plume attend, et ses **touchables**
  `{ vers, zones?, objets?, chemin, picto? }`. `vers` : un lieu des fiches, `dormir`, ou `option:<id>` (l'option d'un
  choix en cours). `objets` : un objet du lieu (il s'éclaire, on le touche par sa boîte agrandie de 6 cm), ou
  `id#zone` : une zone déclarée par l'atelier (fiche `zones`, lot H). Quand le décor dit ses sorties (`place.decor.json`,
  `rue.decor.json`), `rejoindre()` les ajoute : le décor dit QUOI se touche, le fichier de lieu dit OÙ va Plume.
- **Le moteur décide ce qui est ouvert** (`listActions` : `aller`, `dormir` ; `waiting` : les options d'un choix).
  Seul l'ouvert brille. Une sortie des fiches absente de l'image est notée au journal, jamais inventée. `dormir` est
  toujours permis par le moteur mais ne se montre que là où il y a un lit (l'auberge).
- **Ce qui se touche se voit** : lueur chaude additive qui pulse (boîte pour une porte, flaque ronde posée au sol pour
  un bout de chemin), objets éclairés comme le casier ; après 6 s sans rien, le doigt tapote chaque chose à son tour.
  Une lueur de la taille exacte de la zone se cache dans le mur : la gonfler de 12 cm (4 en hauteur), la poser 5 cm
  au-dessus du sol. Un picto en bulle seulement pour distinguer deux choix (lune : dormir, arbre : se promener).
- **Le trajet** : Plume part en petits sauts (`Sautiller`, un saut tous les 36 à 45 cm) par le `chemin` ; le noir vient
  au plus après 3 s ; elle arrive par la sortie du nouveau lieu qui ramène d'où elle vient, parcourue à l'envers
  (`arrivee()`), au plus 2,4 m avant sa place : on voit toujours d'où elle vient sans rien déclarer de plus.
- **Tout ce qui se touche doit être dans l'écran, au-dessus de la barre** (`voirTout`) : la caméra recule doucement
  (au plus 2,5 fois), puis vise le milieu de ce qui se touche. Un téléphone DEBOUT ne peut pas montrer la place
  (10 m de large) : la page demande de le tourner (📱 qui pivote). Le robot joue le Pixel 7 couché.
- **Le choix dans l'image** : `fin-du-prologue` à la poste, « se promener » = la porte, « dormir » = la fenêtre (lune).
  À revoir avec Jérémie : la fenêtre est un signe, pas un lit ; sur la place, la porte de l'auberge fait dormir.
- Décors : ceux des lots A, B, H, I, montés à la première visite et gardés (la page pèse 6,6 Mo). Le ponton
  et le bout du quai sont des cadrages du décor du quai.
- Robot : `CHROMIUM=… node outils/jouer-tournee.cjs [--taille 844x390 | --pixel7]` : 13 trajets en touchant l'écran,
  vérifie à chaque lieu que ce qui brille = ce que le moteur ouvre, que le doigt vient, puis le choix du soir.
- *Pour le lot J* : réutiliser `navigation.ts` tel quel dans les tableaux ; chaque tableau garde son fichier de lieu.

### La tournée jouable (lot J de la tournée, 21/12) : bilan

Page `tournee.html` (`PAGE=tournee npx vite build`) : de la fin du tri (mot de Margot sous la porte) au choix du soir, tout passe par le moteur (`begin`, `step`, `issueAt`, `leave`) ; la page ne fait que la mise en scène. Robot : `outils/jouer-tournee-lettres.cjs [--taille 844x390 | --pixel7]` joue T1 à T6 en touchant l'écran (aide de la fontaine, banc, tilleul, mauvaise boîte, cinq boîtes, boulangerie, caisses, filet, capitaine, Barnabé, promenade).

- Généralisé : `QUI_CASE` (une issue sur une case peut faire parler « l'habitant de la case », vérifié par le vérificateur) ; `src/ecriteaux.ts` (noms des boîtes, enseignes, bras du poteau écrits depuis `monde.ts`, jamais peints : partagé avec `village.ts`) ; `navigation.toucher` : la plus petite zone touchée gagne ; `tableau.ts` : une place debout sans `y` prend la hauteur de l'appui du meuble, sinon le sol ; `rendu.habiller` ne déplace plus un objet déjà accroché ; `ile_reliefs` (montagnes, cascade, collines) à poser au fond de chaque lieu (règle de Jérémie : jamais de grandes plaines plates).
- Propre à la scène : `CIBLES` (quel objet du décor joue quel moment), leurres, `HABITANTS` (qui se tient où), arrivées dites (`ARRIVEES_PROLOGUE` dans l'histoire, pas en moments automatiques : ils cassaient la reprise des parties-types), mot sous la porte, casquette du soir.
- Ce qui a coûté : le cadrage de la rue (vue dans les maisons, boîtes cachées l'une par l'autre ou sous la sacoche) ; les tableaux qui démarraient seuls (liste `SEULS` : seulement fin du tri et fin du prologue, et pas avant d'avoir donné les lettres).
- Limites : page lourde (16,9 Mo, 8,2 en gzip : sept habitants ~1 Mo chacun) ; rue petite à 844x390 ; montagnes peu visibles du quai et de la boulangerie (caméra plongeante) ; enveloppes l7, l8 et recette sans nom ; colis de Milo et gazette pas encore en 3D ; Rosalie seulement à la boulangerie.

### Lire les noms des boîtes en les touchant (21/12, retour de Jérémie)

- Jérémie : « il faut cliquer sur les lettres pour voir les noms sur la boîte, pas assez intuitif seul ; rajoute le
  clic sur les boîtes directement ». Désormais, dans la rue, **toucher une boîte = la lire de près** (geste commun
  `lire.ts`, `Lecture`, troisième usage après le pont) : la caméra vient en face de l'étiquette « nom », le nom
  s'écrit aussi en grand en bas (la bulle parle en haut) ; « ◀ Revenir ». Une lettre en main, toucher la boîte (de près ou de loin) l'y glisse, sans
  bouton (Jérémie, 23/12 : « une mécanique inutile ») ; le moteur juge la case. Pareil pour le mot doux et le courrier du
  jour : plus aucun bouton « Glisser ». **Toucher l'habitant vaut toucher sa boîte** (Jérémie, 26/12 : « personnage ou boîte aux
  lettres ») : l'enveloppe passe de main en main (`receveur`, `donnerEnMain`) ; si la lettre n'est pas pour lui et qu'on ne le
  connaît pas encore, il dit d'abord son nom. Toutes les boîtes se lisent, avec ou sans lettre : rien ne
  désigne la bonne. La voix ne lit pas le nom. Les boîtes à lire ne forcent pas le cadrage du plan large (voirTout).
- **Les noms se déchiffrent aussi en longeant la rue** (23/12), sans toucher à la taille de la boîte ni de l'étiquette
  (Jérémie a refusé un écriteau plus grand, « mal intégré », et une boîte plus grosse) : `plaque(…, plein)` remplit la
  hauteur de l'étiquette avec l'encre et épaissit le trait, tous les noms à la même taille.
- Pour une boîte (ou tout objet posé contre un mur), Plume vient **devant**, sur la normale de son étiquette, en
  s'écartant d'abord dans la rue : `allerDevantBoite`. Le robot vérifie qu'elle ne passe jamais à moins de 0,3 m
  du pied d'une boîte.
- **Boîte après boîte** (Jérémie, 23/12) : de près, on y reste tant qu'il reste une lettre pour la rue, choisie ou non ;
  le plan large revient quand tout est donné, ou par « ◀ Voir toute la rue ».
- **Une explication à la fois, là où elle sert** (Jérémie, 23/12) : en arrivant, « Touche une boîte pour lire son nom » ;
  devant la boîte seulement, comment y glisser une lettre (`DEVANT_LA_BOITE`), redit si l'enfant hésite.
- **Le geste se voit** (Jérémie, 23/12) : la mascotte sort l'enveloppe et la pousse dans la fente (`glisserDansLaFente`,
  `imageEnveloppe`), la paume dessous pour ne pas la cacher, l'œil de l'autre côté du bras.
- **Qui répond se voit** (Jérémie, 23/12 : « Hector parle mais n'est pas visible ») : après la lettre glissée, l'image
  montre la boîte et son nom, la mascotte à côté (jamais devant) et l'habitant (`montrerLaReponse`, `vueDeFace` : l'œil
  recule juste assez pour que tous les points tiennent, sur tout écran). Juger avec la mascotte la plus large
  (Gribouille) : `HEROS=gribouille node outils/jouer-livrer.cjs --lien …` fait répondre les cinq habitants.
- L'indice de l'arbre (V6a) se dit après la dernière lettre en main, pas en arrivant : `geste` dans
  `ARRIVEES_PROLOGUE`. Le but suivant attend alors la relance.
- **Un indice dit de quel côté, pas où** (Jérémie, 23/12) : de la place, « du côté de la boulangerie… On va voir ? » (V3b),
  plus « sur le rebord de la fenêtre » : c'est à l'enfant de trouver l'endroit.
- Une tâche du lieu finie (V20, toutes les lettres de la rue) : `ARRIVEES_PROLOGUE` sert aussi après un geste ;
  Plume revient d'abord au milieu du plan large (`revenirEnVue`) pour qu'on la voie dire la réplique.

### Guider l'enfant pour la direction et les choix (22/12, règle de Jérémie)

- **RÈGLE (Jérémie, 22/12 0 h 24)** : « une fois le pont réparé et le grenier fait je ne sais pas quoi faire […]
  L'enfant doit être guidé, quand il ne s'agit pas de pédagogie mais de direction et choix il faut l'aider. »
- Donc, dans tout tableau : **une réplique dit le but suivant** dès qu'une étape finit (« mon courrier est pour l'autre
  rive, je prends le chemin de la forêt ») ; **une relance** vient si l'enfant tourne en rond (rien d'utile touché
  pendant un moment : d'abord le but redit, puis plus précis, deux relances au plus, compte remis à zéro à chaque
  toucher, jamais pendant une parole ou une marche) ; **un choix important se fait par des boutons écrits clairs**
  (le texte `bouton` des options des fiches), pas en devinant une zone de l'image. Un chemin qui fait quitter le
  tableau ou sauter du temps se confirme par deux boutons (« Rentrer au village » / « Rester ici »).
- **Un jeu annexe fait oublier pourquoi on était venu** (Jérémie, 26/12) : en le quittant, le but de l'histoire est redit s'il reste
  à faire. Dans `tournee.ts`, `jouerUnJeu` : après le chat, `ET_LE_BANC` (le banc, tant que sa lettre attend) ; après un jeu de plus de
  20 s (`JEU_LONG`), le but, même déjà dit. Robot : `jouer-siestes.cjs banc`. Pas encore fait au pont, à la rive est ni en montagne,
  où seule la relance de 20 s redit le but.
- « Ne jamais désigner la réponse » (ci-dessous) ne vaut que pour la **pédagogie** (lecture, défis) : ni doigt ni
  lueur sur la bonne réponse. Dire où aller, ce n'est pas donner la réponse.
- Un tableau ne se finit jamais sur un décor muet : la dernière réplique dit ce qui vient ensuite.
- **Communs** (22/12) : `src/relance.ts` (`relancer(attente, relances, occupe)` : temps réel, 20 s puis 25 s
  (`DELAIS`), deux au plus, remis à zéro à chaque toucher, rien pendant une parole/lecture/marche ; rend une fonction
  pour remettre à zéro à la main, pour les touchers reçus dans un cadre ; `#sans-relance` les coupe) et
  `src/boutons.ts` (`montrerBoutons(options)` : gros boutons écrits en bas, `#choix-ecrit button[data-choix]` pour
  les robots ; un toucher dans l'image qui vaut une option appelle `cacherBoutons()`). Premier usage du bouton : le
  bateau (qui conduit, resté à part) ; la fin de tournée garde aussi les siens (avec la question écrite).
- **Une consigne ne suit pas Plume** (24/12, Jérémie) : « L'alpage ou l'observatoire ? » se redisait toutes les 30 s dans la
  forêt, une fois le chemin choisi, et pendant la marche. Dans `montagne.ts`, la consigne s'efface en changeant de lieu ;
  la relance dit alors le but qui reste (`but()`), sinon les chemins d'ici. Dans un cadre, `toucher` n'est tenu qu'à
  l'arrivée : la relance regarde si le lieu a encore la main (`etat().pret`), et `Cadres` signale les touchers. Pas de
  `voix.libre` autour d'une liste de répliques (elle s'attend elle-même). Robot : `outils/jouer-relances-montagne.cjs`.
- **Où c'est branché** : pont (après chaque voie, Plume reste au bout du pont et dit le but ; boutons « Prendre le
  chemin de la forêt » / « Revenir au moulin » ; au carrefour : lequel aider, puis grenier, passe ou berge ; le chemin
  du village confirmé par deux boutons) ; tournée (le choix du soir en boutons, la porte et la lune restent) ; halte
  de la rive est (banc après le poteau, baromètre le soir, un chemin qui quitte la page se confirme) ; nuit de
  tempête (Barnabé envoie à la porte quand tout le monde est posé, relances). Le matin d'après est déjà une visite
  guidée ; grottes et crique enchaînent vers la halte.
- **Une relance dit le but et le geste, pas seulement les chemins** (26/12, revue « l'enfant sait-il quoi faire ? ») :
  d'abord ce qu'il y a à faire ici (« Touche le banc pour attendre »), les chemins en second (`montagne.ts`, `butIci`). Elle
  dépend de l'état : Barnabé ne presse de partir que si tout le monde est placé. Les boutons d'un choix arrivent avec la
  question (`voix.libre`), jamais après. Devant un défi, la relance ne contient pas le mot à lire (les plaques : « revoir
  le jour », pas « sortir »). Textes : `src/guide.textes.ts`.
- *Leçon robot* : un mauvais choix rouvre les mêmes touchables très vite ; attendre « pret = faux » rate la fenêtre.
  Lire le toucher reçu au journal (`touché : …`) est sûr (jouer-rive-est).

### Ne jamais désigner la réponse ; un seul village dans la tournée (21/12, retour de Jérémie sur téléphone)

- (Depuis le 23/12, les CHEMINS ont un rond doré : « Montrer où toucher pour se déplacer ». Ceci vaut pour tout le reste.)
- **RÈGLE (Jérémie, 21/12 13 h 55)** : « une main indique le banc, c'est un trop gros indice […] on doit voir ce qui
  est cliquable mais sans jouer à la place de l'enfant. Sur ordi un léger changement quand le curseur passe dessus
  suffit. » Donc : **pas de doigt, pas de lueur au repos** sur ce qui se touche. À la souris, la chose survolée
  s'éclaire légèrement (sans pulser) et le curseur devient une main : `Navigation.survoler(rayon)`, appelé par la page
  sur `pointermove` quand `pointerType === 'mouse'`. Au doigt (téléphone, tablette) : rien pour l'instant, à décider
  avec Jérémie ; ne rien inventer de fort. Le doigt est retiré du commun (navigation.ts), de la tournée et du tri.
  La lueur d'une **consigne** dite par un personnage (le casier entier, jamais la bonne case) reste.
- Tout nouveau tableau suit cette règle : une aide qui montre la cible (flèche, doigt, halo sur la seule bonne chose)
  est un indice, pas une façon de rendre visible ce qui se touche.
- **Un seul village dans la tournée** (comme la page du village, lot H) : la tournée montait chaque lieu seul, donc
  depuis la place on ne voyait ni la rue de Mirabou, ni son virage vers la gare, ni l'aire de jeux. Désormais, en
  arrivant à la place ou dans la rue, la page monte aussi le voisin et le pose d'après `scene/village.json`, dans le
  repère du lieu où l'on est (qui reste à l'origine : vues, chemins, place de Plume inchangés). Un nouveau lieu du
  village s'ajoute à village.json et se voit depuis les autres sans rien coder. Lettres et drapeaux suivent dans
  tous les décors montés.
- **Aides en trois temps après une erreur** (26/12, revue « l'enfant sait-il quoi faire ? ») : `src/aides.ts` et
  `src/aides.textes.ts`, communs à tous les défis de l'histoire. Première erreur : la réplique des fiches. Puis un ou deux
  indices dits, qui n'écartent ni ne nomment rien. Puis « On relit ensemble ! » : la page rouvre l'écrit et son bouton
  « Lire avec Plume ». Un défi nouveau : sa ligne dans `AIDES` ; la page appelle `aides.erreur(defi, base)`, rouvre l'écrit si
  `relire`, et `aides.reussi(defi)`. Un écrit qui se lit dans la scène ne contient jamais le nom écrit sur le bouton à toucher,
  et un prénom seul n'est pas un indice : dire ce que la personne fait (« là où Rosalie fait le pain », Jérémie, 26/12).
- Cadrages : place visée un peu plus haut (on voit les montagnes et la gare au-dessus des toits) ; rue regardée depuis
  le trottoir d'en face, en hauteur, vers l'aire de jeux et les montagnes (l'ancienne vue était derrière les maisons
  d'en face ajoutées au lot H). Robots : jouer-tournee vérifie que rien ne brille au repos et que le survol éclaire.
- Lien jouable hors de l'app Claude (son, micro, plein écran) : la page construite est poussée sur la branche dans
  `apercus/` et servie par raw.githack.com au commit ; main n'est pas touchée.

### Le prologue joué d'un bout à l'autre (21/12)
- `apercus/prologue/` : le jeu (`index.html`, construit avec `VITE_PROLOGUE_3D=jouer.html` : le bateau d'Ondine est au ponton, le toucher ouvre le prologue), `jouer.html` (la page qui enchaîne), et les trois tableaux tels quels (`arrivee.html`, `tri.html`, `tournee.html`).
- Chaque tableau garde sa page ; `#partie` (src/enchaine.ts) enlève la barre, le journal et la fenêtre de fin, et prévient la page qui enchaîne. Les boutons utiles sont posés sur l'image (🔊, le mot de Margot ; 🏠 et plein écran viennent de jouer.html).
- Leçon : la voix (speechSynthesis) et le plein écran demandent un toucher. Le tableau suivant se charge dans un cadre pendant l'écran noir, puis part au toucher d'un gros bouton de la page qui enchaîne : le toucher vaut aussi pour le cadre (même origine) et le plein écran reste. Changer de page ferait sortir du plein écran.
- Refaire (depuis le 22/12 : `node outils/lien.cjs`, voir « Le lien ★ aux fichiers partagés » ; l'ancienne façon marche encore) : `PAGE=<page> npx vite build` pour jouer, arrivee, tri, tournee ; à la racine `VITE_PROLOGUE_3D=jouer.html npx vite build --outDir /tmp/jeu` ; copier dans `apercus/prologue/` ; robot `node outils/jouer-prologue.cjs [--pixel7]` (part du jeu, touche le bateau, joue jusqu'au choix du soir).
- Retours de Jérémie (21/12, après essai) : ce qui se met entre la caméra et la scène se cache (src/masque.ts, commun aux lieux dehors : par objet du décor, sauf sol, reliefs et petites choses) ; habitants de la rue à des places et des poses différentes (`lacet` en plus à une place, tableau.ts ; répertoires de vie par habitant) ; la lettre du tilleul se touche elle-même, pas l'arbre (les petites choses : au moins 30 cm pour le doigt) ; passages d'un lieu (`acces` dans le fichier de lieu : le portillon de l'aire de jeux, à l'aller et au retour) ; une réplique qui annonce un geste se dit avant lui (« Je m'envole ! ») ; une lettre trouvée disparaît au moment où elle est prise ; voir de près en longeant (`pres` : la rue, une lettre en main, flèches ◀ ▶) ; étiquettes des boîtes de la rue agrandies, au-dessus de la fente (sous elle, la poignée traversait le nom) ; sauts de promenade plus vifs (vie.ts VIF).

### Aller à la poste en touchant le décor (21/12)
- Demande de Jérémie : plus de bouton « Aller à la poste ▶ » entre le quai et la poste ; depuis le quai du début, on touche le décor (le panneau, la route) en direction de la poste, avec ce qui sert déjà aux déplacements.
- Fin de l'arrivée (src/arrivee.ts) : après « Margot, attends ! », la caméra montre Plume, le poteau et la rue pavée ; la navigation commune (src/navigation.ts) montre le touchable `village.place` de `scene/quai.lieu.json` (le bras à l'enveloppe et la rue) ; survol à la souris seulement, Plume regarde le panneau, rien ne désigne. Au toucher : petits sauts par le chemin du fichier de lieu, fondu.
- jouer.html : un tableau marqué `enchaine` (la poste) part seul dès qu'il est chargé, sans bouton (le toucher dans l'image du tableau d'avant suffit : le cadre a `allow="autoplay"`, la page a déjà été touchée). Son bouton ne sert que si l'on commence par lui (`#tableau=tri`).
- *Corrigé à la source* : le poteau du quai déclare ses bras comme zones (`bras.poste`, `bras.port`, atelier/objets/quai_poteau.py), comme celui de la place ; la tournée s'en sert aussi (le bras au bateau mène au ponton).
- Robots : jouer-arrivee et jouer-prologue touchent le chemin à l'écran (`arrivee.ouverts()`, `arrivee.ecran(vers)`) ; « J'ai lu » cliqué en force (il s'anime, jamais stable : c'était le rouge ancien de jouer-arrivee).

### Un seul phare, sur son îlot (21/12)
- Le phare est sur un rocher au large, devant le port (déplacé le 22/12, voir « Le phare au large du port ») : à droite en regardant la mer depuis le quai, à gauche du village vu du bateau. Il n'est plus dans `quai_ile` : l'ouverture en mer pose le même `quai_phare` (scene/quai.decor.json, `scene: mer`, échelle 0,85 pour l'île en miniature). Règle : un repère du paysage est UN objet posé dans chaque scène, jamais redessiné dans un autre.

### L'île vue du bateau : esquisse des grandes formes (21/12, REMPLACÉE le 22/12 par « L'île entière »)
- Demande de Jérémie : une vue globale de l'île à l'arrivée, mais peu coûteuse tant que l'île n'est pas précisée. `quai_ile.py` suit maintenant le plan de l'île (schéma) : port à gauche (jetée, quai, barques), colline des grottes derrière, village au centre sur sa pente, rivière à l'est du village (cascade au flanc ouest de la montagne, vallon, embouchure sur la plage), rive est boisée, montagne à droite avec la Grande Lanterne au sommet, collines à plusieurs hauteurs derrière. Le phare reste à part, sur son îlot.
- Caméra : la vue `ile` de l'ouverture (MER, repère du bateau) montre l'île en entier, du phare à la montagne ; `epaule` regarde un peu plus haut.
- *Généralisé* : rien de nouveau (formes simples, maison commune). Petit outil interne `_ruban` (eau posée le long d'une suite de points) : à rendre commun la deuxième fois qu'une rivière vue de loin sera nécessaire.
- *Propre à la scène* : tout le reste. Esquisse provisoire : la rivière est immobile (de loin, l'écume suffit), pas de pont, ni moulin, ni gare ; la vraie vue viendra quand l'île sera précisée.

### Margot suit les lettres envolées : voler (21/12, « on ne voit pas Margot glisser le mot »)
- Retour de Jérémie : à la fin du tri, on entendait « Courrier spécial de Margot ! » sans la voir, pile au bon moment. Choix validé : au quai, après la lecture, un coup de vent emporte des lettres au-dessus du quai et Margot part derrière elles (R8a, R8b) ; à la poste, elle passe en volant par la porte ouverte SANS se poser, parce qu'elle court encore après la dernière (V0, V1), et lâche son mot. Le mot garde sa raison d'être : elle ne peut pas s'arrêter pour expliquer.
- Commun nouveau `src/voler.ts` : `Voler` (chemin dans l'air lissé, départ et arrivée en douceur, lacet et pente qui suivent le chemin), `EnVol` (un personnage en vol : `vers(points)`, `planer()`, `poser()` ; « battre » en boucle tant qu'il est en l'air ; pattes à leur repos), `PapiersAuVent` (feuilles qui suivent un chemin en tournoyant). Rien n'y connaît l'histoire.
- Propre à la scène : `src/passage-margot.ts` (entrer par la porte de la poste, planer, lâcher le mot qui tombe en voletant, repartir) ; dans `arrivee.ts`, `coupDeVent()` et la vue `vent`.
- Leçon : un message écrit par un personnage doit avoir une raison d'être écrit (il ne peut pas parler, il ne peut pas rester) ; sinon l'enfant se demande pourquoi on ne le lui dit pas.
- **Partir pour de bon (26/12, Jérémie : « elle disparaît soudainement »)** : un personnage qui s'en va en volant ne se cache jamais au bout d'un chemin écrit à la main, qui tombe dans l'image sur un écran plus large. `EnVol.partir(points, vitesse, camera)` file sans ralentir, continue vers le bord de l'image et ne cache l'oiseau qu'une fois hors du cadre ; `passe` rend la main à l'histoire au bout du chemin, `sorti` quand on ne le voit plus. Les feuilles du quai font pareil (`lancer(…, camera)`). Test : `npx vitest run --root . src/voler.test.ts`.
- Limites : pas de décollage ni d'atterrissage dessinés (on part et on finit en l'air) ; les ailes battent au rythme du mouvement « battre » de l'atelier, pas plus vite en vol.

### La rive ouest et le pont du moulin (lot PC du pont, 21/12) : le relief

Page `riviere.html` (`src/riviere.ts`), décor `scene/riviere-ouest.decor.json`. D'abord une maquette du pont et de la voie
du petit train, montrée à Jérémie avant le reste du décor (il voulait un visuel cohérent pont + train).

- **RÈGLE DU RELIEF** (Jérémie, 21/12 13 h 19, pour TOUS les tableaux en plein air) : jamais de grande plaine plate.
  On est sur une île : des niveaux différents au premier plan, derrière et entre les rives ; de l'eau qu'on voit
  couler ; un lointain visible (collines, montagnes, la mer). Un plan large se juge aussi sur son arrière-plan.
- *Généralisé* : **`src/relief.ts`** (commun) : `terrain(hauteur, teinte, zone)` tire un terrain en facettes d'une
  fonction `hauteur(x, z)` et d'une fonction de teinte (couleur par triangle selon hauteur, pente, bruit) ; un second
  terrain à grand pas fait le lointain (`trou` : il s'enfonce sous le terrain fin) ; `bruit`, `doux`, `semer`,
  `rochers` et `bosquet` (une forme répétée : InstancedMesh). La forme d'un lieu est dans son propre fichier
  (`src/riviere-relief.ts` : rivière qui serpente, rapide en amont, collines, montagnes, île qui descend à la mer) ;
  près des objets de l'atelier, des **zones planes** gardent leurs mesures (têtes du pont, moulin, voie en tranchée).
  Les arbres proches sont des copies des modèles du décor (`modele.*`), posées à la hauteur du terrain.
- *Réutilisé* : `src/eau.ts` du lot PD (nappe, écume) pour la rivière, l'écume du rapide et le sillage des piles.
- *Le pont* (Jérémie, 13 h 21) : un seul pont, la voie côté amont, le **passage des piétons surélevé de 25 cm** côté aval,
  séparé par une petite barrière, relié à un chemin sur chaque rive (le chemin monte de 30 cm en arrivant). Les cinq
  planches de l'énigme sont celles du passage (assez petites pour Plume) ; la voie et les barrières neuves viennent avec
  « réparé » : le train ne passe qu'alors. Constantes communes : `atelier/objets/_riviere.py` et `pont.py`.
- *Ce qui a coûté* : la page de la maquette était juste (pont, train), mais plate : refaire le sol en relief. Le terrain
  n'ajoute presque rien au poids (calculé dans la page) ; l'ancienne berge peinte de l'atelier (2048²) est retirée.
- *La rivière* (Jérémie, 13 h 38) : jamais en ligne droite ; elle **naît sur le flanc de la montagne** et en descend par
  des marches (`RAPIDES` : [z, hauteur], de plus en plus hautes vers la source). Chaque marche = un ruban `chute`
  (eau vive blanche) + un ruban `ecume` en aval + des rochers. Le niveau de l'eau reste sous les berges (`nv`).
- *Propre à la scène* : la forme du vallon, les cadrages, la tranchée de la voie.

### Les gestes communs du pont (lot PE du pont, 21/12)

Page `gestes-pont.html` (`src/gestes-pont.ts`) : un banc d'essai sur un décor d'essai (râtelier, pont à cinq
emplacements, poteau à notice, borne gravée), pas le vrai décor de la rive ouest (lot PC). Textes des fiches
(`notice-du-pont`, `inscription-de-la-cloche`, prénoms des planches), versions courte, moyenne, longue.

- **Commun, porter puis poser : `src/porter.ts` (`PorterPoser`, `fait: "porter-poser"`).** Un objet encombrant
  déclare deux prises `genre: "porter"` (`atelier/objets/planche.py` : `porter.L/R`, à 15 cm du milieu, au bord, avec
  sa `normale`) ; le meuble d'arrivée déclare ses emplacements `genre: "place"` (`place.k`, avec `long` = sens de
  l'objet posé, `pont_essai.py`). Dans un tableau : `objets[].appui` (posé sur l'appui nommé d'un meuble, ex.
  `etage.3`), `objets[].place` (déjà posé sur un emplacement), `geste.par` (points de passage). Le geste : approche des
  ailes par le côté (jamais à travers le ventre), petit saut en arrière qui tire l'objet, levé de 6 mm, porté contre
  le ventre, saut de dégagement, petits sauts lents (`Sautiller`, pas de 13 cm), demi-tour, descente (accroupi puis
  penché, dosés par la portée), lâcher : les ailes glissent vers l'extérieur avant que l'objet ne tombe.
- **Commun, emplacements : `src/poser.ts`.** `Emplacements(meuble)` lit les prises `place`/`fente` : numéros
  (étiquettes du meuble), `allumer(libres)` (ce qu'on peut toucher), `touche()`, `survol()`. Règle de Jérémie
  (21/12) : rien ne désigne la réponse. Aucun emplacement ne brille d'avance ; à la souris, celui qu'on survole
  s'éclaire un peu. L'enfant choisit l'emplacement : le geste part vers le premier libre puis est refait vers celui
  qu'il touche (`new PorterPoser(T, { fente, depuis })`, identique jusqu'à `T.part`). `IssueDouce` : la mauvaise pièce bascule, glisse, tombe doucement
  et revient à sa place de départ (2,6 s), sans bruit ni rouge. *Pour PF* : le moteur juge (pont.ts), le banc a sa
  propre règle d'ordre. Le casier du tri (`tri.ts`) n'est pas encore passé sur `Emplacements` (genre `fente` prêt).
- **Commun, lire de près : `src/lire.ts`.** `ecrire(objet, étiquette, texte, { matiere, ecriture })` remplit une
  étiquette déclarée (papier/bois/pierre ; imprimerie = Andika, attachée = Playwrite FR Trad, gravée) ;
  `etiquette.ts` sait `effet: 'craie' | 'grave'`. `Lecture.approcher(objet, nom)` amène la caméra devant l'écrit
  (vue oblique si l'écrit est couché), le texte en grand dans une bulle de la même matière ; sur un écran bas
  (≤ 500 px, téléphone couché) la bulle se réduit au bouton « J'ai lu » : l'écrit lui-même est assez grand.
- **Règles apprises (à garder pour les meubles du pont) :** un râtelier taillé pour Plume (étages de 22 à 46 cm,
  son épaule est à 48 cm), 6 à 7 cm libres autour de chaque prise, montants seulement derrière, traverse du dessus à
  au moins 1 cm de la planche ; les meubles doivent avoir des volumes `proxy='meuble'`, sinon le contrôle ne les
  juge pas. Plume se place d'après son ventre accroupi (`ventre()`), pas d'après ses pieds.
- **Contrôle :** `porter-planche`, `-milieu`, `-derniere` : Tableau PROPRE (peau, portée, prise à 0).
  Robot : `node outils/jouer-gestes-pont.cjs [dossier] [--taille 844x390]` (3 écrits lus, une mauvaise planche
  revenue, 5 posées) : OK en 1280x720, 844x390, 915x412 (Pixel 7 couché). Page : 2,3 Mo.
- **Limite :** Plume ne descend pas jusqu'au tablier du pont (31 cm plus bas que ses ailes accroupie) : elle lâche la
  planche, qui tombe à plat. Dans PF : un pont plus haut, ou Augustin qui la reçoit et la cloue.
- **Bilan.** Généralisé : porter-poser, emplacements + issue douce, lire de près, effets d'étiquette, `appui`/`place`
  des tableaux, `Objet.emplacement`. Propre au banc : son décor et sa règle d'ordre. Ce qui a coûté le plus :
  les trajets des ailes autour du ventre de Plume et contre le râtelier (une dizaine de passes de contrôle).

**Le pont du moulin jouable, lot PF1 (21 décembre)**. `pont.html` / `src/pont.ts` : T1 la découverte (dispute, « Qui
est-ce que j'aide ? », on touche Augustin) et T2 le pont réparé (notice lue de près, cinq planches portées et posées),
branchés sur le moteur ; enchaîné dans `jouer.html` après le choix du soir (« Le lendemain matin… »). Robots :
`outils/jouer-pont.cjs` (une mauvaise planche puis les cinq ; 1280x720 et `--pixel7`) et `outils/jouer-prologue.cjs`
(du jeu jusqu'au pont réparé).
- *Généralisé* : le moteur juge un défi « ordre » d'après la chose apportée (`issueInOrder`, champ `rang` du geste :
  le fait qui compte ce qui est posé) ; la planche (`planche.py`, fonction `planche(…)`) et le râtelier
  (`pile_planches.py`, `ratelier(…, decale=)`) servent à toutes les tailles, le râtelier peut être **en gradins** (on
  lit le bord avant de chaque planche, `nom_devant` : étiquette et zone de toucher) ; le monde de la rive ouest
  (`src/riviere-monde.ts`, sorti de `riviere.ts` au 2e usage) ; `vivre(…, { fond })` pour un nageur.
- *Défaut de la chaîne corrigé à la source* : les planches de la maquette (0,7 m de large) étaient trop grandes pour
  Plume ; le trou du passage fait maintenant cinq planches de 20 cm au milieu (le reste du passage du milieu a tenu).
  Le râtelier en piles serrées cachait les prénoms et faisait toucher la voisine : gradins.
- *Propre à la scène* : le râtelier le long du bord aval (Plume passe devant, prend face à l'aval, se tourne et porte
  en travers du passage : sur une travée, les garde-corps sont trop proches pour une planche portée en travers) ;
  Augustin cloue depuis la poutre côté voie ; les enfants regardent depuis le passage.
- *Limites* : Plume ne se baisse pas jusqu'au plancher : elle lâche la planche dans le trou (34 cm de chute) ; le
  geste porter-poser n'a pas de compte rendu de contrôle dans ce décor (contrôlé au banc du lot PE) ; page de 14 Mo
  (huit personnages) ; Firmin n'est pas touchable (la passerelle, solution B, au lot PF2).
- Retour de Jérémie (21/12, 17 h) : des morceaux du pont disparaissaient quand la caméra bougeait. Le masque (src/masque.ts) cache par boîtes alignées : une travée longue et haute a une grande boîte que la ligne de visée traverse dès qu'on regarde par-dessus. Règle : on ne met jamais dans le masque le sujet du tableau ni ce sur quoi on marche (ici, seul le moulin peut être caché). `jouer.html#tableau=pont` commence le prologue enchaîné à ce tableau (sans barre).

**La passerelle des castors et la réconciliation, lot PF2 (21 décembre)**. Même page `pont.html` / `src/pont.ts` : la
tranche 2 du pont entière. Au choix du T1, on touche Augustin (A) ou Firmin (B) ; après A, Firmin se touche encore
dans l'eau (A puis B) ou le chemin de l'est (la suite). B : la hutte (liste des fagots lue de près sur un poteau, six
fagots pareils sauf l'étiquette, poussés jusqu'à Firmin ; saule : un cran, sureau et bouleau : Firmin dit pourquoi,
le fagot revient au tas), trois crans, la passerelle, la traversée ; le soir, la nuit ; Rosalie sans farine, la roue
lente, le vieux plan d'Augustin ; chez Firmin, trois étiquettes (une passe, un trou, un mur) ; la passe creusée ;
deux nuits plus tard, le pont reconstruit ensemble (s'il pendait encore). Robots : `outils/jouer-pont.cjs --voie
A|B|BR|AB [--pixel7]`, test du moteur `src/adventure/histoire/pont-passerelle.test.ts`.
- *Généralisé* : plusieurs lieux dans une page de jeu, un groupe chacun (rive ouest, hutte, boulangerie) : lumière,
  sol, masque et objets touchables par lieu (`LIEUX` de pont.ts) ; les personnages passent d'un groupe à l'autre
  (`amener`) ; le lieu de la hutte monté par `src/hutte-monde.ts` (2e usage du décor du lot PD ; hutte.ts garde sa
  copie) ; la roue du moulin suit le moteur (`monde.roue`, vue « moulin.roue »).
- *Pièges* : un `await import()` de JSON dans un module importé par une page en un seul fichier casse l'ordre
  d'initialisation (« Cannot access … before initialization ») : importer les JSON en tête. `R.orbit.maxDistance`
  (7 par défaut dans rendu.ts) rapproche toute vue plus lointaine : la régler dans la page. Une zone de toucher est
  posée à l'instant où on la montre : attendre qu'un nageur soit arrivé avant de le rendre touchable. Les fagots d'un
  tas se touchent par une zone serrée au bout étiqueté (sinon les boîtes se chevauchent et on touche le voisin).
- *Propre à la scène* : pousser le fagot (il reste à 70 cm devant Plume le long du chemin) ; la cinématique de la
  passerelle (un seul pas « temps » dans `temps()`, facile à refaire : le rôle des castors est en cours de révision) ;
  les étiquettes de la réconciliation (petits écriteaux plantés devant la souche).
- *Répliques proposées, à relire en jeu* : bouleau (« Du bouleau ? Il est bien trop lourd ! Il me faut du saule. »),
  un trou / un mur, la scène du pont reconstruit (Firmin, Augustin « parce que », « Passe la première, Plume ! »),
  le vieux plan court (P1), la consigne « Je propose… ». Brindille et Copeau ne parlent pas.
- *Limites* : « au loin, Augustin secoue la tête » n'est pas montré (le moulin ne se voit pas de la hutte) ; la
  reconstruction du T6 se fait dans le noir ; page de 20 Mo (trois lieux, onze personnages).

**La rive en carrefour libre, lot PF3 (21 décembre)**. Même page. Demande de Jérémie : la découverte doit exposer
clairement le problème de chacun, et la question fermée « Qui est-ce que j'aide ? » bloquait les solutions à venir.
- *Découverte* (moment `le-pont-emporte`) : Augustin (« Mon pont… la crue l'a emporté ») ; la caméra passe chez Firmin
  (barrage crevé, « Ma hutte ! ») ; Firmin descend jusqu'au pont, la dispute ; Plume : « Ils ont besoin d'aide, tous
  les deux… » (P2, consigne). Le contenu du conflit est PROVISOIRE (Jérémie le revoit) : tout est dans les pas du
  moment et deux cas de `temps()` dans la page (« plus haut sur la rivière », « Firmin sort la tête »).
- *Carrefour* (`carrefour()` dans `src/pont.ts`) : on revient toujours sur la rive ouest, d'où l'on voit tout ; ce qui
  se touche est ce que le moteur propose : Augustin (son plan s'il est ouvert, sinon la notice), le poteau (la
  notice), Firmin (tant que sa hutte n'est pas faite), le chemin du village (la journée finit : nuit, boulangerie le
  lendemain, retour au pont), le chemin de l'est dès qu'on peut passer (pont ou passerelle). Deux vues : `carrefour`,
  et `carrefour-est` plus large quand le chemin de l'est se touche.
- *Leçon* : un carrefour = une boucle « revenir au point d'où l'on voit tout ; demander au moteur ce qui est ouvert ;
  attendre un toucher ». Les solutions ne s'enchaînent plus entre elles ; chacune rend la main au carrefour. Le
  passage du temps (la nuit) n'est plus imposé par une solution : c'est le chemin du village qui le donne.
- *Robots* : `jouer-pont.cjs --voie A | B | BR | AB | BA` (ordinateur et Pixel 7).
- *Limites* : la hutte inondée ne se voit pas vraiment (seul le barrage crevé) ; le chemin de l'est sans pont
  réparé passe par la passerelle dans un fondu ; Firmin est petit dans la vue du carrefour sur téléphone.

### Les castors au travail au barrage (lot T2 du pont en trois voies, 21/12)

Banc d'essai `chantier.html` (`src/chantier.ts`), au lieu de la hutte (`monterHutte`, 3e usage) : les gestes des trois castors
et le chantier de la voie B, « monter le barrage d'après le plan » (« grosse poutre en bas, fagots dessus, boue entre, pierres
devant »). Robot : `node outils/jouer-chantier.cjs [dossier] [--taille 915x412]` (les gestes, une mauvaise place, les quatre
bonnes, en touchant l'image : OK en 1280x720 et 915x412).
- **Commun, gestes du chantier (`mouvements.py`, `chantier()`, pour qui les demande dans `p.gestes`) :** `ronger` (penché sur le
  bois, la tête pique et mordille de côté), `diriger` (le bras montre au loin puis balaie le chantier), `plan` (pose dosée :
  les deux mains devant, à hauteur de poitrine ; la page pose la feuille entre les mains), `bouder` (pose dosée : bras
  croisés, le gauche dessus, tête basse et détournée ; le dos tourné se fait au placement, pas dans le geste). Réglages dans
  `AISANCE_CHANTIER`. Les trois castors les ont (`castor.py`).
- **Commun, dans l'eau (`nage()`, pour tout nageur) :** `caler` (plonge, pousse trois fois vers le fond, remonte ; `fond='nager'`),
  `pousser` (boucle : nager les bras tendus devant, pour pousser une chose ; la page la donne comme fond),
  `repecher` (plonge, ramasse, remonte en tenant ; finit sur la pose de `pousser`). Contrôle : 36 sur 36 pour Firmin,
  Brindille, Copeau (les plis de 3,3 à 3,5 cm sont ceux de `nager`, déjà connus).
- **Objets :** `barrage_poutre` (une grosse poutre du vieux pont, 5,7 m, d'une berge à l'autre ; prises `bout.L/R` ; à reprendre
  pour le tas de poutres du lot T1 à la deuxième fois), `barrage_boue`, `barrage_pierre` (prises deux-mains), et les couches que
  la bonne pose fait apparaître au repère du barrage : `barrage_poutre` posée sur le seuil, `barrage_rang_fagots` (fait par
  `couche(…, boue=False, y0=…)` de `_hutte.py`), `barrage_rang_boue`, `barrage_rang_pierres`. Mesures dans `_hutte.py`
  (`POUTRE_H`, `DESSUS_*`, `PLACES_CHANTIER`).
- **Commun, une place qu'on ne touche pas elle-même (`poser.ts`) :** les quatre places sont l'une sur l'autre ; le meuble
  `barrage_chantier` déclare pour chacune une zone du même nom, un piquet planté devant le barrage avec une plaquette vierge
  (étiquette du même nom). `Emplacements` touche et éclaire au survol la zone quand elle existe. Rien ne brille d'avance ;
  les plaquettes restent vierges (bouton « Mots d'essai » du banc : des mots qui ne viennent PAS des fiches).
- **Commun, l'eau du chantier (`barrage.ts`, `chantier(posees)`) :** montre les couches posées (meubles `rang.<place>`), cache
  les crans du défi des fagots, monte le lac d'un cran par couche (poutre, fagots, boue) ; poutre + fagots + boue = fermé
  (l'aval baisse) ; les pierres ne changent pas l'eau. `montrer(etat)` et `chantier()` partagent `niveaux(haut, eau)`.
- *Propre au banc* : la règle (le plan de Firmin ; dans le jeu, le moteur juge, lot J2), les trajets des castors (la page
  déplace : glisser, nager, pousser), les copeaux qui volent, la place des choses sur la berge, la planche repêchée.
- *Pour J2* : ne plus montrer les crans de fagots au défi des fagots si le chantier suit (le rang de fagots les remplace) ;
  choisir une vue où les choses et les piquets se voient ensemble (le banc passe de « berge » à « piquets ») ; mettre les
  mots de position des fiches sur les plaquettes, ou les laisser vierges si l'enfant doit comprendre la position seule.
- *Limites* : la nage n'avance pas d'elle-même ; pas d'éclaboussures ; Brindille « pousse » la chose sans que ses mains la
  tiennent vraiment (pas de prise dans l'eau, rien n'est contrôlé là) ; la poutre glisse sur la berge sans rouler.
- *Ce qui a coûté* : bouder (la main touchait la tête : tête moins baissée, bras plus bas), caler (les mains dans le museau :
  les bras s'écartent au lieu de passer devant), trouver où toucher une chose sur un téléphone couché (la barre du banc cache le bas).

### Les voies A et B du pont, jouables (lot J2 du pont en trois voies, 21/12)

La page `pont.html` (`src/pont.ts`) joue les deux voies exclusives du moteur (lot M) ; robot `node outils/jouer-pont.cjs --voie A|B`
(AB, BA, BR retirés : le lot R les remplace).
- **Nouveau, `src/barrage-plan.ts` (`ChantierDuBarrage`) :** monter le barrage d'après le plan dans une page jouée par le
  moteur. Le moteur dit quel élément vient (`monter.<élément>`, de la base vers l'avant) et juge la place visée (`issueAt`) ;
  la page : `apporter(e)` (les castors l'amènent dans l'eau devant les piquets), l'enfant touche un piquet (`chantier#place.<p>`,
  les quatre toujours touchables), `poser(e, place, bon)` (Brindille pousse et cale ; bon : la couche et un cran ; mauvais :
  IssueDouce, l'élément revient devant les piquets), `voir(crans)` (l'état d'après le moteur), `trainerPoutre()`.
  Le banc `chantier.ts` garde sa copie (il pose depuis la berge, sans moteur) : à réunir si un troisième usage vient.
- **Choix (à confirmer par Jérémie) :** les plaquettes des piquets portent les étiquettes des cases du moteur (bas, dessus,
  entre, devant) : alignés devant le barrage, les piquets ne disent pas la position d'eux-mêmes ; vierges, l'enfant devinerait.
- **B :** les fagots de saule vont au tas du chantier (Copeau), plus aucun cran au défi des fagots ; on touche le chantier,
  la poutre arrive par l'eau, Firmin tend son plan (sur la souche, en attachée, lu de près) ; quatre éléments ; la passerelle.
  La réconciliation de PF2 (plan d'Augustin, pont reconstruit ensemble) est retirée de la page.
- **A :** pendant que les poutres partent au pont, les trois castors nagent en aval et boudent (pose `bouder`, dos tourné) ;
  une mauvaise planche : Brindille la repêche et la pousse vers la berge, puis se détourne ; le pont réparé, la caméra suit le
  petit train qui le traverse, les enfants applaudissent.
- **Carrefour :** Firmin se touche tant que la condition de `chez-firmin` tient (voie aucune ou firmin), la notice tant que
  le moteur propose `lire-la-notice`.
- *Limites* : plaquettes petites sur téléphone couché ; Brindille sort du cadre pendant qu'elle repêche (vue du pont) ; la
  poutre traînée en travers ressemble à une planche posée sur l'eau ; `reconcilier()` et ses étiquettes restent pour J1 (passe).

**Décor du pont en trois voies, lot T1 (21 décembre) : la rive et le grenier**. Objets seulement (la logique est au
lot M, les pages de jeu aux lots J1 et J2). Logique validée par Jérémie : un seul tas de grosses poutres réclamé par
Augustin (le pont) et Firmin (le barrage) ; un appel du grenier du moulin (Lola à la lucarne, lueur violette) ; le
vieux plan déchiré à recoller par moitiés de mots (lot M : débuts « mou, ri, pas, bar, grot, che » sur le
cadre, fins « lin, viere, se, rage, tes, min » sur les morceaux, proposés) ; voie partagée = pont des piétons + barrage bas avec passe.
Pages d'essai : `riviere.html` (états « Piétons », boutons « Lucarne » et « Ils tirent », vues « Poutres » et
« Lucarne »), `hutte.html` (état « Bas, passe »), **`grenier-decor.html`** (nouvelle : `src/grenier-decor.ts`).
- **Ids et prises** (pour J1 et J2) :
  - rive ouest (`scene/riviere-ouest.decor.json`) : `poutres` (`pont_poutres`, le tas : deux poutres sur la pente,
    une en travers, branches, galets ; origine à l'arête de la berge, +x vers l'eau) ; `poutre.augustin` et
    `poutre.firmin` (`pont_poutre`) : prises `tirer.haut` (deux mains, bout qui dépasse au-dessus de l'herbe, à
    hauteur de poitrine d'Augustin) et `tirer.bas` (deux mains, bout dans l'eau, pour Firmin qui nage) ; accroches
    `bout.haut`, `bout.bas` (l'axe). `pietons` (`pont_pietons`, repère du pont ; appui `passage`) ; `battant.g`,
    `battant.d` (`moulin_lucarne_battant`, accrochés au moulin). Le **moulin** a maintenant sa lucarne au-dessus de la
    porte (la fenêtre d'étage de gauche est partie) : place `lola` (`sol` = plancher du grenier, 2,57 m ; tournée vers
    la rivière), zone `lucarne`, accroches `lueur`, `battant.g`, `battant.d`.
  - `src/riviere-monde.ts` (commun à riviere.ts et pont.ts) : `monde.lucarne` (0 fermée … 1 ouverte), `monde.lueur`,
    `monde.pietons`, `monde.poutres = { augustin, firmin }` (glissement en m le long de l'axe : − vers la berge,
    + vers l'eau). Tout est caché ou fermé par défaut : pont.ts ne change pas d'aspect tant qu'on n'y touche pas.
  - hutte (`scene/hutte.decor.json`) : `passe.basse` (`hutte_passe_basse`) ; `src/barrage.ts` : nouvel état
    **`bas-avec-passe`** (un cran sans son bout, la passe basse, petit lac). Le moteur dit peut-être `avec-passe`
    pour la voie partagée : J1 fait la correspondance.
  - grenier (`scene/grenier.decor.json`, lieu `riviere.grenier`, repère `atelier/objets/_grenier.py`) : `grenier`
    (places `plume`, `lola` ; accroche `cachette` sur l'entrait du fond ; zone `lucarne`), `table` (`grenier_table`,
    appui `dessus` à 30 cm), `cadre` (`grenier_cadre` : emplacements `place.1` à `place.6`, gauche → droite, rang du
    haut puis du bas, lus par `Emplacements` de poser.ts ; à gauche de chaque case une bande de bois porte
    l'étiquette du même nom, le DÉBUT du mot, que `Emplacements.ecrire` remplit), `morceau.1` à `morceau.6`
    (`grenier_morceauK` : sa part du dessin, étiquette `fin` sur son bord gauche, pinces `haut` et `bas` ; posé
    dans sa case, on lit « mou|lin » d'un seul tenant), `enveloppe` (`grenier_enveloppe` : étiquette `dessus`, pinces `gauche`/`droite`, accroche `lueur`).
  - `src/grenier-monde.ts` : `monterGrenier(R, M)` (pénombre, jour par la lucarne, lueur de l'encre brillante).
- *Généralisé* : **`src/lueur.ts`** (halo violet qui respire + petite lumière, deux usages dans le lot : lucarne,
  enveloppe ; un appel du récit, jamais posé sur une réponse) ; `hutte_passe.py` → fonction `passe(id, nom, crans)` ;
  `_poutres.py` (une grosse poutre, peinture veinée dans son sens, prises `tirer`) pour le tas, les deux poutres et le
  pont des piétons. Le dessin du vieux plan est **une fonction (u, v)** (`_grenier.plan`) : chaque morceau en peint sa
  part, et les cases recollées refont le dessin entier (rivière, barrage et sa passe, moulin et roue, pont, passages en
  pointillés jusqu'à la bouche des grottes, rose des vents ; aucun mot).
- *Propre à la scène* : la pente de la berge à 45° (le tas est fait pour elle : arête en x = -5,55 près du pont),
  la forme du grenier, la place des morceaux tombés.
- *Ce qui a coûté* : les caméras dans le grenier (une pièce basse : les fermes et Plume bouchent vite l'image) ;
  un `info` de l'atelier n'arrive pas dans la fiche (seuls places, zones, accroches, prises, étiquettes passent) :
  l'axe des poutres est donc dit par deux accroches.
- *Limites* : la lueur de la lucarne est petite de loin (appel discret) ; le pont des piétons n'a pas de chemin de
  navigation propre (J1 : marcher sur l'appui `passage`) ; les mots montrés dans la page d'essai sont ceux proposés par
  le moteur, recopiés à la main (la page de jeu les lira dans les fiches).

**Pont en trois voies, lot J1 (21 décembre) : l'arrivée, le grenier et la passe JOUABLES** (page `pont.html`).
Branche réunie : moteur (lot M) + décor (lot T1). Les voies A et B (castors, barrage d'après le plan) sont au lot J2.
- *L'arrivée* : au temps « tas de grosses poutres », Augustin court au bout haut de sa poutre, Firmin nage au bout qui
  trempe de la sienne, et ils tirent (`monde.poutres` oscille) ; au temps « une fenêtre s'ouvre », la lucarne s'ouvre
  doucement (`monde.lucarne`), Lola s'y penche (place `lola` du moulin), la lueur violette derrière elle. Lola reste à
  la lucarne tant que le vieux plan n'est pas recollé. L'urgence (« l'eau monte encore », pont d'abord) : les poutres
  bougent quelques secondes.
- *Le carrefour* gagne deux choses : le grenier (`moulin#lucarne` ou Lola) tant que le plan n'est pas recollé ; la passe
  (le tas `poutres`) quand le moteur la propose. La hutte ne se propose plus quand la voie d'Augustin ou la passe est prise.
- *Le grenier* (**`src/grenier.ts`**, nouveau) : le lieu monté dans son groupe (comme la hutte), ses lumières dans le
  groupe (`monterGrenier(R, M, groupe)` ; la page baisse elle-même les lumières communes en y entrant : `PENOMBRE` ;
  champ de 62° dans ce petit lieu), les mots du moteur (`PONT_TROIS_VOIES.MORCEAUX` : la k-ième paire va au morceau k
  et à la case k : le dessin y tombe juste), une trappe dans le plancher pour monter et redescendre. Le puzzle : on
  touche un morceau par terre, Plume le ramasse et revient au bout de la table (il se lit dans ses ailes) ; on touche
  une case (une zone au-dessus de chaque case) ; le morceau s'y pose ; le moteur juge (`issueAt`) ; ça ne fait pas un
  mot : `IssueDouce` (il tombe de la table et revient par terre), Lola le dit ; sinon Plume lit le mot entier
  (« moulin ! », proposé). À six, le moteur joue `plan-recolle` ; on redescend tout seul. La trappe permet de partir
  en route (rien n'est perdu, le grenier reste ouvert).
- *La passe* : Plume va au tas de poutres, le vieux plan s'y déroule (meuble `plan-ouest`), on le lit de près, puis
  trois étiquettes plantées dans l'herbe (`planterEtiquettes`, deuxième usage : elle prend maintenant le lieu, la
  place, le pas, le regard) ; le moteur juge ; dans le noir, Brindille pose les piles, Copeau taille ; la lumière
  revient sur le pont des piétons (`etatDuPont` : voie partagée = pont cassé + `pietons`, pas de train) ; Plume le
  traverse. Le barrage montre `bas-avec-passe` quand le moteur dit `avec-passe` et que la voie est partagée.
- *Généralisé* : `planterEtiquettes` (deux lieux) ; `monterGrenier` utilisable dans une page à plusieurs lieux ;
  `Lieu.fond` / `Lieu.penombre` dans pont.ts (un lieu intérieur parmi des lieux du dehors).
- *Propre à la scène* : les places de Plume et de Lola au grenier (`PLUME_G`, `LOLA_G`), les vues `g-*`, `poutres`,
  `lucarne`, `passe`, `pietons`, le « mot entier » (accent de rivière).
- *Ce qui a coûté* : encore les caméras du grenier (les entraits coupent les vues hautes, Plume cache tout si elle
  reste devant la table : elle se tient au bout).
- *Robots* : `jouer-pont.cjs --voie G` (grenier, une mauvaise case, plan recollé, passe, fin), `GA` (grenier quitté
  après un morceau, puis A), `PG` (A, puis le grenier : l'indice seul, pas de passe). A rejoué.
- *Limites* : les mots sur les morceaux par terre sont petits de loin (on les lit une fois dans les ailes de Plume) ;
  Firmin reste loin dans l'eau pendant la passe ; Lola fait ses gestes de la planche (voie A) depuis la lucarne si le
  grenier n'est pas fini ; les répliques nouvelles (Plume lit le mot) sont proposées, à relire.

**Le pont en trois voies réuni (lot R, 21 décembre)** : J1 (arrivée, grenier, passe) + J2 (voies A et B, barrage d'après
le plan), tous deux partis du moteur M. Ce que la réunion a appris :
- *Conflits* : `pont.ts` (imports, globs : `pont_poutre*`, `grenier*` ET `barrage_*` ; `voirBarrage` : la passe basse si
  la voie est partagée, sinon le chantier de la voie B, sinon crevé ; le carrefour : notice et Firmin selon le moteur,
  plus le grenier et la passe), `barrage.ts` (l'état `bas-avec-passe` ET le chantier, la passe basse cachée par le
  chantier), le robot. Le plan d'Augustin et la réconciliation de PF2 sont partis (J2) ; `reconcilier()` aussi (la passe
  a ses propres étiquettes). Deux branches du même temps du moteur (« l'eau monte encore ») avaient été écrites
  chacune de son côté : la seconde ne servait jamais (oxlint `no-dupe-else-if` l'a trouvée) ; elles sont fondues.
- *Ce que les robots ont trouvé* : deux choses que ni J1 ni J2 ne pouvaient voir seuls. Firmin restait au bout de sa
  poutre après l'arrivée (J1) et le tas de poutres le cachait dans la vue du carrefour (où J2 le fait toucher) : il
  revient nager à sa place quand la lucarne s'ouvre. La trappe du grenier tombait sous le bord bas de l'écran : avancée.
- *La lucarne vue de dehors* (Jérémie, 23/12 : « montre les tuiles par la fenêtre ») : une lucarne CREUSE posée sur un toit
  plein est traversée par lui (le pan, et le bloc du comble dessous). `facade(…, trou_toit=(x0, x1, z0, z1))`
  (`toit_deux_pans(…, trou=…)`, `_toits.py`) ouvre les deux ; à donner à toute lucarne dont on voit le dedans.
- *La lucarne du grenier vue de dedans* (retour de Jérémie : découpe bizarre, trous) : les joues étaient des boîtes
  droites qui entraient dans la pièce sous le pan du toit. Une joue de lucarne, de dedans, est un TRIANGLE (pan, fenêtre,
  plafond) : on la fait d'une boîte posée à plat contre le pan, côté dehors, penchée comme lui (ce qui dépasse est caché
  par le toit et l'allège) ; dehors de la fenêtre, l'épaisseur du mur en côtés droits et le paysage peint juste derrière
  (pas plus grand que l'ouverture, sinon il traverse les murs bas). Leçon réutilisable pour toute ouverture dans un
  toit en pente.
- *Robots* : `jouer-pont.cjs --voie A | B | G | GA | PG` ; `jouer-prologue.cjs`.

### Le grenier du moulin rempli, et ses farces au toucher (21/12, demande de Jérémie)

« Dans un grenier normalement, il y a plein de choses. Tu rajoutes plein de détails et de choses. N'oublie pas les
animations cliquables juste pour le plaisir. » Atelier : `atelier/objets/_grenier_bazar.py` ; page : `src/grenier-farces.ts`.

- **Ce qui ne bouge pas, en un seul objet** (`grenier_bazar`, posé en (0, 0) dans le repère du grenier) : meule appuyée
  au pignon, râtelier (fourche, pelle à grain, râteau, scie, marteau), tamis, étagère de pots et panier, sacs entassés,
  balai, corde, charrette, tambour, balle, dessins des enfants punaisés au petit mur, vieux cadre (le moulin peint, sans
  un mot), cerf-volant contre le toit, farine renversée. 5 500 triangles, 390 ko. Un seul objet = une image, un tirage.
- **Réutilisé** : `quai_tonneau`, `chaise`. **Toiles d'araignée** : `toile()` paramétrée (éventail d'un angle à l'autre) :
  `grenier_toile` (coin sol-mur, dessus d'entrait), `_toit` (petit mur et toit), `_faite` (sous le faîtage). Fils en
  cylindres à 3 pans (`Cy cotes=3`) : 312 triangles par toile au lieu de 9 000 en boudins.
- **Leçon de poids** : un boudin `C` fait ~250 triangles par défaut ; pour les petites choses, `maille=0.3`–`0.4`
  (`Cm()` du bazar). Sans ça, araignée 6 000 triangles et toile 770 ko.
- **Farces** (`monterFarces(M, groupe)`, montée par `grenier.ts` et la page d'essai `grenier-decor.html`) : araignée qui
  descend au bout de son fil et remonte, chauve-souris qui déplie ses ailes et tourne (ailes accrochées), cheval à
  bascule qui roule sur ses patins (le centre de l'arc avance de R·a), coffre dont le couvercle s'ouvre et le diable
  jaillit, sac de farine qui s'affaisse en nuage, toupie couchée qui se redresse, tourne en rond et retombe, lanterne
  qui se balance, tour de cubes qui s'écroule et se remonte ; et la poussière qui danse dans le rayon de la lucarne.
  Même façon que l'aire de jeux de la rue : « depuis quand on l'a touché » → une pose, puis retour au repos.
- **Ne pas gêner le puzzle** : la page cherche d'abord ce que le moteur ouvre (`nav.toucher`) ; la farce seulement si
  rien n'a été pris, jamais dans le noir (depuis le lot F0 : ni pendant une réplique, voir « Les farces au toucher »). Rien ne brille au repos ; à la souris, survol léger.
  Piège trouvé par le robot : une farce posée près de la trappe ou d'un morceau est « volée » par sa boîte de toucher
  (le rayon traverse la boîte agrandie) : la toupie a dû s'éloigner. Garder 30 cm entre une farce et ce qui se touche
  pour le jeu, et la tester au robot.
- **Robot** : `jouer-pont.cjs --voie G` touche chaque farce dans l'écran à l'arrivée au grenier, vérifie qu'elle part
  et que le puzzle n'a pas bougé.
- *À généraliser à la troisième fois* : la place, la rue et le grenier ont chacun leurs farces écrites dans leur page ;
  si un quatrième lieu en veut, en faire un commun (liste de farces : objet, durée, pose(k)).

### La halte de la rive est et la lisière (lot RE de la rive est, 21/12, décor seul)

Page `halte.html` (`src/halte.ts`), décor `scene/halte.decor.json`, relief `src/halte-relief.ts`, lieux `scene/halte.lieu.json`
(riviere.rive-est) et `scene/lisiere.lieu.json` (foret.lisiere), dans le MÊME repère et la même page (la lisière est à l'est,
2,4 m plus haut). Repère des objets : `atelier/objets/_halte.py` (voie le long de x, axe z = -0,45, butoir en x = 1,5 ; quai AU
NORD de la voie, entre la voie et la montagne, pour que la caméra du sud voie le quai, la voie et la montagne derrière).
Objets `halte_*` (quai, abri, butoir, pont, poteau à quatre bras, longue-vue + tube, station du professeur + aiguille,
Grande Lanterne, alpage, observatoire) et `lisiere_*` (grand chêne, sortie du haut des grottes avec crochet et accroche
`corde`). Robot : `node outils/jouer-halte.cjs [--taille 915x412]` (écrits posés, quatre états du baromètre, regard au loin
joué en entier, retour de la caméra) : OK en 1280x720 et 915x412. Page : 2,9 Mo (1,3 Mo gzip).

- **Commun, regarder au loin : `src/regarder.ts`.** Comme lire de près : `viser(tube, cible)` tourne un objet dont l'avant est
  -z vers un point ; `LongueVue.regarder(oeil, cible, champ)` amène la caméra à l'œil puis resserre l'angle jusqu'à voir
  `champ` mètres dans un voile rond (`.longue-vue`, src/halte.css) ; `balayer` passe à une autre cible ; `revenir` rend la
  vue et l'angle d'avant. Option `cacher` : ce qui serait devant l'œil. Servira aux autres longues-vues, au phare, au
  guet de la nuit. *Pièges* : OrbitControls bride l'angle vers le haut (`maxPolarAngle` 1,5) et la distance au point visé
  (`maxDistance`) : relâchés le temps du regard, sinon la caméra plonge ; l'axe du tube passe par la rotule du pied : l'œil
  se met DEVANT l'objectif, pas derrière l'oculaire.
- **Lignes de visée vérifiées par le calcul.** Une cible lointaine est cachée par le relief plus souvent qu'on ne croit
  (bord convexe d'une colline, replat au bord d'une pente) : avant de regarder, échantillonner le terrain le long de la
  ligne œil → cible (script de 20 lignes avec `hauteur`). Règles qui en sortent : pas de replat plus haut que la pente
  qui y monte ; une colline douce (pente < ligne de visée) ; pas d'arbre dans les directions regardées (`dansLaVue`).
  Le grand pas du terrain lointain (5 m) fait des pics sous un objet vu de près : un terrain de pas moyen (1,5 m) jusqu'aux
  cibles de la longue-vue.
- **Défaut corrigé à la source (relief)** : une entaille (rivière, ruisseau) faite par `min(sol, berge en pente)` plafonne
  TOUT le terrain loin d'elle (la montagne coupée à 32 m) : la berge doit monter de plus en plus vite en s'éloignant
  (terme au carré). À reprendre dans riviere-relief.ts si un lieu de la rive ouest regarde loin.
- **Défis de lecture sans indice** : le poteau n'a PAS de pictogramme (le défi est de lire), ses bras pointent vraiment vers
  leurs lieux ; le baromètre a quatre étiquettes de mots en arc, l'aiguille accrochée tourne sur l'un d'eux. « Écrits
  d'essai » pose les mots PROPOSÉS (non relus) ; le jeu les prendra des fiches (lot RM).
- *Généralisé aussi* : la page pose tout le décor sur le terrain (`hauteur(en)` + `y`) ; `montagnes()` exporté de
  riviere-relief.ts (le même lointain des deux côtés, la halte en x = +28 du repère de la rive ouest) ; la Grande Lanterne
  posée au vrai sommet (`sommet()`, le relief a du bruit) ; `halte_lanterne` pourra remplacer la tour simple de
  riviere-monde.ts (2e usage).
- *Propre à la scène* : la clairière, le ruisseau et son pont, les lointains (alpage, observatoire), les cadrages.
- *Ce qui a coûté le plus* : les lignes de visée de la longue-vue (cinq passes) ; ensuite l'œil dans le tube.
- *Limites* : la voie s'arrête au bord de la vallée à l'ouest (le pont est hors de la page) ; l'observatoire se voit par
  son dôme (sa colline cache le bas) ; le nom de la halte n'existe pas dans les fiches (étiquette vide) ; Plume ne fait
  pas encore le geste de regarder (posée devant la longue-vue).

### La berge aux saules et le radeau des écureuils (lot RS de la rive est, 21/12)

Page `berge.html` (`src/berge.ts`), décor `scene/berge.decor.json`, lieu `scene/berge.lieu.json` (`riviere.berge-aux-saules`).
Solution C du pont (moments `berge-aux-saules`, `poser-un-tronc`, `attacher-avec-la-corde` / `-des-lianes`,
`pousser-le-radeau` de `histoire/pont.ts`), en décor seulement : le tableau jouable (lot JC) branchera le moteur.
- *Le lieu est dans le monde de la rivière* : pas de nouveau terrain, la page monte `riviere-monde.ts` (pont, moulin, rapides,
  montagne) et la berge est en aval du pont, rive ouest. Le relief propre à la berge est dans **`src/berge-relief.ts`** :
  une grève de galets au ras de l'eau puis une pente douce (24°) qui remonte, l'encoche du débarcadère en face, deux sentiers
  (vers le chemin du pont, vers le chemin de l'est). `riviere-relief.ts` l'appelle (deux lignes) en lui passant le niveau de
  l'eau. *Leçon* : un nouveau lieu dans un monde déjà fait = une retouche locale de `hauteur(x, z)` dans son propre
  fichier, pas un nouveau terrain ; tout le reste (eau, rapides, lointain) vient tout seul et le plan large garde la
  montagne. Un rocher du monde (`riviere-monde.ts`) a été déplacé : il était sous le débarcadère.
- *Objets* (`atelier/objets/_berge.py` pour les mesures) : `berge_tronc` (le même tronc ×4, prises `porter.*` comme la
  planche du lot PE), `berge_chantier` (deux rondins, emplacements `place.1-4` de la berge vers l'eau, zone `radeau`, places
  plume / noisette / moka), `berge_attache` et `berge_attache_lianes` (même forme, deux couleurs), `berge_lianes` (brassée +
  lianes qui pendent, zone `lianes`), `berge_plan` (écorce de bouleau sur un chevalet : dessin farfelu SANS MOT, étiquette
  `texte` remplie par le défi `plan-du-radeau`, P1/P3/P5), `berge_debarcadere` (ponton, bitte, escalier ; places radeau, plume).
  Repris : `hutte_saule`, `hutte_roseaux`, fleurs, fougères, buissons, libellules, papillons, `quai_corde` (la corde du
  Capitaine, montrée seulement si Plume l'a).
- *Propre à la scène* : `src/radeau.ts` : les états du moteur (vide, troncs-1…4, attache, a-l-eau, au-ponton), la poussée
  (glisse sur les rondins, bascule un peu, flotte), la **dérive** (le courant l'emporte vers l'aval au milieu, il accoste au
  ponton ; 11 s ; retour = même trajet à l'envers, `traverser(u, 'ouest')`), `dessus()` pour qui monte dessus.
- **Commun, maintenir appuyé : `src/maintenir.ts`** (lianes, radeau ; prévu pour la cloche des grottes). La page dit ce qui se
  touche et ce que fait l'avance (0 à 1). Une jauge discrète (anneau blanc qui se remplit, AU-DESSUS du doigt sur écran
  tactile) ; rien ne brille sur la chose ; lâché trop tôt, l'avance redescend doucement (`retour: 0` : elle reste), et l'anneau reste là en imitant un doigt qui appuie ; `aide` le montre dès l'armement et dit la consigne (23/12 : rester appuyé n'est pas instinctif) ; la caméra ne tourne pas pendant
  l'appui. À la souris, le curseur devient une main ouverte au survol de ce qui se maintient (survol léger, règle de
  Jérémie). *Piège* : sur un moteur lent, borner le pas de temps à 0,1 s faisait durer le geste trois fois plus : 0,25 s.
- *Robot* : `node outils/jouer-berge.cjs [dossier] [--taille 915x412] [--doigt]` : quatre troncs touchés, lianes lâchées trop
  tôt (l'avance doit redescendre) puis tenues, radeau poussé, dérive, amarré. `--doigt` : un vrai doigt (CDP
  `Input.dispatchTouchEvent`) ; des `PointerEvent` fabriqués cassent `setPointerCapture` d'OrbitControls.
- *Limites* : poser un tronc se fait d'un toucher (le geste porter-poser du lot PE n'est pas joué ici : au lot JC) ; Noisette
  et Moka absents (places seulement) ; le texte du plan revient à la ligne où il peut (« 3. » en fin de ligne en P1) ;
  page de 3,5 Mo (1,6 Mo gzip).
- *Retour de Jérémie (21/12, 21 h 50)* : en tournant la vue, la caméra passait sous le sol (on voyait la mer plate par
  en dessous) et les saules de la rive est bouchaient la vue. **Commun : `garderAuDessus(position, sol)`** dans
  `relief.ts` (la caméra reste 35 cm au-dessus du terrain et de l'eau, à appeler à chaque image) + `maxPolarAngle` ;
  à reprendre dans les autres pages en plein air (rive ouest, pont) qui ont le même défaut. Les saules sont posés hors
  des axes des vues.

### Le ponton du port, l'horloge des marées et la crique de la plage est (lot RP de la rive est, 21/12)

Page `ponton.html` (`src/ponton.ts`), deux lieux montés par `src/littoral-monde.ts` (un groupe chacun, comme `hutte-monde.ts`),
relief dans `src/littoral-relief.ts`, robot `outils/jouer-ponton.cjs [dossier] [--taille 915x412] [--doigt]`.
- **Le ponton** (`port.ponton`, `scene/ponton.json` + `ponton.decor.json`) : quai de pierre et trois maisons (`ponton_quai`), ponton
  sur pieux avec croix, échelle, garde-corps du bout (`ponton_jetee`), bateau des loutres amarré côté spectateur (on le voit posé
  ou à flot), panneau des marées (`ponton_panneau`, étiquette `tableau` remplie par le défi `panneau-des-marees`, P1/P3/P5 ;
  deux vagues peintes, pas un mot), horloge à aiguilles (`ponton_horloge` + `ponton_aiguille_heures` / `_minutes`), algues et
  coquillages semés sur l'estran (`ponton_algues`), objets du quai repris (bittes, casiers, barque, bouées, voiliers, phare).
- **La crique** (`foret.plage-est`, `scene/plage.json` + `plage.decor.json`) : plage en arc entre deux avancées de rochers,
  débarcadère contre les rochers (`plage_debarcadere`, accroche `amarre`), bateau amarré / qui accoste (10 s, du large) / absent,
  ressac (écume au bord de l'eau, qui suit la marée), bois flotté, marches de rondins (`plage_marches`) au départ du chemin qui
  monte à la lisière, forêt (modèles de la hutte plantés), collines et montagne au fond.
- *Généralisé* : **la marée, `Maree` de `src/eau.ts`** (basse 10 h 30, haute 16 h comme le panneau P5 ; cycle de 12 h) ;
  `Eau.hausser(dy)` monte une nappe d'un bloc ; **`flotter(o, …)`** : ce qui flotte suit l'eau et se pose sur le fond quand elle
  se retire, en se couchant un peu (le bateau, la barque, les bouées : `flotte` + `tirant` dans un fichier de décor). Une peinture
  commune **`mouille()`** (`atelier/objets/_ponton.py`) : sous la laisse de haute mer, plus sombre, une bande d'algues, des
  bernacles (pieux, échelle, mur du quai, débarcadère) : la marée se lit sur le décor même à marée haute.
  **Le geste « tourner les aiguilles », `src/aiguilles.ts`** (né commun : l'horloge détraquée et la gare le reprendront) : une
  horloge déclare son cadran (étiquette et zone `cadran`) et deux accroches au centre ; les aiguilles sont des objets accrochés
  (`sur` + `accroche`). On tourne la GRANDE aiguille au doigt ou à la souris, la petite suit comme sur une vraie horloge ; au
  lâcher elle se cale sur le pas (30 min par défaut) ; `valeur(apresMidi)` rend « 16:00 » comme le défi l'attend ; `tourner()`
  pour une démonstration. Les chiffres sont écrits par le jeu (Andika), le cadran ne porte que des traits. À la souris, le cadran
  s'éclaire à peine au survol ; au doigt, rien ne désigne. Un fichier de décor sait dire `terrain: true` (posé sur le relief).
- *Pièges* : `R.orbit.maxDistance` ramène toute caméra qui vise loin (une vue « au loin » vers une montagne à 110 m) : viser un
  point à 15 m dans la même direction. Un bateau qui penche une fois posé : `rotation.order = 'YXZ'`, sinon il penche selon le
  monde et non selon son axe quand il a un cap. Une algue verte trop large sur un mur se lit comme de l'herbe : bande étroite,
  teinte olive. Le robot du doigt : la barre d'essai de la page cache le bas du cadran sur un téléphone couché (prendre
  l'aiguille sur le 9 ; dans le jeu, sans barre, tout le cadran est libre).
- Retour de Jérémie (21/12 22 h) : le phare était « un peu trop inondé » à marée haute (il avait été enfoncé pour la marée basse). Un rocher au large garde sa hauteur (son pied à la pleine mer) et reçoit un **socle** de roche (`socle: r` dans le fichier de décor) posé sur le fond, que la marée basse découvre.
- *Propre aux lieux* : la baie du port, la crique, les placements, l'accostage (une courbe dans `littoral-monde.ts`).
- *Pour le lot JE* : `scene/ponton-rp.lieu-a-venir.json` est la déclaration du vrai ponton ; elle n'est pas encore nommée
  `ponton.lieu.json` (la tournée lit tous les `*.lieu.json` et montre aujourd'hui `port.ponton` dans le décor du quai). Les places
  d'Ondine et de Perle sont dans `littoral-monde.ts` (bouton « Places »). La traversée reprend la mer d'`arrivee.ts` et le tableau
  `ondine-barre` (rien de neuf ici). Le moteur attend `aiguilles.valeur(true)` pour le défi (`type: 'heure'`).
- *Mesures* : page de 3,1 Mo (1,4 Mo gzip). Robot OK en 1280x720 (souris) et 915x412 au doigt (Pixel 7 couché).
- *Ce qui a coûté* : le placement du bateau (caché derrière le ponton à marée basse : passé côté spectateur ; collé aux rochers
  dans la crique : débarcadère déplacé, crique creusée pour qu'il flotte à marée haute et se pose à marée basse).

### Les grottes : l'entrée et la galerie (lot RG de la tranche 3, solution D du pont, 21/12)

Page d'essai `grottes.html` (`src/grottes.ts`), deux lieux dans une page (boutons Entrée / Galerie), décor seulement
(pas de geste). Ce que la page de jeu (lot JD) reprend : `src/grottes-monde.ts` (`monterEntree`, `monterGalerie`),
`scene/grottes-entree.decor.json`, `scene/galerie.decor.json`, `scene/grottes-entree.lieu.json`, `scene/galerie.lieu.json`.
Repère et peinture de roche communs : `atelier/objets/_grottes.py`.

- **Entrée** (`grottes.entree`) : terrasse plate devant la bouche (y = 0), la colline qui monte derrière et à gauche, la
  pente qui s'ouvre à droite sur la vallée (la rivière en bas, la montagne du Grand Sapin et sa lanterne au loin), un
  ruisseau qui sort des rochers à droite de la bouche et descend vers le jardin des mots (`src/ruisseau.ts`). Objets :
  `grottes_bouche` (façade de roches en arc, gorge noire, linteau, racines ; zone `entree`, places `plume`, `mamie`),
  `grottes_cloche` (portique, pierre gravée : étiquette `inscription` penchée en arrière ; prise et zone `corde` pour
  « maintenir »), `grottes_cloche_bronze` accrochée sous la traverse (`sonner()` la balance), `grottes_crochet` +
  `grottes_rouleau` (le rouleau de la corde-guide ; `rouleau(false)` quand on l'a pris).
- **Galerie** (`grottes.galerie`) : pas un terrain mais un **tube** tiré le long d'un chemin (`galerie(chemin, rayon)`),
  sol presque plat, bosses, strates ; il s'élargit au carrefour en deux galeries (gauche : elle monte vers la sortie du
  haut ; droite : elle descend vers la salle des cristaux, quelques cristaux luisent tout au fond). Une niche dans la
  paroi droite garde la porte de bois (`grottes_porte_cadre` et `grottes_porte_battant` depuis le 24/12 ; fermée, rien de violet ; elle s'ouvre après le terrier, `porte.ouvrir(1)`). `grottes_carrefour` : pilier, deux plaques
  de bois gravées tournées chacune vers sa galerie (étiquettes et zones `sortie`, `salle`, comme `parObjet` du défi
  plaques-du-carrefour). La corde-guide court le long de la paroi gauche, tenue par des pitons : `derouler(k)` (0 absente,
  1 posée jusqu'au crochet de sortie), `tache(oui)` : la tache violette près de la sortie.
- *Généralisé* : **`src/penombre.ts`** (2e usage : le grenier du lot T1 puis la galerie). `Penombre` baisse les lumières
  communes d'un lieu, change le fond, pose une brume noire, et rend tout comme avant (`mettre(false)`, page à plusieurs
  lieux) ; `Accompagne` : une lumière chaude qui suit quelqu'un et vacille (qui la porte, Mamie ou un compagnon, est
  l'affaire de la scène). `grenier-monde.ts` passe par `Penombre`. Le crochet sert aux deux bouts de la corde (et au lot
  RE pour la sortie du haut vue de la lisière).
- **Règle « ne pas désigner » dans le noir** : un tube vu par ses faces arrière laisse voir à travers les parois ; le jour
  de la sortie se voyait depuis le carrefour (il désignait la bonne galerie). Le tube est donc vu des deux côtés
  (`DoubleSide`) et le jour de la sortie ne s'allume qu'une fois engagé dans la galerie de gauche.
- *Pièges* : `OrbitControls` (`maxPolarAngle` 1,5 dans rendu.ts) relève la caméra si elle vise plus haut qu'elle : dans une
  galerie qui monte, viser un point plus bas que l'œil. Une corde tirée le long de deux galeries ne doit pas « sauter »
  par-dessus le carrefour (on arrête la première avant le bord). Les vues de la galerie amènent Plume (et sa lumière) là
  où l'on regarde.
- *Propre à la scène* : la forme de la colline et des galeries, l'image dessinée vue par la sortie (ciel, sapins).
- *Ce qui a coûté* : la vue de la vallée (la colline la bouchait : elle s'ouvre maintenant à droite), le carrefour
  (sol manquant sous le pilier, corde qui traversait), la caméra relevée par l'orbite. Page : 2,9 Mo (1,3 Mo gzip).
- *Limites* : Mamie Bérénice pas encore là (places prêtes) ; pas de geste (JD) ; l'éclairage du carrefour est à régler
  avec Mamie dans la scène ; la sortie du haut côté lisière est au lot RE.
- **Plus de détails, objets naturels et textures** (Jérémie, 21/12 21 h 36). Entrée : fleurs, bouleaux, souches, roseaux le
  long du ruisseau, papillons, champignons, cailloux, et **`touffes()` dans `src/relief.ts`** (commun : touffes d'herbe
  haute semées sur le terrain, à reprendre dans tout lieu en plein air) ; le terrain a un second grain (taches d'herbe
  claire et sombre, terre battue). Roche (`_grottes.roche`, donc bouche, cloche, carrefour) : grain fin, fissures, lichens ;
  lierre et lianes sur la bouche. Galerie : tube plus fin, ocres, coulures, veines de calcaire ; stalactites, stalagmites,
  éboulis au pied des parois (`auSol`, `surParoi`), flaques où tombe une goutte (ronds dans l'eau), racines qui percent la
  voûte. *Piège* : des coussins de mousse en œufs posés sur la façade se lisaient comme des disques flottants : retirés,
  la mousse reste peinte sur le dessus des roches. Page : 3,5 Mo (1,6 Mo gzip).
- **Style retenu : le détaillé** (Jérémie, 21/12 22 h 45, « je préfère celle-là »). Le style doux est retiré ; il reste
  dans le commit 15f4b83 (roche_douce, palette DOUX) si la charte commune des matières veut s'en servir.

### Réunion de la rive est (lot R3, 21/12)

Branche `claude/project-thread-jaoty2` = 44a755 (grenier rempli) + RE (halte), RS (berge), RG (grottes, style détaillé 45abb23),
RP (ponton, marées), personnages t51pvl. Conflits : le Carnet (tous les paragraphes gardés), `relief.ts` (`garderAuDessus` et
`touffes` gardés tous les deux), `grenier-monde.ts` (le paramètre `dans` du lot J1 gardé, la pénombre de la page du décor passe
par `Penombre` commune). `garderAuDessus` appliqué aussi à la rivière (`riviere.ts`) et au pont (`pont.ts`, seulement au lieu
rive-ouest : hutte, boulangerie et grenier ont leur propre repère).
- *Piège* : une page qui monte un monde commun (ici `riviere-monde.ts` dans `berge.ts`) doit charger TOUS les objets que ce monde
  pose ; quand un autre lot y ajoute des objets (poutres, pont des piétons, lucarne du lot T1), la page casse au chargement
  (« reading 'slice' » dans `octets`). La liste d'objets de la berge a été complétée ; si cela revient une troisième fois, le
  monde exposera lui-même la liste de ses objets.
- Robots : prologue, pont A, B, G, GA, PG (et G sur Pixel 7), halte (2 tailles), ponton (2 tailles), tri, tournée, tournée-lettres,
  berge à l'ordinateur : verts. Déjà rouges avant la réunion (pas causés par elle) : berge au doigt 915x412 (« lâcher trop tôt :
  avance 0 », aussi sur p1972z seule) et jouer-arrivee seul (« Margot n'a pas vu les lettres s'envoler » ; la page est identique
  octet pour octet à celle de 44a755, et le prologue complet, qui passe par l'arrivée, est vert).

### La poste devenue quartier général, la nuit de la tempête (lot TP, 21/12)

Page `qg.html` (`src/qg.ts`), sans moteur : la poste du tri (Barnabé assis, plâtré) et son décor, plus une couche de
nuit `scene/qg.decor.json`. Robot : `node outils/jouer-qg.cjs [dossier] [--pixel7]` (poser, regrouper, déplacer,
raccrocher un portrait ; lire un mot d'aide et un appel ; Margot par la fenêtre ; aucune erreur) : vert à 1280x720 et Pixel 7.

- **Corrigé à la source, la fenêtre de la poste** (`poste.py`) : elle était peinte sur le mur. Le mur de gauche est
  maintenant percé, un fond peint (`dehors_fenetre`) et de l'herbe sont dehors, le croisillon est passé sur deux battants
  qui s'ouvrent (`poste_fenetre_battant`, dans `poste.decor.json` : toutes les pages de la poste les ont). Les rideaux
  sont écartés et le géranium a quitté l'appui, sinon les battants les traversent. Le tri rejoué : vert.
- **Commun, les états d'un décor** (`decor.ts`) : une entrée peut dire `etats: ["nuit", "matin"]` ; `montrer(poses,
  etat)` montre ce qui est de cet état (et ce qui n'en dit aucun). Les pages qui n'appellent pas `montrer` voient tout :
  mettre la couche d'un état dans un fichier à part (`qg.decor.json`), que seules les pages de cet état chargent. Un objet
  qui change de place selon l'état = deux entrées (le sac postal : `sac` jour/matin, `sac.nuit`).
- **Commun, les portraits** (`src/portraits.ts`, `outils/portraits.cjs`, `modele/portraits/<nom>.png`) : la tête de
  face, souriante, 256 px, rendue depuis le vrai modèle. Une page qui montre un personnage en petit charge l'image, pas le
  modèle (11 portraits = 0,8 Mo de PNG). Ajouter un aide : son nom dans la liste du glob de `portraits.ts`, puis l'outil.
  Les portraits de Perle, Noisette et Moka ont été rendus depuis la branche t51pvl (modèles empruntés, non copiés ici).
- **Le grand plan** (`qg_plan`, `_qg.py`) : peint par numpy d'après le schéma de l'île (mêmes chemins SVG, lus par
  `bezier()`), sans un mot ; noms des lieux, mots des aides (bande de liège, un par crochet) et petits mots d'appel sont
  des étiquettes. Zones `lieu.<id>` (où l'on pose), `case.k` (raccrocher), `mot.k`, `appel.k` ; accroches `crochet.k`
  (le portrait `qg_pion` y pend par `sur`/`accroche`). Lieux de la nuit = ids des postes pour le moteur (port, remise,
  boulangerie, riviere, alpage, observatoire ; les postes du moteur TM).
- **Poser sur un lieu sans geste de Plume** : on touche le portrait (il se soulève et se balance : on sait qu'on le
  tient), puis un lieu ; il y va en arc et se range autour du rond. Toucher un portrait déjà posé = son lieu (les portraits
  couvrent le rond). Pas `Emplacements` (une seule chose par place) : ici plusieurs portraits par lieu.
- **Propre à la scène** : la lumière de nuit (lampes en `PointLight`, sans ombre ; hémisphère bleue), la pluie derrière
  la fenêtre (300 traits), les éclairs (lumière froide par la fenêtre + le fond qui s'éclaire), les battants qui battent
  aux rafales. La météo commune (lot TA, `meteo.ts`) est faite pour le dehors (sa pluie tombe sous les toits) : au lot TJ,
  battants et éclairs pourront lire `meteo.souffle` et `meteo.eclat`.
- **Piège** : sur un écran large et bas (Pixel 7 couché), la vue du plan coupe la bande de liège ; on lit les mots
  depuis la vue « mots ». Ce qui a coûté le plus : placer le plan (le mur du fond est plein ; le mur de gauche, à côté de
  la fenêtre, laisse voir le plan, la fenêtre et Barnabé ensemble) et dégager Plume et le fauteuil des vues.
- Poids : page 5,6 Mo. Limites : Plume ne fait pas de geste vers le plan ; Margot vole mais ne dit rien (TJ) ; le matin
  (état « matin ») n'a pas encore d'objet propre.

### La double porte de la poste et le contrôle des trajets (21/12, « Plume et la mouette rentrent dans la porte »)

Jérémie voyait Plume et Margot cogner la porte de la poste, et la main de Plume dans le meuble des lettres.

- **Ce qui manquait à la chaîne** : le contrôle d'un tableau (`outils/controle.ts`) ne rejoue qu'un geste, à sa place.
  Personne ne jugeait les DÉPLACEMENTS (passer une porte, voler dans une pièce) ni les gestes de vie joués entre deux
  gestes jugés (saluer, la joie). `outils/trajets.ts` rejoue, sans navigateur et avec le code des pages (Sautiller,
  navigation.ts depart/arrivee, PassageMargot, Vivant), l'entrée de Plume, le passage de Margot, le mot ramassé, la
  sortie et le retour par la porte, et les gestes de Plume à sa place ; la peau contre le décor, les meubles, les
  autres (src/controle.ts). `VOLUME=1` fait dire au contrôle QUEL volume d'un meuble est touché (« decor.chambranle1 »
  au lieu de « decor ») : indispensable dès qu'un décor est un seul meuble. Les montants et battants d'une porte
  doivent être des volumes surveillés (`proxy='meuble'`), sinon rien ne les voit.
- **Mesuré** : Plume, ailes au repos, fait près de 0,95 m de large en sautillant ; Margot en vol plus d'un mètre. La
  porte simple (0,6 m, battant ouvert dans le passage) ne pouvait pas passer. Double porte de 1,12 m × 1,4 m
  (`poste.py`, PORTE), battants ouverts à angle droit vers le dehors, contre les bords ; plante et colis écartés du
  passage (`poste.decor.json`). Même porte vue de la place : `_village.facade(porte_double=True)` (PORTE_L2), la
  boîte murale poussée au bord. La porte fermée de la nuit (qg_porte) est double aussi.
- **Commun : passer un passage étroit en volant** (`voler.ts`, `EnVol.passages`) : près du milieu d'une porte ou
  d'une fenêtre, l'oiseau replie ses ailes (le battement s'efface, `Vivant.retenue`) et file, puis les rouvre.
  Deuxième besoin aussitôt : Margot entre par la fenêtre du QG la nuit (`qg.ts`).
- **Commun : se tourner vers nous avant un grand geste** (`vie.ts`, `tourner`) : de profil vers Barnabé, l'aile
  droite de Plume entrait de 11 cm dans le casier de tri en saluant et en se réjouissant. Écarter le casier lui
  faisait perdre la portée des cases du haut (19,5 cm) ; elle se tourne donc vers nous pour saluer et se réjouir
  (`tri.ts` et `tournee.ts`, `feter`), et le geste suivant attend qu'elle soit revenue de profil (`fete`).
- Leçon : tout nouveau lieu où l'on entre et sort se juge aussi en trajets, avec la largeur réelle des personnages
  (ailes comprises) ; une porte se dessine pour le plus large de ceux qui la passent.


### Barnabé montre ce dont il parle (poste, B4 « le pire, c'est ça », 21/12)

- *Besoin* : Jérémie : « quand Barnabé dit le pire c'est ça, il ne montre rien de la main ». La réplique (fiche : « il montre
  les lettres en vrac ») parle du courrier en retard, mais la pièce n'avait aucune pile de lettres à montrer.
- *Propre à la scène* (`src/tri.ts`) : un tas de 3 lettres (copies de la lettre du tri) à l'arrière du dessus du casier,
  une de moins à chaque lettre que Barnabé tend ; à B4 il tient `montrerR`, regarde le tas, Plume aussi, et la caméra
  passe de côté (vue `montrer`) pour que le bras se lise ; à B6 (sa sœur) la main retombe et la caméra revient.
- *Généralisé* : `montrerVers(perso, côté, cible, k)` (`src/vie.ts`) : la pose `montrer<côté>` de la bibliothèque ne
  montre que « devant soi » ; jouée après `vivre()`, cette fonction tourne le bras d'un bloc autour de l'épaule vers une
  chose précise (un peu plus tendu), dosée par l'avancée de la pose (`Vivant.dose`). À reprendre dès qu'un personnage
  doit montrer quelque chose (pas une cible à toucher : règle de Jérémie, jamais de doigt qui désigne la réponse).
- *Leçon* : vu de face, un bras qui montre vers le fond ne se lit pas (raccourci) : changer de vue pour le voir de profil.
- *Contrôle* : `npx tsx outils/montrer-tas.ts` (Barnabé assis, plâtré, au tas ; compare avec la même scène sans le geste) :
  propre. Les cases 0, 2 et 5 du tri rejouées avec le tas : mêmes comptes qu'avant.

### La casquette de Barnabé (fin du prologue, 21/12, refaite le 22/12)
- Barnabé, plâtré, ne se lève pas : il demande à Plume d'ouvrir le tiroir (C1, consigne). Le tiroir est sous le casier de tri ; l'enfant le touche (`tiroir-du-casier`, monde.ts). Dès C1, la caméra montre le tiroir de face et Plume s'écarte. Elle tire la poignée, prend la casquette par la visière, se redresse, la tient à deux mains, l'apporte ; Barnabé la prend, la tourne, souffle la poussière (C2, C3), la lève, Plume vient dessous, il la pose (C4). Plan large à « Demain… le pont est tombé ».
- Refaite après Jérémie (« le tiroir est peu visible », « la casquette passe dans la tête ») : le tiroir (20 cm, plein, de la couleur du meuble) ne pouvait pas contenir la casquette (38 cm), et elle flottait d'un point à l'autre, sans main ni chemin.
- `src/tiroir.ts` : un vrai tiroir (cadre sombre, façade claire, creux). Le meuble est moins profond que ce qu'il contient : la caisse s'allonge en s'ouvrant, et le contenu ne se montre qu'une fois sorti du meuble. Fermé, il est aussi dans tri.ts.
- `src/deux-mains.ts` : tenir un objet léger qui passe de main en main. L'objet suit SON chemin ; après `vivre()`, chaque main va à lui (`mainVers` : un point, une paume, des doigts ; `mainAuCote` : le côté d'un objet rond). Une main ne lâche une prise qu'une fois arrivée à la suivante. Lourd et à deux prises : porter.ts.
- Leçons : (1) un objet qu'on sort sort DROIT, le corps se redresse d'abord, puis l'objet vient devant lui, loin du visage ; (2) coiffer quelqu'un : lever plus haut que la tête au large de son propre museau, l'autre vient dessous, puis descendre ; (3) ces passages se MESURENT : `tournee.casquette()` dit de combien elle entre dans une tête, jouer-tournee.cjs refuse plus d'1 cm ; (4) pendant une scène à deux, `ecoute` vrai pour qu'aucun coup d'œil ne parte ailleurs ; (5) échanger deux modèles (tenu, porté) : charger le second AVANT d'ôter le premier, sinon il disparaît un instant.
- Un objet porté (pièce du vestiaire, peau) se montre seul en reprenant sa géométrie ; dans la page, les modèles sont allégés (quantifiés), et la mise à l'échelle des sommets passe dans l'os qui les porte : appliquer os.matrixWorld × boneInverse × bindMatrix, sinon l'objet sort cinq fois trop grand (src/tournee.ts, casquetteLibre).

- Un chapeau du vestiaire s'ôte d'abord (Jérémie, 26/12) : `src/oter-chapeau.ts`. Avant, il restait sur la tête jusqu'à ce que la casquette le traverse, puis disparaissait d'un coup. Plume se tourne vers nous, baisse la tête (ses bras sont courts), l'ôte à deux mains (une seule pour un nœud ou une fleur) et le range dans sa sacoche. Rien n'est propre à un objet : la pièce portée est figée là où elle est, ses mesures disent où la prendre. Les lunettes et masques restent : ils vont avec la casquette. Leçon : le chapeau porté est caché, pas retiré, tant que l'autre n'est pas au-dessus de la tête, sinon les aigrettes et les oreilles couchées dessous se redressent au travers. Interrompu (« Recommencer »), il retrouve son chapeau.
- Qui remet une tenue (`mettreTenue`) ne garde qu'un seul objet d'emplacement `head` : le dernier mis ôte l'autre (l'anorak du ponton, le chef de halte).
- Contrôle : jouer-tournee.cjs --soir refuse une casquette posée par-dessus un chapeau ; l'essayer avec `HEROS=plume TENUE=tophat:noir` (et `SERVEUR=` un dossier où tournee.html est à côté de vestiaire/ et mascottes/).

Sa place devant le tiroir (`placeDuTiroir`) est mesurée, pas devinée : avec le coin du casier d'un côté et le comptoir
de l'autre, on a posé Plume en 16 endroits et 3 directions et lu la sonde à chaque fois (une minute), au lieu de corriger
la scène à tâtons. À refaire ainsi dès qu'un personnage agit entre deux meubles. Et un trajet de longueur nulle lui fait
faire un tour sur elle-même : ne pas le jouer si elle est déjà à sa place.

### Relances au grenier et morceau tenu lisible (22/12)
- `attendreToucherRelance(touchables, relances)` (pont.ts) : tant que rien n'est touché, chaque relance est dite après son délai de silence ; tout toucher (une farce comprise) remet le compte à zéro ; jamais sur une parole ; rien qui brille. Premier usage : grenier (Lola puis Plume avant de ramasser, Lola quand un morceau est tenu). À rendre commun (navigation.ts) le jour où un deuxième tableau en a besoin.
- Un objet tenu dont on doit lire le mot se tourne vers la caméra, un peu devant les ailes (sinon l'aile le cache selon l'angle).
- Récompense `plan-recolle` (10 gemmes, 1 coffre), avant ou après une voie.
### Corrections de la tournée : boulangerie, banc du capitaine, passage du bout du quai (22/12)
- Retours de Jérémie (captures) : Plume à moitié dans la vitrine de la boulangerie ; le capitaine traversé par l'assise et le dossier de son banc ; passage du quai vers le bout du quai encombré, Plume traversait tout, endroit à toucher peu clair.
- *Faiblesse de la chaîne, corrigée à sa source* : `allerVers` (tournee.ts) visait le centre de l'objet touché ; pour une façade, ce centre est dans la maison. Désormais, une place `plume` déclarée par l'atelier sur l'objet (boulangerie.py : devant la fenêtre de la cuisine) dit où Plume se tient et vers où elle regarde (`ObjetLieu.places`, navigation.ts). À déclarer sur tout objet de façade qu'on touche.
- *Propre à la scène* : banc du capitaine plus bas (assise 0,15 + coussin : le bas du bassin de la tortue est à 0,25 m ; un siège plus haut que le bassin le laisse debout, traversé), planche derrière ses jambes, rame du dossier à 0,29 m derrière lui (sa carapace dépasse de 0,23 m). Leçon : avant d'asseoir un personnage, comparer la hauteur du siège au bas de son bassin et la profondeur du dossier à son dos.
- *Propre à la scène* : quai.decor.json, passage libre x -1,4 à -3,4, z 0,3 à 0,9 (écrit dans sa règle) ; séchoir à filet retiré (le bout du quai a déjà le sien), casier, ancre et seau déplacés vers l'avant ; corde du bout du quai mise contre la bitte. quai.lieu.json : vue décalée de 0,4 m à gauche (l'entrée de la jetée se voit), touchable = tout le passage + la jetée `quai_bout` (survol seulement).
- Outil : `window.tournee.regarder(px, py, pz, tx, ty, tz)` pose la caméra ailleurs (vue de haut d'un lieu) pour juger un passage, après `figer()`.
### Le temps qu'il fait : nuit, pluie, vent, éclairs (lot TA de la nuit de tempête, 21/12)

Commun : `src/meteo.ts` (le temps) et `src/lanterne.ts` (la lumière de quelqu'un dans le noir). Essai : la place
(`village.html`) et le quai (`quai.html`), boutons Jour, Nuit, Pluie, Tempête, Le matin d'après ; `#temps=tempete`.

- **Un seul réglage, six forces de 0 à 1** : nuit, nuages, pluie, vent, éclairs, mouillé. Des temps tout faits
  (`TEMPS` : jour, gris, nuit, tempete, matin) ; on y va en douceur (`duree`, 3 s). La page crée `new Meteo(R)` APRÈS
  avoir posé son ciel et sa brume : c'est son « temps clair », que la météo assombrit et rend ensuite à l'identique.
- **La lumière** : on ne crée pas de nouvelle lumière, on baisse et bleuit celles du rendu (le soleil beaucoup, le ciel
  moins : il reste une lune) ; le fond et la brume suivent. Le fond (collines, montagne) reste visible même sous la
  pluie : la brume ne se resserre que de 20 % (règle de Jérémie sur les décors).
- **La pluie** : une seule liste de 7 000 traits, animée par la carte graphique dans une boîte qui suit la caméra
  (`mod` dans le shader : chaque goutte garde sa place dans le monde). Le vent la couche ; sa force allume plus ou
  moins de gouttes. Coût mesuré : un tirage de plus, à peine plus d'une image à l'autre (banc SwiftShader).
- **Le vent** : un fond et des rafales (sinus lents additionnés) ; `souffle` et `cap` sont donnés à la page pour ce
  qu'elle anime elle-même (girouette dans le vent, balançoire, bateau qui tangue, `decor.animer(…, agite)`). Ce qui
  plie (arbres, saule, roseaux, filets qui pendent) : une ligne dans `SOUPLE`, et le shader du matériau déplace chaque
  point selon sa hauteur dans l'objet (le pied tient, la tête plie, les feuilles frissonnent). Pas d'os, pas d'atelier.
- **L'eau** (`eau.ts`, champ `agite`) file plus vite sans que le motif saute (le chemin parcouru s'additionne) et fonce.
- **Les éclairs** : un double coup de lumière de ciel (une HemisphereLight éteinte le reste du temps) et un trait
  brisé au loin, devant la caméra ; `foudre()` pour en déclencher un (une scène, une capture).
- **Mouillé** : les matières foncent un peu et brillent plus ; ça reste le matin d'après.
- **La lanterne** : la lumière qui accompagne (`penombre.ts`, `Accompagne`, née au grenier puis aux grottes) devient
  une vraie lanterne (`grenier_lanterne` réutilisée) : tenue au bout de l'aile, bras tendu en avant (posé après les
  mouvements, seulement ce bras), elle pend, se balance quand on bouge et quand le vent souffle, sa vitre luit.
  `porter(qui, côté)` pour n'importe qui, `poser(p)` pour la laisser sur une table.
- **Limites connues** : la pluie ne sait pas qu'il y a un toit (ne pas l'allumer dans une page d'intérieur) ; l'ombre
  d'un arbre ne plie pas ; pas d'éclaboussures, de flaques ni de tonnerre ; la mer du quai (12 triangles) ne fait pas
  de vagues ; les réverbères ne s'allument pas (à faire au premier lieu qui en a besoin).
- **Bilan** : généralisé : le temps entier (un commun pour tous les lieux de dehors), la lanterne (deuxième usage de la
  lumière qui accompagne), `agite` dans l'eau et le décor. Propre aux pages : la girouette et la balançoire qui suivent
  le vent, les papillons et mouettes qui se cachent. Ce qui a coûté : le bras de Plume pour tenir la lanterne loin du
  corps (au repos, elle traînait par terre et faisait une tache de lumière au sol).

### Le moteur de la rive est (lot RM, 21/12) : ce que les pages jouables y trouvent

Fiches : `src/adventure/histoire/rive-est.ts` (moments et défis), éléments et objets dans `monde.ts`. Tests :
`rive-est.test.ts`. Ce que les lots JR, JC, JD, JE doivent savoir :
- **Toutes les arrivées mènent à la halte** (`riviere.rive-est`) : la première fois, `vers-la-halte.lisiere` et
  `vers-la-halte.plage` (auto) font `aller: riviere.rive-est` ; puis `a-la-halte` (auto) donne `lettre.gisele` et
  `lettre.anatole` et écrit `halte.atteinte`. Une page qui arrive à la lisière ou à la crique doit donc suivre le
  moteur jusqu'à la halte (fondu ou marche par le sentier). Nouvelle sortie : `riviere.hutte` ↔ `riviere.rive-est`
  `par: 'passerelle'` (le chemin de berge) ; l'ancienne `rive-ouest → rive-est` reste (la page du pont s'en sert).
- **Ancres de la halte** (éléments du moteur) : `longue-vue` (moment `regarder-au-loin`, issue `regarde`), `poteau`
  (cases `foret`, `alpage`, `montagne`, `observatoire` ; moments `poteau-de-l-est` puis `adresse.gisele`,
  `adresse.anatole`, objet = la lettre, défi par objet), `station` (cases `beau`, `variable`, `pluie`, `tempete` ;
  état `tempete` le soir, sinon `variable` ; moment `le-barometre`, `quand: soir`), `butoir` (case `panneau`,
  « Fin de la ligne. La suite, à pied ! »). Les étiquettes viennent des fiches : la page ne les écrit pas elle-même.
- **Margot** : `le-barometre` finit par l'alerte (RE6, RE7) ; ailleurs le soir, `margot-annonce-la-tempete` (auto, RE8).
  Les deux écrivent `tempete.annoncee` : c'est l'accroche de la nuit de tempête (à écrire).
- **Grottes** : seule Mamie ouvre la galerie (la capacité « éclairer » n'ouvre plus rien) ; RD1 « Il fait trop noir… »
  dans `entree-des-grottes`, avant la cloche.
- Répliques RE1 à RE8 et RD1, adresses, mot du professeur, panneau : PROPOSÉS, à relire en jeu.

### La rive est jouable : la halte et la lisière (lot JR, 21/12)

Page `rive-est.html` (`src/rive-est.ts`), branchée sur le moteur de la rive est (lot RM). Robot : `outils/jouer-rive-est.cjs
--arrivee pont|passerelle|radeau|grottes|crique [--tout] [--pixel7]`.
- **D'où l'on vient** (`src/rive-est-depart.ts`, test `rive-est-depart.test.ts`) : pour chacune des cinq arrivées, le
  moteur joue la partie pas à pas (comme les tests des fiches) jusqu'au dernier pas, que la page joue elle-même (un
  `aller`, ou l'issue du geste en cours : la sortie de la galerie, l'amarre larguée). PIÈGE : l'explorateur (`search`)
  avec un but lointain sur la tranche 3 a pris 12 Go et a été tué ; on ne s'en sert que pour finir le prologue.
- **Le monde de la halte** est sorti de `halte.ts` au deuxième usage : `src/halte-monde.ts` (terrain, eaux, arbres,
  Grande Lanterne, aiguille du baromètre, cibles de la longue-vue). La page du décor reste un banc d'essai.
- **La sacoche** à l'écran est commune au deuxième usage : `src/sacoche.ts` (tournée : noms ; rive est : adresses).
- **Le panneau du butoir** (« Fin de la ligne… », case des fiches) manquait au modèle : corrigé à la source
  (`atelier/objets/halte_butoir.py` : piquet, planche, étiquette et zone `panneau`). `bpy` s'installe ici en 2 min.
- **Le chemin de berge vers la passerelle** (amont) est ajouté à `halte.lieu.json` (`riviere.hutte`) et à
  `CHEMINS.passerelle` : il passe la voie après le pont (`voie_passage`) et descend vers la rivière, au nord-ouest.
- Propres à la page (à rendre communs s'ils reviennent) : les zones au sol des fichiers de lieu posées sur le relief
  (`surLeSol`) ; les étiquettes d'un objet changées en zones à toucher (les mots du baromètre) ; le ciel qui passe au
  soir (le banc : `attendre` jusqu'au soir) ; Margot qui arrive et repart en volant (`EnVol`).
- La caméra montre ce qui se touche : toute la clairière au carrefour, le poteau de près quand une lettre est en main,
  la station pendant son geste. Après une mauvaise réponse (bras, mot), le geste reste ouvert : on retouche.
- Limites : l'île du lac et son fanal (voie B, à la longue-vue) ne sont pas dans ce décor (un temps seulement) ; Mamie
  n'est pas montrée à la sortie des grottes, ni le bateau à la crique (lots JD, JE) ; les chemins qui quittent la page
  (pont, débarcadère, passerelle, crique, grottes) finissent la page ; intertitres des arrivées et fin PROPOSÉS.
### Le bateau des loutres, jouable (lot JE de la rive est, 21/12) : le ponton, la traversée, la crique

Page `bateau.html` (`src/bateau.ts`), robot `outils/jouer-bateau.cjs [dossier] [--conduit perle|ondine] [--taille 915x412] [--doigt] [--vite 3]`.
Les deux lieux du lot RP (`littoral-monde.ts`) tels quels ; le moteur : solution E de `pont.ts` (au-ponton,
choisir-qui-conduit, larguer-l-amarre) et l'arrivée de la crique du lot RM (vers-la-halte.plage).
- *Le déroulé* : le lendemain matin du prologue, marée basse, Plume arrive par le quai (le chemin de `ponton.lieu.json`
  à l'envers) ; on touche Perle, Ondine ou le panneau ; Ondine court au bord et trépigne, Perle « Pas avant la marée haute ! » ;
  le panneau lu de près ; l'horloge : la grande aiguille au doigt (`aiguilles.ts`), puis « ⏰ Voilà l'heure ! » ; le panneau se
  relit quand on veut (bouton « 📜 Le panneau »). Le MOTEUR juge l'heure ; trop tôt : Perle montre l'eau basse (vue de l'échelle),
  on reste au même geste. 4 heures : les aiguilles tournent avec le temps, la mer monte (7 s), le bateau se met à flot. Qui
  conduit : les boutons des fiches, ou toucher la loutre ; la conductrice prend la barre (`tenir`), Plume monte à l'avant, l'autre
  reste sur le ponton et salue. On touche le bateau (larguer) : il s'écarte et file vers le large (Ondine 7 s et penche, Perle
  10 s, doucement) ; fondu ; la crique : il accoste (la courbe du lot RP), Plume saute sur le débarcadère, puis prend le sentier.
  La page s'arrête au seuil de la halte (`a-la-halte` est la page du lot JR).
- **Nouveau au moteur, `issueForValue` (`src/adventure/noyau/gestes.ts`)** : un défi qui attend une VALEUR réglée par l'enfant
  (`attendu: { type: 'heure' }`) ; l'écran dit la valeur (`aiguilles.valeur(true)`), le moteur rend l'issue ou l'aide. Servira à
  l'horloge détraquée et à la gare (tests : `bateau.test.ts`).
- *Un seul bateau d'un lieu à l'autre* : le bateau du ponton (avec ceux qui sont à bord) passe dans le groupe de la crique et
  y copie la pose du bateau de la crique, que l'on ne montre pas (calque 1) : la courbe d'accostage reste celle du lot RP.
  Ceux qui sont à bord gardent leur place dans le repère du bateau (`monterABord`) ; la main sur la barre : `Tenir` réglé une
  fois, à la place `barreur` de la fiche du bateau (troisième usage, une loutre ou l'autre).
- *Lieux* : `scene/ponton.lieu.json` est maintenant le vrai ponton (lot RP). La tournée garde son ponton provisoire dans le
  décor du quai : `scene/tournee/ponton.lieu.json` (son glob exclut l'autre). À réunir quand la tournée montera le vrai ponton.
- *Aucune réplique nouvelle* : tout ce qui est dit vient des fiches ; la fin (« Perle a conduit Plume jusqu'à la crique ! ») est
  la fenêtre d'essai, pas le jeu.
- *Limites* : pas de navette retour à l'écran (le moteur l'a : `navette-retour`, à marée haute) ; l'autre loutre reste au port
  (Perle « a vu Ondine naviguer » depuis le ponton) ; le soir, la page n'est pas essayée (Perle dit « demain à 4 heures ») ; à
  l'horloge, la grande aiguille se cale à la demi-heure, rien ne dit « petite/grande » à l'enfant (l'aide de lecture de l'heure
  du moteur reste à faire) ; Plume se tient au bout du débarcadère.
- *Mesures* : page de 5,7 Mo (2,6 Mo gzip). Robot vert en 1280x720 (Perle, souris) et 915x412 au doigt (Ondine).

**La pancarte « Prochain départ » (Jérémie, 23/12 : « on ne dit rien […] en quoi bouger les aiguilles change le temps ? »).**
- *Leçon commune* : une horloge dit l'heure qu'il est. Si l'enfant règle un cadran, ce cadran doit être l'objet qu'on règle
  dans la vraie vie : une annonce, un réveil. Il ne fait jamais passer le temps ; le temps passe ensuite, et ça se voit.
- `ponton_pancarte` a les mêmes accroches que `ponton_horloge` : `Aiguilles` sert sans changement. `monterPonton({ pancarte: true })`
  la pose à la place de l'horloge ; le courrier garde l'horloge.
- La scène commence seule ; Perle dit le problème, puis quoi lire, puis quoi régler (pas des fiches, `BL1`, `BL2`). Relances :
  `src/bateau.textes.ts`. L'enfant touche le panneau, il ne s'ouvre plus tout seul.
- L'attente : Plume assise au bord des planches, `mettreSoleil` et `mettreHeure` avancent ensemble, la pancarte ne bouge pas.
- `Navigation.eclairer(vers)` (commun) : un bouton écrit survolé éclaire la chose dont il parle ; au doigt, l'une après l'autre.
- Pas de toucher pour un geste sans choix : l'autre loutre détache la corde (`Corde`, option `bord` : elle passe par-dessus
  les planches quand le bateau est plus bas) et le bateau part.
- La crique : le débarcadère va jusqu'au sable sec à marée haute (`LX`), `solPlage` connaît ses planches ; le robot échoue si
  Plume a les pieds sous l'eau.
- Le bouton qui valide un geste est grand, à côté de ce qu'on règle, et bat dès que l'enfant a changé quelque chose, juste ou
  non (Jérémie, 24/12 : « un peu discret le bouton »).

Lien d'essai d'une page seule : la poser dans `apercus/prologue/` (`bateau-essai.html`), jamais dans `apercus/`. C'est là que
sont les mascottes, les voix et le vestiaire ; ailleurs, la page s'arrête dès que l'enfant joue une autre mascotte que Plume
(le compagnon du jeu est lu dans sa sauvegarde). L'essayer avec `HEROS=pistache`. `lien.cjs` l'enlève à la réunion.

### Les grottes jouables (lot JD, 21/12) : la solution D, de la cloche à la sortie du haut

Page `grottes-jeu.html` (`src/grottes-jeu.ts`), branchée sur le moteur (`entree-des-grottes`, `la-galerie` de
`pont.ts`, RD1 de RM) ; décor du lot RG repris tel quel (`grottes-monde.ts`), matières non touchées. Robot :
`node outils/jouer-grottes.cjs [--voie D|trop|retour] [--version P1|P3|P5] [--pixel7]` (dist-grottes-jeu).
- **Ce qui est généralisé** : rien de nouveau ; deuxième usage de `maintenir.ts` (un appui tenu = un coup de cloche,
  réarmé après chaque coup ; le compte est rendu au moteur quand l'enfant s'arrête 2,2 s, en temps RÉEL car le geste
  se tient en temps réel même quand la page va plus vite, `#vite`) ; deuxième usage de `Penombre`/`Accompagne` (force
  baissée à 10 par la page : la caméra suit Plume de près).
- **Propre à la scène** : la caméra qui suit Plume par derrière dans la galerie ; la corde qui se déroule d'après la
  position de Mamie (point de la corde le plus proche, sans revenir en arrière) ; le compte des coups → issue
  (`trois` / `trop` / `trop-peu`) d'après `attendu.valeur` du défi (le noyau n'a pas de juge « nombre » : à rendre
  commun si un 2e défi « nombre » arrive) ; Mamie dit sa phrase du carrefour tirée des guillemets du pas `temps`.
- **Corrigé à la source** : la zone « redescendre vers la rivière » de `scene/grottes-entree.lieu.json` flottait à
  55 cm au-dessus de la pente et sortait de l'écran : posée sur le chemin, plus près.
- **Pièges** : un personnage du tableau est rangé sous le nom de son dossier (`berenice`, sinon son image ne se trouve
  pas) ; le moteur l'appelle `mamie-berenice` : la page fait la correspondance. Plume devant la pierre gravée cachait
  l'inscription lue de près : elle se tient à côté.
- **PROPOSÉ, à relire en jeu** : Mamie à la mauvaise plaque (« Hum… par là, ça descend. Moi, je veux sortir ! Relis
  bien. », version longue : « …vers l'eau. Moi, je veux voir des arbres ! ») et son au revoir à la sortie (« Voilà le
  jour ! Moi, je retourne dans mon noir. À bientôt, Plume ! ») : dans la page (`PROPOSE`), pas encore dans les fiches.
- **Limites** : la page part de l'entrée (une partie menée sans rien montrer jusqu'à la rive ouest) ; elle s'arrête à
  la lisière (le sentier vers la halte est au lot JR) ; à brancher plus tard au carrefour de la page du pont ; pas de
  son de cloche (rien que le balancement) ; geste « tâter la paroi » absent (Mamie marche contre la paroi).
### Le radeau des écureuils, jouable (lot JC de la rive est, 21/12)

- Pas de page à part : la berge aux saules est DANS le monde de la rivière, donc dans la page du pont (`src/pont.ts`, section « C : le radeau des écureuils ») ; le décor `scene/berge.decor.json` y est ajouté et posé sur le terrain, Noisette et Moka sont des gens de la page. La page passe en tranche 3 (le chemin jusqu'au lendemain du prologue se cherche encore en tranche 2 : plus rapide).
- Carrefour : le sentier de la berge (zone `chemin-berge`, x -6,9 z 4,2) se touche tant que le radeau n'est pas fait. Puis : plan lu de près (défi plan-du-radeau), quatre troncs portés du tas au chantier (geste commun porter-poser : les troncs sont ajoutés aux objets du tableau ; l'ordre de la liste du radeau suit l'ordre des poses), attache (corde ou lianes, deux touchers), poussée (maintenir), traversée (le radeau dérive), débarcadère, puis le moteur arrive à la halte. Fin de page « Le radeau des écureuils a traversé ! ».
- `#corde` / `#sans-corde` dans l'adresse : forcer la corde du Capitaine ou les lianes (sinon la partie décide ; la partie-type du robot n'a pas la corde).
- Masque : les saules de la berge sont cachables (la vue du carrefour passe sous leurs branches).
- Robots : `jouer-pont.cjs --voie C` (corde), `--voie CL` (lianes), aussi `--pixel7` (au doigt). Le maintien attend l'avance (le rendu logiciel est lent : temps fixe = échec). A, B, G inchangés et verts.
- Berge d'essai : barre d'outils repliable sous 500 px de haut (au doigt sur téléphone couché, elle cachait les lianes : c'était l'échec du robot `jouer-berge --doigt`).
- **Revu le 23/12 (Jérémie : « c'est à l'enfant de lire pour connaître l'ordre »)** : lire l'ORDRE du plan est le défi. Troncs, corde (ou lianes) et radeau se touchent tous dès le début, dans une seule image, éclairés une fois tous ensemble (`Navigation.toutEclairer`) ; aucune réplique, aucune caméra ne montre la suite ; trop tôt, un écureuil renvoie au plan. Attacher : deux touchers (la corde, puis les troncs), Plume noue toute seule (`Nouer.faire`) ; le nœud au doigt était incompréhensible.
- **Relire un papier en le TOUCHANT** (commun à la page du pont : notice, liste, plans) : `relirePapier` ; au radeau, même pendant que Plume porte (le jeu se fige, `gel`, puis reprend).
- *Leçons* : (1) un défi de lecture se vérifie en se demandant ce qu'on saurait faire SANS lire : une caméra, un objet qui apparaît ou une consigne suffisent à donner la réponse (les attaches vides flottaient au-dessus du chantier dès le début) ; (2) le geste, lui, s'explique, mais seulement une fois la bonne chose choisie ; (3) deux répliques libres ne se mettent pas dans la même promesse : la seconde s'attendrait elle-même.
- **Le NOMBRE aussi est à lire (Jérémie, 23/12 : « un certain nombre de troncs à mettre, inférieur au stock »)** : « Mets quatre troncs », six au tas, cinq places au chantier (trois sur cinq d'abord ; quatre sur six demandé par Jérémie le 24/12). Rien ne dit que le compte est bon : l'enfant passe à la corde quand il pense avoir fini, et le moteur n'accepte que quatre. Faux : on renvoie au plan sans dire trop ou pas assez. Un tronc se rend (`reprendre-un-tronc`) : toucher le radeau demande « Enlever un tronc » ou « Pousser le radeau ». *Leçon* : si le nombre de places égale la réponse, les places la donnent ; en laisser une de trop. L'attache se resserre sur les troncs présents (`Radeau.nombre`).
- **« Le clic semble décalé sur les troncs » (Jérémie, 24/12)** : les boîtes de toucher, agrandies pour le doigt, se chevauchent dans un tas ;
  la plus petite gagnait, et 40 % des points visés éclairaient un autre tronc. *Leçon*, dans `navigation.ts` : parmi des choses de même taille
  qui se chevauchent, c'est la vraie forme sous le pointeur qui gagne, et à la souris une grande chose n'a presque pas de marge (le doigt garde
  la sienne). Contrôle en une minute : `node outils/viser-troncs.cjs` (doit dire « faux » vide).
- Répliques JC1-JC12 et le rappel du plan PROPOSÉS dans la page (`PAROLES_RADEAU`), à relire par Jérémie, puis voix à fabriquer. Un geste au doigt qui dure se teste en attendant l'état, pas une durée.
### Le moteur de la nuit de tempête (lot TM, 21/12) : ce que la page jouable (lot TJ) y trouve

Fiches : `src/adventure/histoire/tempete.ts` (règle, faits, vues, éléments, moments, défi). Tests : `tempete.test.ts`.
- **Déroulé** : `retour-a-la-poste` (auto, le soir de `tempete.annoncee`, d'où qu'on soit : cinématique selon la
  traversée, `aller: village.poste`, `tempete.commencee`) → `le-quartier-general` (auto ; N1 Barnabé, N2 consigne) →
  `placer.<aide>` (ancre `plan-de-l-ile`, geste glisser ; issue = case du poste, ou `reprendre`) et `partir-en-veille`
  (ancre `porte-de-la-poste` ; Margot annonce la vue `tempete.pire` ; choix `port`, `boulangerie`, `riviere` →
  `aller` au lieu) → `veille.<poste>` (ancres `bitte-d-amarrage` au ponton, `volets` à la boulangerie,
  `grosse-branche` à la hutte ; issue `fait` ; retour à la poste) ×3 → `fin-de-la-nuit` (auto, dort) →
  `le-matin-d-apres` (auto, aussi si l'on a dormi plus tôt) : bilans `tempete.bilan.<poste>` figés, une suite apprise
  par poste (`SUITES`), `tempete.passee`, `horloge.arretee`. Puis les scènes « parce que » `matin.<poste>.<issue>` dans
  chaque lieu (rivière : selon la voie). La page masque « dormir » et les sorties pendant la nuit : le moteur, lui,
  tient bon si l'enfant dort ou part (le matin fige la nuit telle qu'elle est).
- **Règle** (Jérémie, 21/12 22 h 33) : on ne peut pas tout sauver. `MAINS` (14 places) > 10 aides + 3 veilles. Un poste
  est protégé s'il a quelqu'un qui sait faire (`BESOINS`) et assez de monde (Plume compte pour une là où elle est
  venue) ; deux fâchés (`FACHES`) ensemble sans Plume le font casser. Qui vient : `AIDES[x].vient` (Augustin en voie B
  si Lola est posée ; Firmin en voie A si Copeau et Brindille le sont). Tout tient dans ces tableaux.
- **Réconciliations (Q4)** : dispute ouverte (C, D, E) et Augustin + Firmin à la rivière avec Plume →
  `voisins-apres-la-tempete` (auto, rive ouest) ; avec le vieux plan → `proposer-la-passe` ; sans → `les-deux-mots`
  (défi `les-deux-mots`, trois dessins, ancre `tas-de-poutres`) → poutres partagées, `riviere.sans-chenal`. Voie A,
  rivière abîmée → `germe-de-la-hutte-perchee` (Brindille, nouveau personnage du moteur) ; voie B, Lola et Augustin à
  la rivière → `germe-du-moulin-a-vent` ; la passe → `ils-chantent`.
- **À écrire** : petits mots d'appel et mots des aides, nouvelles de Margot, étapes du nœud d'Ondine, gazette du matin.
  Répliques N1-N4, NR1-NR10, scènes du matin, étiquettes du plan : PROPOSÉES, à relire en jeu.
- **Attention page du pont** : si elle ramène Plume au village le soir après la halte (`auVillage`), le moteur joue
  désormais la nuit (tout abîmé faute de portraits) ; la page doit le montrer ou l'éviter (lot TJ).
- **Limites connues** : la navette du bateau marche encore si le bateau a dérivé à la crique (le renflouer = chapitre
  suivant) ; Hector vient toujours (incohérence 7) ; les écureuils aussi (Q1 les envoie aux postes lointains).

### Le tableau d'enquête de la poste (lot MQ du chapitre « Là-haut », 22/12)

Page `enquete.html` (`src/enquete.ts`), sans moteur : la poste du tri (Barnabé assis), le grand plan du quartier général
au matin (sans les portraits) et une couche `scene/enquete.decor.json` posée par-dessus. Robot :
`node outils/jouer-enquete.cjs [dossier] [--pixel7]` (lire la lettre par terre et l'épingler, déplacer un papier, case
pleine qui refuse, reposer sur la tablette, lâcher ailleurs, rien qui brille au repos, aucune erreur) : vert à 1280x720 et Pixel 7.

- **Le tableau** (`qg_enquete`, `_enquete.py`) : au mur de gauche, à côté du grand plan, vers l'avant de la pièce. Trois
  cases séparées par des fils de laine, un carton de titre par case (étiquettes `enquete.qui|comment|pourquoi`, textes
  proposés dans `scene/enquete.textes.json`), trois places par case (accroches `<case>.1-3`), une zone par case
  (`case.<case>` : le papier va à la première place libre, l'enfant n'a pas à viser) ; dessous, une tablette (zone
  `tablette`, accroches `tablette.1-4`) où les papiers pas encore épinglés s'appuient au liège.
- **Commun, les papiers couchés** (`_enquete.papier`) : une feuille, une étiquette vierge `texte`, un dessin peint (la
  note de musique du poème, le brin de laine du mot de Gisèle) ; fabriqués couchés comme la lettre violette, le même objet
  va par terre, sur la tablette ou au tableau. Types : `qg_poeme_bleu`, `qg_mot_attache`, `qg_carte_indice` (une pour
  toutes les cartes) ; la 2e lettre violette réutilise `lettre_violette`.
- **Appui d'un papier sur une tablette** : l'accroche est le point d'appui du bas, la page monte chaque papier de sa
  demi-hauteur le long de « haut » (un seul point pour des papiers de tailles différentes).
- **Le geste** (propre à la page, en attendant le moteur MM) : toucher un papier le lit de près ; « J'ai lu » : on le
  tient (il se décolle et se balance) ; toucher une case l'épingle en arc. Un papier tenu touché sur un papier épinglé =
  sa case (les papiers couvrent leur case). Rien ne décide la bonne case : c'est le moteur.
- **Le vieux meuble** (`qg_vieux_meuble`) : vieille commode sombre, un pied de travers, sans terre fraîche. Il est dans
  `poste.decor.json` depuis le lot ED1.
- **Piège** : le mur de gauche s'arrête à z = 3 (`AVANT`) ; une vue qui regarde ce mur depuis l'intérieur voit au-delà
  (le vide crème). Regarder depuis l'avant-droite, vers le fond (vues `enquete`, `meuble`) ; sur Pixel 7 couché, un mince
  bord reste visible à gauche de la vue `enquete`.
- Poids : page 3,8 Mo (pas de portraits ni de Margot). Limites : Plume ne fait pas de geste vers le tableau ; textes des
  papiers « à écrire » ; titres des cases proposés.

### La poste de l'enquête (lot ED1 du chapitre « Qui écrit en violet ? », 24/12)

Banc `poste-enquete.html` (`PAGE=poste-enquete npx vite build`, `src/poste-enquete-banc.ts`), sans moteur ; robot
`node outils/jouer-poste-enquete.cjs [dossier] [--pixel7]` : vert à 1280x720 et Pixel 7. Les pages jouables (JE1, JE3, JE4) se
servent de **`src/poste-enquete.ts`** (`PosteEnquete`) par-dessus poste.decor.json + le tableau d'enquête :
`pousser(0 à 3)`, `planche('fermee' | 'soulevee' | 'ouverte')`, `montrer({ empreinte, lettre })`, `guet(oui)`, `lampe(oui)`,
`cacher(mascotte, 'sac' | 'comptoir' | 'porte')`, `placer(mascotte, place)`, `ecarter(suspect, oui)`, `visage(suspect, image, nom)`,
`toucher(rayon)` (rend un nom, ne décide rien), `ou(nom)`. `vite` = déjà là, pour une reprise. Places et décor :
`scene/poste-enquete.decor.json` ; noms des suspects (PROPOSÉS) : `scene/poste-enquete.textes.json`.

- **Le vieux meuble et la planche** (`qg_vieux_meuble`, `poste_planche`) sont maintenant dans `poste.decor.json` : ils y sont depuis
  le premier jour, dans toutes les pages de la poste. Le trou est percé dans le plancher (`poste.py`, `TRAPPE`), sur les joints des
  planches ; dessous, `qg_trou` (puits, marches, départ du tunnel : la suite est le lot ED2). La planche ne s'ouvre que meuble poussé.
- **Le panneau des suspects** (`qg_suspects`) : quatre portraits et leurs deux places d'indices (`indice.<id>.1|2`), la rangée des
  écartés (`ecarte.1-4`), deux feuilles côte à côte (étiquettes `comparer.gauche|droite`, 24 × 20 cm, pour `src/comparer.ts`), la loupe.
  Le joueur de flûte a une flûte pour portrait (`outils/portrait-flute.cjs`) tant qu'on ne connaît pas Pépin (portrait fait aussi).
- **Corrigé à la source** : le plancher de la poste était à la même hauteur que le sol commun (`rendu.ts`, -1 mm) ; les deux se
  battaient et les joints des planches s'effaçaient par plaques. Il est à 0. Les murs de côté vont jusqu'à z = 4,3 (3,0 avant : on
  voyait le vide au bout du mur de gauche).
- *Leçon, se cacher* : un sac plein suffit, le corps le traverse sans se voir (un comptoir, non : voir « Derrière, pas dedans ») ; on règle la hauteur des YEUX
  (`yeux` dans la place), pas celle des pieds, pour que ça marche avec toutes les mascottes ; les bras, qui dépasseraient,
  sont repliés à rien tant qu'on y est (`placer` les rend). À essayer avec chaque mascotte au lot jouable JE3.
- *Leçon, trou dans un sol* : cacher le sol commun (`CircleGeometry`), sinon il bouche le trou.
- *Propre à la scène* : la terre qui se découvre avec le meuble, la lune et la lampe de la nuit de guet.
- Limites : personne ne pousse vraiment (gestes au lot ED3) ; pas de bruit de meuble ; Barnabé dort sans pose à lui. Page 4,8 Mo.

### Le port dans la nuit de tempête (lot TQ de la nuit de tempête, 21/12)

Sur la page du ponton (`ponton.html`, lot RP), sans changer le lieu : `src/port-nuit.ts` (propre au port cette nuit-là),
le temps qu'il fait par la météo commune (`src/meteo.ts`, lot TA : `#nuit` ouvre à 16 h dans la tempête), robot
`outils/jouer-port.cjs [dossier] [--taille 915x412] [--doigt]`.
- **La vieille remise** (`port_remise`, sur le quai derrière les maisons) : murs de planches délavées, dedans sombre ; à part,
  accrochés à elle : sa porte (`port_remise_porte`, ouverte / qui claque aux rafales / fermée), sa barre (`port_remise_barre`,
  posée sur deux crochets, zone `crochets`), son toit de tôle (`port_remise_toit` : en place / qui s'envole en tournoyant /
  tombé de travers sur les pavés au matin), et dedans la lentille du vieux phare (`port_lentille`) sous sa bâche
  (`port_bache` : dessus / soulevée par le capitaine / arrachée avec le toit). Zones `porte` et `crochets` pour le jouable.
- **Le bateau des loutres** : amarré, il tangue et tire sur sa corde à chaque rafale ; mal amarré, il s'écarte et revient ;
  la corde lâche, il dérive vers le large et disparaît. Au matin, dans la crique, état `echoue` (`littoral-monde.ts`) : couché
  sur le flanc en haut de la plage, au-dessus de la pleine mer.
- *Généralisé* : **le geste « tourner une corde », `src/corde.ts`** (deuxième usage d'une attache par la corde, après le
  radeau des écureuils) : `Corde` (le jeu dessine la corde : lovée sur le sol, enroulée autour d'un POTEAU tour après tour,
  croisée par-dessus, serrée ; ou lâchée, qui traîne dans l'eau derrière le bateau) et `Nouer` (les étapes
  `tour` / `croiser` / `tirer`, celles qu'Ondine dessine). **Revu le 23/12, comme au radeau** : tourner, croiser et tirer au
  doigt était incompréhensible (Jérémie, au radeau : « moi-même j'étais bloqué »). Deux touchers : la corde, que Plume prend,
  puis la bitte ; Plume fait les étapes seule, et la phrase d'Ondine qui se fait passe en couleur (`legende(…, phrase)`) :
  l'enfant relit en regardant. Corde et bitte s'éclairent ensemble ; une aide écrite (`aideDuGeste`) vient s'il attend ou
  commence par la bitte. *Leçon* : cadrer celui qui agit, pas seulement l'objet (la vue `bitte` coupait Plume et la corde prise). Nouveau genre de prise de l'atelier : **`poteau`** (centre, axe, rayon, bas, haut ;
  `port_bitte`). Pour le radeau (lot JC) : déclarer un poteau sur le tronc (axe couché) et donner à `Corde` le bout qui bouge.
  `MondeLittoral` dit ses `eaux` et prend `agite` (le vent sur le décor) pour la météo commune.
- *Propre au lieu* : la remise, le toit qui s'envole, les états du bateau, où tombe le toit.
- *Pièges* : le pignon d'un toit à deux pans est sur les côtés que le faîtage traverse (ici x), pas devant ; un toit tombé
  sur l'estran disparaît à marée haute (posé sur les pavés) ; sur un téléphone couché, la barre d'essai cachait la bitte : elle
  se replie (bouton « Outils », repliée d'office sous 500 px de haut).
- *Mesures* : page du ponton 3,10 → 3,28 Mo (gzip 1,37 → 1,45) avec la météo ; sept objets `port_*` ≈ 115 ko, 3 300 triangles.
  Robots OK : `jouer-port` 1280x720 souris et 915x412 au doigt ; `jouer-ponton` inchangé, OK.
- *Ce qui a coûté* : le chemin de la corde (hélice autour du fût, puis la clé, puis le bout libre) ; le sens du tour à l'écran
  dépend de la caméra (le robot essaie les deux sens).
- *Pour le lot TJ* : `PortNuit` (`regler({ porte, toit, bache, bateau })`, `avant(t)` / `apres(t)` autour de l'image du monde,
  `vent`), `ETAPES_NOEUD`, `nouer.saisir(toile, camera, orbite)`, `nouer.fini`. Plume n'a pas encore sa lanterne sur cette page
  (`src/lanterne.ts` du lot TA, à poser au jouable). Ondine et Perle : places du lot RP.

### La boulangerie la nuit de la tempête (lot TB de la nuit de tempête, 21/12, décor sans moteur)

Page `boulangerie-nuit.html` (`PAGE=boulangerie-nuit npx vite build`, 2,7 Mo). Scène `scene/boulangerie-nuit.json`, décor
`scene/boulangerie-nuit.decor.json`, page `src/boulangerie-nuit.ts`, objets `atelier/objets/_boulangerie_nuit.py`.

- **Même maison, variante de nuit** : `boulangerie.py` devient `maison(id, nom, nuit=False)` ; `boulangerie_nuit.py` l'appelle
  avec `nuit=True` (rien ne change pour la boulangerie de jour : fiche identique). La nuit, les volets ne sont plus peints
  mais **accrochés à leurs gonds** (`o.accroche('volet.e0g' …)`, objets `boulangerie_volet` / `_volet_bas`), store roulé,
  vitrine fermée de panneaux et d'une barre, tarte rentrée, **potence à poulie** au-dessus de la fenêtre droite de l'étage
  (accroche `poulie`), descente de gouttière (accroche `gouttiere`, l'eau tombe dans le caniveau).
- **Un battant de volet** : gond à l'origine, il tourne autour de y ; « g » s'ouvre vers la gauche, « d » vers la droite (de
  base π). θ = 0 fermé, π contre le mur. Le gond est 3 cm devant le mur pour que le battant ouvert ne rentre pas dedans.
  États : `ouvert`, `ferme` (crocheté, il frémit), `claque` (rafales irrégulières : rabattu d'un coup, il rebondit),
  `pend` (un seul gond, de travers), `tombe` (à plat sur le trottoir). Zone `volet` sur chaque battant (pour « maintenir »).
- **Les états viennent du fichier de décor** (`"etats"` : volets par battant avec `*` par défaut, `sacs` restant sur la
  charrette, `mouilles`, `matin`, `vent`, `voir` = ce qui n'apparaît que dans cet état). Premier décor qui les écrit ainsi :
  à reprendre si un autre lieu de la tempête (port, barrage) en a besoin (généraliser à la deuxième fois).
- **Sacs** : `boulangerie_sac` couché, prises `porter.*` comme la planche (porter-poser du lot PE), accroche `crochet` pour
  la poulie, zone `sac` ; `boulangerie_sac_mouille` même forme, toile détrempée. **Charrette** : six emplacements
  `place.0-5`, bâche accrochée (`bache`) qui se soulève au vent. **Palette** sous la poulie : emplacement `place.0`.
- « Monter un sac » (page) : le sac va de la charrette à la palette (à la place du porter-poser de Plume, lot TJ), le
  crochet descend, le sac monte, Rosalie le tire dedans. Corde et crochet sont faits par la page, pas par l'atelier.
- **Nuit** : lumières de `rendu` baissées et bleues, fenêtres allumées (plans chauds derrière les volets), réverbère et
  fenêtre de la poulie en lumières ponctuelles. Matin : ciel gris clair, pas de lueurs, eau plus lente ; débris (tuiles,
  branche), farine détrempée (`boulangerie_flaque`) si les sacs sont restés dehors.
- *Pas ici, à brancher* : la pluie, le vent dans les arbres, les éclairs et la lanterne de Plume (météo commune, lot TA) ;
  le geste « maintenir » (`maintenir.ts`, branche du radeau) et porter-poser avec Plume (lot TJ) ; Rosalie à sa fenêtre.
- *Limites* : la rue finit en plaine plate à droite (déjà au jour : les vues l'évitent) ; montagne au fond peu visible la nuit ;
  la bâche couvre mal les sacs au calme.

### Le barrage et la hutte dans la nuit de tempête (lot TH, 21/12)

Banc de décor `tempete-barrage.html` (`src/tempete-barrage.ts`), au lieu de la hutte (`monterHutte`, 4e usage), sans moteur.
Robot : `node outils/jouer-tempete-barrage.cjs [dossier] [--taille 915x412]` (pour chaque voie : la nuit, la branche dégagée,
les trois pierres calées en touchant les creux ; le matin, tient et cède ; OK en 1280x720 et 915x412).
- **Commun, la crue (`barrage.ts`, `inonder(k)`)** : toute l'eau monte (jusqu'à `CRUE` = 50 cm, jamais au-dessus des berges),
  brunit (teinte du matériau, l'écume reste blanche), coule plus vite ; même un barrage fermé ou à passe déborde (la lame passe
  par-dessus, au-dessus de l'eau d'aval montée). L'état du barrage ne change pas : la crue se repose sur le dernier
  `montrer` ou `chantier`. Le matin : `inonder(0.15)`.
- **Météo et lanterne** : celles du lot TA (`meteo.regler('tempete' | 'matin')`, `plierDecor`, `agiter(barrage.eaux)` ;
  `Lanterne` tenue par Plume). Une première version faite ici en attendant TA a été retirée (une seule météo).
- **Objets `tempete_*`** (repère et mesures : `_tempete.py`) : `tempete_branche` (2,6 m, prises `tirer.a` / `tirer.b` comme les
  poutres du pont, accroches aux bouts ; flotte à moitié), `tempete_debris` (les branches que la crue emporte), `tempete_calage`
  (la berge rongée au bout ouest du barrage : trois creux pareils, places `pierre.1-3` ; pierres = `barrage_pierre`, 2e usage),
  `tempete_eboulis` (le flanc éboulé de la hutte, même repère et échelle qu'elle), `tempete_epaves` (fagots du barrage cédé
  échoués en aval, pieux cassés), `tempete_laisse` (laisse de crue le long de la berge, boue déposée, flaques).
- **Voies** : A (barrage crevé, la branche coincée contre la hutte ; matin : hutte sauvée ou éboulée), B (le grand barrage du
  chantier, `chantier(les quatre)` ; cédé : la poutre seule), passe (`avec-passe` ; cédé : `cran-1`), C/D/E (`bas-avec-passe` ;
  cédé : `ouvert`). Les épaves vont avec tout barrage cédé.
- *Propre au banc* : la pierre qui vole du tas au creux (le geste porter du lot PE se branche au lot TJ : `barrage_pierre` n'a
  que des prises deux-mains, pas `porter`) ; les castors qui tirent la branche nagent devant ses bouts (comme Brindille qui
  pousse au lot T2 : pas de prise dans l'eau, rien de contrôlé) ; leurs places du matin.
- *Ce qui a coûté* : le lac du grand barrage en crue montait au-dessus des berges (plafond au ras) ; caméras bouchées par un saule
  ou par Plume (repris les vues du lot PD) ; une capture prise sans rendu après le changement de vue (le robot avance d'une image).
- *Limites* : la nuit, le lac loin reste sombre ; la laisse de crue se voit peu en plan large ; poids 8 Mo (3,7 gzip).

### La nuit de tempête jouée (lot TJ, 21/12) : un moteur, plusieurs lieux, chacun dans sa page

Page `nuit.html` (`src/nuit.ts`) ; robot `node outils/jouer-nuit.cjs [dossier] --voie A|B|passe|aucune --plan mieux|abime
[--veilles port,boulangerie,riviere] [--taille 915x412] [--doigt] [--captures dossier]` (il sert le dossier lui-même).
- **Généralisé, la scène pilotée (`src/pilote.ts`)** : une page de lieu déjà faite (qg, ponton, boulangerie-nuit,
  tempete-barrage) devient un lieu de la partie sans changer de page : `#partie&pilote` enlève sa barre, elle appelle
  `piloter({ regler, temps, geste, parle, etat, ecran })`. La page du moteur la charge dans un cadre et l'appelle
  **directement** (même origine : `cadre.contentWindow.scene`, les promesses passent telles quelles ; pas de messages à
  traduire). Le lieu ne décide rien : `regler(e)` montre l'état du moteur (nuit ou matin, bilans, voie, portraits) ;
  `temps(montre)` met en scène un pas « temps » (d'après le début du texte, comme pont.ts) ; `geste(sur)` fait jouer
  l'enfant et rend l'issue. Aides : `legende` (la consigne posée en haut pendant un geste), `quand`, `surObjets` (le doigt
  est-il sur ces objets : pour `maintenir`), `aLEcran` (pour le robot). Une page qui n'a pas `#pilote` ne change pas.
- **La page du moteur** tient la partie, la voix, les bulles, le récit (les pas « temps » des fiches, en petit, sans voix)
  et les choix (boutons = étiquettes des fiches). Elle choisit la page d'après `etat.lieu` (table `PAGES` ; `port.quai` et
  `port.ponton` sont la même page). Les pages chargées restent, endormies (`display: none` : elles ne dessinent plus) :
  revenir à la poste est immédiat. Le premier toucher de l'enfant est sur cette page : la voix y est permise pour toute la nuit.
- **`src/nuit-partie.ts`** : la partie au soir de la tempête selon la voie (`partieDeNuit`, même recette que les tests du
  moteur ; B et la passe posées à la main comme eux ; toute l'histoire, pas `upToTranche(2)` : les grottes sont en
  tranche 3), et `cheminVers(lieu)` (les sorties du moteur, en largeur). À reprendre par toute page qui commence après.
- **Les lieux** : la poste (le moteur dit qui vient : Augustin apparaît quand Lola est posée en voie B, Firmin quand les
  castors le sont en voie A ; poser un portrait passe par le moteur, refusé il reste où il était ; Brindille porte le
  portrait des deux castors, Moka suit Noisette ; deux petits ronds 🗺️ 🚪 pour regarder le plan ou la porte, et toucher
  la porte pour partir) ; le ponton (le nœud d'Ondine, ses étapes en légende ; au matin, le bateau au ponton ou parti, la
  remise fermée ou le toit tombé et la lentille découverte) ; la boulangerie (tenir les volets de la cuisine, `maintenir`) ;
  le barrage (garder le doigt sur Plume ou sa lanterne pendant que Firmin et Copeau tirent la branche ; lâcher les arrête).
- **Choix faits sans Jérémie (à relire)** : la nouvelle de Margot (à écrire : un petit texte à lire) est dite d'après le
  récit des fiches (« À la rivière, l'eau monte ! ») ; les légendes « Tiens les volets contre le vent ! » et « Lève la
  lanterne bien haut ! » ; le récit des fiches écrit en petit en haut de l'image.
- **On ne peut pas tout sauver** : 10 aides + 3 veilles = 13 mains < 14. Le robot `--plan mieux` protège cinq postes sur six
  (l'observatoire seul avec le capitaine) ; `--plan abime` ne pose personne : tout est abîmé, chaque suite « abîmée » apprise.
- *Pièges* : au retour à la poste, le moteur ne propose encore aucun portrait (le quartier général n'est pas joué) : la page
  règle la poste à nouveau quand l'enfant a la main ; un choix ou un geste peut changer de lieu sans pas « temps » après :
  montrer le lieu au début de chaque déroulé ; dans ce conteneur, une page de nuit dessine une image par seconde : le robot
  tient appuyé jusqu'à ce que l'avance soit pleine, pas un temps fixe.
- *Limites* : la réconciliation du matin à la rive ouest (C, D, E : les deux mots, la passe) est au sous-lot TJ-R (pont.html) ;
  la boulangerie n'a pas encore la pluie de la météo commune ; les aides posés ne se voient pas dans les lieux (Ondine au
  port, Rosalie à sa fenêtre…) ; la lanterne ne se lève pas (le geste est tenu, pas montré) ; l'alpage et l'observatoire ne
  sont que des nouvelles de Margot ; les mots des aides et les appels restent « à écrire ».
- *Robots (21/12)* : verts pour les voies A (le mieux possible : 5 sur 6 ; tout abîmé, germe de la hutte perchée), B,
  passe, aucune, et voie B tout abîmé au doigt en 915x412. Le robot lit `nuit.etat().vues` (pages montrées, nuit ou matin)
  plutôt que d'échantillonner la page courante : une page vue moins d'une capture lui échappait.
- *Bilan* : généralisé : la scène pilotée (`pilote.ts`), le tapotement qui exige un appui sur la toile (un clic sur un bouton
  posé par-dessus ne compte plus), la page endormie (`data-dort`). Propre à la nuit : `nuit-partie.ts`, `nuit.ts`. Ce qui a
  coûté : la lenteur des pages ici (robots de 5 à 10 min) et les gestes « maintenir » sur des objets qui bougent.
### Le matin après la tempête : Augustin et Firmin se réconcilient (lot TJ-R, 21/12)

Page `pont.html` (`src/pont.ts`), d'après le moteur TM (`src/adventure/histoire/tempete.ts`, moments
`voisins-apres-la-tempete`, `les-deux-mots`). Entrée **`pont.html#apres-tempete`** (sans le vieux plan) ou
**`#apres-tempete=plan`** (avec) : la page fabrique elle-même la partie par le moteur (`src/apres-tempete.ts`, comme
`tempete.test.ts`) : découverte du pont, (grenier recollé si `plan`), grottes avec Mamie jusqu'à la rive est (la dispute
reste ouverte), baromètre le soir, Augustin, Firmin et les castors posés à la rivière, veille de Plume à la rivière, on
dort. Les grottes sont de la tranche 3 : l'état est fabriqué avec l'histoire entière, la page continue avec sa tranche 2.
- Arrivée par le chemin de Mirabou ; le moteur joue `voisins-apres-la-tempete` (NR1-NR4 ; Augustin sur la berge et
  Firmin dans l'eau, au bout de leurs poutres) ; puis la rive en carrefour libre, comme d'habitude.
- **Avec le plan** : le tas de poutres propose la passe (`proposerLaPasse`, inchangée).
- **Sans le plan** : le tas de poutres (ou le papier) propose les deux mots : un papier planté près du tas (meuble
  `deux-mots`, `poteau_notice`), lu de près en attachée (versions P1/P3/P5 de la fiche) ; trois dessins de barrage sur
  des panneaux de bois (dessinés à la main dans un canvas, même style, aucun mot : `grand-barrage`, `pas-de-barrage`,
  `barrage-bas-avec-passe`) ; le moteur juge ; mauvais dessin : Augustin ou Firmin dit pourquoi ; bon : NR5, NR6, chez
  Firmin le barrage bas avec sa passe, puis le pont des piétons construit ensemble.
- Généralisé (deuxième usage) : `pietonsEnsemble()` (le pont des piétons construit dans le noir) et
  `traverserLesPietons()`, communs à la passe et aux deux mots.
- Corrigé : `auVillage` dormait par-dessus la tempête (après la halte, le soir, le moteur annonce la tempête et ramène
  Plume à la poste) ; la page finit désormais ce soir-là (« Une tempête arrive ! »), la nuit se joue dans sa page.
- Robots : `jouer-pont.cjs --voie TS` (sans plan : deux mauvais dessins puis le bon) et `--voie TP` (avec plan : un trou
  puis la passe) ; essai sans navigateur : `npx tsx outils/essai-apres-tempete.ts`. Le robot attend jusqu'à 5 min le
  chargement de la page (22,5 Mo, lent dans le conteneur).
- Répliques NR1-NR6 et mots des aides des dessins : PROPOSÉS (TM), à relire en jeu. Dessins : à valider par Jérémie.

### Les arbres : quatre styles à l'essai (22/12, ESSAI, rien n'est repeint)

Jérémie (22/12 0 h 52) : « propose une amélioration graphique pour les arbres ou plusieurs choix ». `src/arbres.ts` fabrique
les arbres **dans la page** (zéro modèle, zéro image) : quatre essences (feuillu, sapin, saule, bouleau) × quatre styles
(`grappes` : feuillage en grappes au bout de branches visibles ; `noueux` : troncs tordus à racines, branches qui
fourchent, plateaux de feuillage, sapins en étoiles qui retombent ; `pinceau` : grosses masses douces, fort dégradé,
chaque arbre sa teinte ; `facettes` : formes taillées, sapins à étages dentelés). Communs à tous : couleurs de la palette
(`ton`), **fausse ombre peinte aux sommets** (dessous et cœur plus sombres, dessus et bord plus clairs : le volume sans
texture), **vent dans le dessin** (`ventArbres(t, force)` : balancement qui croît avec la hauteur, rafales qui passent
d'ouest en est, frisson des feuilles ; force 3 = tempête), 4 variantes par essence en InstancedMesh, `foret(style,
[essence, x, z, échelle][], hauteur)`. Page d'essai : `arbres.html` (décor du pont, `monterRiviere` expose maintenant
`arbres` : le groupe des copies et leurs places). Poids par arbre (triangles) : aujourd'hui sapin 136, feuillu 2432,
bouleau 896, saule 2968 ; A 114/825/979/1225 ; B 524/1023/1014/1100 ; C 552/595/939/1748 ; D 150/455/659/832. Les
feuillus sont plus légers qu'aujourd'hui, les sapins de B et C plus lourds (×4 : la scène du pont passe de 210 000 à
~295 000 triangles). *À décider par Jérémie* ; ensuite seulement, remplacer arbre_sapin / village_arbre / hutte_saule /
hutte_bouleau dans les lieux (un commit par lieu), et décider si le lointain (`bosquet`) suit.
### Réunion de la rive est et de la nuit de tempête dans le lien ★ (lot TR, 22/12)
- Réunis sur s0jsw5 99bcc5f : JR (rive est), JE (bateau), JD (grottes), JC (radeau), la charte des matières (7cyfpv, version 3 des grottes), TG (Gisèle, Chevrette, Anatole), TJ (nuit) et TJ-R (matin). Conflits : le carnet (tout gardé), `src/pont.ts` (`#corde` / `#sans-corde` puis `#apres-tempete`, les deux gardés), `outils/jouer-pont.cjs` (voies C, CL, TS, TP), `apercus/ponton.html` (reconstruit).
- La suite du lien ★ dépend de la partie : `signalerFin(suite)` (src/enchaine.ts) dit comment le tableau a fini, et `jouer.html` choisit le suivant (`suite()` dans src/jouer.ts). Le pont dit par où Plume traverse (`arrivee` pont, passerelle ou radeau), la voie de la rivière et le vieux plan → `rive-est.html#arrivee=…` ; la rive est, au soir du baromètre → `nuit.html#voie=A|B|passe|aucune` ; la nuit, si Augustin et Firmin ont veillé ensemble et que la dispute est encore ouverte → `pont.html#apres-tempete[=plan]`, puis « À suivre ». Les grottes et le bateau finissent à la rive est (`#tableau=grottes-jeu`, `#tableau=bateau` : le pont n'y mène pas encore). La nuit enchaînée part au toucher du gros bouton de `jouer.html` (`depart()`), sans son propre bouton.
- Leçon : chaque tableau refabrique sa partie (le pont, la rive est, la nuit) ; ce qui passe d'un tableau à l'autre est seulement ce que `suite` dit. À enrichir quand un tableau dépendra vraiment d'un choix fait plus tôt (la sacoche, les aides).
- Robots : `outils/jouer-prologue.cjs` va maintenant jusqu'au départ de la rive est ; `outils/jouer-suite.cjs` vérifie les enchaînements après le pont sans rejouer chaque tableau. `apercus/prologue/` pèse ~90 Mo (le pont 25 Mo, la tournée 18 Mo).


### Le chantier à trois : le barrage et le pont montent sous les yeux de l'enfant (23/12)

Jérémie : « Si on choisit la passe, elle se construit tout seul, et le pont se répare tout seul ? » Avant, un écran noir faisait le travail. Maintenant l'enfant lit le plan de Firmin (deux morceaux), puis celui d'Augustin (trois), et touche les bons morceaux dans l'ordre ; Brindille, Copeau et Augustin les posent. Le même chantier sert à la passe et au matin après la tempête.

- **Où** : l'histoire et les textes dans `src/adventure/histoire/chantier.ts` ; les morceaux et leurs mouvements dans `src/chantier-a-trois.ts` ; la mise en scène dans `src/pont.ts` (`chantierATrois`). Essai direct : `pont.html#chantier` (ou `#chantier=3` pour reprendre après trois morceaux). Robots : `jouer-pont --voie CH`, `CH3` ; TS et TP y passent aussi.
- **Ce que l'enfant doit lire** : les morceaux vont par paires qui ne diffèrent que par la taille (grosse ou petite poutre, longue ou courte corde). Aucune réplique ne nomme le morceau. Deux refus différents : « pas encore » (bon morceau, trop tôt) et « pas sur mon plan » (mauvaise taille).
- **Reprendre au milieu** : un seul nombre dans l'état (`chantier.crans`, 0 à 5) dit ce qui est posé ; la page dessine le barrage et le pont d'après lui. Une partie quittée reprend au bon morceau.
- **Généralisé** : une construction par étapes découpe l'objet FINI en morceaux dans l'atelier (`pont_pietons.py`, une fonction par partie), pour que le dernier morceau posé redonne exactement l'objet entier. Contrôle : le glb entier est identique avant et après le découpage.
- **Pièges** : un nouveau mot à lire se découpe dans `histoire/mots.ts` et prend sa ligne dans le tableau de `socle.test.ts` ; `ecrire` ajoute un texte sans retirer l'ancien (enlever d'abord les objets `userData.ecrit`) ; les objets d'une autre voie (piquets, poutres de la dispute) se cachent selon l'état, pas selon la page.
- **Lire sur le papier** : sur ordinateur, la fiche qui recopie le texte cachait la première ligne d'un plan de trois lignes. `surLePapier: true` sur l'écrit (`src/pont.ts`) ne garde que les boutons. Toujours regarder un papier à lire aux deux formats.
- **Un objet hors de son contexte ne se reconnaît pas** (Jérémie : « C'est ça une passe ? ») : posée sèche sur l'herbe, la passe était une table. Elle attend maintenant dans la rivière, l'eau y coule : montrer un objet pendant qu'il SERT.
- **Nommer avant de faire lire** : avant le plan, le voisin nomme chaque SORTE et dit à quoi elle sert (`SORTES`), et toute la sorte clignote (`eclairer`), les deux tailles ensemble. Jamais une taille, jamais l'ordre du plan : c'est ce qui se lit. Une erreur renvoie au texte : le bouton du plan s'allume.
- **L'apparence choisie au pont reste partout** : trois pages redessinent la rivière (`pont.ts`, `tempete-barrage.ts` par `VOIE_BARRAGE` de `nuit.ts`, `train.ts` par `#pont=`). Changer un état du barrage ou du pont dans l'une, c'est vérifier les deux autres.
- **Propre à la scène** : les places des morceaux dans l'eau et les deux vues (`trois`, `h-trois`).

### L'arrivée au pont revue : une raison d'y aller, deux appels, un choix annoncé (21/12)

Retours de Jérémie sur le lien ★ : on arrivait au pont sans raison ni choix ; on avait toute l'explication du pont et
du barrage avant de pouvoir choisir le grenier ; on choisissait la voie A sans le savoir en touchant Augustin ; on ne
voyait pas où toucher pour aider les castors. Enchaînement validé (21/12, 0 h 11) :

- **Le matin sur la place** (moment `des-cris-au-loin`, tranche 1, joué par tournee.ts après le choix du soir en
  enchaîné ou avec `#matin`) : « Le lendemain matin… », Plume sort de l'auberge, des cris au loin (bulle sans mots),
  Margot se pose sur la fontaine (`PassageMargot.seposer`, deuxième usage du vol), P0. Seule la sortie
  `riviere.rive-ouest` se touche (bras « MOULIN » du poteau, chemin). Le pont part ensuite seul (jouer.ts, `enchaine`).
- **Deux appels** (moment `le-pont-emporte` réécrit) : la dispute s'entend sans sa raison, Lola appelle à la lucarne, Lili pousse Plume vers les grognons. Vue `appels`.
- **La dispute de près** (nouveau moment `la-dispute`) : seulement au toucher d'Augustin, de Firmin ou du tas de
  poutres ; Firmin monte sur la berge à côté d'Augustin ; chacun dit en une phrase ce qu'il ferait des poutres ; P2
  annonce le choix. Les voies (`lire-la-notice`, `chez-firmin`, `proposer-la-passe`) demandent `dispute.entendue`.
- **Le choix en boutons écrits** (`#choix-voie`, tous pareils) : Aider Augustin : le pont, Aider Firmin : le barrage, (Partager les poutres
  si le vieux plan est recollé), Chercher une autre idée (Lola appelle au grenier) ou Pas encore. Les boutons viennent de ce que le moteur ouvre.

- **Le choix en boutons écrits** (revu le 26/12, `attendreChoix` dans pont.ts) : dès les deux appels, « Augustin et Firmin »,
  « Lola, monter au grenier », « Une autre solution, descendre à la berge » ; après la dispute, « Aider Augustin », « Aider Firmin »,
  (les deux, si le vieux plan est recollé), « Aucun des deux », qui ouvre le grenier, la berge, rester, revenir. Les boutons viennent
  de ce que le moteur ouvre ; l'identifiant est le `vers` de la chose, donc le bouton survolé l'éclaire.
- Voie A plus courte : porter-poser 1,6 fois plus vite (depuis le 23/12, la vitesse est dans porter.ts même), Augustin va à la place pendant que Plume
  porte, un seul mot par planche dit pendant qu'elle revient. Mauvaise planche : elle tombe à l'eau, Brindille nage
  jusqu'à elle et la renvoie d'un coup de queue en arc sur le passage (vue `repeche`).
- Grenier : Plume contourne la table (`autourDeLaTable`), sa place est hors du plateau.
- Pont : une pente de planches au bout du passage des piétons, des deux côtés (atelier/objets/pont.py : RAMPE), le sol
  de la page la suit (`marche`).

**Revu le 22/12** (Jérémie : « on ne comprend pas qui [dit] non, si, non ») : Firmin parlait dans l'eau, caché par la berge ;
Augustin, de dos, tenait 60 points de haut. Les deux voisins sont maintenant face à face sur la berge (`AUX_POUTRES`),
de près (vues `querelle*`), à l'arrivée comme dans la dispute de près ; ils s'appellent par leur nom ; Plume conclut
(« Mais pourquoi ? » : la raison reste pour la suite). `DISPUTE` donne, par réplique, vers qui se tourner, la pose tenue
et le glissement de caméra. `Voix.dire(…, { loin })` n'avait plus d'usage : retiré.
Leçon : une réplique se dit dans l'image, visage visible, et la caméra est assez près pour voir la bouche ; une pose
(`montrerL`…) jouée par `jouer` ne dure que 0,7 s, pour toute une phrase c'est `tenir`.

Leçons : une sortie « imposée » se fait en ne montrant qu'elle dans l'image (pas de bouton) ; un choix qui engage la
suite se dit à voix haute et se fait en boutons écrits, le toucher d'un personnage n'engage jamais une voie.


**Revu le 26/12** (Jérémie : la flèche « La berge », juste sous Augustin et Firmin, faisait descendre sans retour en croyant les
aider ; elle y était deux fois ; sur les boutons, on ne voyait pas qui était qui) :
- un chemin dont le rond tombe sous des personnages à qui l'on a affaire se confond avec eux : tant que ce choix reste à faire, le
  chemin est un bouton, pas un rond ;
- un bouton qui parle de quelqu'un montre son visage : `visages` d'une option (src/boutons.ts), images de modele/portraits
  (`<nom>.jpg`, 160 points, tiré du `.png` par outils/portraits.cjs) ;
- au doigt, on ne survole pas : `montrer` d'une option fait du premier toucher un « voir » (la chose s'éclaire, une réplique dit ce
  qu'on y fait), du second un « y aller ». À la souris, un seul clic. Toucher la chose dans l'image vaut un toucher du bouton ;
- un chemin pris se rebrousse tant que rien n'est fini : « Revenir au pont » en haut de la berge et sur la grève (robot : voie `RB`) ;
  ce qui est bâti reste.

### La place vit aussi dans la tournée jouable (22/12, retour de Jérémie du 21/12 à 23 h 35)
- *Besoin* : « les oiseaux sur la place ne bougent plus et ne s'envolent plus au clic », « le chat non plus […] pouvoir
  cliquer sur lui ou sur le banc sans se tromper », « la fontaine n'est plus animée ».
- *Cause* : pas une régression d'une réunion. La vie de la place (lot H) n'existait que dans la page d'essai
  `village.ts` ; la tournée jouable (lot J) a repris le décor mais jamais son animation. Leçon : quand une page jouable
  reprend un décor, reprendre aussi ce qui le fait vivre, et le robot du lieu le vérifie.
- *Commun* : `src/place-vie.ts`, `monterVie(poses, meteo?)` : moineaux (picorent ; la bande s'envole au toucher), chat
  (respire, queue ; toilette au toucher), papillons, girouette, eau et jets de la fontaine ; météo facultative (girouette
  dans le vent, papillons à l'abri). Un par décor monté dans la tournée ; tous les décors visibles vivent. Les farces de
  l'aire de jeux sont aux farces communes (`src/farces.ts`, lot F0). `village.ts` garde sa copie : à la réunion des
  farces, la brancher sur place-vie (2e usage) et retirer la copie.
- *Toucher* (tournée) : 1) le doigt SUR une bête (son maillage ; un moineau : sa boîte élargie, trop petit pour un
  doigt) la fait partir avant tout, si rien du décor n'est devant (sinon la boîte d'Hector touchait le bac à sable
  derrière sa maison) ; 2) sinon le jeu (navigation) ; 3) sinon la boîte de la bête. Le moteur n'en sait rien (journal
  « pour le plaisir »). Survol souris : léger éclairage.
- *Propre à la scène* : moineaux de la place avancés entre le banc et la fontaine (x -1,75 à -1,2 ; z -0,3 à 0,1) :
  devant la fontaine, ils étaient sous la barre du bas sur un téléphone couché.
- *Contrôle* : `outils/jouer-tournee.cjs` (fontaine, queue, moineaux qui picorent ; un moineau touché à l'écran monte ;
  le chat touché se redresse ; le moteur n'a rien joué), ordinateur et Pixel 7.


### Les farces au toucher, dans tous les tableaux (lot F0, 22/12)

Demande de Jérémie (21/12) : « sous tous les tableaux rajouter des éléments optionnels cliquables d'animation
marrante ». Le grenier (21/12) puis l'aire de jeux de la rue : deuxième fois, donc commun. `src/farces.ts`.

- **Déclarer, pas coder** : une farce s'écrit dans le fichier de décor du lieu, à côté de `decor` et `sorties` :
  `"farces": [{ "id": "ballon", "anim": "rebondir" }]`. Champs : `anim` (commune ou propre au lieu), `objets` (ce
  qu'on touche ; défaut : ce qui bouge), `bouge` (défaut : `id` ; ses parties sont `<bouge>.<nom>` : `coffre.couvercle`,
  `moineau.g`), `duree`, `rejouable` (faux : une seule fois), `son` (ou `false`), `r` (réglages de l'anim), `pres`
  (voir plus bas). L'objet lui-même s'ajoute au `decor` comme les autres ; on n'en déplace aucun.
- **Animations communes** (`ANIMS`, réglages et défauts écrits à chacune) : `secouer`, `sautiller`, `rebondir` (ballon),
  `culbute` (seau), `tourner` (globe), `basculer` (cheval), `balancer` (lanterne, balançoire, enseigne ; repos et vent),
  `diable` (couvercle + diable), `nuage` (farine, poussière), `glisser` (toboggan, baguette), `rentrer` (escargot,
  hérisson ; promenade au repos), `envoler` (moineau, coccinelle ; ailes `g`/`d`), `trou` (coucou, crabe : caché au
  repos, sort, regarde, rentre), `plouf` (grenouille : saute dans l'eau, éclabousse, revient), `sautEau` (poisson),
  `bourdonner` (abeille ; ailes), `ricochet` (galet). Une anim propre au lieu se passe à `monterFarces(…, { anims })`
  (le grenier : araignée, chauve-souris, toupie, cubes, dans `grenier-farces.ts`) ; la deuxième fois, elle va dans ANIMS.
- **Une anim** : `image(f, u, t)` avec `u` = secondes depuis le toucher. Elle n'est appelée que pendant la farce (et
  une fois après, pour le repos) : le reste du temps, l'objet suit le décor (`decor.ts` : ce qui flotte tangue).
  `toujours` pour une anim qui vit au repos (la lanterne se balance, l'escargot se promène). `f.poser(o, d, r)` : le
  repos, déplacé de `d` (repère du lieu, ou du parent pour un objet accroché), tourné de `r`.
- **Le verrou commun** : `farcesOuvertes({ parle, defi, geste, noir, ailleurs })` ; chaque page dit son état (une
  réplique en cours = `voix.parle`, un défi = la lecture à l'écran, un geste = une chose tenue, Plume qui part).
- **L'utile d'abord** : la page appelle `nav.toucher` (ou son puzzle) d'abord, `farces.toucher` seulement si rien n'a
  été pris ; au survol pareil. Au doigt (téléphone), rien n'éclaire : les farces se découvrent (oui de Jérémie, 22/12).
- **Un petit bruit, rien à gagner** (Jérémie, 22/12) : chaque anim a son bruit synthétisé (`SONS` : boing, pouf, plouf,
  cui, bzz, toc, grince, tic, fiou, flap, ding, roule) ; aucune gemme, aucune voix, personne ne bouge.
- **30 cm** : `npx tsx outils/farces.ts` monte chaque décor qui a des farces et mesure l'écart entre chaque farce et les
  cibles utiles (sorties, touchables des fichiers de lieu du même décor, objets UTILES, `utiles` du décor). Sous 30 cm :
  à reprendre (code 1). Seule exception : une farce déjà là avant la règle, qu'on ne déplace pas, dit `pres` (la raison)
  et un robot prouve que l'utile garde son toucher (grenier, aire de jeux sous le tilleul). `--detail` les montre.
- **Brancher une page** (fait : `tournee.ts` pour tous les lieux du village, `pont.ts` au grenier, `village.ts`) :
  `monterFarces(M, groupe, lireFarces(fichierDecor))` au montage du lieu, `farces.image(horloge, dt)` à chaque image,
  survol et toucher après la navigation, et pour le robot `farces()`, `ouFarce(nom)`, `poses()` (les objets UTILES).
- **Robot** : `outils/farces-robot.cjs` (`toucherLesFarces`) touche chaque farce dans l'écran (survol qui éclaire, puis
  clic ; tapotement au téléphone), vérifie qu'elle part et qu'aucun objet utile n'a bougé. `jouer-tournee.cjs` le fait
  dans chaque lieu qui a des farces ; `jouer-pont.cjs --voie G` au grenier.
- **Vérifié sans rien changer à l'écran** : grenier (8 farces × 5 instants) et rue (repos, 3 instants) identiques au
  pixel près avant et après le passage au commun.


### Les farces du port et de la poste (lot F1, 22/12)

Sur F0, sans toucher au moteur des farces : des objets AJOUTÉS (`atelier/objets/_farces_port.py`, un fichier par objet),
des farces DÉCLARÉES dans `scene/{poste,quai,boulangerie}.decor.json`. Petit bruit, rien à gagner, à découvrir au doigt.
- **Poste** (5) : `coucou` (horloge à coucou au mur du fond, l'oiseau sort : `trou`), `globe` (`tourner`), `bottes`
  (`sautiller`), `boule` (une boule de papier sur la corbeille : `culbute`), `coccinelle` (sur une feuille de la plante :
  `envoler`). L'oiseau du coucou dit `etats: ["farce"]` : une page qui choisit l'état du lieu (la nuit, `qg.ts`) le cache,
  sinon il resterait sorti, figé (au repos, c'est la farce qui le cache).
- **Quai** (2) : `crabe` (sous le banc : `filer`), `poisson` (sur le panier : `culbute`). **Bout du quai** (5) : `crabe.jetee`
  (`filer`), `canne` (la pêche à la botte : `peche`), `mouette` (plane, pique dans l'eau, remonte : `piquer`), `bouee.bout`
  (`tourner`), `reverbere.bout` (`clignoter`). **Boulangerie** (5) : `store` de la maison rose (`balancer` vif, son `toc`),
  `enseigne` (clé dorée de la maison bleue sous sa potence : `balancer`), `sac` (`nuage`), `baguette` (roule de l'étal sur
  les sacs : `glisser`), `reverbere` (`clignoter`).
- **Deux anims communes de plus** (`src/farces.ts`, deuxième usage dans ce lot) : `filer` (deux crabes), `clignoter`
  (deux réverbères ; une lueur ajoutée, cachée au repos : rien ne brille tant qu'on n'a pas touché). `jet`/`jaillir`
  (les éclaboussures) sont exportés pour les anims propres. **Propres au port** (une seule fois) : `src/port-farces.ts`
  (`peche` : la canne plie, se relève, le fil se raccourcit, la botte pend puis retombe ; `piquer`), passées par
  `tournee.ts` et `arrivee.ts` (`{ anims: ANIMS_PORT }`) et connues du contrôle (`outils/farces.ts`, PROPRES).
- **Nouveau champ `sol`** (une farce posée SUR une grande cible utile : la jetée entière, qu'on touche depuis le quai
  pour aller au bout du quai) : l'utile prend le toucher d'abord, la farce ne lui vole rien ; le contrôle des 30 cm ne la
  mesure pas à cette cible si son pied est bien dessus. Sans lui, aucune farce possible au bout du quai.
- **Le robot ne touche que ce que l'enfant peut toucher** : `ouFarce` rend null si la navigation prend ce point de l'écran
  (une farce vue derrière un chemin : le crabe du casier, vu du bout du quai, était derrière la zone qui ramène au quai ;
  un doigt y va au quai, comme voulu). Le ponton partage le décor du quai : aucune farce n'y est attendue (minimum 0).
- **Écartés à l'image ou par la règle** : le réverbère du quai (à 6 cm du bras « port » du poteau, déjà là), la barque
  (cachée sous le bord du quai : un doigt sur la bitte l'aurait fait tanguer sans qu'on la voie), le crabe sur le casier
  (derrière la jetée vue du quai). Le store et l'enseigne de la boulangerie font partie de la façade (`boulangerie.py`,
  aussi la nuit) : on n'a pas découpé la façade ; un store et une enseigne ont été ajoutés aux maisons voisines.
- **Pages branchées** : `arrivee.ts` (au quai seulement : ni en mer, ni réplique, ni lettre à lire, ni geste, ni départ,
  ni noir ; robot `jouer-arrivee.cjs` : crabe et poisson), `tri.ts` (fermées pendant la sacoche, les cases et la fin : le
  tri est un défi ; le robot `jouer-tri.cjs` vérifie qu'elles restent fermées). `tournee.ts` l'était depuis F0.
- **Ce qui a coûté** : placer à 30 cm dans des lieux pleins (le poteau du quai, la porte de la poste) ; voir depuis la
  caméra ce qui est vraiment touchable (une farce cachée ou derrière un chemin).

### Les farces de la place et de la rue (lot F2, 22/12)

Place : la fontaine gicle plus haut (on touche la fontaine ou ses filets), l'abeille du pot de fleurs bourdonne en huit,
l'affiche collée au mur de la poste (côté rue) se décolle du bas et se recolle, le volet droit de l'auberge (fenêtre de
droite, à l'étage) se ferme d'un coup et revient claquer. Rue : le linge sur son fil (mur de côté de la maison d'Hector)
se gonfle de vent, l'arrosoir fait la culbute, une mésange sort la tête du nichoir sous le toit d'Hector, le pot posé
sur la fenêtre d'Hector tremble. Objets : `atelier/objets/_farces_village.py` ; déclarations dans `place.decor.json`
et `rue.decor.json` ; rien d'autre dans les pages (tournée et village les montent déjà).

- **Généralisé** : deux anims communes, `battant` (une charnière : volet, affiche, store, porte de placard ; r : axe,
  ouvre, tient, fremit) et `gicler` (une gerbe d'eau au sommet d'un objet qu'elle ne bouge pas : fontaine, gouttière ;
  r : bouche, haut, large, gouttes) ; un bruit `pschit`. `facade(volet_mobile=(k, j))` laisse un volet de côté et rend
  sa charnière (`info['volet']`) : le volet devient un objet à part, accroché (`accroche volet`). Défaut : rien ne change
  pour les autres façades (seule l'auberge a été refabriquée).
- **Propre à la scène** : les places choisies ; `echelle` 1,3 à 1,7 pour les petites bêtes et choses (abeille, mésange,
  arrosoir, pot), sinon on ne les voit pas du plan large.
- **Ce qui a coûté** : trouver une place VUE du plan large et loin des cibles. Les zones des chemins (`sol#chemin.*`)
  montent à 1,4 m : l'affiche a dû passer au-dessus (bas à 1,76 m) ; la boîte du tilleul couvre toute l'aire de jeux ;
  les fenêtres ont déjà leur jardinière (le pot est au bout de l'appui, devant le volet).
- **Piège** : l'anim `trou` sort l'objet le long de son +y jusqu'à sa pose de repos : l'accroche doit être la position
  SORTIE (la mésange ne montrait que le bec avec une accroche enfoncée dans le nichoir).
- Fontaine : pendant T2 (« regarde sous le banc »), la fontaine est un leurre du jeu : la navigation la prend d'abord,
  la farce seulement le reste du temps. Robots verts : `jouer-tournee` (ordinateur et Pixel 7 : place 4/4, rue 9/9,
  rien d'utile n'a bougé), `jouer-tournee-lettres --taille 844x390`.


### Les farces de la rivière (lot F3, 22/12)

Rive du moulin : grenouille sur un nénuphar (plouf), truite cachée qui saute (sautEau), pomme de pin qui tombe d'un sapin
ajouté (tomber), demoiselle sur des roseaux (envoler, bruit bzz). Berge aux saules (même lieu que la rive dans
`pont.ts`) : galet qui ricoche, cane et canetons qui filent (filer), rideau d'un jeune saule (balancer, son rideau à part).
Hutte : martin-pêcheur qui plonge de sa branche (plouf), champignons qui font pouf (nuage, gris), colvert cul en l'air
(culEnLair). Objets neufs : `atelier/objets/berge_*` et `hutte_*` (leur nom les fait entrer dans la page du pont sans
toucher à ses listes de modèles).

- *Propre à la rivière* : `src/riviere-farces.ts` (anims `tomber`, `culEnLair`, `filer` ; leurs noms sont dans `PROPRES`
  de `outils/farces.ts`). À la deuxième fois (un gland de la lisière qui tombe, un canard ailleurs), les passer dans ANIMS.
- *Ce qui flotte sur une eau qui monte* (le lac de la hutte, que le barrage lève) : l'objet est accroché (`sur`) à un
  flotteur `flotte.*` (rides, branche morte) que `barrage.ts` lève avec les roseaux ; la farce dit `"flotte": true` et
  `farcesAvecFlotte` la monte dans un groupe qui suit le niveau du lac (son toucher et ses éclaboussures montent avec).
- *Dans pont.ts* : une table `FARCES` par lieu (rive, hutte, grenier) ; le survol, le toucher, le verrou et le robot la
  lisent au lieu de `GR.farces`.
- *Placer* : la vue du carrefour ne montre que z < 4 environ (au-delà, c'est sous l'écran) ; les farces de la rive sont
  donc en amont du pont ou juste en aval, rive est ; celles de la berge se voient aussi depuis la berge.
- *Robot* : `jouer-pont.cjs` touche les farces de la rive au premier carrefour (toutes les voies sauf TS/TP), de la hutte
  (voie B) et de la berge (voie C). La voie C ne passe pas le sentier de la berge depuis le carrefour (déjà avant ce lot) :
  la berge a été essayée à part, vue posée à la main, souris et doigt (7/7, rien d'utile n'a bougé).

#### Lot F4 : la rive est, la lisière, l'entrée des grottes, le ponton et la crique (22/12)

- **Où** : halte (hirondelle qui s'envole de son nid sous la poutre de l'abri, coccinelle et papillon posés sur des fleurs
  au premier plan), lisière (hérisson en boule, gland qui tombe sur son tas au pied du chêne, champignons qui soufflent
  leurs spores), entrée des grottes (chauve-souris endormie sous le rocher, stalagmites qui sonnent une note, goutte
  qui fait ploc dans une flaque, champignon qui luit au toucher seulement), ponton (crabe qui file de côté sur le sable,
  algues qui ondulent), crique (coquillage qui claque, bois flotté qui roule, crabe qui file dans l'eau). **Aucune farce
  dans la galerie** (le noir) : le verrou de grottes-jeu dit `ailleurs` dès qu'on n'est plus à l'entrée.
- **Objets** : `atelier/objets/_nature.py` (`nature_*` : petites bêtes et petites choses de la nature, plus grosses que
  nature pour qu'on les voie sur un téléphone ; ailes et élytres à part, accrochés). La chauve-souris est celle du grenier.
- **Communs nés ici** : l'anim `chauve-souris` passe dans ANIMS (deuxième usage) ; nouvelles : `tomber` (caché, tombe
  de haut, rebondit, disparaît), `ploc` (goutte qui tombe dans une flaque, bruit à l'impact), `luire` (halo additif qui
  s'allume et s'éteint : PAS l'émissif, que le survol remet à zéro à chaque image), `refermer` (valve qui se referme ; pas `claquer`, nom déjà pris par le volet des lots F2 et F5) ;
  bruits `ploc` et `scintille`. `pourLeRobot(farces, camera, canvas, objets, ouvertes)` : ce qu'une page offre au robot
  (farces, ouFarce, poses), écrit une fois (tournee.ts l'a encore en ligne).
- **Branché dans les mondes, pas dans les pages** : `halte-monde.ts`, `grottes-monde.ts` (entrée) et `littoral-monde.ts`
  montent les farces de leur décor et les animent dans leur `image` ; les pages jouables (rive-est, grottes-jeu,
  bateau) n'ont que le survol, le toucher après la navigation et le verrou.
- **Piège** : une page tire ses modèles par une liste (`import.meta.glob`) ; un objet ajouté à un décor partagé doit y
  entrer dans CHAQUE page qui monte ce décor, sinon la page casse au chargement (« reading 'slice' »). C'était déjà le cas
  de `bateau.ts` depuis le port de nuit (objets `port_*` du ponton absents) : corrigé.
- **Lieux vus de loin** (la halte, caméra à 16 m) : une coccinelle de 5 cm ne se voit pas ; on la pose sur une touffe de
  fleurs au premier plan, et la touffe se touche avec elle (`objets`).
- `outils/farces.ts` monte aussi les meubles de la scène du lieu (`scene/<nom>.json` : horloge, panneau du ponton).
- **Robots** : `jouer-grottes.cjs` (à l'entrée, avant de toucher la bouche), `jouer-rive-est.cjs` (halte au carrefour,
  lisière avec `--tout`) et `jouer-bateau.cjs` (ponton à marée basse) appellent `toucherLesFarces` ; leur `goto` attend
  jusqu'à 5 min (une machine lente met plus de 30 s à charger une page de 5 Mo).
- *Limite* : la crique n'a pas de moment d'attente dans la page du bateau (Plume débarque et la page finit) : ses farces
  marchent dans le décor, et seront touchables dès qu'une page attendra à la crique.


#### Les farces de la nuit de tempête (lot F5, 22/12)

À la poste quartier général (`qg.html`, objets `atelier/objets/_qg_farces.py`, anims `src/qg-farces.ts`, déclarées dans
`scene/qg.decor.json`) : la **bougie** du comptoir vacille au courant d'air et manque de s'éteindre ; le **parapluie** qui
sèche par terre est soulevé, tourne, sa toile se retourne ; le **chapeau de pluie** quitte la patère, fait un tour dans la
pièce et revient ; le **volet** du dehors, entrouvert, claque contre la fenêtre puis le vent le rouvre ; le **seau** sous la
fuite reçoit une goutte de temps en temps, et une grosse « gloup » qui éclabousse quand on le touche.
- **Où l'enfant a la main, la nuit** : seulement à la poste, entre deux veilles (poser les portraits, partir). Les farces
  n'y vont pas ailleurs : pendant une veille il y a un geste (le nœud, le volet, la lanterne), le matin se déroule seul.
  On met les farces là où l'enfant a du temps libre, pas dans chaque lieu.
- **Scène pilotée** (`src/pilote.ts`) : `scene.farces(ouvertes)` : la page du moteur dit quand l'enfant a la main
  (`nuit.ts` : ouvertes dans `auPoste`, fermées au départ en veille). Sans cet appel, fermées. La page ferme aussi
  pendant une réplique (`parle`), une lecture de près, un portrait tenu, et quand Margot est dans la pièce.
- **Utiles déclarés** : la porte et le grand plan sont dans `utiles` du décor (le contrôle des 30 cm les voit).
- **Placer pour les deux vues du téléphone** : pilotée, la poste n'a que deux vues (le plan, la porte) ; chaque farce est
  visible dans l'une d'elles (le volet par la fenêtre du plan, le reste côté porte). Vérifié en capture.
- **Ce qui est dehors se voit par la fenêtre seulement de biais** : le volet a dû être presque fermé (31°) pour se voir de
  la vue du plan ; le vent (et Margot qui entre) l'ouvre davantage (`pousse`), hors du chemin de Margot.
- *Généralisé* : `jet`, `jaillir` exportés de farces.ts (gouttes du seau). `claquer` (volet) et `vaciller` resteront
  ici jusqu'au deuxième usage (le store de la boulangerie, le volet de l'auberge du lot F2 : alors dans ANIMS).
- *Propre à la scène* : la fuite du seau (une goutte du plafond), le chapeau qui fait le tour de la pièce.
- *Robot* : `jouer-nuit.cjs` touche les farces de la poste à l'arrivée (au plan, puis vers la porte ; souris ou `--doigt`),
  vérifie qu'aucun portrait n'est posé ni la porte touchée, puis qu'elles sont fermées pendant le choix du lieu.


## Les petits gags sans paroles (22/12)

Jérémie : « rajoute aussi parfois de l'humour dans les personnages ». Gestes nouveaux de la bibliothèque
(`mouvements.py`, `gags()`, seulement pour qui les demande dans `p.gestes`) : `hmpf`, `somnoler` (pose),
`eternuer`, `ebrouer`. Ils ne bougent que buste, tête, oreilles et queue : rien ne traverse, même assis ou plâtré.
`src/gags.ts` les enchaîne en petites scènes (geste, pose qui monte lentement, paupières, humeur). Le repos
vivant (`Vivant`, `src/vie.ts`) les joue de lui-même : **rien à brancher dans les pages**, un personnage a un gag
dès que son modèle a le geste. Règles : rare (pas avant 25 s, puis toutes les 45 à 85 s), jamais quand quelqu'un
parle (`vivre()` tient `retenu`), jamais quand la page tient le personnage (`libre`, une pose tenue, un geste en
cours), jamais si la page le veut immobile (répertoire vide). `vie.jouerGag(nom)` le force pour un essai.
Leçon : un gag de caractère se fait sans les bras ; ce sont la tête, les paupières et le rythme qui font rire.


**Choix de Jérémie (22/12 1 h 24) : « B noueux. Merge ça ».** Le style `noueux` est celui de toute l'île
(`STYLE` dans `src/arbres.ts`). `Tableau.monter` passe chaque modèle chargé à `remplacerArbre(modele, nom)` : arbre_sapin,
hutte_sapin, village_arbre, hutte_saule, hutte_bouleau et lisiere_chene sont vidés et reçoivent l'arbre fabriqué, à la
hauteur du modèle d'origine (ils ne passent plus par les peaux de `habiller`). Les forêts des pages (`planter` de
riviere-, grottes-, littoral-, halte-monde) appellent `varier(copie)` : une des quatre variantes, tirée de la place.
*Gardé* : `rue_tilleul` (sa fourche porte la lettre, son banc), les jeunes arbres de `details.ts`, le lointain `bosquet`.
La page d'essai `arbres.html` n'a plus d'« Aujourd'hui » réel (les modèles y sont remplacés aussi). Changer de style
= changer `STYLE`.


### Le moteur du chapitre « Là-haut » (lot MM, 22/12) : ce que les pages JL0 et JLM y trouvent

Fiches : `src/adventure/histoire/montagne.ts`. Tests : `montagne.test.ts`, `parties-types-la-haut.test.ts` (parties
types dans `parties-types/la-haut/`, dont des parties enregistrées AVANT le chapitre, au matin d'après la tempête).
- **Choix pris sans Jérémie** : tous dans `CHOIX` en tête du fichier (Q2 `betes: 'brebis'`, Q4 `reveilARegler`, Q6
  `clochette`). Les textes (lettres de Rosalie et d'Hector dans `LETTRES_LA_HAUT`, défis, répliques MO1 à MO27) sont
  PROPOSÉS.
- **Lieux** (tranche 2, ouverts par `tempete.passee`, vue `montagne.ouverte`) : `foret.murmures` (lisière ↔ alpage),
  `montagne.alpage`, `montagne.observatoire` (halte ↔ observatoire ↔ alpage par un sentier de crête).
- **L0, poste** : `deuxieme-lettre-violette` (auto au matin d'après, MO1, consigne MO1a) → `lire-la-lettre-violette`
  (ancre `lettre-par-terre`, défi accompagné `lettre-violette-2`, issue `lue`) → `le-tableau-d-enquete` (auto, MO2,
  MO2a « épingle la lettre » ; depuis JL0, MO3 dit le but dans `en-route-pour-la-haut`, une fois la lettre épinglée). Puis `au-tableau.<indice>` (ancre `tableau-d-enquete`, geste glisser, issues `qui`, `comment`,
  `pourquoi` : la bonne épingle, les autres = Barnabé pose la question de la case). Données : `TABLEAU`.
- **L1, halte** : `la-halte-apres-la-tempete` (auto, MO17) ; `deux-chemins` (ancre `poteau`, boutons « Vers l'alpage »
  → `foret.murmures`, « Vers l'observatoire » → `montagne.observatoire`). La page peut l'ouvrir d'elle-même.
- **F1, forêt** : `dans-les-murmures` (auto, MO4, événement `pepin.entrevu`, fanal si voie B), `poeme-bleu` (ancre
  `papier-bleu`, défi accompagné), `le-tronc-creux` (farce, répétable).
- **A, alpage** : `a-l-alpage` (auto, états selon `tempete.bilan.alpage`, MO6/MO7, consigne MO18), `livrer.gisele`
  (glisser la lettre sur Gisèle ; MO8, MO19), `mot-de-gisele` (défi accompagné en attachée ; MO20 s'il reste
  Anatole), `la-pomme-de-chevrette` (ancre `pierre-plate`, si la pomme de Lucie est dans la sacoche ; fait `chevrette`
  = `clochette` ou `au-sommet`).
- **O, observatoire** : `a-l-observatoire` (auto ; MO10/MO21 le jour, MO22 le soir), `reveiller-anatole` (quand le
  soir ; ancre `reveil`, défi `mot-de-la-porte`, geste tourner, issues `sept-heures` / `autre-heure` en aide),
  `anatole-se-reveille` (auto, MO11, MO23), `livrer.anatole` (MO24), `au-telescope` (ancre `telescope` ; MO12, MO13,
  MO14 ou MO15 selon `lumiere.rose` / `eclats.guirlande` ; fait `fete.lumiere`).
- **Retour** : `retour-de-la-montagne` (auto quand le télescope et le mot de Gisèle sont faits : `aller` à la poste,
  dort si c'est le soir, MO16, `la-haut.fini`) → `de-retour-a-la-poste` (auto, MO26). `mot-pour-rosalie` à la
  boulangerie ou sur la place.
- **Éléments** : poste `tableau-d-enquete` (cases Qui ?, Comment ?, Pourquoi ?), `vieux-meuble`, `lettre-par-terre` ;
  forêt `papier-bleu`, `tronc-creux` ; alpage `enclos`, `rochers`, `pierre-plate` ; observatoire `mot-de-la-porte`,
  `reveil`, `telescope`, `miroirs`.

### Le matin à la poste jouable (lot JL0 du chapitre « Là-haut », 22/12) : la 2e lettre violette, le tableau d'enquête

Dans `nuit.html`, au matin, avant la tournée des dégâts : la poste devient la page `enquete.html` (lot MQ) pilotée
(`#partie&pilote`). Essayer vite : `nuit.html#matin` (la partie au dernier geste de la nuit, `auDernierGeste` dans
`nuit-partie.ts` : personne n'est posé, Plume veille au port, à la boulangerie, à la rivière). Robot : `node
outils/jouer-nuit.cjs [dossier] --matin --voie A|B|passe|aucune [--taille 915x412 --doigt]` (sans `--matin`, la nuit
entière passe aussi par la lettre).
- **Déroulé** : nouvelles de Margot (page du quartier général) → MO1, MO1a (« Je la ramasse, et je la lis. ») sur la vue du
  vieux meuble → l'enfant touche la lettre, la lit de près (texte du défi `lettre-violette-2` en attachée, jamais lu par la
  voix), « J'ai lu » : Plume la tient → Barnabé accroche le tableau (il grandit au mur), la lettre va sur la tablette →
  MO2, **MO2a** (« Épingle la lettre dans la bonne case. ») → l'enfant touche une case : le moteur juge ; une autre case
  que « Comment ? » = Barnabé pose la question de la case, la lettre revient sur la tablette, Plume la tient encore →
  la bonne case : épinglée → **MO3** (le but de la journée) → la tournée du matin comme avant.
- **Moteur changé (petit)** : MO3 sortait avant que l'enfant ait rien épinglé (« Va, Plume ! » puis il restait au tableau).
  `le-tableau-d-enquete` dit maintenant MO2a (consigne) ; MO3 est un moment auto à part, `en-route-pour-la-haut`, quand la
  lettre est épinglée (sans elle, la halte dit MO17). Tests mis à jour (montagne, liste des consignes).
- **Relance** (première fois écrite ici, `avecRelance` dans `nuit.ts`) : l'enfant ne fait rien, la consigne en cours est
  redite à 20 s puis 25 s plus tard, deux fois au plus ; rien ne brille. À rendre commune à la deuxième page qui en a besoin.
- **La page `enquete.html` pilotée** : `regler({ tableau, lettre, texte, ecriture, epinglee, rendre })` ; `temps`
  (« sur le plancher… » → vue du meuble ; « Barnabé accroche… » → le tableau apparaît) ; `geste('lettre-par-terre')` rend
  `lue` après « J'ai lu » ; `geste('tableau-d-enquete')` rend la case touchée. Hors d'un geste attendu, rien ne se touche.
  Seule la 2e lettre est là ce matin (les autres papiers viendront de la montagne : lot JLM). *Piège* : le rayon de three
  touche aussi les objets cachés : filtrer sur `visible`.
- *Limites* : les deux indices de la première lettre (`encre-violette`, `grosses-lettres`) ne sont pas proposés au tableau
  ce matin (pas de papier pour eux ; au retour de la montagne) ; Barnabé ne fait pas le geste d'accrocher ; sur téléphone
  couché, la lettre par terre est petite (vue du meuble) mais se touche ; Plume grande au premier plan de cette vue.
- *Bilan* : généralisé : rien de nouveau (scène pilotée, lecture de près, papiers du tableau réutilisés) ; propre à la
  scène : l'enchaînement dans `nuit.ts`, `#matin` ; ce qui a coûté : peu (robot du matin seul en 1 min 30).


### La forêt des Murmures (lot MF du chapitre « Là-haut », 22/12, décor seul)

Page d'essai `murmures.html` (`src/murmures.ts`), monde commun `src/murmures-monde.ts` (`monterMurmures` : ce que la page
jouable de la montée, lot JLM, reprend), relief `src/murmures-relief.ts`, décor `scene/murmures.decor.json`, lieu
`scene/murmures.lieu.json` (`foret.murmures`). Repère propre : x vers l'est, -z vers le haut de la pente, y = 0 en bas du
sentier. Objets `murmures_*` (grand arbre de 10 m, tronc creux avec place `pepin.cache` et zone `creux`, papier bleu avec
étiquette `texte` vierge et la note de musique DESSINÉE, passerelle de rondins, cabane des écureuils avec places `noisette`
et `moka`, `murmures_cabane_vie` accroché sur « vie » pour l'état habité, île du lac et son vieux fanal éteint). Charte des
matières dès le départ (palette, `nappe`/`pente`/`lointain`, `details.ts`). Robot : `node outils/jouer-murmures.cjs
[--taille 915x412]` (vues, états, écrit, zones, aucune erreur) : OK en 1280x720 et 915x412. Page : 3,1 Mo (1,4 Mo gzip).

- **États** : `habitee` (linge, panier, lumière à la fenêtre ; sans lui la cabane est vide) et `voie-b` (l'île du lac) se
  combinent : la page les règle par `habitee(oui)` / `voieB(oui)`, pas par `montrer` (un seul état à la fois). Hors voie B,
  le haut-fond de l'île reste sous l'eau (le terrain ne doit rien laisser deviner).
- **Ruisseau en cascades** : le niveau continu de l'eau (toujours en descente) est découpé en **vasques** de 2,6 m, chacune
  au niveau de son bout aval ; le lit est creusé au niveau de la vasque, ce qui fait d'elle-même une petite marche à chaque
  bord. L'eau : une nappe par vasque, une chute (`travers` horizontal) et de l'écume à chaque marche, des rochers de part et
  d'autre (pas toujours deux, pas toujours pareils : sinon c'est un collier régulier). À reprendre pour tout ruisseau de
  montagne (alpage, observatoire) : si un 2e lieu en a besoin, sortir `vasques()` en commun.
- **Sentier en lacets** : un banc taillé dans la pente (le sol est ramené à la hauteur de la ligne du sentier sur 0,75 m,
  raccordé jusqu'à 2,6 m) ; la hauteur de la ligne = la pente lissée plus 30 % du sol réel (pas tiré au cordeau).
- **Une forêt où l'on voit** : pas de grand arbre au cœur des lacets (on y voit le sentier monter) ni devant la caméra
  d'en bas ; les vues lointaines (la Lanterne au-dessus des arbres, le lac et la cabane depuis le lacet de gauche) sont des
  lignes gardées : un arbre est refusé si sa cime coupe la ligne (`cache(x, z, h)`, la règle de la halte en plus simple).
  *Piège* : les petits feuillus du village (`village_arbre`) semés entre les lacets se lisaient comme des sucettes sur un
  bâton : retirés, les jeunes arbres viennent de `details.ts`.
- **Commun, 2e usage : `src/grande-lanterne.ts`** (la lueur faible et irrégulière du cristal fendu, sortie de
  halte-monde.ts ; `taille` du halo selon la distance). La halte passe par lui (robots halte et rive est verts). Servira à
  l'alpage et à l'observatoire.
- *Pièges* : un papier posé à plat sur un sentier en pente s'enfonce d'un côté : la moitié écrite est tournée vers l'aval et
  relevée de 3 cm. Le bout cassé du tronc en fines pointes ressemblait à un hérisson (Pépin !) : des éclats larges.
- *Propre à la scène* : la forme de la pente, du ravin et de la butte, le lac, les cadrages.
- *Limites* : Pépin pas encore là (place prête) ; pas de geste (JLM) ; la sortie « vers foret.murmures » n'est pas encore
  dans `lisiere.lieu.json` (le moteur n'ouvre la forêt qu'après la tempête : lot MM, puis JLM) ; le poème vient des fiches
  (« Écrit d'essai » pose le texte PROPOSÉ, non relu).

### L'alpage de Gisèle (lot MA du chapitre « Là-haut », 22/12, décor seul, sans les bêtes)

Page d'essai `alpage.html` (`src/alpage.ts`), lieu `montagne.alpage`. Ce que la page jouable (lot JLM) reprend :
`src/alpage-monde.ts` (`monterAlpage`, `etat('matin-protege' | 'matin-abime')`), `src/alpage-relief.ts`,
`scene/alpage.decor.json`, `scene/alpage.lieu.json`. Repère commun : `atelier/objets/_alpage.py`.

- **Lieu** : la cour plate de la ferme (y = 0) ; à droite l'enclos sur une **terrasse taillée dans la pente** (y = 0,85),
  tenue par deux murets de pierres sèches (des niveaux sans plaine plate) ; au-dessus, les rochers de Chevrette ; le
  sentier du sommet monte en lacets et entre dans un banc de nuages ; au-delà, l'île elle-même (« Le lointain d'un décor, c'est l'île ») :
  la montagne du Grand Sapin et la Grande Lanterne (`halte_lanterne` réutilisée) au-dessus d'une ceinture de nuages ; la forêt des
  Murmures en bas au sud-ouest, la mer au loin. Le ruisseau descend de la montagne et longe l'enclos sans s'interrompre ;
  une **rigole** y puise et remplit l'abreuvoir (voir « L'eau qui se comprend », à la fin) ; un gué de trois pierres plates là où passe le chemin des rochers.
- **Objets** : `alpage_ferme` (chalet pierre et bois, balcon, lauzes, étable accolée, fenil, bûches ; étiquette vierge
  `nom`, zone `porte`, places `gisele`, `plume`), `alpage_etable_porte` (fermée / ouverte par le lacet de deux entrées du
  décor à états), `alpage_enclos` / `alpage_enclos_couche` (commun `_enclos.py` : clôture debout ou à moitié couchée,
  barrière arrachée), `alpage_muret_devant` / `alpage_muret_cote` (commun `_muret.py`), `alpage_rochers` (trois blocs
  étagés ; places `chevrette.bas`, `chevrette.haut` (avec `y`), `chevrette.cache`, `plume` ; prise `place` + zone
  `pomme` pour `poser.ts` sur une des trois pierres plates pareilles : rien ne désigne), `alpage_abreuvoir` (accroches
  `prise`, `bec`, `bac`, `trop-plein`, `rejet`), `alpage_brebis` (elle boit, matin protégé seulement), `alpage_banc` (place `gisele` assise, panier à laine vide), `alpage_bidons` (bidons à
  lait, charrette à bras), `alpage_panneau` (étiquettes vierges `sommet` et `ferme`). Matin abîmé : `tempete_branche` et
  `tempete_debris` réutilisés.
- *Piège trouvé* : `Math.max(y, montagnes(x, z) + …)` avec `montagnes` = 0 hors des pics **remontait tout le terrain du
  sud à 0** (une plaine sans fin, pas de mer) : ne prendre le max que là où une montagne existe. *Piège* : une vue qui
  regarde vers le haut (le sommet) est relevée par l'orbite (`maxPolarAngle` 1,5) et ramenée à 60 m (`maxDistance`) : la
  page d'essai met `maxPolarAngle` à 1,9 et vise un point à 40 % du chemin. Les nuages se posent **au-dessus du sol
  dessiné** (`surMaillage`), sinon ils s'étalent par terre comme de la neige ; ils sont un peu lumineux (émissif 0,45).
- *Poids* : une pierre de muret en boîte (12 triangles) plutôt qu'en œuf : le muret passe de 676 à 91 ko. Page : 3,9 Mo
  (2,0 Mo gzip).
- *Généralisé* : rien de nouveau dans les modules communs (charte, `details.ts`, `eau.ts`, `decor.ts` à états,
  `quai_nuage`, `halte_lanterne` suffisaient). `_muret.py` et `_enclos.py` sont communs aux objets du lieu ; un muret de
  pierres sèches resservira (deuxième usage → atelier commun).
- *Limites* : pas de bêtes dans l'alpage lui-même ; aucune réplique ni moteur. La longue-vue de la halte y montre
  cinq **brebis** (`halte_alpage`, allure de `train_mouton`) : vues d'en bas, seul le haut dépasse de l'herbe, donc tête
  haute et de profil pour qu'on les reconnaisse.

### L'observatoire du professeur Anatole (lot MO du chapitre « Là-haut », 22/12, décor seul) et le geste « attendre » (lot MG)

Page d'essai `observatoire.html` (`src/observatoire.ts`), monde `src/observatoire-monde.ts` (`monterObservatoire`, que la page
jouable de la montée, lot JLM, reprend), relief `src/observatoire-relief.ts`, décor `scene/observatoire.decor.json`, lieu
`scene/observatoire.lieu.json` (montagne.observatoire ; ses « vers » sont PROVISOIRES, le moteur MM dira les vrais). Repère et
miroir commun : `atelier/objets/_observatoire.py`. Robot : `node outils/jouer-observatoire.cjs [--taille 915x412]` (mot de la porte,
miroirs, Anatole, réveil, attendre le soir joué en entier, regard à la lunette) : OK en 1280x720 et 915x412. Page : 5,2 Mo
(Plume et Anatole y sont ; 2,6 Mo gzip).

- **Commun, attendre : `src/attendre.ts`** (2e usage : le banc de la halte, lot JR, puis celui de l'observatoire). `Crepuscule`
  fait tourner le ciel d'un lieu en plein air du jour au soir (fond, brume, lumières ; `quand(u)` : ce que le lieu change avec
  le soir) ; `attendreAuBanc` : Plume va au banc, **s'assoit** (`Personnage.asseoir`, assise de `place_banc` 0,316), le ciel
  tourne, elle se relève. `rive-est.ts` passe par lui (le ciel recopié à la main est retiré) ; robot de la rive est `--tout` vert.
- **Commun, la Grande Lanterne vue de loin : `src/grande-lanterne.ts`** (`HaloLanterne`, `lueur`), sorti de `halte-monde.ts` au
  2e usage ; `force` la rend plus vive le soir.
- **2e usage sans rien changer** : `regarder.ts` (la grande lunette, sur la Lanterne seulement : la halte n'est pas dans cette
  page, viser un lieu absent montre de l'herbe) ; `aiguilles.ts` et les aiguilles du ponton (`echelle` 0,32 sur le réveil) :
  il suffisait que le réveil déclare son cadran et ses deux accroches comme l'horloge du ponton.
- **Le lointain d'un autre lieu, décalé.** L'origine du lieu est le point où la halte pose son observatoire ; `hauteur` reprend
  `halte-relief.ts` décalé et le modèle près de la terrasse : la montagne, la Lanterne, la vallée et la mer sont aux mêmes
  places vues des deux lieux, sans rien recopier. *Piège* : à cet endroit le terrain de la halte n'est pas une colline mais un
  replat au bord de la falaise de la vallée ; une pente de 1,8 au sud rendait l'escalier impossible : une **croupe** (crête
  qui descend doucement) a été ajoutée au sud, l'escalier la suit en lacets (pente ≤ 0,8). Les marches sont tirées par la page
  le long du chemin (une marche tous les 16 cm de descente, là où ça descend vite), en pierre de la palette.
- *Couché dans un lit* (premier personnage couché) : la racine tournée (ordre YXZ, -π/2 en x), posée d'après ses os (la tête
  sur l'oreiller, le bassin et la tête 10 cm au-dessus du matelas), `mouvoir` sans `poserPieds` ; l'édredon a une bosse pour
  les pieds (sinon ils traversaient). À rendre commun s'il revient (quelqu'un d'autre au lit, Barnabé blessé).
- *Propre à la scène* : la terrasse, la tour et la maison (chambre creuse vue par la fenêtre, lumière dedans), les trois
  miroirs (intact, fêlé + éclats, bâche : trois objets à la même place, la page montre l'état), la source qui tombe en
  cascades vers la vallée, le volet du dôme qui s'ouvre le soir.
- *Ce qui a coûté le plus* : Anatole couché (trois passes) ; ensuite le bas du dôme qui dépassait du mur (le dôme est un
  ellipsoïde entier : la corniche descend plus bas, la fente n'est peinte qu'au-dessus de l'équateur).
- *Limites* : pas de moteur (MM) ; le mot de la porte d'essai est le texte PROPOSÉ (non relu) ; Plume ne fait pas encore le
  geste de mettre l'œil à la lunette (posée sur la marche) ; ses ailes frôlent les accoudoirs du banc quand elle s'assoit.

### La journée là-haut jouée (lot JLM, 22/12) : la halte, la forêt, l'alpage, l'observatoire, le retour

Page `montagne.html` (`src/montagne.ts`) : elle tient le moteur (`montagne.ts` du lot MM) et charge chaque lieu dans un cadre
(scène pilotée, comme la nuit de tempête) : `montagne-halte.html` (halte et lisière), `montagne-foret.html`,
`montagne-alpage.html`, `montagne-observatoire.html`. La partie de départ : `src/montagne-partie.ts` (`partieDeLaHaut` :
la nuit de `nuit-partie.ts` selon la voie, des aides là-haut ou personne, trois veilles, la 2e lettre lue, le chemin
jusqu'à la halte ; la pomme de Lucie posée ou retirée à la main). Adresse : `#voie=A|B|passe|aucune`,
`#alpage=protege|abime`, `#observatoire=protege|abime`, `#pomme=0`, `#version=P1|P3|P5`. Robot :
`node outils/jouer-montagne.cjs apercus/montagne --ordre alpage|observatoire [--voie …] [--alpage abime] [--observatoire
abime] [--pomme 0] [--erreur] [--taille 915x412 --doigt]`. Aperçus hors app : `apercus/montagne/` (les cinq pages ensemble).

- **Commun, 3e usage des scènes pilotées : `src/lieu-pilote.ts`** (un lieu de plein air piloté) : Plume marche par petits
  sauts sur le sol du lieu, arrive par le chemin d'une sortie et part par un autre ; ce qui se touche = les ids que la page
  du moteur ouvre (une sortie du fichier de lieu, ou une « chose » que la page du lieu déclare : objets/zones de l'atelier
  et la place où Plume va) ; lire de près (avec « Lire avec Plume », la voix restant à la page du moteur ; un écrit tenu
  en main, sans objet, se lit en grand sans s'approcher) ; un bouton « Voilà ! » pour finir un geste (les aiguilles) ; les
  autres personnages vivent et regardent qui parle ; la boucle ; `placeDe(objet, place)` (les places de l'atelier dans le
  monde). Une page de lieu ne garde que son monde, ses vues, sa mise en scène (`temps`) et ses gestes propres (≈ 150 lignes).
- **Commun : `Cadres` (src/pilote.ts)**, les cadres des lieux chargés une fois puis endormis, sorti de `nuit.ts` (qui garde
  encore sa copie : à faire passer par `Cadres` à sa prochaine retouche). Le contrat `Scene` gagne `arriver`, `toucher`,
  `lire`, `valeur`, `lireAvec`, `ou`.
- **Guider l'enfant** : chaque arrivée dit le but (consignes MO17 à MO25 des fiches) ; si l'enfant ne touche rien pendant
  30 s, la dernière consigne est redite ; le chemin se choisit à la halte par deux boutons écrits (« Vers l'alpage » /
  « Vers l'observatoire », moment `deux-chemins`) ; la sacoche ne montre que ce qu'on peut donner ICI (la lettre de Gisèle
  à l'alpage, celle d'Anatole quand il est levé, la pomme près des rochers). Rien ne désigne la réponse (lecture, réveil).
- **Ce qui se touche suit le moteur** : la page traduit un moment proposé en chose touchée (`poeme-bleu` → le papier bleu,
  `le-tronc-creux`, `mot-de-gisele` → Gisèle, `reveiller-anatole` → le réveil, `au-telescope`), ou en chose à qui donner ce
  qu'on tient (`livrer.*`, `la-pomme-de-chevrette`). Le geste du moment est alors déjà fait (l'issue non-aide) ; seules les
  aiguilles rendent une valeur que le MOTEUR juge (`issueForValue`) ; une mauvaise heure : le réveil reste muet, Plume
  relit le mot de la porte, on y retourne.
- **Sorties ajoutées** : halte → observatoire (l'escalier au nord), lisière → forêt, alpage ↔ observatoire (le sentier de
  crête, PROPOSÉ par le moteur MM : à l'ouest de la cour ; à l'est de la terrasse).
- *Pièges* : une zone de sortie hors du plan large ne se touche pas (le sentier de crête était à x = -14 : ramené à -8) ;
  une page de lieu qui choisit sa vue doit garder le plan large quand il n'y a que des chemins à toucher. Le robot doit
  vérifier qu'un élément existe avant de lire `hidden` (un cadre encore vide répond « pas caché »).
- *Provisoire* : Pépin (lot PP pas encore livré) est une petite boule brune à piquants qui roule dans le creux du tronc ;
  les bêtes de Gisèle ne sont pas là (l'étable fermée dit qu'elles sont à l'abri ; brebis ou chèvres : Jérémie choisit) ;
  Margot dit MO9 sans être dans l'image ; la poste au retour est un écran noir (le tableau d'enquête est au lot JL0).
- *Ce qui a coûté le plus* : le contrat entre la page du moteur et les lieux (qui marche, qui touche, qui juge).
- *Poids* : alpage 7,1 Mo (Gisèle et Chevrette y sont), observatoire 5,2 Mo, forêt 3,1 Mo, halte 2,9 Mo, page du moteur 0,2 Mo.


### Ce qui s'efface devant la caméra : au cas par cas (21/12, 23 h 44, retour de Jérémie)
- Jérémie : « attention avec ta règle d'effacer tout décor entre Plume et moi, ça casse beaucoup de choses ; il faut
  mieux gérer ça au cas par cas quand ça gêne vraiment, comme les maisons dans la rue ».
- Ce qui cassait : le masque commun (src/masque.ts) prenait TOUT objet du décor dehors (de 40 cm à 25 m) ; dès que la
  caméra tournait, le poteau ou un lampadaire de la place, le filet et le seau du quai, la boulangerie vue de sa rue
  disparaissaient (relevé au robot de la tournée : 6 objets effacés à tort, 2 maisons de la rue à raison).
- RÈGLE : rien ne s'efface par défaut. Un objet n'a le droit de s'effacer que s'il est désigné, lieu par lieu :
  `"cache": true` sur sa ligne du fichier de décor (`scene/<lieu>.decor.json`, decor.ts `cachables(poses)`), ou une
  liste explicite donnée par la page (`Masque.preparer(objets)` : le moulin à la rive ouest, la hutte et ses trois
  arbres au barrage). Aujourd'hui : les 7 maisons d'en face dans la rue (z = 2,4), le moulin, la hutte et ses arbres.
- Ensemble (22/12) : `"cache": "<nom>"` au lieu de `true` fait s'effacer d'un coup tous les objets qui portent ce nom
  (`Masque.preparer` : une liste dans la liste). La rue : une seule maison d'en face s'effaçait, sa voisine bouchait
  encore un tiers de l'image ; toute la rangée s'efface maintenant dès que l'une gêne.
- Ce qui reste (22/12) : `"bas": 0.36` laisse voir le bas de la maison effacée, coupée à hauteur de genou avec son
  plancher (src/bas.ts, `Masque.laisser`) ; sans lui, la rangée effacée laissait une pelouse vide. Effacer une maison
  montre aussi ce qui était caché DEDANS : un arbre de la place y était planté, on l'a sorti.
- On n'ajoute un objet à la liste que s'il gêne VRAIMENT à une vue qu'on joue (on le voit en jouant, pas en
  théorie) ; jamais le sujet du tableau, ce sur quoi on marche, ni ce qui se touche. Si un objet gêne une seule vue,
  préférer d'abord déplacer la caméra de cette vue.

### Le contrôle des cadrages : Plume se voit-elle ? (22/12, nuit, demande de Jérémie)
- Jérémie : « tu as revu toutes les caméras et les effaçages de décor entre Plume et la caméra qui ne marchaient
  pas ? ». Règle : un décor qui cache Plume se corrige D'ABORD par le cadrage (une autre vue, un autre côté) ; on
  n'efface un objet (`"cache": true`, section précédente) que si aucun cadrage ne convient.
- *Généralisé* : `src/cadrage.ts` (`rendu.voirPlume()`, dans toutes les pages) : neuf points sur Plume, la ligne de
  la caméra à chacun ; dit combien se voient, ce qui bouche les autres (le nom du meuble : `Objet.racine.name` = son
  id, `Personnage.racine.name` = `perso:<id>`) et combien sortent de l'image. `outils/espion-cadrages.cjs` se glisse
  devant N'IMPORTE QUEL robot sans le changer (`node -r ./outils/espion-cadrages.cjs outils/jouer-….cjs`) : il mesure
  toutes les 0,4 s pendant que le robot joue (pas pendant un fondu au noir), et rend les cadrages où Plume est
  bouchée ou sort de l'image, avec une image de chacun pour juger à l'œil (la mesure peut se tromper).
- *Passage du 22/12* (tous les robots du lien ★ : arrivée, poste, tournée, pont A, B, G, rive est, bateau, nuit,
  barrage de nuit) : un seul décor cachait vraiment Plume : la cabane du quai, tout le temps où le bateau d'Ondine
  approche (il arrive juste derrière elle). Nouvelle vue `accoste` (arrivee.ts), de la droite par-dessus l'épaule de
  Margot : le bateau sort de derrière la cabane. Plume sortait aussi de l'image quand la passerelle des castors
  apparaît (`h-passerelle`, pont.ts) : vue reculée. Les maisons d'en face dans la rue restent effacées (masque).
  Au ponton du bateau des loutres, Ondine et Perle cachaient Plume venue près d'elles (vue `loutres`, bateau.ts) :
  vue plus de côté (les visages se voient aussi). Grottes : mesurées en partie seulement (l'espion ralentit
  leur robot au-delà de ses délais) ; rien de bouché dans ce qui a été mesuré.
- *Ce qui reste volontaire* : les gros plans où Plume est au bord ou hors de l'image (le râtelier des planches,
  le casier du tri, le plan de la poste la nuit, le nœud au ponton) ; les entrées dans le champ (Plume arrive d'un
  bord en sautillant).

### Les voix enregistrées des personnages (22/12, nuit)

Chaque réplique connue est dite par une voix fabriquée à l'avance, une par personnage, avec l'émotion de la réplique.
- *Fabrication* (`outils/voix/`, rien dans la page) : `repliques.ts` liste les répliques des histoires avec leur émotion et
  le réglage `reglageVoix` (caractère + émotion : `exaggeration`, `cfg_weight`) ; `lignes.json` les réunit avec celles
  écrites dans les pages ; `references/<qui>.flac` est l'extrait qui donne le timbre (fabriqué par `references.py` à
  partir des voix libres Piper, hauteur décalée) ; `fabriquer.py` fait dire chaque réplique par Chatterbox Multilingual
  (licence MIT, processeur seul, 20 à 90 s par réplique), la fait transcrire par Whisper et recommence jusqu'à 3 fois
  si la transcription s'éloigne du texte ; il écrit `apercus/prologue/voix/<clé>.mp3` (40 kbit/s, ~20 Ko) et
  `index.json` (clé → fichier, durée, ce que Whisper a entendu, ressemblance). Il reprend où il s'est arrêté et refait
  seulement ce qui a changé (texte ou réglage).
- *Dans la page* : `src/voix.ts` calcule la clé (FNV-1a de « qui|texte ») et joue le fichier s'il existe ; sinon,
  ou si le fichier ne se joue pas, ou pour « lire ensemble », la synthèse du navigateur comme avant. `#synthese` dans
  l'adresse force la synthèse (pour comparer). Un seul lecteur par page, débloqué au premier toucher (iPhone).
- *Écrite dans la bulle mais muette* : la règle du moteur (`mayBeSpoken`) refuse toute réplique qui contient un texte à
  lire (« salle des cristaux »). Si l'enfant l'a déjà lu, ajouter la réplique à `src/permis.ts` ; `src/permis.test.ts`
  signale les oubliées dans toutes les pages.
- *Pièges* : la voix Piper MLS invente du texte dès la deuxième phrase : une phrase par appel. Hugging Face sert les
  modèles par `cas-server.xethub.hf.co`, bloqué ici : `HF_HUB_DISABLE_XET=1`. Le module de filigrane de Chatterbox
  veut `setuptools<81`.
- *Un bout en trop à la fin d'un son* (22/12) : Chatterbox ajoute souvent, après la phrase et un blanc, une répétition
  (« Je t’aide un peu » deux fois) ou un marmonnement : plus de 80 sons sur 757. `outils/voix/bouts.py` le trouve en
  comparant les mots entendus, avec leurs instants, au texte ; `fabriquer.py` le coupe désormais à la source. Il en rate
  parfois un : après toute fabrication, `python outils/voix/couper-bouts.py <dossier>` (garde les originaux avec `--garder`), à lancer
  avant de les donner. Il ne voit pas une répétition collée, sans blanc.
- *Du silence ou du bruit à la fin* (jeux annexes et Paillette, 23/12) : jusqu’à 2 s que Whisper n’écrit pas, donc que
  `couper-bouts.py` ne voit pas, et qui retardent la réplique d’après. `couper-apres.py <dossier> <clé…>` coupe au premier
  silence après le dernier mot entendu. Un mot mal dit se corrige mieux par `dit` (« Li les », une virgule avant le mot).
- *L'écho des grottes* (24/12) : un écho renvoie la voix de celui qui crie (Jérémie). Ses phrases ont donc la référence de Mamie Bérénice
  (`"voix"` dans `reglages.json`), sans aucun effet ajouté ; à la fin, son nom est dit par la voix de la mascotte qui l'a crié
  (rangé dans le dossier de cette mascotte, sous `echo`).
- *Fabriquer plus vite, même méthode* (24/12) : une prise qui s'emballe fait dix secondes de bruit avant d'être jetée : borner
  `max_new_tokens` d'après la longueur du texte (25 par seconde, 9 lettres par seconde, plus 2,5 s). Et juger chaque prise avec le grand
  modèle (`large-v3-turbo`) : le petit entend « les coups » pour « l'écho » et fait refaire des prises justes. Un seul processus sur quatre
  cœurs : 20 à 25 s par prise. Deux mots proches (« pain », « bain ») : comparer la vraisemblance des deux textes (`contraste.py`).
  Scripts : `aventure/voix/echo-bouteilles/scripts/` du dossier partagé (`refaire.py`).
- **Phrase trop plate** : monter `exag` ne suffit pas. Donner pour modèle d'intonation les phrases les plus chantantes déjà dites par le personnage
  (son timbre restant celui de sa référence), puis élargir un peu la mélodie (× 1,4, Praat). Scripts : `aventure/voix/mascottes/vif/` du dossier partagé.
- *Une voix plate* (Firmin, 22/12) : la cause est la référence, pas le réglage. Chatterbox recopie la mélodie de
  l'extrait ; monter `exaggeration` sur un extrait plat ne change presque rien. `references-vives.py` fabrique un extrait
  vivant (phrases exclamatives, mélodie élargie) : l'écart de mélodie passe de 2 à 4 ou 5 demi-tons.
- *Une réplique trop calme pour la scène* (Margot pressée à la poste, 23/12) : donner pour intonation la référence du
  personnage lui-même, mélodie × 1,5 (`vivre`) puis débit × 1,22 (ffmpeg `atempo`), et garder son timbre d'origine ; des
  « ! » à la place des virgules dans `dit` ; pauses coupées à 0,13 s ; enfin Praat (hauteur × 1,1, mélodie × 1,4, débit × 1,1).
  4,0 s → 2,95 s, mélodie 1,9 → 3,3 demi-tons. Au-delà de × 1,2, le début se comprend mal. Scripts : `aventure/voix/margot-pressee/` du dossier partagé.
- *Une réplique à crier* (dispute du pont, Lola à la lucarne, 23/12) : référence d'intonation du personnage passée par `vivre`
  (hauteur × 1,1 à 1,8, mélodie × 1,3 à 1,9), puis l'effort du cri par ffmpeg (égaliseur + 8 dB vers 3 kHz, compression) ; pour
  crier vraiment, cette même référence sert aussi de timbre (exag 1,1, cfg 0,3) ; pour appeler, le timbre d'origine (0,9 et 0,4).
  Ne pas allonger une voyelle dans le texte (« Pluuume ») : le mot se perd. Scripts et prises : `aventure/voix/dispute-forte/` du dossier partagé.
- *Deux mots qui se confondent* (« bateau » pour « gâteau », Lino, 26/12) : la transcription devine le mot probable (« poisson » pour « poison »). Imposer
  les deux textes à Whisper sur les DEUX sons de la paire et additionner les écarts : le penchant pour un des mots s’annule. Au-dessus
  de 12, les deux mots se distinguent. Scripts : `aventure/voix/lino-marelle/` du dossier partagé (`contraste.py`, `juger1.py`).
- *Une voix qui mange ses mots* (Lino) : référence rendue plus chantante (`vivre`, mélodie × 1,5), timbre d’origine, `exag` 0,65 au plus, `cfg` 0,5.
- *Le volume des sons courts* : `loudnorm` les rate sous 2 s (la dispute était 3 dB plus bas que le reste). Régler le gain avec
  `ebur128` puis un limiteur (`finir.py` du même dossier) : environ -18 LUFS pour parler, -16 pour appeler, -13,5 pour crier.
- *Une réplique joyeuse qui sonne triste* (Caramel, 23/12, « on dirait qu'elle est déprimée ») : référence d'intonation faite
  de ses propres répliques les plus chantantes (hauteur × 1,1, mélodie × 1,3), son timbre d'origine, exag 0,95, cfg 0,3 ;
  puis pauses à 0,2 s, Praat (hauteur × 1,06, mélodie × 1,25) et `atempo` 1,05. Hauteur 288 → 335 Hz, mélodie 3,0 → 4,7
  demi-tons. Exag 1,2 mange les mots. Scripts : `aventure/voix/caramel-joyeux/` du dossier partagé.
- *Tout un personnage trop triste* (Caramel, 23/12, 291 répliques) : mesurer la mélodie de chaque son, puis trois sorts. Très plat
  (sous 2,75 demi-tons) : redire avec un modèle d'intonation fait de ses propres phrases les plus gaies (hauteur × 1,1, mélodie
  × 1,3), son timbre d'origine, exag 0,95, cfg 0,3, puis Praat (hauteur × 1,06, mélodie × 1,25, débit × 1,05). Un peu terne :
  garder la prise et la relever dans Praat seulement (hauteur jusqu'à × 1,1, mélodie jusqu'à × 1,4) : 45 s pour 186 sons. Grave
  dans l'histoire (peur, blessure, nuit, chuchoté) : ne pas toucher. Médianes 299 Hz et 3,1 → environ 325 Hz et 3,7. Relever
  brouille une prise déjà mal articulée : réécouter après, et redire celles-là. Réduire le modèle en int8 pour aller plus vite
  abîme les mots. Scripts : `aventure/voix/caramel-joyeux/lot/` du dossier partagé.
- *Prendre l'intonation d'une voix et le timbre d'une autre* : `"timbre": "<référence>"` dans `reglages.json`.
  L'intonation vient de `references/<qui>.flac`, le timbre de la référence nommée. `exag_plus`, `exag_mini`, `exag_maxi`
  et `cfg_fixe` poussent un personnage sans toucher aux émotions des répliques. Ne pas convertir un son déjà fabriqué
  (ChatterboxVC) : l'intonation reste, mais les mots deviennent moins nets.
- Une phrase de direction trop vive (« Touche sa porte ! » criée, jugé par Jérémie le 23/12) : la refaire avec un `dit` sans
  point d'exclamation, une exagération basse (0,35 à 0,6) et une copie de reglages.json SANS `exag_plus`, `exag_mini` ni
  `cfg_fixe`, qui la remontent. Garder la prise dont la fin ne monte pas et n'est pas plus forte que le début, pas la plus
  chantante. Si la voix est vive de nature (Rubis), baisser l'exagération ne suffit pas : prendre pour intonation ses
  phrases enregistrées les plus calmes et lentes (timbre d'origine), puis resserrer la hauteur et baisser la fin avec Praat
  (PSOLA), légèrement. Scripts : `aventure/voix/outils/poser-le-ton/` du dossier partagé.
- *Une voix par mascotte* (22/12, choisies par Jérémie) : ses sons sont dans `apercus/prologue/voix/<mascotte>/` avec leur
  propre `index.json`, chargé seulement quand elle joue. On y met ses phrases (clé « <mascotte>|texte ») et ce que les
  autres lui disent autrement qu'à Plume (clé « <qui>|texte ») ; `src/voix.ts` cherche là d'abord, puis dans `voix/`
  (la voix de Plume, plus aiguë ou plus grave). Le texte est celui rendu par `pourHeros` (src/heros-textes.ts).
- *Une voix « robotique »* : la référence passée par WORLD l'était déjà. `references-deux-temps.py` : Piper joué plus vite,
  puis trois phrases très expressives dites par Chatterbox, et c'est ce son qui sert de référence.
- *Une fin inventée* (« Je suis tout mouillé ! Mofa ! ») est refaite d'elle-même : le dernier mot entendu est comparé.
  `dit` dans la liste donne une écriture mieux prononcée (« Grrr… »). Deux fabrications à la fois au plus (15 Go).
- *Plus vite* : `OUVRIERS=4 FILS=1` fait quatre répliques à la fois avec un seul modèle chargé (12 Go, 20 à 30 s chacune) ;
  les sons sortent dans `<dossier>-0` à `-3`, à réunir. Un raté sur six chez Caramel, presque aucun chez Pistache : une
  seconde passe avec `ESSAIS=6` en récupère presque tous.
- *Après chaque lot qui ajoute des répliques* : `npx tsx outils/voix/couverture.ts <mascotte>` dit ce qui manque à chacune
  (la phrase manquante garde la voix de Plume transformée) ; `--copier` reprend ce qu'une autre mascotte a déjà.
- *Une phrase juste que la transcription écrit autrement* (« Lis-les » entendu « l'îlé », « Lis-le » entendu « l'île », 24/12) :
  comparer les sons, pas les lettres. Le texte et l'entendu passent par espeak (`espeakng-loader`, `phonemizer-fork`) et
  l'on compare les phonèmes ; à 0,985 la prise est bonne. Sinon on refait en vain des prises justes. Whisper `small` juge
  pendant la fabrication, `large-v3-turbo` à la fin (4 s par son) : il entend le « z » en trop de « lise-le », que l'autre
  manque. Champ `dit` : « Li le », « Li les », « Li la nouvelle » ; mais « Lis bien » et « Li, ma liste » (sinon « l'hymne à
  liste »). Scripts : `aventure/voix/outils/oreille/` du dossier partagé.
- *« Lis-le, il dit… »* (24/12) : s'entend « l'île, il dit ». `dit` avec un point d'exclamation (« Lis-le ! Il dit… ») sépare les
  mots, chez cinq voix sur cinq. La transcription écrit alors « Lille-le » ou « Lileux » : c'est juste. De même « Libyen, la
  pierre » pour « Lis bien la pierre », et « les cours répond » pour « l'écho répond ».
- *Un mot seul, une dictée* (Barnabé, les colis, 23/12) : demandé seul, un mot de deux syllabes sort mal. Faire dire
  « Écris : mot. Je répète. mot ! » d'une traite, puis couper aux blancs : on a la demande et le mot redit (ralenti × 0,85).
  Une transcription se trompe sur un son de 0,4 s : réécouter les mots mélangés, une dizaine à la suite séparés par un blanc,
  avec le grand modèle (`large-v3-turbo`), et comparer les phonèmes (espeak), pas les lettres. 134 sons sur 134 après deux
  à cinq prises. Scripts : `aventure/voix/outils/mots-dictes/` du dossier partagé.
- *Des bouts de phrase à enchaîner* (« Un bateau… », « qui chante… », machine à inventions, et les couples de mots de Pépin, 24/12) :
  seuls, ils sortent mal et se jugent mal. En faire dire cinq ou six à la suite séparés par « ... », transcrire la prise entière avec
  l'heure de chaque mot (`large-v3-turbo`), couper aux blancs : tout est bon en trois à huit prises. Contrôle : remonter la phrase du
  jeu et la réécouter d'un trait. Scripts (`listes.py`, `duos.py`, `triples.py`) : `aventure/voix/pepin/reprise/scripts/` du dossier partagé.
- *Pépin* (voix 3, choisie par Jérémie le 24/12) : référence en deux temps, puis ralentie (`effet` : `atempo=0.88`) ; la durée de
  l'index se remesure avec `finir-silence.py`.
- *Un mot rare jugé faux à tort* (« lianes », Moka, 24/12) : le petit Whisper entend « liens » ou « yannes » dans une bonne prise. Avant de
  refaire, réécouter avec le grand modèle (`large-v3-turbo`, 5 s par son) : il tranche aussi pour « le plan » / « le plomb ».
- *Ajouter des répliques* : `npx tsx prototypes/pipeline-3d/outils/voix/repliques.ts /tmp/l.json` (racine), réunir avec
  `lignes.json`, relancer `fabriquer.py` ; un personnage neuf demande sa référence (`references.py`) et une ligne de
  `reglages.json`. Une réplique écrite autrement que dans les fiches (texte calculé) garde la synthèse.

### Réunion 2 : les nouveautés de la nuit dans le lien ★ (22/12)
- Réunis sur w4beqs e23e158, vingt et une branches : arrivée au pont revue (8nlzw0), boîtes de la rue (d5x3si), place vivante (gi0g4s), grenier (ssz3ho), guidage (hnsqe1), farces (o3h2aa, 7iez8g, i4ne2i, yvsuq2, 1m9tlh), émotions (mgey08), gags (5ol0ol), arbres à l'essai (pga70g), sols (1c1hk0), matin à la poste (m0owaf), « Là-haut » (ob8wh7), Pépin (efphcq), décor au cas par cas et cadrages (ahjtu0), voix enregistrées (chmhyr), sonde des traversées (6tyrh8).
- *Le lien ★ continue après la nuit* : `nuit.html` (ou le matin à la rivière) → `montagne.html#voie=…&alpage=…&observatoire=…&pomme=…`, puis « À suivre ». Accès direct : `jouer.html#tableau=montagne`.
- *Leçon, une fusion sans conflit peut casser une histoire* : l'arrivée au pont revue exige d'avoir entendu la dispute ; la nuit, la rive est et le matin après la tempête fabriquent leur partie sans passer par le pont et restaient bloqués. Après toute condition ajoutée à un moment, chercher les pages qui fabriquent une partie (`nuit-partie.ts`, `rive-est-depart.ts`, `#apres-tempete`) et rejouer leurs robots.
- *Leçon, mesurer avant d'alléger* : la page du pont mettait 4 à 6 min à charger sous robot. Ce n'était pas ses 26 Mo mais une recherche du moteur (`search`) qui épuisait 50 000 parties à chaque ouverture pour ne rien trouver, avant une seconde qui répond en 22 ms. Retirée (aussi dans les grottes) : 274 s → 30 s. Une `search` appelée dans une page doit toujours aboutir ; sinon la remplacer par une suite de gestes écrite.
- *Un seul ordre pour le toucher* (`tournee.ts`) : la bête elle-même, puis ce qui est utile, puis une farce, puis la zone large de la bête. Une farce rend la main (`ouFarce` → null) dès que la navigation prend le doigt.
- *Relances* : une seule façon (`relance.ts`), le grenier y est passé.

### Le socle des jeux annexes (lot JA0, 22/12) : À LIRE par chaque lot JA1 à JA11

Vingt-huit petits jeux facultatifs, posés autour de l'histoire. Ils ne passent PAS par le moteur (`noyau`) : le robot
qui joue l'histoire ne les connaît pas, et une histoire finie sans eux est complète. Tout est du DOM posé sur l'image.

- *Le registre* (`src/annexes.ts`) : `JEUX` (les 28 : id, page de l'album, où chercher) ; un lot passe son jeu à
  `pret: true`. `annexes.noter(id, trace)` garde ce que le jeu laisse (une façade repeinte, un pain sur une fenêtre),
  `annexes.trace(id, garde)` le relit dans N'IMPORTE QUELLE page (stockage du navigateur, commun aux pages enchaînées par
  `jouer.html`) ; `gagner` et `depenser` des gemmes (bourse d'essai, 30 au départ ; le vrai jeu n'est pas touché).
  Une trace mal formée est ignorée, jamais une erreur : la garde est obligatoire.
- *Proposer* (`src/proposer.ts`) : `proposer({ jeu, qui, repliques, dire, taire, approcher })`. L'habitant appelle de
  loin (première réplique) pendant que Plume le rejoint et que l'image va vers eux ; deux boutons écrits. De lui-même il
  ne propose qu'UNE fois (`peutProposer`), et jamais dans les trois minutes qui suivent un autre jeu (`respirer`) ;
  ensuite on le touche. Jamais au milieu d'une tâche de l'histoire.
- *Écrire un mot* (`src/ecrire.ts`) : `ecrireMot({ mot, qui, dire })`. Seulement un mot des dictées (`motAEcrire` lève une
  erreur sinon). Correction et aides : celles de l'entraînement du jeu. Les mots, leurs indices et
  leur prononciation sont ceux du parent (« Les réglages du parent », à la fin de ce carnet). Le mot est dit, jamais écrit (la bulle de la
  page se cache). « tout à coup » : un mot par ligne.
- *Choisir une carte en la lisant* (`src/cartes.ts`) : `choisirCarte({ titre, cartes, classe, classeCarte })` : toucher
  la carte la prend, son 🔊 la lit. Avec `plus` (le cahier du théâtre), on la touche puis on prend un bouton.
- *Composer une phrase* (`src/etiquettes-phrase.ts`), *payer et rendre la monnaie* (`src/payer.ts`), *le panneau commun*
  (`src/panneau.ts` : titre, « Arrêter » toujours là, note de Plume). Dans un panneau, dire par `p.dire(...)` : une aide
  nouvelle coupe la précédente et la fermeture fait taire (sinon un enfant rapide entend une file de vieilles aides).
- *La fin* (`src/album.ts`) : `gagnerTimbre(id, dire)` ; l'album est sur le comptoir de la poste, Barnabé le présente une
  fois. Les 28 dessins sont faits (`src/timbres.ts`).
  Timbre et souvenir passent par `montrerGain` (`src/gain.ts`) : le mot de Plume, puis À SA PLACE « Touche le bouton vert
  pour continuer. » (Jérémie, 26/12 : trop de texte, l'enfant ne savait pas quoi toucher). Une seule phrase à la fois.
- *Modèle d'un jeu* : `mot-doux.ts` (règles, une interface `Hote` : les gestes que la page lui prête),
  `mot-doux.textes.ts` (tout ce qui se lit ou se dit, sans DOM ni CSS : `outils/voix/repliques.ts` le lit hors d'une page ;
  y ajouter le fichier du nouveau jeu), et dans la page : ce qui se touche, `jouerAnnexe`, les gestes.
- *Essayer* : `PAGE=annexes npx vite build` puis `dist-annexes/annexes.html` (les outils seuls, sans 3D) ;
  `tournee.html#annexe=mot-doux&annexes=neuf` (dans la rue, les cinq lettres remises). Aperçus : `apercus/annexes.html` et
  `apercus/prologue/tournee-annexes.html` (à côté des voix enregistrées ; à retirer à la réunion dans ★). `annexes=neuf` vide le registre une
  fois ; `sans-annexes` : personne ne propose de lui-même (À METTRE dans tout robot qui joue l'histoire).
- *Robots* : `outils/jouer-annexes.cjs` (rapide : tout tient dans l'image, boutons d'au moins 38 px, `--pixel7`,
  `--debout`) et `outils/jouer-mot-doux.cjs` (le jeu entier dans la 3D ; modèle des suivants, avec `SONDE=`).

Bilan. Généralisé : registre, panneau, proposition, `Touchable.devant` (une personne derrière sa boîte aux lettres gagne le
doigt). Propre à la rue : glisser un mot dans une boîte, le cœur collé, le cadre de la réaction. Corrigé au passage :
Lucien « à sa fenêtre » était DANS sa maison, invisible ; il est sur son seuil. Le plus cher : la mise en scène dans la
page (cadrer une personne sans que Plume la cache : la caméra se met du côté où Plume n'est pas), pas les outils.
Régler l'outil au banc d'abord, puis une seule fois la mise en scène en 3D.


### S'envoler pour se déplacer : l'envolée commune (22/12, « Plume, elle vole, elle peut accélérer, c'est plus marrant »)

- *Généralisé* (`src/envolee.ts`) : `Envolee` tient le même contrat que `Sautiller` (`a(t)`), donc une page change une ligne :
  `enRoute(points, perso, vie, { vole })` au lieu de `new Sautiller(…)`, et `t += avance(s, dt)`. Quatre manières : voleter
  (zigzag), filer (fonce, freine, deux rebonds), planer, vrille ; jamais deux fois de suite la même. Toucher l'image pendant
  le vol donne un coup d'ailes (jusqu'à trois fois plus vite). `#maniere=sauts` ou `#maniere=vrille` force, pour comparer.
- *La place* (`place`) : elle lit les vrais solides du lieu ; elle passe par-dessus une chose basse (fontaine, banc : 1,15 m au
  plus), vole plus bas sous un feuillage, replie ses ailes là où c'est étroit, et garde les petits sauts si le chemin est court (moins d'1 m) ou trop serré. `window.genes` dit ce qui l'a empêchée.
- *Vol bas* (`bas`, en mètres ; départ du quai, 22/12) : dans un cadre serré, elle ne monte pas plus haut pour ouvrir ses ailes, elle
  les replie en passant ; sinon sa tête sort de l'image. Un vol qui ne part pas : lire `window.genes` (ici, le bras du poteau à 18 cm
  du chemin faisait garder les petits sauts, 9 s au lieu de 2,7 s) et écarter le chemin du fichier de lieu.
- *Le corps* est posé par `vivre()` d'après `Vivant.vol` (effacé à chaque image : un trajet coupé ne laisse rien).
- *Équipement* (`src/equipement-vol.ts`) : `equiper(perso, vie, 'ailes' | 'fusee')`, accroché à l'ancre « dos » que toutes les
  fiches ont : aucun modèle à refabriquer. Banc : `vol.html` (Plume, Firmin en fusée, Mila en ailes) ; pas dans l'histoire.
- *Propre aux scènes* : dedans (poste, grottes, grenier, hutte) et pour TRAVERSER la rivière, Plume ne vole pas : sinon le pont
  à réparer n'a plus de sens. Elle le dit en découvrant le pont : « Ma sacoche est trop
  lourde pour voler au-dessus de l’eau. »
- *Leçon* : juger la place par les boîtes alignées sur le monde bloquait presque tout (maisons de biais) ; chaque morceau se
  juge dans son propre repère, comme `contourner`.

### Le vrai vestiaire du jeu, en 3D (22/12, demande de Jérémie) : un objet du jeu = une pièce de l'atelier

Ce qu'on équipe dans le vestiaire du jeu se voit dans l'aventure 3D. La page lit la sauvegarde sans jamais l'écrire
(`src/vestiaire.ts`) et charge les modèles à côté d'elle (`vestiaire/<perso>/`). Un objet pas encore fait en 3D est ignoré.

**Ajouter un objet** : `atelier/pieces/vestiaire/<id du jeu>.py`, avec `COULEURS` (celles du jeu, dans l'ordre : la première est
celle de départ) et `decrire(p, c)`. Regarder d'abord son dessin dans `src/data/wardrobe.tsx` (ou `src/data/items/`) : c'est lui
qu'on refait en volume. Puis `outils/essai-vestiaire.sh fabriquer`, `planche`, `mouvements`. `outils/vestiaire.ts` vérifie ids,
couleurs, teintes et emplacements contre le jeu.

**La règle de Jérémie** : un objet ne change jamais une partie du corps. Il est posé dessus. Quand le corps dépasserait :
`plie` couche un os tant que la pièce est portée (`coucher` : les aigrettes sous un chapeau) ; `tasser` ramène la peau couverte
sous la pièce (plumes sous un pull, doigts dans une botte). Tout revient quand on l'ôte.

**Ce qui sert à tous** (`pieces/vestiaire/_jeu.py`) : `assise` (où se pose un chapeau), `coucher`, `anneau`, `bretelle`,
`pied_chausse`, `etoile`, `nuance` ; `lunettes.decrire(…, verre=…)`, `sacoche.sangle(…)`, `sac_dos.decrire(…)`.

**Leçons** :
- Des bouts qui ne se touchent pas : `plusieurs=True`, sinon la fabrique ne garde que le plus gros.
- Un drap (cape) se fait en lés : des boudins plats (`plat`, `face`) plus larges que l'écart entre eux. Un quadrillage de boudins ronds
  donne un grillage et coûte quatre fois plus cher.
- La tige d'une chaussure va sur l'os `shin`, pas sur `foot` : sinon elle entre dans la cuisse dès que Plume plie les genoux.
- Une sangle en travers du dos ne doit pas lire la tête (`tete=False`), sinon elle s'écarte du corps.
- Toléré, vu à l'image : basket contre cuisse au plus bas de « accroupir » (0,6 cm), pan d'écharpe contre le ventre dans « incliner » (0,4 cm).
- Le contrôle d'une pièce n'a pas besoin de la mesure des articulations : `outils/personnage.ts … --bref` (40 s au lieu de 2 min).
- Un bord de chapeau qui se relève ou une visière tout autour : `bord_large` ; un serre-tête posé sur la tête : `serre_tete` ; une monture
  d'une autre forme : `lunettes.decrire(…, contour=…)`. Un masque se tisse en pastilles posées sur le visage (disques clairs compris), bordées d'un ourlet.
- Ce qui pend de la tête devant le buste (barbe) : l'os a la tête pour parent, mais `souple(…, parent='chest')`, car c'est dans le repère de `parent`
  que les volumes à éviter sont lus. La barbe tassée contre le buste tête baissée reste comptée comme une traversée : regardée, elle ne se voit pas.
- Ce qui pend et l'habit dessous : le jeu mesure de combien l'habit porté dépasse du corps près de chaque morceau souple et l'en écarte
  d'autant (`epaissir`, src/personnage.ts). Rien à écrire dans la pièce. Reste : pan d'écharpe contre la bouée dans « incliner » (1,3 cm, non visible),
  col de la doudoune entre la barbe et le menton quand Plume dit oui.
- Un vide caché entre deux épaisseurs tache l'image : remplir (armure : la plaque est pleine jusqu'à la cuirasse) ; peindre selon la place plutôt que selon la forme.
- Aides des lots B et D dans `_jeu.py` : `manteau`, `coque`, `ligne`, `les`, `tombe`, `tasse_flancs` ; `Nappe`, `habit_ouvert`, `sous_habit`, `ceinture`,
  `bandeau_tete`, `lune`, `etoile_relief`. Branche et nid : une moitié par patte, le squelette n'a pas d'os au sol commun.

### Les arbres noueux partout, et Pépin dans la forêt (22/12)

Jérémie : « Les arbres sont les noueux
partout », « Pépin très bien ».
- *Arbres* : ce que la réunion avait laissé : la forêt des Murmures, l'alpage et l'observatoire répétaient un seul arbre
  (il manquait `varier` après la copie) ; le grand arbre des Murmures ; les jeunes arbres (`jeunesArbres`, appelé par
  `arbrisseaux`) ; les forêts lointaines (`bosquet`) ; le tilleul de la rue. Un nouveau modèle d'arbre s'ajoute à
  `REMPLACES` (src/arbres.ts), une nouvelle forêt appelle `varier(copie)`.
- *Les arbres peints dans un autre objet* (lointain du village, collines de l'île, moulin, boulangerie) : l'atelier n'en
  dessine plus, la page les plante (`PLANTES`, src/arbres.ts : objet → places et hauteurs).
- *Le tilleul* : l'atelier garde ce que le jeu utilise (banc, branche basse, fourche de la lettre), la page fait le tronc
  et le feuillage. À refaire ainsi pour tout arbre qui porte quelque chose.
- *Piège* : un noueux est bien plus large que l'ancien arbre rond de même hauteur : derrière une maison, sa couronne
  traverse le toit. Le reculer ou le rapetisser (place, l'arbre derrière la maison du port).
- *Pépin* : flûte, boule, un œil, puis il bondit en boule dans la bouche noire du tronc (un disque : il y disparaît, rien
  à creuser). Rien ne pousse devant la bouche (`courPepin`, murmures-monde.ts).


#### Choix de Jérémie sur la journée là-haut (22/12 matin)
- Le retour à la poste attend la pomme de Lucie : tant qu'elle est dans la sacoche, Plume le dit (MO16a à l'alpage, MO16b ailleurs : « Je retourne à l'alpage, pour Chevrette »), et la relance redit cette consigne. Sans pomme, rien ne change.
- Le sentier de crête alpage ↔ observatoire est gardé.
- Les bêtes de Gisèle sont des brebis (longue-vue de la halte et nouvelles de Margot corrigées ; l'id de connaissance `chevres.a-l-abri` est gardé pour ne pas casser les parties). Les pages qui embarquent le moteur seront reconstruites à la réunion dans ★.
- Piège du robot : la caméra glisse encore vers la vue large quand il cherche une sortie ; il attend maintenant jusqu'à 4 s qu'elle entre dans l'image avant de conclure.
- `epouse=True` près de l'aisselle ou loin du corps suit l'aile et étire la pièce : là, rester rigide sur `chest` ou `shin` (`cercle`, `harnais`).
- Une tige de botte est un cylindre à fond plat (`tige`), pas un boudin : sinon un dôme dépasse du bord. Pompon et lacets d'une chaussure basse
  vont vers la pointe, sinon ils touchent la cuisse accroupie.
- Pour animer plus tard : `butterfly` a les os aileL / aileR, `jetpack` flammeL / flammeR.
- **Bilan (22/12)** : 76 objets en une matinée, en quatre lots parallèles. Généralisé : bords de chapeau, serre-tête, manteaux, harnais, chaussures, ce qui
  pend par-dessus un habit. Resté propre à l'objet : la barbe, le masque de super-héros. Le plus coûteux : les draps et les masques posés sur la peau.

### La descente en luge (22/12, Jérémie : « on tente la luge », « ça doit être joli aussi à faire »)

Le retour de Là-haut (moment `retour-de-la-montagne`) se joue en luge : `montagne-luge.html` (`src/montagne-luge.ts`), lieu
piloté par `montagne.html`. Seule : `#jour` pour le jour (sinon le soir), `#pause` et `window.luge` pour les captures.

- **Trois fichiers** : `luge-course.ts` (couloirs, bosses, sauts : sans dessin, donc testé : `npx vitest run --root .
  src/luge-course.test.ts` depuis ce dossier) ; `luge-relief.ts` (la piste qui serpente, la neige qui finit au ruisseau, le
  village et la mer) ; `luge-monde.ts` (ciel de jour et de soir, forêts, bosses, traces, poudre). L'objet : `atelier/objets/luge.py`.
- **Le jeu** : la moitié gauche ou droite de l'écran (ou les flèches du clavier) déplace d'un couloir. Chaque rangée laisse un
  passage. Une bosse fait sauter et rire, jamais perdre. Devant la première, le temps s'étire jusqu'au premier toucher (4 s
  au plus) ; trois bosses sans rien toucher : la consigne est redite. Les deux flèches sont pareilles : rien ne désigne le bon côté.
- *Leçons* : un personnage assis sur un objet qui bouge reste dans le monde et reçoit la même position et la même rotation que
  l'objet (son squelette ne compte pas l'orientation d'un parent) ; une mer sans brume (`fog: false`) garde une ligne d'horizon
  nette au couchant ; une page pilotée peut remplacer le lieu sans que le moteur ait changé de lieu (`versLaLuge`).
- *Propre à la scène* : le ciel du soir en dégradé et étoiles, les sapins de neige. À rendre communs s'ils resservent.

### Traverser sur le dos de Firmin (22/12, demande de Jérémie : « ça doit être joli aussi à faire »)
- `src/dos-firmin.ts` (propre à la rive du pont) : le trajet (un arc en aval du pont, dans les deux sens), le plongeon pour
  rire, la caméra qui suit, et l'eau (sillage, ronds, gerbe, bulles, reflets, arc-en-ciel, nénuphar sur la tête). La page
  (`pont.ts`, « Traverser sur le dos de Firmin ») dit quand et fait parler (`PAROLES_FIRMIN`, histoire/pont.ts, proposées).
- Seulement si `voisins.reconcilies` ; au carrefour et au bout du pont, on touche Firmin ou le bouton écrit. Rien n'est jugé
  et le moteur n'en sait rien : on revient sur l'une des deux rives, déjà ouvertes par le pont.
- Essai direct : `pont.html#firmin` (la partie est menée par le moteur jusqu'à la réconciliation). Robot :
  `jouer-pont.cjs --voie F` ; les autres voies vérifient que Firmin ne propose rien avant la réconciliation.
- Leçons : un nageur est presque tout sous l'eau, il faut le lever (0,17 m) pour qu'on voie le dos où l'on s'assoit ; pour
  suivre une course en gardant le beau fond, l'œil reste en aval et un peu devant, et ne dépasse pas les berges ; les boutons
  écrits se rangent côte à côte (`width: max-content`), sinon ils cachent la scène sur un téléphone couché.

### Le héros réglable : une mascotte à la place de Plume (22/12)
- `src/heros.ts` : dans les tableaux, 'plume' est un RÔLE. Scènes, places, gestes, moteur et robots continuent de dire
  'plume' ; seul le modèle change, au chargement (`tableau.ts`) et à l'habillage (`rendu.ts`). Aucun tableau à réécrire.
- Qui joue : `#heros=pistache` dans l'adresse (la page, ou celle qui l'enchaîne), sinon le compagnon choisi au vestiaire du jeu
  (`plume.save`, lue seulement), sinon Plume. `jouer.html#tableau=tri&seulement&heros=pistache` : ce tableau seul.
- `npx tsx outils/mascottes.ts [dossier] [mascotte…]` écrit `mascottes/` à côté des pages (0,9 Mo chacune) ; seule celle qui
  joue est lue, et le modèle de Plume ne l'est plus (`vite.config.ts`, `avance.ts`). Il faut un serveur, pas `file://`.
- *Textes* (`src/heros-textes.ts`) : les fiches et les pages restent écrites pour Plume ; tout se traduit à la SORTIE, en un seul
  endroit : un observateur sur la page (bulles, boutons, titres) et la voix. Une nouvelle page n'a rien à faire, à part
  charger la voix ou `heros-textes`. Une phrase qui accorde ou dit « une chouette » s'ajoute à `phrases`.
  *Piège* : une règle dont le résultat est le début de l'original (« arrivée » → « arrivé ») ; ne jamais tester « déjà fait »
  par la présence du résultat, sauf quand la règle allonge la phrase.
- *Voix* (`src/voix.ts`) : l'enregistrement de Plume joué plus vite ou plus lentement (`VOIX_HEROS`). Une phrase changée n'a pas
  d'enregistrement : la voix du navigateur la dit, en attendant de la fabriquer (clé : `plume|phrase de la mascotte`).
- *Une partie par mascotte* : « Reprendre » (`src/reprise.ts`) et l'album des petits jeux (`src/annexes.ts`) ont une clé par
  mascotte (`.pistache`…) ; celles de Plume n'ont pas changé. Contrôle : `node outils/jouer-reprise.cjs --seulement mascottes`,
  et `HEROS=caramel node outils/jouer-reprise.cjs` pour les reprises d'une mascotte.
- *Vestiaire* : les objets de Plume vont tels quels aux sept (cornes et oreilles dépassent du chapeau, et c'est joli) ; rien à
  refabriquer, donc pas 7 × 13 Mo. Exception : les chaussures de Caramel (grands pieds), retaillées (`vestiaire/caramel/`,
  `RETAILLES`, ancre `pieds` de `mascotte.py`). À essayer : `HEROS=caramel node outils/planche-vestiaire.cjs …`.
- *Voler* (`sEnvole`, `src/envolee.ts`) : ses ailes à lui (`AILES` : Plume, Pistache, Rubis), ou les ailes de papillon ou le
  réacteur du vestiaire, qui s'animent ; sinon il sautille, et saute pour la lettre du tilleul.
- *Robots* : `HEROS=boulon TENUE=jetpack:argent` devant n'importe quel `outils/jouer-*.cjs` (`outils/heros.cjs` : il écrit la
  sauvegarde du jeu et sert le lien ★). `HEROS=pistache npx tsx outils/controle.ts scene/tri.json` : le contrôle de peau.
- *Leçon* : quatre robots à la fois sur 4 cœurs, la cloche des grottes perd des coups (elle échoue, puis passe seule).
- *Reste* : les phrases enregistrées de chaque mascotte (le passage propre à chacune des sept : ci-dessous).

### Le passage que seule une mascotte ouvre : Pistache et le brasero des grottes (22/12)
Essai direct : `jouer.html#tableau=grottes-jeu&seulement&brasero&heros=pistache` (avec un autre héros : le brasero reste froid).
- *La forme, la même pour les sept* : un endroit fermé que tout le monde voit et dont on parle ; la mascotte qui sait l'ouvre ;
  un petit coin caché, un mot à lire, un souvenir. Jamais obligatoire : deux boutons écrits (faire le geste, continuer), une relance.
- **Commun : `src/passages.ts`** (et `passages.textes.ts`, lu par `outils/voix/repliques.ts`). `PASSAGES` : une ligne par mascotte
  (id, souvenir : titre, page de l'album, où chercher, dessin). `saitOuvrir(id)`, `gagnerSouvenir(dire)` (gardé dans le registre
  de la mascotte, montré en grand). L'album lui garde une place, à la page du lieu : vide, elle dit où chercher.
  Pour la mascotte suivante : une ligne, ses répliques, et le décor dans son tableau. Rien dans le moteur de l'histoire.
- *Propre à la scène* : `src/salle-peinte.ts` (la salle, le feu, le souffle, les pierres), `galerie({ trou })` pour percer un
  tunnel. Le bord percé est en dents de scie : deux rangs de blocs et une dalle au seuil le cachent.
- *Peindre sur la roche* (`peindre`) : une grille dont chaque point est posé sur la paroi par un rayon ; commun
  depuis Paillette (`src/peinture-roche.ts`).
- *Pièges* : une lampe sans ombre traverse la roche : la salle se voyait avant le feu, d'où le voile noir (matière Lambert
  noire : ni les lampes ni l'écho ne l'éclairent). Les lampes du feu existent dès le départ, à zéro : rien ne se recompile
  quand il prend. Le meuble qu'on montre se place du côté opposé au héros, sinon il est caché derrière lui.
- *À relire en jeu* : toutes les répliques (PROPOSÉES, sans voix enregistrée). Robot : `HEROS=pistache node outils/jouer-grottes.cjs
  [--passage non] [--patience]`.

#### Rubis, Caramel, Paillette (22/12)
Essais directs, par `jouer.html#…&seulement&heros=…` : `tableau=tournee&horloge` (Rubis, la poste), `tableau=montagne&ravin`
(Caramel, la forêt), `tableau=grottes-jeu&cristaux` (Paillette). Robot : `HEROS=rubis node outils/jouer-passages.cjs horloge`
(`ravin`, `cristaux` ; avec un autre héros, il vérifie que rien ne s'ouvre et que le jeu continue).
- **Commun** : le déroulé (`src/passage-jeu.ts` : `veutOuvrir`, `choisirEnLisant` ; la page prête une `PageJeu`). Une page de lieu
  pilotée (la montée) l'a par `LieuPilote.pagePassage(dire)` et `passage` de la `Scene` ; la voix et le souvenir restent à la page
  du moteur. `enPlus` : des objets à toucher qui ne viennent pas de l'atelier. `figer`, `avancer`, `rendre` : tout lieu piloté se
  joue pas à pas, sans attendre le rendu.
- *« J'ai lu », oui ou non ?* (Jérémie, 26/12, règle précisée). GARDER le bouton quand l'écrit est un indice, une lettre, ou une
  consigne à lire avant de continuer : là, il faut attendre l'enfant. L'ENLEVER quand la phrase demande un choix ou un geste que
  l'enfant peut faire tout de suite (choisir une clé) : toucher la bonne chose montre qu'il a lu. Les mots restent alors à l'écran
  avec « Lire avec Plume » (`choisirEnLisant`, `#mots-passage`). Même chose pour les phrases à choisir (`choisirCarte`, les
  blagues) : toucher la phrase la prend, sans bouton vert ensuite, et le 🔊 de chaque carte la lit sans la choisir. Un bouton pour
  valider reste quand la réponse a plusieurs morceaux (un mot au clavier, des pièces, une heure) : lui seul dit que c'est fini.
- *Un seul mot décide, jamais le même genre* : la couleur (Pistache), la taille (Rubis), la place (Caramel), la forme (Paillette).
- *Quand le passage se présente* : après l'histoire du lieu, jamais au milieu (la poste rangée ; le papier bleu ramassé ; la plaque
  « sortie » lue). Puis le but est redit. L'horloge et le ravin se touchent ensuite quand on veut.
- *Une raison qui vaut pour tous* : Plume, Pistache et Rubis volent ; au ravin, c'est le vent qui les en empêche.
- *Propre à la scène* : `horloge-chambre.ts`, `jardin-cache.ts`, `salle-cristaux.ts`.
- *Pièges* : un trou dans un objet et un mur sans les remodeler = plans de coupe sur leurs matières, une boîte par objet (celle du mur
  plus large, sinon elle cache les côtés de la chambre). Dégager une vue dans une forêt semée : retirer APRÈS le semis (filtrer
  dedans déplace tous les autres arbres). Une salle à part, rejointe par un fondu : rien à percer, et ses lampes ne coûtent rien
  tant qu'elle est cachée. Ce qui se lit après la surprise reste caché avant elle. Un arc qui se trace : `TubeGeometry` (ses
  triangles suivent le tracé), pas `TorusGeometry`.
- *À relire en jeu* : toutes les répliques (PROPOSÉES, sans voix enregistrée).

#### Boulon, Gribouille, Roussette (22/12)
Essais directs, par `jouer.html#…&seulement&heros=…` : `tableau=tournee&machine` (Boulon, le bout du quai), `tableau=pont&rocher`
(Gribouille, derrière le moulin), `tableau=montagne&piste` (Roussette, la forêt). Robots : `jouer-passages.cjs machine|rocher|piste` ;
`jouer-coins.cjs machine|rocher` va plus loin (deux erreurs, « Lire avec », `--passage non`, `--pixel7 --version P5`).
- **Commun : le coin caché à part, `src/passage-coin.ts`** : un `Coin` (décor, objets, vues, places, l'écrit) et `visiterLeCoin`
  (entrer, découvrir, lire, choisir, recevoir, sortir). La page prête une `PageCoin`. L'écrit est peint avant l'arrivée ; ses
  `etiquettes` ont un second cadre, « pres », plus bas que les mots : les boutons ne couvrent pas la dernière ligne au téléphone.
  Pour un nouveau coin : un fichier de décor qui rend un `Coin`, ses répliques, et ce qui l'ouvre dans la page.
- **Commun : `src/coin-formes.ts`** : poser une pièce, un bloc de pierre, une image dessinée, l'objet qui va vers les mains (`Don`).
- *Dans un lieu piloté* (`passage-piste.ts`) : le coin est monté au même endroit que la forêt, tout le reste se cache, le soleil
  baisse, `L.o.sol` devient son sol. Ses objets se touchent par `enPlus`. Le souvenir se gagne sur place : `passage` rend faux.
- *Deux passages dans la même forêt* : `passageAPresenter` montre d'abord celui de la mascotte qui joue, et jamais deux de suite
  (l'enfant touche autre chose entre les deux).
- *Propre à la scène* : `atelier-phare.ts`, `cascade.ts`, `terrier.ts` (et ce qui les ouvre : `passage-machine.ts`, `passage-rocher.ts`).
- *Pièges* : la fougère commune est basse et étalée, elle ne cache rien : une grande fougère faite dans le code (`fougere`).
  Un objet qui n'a pas de matière (un numéro négatif dans une liste) se dessine tout blanc, sans erreur. Pour un robot, « aucun
  bouton » veut dire aucun bouton du passage : la page peut montrer les siens.
- **Commun : `src/chemins.ts`, `cheminDoux(terrain, sur, tons, zone)`** (Jérémie : « pas très beau le sentier ») : peint triangle par
  triangle, un sentier étroit a des bords en dents de scie. Un masque adouci dit où est la terre, le terrain garde ses facettes.
  La `teinte` du lieu ne peint alors plus le chemin (`avecChemins = false`). Fait : la rive ouest et le pont, la cascade, la forêt, la
  mousse du terrier. À faire de la même façon quand on y touche : la halte, l'observatoire, l'alpage, l'entrée des grottes.
- *Un battant qui s'ouvre* (trappe, porte) : regarder l'image OUVERTE, pas seulement fermée. Celui du quai traversait la machine ; il
  s'ouvre du côté libre. Une lueur (toujours face à la caméra) se pose au ras de sa source, sinon elle tache ce qui est derrière.
- *L'écrit court* des passages : une seule consigne, positive (« pas la feuille » retiré) ; la version longue garde « mais laisse… ».
- *Un passage se montre avant qu'on quitte son lieu, jamais après* (Jérémie, 26/12 : le gros rocher ramenait Plume sur la rive qu'elle
  venait de quitter). `rocherAvantDeTraverser` : le pont fini (les planches, ou à trois), juste avant la traversée ; sinon au
  carrefour. `HEROS=gribouille jouer-pont.cjs --voie A` et `--voie CH` le vérifient (avec HEROS, le robot ouvre `apercus/prologue` :
  refaire le lien d'abord, ou donner `SERVEUR=`).
- *À relire en jeu* : toutes les répliques et les trois écrits (PROPOSÉS, sans voix enregistrée).

### L'aventure entière en une page privée claude.ai (24/12, « je reste bloqué sur le titre »)

- **La cause** : githack lit tout chez GitHub, qui limite les demandes (réponses 429 vues sur l'ordinateur de Jérémie), et le lien en
  fait 100 à 400 par tableau, plus de mille avec la lecture d'avance. jsDelivr ne remplace pas : il refuse un dépôt trop gros (403).
- **Ce qui est généralisé** : `node outils/lien-claude.cjs` part du lien ★ construit (`apercus/prologue`, inchangé) et range ses 6 600
  fichiers dans `dist-claude/` : une page par tableau et environ 125 paquets, 3 à 24 par tableau. `src/paquets.ts`, écrit en tête de chaque
  page, les lit : `fetch`, les images et les imports y trouvent leurs fichiers, sans rien changer dans les tableaux. Il redemande un
  paquet qui n'arrive pas, montre l'attente, et garde les paquets dans le navigateur (leur nom est l'empreinte de leur contenu).
  Les fichiers que les mêmes pages lisent vont ensemble ; les voix se suivent dans l'ordre des textes. L'outil vérifie que tout y est.
- **La page** : https://claude.ai/artifact/1asAz9abjU8mpDpMvXCBBy (slug 04ba76cf-6bdd-42f6-baee-56b764761c1c), toujours la même. `index.html` y est
  jouer.html, `ile.html` le jeu.
- **À chaque publication**, après `node outils/lien.cjs` : `node outils/lien-claude.cjs --vers /home/user/lien-claude --en-ligne
  /mnt/project-files/plume/lien-claude/en-ligne.json`, puis un `publish_files` par envoi de `/home/user/envois-claude.json` (slug ci-dessus,
  base_version de l'envoi d'avant ; `retirer` dans `remove` au DERNIER seulement, avec la table). Enfin copier
  `/home/user/liste-claude.json` sur `en-ligne.json`. Voix seules changées : pas de `lien.cjs`, l'outil suffit.
- **Ouvrir un tableau précis** : claude.ai ne transmet après `#` qu'un nom simple (lettres, chiffres, tirets). Le départ s'écrit donc
  `#aller-<page.html#départ>`, tout autre signe y étant `-` et son code (`.` = `-2e`, `#` = `-23`, `&` = `-26`, `=` = `-3d`) ;
  `src/paquets.ts` le relit et n'ouvre qu'une page du lien. Les boutons « Jouer » de la page de relecture (`enJeu`) et la carte ★ de la
  page des liens s'en servent : plus aucun lien donné à Jérémie ne passe par githack. Une page absente de `lien.cjs` ne s'ouvre pas.
- **Un dossier nouveau** à côté des pages (comme `sons/`) se range à l'étape 4 de l'outil, qui s'arrête en le nommant s'il manque.
- **Pièges** : claude.ai refuse `.bin` et `.glb` (415), d'où des paquets en `.wasm`, qui ne sont que du binaire ; pas de micro ni de
  service worker dans une telle page. Les robots marchent sur une copie du dossier où `index.html` = `ile.html`, avec un `lien.json` vide.

### Le lien ★ aux fichiers partagés : poids et vitesse (22/12, « la page du pont pèse 26 Mo »)

- **Le constat** (banc `outils/chargement.cjs`) : chaque page du lien ★ portait en elle TOUT ce qu'elle montre (un seul
  fichier, modèles en base64). Plume était donc relue à chaque tableau, three.js aussi, et le dossier pesait 117 Mo.
  Sur le fil (l'hébergeur compresse les pages) : 35 Mo pour suivre le jeu, dont 13 pour le pont et 9,5 pour la tournée.
- **Ce qui est généralisé** (construction et lecteur communs, aucune page de tableau touchée) :
  - `PAGES=a,b,c npx vite build` (vite.config.ts) construit plusieurs pages ENSEMBLE, fichiers partagés, dans
    `dist-lien/` : chaque modèle et chaque image écrit une seule fois (`assets/`, nom + empreinte du contenu), le
    programme commun aussi (three.js, moteur, fiches). Un `.glb` allégé se compresse encore de moitié en gzip mais un
    hébergeur ne compresse que les textes : il est écrit déjà compressé (`.glbz`) et `octets` (src/rendu.ts) le
    décompresse en le lisant. Les fichiers de moins de 8 ko (la moitié des fichiers, 1 Mo) restent dans le programme.
  - `node outils/lien.cjs` refait tout `apercus/prologue/` ainsi (les pages 3D, le jeu, sans toucher aux voix).
    Les objets du vestiaire (`apercus/prologue/vestiaire/`) restent aussi en place : si un objet change, relancer
    `npx tsx outils/vestiaire.ts apercus/prologue`.
    **Une page ajoutée au lien ★ s'ajoute à sa liste `PAGES`**, à sa place dans l'ordre du jeu.
  - Chaque page annonce ses fichiers dans son en-tête (`<link rel="preload">`, greffon `fichiers-annonces`) : le
    navigateur les lit tous en même temps dès l'arrivée, alors que `Tableau.monter` les demande un par un.
  - `jouer.html` lit d'avance les tableaux suivants pendant que l'enfant joue (src/avance.ts, d'après `lien.json`) :
    au bout de 16 s de tournée, le pont est déjà dans le navigateur. Rien si l'hébergeur interdit de garder les fichiers
    ou en mode « économie de données ».
  - `habiller` (src/rendu.ts) : une image par FICHIER et non par objet (les sapins partagent la leur).
  - `outils/serveur.cjs` : le serveur des robots, comme un hébergeur (bons types, textes en gzip, fichiers gardés,
    débit réglable) ; jouer-prologue, jouer-suite, jouer-nuit et jouer-montagne s'en servent.
- **Résultat** (`node outils/chargement.cjs`, dans l'ordre du jeu, même navigateur) : dossier 117 → 34 Mo ; sur le fil
  35 → 22 Mo en tout ; tournée 9,5 → 5,9 Mo ; pont 13,1 → 10,3 Mo (ses douze personnages nouveaux) ; tri 1,8 → 0,8 ;
  rive est 2,1 → 0,3 ; grottes 2,6 → 1,4 ; bateau 2,7 → 0,9. Téléphone lent simulé (`--cpu 4 --debit 20 --pixel7`) :
  tournée prête en 6,6 → 3,0 s, pont 16,0 → 12,2 s (4,3 s une fois lu d'avance), le lien entier 48 → 36 s.
  Construire tout le lien prend 6 s (cache chaud) au lieu d'une construction par page. Le dépôt grossit aussi bien
  moins à chaque version : un modèle inchangé garde le même fichier.
- **Ce qui ne change pas** : `PAGE=<page> npx vite build` donne toujours une page en un seul fichier (aperçus publiés
  un par un, robots de page) ; une telle page copiée dans `apercus/prologue/` y marche encore, en plus lourd.
- **Règles** : un modèle ou une image de `modele/` se lit toujours par `Ressources.glb` (`async (c) => octets(…)`) ou
  `R.image`/`R.habiller`, jamais par `octets(…)` rendu tout de suite (dans le lien, c'est une promesse) ; les polices
  (`?inline`) restent dans la page. Un tableau qui charge un lieu en cours de jeu (la tournée) n'attend pas le réseau
  si la page l'a annoncé : ne rien sortir des `import.meta.glob`.
- **Ce qui coûte encore, et pourquoi ce n'est pas fait** : un personnage pèse 0,7 Mo (0,38 de modèle : 28 000 points,
  0,3 d'image 2048 × 1024) ; le pont en montre treize. L'alléger se joue à l'atelier (moins de points, images plus
  petites) ou par des images compressées pour la carte graphique : à décider sur un vrai besoin (téléphone qui
  peine), pas avant. Le temps de préparation qui reste (3,5 s pour le pont sur ce banc) est l'envoi des images à la
  carte et la compilation des matières, pas la lecture.
- **À vérifier sur le vrai lien** : githack n'est pas joignable d'ici ; la première lecture d'un tableau y fait une
  centaine de requêtes au lieu d'une.
- **Le lien ★ bloqué sur le titre** (24/12, vu par Jérémie) : githack renvoie chaque image, modèle et voix vers GitHub ; un
  tableau en demande de 100 à 400. Essayé et abandonné : faire venir les fichiers de cdn.jsdelivr.net, qui en refuse une partie
  (403, « Package size exceeded the configured limit of 50 MB » : le dépôt est trop gros).
- **Personnages et île tout noirs sur le vrai lien** (22/12, vu par Jérémie) : githack ne sert lui-même que les textes ; il
  RENVOIE (302) images, modèles et voix vers raw.githubusercontent.com. Une image lue par `<img>` sans `crossOrigin` est
  alors « d'une autre origine » : le navigateur l'affiche mais refuse de la donner à la carte graphique, three.js
  l'écrit dans la console sans arrêter la page, et la peau sort noire. Seules les petites images rangées dans le
  programme (moins de 8 ko) gardaient leurs couleurs. Corrigé à la source : `image` (src/rendu.ts) demande
  `crossOrigin = 'anonymous'`, l'annonce `<link rel="preload">` aussi (sinon l'image serait lue deux fois).
  Le serveur des robots renvoie maintenant lui aussi ces fichiers vers un second port, et `surveiller` compte comme une
  faute ce que three.js écrit en erreur dans la console : le lien d'avant y échoue, comme chez Jérémie.
  **Règle** : une image qui va sur une peau passe par `R.image` ; un robot qui sert un dossier passe par `servir` + `surveiller`.

### Reprendre où l'enfant s'est arrêté, et l'attente entre deux lieux (22/12, lot CR2)

- **Le besoin** : rien n'était gardé, tout repartait du bateau ; et entre deux tableaux l'écran restait noir.
- **La partie gardée** (src/reprise.ts, clé `plume.aventure.reprise.essai`, dans le navigateur) : le tableau en cours, ce
  que les tableaux se transmettent, et le dernier POINT DE REPRISE du tableau, c'est-à-dire l'état du moteur au repos plus
  ce que la page seule sait (`plus` : planches posées, consignes déjà dites). Seul `jouer.html` lit et écrit. La
  sauvegarde du vrai jeu (`plume.save`) et le registre des annexes ne sont jamais touchés. `#tableau=…` (un essai) ne lit ni
  n'écrit rien. Une partie illisible = pas de partie ; un état illisible = le tableau recommence à son début.
- **Dans une page de tableau** (src/enchaine.ts) : `garder(etat, plus)` quand l'enfant a la main et que rien n'est en
  cours ; au départ, `const point = await depart()` puis `relireEtat(H, point)`, et la page se remonte d'après cet état, sans
  rejouer les scènes déjà vues. Au milieu d'une scène, on reprend au point d'avant.
- **Règle** : une page nouvelle appelle `garder` / `relireEtat`, et ajoute un endroit à `outils/reprise-parties.ts` (une
  partie fabriquée par le moteur, et ce que `etat()` de la page doit dire après la reprise).
  Robot : `node outils/jouer-reprise.cjs [--lien dossier] [--seulement pont] [--part 1/3]` (24 essais, 2 à 3 min en trois parts).
- **L'accueil** : « Reprendre », sans bouton pour recommencer du début (retiré à la demande de Jérémie, 26/12) : c'est dans l'espace parent du jeu (`restartStory`, src/state/saveFile.ts). **Règle (Jérémie, 26/12) : l'enfant ne peut jamais effacer sa sauvegarde par erreur.** Tout ce qui efface ou remet à zéro une partie est dans l'espace parent, confirmé. Une autre mascotte commence sa propre partie.
- **L'attente** (src/attente.ts) : l'image du lieu où Plume va, son nom, trois plumes qui sautillent ; dans jouer, nuit et montagne.
- **Début de chapitre** (26/12) : jamais un titre sur du noir. La page donne l'image du lieu à `noir(titre, image)` (chapitre.ts) ;
  `attendreLeDepart` range les plumes quand le bouton attend. Le sommet : vue `large` de fete-sommet sans le brouillard ; sa
  version pour les mascottes est la même vue, Plume cachée. Exception : le matin après la tempête (ciel du petit jour).
  Images prises dans le jeu, `src/attente/*.webp` (1100 × 510, 412 ko en tout), à refaire si le décor change beaucoup.
  Le matin après la tempête, un ciel sans lieu : l'image dirait d'avance ce que la nuit a cassé. Un tableau qui
  prépare encore son décor une fois parti (la tournée) appelle `depart(true)` puis `signalerVu()`.
- **Au passage** : le bouton « Réentendre » de la nuit et de la montagne était caché sous la maison ; il est à sa droite.
- **Resté au début du tableau** : l'arrivée en bateau, les grottes et le bateau des loutres (courts).
- **À mesurer sur un vrai téléphone** : la durée de chaque attente.

### Se promener entre deux parties en ligne (26/12)

- **Le besoin** : la partie ouverte finie, l'enfant explorait le village, mais le chemin du moulin lui répondait « la suite est
  fermée » alors qu'il avait déjà réparé le pont.
- **La promenade** : `jouer.ts` (`suitePromenade`) passe du village (`tournee.html#promenade`) au pont
  (`pont.html#promenade&voie=…`), aux grottes et au bateau. Rien n'est gardé : ni la partie, ni les souvenirs
  (`src/souvenirs.ts` ne garde rien dans une page `#promenade`).
- **Le pont comme il l'a laissé** : `src/pont-promenade.ts` le fabrique par le moteur d'après la voie de la rivière ; aucune sauvegarde à
  convertir, une partie déjà arrêtée là le retrouve aussi.
- **Règle** : un lieu où l'enfant est déjà allé reste ouvert ; seul ce qu'il n'a pas encore vu peut dire « encore fermé ».
- Robots : `jouer-fin-traversee.cjs --seulement pont`, `jouer-pont.cjs --page ../../dist/pont.html --voie PR-augustin`.

### Les étoiles, les panneaux, les pelotes (lot JA2, 22/12)

Trois jeux annexes « là-haut », joués par la page de la montée (`montagne.ts`) dans les pages des lieux
(`montagne-annexes.ts` : qui propose quoi, où, quand ; les gestes prêtés par chaque lieu ; les essais `#annexe=…`).

- *Une page qui pilote des lieux* : le jeu vit dans la page du moteur (voix, panneau), la page du lieu ne prête que ses
  gestes (`rejoindre`, `ciel`, `pancartes`, `remplir`, `revenir`). Le registre est commun aux deux (même origine).
- *Le ciel* (`src/constellations.ts`) : le crépuscule (`attendre.ts`, u de 1 à 2 : la nuit claire) et la météo
  allument eux-mêmes les étoiles et les constellations trouvées. Donner `cap` (le pan de ciel ouvert) si la vue du soir est
  étroite. Une vue qui lève les yeux demande `R.orbit.maxPolarAngle` plus grand, sinon l'orbite la rabat sans rien dire.
- *Compter autre chose que des gemmes* : `composerSomme({ unites })` (`payer.ts`) : quels paquets, leur dessin, leurs notes.
  `unites.varietes` (24/12) : les paquets existent en plusieurs couleurs et l'enfant peut prendre la mauvaise ; la couleur
  ne se montre alors nulle part ailleurs que dans les mots à lire.
- *Écrire autrement qu'au clavier* : `aDire` et `peindreCases` (`ecrire.ts`) donnent la correction et les aides à tout
  jeu qui fait écrire un mot des dictées.
- *Un habit gagné* : `src/echarpe.ts`, posé par `Tableau.monter` sur tous les personnages : aucune page à changer. Un pan
  qui pend se couche sur les volumes « buste » et « ventre » de la fiche (l'ancre `corps` ne dit que le buste).
- *Écrire sur l'image* : une planche lisible (DOM) se pose sur l'objet du décor (`ancres`), le HAUT de la planche au haut de
  l'objet : elle descend devant et laisse voir l'endroit dont elle parle. Planter l'objet un mètre en avant du lieu.
- *Le doigt après l'histoire* : quand un jeu annexe est la seule chose à toucher, l'image peut serrer l'habitant ; s'il reste
  des chemins, elle doit montrer les chemins (le robot s'y est bloqué, un enfant l'aurait été aussi).
- *Robot* : `outils/jouer-annexes-montagne.cjs` (un onglet par jeu, `SONDE=`) ; `jouer-montagne.cjs --annexes` vérifie que
  chaque proposition refusée vient une seule fois et que la journée finit pareil.

Bilan. Généralisé : ciel, paquets à compter, aides d'écriture, sol du quai (`solDeLaHalte` : le lendemain de la tempête
oubliait la rampe, le pied entrait dans le bois). Propre à la scène : pancartes, caisse de laine. Le plus cher : cadrer les
quatre pancartes sur téléphone. La méthode : capturer tout de suite 640 × 360 et debout, pas seulement 960 × 540.

### Le petit théâtre (jeu annexe 2, lot JA3, 22/12)

Sur la place, entre l'auberge et la boulangerie, une maison est le théâtre du village. Quand la rue a eu ses cinq lettres,
Hector attend devant sa porte ; si l'enfant dit oui, on entre dans la salle, et la pièce se joue dedans. Hector a une scène mais pas
d'histoire : l'enfant lit et choisit quatre cartes (qui, où, quel problème, quelle fin : 11 cartes, 54 pièces), écrit les
quatre mots qui manquent dans le texte, le relit, puis la troupe joue EXACTEMENT ce qui est écrit. L'affiche reste sur le
rideau ; le cahier garde neuf pièces à revoir et la préférée (`trace('theatre').preferee`, pour le soir de la fête).

- *Quatre fichiers, quatre métiers* : `theatre.textes.ts` (cartes, phrases à trous, cahier, tout ce qui se dit ; testé
  sans écran), `theatre.ts` (le déroulé, sans 3D, avec une interface `Hote` comme le mot doux), `theatre-objets.ts` (les
  cartons), `theatre-scene.ts` (la représentation, sans moteur ni registre). La page ne fait que prêter.
- *Une histoire à trous se conçoit par les VOIX* : chaque phrase ne dépend que d'une carte ou deux, donc 54 pièces tiennent
  en 18 phrases à enregistrer. Une carte ne montre jamais un mot que l'enfant aura à écrire (un test le vérifie).
- *Emprunter les habitants, ne pas les refaire* : un personnage pèse 0,7 Mo. Hector, Lucien, Mila, Milo quittent la rue
  pour la place (`dresserTheatre` : leur `racine` change de groupe) et sont rendus à leur place exacte dès qu'on arrive
  ailleurs ; Margot est celle qui passe. Tout le monde se place dans le NOIR (un fondu avant, un après) : aucun trajet à
  régler, aucune traversée du rideau.
- *Du carton se fait dans la page* : contours lissés extrudés, toiles peintes sur un canevas avec les mêmes silhouettes
  (l'affiche aussi) ; aucun modèle, moins de 20 Ko. Ce qui arrive monte par la trappe ou descend des cintres :
  une seule petite `Machine` (0 → 1) par accessoire.
- *Le comique vient des caractères, pas des gestes* : tout est joué avec les gestes existants (Lucien somnole, Margot dit sa
  réplique deux fois, Hector ne se relève plus). Aucun geste nouveau.
- *Une maison, pas une estrade* (22/12, demande de Jérémie : l'estrade prenait toute la place) : `place_theatre` (façade
  mitoyenne des deux côtés, l'aile qui ferme l'angle prend les couleurs de la boulangerie) et `theatre_dedans` (la salle,
  lieu `village.theatre`). Ce qui se voit de loin (masques, rideaux de l'entrée) est en relief, pas peint : peint, il
  pixellise. Les cadres `affiche` et `affiche.2` reçoivent l'affiche de la dernière pièce. Avant de juger une façade, vérifier ce qui
  la cache dans le plan large (un réverbère cachait la porte).
- *Une vue qui montre un autre lieu montre aussi ses gens* (23/12, Jérémie : « le héron a bougé ») : la boulangerie se joue sur la
  vraie place ; Hector, Lucien et Milo, prêtés à la place, y restent donc quand on y va (`dresserTheatre`, `mettreATable`).
  Avant, ils rentraient rue de Mirabou, et le théâtre restait vide dans l'image. `tournee.ouSeTient(id)` le vérifie.
- « Passer ⏭ » est toujours là pendant la pièce.
- *Une chose utile qu'on voit pendant un jeu se touche pendant ce jeu* (26/12, Jérémie) : de la porte du théâtre, on voit de près la
  lettre de la boulangerie. La toucher, pendant une réplique, une question ou une marche, arrête la visite et Plume va la prendre
  (`toucherLaLettre`, `prendreAuRebord`). Pour arrêter un jeu en route : ce qui en reste attend pour toujours (`tantQue`), les boutons et la
  voix se coupent, et une proposition restée sans réponse pourra être refaite. Dans la salle, on ne la voit plus : rien à toucher.
  Robot : `outils/jouer-theatre.cjs --lettre --pixel7`.
- *Essayer* : `tournee.html#annexe=theatre&annexes=neuf`. Robot : `outils/jouer-theatre.cjs` (`--pixel7`, `--piece
  hector,foret,boite,dodo`, `--spectacle` : la représentation seule, une image par réplique, avec `SONDE=`). Sans carte
  graphique, il fige la 3D pendant qu'un panneau est ouvert : sinon chaque toucher attend une image.

Bilan. Généralisé (deuxième usage) : *choisir une carte en la lisant* (`src/cartes.ts`, partagé avec le mot doux), le titre
d'un panneau en morceaux (une phrase à trous pendant qu'on écrit), cinq bruits (`jouerSon`). Corrigé dans le socle : la
touche espace de « tout à coup » a rejoint la rangée des accents (six rangées et la note débordaient d'un téléphone couché :
le robot du socle ne regardait pas cet écran avec la note). Propre à la scène : les cartons, le déroulé, la vue. Le plus cher :
la mise en scène dans la page, encore ; juger sur une planche d'images d'une pièce entière a évité les allers-retours.

Corrigé aussi dans le socle : après un jeu, Plume revenait à une place fausse (`revenirEnVue` lisait son orientation à la
place de sa profondeur ; dans la rue, les deux se valaient). Sur la place, elle finissait dans la fontaine, et la sonde la
disait « hors champ » : une grosse traversée « hors champ » d'un personnage qu'on suit se regarde quand même à l'image.


### Avancer à l'écho dans le noir des grottes (22/12)

Jérémie : « Fais-les toutes » (planer, liane, écho). La marche toute faite de la première galerie est devenue un déplacement
joué. Essai direct : `grottes-jeu.html#echo`.
- *Le jeu* : Mamie passe devant dans le noir et sonne sa clochette ; une onde de lumière court sur la roche et montre où elle
  est ; l'enfant touche de ce côté (n'importe où, pas besoin de viser), Plume y va à tout petits pas. De l'autre côté, une
  flaque : elle se mouille, revient, on resonne. Six haltes (`HALTES`), elle tremble de moins en moins et son halo grandit.
- *Guidé* : la consigne est dite, la clochette retinte toutes les 5 s, deux relances de Mamie ; après deux flaques à la même
  halte, tout toucher est bon. Ce n'est pas un exercice : la lumière a le droit de montrer.
- **Commun : `src/echo.ts`.** `Echo` (`brancher(racine)`, `noir`, `sonner(p, retour)`, `halo`) retouche les matières, sans lampe
  de plus ; sans noir ni onde, elles se dessinent comme avant. `tinter` : son de cloche fabriqué, à gauche ou à droite, avec son écho
  (la grosse cloche de l'entrée sonne enfin aussi).
- *Corrigé en passant* (sonde) : l'aile de Plume dans le pilier du carrefour, une stalagmite dans le passage, Mamie dans les
  champignons. *Reste* : Mamie sort du fond noir de la bouche, qui est un volume plein (voulu à l'image, compté par la sonde).
- *Pièges* : une chose tenue dans la main droite d'un personnage de face penche vers le milieu de l'image : pour juger un
  côté touché, viser le personnage. Dans un tunnel, la caméra se rapproche si une paroi passe entre elle et Plume (`PAROIS`).
- *À relire en jeu* : `PAROLES_ECHO` (histoire/pont.ts), onze répliques PROPOSÉES, sans voix enregistrée. Robot : `--patience`
  (l'enfant ne fait rien, Mamie l'appelle).


### Le petit train de gare en gare (22/12)

Demande de Jérémie : prendre le train d'une gare à l'autre à n'importe quel moment, dans un jeu où il faut lire la destination.
- *Le jeu* (`train.html`, `src/train.ts`) : un billet choisi parmi des mots seuls, puis le wagon qui porte le même mot (les deux
  autres lui ressemblent : Le Moulin, Le Mouton, Le Matin). Se tromper ouvre une surprise, on relit. Ni voix, ni lueur, ni
  place ne donne le bon wagon ; Hector ne dit jamais le mot. Puis le voyage en quatre plans, toucher fait siffler.
- *Les règles* (`src/adventure/histoire/train.ts`, testées) : `garesOuvertes` (rien avant le pont découvert ni pendant la tempête ;
  Rive est seulement si le train roule), les mots des wagons, les répliques.
- *Prendre le train depuis une page* : `prendreLeTrain({ depuis, ouvertes, descendre, pont })` (`src/prendre-train.ts`) ouvre
  `train.html` par-dessus, endort la page (`data-dort`), rend la gare où l'on descend. La page hôte garde son moteur. Branché au
  moulin (pont), à la halte (rive est) et à la halte de la montagne.
- *Fabriquer, construire, jouer* : `atelier/fabriquer.py objet train_<nom>` ; `PAGE=train npx vite build` ;
  `node outils/jouer-train.cjs [--lent] [--taille 915x412 --doigt]` ; `jouer-pont.cjs --voie TR` (Mirabou, le village) et `TRA` (la
  rive est après A) ; `jouer-rive-est.cjs --tout` et `jouer-montagne.cjs --voie A` prennent aussi le train. Tout robot peut
  le jouer par `outils/train-robot.cjs`.
- *En se promenant après la fin* (26/12, `#promenade`) : au bout de la rue de Mirabou, « La gare » ouvre le train tout de suite, sans
  le quai ni la place de la gare. Au moulin s'ouvre la visite du pont ; à la rive est, celle de la halte (`rive-est.html#promenade`),
  où les chemins de la suite répondent `HALTE_FERMEE`. Pont pas réparé : Hector dit que le train s'arrête avant la rivière. À pied, le pont mène à la même
  halte (`chemin:halte`, dans `pont.ts` ; `halte-a-pied`, dans `jouer.ts`) ; le petit train n'y est que si le pont est celui
  d'Augustin. Rien n'est gardé. Robots : `outils/jouer-fin-traversee.cjs`, `outils/jouer-train-promenade.cjs augustin|partagee|firmin|aucune`, sur `dist/`.
- *Devenu commun* : `REPLATS` et `NUS` (riviere-relief.ts), des places aplanies ou sans herbe dans le terrain de la rivière ;
  une page ouverte par-dessus une autre qui dort ; les couleurs et la locomotive du petit train (`petit_train.py`).
- *Propre à la scène* : wagons, volets roulants, surprises, fumée, plans du voyage.
- *Ce qui a coûté* : les cadrages. Une vue de l'intérieur du wagon par-dessus l'épaule de Plume ne montrait que son dos et le
  plafond : mieux vaut la caméra dehors, le long du train, puis la fenêtre par ses yeux (Plume hors de l'image).
- *Redessiné le 23/12* (Jérémie : « Tu peux améliorer le design du train ») : `petit_train.py` tient la locomotive, les roues, le
  toit bombé, les fenêtres et le bas des voitures ; `train_loco`, `train_wagon` et `petit_train` s'en servent. Les trois wagons
  restent pareils au clou près : seul le mot les distingue, et la planche du mot n'a pas changé de taille ni de place.
- *Ce qui bouge* (`src/train-vif.ts`, commun à la page du train, au pont, à la halte et à la gare du village) : `Roues` (rayons et
  bielle, d'après les accroches `roue.*` et `motrice.*` ; la hauteur de l'accroche est le rayon), `Fumee` (bouffées et vapeur),
  `TrainVivant` (l'objet petit_train d'un seul tenant : il suffit de lui donner l'image). Sans lui, les roues sont pleines.
- *Partout le même train* (26/12, Jérémie : « c'est pas le train définitif ? ») : `petit_train` (pont, halte, gare du village, horloge)
  est la locomotive et les trois wagons du voyage, volets baissés, d'un seul tenant ; `wagon()` (train_wagon.py) et `volet()`
  (train_volet.py) dessinent les deux, donc un changement du wagon se voit partout (refabriquer aussi `petit_train`).
  `nommerLesWagons` (train-vif.ts) écrit une gare sur chacun. 7,8 m de long : un décor qui le pose garde 6,7 m de rails derrière.
- *Devenu commun à l'atelier* : `doux=True` sur une forme d'un morceau assemblé la rend ronde à la lumière (chaudière, dôme),
  ses fonds plats restant plats, sans arrondir les planches d'à côté.
- *Le pont réparé : en train, ou à pied* (Jérémie, 26/12) : la dernière planche posée, deux boutons avant de traverser (`passerEnTrain`,
  pont.ts) ; le train attend dans l'image (vue `train-attend`). En train, on ne descend qu'à la rive est (`auTrain(['rive-est'])`), puis la
  page finit comme à pied. Avant, Plume traversait toute seule et le bouton du train ne venait qu'en revenant au moulin. Robot :
  `jouer-pont.cjs --voie TRA` (en train), `A` (à pied), `TRB` (le train du carrefour), reprise `pont-A-passer`.
- *Limites* : de la rive est et de la montagne, Mirabou et Le Moulin ne sont que des escales (ces pages ne savent pas montrer la
  suite) ; les répliques neuves n'ont pas de voix enregistrée.

### Planer d'un courant d'air à l'autre (22/12, Jérémie : « Fait les toutes »)

Entre l'alpage et l'observatoire, dans les deux sens, l'enfant choisit par deux boutons : « Planer avec le vent » ou « Prendre le
sentier » (moments `par-la-crete.alpage` et `par-la-crete.observatoire`, répliques MO30 et MO31 PROPOSÉES). On arrive pareil.
Seul : `montagne-alpage.html#planer` (ou `#planer=retour`), qui enchaîne l'aller et le retour ; `&pause` et `window.alpage` pour les captures.

- **Trois fichiers** : `planer-vol.ts` (le vol, sans dessin, donc testé : `npx vitest run --root . src/planer-vol.test.ts`) ;
  `planer-trajets.ts` (où sont les courants, étape par étape : des données) ; `planer.ts` (`Tourbillon`, la pose de Plume, les
  filets de vent, la caméra, le toucher). Un autre lieu n'a qu'à écrire son `Trajet` et donner `L.mener` (lieu-pilote.ts).
- **Le jeu** : on touche un courant (le plus près du doigt), Plume y va et monte en tournant ; d'en haut on voit les deux suivants.
  Aucun n'est mauvais. Ailleurs, un toucher fait une vrille. Sans toucher : consigne redite à 14 s et 30 s, et à 45 s le vent l'emporte.
- **Le ciel est celui de la page de l'alpage dans les deux sens** : le retour charge l'alpage, vole, et Plume se pose dans la cour.
  L'observatoire se voit au loin (objet de la halte). Plume ne va pas jusqu'à la Grande Lanterne : elle la verra au télescope.
- **Sans ailes** (24/12, Jérémie : « Ça marche pour les non oiseaux ? ») : une mascotte sans ailes, ni ailes de papillon ni
  réacteur du vestiaire (`sEnvole`), plane sous une grande enveloppe « par avion » tenue par quatre cordes
  (`enveloppe-volante.ts`, `EnveloppeVolante` : ancre « dos », la même pour tous). Elle s'ouvre au départ et se range pendant
  qu'il se pose ; il ne bat pas des bras, et les filets de vent partent des bouts de la voile. Essai :
  `montagne-alpage.html#planer&heros=boulon`. À reprendre telle quelle si un autre lieu fait planer.
- *Leçons* : un virage limité en vitesse (elle vise, elle ne glisse pas sur une courbe) donne un vol souple sans réglage de courbes ;
  ce qui vole s'efface à moins de 4 m de la caméra ; un filet se mesure en secondes, pas en images ; le vol
  attend que Plume regarde du bon côté avant la dernière glissade. Le robot attend que `pret` revienne avant de toucher encore.
- *Limites* : l'alpage n'a pas de soir (déjà vrai à pied) : partir de l'observatoire au couchant fait arriver en plein jour. La pose
  en l'air est la commune (`Vivant.vol`, celle de l'envolée) : ailes, pattes repliées, regard devant.

### Glisser sur une liane avec les écureuils (22/12, demande de Jérémie)
- `src/liane.ts` (propre à la berge aux saules) : une liane tendue du haut de la berge à la grève en passant sur la rivière,
  trois balançoires (planchette, deux brins, crochet) à la taille de chacun, la glissade (vitesse, élan, dévers), les pieds
  qui frôlent l'eau, le saut dans les feuilles, la caméra de côté. La page (`pont.ts`, `glissade`, `PAROLES_LIANE`, proposées)
  dit quand. Elle remplace la descente du sentier dans la solution C : bouton « Glisser sur la liane » (ou une balançoire
  touchée) ou « Descendre à pied » ; en bas, « Encore une glissade » ou « Voir le radeau ». Le moteur n'en sait rien.
- Au carrefour, une balançoire vaut le sentier de la berge ; la vue d'arrivée est tournée un peu vers l'aval pour les montrer.
- Essai direct : `pont.html#liane`. Robots : `jouer-pont.cjs --voie C` (liane) et `--voie CL` (à pied).
- Leçons : les bras sont trop courts pour pendre par les mains au-dessus de la tête, d'où l'assise ; une course à plusieurs
  se filme de côté (de face, le premier cache les autres) et ce qui porte la liane se met du côté opposé à la caméra ; un tas
  de feuilles est un InstancedMesh, pas un solide : on doit pouvoir s'y enfoncer.

### Le goûter de Rosalie et l'ardoise de l'auberge (lot JA1, 22/12) : jeux annexes 1 et 28

- *Jouer* : `tournee.html#annexe=boulangerie&annexes=neuf` et `#annexe=ardoise&annexes=neuf` (cinq lettres remises).
  La boulangerie : on touche Rosalie, on entre (`village.dedans`), trois clients tendent un billet, on garnit le
  plateau, on compte les gemmes, on rend la monnaie. Puis une gourmandise à offrir : le panier garde ce qu'on a, le carnet
  donne un indice par habitant, le péché mignon trouvé vaut une confidence. L'ardoise : une phrase à trois étiquettes, le
  plat écrit arrive sur la table d'Hector et Milo ; le menu reste écrit.
- *Fichiers* : `gouter.ts` (règles, `Hote`) et `gouter.textes.ts` ; `ardoise.ts` et `ardoise.textes.ts` ; `boutique.ts`
  (le comptoir en 3D). Traces : `boulangerie {panier, offerts, trouves}` (`plusOfferte()` : la gourmandise de la fête
  finale) et `ardoise {base, garni, sauce, jour}`.
- *Robot* : `outils/jouer-boulangerie.cjs gouter|offrir|acheter|ardoise`, quatre parties à lancer en même temps.
- *Leçon : un habitant change de lieu.* `inviter` / `rentrer` (tournee.ts) empruntent un habitant de la rue pour un autre
  lieu et le rendent. Il emporte ses touchables, son regard et sa voix : ne rien poser en dur sur son lieu d'origine.
- *Leçon : une grande vue ne suffit pas au doigt.* Offrir dans la rue vue de loin donnait des personnes de 30 px sur
  téléphone. Les flèches ◀ ▶ du panier vont de l'une à l'autre, cadrées de près, sans dire à qui offrir.
- *Leçon : deux touchables l'un devant l'autre.* Les bras du poteau couvraient l'ardoise : c'est `Touchable.devant` qui
  départage, pas un déplacement du décor.
- *Leçon : ce qui se lit va près de ce qui se touche* (Jérémie, 26/12). Le billet, en haut à gauche, ne se voyait pas : il est
  sous les étiquettes du comptoir et clignote cinq fois à son arrivée (`.au-comptoir`, panneau.css). C'est la consigne qui
  attire l'œil, jamais la bonne assiette. Les boutons d'aide et le mot de Plume restent en haut.
- *Leçon : un panneau qui cache celui qui parle montre son visage* (Jérémie, 26/12 : « il n'y a pas de client ? »). Le client
  est derrière le panneau des sacs : `composerSomme` et `rendreMonnaie` prennent `client` (nom, portrait). Portraits légers :
  `outils/portraits.cjs <nom>`, réduits à 160 px en `modele/portraits/<nom>.jpg` (les `.png` partent tous dans le plan de la nuit).
- *Leçon : rejouable ne suffit pas, il faut que cela se voie* (Jérémie, 26/12 : « qu'on puisse rejouer la boulangerie, comme le
  théâtre »). Rosalie redemande à chaque arrivée chez elle dès qu'un goûter a été servi ; sa boutique
  entière se touche, comme la façade du théâtre. Et une partie FABRIQUÉE par la page (`#promenade`, après la tempête) n'a pas
  joué tous les moments : une condition sur `etat.joues` y ferme un jeu sans le dire. L'essayer aussi là. Servir ne rapporte
  jamais de gemmes, seulement une gourmandise ; le timbre, une fois. Robot : `jouer-boulangerie.cjs rejouer`.
- *Leçon : qui rejoue est à l'aise, le calcul monte* (Jérémie, 26/12). Trois goûters écrits à la main, puis des commandes tirées
  au sort dont les sommes grandissent (7 à 12, puis 10 à 19) et des sacs de vingt : `gouter-commandes.ts`. Le rang fixe le tirage.
- *Leçon : varier les nombres ne suffit pas, il faut varier la situation* (Jérémie, 26/12 : « à chaque fois rendre la monnaie »).
  Un client change d'avis quand son plateau est prêt (il enlève, ajoute, échange : second billet, le plateau reste garni), un
  autre n'a pas assez, deux amis paient la moitié. La monnaie revient une fois par goûter au plus (`PROGRAMME`).
- *Bogue trouvé au passage* : `revenirEnVue` prenait le lacet de Plume pour sa profondeur et la posait dans la fontaine.
- *Laissé de côté* : la farine qui manque et les crêpes de châtaignes (voie des castors) ; cette page ne connaît pas
  encore la voie choisie au pont.

Bilan. Généralisé : inviter et rendre un habitant, `obstaclesDes` (tableau.ts), les objets qui volent d'un point à
l'autre (`objets-volants.ts`), les flèches de personne en personne. Propre à la scène : la boutique et son comptoir, les
gourmandises, les plats. Le plus cher : la mise en scène d'une petite pièce (pieds dans la marche, queue dans le four,
doigts dans le comptoir). Méthode : poser d'abord les personnes, passer la sonde, et seulement ensuite placer les meubles
autour d'elles.

### Le jardin des mots, les rêves de Lucien, le bateau de papier (lot JA5, 22/12) : jeux annexes 6, 19 et 23

Essais : `tournee.html#annexe=jardin | reves | bateau-papier` (`&annexes=neuf` : registre vide). Robot :
`outils/jouer-jardin.cjs jardin|reves|bateau|recroiser` (`--pixel7`) ; au port et en mer : `outils/jouer-bateau.cjs --papier`.

- **Une collection « mot → objet »** (`mots-objets.ts`) : treize mots des dictées, chacun en deux genres, le vrai et la
  plante (`objetDuMot(mot, genre)`), et leurs images (`images`). Un test vérifie que chaque mot est dans les dictées et a sa
  réplique au jardin et chez Lucien : un mot de plus se dit à un seul endroit, le test réclame le reste.
- **Choisir par l'image, puis écrire** (`image-mot.ts`, trois jeux s'en servent) : trois images, « D'autres images »,
  jamais le mot écrit ni dit avant que l'enfant ait choisi. Arrêter l'écriture ramène aux images.
- **Recroiser un objet d'une page à l'autre** (`Passage`, `bateau-papier.ts`) : la page donne un chemin sur l'eau, un moment
  où Plume est libre, et une ligne dans sa boucle. À marée basse (`fond`), il se pose sur le sable, et flotte quand l'eau
  monte.
- **Un toucher dans l'image qui ouvre un panneau** : au doigt, le « clic » qui suit le toucher tombe sur le panneau et choisit
  une carte sans qu'on l'ait voulu. Attendre 350 ms avant de l'ouvrir. (Vu par le robot `--pixel7`, jamais à la souris.)
- **Une vue large après une vue de près** : `voirTout` part de la caméra du moment. `revenirEnVue` attend donc que le recul
  soit fini, même quand Plume est déjà à sa place (le Capitaine sortait de l'image après un « Une autre fois »).
- **Deux rangs de plantes** : juger le jardin PLEIN et GRAND, pas vide. Il a fallu surélever le rang du fond (0,62), décaler
  ses places entre celles de devant vues depuis l'œil, et regarder de plus haut quand on y va.
- **Placer un lieu annexe sur la carte avant de le dessiner** (`src/ile-plan.ts`). Le jardin était « derrière la poste » avec
  un ruisseau : Jérémie a cru à une deuxième poste, puis a vu que l'eau aurait traversé le village. Il est maintenant hors du
  village, au bord du chemin du moulin, où le ruisseau rejoint la rivière ; une remise en planches, aucune maison.
- **Lucie et Lucien habitent à dix mètres** : un fondu l'amène près de lui, un autre la ramène ; on ne la fait pas marcher.

Bilan. Généralisé : la collection, le choix par l'image, `Passage`. Propre à la scène : le relief du jardin, le muret, la
bulle. Le plus cher : les treize objets en deux genres et le relief du ruisseau. Les graines sont sans limite pendant
l'essai (`graines()`, `jardin.ts`) ; dans le vrai jeu, une dictée gagnée en donnera.

### Les objets trouvés et la carte postale (lot JA4, 22/12) : jeux annexes 12 et 18, à la poste

- *Jouer* : `tournee.html#annexe=objets-trouves&annexes=neuf` et `#annexe=carte-postale&annexes=neuf`. Milo vient tenir
  l'étagère quand la rue a eu ses cinq lettres : on lit une petite annonce, on touche l'objet, son propriétaire entre, le
  reprend et le porte partout ensuite. Barnabé propose une carte : un ami, une image, une phrase à remettre dans l'ordre,
  deux mots des dictées ; elle s'accroche à son mur, et l'ami a répondu à la prochaine arrivée à la poste.
- *Fichiers* : `objets-trouves.ts` et `.textes.ts`, `trouves-objets.ts` (étagère, objets, `habillerTrouvailles`) ;
  `carte-postale.ts` et `.textes.ts`, `cartes-murales.ts`. Traces : `objets-trouves {rendus, tour}`,
  `carte-postale {cartes: [{a, image, recu}]}`. Robot : `outils/jouer-poste-jeux.cjs trouves|carte|soir`.
- *Leçon : regarder ce que le personnage porte déjà avant d'inventer ce qu'il a perdu.* Le bonnet de Lucien (l'exemple du
  document) est modelé sur lui : il ne peut pas être sur l'étagère. Chaussettes, lunettes, hélice, montre et collier vont
  là où rien n'est modelé.
- *Leçon : un objet touchable a une boîte d'au moins 30 cm.* Sur une étagère, une ZONE par case (`trouves#lunettes`).
- *Leçon : le plan large d'une pièce garde l'angle du plan d'avant.* Une vue sans 7e nombre ne rend pas le grand angle :
  `planLarge()` (tournee.ts) le redonne ; après un plan serré, Milo et le mur sortaient de l'image sur tablette.
- *Leçon : à la poste, proposer AVANT « Ta tournée est finie ? »* : après, c'est le soir. La question revient ensuite.
- *Laissé de côté* : les cartes et l'étagère ne se voient que dans la poste de la tournée, pas dans le quartier général
  ni l'enquête ; la maison des compagnons (vrai jeu) n'est pas touchée. Les objets portés se voient dans toutes les pages.

Bilan. Généralisé : `rentrer(id)` (un seul invité s'en va), `toucherZones` (boulangerie et poste), `planLarge`. Propre à la
scène : l'étagère, le mur, les cinq objets. Le plus cher : cadrer Plume, Milo et celui qui entre sans que l'un cache
l'autre. Méthode : placer d'abord les trois personnes en angle vu de la caméra, puis les meubles.
- *Montrer celui qui parle, dégager la sortie* (Jérémie, 22/12) : Milo était déjà là, planté devant la porte. Celui qui se
  présente la première fois ENTRE sous nos yeux (`miloArrive`), puis se tient hors de la ligne entre la caméra et la
  sortie (contre le comptoir). Une porte qu'on voit reste touchable même quand un choix attend en boutons : elle vaut
  « Pas encore » (`option:pas-encore` dans scene/poste.lieu.json).

### La bulle, la sacoche et la notice : un seul modèle (lot CR8 de la critique, 22/12)

- **La bulle** (`src/bulle.css`) : en haut à gauche dans toutes les pages, le récit en petit dessous. Une page pose
  `#tri-haut > #bulle` et ne redéfinit ni place ni forme. `tri.css` et `nuit.css` l'importent.
- **La sacoche** (`src/sacoche.css`, importé par `src/sacoche.ts`) : en haut à droite, même écriture pour un nom ou une
  adresse. Elle donne sa largeur à la page (`--sacoche`, 0 si elle est cachée) : la flèche ▶ de la rue et la bulle
  s'écartent d'elle, quel que soit le nombre de lettres. Tout nouvel élément posé à droite s'en sert.
- **La légende d'un geste** (`legende`, `src/pilote.ts`) est en bas, entre les boutons : le haut est à la bulle.
- **Une liste à lire** s'écrit dans la fiche avec des retours à la ligne (`\n`) : `plaque` (`src/etiquette.ts`) les garde,
  serre les lignes et aligne les numéros ; l'écran aussi. Un texte sans retour à la ligne est écrit comme avant.
- **La rivière la nuit** : au téléphone, le milieu de Plume tombait sous les boutons du bas (« Lève la lanterne » ne se
  touchait qu'à moitié, le robot de la nuit s'arrêtait là) : visée de la vue `branche` corrigée. Ce qui se touche ne doit
  jamais tomber dans le coin des boutons.
- Lien ★ **pas reconstruit** dans cette branche (`node outils/lien.cjs` à la réunion).

### Tout écrit à lire se lit de près (lot CR1 de la critique, 22/12)

Mesuré sur le lien ★ à 915 × 412 : les mots du casier, des fagots, des piquets, du poteau et du baromètre faisaient 6 à
19 points de haut. L'enfant devinait au lieu de lire.

- **La règle : à 915 × 412, un mot à lire fait 28 points de haut au moins** (du haut du « l » au bas du « p »). Sinon il se
  lit de près avant qu'on puisse répondre. `src/lisible.ts` mesure (`SEUIL`, `hauteurEcran`, `ecrits`) ; chaque robot le
  vérifie avec `outils/lire-de-pres.cjs` (`await lisible(p, page, combien, 'le casier')`), qui échoue sous 28, ou si un mot est
  coupé par le bord de l'image ou caché par la barre.
- **Commun : `src/choix-de-pres.ts`.** `Lecture` montre UN écrit ; `ChoixDePres` montre TOUS les mots d'un choix, là où ils
  sont : `ouvrir(mots, { cacher, avec, marges, duree, revenir })`, `touche(rayon)`, `fermer()`. La caméra se met de face,
  les personnages s'effacent, et si les mots restent trop petits ils grandissent TOUS du même facteur. Rien ne désigne la
  bonne réponse. « ◀ Revenir » rend la vue large, d'où l'on peut se rapprocher.
- **Même taille pour des mots en concurrence** (`famille`, dernier paramètre d'`ecrire` et de `plaque`) : sans elle, le mot
  court remplissait sa plaquette et sortait du lot (« saule », la bonne réponse, était le plus gros).
- **Un nouvel écrit** : `LECTURE=/tmp/x.json node -r ./outils/espion-lecture.cjs outils/jouer-X.cjs --taille 915x412` joue
  le robot et note la plus grande hauteur de chaque texte du décor.
- *Leçons* : un bras de poteau vu de dos ne se lit pas, tous les mots se posent du même côté ; une étiquette qui luit
  délave son encre (`emissiveMap`) ; les gros boutons ronds et la barre mangent les bords, d'où `marges` ; une aiguille ne
  doit pas barrer le mot qu'elle montre ; mesurer la hauteur ne suffit pas, un mot énorme peut sortir de l'image (« forêt », vu
  seulement sur la capture) ; un écriteau agrandi déborde de la vue faite pour sa taille, on recadre pour lui.
- **L'écriture attachée** (Jérémie, 22/12, le baromètre) : jamais un mot entier en majuscules attachées, il devient illisible ;
  on l'écrit en minuscules, entre guillemets, comme sur l'objet à comparer (« tempête » au cadran). Ses lignes ne se touchent
  pas : `plaque` règle le pas sur les queues et les traits hauts des lignes voisines ; en CSS, `line-height: 2.4`.
  `insecable` garde « et ! avec leur mot.
- *Laissé petit, ce n'est pas un défi* : le panneau du village (9 à 12 points) et les enseignes (8 à 9).
- *Propre aux scènes* : le poteau et le baromètre se referment au toucher pour laisser voir la réaction de Plume ; au
  grenier, le morceau tenu se range à côté du cadre. Le plan de la nuit relève du lot CR3.

### Un objet vu de près est net (lot 8 du tour des graphismes, 26/12)

Mesuré en jouant à 915 × 412 : combien de points de l'image de l'objet par point d'écran (1 : net ; sous 0,3 : flou visible si un bord
est PEINT ; une forme d'une seule couleur reste nette à toute distance). Le vrai flou : la poste (0,1), le casier de tri, la carte d'indice.

- **D'abord fabriquer le bord, pas agrandir l'image.** Une case, un tiroir, une plaquette dessinés en vraies planches sont nets de
  tout près et ne coûtent aucun point d'image. Commun : `atelier/objets/_casier.py`, `cases(...)` (meuble à cases CREUSES : le casier
  de tri et les casiers du mur) ; `Objet.volume(...)` garde le bloc plein pour les contrôles de gestes (mêmes volumes qu'avant).
- **Ensuite `o.nettete(cachee)`** (`ouvrage.py`) : les formes d'une seule couleur et les faces que personne ne voit prennent un quart de
  la finesse, la place va à ce qui est dessiné. Seulement après, agrandir (`image=`) : nos aplats se compriment très bien, mais une image
  de 2048 prend 16 Mo de plus sur la carte graphique qu'une de 1024 : une seule par tableau, pour la pièce entière.
- **Résultat** : mur de la poste 0,17 → 0,53, panneau des suspects 0,84 → 1,49 ; + 35 Ko environ à lire pour cinq objets.
  `plaque` : une ligne de plus de 30 cm s'écrit sur 1024 points (la pierre de la cloche).
- *Leçons* : un seuil de peinture posé juste sur une face la mouchette (garder 2 à 3 mm) ; un meuble creusé montre ce qui le traversait (le
  liège derrière les casiers : `fond` plus épais) ; un paquet dans une case du mur, jamais dans le casier du défi (il désignerait).
- *Laissé* : la roche des grottes, les buissons, le train, les fagots (aplats ou taches douces : pas de flou visible).

### Ce que Plume montre passe devant ce qu'elle porte (22/12, retour de Jérémie : la barbe cachait la lettre violette)

- **`SortirMontrer` (`src/sortir.ts`) mesure les pièces portées** (`devant()` : leurs vrais sommets, à la verticale de
  l'étiquette, manches exceptées) et avance la chose juste assez (`degager()`). Bras au bout de sa portée : la chose pivote
  autour de la main. Aucune liste d'objets : un nouvel accessoire est pris en compte tout seul ; sans rien devant, la pose
  ne change pas. La caméra suit (elle vise la face de la lettre).
- **Contrôle** : `node outils/lettre-tenues.cjs <pages> <images> [tenue;tenue…]`, les objets un par un ou des tenues
  composées. Avant : 10 objets sur 76 devant la lettre (jusqu'à 48 mm, la collerette) ; après : aucun.
- Robot de l'arrivée à 915 × 412 : la farce « crabe » ne s'éclaire pas au survol, déjà vrai avant ce lot (à 1280 × 720, tout passe).


### La fin d'une journée : gemmes, casquette, carnet de la fête, gazette (22/12, lot CR4)

Demande de Jérémie : « une belle récompense » à chaque fin de journée, un vrai moment et pas un compteur.
- **Le moment** (`src/fin-journee.ts`, commun aux trois journées) : `await finDeJournee({ jour, etat, dire, vite, muet })`.
  L'image de la journée, le coffre qu'on touche (il s'ouvre seul après un moment), les gemmes qui volent vers la bourse
  (10, 15, 20), le cadeau s'il y en a un, puis les quatre cases du carnet. Chaque écran attend « Continuer ».
  Payé UNE fois par partie (`fin:<jour>` dans les `vus` des annexes) ; `oublierLesJournees()` au départ d'une partie neuve.
  Une journée de plus = une entrée dans `GEMMES_DE`, une image dans `src/attente/`, un texte dans `fin-journee.textes.ts`.
- **Le carnet** (`src/carnet.ts`) : ce que la journée apporte se CALCULE depuis l'état du moteur ; les journées d'avant sont
  une trace du registre, et tout ce qui n'est pas d'une journée d'avant y est ignoré (reste d'une autre partie). Plume dit
  ce qu'il faut pour la fête, puis à chaque case POURQUOI elle se remplit (`POURQUOI`, fin-journee.textes.ts) ; toucher
  la case le redit. Une trouvaille de plus = une entrée dans `TROUVAILLES` et sa phrase (le compilateur la réclame).
- **La casquette** : `recu:casquette` dans les `vus`. `tenueDeLHistoire` (src/vestiaire.ts) la pose dans toutes les pages
  d'après, à la place du chapeau du jeu ; un chapeau choisi depuis au vestiaire l'emporte. `avantLaCasquette()` dans les
  pages d'avant (arrivée, tri, tournée). Le vestiaire du JEU la reçoit en s'ouvrant (`src/state/adventureGifts.ts`) :
  l'aventure n'écrit toujours jamais `plume.save`. Un objet offert (`gift`) ne s'achète pas et ne sort d'aucun coffre.
- **La gazette** (`src/gazette.ts`) : `lireGazette` puis `choisirImage`, une question en images. Les images sont prises dans
  le jeu. La gazette 2 peut s'en servir telle quelle.
- **Le soir à la poste** : après « Là-haut », les papiers rapportés vont au tableau (geste `papiers`, issue `papier:case`),
  un bruit monte du plancher, et la dernière image reste derrière « À suivre ».
- **Robots** : `jouer-fin-journee.cjs` (récompense, gazette, casquette, sauvegarde intacte) ; `fin-journee-robot.cjs` donne
  aux autres robots `passerLaFin`, `lireLaGazette`, `mettreAuTableau`.

Bilan court. Généralisé : le moment de fin, la question en images, le cadeau de l'aventure au vestiaire du jeu. Propre à la
scène : le soir au tableau d'enquête. Corrigé à la source : `minDistance` de la caméra (0,4 m) empêchait de lire un papier de
près dans enquete.html, la lettre violette comprise : toute page où l'on lit de près met `R.orbit.minDistance = 0.12`.
Le plus coûteux : les robots, qui connaissaient chaque fin par cœur. Méthode : regarder la planche des captures en 915 × 412
AVANT de fusionner ; les tailles mesurées étaient bonnes, le coffre vide et la casquette trop grande ne se voyaient qu'à l'œil.

### Raccorder les tableaux : partir ailleurs et revenir (lot CR7, 22/12)

Critique du jeu : les grottes, le bateau des loutres et les deux lettres de la rive est existaient sans que l'histoire y mène.

- **Une page dit où l'on va, `jouer.ts` décide de la page.** `signalerFin({ vers: 'grottes' | 'bateau' | 'riviere' | 'rive-est' | 'nuit', … })`.
  Un lieu nouveau = une branche dans `suite()`, une image d'attente dans `LIEUX`, une phrase dans `attente.textes.ts`.
- **On peut revenir.** `jouer.ts` garde le tableau quitté AVEC son point de reprise (`pontQuitte`, écrit aussi dans la partie) :
  au retour, le pont repart de ce point, rien n'est perdu. Aujourd'hui pour le pont seulement ; à rendre commun au deuxième besoin.
- **Ce que l'enfant a déjà reçu se vérifie, il ne se suppose pas.** Barnabé donne maintenant les deux lettres le soir (deux
  effets dans CHAQUE option du choix : le vérificateur refuse un effet entre une réplique et son choix) ; la rive est les
  donne encore si une vieille partie ne les a pas.
- **Chaque piste ouverte a sa relance, chacune son tour** (`pistes`, `tourDePiste` de pont.ts) : le grenier, la passe, la berge,
  les grottes, le port. Avant, seule la première était dite, et la troisième voie du pont restait introuvable.
- **Dégager un sentier sans déplacer la forêt** : filtrer APRÈS `semer` (`horsSentier`). Changer la condition donnée à `semer`
  change le tirage et déplace tous les arbres du décor.
- **Un personnage perché se cadre avec ce qu'on touche.** Chevrette, tout en haut (4,7 m), sortait de l'image quand Plume posait
  la pomme. Elle attend sur le deuxième rocher, et la vue tient la pierre plate ET elle : essayer au format 915 × 412.
- Propre à la scène : panneau et sentier des grottes. Le plus coûteux : placer ce sentier dans une rive déjà pleine.
- Le sentier des grottes ne s'ouvre qu'après la dispute (avant, la vue de l'arrivée le laisse hors de l'image au téléphone).
- Robots : `jouer-pont --voie GR` (sentier des grottes) et `--voie PO` (le port) ; allers et retours dans `jouer-suite`.

### La pause : figer la page entière par son horloge (22/12, Jérémie : « un moyen discret mais possible de mettre pause »)

- **Ce que l'enfant voit** : toucher l'image, ou bouger la souris, montre un petit II en bas à droite ; il s'efface en trois
  secondes. II fige tout, un gros ▶ repart au même endroit. Le toucher qui montre II arrive aussi au jeu (coup d'ailes,
  farce) ; le toucher sur II ou ▶ n'y arrive jamais.
- **Généralisé** (`src/pause.ts`, aucune page touchée) : vite.config.ts l'écrit dans l'en-tête de CHAQUE page, avant son
  programme. Il tient `performance.now`, `requestAnimationFrame`, les minuteries, les sons, la synthèse et les animations de
  style ; la page du dessus fige aussi ses cadres (jouer → nuit → qg). Une page nouvelle a donc la pause sans rien faire.
- **Règles** : l'heure se lit par `performance.now`, jamais par `Date.now` (la vraie heure ne s'arrête pas) ; le coin en bas à
  droite (60 points) reste libre ; un écran qui attend un bouton le met dans `#carte` (II n'y apparaît pas).
- **En pause, la maison et le plein écran répondent** (Jérémie, 22/12) : ils passent au-dessus du voile (`#outils #maison`,
  `#outils #plein`) ; « Réentendre » et les autres attendent la reprise.
- *Leçons* : un son arrêté sur sa dernière note se rejouait depuis le début à la reprise (il est désormais tenu pour fini) ; un son
  coupé avant d'être parti rend une erreur, qui faisait parler la synthèse à sa place ; l'écran tourné en pause vide la
  toile, donc on redessine sans avancer l'heure ; la pause de la synthèse ne marche pas sur Android : on coupe et on redit.
- Robot : `node outils/jouer-pause.cjs [--souris] [--tableau nuit --plus '&voie=A']`.
- *À essayer sur un vrai appareil* : la reprise du son sur iPhone et la voix du navigateur sur Android.

### Les cadrages au téléphone : assez grand, à portée de doigt, couché (lot CR5, 22/12)
- Critique du jeu : « Plume et ce qui se touche font quelques points ». Jérémie : « travailler sur le mode paysage sur
  téléphone et le forcer, peut-être pour tout le jeu ».
- **La règle** (téléphone couché, 915 × 412, quand l'enfant peut toucher) : Plume fait au moins **un sixième** de la
  hauteur de l'image ; ce qui se touche fait au moins **48 points** dans sa plus grande dimension ; rien ne se tient
  devant l'action. On rapproche l'œil, on n'efface pas le décor.
- *Généralisé* :
  - `src/serrer.ts` (calcul seul, essai `npx tsx outils/serrer-essai.ts`) et `Camera.repos` : sur un écran de moins de
    480 points de haut, l'œil avance de lui-même, dans la même direction, juste ce qu'il faut pour que Plume soit assez
    grande et que tout ce qui se touchait reste dans l'image, au-dessus des boutons écrits. Un décor sur le passage :
    il avance moins. Aucune page n'a de seconde vue à régler. `cam.suivre` : la caméra accompagne Plume dans un long
    trajet. Une page qui compare sa vue à une autre lit `cam.demandee()` (la vue voulue), pas `cam.vue()`.
  - La marge du doigt (`Navigation.aCote`) : au doigt seulement, un toucher à moins de 24 points d'une cible la prend,
    après l'utile et les farces. C'est elle qui rattrape une petite chose lointaine (la longue-vue de la halte).
  - `outils/espion-cadrages.cjs` mesure aussi au repos sur un petit écran (« AU REPOS » : hauteur de Plume, cibles trop
    petites ou hors de l'image, une image de chaque) ; `ESPION_REPOS=1` : seulement cela, bien plus léger.
  - La page `jouer.html` se couche d'un quart de tour quand le téléphone est debout et ne sait pas se verrouiller
    (iPhone) ; ailleurs, plein écran et verrou paysage. Robot : `node outils/jouer-debout.cjs`.
- *Dans le jeu* (`src/`, hors de cette chaîne) : `engine/paysage.ts` et `components/Paysage.tsx` : « Jouer » passe en
  plein écran couché ; un téléphone debout voit « Tourne ton téléphone ! » (et peut rester debout si l'appareil ne sait
  pas se verrouiller). Le niveau et la dictée tiennent en deux colonnes sur 412 points de haut.
- *Propre aux lieux* : une vue `jeu` à l'alpage, à la forêt et à l'observatoire (la vue large reste pour l'arrivée) ;
  des zones de sortie rapprochées (alpage, forêt, observatoire, halte, lisière) : plusieurs étaient hors de l'image,
  même sur ordinateur ; la coccinelle et le papillon de la halte, trop en avant, passés près du poteau.
- *Ce qui a coûté* : trop serrer fait perdre le lieu et ses farces (0,3 de la hauteur : trop ; 0,2 suffit) ; garder
  toutes les farces ramène au plan large plein d'herbe : une farce au bord n'est gardée que si elle ne coûte presque
  rien. La boîte de Plume projetée la grandit d'un tiers : sa hauteur se mesure au milieu d'elle.
- *Pour un nouveau lieu* : régler la vue sur ordinateur, poser les sorties et les farces dans cette vue, puis lancer son
  robot en `--taille 915x412` avec l'espion. Les mots à lire de près : lot CR1 (`choix-de-pres.ts`).

### La caméra fixe (23/12, Jérémie : « trop compliqué pour un enfant […] verrouiller la caméra pour l'instant »)
- L'enfant ne tourne plus la vue, ni au doigt, ni à la souris, ni à la molette. Le jeu la déplace toujours lui-même (suivre
  Plume, s'approcher, changer de vue), et les flèches écrites (◀ ▶ dans la rue) restent.
- **Pour la rendre** : `CAMERA_FIXE = false` dans `src/rendu.ts`. Pour un seul essai : `#camera=libre` dans l'adresse. Une
  page d'atelier ou de décor, et le vestiaire (on y tourne la mascotte pour voir son dos), l'écrit : `<html data-camera="libre">`.
  On coupe `enableRotate` et `enableZoom`, pas `enabled` : les gestes tenus (corde, aiguilles) s'en servent.
- **Ce que cela impose** : tout ce qui se touche doit être dans l'image, ou à un bouton écrit de là. L'espion des cadrages
  (`ESPION_REPOS=1`) le dit maintenant à toutes les tailles d'écran, avec ce qu'un bouton cache. Les vues de près (« ◀ Revenir »)
  y sont signalées à tort : regarder l'image. Un CHEMIN hors du cadre garde son rond au bord de l'écran (navigation.ts).
- Trouvé ainsi : deux des cinq boîtes de la rue étaient hors du plan large, sans flèche tant qu'aucune lettre n'était
  choisie ; et, une lettre en main, rien ne ramenait au plan large, d'où l'on repart vers la place (« ◀ Voir toute la rue »).
- De près devant les boîtes de la rue, les ronds dorés des chemins se cachent (`nav.reperes.caches`, comme quand on lit un écrit
  de près) : ils passaient sous les flèches ◀ ▶ ; ils reviennent au plan large.
- Essayer la livraison tout de suite : `jouer.html#tableau=tournee&seulement&livrer` (rue de Mirabou, les trois lettres de
  Barnabé en main ; rien n'est gardé, ni la partie ni le registre des jeux). Robot : `node outils/jouer-livrer.cjs`.
- Robot : `node outils/jouer-camera-fixe.cjs [--doigt]` (tirée, elle ne bouge pas ; libre, elle bouge).

### L'ambiance sonore et la musique (22/12, Jérémie : « des scènes avec des grands silences »)

Né sur la traversée et le port ; étendu le même jour à tous les lieux après son avis (« la musique du port c'est bien aussi »). Le mélangeur est dans `src/ambiance.ts`, une page n'écrit que ce qu'elle veut entendre :
- `son.fond({ mer: 0.5 })` : le lieu (boucle sans couture, fondu d'un lieu à l'autre) ; `son.semer([...])` : une mouette de temps en temps ; `son.bruit('accoste')` : un geste vu à l'écran ; `son.musique('musique-arrivee')` : une fois, aux grands moments seulement ; `son.calme(true)` pendant une lecture (plus de musique, fond très bas) ; `son.image(dt)` dans la boucle.
- Sous une voix, le fond et la musique baissent d'eux-mêmes. Le bouton 🎵 de `jouer.html` coupe la musique et l'ambiance, jamais les voix ; il n'apparaît que si le tableau a une ambiance. La pause (`src/pause.ts`) arrête et reprend le son sans rien brancher.
- Les fichiers sont dans `apercus/prologue/sons/` (`lien.cjs` n'y touche pas), avec leur origine dans `LICENCES.md`. Refaire : `python3 outils/sons/musique.py|bruits.py|nature.py apercus/prologue/sons`. Un nouveau son vient de FSD50K (une licence par son, téléchargement direct ; Wikimedia Commons refuse vite les téléchargements) : garder CC0 ou CC BY, et l'écrire dans `LICENCES.md`.
- Pièges : lire un son par `fetch`, jamais par une balise `<audio>` branchée au mélangeur (githack renvoie les fichiers ailleurs : elle serait muette) ; un mp3 ne boucle pas proprement (blanc aux bouts), d'où le recouvrement ; l'iPhone ne permet le son que DANS un toucher (`plumeSon`, appelé par le bouton de `jouer.html`).
- Robot : `node outils/jouer-son.cjs [--pixel7]`, le seul qui joue son ouvert (2 minutes). Il vérifie les volumes, pas la beauté : c'est une oreille humaine qui juge.
- **Les autres lieux** : une seule table, `src/ambiance-lieux.ts` (`LIEUX_SONORES`, par identifiant de lieu des fiches, avec un moment si besoin : `village.poste@nuit`). Une page de plus : `const son = new SonDesLieux({ muet, parle, lieu, defi })` et `son.image(dt)` ; le reste (fondus, grillon du soir, silence pendant une lecture ou un jeu annexe, page dans une page) est commun. Un lieu de plus : une ligne dans la table.
- **Un module ou une page de lieu sans ambiance à elle** (fin de journée, luge, éclairs) demande `musiqueIci`, `bruitIci` ou `tonner` : ils trouvent celle de la page, ou de la page du moteur au-dessus. `signalerFin` éteint le son en douceur avant de partir.
- Musiques : traversée, arrivée, départ dans la tempête, vol plané, luge, fins de journée ; la flûte de Pépin s'arrête net quand il voit Plume. Le tonnerre suit l'éclair vu, toujours au loin.
- Pièges : la boucle d'une page tourne avant que la partie soit prête (`etat?.`) ; 🎵 est un troisième rond en bas à gauche, il couvre ce qui comptait sur deux (`#flottants`, `#outils` de la nuit : 168 points ; le plan de la nuit cache 🎵 le temps qu'il est ouvert : `son.bouton(false)`) ; la cloche des grottes se compte à l'oreille : ni goutte ni merle à ce moment (`defi`).
- Robots : `node outils/jouer-son-lieux.cjs [tableau…]` (son ouvert, huit tableaux) ; `jouer-nuit` et `jouer-montagne` vérifient les musiques et le tonnerre au fil de l'histoire ; `npx vitest run --root . src/ambiance-lieux.test.ts` : aucun lieu muet, aucun fichier ni licence manquant.

### L'île entière, vue du bateau et sur la carte (22/12, Jérémie : « même dessin et bonne position », « respecte un peu plus les échelles »)

L'île de l'ouverture n'est plus une esquisse à part : ce sont les vrais lieux du jeu en petit, à leur place. La carte de l'île est la
même île, photographiée d'en haut. Rien n'est dessiné deux fois.

- **Un seul plan** : `src/ile-plan.ts` (côte, collines, replats, voie, chemins, bâtiments, noms), en vrais mètres, dans le repère de la
  rive ouest (pont du moulin en 0, 0). La rivière et la montagne viennent de `riviere-relief.ts`. Un lieu qui bouge ou un lieu
  nouveau : on change le plan, l'île et la carte suivent.
- **Les bâtiments** : `npx tsx outils/miniatures.ts` prend les vrais modèles (`modele/objets/*.glb`), lit leur image, met la couleur aux
  points et simplifie : 31 objets en un fichier de 0,4 Mo (`modele/ile/miniatures.glb`). Un objet refait dans l'atelier : relancer l'outil.
- **L'île** : `ile-relief.ts` (hauteurs, couleurs, ombres) et `ile-monde.ts` (`monterIle`, `monterMer`), échelle 1 m = 20 cm ;
  rivière, cascades, écume, fumées, petit train, lanterne qui hésite. Page seule pour régler : `PAGE=ile npx vite build`, `ile.html`.
- **La carte** : `node outils/carte-ile.cjs <dossier> [--controle]` ; le texte (décidé, à décider) est dans `outils/carte-ile.modele.html`.
- **Échelles** : le terrain est au mètre près ; les bâtiments et les arbres sont grossis d'environ une fois et demie (`GROS`), sinon le
  village n'est qu'un point vu du bateau. Exceptions dans le plan (`k`) : phare, hutte, grottes. Le village et le port sont des décors
  séparés dans le jeu : leur place vient du plan, pas d'une mesure.
- *Généralisé* : l'outil des miniatures ; la mer jusqu'à l'horizon (`monterMer`), un dégradé d'anneaux sans bord visible.
- *Propre à la scène* : le relief de l'île et le sommet (le jeu n'en montre jamais l'ensemble).
- *Leçons* : de loin, la couleur se donne aux points et non aux triangles (sinon plages et chemins en dents de scie) ; un modèle allégé
  range ses points en entiers, on les remet en flottants avant de les transformer ; l'éclairage à facettes, lui, reste ; un repère qui
  passe derrière des personnages qui parlent distrait (bouée déplacée) ; des taches sombres sur une neige font vite un visage.
- *Limites* : le pont est toujours montré cassé.


### La nuit de tempête simplifiée (lot CR3 de la critique, 22/12)

Décisions de Jérémie : cinq aides, les trois lieux où Plume va, l'alpage et l'observatoire annoncés par Margot, un mot
très court par aide ; Bérénice s'abrite à la poste et aide.

- **Le plan de la nuit** (`src/plan-nuit.ts`, `.css`) n'est plus un mur à pions en 3D : c'est une table écrite, posée
  sur l'image, dessinée pour 915 × 412 et mise à l'échelle d'un bloc (`transform: scale`). Trois lieux en grand (titre,
  appel à lire), cinq portraits en bande en bas comme la sacoche, le mot de l'aide tenu sur une ligne. On touche un
  portrait puis un lieu ; rien ne dit où va qui. Le plan du mur reste dans le décor : le toucher rouvre la table.
- **Ce qui se lit se mesure** : le robot (`outils/jouer-nuit.cjs`, `mesure`, `lisible`) refuse au téléphone un texte à
  lire sous 28 points ou hors de l'écran, et un portrait sous 48 points. À reprendre dans tout robot de page à lire.
- **Un défi sous condition dans un moment** (`{ t: 'defi', defi, si? }`, noyau) : la nouvelle de Margot dépend du plan choisi.
  La voix ne la lit pas : la page l'écrit sur un papier (`#ecrit-nuit`) et les boutons du choix se posent dessous.
- **Un message a un destinataire et une réponse** (Jérémie, 23/12 : « ce n'est pas clair que c'est à Plume d'y aller ») : le
  porteur dit pour qui est le message et pourquoi il repart, il sort AVANT qu'on lise, puis le héros dit « C'est à moi ».
  Le lieu à toucher est celui qu'on a lu (`lieuDeLaNouvelle`) ; un autre lieu fait relire, sans rien perdre ni désigner la
  réponse. Une seule phrase (« On a besoin de toi au port ! ») : le lieu est ce qu'il y a à lire.
- **Ne pas redemander ce qui est fait** (« c'était pas déjà fait ? ») : le plan ne se rouvre plus après chaque veille. Barnabé
  propose de changer l'équipe seulement quand Plume est allée au lieu sans que cela suffise (`tempete.manque`), et Margot
  envoie d'abord là où l'équipe ne convient pas, pour qu'il reste une veille où la corriger.
- **L'équipe à l'image** (`src/equipe.ts`, commun aux trois lieux dès le départ : le besoin était triple) : les aides
  placées se chargent à la demande, se posent sur des places données par le lieu, sous une lumière chaude ; chaque lieu
  a une vue `equipe` où on les voit avec Plume. `src/equipe-nuit.ts` ne tient que la liste des modèles de la nuit.
- **La nuit moins noire** : option `lueur` de `Meteo` (`src/meteo.ts`) : le lieu dit combien de jour il garde la nuit.
- **Une légende à lire** : `legende(texte, true)` (`src/pilote.ts`) l'écrit en haut, en grand, sur des lignes égales ;
  la légende d'un geste reste petite, en bas (CR8).
- **La gazette du matin** se joue avec `src/gazette.ts` (CR4) : deuxième emploi, rien à refaire ; les trois images sont
  de petits dessins de la page.
- **Propre à la scène** : les places et les vues de chaque lieu ; Bérénice (seuil, puis au chaud) et son châle de nuit
  ocre (`outils/peau-de-nuit.py`, pour ne pas vendre la lettre violette) ; `#berenice=0|1` dit à la page si Plume l'a
  déjà vue aux grottes (le lien le donnera, branche 9sz0uy).
- **Pièges** : la bande du bas laisse 112 points à gauche quand le lien enchaîne (ses deux ronds) ; un groupe chargé à
  la demande ne s'anime qu'une fois tous ses modèles lus ; la hauteur du pont du ponton n'est pas celle du terrain.
- **Limites** : les répliques nouvelles (18 à 48, 62) n'ont pas de voix enregistrée ; « près du poêle » est dit mais la
  poste n'a pas de poêle ; `qg.html` seule montre encore l'ancien mur à onze pions.
- **Dire le but avant de donner la main** (retour de Jérémie, 22/12 : « on explique que c'est une création d'équipe pour
  gérer les dégâts ? Je n'ai pas l'impression », puis « on me dit de filer par la porte, mais je ne sais pas où je vais ») :
  avant le plan, Barnabé dit le but en deux phrases (les dégâts, l'équipe, un lieu chacun) ; l'équipe posée, il dit la
  suite (« Margot te dira où on a besoin de toi »), le bouton « Partir » bat, et si le plan est rangé la relance cadre la
  porte. Un écran de choix nouveau commence toujours par pourquoi, puis quoi faire, puis ce qui vient après ; le robot
  le vérifie dans le journal. Plus aucune carte « à écrire » dans `qg.ts`, même seule.
  Puis (« on a l'impression qu'il faut juste remplir les trous ») : Barnabé dit aussi l'enjeu, « Choisis bien […] Sinon,
  le lieu sera abîmé. » Un choix qui a des suites le dit avant, pas seulement au matin.
- **Contrôles** : voie B plan mieux et voie A plan abîmé au doigt, à 915 × 412. Pas d'histoire entière (réunion).
- **Bilan** : généralisé, le défi sous condition, l'équipe, la lueur, la légende à lire, la mesure des tailles par le
  robot. Le plus coûteux : tenir 28 points pour trois appels, cinq portraits et un mot sur 412 points de haut ; c'est ce
  qui a fait quitter le mur 3D pour une table écrite. `apercus/prologue` est reconstruit dans la branche pour le lien
  d'essai (9853aa2) ; à refaire par `node outils/lien.cjs` à la réunion.


### Le tas de fagots et la voie jamais sondée (22/12, retour de Jérémie : « rentre complètement dans les fagots du barrage »)

- **Une voie du jeu non jouée sous la sonde n'est pas contrôlée.** Au pont, la sonde n'avait suivi que la voie A (Augustin) :
  en voie B, Plume traversait le tas de fagots (9,6 cm) et Brindille mettait la tête dans ce qu'elle poussait. Une page à
  plusieurs voies se sonde voie par voie (`SONDE=… jouer-pont.cjs --voie B`).
- **Celui qui pousse se tient derrière la chose, à une distance mesurée** (`DEVANT`, barrage-plan.ts : du milieu du nageur au
  milieu de la chose, selon le sens de poussée) ; s'il change de sens, il fait d'abord le tour.
- **Un vol stationnaire se place à l'air libre** : Margot planait sous le toit de l'abri de la halte, la tête dans le nid.
- Propre à la scène : le passage devant le tas (`DEVANT_LE_TAS`, pont.ts).

### Le barrage se fait avec les poutres de la dispute, et l'on passe dessus (22/12, trois retours de Jérémie)

Voie B (`src/pont.ts`, `src/barrage-plan.ts`). Les poutres que Firmin et Augustin se disputaient partent par l'eau
(`emporterLesPoutres`) : Brindille prend celle d'Augustin, Copeau celle de Firmin, la berge reste vide derrière eux. Au
barrage, les deux remontent la grosse poutre (`remonter`), puis hissent en trois coups deux moitiés de chemin sur les
pieux (`poserChemin`, objets `barrage_chemin` et `barrage_chemin_moitie`). La passerelle magique en aval n'existe plus ;
l'identifiant `passerelle` (moteur, parties gardées, nuit) n'a pas changé ; les textes à l'écran disent « le barrage ».

- **Après une voie finie, la page doit savoir de quel côté est Plume.** Le moteur la met rive est, donc « aller rive est »
  n'est plus proposé : la page concluait que le passage était fermé et la ramenait au pont, côté départ, puis lui faisait
  traverser le trou. `parChezLesCastors()` et `pontPraticable()` (pont.ts) tranchent ; le robot échoue si Plume est un
  instant au-dessus du trou (`jamaisSurLeTrou`), et `--voie BE` continue vers la rive est puis revient.
- **Reconnaître une matière molle à côté d'une pierre** : ni la couleur ni une bosse ne suffisent. Ce qui fait la boue :
  un contour irrégulier qui s'étale, plusieurs bosses inégales, des coulures d'un seul côté (tout autour, elles font des
  pattes de tortue), un support qui n'est pas du caillou (une feuille de nénuphar), une traînée brune dans l'eau, et le
  LUISANT : `o.info['luisant'] = 0.24` dans la description d'atelier donne la rugosité du matériau (src/rendu.ts), commun
  à tous les objets.
- **Une longue poutre dans une rivière étroite** (5,7 m) : on la remonte dans le sens de la longueur, par le couloir
  entre les rochers (`COULOIR`), et on ne la tourne qu'à l'arrivée, de biais. Deux poutres : l'une part, l'autre tourne.
- **Un joint entre deux poutres** laisse passer le rayon qui cherche le sol : viser le plein du bois (`surLesPoutres`).

### Un poteau qui répond toujours (22/12, halte de la rive est)

Jérémie, en jeu : « pourquoi je clique sur les panneaux et pourquoi ma chouette ne bouge pas après ? Il faut que je fasse quoi ? »
- **Ce qui a l'air de se toucher répond**, même quand le moteur ne l'ouvre pas : Plume dit quoi faire d'abord, ou pourquoi pas
  maintenant (`bras:<id>` dans rive-est.ts et montagne.ts ; textes dans src/poteau.textes.ts, sans jamais dire le mot du bras).
- **Une bonne réponse se voit** : Plume fait quelques pas sur le chemin trouvé (`versLeChemin`), dit qu'elle le retient, revient.
- **Un défi fini, on dit la suite** : `choixIci()` cite les choix que le moteur ouvre, un par phrase et un par bouton écrit ;
  l'enfant peut toucher sans attendre la fin (`direEnsuite`, `seTaire`).
- **Un bouton écrit et l'image valent le même choix** : `demander(…, image)` dans montagne.ts ; les boutons sont alors en bas,
  sans voile (`#choix.en-bas`). Une lettre en main, les boutons du carrefour se retirent (ils couvraient un bras au téléphone).

### L'alerte à Margot : une cause qu'on voit, et chacun parle dans sa page (22/12, retour de Jérémie)

Retour : « Comment on prévient Margot ? Elle arrive comme ça, pile au bon moment ? […] Barnabé commence à parler alors qu'on est au quai. »

- **Un personnage qui arrive a une raison d'arriver.** Le soir du baromètre, Margot est au village : l'enfant touche
  l'hirondelle de l'abri (geste du moteur, `hirondelle`), on la voit filer, le ciel reste vide un instant, Margot grandit au
  loin, l'hirondelle rentre au nid. Un vol qui dure plusieurs pas du moment se garde dans une promesse (`margotVient`).
- **Un moment automatique ne se joue que dans la page qui montre son lieu.** La rive est jouait la suite du moteur
  jusqu'au bout : le retour à la poste et le quartier général passaient sur l'image de la halte, Barnabé compris, puis
  une seconde fois dans `nuit.html`. `derouler` s'arrête à « retour-a-la-poste ». Le robot vérifie que Barnabé n'y dit rien.
- **Celui qui parle est à l'image** (`qg.ts`, `parle`) : la caméra revient sur lui. Firmin et Augustin, absents de la
  pièce, s'entendent derrière la porte. En partant en veille, la phrase de Barnabé est coupée (`nuit.ts`).
- **Le mot de l'hirondelle** (22/12 au soir, demande de Jérémie ; remplace « va chercher Margot ») : on touche l'hirondelle,
  on écrit la fin de « Attention, tempête ! Ne reste pas … » (« dehors », `ecrire.ts`), puis on choisit à qui, en boutons
  écrits. *Une erreur ne doit jamais rapporter plus que la bonne réponse* : la réponse est dans le mot du professeur
  (Margot), qu'un bouton rouvre ; la voix ne la dit pas. Margot : la nuit, l'alpage ET l'observatoire sont prévenus
  (`tempete.mot`, `tous-prevenus-la-haut`). Ondine ou Rosalie : elle passe le mot à Margot, l'histoire continue comme
  avant. La page de la nuit le sait par `&mot=margot`. Un mot que l'histoire impose : `impose: true` dans le défi.
  Robots : `jouer-rive-est.cjs --soir --mot margot|ondine|rosalie`, `jouer-nuit.cjs --mot`.
- Propre à la scène : le vol de l'hirondelle (`rive-est.ts`) ; à rendre commun au deuxième oiseau de décor qui voyage.

### Réunion 3 : les lots du 22/12 dans le lien ★, par groupes

- **Par groupes de cinq lots environ** (idée de Jérémie) : chaque fil contrôle ce qu'il touche ; la réunion rejoue toute
  l'histoire et la sonde une seule fois, avant de publier. Entre deux fusions : compilation et chargement.
- **À la fusion**, `apercus/prologue/{voix,vestiaire,mascottes,sons}` se gardent de la branche réunie : `lien.cjs` ne les
  refait pas.
- **Le coin bas droit est à la pause** : un bouton y tombe sous II au moment où l'enfant le touche, et le jeu se fige.
  Trouvé trois fois : la nuit (🚪, 🗺️), le plan (« Partir »), « J'ai lu » sur un téléphone tenu debout, où II se couche
  maintenant avec le tableau. Regarder chaque écran nouveau avec II visible.
- **Robots** : ils passent par http, comme le lien ; un geste tenu se tient jusqu'à son effet (pas un temps fixe) ; avec
  `#repit=0`, refuser chaque jeu proposé ; trois robots à la fois au plus sur quatre cœurs.

## Toucher un personnage pour rire (22/12)

`src/drole.ts` (commun) et `src/drole.textes.ts` (les 14 répliques drôles validées par Jérémie) : hors d'un défi et
quand personne ne parle, le personnage touché dit une réplique, la suivante au toucher d'après. Il passe EN DERNIER,
après l'utile et les farces ; une seule exception, dans la tournée : une boîte aux lettres à lire cachée par son
habitant (Hector devant la sienne), le doigt sur l'habitant lui parle (`Navigation.distance`). Quelqu'un debout devant un
CHEMIN garde aussi le doigt, jamais devant une chose d'un jeu (« dedans#chou », les choux devant Hector). Le doigt touche un
personnage s'il passe près de l'axe pieds-tête (rayon tiré de sa taille). Branché : tournée, pont, grottes, arrivée
(Margot posée). Le Capitaine touché pendant ou juste après avoir piqué du nez se défend (`APRES_SOMME`,
`Vivant.depuisGag`). Robot : `outils/jouer-droles.cjs`. Les répliques sont dans `outils/voix/repliques.ts`.
**Les mascottes dans le jeu, la carte et la maison en 3D (22/12, essai)** : les huit compagnons passent par la chaîne
(`atelier/personnages/jeu.py`, modèles `<nom>_jeu`), sont allégés par `outils/compagnons.ts` et rangés dans `public/trois/`.
Le jeu les joue avec `src/trois/` : `acteur.ts` (un personnage vivant), `numeros.ts` (les gestes), `maison/` (décor,
lieux, théâtre, actions).
- *Généralisé* : une `Pose` en langage de dessin animé (écrasé, étiré, salto, joues gonflées) au-dessus du squelette ;
  un petit langage de scène à attentes (`bondir`, `lancer`, `animer`, `attendre`) réglé sur l'horloge de la scène, donc
  rejouable image par image dans un test ; `Modele` pour les objets et décors fabriqués au vol, sans fichier à charger.
- *Propre à la maison* : les douze lieux, les gags, les cachettes.
- *Ce qui a coûté* : les normales du modèle allégé (8 bits font des facettes, il en faut 12) ; un personnage enfant d'un
  objet qui bouge (la balançoire) doit remettre à jour la matrice de ses parents avant la sienne ; les objets tenus se
  placent entre les deux mains, pas devant le ventre, sinon ils traversent le corps pendant un salto.
- *Méthode* : une planche d'images par action (8 instants, horloge arrêtée, rendu seulement aux instants regardés) montre
  un gag entier en une image ; c'est ce qui a permis de régler une quarantaine de scènes.
- *Limites* : objets du vestiaire en vignettes cintrées, pas en volume ; environ 1 Mo par compagnon à charger ; fluidité
  à juger sur un vrai appareil.
- *Contrôle des mouvements, à reprendre* : `outils/personnage.ts` lancé sur les huit compagnons, arrêté avant la fin (110 s
  chacun). Plume est propre sur ce qui est passé, les sept autres ont des traversées : « accroupir » chez tous (0,4 à 1,9 cm ;
  le jeu s'en sert, presque toujours à moitié), « étirer » et « hausser » (bras dans la joue), et les plus fortes chez
  Gribouille (« non », « derrière », 3 cm) et Paillette (« étirer », 5 cm), que le jeu n'emploie pas. À corriger dans
  `mascotte.py` (tête large, bras courts) avant de leur faire jouer l'aventure.

**Le jeu en 3D réuni avec l'aventure (22/12, après-midi).**
- *Carte au téléphone* (`src/map/atlas.ts`) : sur petit écran, la carte n'est plus une page qui défile mais un plan qu'on
  glisse et qu'on pince, avec un bouton pour tout voir. De loin, un toucher rapproche au lieu d'ouvrir une étape.
- *Maison au téléphone couché* : la scène à gauche, les commandes à droite, sans défilement (fin de `app.css`).
- *Un seul vestiaire* : le jeu porte les pièces 3D de l'aventure (`public/vestiaire` est un lien vers
  `apercus/prologue/vestiaire`). Les objets propres à une mascotte, pas encore modelés, restent en vignettes.
- *Une chaussure taillée pour un autre* : elle cache les pieds de Plume, pas ceux, plus gros, d'une autre mascotte. On ajoute
  les pieds de celle qui la porte à ce que la pièce tasse (`chausser`, `src/trois/tenues.tsx`) : rien à refabriquer.
- `outils/lien.cjs` recopie aussi les mascottes du jeu (`trois/`). Après une réunion, le relancer, sinon le lien garde l'ancien jeu.

### Une vraie bouche : des lèvres qui s'étirent, un intérieur, des dents, une langue (essai du 22/12)

**Pourquoi.** Jérémie n'était content d'aucun essai d'émotions (réglages plus forts, pose, signes, bouche dessinée,
paupière du bas) et a demandé si le maillage des visages ne devait pas être revu. Il avait raison : la bouche était un
**trait peint** sur le museau et la mâchoire un morceau à part qui tournait dessous. Il n'y avait rien à étirer : une
retouche de forme ne pouvait que déplacer un peu la peau autour du trait. Essai sur deux personnages d'essai,
`barnabevrai` (museau) et `plumevrai` (bec) ; **aucun personnage du jeu n'est changé**.

**La méthode (`atelier/fabrique/bouche.py`, `p.bouche(...)` dans `ouvrage.py`).**
- Les formes du bas du visage (tête, museau, mâchoire ; pour un bec : tête, masque, menton, bec) sont décrites **bouche
  fermée**, comme avant, puis fondues ensemble **bouche ouverte** : un coin de vide tourne autour de la charnière de la
  mâchoire, plein au milieu, nul aux commissures et au fond. Le plancher du vide est son toit tourné : en refermant,
  les lèvres se rejoignent exactement. Cette fonte se fait à part (cubes baladeurs de `scikit-image`, 2,5 mm), puis
  passe dans la fonte ordinaire avec les autres formes de la tête (oreilles, sourcils, mèches).
- Dans le vide : des dents (une bande qui pend du toit, une qui monte du plancher) et une langue, peintes par leur place.
  Tout ce qui est à plus de 2 mm sous la peau fermée est peint couleur `bouche` : la ligne des lèvres se dessine seule.
- Chaque point sait de combien il suit la mâchoire : c'est son poids sur l'os `jaw` (0 en haut, 1 en bas, fondu
  autour). Le modèle est écrit **bouche fermée** ; le jeu l'ouvre par la même charnière `jaw` qu'avant : la parole,
  `exprimer`, `machoire()` marchent sans rien changer dans `src/`.
- Fermée, la lèvre du haut et celle du bas sont au même endroit : une retouche qui déplace une zone (coins relevés,
  coins tombants) garde donc la bouche jointe. Une touche peut ne prendre qu'une lèvre : `(centre, rayon,
  déplacement, 'haut' | 'bas')`, c'est ce qui découvre les dents. `B.coin(s)` donne la commissure, `B.coin(0, 0)` le milieu.
- Autour de la bouche la peau garde tous ses points (c'est là qu'elle se déforme), le reste de la tête est allégé comme avant.

**Réglages par personnage** : `pivot`, `levre` (un point de la ligne, au milieu), `largeur`, `courbe` (reste de sourire
au repos), `profondeur`, `retrait` (lèvre du bas en retrait), `dents`, `langue`, `portee`. Puis quatre retouches
(`sourire`, `moue`, `dents`, `oh`) et les expressions (`neutre`, `content`, `ravi`, `surpris`, `triste`, `fache`, `peur`).

**Pièges rencontrés.**
- `dents=dict()` est « faux » en Python : tester `is None`.
- Une bande de dents ou une langue de hauteur nulle fait une lame infinie le long du toit : exiger une hauteur minimale.
- Sans décalage, l'arrondi des lèvres creuse une feuille de vide le long de toute la ligne, même là où la bouche ne
  s'ouvre pas : le vide n'existe que là où il ferait plus de 8 mm de haut.
- Les dents trop près de la lèvre se voient bouche fermée (elles dépassent du toit dans la mâchoire) : les reculer de 12 mm.
- Un vide trop profond pour une petite tête ressort sous le menton (Plume) : `profondeur` et `portee` plus petites.
- La paupière du bas (`paupiere bas=`) fait des bandes sombres sur Barnabé et mord l'œil de Plume : elle n'est pas
  utilisée ici, les joues montent par la retouche `sourire`.

**Ce que ça coûte.** Fabrication : +20 s pour Barnabé. Modèle : 1,83 → 2,57 Mo pour Barnabé (tête 12 000 → 20 800
triangles), 1,93 → 2,04 Mo pour Plume. Une pièce portée se fabrique comme avant (bonnet, pyjama, plâtre refaits).

**Pas fait** : le contrôle des traversées (`outils/personnage.ts`) et les pièces du visage (lunettes, écharpe, barbes)
sur ces deux modèles ; la colère de Barnabé (les dents serrées se lisent mal) ; un petit point sur le bec de Plume.

**Page d'essai** : `visages.html` (`src/visages.ts`, `PAGE=visages npx vite build`) : la poste et le quai, visage du jeu
ou vraie bouche, sept émotions, « Il parle », « De près », « Avec le corps ».

**Deuxième essai (22/12 au soir), après l'avis de Jérémie : « bec loupé », « joie effrayante ».**

- Un grand sourire fait peur dès que les coins montent haut et s'écartent, que la bouche s'ouvre grand et que les dents font une barre. Joie = coins qui montent PEU (1,7 cm, pas 3,6), bouche ouverte ronde (un peu de la retouche « oh »), dents courtes (6 mm), bord des lèvres en trait sombre et non rouge (`couleurs=dict(levre=…)`).
- La joie se lit d'abord dans les YEUX : paupières plus ouvertes, sourcils hauts, et la paupière du bas qui monte en arc (`paupiere=dict(bas=largeur, creux=…, couleurBas=…, bordBas=(couleur, largeur))`, expression `rieurs=0..1`, `Personnage.rieurs()` dans le jeu, sans effet sur un modèle qui n'en a pas). Elle est dessinée levée, vue de face, avec un bord en arc, puis rangée sous l'œil : une simple calotte de boule donne un bord droit (œil mi-clos, pas rieur).
- Un BEC ne se fond pas : mou, il devient une pâte. Il reste dur et petit, comme chez les chouettes de dessin animé ; le bas du bec est large, s'ouvre peu (0,45 rad) sur une langue rose (forme nommée `langue` dans la mâchoire : elle garde sa couleur), les coins du bec et les joues montent par une retouche. La vraie bouche (bouche.py) est pour les museaux.
- La COLÈRE ne se lit pas avec les sourcils seuls (descendus de plus de 2 cm, ils s'enfoncent dans la tête) : il faut le regard coupé en biais. `paupiere=dict(fronce=(nez, tempe))` ajoute une paupière au bord en biais, basse vers le nez, rangée au-dessus de l'œil ; expression `fronce=0..1`, `Personnage.fronce()`. Avec un peu de `rieurs` (0,3) l'œil se plisse.
- Les sourcils en arc de Plume penchent à l'envers de ceux de Barnabé : vérifier le signe de `penché` en image pour chaque personnage (dans le jeu, la colère de Plume a l'air inquiète et sa tristesse fâchée).
- Deux fabrications en même temps avec le serveur de pages ouvert : la page se recharge au milieu des photos. Photographier l'une après l'autre.
- Six autres visages (castors, loutres, Rosalie ; essai du 22/12) : `atelier/fabrique/visage.py`, `expressions_museau(p, B, joue, …)`, donne à tout museau à vraie bouche les huit expressions communes ; un personnage ne règle que ses écarts (`e` ampleur, `sourcils`, `rieurs`, `oh`, `leve`). Page de comparaison : `PAGE=visages-avant-apres npx vite build`.
- LE SIGNE DES SOURCILS : sur les museaux, un `penché` positif BAISSE le bout intérieur. « triste » a donc l'air fâché et « fache » l'air triste. `sourcils=-1` le remet à l'endroit. Toujours le vérifier en image.
- Les sourcils sont une pièce à part (`sourcils`) : fondus dans la tête, ils tirent la peau en franges.
- Dents de castor : deux incisives dans une pièce `dents` attachée à la TÊTE (pas à la mâchoire), pointues à 0,75.
- Une retouche de joue ne doit pas bouger l'œil ni les paupières, sinon du blanc sort sous la paupière du bas : atelier.py met ces retouches à zéro sur les coques.
- Paupière : `enrobe` (angle dont elle entoure l'œil) et `recule` (où se range la paupière fâchée) évitent les éclats blancs près du nez.
- Garder des dents du bas même cachées (`bas=0.004`) : sans elles, la peau se déchire aux coins de la bouche de Rosalie.
- 22/12, 19 h 30 : ces six visages sont ceux du jeu (`decrire()` les fabrique sous les vrais noms ; `essai=True` garde les modèles `<id>vrai`). Changer un visage demande aussi de refaire son portrait du plan de la nuit : `PAGE=portraits npx vite build`, puis `node outils/portraits.cjs <noms>`.


### Les visages des sept mascottes, de Margot, d'Hector et du Capitaine (22/12, « Oui, tous »)

Les dix visages refaits sont ceux de l'aventure (`decrire(vrai=True)` par défaut ; `vrai=False` : l'ancien visage). La
page avant / après et les modèles d'essai `<nom>vrai` ne sont plus dans le dépôt (commit e4b77dbc si l'on en a besoin).

- **Commun** : `personnages/regards.py`. `regards(p, …)` donne les yeux et les sourcils des huit expressions, chacun
  ajoute sa bouche ; `bec_vrai` fait un bec dur qui s'ouvre sur une langue. `mascotte.bouche_vraie` fait la bouche des
  mascottes à museau. `bouche.py` n'est pas touché.
- **Joie** : petite bouche, coins peu écartés, yeux rieurs. Pas de dents (sauf celles de Caramel) : à cette taille elles
  laissent un liseré pâle quand la bouche est fermée.
- **Sens des sourcils** : les sourcils en arc (mascottes, Plume, Margot, Hector) penchent à l'envers de ceux de Barnabé.
  Ici `penché > 0` descend le bout intérieur, donc fâche. Dans les modèles d'avant, la colère avait l'air inquiète et la
  tristesse fâchée. À vérifier en image pour chaque nouveau personnage.
- **Taches noires au coin des lèvres** : l'intérieur de la bouche se dépliait par-dessus les lèvres dans l'image peinte.
  Dépliage à 50 pour ces bouches (`depliage`), et `atelier.py` en tient compte aussi pour les lots assemblés (rien ne
  change à partir de 66). `outils/superpositions.py <nom>` compte les triangles qui se recouvrent : 0 attendu au visage.
- **Petites pièces près de la bouche** (narines en bosse, truffe) : fondues, elles prennent les taches de la bouche.
  Les peindre, ou en faire un morceau à part.
- **Bec** : le bas du bec doit dépasser du masque du visage, sinon il s'ouvre sans se voir (Rubis) ; long et fin pour un
  long bec, sinon il fait un bavoir (Hector).
- **Barbe du vestiaire** : son milieu suit maintenant le menton quand le personnage a une vraie bouche.

**Contrôles** : les dix passent tous leurs essais de mouvement et de visage. Lunettes, masque, tuba et écharpe regardés
sur cinq mascottes, la barbe sur trois. Pas regardés : monocle, lunettes en cœur, étoile, lune et de nuit ; un vrai
téléphone. Rejoués avec les nouveaux visages : arrivée, tournée avec Roussette et sa barbe, théâtre, nuit de tempête (voie B).

**Après avoir refait un visage** : `outils/mascottes.ts` ; la barbe de chaque mascotte à museau (`fabriquer.py vestiaire
beard <nom>`, puis `outils/vestiaire.ts apercus/prologue <nom>` ; liste `RETAILLES` de `src/vestiaire.ts`) ; les portraits
(`outils/portraits.cjs`). La barbe touche un peu le buste dans certains mouvements, comme celle de Plume.

**Reste** : les mascottes du jeu des exercices (`public/trois`) ont leurs propres modèles (158bvb 8c0f1db, avec leurs
teintes) et gardent l'ancien visage.

- **La base rongeur (17 personnages : souris, loirs, mulots, écureuils, chèvres, taupe, hérisson, marmotte ; essai du 22/12, validé par Jérémie et mis dans le jeu le même jour)** : `rongeur(…, bouche=dict(…))` ; `vrai=False` redonne l'ancien trait peint. Un personnage ne règle que ses écarts (`bouche=dict(y, largeur, voile, levre…)`, voir Bérénice). Planche d'images, toutes les émotions d'un coup : `outils/planche-visages.cjs`. La page avant / après (`PAGES=comparer-visages npx vite build`) compare `modele/<nom>` à un modèle d'essai `modele/<nom>vrai` (retirés une fois validés). Après une refabrication : `outils/peau-de-nuit.py` (Bérénice) et `outils/portraits.cjs` (portraits des aides).
  - Petites têtes : `Bouche(echelle=…)` (la tête de Barnabé vaut 1) met à l'échelle les épaisseurs en mètres ; sans elle, la bouche d'un bébé mulot se remplit.
  - `net=True` : l'intérieur de la bouche se déplie à part de la peau (sinon une tache sombre à la commissure : deux bouts de peau sur la même image). `p.depliage = 66` évite le même défaut ailleurs (oreilles de Chevrette).
  - `pointu=1` : en dessous, une ride verticale se creuse sous chaque coin de la bouche.
  - `p.raides = dict(truffe=…)` : les retouches ne déforment pas la truffe, trop proche de la bouche sur un petit museau.
  - Le regard TRISTE : `paupiere=dict(peine=(nez, tempe))`, l'inverse de `fronce`, expression `peine=0..1`. Des paupières simplement baissées font un air endormi ou moqueur.
  - Deux incisives : `dents=dict(large=0.3, fente=…)`. La confiture de Lino passe du rouge à l'abricot : près d'une bouche ouverte, le rouge ressemble à une blessure.
  - Un sourcil relevé (`sourcil_haut`) doit aussi reculer (le front est rond), sinon il se détache et disparaît (l'ancien Lino n'en avait qu'un).

**Le jeu des exercices** (22/12 au soir) : Plume et les sept mascottes de `public/trois` y ont les mêmes visages. Une seule
description par mascotte, celle de l'aventure : `personnages/jeu.py` y ajoute ses trois autres couleurs et les os des gestes
drôles (`g.jeu` : `queue2`, `queue3`, `oreille2`, `antenne`, `aile`), et sort un modèle à part, `<nom>_jeu`. Un visage qui
change se refait donc deux fois : `fabriquer.py personnage <nom>`, puis `<nom>_jeu` et `npx tsx outils/compagnons.ts <nom>_jeu`.
- `p.teinter(couleur, autre)` (ouvrage.py) : une couleur de plus. Une vraie bouche remplace les formes de la tête : sans elle
  dans la tenue, le corps change de couleur et la tête reste de la couleur d'origine.
- Au jeu, les ailes de Pistache sont dans son dos (elles battent) et ses bras sont nus ; dans l'aventure, elles tiennent aux bras.
- Objets propres à une mascotte (dessins cintrés, `src/trois/tenues.tsx`) : un habit s'arrête au cou (`COU`), sinon les coques
  de Boulon couvrent son visage ; les lunettes sont un peu plus loin de la peau, à cause des sourcils et du museau en relief.
- Contrôles : les huit propres dans tous leurs essais ; 32 couleurs, 30 objets communs et les 154 objets propres vus en image ;
  carte, maison, vestiaire, exercice au téléphone (navigateur d'essai, pas un vrai téléphone).

### Le courrier du jour, joué dans le village (22/12, lot 1 : les lettres à porter)

- **Une autre histoire du moteur, les mêmes lieux.** `tournee.html#courrier` joue `HISTOIRE_DU_COURRIER`
  (src/adventure/courrier/jeu.ts) : le village sans les moments de l'histoire, plus les fiches de `withMail`. L'histoire ne
  peut donc être ni bloquée ni avancée, et chacune a sa partie gardée (`CLE_COURRIER`, `CLE_REPRISE` : src/reprise.ts).
- **Où.** jouer.html : bouton « 📬 Le courrier du jour » à la reprise et à la fin, une fois la tournée faite ;
  `jouer.html#courrier` l'ouvre tout de suite.
- **Une lettre sans nom.** On ne la choisit qu'en la lisant ; elle reste en main d'un lieu à l'autre ; tous les gens présents
  se touchent pareil (rien ne désigne le bon) ; la boîte de quelqu'un vaut sa main ; un refus ne coûte rien.
- **De près sans se perdre.** Avec une lettre qui reste en main, la vue rapprochée de la rue ne doit pas s'imposer : on n'y voit
  plus le chemin de la place. Plan large d'abord, flèches pour s'approcher, « Voir toute la rue » pour en sortir.
- **Un petit mot (lot 2a : d2-1, d3-1, d7-3, d8-3)** est pour Plume : il dit où aller et ce qui s'y touche. En main, TOUT ce qui
  se touche dans le village répond (`leurres` : les choses et les gens), sinon la seule chose qui s'éclaire serait la réponse.
  Ce qu'il fait apparaître et son petit résultat : `src/petits-mots.ts` (les modèles du décor, clonés ; un objet déplacé, le
  ballon, quitte sa place d'origine). Il peut attendre le lendemain ; une lettre à porter, non.
- **Un petit mot qui dit le matin ou le soir (lot 2b, 23/12)** : `quand` dans jeu.ts. L'enfant fait venir l'heure d'un bouton
  écrit, « 🌙 Attendre le soir », puis « ☀️ Attendre demain matin » (`passerLHeure`, tournee.ts). Le bouton est là dès qu'UN
  petit mot est lu, quoi qu'il dise : il ne donne pas la réponse. Les lettres à porter passent d'abord, le soir finit la journée.
  Au mauvais moment, la bonne personne renvoie au mot sans dire l'heure (`tropTot`), même si elle est ailleurs ; une chose, elle,
  n'est pas encore là. Le soir, Milo et Rosalie sont sur la place : fiches (`AILLEURS`) et image (`SUR_LA_PLACE`)
  vont ensemble. Le ciel : `Crepuscule` (attendre.ts), troisième usage, avec un soleil plus doré.
- **Un petit mot qui dit un jour (lot 2c, 23/12 : d1-1, m-123-1)** : `jour` dans jeu.ts. Il arrive la veille, jamais la première
  journée (`motsDatesDes`). Le jour se LIT : une feuille de calendrier en bas à gauche (`#jour`), et « Mardi matin… » sur le noir.
  Manqué, le bouton devient « 📅 Attendre la semaine prochaine » : il ramène à la VEILLE, pas au jour dit (l'enfant relit et
  choisit). Les jours qui n'apporteraient rien passent d'un coup (`jusquAuCourrier`) : « Encore du courrier » donne toujours du courrier.
- **« Après le repas »** (d9-3, m-456-1) : l'après-midi ou le soir ; l'enfant n'a que « Attendre le soir », et c'est juste.
- **Les 7 autres du lot 2c** : d9-1, d9-3, d10-1, d10-3 (la ronde, `laRonde` : un `Trajet` à elle pour chacun, même pas pour tous),
  m-456-1, m-8910-1, m-3610-1. Leçons : une chose à toucher ne va ni derrière une boîte aux lettres ni sous le bouton de l'heure
  (Milo, reculé) ; une petite chose derrière Plume se joue de côté et de près (le téléphone) ; `allerVers` trouve aussi les
  invités (avant, Plume n'allait pas jusqu'à Rosalie le soir sur la place).
- **Les visiteurs du port (lot « animaux », 23/12 : d1-3 le mardi, d6-1)** : l'âne et son sac, le cheval et le chien
  (`VISITEURS`, `faireVenir`, tournee.ts). Leur modèle n'est lu que si leur mot est en main ; sans lui, le quai ne change pas.
  Toucher le chien vaut le cheval (le mot les nomme tous les deux). Leçons : un visiteur ne se met pas devant une autre chose
  à toucher (le chien prenait le doigt des caisses) ; un sac posé à plat ne se voit pas au téléphone, il est refait debout et
  ouvert (`faireSac`, petits-mots.ts). Cris synthétisés (`hihan`, `hennit`, `ouaf`, farces.ts).
- **Le ponton (23/12 : d4-1, d7-1, d7p-3, m-7-1)** : dans le courrier, `port.ponton` montre le VRAI ponton (celui de la page du
  bateau), monté par `src/courrier-ponton.ts` ; l'histoire garde le sien. Ses 7 Mo de modèles ne se lisent que si l'on y va :
  un module lu à la demande n'est pas annoncé avec la page (vite.config.ts, `fichiersAnnonces`). La mer y est toujours haute, les
  loutres y sont le jour, pas le soir. Quinze heures (d7-1) : l'enfant met l'horloge à l'heure de son mot (`mettreLHorloge`,
  geste commun aiguilles.ts) ; c'est ce qui fait venir l'après-midi, et l'aide dit la méthode, jamais l'heure. L'anorak est la
  doudoune du vestiaire (`anorak`), ôtée en quittant le ponton. Leçons : monter à bord et descendre sont des bonds de la classe du ponton
  (`embarquer`, `debarquer`), pas des sauts de `sautiller`, qui contourne le bateau ; une sortie loin du sujet fait reculer toute
  l'image (`voirTout`) : la rapprocher plutôt ; `mettreTenue` ôte tout ce qui n'est pas dans sa liste, casquette comprise.
- **Perle et Margot (d8-2, d9-2)** : Perle est au ponton ; Margot guette, perchée sur la plus haute caisse du quai (`VISITEURS`, sans
  mot : là toute la journée). Les 38 courriers se jouent. Leçon : quelqu'un d'ajouté dans un lieu ne doit couvrir ni un rond doré, ni le
  milieu d'un chemin, ni une chose à toucher (le banc cachait la route, les tonneaux le bout du quai) : le robot le trouve en
  repassant les AUTRES mots du même lieu. `devant` (navigation.ts) prend tout le doigt : seulement pour ce qui en a besoin.
- **Les colis (23/12)** : un par dictée réussie à deux étoiles (`colis-d1`… `colis-d10`, `parcelOf`). À la poste, Barnabé dicte un mot de
  cette dictée, le moins sûr d'abord ; l'enfant l'écrit (`ecrireMot`, commun aux jeux annexes) et son mot se lit sur l'étiquette
  (`src/colis.ts`), qui reste blanche jusque-là. Il se touche dès qu'il est là, une lettre en main ou non ; sinon Barnabé le
  demande par deux boutons quand les lettres sont finies. « Arrêter » ou « Plus tard » ne perd rien : même colis, même mot, le lendemain.
  Pourquoi un mot quelconque : c'est le mot secret du colis. Leçons : tout colis porte les mots de toute sa dictée, il passait donc
  devant toutes les lettres (« le moins sûr d'abord ») ; `courrierPour` en met un après deux lettres. Un moment ne voit pas dans le
  journal ce qu'il vient lui-même de faire arriver : l'annonce du colis passe par une connaissance (fiches.ts, `unColis`).
- **Essayer un seul mot** : `jouer.html#courrier&mots=d2-3,d3-3` (rien n'en est relu ni gardé).
- Robot : `node outils/jouer-courrier.cjs [--etoiles] [--demain] [--matin]` (sur le lien construit). Répliques : courrier/jeu.textes.ts.

### Aucun arbre dans un autre (22/12, « collision des arbres »)
- CAUSE : les forêts sont semées au hasard, sorte par sorte (`semer`, puis `varier`), sans regarder les voisins ; passer aux arbres noueux, plus larges, l'a rendu visible partout (de 59 à 218 paires d'arbres croisés par décor, 670 à la luge).
- L'île en miniature vue du bateau (arrivée) n'est pas séparée, exprès : ses 1500 sapins serrés font la masse de la forêt.
- `separerArbres(lieu)` (src/arbres.ts), appelé UNE fois à la fin du montage de chaque lieu, quand tout est planté : il compare les vraies silhouettes ; le plus gros garde sa place, l'autre rapetisse (jusqu'aux deux tiers) ou s'en va. Rien ne se déplace, donc chemins, vues et ruisseaux restent libres. Tout nouveau lieu avec des arbres l'appelle.
- Une forêt trop claire après coup : semer plus d'arbres ou de plus petits, jamais enlever l'appel.
- Une nouvelle forêt répétée (InstancedMesh) porte `userData.arbre`, sinon elle n'est ni séparée ni contrôlée.
- CONTRÔLE : `node outils/arbres-croises.cjs dist-halte/halte.html [--liste]` coupe les vrais triangles, sans rien partager avec la règle. Restent : les saules de la berge entre eux (posés à la main, on y joue) et quelques effleurements au loin (luge, alpage).

### Mirabou en couleurs et la boîte à souhaits (lot JA6, 22/12) : jeux annexes 4 et 13

- **Ce que c'est.** Après la tempête, les façades sont sales ; Lili (la timide) demande qu'on vienne avec elle voir les
  voisins. Chacun a écrit ce qu'il aime (jamais une couleur) ; l'enfant lit, puis choisit un pot pour le mur, les volets,
  la porte. Toute couleur est acceptée ; celle que l'habitant redoute le fait rire. Deux enseignes attendent un mot des
  dictées (« Chez Rosalie », « Au beau bateau »). Sur la place, la boîte rouge de Lucie : trois souhaits à lire, un seul à
  réaliser, et trois images pour dire ce que c'est (balançoire, kiosque, grande table).
- **Où.** `src/facades.ts` + `facades.textes.ts`, `src/souhaits.ts` + `souhaits.textes.ts` + `souhaits-place.ts`,
  `src/peindre.ts` (la peinture elle-même). Le village après la tempête n'existait pas : c'est la page de la tournée
  avec `#apres-tempete` (rien n'y est gardé de l'histoire), ouverte par « 🎨 Se promener au village » dans jouer.html
  (à la fin de l'histoire, et sur l'écran de reprise une fois la tempête passée).
- **Repeindre un objet de l'atelier.** `repeignable(o, teintes, règles)` (`atelier/objets/_village.py`) fabrique, à côté
  de l'image, un masque (`<id>.masque.png` : rouge = mur, vert = volets, bleu = porte) et note dans la fiche la teinte
  d'origine de chaque rôle. Le jeu multiplie l'image par le rapport des deux teintes : les planches, les pierres et les ombres peintes
  restent. Un nouveau lieu qui montre ces maisons appelle `new Facades()`, `monter`, `remettre` : il relit la trace
  `facades` du registre. C'est fait pour la rue, la place, la boulangerie et le village vu de la luge. La carte de l'île
  et l'arrivée restent d'origine exprès : on les voit avant la tempête.
- **Vérifier.** `node outils/jouer-couleurs.cjs facades|enseigne|rosalie|souhaits|kiosque|table [--pixel7]` ;
  `node outils/jouer-reprise.cjs --lien <dossier> --seulement village` ; `src/couleurs.test.ts`.
- **Leçons.** (1) Un panneau de choix ne doit pas cacher ce qu'il change : il se met à droite (en bas, debout) et la caméra
  décale la maison de l'autre côté. (2) Une petite habitante se cadre de près, et Plume se place à côté d'elle, pas devant.
  (3) Une devanture peut être cachée par le décor d'un autre jeu (le rideau du théâtre cachait l'auberge) : regarder du
  point de vue large avant d'y mettre du texte à lire. (4) Un jeu annexe de plus sur la place peut se proposer au rechargement et
  bloquer le robot d'un autre jeu : chaque robot marque les propositions voisines comme entendues.
- **Bilan.** Devenu commun : le masque de peinture, `renommer` un écriteau, la promenade d'après la tempête. Propre à la
  scène : la planche de l'auberge, les trois constructions. Le plus coûteux : les cadrages au téléphone. (5) Assis sur une planche
  (`souhaits-place.ts`, `jambe`) : la cheville se calcule depuis la hanche (cuisse à plat devant, mollet qui pend en avant), jamais
  depuis le pied au repos, sinon les petits corps ronds ont l'air debout ; les mains se posent après `vivre` (`tenir`).

### La gazette de Margot et l'album du Capitaine (lot JA9, 24/12) : jeux annexes 5 et 17

- **Ce que c'est.** Sur la place, Margot attend un reporter, posée sur la fontaine : l'enfant regarde une image du village et
  choisit un titre parmi trois (le vrai, celui de Margot, qui exagère, un faux tout proche). Tous s'impriment ; le lendemain
  on félicite Plume, ou le village arrive une casserole sur la tête et l'on imprime un rectificatif. Le journal reste au
  panneau, et se relit. Au bout du quai, les vieilles photos du Capitaine ont perdu leur légende : trois à lire, une à coller.
- **Où.** `src/reporter.ts` + `reporter.textes.ts` + `reporter-place.ts` (casseroles, une du panneau) ;
  `src/photos-capitaine.ts` + `photos-capitaine.textes.ts`, dans l'album de l'histoire (`album-du-capitaine.ts`,
  `montrerPhoto`). Les noms des gardiens viennent de `gardiens.ts` seulement.
- **Un jeu qui attend l'histoire.** `apres` dans le catalogue (`annexes.ts`) : une clé d'`annexes.voir`. Tant qu'elle n'est pas
  vue, le jeu ne se propose pas, l'album de timbres dit « bientôt », et ici l'objet n'est pas posé. L'album du Capitaine attend
  `PAGE_DES_GARDIENS_LUE` : le lot JE2 l'écrit en montrant la page des gardiens. `#annexe=album-capitaine` l'ouvre à l'essai.
  Pour le mystère : `clochetteLue()` (photos-capitaine.ts) dit si la légende de la clochette a été lue.
- **Une image et des textes à lire.** `choisirCarte({ image, ecartees, note })` : l'image à gauche, les textes à droite, 28
  points au téléphone couché ; debout, l'image passe au-dessus. Le panneau ne juge rien : c'est le jeu.
- **Refaire les images.** `PAGE=photos-capitaine npx vite build && node outils/photos-capitaine.cjs [id…]` (un petit studio :
  vrais modèles, et deux silhouettes simples pour les gardiens disparus, passées en brun) ;
  `PAGE=tournee npx vite build && node outils/photos-gazette.cjs [id…]` (prises dans la vraie page, sans la mascotte).
- **Vérifier.** `node outils/jouer-gazette.cjs vrai|margot|faux|album|suite [--pixel7]` ; `src/annexes-ja9.test.ts`.
- **Leçons.** (1) Laisser choisir la bêtise, et la jouer : un mauvais titre n'est pas refusé, il a une suite drôle, puis on le
  corrige en relisant. (2) Un titre faux doit différer du vrai par un mot de la fin, sinon il s'écarte sans lire. (3) Un acteur
  de passage qui s'installe (Margot) regarde trop : Plume ne la fixe que lorsqu'elle parle (`perchee`).
- **Bilan.** Devenu commun : l'image à côté des cartes, `apres`, `accrocher` et `dessusDeTete` (poser une chose sur une tête).
  Propre à la scène : les casseroles, le studio des photos. Le plus coûteux : les dix images.

## L'île vue du dessus, à survoler (22/12) : contrôler que les décors se raccordent

Outil pour Jérémie, pas un écran du jeu. Chaque décor du jeu est posé à sa vraie place et à sa vraie taille sur l'île de `ile-plan.ts`.

- **Construire** : `PAGE=survol npx vite build` (`dist-survol/survol.html`, un seul fichier). Les places viennent des fichiers `*.decor.json` : un objet déplacé dans un décor bouge sur la carte à la construction suivante.
- **Un objet nouveau ou refait** : `npx tsx outils/miniatures.ts decors` d'abord (il refait `modele/ile/decors.glb`, les objets allégés).
- **Un lieu nouveau** : une ligne dans `DECORS` (`src/survol-lieux.ts`) : son décor, un point du décor et le même point sur l'île, son orientation. `sur` dit d'où vient cette place : `exact` (le même objet existe des deux côtés), `cale` (lue sur le plan), `suite` (le bout du chemin du voisin).
- **Les écarts sont calculés, pas écrits** (`src/survol-raccords.ts`) : direction des sorties, repères vus au loin (phare, Grande Lanterne), mêmes objets vus de deux décors. Un décor corrigé fait disparaître son écart. Contrôle : `npx vitest run survol`.
- **Leçon** : chaque décor était juste seul, les erreurs sont entre les décors (la place envoie au moulin par l'ouest, l'île le met au nord-est). Avant de poser une sortie ou un repère au loin, regarder sa direction sur cette carte.
- **Les ruisseaux des décors** sont dans `RUISSEAUX` (`src/ile-plan.ts`) : le sol se creuse et l'eau se dessine seuls. Un ruisseau nouveau dans un décor s'y ajoute, prolongé jusqu'à la rivière ou la mer.
- **Le ruisseau du jardin des mots a une source** (Jérémie, 23/12 : « il sort d'où ce ruisseau ? », puis son choix : la colline des grottes). Un seul tracé, `TRACE` (`src/ruisseau.ts`), lu par l'entrée des grottes, la rive du moulin, le jardin et l'île : le changer là change tout. Commun : `lit()` creuse le terrain sous l'eau et relève la rive du bas à flanc de colline (sinon l'eau flotte au-dessus de la pente) ; `petitPont()` passe un chemin. *Leçon* : un ruisseau, un chemin ou une rivière qui se voit de plusieurs décors se décrit une fois, avec son début et sa fin.
- **Ce que le jeu construit dans son code** (la remise du jardin, le gros rocher du moulin, la piste de la forêt…) n'est dans aucun fichier de décor, donc la carte ne le voit pas seule : une ligne dans `FAITS` (`src/survol-code.ts`), qui appelle la même fonction que le jeu ; un objet de l'atelier posé par le code : `EN_PLUS` (`src/survol-lieux.ts`).
- **Le sol d'un décor cache les chemins du plan** : le carré d'herbe de la place fait 28 m sur 14. Un chemin de `ile-plan.ts` doit arriver au bord de ce carré, là où le décor peint le sien, jamais passer dessous.
- **Les chemins du plan suivent ceux des décors** (Jérémie, 23/12 : « c'est bizarre vu de haut ») : `CHEMINS` reprend les tracés des reliefs du jeu (rive ouest, berge, halte, hutte, grottes, observatoire). Un chemin part d'un autre chemin ou d'un lieu et arrive à un lieu ; `src/survol.test.ts` refuse un bout dans l'herbe et une rue qui passe sous les maisons. Les petits sentiers sont plus étroits (`SENTIERS`). Là où un chemin passe la voie ou un ruisseau, des planches se posent seules (`planches`, src/ile-monde.ts).
- **Leçon** : quand un décor déplace une rue, le plan (chemin ET maisons de `BATIMENTS`) la suit ; sinon l'ancien tracé reste derrière les maisons.
- **Leçon** : un décor fait pour une seule vue triche sur les distances du fond. La carte n'affiche pas ces fonds, elle compare seulement leur direction et leur distance.



### Le lointain d'un décor, c'est l'île (24/12, Jérémie à l'alpage : « C'est cohérent avec le reste de l'île ça ? »)
L'alpage avait son propre fond inventé : 420 m de collines sans mer, une montagne sans neige à 17 degrés de sa place, l'observatoire à
86 m au lieu de 63.
- **Fait** : près de la ferme, le terrain du décor ; au-delà de 25 à 45 m, `hauteur` et `matiere` de `src/ile-relief.ts`, lues à la place
  de l'alpage sur le plan (`ALPAGE`, `src/alpage-place.ts` ; `versIle`, `depuisIle`, `src/alpage-relief.ts`). Montagne, neige, bois,
  rivière, côte et mer viennent donc seuls. Bouger l'alpage sur le plan bouge tout son lointain, l'observatoire et la Lanterne compris
  (à recopier dans `scene/alpage.decor.json` ; `src/survol.test.ts` le vérifie).
- **À la deuxième fois** (halte, observatoire, forêt ont encore leur lointain à eux) : sortir `versIle` et le fondu en commun.
- `matiere` = les couleurs de l'île SANS l'ombre peinte (elle suit le soleil de l'île, pas celui du décor).
- **Un sentier oblique peint dans les triangles fait des marches d'escalier** : `bande()` (`src/relief.ts`) le pose en bande à bords
  lisses ; `adoucir()` arrondit un tracé. Même chose pour les galets d'un ruisseau ; l'eau, le lit et les galets lisent le même fil.
- *Piège* : le bord du terrain fin doit tomber sur des points du terrain large (`trou` = ses bords exacts), sinon une tranche brune
  fait le tour du lieu (elle se voyait comme un chemin à droite et à gauche).

### La place de la gare (22/12)

Jérémie : « gare devant avec le train qui passe derrière. Comme ça on a une vraie place un peu plus grande avec la gare d'un côté ».
- *Ce qui est fait* : au bout de la rue de Mirabou, la rue s'ouvre sur une place pavée (`rue_gare_sol`, `rue_gare_pre`), des maisons au sud et
  à l'est, la gare en face ; derrière elle le quai, la voie et le petit train. La gare a une deuxième façade, côté quai, et l'heure des deux côtés.
- *Une seule gare* : `rue.decor.json` pose les mêmes objets que `train.decor.json`, au même endroit de l'île (x île = z - 43,9 ; z île = 18,2 - x) ;
  `src/survol.test.ts` le vérifie. L'ancienne gare peinte au loin (`village_gare`) n'existe plus. Bouger la gare : les deux décors et `src/ile-plan.ts`.
- *Le petit train* : la gare est entre la caméra et la voie. Le train s'arrête donc au bout est du long quai (x = -34), à côté d'elle, et le plan
  large de Mirabou regarde le long du quai.
- *Leçon* : deux lieux qui montrent la même chose posent le même objet ; une copie « vue de loin » finit par être ailleurs. Et un sol peint
  s'agrandit en appelant la même fonction de peinture dans le même repère : pas de raccord visible.
- *Fond de la place du village* : les reliefs sont reculés (z = -46) et `village_fond` est retiré : la vraie place de la gare les remplace.

### Le phare au large du port (22/12, Jérémie : « tu proposes quoi comme correction pour le phare ? »)
- L'îlot est à (-86, 108) dans `src/ile-plan.ts` (avant : -118, 74, plus à l'ouest que ce que montraient le quai et le ponton). La digue de marée basse (`DIGUE`) va de l'îlot à la pointe à l'ouest du port, 40 m ; la route d'arrivée passe à l'est de l'îlot, là où le bateau passe vraiment (`ILE`, src/arrivee.ts).
- *Un repère au loin se pose dans la vraie direction, plus près et plus petit* : le quai s'embrume à 70 m et le phare est à 65 m, il est donc posé à 34 m, à l'échelle 1,5. Et de 5 degrés à gauche de sa vraie direction : juste à sa place, le toit de la maison le cachait à moitié. La carte à survoler vérifie le côté (25 degrés) et la distance (du simple au double) ; `src/survol.test.ts` échoue si le phare s'écarte.
- Bateau des loutres : au départ, la caméra finit tournée vers le large, sinon aucune vue du ponton ne montrait plus le phare.
- Le terrain de l'île (`ZONE`) va jusqu'à z = 120 : un îlot hors de cette zone disparaît sans rien dire.

### Marcher, et sauter du corps entier (22/12, Jérémie : « les souris sautent », « je veux un ensemble cohérent sur le corps »)

Constat : personne ne marchait. Tout déplacement était `Sautiller` (une suite de petits sauts), avec pour seul geste du
corps la pose `accroupir` ; les pieds restaient collés sous le bassin et le personnage pivotait d'un coup à chaque saut.

- `src/marche.ts`, **commun** : `Marche` a le contrat de `Sautiller` et d'`Envolee` (des points, `a(t)` à chaque image).
  Chemin arrondi, départ et arrêt en douceur, lacet qui tourne peu à peu. Le pas suit la DISTANCE parcourue : un pied
  posé ne glisse pas. Le corps est posé par `vivre()` d'après `Vivant.marche` (fonction `marcher`) : pieds (talon, à
  plat, pointe), bassin (rebond, passage d'un pied sur l'autre, tour), buste à l'inverse, bras à l'inverse des jambes,
  queue et oreilles en retard. Tout se déduit de la fiche (longueur des jambes, largeur du bassin) : aucun réglage par
  personnage, donc rien à refabriquer. Petites pattes : au plus 4,4 pas par seconde, elles trottinent.
- Qui sautille : `SAUTILLENT` (Plume, Margot, Rubis). Tous les autres marchent. `aPied(points, b, vie)` choisit ;
  `enRoute` (envolee.ts) passe par lui. Une page qui écrivait `new Sautiller(…)` pour un habitant écrit `aPied(…)`.
- Le saut d'oiseau : `new Sautiller(points, forme, pause, vie)`. Avec `vie`, `bondir` replie les pattes en l'air, les
  tend vers le sol, bascule le corps, écarte un peu les ailes, et le lacet tourne peu à peu. Sans `vie`, comme avant.
- `Personnage.poserPieds(pas?)` (un pied quitte sa place de repos, sa pointe tourne) et `decalerBassin(d)` : communs.
- Banc : `mouvements.html` (`PAGE=mouvements npx vite build`), boutons Avant / Après, Plume vole, ralenti.

### Le port, un seul front de mer (22/12, Jérémie : « quai et ponton manquent un peu de cohérence »)
- D'ouest en est, au même bord et à la même hauteur : la rive et ses petites maisons, le quai de bois, le quai de pierre d'où part le ponton, la plage. Derrière, une esplanade pavée, puis une rangée de maisons tournées vers la mer. La route de la place descend par l'ouest en un virage et arrive sur l'esplanade : c'est la sortie du quai « vers la droite » du jeu.
- `PORT` (`src/ile-plan.ts`) donne le plat du front de mer ; `auPort` (`src/ile-relief.ts`) l'adoucit sur 7 m. Un décor construit sur un quai plat se pose sur un terrain plat fait exprès, pas sur un `plat` rond de quelques mètres : le bord faisait des falaises et enterrait les maisons.
- Les chemins sont des rubans posés sur le sol (`chemin`, `src/ile-monde.ts`), plus une peinture sur la grille de 1,5 m, qui faisait des dents. Pavés : `PAVES_CHEMINS`.
- *Un grand sol plat ne se réduit pas comme un objet* : `ponton_quai` était bosselé et ses maisons avaient fondu (`PLAT`, `outils/miniatures.ts`).
- *Un lieu qu'on aborde par une route se compare au début de la route*, pas au centre du lieu suivant (`quai` vers la place, `src/survol-raccords.ts`).

- Lot 2 : voir la section suivante.
### Le vol, la main qui prend, les demi-tours (22/12, lot 2 des mouvements)

- **Le vol lié aux ailes** (`porter`, src/marche.ts, appelé par `vivre()`) : le corps monte quand les ailes s'abaissent
  et retombe quand elles remontent, la queue et les pattes suivent en retard. Tout se LIT sur les ailes que « battre »
  vient de poser (hauteur du poignet sous l'épaule, moins sa moyenne) : rien à régler si le battement change, rien ne
  bouge en planant. Margot (`EnVol`, voler.ts) en profite par `Vivant.porte`.
- **Se poser** (`PoseVol.pose`, envolee.ts) : les pattes passent devant, le corps se redresse, les ailes restent grandes
  ouvertes jusqu'au sol puis se referment une fois posée (`Vivant.ailes`). Au départ, elle se tourne en prenant son élan
  au lieu de pivoter d'un coup.
- **Le buste accompagne la main** (`Personnage.poserMain`, donc tous les gestes) : chaque épaule fait une part du chemin
  de sa main. Surtout en tournant ; pencher compte moitié moins, la tête n'en suit qu'une part, et une main libre reste
  où elle était. Leçon : chez un personnage rond (Plume), un bras qui suit le buste entre aussitôt dans le ventre.
  Éteint assis, et pour les gestes réglés sur la place des épaules (`poserMain(…, false)` : porter à deux mains,
  donner de la main à la main), où il faisait toucher les doigts de l'un et de l'autre.
- **Se tourner sur place** : `Marche` pivote d'abord à petits pas quand le but est derrière (plus de 50°), puis part ;
  `pivoter` (appelé par `vivre()`) fait lever les pieds de tout personnage debout qu'une page fait tourner.
- `NATUREL` (personnage.ts) éteint ces trois choses : le banc s'en sert pour « Avant » ; `BUSTE=0` devant le contrôle.
- **Faiblesse de la chaîne trouvée** : `outils/controle.ts` ne démarrait plus (tableau.ts tire une feuille de style par
  les objets trouvés). `npx tsx --import ./outils/sans-css.mjs outils/controle.ts …`. Et `porter-planche*` n'est plus
  propre, avec ou sans ce lot (paume à 22 cm de la prise) : à reprendre à part.
- Contrôlé : 15 tableaux rejoués avec et sans (`BUSTE=0`), aucun défaut nouveau ; robots tri, arrivée, tournée, pont.
- Reste : `porter.ts` et le banc gestes-pont gardent les petits sauts sans corps ; allure par caractère si demandée.

### Le ponton dans le prolongement du quai (22/12, suite de « quai et ponton manquent un peu de cohérence »)
- Du ponton, on voit à gauche le quai de bois du port : le vrai objet (`quai_bout`), à sa vraie place sur l'île, avec son réverbère, son banc et son casier. Le quai de pierre commence à son bout ; le pavé passe derrière lui. Le ponton est rapproché de 3 m vers l'ouest sur l'île (x = -41) pour que les deux se touchent. `src/survol.test.ts` échoue si le quai bouge d'un côté seulement.
- Pavés, pierres, planches et poutres : la charte, comme `quai_rive` et `quai_bout` (avant : des gris et des bruns à part).
- Sortie vers le quai : par le quai de bois. Au début du bateau des loutres, la vue `venue` montre le quai de bois avec Plume qui en vient, puis glisse vers le ponton.
- *Un terrain en grille contre un mur* : si le sol sous le quai s'arrête au ras du mur, la maille suivante remonte en biais devant lui et le cache (la marée ne se lisait plus sur le mur). Le sol descend une maille AVANT le mur (`hauteurPonton`).
- *Une côte qui fait une marche* (un mur en retrait) se lisse sur le sable et derrière le quai, sinon la marche traverse toute la colline.
- *Une matière ne sert pas à la fois à des arbres seuls et à des arbres répétés* (`src/arbres.ts`) : la forêt répétée se dessinait à l'origine du lieu, un arbre au milieu du ponton.


### Le quai du jeu, une vraie rive (22/12, Jérémie : « quelque chose de plus logique »)
- `quai_route` (origine du quai) : l'esplanade pavée devant le quai (il flottait au milieu de l'eau, visible en bas de l'image) et le début de la route qui tourne, monte, avec son muret et son talus. Elle se touche pour aller au village (zone `route`). La carte à survoler ne la pose pas (`TOILE`) : l'île a déjà sa route.
- `quai_rive` : trois cabanes de pêcheurs au lieu de trois maisons de 1 m de large. *Une chose trop petite pour ce qu'elle dit être change de nature, pas de taille* : la grossir aurait mangé le quai.
- Rendus communs à la deuxième fois : `cabane()` et `pave()` (`atelier/objets/_quai.py`). Une surface qui tourne et qui monte se fait avec `o.coque` et une grille de points (`ruban`, dans `quai_route.py`) ; à l'envers, elle est invisible d'un côté : la regarder d'en haut.
- *Une sortie se cadre* : la route n'entrait pas dans l'image ; les vues `quai.lieu.json` et `chemin` (`arrivee.ts`) regardent un peu plus à droite.

## Couper une réplique et passer à la suite (22/12)

Demande de Jérémie : « Les répliques bloquent trop le jeu […] débloque les autres pour permettre au joueur de couper les
dialogues ». Tout est dans le commun (`src/passer.ts`, branché par `src/voix.ts`) ; une page n'a rien à appeler.

- *Toucher l'image* (souris ou doigt) finit la réplique en cours, la suivante part. Dans un cadre piloté, le toucher est
  transmis à la page du moteur (`src/pilote.ts`). Le coin bas droit ne coupe rien (il fait paraître la pause).
- *Ce qui tient* : une `consigne` tient 1,5 s, pour qu'on ne la saute pas en tapotant ; « Lire avec Plume » ne se coupe
  que par ses boutons ; un jeu où toucher, c'est jouer, le dit par `jeuEnCours` (planer, luge, liane, sifflet du train).
- *Une consigne coupée n'est pas perdue* : elle reste écrite à la place de la bulle avec 🔊 (`#rappel`), jusqu'à ce que
  l'enfant agisse (`signalerAgi` : `Navigation.cacher`, `montrerBoutons`, `choisir`), 20 s au plus ; puis les relances.
- *Une réplique suivie de la main de l'enfant ne le fait plus attendre* : `voix.libre(dire(…))` au lieu de `await dire(…)`.
  Les boucles `derouler` le font seules quand le pas suivant est un geste ou un choix (`laMain`). Le `dire` d'une page
  commence par `if (voix.occupee && !(await voix.place())) return` : ce qui suit attend son tour, ou s'oublie si
  l'enfant a déjà agi.
- *Règle* : toute réplique qui dit quoi faire porte `consigne`, sinon elle se perd quand on la coupe.
- *Robot* : `node outils/jouer-couper.cjs <page> [--doigt]` (dans le lien, avec les voix enregistrées).

*Un seul toucher coupe ET agit* (Jérémie, 23/12 : « je peux directement cliquer sur la clé, ça coupe le dialogue et ça passe à la suite »).

- *L'élan* : couper une réplique saute aussi celles qui la suivent de près (`ELAN`, 1,2 s de la page), jusqu'à ce que l'enfant ait la
  main. Une mise en scène plus longue entre deux répliques, et c'est une autre scène : elle se dit. Le `dire` d'une page demande
  `voix.saute(…)` juste après avoir écrit sa bulle.
- *Le toucher gardé* : ce que visait ce toucher (son rayon, pris de là où était la caméra) est refait dès que la page ouvre ce qui se touche.
  `Navigation.montrer` le fait seule, si la page a donné `nav.prendre` ; une page sans Navigation appelle `donnerLaMain(essai)` (le tri).
  Un chemin qui s'en va ne compte que s'il est seul ouvert : on touche souvent le sol pour couper, sans vouloir partir.
- *Rien de perdu* : s'il ne visait rien d'utile, la dernière réplique sautée (elle dit quoi faire) se dit pendant qu'il a déjà la main.
- *Le moteur n'a plus que des paroles avant un geste* : elles se disent toutes pendant que l'enfant a la main (`src/la-main.ts`).
- *Robots* : `jouer-passages.cjs … --pendant` (le bon objet touché pendant « relis bien ») ; `jouer-sauter.cjs` (un toucher, puis ce qui se dit).
- *Toute l'histoire, dialogues coupés* (23/12) : `outils/toucher-pendant.cjs` se charge devant n'importe quel robot
  (`NODE_OPTIONS="--require …"`), touche l'image à chaque réplique et signale celles qui sont perdues. Quatre leçons :
  *couper n'enlève rien à l'enfant* (le papier tenu au tableau d'enquête reste en main quand on touche à côté) ; *le 🔊 d'une
  consigne se montre avant de demander `voix.saute`*, sinon il manque quand elle est coupée ; *ce qui ne répondrait pas ne
  prend pas le toucher* (un moineau déjà en vol cachait le chat). *Un simple toucher n'arrête pas la caméra*
  (`src/camera.ts` : seul un doigt qui glisse la prend ; elle restait à mi-chemin, la porte à toucher hors de l'écran). La nuit et la montagne : `VITE=0` ; leur `#vite` va 8 fois plus vite.

## Montrer où toucher pour se déplacer (23/12)

Demande de Jérémie (essai au téléphone) : « on ne sait vraiment pas où cliquer pour naviguer […] laisse en surbrillance, ou que
parfois ça clignote » ; et la mascotte dit « les choix qu'elle a ». Remplace, pour les CHEMINS seulement, « rien ne brille au repos ».

- *Un rond doré par chemin ouvert* (`src/reperes.ts`, posé par `Navigation.montrer`) : toujours là, au doigt comme à la
  souris (Jérémie, 26/12 : « laisse les flèches » ; avant, elle s'éteignait à la souris). Même taille à l'écran partout ; hors du cadre, collé au bord, où il se touche. Il évite la
  bulle, les boutons du bas, la pause et les ronds de la page. Une page donne seulement sa caméra : `nav.image(horloge, R.camera)`.
- *Le tout premier déplacement s'explique, une seule fois* (Jérémie, 26/12 : « juste pour celle-là, pour lui expliquer comment le jeu
  fonctionne ») : au quai, `PREMIERE_FLECHE` (prologue.ts) dit de toucher le rond à flèche, qui sautille jusqu'au toucher ; redit une fois
  après 20 s sans toucher. Les flèches suivantes n'ont pas ce conseil.
- *Ce qui est un chemin* : `estChemin` (un lieu des fiches, `aller:…`, `chemin:…`, le train) ; sinon `repere: true` sur la chose (l'entrée
  des grottes, la passerelle). Jamais une lettre, une boîte, un bras de poteau à lire, ni « dormir » (essai : `src/chemins.test.ts`).
- *Plume dit ses chemins* (`src/chemins-dits.ts`, textes dans `src/chemins-dits.textes.ts`) : à l'arrivée s'il y en a deux au moins, une
  fois par lieu, et en dernière relance ; le rond du chemin nommé sautille (`nav.parler(vers)`). Un toucher arrête la liste. Un
  nouveau lieu = ses phrases dans ce fichier. Rien pendant le prologue (son but est dit par `prologue.ts`), ni avant la dispute du pont.
- **Une étiquette dit où mène chaque flèche** (Jérémie, 24/12, à l'alpage : « Je ne sais pas où vont ces flèches »). Un mot court est
  collé au rond (`src/chemins-noms.ts`, dessin et placement dans `reperes.ts`), visible quand le rond l'est, au doigt comme à la souris ; il
  se touche aussi. Il se met dessous, sinon dessus, à droite ou à gauche, pour ne couvrir ni un rond, ni un autre mot, ni un bouton.
  Un lieu nouveau = son nom dans `NOMS` (essai : `src/chemins.test.ts`). Rien d'écrit sur la place (le poteau et les
  enseignes suffisent : choix de Jérémie, 24/12), ni, à la halte de la rive est, les mots des bras du poteau : c'est ce que l'enfant doit lire.
- **Le nom d'un lieu reste dans l'image et hors du calendrier du courrier** : `nommer` (reperes.ts) compte les deux dans son choix de place.
- *La flèche suit le chemin là où est le rond* (`sensDuChemin`, navigation.ts), pas sa dernière étape : un sentier de montagne tourne, et
  dans la forêt la flèche de l'alpage montrait la gauche alors que le sentier part à droite.
  Sur une porte, elle se dessine à son seuil et relevée : à hauteur d'œil, « tout droit » se voyait comme « à droite » (l'entrée des grottes).
- *À la souris, un seul rond* (Jérémie, 23/12 : « Bizarre les doubles cercles ») : survoler un chemin fait grossir son rond (`survole`,
  reperes.ts), qui se montre même entre deux battements. Le sol ne s'éclaire plus : dans la rue, le fichier de lieu et le décor déclarent
  chacun leur bout de chemin, d'où deux flaques claires. Les deux se touchent toujours ; une porte ou un panneau s'éclaire encore.
- *Un bouton écrit et sa flèche vont ensemble* (Jérémie, 24/12, la halte ; `src/liens-boutons.ts`), à la souris : sur le bouton, le
  rond de son chemin se montre, seul (`designes`, reperes.ts) ; sur la flèche, ou sur ce qui vaut le même choix, le bouton s'éclaire.
  Un bouton de `montrerBoutons` est relié tout seul si son id est le `vers` de la chose (ou `option:<id>`) ; sinon, `vers: […]`. Une
  page qui dessine ses propres boutons appelle `relier(bouton, vers)`. Sans rond dans l'image, la chose elle-même s'éclaire. Entre
  deux pages (montagne.html et son lieu) : `designer` et `surSurvol` de src/pilote.ts. Robot : outils/jouer-boutons-fleches.cjs.
- *La sortie reste là pendant qu'on propose un jeu* (Jérémie, 26/12, chez Rosalie et au théâtre : « on ne sait pas par où sortir ») :
  `proposer` et `devantLesSorties` (src/proposer.ts) demandent à la page de montrer ses chemins (`preterSorties`, tournee.ts ;
  `Navigation.montrer(…, enPassant)`). Un seul chemin : sa flèche ; plusieurs : une seule flèche au nom du lieu, qui ramène au plan
  large (de près, elles s'entassaient). La toucher vaut « Une autre fois », sans réplique de plus. Seuls le rond et son nom se
  touchent, pas le sol : il sert à couper une réplique. Un jeu nouveau qui pose sa question avec `proposer` l'a d'office ; avec
  `montrerBoutons`, l'entourer de `devantLesSorties`. Robot : `outils/jouer-sorties.cjs`.

- **Des boutons sur l'image ne couvrent rien de touchable** (`#choix.en-bas`, `src/nuit.css`). À la halte, au téléphone, les
  grands boutons couvraient Plume et le poteau : toucher le bras de l'alpage choisissait l'observatoire. Sous 480 points de
  haut, ils tiennent en bas, entre les ronds du coin et la pause. Un robot au format téléphone doit jouer CHAQUE ordre.

- **Une clôture se passe par son portillon** (23/12, la lettre du tilleul : Plume entrait par le portillon et ressortait à travers la
  barrière vers une boîte ou vers la place). `acces` ne valait que pour les trajets qui le lisaient. Désormais un lieu déclare ses
  `clotures` (une ligne au sol, un point de chaque côté de l'ouverture), et `sautiller` y fait passer TOUS les trajets
  (`parLesPortillons`, navigation.ts). Une clôture nouvelle = une ligne dans le fichier du lieu. Robot : `outils/jouer-barriere.cjs`
  (`--heros plume,pistache,…`) ; il suit Plume jusqu'au bout de la SUITE, pas seulement jusqu'à la chose touchée.
- **Placer un rond doré à la main** (23/12, la boulangerie de la place) : `rond: [x, y, z]` sur la chose touchable du fichier de lieu,
  quand sa porte est derrière un panneau. Un rond placé ainsi ne s'écarte que du bouton de pause, pas de tout le coin bas droit.
- Un rond couché à plat sur le sol (boulangerie et rue de Mirabou, sur la place) : `auSol` dans le fichier du lieu, `au` (son milieu) et
  `vers` (ce que sa flèche montre), en [x, z]. Il garde à l'écran la taille des autres ronds (Jérémie, 23/12 : pas plus gros) et s'étire un peu
  dans la profondeur, comme une flèche peinte sur la route, pour se lire de biais. Le poser là où ni panneau, ni boîte, ni lettres ne le
  couvrent. Il se touche à 16 points près seulement, pour laisser leur place aux panneaux voisins. Hors de l'image, le rond debout revient.
  Sous les boutons du bas, le rond debout le remplace aussi, au-dessus d'eux.
  Sous un panneau, le rond mène où dit le panneau : celui du moulin est sous « MOULIN », la boulangerie a le sien, plus à gauche.
- **On sort du côté où se trouve le lieu suivant** (Jérémie, 23/12, à la boulangerie : « Bizarre de sortir par le côté alors que c'est
  derrière ») : avant de poser une sortie, regarder sur le plan de l'île où est le lieu suivant par rapport à la caméra. S'il est derrière,
  tourner la vue pour qu'il se voie. La boulangerie se joue ainsi SUR la vraie place : `VOISINS` (tournee.ts) la pose dans le repère de sa
  façade, la place et la rue autour ; ce que la place a en double (façade, lettre) est caché (`DOUBLONS`) ; la fontaine et ses bêtes se
  touchent comme sur la place (`autourDeNous`) ; `soleil` (fichier de lieu) garde les ombres dans le même sens. L'ancienne rue peinte exprès
  (`boulangerie_rue`, étal, banc) ne sert plus dans la tournée.
- **Un chemin fermé dit pourquoi** (`FERMES`, chemins-dits.textes.ts ; `surZone`, navigation.ts) : toucher le panneau « MOULIN » pendant la
  tournée fait dire à Plume qu'elle la finit d'abord ; le soir, qu'elle ira demain. Un chemin fermé de plus = une ligne.

## L'heure de dormir : l'auberge sur la place (23/12)

Demande de Jérémie : « Plus le choix, il est l'heure de dormir, mais c'est l'enfant qui va trouver l'auberge sur la place, où il est
accueilli. Bien sûr on lui dit où aller précisément à l'oral. » Remplace le choix du soir (dormir ou se promener).

- *Le moteur* : `fin-du-prologue` donne les deux lettres et fait tomber le soir ; le moment `a-l-auberge` (place) porte la
  récompense, `prologue.fini` et la nuit. Entre les deux, `HEURE_DE_DORMIR` (prologue.ts) tient ; la page la lit par `auDodo()`.
- *Ce soir-là, une seule chose à faire* : sur la place, seule la porte de l'auberge (ou Rosalie) s'ouvre ; un autre chemin fait
  dire « Il est tard » ; ni jeu annexe, ni troupe, ni indice de lettre. La lumière du soir est celle du courrier (`lumiereDuSoir`).
- *Guider sans faire à sa place* : le but dit où est l'auberge ; après 20 s il se redit et la porte montre son rond doré ; puis
  « Cherche le mot AUBERGE ».
- *Qui accueille* : `AUBERGISTE` (prologue.ts), Rosalie en attendant le vrai aubergiste ; `CHEZ_L_AUBERGISTE` (tournee.ts) dit d'où il vient.
- *Robots* : jouer-tournee (`--soir` : cette fin seule), jouer-tournee-lettres, jouer-prologue, jouer-fin-journee. Un parcours borné à N jours ne voit pas une
  fin qui fait dormir : voir `auSoir` dans robot.test.ts.

### Un chemin fermé dit où aller à la place (26/12)

Jérémie : Plume disait « je finis d'abord ma tournée » alors que tout était distribué ; il ne manquait que d'aller voir Barnabé.
Un refus dit donc l'étape où l'on en est (`FERMES`, chemins-dits.textes.ts ; `direFerme`, tournee.ts) :

- il reste des lettres : « je finis d'abord ma tournée », puis le but du moment est redit ;
- tout ce qu'il faut est remis (`aValider`) : aller voir Barnabé à la poste, et le chemin de la poste se montre ;
- le soir : dormir à l'auberge (`TROP_TARD`), et la porte montre son rond doré tout de suite.

Le panneau MOULIN passe devant la porte de la boulangerie : le doigt sur le panneau, c'est le moulin (`panneauDevant`).

Robot : `outils/jouer-moulin-ferme.cjs tournee|barnabe|soir [--pixel7]` (une minute chacun).

## Remarquer, puis choisir d'y aller (23/12, le matin sur la place)

Jérémie : la mascotte partait seule lire le journal, « on ne sait pas pourquoi il y va » ; et elle traversait le banc.
- **Une chose à voir se remarque** : la mascotte se tourne vers elle, la caméra la montre un instant (si un arbre la cache), une
  réplique la nomme, puis deux boutons écrits ; la chose et l'autre chemin se touchent aussi dans l'image (`remarquerLeJournal`).
- **`contourner` ne pousse un point que de 40 cm** : il ne fait pas le tour d'un banc. Une chose derrière un gros meuble a ses
  points de passage (`acces` du lieu), repris à l'envers en repartant (`quitter`).
- **Qui arrive pour parler trouve la mascotte tournée vers lui**, où qu'elle ait été avant (`rejoindreMargot`).
- Essai direct : `tournee.html#partie&matin`. Robot : `outils/jouer-matin.cjs` (`--choix journal|moulin`, `--image`, HEROS, SONDE).

## Rappeler qu'un texte se relit (23/12)

Demande de Jérémie : « il regarde les planches, mais il ne sait pas forcément qu'il y a un bouton pour revenir à la notice ».

- *Un seul rappel pour tous* (`src/a-relire.ts`) : tant que l'enfant cherche, Plume dit qu'on peut relire et le bouton du texte
  s'allume (halo doré, `.a-relire`). Après 25 s de recherche, puis toutes les 70 s ; relire remet à zéro. On désigne le BOUTON,
  jamais la réponse. Le temps court même s'il touche (celui qui se trompe sans relire est celui qu'on aide) ; il ne coupe
  aucune parole (6 s de silence d'abord). Phrases : `RAPPEL_DU_MOT` (prologue.ts), `RAPPELS_DU_PONT` (pont.ts).
- *Au pont*, un papier reçoit son rappel par le champ `rappel` de l'`Ecrit` ; notice, liste et plan du barrage l'ont. Un autre
  papier : une phrase dans les fiches et ce champ.
- *Les ronds du coin se mesurent* (`src/coin.ts`) : l'encoche d'un téléphone n'est connue que de la page qui enchaîne, pas du
  cadre du tableau. Un bouton rangé à droite des ronds prend `--coin` ; au-dessus, `--coin-haut`. Jamais 168 ou 180 points.
- *Robot* : `outils/jouer-a-relire.cjs mot|notice|liste|plan` (le bouton allumé n'est couvert par rien, se touche pendant la
  parole, et on rejoue après). `#rappel=8` : le premier rappel au bout de 8 s.

## La cloche des grottes : dire de lire, et un geste qui va de soi (23/12)

Jérémie : « Pas d'indication pour dire de lire la consigne », puis « Pas évident qu'il faut rester appuyé, le mot dit tire ».

- *Un écrit du décor s'annonce* : la mascotte dit qu'il y a un mot, où il est et qu'il dit quoi faire ; jamais ce qu'il dit.
  L'objet qui porte l'écrit s'éclaire pendant la phrase (une vraie lumière : un halo posé devant cachait les mots).
- *Étendu le 24/12 à sept autres écrits* (notice, liste des fagots, deux mots, baromètre, poème bleu, porte de l'observatoire,
  deuxième gazette) : un pas `dit` juste avant le pas `defi`, dans les fiches ; la caméra montre déjà l'objet. `consigne: true`,
  sauf si la page redirait la phrase une fois le papier rangé (le poème). Un écrit nouveau suit la même règle.
- *Le geste suit le verbe écrit* : « tire » = toucher la corde ou la tirer vers le bas, un coup par geste (sur `pointerup`, dès
  26 points de tirage, ou après 0,45 s si l'on tient). Le geste s'explique une fois, après la lecture (« Touche la corde pour
  tirer ! ») ; le nombre, jamais. `maintenir.ts` reste pour ce qui dure (lianes, radeau).
- *Se tromper renvoie au texte* : trop peu, l'écho seul ; trop, Mamie rit de loin et ne vient pas (avant, elle venait quand
  même : on réussissait sans lire). La pierre se touche pour la relire ; relire remet le compte à zéro.
- *Compter le silence en images* : la page rend le compte après 2,4 s sans coup, mesurées image par image (0,1 s au plus) ;
  en temps réel, une machine lente coupait l'enfant entre deux coups.
- *Robot* : `outils/jouer-grottes.cjs --voie trop --patience` (touche et tire, trop peu, trop, pierre relue, relance).

## La lanterne à la rivière : un toucher, un effet qui se voit (23/12)

Jérémie : « Comment je lève la lanterne ? », « si j'appuie, ça ne fait rien ». Il fallait rester appuyé 4 s ; le bras ne bougeait
pas, et la branche tirée se cachait derrière le barrage.

- *Un toucher suffit* (dès l'appui : court, long ou glissé). « Maintenir » se garde pour ce qui se tient vraiment, et s'explique.
- *D'abord pourquoi, puis quoi toucher* : « Il fait trop noir ! », puis « Touche ma lanterne » (tempete.ts, LANTERNE) ; l'aide
  écrite en bas ; un halo qui bat autour de la lanterne (quoi faire, pas une réponse à trouver) ; la relance redit la consigne.
- *L'effet se voit tout de suite* : `Lanterne.leve` (0 à 1) lève le bras, la lanterne passe au-dessus de la main, la lumière
  grandit ; la caméra monte (vue `tirage`) pour montrer la branche et les castors par-dessus le barrage.
- *Voir la scène sans doigt posé* : `tempete-barrage.html#partie&pilote`, puis `scene.regler(…)` et `scene.geste()`.
## Le nœud d'Ondine : le nombre se lit (23/12)

Jérémie : « Les 2 tours sont importants ? Il faut le lire ? ». Depuis que Plume nouait toute seule, on réussissait sans lire.

- *Un geste simple peut rester un défi de lecture* : la corde (Plume la prend), un toucher sur le poteau par tour, la corde pour
  passer le bout et tirer. Le geste s'explique (une fois, la corde prise) ; le compte n'est que dans le mot d'Ondine.
- *Rien ne trahit le moment de s'arrêter* : corde et poteau s'éclairent toujours ensemble, on peut faire un tour de trop, et l'on ne
  juge qu'une fois la corde tirée (ou au quatrième tour). Raté : le nœud glisse, la corde retombe, une réplique renvoie au mot et dit
  « depuis le début » ; ni combien, ni trop ou pas assez. Issues `trop` et `trop-peu` de `veille.port`, `PAROLES_NOEUD`.
- *Aucun toucher perdu* : les tours demandés vite se font l'un après l'autre (`Nouer.ajouter`), le rebond d'un double toucher
  (220 ms) ne compte pas. `Nouer.glisser` défait un nœud ; `Corde.tenue` tient aussi le bout libre.
- *Un écrit à lire et une bulle à la fois* : l'écrit se range sous la bulle (`legendeSousLaBulle`, src/pilote.ts).
- *Robots* : `jouer-port.cjs`, et `jouer-nuit.cjs --plan mieux` (un tour, trois tours, puis deux).

## Le passage complet du 23/12 (au téléphone) : ce qu'il apprend
- **Un bouton flottant et un choix écrit ne se partagent pas le bas de l'écran** : « Le mot de Margot » passait sous « Oui, c'est
  fini ! ». Quand `#fin-tournee` ou `#choix-ecrit` est là, `#flottants` monte au-dessus de la maison (tri.css). Une question
  écrite sur la scène a toujours un fond clair.
- **Un robot vise quand l'image est posée** : `ou(…)` lu deux fois de suite au même endroit (jouer-courrier.cjs, `toucher`).
  Sinon, machine chargée, le doigt tombe à côté et l'on croit le jeu bloqué.
- **Un chemin passe à 60 cm du milieu d'un mur** : les ailes s'ouvrent à chaque petit saut (cabane du quai, 13 cm). Une chose
  qui vient au-dessus de la tête monte d'abord, puis se déplace : tout droit, elle traverse le visage (la dent de d8-3).
- **Lancer le passage** : la partie entière du courrier dure plus d'une heure sous la sonde ; la partager avec `--mots`.

## Porter, d'un bon pas (23/12)
Jérémie, au radeau : « Animation super lente ». Un tronc prenait 19 à 22 s, quatre fois de suite : des sauts de 13 cm et d'une seconde.
- **À la source, pas dans la page** : `src/porter.ts` règle son allure (`CHARGE`, `SAUT`, `MARCHE`, `RYTHME`, `DEMI_TOUR`). Un tronc : 7 à 8 s ;
  une planche du pont d'essai : 5 s. Le « 1,6 fois plus vite » de la page du pont est retiré.
- Chargés aussi, seuls les petits oiseaux sautillent ; les autres marchent (`marcher`), et l'objet suit leur bassin (sinon le menton entre dedans).
- Le chemin est une courbe lue sans mémoire (`Trajet`) : on se tourne peu à peu, sans à-coup aux points de passage.
- Encore accroupi, on ne marche pas (les genoux entrent dans le ventre) : un saut à ras de terre.
- Banc : `scene/porter-tronc.json` (Pistache). Il n'est pas « propre », ni avant ni après : en prenant un objet posé par terre, les mains
  restent courtes et la tête touche le tronc un court instant. À reprendre à part, comme `porter-planche`.

## La page de relecture (23/12) : tout relire sans rejouer

Demandée par Jérémie : https://claude.ai/artifact/HVCz1uhAD7whv2dSvW1Rkv (privée). Toute l'histoire dans l'ordre, avec
les flèches selon les choix ; par tableau, l'image de la caméra, les voix des huit mascottes, les écrits, les sons, les
animations au toucher ; « Modifier » ouvre un fil. RÈGLE : elle est toujours à jour, donc refaite à chaque publication du ★.

- `outils/relecture/maj.sh [voie…]` refait la page, dit quoi publier ; `maj.sh --ranger` après la publication.
- Rien n'est recopié à la main. `fabriquer.ts` lit les fiches, les `*.textes.ts`, le courrier, les index de voix, la table des
  sons et les décors ; `histoire.ts` dit seulement quelle case raconte quel moment, et où mènent les choix.
- UN MOMENT, UN FICHIER DE TEXTES OU UN SON QUE PERSONNE NE RÉCLAME arrête la fabrication et se nomme : lui donner sa case
  dans `histoire.ts`. C'est ce qui empêche la page de vieillir en silence.
- Les images viennent des robots : `espion.cjs` se charge avant eux (`NODE_OPTIONS=--require`), regarde la bulle, les écrits,
  les boutons et les farces, et photographie à chaque changement. Aucun robot n'a été modifié. `voies.txt` : quel robot, avec
  quelles options ; `jouer.sh <dossier> <voie…>` en joue quelques-uns.

- JOUER UN SEUL DÉFI (onglet « Jeux et défis », demande de Jérémie du 23/12) : `jouer.html#depart=<id>` ouvre un défi de l'histoire
  sans ce qui le précède. `src/departs.ts` en fabrique la partie par le moteur, comme une partie reprise ; rien n'est gardé, et
  « C'est fini ! » propose de rejouer. `&jeu` : un jeu du village joué à part, sur un registre à lui. La liste :
  `outils/relecture/defis.ts`. Un défi ajouté = son départ, son premier moment dans `departs.test.ts`, sa ligne dans la liste.
  Robot : `node outils/jouer-seuls.cjs <donnees.json de la page>` ouvre chaque bouton et en garde une image.
- VOIX DE SYNTHÈSE RESTANTES (demande de Jérémie du 24/12) : la page marque chaque tableau, jeu et réplique que le jeu dit encore
  avec la voix du téléphone, pour la mascotte choisie, et sait ne montrer que ceux-là. Rien à tenir à la main : c'est compté
  d'après `apercus/prologue/voix/**/index.json`. Un jeu du village compte les voix de son seul fichier `*.textes.ts` (`module` dans
  `defis.ts` ; `TEXTES` si le fichier porte un autre nom) ; un défi de l'histoire, celles de tout son tableau.
  Hors du compte : « Lire avec Plume », toujours en voix de synthèse.
- LONGUEUR DES TEXTES (demande de Jérémie du 26/12) : « Textes à lire » (courts, moyens, longs, les trois) choisit ce que montrent les
  écrits et ce qu'ouvrent les boutons « Jouer » (`&version=`). L'onglet « Textes côte à côte » (`#textes`) aligne tout ce qui change.
  Rien à tenir à la main : `docs[id].v` vient des `versions` d'un défi ou d'un export `{ court, long }` d'un `*.textes.ts`. Une PAROLE
  qui change de longueur n'a pas de forme commune (deux seulement, aux grottes) : l'ajouter à `variantes`, dans `fabriquer.ts`.
  Les images viennent des robots en textes courts ; la page le dit.
- COLLISIONS (demande de Jérémie du 24/12) : l'onglet « Collisions » montre, tableau par tableau, chaque personnage qui entre dans
  une chose ou dans quelqu'un et que l'enfant voit, avec un film (une seconde avant, une seconde après, et de près au ralenti).
  Jérémie choisit « À corriger » ou « Je tolère » ; RIEN ne se corrige avant. « Faire corriger » envoie les siennes dans un fil.
  - `maj.sh <voie…>` contrôle aussi les collisions des voies rejouées ; `maj.sh --collisions [voie…]` ne fait que cela.
  - `collisions.cjs` se charge avant n'importe quel robot : l'horloge de la page avance de 0,1 s de jeu par image et rien n'est
    dessiné, sauf les films (`src/sonde-film.ts`) et une image sur quarante. `films.py` monte les images, `collisions.ts` range.
  - Le tri est dans la base de la page (collection `collisions`, clé = repère). Le repère d'une collision (lieu, qui, dans quoi,
    endroit à 80 cm près) ne change pas d'un contrôle à l'autre : `collisions/registre.json` dans les relevés. Tolérée, elle ne
    revient que si elle s'aggrave de plus d'un centimètre ; à corriger et plus vue, elle est dite corrigée.
  - MASCOTTES : le contrôle se fait avec Plume. Les autres attendent l'accord de Jérémie, une par une, et on n'y regarde que les
    collisions déjà repérées (`MASCOTTE=<id>` devant `collisions.sh`).
  - Une main dans l'objet qu'elle porte ou pousse n'est pas une collision (`porte`). Le nom d'une chose : table `CHOSES`.
  - L'onglet range par taille (10 cm et plus, 5 à 10, moins de 5) et met Plume à part ; « Tolérer les N montrées ici » a son « Annuler ».
    Ce qui dure 0,3 s au plus et reste sous 5 cm n'est pas listé (`FUGACE`). Les films sont groupés par huit : 358 petits fichiers
    dépassaient ce qu'une mise à jour peut envoyer.
  - Un robot arrêté sur « Je t'aide ! / Une autre fois » : un autre petit jeu s'est proposé en chemin. `outils/autres-jeux.cjs`
    (`refuser(p, sauf)`) répond « Une autre fois » ; au pas fin, les attentes sont multipliées (`COLLISIONS_PATIENCE`, 10).
  - Un film coûte dix secondes de calcul : la page s'arrête pendant ce temps, donc les délais des robots sont allongés.

Ce que ce travail apprend :
- Un robot qui ouvre `dist-<page>/` se contente du lien (`apercus/prologue`) : `jouer.sh` pose un raccourci et l'enlève. En
  `file://`, il faut `--allow-file-access-from-files`, car les pages du lien partagent leurs fichiers.
- La barre d'essai (Quai, Recommencer…) est rendue transparente, pas retirée : des robots la touchent.
- Une page claude.ai ne joue bien que des fichiers à elle. Des milliers de petits sons vont donc bout à bout dans quelques
  paquets, chacun lu d'un coup ; la page y découpe le son voulu.
- La reprise d'une partie (src/reprise.ts) sert à tout : une page qui sait se remonter d'après le moteur sait aussi s'ouvrir sur
  n'importe quel défi, sans code de plus dans le tableau.
- Un départ de tâche lancé depuis une page ne transporte pas de texte : la demande est d'abord écrite dans la base de la page,
  et le fil qui s'ouvre l'y lit.

## Une main ne cache jamais ce qui est écrit (23/12, Jérémie : « chaque main de mascotte ne cache pas l'écriture »)
- **L'étiquette de la fiche dit où l'on écrit** (`etiquettes`, `nom` pour la lettre). Dès qu'un objet en a une, `sortir.ts` et
  `donner.ts` choisissent la tenue : tour dans la main, côté du pouce, glissement le long du bord. Chaque tenue coûte ce
  qu'elle cache (`partCachee`), le bras qui entre dans le corps, le bras trop court, le poignet plié (`src/cache-ecrit.ts`).
  Un objet nouveau à lire en main : lui donner son étiquette, rien d'autre.
- **Ne regarder que l'écrit ne suffit pas** : la première tenue trouvée ne cachait rien, mais la main entrait de 6 cm dans le
  ventre. Pour un meuble à plusieurs cases, la même tenue se juge sur TOUTES les cases.
- **L'encre dépasse la ligne** : la boucle du M en lettres attachées sort de la hauteur annoncée par la police. `plaque`
  (`etiquette.ts`) mesure l'encre et décale ou rapetisse seulement si elle serait coupée. Sur la sacoche (HTML), le nom glisse
  dans sa ligne (`.basse`, `.haute`).
- **Contrôles** : `outils/lettre-mascottes.cjs <pages> <sortie> [--noms]` (les huit mascottes, deux lettres, part cachée) ;
  `outils/lettre-tenues.cjs` (les objets du vestiaire). Une mesure à 0 % ne vaut que si la mascotte est dans l'image : regarder.
- **Reste** : pour les cases du bas du casier, l'avant-bras frôle le ventre (1 à 2 cm, moins d'une seconde).
## Une question écrite se dit toujours (23/12)

Jérémie : « Ta tournée est finie, n'est pas dit par Barnabé ». La question était sautée avec la réplique d'avant (un toucher
saute celles qui suivent de près), et muette au retour d'un petit jeu ou d'une partie reprise.

- *Règle* : une réplique qui pose un choix se marque `consigne` et vient EN DERNIER dans son moment. Avant de rendre la main,
  la page regarde si elle a vraiment été dite (`dernierDit`, tournee.ts) ; sinon elle la redit.
- *Ne pas demander ce que le jeu sait* : tout est remis, `tournee-complete` félicite et enchaîne. La question reste s'il manque une lettre.
## La bouche suit la voix (23/12)

Demande de Jérémie : caler les bouches sur la vitesse et les moments de parole, « ça sonne faux souvent ». Avant, une bouche
suivait un rythme inventé (`Personnage.parole`, ou un simple balancement dans les lieux pilotés), sans aucun lien avec le
son : corrélation mesurée de 0,03 sur 1 135 répliques.

- **Mesurer** : `python3 outils/voix/bouches.py` écrit `bouches.json` à côté de chaque `index.json` des voix : l'ouverture 30
  fois par seconde (force de la voix, part des voyelles ouvertes, consonnes sifflées, creux entre deux syllabes). **À
  relancer après tout son ajouté, refait ou coupé** ; il ne remesure que ce qui a changé. Tout refaire : une minute et demie.
  Conflit de fusion : garder un côté et relancer. Oubli : `npx vitest run --root . src/bouche.test.ts` le dit.
- **Jouer** (`src/bouche.ts`, par `src/voix.ts`) : une page demande `voix.bouche(qui)`, rien d'autre. L'ouverture se lit à
  l'instant du son (`currentTime`), donc un départ retardé, une voix coupée, une pause ou une voix de mascotte jouée plus
  vite restent calés. Un lieu dans un cadre (nuit, montagne) : `boucheEnCours()` lit celle de la page du moteur.
- **Sans mesure** (son tout neuf, voix du navigateur) : les syllabes du texte et les pauses de la ponctuation, recalées à
  chaque mot quand le navigateur le dit ; la bouche attend que la voix parte.
- **Regarder et écouter** : `node outils/filmer-parole.cjs <page> <sortie.mp4>` filme une page du lien avec ses voix, à
  vitesse vraie malgré le rendu lent d'ici (deux secondes de machine par image : filmer court).
- *Resté à part* : les mascottes des exercices (`src/trois/acteur.ts`, voix du navigateur), les pages d'essai des visages et
  le chant de Rubis (passage de l’horloge) gardent un rythme inventé.

## La suite du choix de la conductrice (23/12)

Accord de Jérémie : « Ondine conduit » ou « Perle conduit » change quelque chose, sans bon ni mauvais choix.

- *En mer* (`larguer-l-amarre`, pont.ts ; `traversee`, bateau.ts) : Ondine file au large et chantonne, Perle la voit filer du
  ponton ; Perle va doucement, la côte derrière, et un dauphin saute (`src/dauphin.ts`, fait dans le code, rien à lire).
- *Au matin, au ponton* (`matin.loutres.*`, tempete.ts) : les deux loutres, maintenant à l'image, en reparlent. Rien si Plume
  est passée ailleurs que par le bateau. *Au courrier* (tour en bateau, m-7-1) : une phrase de Perle avant de partir.
- *Transmettre un choix d'un tableau à l'autre* : chaque page fabrique sa partie, un fait du moteur n'y passe donc pas seul.
  La page finit par `signalerFin({ conduit })`, jouer.ts le garde (et le sauve avec la partie), puis le donne par l'adresse
  (`&conduit=perle`) ; `avecLeBateau` (nuit-partie.ts) repose les faits.
- *Se parler pendant qu'une chose avance* : `traversee` ne fait pas attendre ; la suite attend `auBout`. Avant, tout ce qui se
  disait après la traversée tombait dans le noir du fondu.
- *Essayer* : `bateau.html#abord` commence à la marée haute ; `nuit.html#matin&conduit=perle`. Robots : `jouer-bateau.cjs
  --conduit`, `jouer-nuit.cjs --conduit`, `jouer-suite.cjs`.

## L'eau qui se comprend (24/12)
Jérémie, à l'abreuvoir de l'alpage : « On dirait que la prise d'eau est en hauteur. Et c'est quoi ? » La rigole restait à niveau, donc
commençait au-dessus du ruisseau, et le bac était un tronc plein avec une bande d'eau dessus, vu par le petit bout.
- **On suit l'eau** : le ruisseau continue à côté ; une planche entre deux pierres le retient ; la rigole y puise à la hauteur de l'eau et
  DESCEND ; le trop-plein retourne au ruisseau. Une prise d'eau ne se fait jamais plus haute que l'eau qu'elle prend.
- **Un contenant se montre par son long côté, vraiment creux** (quatre parois et un fond), l'eau presque à ras bord ; quelqu'un qui s'en
  sert (la brebis) dit à quoi il sert mieux qu'un mot.
- Les hauteurs de la prise sont dans `RETENUE` (`src/alpage-relief.ts`) et `PRISE` (`alpage_abreuvoir.py`) : à changer ensemble, avec la
  pente du pré à cet endroit. *Piège* : deux tracés qui se suivent creusaient deux fois leur lit au raccord ; on prend le plus proche.


## Le volet de la boulangerie, la nuit de la tempête (23/12)

Jérémie : « Le volet n'est pas en haut. Pas cohérent. […] Le héron doit être utile », « rester appuyé n'est pas clair ».
- Le volet qui claque est à l'étage (`volet.e0d`), les autres sont fermés, les lampes soufflées. Deux touchers, plus d'appui
  long : le volet (Hector déplie son cou et le ferme), puis le crochet du mur (Plume y met la corde ; Hector ne peut pas lâcher).
- Le cou d'Hector (24/12, Jérémie : « On aura pas cette tête hein ? ») : un tube droit, blanc et long de plus d'un mètre faisait
  tuyau. Il saute maintenant sur un tonneau (moitié du chemin), et le cou est effilé, en S, aux couleurs de hector.py, le bec
  tourné vers ce qu'il tient. Leçon : un membre qui s'allonge garde sa forme et ses couleurs, et l'on rapproche d'abord le corps.
- Règle : la boulangerie a besoin d'« en-haut » (Hector) et de trois paires de mains. Sans lui, Plume saute, c'est trop haut,
  et la nouvelle suivante de Margot dit que le volet va tomber : on peut encore changer l'équipe.
- Moteur : un pas `geste` accepte `si`, et une veille peut enchaîner plusieurs gestes (`nuit.ts`, `veiller` dans `nuit-partie.ts`).
- Le long cou : l'os `head` est porté au volet après `vivre()`, un tube dessine le cou entre le buste et la tête. Propre à la scène.
- Leçon : quand un mot à lire dit une chose (« tout en haut »), l'image et le geste doivent la montrer, et le personnage que
  le mot désigne doit être celui sans qui rien ne se fait.
- **Sur la vraie place** (24/12) : `src/autour-place.ts` remet le décor de la place (le même fichier que la tournée) dans
  le repère de la façade ; rien n'est recopié. L'ancienne rue peinte (`boulangerie_rue`) ne sert plus au jeu. La pluie, la nuit et les
  éclairs viennent de `meteo.ts`, comme au port et au barrage. Le théâtre touche la boulangerie à gauche (x < -1,9) : personne là.
## Marcher pendant que l'autre parle (24/12)
Jérémie : « Le temps est long » entre Lola, à la lucarne, et Lili. Lili ne partait qu'après la dernière phrase, hors de l'image : 9 s de
silence. Dès que la caméra est à la lucarne, elle est en bas du passage et finit son chemin (`liliArrive`, `src/pont.ts`) : 0,9 s.
- Un trajet que la caméra ne montre pas se fait pendant la réplique d'avant ; l'étape suivante attend seulement qu'il soit fini.
- Si l'enfant coupe les répliques, la caméra va aussitôt à celui qui arrive : on le voit finir son chemin, jamais un plan vide.

## Les petits ponts de la voie (24/12, Jérémie devant l'ancien ponceau : « pas un vrai pont ça »)

Un ouvrage qu'on regarde d'en haut ne se lit comme un pont que si l'on voit **l'eau passer dessous** : il faut du vide.
L'ancien ponceau avait une voûte peinte, 85 cm sous des rails, dans un fossé de 55 cm : de la caméra du jeu, une bande de
ballast. Ce qui compte, dans l'ordre : creuser et élargir le ruisseau autour de l'ouvrage (`presDuPont`, halte-relief.ts),
une vraie arche (claveaux en saillie), des parapets et quatre dés qui dépassent, rien de haut devant la face aval.

- *Commun* : `atelier/objets/_pont_voute.py` (`pont_voute(o, z0, z1)`), dont sortent `voie_pont` (la voie seule, près du
  moulin) et `halte_pont` (la voie et le passage des piétons, comme au pont du moulin) ; `voie_passage`, des planches là où un
  sentier coupe la voie.
- *Corrigé à la source* : les tronçons de voie de la halte étaient posés chacun à la hauteur du terrain sous leur milieu ; le
  dernier tombait de 1,5 m et la voie s'arrêtait en l'air. La voie est de niveau, c'est le terrain qui la suit (`remblai`).
- *Carte de l'île* : les ruisseaux passent sous la voie, les vrais rails suivent la pente ; une arche se garde ronde en
  miniature avec l'écart serré (`PLAT`, outils/miniatures.ts).

## Un sentier passe l'eau sur quelque chose (24/12)
Jérémie : « pour aller à l'alpage il traverse le bloc de rocher et traverse le ruisseau comme ça ? », puis « il passe à travers le pont ».
- **Le sol d'un lieu, c'est où l'on pose le pied**, pas le terrain : un pont, un gué doivent être dans la fonction `sol` du lieu
  (`solDeLaHalte`, `solDesMurmures`, `solDeLAlpage`). Donner `hauteur` à `LieuPilote` fait marcher dans le lit du ruisseau, sous les planches.
- **La passerelle de rondins est commune** (`src/rondins.ts`, deuxième usage) : `poserRondins` l'appuie sur ses deux rives (penchée s'il le
  faut), `surRondins` donne le dessus des planches, `genePlanches` écarte les rochers semés. Halte : `PASSERELLES` (halte-relief.ts).
- **Un chemin où l'on marche se voit** : les départs vers la forêt et vers l'observatoire sont dans `CHEMINS` (terre battue, arbres écartés).
- **Une chose loin de l'attente a son chemin** : `par` d'une `Chose` (lieu-pilote.ts) ; on en revient de même. Sans lui, on va tout droit
  (vers Chevrette, elle passait à travers le muret de l'enclos).
- **Essai** : `src/chemins-eau.test.ts` refuse un chemin de la montée qui met les pieds dans l'eau. Lieu nouveau avec un ruisseau : une ligne dans `LIEUX`.
## Ce que la sacoche garde longtemps : dire d'où ça vient et à quoi ça sert (24/12, la pomme de Lucie)

Jérémie, à l'alpage, devant une pomme sur un papier crème : « Je ne comprends pas d'où vient cette lettre et pourquoi ça montre
ça quand je clique ». Lucie l'avait donnée la première journée ; rien ne le rappelait.

- *Un objet n'est pas une enveloppe* (`OBJETS`, src/sacoche.ts) : un rond, son image, son nom dessous. Un autre objet à donner
  un jour = une ligne de plus.
- *Le toucher répond par la voix et par l'image* : Plume dit d'où vient la pomme (une fois), pour qui elle est et où la poser ;
  l'image montre Chevrette et la pierre plate, seule chose ouverte, avec un rond doré au-dessus (`repere` et `dessus` d'une
  `Chose`, src/lieu-pilote.ts). Seulement pour guider, jamais sur une réponse à trouver. Toucher Chevrette vaut toucher la pomme.
- *Le moteur le rappelle aussi* : le mot de Gisèle lu, `la-pomme-de-lucie` (MO32, MO33). Oubliée jusqu'à l'observatoire, MO16b
  dit d'y retourner, et MO16a, à l'arrivée, où la poser (la relance redisait « Je retourne à l'alpage »… à l'alpage).
- *Un détour fini, on redit le but d'avant* : sinon la relance redit de toucher une pomme déjà donnée.
- *Piège* : deux `dire` à la suite dans un même `voix.libre` se bloquent (le second attend la fin du tout) : un `libre` chacun.
- *Robot* : `outils/jouer-pomme.cjs [--chevrette] [--rappel] [--doigt --taille 915x412]`, environ 30 s.

## La balançoire des écureuils : monter vite, et en riant (24/12, Jérémie : « Rien de rigolo pour monter plus vite ? »)

Dans la forêt des Murmures, une balançoire à contrepoids monte Plume jusqu'au dernier lacet. La première fois, Noisette et Moka sautent dans le panier du haut ; ensuite c'est leur sac de noisettes. Le sentier reste ouvert : le choix se fait par deux boutons (moment `monter-a-l-alpage`, répété).

- **Commun, né à la deuxième fois** : `src/balancoire.ts` (siège, brins tenus, s'asseoir dessus, branches et feuilles), tiré de la liane du pont. `src/liane.ts` et `src/balancoire-monte.ts` s'en servent.
- **Propre à la scène** : `BalancoireMonte` (les deux lianes, les roues, le panier, le sac, la caméra de la montée) ; sa place est `BALANCOIRE` (`src/murmures-relief.ts`), lue aussi par ce qui pousse (`surBalancoire`) et par la carte de l'île (`FAITS`).
- **Mesurer d'abord** : le trajet entier faisait environ 2 min, dont 75 s de lacets. C'est ce morceau-là qu'on remplace, pas tous les trajets.
- *Leçon, caméra* : `cam.figee` arrête aussi le suivi de Plume au téléphone (`suivre`), pas seulement le repos. Sans cela, sous 480 px de haut, l'œil avançait tout seul dans les fougères. Regarder TOUJOURS une nouvelle vue à moins de 480 px de haut et au-dessus : ce ne sont pas les mêmes images.
- *Leçon, image* : ce qui doit se voir au croisement (Moka la tête en bas) commande la place du reste : la fourche est au tiers du trajet, pas au milieu, et la perche est derrière le panier.
- Robot : `jouer-montagne.cjs --montee balancoire` (défaut) ou `sentier` ; un toucher pendant la montée doit la faire tourner.

## Le souvenir de la partie, du premier choix jusqu'à la fête (24/12, lot S0)

Les choix passaient d'une page à l'autre dans l'adresse ; rien ne gardait toute la partie, que la fête devra relire.

- *Où* : `src/souvenirs.ts`, clé `plume.aventure.souvenirs.essai` (une par mascotte), à part de `plume.save`, de la reprise et des jeux annexes.
- *Écrire* : `const DEPART = etat` juste après avoir fabriqué la partie, puis `souvenirs.retenir(H, DEPART, etat)` juste avant `signalerFin`
  (en plus, par où Plume passe la rivière : `'radeau'`). Un essai refuse un tableau qui l'oublie (`souvenirs.test.ts`).
- *Garder un fait de plus* : `pourLaFete: true` dans sa fiche, rien d'autre à changer. Un fait nommé (`libelle`) et un indice appris le sont toujours.
- *Reposer* : `etat = souvenirs.reposer(H, etat)` au début d'une page, sur la partie qu'elle a fabriquée : la suite se joue avec les vrais choix.
- *Ce qui s'est dit au passé ne se redit pas* : la partie fabriquée d'une page ignore les scènes `auto` jouées avant elle, et elles
  repartaient des jours plus tard (Barnabé et ses « deux lettres », aux préparatifs). `reposer` marque jouées celles du matin d'après
  la tempête (`duMatinPasse`) ; un chapitre nouveau qui a des scènes `auto` y ajoute les siennes.
- *Relire* : `souvenirs.voie()`, `bilan('port')`, `traversees()`, `conductrice()`, `mamieAGuide()`, `chevrette()`, `lumiere()`, `indices()`,
  `invites()`, `fait(id)` ; null ou vide : on ne sait pas. L'adresse passe devant : jouer.ts la donne encore, les robots forcent par elle.
- **Leçon : une page suppose plus qu'elle ne sait.** Elle fabrique sa partie (la rive est fait toujours conduire Perle) : garder son état
  tel quel aurait gardé des choix que l'enfant n'a pas faits. On garde la différence entre la partie fabriquée et la partie finie. Une page qui
  fait encore un pas supposé en arrivant le compte dans son départ (`arrivee`, rive-est-depart.ts).
- *Un essai* (`#tableau=…`) a un registre à lui, dans la mémoire de la page ouverte. Une partie neuve efface, à son départ seulement.
  Une partie d'avant ce registre est complétée à la reprise avec ce que jouer.ts se transmettait ; le reste de son passé n'est pas connu.
- Robot : `node outils/jouer-souvenirs.cjs [--seulement bateau,grottes,la-haut,efface]` (2 min) ; `jouer-prologue.cjs` vérifie l'arrivée, la tournée et le pont.

## La machine à inventions et la chanson de Pépin (lot JA8, 24/12)

Deux jeux annexes de la forêt des Murmures. *La machine* (`machine*.ts`, `invention.ts`) : trois rouleaux écrivent une phrase, le levier fabrique ce qu'elle dit (216 inventions) ; on invente, ou on lit une commande du village et on devine quoi fabriquer. La préférée va vivre sur la place (`invention-place.ts`). *La chanson* (`chanson*.ts`) : le dernier mot de quatre couplets ; deux mots sur quatre riment et les deux sont bons.

- **Commun, né ici** : `L.noir(oui)` (lieu-pilote.ts), passer dans un autre coin du même lieu, tiré du terrier.
- **Propre à la scène** : l'atelier et sa terrasse (`ATELIER`, murmures-relief.ts), le panneau « Chez Noisette et Moka », la machine, ses 18 pièces.
- **Beaucoup d'images, peu de modèles** : 6 objets, 6 actions, 6 accessoires. L'action est un mouvement du groupe, l'accessoire se pose sur une ancre donnée par l'objet. Regarder une planche de toutes les paires avant le jeu : les défauts sont dans les ancres.
- **Une phrase drôle ne se juge pas** : l'invention fausse sort quand même, on rit, puis on relit la commande. Les aides figent ce qui est juste, sans jamais finir la phrase.
- **S'ouvre dès la rencontre avec Pépin** : la chanson attend le fait `pepin.rencontre` (`PEPIN_RENCONTRE`, chanson.ts), posé par `poser-le-poeme`. Seule : `montagne.html#annexe=chanson`.
- **Pour la fête finale** : `preferee()` (machine.ts) et `paroles()`, `versDe()` (chanson.ts).
- *Leçon, panneau* : un panneau tient les deux tiers bas du téléphone. Il lui faut sa vue à lui (`mots`), où les personnages sont dans le tiers haut ; la vue du dialogue les met dessous.
- *Leçon, geste en boucle* : un geste qui a un début et une fin ne se rejoue pas en entier. On reprend entre deux images où la pose est la même (le balancement de la flûte), sinon les bras retombent à chaque tour.
- *Leçon, panneau de bois* : une pancarte près du sentier remplit l'écran au téléphone, où l'œil avance vers Plume. La poser au-delà de ce que Plume approche, puis regarder à 640x360.
- *Ce qui a coûté* : les mots écrits sur un cylindre (sens de la matière), la place de l'atelier dans une forêt déjà pleine.
- Robots : `jouer-annexes-montagne.cjs --jeu machine` et `--jeu chanson`, environ 2 min chacun.

## Comparer deux choses côte à côte (lot EG du mystère, 24/12)

Geste commun `src/comparer.ts` ; banc `comparer.html` (`src/comparer-banc.ts`, textes proposés dans `scene/comparer.textes.json`).
Robot : `PAGE=comparer npx vite build`, puis `node outils/jouer-comparer.cjs [dossier] [--pixel7]`. Il ne sait rien des lettres : le
banc compare aussi des réveils, comme le fera l'horloge détraquée.

- **S'en servir** : `new Comparer(cam, emplacementsDe(meuble))` (étiquettes vierges `comparer.gauche` et `comparer.droite`, sur le même
  mur) ; `poser(ecritAComparer(...))` pour un écrit, `poser(aComparer(objet, 'cadran'))` pour une montre, deux fois ; `demander({ boutons, juger, aides, relances })` ; `ranger()`. La page appelle
  `image(dt)` AVANT `cam.image(dt)`, et `toucher(rayon)` à chaque toucher. Elle cesse de placer elle-même ce qui est posé.
- **Le même facteur pour les deux**, côte à côte comme à la loupe : sinon « grosses lettres » et « petites lettres » se ressemblent.
  Une chose épaisse se mesure à son devant, plus près de l'œil (un réveil débordait de sa place).
- **La loupe grossit la chose, pas la caméra** : la caméra ne bouge plus une fois en face. Elle est réglée sur la plus petite des
  deux écritures (28 points au moins), et la plus grande peut dépasser l'image.
- **Qui écrit comment** : `Style` (src/lire.ts) reçoit `encre` et `haut` (la taille des lettres, en mètres). Sans `haut`, un mot court
  remplit sa feuille : le poème de Pépin sortait aussi gros que la lettre violette. Une écriture « toute petite » fait environ la
  moitié d'une grosse (7,5 mm contre 16 au plus) ; plus petite, la loupe coupe la grosse au téléphone.
- **Deux écrits se comparent sur la même feuille** (`ecritAComparer`, `src/feuille.ts` ; Jérémie, 24/12) : la lettre violette a un bord
  violet et le poème un papier bleu, on répondait donc à la couleur. Le temps de comparer, chaque écrit passe sur une feuille neutre
  (même taille, sans bord, même encre) ; seules restent la main et les mots. Le papier d'avant revient avec `ranger`. Pour une montre,
  `aComparer` suffit, mais la même question se pose : ce qui n'est pas l'heure ne doit pas donner la réponse. Le crochet est `changer`.
- **Les aides** viennent une par une après une réponse qui ne va pas, et disent quoi regarder ; la dernière se répète. `juger` est
  à la page (le moteur) : le geste ne connaît pas la bonne réponse, donc ne peut pas la montrer.
- *Pièges* : la caméra commune reste toujours un peu au-dessus de l'horizontale (`maxPolarAngle`), ce qui penche une image prise à
  30 cm : le geste la libère, puis la rend. Un mur que la fenêtre rase laisse les papiers gris : une lampe à la place de l'œil, la
  même pour les deux.
- *Pas fait* : la voix (la page dit les phrases) ; les personnages ne s'effacent pas s'ils sont entre l'œil et le mur (`ChoixDePres` le
  fait : à mettre en commun si un tableau en a besoin).

## Le moteur du chapitre de l'horloge (24/12, lot HM)

`src/adventure/histoire/horloge.ts` : la place de la gare et la tour, six tableaux, sept défis (textes ACCEPTÉS), quatre
façons d'avoir la roue. Rien ne change encore à l'écran : les tableaux JH1 à JH3 le branchent.

- **Lieux et choses à toucher** : `village.gare` (`chef-de-gare`, `table-d-hector`, `cadran-d-essai`, `guichet`,
  `colis-du-train`, `grande-horloge`), `village.tour-de-l-horloge` (`notice-de-l-horloge`, `mecanisme`, `vieille-roue`,
  `grandes-aiguilles`), et `roues-en-bois` à la berge. L'état de chaque chose se lit par `visibleState`.
- **Qui juge** : le cadran par `issueForValue` (« 09:00 », puis « 16:00 »), les trois gestes par `issueInOrder` (rang
  `horloge.remontage`), les étiquettes par leur nom. Le guichet compte ses gemmes : `PRIX_DE_LA_ROUE` juste → `compte-juste`.
- **Les façons ne se ferment pas** : le bouton choisi chez Hector (`horloge.facon`) sert seulement à redire le but. L'enfant
  qui passe chez les écureuils en allant chez Augustin garde la roue trouvée. Seule la commande payée ferme les autres.
- **Une consigne lue ici sert ailleurs** : la notice est recopiée dans la sacoche (`notice-recopiee`, qui rouvre le même
  défi). Sans elle, il faudrait retenir « douze » de la tour à la berge : on jugerait la mémoire, pas la lecture.
- **Le but suivant est dans les fiches** : `butDeLHorloge(h, etat, ctx)` rend la phrase à redire et le lieu où aller, à
  chaque instant du chapitre (null : pas commencé ou fini). Une page n'écrit plus ses relances elle-même. Le test joue le
  chapitre en suivant SEULEMENT ces buts (`horloge-joueur.ts`), avec chaque voie et chaque façon : s'il arrive au bout,
  l'enfant guidé aussi. À reprendre pour tout chapitre où l'on circule librement.
- **Le train de 4 heures est un repère** (comme la marée haute) : le jeu propose lui-même « Attendre le train de 4 heures ».
- **Pour la fête** : `horloge.etat`, `horloge.roue`, `heure.vraie`, `fete.heure`, `horloge.laissee` ont `pourLaFete`.
  Les préparatifs commencés sans horloge réparée écrivent `horloge.laissee` ; elle se répare encore après la fête, sans la
  réponse d'Anatole.
- **Pièges** : la berge est un lieu de la tranche 3, donc le moment des écureuils aussi. Un personnage n'est touchable
  qu'à un lieu de sa fiche : à la gare, on touche `chef-de-gare`, pas `hector`. Une vieille partie n'a pas les faits
  neufs dans `faits` : les lire par `factValue`, jamais directement.

## Le tunnel et le terrier de Mamie Bérénice (24/12, lot ED2 du mystère)

Page d'essai `souterrain.html` (`src/souterrain.ts`), deux lieux, décor seulement. La page de jeu (lot JE4) reprend
`src/souterrain-monde.ts` : `monterTunnel` (`village.sous-la-poste`, `planche(0 | 0.25 | 1)`) et `monterTerrier`
(`grottes.terrier`, `porte.ouvrir(k)`, `brouillon(texte)`). Plan : `TUNNEL`, `TERRIER`, `PORTE_GROTTES` (`src/ile-plan.ts`).
Les gardiens (Victor, Olga, Bérénice) ne sont écrits qu'à un endroit : `src/adventure/histoire/gardiens.ts`.

- **Une porte vue de deux lieux** = deux objets (`_cadre`, `_battant`, accrochés par « gonds ») et `src/porte-bois.ts` : elle
  s'ouvre pareil des deux côtés, et `passage('terre' | 'roche')` montre un bout de couloir dont la lumière est PEINTE
  (`MeshBasicMaterial`, aucune lampe), caché tant qu'elle est fermée.
- **`galerie` (`grottes-relief.ts`) est devenue commune** : `peindre` (sa matière), `axe` (hauteur du milieu), `percer` (enlever
  des morceaux de paroi). Les morceaux enlevés sont grands : avancer l'encadrement devant la paroi (il cache les bords) au lieu
  d'agrandir le trou, qui mange alors le sol. Un trou dans la voûte se borde d'un petit puits, sinon on voit le vide.
- **Une pièce ronde** : triangles tournés vers le dedans, la caméra peut reculer hors de la pièce ; mais on la garde DEDANS pour
  la vue large (sinon le fond noir et les couloirs voisins se voient). Un cadre rond suit la paroi : `rayonPiece(y)` ET l'écart de côté.
- **Mamie qui écrit** : ses bras sont courts, le bord de la table est à 0,19 m de sa place « assis », la feuille à 0,30 m, assise
  à 0,108 m, table à 0,32 m (cotes du lot ED3).
- **Sorties ouvertes** (JE4, plus bas) : poste vers le tunnel, galerie vers le terrier, et leurs phrases dans `chemins-dits.textes.ts`.
- *Ce qui a coûté* : raccorder la porte à la paroi irrégulière des grottes. *Mesures* : 5,1 Mo (2,5 gzip), 29 dessins au plus.

## Le moteur du mystère « Qui écrit en violet ? » (24/12, lot EM) : ce que chaque page doit brancher
Fiches : `src/adventure/histoire/mystere.ts` (rien n'est à récrire dans une page). Partie de départ : `partieDuMystere({ ...nuit, poeme }, etape)` et `partieDePepin(nuit)` de `src/mystere-partie.ts`, puis `souvenirs.reposer`. Étapes : soir, matin, indices, guet, nom, descente, secret.
- **Une ancre, plusieurs moments** : l'identifiant dit lequel jouer. Loupe : `comparer.lettres-violettes`, `comparer.gisele`, `comparer.poeme` (le couple posé), au carnet `comparer.rosalie`. Panneau : le portrait touché cherche `deviner.<id>`, sinon `relire.<id>` (déjà écarté), sinon `pas-encore-de-nom` (avant le guet) ; après `deviner.berenice`, un papier glissé dessous joue `un-indice-pour-berenice` avec l'identifiant de l'indice pour issue. Tableau : `piste.<question>` au toucher, `au-tableau.<indice>` en glissant. Un couple ou un portrait qui n'a pas de moment n'a rien à dire : la page le rend, sans bruit d'erreur.
- **Comparer** : issues `la-meme` et `pas-la-meme` (`pareil` et `different` du geste). L'issue d'aide ne porte que la première aide ; la page prend la suivante dans `COMPARER.aides`, d'après `waiting(...).aides`.
- **Où joue quoi** : JE1 `trois-pistes`, `pousser-le-meuble` (trois touchers), les comparaisons, `guetter-ce-soir`, `le-matin-du-nom`, deviner, `enquete-ou-horloge` ; JE2 `chez-rosalie` puis `comparer.rosalie`, `la-page-des-gardiens` ; JE3 `se-cacher`, `eteindre-la-lampe`, `la-patte-violette`, `lire-la-troisieme-lettre`, `apres-le-guet` ; JE4 `dans-le-tunnel`, `chez-mamie-berenice`, `le-brouillon`, `le-secret-du-terrier`, `le-dire-a-barnabe`, `margot-veut-savoir`, `c-est-un-secret`, `et-celui-la` ; JE5 `la-flute-du-tronc`, `poser-le-poeme`, `poeme-de-pepin`, `pepin-confie-son-poeme`, `porter-le-poeme.<sans-nom|signe>`.
- **Guider** : `BUTS_MYSTERE` (même forme que `BUTS_PROLOGUE`) : le premier dont la condition est vraie, dans le lieu où l'on est ; `vers` est toujours une sortie ouverte. Il se redit quand l'enfant tourne en rond.
- **Trois chapitres ouverts à la fois** : l'horloge peut se faire avant, pendant ou après l'enquête. Une page cherche d'abord un but du mystère, puis `butDeLHorloge` ; « Aller voir l'horloge » (`enquete.laissee`) fait taire les buts du mystère hors de la poste. Dès que Mamie dit son secret à la fête, l'enquête s'arrête : ni portrait, ni secret à garder, ni but.
- **Le chapitre d'avant s'arrête tout seul** : au réveil, `trois-pistes` se lance ; `montagne.ts` rend la main quand il l'attend.
- **Leçons.** Un moment sans effet avant son dernier geste se découpe : le guet en fait cinq, et fermer la page au milieu ne perd rien. Un chapitre qui s'ajoute commence par ENREGISTRER des parties avec les fiches d'avant (`parties-types/mystere/avant-…`) : elles servent aussi de départ aux tests, bien plus vite qu'une partie rejouée. Un état d'élément dans un lieu du prologue ne cite que des faits et des savoirs, jamais un moment.
- **À faire** : l'écriture de Bérénice (trois lettres violettes, brouillon) est en grosse imprimerie, choix de Jérémie : `ECRITURE_DE_BERENICE` et `ENCRE_DE_BERENICE` (`gardiens.ts`).

## Sous la poste, jouable (24/12, lot JE4 du mystère : tableaux 8 et 9)
`descente.html` (`src/descente.ts`) conduit la scène `descente-souterrain.html` (tunnel, terrier, galerie), chargée dans un cadre.
Le trou, le secret dit à l'oreille de Barnabé et Margot à la fenêtre sont dans l'unique page de la poste (`src/poste-mystere.ts`,
lot RE). Rien n'est écrit dans les pages : les moments viennent de `mystere.ts`. Construire : `PAGES=descente,descente-souterrain npx vite build`.
- **Essais** : `#pourquoi=0|1` (la page des gardiens déjà lue, ou non : les deux accueils de Mamie), `#berenice=0|1` (elle a guidé
  Plume aux grottes, ou non), `#poeme=0|1` (le papier bleu est encore à une autre écriture), `#vite`, `#muet`.
- **Robot** : `CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-descente.cjs [dossier] [--pourquoi 0] [--berenice 0] [--poeme 0]
  [--taille 915x412] [--doigt] [--tout-droit]` (moins de 2 min ; `--tout-droit` ne va pas voir les grottes).
- **Commun, ajouté à `lieu-pilote.ts`** : `parLesPoints(pts)` (suivre une ligne à la hauteur de ses points : marches, tunnel en pente)
  et `bondir(pts)` (un saut par point, pour toute mascotte, même celles qui volent).
- **Leçons.** Dans un couloir courbe, la caméra suit au mètre, le long de la courbe, et se tient immobile entre deux touchers. Le rond de
  la corde est À CÔTÉ de Plume, pas plus loin dans le tunnel. Le nom d'un rond ne dit pas ce qu'on va découvrir (« La corde »,
  pas « Le terrier ») et l'image d'attente non plus (l'escalier, pas Mamie). Une feuille lue de près cache Plume : sa tête
  passait devant. `.ecran.noir` l'emportait sur `.ecran.attente` (image répétée) : corrigé dans `attente.css`.
- *Ce qui a coûté* : les cadrages à deux personnages dans une petite pièce, et la fenêtre de Margot derrière le fauteuil de Barnabé.

## La poste de l'enquête, jouable (24/12, lot JE1)
`PAGE=poste-mystere npx vite build` ; robot (2 min) : `node outils/jouer-poste-mystere.cjs [dossier] [--matin | --nom] [--pixel7]`. Page `poste-mystere.html`, `src/poste-mystere.ts`, textes proposés dans `scene/poste-mystere.textes.json`.
- **Comment elle s'enchaîne** (complété par « Le mystère réuni », plus bas) : enchaînée, elle rend `souvenirs.retenir` puis `signalerFin({ vers })` avec `village` (visites, ou l'horloge si `enquete.laissee`), `guet` ou `tunnel`. Elle se rouvre au bon moment d'après la partie seule : `guet.fait` donne le matin du nom, un indice rapporté du village donne la suite. Seule, elle joue les visites et le guet par le moteur, derrière un carton noir. Adresse d'essai : `etape=nom`, `poeme=0`, `version=P1|P3|P5`, `vite`, `muet`, `sans-relance`.
- **Commun maintenant** : `src/papiers-enquete.ts` (`Papiers` : une case garde ses papiers rangés, la tablette attend, on glisse ou on touche), pris à `enquete.ts`, qui s'en sert aussi. `matinALaPoste`, `accorder`, `lesVisites`, `laNuitDeGuet` (`src/mystere-partie.ts`) fabriquent la partie de départ d'un essai. `finishMoment(…, arret)` du robot du moteur s'arrête à un geste.
- **Propre à la scène** : les vues, le rêve de chaque suspect (trois petites scènes), les trois poussées du meuble.
- **Leçons.** Une aide qui parle d'un papier dit aussi où le poser, sinon l'enfant touche le papier et attend. Un papier gagné ailleurs doit se poser AU RETOUR, sous les yeux de l'enfant, jamais apparaître déjà rangé. Après une réponse, la vue revient seule en arrière : on ne laisse pas un « Reculer » à trouver. Plus de trois papiers dans une case : deux colonnes, plus petits, et on les lit de près. Un choix du moteur montré d'avance en boutons (« Guetter ce soir ») : sa question se dit QUAND les boutons apparaissent ; une fois le bouton touché, `derouler` la saute.
- **La bulle ne couvre jamais ce qu'on doit toucher** (Jérémie, 25/12) : elle couvrait « Qui ? Comment ? Pourquoi ? ». Tant que les titres sont là, `rangerLaBulle` la tient à leur gauche (`--place-bulle`, lue par la bulle et par la consigne gardée), et `ecarterLesTitres` les empêche de se chevaucher. Un robot muet ne voit pas ce défaut : regarder chaque vue avec une réplique affichée.
- *Ce qui a coûté le plus* : les cadrages (titres coupés, têtes cachées par le meuble, barre d'essai sur les papiers).
- *Pas fait* : aucune voix ; pas essayé sur un vrai téléphone. Branchée depuis par le lot RE.


## Le mystère : petits objets et gestes (lot ED3, 24/12)

L'album du Capitaine, la tarte et le carnet de Rosalie, et six gestes. Rien n'est encore branché dans le jeu. Deux bancs d'essai :
`PAGE=mystere-objets npx vite build` (l'album au bout du quai) et `PAGE=mystere-gestes npx vite build` (`#scene=mamie | patte | pepin | cachette | meuble | boulangerie`).

- **Aucun personnage refabriqué** : les gestes se jouent après `vivre()`, les couleurs sont des images repeintes. Ils valent donc aussi pour les sept mascottes, sans les reprendre.
- `src/album-du-capitaine.ts` : fermé ou ouvert, écrire une page, savoir laquelle est touchée. Place : `scene/album.decor.json`. Les noms des gardiens viennent de `src/adventure/histoire/gardiens.ts`, seul endroit.
- `src/ecrire-plume.ts` : `new EcrireALaPlume(b, plume)`, puis `ecrire(feuille(objet, 'texte', lignes), u, t, k)` ; `devoiler(plaque, u)` découvre un nom derrière le bec. Assise ou debout.
- `src/patte.ts` : le bras seul qui sort de la planche (`PatteQuiSort`, environ 7 s, `MOMENTS` pour les bruits). C'est le bras de Bérénice dont on ne garde que les triangles, avec l'image `berenice_patte.png`. *Leçon* : sa manche étoilée la trahissait tout de suite ; elle est devenue du pelage.
- `src/rougir.ts` : les joues roses de n'importe qui (`new Rougir(b).dose = 1`, une fois après `habiller`). La couleur se calcule sur la place AU REPOS de chaque point : elle suit toutes les grimaces.
- `src/pousser.ts` : `pousser` (mains à plat, petits pas plantés), `pousserDeLaBequille`. *Leçon* : la tête de Plume est aussi large que ses bras sont longs ; penché, son bec entre dans le meuble. Il pousse droit, un peu accroupi, et regarde de côté.
- `src/se-cacher.ts` : `sac`, `comptoir`, `porte`, avec `guette` pour sortir la tête. Un sac doit faire au moins 0,56 m de haut.
- `outils/peau-violette.py` : teinte la peau des mains d'après les os qui la portent (`rosalie_mures`, `berenice_encre`, `berenice_patte`). À relancer si l'atelier refait ces personnages.
- *Lire une page pleine de texte* : `Lecture.approcher(…, marge)` ; à 1,06 au lieu de 1,25, et penchée de 47° (au-delà de 45°, on la lit de face), la page la plus longue tient 31 points à 915 × 412 au lieu de 21.
- Cotes pour écrire assise (Mamie) : assise 0,108 m, table 0,32 m, bord à 0,19 m d'elle, feuille à 0,30 m.
- Robot (1 min) : `CHROMIUM=… node outils/jouer-mystere-objets.cjs`. Il lit l'album et le carnet dans leurs trois longueurs, et mesure de combien les mains manquent leur but (8 mm au plus).
- *Limites* : les mains et les meubles ne sont pas passés au contrôle des traversées ; Barnabé pousse d'une seule main (l'autre bras ne fait pas le tour de son ventre).

## Les visites de l'enquête, et toucher un mot sur la page (lot JE2, 24/12)

Tableaux 4 et 5 du mystère, joués par la page du village : `tournee.html#enquete` (`src/visites-enquete.ts`). Rosalie tient sa table dehors (`scene/visites.decor.json`), le Capitaine ouvre son album au bout du quai.

- **Toucher un mot** (`src/toucher-mot.ts`) : `plaque` et `ecrire`, sur plusieurs lignes, notent où est chaque mot (`userData.mots`) ; `motSous(rayon, plaque)` rend celui qu'on touche, `souligner` le marque un instant, bon ou pas. TOUS les mots se touchent pareil. Un mot que le défi ne connaît pas (`issueDuMot` rend null) fait seulement redire la consigne : ce n'est ni une erreur, ni une aide.
- **La bulle dans la marge** : pendant qu'une page se lit (`body.lit-une-page`), la bulle va à droite de la page. Au milieu, elle couvrait la première ligne.
- **S'approcher d'un tout petit objet** : `orbit.minDistance` arrête la caméra avant la page (le carnet restait à 19 points au lieu de 49). La baisser le temps de la lecture, puis la remettre, comme `Comparer`.
- **Comparer dehors** : `new Comparer(cam, places, bordsDePage, 0.8, 0)`. Le dernier nombre éteint sa lampe : avec le soleil, les feuilles sortaient toutes blanches. Les places peuvent être deux `Rectangle` calculés, sans étiquettes sur un meuble.
- **Le passage de main avec la poste** : entrer à la poste garde le point (Plume à la poste) puis `signalerFin({ vers: 'poste' })` ; la page de la poste rend `{ vers: 'village' }`, l'état sur la place. `jouer.ts` reste à écrire à la réunion. Où l'on va pendant l'enquête : `EN_VILLE` (src/tournee.ts) ; un autre chemin répond « Plus tard ! ».
- **Un jeu annexe qui sert l'histoire** passe par un petit moment du moteur que la page joue (`la-clochette-de-l-album`), jamais par un fait écrit à la main : le vérificateur le refuse, et il a raison.
- Buts ajoutés : MB25, MB26 (ce qu'il reste à voir) et MB27 (sur le quai).
- Robot : `node outils/jouer-visites.cjs rosalie|capitaine|poste --pixel7 [--version P1|P3|P5]`, une minute chacun.
- *Limites* : le soir (Rosalie sur la place) et le poème de Pépin sont à JE5 ; aucun but de l'horloge ici.

## La rencontre avec Pépin, et son poème porté à Rosalie (lot JE5, 24/12)

Pages : `montagne.html#pepin` (la forêt ; dans `jouer.html#tableau=montagne&pepin`, la suite va au village), puis
`tournee.html#enquete&poeme=signer|sans-nom[&soir]`. Robots : `outils/jouer-pepin.cjs`, `outils/jouer-poeme.cjs`
(`--voie signer|sans-nom`, `--taille 915x412`) ; le deuxième demande `PAGE=tournee npx vite build`.

- **Commun** : `regarde` dans une vue du lieu (`src/lieu-pilote.ts`), l'endroit que Plume regarde ; les objets de la
  sacoche qui ne sont pas des lettres (`src/sacoche.ts`) ; `.ecran.noir.attente`, l'image d'attente qui couvre tout.
- **Propre à la scène** : la feuille bleue dans les pattes de Rosalie (`src/poeme-rosalie.ts`), Pépin et sa souche
  (`src/montagne-foret.ts`).
- **Un moment proposé n'a pas toujours sa personne à l'image.** Le moteur doit le savoir : la condition
  `{ present: 'rosalie' }` est dans la fiche du moment, pas dans la page.
- **Rosalie a deux raisons d'être touchée** (le poème, son carnet). Le poème passe devant ; le carnet reste sur la table.
- **Une feuille lue se tient sous le museau**, pas devant : à hauteur des yeux, elle cache le visage. Et l'image se prend
  de côté quand deux personnages se font face.

## La foule (24/12, essai de charge de la fête, lot FT)

La fête réunit une vingtaine d'habitants dans un décor ouvert ; aucun tableau n'en montrait plus de onze à la fois. Banc :
`FOULE_BRUTE=1 PAGES=foule npx vite build` puis `node outils/foule.cjs regle|tout-leger|figee|fete|legers|brute [20,29] [--image dossier]`
(873 × 393, finesse 1 ; décor de l'observatoire). Chiffres : `POIDS.md`, « La foule ».

- **La règle commune (`src/foule.ts`, `Foule`)** :
  - quatre modèles entiers au plus à la fois (`PREMIERS`) : ceux qu'on voit de près ou qui parlent, avec leur ombre portée ;
    aucun dans une vue large (voir la mesure au téléphone, plus bas) ;
  - tous les autres en **modèle léger** : 8 000 triangles au lieu de 31 000 à 54 000 (13 400 pour Pépin, ses piquants ne se simplifient pas
    plus), image 1024 × 512. Même fiche, même squelette, mêmes mouvements, même visage. La page le demande en lisant le même fichier
    avec `?leger` au lieu de `?inline` dans son `import.meta.glob` ; il est fabriqué à la construction (`outils/alleger.ts`,
    `legerDeFoule`), rien de plus à garder dans `modele/`, jamais de modèle en retard sur l'autre ;
  - une tache d'ombre au sol au lieu d'une ombre portée, et pas de recherche d'obstacles (`obstacles`) ;
  - un geste partagé (`ensemble('joie')`) part avec un petit retard propre à chacun : jamais tous d'un bloc.
- **Ce que la mesure écarte** : figer les personnages lointains, ou les animer une image sur trois. Les poses de vingt-neuf
  personnages coûtent 1,3 ms par image sur le banc ; tout le coût est dans le dessin. L'arrivée par groupes n'est donc pas une obligation
  technique : elle reste un choix de mise en scène.
- **Limite du modèle léger** : passé un tiers de la hauteur de l'image, la bouche se déforme (Barnabé montre les dents, Pépin
  aussi). Un gros plan demande le modèle entier. Dans une vue large où personne n'est de près, tout le monde peut être léger.
- **Le décor compte autant que la foule** : celui de l'observatoire prend à lui seul la moitié du dessin (576 000 triangles vus,
  289 000 de plus pour les ombres). Un décor qui reçoit la foule vise la moitié : ce qui est loin ne porte pas d'ombre, moins d'arbres au loin.
- *Propre à l'essai* : `foule.html` et `src/foule-essai.ts` (les places, les mesures au téléphone).
- **Mesuré sur le vrai téléphone (24/12, 9 h 12, Redmi Note 11, finesse 1)** : le décor seul 30 images par seconde ; dix habitants
  18, vingt 17, vingt-neuf 15 (règle ci-dessus). Trop lent, mais **réduire la foule n'y change presque rien** : de dix à vingt, on perd
  une image. Ce qui coûte, ce sont les quatre modèles entiers et le décor avec ses ombres refaites à chaque image. Le téléphone suit à
  peu près le nombre total de triangles dessinés, ombres comprises. Les poses y coûtent environ 0,6 ms par habitant (le banc en
  voyait dix fois moins) : pas le frein ici, mais à compter.
- **D'où, pour une vue large** : tout le monde léger (`premier: false`), et `foule.figerOmbres(R.renderer)` : les ombres du décor sont
  dessinées une seule fois, chaque personnage n'a que sa tache. Si un meuble ou le soleil bouge : `renderer.shadowMap.needsUpdate = true`.
  Avec un décor à moitié moins semé, vingt habitants passent de 1 331 000 à 551 000 triangles (banc : 305 → 188 ms).
- **Seconde mesure au téléphone (24/12, 9 h 34), vingt habitants** : 17 images par seconde avec quatre entiers, 22 tous légers, 22 avec
  les ombres figées (mais 20 au pire au lieu de 17), 23 avec un décor à moitié semé ; toujours 23 avec deux entiers, et avec vingt-neuf
  habitants. **La règle retenue pour une vue large** : ombres figées, deux entiers au plus, et jusqu'à vingt-neuf habitants.
- **Ce qui retient la suite n'est plus la carte graphique mais le processeur** : 27 ms de calcul par image, dont environ 16 pour envoyer
  le décor (appels de dessin, objets de la scène) et 11 pour les vingt poses. Alléger encore les triangles n'apporte plus rien. Pistes, par ordre :
  moins d'objets et de matières différentes dans le décor ; les poses, où plus d'un tiers du temps part à recalculer les mêmes matrices
  plusieurs fois par image (`updateMatrixWorld` dans `personnage.ts`, `vivre`), un gain pour toute l'aventure ; en dernier,
  n'animer la foule qu'une image sur deux (à cette cadence, cela se verrait).
- **Pas encore prouvé** : la cadence dans le vrai décor du sommet, à mesurer au téléphone quand la fête sera jouable. Au banc, il
  s'envoie en 1,7 ms contre 2,4 pour celui de cet essai.

## Les objets de la fête (lot FD3, 24/12)

Vingt-trois objets `fete_*` (`atelier/objets/_fete.py`), et ce qui les fait briller ou rouler (`src/fete-objets.ts`). Banc :
`PAGE=fete npx vite build` ; images et mesures : `node outils/vues-fete.cjs dist-fete/fete.html <dossier>` (`TEL=1` au téléphone).

- **S'en servir** : tout se pose par `sur` + `accroche` (src/decor.ts). Charrette (avance vers +x) : `roue.0-3`, `caisse.0-3`, `gateau`,
  place assise `barnabe`, prises `place.0-3` et `tirer.R/L`. Chaise à porteurs (avance vers +z) : places `barnabe`, `porteur.avant`,
  `porteur.arriere`, prises `avant.L/R` et `arriere.L/R`. Table : `couvert.0-7`, `gateau`, `tarte`, `corbeille`, `plat.0-1`,
  `bouquet.0-1`. Les trois lumières ont les mêmes prises (`porter.L/R`) et la même zone (`lumiere`).
- **Rien n'est écrit dessus** : étiquettes vierges (`nom` des caisses, `texte` de la banderole et des cartons, `image` des cadres).
- **Déjà là, donc pas refait** : la clochette (`clochette()`, src/echo.ts) et la vieille lanterne (`terrier_vieille_lanterne`) des
  gardiens ; la tarte violette est `boulangerie_tarte_mures` (lot ED3), le banc la pose sur la table dès qu'elle est dans la branche.
- **Commun** : une place assise peut avoir un plancher (`place(…, assise=, y=)`) : on s'assoit dans ce qui n'est pas au sol.
  `Etincelles` dessine tous les points de lumière d'un coup ; `halo()` (src/lueur.ts) est leur seule texture.
- **Propre à la fête** : `couleurDeLanterne` (une ou deux lumières, l'ordre ne compte pas), `Bocal`, `Flamme`, `rouler`, `encadrer`.
- *Piège* : `maille` est une FINESSE, pas une taille : plus grand, plus de triangles. Le cadre de fleurs est passé de 6 000 à 24 000
  en voulant l'alléger ; `outils/vues-fete.cjs` donne les triangles de chaque objet.
- *Lampes* : `new Flamme(objet, 0)` luit sans lampe. Une seule vraie lampe par lieu : elles coûtent cher au téléphone.
- *Ce qui a coûté le plus* : régler ensemble le siège, le plâtre, le repose-pied et le castor de devant (sa gourde touchait le pied).
- *Pas fait* : la charrette et la chaise n'avancent pas encore avec leurs porteurs (lots de jeu JF) ; pas essayé sur un vrai téléphone.

## Les gestes de la fête (lot FP, 24/12)

Six gestes que tout le monde sait faire, sur le modèle entier comme sur le léger, dans `src/gestes-fete.ts`. Banc : `fete-gestes.html`
(`PAGES=fete-gestes npx vite build`, puis `node outils/vues-gestes-fete.cjs <dossier>`), vingt habitants selon la règle de la foule : dans la
vue large du banc tout le monde est en modèle léger (la règle en permet deux entiers), les quatre entiers ne servent que de près.

- **S'en servir** : `apprendreFete(b)` une fois au montage, puis :
  - `danser`, `chanter`, `parler-a-tous` (Mamie au sommet), `flute-scene` (Pépin sur l'estrade) sont des boucles : `vie.tenir(nom, 1)`,
    puis 0 ; toute la foule : `foule.tenir(nom, 1, { sauf })`. Elles suivent l'heure de la page, donc la même mesure pour tous
    (`TEMPS` : un temps, 0,5 s) ; `vie.mesure.allure` les cale sur une musique, `vie.mesure.decalage = 0.5` met un voisin à l'inverse de l'autre ;
  - `applaudir` est un geste : `foule.ensemble('applaudir')`, à relancer toutes les trois secondes ;
  - `verre` est une pose : 0,5 le verre devant soi, 1 le verre levé. `new Gobelet(b, objet)` met `fete_gobelet` dans la main ; son `image()`
    s'appelle après `foule.image()`. Le montrer seulement quand la pose est à 0,5 ou plus (avant, il est couché) ;
  - la bouche du chœur, sans voix enregistrée : `boucheChant` ; le regard de celui qui parle à tous : `regardATous`.
- **Commun** : `Personnage.apprendre` ajoute un mouvement à un personnage dans la page. Les images clés sont posées une fois sur son corps, avec ses
  propres outils (`emprunter` une pose déjà réglée par l'atelier, `poserMain`, `fermer`), puis il se joue comme les autres ; il peut aussi lever
  les pieds. Rien à refabriquer : refaire une quarantaine de modèles aurait pris une heure et changé tous les fichiers. `b.sait(nom)` dit s'il l'a.
  `Vivant.tenir` accepte désormais une boucle.
- **Applaudir** ne se règle pas à la main : `frappe` cherche, pour chaque corps, où les mains se rapprochent le plus sans que les bras entrent
  dans le ventre. Un oiseau tout rond ne peut pas joindre les ailes : Plume et les mascottes les rapprochent seulement. Qui avait déjà le geste
  de l'atelier (Gisèle, Moka, les enfants) garde le sien. Pépin, sa flûte en main, n'applaudit pas.
- **Essai** : `npx tsx --import ./outils/sans-css.mjs outils/gestes-fete.ts <noms>` : chaque geste image par image sur la peau, plus le verre qui
  penche. Trente-neuf personnages, aucune traversée.
- *Piège* : la paume vers nous et les doigts vers le milieu du corps mettent le pouce EN BAS : le verre était à l'envers. L'image ne le
  montrait pas de loin, la mesure du penché l'a dit.
- *Propre au banc* : le pré, l'estrade en caisses. Le vrai sommet est le lot FD1.
- *Pas fait* : danser à deux, boire, caler la danse sur l'air de Pépin (lot JF4) ; assis, on danse du buste et des bras seulement ; pas
  essayé sur un vrai téléphone.


## Les petits objets de l'horloge : une montre dans la main, une manivelle, une clé (lot HD2, 24/12)
Objets `horloge_*` (tous dans `atelier/objets/_horloge.py`) : `roue_huit`, `roue_dix`, `roue_douze` (écureuils), `roue_neuve`,
`roue_de_rechange` (moulin), `etiquette`, `montre_hector` + `montre_couvercle`, `montre_capitaine`, `manivelle`, `cle`, `bourse`,
`pain_brule`, `pain_dore`. Banc : `horloge-objets.html`. Textes (acceptés) : `scene/horloge.textes.json`. Rien n'est branché.
- **Les roues ont toutes le même diamètre**, exprès : la bonne se trouve en lisant ou en comptant les dents, pas à la taille. Trou carré.
- **Une montre au jeu** (`src/montres.ts`) : `pieces(id, couvercle)` donne les entrées de décor, `new Montre(T, id, minutes)` écrit les
  chiffres, met l'heure, `mot(...)` écrit dans le couvercle, `ouvrir(0..1)` l'ouvre. Dessous : `src/aiguilles.ts`. Hector 600 ou 300, Capitaine 180.
- **Tourner** (`src/tourner.ts`, geste `tourner`) : une main sur la boule d'une chose qui déclare `info['tourne']` ; `tours` (manivelle) ou
  `crans` (clé). Au jeu : `angle(a)` puis `poserMain(a)`, d'après l'appui de l'enfant. Hauteurs essayées, propres : axe à 0,44 m pour Plume, 0,35 m pour Boulon,
  à 0,25 à 0,32 m du côté de la main et 0,36 à 0,42 m devant.
- **Brandir** (`src/brandir.ts`, geste `brandir`) : une chose posée dans la main ouverte, levée et agitée ; prise `paume` à plat (`approche`).
- **La fumée** est commune (`src/fumee.ts`, née sur le petit train) : `monter(...)` pour une cheminée, `FUMEE_NOIRE` pour un four oublié. La
  boulangerie déclare l'accroche « cheminee », le pain brûlé « fumee ».
- Leçons. (1) Un CYLINDRE surveillé est lu comme une CAPSULE : un disque plat de 47 mm devient une boule de 47 mm, et le contrôle voit la main
  dedans quoi qu'on fasse. Une chose plate se surveille par une plaque (`Bo`). J'ai changé trois fois de prise avant de regarder le volume : quand
  l'écart ne bouge pas en changeant le geste, c'est le volume. (2) Les mains fines ne pincent que 5 mm : une montre se tient à plat dans la paume.
  (3) Un geste contrôlé se joue dans le repère du monde : pour en montrer plusieurs dans une page, décaler les `en` du tableau, pas un groupe autour.
- Ce qui a coûté le plus : tenir la montre. Resté propre au banc : la table, les vues.

### Lino lit, Barnabé doit rire, la marelle (lot JA7, 24/12) : jeux annexes 8, 11 et 20

Trois jeux tenus par les enfants d'Augustin. Règles et panneaux : `src/lino-lit.ts`, `src/blagues.ts`, `src/marelle.ts` ; textes : `*.textes.ts` à côté ; dessin à la craie : `src/marelle-place.ts`.

- **Lino lit** (`pont.ts`, au bout du pont ; `pont.html#annexe=lino-lit`) : la phrase est écrite, Lino la lit à voix haute et dit parfois un mot pour un autre (`[gâteau|bateau]` : écrit, dit). L'enfant touche ce mot, ou « Bien lu ! ». Trois histoires : 4, 3, puis 2 erreurs. Il se touche dès que la dispute est entendue ; il ne propose de lui-même que quand une voie est finie.
- **Barnabé doit rire** (la poste, village APRÈS la tempête ; `tournee.html#annexe=blagues`) : trois fins par blague (drôle, sérieuse, sans rapport). Chaque blague trouvée fait entrer quelqu'un, qui rit à sa façon ; la quatrième est pour Barnabé. Deux tournées de quatre.
- **La marelle** (la place, village APRÈS la tempête ; `tournee.html#annexe=marelle`) : un mot par case, mélangés ; Plume saute dans l'ordre, puis au Ciel. Deux marelles de trois phrases, un seul ordre possible.
- **Pourquoi après la tempête** : Plume ne rencontre les enfants d'Augustin qu'au pont, après la tournée.
- **Traces** pour la fête : `lino-lit.histoires`, `blagues.series`, `marelle.finies`.
- *Leçon, toucher quelqu'un qui bouge* : `nav.montrer` mesure les zones une fois. Quelqu'un qui marche encore quand on rend la main se touche là où il ÉTAIT. Attendre la fin de sa marche avant de finir le jeu.
- *Leçon, lire au sol* : caméra presque au-dessus, Plume à côté des mots et non devant, craie blanche et grasse (`plein`). À 45°, Plume cachait un rang entier et la craie fine se perdait sur le dallage.
- *Leçon, sans le son* : ce qui se montre pendant une réplique (le mot trouvé, en vert) disparaît aussitôt si la voix est coupée ; lui donner sa propre durée.
- *Leçon, la poste* : elle a sa propre liste de jeux proposés, AVANT la question de Barnabé ; un jeu de la poste s'y ajoute aussi.
- **Bilan** : rien de neuf à rendre commun (panneau, proposer, relancer, inviter ont suffi) ; propre à la scène : la craie et les cadrages ; le plus coûteux : le cadrage de la marelle.
- Robot : `outils/jouer-ja7.cjs marelle|blagues|lino`.

## Trois petits jeux dans leur propre page : la halte, le vide-grenier, le bain (24/12, lot JA10, jeux 14, 16 et 26)

- **Où.** `chef-de-halte.html` (depuis la halte, quand le petit train est là), `vide-grenier.html` (depuis le pont, une fois la
  dispute passée), `heure-du-bain.html` (depuis la crique, ou quand Perle a conduit). Le tableau reste ouvert dessous.
- **Rendu commun, à la deuxième fois.** `src/ouvrir-page.ts` : ouvrir un jeu par-dessus un tableau et reprendre la main (venu du
  petit train). `src/annexe-page.ts` (`PageAnnexe`) : décor, voix, marche, timbre, retour, vues couchées et debout, robot.
  `src/regler-heure.ts` : lire une heure écrite et la mettre sur une pancarte, avec trois aides. Un jeu de plus = ses textes, son
  décor et sa partie.
- **Resté propre à la scène.** Les wagons et leurs noms, la mer qui monte, la table d'Augustin.
- **Une heure se règle comme une annonce** (leçon de la pancarte « Prochain départ ») : la mer ne vient pas parce qu'on tourne
  l'aiguille, elle vient parce que c'est écrit dans le carnet. Une autre heure ne punit pas : on relit.
- **La trace se voit.** Le train siffle au retour, l'objet gardé est au balcon de l'auberge (`src/objet-garde.ts`), les coquillages
  sont sur le débarcadère.
- **Piège : la distance de la caméra.** `rendu()` l'arrête à 7. Une vue plus reculée est raccourcie SANS RIEN DIRE : debout, un
  coquillage sortait de l'image et la partie ne pouvait plus finir. `PageAnnexe` la porte à 60. Le robot échoue maintenant tout de
  suite quand ce qu'il doit toucher est hors de l'image, au lieu d'attendre sans fin.
- **Robots.** `outils/jouer-ja10.cjs <jeu> [--taille 412x915] [--fois n]` ; le jouer aussi DEBOUT, c'est là que le défaut était.
- **Ce qui a coûté le plus.** Le cadrage debout, puis trouver un endroit visible pour la trace.

## L'écho, Copeau, les bouteilles, les siestes du chat (24/12, lot JA11, jeux 9, 22, 10 et 21)

- **Où.** L'écho (`echo-farceur.html`) s'ouvre des grottes, puis de la lisière ; Copeau (`copeau.html`) du pont ; les bouteilles se
  repêchent au bout du quai (`src/bouteilles.ts`, dans la tournée) ; les siestes (`src/siestes.ts`) passent par trois pages.
- **Un jeu dans plusieurs pages.** Il ne tient que par le registre des annexes (`siestes` : les jours trouvés). Le module apporte tout,
  son chat compris (son propre `import.meta.glob`) ; une page n'a que trois choses à faire : `installer` à l'arrivée, ouvrir
  `TOUCHER`, et le bouton du carnet. Une page nouvelle = une ligne dans `COINS`.
- **Le but avant la lecture.** Le carnet s'ouvrait en entier avant la première question : long, et sans raison de lire (Jérémie,
  24/12). Un écrit long ne s'ouvre qu'une fois le but dit, et un morceau à la fois. Ici, l'enfant ne part pas chercher le chat : il continue
  l'histoire et le croise ; le carnet reste sous son bouton, une phrase par page. Deux boutons qui font pareil : n'en garder qu'un.
- **Un indice vaut pour tous les lieux.** « Près du petit train » était vrai aussi au moulin, où le train s'arrête : relire chaque
  phrase FAUSSE dans chaque lieu, pas seulement la bonne.
- **Lire en regardant.** Quand la réponse est dans le décor, le panneau se range en bas (`.annexe.en-bas`) et l'image vise plus bas :
  ce qu'il faut voir reste au-dessus. Toujours `cam.aller(…, { brute: true })`, sinon la vue recule toute seule.
- **Un touchable ajouté** (`annexesATrouver`) va dans `plus` ET dans `vers` : sans le second, il ne se touche pas et rien ne le dit.
  Une bête de la place prend le doigt avant le jeu : la page la laisse passer quand un jeu l'emploie.
- **Rendu commun.** `src/plaques.ts` (mots sur des plaques de bois, à toucher), `dire(…, ecrit)` dans `annexe-page.ts` (la bulle
  écrit autre chose que la voix), l'option `grand` des étiquettes de phrase.
- **Montrer, pas faire deviner (Jérémie, 24/12, Copeau refait).** « Que dit Copeau ? » demandait ce qu'il pensait : deux phrases
  étaient plausibles, et l'enfant ne pouvait que deviner. Maintenant Copeau dit ce qu'il FAIT, il continue tant que les phrases
  sont là, et chaque phrase fausse est contredite par l'image (la chose, le geste, le nombre). Essai à faire pour tout jeu de
  phrases : couper le son, regarder l'image, et vérifier qu'une seule phrase va avec elle. Après une erreur, Plume dit où regarder.
- **Rendu commun.** `tenue(id)` dans `lieu-pilote.ts` : un autre personnage dort, nage ou travaille tant que la page le dit.
- **Resté propre à la scène.** La voix de l'écho, ce que Copeau porte, les « z », la bouteille qui flotte.
- **Robots.** `jouer-ja10.cjs echo-farceur|copeau`, `jouer-bouteilles.cjs premiere|derniere`,
  `jouer-siestes.cjs premiere|banc|pain|poste|rue|port|pont|halte|retour`.
- **Ce qui a coûté le plus.** Placer le chat pour qu'on le voie dans chaque vue sans le montrer.

## Le moteur de la fête (24/12, lot FM)

Pour les tableaux jouables de la fête (JF1 à JF4). Fiches : `src/adventure/histoire/fete.ts` ; elles disent tout ce qui se joue, une page n'invente ni réplique ni règle.

- *Où en est la fête* : un seul fait, `fete.etape` : a-venir, demandee, pas-encore, preparatifs (poste puis place), montee (sentier), sommet, allumee, faite.
- *Commencer une page au milieu* : fabriquer la partie, `souvenirs.reposer(H, etat)`, puis `avancerLaFete(H, etat, ctx, but, reponses)`
  (`fete-partie.ts`), par exemple `but = (e) => e.lieu === 'montagne.sommet'`, `reponses = { 'choisir-la-lumiere': 'miroir' }`.
- *Ce que la page montre* : `composerFete(souvenirsDeLaFete())` (src/fete-souvenirs.ts) : invités et leur place, menu, lumières, musique, décor,
  horloge, révélation, « parce que ». Pure ; un souvenir absent ou illisible = on fait sans.
- *Les « parce que »* : huit au plus. Ceux de l'histoire sont des moments, `parce-que.<id>`, dans le même ordre ; ceux de `PARCE_QUE_DES_JEUX`
  n'ont pas de moment : la page les dit elle-même (le moteur ne dépend jamais d'un jeu annexe).

| Lieu | Moments, dans l'ordre (en italique : tout seuls) | Éléments à toucher |
|---|---|---|
| village.poste | *la-fete-approche*, preparer-la-fete, *ce-qui-reste*, on-y-va-quand-meme, *le-grand-jour*, revoir-le-carnet, carton.soir / cadeau / place, *les-cartons-s-envolent* ; *le-lendemain-de-la-fete* | carnet-ouvert, cartons-d-invitation, carte-affichee |
| village.place | *sur-la-place*, choisir-la-lumiere, une-autre-lumiere, charger.vaisselle / musique / decorations, *il-reste-la-lumiere*, *il-reste-les-caisses*, *tout-est-charge*, partir-au-sommet | lumieres-au-choix, chargement |
| montagne.sentier | *au-pied-du-sentier*, qui-marche-devant, carrefour.rocher / pont / cloche, demander-de-l-aide.(le même), *chevrette-sur-le-panneau*, *au-dessus-des-nuages* | panneau.rocher / pont / cloche, tete-du-cortege |
| montagne.sommet | *au-sommet*, decorer (six fois au plus), dresser-la-table, tout-est-pret, *le-secret-de-mamie*, la-regle-des-gardiens, *le-ciel-s-assombrit*, est-ce-l-heure.trop-tot puis .pile, la-premiere-etoile, poser-la-lumiere, rallumer-la-lanterne, *la-lanterne-brille*, parce-que.*, la-carte-postale | places-a-decorer, grande-table, regle-gravee, cadran-du-soir, ciel-du-soir, grande-lanterne, invites |

- *Ce qui est pour la page* : le cadran montre `CADRANS_DU_SOIR` (l'horloge si elle est juste, sinon la montre d'Anatole : état de `cadran-du-soir`) ;
  la phrase autour du mot dicté est dans `CARTONS` ; les planches vont de gauche à droite comme dans `CARREFOURS` ; `demander-de-l-aide` est la relance
  du carrefour, sur demande ou quand l'enfant attend trop. Pour toutes les nuits d'après : `lumieresDeLaLanterne(faits)`, puis `couleurDeLanterne`.
- *Leçons* : un mot dicté choisi dans les dictées réussies a un `secours`, sinon l'enfant qui n'en a aucune reste bloqué ; un fait d'un chapitre pas
  encore écrit se déclare `provisoire`, et la vraie fiche passe devant toute seule.

## La gare et la tour de l'horloge (lot HD1, 24/12)

Le décor du chapitre « L'horloge détraquée » : Plume se promène rue de Mirabou ↔ place de la gare ↔ tour. Page d'essai :
`PAGE=gare npx vite build`, `gare.html` (`#lieu=rue|gare|tour`) ; robot : `outils/jouer-gare.cjs` (`MOBILE=1` : téléphone).

- **Pour les pages de jeu** (JH1 à JH3) : `src/gare-monde.ts`. `GrandeHorloge.regler('arretee' | 'juste' | 'lente', heure)`
  (arrêtée : 11 h 30 ; en retard : dix minutes) ; `monterGare` (cadran d'essai, porte de la tour, colis présents ou non) ;
  `monterTour` (`roue`, `manivelle`, `porte`, `remonter`, `vieilleRoue`, `regler`, `entrer`). Les engrenages tournent l'un par
  l'autre, un cran à chaque battement du balancier, et seulement si une roue est posée.
- **Fichiers** : `scene/gare.lieu.json` et `scene/tour.lieu.json` (`village.gare`, `village.tour-de-l-horloge`), sortie vers la
  gare dans `scene/rue.lieu.json`. Le guichet et le quai des colis sont dans le décor de la rue (on les voit de loin) ; la
  table, le catalogue et les colis sont dans `scene/gare.decor.json`, même repère, chargé par la seule page qui s'y joue.
- **Pas encore ouvert dans le jeu** : la sortie existe, mais le moteur (lot HM) doit l'ouvrir. La tournée ne montre donc rien de plus.
- **Déplacer la tour** : `gare.tour` dans `scene/rue.decor.json` et `scene/train.decor.json`, `TOUR_HORLOGE` dans `src/ile-plan.ts` ;
  un essai (`src/survol.test.ts`) refuse que les trois ne disent pas la même chose.
- **Atelier** : tout est dans `atelier/objets/_gare.py`. Le pas des dents (`MODULE`) est celui des roues du lot HD2 : une roue de
  douze dents tombe dans les creux des voisines. La même fonction `roue` fait la grande roue, le pignon et la vieille roue (tordue ou droite).
- **Leçons** : (1) le grand cadran vu de l'intérieur n'a pas d'aiguilles : elles se liraient à l'envers, et l'enfant apprend l'heure ;
  le petit cadran du mécanisme est à l'endroit. (2) `rendu` garde l'œil à 12 m au plus de ce qu'il vise (`R.orbit.maxDistance`) : un
  plan large plus lointain est rapproché sans rien dire, et des chemins sortent de l'image ; le mettre à 22 dehors, comme le village.

## Le sommet de la fête (24/12, lot FD1 de la fête)

`PAGE=sommet npx vite build` ; robot : `node outils/jouer-sommet.cjs [--taille 915x412]`. Lieu `montagne.sommet`, décor seul :
`src/sommet-monde.ts` (`monterSommet`), `src/sommet-relief.ts`, `src/sommet-place.ts` (où il est sur l'île), objets `sommet_*`.

- **Pour la page de la fête (lots JF)** : `brouillard(k, duree)`, `ciel` (0 jour, 1 soir, 2 nuit), `fenetres(k)` (les maisons de
  l'île s'allument une à une, 6 s en tout), `cristal(oui)`, `allumer(k, [couleur, couleur2?])`, `porte(k)`, `emplacements()`
  (24 accroches `deco.*` : galerie, mâts, estrade, table), `sol(x, z)` (les marches comprises). L'objet choisi (lentille,
  miroir, bocal) se pose sur l'accroche `lumiere` de la Lanterne. Règle gravée : étiquette `regle`, texte des fiches.
- **Un décor à l'échelle 1 posé sur l'île** (deuxième usage après l'alpage) : `src/sur-ile.ts`, `surIle({ en, lacet, y })`. Ici le
  lointain n'est pas refait : c'est l'île de la traversée (`monterIle`) à l'échelle 1, avec un `trou` là où le décor pose son sol
  (les deux se recouvrent d'un mètre et demi, le bord du décor s'enfonce de 50 cm : pas de jour entre les deux).
- **Le brouillard** : `Crepuscule.brouiller(k, duree)`, option `brouillard: [pres, loin]` ; il se mêle au ciel de l'heure. Une
  lueur posée hors de la brume (`fog: false`) doit baisser avec lui, sinon elle flotte dans le blanc.
- **La Lanterne rallumée** : `HaloLanterne.allumer(k, couleur)` et `feu`, pour tous les lieux où on la voit au loin (JF4). Une
  lueur rose AJOUTÉE au bleu de la nuit devient violette (couleur gardée pour l'histoire) : elle est posée (`NormalBlending`).
- **La foule** : 289 000 triangles au plus sans personne, ombres comprises (limite 300 000, vérifiée par le robot). Rien du
  lointain ne porte d'ombre. Ce qui pèse : l'île (150 000), les nuages, le plateau.
- **La carte à survoler** : un bâtiment du plan remplacé par un objet d'un AUTRE nom (halte_lanterne par sommet_lanterne) se voit
  en double ; l'ajouter à `remplaces` (`src/survol.ts`). Une cage à barreaux garde plus de triangles (`outils/miniatures.ts`).
- *Propre au lieu* : les marches, la mer de nuages (trouée au-dessus du village), les fenêtres. *Ce qui a coûté* : la vue. Depuis
  la cour, le bord cache l'île ; il faut une vue à part au bord sud (« L'île en bas »).
- *Mesures* : 3,4 Mo (1,6 gzip). *Reste* : le sentier (`montagne.sentier`, lot FD2), un vrai téléphone.

## Le sentier du sommet (24/12, lot FD2 de la fête)

`PAGE=sentier npx vite build` ; robot : `node outils/jouer-sentier.cjs [--taille 915x412] [--vues rocher:1,pont:0.5]` (vue :
brouillard). Lieu `montagne.sentier`, décor seul : `src/sentier-monde.ts` (`monterSentier`), `src/sentier-relief.ts`,
`src/sentier-place.ts` (la montée, sur l'île), objets `sentier_*`, places et caméras dans `scene/sentier.lieu.json`.

- **Pour la page de la montée (lot JF2)** : `mots(carrefour, { gauche, milieu, droite })` écrit les trois planches à la même
  taille (null : vierges), `perchoir(carrefour)` dit où se pose Chevrette, `ciel.brouiller(k, duree)`, `sonner()`, `sol(x, z)`
  (le pont compris). Dans le lieu, `bon` est la planche du chemin des gardiens : elle est FIXE (sapins à gauche, pont à droite,
  cloche tout droit), parce que le décor montre ensuite les sapins, le pont, la cloche. L'alpage n'a pas encore de sortie vers ici.
- **Un chemin décrit une fois** : `MONTEE` (x, z, hauteur) sert au relief du décor, au plan de l'île et à la carte. Un essai
  vérifie que le pont est là où le sentier croise le torrent et que les carrefours du lieu sont ceux du plan.
- **Le décor peut donner la réponse** : du premier carrefour on voyait les sapins, du deuxième le pont, du troisième la cloche. Le
  brouillard ne suffit pas (il se lève) : la caméra tourne le dos à ce qu'il faut lire, le gros rocher cache le pont, et aucun
  sapin n'est planté à moins de 14,5 m de la caméra du premier carrefour. À regarder brouillard LEVÉ (`rocher:0`).
- **Des lacets serrés sur une montagne raide** : une pente prise au plus proche du chemin fait des murs entre deux lacets ; c'est
  bien ici (un ravin), à condition de ne pas peindre la terre battue sur le mur et d'enfoncer les arbres selon la pente.
- *Réutilisé* : `surIle` (l'alpage s'en sert maintenant aussi), `_pont_voute.py`, la cloche des grottes, `Crepuscule`, `ecrire`.
  *Propre au lieu* : le rocher à chapeau, le portique, le panneau à trois planches. *Ce qui a coûté* : les cadrages.
- *Mesures* : 4,7 Mo (2,3 gzip), 205 000 triangles au plus sans la troupe ; mots à 20 points de haut au moins à 915x412.
  *Reste* : un vrai téléphone, la charrette et la foule en vrai, le geste (JF2).

## Les préparatifs de la fête (24/12, lot JF1)

`preparatifs.html` tient le moteur ; `preparatifs-poste.html` (le carnet, trois cartons à compléter) et `preparatifs-place.html` (lumières, caisses,
départ) sont pilotées. Essais : `#voie=A|B|passe|aucune`, `#etape=place`, `#miroir=eclats`, `#pepin=0`. Robot : `outils/jouer-preparatifs.cjs`. Depuis le
lien : `#tableau=preparatifs&voie=B`. La page finit quand le moteur envoie Plume à `montagne.sentier` : la montée est la page suivante.

- *Devenu commun* : `menerEtToucher` (lieu-pilote.ts : Plume tient une chose, l'enfant touche où la mettre) ; `impose` (ecrire.ts : un mot
  voulu par une phrase acceptée, absent des dictées) ; le brancard des castors et la prise `charger` de la charrette (atelier/objets/_fete.py).
- *Corrigé à la source* : un panneau ouvert au lever du doigt recevait le « clic » que le téléphone envoie ensuite, et écrivait une lettre tout seul.
  `ouvrirPanneau` n'écoute plus un clic dont le doigt ne s'est pas posé dans le panneau. Le robot le vérifie (les cases ont le mot, rien d'autre).
- *Propre à la scène* : la caisse passe par l'ouverture de la ridelle puis glisse à sa place ; Barnabé change de siège pendant un fondu très court.
- *Leçons* : (1) une charrette se dessine avec l'endroit d'où on la charge : la ridelle était plus haute que ce que Plume porte. (2) Régler un plan
  large sur ordinateur ET sur téléphone : 16:9 voit un tiers de moins en largeur, la vue y recule. (3) Une chose tenue en ailes cache mal une
  zone lumineuse : pour un gros objet, on désigne l'objet, pas une boîte autour.
- Ce qui a coûté le plus : la place des onze habitants pour que rien n'en cache un autre.

## La montée au sommet, jouée (24/12, lot JF2 de la fête)
`sentier-jeu.html` (src/sentier-jeu.ts) : le tableau 4, de l'arrivée au pied du sentier jusqu'à la mer de nuages. Elle finit par
`signalerFin({ vers: 'sommet' })`, sans jouer `au-sommet` (page suivante). On y vient par `{ vers: 'sentier' }` (jouer.ts) ; à
l'alpage, la sortie `montagne.sentier` ne s'ouvre que quand le moteur le dit, le jour de la fête.
- **Essai** : `#voie=A|B|passe|aucune&chevrette=echappee&carrefour=2&devant=gisele|margot|mascotte`. La partie est fabriquée par le
  moteur (src/sentier-partie.ts) ; les vrais choix de l'enfant passent par-dessus (`souvenirs.reposer`). Robot :
  `outils/jouer-montee.cjs` (`--erreur --aide --doigt --captures`).
- **Généralisé** : `Cortege` (src/cortege.ts), des personnages qui marchent en file avec une charrette tirée ou une chaise à
  porteurs, Barnabé assis dessus, les mains aux barres. `LieuPilote` accepte `tete(id)` : la mascotte regarde qui parle, même
  si elle n'est pas du décor.
- **Resté propre** : les trois cadrages de passage, la mer de nuages, le brouillard qui se lève sur la bonne chose.
- **Leçon, une chose portée à deux en pente** : on la pose ENTRE les deux porteurs et on lui donne LEUR pente ; la distance
  entre eux est celle de la chose penchée (× le cosinus), sinon les barres s'éloignent des mains quand la pente change. Une
  chose tirée prend 0,7 de la pente vers celui qui la tire.
- **Leçon, une sortie se regarde dans le cadrage du jeu** : posée sur son vrai chemin, celle du sentier était derrière une
  pancarte. Le rond va là où il se VOIT ; le chemin, lui, reste le vrai.
- **Ce qui a coûté** : les cadrages (le cortège fait six mètres, il cache le panneau) et l'accord des mains et des barres.

## Le sommet joué et le secret de Mamie (24/12, lot JF3 de la fête)

`PAGE=fete-sommet npx vite build` ; robot : `node outils/jouer-fete-sommet.cjs [--taille 915x412] [--images dossier] [--adresse "voie=B&devine"]`
(20 s). Tableaux 5 et 6 : `src/fete-sommet.ts` (la page), `src/sommet-fete.ts` (ce qu'on accroche et ce qu'on sert), `src/sommet-partie.ts`
(la partie d'essai : `#voie`, `#devine`, `#barnabe`, `#tarte`, `#pepin`, `#eclats` ; `#secret` commence au tableau 6).

- **La suite** : `laSuite()` passe la main à `src/fete-soir.ts` (« L'étoile, la Lanterne, la fête », plus bas).
- **L'enchaînement** : la montée finit par `signalerFin({ vers: 'sommet' })`, et `jouer.ts` ouvre cette page. La reprise garde les
  décorations et les plats (`plus.accroches`, `plus.servis`).
- *Rendu commun* : le plateau d'objets à poser, au toucher ou en glissant (`src/plateau.ts` : jetons dessinés au chargement, ronds dorés
  sur les places LIBRES, jamais pour désigner une réponse) ; `Foule(…, aPart)` (des modèles entiers animés ailleurs, dont elle ne tient
  que l'ombre) ; `regard` et `apres` dans `lieu-pilote.ts` ; `Crepuscule.sansEtoiles`.
- *Propre au lieu* : les places des invités et les cadrages, réglés à la main ; les lampions, faits dans le code (`fete_lampe` se lit de loin
  comme un bol).
- **Méthode** : un robot qui ARRÊTE la boucle d'images (`figer`, `avancer(dt)`, `rendre`) et ne dessine que ce qu'il regarde. Vingt-six
  personnages joués d'un bout à l'autre en 20 s, sans carte graphique ; en temps réel, il fallait des minutes. À reprendre pour tout
  tableau chargé. Un délai de jeu passe alors par `L.attendre`, jamais par `setTimeout`.
- *Ce qui a coûté* : les plans rapprochés dans une foule. Un invité léger au premier plan dépasse vite le tiers de l'image : placer la
  caméra ENTRE les invités et ceux qui parlent, pas derrière les invités.
- *Reste* : la cadence sur un vrai téléphone (`#fps`), les voix des deux répliques de `fete-sommet.textes.ts` et celles de la fiche.

## Le chapitre de l'horloge, jouable (lot JH1)

`PAGES=horloge,horloge-gare npx vite build` puis `node outils/jouer-horloge.cjs [--erreur] [--doigt --taille 915x412] [--moment apres-midi]`.

- **`horloge.html` tient le moteur**, `horloge-gare.html` montre la rue, la gare et la tour (un seul monde). Ce que la page du moteur a de commun avec la nuit et la montée est dans `src/page-moteur.ts` (écran noir, bulle, voix, récit, boutons, relances) : la prochaine page de chapitre part de là. `nuit.ts` et `montagne.ts` gardent leur copie tant qu'on n'y touche pas.
- **Ajouter un tableau** : un fichier qui rend un `Tableaux` (`src/horloge-monde.ts`) : ce qui se touche porte le nom de l'ANCRE du moment ; `temps` se trouve par le début du texte, `lire` par le défi, `gestes` par l'ancre. Un geste rend une issue, une valeur (« 09:00 ») ou l'élément d'un ordre : `horloge.ts` demande au moteur. Aucune page ne juge.
- **Relances** : jamais écrites dans une page, `butDeLHorloge` les donne. Une relance pendant un geste redit la dernière consigne.
- **Enchaîner** : quand le tableau suivant est au même endroit (la montre choisie, puis le cadran d'à côté), `ENCHAINER` le lance sans revenir au plan large. Sinon l'enfant retombe sur la place sans savoir quoi toucher.
- **Comparer deux objets** (deuxième usage de `comparer.ts`) : `entiere: true` met la chose entière sous la loupe, pas son premier écrit ; `poser(x, cote)` donne une place fixe à chacune, quel que soit l'ordre où l'enfant les prend ; on peut en reprendre une seule (`reprendre`) et garder l'autre sous les yeux pour la suite.
- **Tenir un objet dans un lieu piloté** : `OptionsLieu.apres`, appelé après les corps ; avant eux, `vivre` remettrait les bras.
- **Coût** : les cadrages. Une vue se règle sur les photos du robot, ordinateur et téléphone côte à côte.

## Trouver la roue de l'horloge (lot JH2)

`PAGES=horloge,horloge-gare,horloge-riviere npx vite build`, puis `node outils/jouer-horloge.cjs --facon augustin|ecureuils|commande|boulon [--erreur] [--taille 915x412]` (Boulon : `HEROS=boulon`, et `apercus/prologue/mascottes` copié dans `dist-lien/`). Dans l'adresse : `#depuis=roue` (l'heure vraie est trouvée), `#de=dino` (Augustin peut donner sa roue), `#de=owl` (il ne peut pas).

- **Où** : la tour, le guichet, le train et les colis dans `src/horloge-roue.ts` (page de la gare) ; le moulin et la berge dans `horloge-riviere.html` (`src/horloge-riviere.ts`), qui reçoit `etatDeLaRiviere` et non l'état du moteur : la rivière est celle que l'enfant a laissée au chapitre du pont.
- `OBJET_DE_LA_ROUE[horloge.roue]` donne l'objet à poser sur l'axe. `#jusque=roue` arrête la page à `la-roue-dans-la-tour`.
- **L'établi des écureuils** (`berge_etabli`) : trois accroches pour les roues, une petite machine à essayer. L'erreur se voit (la roue coince, ou saute) avant d'être dite ; rien ne juge avant l'essai.
- **Trois choses pareilles à distinguer en lisant** : même forme, même taille, même papier (`_gare.py`, `dans_un_colis`) ; la bonne n'est jamais la première ; ce qu'il y a dedans ne dépasse qu'après le choix.
- **Payer sans être corrigé par le panneau** : `composerSomme({ poser, sansArreter, nomBourse })` rend la somme posée, le moteur juge ; la bourse porte un nom, ce ne sont pas les gemmes de l'enfant.
- **Un écrit tenu en main** (`L.lire(null, …)`) se lisait sur ordinateur et pas sur téléphone : la règle « petit écran, on lit sur l'objet » cachait le texte alors qu'il n'y a pas d'objet. Classe `en-main` (gestes-pont.css). Le mot de Gisèle, à l'alpage, avait le même défaut.
- **`scene.cesser`** est maintenant rendu par tous les lieux pilotés : sans lui, un bouton écrit choisi laissait les flèches ouvertes pendant la suite.
- **Une sortie hors de l'image ne guide personne** : le robot échoue si ce qu'il doit toucher n'est pas à l'écran. Le plan large du moulin a été reculé pour cela.
- **Train de 4 heures** : il entre en gare tout seul dès que c'est l'heure ; avant, un bouton écrit fait passer le temps.
- **Coût** : les cadrages, encore. Le robot en 30 secondes par façon (`#depuis=roue`) a valu mieux que des photos posées à la main.


## La nuit de guet (lot JE3, tableau 6 de « Qui écrit en violet ? »)

`guet.html`, `src/guet.ts` ; boutons des cachettes : `src/guet.textes.ts` ; toutes les autres phrases viennent de `mystere.ts`. Aperçu : `PAGE=guet npx vite build`.
Dans l'adresse : `#version=P3`, `clochette=0` (l'enfant n'a pas fait les grottes), `muet`, `vite`, `sans-relance`.

- **Ce qu'elle joue** : `se-cacher`, `eteindre-la-lampe`, `la-patte-violette`, `lire-la-troisieme-lettre`, `apres-le-guet`, puis elle signale sa fin. Le matin (`le-matin-du-nom`) est à la page de la poste (JE1).
- **Trois cachettes, un choix libre**, toutes justes. Un seul signe par cachette (Jérémie, 25/12 : flèches, noms et rangée de boutons, « c'est trop chargé ») : son bouton écrit, posé dessus avec une pointe. `montrerBoutons(options, ou)` (`src/boutons.ts`) le fait pour toute page à vue fixe ; la vue `cachettes` les écarte assez pour qu'ils ne se couvrent pas. Les cachettes se règlent par `PosteEnquete.cacher` (hauteur prise sur les yeux) ; la page n'ajoute que le bond pour y entrer et en sortir.
- **Un bouton posé sur l'image se place sans `transform`** : au doigt, Chrome donnait sinon le toucher à l'image derrière. À essayer avec `touchscreen.tap`, pas `click`.
- **Dire le geste, pas seulement le but** (Jérémie, 25/12) : « touche la lampe du plafond pour l'éteindre », « touche le meuble plusieurs fois ». La vue montre alors la chose assez grosse (vue `lampe`).
- **Cachée veut dire cachée** (Jérémie, 24/12 : « bien cachée, sans rien qui dépasse ») : dans le sac et derrière le comptoir, toute la mascotte passe sous le bord, casquette et oreilles comprises (`enfonce`, mesuré sur elle). Les yeux ne sortent que quand ça gratte. Ce qui se touche au fond d'une cachette n'est pas une collision (`CACHETTE`, outils/relecture/collisions.ts).
- **Derrière, pas dedans** (Jérémie, 24/12 : « c'est normal dans le meuble ? ») : le comptoir de la poste est une boîte pleine, presque contre le mur, et la tête sortait à travers son plateau. La nuit, `PosteEnquete.guet` l'avance de 40 cm avec la plante (`COMPTOIR`) et Plume est vraiment derrière ; pour y aller, elle monte, passe au-dessus du plateau et descend tout droit. Seul un sac, dont on voit l'ouverture, peut contenir quelqu'un.
- **La nuit s'éclaire** : la pénombre commune suffit pour le décor, pas pour l'histoire. Un pinceau de lune sur la planche montre la patte ; une lueur froide au milieu de la pièce rend les visages. Les deux montent quand la lampe s'éteint.
- **La lettre se lit au téléphone** : `gestes-pont.css` cache le texte d'écran sous 500 px de haut, et la feuille au sol reste trop petite. La page remet le texte, à 30 points, encre violette. `surLaFeuille` (`src/lire.ts`) : l'encre seule sur une feuille déjà teintée, sans rectangle crème.
- **Filmer une action au sol** : la caméra devant, basse, dans l'axe de la pièce ; on voit d'un coup le trou, la patte et Barnabé qui ronfle. De côté, la planche ouverte se présentait par la tranche et semblait disparaître.
- **Robot pas à pas** : `node outils/jouer-guet.cjs [dossier] --cachette sac|comptoir|porte [--image] [--pixel7] [--version P3] [--sans-clochette]`. La page se fige (`window.guet.figer()`) et le robot avance son temps (`avancer(s)`), une image dessinée par pas : une minute au lieu de plus de deux. À reprendre pour les prochains robots.
- **Propre à la scène** : les « Z », le bond, la lune. Rien n'en a été rendu commun : aucun autre tableau n'en a besoin.

## L'étoile, la Lanterne, la fête et la carte postale (24/12, lot JF4 de la fête)

Mêmes page et robot que le sommet : `fete-sommet.html#etoile` commence à l'heure, `#danse` à la fête ; `#horloge=juste|lente`,
`#lumiere=miroir,lucioles`. Le lendemain : `preparatifs.html#lendemain` (robot : `outils/jouer-preparatifs.cjs --lendemain`).

- **Tableaux 7 à 9** : `src/fete-soir.ts` (`monterLaSoiree`), branché dans `fete-sommet.ts` : l'heure à lire (carton d'Anatole et montre, ou
  tour de la gare si l'horloge est réparée), la première étoile, la lumière posée puis l'appui long, la danse, les « parce que »
  (sans flèche sur les amis : c'est au choix, la consigne suffit, Jérémie 24/12), le bouton « Faire la photo » (ou Margot), la photo, le cadre, le coffre.
- **Enchaînement** : la fête finit par `vers: 'lendemain'` (poste), le lendemain par `vers: 'fin'` (« L'île est à toi ! »).
  Essai court : `node outils/jouer-suite.cjs dist-lien --fete`.
- *Devenu commun* : `src/lanterne-rallumee.ts` (la Lanterne prend, dans TOUS les lieux d'où on la voit, la lumière choisie ; à essayer
  partout avec `#lanterne=miroir`) ; `src/coffre.ts` (le coffre à gemmes, sorti de la fin de journée) ; `src/photo-fete.ts` (photographier
  l'image, la garder, la relire) ; `reperes.ts` tourne sa flèche vers le bas quand le rond est posé juste au-dessus de la chose.
- *Propre à la scène* : les cadrages sur chaque ami (`vueDe` essaie plusieurs angles et garde le plus dégagé).
- *Corrigé à la source* : la page des préparatifs ne s'ouvrait plus, car le décor commun de la poste avait gagné un meuble
  (`qg_vieux_meuble`) qu'elle ne chargeait pas. **Un objet ajouté à `scene/poste.decor.json` se déclare dans CHAQUE page qui lit ce
  fichier** (`grep -l poste.decor.json src/*.ts`).
- **Méthode** : pour regarder le ciel, `orbit.maxPolarAngle` doit s'ouvrir, sinon la caméra est relevée sans rien dire ; un ciel « entre soir et
  nuit » tire vers le violet, couleur réservée à l'histoire : aller jusqu'au bleu de nuit.
- *Ce qui a coûté* : voir celui qui parle au milieu de vingt-six invités.
- *Reste* : la cadence sur un vrai téléphone (`#danse&pepin&fps`), les voix. Pas fait : la pièce de théâtre rejouée sur l'estrade (elle est dite,
  pas montrée), les façades peintes vues de nuit, l'invention de Boulon portée par la mascotte.

## Remonter l'horloge et la faire sonner (lot JH3)

Même construction et même robot que la roue (dans l'adresse, `#depuis=tour` : Plume rapporte la roue ; `&de=dino` celle d'Augustin, `&de=owl` celle en bois) ; il va maintenant jusqu'à la lettre d'Anatole (`--roue` : il s'arrête avant). `--erreur` fait aussi les gestes dans le désordre et deux heures fausses.

- **Où** : `src/horloge-sonne.ts` (tour, puis gare), objets dans `scene/horloge-sonne.decor.json` ; Rosalie et son pain dans `src/horloge-heure.ts`. `src/horloge.ts` va au bout du chapitre et appelle `fini()` ; les 60 gemmes et la fin de journée sont pour RH.
- **Devenu commun** : `Mouvements` et `mettreALHeure` (cadran à régler, avec « Revoir la montre »), aux deux endroits où l'on met une heure ; `arrive()` d'un tableau, appelé quand Plume est arrivée (un cadrage posé avant est effacé par l'arrivée).
- **L'état de l'horloge ailleurs** : `src/horloge-partout.ts` lit les souvenirs (avant la tempête : juste ; après : arrêtée ; réparée : juste, ou en retard avec la roue de bois). La rue et le quai du petit train règlent leurs aiguilles avec ; réparée, elle sonne une fois par demi-journée en arrivant dans la rue ou sur la place. Aujourd'hui la vue de départ de la rue tourne le dos à la tour : on l'y entend, on ne la voit pas.
- **Le désordre ne punit pas** : un geste trop tôt fait bouger la pièce un peu, puis on relit la notice. La notice reste lisible à tout moment et rien ne montre le geste suivant.
- **Un geste tenu** : `Maintenir` pour le doigt, `Tourner` pour la patte ; la caméra se met du côté de la manivelle, sinon le corps de la mascotte la cache (essayé avec quatre mascottes).
- **Un papier dans un bec** : le poser d'après le volume `bec` de la fiche, au repos, puis l'attacher à l'os de la tête. Le chercher par un rayon le met à l'intérieur du crâne.
- **Attendre une aiguille** : attendre la fin du mouvement lui-même (`bouger`), jamais une durée à côté : en lecture rapide les deux n'ont pas la même horloge.
- **Un oiseau arrive du ciel**, du côté dégagé de l'image : de l'autre côté il traversait la façade.
- **Bilan** : propre à la scène, les trois gestes, la montée d'Hector et le départ du train. Le plus long a été, encore, le cadrage au téléphone ; jouer une scène seule en photos (`scene.regler`, puis `scene.temps`) a évité de rejouer tout le chapitre.

## Le chapitre de l'horloge réuni à l'histoire (lot RH, 24/12)

- **La partie fabriquée suit la rivière de l'enfant** : enchaînée, `horloge.html` part de la partie-type de SA voie (`partieDeLaVoie`, `src/horloge-partie.ts`). `souvenirs.reposer` ne rend que les faits ; ce qui se mesure en nuits (« le barrage est fermé depuis une nuit », la roue de rechange d'Augustin) vient de la partie-type. Avant, elle était prise d'après la mascotte : Augustin offrait sa roue à qui avait réparé le pont. Toute page de chapitre a la même question à se poser.
- **Fin de journée** : `finDeJournee({ jour: 'horloge' })`, 60 gemmes. Une journée qui ne met rien de neuf dans le carnet de la fête ne l'ouvre plus.
- **Images** : `src/attente/gare.webp` (l'attente) et `fin-horloge.webp`. Une image de fin de journée se cadre avec son sujet à droite : le coffre cache le milieu.
- **Voies de relecture** : `horlogeMoulin`, `Berge`, `Train`, `Boulon` s'arrêtent avec la roue (`--roue`) ; `horlogeSonne` et `horlogeSonneBois` jouent la fin.
- **Bilan du chapitre**. Généralisé : `page-moteur.ts`, `comparer.ts`, `Mouvements`, les buts dits par le moteur. Propre à la scène : montres, roues, manivelle. Le plus coûteux : les cadrages au téléphone. Méthode : à la réunion, jouer la page AVEC les choix d'une autre partie que celle de l'essai ; c'est là que la faute d'Augustin s'est vue.

## Le mystère réuni : l'enquête jouée d'un bout à l'autre (lot RE, 24/12)

La poste (`poste-mystere.html`) est le centre : on en part et on y revient. La table `VERS_ENQUETE` de `src/jouer.ts` dit où mène chaque sortie (`village`, `guet`, `tunnel`, `foret`, `horloge`, `poste`, `fete`).

- **Généralisé** : `signalerFin(suite, etat)`. Une page peut passer la partie ENTIÈRE à la suivante, qui la reçoit comme une partie reprise, même au bord d'un moment qui commence. À préférer aux souvenirs quand deux tableaux continuent la même journée ; les souvenirs restent pour un nouveau chapitre (l'horloge, la fête).
- **Une page qui reçoit une partie joue d'abord le moment en cours** (`if (etat.enCours) await derouler()`). Sans cela, la forêt ne laissait plus toucher le tronc : la flûte n'avait pas été entendue.
- **Un même lieu, une seule page.** La poste du retour (Margot, le secret) avait sa propre page ; ses vues et ses gestes sont passés dans `src/poste-mystere.ts`.
- **L'horloge n'interrompt pas l'enquête** : `enqueteQuittee` garde la partie, y compris si l'on ferme la page. Au retour, seuls les faits `horloge.*` sont relus.
- **Fin** : quand le secret est gardé et le poème donné, `finDeJournee({ jour: 'enquete' })` (50 gemmes, la tarte et Pépin au carnet), puis « Préparer la fête ».
- **Robots** : `node outils/jouer-mystere.cjs <lien> [--seulement debut,nuit,secret,flute,horloge]`, de 1 à 4 min chacun, depuis `jouer.html` ; `outils/jouer-reprise.cjs --seulement mystere`, huit endroits où reprendre.
- **Impasses trouvées en jouant la chaîne**, invisibles page par page : le trou caché par la vue du tableau, le tunnel à contresens au deuxième passage, la forêt sans le poème.
- **Propre à la scène** : les vues du trou, de l'oreille et de la fenêtre.
- **Ce qui a coûté le plus** : les états de passage. *Méthode* : le robot de la chaîne s'écrit AVANT de retoucher les pages, avec des parties de départ fabriquées par le moteur (`outils/reprise-parties.ts`), pour jouer chaque morceau à part.
- **Vers la fête** : voir « Toute l'histoire d'une seule traite ».

## Toute l'histoire d'une seule traite (lot RF, 24/12) : bilan de la fin de l'histoire

- **La fête s'ouvre dès le lendemain du guet**, à la poste (`feteOuverte`). Barnabé demande une seule fois « On y va quand même ? » s'il reste l'enquête ou l'horloge. « Pas encore » ramène à l'enquête, là où elle en était : `preparatifs.html#retour`, `vers: 'poste'`, et `enqueteQuittee` dans `src/jouer.ts`.
- **L'horloge arrêtée reste réparable après l'enquête** : la poste la propose à côté de la fête. Avant, Barnabé en parlait devant le carnet et rien n'y menait plus.
- **Robots** : `node outils/jouer-histoire.cjs <lien>` joue tout avec UNE partie, du bateau d'Ondine à « L'île est à toi ! ». `--depuis <chapitre>` reprend d'une partie rangée par le passage d'avant. `jouer-mystere.cjs --seulement tot,remise` : la fête trop tôt, et l'horloge après l'enquête.
- **Généralisé** : un robot écrit pour une page seule joue aussi dans l'histoire. `jouer-histoire.cjs` lui prête le cadre du tableau en cours ; aucun robot n'est récrit. Un tableau nouveau s'ajoute par une ligne de `CHAPITRES`.
- **Un fichier commun aux robots garde les options du premier lancé** (24/12) : robot.cjs lit la ligne de commande à son chargement ;
  dans l'histoire entière, les robots suivants héritaient de celles du premier. `jouer-histoire.cjs` le recharge avec chaque robot.
- **Le plein écran est à jouer.html seul** (24/12) : demandé par une page enchaînée, c'est son cadre qui passe devant, et la maison, le
  plein écran et le son disparaissent. `pleinEcran` (page.ts) ne fait rien dans une page enchaînée. Vu sur les images, robots verts.
- **Propre à la scène** : ce que la poste dit après « Pas encore ».
- **Règle** : un moment qui rappelle une chose à faire doit laisser y aller. Chercher les répliques « il reste… » et vérifier la sortie.
- **Une caméra qui suit** quelqu'un dans une galerie qui tourne passe à travers la roche si elle est en retard : la ramener devant la paroi APRÈS l'adoucissement (`devantLaParoi`, src/grottes-jeu.ts). Aucun robot ne le voit ; il faut regarder les images pendant la marche.
- **Page de relecture** : deux cases ne portent jamais le même nom, `caseDe` les confondrait (« secret » était dans l'enquête et dans la fête).
- **Ce qui a coûté le plus** : le temps des robots. Trois à la fois sur quatre cœurs ; au-delà, les attentes de 90 s échouent sans que le jeu soit en cause.

## Le tableau d'enquête se construit sous nos yeux (25/12, Jérémie : « qui, comment, pourquoi, mais de quoi ? »)

- **Un défi de rangement dit toujours la question à laquelle on répond** : un titre court (« Comment ? ») et sa petite phrase (« Comment elles arrivent jusqu'à nous ? »), dans `QUESTIONS` et `SOUS_QUESTIONS` (moteur, montagne.ts). `src/titres-tableau.ts` les pose sur l'image, pour enquete.html et poste-mystere.html.
- La grande question ne s'écrit pas : elle se dit, en dialogue. Chacun son tour demande et répond (jamais l'un qui questionne et l'autre qui répond), et celui qui demande écrit le titre pendant sa réplique.
- `src/construire-tableau.ts` : `ecrire(qui, titre, étiquette)` montre une bande de papier, la main l'écrit (ecrire-plume.ts), puis la bande monte s'épingler. Les titres sont trop hauts pour les deux : c'est la bande qui voyage, pas eux. Tournés vers le panneau pour écrire, vers l'autre pour parler : on voit les visages.
- Un indice que deux cases défendent porte `aussi` ; la case choisie est gardée (`enquete.case.<indice>`, `caseEpinglee`).
- Les cartes de « Deviner » gardent leurs noms courts (`cartes`) ; le papier du tableau porte une phrase (`papiers`) ; un vrai écrit est commenté par Plume (`remarques`).
- Un élément mesuré ne s'anime pas en taille : la bulle, calée sur le titre pendant son animation, le couvrait.
- **Une relance a sa phrase à elle** (26/12) : redire la dernière consigne laisse muette une partie reprise ou un essai direct, qui n'en a entendu aucune. Devant la lettre et le tableau : `relances-tableau.ts`, phrases dans `tableau.textes.ts`.
- La bulle tient à gauche des titres dans toutes les pages (`titres.rangerLaBulle(page)`, `--place-bulle` dans bulle.css), même quand le tableau est dans un cadre et la bulle dans la page du moteur ; le cadre endormi la libère.
- Essai direct : `nuit.html#lettre` ; robots : jouer-nuit --matin, jouer-ranger, jouer-poste-mystere --matin.

## Ouvrir l'aventure en ligne partie par partie (26/12)

- **Tout est dans `main`, la suite n'est pas publiée** : `outils/en-ligne.cjs` (à la racine) construit les seules pages des parties ouvertes (`lien.cjs --pages …`) et dit laquelle aux pages (`VITE_PARTIE_OUVERTE`, lu par `src/parties.ts`). Sans ce réglage, tout est ouvert : le lien ★ et les robots ne changent pas.
- **Finir une partie** : la page garde un point au bord de la suite (`plus.reveil`), puis `signalerFin({ vers: 'a-suivre' })`. jouer.ts montre « À suivre ! », aussi quand l'enfant revient, et dit d'attendre un peu ; il ne propose pas de rejouer (cela effacerait ce point), mais dit qu'une autre mascotte peut jouer depuis le début : elle a sa propre partie. Le pont passé, l'enfant continue à explorer s'il veut (`tournee.html#promenade` : le village d'avant la tempête et ses petits jeux, rien n'en est gardé dans l'histoire), retourne au pont (« Se promener entre deux parties en ligne ») ou revient à la carte ; au bout du pont, le chemin de l’est dit que la suite est encore fermée (`SUITE_FERMEE`). Partie ouverte plus tard : « Reprendre » part de là. L'écran resté ouvert regarde si le site a changé quand on y revient, et se recharge alors (`src/mise-a-jour.ts`).
- **Robots** : `jouer-prologue.cjs --lien ../../dist --partie1` (jeu construit avec `PARTIE=1`) ; `jouer-reprise.cjs --seulement tournee-reveil` (la suite vient de s'ouvrir).
- **La fin de la partie 2** (`finirLaTraversee`, rive-est.ts) : les cinq chemins (et le train) arrivent tous à la halte ; la partie finit là, une fois pour toutes, et pas dans chaque page de traversée. Une phrase par chemin (`DE_L_AUTRE_COTE`), 20 gemmes, puis les deux lettres qui restent, sans dire où elles vont (c'est le défi du poteau). Elle n'existe que si la partie 3 est fermée : dans le lien ★, rien ne change. Robot : `jouer-fin-traversee.cjs`.

## Les réglages du parent (26/12)

L'aventure suit ce que le parent a réglé dans le jeu (`plume.save`, lue à l'ouverture de la page, jamais écrite). Sans sauvegarde, rien ne change.

- **Le volume** (`src/reglages-parent.ts`) : la voix prend `volumeDuParent()` ; tout son fabriqué se branche sur `sortie(ctx)`, jamais sur `ctx.destination` (un test le refuse).
- **Le clavier** : `ecrireMot` montre l'ordre ABC ou AZERTY. Au téléphone debout, dix touches par rangée font 32 points de large.
- **Les dictées** (`src/adventure/socle/dictees-du-parent.ts`) : `DICTEES_DU_PARENT` remplace `DEFAULT_DICTEES` pour choisir et dicter un mot. Une scène écrite pour un mot précis le garde, même retiré par le parent. `DEFAULT_DICTEES` reste la source des voix à enregistrer ; un mot ajouté par le parent est dit par la voix du navigateur.
- **La longueur des textes à lire** (demande de Jérémie, 26/12) : courte (P1), moyenne (P3) ou longue (P5). Elle monte toute seule avec les dictées réussies (2 étoiles ; `SEUILS_PALIER`, `src/adventure/socle/palier.ts` : 8, puis 16, choix de Jérémie) ; `settings.textes` (espace parent, « Voix et affichage ») a le dernier mot. `VERSION` (`src/page.ts`) la donne à toutes les pages ; `#version=` ne sert qu'aux essais. Toute partie fabriquée par une page porte `version: VERSION` dans son contexte, sinon le moteur garde la version courte de ce que l'enfant vient de lire en long. Un texte déjà montré ne change plus.
- **Un écrit nouveau s'essaie dans les trois longueurs** : `LONGUEUR=P5` devant n'importe quel robot, avec l'espion de lecture (28 points à 915 × 412). Trouvé ainsi : une feuille limitée à 3 ou 4 lignes écrit un texte long tout petit (`ecrire`, `src/lire.ts`, en permet maintenant 8) ; `Lecture` s'approche d'elle-même quand il le faut (`assezPres`) ; la gazette longue se lit en deux fois (« La suite ») ; les plaques du carrefour des grottes se lisent de près (`ChoixDePres`), même courtes elles étaient trop petites.
- **La vue de près ne recule jamais** (`assezPres`, src/lire.ts) : elle part de la distance la plus courte de la page (`orbit.minDistance` : 10 à 12 cm à la gare et à la poste, 40 ailleurs). Un minimum écrit en dur avait rendu illisible le petit mot de la montre d'Hector, dans les trois longueurs. Quand `lire.ts` change, regarder aussi un tout petit papier (`jouer-horloge.cjs --jusque heure`), pas seulement une grande feuille.
- **Une aide ou une consigne reste juste dans les trois longueurs** : ne pas parler d'un numéro de ligne ou « du nombre » si une des versions n'en a pas, ou en a deux.

## Le ciel du jour, commun à tous les tableaux (26/12)

Tour des graphismes du 26/12 : le ciel était le même bleu pâle uni partout. `src/ciel.ts` pose une demi-boule peinte une fois
(dégradé qui bleuit vers le haut, cinq nuages doux qui dérivent), centrée sur la caméra, derrière tout le reste.

- **Aucune page n'a rien à faire.** `src/rendu.ts` la pose pour tout le monde. Elle se montre seule quand `monde.background`
  est le bleu du jour (`#CFE7F3` et ses variantes proches), et s'efface à mesure que le fond s'en éloigne : intérieur, soir,
  nuit, orage de `meteo.ts`, pénombre, écran d'attente. Une page qui veut un ciel uni change simplement la couleur de son fond.
- **L'horizon reste transparent** : le fond et la brume de la page gardent leurs couleurs, le lointain se fond comme avant.
- **Leçon** : 62 pages posent chacune leur fond et leur brume, et la météo réécrit le fond à chaque image. Remplacer le fond
  par une image aurait demandé de retoucher chaque page et aurait été défait par la météo. Un objet qui LIT le fond au lieu de
  le remplacer ne touche à rien.
- Coût : une image de 1024 × 512, un objet dessiné, rien quand il est caché. Pas mesuré sur le téléphone de Jérémie.
- La lumière n'a pas été changée : à l'essai, un soleil plus chaud ne se voyait presque pas, et les lumières de base servent
  aussi aux intérieurs et à la météo.
- Pour comparer : `#ciel=non` dans l'adresse. Test : `src/ciel.test.ts`.
- Limite connue : l'arrivée en bateau a ses propres nuages (des modèles) ; les deux styles peuvent se côtoyer dans le haut de l'image.

## Les sols : bords fondus et herbe qui varie (26/12, lot 5 du tour des graphismes)

Avant, un chemin étroit peint triangle par triangle avait un bord en dents de scie, et l'herbe d'un pré une seule teinte.

- **Commun à tous les terrains** (`terrain`, `src/relief.ts`), sans rien écrire dans les pages : chaque sommet prend la moyenne des
  triangles qui le touchent (herbe, terre, roche, sable et neige se fondent ; les facettes se lisent par la lumière), et
  `varierHerbe` fait glisser le vert par grandes plages. Seul le vert bouge. Une paroi raide et le
  noir d'un trou gardent leur couleur (leçon de la crique : l'herbe du haut coulait en traînées sur la falaise).
- **Un chemin** se peint toujours par `cheminDoux` (`src/chemins.ts`), jamais dans la `teinte` du terrain proche : le relief du lieu
  donne `terreBattue(x, z)` (sans l'eau ni ses galets) et sa `teinte` a un dernier argument pour ne plus peindre le chemin. Ajouté
  à la halte (jusqu'à l'observatoire), à l'entrée des grottes, à l'observatoire et à la crique ; le fondu est plus large partout.
- Coût : autant de triangles qu'avant ; une petite image et une matière à dessin propre par terrain à chemin.
- *Laissé* : les sols fabriqués à l'atelier (place, rue, gare, quai) : leurs pavés ont un vrai bord et leur herbe varie déjà.
- Tests : `src/relief.test.ts`.

## Les petites vies du plein air (26/12, lot 7 du tour des graphismes)

`src/petites-vies.ts`, posé par `src/rendu.ts` comme le ciel : **aucune page n'a rien à faire**.

- **Oiseaux au loin** : quatre petits vols qui tournent autour de la caméra, à 60 m, seulement sur le bleu du jour (`partDeJour`). Un
  relief les cache. Au quai et au ponton, les mouettes d'avant restent.
- **Fumée des cheminées** : une maison fume si sa fiche a une accroche `foyer…` (`o.accroche` à l'atelier, à la bouche de la cheminée ;
  `facade` de `_village.py` la donne d'office). Quand la même maison revient dans une rue, une sur trois fume, et deux colonnes sont à 4 m au moins. Le soir, la fumée prend la couleur du ciel ; rien dans le noir. Le train
  et le pain brûlé gardent `src/fumee.ts` : leurs bouffées partent à la demande.
- **Papillons** : le jour, au plus quatre, sur les fleurs les plus proches dans l'image (`fleurettes` de `details.ts`, objets `*_fleurs`), jamais
  là où ils traverseraient un meuble, un mur ou un personnage. Un lieu qui a ses `place_papillon` garde les siens.
- **La poste** : un voile de lumière et des grains, de la fenêtre au sol, dans le sens du soleil de `rendu.ts` ; pas la nuit. La poussière
  vient du grenier : c'est `src/poussiere.ts`, commun aux deux.
- **Coût** : chaque sorte est UN objet dessiné, animé par la carte graphique ; deux à cinq commandes de plus par image, quelques centaines
  de triangles, moins de 0,1 ms de calcul au banc. Pas mesuré sur le téléphone de Jérémie. Pour comparer : `#vies=non`.
- **Leçons** : un oiseau de profil, ailes à plat, n'est qu'un trait : on le tourne de trois quarts. Un papillon semé au hasard tombe hors de
  l'image une fois sur deux : on le choisit dans la vue. Rien n'est accroché aux maisons elles-mêmes : leur boîte (toucher, collisions)
  grandirait ; on garde le point, et l'on regarde si la maison se voit.
- *Limites* : les maisons sans fiche (`rue_maison_fond`, la hutte, les cabanes de `quai_rive`) ne fument pas.

## Le lointain du village : la vraie île derrière la gare et la place (26/12)

Tour des graphismes du 26/12 : derrière la gare, l'herbe était plate jusqu'au ciel. `src/village-lointain.ts` pose autour des sols
du village le relief de l'île (`ile-relief.ts`), à l'échelle 1 : collines, bois, montagne du Grand Sapin, côte, mer.

- **Commun** : `lointainDuVillage('place' | 'rue')`, dans le repère de ce décor, UNE fois par monde (dans la tournée et `village.ts`, avec la
  place, toujours montrée avec la rue), et `R.camera.far = PORTEE`. Servi par la gare, l'horloge, la tournée, les préparatifs, la nuit de la
  boulangerie. L'ancien fond inventé (`ile_reliefs`) n'est plus dans la place ni la rue ; le quai l'a encore.
- **Rien à changer sur la carte de l'île** : c'est elle qui est montrée. Une colline déplacée dans `ile-plan.ts` bouge aussi ici.
- **Une seule triche, la hauteur** (`TASSE`, 0,6) : à sa vraie hauteur, la colline prenait tout le ciel et la montagne sortait de l'image
  derrière l'horloge. Directions et distances restent vraies. La mer est au sud et à l'ouest : on la voit de la rue, pas derrière la gare, au nord.
- **La brume de la page est faite pour les maisons** (75 m) : le lointain la lit trois fois plus loin (`brumeAuLoin`), sans changer sa couleur ;
  soir, pluie et nuit suivent donc seuls.
- **Leçon** : `bois()` et `matiere()` lisaient la grille entière de l'île ; `bois` accepte maintenant la hauteur déjà connue, et un décor qui a
  la sienne ne la fabrique plus.
- **Préparatifs de la fête** : entre la poste et l'auberge, il n'y avait pas de rue. La page monte ses sols, une rangée de maisons et la gare (`rueAuFond`).
- *Mesures, gare* : 164 000 à 177 000 triangles, 4 objets dessinés de plus, aucune ombre en plus. Pas essayé sur un vrai téléphone.

## L'interface commune (tour des graphismes, lot 4, 26/12)

- `src/interface.ts` et `interface.css` sont ajoutés à **chaque page** par `vite.config.ts` : aucune page à retoucher.
- Une seule police, Andika, boutons compris ; les icônes (📜 🔊 🏠…) sont **dessinées et embarquées** (`src/icones`,
  refaites par `outils/icones.py`) : un nouveau signe s'ajoute à sa liste, sinon il change d'un téléphone à l'autre.
- Un panneau est crème (`#fffaf0`, bord `#c9a97e`). Seuls les écrits qui sont des objets de l'histoire gardent leur
  matière (papier, bois, craie, lettre violette).
- La bulle montre **le visage de qui parle**, d'après le nom écrit : une image de 96 px par personnage dans
  `src/visages-bulle/`. Personnage nouveau : l'ajouter à `src/portraits.ts`, `outils/portraits.cjs`, puis en faire la
  petite image (webp 96 px). Sans image, la bulle reste comme avant.

## La mer au large (26/12, tour des graphismes : « la mer au large est toute plate »)

`src/mer.ts`, commun à l'arrivée en bateau, à l'île qu'on fait tourner et à la carte à survoler.

- **`monterMer(reflet?)`** : un seul disque. Sa matière lit deux fois une petite image dessinée par le code (rouge : la houle ;
  vert : les crêtes ; bleu : les éclats), qui glisse dans deux sens : les taches et les crêtes naissent et s'effacent sans
  aucun calcul par vague (les 320 crêtes posées à chaque image ont disparu). Vue rasante, l'eau prend la couleur du ciel ; les
  éclats sont du côté du soleil. `refletIle(groupe)` (src/ile-monde.ts) donne le profil de l'île, qui se mire devant la côte.
- **`monterRivage(côtes, hauteur)`** : l'eau claire des hauts-fonds et deux lignes d'écume qui avancent vers la plage. La vague
  a un mètre de haut : du bateau, au ras de l'eau, une écume à plat ne fait pas un point à l'écran.
- **`Sillage`** : l'écume autour de la coque, les vagues de l'étrave, la traînée, l'ombre de la coque dans l'eau. Sans lui, un
  bateau a l'air posé sur une vitre.
- **Au quai de l'arrivée**, la même mer passe un centimètre au-dessus de l'eau peinte du décor, qui était immobile. Le quai de
  la tournée garde l'eau peinte : à reprendre de la même façon si l'on y revient.
- **Leçon** : un ruban dont les triangles sont à l'envers est éclairé par-dessous, donc brun et presque invisible, sans erreur.

## Le chat de la place, refait (26/12, Jérémie : « le chat n'est pas très bien fait »)

- **Ce qui change** : corps, tête et queue sont chacun une seule peau fondue (avant : des boules posées côte à côte) ; un cou ; des oreilles
  plates et roses dedans ; un sourire ; de vrais yeux ronds, comme les habitants. Il dort les yeux fermés, les entrouvre par moments sur la
  place, les ouvre en grand quand on le touche. Dans le jeu des siestes, il dort toujours.
- **Les pièces** : les quatre d'avant, mêmes noms, mêmes accroches, et une cinquième, `place_chat_paupieres`, accrochée à la tête : un objet
  n'a pas d'os, une pièce qui tourne autour de l'axe des deux yeux suffit pour les fermer. À reprendre pour toute petite bête qui doit cligner.
- **Commun** : `src/chat.ts` (`bougerChat`, `MORCEAUX`, `TOILETTE`) remplace trois copies de ses mouvements (place-vie.ts, village.ts, siestes.ts).
- **Pelage sans couture ni escalier** : la peinture dépend de la place du point, pas de la forme (`pelage` dans `place_chat.py`), et chaque bord
  passe par `doux(x, a, b)`, qui fond sur 1 à 2 mm. Le poil se peint AVANT le crème : sur du clair, il fait sale.
- **Leçons** : une demi-boule tournée de 90° ne découvre que la moitié de l'œil (il faut environ 150°) ; une patte qui s'allonge sort du corps,
  elle ne s'étire pas ; la queue bat vers l'extérieur, jamais dans le flanc.
- *Propre à lui* : les mesures et les rayures. *Limite* : assis, ses pieds de derrière se soulèvent un peu. Pas essayé sur un vrai téléphone.

## Les petits animaux du décor, refaits (26/12, Jérémie : « Chat, mains d'oiseaux, animaux »)

- **Lesquels** : mésange, coucou, moineau, hirondelle, abeille, deux coccinelles, chauve-souris, ourson du toboggan. Mêmes noms, mêmes
  tailles, mêmes places : aucune scène à régler de nouveau.
- **Commun** : `atelier/objets/_petites_betes.py`. `oeil` (la bille au bord clair, iris, pupille, deux reflets), `doux` et `meler` (peinture
  sans marche), `net` (le morceau des choses fines), `patte_oiseau`, `trait`, `tete_coccinelle`, `demi_dome` (un élytre). Une nouvelle petite
  bête part de là : le corps est UNE peau fondue (voxel ≈ taille / 40), peinte d'après la place du point.
- **Les yeux font tout** : à cette taille, un œil d'un quart de la tête, tourné entre l'avant et le côté, se lit de face comme de profil.
- **Paupières** : la chauve-souris dort les yeux fermés et les ouvre quand on la touche (`grenier_chauve_souris_paupieres`, partie
  « paupieres » de la farce `chauve-souris`), comme le chat.
- **Défaut trouvé** : les ailes de l'abeille partaient toutes deux du même côté, et `envoler`, `bourdonner` battaient une aile vers le haut,
  l'autre vers le bas. Règle : l'aile s'étend vers son +x, l'accroche la tourne de son côté, et les deux tournent alors du MÊME signe autour de z.
- *Pas fait* : l'hirondelle garde les ailes ouvertes, posée sur son nid ; vus de loin, ces animaux restent petits à l'écran.
