// Les vieilles photos de l'album du Capitaine (src/photos-studio.ts) : PAGE=photos-capitaine npx vite build, puis
//   node outils/photos-capitaine.cjs [victor olga …]   → src/attente/photo-<id>.webp
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const ids = process.argv.slice(2)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: 640, height: 590 } })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  await p.goto('file://' + path.resolve(__dirname, '../dist-photos-capitaine/photos-capitaine.html'))
  await p.waitForFunction(() => window.photo, null, { timeout: 120000 })
  for (const id of ids.length ? ids : ['victor', 'olga', 'fanal', 'berenice', 'capitaine', 'fete']) {
    const url = await p.evaluate((x) => window.photo(x), id)
    const f = path.resolve(__dirname, `../src/attente/photo-${id}.webp`)
    fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'))
    console.log(id, Math.round(fs.statSync(f).size / 1024) + ' Ko')
  }
  await b.close()
})()
