// Construit le lien ★ « depuis le début » (apercus/prologue/) : toutes ses pages ENSEMBLE, fichiers PARTAGÉS
// (vite.config.ts, PAGES=…). Chaque modèle et chaque image n'y est écrit qu'une fois (assets/), une page ne lit que ce
// qu'elle montre, et ce qu'une page a lu sert aux suivantes ; jouer.html lit d'avance la suite pendant que l'enfant
// joue (lien.json, src/avance.ts). Le dossier pèse environ quatre fois moins qu'avec une page = un fichier.
// Une page AJOUTÉE au lien ★ s'ajoute à la liste PAGES ci-dessous, à sa place dans l'ordre du jeu (c'est l'ordre de
// la lecture d'avance). Le jeu (index.html) et ses mascottes en 3D
// (trois/, depuis public/trois) sont refaits avec lui. Les voix (apercus/prologue/voix/) et les objets du vestiaire
// (apercus/prologue/vestiaire/, à refaire avec outils/vestiaire.ts si un objet change) ne sont pas touchés.
// Usage : node outils/lien.cjs [--sans-jeu] [--vers dossier] [--pages a,b]
//   --sans-jeu : garde le index.html (le jeu, l'île de Plume) déjà là au lieu de le reconstruire à la racine du dépôt.
const { execSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')

const TOUTES = [
  'jouer', 'arrivee', 'tri', 'tournee', 'pont', 'train', 'vide-grenier', 'copeau', 'rive-est', 'chef-de-halte',
  'nuit', 'qg', 'ponton', 'boulangerie-nuit', 'tempete-barrage', 'enquete',
  'montagne', 'montagne-halte', 'montagne-foret', 'montagne-alpage', 'montagne-observatoire', 'montagne-luge',
  'poste-mystere', 'guet', 'descente', 'descente-souterrain',
  'preparatifs', 'preparatifs-poste', 'preparatifs-place',
  'grottes-jeu', 'echo-farceur', 'bateau', 'heure-du-bain',
  'horloge', 'horloge-gare', 'horloge-riviere',
  'sentier-jeu', 'fete-sommet',
  'vestiaire',
]
const args = process.argv.slice(2)
// --pages jouer,arrivee,… : seulement celles-là (le jeu en ligne, ouvert partie par partie : outils/en-ligne.cjs à la racine).
const PAGES = args.includes('--pages') ? args[args.indexOf('--pages') + 1].split(',') : TOUTES
const ici = path.resolve(__dirname, '..')
const depot = path.resolve(ici, '../..')
const vers = path.resolve(args.includes('--vers') ? args[args.indexOf('--vers') + 1] : path.join(ici, 'apercus/prologue'))
const lancer = (cmd, cwd, env = {}) => execSync(cmd, { cwd, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, ...env } })

// 1. Les pages 3D, ensemble.
fs.rmSync(path.join(ici, 'dist-lien'), { recursive: true, force: true })
lancer('npx vite build', ici, { PAGES: PAGES.join(','), PAGE: '' })

// 2. Le jeu (l'île de Plume, le bateau d'Ondine au ponton), en un seul fichier.
fs.mkdirSync(vers, { recursive: true })
if (!args.includes('--sans-jeu')) {
  const jeu = fs.mkdtempSync('/tmp/jeu-')
  lancer(`npx vite build --outDir ${jeu} --emptyOutDir`, depot, { VITE_PROLOGUE_3D: 'jouer.html' })
  fs.copyFileSync(path.join(jeu, 'index.html'), path.join(vers, 'index.html'))
  // Les mascottes en 3D du jeu (public/trois). Leurs habits sont ceux de l'aventure, déjà là (vestiaire/).
  fs.rmSync(path.join(vers, 'trois'), { recursive: true, force: true })
  fs.cpSync(path.join(jeu, 'trois'), path.join(vers, 'trois'), { recursive: true })
  fs.rmSync(jeu, { recursive: true, force: true })
}

// 3. Dans le dossier du lien : les anciennes pages et les anciens fichiers partagés s'en vont, les voix restent.
for (const f of fs.readdirSync(vers)) if (f.endsWith('.html') && f !== 'index.html') fs.rmSync(path.join(vers, f))
fs.rmSync(path.join(vers, 'assets'), { recursive: true, force: true })
fs.cpSync(path.join(ici, 'dist-lien'), vers, { recursive: true })

const taille = (d) => !fs.existsSync(d) ? 0 : fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? taille(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0)
const Mo = (n) => (n / 1e6).toFixed(1).replace('.', ',')
const partages = fs.readdirSync(path.join(vers, 'assets'))
console.log(`${vers} : ${Mo(taille(vers))} Mo en tout (${PAGES.length} pages, ${partages.length} fichiers partagés : ${Mo(taille(path.join(vers, 'assets')))} Mo ; voix ${Mo(taille(path.join(vers, 'voix')))} Mo)`)
