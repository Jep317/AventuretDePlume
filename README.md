# Les aventures de Plume

Petit jeu web pour apprendre les mots des dictées de CE1 avec Plume, la chouette.
Tout est dit à voix haute : l'enfant n'a pas besoin de savoir lire pour jouer.

## Jouer

- **En ligne** : https://jep317.github.io/AventuretDePlume/ (publié automatiquement à chaque modification de `main`).
- **Sans connexion** : ouvrir le fichier `index.html` produit par `npm run build` (dossier `dist/`) dans Chrome, Edge ou Safari. Ce fichier unique contient tout le jeu.
- Sur tablette ou téléphone, depuis la version en ligne : « Ajouter à l'écran d'accueil ». Le jeu fonctionne ensuite hors ligne.

La progression est enregistrée dans le navigateur de l'appareil. L'espace parent permet de l'exporter et de l'importer en JSON.

## Déroulement pour l'enfant

1. Sur la carte, toucher une dictée.
2. **S'entraîner** : Plume dit un mot (avec une petite phrase d'exemple), l'enfant l'écrit avec le clavier de lettres, puis valide.
   - 1re erreur : « Presque ! Tu peux essayer encore. »
   - 2e erreur : les lettres justes du début restent en vert, la case à corriger devient orange.
   - Erreurs suivantes (ou bouton ampoule) : indices écrits pour le mot, puis révélation lettre par lettre. L'enfant finit toujours le mot.
3. La **jauge** se remplit (plus vite sans aide, jamais remise à zéro). Pleine, elle débloque le **défi final**.
4. **Défi** : tous les mots dans le désordre, sans indice, deux essais par mot, réécoute illimitée, sans chronomètre.
   3 étoiles = tout juste du premier coup ; 2 étoiles = plus de la moitié réussie ; 1 étoile = défi terminé.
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
```

React + TypeScript + Vite, sans serveur ni compte. Organisation :

| Dossier | Rôle |
| --- | --- |
| `src/data/` | Dictées fournies (`dictees.ts`), répliques de Plume (`dialogues.ts`), récompenses (`rewards.ts`) |
| `src/engine/` | Moteur pédagogique pur et testé : comparaison orthographique, correction progressive, jauge, étoiles |
| `src/state/` | Sauvegarde (localStorage), progression, gemmes, coffres, badges |
| `src/audio/` | Voix (Web Speech API, remplaçable par des enregistrements via `RECORDINGS` ou le champ `audio` d'un mot) et bruitages |
| `src/components/` | Plume en SVG (6 expressions, accessoires superposables), clavier, cases, boutons |
| `src/screens/` | Écrans du jeu et espace parent |

Ajouter une dictée ne demande pas de modifier le moteur : passer par l'espace parent, ou l'ajouter dans `src/data/dictees.ts`.
