// Captures de la piste Godot (export web) à des instants donnés, avec les mêmes vues que les autres pistes.
// Usage : node godot/outils/vues.cjs <dossier de l'export web> <dossier de sortie> <suivie|large> t1 t2 ...
const { chromium } = require('playwright')
const http = require('http')
const fs = require('fs')
const path = require('path')
;(async () => {
  const [dir, out, vue, ...ts] = process.argv.slice(2)
  fs.mkdirSync(out, { recursive: true })
  const types = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm', pck: 'application/octet-stream', png: 'image/png' }
  const srv = http.createServer((q, r) => {
    const f = path.join(dir, decodeURIComponent(q.url.split('?')[0].split('#')[0]).replace(/^\/$/, '/index.html'))
    if (!fs.existsSync(f)) return r.writeHead(404).end()
    r.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'application/octet-stream' })
    fs.createReadStream(f).pipe(r)
  }).listen(0)
  const port = srv.address().port
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: Number(process.env.W || 960), height: Number(process.env.H || 540) } })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  p.on('console', (m) => (m.type() === 'error' || process.env.JOURNAL) && console.log('console', m.text()))
  const t0 = Date.now()
  await p.goto(`http://127.0.0.1:${port}/index.html#outil&pause`)
  for (const t of ts) {
    const cle = `${t},${vue}`
    await p.evaluate((c) => { window.__voir = c }, cle)
    await p.waitForFunction((c) => window.__vu === c, cle, { timeout: 120000 })
    if (t === ts[0]) console.log(`première image après ${((Date.now() - t0) / 1000).toFixed(1)} s`)
    await p.waitForTimeout(400)
    await p.screenshot({ path: path.join(out, `v-${t}.png`) })
  }
  await b.close()
  srv.close()
})()
