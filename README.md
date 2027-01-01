# Les aventures de Plume

Petit jeu web pour apprendre les mots des dictées de CE1 avec Plume, la chouette.
Tout est dit à voix haute : l'enfant n'a pas besoin de savoir lire pour jouer.

## Jouer

- **En ligne** : https://jep317.github.io/AventuretDePlume/ (publié automatiquement à chaque modification de `main`).
- **Sans connexion** : ouvrir le fichier `index.html` produit par `npm run build` (dossier `dist/`) dans Chrome, Edge ou Safari. Ce fichier unique contient tout le jeu.
- Sur tablette ou téléphone, depuis la version en ligne : « Ajouter à l'écran d'accueil ». Le jeu fonctionne ensuite hors ligne.

La progression est enregistrée dans le navigateur de l'appareil. L'espace parent permet de l'exporter et de l'importer en JSON, avec les parties de l'aventure (`src/state/saveFile.ts`).

## Déroulement pour l'enfant

1. Sur la carte, toucher une dictée.
2. **S'entraîner** : Plume dit un mot (avec une petite phrase d'exemple), l'enfant l'écrit avec le clavier de lettres, puis valide.
   - 1re erreur : « Presque ! Tu peux essayer encore. »
   - 2e erreur : les lettres justes du début restent en vert, la case à corriger devient orange.
   - Erreurs suivantes (ou bouton ampoule) : indices écrits pour le mot, puis révélation lettre par lettre. L'enfant finit toujours le mot.
