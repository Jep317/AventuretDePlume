// Le robot de la barrière (Jérémie, 23/12) : la lettre du tilleul prise, Plume (ou une mascotte) quitte l'aire de jeux par
// le portillon, jamais à travers la clôture (z = -2,2), quoi qu'elle fasse ensuite : partir vers la place, glisser
// une lettre dans une boîte à gauche (Mila), dans une boîte à droite (Lucie). Au doigt, téléphone couché.
// Usage : [CHROMIUM=…] node outils/jouer-barriere.cjs [--lien dossier] [--heros plume,pistache,…] [--captures dossier]
//   (dist-tournee par défaut ; les mascottes : `mascottes/` à côté de la page, sinon celles d'apercus/prologue)
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const args = process.argv.slice(2), val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const lien = val('--lien', __dirname + '/../dist-tournee'), dossier = val('--captures', '/tmp/barriere')
const HEROS = val('--heros', 'plume').split(',')
const SUITES = val('--suites', 'village.place,lire:mila,lire:lucie').split(',')
const LETTRES = { mila: 'lettre.l1', lucie: 'lettre.l5' }
const BARRIERE = -2.2, OUVERT = 0.45, LARGE = 1.98
fs.mkdirSync(dossier, { recursive: true })
if (!fs.existsSync(lien + '/mascottes')) fs.cpSync(__dirname + '/../apercus/prologue/mascottes', lien + '/mascottes', { recursive: true })
;(async () => {
  const { base } = require('./serveur.cjs').servir(lien)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  let rate = 0
  for (const heros of HEROS) for (const suite of SUITES) {
    const ctx = await b.newContext({ ...devices['Pixel 7 landscape'], deviceScaleFactor: 1 }), p = await ctx.newPage()
    await require('./sonde.cjs')(p, `barriere-${heros}-${suite.replace(/\W/g, '-')}`)
    p.on('pageerror', (e) => { console.error(String(e)); rate++ })
    await p.goto(`${base}tournee.html#livrer&muet&calme&sans-annexes&vite=3&heros=${heros}`)
    const pret = () => p.waitForFunction(() => window.tournee?.etat().pret, null, { timeout: 240000 })
    const toucher = async (vers) => {
      await pret()
      let o = null
      for (let k = 0; !o && k < 30; k++) {
        o = await p.evaluate((x) => window.tournee.ou(x), vers)
        if (o) { await p.waitForTimeout(500); o = await p.evaluate((x) => window.tournee.ou(x), vers); if (o) break }
        const fl = k % 16 < 8 ? '#longer-g' : '#longer-d'
        if (vers.startsWith('lire:') && await p.$eval(fl, (x) => !x.hidden && !x.disabled)) await p.tap(fl, { force: true })
        await p.waitForTimeout(900)
      }
      if (!o) throw new Error(`${vers} n'est pas dans l'image`)
      await p.touchscreen.tap(o.x, o.y)
    }
    await toucher('jouer:lettre-du-tilleul')
    await p.waitForFunction(() => window.tournee.etat().sacoche.includes('lettre.l5'), null, { timeout: 60000 })
    // Chaque image, de la lettre prise à l'arrivée : où elle est au sol.
    await p.evaluate(() => { window.__t = []; const f = () => { if (window.tournee.etat().lieu === 'village.rue-de-mirabou') window.__t.push(window.tournee.plumeSol()); window.__ti = requestAnimationFrame(f) }; f() })
    if (suite.startsWith('lire:')) {
      const c = suite.slice(5), l = LETTRES[c], o = await pret().then(() => p.evaluate((x) => window.tournee.lettre(x), l))
      await p.touchscreen.tap(o.x, o.y)
      await p.waitForFunction((x) => window.tournee.etat().choisie === x, l, { timeout: 10000 })
      await p.waitForTimeout(1200)
      await toucher(suite)
      await p.waitForSelector('#boite-glisser:not([hidden])', { timeout: 30000 })
      await p.tap('#boite-glisser', { force: true })
      await p.waitForFunction((x) => !window.tournee.etat().sacoche.includes(x), l, { timeout: 60000 })
    } else {
      await toucher(suite)
      await p.waitForFunction((l) => window.tournee.etat().lieu === l, suite, { timeout: 60000 })
    }
    await p.waitForFunction((z) => window.tournee.etat().lieu !== 'village.rue-de-mirabou' || window.tournee.plumeSol().z > z + 0.5, BARRIERE, { timeout: 30000 }).catch(() => {})
    const t = await p.evaluate(() => { cancelAnimationFrame(window.__ti); return window.__t })
    const passe = []
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1], c = t[i]
      if ((a.z - BARRIERE) * (c.z - BARRIERE) < 0) passe.push({ x: a.x + ((c.x - a.x) * (BARRIERE - a.z)) / (c.z - a.z), y: (a.y + c.y) / 2 })
    }
    const mal = passe.filter((q) => Math.abs(q.x) > OUVERT && Math.abs(q.x) < LARGE)
    const dehors = t.at(-1).z > BARRIERE
    if (mal.length || !dehors) rate++
    console.log(`${heros}, lettre du tilleul puis ${suite} : ${mal.length ? 'À TRAVERS LA BARRIÈRE' : dehors ? 'par le portillon' : 'jamais sortie'} (${passe.map((q) => `x ${q.x.toFixed(2)}, à ${q.y.toFixed(2)} m du sol`).join(' ; ')})`)
    fs.writeFileSync(`${dossier}/${heros}-${suite.replace(/\W/g, '-')}.json`, JSON.stringify(t))
    await ctx.close()
  }
  await b.close()
  if (rate) { console.error(`${rate} défaut(s)`); process.exit(1) }
  console.log('OK')
  process.exit(0)
})().catch((e) => { console.error(e); process.exit(1) })
