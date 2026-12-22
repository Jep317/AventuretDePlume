// Une partie gardée par mascotte (src/jouer.ts) : on commence avec Pistache, on finit deux tableaux (message de fin simulé),
// on revient : « Continuer » reprend au bon tableau ; Boulon commence au début ; « Recommencer » ne perd rien tout de suite.
// Usage : [CHROMIUM=…] node outils/reprise.cjs [dossier d'images]
const { chromium } = require('playwright')
const path = require('node:path'), fs = require('node:fs')
;(async () => {
  const but = process.argv[2] ?? '/tmp/reprise'; fs.mkdirSync(but, { recursive: true })
  const s = require('./serveur.cjs').servir(path.join(__dirname, '../apercus/prologue'))
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 } })
  const fautes = []
  const ouvrir = async (heros) => {
    const p = await ctx.newPage()
    p.on('pageerror', (e) => fautes.push(`${heros} : ${e}`))
    await p.goto(`${s.base}jouer.html#muet&heros=${heros}`)
    return p
  }
  const pret = (p) => p.waitForFunction(() => window.prologue.etat().pret, null, { timeout: 120000 }).then(() => p.evaluate(() => ({ ...window.prologue.etat(), titre: document.querySelector('.titre').textContent, debut: !!document.querySelector('#du-debut') })))
  const verif = (c, quoi, e) => { if (!c) throw new Error('RATÉ : ' + quoi + ' ' + JSON.stringify(e)); console.log('OK ' + quoi) }
  const finir = (p, suite) => p.evaluate((x) => { const f = document.querySelector('#scene iframe').contentWindow; f.eval(`parent.postMessage({ plume: true, fin: true, suite: ${JSON.stringify(x)} }, '*')`) }, suite)
  const attendre = (p, page) => p.waitForFunction((x) => { const e = window.prologue.etat(); return e.page.startsWith(x) && e.pret }, page, { timeout: 120000 })
  let p = await ouvrir('pistache'), e = await pret(p)
  verif(e.page === 'arrivee.html' && !e.debut && e.titre === 'Les aventures de Pistache', 'Pistache commence au début', e)
  await p.click('#aller', { force: true })
  await finir(p); await attendre(p, 'tri'); await p.waitForTimeout(500)
  await finir(p); await attendre(p, 'tournee'); await p.click('#aller', { force: true })
  await finir(p); await attendre(p, 'pont'); await p.waitForTimeout(500)
  await finir(p, { vers: 'rive-est', arrivee: 'radeau', voie: 'firmin', plan: '1' }); await attendre(p, 'rive-est'); await p.click('#aller', { force: true })
  await p.waitForTimeout(500); await p.close()
  p = await ouvrir('pistache'); e = await pret(p)
  await p.screenshot({ path: but + '/continuer.jpg', type: 'jpeg' })
  verif(e.page === 'rive-est.html#arrivee=radeau' && e.debut && /Continuer/.test(e.bouton), 'Pistache continue à la rive est, venue en radeau', e)
  await p.click('#aller', { force: true }); await finir(p, { vers: 'nuit' }); await attendre(p, 'nuit')
  e = await p.evaluate(() => window.prologue.etat())
  verif(e.page === 'nuit.html#voie=B', 'la suite se souvient de la voie de la rivière', e); await p.close()
  p = await ouvrir('boulon'); e = await pret(p)
  verif(e.page === 'arrivee.html' && !e.debut, 'Boulon commence au début', e); await p.close()
  p = await ouvrir('pistache'); await pret(p); await p.click('#du-debut'); await attendre(p, 'arrivee')
  await p.click('#aller', { force: true }); await p.waitForTimeout(500); await p.close()
  p = await ouvrir('pistache'); e = await pret(p)
  verif(e.debut && e.page.startsWith('rive-est'), '« Recommencer » par erreur : la partie est toujours là', e)
  verif(!fautes.length, 'aucune erreur dans la page', fautes)
  await b.close(); s.fermer(); process.exit(0)
})().catch((e) => { console.log(String(e)); process.exit(1) })
