// Une planche de visages (src/comparer-visages.ts, photo) : une ligne par modèle, une colonne par émotion.
//   npx vite --port 5199 &   puis   [CHROMIUM=…] node outils/planche-visages.cjs sortie.jpg milavrai,mila [--biais 0.6] [--haut 0] [--serre 1] [--cote 320] [--emotions a,b]
const { chromium } = require('playwright')
const sharp = require('sharp')
const E = { calme: [{ neutre: 1 }, 0], joie: [{ content: 1 }, 0], ravi: [{ ravi: 1 }, 0], triste: [{ triste: 1 }, 0], surpris: [{ surpris: 1 }, 0], fache: [{ fache: 1 }, 0], peur: [{ peur: 1 }, 0], endormi: [{ endormi: 1 }, 0], parle: [{ neutre: 1 }, 1] }
const opt = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1] }
;(async () => {
  const noms = process.argv[3].split(','), cote = +opt('cote', 260), ems = opt('emotions', Object.keys(E).join(',')).split(',')
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: 400, height: 400 } })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  await p.goto((opt('page', 'http://localhost:5199/comparer-visages.html')) + '#photo')
  await p.waitForFunction(() => window.photo, null, { timeout: 60000 })
  const im = []
  for (const [y, nom] of noms.entries()) for (const [x, e] of ems.entries()) {
    const [m, bouche] = E[e]
    const url = await p.evaluate((d) => window.photo(d), { nom, m, bouche, cote, biais: +opt('biais', 0), haut: +opt('haut', 0.05), serre: +opt('serre', 1) })
    im.push({ input: Buffer.from(url.split(',')[1], 'base64'), left: x * cote, top: y * cote })
  }
  await sharp({ create: { width: ems.length * cote, height: noms.length * cote, channels: 3, background: '#fff' } }).composite(im).jpeg({ quality: 88 }).toFile(process.argv[2])
  await b.close()
})()
