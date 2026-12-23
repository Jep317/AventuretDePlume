// Robot du décor du ponton et de la crique (lot RP) : marée basse puis haute (le bateau posé puis à flot), l'horloge
// tournée À LA SOURIS (ou au doigt) jusqu'à 4 h (le doigt posé sur le 9, puis cinq tours et quart de la grande aiguille),
// la crique et le bateau qui accoste. Captures dans le dossier donné.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-ponton.cjs [dossier] [--taille 915x412] [--doigt]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2)
  const dir = args.find((a) => !a.startsWith('--') && !/^\d+x\d+$/.test(a)) ?? '/tmp/ponton'
  const taille = (args.includes('--taille') ? args[args.indexOf('--taille') + 1] : '1280x720').split('x').map(Number)
  const doigt = args.includes('--doigt')
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: taille[0], height: taille[1] }, hasTouch: doigt })
  await require('./sonde.cjs')(p, 'ponton')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if ((m.type() === 'warning' || m.type() === 'error') && !m.text().includes('GL Driver')) erreurs.push(m.text()) })
  await p.goto(require('./heros.cjs').adresse('ponton', path.resolve('dist-ponton/ponton.html')) + '#vite')
  await p.waitForFunction(() => window.essai, null, { timeout: 120000 })
  const etat = () => p.evaluate(() => window.essai.etat())
  let n = 0
  const photo = async (nom) => { await p.waitForTimeout(300); await p.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}-${nom}.png`) }) }
  const voir = async (h, v, nom) => { await p.evaluate(([h, v]) => { window.essai.heure(h); window.essai.voir(3, v) }, [h, v]); await photo(nom) }
  // 1. Marée basse puis haute : le bateau posé, puis à flot
  await voir(10.5, 'ponton:large', 'basse-large')
  let e = await etat()
  if (!e.bateauPose) throw new Error('à marée basse, le bateau devrait être posé : ' + JSON.stringify(e))
  await voir(10.5, 'ponton:echelle', 'basse-echelle')
  await voir(10.5, 'ponton:bateau', 'basse-bateau')
  await voir(16, 'ponton:large', 'haute-large')
  e = await etat()
  if (e.bateauPose) throw new Error('à marée haute, le bateau devrait flotter : ' + JSON.stringify(e))
  await voir(16, 'ponton:echelle', 'haute-echelle')
  await voir(16, 'ponton:entree', 'entree')
  await voir(16, 'ponton:panneau', 'panneau')
  await voir(16, 'ponton:loin', 'loin')
  await voir(16, 'ponton:mer', 'mer')
  // 2. L'horloge : vue de près, on tourne la grande aiguille de 10 h 30 jusqu'à 4 h (cinq tours et demi), puis on lâche
  await p.evaluate(() => { window.essai.aiguilles.regler(630); window.essai.tourner(); window.essai.voir(3, '') })
  await photo('horloge-10h30')
  const centre = await p.evaluate(() => {
    const A = window.essai.aiguilles, o = A.horloge.racine
    o.updateMatrixWorld(true)
    const e = A.horloge.fiche.etiquettes.find((x) => x.nom === 'cadran')
    const v = o.localToWorld(new o.position.constructor(...e.centre))
    const cam = document.querySelector('#vue')
    return { v: [v.x, v.y, v.z], w: cam.clientWidth, h: cam.clientHeight }
  })
  // le centre et le rayon du cadran à l'écran (projetés par la page)
  const ecran = await p.evaluate(() => window.essai.ecranCadran())
  const point = (tours) => [ecran.x + Math.sin(tours * 2 * Math.PI) * ecran.r * 0.75, ecran.y - Math.cos(tours * 2 * Math.PI) * ecran.r * 0.75]
  void centre
  // on pose le doigt sur le 9 (la barre d'essai de la page cache le bas du cadran sur un téléphone) : la grande aiguille
  // y vient (10 h 30 → 10 h 45), puis cinq tours et quart dans le sens des aiguilles : 4 h
  let [x, y] = point(0.75)
  if (doigt) {
    const cdp = await p.context().newCDPSession(p)
    const touche = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
    await touche('touchStart', x, y)
    for (let k = 1; k <= 63; k++) { [x, y] = point(0.75 + k / 12); await touche('touchMove', x, y); await p.waitForTimeout(15) }
    await touche('touchEnd', x, y)
  } else {
    await p.mouse.move(x, y)
    await p.mouse.down()
    for (let k = 1; k <= 63; k++) { [x, y] = point(0.75 + k / 12); await p.mouse.move(x, y, { steps: 2 }) }
    await p.mouse.up()
  }
  await p.evaluate(() => window.essai.voir(3, ''))
  e = await etat()
  await photo('horloge-4h')
  if (e.horloge !== '16:00') throw new Error('l\'horloge devrait montrer 4 h (16:00) : ' + JSON.stringify(e))
  // 3. La crique : à marée haute, le bateau là ; il accoste ; à marée basse, il est posé
  await p.evaluate(() => window.essai.bateau('la'))
  await voir(16, 'plage:large', 'crique-large')
  await voir(16, 'plage:debarcadere', 'crique-debarcadere')
  await voir(16, 'plage:chemin', 'crique-chemin')
  await voir(16, 'plage:loin', 'crique-loin')
  await p.evaluate(() => window.essai.bateau('accoste'))
  await p.evaluate(() => window.essai.voir(4, 'plage:large'))
  await photo('crique-accoste')
  await p.evaluate(() => window.essai.bateau('la'))
  await voir(10.5, 'plage:large', 'crique-basse')
  e = await etat()
  if (!e.bateauPose) throw new Error('à marée basse, le bateau de la crique devrait être posé : ' + JSON.stringify(e))
  if (erreurs.length) throw new Error(erreurs.join(' ; '))
  console.log('Ponton et crique : OK (bateau posé à marée basse, à flot à marée haute ; horloge tournée jusqu\'à 4 h ; la crique, le bateau qui accoste).')
  await b.close()
})().catch((e) => { console.error(e); process.exit(1) })
