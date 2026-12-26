// Captures de la piste à des instants donnés. Usage : node outils/vues.cjs <page.html> <dossier> <vue> t1 t2 ...
const { chromium } = require('playwright')
const path = require('path')
;(async () => {
  const [page_, dir, vue, ...ts] = process.argv.slice(2)
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: Number(process.env.W || 960), height: Number(process.env.H || 540) } })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  p.on('console', (m) => m.type() === 'error' && console.log('console', m.text()))
  await p.goto('file://' + path.resolve(page_) + '#pause&q=' + (process.env.Q || 'moyen'))
  await p.waitForFunction(() => window.banc, null, { timeout: 30000 })
  const refus = await p.evaluate(() => window.banc.refus)
  if (refus) console.log('REFUS', refus)
  for (const t of ts) {
    await p.evaluate(([t, v, cam]) => { window.banc.voir(Number(t), v); if (cam) window.banc.camera(...cam) }, [t, vue, process.env.CAM ? process.env.CAM.split(',').map(Number) : null])
    await p.waitForTimeout(120)
    await p.screenshot({ path: path.join(dir, `v-${t}.png`) })
  }
  await b.close()
})()
