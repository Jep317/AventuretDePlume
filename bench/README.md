# Banc d'essai du micro de lecture (Pronunciada)

But : vérifier la décision du jeu (mot accepté ou refusé) sur beaucoup d'enregistrements, sans
passer par un essai à la main. Le banc fait tourner **le code du jeu** (`src/audio/`) dans Node,
avec le même modèle que le navigateur. Les enregistrements, le modèle, les notes gardées et les
résultats ne sont pas dans git (`bench/corpus`, `bench/models`, `bench/cache`, `bench/results`).

## Ce que le jeu fait (résumé)

Pour un mot, le même enregistrement est noté deux fois : contre le mot exact (A) et contre le mot
« avec confusions » (B, `src/audio/confusions.ts`), où chaque son accepte aussi les sons qu'un
lecteur débutant dit à sa place et où la lettre muette finale est un son facultatif.
`src/audio/decide.ts` compare les deux : son confondu, son oublié, lettre muette prononcée.
Les phrases font pareil pour tous leurs mots à la fois (2 analyses au lieu de 7 ou 8).
Les limites (`LIMITS` dans `decide.ts`) ont été réglées avec ce banc.

Contre les bruits (clavier, souris, chocs) : `src/audio/voicing.ts` mesure le plus long son « tenu »
(une voyelle dure, un clic non), le son en dehors du mot reconnu et, pour une phrase, la part du son
que les mots reconnus expliquent. Un morceau qui échoue n'est ni validé ni compté comme une erreur.

## Mise en place

```bash
npm install
bash bench/fetch-model.sh                       # modèle (52 Mo) depuis Hugging Face → bench/models
sudo apt-get install -y mbrola mbrola-fr1 mbrola-fr2 mbrola-fr3 mbrola-fr4 mbrola-fr5 mbrola-fr6 mbrola-fr7 sox ffmpeg
python -m venv venv && venv/bin/pip install pronunciada==1.4.0 pyarrow soundfile numpy
python bench/synth.py                           # voix de synthèse : bonnes lectures et erreurs à un son près
venv/bin/python bench/cv-prep.py 900            # 900 phrases de vraies voix (Common Voice 13, Hugging Face)
venv/bin/python bench/ll-fetch.py               # mots de vraies voix (Lingua Libre, Wikimedia Commons, MP3)
venv/bin/python bench/ll-prep.py                # … et la liste des cas qui en découle
venv/bin/python bench/noise-prep.py             # vrais bruits (ESC-50) : voir l'en-tête du script
```

Lingua Libre : une requête par seconde au plus, et Wikimedia ne donne que les MP3 déjà préparés
(les autres répondent « réessayez dans 10 s ») : le script attend, passe au suivant, et reprend où
il en était quand on le relance.

## Jeux d'enregistrements

| nom | contenu | vérité |
| --- | --- | --- |
| `synth` | voix MBROLA fr1 à fr7 (adulte, lent, enfant) : mots et phrases du jeu, bien lus ou avec une erreur d'un son ; cas remontés par Jérémie (`jeremie`) | exacte (on choisit les sons), mais certaines erreurs s'entendent mal (voyelle « ou » de MBROLA) |
| `ll` | Lingua Libre : une personne dit le mot du jeu, ou un mot voisin à un son près | vraies voix d'adultes, mots isolés |
| `cv-sent` | Common Voice : phrases lues, 791 voix | vraies voix, lecture rapide |
| `noise` | ESC-50 : clavier, souris, coups, toux, rires… | rien ne doit être validé |

## Commandes

```bash
npx tsx bench/run.ts --set synth --max 700 --shard 0/3 --out apres   # à lancer pour 0/3, 1/3, 2/3
npx tsx bench/run.ts --set ll --out apres-ll
npx tsx bench/run.ts --set cv-sent --limit 240 --out apres-cv
npx tsx bench/run.ts --set noise --max 90 --phrases --out apres-bruit
npx tsx bench/report.ts avant apres            # tableau par famille, avant / après, cas qui ont changé
npx tsx bench/report.ts apres --liste          # détail des cas ratés
```

