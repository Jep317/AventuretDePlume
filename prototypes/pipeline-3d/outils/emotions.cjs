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
  const p = await b.newPage({ viewport: { width: 480, height: 320 } })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  await p.goto('file://' + path.resolve(__dirname, '../dist-emotions/emotions.html'))
  await p.waitForFunction(() => window.pret, null, { timeout: 180000 })
  for (const d of demandes) {
    let url
    try { url = await p.evaluate((d) => (d.def ? window.sceneEmotion(d) : window.image(d)), d) } catch (e) { console.log("ECHEC", d.fichier, e.message.split("\n")[0]); continue }
    fs.writeFileSync(path.join(dir, `${d.fichier}.${d.def ? 'jpg' : 'png'}`), Buffer.from(url.split(',')[1], 'base64'))
  }
  console.log(demandes.length, 'images')
  await b.close()
})()
