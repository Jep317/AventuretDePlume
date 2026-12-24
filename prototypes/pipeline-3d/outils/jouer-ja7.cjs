// Le robot des jeux annexes 8, 11 et 20 (lot JA7), EN TOUCHANT L'ÉCRAN. À lancer à la fois (une page chacune) :
//   marelle : (tournée construite) Lulu propose, on refuse, on la touche ; une case trop tôt ne fait pas sauter Plume, puis
//             trois phrases sautées dans l'ordre, et « Ciel » ;
//   blagues : (tournée construite) Lino propose ; une fin sérieuse, puis les bonnes ; trois visiteurs, Barnabé éclate de rire ;
//   lino    : (pont construit) Lino propose ; un mot bien lu touché, puis les bons ; « Bien lu ! » quand tout est juste.
// Partout : les boutons se touchent au doigt, l'histoire n'a pas bougé d'un pas, et Plume se voit à la fin.
// Usage : node outils/jouer-ja7.cjs marelle|blagues|lino [--captures dossier] [--taille 915x412 | --pixel7] [--vite 8]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2), partie = args[0]
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/ja7')
const [w, h] = val('--taille', '915x412').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })
const JEUX = { marelle: 'marelle', blagues: 'blagues', lino: 'lino-lit' }
if (!(partie in JEUX)) throw new Error('marelle, blagues ou lino ?')
const g = partie === 'lino' ? 'pont' : 'tournee', texte = (f) => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')