Chaque résultat de mot garde les mesures brutes par son (`ph` : son, écart de confusion, indice
« son oublié », indice « autre chose ») : on peut essayer d'autres limites sans rien recalculer.
`--sans-garde` (phrases) note quand même les morceaux que les garde-fous contre le bruit ignorent.

`--seuil 0.65` (défaut) est le seuil de Jérémie. Les notes du modèle sont gardées dans
`bench/cache` : relancer après un changement de limites ne recalcule rien.

Pour mesurer « avant » : `git worktree add ../avant <commit>`, y lier `node_modules` et les dossiers
`bench/corpus`, `bench/models`, `bench/cache`, `bench/results`, puis lancer `bench/run.ts` de là.

Exploration (pour régler les limites, pas pour juger) : `features2.ts` (mots : notes A et B brutes),
`features3.ts` (phrases de vraies voix, erreurs fabriquées en changeant le mot attendu).

## Sons d'enfant récoltés dans le jeu (`harvest`)

Dans l'espace parent › Sons de lecture, le parent peut activer la récolte (coupée par défaut). Chaque morceau
jugé par le moteur Pronunciada est gardé sur l'appareil (IndexedDB, `src/audio/harvest.ts`), avec le mot ou
la phrase attendu, la décision du jeu et ses notes. Le parent réécoute, dit « Bien lu », « Erreur » ou
« Ignorer », puis exporte un `.zip` (`sons.json` + `sons/<id>.wav`, 16 kHz mono 16 bits). Rien n'est envoyé.

```bash
npx tsx bench/harvest-import.ts ~/Downloads/plume-sons-*.zip   # → bench/corpus/harvest/ + harvest.json (cumulés)
npx tsx bench/run.ts --set harvest --out enfant
npx tsx bench/report.ts enfant --liste
```

Source `enfant` = avis du parent (la vérité) ; `enf-?` = sans avis, la décision du jeu à l'époque sert de
référence (on voit ce qui change, pas si c'est juste). Voix d'enfant : ne jamais committer ces fichiers
(`bench/corpus` est ignoré par git).

## Essai dans un vrai navigateur

`bench/e2e/run.mjs` ouvre le jeu construit dans Chromium sans écran, remplace le micro par une piste
faite d'enregistrements du banc, et suit l'écran : erreur puis bonne lecture, mots enchaînés, mot
répété, clavier sans parler, mots courts dits doucement, lettre muette dite, paire, phrase. Tout y est réel : découpage du micro, modèle téléchargé,
fils d'analyse.

```bash
npm run build && (cd dist && python3 -m http.server 4173 &)
node bench/e2e/run.mjs            # tous les scénarios ; --detail pour le journal de l'écran
```

## La voix de Plume et le micro

Sur beaucoup d'appareils, le micro reprend la voix de Plume (la synthèse vocale ne passe pas par
l'annulation d'écho du navigateur). Jugée comme une lecture, elle valide des mots toute seule :

```bash
pip install piper-tts        # voix : huggingface.co/rhasspy/piper-voices, fr_FR-siwis/upmc/tom-medium (.onnx + .onnx.json)
python bench/plume-synth.py <dossier des voix>             # répliques de Plume → bench/corpus/plume
npx tsx bench/plume-voice.ts --shard 0/4 --out plume       # 0/4 … 3/4 ; la décision du jeu sur sa voix seule
npx tsx bench/plume-voice.ts --bilan plume
```

Mesure du 20/12 (3 voix, 5 phrases du jeu) : des mots de phrase validés dans 33 répliques sur 39
(petits mots, prénoms), aucun mot seul. La décision n'y peut rien : c'est l'écran qui écarte ce que le
micro capte pendant que Plume parle, sauf si le micro ne l'entend pas (`src/audio/echo.ts` : casque,
écho annulé, mesuré au début de chaque parole).

Les scénarios « écho » et « casque » de `bench/e2e/scenarios.mjs` le vérifient dans le navigateur : la
synthèse vocale y est remplacée par ces répliques, qui reviennent (ou non) dans un micro fabriqué
dans la page. `node bench/e2e/run.mjs "écho, " "casque, "`. Sur la version d'avant
(`PLUME_URL=…`), le premier valide 3 mots sur 7 sans que personne lise.

