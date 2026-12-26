// Les portraits des personnages (src/portraits.ts) : PAGE=portraits npx vite build, puis
//   [CHROMIUM=/opt/pw-browsers/chromium] node outils/portraits.cjs ondine perle …   → modele/portraits/<nom>.png
const { lancerNavigateur } = require('./robot.cjs')
const path = require('path')
const { servir } = require('./serveur.cjs')
const fs = require('fs')
;(async () => {
  const noms = process.argv.slice(2)
  const dir = path.resolve(__dirname, '../modele/portraits')
  fs.mkdirSync(dir, { recursive: true })
  const b = await lancerNavigateur()
  const p = await b.newPage({ viewport: { width: 256, height: 256 } })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  const s = servir(path.resolve(__dirname, '../dist-portraits'))  // les mascottes se lisent à côté de la page
  await p.goto(s.base + 'portraits.html')
  await p.waitForFunction(() => window.pret, null, { timeout: 120000 })
  for (const n of noms) {
    const url = await p.evaluate((n) => window.portrait(n), n)
    fs.writeFileSync(path.join(dir, `${n}.png`), Buffer.from(url.split(',')[1], 'base64'))
    console.log('portrait', n)
  }
  await b.close()
  s.fermer()
})()
