// L'ordre de ce que Plume dit au début de la tournée (Jérémie, 23/12), AVEC les jeux annexes : à la poste, l'horloge à
// oiseau d'abord, « Touche la porte » en dernier ; dans la rue, devant les boîtes de près (◀ ▶), « Touche une boîte »
// se redit tant qu'aucune n'a été lue, puis plus.
// Usage : CHROMIUM=… node outils/jouer-tournee-ordre.cjs [--captures dossier]   (page : PAGE=tournee npx vite build)
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const i = process.argv.indexOf('--captures'), dossier = i > 0 ? process.argv[i + 1] : '/tmp/tournee-ordre'
fs.mkdirSync(dossier, { recursive: true })
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await (await b.newContext({ ...devices['Pixel 7 landscape'] })).newPage()
  p.on('pageerror', (e) => { console.error(e); process.exit(1) })
  const verif = (c, m) => { if (!c) throw new Error(m) }
  const etat = () => p.evaluate(() => window.tournee.etat())
  const pret = async () => { await p.waitForFunction(() => window.tournee.etat().pret, null, { timeout: 120000 }); return etat() }
  const dites = async (t) => (await etat()).journal.filter((l) => l.includes(t)).length
  const attendreDit = (t, n) => p.waitForFunction(([x, k]) => window.tournee.etat().journal.filter((l) => l.includes(x)).length >= k, [t, n], { timeout: 30000 }).catch(() => { throw new Error(`« ${t} » : pas dit ${n} fois`) })
  const toucher = async (vers) => {
    await pret(); await p.waitForTimeout(500)
    const o = await p.evaluate((x) => window.tournee.ou(x), vers)
    verif(o, `${vers} n'est pas dans l'écran`)
    await p.mouse.click(o.x, o.y)
    await p.waitForFunction(() => !window.tournee.etat().pret, null, { timeout: 8000 })
  }
  // (`#calme` : aucune relance au temps, pour compter seulement ce qui se dit de soi-même.)
  await p.goto('file://' + path.resolve(__dirname, '../dist-tournee/tournee.html') + '#vite=6&muet&calme')
  await p.waitForFunction(() => window.tournee?.etat().lecture, null, { timeout: 240000 })
  await p.click('#continuer', { force: true })
  await attendreDit('Touche la porte', 1)
  let j = (await pret()).journal.filter((l) => / : /.test(l))
  const porte = j.findIndex((l) => l.includes('Touche la porte')), oiseau = j.findIndex((l) => /horloge|oiseau|coucou/i.test(l) && !/^passage/.test(l))
  const margot = j.findIndex((l) => l.includes('Je ne peux pas m’arrêter'))
  console.log(j.join('\n'))
  verif(margot === oiseau + 2, 'la poste : Margot n’arrive pas juste après la remarque sur l’horloge')
  verif(oiseau >= 0 && oiseau < porte, 'la poste : l’horloge n’est pas présentée avant « Touche la porte »')
  await p.waitForTimeout(2500)
  verif((await etat()).pret, 'la poste : autre chose commence après « Touche la porte »')
  await p.screenshot({ path: `${dossier}/poste.png` })
  await toucher('village.place')
  await toucher('village.rue-de-mirabou')
  const T = 'Touche une boîte pour lire son nom'
  await attendreDit(T, 1)
  await pret(); await p.waitForTimeout(4000)
  const n = await dites(T)
  await p.click('#longer-g')
  await attendreDit(T, n + 1)
  await p.waitForTimeout(2500)                                // la caméra finit d'arriver
  await p.screenshot({ path: `${dossier}/boites-de-pres.png` })
  // Une boîte lue : l'enfant sait, on ne le redit plus en s'approchant.
  // (Hector cache la sienne : on glisse jusqu'à la suivante.)
  await p.click('#longer-g'); await p.waitForTimeout(2500)
  const o = await p.evaluate(() => { const t = window.tournee; for (const v of ['lire:mila', 'lire:milo', 'lire:lucie', 'lire:lucien']) { const q = t.ou(v); if (q) return q } })
  verif(o, 'aucune boîte dans la vue de près')
  await p.mouse.click(o.x, o.y)
  await p.waitForFunction(() => window.tournee.etat().boite, null, { timeout: 15000 })
  await p.waitForTimeout(400)
  await p.click('#boite-revenir')
  await pret(); await p.waitForTimeout(800)
  const m = await dites(T)
  if (await p.$eval('#large', (x) => !x.hidden)) { await p.click('#large'); await p.waitForTimeout(1500) }
  await p.click('#longer-d'); await p.waitForTimeout(3000)
  verif(await dites(T) === m, 'la rue : redit alors qu’une boîte a été lue')
  console.log('OK')
  await b.close()
})().catch((e) => { console.error(e); process.exit(1) })
