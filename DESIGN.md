# Guide de design — Les aventures de Plume

Ce guide explique comment sont faits tous les dessins du jeu, pour qu'une autre IA
(ou une personne) puisse proposer de nouveaux éléments **directement compatibles** :
un objet du vestiaire, une expression de Plume, un lieu de la carte, une île.

Public du jeu : un enfant de CE1 (7 ans) qui apprend à lire et écrire.

---

## 1. Principe technique

- **Aucune image bitmap.** Tous les dessins sont du **SVG écrit à la main, en ligne, dans des
  composants React/TypeScript (`.tsx`)**. Pas de PNG, pas de fichier `.svg` séparé (sauf le favicon),
  pas de bibliothèque d'illustrations.
- Le jeu est compilé en **un seul fichier HTML** qui marche hors ligne : tout dessin doit donc
  être du code SVG, sans lien vers une image externe ni une police externe.
- Style **« aplats doux »** : formes simples (`ellipse`, `circle`, `rect` à coins arrondis,
  `path` en courbes `Q`/`C`), couleurs pleines, **pas de dégradés, pas de filtres, pas de flou,
  pas de texture**. Une ombre au sol éventuelle = une ellipse noire à `opacity` 0,06.
- Attributs en **camelCase React** : `strokeWidth`, `strokeLinecap="round"`, `strokeLinejoin`,
  `clipPath`, `textAnchor`, `fontFamily`… (pas `stroke-width`).
- Les nombres sont des coordonnées entières ou à une décimale, dans le repère indiqué ci-dessous.
- Texte dans un dessin : rare, en police `Andika, sans-serif`, gras (`fontWeight="700"`).

## 2. Où sont les fichiers

| Élément | Fichier | Repère (viewBox) |
|---|---|---|
| Plume, ses 6 expressions | `src/components/Plume.tsx` | `0 0 200 230` |
| Objets du vestiaire (44) et couleurs | `src/data/wardrobe.tsx` | le même que Plume |
| Lieux des dictées (page de la dictée) | `src/components/Places.tsx` | `0 0 120 90` |
| Îles (couleurs, emblème, décor, scènes, lisière) | `src/map/islands.tsx`, `src/map/scenes.tsx` | emblème `0 0 44 44`, décor `0 0 90 80`, scène `0 0 120 90` |
| Pastilles des activités sur la carte | `src/map/activities.tsx` + CSS `.map-node` | symbole `0 0 40 40` |
| Pictogrammes des boutons | `src/components/Icons.tsx` | `0 0 48 48`, `fill="currentColor"` |
| Couleurs de l'interface | `src/styles/app.css` (`:root`) | — |

La position des îles et des étapes sur la carte est **calculée automatiquement**
(`src/map/layout.ts`) : on ne place jamais rien à la main sur la carte.

## 3. Plume, la chouette

Repère : `viewBox="0 0 200 230"` (x vers la droite, y vers le bas). Plume regarde de face.

### Repères anatomiques (à utiliser pour caler un objet)

