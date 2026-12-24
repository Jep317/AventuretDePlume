// Robot de la pomme de Lucie à l'alpage (Jérémie, 24/12) : elle n'a rien d'une enveloppe ; la toucher (ou toucher
// Chevrette, --chevrette) dit d'où elle vient, puis montre Chevrette et la pierre plate ; la pomme donnée, le but d'avant
// est redit. --rappel : on donne d'abord la lettre et on lit le mot ; Plume parle alors de la pomme d'elle-même.
// Usage : CHROMIUM=… node outils/jouer-pomme.cjs [dossier du lien] [--chevrette] [--rappel] [--taille 915x412] [--doigt] [--captures dossier]
const { chromium } = require('playwright')
const path = require('node:path'), fs = require('node:fs')
const args = process.argv.slice(2), a = (n) => args.includes(n), val = (n, d) => (a(n) ? args[args.indexOf(n) + 1] : d)
const dossier = path.resolve(args.find((x, i) => !x.startsWith('--') && !['--taille', '--captures'].includes(args[i - 1])) ?? path.join(__dirname, '../apercus/prologue'))
const [width, height] = val('--taille', '1280x720').split('x').map(Number), captures = val('--captures', null)
if (captures) fs.mkdirSync(captures, { recursive: true })
;(async () => {
  const s = require('./serveur.cjs').servir(dossier)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width, height }, hasTouch: a('--doigt') })
  const fautes = []
  p.on('pageerror', (e) => fautes.push(e.message))
  const photo = async (nom) => { if (captures) await p.screenshot({ path: `${captures}/${nom}.jpg`, type: 'jpeg', quality: 80 }) }
  const verifier = (ok, quoi, e) => { if (!ok) throw new Error(`${quoi} : ${JSON.stringify(e)}`) }
  await p.goto(`${s.base}jouer.html#depart=alpage&muet&vite=8&sans-annexes`)
  await p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 90000 })
  await p.click('#aller', { force: true })
  const cadre = async (nom) => { for (let i = 0; i < 240; i++) { const f = p.frames().find((x) => x.url().includes(`/${nom}`)); if (f) return f; await p.waitForTimeout(250) } throw new Error(`pas de page ${nom}`) }
  const m = await cadre('montagne.html')
  const etat = () => m.evaluate(() => window.montagne.etat())
  const attendre = async (quoi, f) => { let e; for (let i = 0; i < 360; i++) { e = await etat().catch(() => null); if (e && f(e)) return e; await p.waitForTimeout(250) } verifier(false, quoi, { ...e, joues: undefined, sait: undefined }) }
  const libre = (e) => e.attente === 'toucher'
  let e = await attendre('la main à l’alpage', (x) => libre(x) && x.sacoche.includes('pomme'))
  const alpage = await cadre('montagne-alpage.html')
  const taper = ([x, y]) => (a('--doigt') ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
  const ou = async (id) => { for (let i = 0; i < 40; i++) { const q = await alpage.evaluate((x) => window.scene.ou(x), id); if (q && q[0] > 0 && q[1] > 0 && q[0] < width && q[1] < height) return q; await p.waitForTimeout(250) } verifier(false, `${id} à l’écran`, await etat()) }
  const donner = async (id, moment) => {
    if (id) { await m.click(`#sacoche [data-lettre="${id}"]`); await attendre(`${id} choisie`, (x) => x.choisie === id && x.ouverts.includes('gisele')) }
    await p.waitForTimeout(1500)
    await taper(await ou('gisele'))
    for (let i = 0; i < 240; i++) {
      if (await alpage.evaluate(() => !document.querySelector('#lecture-pres').hidden)) await alpage.click('#j-ai-lu').catch(() => {})
      const x = await etat(); if (x.joues[moment] && libre(x)) return x
      await p.waitForTimeout(250)
    }
    verifier(false, moment, await etat())
  }
  const pomme = m.locator('#sacoche [data-lettre="pomme"]')
  verifier(await pomme.evaluate((x) => x.classList.contains('objet') && getComputedStyle(x).backgroundColor === 'rgba(0, 0, 0, 0)' && x.textContent.includes('la pomme')), 'la pomme n’est pas une enveloppe', e)
  await photo('1-arrivee')
  const dit = (x, t) => x.journal.some((l) => l.includes(t))
  if (a('--rappel')) {
    await donner('lettre.gisele', 'livrer.gisele')
    e = await donner(null, 'mot-de-gisele')
    e = await attendre('Plume parle de la pomme', (x) => dit(x, 'Touche la pomme dans ma sacoche') && libre(x))
    await photo('2-rappel')
  }
  if (a('--chevrette')) await taper(await ou('chevrette'))
  else await pomme.click()
  e = await attendre('la pomme choisie, la pierre plate ouverte', (x) => x.choisie === 'pomme' && x.ouverts.includes('pierre-plate') && dit(x, 'Touche la pierre plate'))
  verifier(dit(e, 'la pomme que Lucie m’a donnée') !== a('--rappel'), 'd’où elle vient : dit une seule fois', e)
  await p.waitForTimeout(2500)
  await photo('3-choisie')
  await taper(await ou('pierre-plate'))
  // Le départ « alpage » est fini quand le mot est lu et la pomme donnée (--rappel) : la page s'en va, on garde son dernier état.
  let dernier = e
  for (let i = 0; i < 900; i++) {
    const x = await etat().catch(() => null)
    if (!x) break
    dernier = x
    if (x.joues['la-pomme-de-chevrette'] && libre(x)) break
    await p.waitForTimeout(80)
  }
  e = dernier
  verifier(e.joues['la-pomme-de-chevrette'] && e.chevrette === 'clochette' && !e.possede.includes('pomme') && !e.ouverts.includes('chevrette'), 'Chevrette a la pomme', e)
  const apres = e.journal.slice(e.journal.findIndex((l) => l.includes('la-pomme-de-chevrette :')))
  // (Sans --rappel, la partie commence à l'alpage : aucun but n'a encore été dit.)
  verifier(!a('--rappel') || apres.some((l) => l.includes('Il reste la lettre du professeur')), 'le but d’avant est redit', apres)
  await photo('4-apres')
  verifier(!fautes.length && !e.erreurs.length, 'des erreurs', [...fautes, ...e.erreurs])
  console.log(`OK pomme (${args.filter((x) => x.startsWith('--')).join(' ')})`)
  await b.close(); s.fermer?.(); process.exit(0)
})().catch((e) => { console.error('ÉCHEC', e.message.slice(0, 4000)); process.exit(1) })
