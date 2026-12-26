// Rejoue la scène d'une piste en volume à 60 images par seconde et écrit son relevé.
// Usage : node outils/releve.cjs <page.html> <dossier de sortie> [scene.json]
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
;(async () => {
  const [page_, dir, sceneFile] = process.argv.slice(2)
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: 480, height: 270 } })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  if (sceneFile) await p.addInitScript((s) => { window.SCENE = s }, JSON.parse(fs.readFileSync(sceneFile, 'utf8')))
  await p.goto('file://' + path.resolve(page_) + '#pause&q=leger')
  await p.waitForFunction(() => window.banc, null, { timeout: 30000 })
  const tete = await p.evaluate(() => ({ piste: window.banc.piste, duree: window.banc.duree, refus: window.banc.refus, evenements: window.banc.evenements, volumes: window.banc.entete() }))
  if (tete.refus) {
    fs.writeFileSync(path.join(dir, 'releve.json'), JSON.stringify({ ...tete, images: [] }))
    console.log('REFUS', tete.refus)
    await b.close()
    process.exit(2)
  }
  const FPS = 60
  const n = Math.floor(tete.duree * FPS) + 1
  const largeur = tete.volumes.length * 10
  const bin = new Float32Array(n * largeur)
  const images = []
  const LOT = 40
  for (let i0 = 0; i0 < n; i0 += LOT) {
    const lot = await p.evaluate(([i0, i1, fps]) => {
      const out = []
      for (let i = i0; i < i1; i++) out.push(window.banc.releve(i / fps, i === 0 ? 0 : 1 / fps))
      return out
    }, [i0, Math.min(n, i0 + LOT), FPS])
    lot.forEach((im, k) => {
      bin.set(im.v, (i0 + k) * largeur)
      images.push({ prises: im.prises, pieds: im.pieds, bras: im.bras, assis: im.assis })
    })
  }
  fs.writeFileSync(path.join(dir, 'releve.bin'), Buffer.from(bin.buffer))
  fs.writeFileSync(path.join(dir, 'releve.json'), JSON.stringify({ ...tete, fps: FPS, n, largeur: 10, images }))
  console.log(`${n} images, ${tete.volumes.length} volumes, ${(bin.byteLength / 1e6).toFixed(1)} Mo`)
  await b.close()
})()
