// Construit le jeu EN LIGNE (dist/, publié par .github/workflows/pages.yml) : le jeu, et à côté de lui l'aventure en 3D
// jusqu'à la partie ouverte. Les pages des parties suivantes n'y sont pas.
// Usage : node outils/en-ligne.cjs   (après `npm ci` ici et dans prototypes/pipeline-3d)
//
// OUVRIR UNE PARTIE : ajouter ses pages à PARTIES, puis PARTIE + 1. La partie de l'enfant l'attend (src/parties.ts de la chaîne 3D).
const { execSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

/** Les pages que chaque partie ajoute. */
const PARTIES = [
  ['jouer', 'arrivee', 'tri', 'tournee'],   // 1 : du bateau d'Ondine à la récompense de la première journée
  // 2 : le pont, et toutes les façons de passer la rivière, jusqu'à la récompense sur l'autre rive (src/parties.ts)
  ['pont', 'train', 'vide-grenier', 'copeau', 'grottes-jeu', 'echo-farceur', 'bateau', 'heure-du-bain', 'rive-est'],
  // 3 : la halte de la rive est, puis la nuit de tempête, jusqu'à sa récompense
  ['chef-de-halte', 'nuit', 'qg', 'ponton', 'boulangerie-nuit', 'tempete-barrage'],
]
/** La dernière partie ouverte. `PARTIE=4 npm run build:en-ligne` : essayer la suivante ici, sans l'ouvrir en ligne. */
const PARTIE = Number(process.env.PARTIE) || 3
/** La carte, la maison et les mascottes du jeu en 3D : en ligne à la demande de Jérémie (26/12). `false` revient aux dessins. */
const JEU_3D = true

const depot = path.resolve(__dirname, '..'), chaine = path.join(depot, 'prototypes/pipeline-3d'), dist = path.join(depot, 'dist')
const env = { ...process.env, VITE_PARTIE_OUVERTE: String(PARTIE), VITE_JEU_3D: JEU_3D ? 'oui' : 'non', VITE_PROLOGUE_3D: 'jouer.html' }
const lancer = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit', env })

lancer('npx vite build', depot)
if (!JEU_3D) fs.rmSync(path.join(dist, 'trois'), { recursive: true, force: true })
lancer(`node outils/lien.cjs --sans-jeu --vers "${dist}" --pages ${PARTIES.slice(0, PARTIE).flat().join(',')}`, chaine)
for (const d of ['voix', 'sons', 'mascottes']) fs.cpSync(path.join(chaine, 'apercus/prologue', d), path.join(dist, d), { recursive: true })
