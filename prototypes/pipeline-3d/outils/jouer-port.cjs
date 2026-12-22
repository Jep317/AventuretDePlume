// Robot du port dans la nuit de tempête (lot TQ) : la nuit et le vent, la porte qui claque, le toit qui s'envole, la
// barre mise ; le NŒUD D'AMARRAGE fait À LA SOURIS (ou au doigt) en suivant les quatre étapes d'Ondine (deux tours
// autour de la bitte, croiser, tirer), avec un premier tour lâché à mi-chemin qui revient doucement ; le bateau qui
// dérive ; le matin (toit tombé sur le quai, bateau échoué dans la crique). Captures dans le dossier donné.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-port.cjs [dossier] [--taille 915x412] [--doigt]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2)
  const dir = args.find((a) => !a.startsWith('--') && !/^\d+x\d+$/.test(a)) ?? '/tmp/port'
  const taille = (args.includes('--taille') ? args[args.indexOf('--taille') + 1] : '1280x720').split('x').map(Number)
  const doigt = args.includes('--doigt')
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: taille[0], height: taille[1] }, hasTouch: doigt })
  await require('./sonde.cjs')(p, 'port')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if ((m.type() === 'warning' || m.type() === 'error') && !m.text().includes('GL Driver')) erreurs.push(m.text()) })
  await p.goto(require('./heros.cjs').adresse('ponton', path.resolve('dist-ponton/ponton.html')) + '#nuit')
  await p.waitForFunction(() => window.essai, null, { timeout: 120000 })
  const etat = () => p.evaluate(() => window.essai.etatPort())
  const verifier = (ok, quoi, e) => { if (!ok) throw new Error(quoi + ' : ' + JSON.stringify(e)) }
  let n = 0, t = 2
  const photo = async (nom) => { await p.waitForTimeout(200); await p.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}-${nom}.png`) }) }
  const voir = (v, dt = 0.1) => p.evaluate(([x, v]) => window.essai.voir(x, v), [(t += dt), v])
  // 1. La nuit, la tempête : le port en grand, la remise dont la porte claque
  await voir('ponton:large'); await photo('nuit-large')
  let e = await etat()
  verifier(e.nuit && e.vent > 0.3 && e.bateau === 'amarre', 'la page devrait s\'ouvrir la nuit, dans la tempête', e)
  await p.evaluate(() => window.essai.port({ porte: 'claque' }))
  await voir('ponton:remise'); await photo('porte-claque')
  // 2. Le toit s'envole : il se soulève, puis il n'est plus là
  await p.evaluate(() => window.essai.port({ toit: 'envole' }))
  await voir('ponton:remise', 0.9); await photo('toit-se-souleve')
  await voir('ponton:remise', 1.5); await photo('toit-emporte')
  await voir('ponton:remise', 3)
  e = await etat()
  verifier(!e.toitVisible, 'le toit envolé ne devrait plus être là', e)
  await voir('ponton:dedans'); await photo('dedans-lentille')
  // 3. L'autre suite : toit en place, la barre mise sur ses crochets
  await p.evaluate(() => window.essai.port({ toit: 'pose', porte: 'fermee' }))
  await voir('ponton:remise'); await photo('barre-mise')
  e = await etat()
  verifier(e.toitVisible && e.barre, 'la remise fermée devrait avoir son toit et sa barre', e)
  // 4. Le nœud au doigt ou à la souris, d'après les étapes d'Ondine
  await p.evaluate(() => window.essai.faireNoeud())
  await voir('')
  await photo('noeud-avant')
  const ec = await p.evaluate(() => window.essai.ecranNoeud())
  const L = Math.hypot(...ec.versBout)                       // 10 cm à l'écran, vers le bateau
  const ux = ec.versBout[0] / L, uy = ec.versBout[1] / L
  const r = 1.6 * L
  const cdp = doigt ? await p.context().newCDPSession(p) : null
  const touche = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  const trace = async (pts) => {
    if (doigt) {
      await touche('touchStart', ...pts[0])
      for (const q of pts.slice(1)) { await touche('touchMove', ...q); await p.waitForTimeout(12) }
      await touche('touchEnd', ...pts[pts.length - 1])
    } else {
      await p.mouse.move(...pts[0]); await p.mouse.down()
      for (const q of pts.slice(1)) await p.mouse.move(...q, { steps: 2 })
      await p.mouse.up()
    }
  }
  // un tour à l'écran, dans le sens des aiguilles (vu d'en haut), partant du côté du bateau ; `part` : la fraction faite
  const cercle = (part, sens = 1) => Array.from({ length: Math.round(40 * part) + 1 }, (_, k) => { const a = sens * (k / 40) * 2 * Math.PI; return [ec.x + (ux * Math.cos(a) - uy * Math.sin(a)) * r, ec.y + (uy * Math.cos(a) + ux * Math.sin(a)) * r] })
  // un demi-tour, lâché : il revient doucement en arrière
  await trace(cercle(0.5))
  await voir('', 0.05)
  e = await etat()
  let sens = 1
  if (e.noeud.tours < 0.2) {
    // le sens de l'écran dépend de la caméra : on essaie l'autre (le geste n'a rien fait, c'est le but)
    sens = -1
    await trace(cercle(0.5, -1))
    await voir('', 0.05)
    e = await etat()
  }
  verifier(e.noeud.tours > 0.3 && e.etape === 0, 'un demi-tour devrait enrouler la corde à moitié', e)
  await photo('demi-tour')
  for (let k = 0; k < 10; k++) await voir('', 0.1)
  e = await etat()
  verifier(e.noeud.tours < 0.05 && e.etape === 0, 'un tour lâché trop tôt devrait revenir en arrière', e)
  // deux tours entiers
  await trace(cercle(1.1, sens)); await voir('')
  await trace(cercle(1.1, sens)); await voir('')
  e = await etat()
  verifier(e.etape === 2 && e.noeud.tours >= 2, 'deux tours devraient faire les deux premières étapes', e)
  await photo('deux-tours')
  // croiser : du poteau vers le bateau ; tirer : loin du bateau
  await trace(Array.from({ length: 12 }, (_, k) => [ec.x + ux * L * 0.4 + ux * L * 2.6 * k / 11, ec.y + uy * L * 0.4 + uy * L * 2.6 * k / 11]))
  await voir('')
  e = await etat()
  verifier(e.etape === 3, 'croiser le bout par-dessus devrait faire la troisième étape', e)
  await trace(Array.from({ length: 12 }, (_, k) => [ec.x - ux * L * 0.4 - ux * L * 3.6 * k / 11, ec.y - uy * L * 0.4 - uy * L * 3.6 * k / 11]))
  await voir('')
  e = await etat()
  verifier(e.etape === 4 && e.noeud.serre === 1 && e.noeud.croise === 1, 'tirer devrait finir le nœud', e)
  await photo('noeud-fait')
  await voir('ponton:large'); await photo('amarre-tempete')
  // 5. L'autre suite : mal amarré, il tire ; la corde lâche, il dérive et s'en va
  await p.evaluate(() => window.essai.port({ bateau: 'lache' }))
  await voir('ponton:large', 1); await photo('mal-amarre')
  await p.evaluate(() => window.essai.port({ bateau: 'derive' }))
  await voir('ponton:large', 5); await photo('derive')
  await voir('ponton:large', 16)
  e = await etat()
  verifier(!e.bateauVisible, 'le bateau qui a dérivé devrait être parti', e)
  // 6. Le matin : le toit tombé sur le quai, le bateau échoué dans la crique
  await p.evaluate(() => window.essai.matin())
  await voir('ponton:large'); await photo('matin-port')
  await voir('ponton:remise'); await photo('matin-remise')
  await voir('plage:large'); await photo('matin-crique')
  const ep = await p.evaluate(() => window.essai.etat())
  verifier(ep.bateauPose, 'au matin, le bateau devrait être échoué (posé) dans la crique', ep)
  if (erreurs.length) throw new Error(erreurs.join(' ; '))
  console.log(`Port de nuit : OK (${doigt ? 'au doigt' : 'à la souris'}, ${taille.join('x')} : porte qui claque, toit envolé, barre mise ; nœud en 4 étapes, demi-tour lâché revenu ; bateau qui dérive ; matin).`)
  await b.close()
})().catch((e) => { console.error(e); process.exit(1) })
