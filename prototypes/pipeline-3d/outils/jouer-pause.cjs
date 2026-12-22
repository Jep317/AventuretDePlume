// Le robot de la pause (src/pause.ts), dans le lien construit : un vrai tableau joué dans jouer.html, avec les voix
// enregistrées. Il vérifie que II n'apparaît pas sur l'écran d'entrée ; qu'il apparaît au toucher (ou à la souris) et
// s'efface ; que tout s'arrête (heure, image, voix, minuteries) ; que le toucher ailleurs ne traverse pas ; que tout
// repart au même endroit, plusieurs fois de suite.
// Usage : [CHROMIUM=…] node outils/jouer-pause.cjs [--lien dossier] [--souris] [--tableau arrivee] [--captures dossier]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const souris = args.includes('--souris'), tableau = val('--tableau', 'arrivee')
const dossier = val('--captures', '/tmp/pause')
fs.mkdirSync(dossier, { recursive: true })
const verif = (c, m) => { if (!c) throw new Error(m); console.log('✓ ' + m) }

;(async () => {
  const serveur = require('./serveur.cjs').servir(path.resolve(val('--lien', path.resolve(__dirname, '../apercus/prologue')))).serveur
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
  const ctx = await b.newContext(souris ? { viewport: { width: 960, height: 540 } } : { ...devices['Pixel 7 landscape'], deviceScaleFactor: 1 })
  const p = await ctx.newPage()
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  require('./serveur.cjs').surveiller(p, fautes)
  // (La voix est écoutée dans le cadre du tableau : `nuit` et `montagne` y tiennent la leur, au-dessus du lieu.)
  // Témoins dans chaque cadre : les images dessinées, une minuterie, les sons.
  await ctx.addInitScript(() => {
    window.temoin = { images: 0, tics: 0, sons: [], touches: 0 }
    const A = window.Audio
    window.Audio = function (...a) { const s = new A(...a); window.temoin.sons.push(s); return s }
    addEventListener('DOMContentLoaded', () => {
      const im = () => { window.temoin.images++; requestAnimationFrame(im) }
      requestAnimationFrame(im)
      setInterval(() => window.temoin.tics++, 50)
      addEventListener('pointerdown', () => window.temoin.touches++)
    })
  })
  const dors = (ms) => new Promise((ok) => setTimeout(ok, ms))
  const jusqua = async (f, quoi, ms = 90000) => { const t = Date.now(); for (;;) { const r = await f(); if (r) return r; if (Date.now() - t > ms) { await p.screenshot({ path: `${dossier}/delai.jpg` }); throw new Error('délai : ' + quoi) } await dors(150) } }
  const cadre = () => p.frames().find((f) => f.url().includes(`/${tableau}.html`))
  const mesure = () => cadre().evaluate(() => { const s = window.temoin.sons.find((x) => x.src.includes('voix/')); const w = [window, ...Array.from({ length: frames.length }, (_, i) => frames[i])]; return { t: performance.now(), images: window.temoin.images, tics: window.temoin.tics, touches: w.reduce((n, x) => n + x.temoin.touches, 0), son: s ? s.currentTime : null, src: s ? s.src : '', arrete: s ? s.paused : null, duree: s ? s.duration : 0 } })
  const vu = () => p.evaluate(() => !!document.querySelector('#pause-ii.vu'))
  const { width: L, height: H } = p.viewportSize()
  const toucher = (x, y) => (souris ? p.mouse.click(x, y) : p.touchscreen.tap(x, y))
  const montrer = async () => { if (souris) { await p.mouse.move(L * 0.3, H * 0.3); await p.mouse.move(L * 0.31, H * 0.3) } else await toucher(L * 0.5, H * 0.12) }

  await p.goto(`http://127.0.0.1:${serveur.address().port}/jouer.html#tableau=${tableau}${val('--plus', '')}`)
  await jusqua(() => p.evaluate(() => window.prologue?.etat().pret), 'tableau prêt')
  if (souris) await montrer(); else await toucher(L * 0.5, 10)
  await dors(200)
  verif(!(await vu()), "pas de II sur l'écran d'entrée")
  await p.click('#aller', { force: true })
  await jusqua(async () => { const m = await mesure(); return m.son > 0.3 && !m.arrete }, 'une voix enregistrée parle')

  for (let tour = 1; tour <= 3; tour++) {
    await jusqua(async () => { const m = await mesure(); return m.son > 0.1 && !m.arrete }, 'une voix parle')
    const avantToucher = await mesure()
    await montrer()
    await jusqua(vu, 'II apparaît', 3000)
    if (!souris) verif((await mesure()).touches === avantToucher.touches + 1, 'le toucher qui montre II arrive aussi au jeu')
    if (tour === 1) await p.screenshot({ path: `${dossier}/ii${souris ? '-souris' : ''}.jpg`, quality: 80, type: 'jpeg' })
    await toucher(L - 36, H - 36)
    const a = await jusqua(async () => (await p.evaluate(() => window.plumePause.fige)) && mesure(), 'figé', 5000)
    const heures = () => Promise.all(p.frames().map((f) => f.evaluate(() => performance.now())))
    const h1 = String(await heures())
    await dors(2500)
    verif(String(await heures()) === h1, `les ${p.frames().length} pages (cadres compris) sont arrêtées`)
    await toucher(L * 0.2, H * 0.4)          // à côté de ▶ : rien
    const c = await mesure()
    verif(c.t === a.t && c.images === a.images && c.tics === a.tics && c.son === a.son && c.src === a.src && c.touches === a.touches, `tour ${tour} : tout est figé (voix à ${a.son.toFixed(2)} s), rien ne traverse`)
    console.log('  durée de la réplique', a.duree)
    if (tour === 2) {                         // l'écran change de taille en pause : l'image est redessinée, l'heure ne bouge pas
      await p.setViewportSize({ width: L - 60, height: H }); await dors(1500)
      verif((await mesure()).t === a.t, "l'écran change de taille : l'heure reste arrêtée")
      await p.screenshot({ path: `${dossier}/fige-retaille.jpg`, quality: 80, type: 'jpeg' })
      await p.setViewportSize({ width: L, height: H }); await dors(1000)
    } else await p.screenshot({ path: `${dossier}/fige-${tour}${souris ? '-souris' : ''}.jpg`, quality: 80, type: 'jpeg' })
    await toucher(L / 2, H / 2)
    const d = await jusqua(async () => { const m = await mesure(); return m.images > a.images + 1 && m }, 'ça repart', 8000)
    verif(d.t - a.t < 6000 && d.touches === a.touches && (d.src !== a.src || (d.son >= a.son && d.son < a.son + 4)), `tour ${tour} : repart au même endroit (heure +${Math.round(d.t - a.t)} ms, voix ${a.son.toFixed(2)} → ${d.son.toFixed(2)} s)`)
    await jusqua(async () => { const m = await mesure(); return m.src !== a.src || m.son > a.son + 0.3 || m.arrete }, 'la voix continue')
  }
  if (tableau === 'arrivee') {      // une longue scène parlée ; ailleurs, le jeu attend vite l'enfant et plus personne ne parle
  // Une réplique arrêtée pile sur sa fin est finie : elle ne se redit pas à la reprise.
  await jusqua(async () => { const m = await mesure(); return m.son > 0.2 && !m.arrete }, 'une voix parle')
  await cadre().evaluate(() => new Promise((ok) => {       // guetter la fin de plus près que les images
    const s = window.temoin.sons.find((x) => x.src.includes('voix/')), c = new MessageChannel()
    c.port1.onmessage = () => { if (s.ended || s.paused || s.duration - s.currentTime > 0.025) return c.port2.postMessage(0); top.plumePause.figer(); window.temoin.finie = s.src; ok() }
    c.port2.postMessage(0)
  }))
  await dors(500)
  await p.evaluate(() => window.plumePause.repartir())
  await dors(300)
  const f = await mesure()
  verif(f.arrete || f.src !== (await cadre().evaluate(() => window.temoin.finie)), 'une réplique arrêtée sur sa fin ne se redit pas')
  await jusqua(async () => { const m = await mesure(); return m.son > 0.2 && !m.arrete }, 'une voix parle ensuite')
  if (!souris) await montrer()
  const s = (await mesure()).src
  if (souris) await p.mouse.move(L * 0.3, H * 0.32)
  await jusqua(async () => !(await vu()), "II s'efface", 8000)
  verif(true, "II s'efface tout seul")
  await jusqua(async () => (await mesure()).src !== s, 'la réplique suivante arrive')
  verif(true, 'le dialogue continue avec la réplique suivante')
  }
  // En pause, le plein écran et la maison répondent (Jérémie, 22/12), par un vrai toucher à leur place ; rien ne repart.
  const surBouton = async (id) => { const r = await p.locator(id).boundingBox(); await toucher(r.x + r.width / 2, r.y + r.height / 2) }
  const plein = () => p.evaluate(() => !!document.fullscreenElement)
  await montrer(); await jusqua(vu, 'II apparaît', 3000)
  await surBouton('#pause-ii')
  await jusqua(() => p.evaluate(() => window.plumePause.fige), 'figé', 5000)
  const g = await mesure()
  const avantPlein = await plein()
  for (const k of [1, 2]) {
    await surBouton('#plein')
    await jusqua(async () => (await plein()) === (k === 1 ? !avantPlein : avantPlein), 'le plein écran change', 5000)
    await dors(1200)
    const m = await mesure()
    verif(m.t === g.t && m.son === g.son && await p.locator('#pause-reprise').isVisible(), `en pause, le plein écran ${(await plein()) ? "s'ouvre" : 'se ferme'} et tout reste figé`)
    await p.screenshot({ path: `${dossier}/pause-plein-${k}.jpg`, quality: 80, type: 'jpeg' })
  }
  await surBouton('#pause-reprise')
  await jusqua(async () => (await mesure()).t > g.t, 'ça repart après le plein écran', 8000)
  verif(true, 'ça repart après le plein écran')
  await montrer(); await jusqua(vu, 'II apparaît', 3000)
  await surBouton('#pause-ii')
  await jusqua(() => p.evaluate(() => window.plumePause.fige), 'figé', 5000)
  await surBouton('#maison')
  await jusqua(async () => p.url().includes('index.html'), "la maison ramène à l'île", 10000)
  verif(true, "en pause, la maison ramène à l'île")
  verif(!fautes.length, 'aucune erreur ' + fautes.join(' | '))
  await b.close(); serveur.close(); process.exit(0)
})().catch((e) => { console.error('✗', e.message); process.exit(1) })
