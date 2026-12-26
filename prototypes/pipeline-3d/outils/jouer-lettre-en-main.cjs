// Le robot des lettres données en main propre (Jérémie, 26/12 : « personnage ou boîte aux lettres »), page dist-tournee, départ
// `#livrer`, au doigt sur un téléphone couché : la lettre de Mila tendue à Lucie (elle dit d'abord son nom, puis « Ce n'est pas
// pour moi »), puis chaque lettre donnée à la bonne personne en la touchant.
// Usage : node outils/jouer-lettre-en-main.cjs [--captures dossier] [--vite 4]
const { devices } = require('playwright')
const { val, verif, lancerNavigateur } = require('./robot.cjs')
const path = require('node:path')
const fs = require('node:fs')
const dossier = val('--captures', '/tmp/lettre-en-main')
fs.mkdirSync(dossier, { recursive: true })
let p
;(async () => {
  const b = await lancerNavigateur()
  p = await (await b.newContext({ ...devices['Pixel 7 landscape'], deviceScaleFactor: 1 })).newPage()
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  await require('./sonde.cjs')(p, 'lettre-en-main')
  await p.goto(`${require('./heros.cjs').adresse('tournee', path.resolve(__dirname, '../dist-tournee/tournee.html'))}#livrer&sans-annexes&muet&calme&vite=${val('--vite', '4')}`)
  const etat = () => p.evaluate(() => window.tournee.etat())
  const pret = async () => { await p.waitForFunction(() => window.tournee?.etat().pret, null, { timeout: 90000 }); verif(!fautes.length, fautes.join(' | ')); return etat() }
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${++n}-${nom}.jpg`, quality: 85, type: 'jpeg' })
  const choisir = async (l) => {
    if ((await pret()).choisie === l) return
    const o = await p.evaluate((x) => window.tournee.lettre(x), l)
    await p.touchscreen.tap(o.x, o.y)
    await p.waitForFunction((x) => window.tournee.etat().choisie === x, l, { timeout: 5000 })
    await p.waitForTimeout(900)
  }
  // Toucher quelqu'un, à la tête ; de près, longer la rue jusqu'à le voir.
  const toucher = async (c) => {
    await pret()
    const ou = () => p.evaluate((x) => { const q = window.tournee.aLEcran(x); return q && Math.abs(q.x) < 0.85 && Math.abs(q.y) < 0.8 ? { x: ((q.x + 1) / 2) * innerWidth, y: ((1 - q.y) / 2) * innerHeight + 6 } : null }, c)
    let o = await ou()
    for (let k = 0; !o && k < 14; k++) {
      const fl = k < 7 ? '#longer-g' : '#longer-d'
      if (await p.$eval(fl, (x) => !x.hidden && !x.disabled)) { await p.tap(fl, { force: true }); await p.waitForTimeout(900) }
      o = await ou()
    }
    verif(o, `${c} n'est pas dans l'image`)
    await p.touchscreen.tap(o.x, o.y)
  }
  const dit = (x) => p.waitForFunction((y) => window.tournee.etat().journal.some((l) => l.includes(y)), x, { timeout: 20000 })
  await choisir('lettre.l1')
  await toucher('lucie'); await dit('moi, c’est Lucie')
  verif((await etat()).choisie === 'lettre.l1', 'la lettre n’est plus en main après le nom')
  await toucher('lucie'); await dit('Ce n’est pas pour moi')
  verif((await pret()).sacoche.includes('lettre.l1'), 'la lettre refusée est perdue')
  for (const [l, c] of [['lettre.l1', 'mila'], ['lettre.l2', 'lucien'], ['lettre.l3', 'hector']]) {
    await choisir(l)
    await capture('avant-' + c)
    await toucher(c)
    const v = await (await p.waitForFunction(() => { const x = window.tournee.tendue(); return x && x.t > 0.8 && x }, null, { timeout: 30000 })).jsonValue()
    await capture('donne-' + c)
    console.log(c, JSON.stringify(v))
    verif(v.qui === c, `donnée à ${v.qui}`)
    const e = await pret()
    verif(!e.sacoche.includes(l), `${l} est encore dans la sacoche`)
    await p.waitForTimeout(900)
    const reste = e.sacoche.some((x) => x.startsWith('lettre.'))
    verif(await p.$eval('#large', (x) => x.hidden) !== reste, reste ? 'on ne reste pas près des boîtes' : 'on reste près des boîtes')
  }
  await capture('fini')
  console.log('OK : trois lettres données en main')
  await b.close()
})().catch(async (e) => {
  console.error(e)
  await p?.screenshot({ path: `${dossier}/panne.jpg`, type: 'jpeg' }).catch(() => {})
  console.error(await p?.evaluate(() => JSON.stringify(window.tournee?.etat())).catch(() => ''))
  process.exit(1)
})
