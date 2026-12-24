// Le robot des jeux annexes 5 et 17 (lot JA9), dans la page de la tournée construite (dist-tournee/tournee.html), EN
// TOUCHANT L'ÉCRAN. À lancer à la fois (une page chacune) :
//   vrai   : on refuse (Margot ne redemande pas), on la touche, le vrai titre ; le timbre, la une au panneau ;
//   margot : (registre préparé) son titre, les casseroles, un titre encore faux, puis le rectificatif ; on relit ses journaux ;
//   faux   : (registre préparé) le faux titre, le rectificatif ;
//   album  : deux erreurs, trois légendes, le timbre ; l'album se referme ;
//   suite  : (registre préparé) le deuxième tour, laissé au milieu puis repris.
// Partout : l'histoire n'a pas bougé d'un pas, tout ce qui se lit tient dans l'écran et fait 28 points, et Plume se voit à la fin.
// Usage : [CHROMIUM=…] [SONDE=dossier] node outils/jouer-gazette.cjs vrai|margot|faux|album|suite [--captures dossier] [--taille 960x540 | --pixel7] [--vite 8] [--lien]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2), partie = args[0]
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/gazette')
const [w, h] = val('--taille', '960x540').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })
if (!['vrai', 'margot', 'faux', 'album', 'suite'].includes(partie)) throw new Error('vrai, margot, faux, album ou suite ?')

