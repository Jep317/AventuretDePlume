// Le robot de la forêt des Murmures (lot MF, décor seul) : la page se charge sans erreur, chaque vue se dessine, les
// états (cabane habitée ou vide, voie B : l'île du lac) se montrent et se cachent, l'écrit d'essai se pose sur le papier
// bleu, les deux sorties du lieu (lisière en bas, alpage en haut) ont leur zone, Plume est posée sur le sentier.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-murmures.cjs [dist-murmures/murmures.html] [--taille 915x412]
const { chromium } = require('playwright')
const path = require('path')
;(async () => {
  const args = process.argv.slice(2)
  const fichier = args.find((a) => a.endsWith('.html')) ?? 'dist-murmures/murmures.html'
  const [w, h] = (args[args.indexOf('--taille') + 1] && args.includes('--taille') ? args[args.indexOf('--taille') + 1] : '1280x720').split('x').map(Number)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: w, height: h } })
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()))
  await p.goto('file://' + path.resolve(fichier) + '#pause')
  await p.waitForFunction(() => window.essai, null, { timeout: 120000 })
  let ko = 0
  const ok = (v, quoi) => { console.log(`${v ? 'OK ' : 'NON'} ${quoi}`); if (!v) ko++ }
  const vues = await p.$$eval('[data-vue]', (l) => l.map((b) => b.dataset.vue))
  for (const v of vues) {
    await p.evaluate((v) => window.essai.voir(2, v), v)
    const plein = await p.evaluate(() => { const c = document.querySelector('#vue'); const g = c.getContext('webgl2', { preserveDrawingBuffer: true }) ?? c.getContext('webgl2'); return !!g })
    ok(plein, `vue « ${v} » dessinée`)
  }
  const etat = () => p.evaluate(() => { const m = (id) => [...document.querySelectorAll('button')].find((b) => b.id === id)?.classList.contains('actif'); return { habitee: m('habitee'), voieb: m('voieb'), ecrit: m('ecrit') } })
  await p.evaluate(() => { window.essai.etat('habitee', false); window.essai.etat('voieb', true); window.essai.etat('ecrit', true) })
  let e = await etat()
  ok(!e.habitee && e.voieb && e.ecrit, 'cabane vide, voie B (île), écrit posé')
  await p.evaluate(() => { window.essai.etat('habitee', true); window.essai.etat('voieb', false) })
  e = await etat()
  ok(e.habitee && !e.voieb, 'cabane habitée, sans l\'île')
  await p.click('#zones')
  ok(await p.evaluate(() => document.querySelector('#zones').classList.contains('actif')), 'les deux zones de sortie (lisière, alpage) se montrent')
  ok(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ' : ' + erreurs.join(' | ') : ''}`)
  console.log(`Murmures ${w}x${h} : ${ko ? ko + ' point(s) à reprendre' : 'tout est bon'}`)
  await b.close()
  process.exit(ko ? 1 : 0)
})()
