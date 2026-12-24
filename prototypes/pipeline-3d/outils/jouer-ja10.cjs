// Robot des trois jeux annexes du lot JA10 (24/12) : chef de halte (14), vide-grenier (16), heure du bain (26). Il joue la page
// construite (dist-<jeu>/<jeu>.html) comme un enfant, au doigt : il se trompe une fois à chaque sorte de geste, puis joue juste.
// Pages construites : dist-chef-de-halte, dist-vide-grenier, dist-heure-du-bain.
// Et ceux du lot JA11 qui ont leur page : echo-farceur (9), copeau (22).
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-ja10.cjs <jeu> [--taille 915x412] [--fois 0] [--page x.html] [--captures /tmp/ja10] [--arreter] [--lent] [--net (images nettes, plus lent)]
const { chromium } = require('playwright')
const path = require('node:path'), fs = require('node:fs')
const { adresse, choisir } = require('./heros.cjs')
const args = process.argv.slice(2), jeu = args[0]
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const page = path.resolve(val('--page', path.join(__dirname, `../dist-${jeu}/${jeu}.html`)))
const [width, height] = val('--taille', '915x412').split('x').map(Number)
const captures = val('--captures', `/tmp/ja10-${jeu}`)
fs.mkdirSync(captures, { recursive: true })
let n = 0
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] })
  const p = await b.newPage({ viewport: { width, height }, hasTouch: true, deviceScaleFactor: args.includes('--net') ? 1 : 0.6 })
  await choisir(p)
  await require('./sonde.cjs')(p, 'ja10')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(e.message))
  p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) fautes.push(m.text()) })
  const etat = () => p.evaluate(() => window.annexePage?.etat() ?? null)
  const photo = async (nom) => { await p.screenshot({ path: `${captures}/${String(++n).padStart(2, '0')}-${nom}.jpg`, type: 'jpeg', quality: 80 }) }
  const jusqua = async (quoi, f, max = args.includes('--lent') ? 60000 : 25000) => { const t0 = Date.now(); for (;;) { const e = await etat(); if (e && (await f(e))) return e; if (Date.now() - t0 > max) throw new Error('pas venu : ' + quoi); await p.waitForTimeout(120) } }
  const vu = (s) => p.evaluate((x) => { const e = document.querySelector(x); return !!e && !e.disabled && e.getClientRects().length > 0 }, s)
  const bouton = async (texte) => { const l = p.locator('button:visible', { hasText: texte }).first(); await l.waitFor({ timeout: 40000 }); await l.tap() }
  /** Un bouton qui bat ne s'arrête jamais de bouger : on touche son milieu. */
  const tape = async (sel) => { const r = await p.locator(sel).boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2) }
  /** L'image est posée (la caméra ne bouge plus), puis le doigt. */
  const toucher = async (id) => {
    let avant = ''
    for (const t0 = Date.now(); Date.now() - t0 < 15000;) {
      const o = await p.evaluate((x) => window.annexePage.ou(x), id), s = JSON.stringify(o)
      if (o && s === avant) {
        if (o[0] < 8 || o[1] < 8 || o[0] > width - 8 || o[1] > height - 8) throw new Error(`${id} est hors de l'image : ${s}`)
        await p.touchscreen.tap(o[0], o[1]); return
      }
      avant = s; await p.waitForTimeout(150)
    }
    throw new Error(`${id} ne se pose pas : ${avant}`)
  }
  /** Tourne la grande aiguille au doigt, par petits pas, jusqu'à l'heure voulue. */
  const regler = async (heure) => {
    await jusqua('le cadran posé', async () => { const a = JSON.stringify(await p.evaluate(() => window.annexePage.cadran())); await p.waitForTimeout(150); return a !== 'null' && a === JSON.stringify(await p.evaluate(() => window.annexePage.cadran())) })
    const [c, m, t] = await p.evaluate(() => window.annexePage.cadran())
    const min = (h) => (Number(h.split(':')[0]) % 12) * 60 + Number(h.split(':')[1])
    const pt = (x) => { const a = (x / 60) * 2 * Math.PI; return [c[0] + Math.sin(a) * (t[0] - c[0]) + Math.cos(a) * (m[0] - c[0]), c[1] + Math.sin(a) * (t[1] - c[1]) + Math.cos(a) * (m[1] - c[1])] }
    const de = min((await etat()).heure), a = min(heure), pas = ((a - de + 1080) % 720) - 360
    await p.mouse.move(...pt(de)); await p.mouse.down()
    const N = Math.ceil(Math.abs(pas) / 10)
    for (let i = 1; i <= N; i++) await p.mouse.move(...pt(de + (pas * i) / N))
    await p.mouse.up()
    const lu = (await etat()).heure
    if (min(lu) !== a) throw new Error(`le cadran montre ${lu}, voulu ${heure}`)
  }
  const heure = ([h, m]) => `${String(h % 12).padStart(2, '0')}:${String(m).padStart(2, '0')}`
  const annoncer = async (h, seTromper) => {
    await p.waitForSelector('#heure-mise', { timeout: 60000 })
    if (seTromper) {
      await regler(heure([h[0] + 1, h[1]])); await photo('autre-heure'); await tape('#heure-mise')
      await jusqua('la remarque', (e) => e.journal.some((x) => /\(autre\)/.test(x)))
      await p.waitForFunction(() => { const x = document.querySelector('#heure-mise'); return x && !x.hidden && x.disabled }, null, { timeout: 60000 })
    }
    await regler(heure(h)); await photo('heure'); await tape('#heure-mise')
  }
  const fini = async () => {
    await jusqua('le timbre', () => vu('.annexe.gagne .vert')); await photo('timbre'); await bouton('Continuer')
    await p.waitForSelector('#fin:not([hidden])', { timeout: 60000 })
  }
  const JEUX = {
    'chef-de-halte': async () => {
      const { reponses: s } = await etat()
      await p.waitForTimeout(700); await photo('accueil')
      for (const [i, x] of s.billets.entries()) {
        await jusqua('le billet', (e) => e.ecrit?.startsWith(x.ecrit.split('\n')[0].slice(0, 8)) && e.ouverts.length)
        await photo('billet')
        if (!i) { await toucher(['calme', 'musique', 'air'].find((w) => w !== x.wagon)); await jusqua('le retour', (e) => e.journal.some((j) => j.startsWith(`${x.qui} : `) && /pas|autre chose/.test(j)) && e.ouverts.length) }
        await toucher(x.wagon)
        await jusqua('assis', (e) => e.assis.length === i + 1)
      }
      await photo('assis')
      await annoncer(s.depart.heure, true)
      await bouton('Faire partir'); await p.waitForTimeout(2500 / (args.includes('--lent') ? 1 : 4)); await photo('depart')
      await jusqua('le train parti', (e) => e.train < -50)
      await annoncer(s.suivant.heure, false)
      await fini()
    },
  }
  Object.assign(JEUX, { 'vide-grenier': require('./jouer-ja10-grenier.cjs'), 'heure-du-bain': require('./jouer-ja10-bain.cjs'), 'echo-farceur': require('./jouer-ja11-echo.cjs'), copeau: require('./jouer-ja11-copeau.cjs') })
  try {
    await p.goto(adresse(jeu, page) + `#annexes=neuf&muet&fois=${val('--fois', 0)}${args.includes('--lent') ? '' : '&vite'}`)
    await p.waitForFunction(() => window.annexePage, null, { timeout: 60000 })
    if (args.includes('--arreter')) { await bouton('Arrêter'); await p.waitForSelector('#fin:not([hidden])') }
    else await JEUX[jeu]({ p, etat, photo, jusqua, vu, bouton, toucher, annoncer, fini })
    const err = (await etat()).journal.filter((x) => x.startsWith('Erreur'))
    if (fautes.length || err.length) throw new Error('erreurs dans la page : ' + [...fautes, ...err].join(' | '))
    console.log(`OK  ${jeu} (${width}x${height}, partie ${val('--fois', 0)})`)
  } catch (e) {
    await photo('rate')
    console.log('RATÉ', jeu, e.message, fautes.join(' | ')); console.log(JSON.stringify(await etat().catch(() => null), null, 1))
    process.exitCode = 1
  }
  await b.close()
  process.exit()
})()
