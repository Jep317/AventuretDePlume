// Images des gestes de la fête (fete-gestes.html), la boucle arrêtée.
// Usage : PAGES=fete-gestes npx vite build ; CHROMIUM=/opt/pw-browsers/chromium [TEL=1] node outils/vues-gestes-fete.cjs <dossier> [scene:vue:secondes[:px,py,pz,tx,ty,tz]] ...
//   TEL=1 : le téléphone couché (915x412).
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { servir } = require('./serveur.cjs')
;(async () => {
  const [dir, ...vues] = process.argv.slice(2)
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: process.env.TEL ? { width: 915, height: 412 } : { width: 1100, height: 620 } })
  let fautes = 0
  p.on('pageerror', (e) => { fautes++; console.log('ERREUR', e.message) })
  p.on('console', (m) => { if (m.type() === 'error') { fautes++; console.log('console', m.text()) } })
  const s = servir(process.env.DOSSIER ?? 'dist-lien')
  await p.goto(`${s.base}fete-gestes.html#heros=plume`)
  await p.waitForFunction(() => window.banc, null, { timeout: 90000 })
  let n = 0
  for (const v of vues.length ? vues : ['danser:tous:3', 'chanter:tous:3.5', 'applaudir:tous:1.2', 'verre:tous:3.2', 'mamie:mamie:1.6', 'pepin:pepin:2']) {
    const [scene, vue, t, c] = v.split(':')
    await p.evaluate(([a, h, t, c]) => window.banc.photo(a, h, t, c), [scene, vue, Number(t), c ? c.split(',').map(Number) : undefined])
    await p.screenshot({ path: path.join(dir, `${process.env.TEL ? 'tel-' : ''}${n++}-${scene}-${vue}-${t}.png`) })
  }
  await b.close()
  s.fermer()
  process.exit(fautes ? 1 : 0)
})()
