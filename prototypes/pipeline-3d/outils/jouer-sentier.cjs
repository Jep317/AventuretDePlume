// Le robot du sentier du sommet (lot FD2, décor seul) : la page se charge sans erreur, chaque vue se dessine sous le
// plafond de triangles, le brouillard se lève et retombe, les trois mots de chaque panneau tiennent dans l'image et se
// lisent, la cloche se balance. Usage : node outils/jouer-sentier.cjs [--taille 915x412] [--images dossier] [--vues a,b:0]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d)
  const [w, h] = arg('--taille', '1280x720').split('x').map(Number), images = arg('--images')
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: w, height: h } })
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => m.type() === 'error' && !/vestiaire|ERR_FAILED/.test(m.text()) && erreurs.push(m.text()))
  await p.goto('file://' + path.resolve('dist-sentier/sentier.html') + '#pause')
  await p.waitForFunction(() => window.essai, null, { timeout: 120000 })
  await p.addStyleTag({ content: '#barre,#haut{display:none!important}' })
  let ko = 0
  const ok = (v, quoi) => { console.log(`${v ? 'OK ' : 'NON'} ${quoi}`); if (!v) ko++ }
  const toutes = await p.$$eval('[data-vue]', (l) => l.map((x) => x.dataset.vue + (x.dataset.vue === 'haut' ? ':0' : ':1')))
  if (images) fs.mkdirSync(images, { recursive: true })
  for (const v of arg('--vues', toutes.join(',')).split(',')) {
    await p.evaluate((v) => { window.essai.option('chevrette', v.startsWith('pont')); window.essai.voir(2, v) }, v)
    const d = await p.evaluate(() => window.essai.dessin())
    ok(d.triangles > 1000 && d.triangles < 300000, `vue « ${v} » : ${Math.round(d.triangles / 1000)} 000 triangles, ${d.appels} dessins`)
    if (images) await p.waitForTimeout(250)
    if (images) await p.screenshot({ path: path.join(images, v.replace(':', '-') + '.jpg'), type: 'jpeg', quality: 85 })
  }
  for (const c of ['rocher', 'pont', 'cloche']) for (const m of ['gauche', 'milieu', 'droite']) {
    const e = await p.evaluate(([c, m]) => { window.essai.voir(2, c + ':1'); return window.essai.planche(c, m) }, [c, m])
    ok(e.dedans && e.haut >= 20, `panneau ${c}, planche ${m} : ${Math.round(e.large)} x ${Math.round(e.haut)} points`)
  }
  const k = await p.evaluate(() => { window.essai.voir(2, 'cloche:0'); const a = window.essai.brume(); window.essai.voir(2, 'cloche:1'); window.essai.sonner(); let m = 0; for (let i = 1; i < 30; i++) { window.essai.voir(2 + i * 0.05, 'cloche'); m = Math.max(m, Math.abs(window.essai.cloche())) } return [a, window.essai.brume(), m] })
  ok(k[0] === 0 && k[1] === 1, 'le brouillard se lève et retombe')
  ok(k[2] > 0.1, 'la cloche se balance')
  ok(!erreurs.length, `aucune erreur dans la page${erreurs.length ? ' : ' + erreurs.join(' | ') : ''}`)
  console.log(`Sentier ${w}x${h} : ${ko ? ko + ' point(s) à reprendre' : 'tout est bon'}`)
  await b.close()
  process.exit(ko ? 1 : 0)
})()
