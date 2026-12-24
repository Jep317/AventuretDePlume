// Images et mesures des objets de la fête (fete.html), la boucle arrêtée.
// Usage : CHROMIUM=/opt/pw-browsers/chromium [TEL=1] node outils/vues-fete.cjs dist-fete/fete.html <dossier> [vue:heure[:px,py,pz,tx,ty,tz[:metres]]] ...
//   TEL=1 : le téléphone couché (915x412). Dit aussi les objets qui flottent ou s'enfoncent, et les triangles.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const [page_, dir, ...vues] = process.argv.slice(2)
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: process.env.TEL ? { width: 915, height: 412 } : { width: 1100, height: 680 } })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  p.on('console', (m) => m.type() === 'error' && console.log('console', m.text()))
  await p.goto('file://' + path.resolve(page_))
  await p.waitForFunction(() => window.essai, null, { timeout: 90000 })
  let n = 0
  for (const v of vues.length ? vues : ['charrette:jour', 'chaise:jour', 'table:jour', 'lumieres:soir', 'cartes:jour']) {
    const [vue, heure, cam, metres] = v.split(':')
    await p.evaluate(([a, h, c, m]) => window.essai.photo(a, h, 2, c, m), [vue, heure, cam ? cam.split(',').map(Number) : undefined, Number(metres || 0)])
    await p.screenshot({ path: path.join(dir, `${process.env.TEL ? 'tel-' : ''}${n++}-${vue}-${heure}.png`) })
  }
  if (!process.env.TEL) {
    const poses = await p.evaluate(() => window.essai.poses())
    console.log('poses (m au-dessus du support) :', poses.filter(([, e]) => e === null || Math.abs(e) > 0.004).map((x) => x.join(' ')).join(' ; ') || 'tout est posé')
    console.log('triangles :', JSON.stringify(await p.evaluate(() => window.essai.triangles())))
  }
  await b.close()
})()
