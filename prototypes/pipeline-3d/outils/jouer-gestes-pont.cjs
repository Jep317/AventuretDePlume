// Robot du banc des gestes du pont (lot PE) : lit les trois écrits de près, prend une mauvaise planche (elle doit revenir
// au râtelier), puis pose les cinq dans l'ordre de la notice. Captures dans le dossier donné.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-gestes-pont.cjs [dossier] [--taille 844x390]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2)
  const dir = args.find((a) => !a.startsWith('--') && !/^\d+x\d+$/.test(a)) ?? '/tmp/gestes-pont'
  const taille = (args.includes('--taille') ? args[args.indexOf('--taille') + 1] : '1280x720').split('x').map(Number)
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: taille[0], height: taille[1] } })
  await require('./sonde.cjs')(p, 'gestes-pont')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if ((m.type() === 'warning' || m.type() === 'error') && !m.text().includes('GL Driver')) erreurs.push(m.text()) })
  await p.goto('file://' + path.resolve('dist-gestes-pont/gestes-pont.html') + '#vite')
  await p.waitForFunction(() => window.essai, null, { timeout: 90000 })
  const etat = () => p.evaluate(() => window.essai.etat())
  const attendre = async (f, max = 120000) => { const t0 = Date.now(); while (!(await f(await etat()))) { if (Date.now() - t0 > max) throw new Error('trop long : ' + JSON.stringify(await etat())); await p.waitForTimeout(200) } }
  let n = 0
  const photo = async (nom) => p.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}-${nom}.png`) })
  await photo('debut')
  for (const q of ['notice', 'planche', 'borne']) {
    await p.evaluate((q) => window.essai.lire(q), q)
    await p.waitForTimeout(400)
    await photo('lire-' + q)
    await p.evaluate(() => window.essai.luFini())
    await attendre((e) => !e.enCours)
  }
  // Les prénoms au râtelier, dans l'ordre mêlé du banc (étage 0 en bas) : Lili, Léo, Lulu, Lola, Lino.
  const parNom = { 'Léo': 'planche.1', 'Lola': 'planche.3', 'Lili': 'planche.0', 'Lino': 'planche.4', 'Lulu': 'planche.2' }
  // Une mauvaise d'abord : Lulu en premier.
  const jouer = async (id, nom, place) => {
    await p.evaluate((id) => { void window.essai.prendre(id) }, id)
    await attendre((e) => e.attend)
    await photo('porte-' + nom)
    await p.evaluate((f) => { void window.essai.poser(f) }, place)
    await attendre((e) => !e.enCours)
    await photo('pose-' + nom)
    return etat()
  }
  let e = await jouer(parNom['Lulu'], 'Lulu-mauvaise', 'place.0')
  if (e.posees.length !== 0) throw new Error('la mauvaise planche est restée')
  // Les bonnes, posées d'est en ouest (rien n'impose l'ordre des places) : Lulu en place.4, … Léo en place.0.
  const ordre = ['Léo', 'Lola', 'Lili', 'Lino', 'Lulu']
  for (let k = 4; k >= 0; k--) e = await jouer(parNom[ordre[k]], ordre[k], 'place.' + k)
  console.log(JSON.stringify(e))
  if (e.posees.length !== 5) throw new Error('les cinq planches ne sont pas posées')
  if (erreurs.length) throw new Error(erreurs.join(' ; '))
  console.log('Banc des gestes du pont : OK (trois écrits lus de près, une mauvaise planche revenue, cinq planches posées).')
  await b.close()
})().catch((e) => { console.error(e); process.exit(1) })
