// Le robot de l'observatoire (lot MO, décor seul, et geste commun « attendre », lot MG) : la page se charge sans erreur,
// le mot d'essai est posé sur la porte, les trois états des miroirs se montrent, Anatole au lit ou non ; « attendre le
// soir » se joue en entier (Plume va au banc, s'assoit, le ciel tourne au soir, le volet du dôme s'ouvre, elle se
// relève) ; « regarder au loin » à la grande lunette (le voile s'ouvre, l'image se resserre sur la Grande Lanterne, tout
// revient) ; le réveil montre l'heure qu'on lui met.
// Usage : node outils/jouer-observatoire.cjs [dist-observatoire/observatoire.html] [--taille 915x412] [--images dossier]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2)
  const fichier = args.find((a) => a.endsWith('.html')) ?? 'dist-observatoire/observatoire.html'
  const i = args.indexOf('--taille'), [w, h] = (i >= 0 ? args[i + 1] : '1280x720').split('x').map(Number)
  const j = args.indexOf('--images'), images = j >= 0 ? args[j + 1] : null
  if (images) fs.mkdirSync(images, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: w, height: h } })
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()))
  await p.goto('file://' + path.resolve(fichier))
  await p.waitForFunction(() => window.essai, null, { timeout: 90000 })
  const ok = []
  const verifier = (c, quoi) => { ok.push([c, quoi]); console.log(c ? 'OK ' : 'RATÉ', quoi) }
  const etat = () => p.evaluate(() => window.essai.etat())
  const photo = async (nom) => { if (images) await p.screenshot({ path: path.join(images, `${nom}-${w}x${h}.jpg`), quality: 80 }) }
  verifier((await etat()).ecrits === 1, 'le mot d\'essai est posé sur la porte')
  for (const e of ['couverts', 'feles', 'intacts']) {
    await p.click(`[data-miroirs="${e}"]`)
    verifier(await p.evaluate((e) => document.querySelector(`[data-miroirs="${e}"]`).classList.contains('actif'), e), `miroirs ${e}`)
  }
  verifier((await etat()).anatole, 'Anatole dort dans son lit')
  verifier(await p.evaluate(() => window.essai.reveil(7 * 60)) === '07:00', 'le réveil montre 7 heures quand on l\'y met')
  // Attendre le soir, au banc.
  verifier((await etat()).soir === 0 && Math.abs((await etat()).volet) < 0.01, 'le jour : ciel clair, volet du dôme fermé')
  const fin = p.evaluate(() => window.essai.attendre())
  let assise = false, milieu = false
  for (let k = 0; k < 40; k++) {
    await p.waitForTimeout(300)
    const e = await etat()
    assise ||= e.assise
    if (e.soir > 0.3 && e.soir < 0.8 && !milieu) { milieu = true; await photo('attendre') }
    if (await Promise.race([fin, new Promise((r) => setTimeout(() => r(false), 1))])) break
  }
  await fin
  const e = await etat()
  verifier(assise, 'Plume s\'est assise sur le banc')
  verifier(e.soir === 1, 'le ciel est passé au soir')
  verifier(e.volet < -1.2, 'le volet du dôme s\'est ouvert')
  verifier(!e.assise, 'Plume s\'est relevée')
  await photo('soir')
  // Regarder à la lunette.
  await p.click('[data-vue="terrasse"]')
  await p.waitForTimeout(1500)
  const avant = await p.evaluate(() => [window.essai.vue(), window.essai.etat().fov])
  const fin2 = p.evaluate(() => window.essai.regarder())
  let ouvert = false, plusEtroit = 99
  for (let k = 0; k < 50; k++) {
    await p.waitForTimeout(400)
    const s = await etat()
    ouvert ||= s.voile
    plusEtroit = Math.min(plusEtroit, s.fov)
    if (s.voile && k === 8) await photo('lunette')
    if (await Promise.race([fin2, new Promise((r) => setTimeout(() => r(false), 1))])) break
  }
  await fin2
  const apres = await p.evaluate(() => [window.essai.vue(), window.essai.etat().fov, window.essai.etat().voile])
  verifier(ouvert, 'le voile de la lunette s\'est ouvert')
  verifier(plusEtroit < 6, `l'image s'est resserrée sur la Lanterne (angle le plus étroit : ${plusEtroit.toFixed(1)}°)`)
  verifier(!apres[2], 'le voile s\'est refermé')
  verifier(Math.abs(apres[1] - avant[1]) < 0.01 && apres[0].every((x, k) => Math.abs(x - avant[0][k]) < 0.02), 'la caméra est revenue à sa vue d\'avant')
  await p.click('#anatole')
  verifier(!(await etat()).anatole, 'le lit vide')
  verifier(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ' : ' + erreurs.join(' | ') : ''}`)
  await b.close()
  const n = ok.filter(([c]) => !c).length
  console.log(n ? `${n} vérification(s) ratée(s)` : `Observatoire ${w}x${h} : tout est bon`)
  process.exit(n ? 1 : 0)
})()
