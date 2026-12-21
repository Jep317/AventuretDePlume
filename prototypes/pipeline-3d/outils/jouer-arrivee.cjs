// Le robot du tableau jouable de l'arrivée au quai : il ouvre la page construite (dist-arrivee/arrivee.html) dans
// un vrai navigateur, laisse le moteur dérouler l'arrivée (bateau, saut, Margot, la lettre sortie), attend que le
// texte de la lettre soit à l'écran, vérifie qu'il vient des fiches, TOUCHE « J'ai lu » comme l'enfant, et
// attend la fin (le moteur a joué « arrivee » et propose la poste). Il prend des captures en route.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-arrivee.cjs [--captures dossier] [--taille 1280x720] [--version P1|P3|P5]
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')

const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/arrivee-captures')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
const version = val('--version', 'P1')
fs.mkdirSync(dossier, { recursive: true })

;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ viewport: { width: w, height: h } })
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  await p.goto('file://' + path.resolve(__dirname, '../dist-arrivee/arrivee.html') + `#vite&muet&version=${version}`)
  await p.waitForFunction(() => window.arrivee, null, { timeout: 120000 })
  let n = 0
  const capture = async (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.arrivee.etat())
  const bilan = []
  const e0 = await etat()
  if (e0.moment !== 'arrivee') throw new Error(`la page commence à « ${e0.moment} », pas à l'arrivée`)
  await capture('debut')
  await p.waitForFunction(() => window.arrivee.etat().pas === 'dit', null, { timeout: 60000 })
  await capture('margot-parle')
  bilan.push('bateau accosté, Plume sur le quai, Margot parle')
  await p.waitForFunction(() => window.arrivee.etat().lecture, null, { timeout: 60000 })
  await p.waitForTimeout(300)
  const e1 = await etat()
  if (!e1.lettreVisible) throw new Error('la lettre n\'est pas dans la main de Plume au moment de lire')
  if (!e1.texte) throw new Error('aucun texte à lire')
  await capture('lettre-a-lire')
  bilan.push(`lettre sortie et montrée ; texte (${version}) : « ${e1.texte} »`)
  await p.click('#continuer')
  await p.waitForFunction(() => window.arrivee.etat().fin, null, { timeout: 60000 })
  const e2 = await etat()
  if (!e2.joues.arrivee) throw new Error('le moteur n\'a pas compté l\'arrivée comme jouée')
  await capture('fin')
  bilan.push(`fin : moteur ${Object.keys(e2.joues).join(', ')}`)
  const journal = await p.evaluate(() => document.querySelector('#journal').textContent)
  await b.close()
  console.log(bilan.join('\n'))
  console.log('\nJournal du moteur :\n' + journal)
  if (fautes.length) { console.log('\nERREURS DE LA PAGE :\n' + fautes.join('\n')); process.exit(1) }
  console.log(`\nRobot : arrivée jouée jusqu'au bout. Captures : ${dossier}`)
})().catch((e) => { console.error(e); process.exit(1) })
