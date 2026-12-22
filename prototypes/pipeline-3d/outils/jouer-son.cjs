// Le robot du son (src/ambiance.ts) : il joue la traversée et le port dans jouer.html, SON OUVERT (les autres robots
// sont muets), sur le serveur qui renvoie les sons ailleurs comme githack ; il vérifie que chaque son demandé se lit,
// que le fond et la musique tournent, baissent sous une voix, se taisent pendant la lecture, que 🎵 coupe tout sauf les
// voix et s'en souvient, et que la pause (src/pause.ts) arrête le contexte.
// Usage : [CHROMIUM=…] node outils/jouer-son.cjs [--pixel7] [--captures dossier]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const { servir, surveiller } = require('./serveur.cjs')
const args = process.argv.slice(2)
const dossier = args.includes('--captures') ? args[args.indexOf('--captures') + 1] : '/tmp/son-captures'
fs.mkdirSync(dossier, { recursive: true })
const verif = (c, m) => { if (!c) throw new Error(m) }

;(async () => {
  const s = servir(path.resolve(__dirname, '../apercus/prologue'))
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: 640, height: 360 } })
  const p = await ctx.newPage()
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  surveiller(p, fautes)
  const sons = {}
  p.on('response', (r) => { const m = r.url().match(/sons\/([\w-]+)\.mp3/); if (m) (sons[m[1]] ??= []).push(r.status()) })
  await p.goto(s.base + 'jouer.html#sans-annexes&vite=3')
  await p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 120000 })
  await p.click('#aller', { force: true })
  const f = p.frames().find((x) => x.url().includes('arrivee'))
  const son = () => f.evaluate(() => window.arrivee.son())
  const suivi = setInterval(() => f.evaluate(() => { const e = window.arrivee.etat(); return `${Math.round(e.temps)} s, ${e.etape} ${e.scene}, pas ${e.pas} ${e.rang}, ${e.lecture ? "lecture, " : ""}${e.parle ?? ""} ${JSON.stringify(window.arrivee.son().volumes)}` }).then((x) => console.log('  ' + x)).catch(() => {}), 15000)
  const etat = () => f.evaluate(() => window.arrivee.etat())
  await f.waitForFunction(() => { const e = window.arrivee.son(); return e.contexte === 'running' && e.fonds.includes('mer') && e.musique === 'musique-traversee' }, null, { timeout: 30000 })
  verif(await p.isVisible('#ambiance'), 'pas de bouton 🎵')
  await p.screenshot({ path: `${dossier}/mer.jpg`, type: 'jpeg', quality: 80 })
  await f.waitForFunction(() => { const e = window.arrivee.son(); return window.arrivee.etat().parle && e.volumes.fond < 0.6 && e.volumes.musique < 0.45 }, null, { timeout: 60000 })
  console.log('sous une voix :', JSON.stringify((await son()).volumes))
  // 🎵 : la musique et l'ambiance se taisent, la voix continue.
  await p.click('#ambiance')
  await f.waitForFunction(() => window.arrivee.son().volumes.general < 0.02, null, { timeout: 10000 })
  verif((await p.getAttribute('#ambiance', 'aria-pressed')) === 'false', '🎵 ne se montre pas barré')
  verif((await p.evaluate(() => localStorage.getItem('plume-ambiance'))) === 'non', "le choix n'est pas gardé")
  await p.screenshot({ path: `${dossier}/coupe.jpg`, type: 'jpeg', quality: 80 })
  await p.click('#ambiance')
  await f.waitForFunction(() => window.arrivee.son().volumes.general > 0.95, null, { timeout: 10000 })
  // La pause, puis la reprise au même endroit.
  await f.evaluate(() => top.plumePause.figer())
  await f.waitForFunction(() => window.arrivee.son().contexte === 'suspended', null, { timeout: 5000 })
  await f.evaluate(() => window.plumeSon())
  await p.waitForTimeout(300)
  verif((await son()).contexte === 'suspended', 'un toucher réveille le son pendant la pause')
  await f.evaluate(() => top.plumePause.repartir())
  await f.waitForFunction(() => window.arrivee.son().contexte === 'running', null, { timeout: 5000 })
  await f.waitForFunction(() => window.arrivee.son().musique === 'musique-arrivee', null, { timeout: 280000 })
  await f.waitForFunction(() => window.arrivee.son().fonds.includes('port'), null, { timeout: 60000 })
  await p.screenshot({ path: `${dossier}/port.jpg`, type: 'jpeg', quality: 80 })
  await f.waitForFunction(() => { const e = window.arrivee.son(); return window.arrivee.etat().lecture && e.volumes.musique < 0.02 && e.volumes.fond < 0.3 }, null, { timeout: 280000 })
  console.log('pendant la lecture :', JSON.stringify((await son()).volumes))
  await f.click('#continuer', { force: true })
  await f.waitForFunction(() => window.arrivee.etat().etape === 'chemin', null, { timeout: 280000 })
  const j = (await son()).journal
  for (const x of ['accoste', 'saut', 'ailes', 'rafale']) verif(j.includes('bruit ' + x), `bruit jamais joué : ${x}`)
  verif(j.some((x) => x.startsWith('bruit mouette')), 'aucune mouette')
  for (const [n, st] of Object.entries(sons)) verif(st.includes(200) && st.every((c) => c === 200 || c === 302), `${n}.mp3 : ${st}`)
  verif((await etat()).etape === 'chemin', 'pas au chemin')
  if (fautes.length) throw new Error(fautes.join(' | '))
  console.log('journal :', j.join(', '))
  console.log(`Robot du son : OK (${Object.keys(sons).length} sons lus après renvoi)`)
  clearInterval(suivi)
  await b.close(); s.fermer()
})().catch((e) => { console.error(e); process.exit(1) })
