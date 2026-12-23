// Le robot du départ d'essai `#livrer` (23/12) : jouer.html#tableau=tournee&seulement&livrer s'ouvre dans la rue de Mirabou, les
// trois lettres de Barnabé en main. Il touche chaque enveloppe, va à sa boîte (flèches comprises) et la touche :
// la lettre y est glissée, au doigt sur un téléphone couché (d'abord deux mauvaises boîtes, pour que les cinq habitants répondent). Qui répond est
// dans l'image ; on reste près des boîtes tant qu'il reste une lettre ; l'indice de l'arbre vient après la dernière. À la fin, ce que le navigateur gardait (partie, jeux, sauvegarde) n'a pas bougé.
// Usage : [CHROMIUM=…] node outils/jouer-livrer.cjs [--lien dossier ou adresse] [--captures dossier] (HEROS=pistache… : une autre mascotte, outils/heros.cjs)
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
  await require('./heros.cjs').choisir(p)
  await p.goto(base + 'lien.json')
  await p.evaluate(() => { localStorage.setItem('plume.aventure.reprise.essai', 'PARTIE'); localStorage.setItem('temoin', 'x') })
  const garde = () => p.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))
  const avant = await garde()
  await p.goto(base + 'jouer.html#tableau=tournee&seulement&livrer&muet&vite=' + val('--vite', '3'))
  await p.waitForSelector('#aller:not([disabled])', { timeout: 120000 })
  await p.tap('#aller', { force: true })               // (le bouton bat doucement : jamais « stable »)
  const f = p.frames().find((x) => x.url().includes('tournee.html'))
  const etat = () => f.evaluate(() => window.tournee.etat())
  const pret = async () => { await f.waitForFunction(() => window.tournee?.etat().pret, null, { timeout: 120000 }); verif(!fautes.length, fautes.join(' | ')); return etat() }
  let n = 0, boites = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${++n}-${nom}.jpg`, quality: 85, type: 'jpeg' })
  let e = await pret()
  await p.waitForTimeout(2500)
  await capture('depart')
  verif(e.lieu === 'village.rue-de-mirabou', 'pas dans la rue : ' + e.lieu)
  verif(e.sacoche.filter((x) => x.startsWith('lettre.')).sort().join() === Object.keys(BOITES).join(), 'en main : ' + e.sacoche)
  const ARBRE = 'quelque chose dans l’arbre'
  const dit = (e, x) => e.journal.filter((y) => y.includes(x)).length
  const essais = [['lettre.l1', 'milo'], ['lettre.l1', 'lucie'], ...Object.entries(BOITES)]
  for (const [l, c] of essais) {
    const bonne = BOITES[l] === c
    e = await pret()
    verif(!dit(e, ARBRE), 'l’indice de l’arbre est dit avant la dernière lettre')
    if (!boites) verif(!dit(e, 'touche la boîte') && !dit(e, 'dans ma sacoche'), 'comment donner une lettre est dit avant d’être devant une boîte')
    const prendre = async () => { const o = await f.evaluate((x) => window.tournee.lettre(x), l); await p.touchscreen.tap(o.x, o.y); await f.waitForFunction((x) => window.tournee.etat().choisie === x, l, { timeout: 5000 }) }
    // La première fois comme un enfant : il lit d'abord la boîte de près, on lui dit quoi faire, il touche la lettre, puis la
    // boîte. Ensuite : la lettre, puis la boîte, sans la lire.
    const lireDabord = !boites
    if (!lireDabord && e.choisie !== l) { await prendre(); await p.waitForTimeout(1200) }
    let o = null
    for (let k = 0; !o && k < 14; k++) {
      o = await f.evaluate((x) => window.tournee.ou(x), `lire:${c}`)
      if (o) { await p.waitForTimeout(300); o = await f.evaluate((x) => window.tournee.ou(x), `lire:${c}`); break }
      const fl = k < 7 ? '#longer-g' : '#longer-d'
      if (await f.$eval(fl, (x) => !x.hidden && !x.disabled)) await f.tap(fl, { force: true })
      await p.waitForTimeout(1100)
    }
    verif(o, `la boîte de ${c} n'est pas dans l'image`)
    if (!boites++) {
      // De près, aucun rond doré (Jérémie, 23/12) ; « Voir toute la rue » le ramène ; puis de nouveau de près.
      const ronds = (k) => f.waitForFunction((k) => window.tournee.reperes().length === k, k, { timeout: 15000 }).catch(() => { throw new Error(`il fallait ${k} rond doré`) })
      await ronds(0)
      await f.tap('#large', { force: true })
      await ronds(1)
      await p.waitForTimeout(1200)
      await capture('toute-la-rue')
      await f.tap('#longer-g', { force: true })
      await ronds(0)
      await p.waitForTimeout(1200)
      let vers = '#longer-g'
      for (o = null; !o;) { o = await f.evaluate((x) => window.tournee.ou(x), `lire:${c}`); if (!o) { const g = await f.$eval('#longer-g', (x) => x.disabled); vers = g ? '#longer-d' : vers; await f.tap(vers, { force: true }); await p.waitForTimeout(1200) } }
    }
    await capture('avant-' + c)
    await p.touchscreen.tap(o.x, o.y)
    if (lireDabord) {
      await f.waitForFunction((x) => window.tournee.etat().boite?.lue === x, c, { timeout: 20000 })
      await f.waitForFunction(() => window.tournee.etat().journal.some((x) => x.includes('Touche la lettre, puis touche la boîte')), null, { timeout: 15000 }).catch(() => { throw new Error('devant la boîte : comment y glisser une lettre n’est pas dit') })
      await capture('lue-' + c)
      verif(await f.evaluate(() => { const r = (x) => document.querySelector(x).getBoundingClientRect(), a = r('#bulle'), b = r('#lecture-pres'); return !a.width || a.right < b.left || a.bottom < b.top || b.bottom < a.top }), 'le panneau de la boîte couvre la bulle')
      verif(!(await f.$eval('#boite-glisser', (x) => !x.hidden)), 'le bouton « Glisser » est encore là')
      await prendre()
      const m = p.viewportSize()
      await p.touchscreen.tap(m.width / 2, m.height * 0.6)
    }
    // La mascotte met l'enveloppe dans la fente, dans l'image, la main dessus.
    const v = await (await f.waitForFunction(() => { const x = window.tournee.enveloppe(); return x?.visible && x.t > 1 && x }, null, { timeout: 40000 })).jsonValue()
    await capture('glisse-' + c)
    verif(Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.8 && v.main < 0.25, `${c} : l'enveloppe est hors de l'image ou loin de la main (${JSON.stringify(v)})`)
    // La réponse de l'habitant : lui et la mascotte dans l'image.
    await f.waitForFunction((x) => { const e = window.tournee.etat(); return !e.pret && !e.boite && e.bulle && document.querySelector('#qui')?.textContent.toLowerCase().includes(x) }, c, { timeout: 60000 })
    const q = await f.evaluate((x) => ({ lui: window.tournee.aLEcran(x), plume: window.tournee.aLEcran('plume'), oeil: window.tournee.vue().la }), c)
    await capture('repond-' + c)
    console.log(c, JSON.stringify(q))
    for (const [k, v] of Object.entries({ lui: q.lui, plume: q.plume })) verif(v && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95, `${c} répond : ${k} hors de l'image (${JSON.stringify(v)})`)
    // La mascotte n'est pas entre l'œil et qui parle (vu de dessus : à moins de 0,4 m de la ligne du regard).
    const [ox, , oz] = q.oeil, [hx, , hz] = q.lui.la, [px, , pz] = q.plume.la, dx = hx - ox, dz = hz - oz
    const k = Math.min(1, Math.max(0, ((px - ox) * dx + (pz - oz) * dz) / (dx * dx + dz * dz))), ecart = Math.hypot(ox + k * dx - px, oz + k * dz - pz)
    verif(ecart > 0.4, `${c} répond, caché par la mascotte (${ecart.toFixed(2)} m)`)
    e = await pret()
    verif(e.sacoche.includes(l) !== bonne, `${l} chez ${c} : la sacoche n'est pas juste`)
    await p.waitForTimeout(1500)
    // Encore une lettre : on reste de près (« Voir toute la rue » est proposé) ; tout est donné : le plan large.
    const reste = e.sacoche.some((x) => x.startsWith('lettre.'))
    verif(await f.$eval('#large', (x) => x.hidden) !== reste, reste ? `après ${c}, on ne reste pas près des boîtes` : 'tout est donné, et on reste près des boîtes')
    await capture('apres-' + c)
    console.log(`${l} glissée chez ${c}`)
  }
  e = await pret()
  await capture('fini')
  verif(dit(e, ARBRE) === 1, `l’indice de l’arbre dit ${dit(e, ARBRE)} fois après la dernière lettre`)
  verif((await garde()) === avant, 'ce que le navigateur gardait a changé : ' + await garde())
  console.log('OK : trois lettres livrées, rien de gardé')
  process.exit(0)
})().catch((e) => { console.error(e); process.exit(1) })
