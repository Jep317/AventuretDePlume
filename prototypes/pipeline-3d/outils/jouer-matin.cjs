// Le robot du matin sur la place (23/12) : la mascotte remarque le journal au panneau, l'enfant va le lire ou part au moulin ;
// Margot se pose sur la fontaine et la mascotte vient lui parler, tournée vers elle ; puis le moulin.
// Usage : [HEROS=pistache] [SONDE=dossier] CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-matin.cjs [dossier des pages]
//   [--choix journal|moulin] [--image] (toucher dans l'image, pas les boutons) [--taille 915x412] [--vite 4] [--captures dossier]
const { chromium } = require('playwright')
const { choisir } = require('./heros.cjs')
const fs = require('node:fs')
const args = process.argv.slice(2)
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = args.find((a, i) => !a.startsWith('--') && !['--choix', '--taille', '--captures', '--vite'].includes(args[i - 1])) ?? 'apercus/prologue'
const choix = opt('--choix', 'journal'), captures = opt('--captures', null)
const [width, height] = opt('--taille', '915x412').split('x').map(Number)
if (captures) fs.mkdirSync(captures, { recursive: true })
const verifier = (ok, quoi, plus) => { if (!ok) throw new Error(`${quoi} : ${JSON.stringify(plus)}`); console.log('OK  ' + quoi) }
;(async () => {
  const { serveur } = require('./serveur.cjs').servir(dossier)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width, height } }), fautes = []
  require('./serveur.cjs').surveiller(p, fautes)
  await choisir(p)
  await require('./sonde.cjs')(p, 'matin')
  let n = 0
  const photo = async (nom) => { if (captures) await p.screenshot({ path: `${captures}/${String(++n).padStart(2, '0')}-${nom}.jpg`, type: 'jpeg', quality: 80 }) }
  await p.goto(`http://localhost:${serveur.address().port}/tournee.html#partie&matin&muet&calme&sans-annexes&vite=${opt('--vite', '4')}`)
  const etat = () => p.evaluate(() => window.tournee.etat())
  await p.waitForFunction(() => window.tournee?.etat().journal.some((l) => l.includes('journal tout neuf')), null, { timeout: 240000, polling: 50 })
  await photo('remarque')
  await p.waitForSelector('[data-choix="jouer:gazette-1"]', { timeout: 240000 })
  await p.waitForTimeout(1500)
  await photo('choix')
  const e = await etat()
  verifier(e.ouverts.join() === 'jouer:gazette-1,riviere.rive-ouest', 'le panneau et le chemin du moulin se touchent', e.ouverts)
  const vers = choix === 'journal' ? 'jouer:gazette-1' : 'riviere.rive-ouest'
  // Ce qui se touche dans l'image n'est pas sous un bouton.
  for (const v of e.ouverts) {
    const o = await p.evaluate((x) => window.tournee.ou(x), v)
    verifier(o && (await p.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, o)) === 'CANVAS', `${v} se voit et se touche dans l'image`, o)
  }
  const ou = await p.evaluate((x) => window.tournee.ou(x), vers)
  if (args.includes('--image')) await p.mouse.click(ou.x, ou.y)
  else await p.click(`[data-choix="${vers}"]`, { force: true })
  if (choix === 'journal') {
    // Le trajet passe au large du banc (son milieu en -2,5 ; -0,5) : elle le traversait.
    let pres = Infinity
    while (!(await p.$('.annexe.gazette'))) {
      const o = await p.evaluate(() => window.tournee.plumeSol())
      const dx = o.x + 2.5, dz = o.z + 0.5, u = Math.abs(dx * Math.cos(0.35) - dz * Math.sin(0.35)), v = Math.abs(dx * Math.sin(0.35) + dz * Math.cos(0.35))
      pres = Math.min(pres, Math.hypot(Math.max(0, u - 0.6), Math.max(0, v - 0.2)))
      await p.waitForTimeout(40)
    }
    verifier(pres > 0.25, 'elle contourne le banc', pres)
    await p.waitForSelector('.annexe.gazette', { timeout: 240000 })
    await p.click('.annexe.gazette .vert', { force: true })
    await p.waitForSelector('.carte-image', { timeout: 60000 })
    await p.click('[data-image="pont"]', { force: true })
  }
  await p.waitForFunction(() => window.tournee.etat().journal.some((l) => l.startsWith('Margot : ')), null, { timeout: 240000, polling: 50 })
  await p.waitForTimeout(500)
  await photo('margot')
  const f = await p.evaluate(() => { const o = window.tournee.ouEst('plume'), l = window.tournee.lacet(); return { ...o, lacet: l } })
  // L'écart entre où elle regarde et Margot, sur la margelle (0,4 ; -0,33).
  const ecart = Math.abs(((Math.atan2(0.4 - f.x, -0.33 - f.z) - f.lacet + 3 * Math.PI) % (2 * Math.PI)) - Math.PI)
  verifier(ecart < 0.5, 'la mascotte est tournée vers Margot', { ...f, ecart })
  if (choix === 'journal') {
    await p.waitForFunction(() => { const x = window.tournee.etat(); return x.pret && x.ouverts.join() === 'riviere.rive-ouest' }, null, { timeout: 120000 })
    await photo('moulin')
    const o = await p.evaluate(() => window.tournee.ou('riviere.rive-ouest'))
    await p.mouse.click(o.x, o.y)
  }
  await p.waitForFunction(() => window.tournee.etat().journal.some((l) => l.includes('part au moulin')), null, { timeout: 120000 })
  const { joues } = await etat()
  verifier(joues.includes('des-cris-au-loin') && joues.includes('gazette-1') === (choix === 'journal'), `${choix} : les cris, puis le départ au moulin`, joues)
  verifier(!fautes.length, 'aucune erreur', fautes)
  if (process.env.SONDE) await p.waitForTimeout(1500)
  await b.close()
  serveur.close()
})().catch((e) => { console.error('ÉCHEC', e.message); process.exit(1) })
