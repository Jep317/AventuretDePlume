// Le robot de la halte de la rive est (lot RE, décor seul) : la page se charge sans erreur, les écrits d'essai sont
// posés sur toutes les étiquettes prévues, l'aiguille du baromètre suit les quatre états, et le geste « regarder au
// loin » se joue en entier (le voile s'ouvre, la caméra se resserre sur la Grande Lanterne puis l'alpage et
// l'observatoire, puis tout revient : même vue, même angle, voile fermé).
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-halte.cjs [dist-halte/halte.html] [--taille 915x412] [--images dossier]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2)
  const fichier = args.find((a) => a.endsWith('.html')) ?? 'dist-halte/halte.html'
  const i = args.indexOf('--taille'), [w, h] = (i >= 0 ? args[i + 1] : '1280x720').split('x').map(Number)
  const j = args.indexOf('--images'), images = j >= 0 ? args[j + 1] : null
  if (images) fs.mkdirSync(images, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: w, height: h } })
  await require('./sonde.cjs')(p, 'halte')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()))
  await p.goto('file://' + path.resolve(fichier))
  await p.waitForFunction(() => window.essai, null, { timeout: 90000 })
  const ok = []
  const verifier = (c, quoi) => { ok.push([c, quoi]); console.log(c ? 'OK ' : 'RATÉ', quoi) }
  verifier((await p.evaluate(() => window.essai.ecrits())) === 14, 'écrits d\'essai : 8 faces des bras, 4 mots du baromètre, le mot du professeur, le panneau du butoir')
  for (const e of ['tempete', 'pluie', 'variable', 'beau']) {
    await p.click(`[data-etat="${e}"]`)
    verifier(await p.evaluate((e) => document.querySelector(`[data-etat="${e}"]`).classList.contains('actif'), e), `baromètre sur ${e}`)
  }
  await p.waitForTimeout(1500)
  const avant = await p.evaluate(() => [window.essai.vue(), window.essai.fov()])
  const fin = p.evaluate(() => window.essai.regarder())
  let ouvert = false, plusEtroit = 99
  for (let k = 0; k < 60; k++) {
    await p.waitForTimeout(500)
    const [v, f] = await p.evaluate(() => [window.essai.voile(), window.essai.fov()])
    ouvert ||= v
    plusEtroit = Math.min(plusEtroit, f)
    if (images && k % 6 === 5) await p.screenshot({ path: path.join(images, `regard-${w}x${h}-${String(k).padStart(2, '0')}.jpg`), quality: 80 })
    if (await Promise.race([fin, new Promise((r) => setTimeout(() => r(false), 1))])) break
  }
  await fin
  const apres = await p.evaluate(() => [window.essai.vue(), window.essai.fov(), window.essai.voile()])
  verifier(ouvert, 'le voile de la longue-vue s\'est ouvert')
  verifier(plusEtroit < 8, `l'image s'est resserrée (angle le plus étroit : ${plusEtroit.toFixed(1)}°)`)
  verifier(!apres[2], 'le voile s\'est refermé')
  verifier(Math.abs(apres[1] - avant[1]) < 0.01 && apres[0].every((x, k) => Math.abs(x - avant[0][k]) < 0.02), 'la caméra est revenue à sa vue d\'avant')
  verifier(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ' : ' + erreurs.join(' | ') : ''}`)
  await b.close()
  const n = ok.filter(([c]) => !c).length
  console.log(n ? `${n} vérification(s) ratée(s)` : `Halte ${w}x${h} : tout est bon`)
  process.exit(n ? 1 : 0)
})()
