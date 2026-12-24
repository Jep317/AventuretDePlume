// Ce que tous les robots recopiaient : lire les options, ouvrir le navigateur, s'arrêter quand une chose n'est pas vraie.
// Un robot garde pour lui ce qu'il joue. Les robots des jeux annexes ont en plus robot-annexe.cjs.
//   const { args, val, verif, lancerNavigateur } = require('./robot.cjs')
const args = process.argv.slice(2)
/** La valeur qui suit une option (`val('--taille', '915x412')`), ou celle par défaut. */
const val = (nom, defaut) => (args.includes(nom) ? args[args.indexOf(nom) + 1] : defaut)
const verif = (vrai, sinon) => { if (!vrai) throw new Error(sinon) }

/** Le navigateur des robots : la 3D dessinée par le processeur (pas de carte graphique ici). `son` : la voix et la musique partent
 *  sans attendre un toucher ; `plus` : d'autres réglages du navigateur. CHROMIUM : le navigateur déjà installé. */
function lancerNavigateur({ son = false, plus = [] } = {}) {
  // Demandé à chaque fois : jouer-histoire.cjs prête sa propre page à la place d'un navigateur neuf.
  return require('playwright').chromium.launch({
    ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(son ? ['--autoplay-policy=no-user-gesture-required'] : []), ...plus],
  })
}
module.exports = { args, val, verif, lancerNavigateur }