let rater          // ce que la page montrait quand ça a raté
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./heros.cjs').choisir(p)
  p.setDefaultTimeout(90000)
  await require('./sonde.cjs')(p, 'ja7-' + partie)
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const verif = (c, m) => { if (!c) throw new Error(m) }
  const etat = () => p.evaluate((g) => window[g].etat(), g)
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${partie}-${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  rater = async () => { await capture('rate'); const e = await etat(); return JSON.stringify({ lieu: e.lieu, pret: e.pret, ouverts: e.ouverts, boutons: e.boutons, bulle: e.bulle, journal: e.journal.slice(-8), fautes }) }
  const pret = async () => { await p.waitForFunction((g) => window[g]?.etat().pret, g); verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | ')); return etat() }
  const dit = (x) => p.waitForFunction(([g, x]) => window[g]?.etat().journal.some((l) => l.includes(x)), [g, x])
  const choix = (id) => p.click(`[data-choix="${id}"]`)
  const toucher = async (vers) => {
    await p.waitForFunction(([g, v]) => { const e = window[g].etat(); return e.pret && e.ouverts.includes(v) }, [g, vers])
    let o = null, avant = null
    for (let k = 0; k < 40; k++) { avant = o; await p.waitForTimeout(150); o = await p.evaluate(([g, x]) => window[g].ou(x), [g, vers]); if (o && avant && Math.hypot(o.x - avant.x, o.y - avant.y) < 1) break }
    verif(o, `${vers} n'est pas dans l'écran`)
    await p.mouse.click(o.x, o.y)
  }
  /** Tout ce qui se touche dans le panneau est assez grand pour un doigt, et dans l'écran. */
  const auDoigt = async (ou) => {
    const petits = await p.$$eval(`${ou} button`, (l) => l.map((x) => { const r = x.getBoundingClientRect(); return { t: x.textContent, ok: r.width >= 40 && r.height >= 40 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight } }).filter((x) => !x.ok).map((x) => x.t))
    verif(!petits.length, 'boutons trop petits ou hors de l’écran : ' + petits.join(', '))
  }
  const page = path.resolve(__dirname, `../dist-${g}/${g}.html`)
  await p.goto(`${require('./heros.cjs').adresse(g, page)}#annexe=${JEUX[partie]}&vite=${val('--vite', '8')}&muet&calme`)
  await p.waitForSelector('[data-choix="annexe-oui"]')
  const joues = JSON.stringify((await etat()).joues)
  await p.waitForTimeout(600)
  await capture('propose')
  await choix('annexe-non')
  await pret()
  await p.waitForTimeout(900)
  await capture('large')
  await toucher(`annexe:${JEUX[partie]}`)
  await choix('annexe-oui')

  if (partie === 'marelle') {
    const phrases = [...texte('marelle.textes.ts').matchAll(/phrase: '([^']+)', cases: \[([\d, ]+)\]/g)].slice(0, 3).map((m) => ({ mots: m[1].split(' '), cases: m[2].split(',').map(Number) }))
    for (const [i, { mots, cases }] of phrases.entries()) {
      const premiere = `marelle#${cases.indexOf(0)}`
      await p.waitForFunction(([k, c]) => { const e = window.tournee.etat(); return e.pret && e.ouverts.includes(k) && e.ouverts.filter((v) => v.startsWith('marelle#')).length === c }, [premiere, mots.length])
      if (!i) {
        const avant = await p.evaluate(() => window.tournee.plume())
        await toucher(`marelle#${cases.indexOf(2)}`)
        await p.waitForSelector('.marelle-phrase .billet-note:not([hidden])')
        const apres = await p.evaluate(() => window.tournee.plume())
        verif(Math.hypot(avant.x - apres.x, avant.y - apres.y) < 0.12, 'une case trop tôt a fait sauter Plume')
      }
      await p.waitForTimeout(500)
      await capture('phrase')
      await auDoigt('.marelle-phrase')
      for (const [k] of mots.entries()) {
        await toucher(`marelle#${cases.indexOf(k)}`)
        await p.waitForFunction((d) => document.querySelector('.marelle-phrase .billet-texte')?.textContent.startsWith(d), mots.slice(0, k + 1).join(' '))
        if (k === 1) { await p.waitForTimeout(500); await capture('saute') }
      }
      await toucher('marelle#ciel')
      await p.waitForSelector('.marelle-phrase', { state: 'detached' })
      if (i === 2) await capture('ciel')
    }
  } else if (partie === 'blagues') {
    for (let i = 0; i < 4; i++) {
      await p.waitForSelector('.annexe.blagues')
      if (!i) {
        await auDoigt('.annexe')
        await p.click('.annexe [data-mot="serieuse"]')
        await p.click('.annexe .vert')
        await p.waitForSelector('.annexe-note:not([hidden])')
        await auDoigt('.annexe')
      }
      await p.click('.annexe [data-mot="drole"]')
      await capture('blague')
      await p.click('.annexe .vert')
      await p.waitForSelector('.annexe.blagues', { state: 'detached' })
      if (i < 3) { await dit(['toujours mouillée', 'les poissons détestent', 'les oiseaux volent'][i]); await capture('visite') }
      if (i === 2) { await dit('Je tousse'); await capture('barnabe') }
    }
    await dit('HA HA HA')
    await p.waitForTimeout(200)
    await capture('rit')
  } else {
    const phrases = [...texte('lino-lit.textes.ts').split('phrases: [')[1].split('] },')[0].matchAll(/^\s+'([^']+)',$/gm)].map((m) => m[1])
    verif(phrases.length === 5, 'cinq phrases attendues')
    for (const [i, t] of phrases.entries()) {
      await p.waitForFunction((k) => document.querySelector('.lino-titre')?.textContent.includes(`${k} / 5`), i + 1)
      const debut = t.indexOf('['), faux = debut < 0 ? -1 : t.slice(0, debut).split(' ').length - 1
      if (!i) {
        await p.waitForTimeout(400)
        await auDoigt('.annexe')
        await p.click('.lino-mot >> nth=0')
        await p.waitForSelector('.annexe-note:not([hidden])')
        await capture('aide')
        await auDoigt('.annexe')
      }
      await p.click(faux < 0 ? '.annexe [data-mot="bien"]' : `.lino-mot >> nth=${faux}`)
      await p.waitForSelector('.annexe .trouve')
      if (i < 2) await capture('trouve')
    }
  }
  // Le timbre, puis la main rendue.
  await p.waitForSelector('.annexe.gagne')
  await capture('timbre')
  await p.click('.annexe.gagne button')
  // Le tout premier timbre reçu à la poste : Barnabé ouvre aussitôt son album.
  const album = p.waitForSelector('.annexe .annexe-sortie').then((x) => x.click()).catch(() => {})
  const e = await pret()
  void album
  verif(JSON.stringify(e.joues) === joues, 'le jeu annexe a fait avancer l’histoire')
  await p.waitForTimeout(1200)
  await capture('fin')
  if (g === 'tournee') { const v = await p.evaluate(() => window.tournee.plume()); verif(Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95, 'Plume hors de l’image') }
  verif(!fautes.length, fautes.join(' | '))
  console.log(`${partie} : vert`)
  await b.close()
})().catch(async (e) => { console.error(e.message, await rater?.().catch(() => '')); process.exit(1) })
