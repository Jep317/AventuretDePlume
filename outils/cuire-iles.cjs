// Dessine d'avance les îles de la carte telles qu'un téléphone les montre, et les range avec le jeu
// (public/trois/carte/*.webp, liste dans src/map/cuites.ts) : un téléphone d'entrée de gamme mettait plus de dix
// secondes à les peindre. À RELANCER quand la carte change (trois/ile.ts, nature.ts, maison/dehors.ts, map/layout.ts,
// une dictée ou une lecture ajoutée au jeu) : sans cela le téléphone repeint l'île lui-même, lentement.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/cuire-iles.cjs [--controle]   (--controle : dit seulement si les îles livrées sont à jour)
const { chromium } = require('playwright')
const { execSync } = require('node:child_process')
const fs = require('node:fs'), path = require('node:path'), http = require('node:http')

const depot = path.resolve(__dirname, '..'), vers = path.join(depot, 'public/trois/carte'), liste = path.join(depot, 'src/map/cuites.ts')
const controle = process.argv.includes('--controle')
;(async () => {
  const jeu = fs.mkdtempSync('/tmp/cuire-')
  execSync(`npx vite build --outDir ${jeu} --emptyOutDir`, { cwd: depot, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, VITE_PROLOGUE_3D: 'jouer.html' } })
  const TYPES = { '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' }
  const serveur = http.createServer((q, r) => {
    const f = path.join(jeu, path.normalize(decodeURIComponent(q.url.split('?')[0])))
    if (!f.startsWith(jeu) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.writeHead(404).end()
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream' })
    fs.createReadStream(f).pipe(r)
  })
  await new Promise((r) => serveur.listen(0, '127.0.0.1', r))
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] })
  try {
    const p = await (await b.newContext({ viewport: { width: 873, height: 393 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true })).newPage()
    await p.addInitScript(() => { window.__cuire = {}; Element.prototype.requestFullscreen = async () => {} })
    await p.goto(`http://127.0.0.1:${serveur.address().port}/index.html`)
    await p.locator('.play-btn').click()
    await p.waitForFunction(() => { const n = document.querySelectorAll('.map-ground').length; return n > 0 && Object.keys(window.__cuire).length >= n }, null, { timeout: 120000 })
    const iles = await p.evaluate(async () => Promise.all(Object.entries(window.__cuire).map(async ([nom, blob]) => [nom, await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(blob) })])))
    iles.sort(([x], [y]) => (x < y ? -1 : 1))
    const texte = `/** Fabriqué par outils/cuire-iles.cjs : les îles livrées toutes dessinées (public/trois/carte). Ne pas modifier à la main. */\nexport const CUITES: string[] = [${iles.map(([n]) => `'${n}'`).join(', ')}]\n`
    if (controle) {
      const ok = fs.readFileSync(liste, 'utf8') === texte && iles.every(([n]) => fs.existsSync(path.join(vers, `${n}.webp`)))
      console.log(ok ? 'îles livrées à jour (places et maison ; un changement de dessin seul ne se voit pas ici)' : 'îles livrées PÉRIMÉES : relancer node outils/cuire-iles.cjs')
      process.exitCode = ok ? 0 : 1
    } else {
      fs.mkdirSync(vers, { recursive: true })
      for (const f of fs.readdirSync(vers)) if (f.endsWith('.webp')) fs.rmSync(path.join(vers, f))
      for (const [n, d] of iles) fs.writeFileSync(path.join(vers, `${n}.webp`), Buffer.from(d, 'base64'))
      fs.writeFileSync(liste, texte)
      console.log(iles.map(([n, d]) => `${n} : ${Math.round((d.length * 3) / 4000)} ko`).join('\n'))
    }
  } finally {
    await b.close()
    serveur.close()
    fs.rmSync(jeu, { recursive: true, force: true })
  }
})().catch((e) => { console.error(e); process.exit(1) })
