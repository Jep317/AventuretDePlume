// Le robot des textes à relire (23/12, src/a-relire.ts), sur un téléphone couché à encoche, dans la page qui enchaîne :
// il laisse l'enfant chercher sans rien toucher ; Plume doit rappeler que le texte se relit, son bouton allumé, sans que la
// bulle ni les ronds du coin le couvrent ; il touche le bouton PENDANT qu'elle parle, lit, revient, et peut encore jouer.
//   mot    : la tournée, les trois lettres de la rue remises (#livrer), puis le mot de Margot ;
//   notice : le pont, voie A, devant les planches ; liste : le barrage, devant les fagots ; plan : les places du barrage.
// Usage : [CHROMIUM=…] node outils/jouer-a-relire.cjs mot|notice|liste|plan [--lien dossier] [--captures dossier] [--taille 915x412]
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const args = process.argv.slice(2), val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const quoi = args[0], dossier = val('--captures', '/tmp/a-relire'), lien = val('--lien', __dirname + '/../apercus/prologue')
const [width, height] = val('--taille', '915x412').split('x').map(Number)
const BOITES = { 'lettre.l1': 'mila', 'lettre.l2': 'lucien', 'lettre.l3': 'hector' }
const mot = quoi === 'mot', page = mot ? 'tournee' : 'pont', bouton = mot ? '#mot-btn' : '#relire', lu = mot ? '#continuer' : '#j-ai-lu'
fs.mkdirSync(dossier, { recursive: true })
;(async () => {
  const s = require('./serveur.cjs').servir(lien)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await (await b.newContext({ ...devices['Pixel 7 landscape'], viewport: { width, height }, deviceScaleFactor: 1 })).newPage(), fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const verif = (c, m) => { if (!c) throw new Error(m) }
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${quoi}-${++n}-${nom}.jpg`, quality: 85, type: 'jpeg' })
  try {
    await p.goto(`${s.base}/jouer.html#tableau=${page}&seulement&muet&sans-annexes&rappel=8&vite=${mot ? 2 : 6}${mot ? '&livrer' : ''}`.replace(/([^:])\/\//g, '$1/'))
    await p.waitForSelector('#aller:not([disabled])', { timeout: 120000 })
    // L'encoche, à gauche : le cadre du tableau ne la connaît pas, la page qui enchaîne si (et ses trois ronds sont là).
    await p.addStyleTag({ content: '#outils { left: 44px !important; bottom: 21px !important; }' })
    await p.evaluate(() => { document.querySelector('#ambiance').hidden = false })
    await p.tap('#aller', { force: true })
    const f = p.frames().find((x) => x.url().includes(`${page}.html`))
    const etat = () => f.evaluate((g) => window[g].etat(), page)
    const pret = async () => { await f.waitForFunction((g) => window[g]?.etat().pret, page, { timeout: 120000 }); verif(!fautes.length, fautes.join(' | ')); return etat() }
    const toucher = async (vers) => {
      await pret(); await p.waitForTimeout(500)
      const o = await f.evaluate(([g, v]) => window[g].ou(v), [page, vers])
      verif(o, `« ${vers} » n'est pas dans l'image`)
      await p.touchscreen.tap(o.x, o.y)
    }
    if (mot) {
      for (const [l, c] of Object.entries(BOITES)) {
        const e = await pret()
        if (e.choisie !== l) { const o = await f.evaluate((x) => window.tournee.lettre(x), l); await p.touchscreen.tap(o.x, o.y); await p.waitForTimeout(1000) }
        let o = null
        for (let k = 0; !o && k < 14; k++) {
          o = await f.evaluate((x) => window.tournee.ou(x), `lire:${c}`)
          if (o) { await p.waitForTimeout(300); o = await f.evaluate((x) => window.tournee.ou(x), `lire:${c}`); break }
          const fl = k < 7 ? '#longer-g' : '#longer-d'
          if (await f.$eval(fl, (x) => !x.hidden && !x.disabled)) await f.tap(fl, { force: true })
          await p.waitForTimeout(900)
        }
        verif(o, `la boîte de ${c} n'est pas dans l'image`)
        await p.touchscreen.tap(o.x, o.y)
        await f.waitForFunction((x) => window.tournee.etat().boite?.lue === x, c, { timeout: 15000 })
        await f.tap('#boite-glisser', { force: true })
        await f.waitForFunction((x) => !window.tournee.etat().sacoche.includes(x), l, { timeout: 40000 })
      }
    } else {
      // (Les gestes d'avant le choix : ceux du robot du pont.)
      const lire = async () => { await f.waitForFunction(() => window.pont.etat().lecture, null, { timeout: 120000 }); await f.tap(lu, { force: true }) }
      await toucher((await pret()).ouverts.includes('jouer:la-dispute') ? 'jouer:la-dispute' : 'choix')
      await f.waitForFunction(() => window.pont.etat().choix.length > 0, null, { timeout: 120000 })
      await p.waitForTimeout(300)
      await capture('choix')
      await f.tap(`#choix-voie button[data-vers="${quoi === 'notice' ? 'jouer:lire-la-notice' : 'aller:riviere.hutte'}"]`, { force: true })
      await lire()
      if (quoi === 'plan') {
        for (const x of await f.evaluate(() => window.pont.bons())) { await toucher('fagot:' + x); await f.waitForFunction(() => !window.pont.etat().pret) }
        await toucher('jouer:le-plan-du-barrage')
        await lire()
      }
    }
    await pret()
    const avant = await etat()
    // Il cherche, sans rien toucher : le rappel vient, le bouton s'allume.
    // (Un autre but peut l'allumer avant : on attend la phrase.)
    await f.waitForFunction((b) => /touche ici/.test(document.querySelector('#dit').textContent) && !document.querySelector('#bulle').hidden && document.querySelector(b).classList.contains('a-relire'), bouton, { timeout: 90000 })
    await p.waitForTimeout(700)
    await capture('rappel')
    // Rien ne couvre le bouton : ni la bulle, ni les ronds de la page qui enchaîne.
    const r = await f.$eval(bouton, (x) => { const { left, right, top, bottom } = x.getBoundingClientRect(); return { left, right, top, bottom } })
    const autres = [...(await f.$$eval('#bulle:not([hidden]), #sacoche:not([hidden]), #revenir-de-pres:not([hidden])', (l) => l.map((x) => { const { left, right, top, bottom } = x.getBoundingClientRect(); return { nom: x.id, left, right, top, bottom } }))),
      ...(await p.$$eval('#outils button:not([hidden])', (l) => l.map((x) => { const { left, right, top, bottom } = x.getBoundingClientRect(); return { nom: x.id, left, right, top, bottom } })))]
    for (const a of autres) verif(a.right <= r.left || a.left >= r.right || a.bottom <= r.top || a.top >= r.bottom, `${bouton} et #${a.nom} se couvrent : ${JSON.stringify([r, a])}`)
    verif(r.left >= 0 && r.right <= width && r.bottom <= height, 'le bouton sort de l\'écran')
    await p.touchscreen.tap((r.left + r.right) / 2, (r.top + r.bottom) / 2)
    await f.waitForSelector(lu, { state: 'visible', timeout: 15000 })
    verif(!(await f.$(`${bouton}.a-relire`)), 'le bouton reste allumé pendant la lecture')
    await p.waitForTimeout(500)
    await capture('relu')
    await f.tap(lu, { force: true })
    const apres = await pret()
    await p.waitForTimeout(1500)
    await capture('apres')
    verif(apres.ouverts.join() === avant.ouverts.join(), `on ne peut plus toucher la même chose : ${avant.ouverts} puis ${apres.ouverts}`)
    const cible = apres.ouverts.find((v) => /^(planche|fagot|place):/.test(v))
    if (cible) { await toucher(cible); await f.waitForFunction(() => !window.pont.etat().pret, null, { timeout: 8000 }) }
    verif(!fautes.length, fautes.join(' | '))
    console.log(`${quoi} : rappel dit, bouton allumé et libre (${Math.round(r.left)} à ${Math.round(r.right)}, ronds jusqu'à ${Math.round(Math.max(...autres.filter((a) => /maison|plein|ambiance/.test(a.nom)).map((a) => a.right)))}), relu, on rejoue`)
  } catch (e) { await capture('echec').catch(() => {}); console.error(`${quoi} ROUGE : ${e.message}`); process.exitCode = 1 }
  await b.close(); s.fermer()
})()
