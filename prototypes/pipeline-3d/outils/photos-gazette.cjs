// Les images du journal de Margot (jeu annexe 5, src/reporter.ts) : prises dans la vraie page du village, sans la mascotte.
//   PAGE=tournee npx vite build && node outils/photos-gazette.cjs [banc quai …]   → src/attente/journal-<id>.webp
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const VUES = {   // le lieu, l'œil, ce qu'il regarde
  banc: ['village.place', -2.35, 1.0, 1.35, -2.75, 0.42, -0.5],
  quai: ['port.bout-du-quai', -4.0, 1.35, 2.3, -5.75, 0.6, -0.4],
  boulangerie: ['village.boulangerie', 3.1, 1.2, 2.7, 0.9, 0.85, 0.35],
  rue: ['village.rue-de-mirabou', 0.75, 1.35, -0.75, 0.2, 0.62, -3.2],
}
;(async () => {
  const ids = process.argv.slice(2)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: 640, height: 480 } })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  await p.goto('file://' + path.resolve(__dirname, '../dist-tournee/tournee.html') + '#annexe=souhaits&sans-annexes&muet&calme&annexes=neuf')
  await p.waitForFunction(() => window.tournee?.etat().pret, null, { timeout: 90000 })
  for (const [id, [lieu, ...vue]] of Object.entries(VUES)) {
    if (ids.length && !ids.includes(id)) continue
    const url = await p.evaluate(async ([lieu, vue]) => {
      window.tournee.reprendre()
      await window.tournee.visiter(lieu)
      await new Promise((r) => setTimeout(r, 600))
      window.tournee.figer()
      window.tournee.sansPlume()
      const c = document.createElement('canvas'), v = document.querySelector('#vue')
      c.width = 640; c.height = 480
      window.tournee.regarder(...vue)
      c.getContext('2d').drawImage(v, 0, 0, 640, 480)
      return c.toDataURL('image/webp', 0.82)
    }, [lieu, vue])
    const f = path.resolve(__dirname, `../src/attente/journal-${id}.webp`)
    fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'))
    console.log(id, Math.round(fs.statSync(f).size / 1024) + ' Ko')
  }
  await b.close()
})()
