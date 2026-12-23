// Robot de la page jouable du bateau des loutres (lot JE) : arriver au ponton (marée basse), toucher Perle, lire le
// panneau, dire une mauvaise heure (l'aide : on reste à l'horloge), tourner la grande aiguille jusqu'à 4 h, la mer
// monte, choisir qui conduit (bouton, ou toucher la loutre), larguer l'amarre, la traversée, la crique, le sentier.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-bateau.cjs [dossier] [--conduit perle|ondine]
//         [--taille 915x412] [--doigt] [--papier]   (--papier : le bateau de papier du ruisseau, jeu annexe 23, déjà lancé ;
//         Plume le retrouve au port, posé sur le sable, puis en mer)   (page construite par PAGE=bateau npx vite build)
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { toucherLesFarces } = require('./farces-robot.cjs')
;(async () => {
  const args = process.argv.slice(2)
  const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
  const dir = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) ?? '/tmp/bateau'
  const taille = opt('--taille', '1280x720').split('x').map(Number)
  const conduit = opt('--conduit', 'perle')
  const doigt = args.includes('--doigt')
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: taille[0], height: taille[1] }, hasTouch: doigt })
  await require('./sonde.cjs')(p, 'bateau')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if ((m.type() === 'warning' || m.type() === 'error') && !m.text().includes('GL Driver')) erreurs.push(m.text()) })
  await require('./heros.cjs').choisir(p)
  const papier = args.includes('--papier') ? require('./bateau-papier.cjs') : null
  await papier?.lancer(p)
  await p.goto(require('./heros.cjs').adresse('bateau', path.join(__dirname, '../dist-bateau/bateau.html')) + '#vite=' + opt('--vite', '3') + '&muet', { timeout: 300000 })   // une machine lente met plus de 30 s à charger la page
  await p.waitForFunction(() => window.bateau, null, { timeout: 180000 })
  const etat = () => p.evaluate(() => window.bateau.etat())
  let n = 0
  const photo = async (nom) => { await p.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}-${nom}.png`) }) }
  const attendre = async (quoi, f, max = 120000) => {
    const t0 = Date.now()
    for (;;) {
      const e = await etat()
      if (erreurs.length) throw new Error('erreur de la page : ' + erreurs.join(' | '))
      if (f(e)) return e
      if (Date.now() - t0 > max) throw new Error(`trop long : ${quoi} ; ${JSON.stringify({ ...e, journal: e.journal.slice(-6) })}`)
      await p.waitForTimeout(150)
    }
  }
  const taper = async (x, y) => {
    if (doigt) await p.touchscreen.tap(x, y)
    else await p.mouse.click(x, y)
  }
  const toucher = async (vers) => {
    await attendre(`pouvoir toucher ${vers}`, (e) => e.pret && e.ouverts.includes(vers))
    await p.waitForTimeout(1200)
    const o = await p.evaluate((v) => window.bateau.ou(v), vers)
    if (!o) throw new Error(`${vers} n'est pas à l'écran`)
    await taper(o.x, o.y)
  }
  const cliquer = async (sel) => { const r = await p.locator(sel).boundingBox(); await taper(r.x + r.width / 2, r.y + r.height / 2) }

  // E1 : le ponton à marée basse
  let e = await attendre('le ponton', (x) => x.pret)
  if (!e.bateauPose) throw new Error('le matin, le bateau devrait être posé sur le sable')
  if (papier) { await papier.revu(p, 'port'); await p.waitForTimeout(500) }
  await photo('ponton-maree-basse')
  // Les farces du ponton (lot F4) : chacune touchée dans l'écran, rien d'utile ne bouge, puis le jeu continue.
  console.log(await toucherLesFarces(p, 'bateau', { mobile: doigt, capture: photo, minimum: 2, lieu: 'ponton' }))
  await p.waitForTimeout(3600)
  await toucher('jouer:au-ponton')
  // E2 : le panneau, puis l'horloge
  await attendre('le panneau lu de près', (x) => x.lecture)
  await p.waitForTimeout(600)
  await photo('panneau')
  await cliquer('#j-ai-lu')
  e = await attendre('l\'horloge', (x) => x.voila)
  await p.waitForTimeout(1500)
  await photo('horloge-10h30')
  // Une mauvaise heure : l'aide, on reste à l'horloge.
  await cliquer('#voila')
  e = await attendre('l\'aide', (x) => x.aides === 1)
  await p.waitForTimeout(350)
  await photo('aide-eau-basse')
  e = await attendre('l\'horloge encore', (x) => x.voila)
  await p.waitForTimeout(1500)
  // Tourner la grande aiguille de 10 h 30 à 4 h : le doigt sur le 9, puis cinq tours et quart.
  const ecran = await p.evaluate(() => window.bateau.ecranCadran())
  const point = (tours) => [ecran.x + Math.sin(tours * 2 * Math.PI) * ecran.r * 0.75, ecran.y - Math.cos(tours * 2 * Math.PI) * ecran.r * 0.75]
  let [x, y] = point(0.75)
  if (doigt) {
    const cdp = await p.context().newCDPSession(p)
    const t = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
    await t('touchStart', x, y)
    for (let k = 1; k <= 63; k++) { [x, y] = point(0.75 + k / 12); await t('touchMove', x, y); await p.waitForTimeout(15) }
    await t('touchEnd', x, y)
  } else {
    await p.mouse.move(x, y)
    await p.mouse.down()
    for (let k = 1; k <= 63; k++) { [x, y] = point(0.75 + k / 12); await p.mouse.move(x, y, { steps: 2 }) }
    await p.mouse.up()
  }
  e = await etat()
  if (e.horloge !== '16:00') throw new Error('l\'horloge devrait montrer 4 h : ' + e.horloge)
  await photo('horloge-4h')
  await cliquer('#voila')
  // La mer monte, le bateau flotte ; qui conduit
  e = await attendre('le choix de qui conduit', (x) => x.choix && x.pret)
  if (e.bateauPose || e.moment !== 'apres-midi') throw new Error('à 4 h, marée haute, le bateau devrait flotter : ' + JSON.stringify({ pose: e.bateauPose, moment: e.moment }))
  await p.waitForTimeout(1200)
  await photo('maree-haute-choix')
  if (conduit === 'perle') await cliquer('#choix button[data-option="perle"]')
  else await toucher('choix:ondine')
  e = await attendre('à bord', (x) => x.pret && x.ouverts.includes('jouer:larguer-l-amarre'))
  if (e.conductrice !== conduit) throw new Error(`la conductrice devrait être ${conduit} : ${e.conductrice}`)
  await p.waitForTimeout(1200)
  await photo('a-bord')
  await toucher('jouer:larguer-l-amarre')
  await p.waitForTimeout(2500)
  await photo('traversee')
  await papier?.revu(p, 'mer')
  e = await attendre('la crique', (x) => x.ici === 'foret.plage-est' && x.noir < 0.05)
  await p.waitForTimeout(1000)
  await photo('crique-le-bateau-arrive')
  e = await attendre('Plume à terre', (x) => !x.aBord.includes('plume'))
  await p.waitForTimeout(700)
  await photo('crique-a-terre')
  if (process.env.DEBUG) console.log(JSON.stringify(await etat(), (k, v) => (k === 'journal' ? undefined : v)))
  e = await attendre('la fin', (x) => x.fin, 180000)
  await photo('fin-sentier')
  // La route de chacune : Ondine chante et Perle l'admire du ponton ; Perle montre un dauphin.
  const route = { ondine: ['Ondine : Vogue, vogue', 'Perle : Oh ! Elle file'], perle: ['Plume : Oh ! Un dauphin', 'Perle : Il vient me dire bonjour'] }
  for (const [qui, l] of Object.entries(route)) for (const x of l) if (e.journal.some((j) => j.startsWith(x)) !== (qui === conduit)) throw new Error(`${conduit} conduit : « ${x} » ${qui === conduit ? 'manque' : 'ne devrait pas se dire'}`)
  if (e.lieu !== 'riviere.rive-est' || !e.navette) throw new Error('après la crique, la première fois, le moteur mène à la halte : ' + JSON.stringify({ lieu: e.lieu, navette: e.navette }))
  console.log(`OK ${taille.join('x')}${doigt ? ' doigt' : ''} : ${conduit} conduit ; ${e.journal.length} lignes au journal ; captures dans ${dir}`)
  await b.close()
})().catch((e) => { console.error(e.message ?? e); process.exit(1) })
