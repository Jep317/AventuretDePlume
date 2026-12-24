// Le robot du sommet de la fête (lot FD1, décor seul) : la page se charge sans erreur ; chaque état se met (brouillard, jour,
// soir, nuit, nuit allumée) et tient ce qu'il promet ; la porte s'ouvre ; les emplacements de décoration sont là ; le sol suit
// les marches ; le décor, sans Plume, reste sous 300 000 triangles dans chaque vue (règle de la foule).
// Usage : node outils/jouer-sommet.cjs [dist-sommet/sommet.html] [--taille 915x412] [--images dossier]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2)
  const fichier = args.find((a) => a.endsWith('.html')) ?? 'dist-sommet/sommet.html'
  const i = args.indexOf('--taille'), [w, h] = (i >= 0 ? args[i + 1] : '1280x720').split('x').map(Number)
  const j = args.indexOf('--images'), images = j >= 0 ? args[j + 1] : null
  if (images) fs.mkdirSync(images, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: w, height: h } })
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  await p.goto('file://' + path.resolve(fichier) + '#pause')
  await p.waitForFunction(() => window.essai, null, { timeout: 90000 })
  let rates = 0
  const verifier = (c, quoi) => { if (!c) rates++; console.log(c ? 'OK ' : 'RATÉ', quoi) }
  await p.click('#plier')
  const voir = async (vue, etat, lumiere) => {
    const e = await p.evaluate(([v, e, l]) => { window.essai.voir(20, v, e, l); return window.essai.etat() }, [vue, etat, lumiere])
    if (images) await p.screenshot({ path: path.join(images, `${vue}-${etat}${lumiere ? '-' + lumiere : ''}-${w}x${h}.jpg`), quality: 82 })
    return e
  }
  let e = await voir('large', 'brouillard')
  verifier(e.brume === 1, 'le brouillard est tombé')
  e = await voir('large', 'jour'); verifier(e.brume === 0 && e.soir === 0 && e.cristal, 'le jour : ciel clair, cristal fendu en place')
  e = await voir('large', 'soir'); verifier(e.soir === 1, 'le soir')
  e = await voir('ile', 'nuit'); verifier(e.soir === 2, 'la nuit, l’île en bas')
  for (const l of ['blanche', 'rose', 'verte', 'deux']) { e = await voir('large', 'allumee', l); verifier(!e.cristal, `nuit allumée, lumière ${l} : le cristal a laissé la place`) }
  verifier(e.emplacements >= 20, `${e.emplacements} emplacements de décoration`)
  const p0 = e.porte
  verifier(await p.evaluate((p0) => { window.essai.porte(true); return window.essai.etat().porte - p0 > 1.5 }, p0), 'la porte s’ouvre')
  await voir('porte', 'jour')
  verifier(await p.evaluate(() => Math.abs(window.essai.sol(0, -1.2) - 0.6) < 0.05 && Math.abs(window.essai.sol(0, 1.5)) < 0.05 && window.essai.sol(0, -0.3) > 0.15), 'le sol suit les marches de la butte')
  const pire = await p.evaluate(() => { window.essai.plume(false); return ['large', 'ile', 'lanterne', 'cristal', 'porte', 'estrade', 'table', 'arrivee', 'dehors'].map((v) => { window.essai.voir(20, v, 'jour'); return [v, window.essai.etat().triangles] }).sort((a, b) => b[1] - a[1])[0] })
  verifier(pire[1] <= 300000, `au plus ${pire[1]} triangles sans personne (vue ${pire[0]}, ombres comprises)`)
  verifier(erreurs.length === 0, `aucune erreur dans la page${erreurs.length ? ' : ' + erreurs.join(' | ') : ''}`)
  await b.close()
  console.log(rates ? `${rates} vérification(s) ratée(s)` : `Sommet ${w}x${h} : tout est bon`)
  process.exit(rates ? 1 : 0)
})()
