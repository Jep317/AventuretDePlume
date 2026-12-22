// Robot de la berge aux saules (lot RS) : de vrais gestes à la souris (ou au doigt avec --doigt) sur la page d'essai :
// quatre troncs posés en touchant les emplacements du chantier, les lianes tenues (geste « maintenir », lâchées une
// fois trop tôt : l'avance doit redescendre, puis reprise jusqu'au bout), le radeau poussé jusqu'à l'eau, la dérive
// jusqu'au débarcadère. Captures dans le dossier donné.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-berge.cjs [dossier] [--taille 915x412] [--doigt]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2)
  const dir = args.find((a) => !a.startsWith('--') && !/^\d+x\d+$/.test(a)) ?? '/tmp/berge'
  const taille = (args.includes('--taille') ? args[args.indexOf('--taille') + 1] : '1280x720').split('x').map(Number)
  const doigt = args.includes('--doigt')
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: taille[0], height: taille[1] }, hasTouch: doigt })
  await require('./sonde.cjs')(p, 'berge')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if ((m.type() === 'warning' || m.type() === 'error') && !m.text().includes('GL Driver')) erreurs.push(m.text()) })
  await p.goto('file://' + path.resolve('dist-berge/berge.html') + '#vue=chantier')
  await p.waitForFunction(() => window.essai, null, { timeout: 120000 })
  await p.waitForTimeout(1500)
  let n = 0
  const photo = async (nom) => p.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}-${nom}.jpg`), quality: 80 })
  const etat = () => p.evaluate(() => window.essai.etat())
  const ou = (nom) => p.evaluate((nom) => window.essai.ecran(nom), nom)
  const verifier = async (attendu) => { const e = await etat(); if (e !== attendu) throw new Error(`état ${e}, attendu ${attendu}`) }
  // Appuyer longtemps : souris (down/up) ou doigt (événements pointer de genre touch).
  // `jusqua` : garder jusqu'à cette avance (une machine lente ne montre que deux ou trois images par seconde).
  async function appuyer(nom, s, jusqua = 0) {
    const garder = async () => { await p.waitForTimeout(s * 1000); for (let i = 0; i < 200 && jusqua && (await p.evaluate(() => window.essai.tenir.p)) < jusqua; i++) await p.waitForTimeout(50) }
    const q = await ou(nom)
    if (!doigt) { await p.mouse.move(q.x, q.y); await p.mouse.down(); await garder(); await p.mouse.up(); return }
    // un vrai doigt (Chrome DevTools Protocol) : posé, gardé, levé
    const cdp = await p.context().newCDPSession(p)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: q.x, y: q.y }] })
    await garder()
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  await photo('chantier-vide')
  // Lianes (pas de corde) : la corde disparaît
  // sur un petit écran la barre d'essai est repliée : on choisit l'attache par la page (sinon le bouton cache les lianes)
  const bouton = async (sel) => { await p.evaluate(() => window.essai.plier(false)); await p.click(sel); await p.evaluate((petit) => window.essai.plier(petit), taille[1] < 500) }
  await bouton('[data-attache="lianes"]')
  for (let k = 1; k <= 4; k++) {
    const q = await ou(`place.${k}`)
    if (doigt) await p.touchscreen.tap(q.x, q.y); else await p.mouse.click(q.x, q.y)
    await p.waitForTimeout(300)
    await verifier(`troncs-${k}`)
  }
  await photo('quatre-troncs')
  // Les lianes : lâchées trop tôt, l'avance redescend ; puis tenues jusqu'au bout.
  await appuyer('lianes', 0.6, 0.3)
  const p1 = await p.evaluate(() => window.essai.tenir.p)
  await p.waitForTimeout(800)
  const p2 = await p.evaluate(() => window.essai.tenir.p)
  if (!(p1 > 0.1 && p2 < p1)) throw new Error(`lâcher trop tôt : avance ${p1} puis ${p2}`)
  await verifier('troncs-4')
  await appuyer('lianes', 3.2, 0.99)
  await p.waitForTimeout(300)
  await verifier('attache')
  await photo('lianes-tressees')
  // Pousser le radeau : on photographie à mi-chemin
  const q = await ou('radeau')
  if (!doigt) { await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.waitForTimeout(2000); await photo('pousse'); await p.waitForTimeout(1800); await p.mouse.up() }
  else await appuyer('radeau', 3.8, 0.99)
  await p.waitForTimeout(300)
  await verifier('a-l-eau')
  await bouton('[data-vue="traversee"]')
  await p.waitForTimeout(4500)
  await photo('derive')
  await p.waitForTimeout(8000)
  await verifier('au-ponton')
  await bouton('[data-vue="debarcadere"]')
  await p.waitForTimeout(1500)
  await photo('amarre')
  await b.close()
  if (erreurs.length) { console.log('ERREURS', erreurs); process.exit(1) }
  console.log(`OK ${taille.join('x')}${doigt ? ' doigt' : ''} : 4 troncs, lianes (lâchées puis tenues), radeau poussé, dérive, amarré`)
})()
