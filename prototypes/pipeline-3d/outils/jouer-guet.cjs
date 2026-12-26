// Robot de la nuit de guet (guet.html, lot JE3 du mystère) : choisir une cachette (son bouton, ou la chose dans l'image),
// éteindre la lampe, la patte qui pose la lettre, toucher la lettre, la lire, la planche ouverte, la nuit finie.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-guet.cjs [dossier] [--cachette sac|comptoir|porte] [--image]
//         [--pixel7] [--version P1|P3|P5] [--sans-clochette]   (page construite par PAGE=guet npx vite build)
//   Les boutons des cachettes sont posés sur elles (src/boutons.ts, `ou`).
//   --image : toucher la cachette dans l'image, pas son bouton. HEROS=boulon : une autre mascotte (page du lien, voir heros.cjs).
const { args, val, lancerNavigateur } = require('./robot.cjs')
const path = require('path')
const fs = require('fs')
;(async () => {
  const VALEURS = ['--cachette', '--version']
  const dir = args.find((a, i) => !a.startsWith('--') && !VALEURS.includes(args[i - 1])) ?? '/tmp/guet'
  const pixel7 = args.includes('--pixel7'), cachette = val('--cachette', 'sac'), version = val('--version', 'P1'), clochette = !args.includes('--sans-clochette')
  fs.mkdirSync(dir, { recursive: true })
  const b = await lancerNavigateur()
  const p = await (await b.newContext(pixel7 ? { viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })).newPage()
  await require('./sonde.cjs')(p, 'guet')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if ((m.type() === 'warning' || m.type() === 'error') && !m.text().includes('GL Driver') && !/ERR_FAILED|404/.test(m.text())) erreurs.push(m.text()) })
  await require('./heros.cjs').choisir(p)
  await p.goto(`${require('./heros.cjs').adresse('guet', path.join(__dirname, '../dist-guet/guet.html'))}#muet&sans-relance&version=${version}&clochette=${clochette ? 1 : 0}`, { timeout: 300000 })
  await p.waitForFunction(() => window.guet, null, { timeout: 180000 })
  // La boucle de la page est arrêtée : le robot l'avance lui-même et ne dessine qu'une image par pas (dix fois plus vite ici).
  await p.evaluate(() => window.guet.figer())
  const avancer = (s) => p.evaluate((x) => window.guet.avancer(x), s)
  const etat = () => p.evaluate(() => window.guet.etat())
  let n = 0
  const photo = (nom) => p.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}-${nom}.png`) })
  const attendre = async (quoi, f, max = 120000) => {
    for (const t0 = Date.now(); ;) {
      const e = await etat()
      if (erreurs.length) throw new Error('erreur de la page : ' + erreurs.join(' | '))
      if (f(e)) return e
      if (Date.now() - t0 > max) throw new Error(`trop long : ${quoi} ; ${JSON.stringify({ ...e, journal: e.journal.slice(-6) })}`)
      await avancer(0.15)
    }
  }
  const verifier = (c, quoi) => { if (!c) throw new Error('RATÉ : ' + quoi); console.log('OK  ' + quoi) }
  const taper = (x, y) => (pixel7 ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
  const toucher = async (vers) => {
    const o = await p.evaluate((v) => window.guet.ou(v), vers)
    verifier(o && o.x > 0 && o.y > 0 && o.x < p.viewportSize().width && o.y < p.viewportSize().height, `« ${vers} » est à l'écran`)
    await taper(o.x, o.y)
  }
  const cliquer = async (sel) => { const r = await p.locator(sel).boundingBox(); await taper(r.x + r.width / 2, r.y + r.height / 2) }

  await attendre('Barnabé parle', (e) => e.bulle && e.noir === 0); await photo('barnabe')
  let e = await attendre('les trois cachettes', (x) => x.pret && x.ouverts.length === 3)
  await avancer(0.7); await photo('cachettes')
  verifier((await p.locator('#choix-ecrit button').count()) === 3, 'trois boutons écrits')
  verifier(await p.evaluate(() => window.chemins().ronds.length === 0), 'ni rond ni flèche en plus des boutons')
  verifier(await p.evaluate(() => { const r = [...document.querySelectorAll('#choix-ecrit button')].map((b) => b.getBoundingClientRect()); return r.every((a, i) => a.height >= 48 && a.left > 0 && a.right < innerWidth && a.top > 0 && r.every((b, k) => k === i || a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top)) }), 'les boutons sont assez grands et ne se couvrent pas')
  for (const c of ['sac', 'comptoir', 'porte']) verifier(await p.evaluate((v) => !!window.guet.ou(v), c), `la cachette « ${c} » se voit dans l'image`)
  if (args.includes('--image')) await toucher(cachette); else await cliquer(`#choix-ecrit button[data-choix="${cachette}"]`)
  e = await attendre('la lampe à toucher', (x) => x.ouverts.includes('lampe'))
  verifier(e.cachette === cachette && e.faits['guet.cachette'] === cachette, `Plume est cachée : ${cachette}`)
  await avancer(0.5); await photo('cachee')
  verifier(e.journal.some((l) => l.includes('touche la lampe')), 'on dit de toucher la lampe')
  await toucher('lampe')
  await attendre('la lampe éteinte', (x) => !x.lampe && x.sommeil === 'ronfle'); await avancer(0.4); await photo('il-ronfle')
  await attendre('la planche se soulève', (x) => x.planche === 'soulevee'); await avancer(0.3); await photo('planche')
  await attendre('la lettre arrive', (x) => x.lettre); for (const k of [1, 2]) { await avancer(0.45); await photo('patte-' + k) }
  await attendre('Plume a vu la patte', (x) => /patte toute violette/.test(x.bulle ?? '')); await avancer(0.3); await photo('plume-surprise')
  e = await attendre('la lettre à toucher', (x) => x.ouverts.includes('lettre') && !x.cachette && x.vue === 'lettre')
  verifier(e.sait.includes('indice.clochette') === clochette, clochette ? 'la clochette est reconnue' : 'sans les grottes, la clochette ne dit rien')
  verifier(e.journal.some((l) => (clochette ? /suivie dans les grottes/ : /Comme c’est bizarre/).test(l)), 'la bonne réplique sur la clochette')
  await avancer(2.5); await photo('lettre')
  await toucher('lettre')
  await attendre('la lecture', (x) => x.lecture); await avancer(0.3); await photo('lecture')
  await cliquer('#j-ai-lu')
  await attendre('Barnabé se réveille', (x) => /dormais pas/.test(x.bulle ?? '')); await avancer(0.3); await photo('reveil')
  await attendre('le tunnel', (x) => x.planche === 'ouverte' && /tunnel/.test(x.bulle ?? '')); await avancer(0.3); await photo('tunnel')
  e = await attendre('la fin', (x) => x.fin)
  verifier(e.joues.length === 5 && e.faits['guet.fait'] && e.faits['trappe.ouverte'] && e.sacoche.includes('lettre-violette-3'), 'le guet est fait, la trappe ouverte, la lettre dans la sacoche')
  verifier(e.moment === 'matin', 'on a dormi : c\'est le matin')
  if (args.includes('--journal')) console.log(e.journal.join('\n'))
  verifier(!erreurs.length, 'aucune erreur')
  await b.close()
  process.exit(0)
})().catch((e) => { console.error(e.message); process.exit(1) })