3. La **jauge** se remplit (plus vite sans aide ; elle repart de zéro quand on refait l'entraînement). Pleine, elle débloque le **défi final**.
4. **Défi** : tous les mots dans le désordre, sans indice, deux essais par mot, réécoute illimitée, sans chronomètre.
   3 étoiles = aucun mot manqué (réussir au deuxième essai compte) ; 2 étoiles = un seul mot manqué ; 1 étoile = plusieurs mots manqués ; aucune étoile si tous le sont.
5. Gemmes, coffres, badges et accessoires pour Plume (chapeau, écharpe, lunettes, sac à dos), tous gagnés en jouant.

## Espace parent

Réglages › Espace parent (une multiplication protège l'accès).

- Progrès par dictée et par mot, mots difficiles, dernières erreurs.
- Ajout, modification et suppression de dictées et de mots, avec phrase d'exemple, prononciation spéciale et indices.
- Choix de la voix, vitesse, options (phrase d'exemple, nom des lettres, bruitages, texte des bulles, clavier ABC ou AZERTY).
- Export / import JSON, réinitialisation.

Si aucune voix française n'est installée, l'espace parent l'indique et explique comment en ajouter une.

## Développement

```bash
npm install
npm run dev      # serveur de développement
npm test         # tests du moteur pédagogique
npm run build    # produit dist/index.html (fichier unique)
npm run build:en-ligne   # ce que publie GitHub Pages : le jeu et l'aventure en 3D jusqu'à la partie ouverte (après `npm ci` dans prototypes/pipeline-3d)
```

React + TypeScript + Vite, sans serveur ni compte. Organisation :

| Dossier | Rôle |
| --- | --- |
| `src/data/` | Dictées fournies (`dictees.ts`), répliques de Plume (`dialogues.ts`), récompenses (`rewards.ts`) |
| `src/engine/` | Moteur pédagogique pur et testé : comparaison orthographique, correction progressive, jauge, étoiles |
| `src/state/` | Sauvegarde (localStorage), progression, gemmes, coffres, badges |
| `src/audio/` | Voix (Web Speech API, remplaçable par des enregistrements via `RECORDINGS` ou le champ `audio` d'un mot) et bruitages |
| `src/components/` | Plume en SVG (6 expressions, accessoires superposables), clavier, cases, boutons |
| `src/map/` | Carte de l'archipel : îles (`islands.tsx`), types d'activités (`activities.tsx`), calcul automatique des chemins (`layout.ts`, testé) |
| `src/screens/` | Écrans du jeu et espace parent |

Ajouter une dictée ne demande pas de modifier le moteur : passer par l'espace parent, ou l'ajouter dans `src/data/dictees.ts`.

## Carte de l'archipel

La carte est calculée à partir des données, sans placement à la main (`src/map/layout.ts`) :

- **Îles** empilées de bas en haut, dans l'ordre de `ISLANDS` (`src/map/islands.tsx`) : l'île des dictées, l'île de la lecture, puis l'île des syllabes (cachée tant qu'elle n'a pas d'activité).
- Sur chaque île, un **chemin principal** sinueux, une étape par rangée, dans l'ordre chronologique (`number`).
  Un ajout se place en haut du chemin : les étapes déjà connues ne bougent pas.
- Une activité avec `branchOf: '<id>'` forme une **branche facultative** en cul-de-sac depuis cette activité (ex. `d7-plus`, liste de mots en plus de la dictée 7).
- Aucun cadenas : tout est toujours accessible. Plume vole jusqu'à l'étape touchée, y compris d'une île à l'autre.

Pour ajouter : une dictée → une entrée dans `dictees.ts` ; une liste en plus → `kind: 'liste'`, `branchOf` ; une île → une entrée dans `ISLANDS`
et `island: '<id>'` sur ses activités ; un nouveau type d'activité → `src/map/activities.tsx` et son écran de jeu.
Les tests `layout.test.ts` vérifient qu'aucune pastille ne se superpose et qu'aucun chemin n'en croise un autre.

## Crédits

- Moteur d'écoute expérimental (réglages, lecture de mots) : [Pronunciada](https://github.com/moglearn/pronunciada) de Moglearn, licence Apache 2.0, chargé depuis jsDelivr. Modèle acoustique ZIPA (Zhu et al., « ZIPA: A family of efficient models for multilingual phone recognition », [lingjzhu/zipa](https://github.com/lingjzhu/zipa)), licence CC BY 4.0, téléchargé depuis le dépôt Hugging Face du projet. Prononciations françaises : ipa-dict (MIT), via `scripts/pronunciada-targets.py`.

## L'aventure en ligne, partie par partie

Tout le code de l'aventure en 3D est dans `main`, mais seules les parties ouvertes sont publiées. Le réglage est en tête de
`outils/en-ligne.cjs` : `PARTIE` (la dernière ouverte), les pages que chacune ajoute, et `JEU_3D` (la carte, la maison et les
mascottes du jeu en 3D). Le lien d'essai (`prototypes/pipeline-3d/outils/lien.cjs`) montre toujours tout.

- Partie 1 : du bateau d'Ondine à la récompense de la première journée. L'enfant voit alors « À suivre ! », et sa partie est gardée ; une autre mascotte peut jouer depuis le début.
- Partie 2 (ouverte le 26/12) : le lendemain, le pont, et l'autre rive par n'importe quel chemin ; la récompense de la traversée, puis « À suivre ! ». Contrôle : `PARTIE=2 npm run build:en-ligne`, puis `node outils/jouer-fin-traversee.cjs` (dans `prototypes/pipeline-3d`).
- Partie 3 (janvier 2027) : la halte de la rive est et la nuit de tempête, jusqu'à sa récompense ; le matin d'après attend la partie 4. Contrôle : `npm run build:en-ligne`, puis, dans `prototypes/pipeline-3d`, `node outils/jouer-histoire.cjs ../../dist --depuis rive-est --jusque nuit` et `node outils/jouer-fin-nuit.cjs`.
- Ouvrir la suivante : ajouter ses pages à `PARTIES`, augmenter `PARTIE` ; si elle s'arrête elle aussi en chemin, lui donner sa fin
  comme `MATIN_D_APRES_OUVERT` (`prototypes/pipeline-3d/src/parties.ts`). « Reprendre » mène alors l'enfant à la suite.
- Une seule bourse : les gemmes de l'aventure sont celles du jeu (`BourseDuJeu`, `prototypes/pipeline-3d/src/annexes.ts`).
- Contrôle de la partie 1 : `PARTIE=1 npm run build:en-ligne`, puis `node outils/jouer-prologue.cjs --lien ../../dist --partie1` (dans `prototypes/pipeline-3d`).

## Les mascottes 3D bougent d'elles-mêmes (les voltes)

De face, un objet du dos ne se voit pas en 3D. `src/trois/voltes.ts` contient les animations qui tournent la mascotte (profil,
trois quarts, demi-tour, défilé, pirouette, roue…), la font décoller (ailes ou sac fusée) et lui font ôter son chapeau.
- Toute seule : `Portrait.flaner` (`portraits.ts`), quand l'écran est calme ; jamais pendant qu'elle parle, dans les 5 secondes
  après un toucher, si elle est triste, ni deux mascottes à la fois.
- Au vestiaire : mettre un objet du dos (ou l'essayer avant l'achat, ou le gagner au coffre : `show`) lance le défilé.
- Nouvelle volte : l'ajouter à `V`, puis à `voltes()` ; un test vérifie qu'elle finit de face et à sa place.
- Nouveau chapeau qui s'ôte : son id dans `CHAPEAUX`. Seuls les objets modelés s'ôtent, pas les vignettes « papier ».
