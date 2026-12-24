// Le tas de troncs de la berge : à la souris, ce qui s'éclaire est-il le tronc que l'on voit sous la flèche ? (Jérémie,
// 24/12 : « le clic semble décalé sur les troncs »). Balaie l'image autour du tas et compte les désaccords.
// PAGE=pont npx vite build, puis : node outils/viser-troncs.cjs [image.png]
const { chromium } = require('playwright')
const path = require('path')
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  await p.goto(require('./heros.cjs').adresse('pont', path.resolve('dist-pont/pont.html')) + '#liane&corde&muet&vite=8')
  const boite = (f) => p.waitForFunction(f, null, { timeout: 60000 })
  await boite(() => window.pont && window.pont.etat().boutons.includes('a-pied'))
  await p.click('#choix-ecrit button[data-choix="a-pied"]')
  await boite(() => window.pont.etat().lecture)
  await p.click('#j-ai-lu')
  await boite(() => window.pont.etat().pret && window.pont.etat().ouverts.includes('tronc:1'))
  await p.waitForTimeout(3000)
  const r = await p.evaluate(() => {
    const o = window.pont.ou('tronc:2'), bilan = { justes: 0, faux: {}, autour: 0, marge: 0 }, vus = [], autour = []
    for (let x = o.x - 170; x <= o.x + 170; x += 4) for (let y = o.y - 90; y <= o.y + 90; y += 4) {
      const { pris, vu } = window.pont.viser(x, y)
      if (vu) vus.push([x, y]); else if (pris?.startsWith('tronc:')) autour.push([x, y])
      if (vu && pris === vu) bilan.justes++
      else if (vu) bilan.faux[`${vu} vu, ${pris} pris`] = (bilan.faux[`${vu} vu, ${pris} pris`] ?? 0) + 1
      else if (pris?.startsWith('tronc:')) bilan.autour++
    }
    // jusqu'où l'on prend un tronc à côté de tous (points de l'écran)
    bilan.marge = Math.round(Math.max(0, ...autour.map(([x, y]) => Math.min(...vus.map(([a, b]) => Math.hypot(a - x, b - y))))))
    return bilan
  })
  console.log(JSON.stringify(r))
  if (process.argv[2]) await p.screenshot({ path: process.argv[2], timeout: 60000 })
  await b.close()
  if (Object.keys(r.faux).length) process.exitCode = 1
})().catch((e) => { console.error(e); process.exit(1) })
