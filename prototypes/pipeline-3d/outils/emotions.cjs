// La planche des émotions (src/emotions.ts) : PAGE=emotions npx vite build, puis
//   [CHROMIUM=/opt/pw-browsers/chromium] node outils/emotions.cjs demandes.json dossier/
// demandes.json : [{ "fichier": "plume-joie", "nom": "plume", "melange": { "content": 1 }, … }] → dossier/<fichier>.png
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const demandes = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
  const dir = path.resolve(process.argv[3])
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: 320, height: 320 } })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  await p.goto('file://' + path.resolve(__dirname, '../dist-emotions/emotions.html'))
  await p.waitForFunction(() => window.pret, null, { timeout: 180000 })
  for (const d of demandes) {
    const url = await p.evaluate((d) => window.image(d), d)
    fs.writeFileSync(path.join(dir, `${d.fichier}.png`), Buffer.from(url.split(',')[1], 'base64'))
  }
  console.log(demandes.length, 'images')
  await b.close()
})()