| Partie | Forme / coordonnées |
|---|---|
| Corps | ellipse `cx 100, cy 132, rx 64, ry 78` (de x 36 à 164, de y 54 à 210) |
| Ventre | ellipse `cx 100, cy 164, r 42`, petites écailles en arcs |
| Masque du visage | de x 40 à 160, de y ≈ 56 à 132 |
| Yeux | cercles `cx 74` et `cx 126`, `cy 96`, rayon 21 (contour 4) |
| Bec | autour de `(100, 110–128)` |
| Aigrettes (oreilles) | pointes vers `(44, 38)` et `(156, 38)` |
| Sommet du crâne | y ≈ 56–60 (un chapeau se pose vers y 60–68) |
| Ailes | à gauche de x 18 à 56, à droite de x 144 à 182, de y 112 à 186 ; pivots `(48,128)` et `(152,128)` |
| Pattes | vers `(74, 204–218)` et `(126, 204–218)` |
| Bas de Plume | y ≈ 218 (une semelle va jusqu'à 224 maxi) |

### Palette de Plume (constante `C`)

| Rôle | Couleur |
|---|---|
| Corps | `#2FB3C2` (turquoise) |
| Ailes / ombre du corps | `#1E8FA3` |
| Aigrettes, sourcils | `#2A6FB0` |
| Masque du visage | `#FDF1D6` |
| Ventre | `#FBE29A`, écailles `#E7B85C` |
| Bout des ailes | `#8BCF4E` |
| Bec | `#F59A2A`, trait `#D97B12`, bouche `#8A3B2A` |
| Pattes | `#F2A33A` |
| Iris / pupille | `#8A5426` / `#22160F` |
| Contour des yeux | `#2B2B3A` |
| Joues | `#F7A4A0` à 55 % |

Plume n'a **pas de contour noir** autour du corps : seuls les yeux sont cernés.

### Expressions (`Mood`)

`neutral`, `smile`, `joy`, `encourage`, `surprised`, `sad`. Seuls changent :
- **les yeux** : ronds avec reflets blancs ; en `joy`, deux arcs fermés (« ^ ^ ») ; en `surprised`, plus grands avec pupille plus petite ;
- **les sourcils** (couleur des aigrettes, trait 5, bouts ronds) : levés (`surprised`), doux (`encourage`), tombants + paupière (`sad`) ;
- **le bec** : fermé (`neutral`, `sad`), ouvert en sourire (`smile`, `joy`, `encourage`), petit « o » (`surprised`) ; il s'anime quand Plume parle ;
- **les joues** roses (`smile`, `joy`, `encourage`) ;
- **les ailes** : les deux levées (`joy`), une seule (`encourage`).

Le dessin de base ne change jamais d'un écran à l'autre. Une nouvelle expression = une
nouvelle valeur de `Mood` + des cas dans `Eyes` et `Beak`, rien d'autre.

### Ordre des calques (du fond vers l'avant)

1. calque **`back`** des objets (sac, cape, ailes de papillon…)
2. aigrettes, ailes, corps, ventre
3. calque **`body`** (habits, bretelles du sac)
4. masque du visage, joues, yeux, bec
5. calques **`neck`**, puis **`eyes`**, puis **`head`**
6. pattes, puis calque **`feet`**

## 4. Objets du vestiaire (`src/data/wardrobe.tsx`)

Chaque objet est une entrée du tableau `ITEMS` :

```tsx
{
  id: 'beanie',                 // identifiant stable (JAMAIS le changer : il est dans la sauvegarde)
  name: 'le bonnet à pompon',   // prononcé par Plume, avec l'article
  g: 'm',                       // genre/nombre pour accorder la couleur : 'm' | 'f' | 'mp' | 'fp'
  slot: 'head',                 // catégorie (une seule chose portée par catégorie)
  price: 12,                    // en gemmes (12 à 30 en général)
  colors: ['rouge', 'vert', 'jaune', 'bleu', 'rose'], // 3 à 5, la 1re est celle de départ
  parts: {
    head: ({ c }) => (          // un dessin par calque ; c = couleur choisie (#hex)
      <g>
        <path d="M58 68 Q58 22 100 20 Q142 22 142 68 Z" fill={c} />
        <rect x="54" y="56" width="92" height="16" rx="8" fill={shade(c, 0.45)} />
        <circle cx="100" cy="16" r="11" fill="#fff" />
      </g>
    ),
  },
}
```

### Catégories et zones d'ancrage

| `slot` (catégorie) | Nom à l'écran | Calque(s) habituel(s) | Zone où dessiner |
|---|---|---|---|
| `head` | Les chapeaux | `head` | au-dessus de y ≈ 68, centré sur x 100 (bord du chapeau vers y 60–68, x 54–146) |
| `eyes` | Les lunettes | `eyes` | autour des yeux `(74,96)` et `(126,96)` ; verres de rayon ≈ 26, branches vers x 38 et 162 |
| `neck` | Autour du cou | `neck` | sous le visage, y ≈ 124–150 (écharpe, nœud, collier, médaille qui pend jusqu'à y ≈ 190) |
| `body` | Les habits | `body` | sur le corps, y ≈ 116–222, **découpé à la forme du corps** (voir ci-dessous) |
| `feet` | Les chaussures | `feet` | autour des pattes, y ≈ 182–224, dessiner le pied gauche et utiliser `pair()` |
| `back` | Sur le dos | `back` (+ `body` pour les bretelles) | derrière Plume, qui dépasse sur les côtés ou au-dessus |

Le cadrage des vignettes est automatique (le dessin est mesuré), il n'y a rien à régler.

### Outils disponibles dans le fichier

- `shade(c, k)` : assombrit (`k` négatif, ex. `-0.15`, `-0.25`) ou éclaircit (`k` positif, ex. `0.45`) la couleur. **Toutes les nuances d'un objet doivent venir de `c` via `shade`**, pour que chaque variante de couleur reste jolie.
- `edge(c)` : contour légèrement plus foncé, utile pour qu'un objet blanc ou argenté reste visible (`stroke={edge(c)} strokeWidth="2"` ou `"3"`).
- `GOLD` (`#F7C948`) : détails dorés fixes (boucles, étoiles, franges).
- `star(x, y, r, fill)` : petite étoile à 5 branches.
- `pair(el)` : dessine `el` pour le pied gauche et son reflet pour le pied droit.
- `clip` (passé avec `c`) : `url(#…)` d'un clipPath ayant la forme du corps. Pour un habit :
  ```tsx
  body: ({ c, clip }) => (
    <g>
      <g clipPath={clip}>
        <rect x="20" y="116" width="160" height="106" fill={c} />
      </g>
      <path d="M60 122 Q100 142 140 122" stroke={shade(c, -0.25)} strokeWidth="8" fill="none" strokeLinecap="round" />
    </g>
  )
  ```
- `coatPanels(c, trim)` et `scallops(...)` : pans de manteau et bord festonné.

### Couleurs des variantes (`COLORS`)

Les objets ne choisissent leurs couleurs **que dans cette liste** (ajouter une couleur
demande aussi ses 4 formes d'adjectif pour que Plume la prononce bien) :

| id | hex | id | hex |
|---|---|---|---|
| `rouge` | `#E8505B` | `bleu` | `#2E86DE` |
| `orange` | `#F39C4A` | `marine` | `#3D3F8F` |
| `jaune` | `#F7D038` | `violet` | `#7B5CC4` |
| `dore` | `#E3AE2B` | `rose` | `#F28AB2` |
| `vert` | `#2FA36B` | `blanc` | `#FFFFFF` |
| `ciel` | `#8FD3F4` | `argent` | `#C9CBD2` |
| `noir` | `#3A3D52` | `marron` | `#9A5B2E` |

Éviter le turquoise `#2FB3C2` comme couleur principale d'un habit : il se confondrait avec Plume.

### Règles pour un nouvel objet

- Tenir dans le repère 200 × 230 et **ne pas cacher les yeux ni le bec** (sauf lunettes, verres translucides `rgba(255,255,255,0.18)`).
- 3 à 8 formes au maximum. Une forme principale en `c`, une ou deux nuances `shade(c, …)`, éventuellement un détail fixe (blanc, `GOLD`).
- Doit rester joli dans **chacune** de ses couleurs (tester mentalement la plus claire et la plus foncée).
- Compatible avec les objets des autres catégories (un chapeau ne descend pas sur les yeux, un habit ne monte pas au-dessus de y ≈ 116).
- Pas de gants (choix de Jérémie). Pas d'armes, rien d'effrayant.
- Ne jamais renommer ni supprimer un `id` ou une couleur existants : la sauvegarde de l'enfant les contient (`« id:couleur »`, ex. `beanie:rouge`).

### Compagnons (`src/data/companions.ts`, `src/components/Dragon.tsx`)

Un compagnon acheté au vestiaire (onglet « Les compagnons ») remplace Plume partout : le composant
`Plume` dessine le compagnon choisi. Chaque compagnon reprend **le même repère et les mêmes
ancrages** (corps `cx 100, cy 132, rx 64, ry 78`, yeux en `(74,96)` et `(126,96)`, cou, pattes),
donc tous les objets lui vont. Même style que Plume : aplats, pas de contour sauf les yeux, mêmes yeux
(`Eyes` avec une palette `EyePalette`). Un objet réservé à un compagnon porte `only: 'dragon'`.

**Ajouter un compagnon** : un fichier `src/components/<Nom>.tsx` qui décrit ses morceaux (`CompanionArt` :
`behind` queue/oreilles/cornes, `arm` bras gauche, `belly`, `face`, `mouth`, `feet`) et les passe à
`CompanionFrame` (`src/components/CompanionKit.tsx`), qui pose les calques des objets, les bras qui se lèvent,
les joues et les yeux. Puis l'ajouter à `ART_OF` dans `Plume.tsx` et à `COMPANIONS`. Modèle le plus simple : `Robot.tsx`.

**Couleurs des compagnons** (19/12, 15 gemmes chacune) : liste `colors` dans `COMPANIONS` (la 1re est
celle d'origine), et dans le fichier du dessin un objet `VARIANTS` qui ne donne que les teintes qui changent
(corps, ombre, visage…) ; `paletteArt` assemble la palette. Plume : `OWL_VARIANTS` dans `Plume.tsx`.
Garder les yeux, le ventre crème et les détails clairs identiques pour que le personnage reste reconnaissable.

Compagnons d'essai (19/12) : Boulon le petit robot (`#9FB8CF`, antenne `(100,26)`), Gribouille le petit
dinosaure (`#9C8BE0`, plaques jaunes, queue à gauche), Roussette la petite renarde (`#EE8A3E`, masque crème,
queue à droite, bout de queue `(182,146)`).

**Objets réservés à un compagnon** : un fichier par compagnon dans `src/data/items/<id>.tsx` (`only: '<id>'`), outils de dessin dans `src/data/wardrobeKit.tsx` (shade, edge, GOLD, star, pair, coatPanels, scallops). Modèle : `items/robot.tsx` (22 pièces : antennes, yeux, corps, pieds qui remplacent une partie de lui).
Règle de Jérémie (19/12) : seul le robot change de pièces ; les autres compagnons ne portent que des accessoires, aucun objet ne remplace ni ne modifie une partie de leur corps. Gribouille (`items/dino.tsx`, 21 objets) : objets posés sur la collerette dans le calque `body`, hors de l'ellipse du corps ; objets de queue (bout vers `(20,200)`, à gauche) dans le calque `feet`. Plume (`items/owl.tsx`, 23 accessoires : nuit, savoir, perchoir ; ids préfixés `owl` pour rester uniques entre compagnons).
Renarde : `items/fox.tsx` (24 accessoires sur deux thèmes, la forêt d'automne et la petite détective rusée ; objets de queue dans le calque `feet`, en bas de la queue vers (174, 180) car le bras levé passe devant le bout de la queue).

Autres compagnons (19/12) : Rubis le petit rouge-gorge (`Robin.tsx`, dos `#9A6B4A`, poitrine `#F26B4A` ; 21 accessoires réservés dans `items/robin.tsx`, jamais de partie du corps : champignon, nid, houx, gland, feuille ; masque, lunettes cerises, gouttes de rosée, jumelles ; ver copain, collier de baies ; pull à flocons, tablier, manteau de feuilles, plastron ; perchoir, raquettes, coquilles de noix, bagues ; sac de graines, cabane ; ids préfixés `robin`), Caramel le petit lapin (`Rabbit.tsx`, `#E2C9A6`, oreilles qui dépassent des chapeaux) ; ses 23 objets réservés (`items/rabbit.tsx` : potager, terrier, bonds, œufs de Pâques) se calent sur l'oreille gauche (de (74, 70) à la pointe (66, 4), large de 62 à 88 vers y 36), les pieds crème (72, 212) / (128, 212) et la queue pompon (154, 196) ; les habits pleins commencent à y 112 pour ne pas dépasser au-dessus de la tête, Paillette la petite licorne (`Unicorn.tsx`, `#F7F2FB`, crinière et queue arc-en-ciel, corne dans `top` donc cachée sous un chapeau).

Objets de Paillette (`items/unicorn.tsx`, 21) : règle de Jérémie, sauf pour le robot aucun objet ne remplace ni ne modifie une partie du corps (corne, yeux, cils, pelage, sabots) : seulement des accessoires. Tête : chapeau de fée (cache la corne comme tout chapeau), nœud, diadème, couronne de fleurs, anneaux (`keepTop`). Ailes de pégase = costume avec bretelles. Barrettes de crinière et étoiles de queue dessinées dans le calque `head` pour passer devant la crinière et la queue. Ids préfixés `uni`. Outils locaux : `flower`, `crescent`, `cloud`, `bow` (couleurs en #rrggbb pour `shade`/`edge`).

Pistache, le petit dragon : corps `#7CC35A`, ailes `#5A9E43` à bout corail `#F4956A`, visage `#C4E8A6`,
ventre rayé `#FBE29A` / `#E7B85C`, cornes crème `#FFF1CC`. Repères des objets du dragon : bout des
cornes `(57,32)` et `(143,32)`, queue qui passe par `(176,196)` (dessiner les objets de queue dans le calque `feet`).
**Règle de Jérémie (19/12) : on ne change aucune partie du corps d'un compagnon** (cornes, yeux, ventre, pattes, ailes, queue) ;
ses objets réservés sont des accessoires qui vont à sa nature (posés sur les cornes, autour du cou, au bout de la queue…). Le robot est l'exception : ses pièces remplacent une partie de lui.

## 5. Carte : lieux et îles

### Lieux (`src/components/Places.tsx`)

Chaque dictée a un petit décor dans `viewBox="0 0 120 90"`, montré **sur la page de la dictée**
(plus sur la carte : Jérémie préfère un paysage cohérent sur les îles).
Le composant `Svg` ajoute déjà l'ombre au sol (ellipse `cx 60, cy 82`). Le sol est vers y 80.
Un lieu = `{ name, welcome, Art }` dans `PLACES`, inspiré d'un mot de la dictée.
8 à 15 formes, sans contour, sans personnage détaillé (animaux en quelques ellipses).

Palette des lieux et des paysages (douce, un peu « crayon de couleur ») :
terre cuite `#E07A5F` / `#B85C46`, sable `#F2CC8F` `#F6DFAE`, bois `#8D6E63`,
herbe `#A4D66E` / `#8BCF4E` / `#77B85A` / tige `#5C9E3B`, eau `#8ECAE6` / `#BFE3F0`, bleu-gris `#457B9D` `#A8DADC`,
rose `#F28482` `#F4A6A6`, lilas `#B79CF0`, soleil `#F7C948`, crème `#FFFDF8`, encre `#2D3047`.

### Îles (`src/map/islands.tsx`, `src/map/scenes.tsx`, `src/map/scenery.ts`)

Une île sans activité n'est pas montrée (choix de Jérémie). Les îles sont **côte à côte**, chacune avec son propre chemin, sans trajet entre elles
(sur téléphone on glisse de l'une à l'autre, l'île voisine dépasse un peu ; dès 900 px on les voit ensemble).
Chaque île est calculée seule par `layoutArchipelago([île], activités de l'île)`.

Une île = `{ id, name, welcome, land, ridge, shore, Emblem, Decor, scenes, Border, soon? }` :
- `land` / `ridge` / `shore` : trois aplats pâles, de l'intérieur vers le rivage (dictées
  `#C9E8B4` / `#B4D99A` / `#F3E3BC`, syllabes `#F5DDB0` / `#EBCB94` / `#FBEFD2`), entourés d'un lagon
  blanc à 30 %. Contour arrondi et irrégulier propre à chaque île ; la côte ne rentre jamais sur les étapes.
- `scenes` : scènes de paysage `viewBox 0 0 120 90`, une à côté de chaque étape (là où étaient les lieux),
  qui se suivent dans l'ordre pour former un paysage continu. Dictées = bocage (bosquet, étang, champ fleuri,
  colline, verger, haie) ; syllabes = plage (palmeraie, dunes, mare, cubes de lettres, étoile de mer, rochers).
  Chaque scène pose une tache de sol plus claire (`#D9F0C8` prairie, `#F8E6C2` sable). Agrandies jusqu'à ×1,3 sur grand écran.
- `Border` : la lisière (arbres et buissons ; palmiers et petites dunes) dessinée en px réels le long des
  deux rivages, sur un ou deux rangs, en évitant étapes, Plume, chemins, scènes et panneau (`borderOf`).
- `Decor` : décor des deux coins libres, `viewBox 0 0 90 80`, deux variantes selon `i`.
- `Emblem` : petit symbole du panneau, `viewBox 0 0 44 44` (plume d'écriture, bulle « ba »).
- Composants réutilisables dans `scenes.tsx` : `Tree`, `Bush`, `Palm` (pied en x, y ; taille `k`).

### Pastilles des activités

Rond de 96 px, bord blanc 5 px, « ombre » pleine en dessous ; le numéro en gros au centre,
ou un petit symbole (`viewBox 0 0 40 40`) pour les autres types (parchemin pour une liste de mots).
Code couleur commun à tous les types : **orange = nouveau, turquoise = commencé, vert = réussi**.

## 6. Couleurs de l'interface (`src/styles/app.css`)

| Variable | Valeur | Usage |
|---|---|---|
| `--bg` | `#f6f2e7` | fond crème |
| `--sky` | `#e3f3f4` | haut du fond (dégradé léger vers `--bg`) |
| `--ink` | `#2d3047` | texte |
| `--muted` | `#6b6f85` | texte secondaire |
| `--card` | `#fffdf8` | cartes, boutons |
| `--line` | `#e7e0cf` | bordures |
| `--teal` / `--teal-d` | `#2fb3c2` / `#1e8fa3` | couleur principale (celle de Plume) |
| `--ok` / `--ok-d` | `#5cb85c` / `#3e9a47` | réussite |
| `--yellow` / `--yellow-d` | `#f7c948` / `#e0a82e` | étoiles, gemmes |
| `--orange` | `#f39c4a` | nouveau |
| `--lilac` | `#b79cf0` | accent |
| `--red` | `#d9534f` | erreur (avec douceur) |

Coins arrondis (`--radius` 22 px), ombre pleine sous les boutons (`0 4px 0`), boutons d'au moins
56 px, police **Andika** (conçue pour les lecteurs débutants). Pictogrammes en `currentColor`,
traits épais à bouts ronds, compréhensibles sans savoir lire.

## 7. Règles de style (le plus important)

1. **Épuré** : peu de formes, de grands aplats. Si on hésite, enlever un détail.
2. **Doux** : couleurs claires et chaleureuses, jamais fluo ni sombre en grande surface ; pas de noir pur (`#2B2B3A`/`#2D3047` à la place).
3. **Pas surchargé** : l'écran doit rester calme pour un enfant qui se concentre sur l'écriture. Le décor est discret, l'action est au centre.
4. **Lisible petit** : un objet doit se reconnaître dans une vignette de 64 px.
5. **Cohérent** : mêmes courbes rondes, mêmes épaisseurs de trait (2 à 5 pour les détails, 6 à 8 pour les gros traits), bouts ronds.
6. **Gentil** : rien d'effrayant, de violent ou de moqueur. Plume encourage toujours.
7. **Animations** courtes, seulement en réaction à une action (rebond, petit saut) ; le jeu respecte `prefers-reduced-motion`.

## 8. Exemple de prompt pour une autre IA

> Tu dessines pour le jeu « Les aventures de Plume » (React + TypeScript, SVG en ligne,
> aucun fichier image). Lis d'abord `DESIGN.md` du dépôt Jep317/AventuretDePlume,
> puis `src/components/Plume.tsx` et `src/data/wardrobe.tsx`.
>
> Propose **un nouvel objet du vestiaire** : un chapeau de fée (catégorie `head`).
> Donne uniquement l'entrée à ajouter au tableau `ITEMS`, au même format que les autres :
> `id` en anglais court et nouveau, `name` en français avec l'article (« le chapeau de fée »),
> `g`, `slot: 'head'`, `price` entre 12 et 30, 3 à 5 `colors` prises dans `COLORS`,
> et `parts.head: ({ c }) => (<g>…</g>)`.
>
> Contraintes : repère 200 × 230 de Plume, le chapeau se pose sur le crâne (bord vers y 60–68,
> entre x 54 et 146) sans descendre sur les yeux (cy 96) ; nuances uniquement avec `shade(c, k)`,
> détails dorés avec `GOLD`, étoile avec `star()` ; 3 à 8 formes ; aplats sans dégradé ni filtre ;
> style doux et épuré pour un enfant de 7 ans ; attributs SVG en camelCase React.
> Vérifie qu'il reste joli dans chacune des couleurs proposées.

Pour un lieu de la carte, remplacer par : « Propose un lieu pour `PLACES` dans
`src/components/Places.tsx` (`viewBox 0 0 120 90`, sol vers y 80, 8 à 15 formes, palette des lieux
du guide), inspiré du mot … ». Pour une île : « Propose une entrée de `ISLANDS` avec `land`,
`shore`, `Emblem` (44 × 44) et `Decor` (90 × 80, deux variantes selon `i`) ».

Pour intégrer le résultat : coller l'entrée dans le bon fichier, lancer `npm test` puis
`npm run build`, et regarder le vestiaire ou la carte dans le navigateur.
