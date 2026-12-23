// Le robot du départ d'essai `#livrer` (23/12) : jouer.html#tableau=tournee&seulement&livrer s'ouvre dans la rue de Mirabou, les
// trois lettres de Barnabé en main. Il touche chaque enveloppe, va à sa boîte (flèches comprises), la lit et y glisse la
// lettre, au doigt sur un téléphone couché ; à la fin, ce que le navigateur gardait (partie, jeux, sauvegarde) n'a pas bougé.
// Usage : [CHROMIUM=…] node outils/jouer-livrer.cjs [--lien dossier ou adresse] [--captures dossier]
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const args = process.argv.slice(2), val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/livrer'), lien = val('--lien', __dirname + '/../apercus/prologue')
const BOITES = { 'lettre.l1': 'mila', 'lettre.l2': 'lucien', 'lettre.l3': 'hector' }
fs.mkdirSync(dossier, { recursive: true })
;(async () => {
  const base = /^https?:/.test(lien) ? lien : require('./serveur.cjs').servir(lien).base
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await (await b.newContext({ ...devices['Pixel 7 landscape'], deviceScaleFactor: 1 })).newPage(), fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const verif = (c, m) => { if (!c) throw new Error(m) }
  await p.goto(base + 'lien.json')
  await p.evaluate(() => { localStorage.setItem('plume.aventure.reprise.essai', 'PARTIE'); localStorage.setItem('temoin', 'x') })
  const garde = () => p.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))
  const avant = await garde()
  await p.goto(base + 'jouer.html#tableau=tournee&seulement&livrer&muet')
  await p.waitForSelector('#aller:not([disabled])', { timeout: 120000 })
  await p.tap('#aller', { force: true })               // (le bouton bat doucement : jamais « stable »)
  const f = p.frames().find((x) => x.url().includes('tournee.html'))
  const etat = () => f.evaluate(() => window.tournee.etat())
  const pret = async () => { await f.waitForFunction(() => window.tournee?.etat().pret, null, { timeout: 120000 }); verif(!fautes.length, fautes.join(' | ')); return etat() }
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${++n}-${nom}.jpg`, quality: 85, type: 'jpeg' })
  let e = await pret()
  await p.waitForTimeout(2500)
  await capture('depart')
  verif(e.lieu === 'village.rue-de-mirabou', 'pas dans la rue : ' + e.lieu)
  verif(e.sacoche.filter((x) => x.startsWith('lettre.')).sort().join() === Object.keys(BOITES).join(), 'en main : ' + e.sacoche)
  for (const [l, c] of Object.entries(BOITES)) {
    e = await pret()
    if (e.choisie !== l) { const o = await f.evaluate((x) => window.tournee.lettre(x), l); await p.touchscreen.tap(o.x, o.y); await p.waitForTimeout(1200) }
    let o = null
    for (let k = 0; !o && k < 14; k++) {
      o = await f.evaluate((x) => window.tournee.ou(x), `lire:${c}`)
      if (o) { await p.waitForTimeout(300); o = await f.evaluate((x) => window.tournee.ou(x), `lire:${c}`); break }
      const fl = k < 7 ? '#longer-g' : '#longer-d'
      if (await f.$eval(fl, (x) => !x.hidden && !x.disabled)) await f.tap(fl, { force: true })
      await p.waitForTimeout(1100)
    }
    verif(o, `la boîte de ${c} n'est pas dans l'image`)
    await capture('avant-' + c)
    await p.touchscreen.tap(o.x, o.y)
    await f.waitForFunction((x) => window.tournee.etat().boite?.lue === x, c, { timeout: 20000 })
    await f.waitForSelector('#boite-glisser:not([hidden])', { timeout: 10000 })
    await capture('lue-' + c)
    await f.tap('#boite-glisser', { force: true })
    await f.waitForFunction((x) => !window.tournee.etat().sacoche.includes(x), l, { timeout: 60000 })
    console.log(`${l} glissée chez ${c}`)
  }
  await pret()
  await capture('fini')
  verif((await garde()) === avant, 'ce que le navigateur gardait a changé : ' + await garde())
  console.log('OK : trois lettres livrées, rien de gardé')
  process.exit(0)
})().catch((e) => { console.error(e); process.exit(1) })