let rater          // ce que la page montrait quand ça a raté
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./autres-jeux.cjs').refuser(p, ['gazette', 'album-capitaine'])
  await require('./heros.cjs').choisir(p)
  p.setDefaultTimeout(90000)   // la rue met plus de 40 s à venir quand trois robots jouent
  await require('./sonde.cjs')(p, 'gazette-' + partie)
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const page = args.includes('--lien') ? path.resolve(__dirname, '../apercus/prologue/tournee.html') : path.resolve(__dirname, '../dist-tournee/tournee.html')
  const adresse = (annexe, plus = '') => `${require('./heros.cjs').adresse('tournee', page)}#annexe=${annexe}&vite=${val('--vite', '8')}&muet&calme${plus}`
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${partie}-${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.tournee.etat())
  const verif = (c, m) => { if (!c) throw new Error(m) }
  const dit = (x) => p.waitForFunction((x) => window.tournee?.etat().journal.some((l) => l.includes(x)), x)
  const pret = async () => { await p.waitForFunction(() => window.tournee?.etat().pret); verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | ')); return etat() }
  rater = async () => { await capture('rate'); const e = await etat(); return JSON.stringify({ lieu: e.lieu, pret: e.pret, ouverts: e.ouverts, boutons: e.boutons, bulle: e.bulle, journal: e.journal.slice(-8), fautes }) }
  const choix = (id) => p.click(`[data-choix="${id}"]`)
  const toucher = async (vers) => {
    await p.waitForFunction((v) => { const e = window.tournee.etat(); return e.pret && e.ouverts.includes(v) }, vers)
    let o = null, avant = null
    for (let k = 0; k < 40; k++) { avant = o; await p.waitForTimeout(200); o = await p.evaluate((x) => window.tournee.ou(x), vers); if (o && avant && Math.hypot(o.x - avant.x, o.y - avant.y) < 1) break }
    verif(o, `${vers} n'est pas dans l'écran`)
    await p.mouse.click(o.x, o.y)
  }
  const vueFin = async (joues) => {
    const e = await pret()
    verif(e.joues.join() === joues, 'le jeu annexe a fait avancer l’histoire')
    await p.waitForTimeout(500)
    const v = await p.evaluate(() => window.tournee.plume())
    verif(Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95, 'Plume hors de l’image')
    return e
  }
  /** Tout ce qui se lit dans le panneau tient dans l'écran, et fait 28 points au moins. */
  const lisible = async (sel) => {
    const m = await p.$$eval(sel, (l) => l.map((x) => { const r = x.getBoundingClientRect(); return { t: x.textContent, taille: parseFloat(getComputedStyle(x).fontSize), ok: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && x.scrollHeight <= x.clientHeight + 14 } }))
    verif(m.length, `rien à lire (${sel})`)
    const bad = m.filter((x) => !x.ok || x.taille < 28)
    verif(!bad.length, 'illisible ou hors de l’écran : ' + JSON.stringify(bad))
    const b = await p.$$eval('.annexe button', (l) => l.filter((x) => { const r = x.getBoundingClientRect(); return r.height < 40 || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight }).map((x) => x.textContent))
    verif(!b.length, 'boutons trop petits ou hors de l’écran : ' + b.join(', '))
  }
  const carte = async (id, nom) => {
    await p.waitForSelector(`.annexe [data-mot="${id}"]:not([disabled])`)
    if (nom) { await p.waitForTimeout(250); await lisible('.annexe .cartes button'); await capture(nom) }
    await p.click(`.annexe [data-mot="${id}"]`)
    await p.click('.annexe .vert')
  }
  const timbre = async () => { await p.waitForSelector('.annexe.gagne'); await p.click('.annexe .vert') }
  const une = async (nom) => { await p.waitForSelector('.annexe.une'); await p.waitForTimeout(250); await lisible('.une-titre, .une-rectificatif'); await capture(nom); await p.click('.annexe .vert') }
  const cle = require('./heros.cjs').cle('plume.aventure.annexes.essai')
  const registre = (traces, reussis) => p.addInitScript(({ k, r }) => { if (/^(file|http)/.test(location.protocol) && !localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(r)) }, { k: cle, r: { version: 1, reussis, timbres: Object.keys(reussis), traces, gemmes: 6, vus: ['album', 'propose.facades', 'propose.souhaits', 'propose.boulangerie', 'propose.mot-doux', 'propose.ardoise', 'propose.theatre', 'propose.objets-trouves', 'propose.carte-postale', 'propose.jardin', 'propose.reves'] } })


  if (partie === 'vrai') {
    await p.goto(adresse('gazette', '&annexes=neuf'))
    await p.waitForSelector('[data-choix="annexe-non"]'); await p.waitForTimeout(700); await capture('proposition')
    const joues = (await etat()).joues.join()
    await choix('annexe-non'); await dit('au frais'); await pret(); await p.waitForTimeout(700)
    verif(!(await p.locator('[data-choix="annexe-oui"]').count()), 'Margot redemande')
    await capture('margot-attend')
    await toucher('annexe:gazette'); await choix('annexe-oui')
    await carte('vrai', 'titres'); await une('une')
    await dit('Chaque mot est vrai'); await capture('lendemain')
    await dit('la une est au panneau'); await p.waitForTimeout(150); await capture('panneau')
    await timbre(); const e = await vueFin(joues); await p.waitForTimeout(400); await capture('place')
    verif(JSON.stringify(e.annexes.traces.gazette) === '[{"id":"banc","premier":"vrai"}]' && e.annexes.timbres.join() === 'gazette', 'registre : ' + JSON.stringify(e.annexes))
    verif(e.ouverts.includes('annexe:gazette'), 'Margot ne se touche plus')
    for (const l of ['village.rue-de-mirabou', 'village.place', 'village.boulangerie', 'village.place']) { await toucher(l); await p.waitForFunction((l) => window.tournee.etat().lieu === l && window.tournee.etat().pret, l); if (l !== 'village.place') { await p.waitForTimeout(300); await capture(l) } }
  }
  if (partie === 'margot' || partie === 'faux') {
    const un = partie === 'margot'
    await registre({ gazette: un ? [{ id: 'banc', premier: 'vrai' }] : [{ id: 'banc', premier: 'vrai' }, { id: 'quai', premier: 'margot' }] }, { gazette: 1 })
    await p.goto(adresse('gazette')); await pret(); const joues = (await etat()).joues.join()
    await toucher('annexe:gazette'); await p.waitForTimeout(700); await capture('choix'); await choix('nouveau')
    await carte(partie, 'titres'); await une('une')
    await dit(un ? 'J’ai mis ma casserole' : 'je dormais'); await p.waitForTimeout(300); await capture('lendemain')
    await p.waitForSelector('.annexe.titres')
    if (un) { await carte('faux'); await p.waitForSelector('.annexe-note:not([hidden])'); }
    await carte('vrai', 'rectificatif'); await dit('je préfère'); await capture('soulages')
    await vueFin(joues)
    await toucher('annexe:gazette'); await choix('relire'); await une('relire'); await pret()
    const e = await etat()
    verif(e.annexes.traces.gazette.at(-1).premier === partie, 'registre : ' + JSON.stringify(e.annexes))
  }
  if (partie === 'album') {
    await p.goto(adresse('album-capitaine', '&annexes=neuf'))
    await p.waitForSelector('[data-choix="annexe-oui"]'); await p.waitForTimeout(900); await capture('proposition')
    const joues = (await etat()).joues.join()
    await choix('annexe-oui')
    await carte('victor-1', 'photo'); await dit('pas celle-là'); await carte('victor-2', 'relire'); await dit('mets de côté'); await carte('victor', 'ecartees')
    await dit('attendait la première étoile'); await capture('legende')
    await carte('olga', 'olga'); await dit('Ding, ding'); await capture('olga-collee')
    await carte('fanal', 'fanal'); await timbre()
    const e = await vueFin(joues); await p.waitForTimeout(400); await capture('quai')
    verif(e.annexes.traces['album-capitaine'].tour === 1 && e.annexes.timbres.join() === 'album-capitaine', 'registre : ' + JSON.stringify(e.annexes))
  }
  if (partie === 'suite') {
    await registre({ 'album-capitaine': { collees: ['victor', 'olga', 'fanal'], tour: 1 } }, { 'album-capitaine': 1 })
    await p.goto(adresse('album-capitaine')); await pret(); const joues = (await etat()).joues.join()
    await toucher('annexe:album-capitaine'); await choix('annexe-oui')
    await carte('berenice', 'berenice'); await dit('choisit toujours le suivant'); await p.waitForSelector('.annexe-sortie'); await p.click('.annexe-sortie'); await dit('attendront encore'); await pret()
    await toucher('annexe:album-capitaine'); await choix('annexe-oui')
    await carte('capitaine', 'capitaine'); await carte('fete', 'fete'); await dit('Merci, matelot')
    const e = await vueFin(joues)
    verif(e.annexes.traces['album-capitaine'].tour === 2 && e.annexes.traces['album-capitaine'].collees.length === 6, 'registre : ' + JSON.stringify(e.annexes))
    // Sans la page des gardiens lue, l'album n'est pas sur le banc.
    await p.goto('about:blank'); await p.goto(adresse('jardin', '&sans-annexes')); const q = await pret()
    verif(!q.ouverts.includes('annexe:album-capitaine'), 'l’album est là avant la page des gardiens')
    await p.waitForTimeout(400); await capture('banc-sans-album')
  }
  verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
  console.log(`${partie} : OK ; ${n} captures dans ${dossier}`)
  await b.close()
})().catch(async (err) => { console.error(partie, err.message, await rater?.().catch(() => '')); process.exit(1) })
