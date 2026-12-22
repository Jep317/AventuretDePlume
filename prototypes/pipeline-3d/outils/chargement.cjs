// Le banc du chargement : combien pèse chaque tableau du lien ★ sur le fil (comme un hébergeur le sert : textes en
// gzip) et combien de temps il met à être prêt (le gros bouton de jouer.html s'allume), en suivant l'ordre du jeu
// dans le même navigateur (ce qui a déjà été lu n'est pas relu : le partage entre pages se voit), ou à froid.
// Sous SwiftShader et sans vraie carte graphique, seules les comparaisons comptent (comme outils/fluidite.cjs).
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/chargement.cjs [dossier, défaut apercus/prologue]
//   [--tableaux arrivee,tri,…] [--froid] [--cpu 4] [--debit 20] [--pixel7] [--json fichier]
//   --froid : chaque tableau dans un navigateur neuf (rien de gardé) ; --cpu 4 : processeur 4 fois plus lent
//   (téléphone) ; --debit 20 : 20 mégabits par seconde.
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const { servir, surveiller } = require('./serveur.cjs')

const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const racine = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : path.join(__dirname, '../apercus/prologue'))
const tableaux = val('--tableaux', 'arrivee,tri,tournee,pont,rive-est,nuit,montagne,grottes-jeu,bateau').split(',')
const cpu = Number(val('--cpu', '1'))
const froid = args.includes('--froid')
const Mo = (n) => (n / 1e6).toFixed(1).replace('.', ',')

;(async () => {
  const s = servir(racine, { debit: Number(val('--debit', '0')) })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const contexte = () => b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: 1280, height: 720 } })
  let ctx = await contexte()
  const lignes = []
  const fautes = []
  for (const t of tableaux) {
    if (froid) { await ctx.close(); ctx = await contexte() }
    const p = await ctx.newPage()
    p.on('pageerror', (e) => fautes.push(`${t} : ${e}`))
    surveiller(p, fautes)
    if (cpu > 1) await (await ctx.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: cpu })
    const avant = { ...s.compte }
    const t0 = Date.now()
    await p.goto(`${s.base}jouer.html#muet&tableau=${t}`, { timeout: 600000 })
    await p.waitForFunction(() => window.prologue && window.prologue.etat().pret, null, { timeout: 900000 })
    const duree = (Date.now() - t0) / 1000
    const l = { tableau: t, fil: s.compte.fil - avant.fil, octets: s.compte.octets - avant.octets, requetes: s.compte.requetes - avant.requetes, secondes: duree }
    lignes.push(l)
    console.log(`${t.padEnd(12)} ${Mo(l.fil).padStart(6)} Mo sur le fil (${Mo(l.octets)} Mo de fichiers, ${l.requetes} requêtes)  prêt en ${duree.toFixed(1)} s`)
    await p.close()
  }
  const somme = (k) => lignes.reduce((a, l) => a + l[k], 0)
  console.log(`${'TOTAL'.padEnd(12)} ${Mo(somme('fil')).padStart(6)} Mo sur le fil (${Mo(somme('octets'))} Mo de fichiers)  ${somme('secondes').toFixed(1)} s`)
  if (val('--json')) fs.writeFileSync(val('--json'), JSON.stringify({ racine, froid, cpu, lignes }, null, 1))
  await b.close(); s.fermer()
  if (fautes.length) { console.error(fautes.join('\n')); process.exit(1) }
})()
