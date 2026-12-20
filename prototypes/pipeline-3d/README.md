# Essai du pipeline 3D : Barnabé en un seul maillage

Essai court, hors du jeu. Barnabé seul, fabriqué par script avec Blender sans écran, lu par three.js.
Un mouvement du corps (se pencher), une prise de main posée par IK sur un point de prise déclaré
(une pomme sur la table), et un contrôle des traversées qui tourne sans navigateur.

## Ce qu'il y a

- `blender/barnabe.py` : toute la fabrication. 74 formes (les mesures de `personnages-libres/src/characters.ts`)
  fondues en une peau, dépliées, peintes, pesées sur 39 os, deux mouvements (`repos`, `pencher`).
- `modele/` : ce que le script écrit. `barnabe.glb` (peau, os, mouvements), `barnabe.png` (couleurs),
  `barnabe.json` (fiche : os, charnières des doigts, mains, pieds, yeux, bonnet, volumes de contrôle, mesures).
  `barnabe.blend` est écrit aussi, pour retoucher à la main dans Blender (non suivi par git).
- `src/barnabe.ts` : le personnage côté three.js (mouvements sans état, IK des bras et des jambes, doigts qui
  se ferment jusqu'au contact, paupières, regard, bonnet).
- `src/scene.ts` : la scène jouée à partir de `scene/essai.json` (des intentions, pas de coordonnées de main).
- `src/main.ts` : la page (lecteur, vues, ancien Barnabé à côté, squelette, volumes, mesures).
- `outils/controle.ts` : le contrôle sans navigateur. `outils/variantes.ts` : la même scène changée neuf fois.
- `outils/vues.cjs` : captures de la page avec Playwright.

## Refaire

```sh
# une fois : Blender sans écran
python3 -m venv ~/bpyenv && ~/bpyenv/bin/pip install bpy==5.3.1 numpy pillow

~/bpyenv/bin/python blender/barnabe.py modele     # environ 45 s
npm install
npx tsx outils/controle.ts --ecrire               # environ 7 s, écrit scene/controle.json
npx tsx outils/variantes.ts                       # environ 1 min, écrit scene/variantes.json
npx tsc --noEmit && npx vite build                # dist/index.html, un seul fichier
```

## Ce que le contrôle regarde, et ce qu'il ne voit pas

Deux lectures. La première remplit le relevé commun du banc d'essai (volumes simples) et le fait juger par
`banc-essai/outils/controle.cjs`, aux seuils figés et en lecture stricte. La seconde relit la peau point par
point : chaque sommet contre la table, la pomme, le sol et les parties du corps qui ne sont pas voisines.

Il ne voit pas : les jointures (aisselle, coude, taille), les doigts d'une même main, la paupière contre
l'œil, ce qui se touche déjà à la première image, ni ce qui passe entre deux sommets.

## Limites connues

- Les réglages ont été trouvés sur une seule scène. `scene/variantes.json` dit ce qui casse quand on la change.
- La bouche ne s'ouvre pas, le regard est fixe dans la tête, le reflet de la truffe est perdu.
- Rien n'a été mesuré sur un vrai téléphone.
- Le modèle n'est pas compressé (quantification essayée à part : 1 308 ko vers 815 ko, non branchée).
