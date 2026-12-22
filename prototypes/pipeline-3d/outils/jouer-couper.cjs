// Le robot des répliques coupées (src/passer.ts), dans le lien construit, avec les voix enregistrées : à chaque réplique
// il touche l'image (souris, ou --doigt) et mesure ce qui se passe. Il vérifie : la voix se tait tout de suite et la
// suite vient ; une consigne tient au moins 1,4 s ; coupée, elle reste écrite avec 🔊, et 🔊 la redit ; le coin de la
// pause ne coupe rien.
// Usage : [CHROMIUM=…] node outils/jouer-couper.cjs <page> [--plus '&voie=A'] [--doigt] [--duree 45] [--captures dossier]
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const args = process.argv.slice(2), val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const page = args[0], doigt = args.includes('--doigt'), duree = Number(val('--duree', '45')) * 1000
const dossier = val('--captures', '/tmp/couper')
fs.mkdirSync(dossier, { recursive: true })
;(async () => {
  const s = require('./serveur.cjs').servir(val('--lien', __dirname + '/../apercus/prologue'))
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
  const c = await b.newContext(doigt ? { ...devices['Pixel 7 landscape'], deviceScaleFactor: 1 } : { viewport: { width: 960, height: 540 } })
  const p = await c.newPage(), fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  await c.addInitScript(() => {
    top.leve ??= 0              // quand le toucher est arrivé à la page (le rendu logiciel d'ici est lent)
    addEventListener('pointerup', () => { top.leve = Date.now() }, true)
    window.voixVues = []           // { src, de, a, duree } : chaque réplique jouée, et quand elle s'est tue
    const jouer = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      const src = this.src, el = this
      if (src.includes('voix/')) {
        const v = { src: src.split('/').pop(), de: performance.now(), a: null, duree: 0 }
        window.voixVues.push(v)
        const i = setInterval(() => { v.duree = el.src === src ? el.duration || v.duree : v.duree; if (el.src !== src || el.paused || el.ended) { v.a = performance.now(); v.tue = Date.now(); clearInterval(i) } }, 20)
      }
      return jouer.call(this)
    }
  })
  const { width: L, height: H } = p.viewportSize()
  const toucher = (x, y) => (doigt ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)), dors = (ms) => new Promise((ok) => setTimeout(ok, ms))
  await p.goto(`${s.base}/${page}.html#sans-relance${val('--plus', '')}`.replace(/([^:])\/\//g, '$1/'))
  const etat = () => p.evaluate(() => { const v = window.voixVues.at(-1), r = document.querySelector('#rappel'); const bulle = document.querySelector('#bulle'); return { n: window.voixVues.length, v: v && { ...v }, t: performance.now(), dit: bulle && !bulle.hidden ? document.querySelector('#dit').textContent : null, rappel: r && r.getClientRects().length ? r.textContent : null } })
  const depart = await p.waitForSelector('#aller:not([hidden]):not([disabled])', { timeout: 4000 }).catch(() => null)
  if (depart) await p.click('#aller', { force: true })
  const debut = Date.now(), coupes = [], rappels = new Set()
  let coin = null, redite = null, fini = 0
  while (Date.now() - debut < duree) {
    const lu = p.locator('#j-ai-lu')               // un écrit à lire avant la réplique suivante
    if (await lu.isVisible().catch(() => false)) { await lu.click({ force: true }); await dors(300) }
    const e = await etat()
    if (e.rappel) {
      if (!rappels.size) await p.screenshot({ path: `${dossier}/${page}${doigt ? '-doigt' : ''}-rappel.jpg`, type: 'jpeg', quality: 80 })
      rappels.add(e.rappel)
      if (redite === null) {
        const r = await p.locator('#rappel button').boundingBox()
        await toucher(r.x + r.width / 2, r.y + r.height / 2)
        await dors(900)
        const f = await etat()
        redite = f.n > e.n && f.v.a === null
      }
    }
    if (!e.v || e.v.a !== null || e.t - e.v.de < 500 || fini === e.n) { await dors(60); continue }
    if (coin === null) { await toucher(L - 30, H - 30); await dors(250); const f = await etat(); if (f.n === e.n) coin = f.v.a === null; if (f.n !== e.n || f.v.a !== null) { fini = f.n; continue } if (await p.evaluate(() => window.plumePause?.fige)) { await p.click('#pause-reprise'); await dors(100) } }
    if (!coupes.length) await p.screenshot({ path: `${dossier}/${page}${doigt ? '-doigt' : ''}-bulle.jpg`, type: 'jpeg', quality: 80 })
    await toucher(L * 0.62, H * 0.09)
    fini = e.n
    await p.waitForFunction((n) => window.voixVues[n - 1].a !== null, e.n, { timeout: 15000, polling: 30 }).catch(() => {})
    const v = await p.evaluate((n) => ({ ...window.voixVues[n - 1], leve: top.leve }), e.n)
    coupes.push({ dit: e.dit, apres: v.tue - v.leve, entendu: +((v.a - v.de) / 1000).toFixed(1), duree: +v.duree.toFixed(1) })
  }
  const dure = coupes.reduce((n, x) => n + x.duree, 0), entendu = coupes.reduce((n, x) => n + x.entendu, 0)
  for (const x of coupes) console.log(`  ${String(x.entendu).padStart(4)} s sur ${x.duree} s (${x.apres} ms après le toucher) : ${x.dit}`)
  await p.screenshot({ path: `${dossier}/${page}${doigt ? '-doigt' : ''}-fin.jpg`, type: 'jpeg', quality: 80 })
  const bilan = { page, doigt, coupees: coupes.length, entendu: +entendu.toFixed(1), dure: +dure.toFixed(1), coinNeCoupePas: coin, rappels: [...rappels], redite, fautes }
  console.log(JSON.stringify(bilan))
  const lentes = coupes.filter((x) => x.dit && x.apres > 1900)          // (sans bulle : 🔊 pendant qu'un panneau couvre l'image)
  const mal = [...(!coupes.length ? ['aucune réplique'] : []), ...(lentes.length ? [`${lentes.length} répliques pas coupées`] : []), ...(coin === false ? ['le coin de la pause a coupé'] : []), ...(redite === false ? ['🔊 ne redit pas'] : []), ...fautes]
  console.log(mal.length ? 'ÉCHEC : ' + mal.join(' ; ') : 'OK')
  await b.close(); s.fermer()
  process.exit(mal.length ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
