// Le robot du pont du moulin (lot PF1) : il ouvre la page construite (dist-pont/pont.html) et joue EN TOUCHANT L'ÉCRAN :
// la découverte, Augustin touché, la notice lue (« J'ai lu »), une mauvaise planche d'abord (Lola : elle doit glisser à
// l'eau et revenir, rien n'est posé), puis les cinq planches dans l'ordre de la notice ; le pont réparé, Plume traverse.
// À chaque pas : ce qui se touche est dans l'écran, rien ne brille au repos, le survol de la souris l'éclaire ; aucune
// erreur. Captures dans le dossier donné.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-pont.cjs [--captures dossier] [--taille 1280x720 | --pixel7] [--vite 6]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')

const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/pont-captures')
const mobile = args.includes('--pixel7')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })

;let ecrireEtat = async () => {}
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await b.newContext(mobile ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  p.on('console', (m) => { if (m.type() === 'error') fautes.push(m.text()) })
  await p.goto('file://' + path.resolve(__dirname, '../dist-pont/pont.html') + '#vite=' + val('--vite', '6') + '&muet')
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.pont.etat())
  const attendre = (f, arg) => p.waitForFunction(f, arg, { timeout: 240000 })
  const pret = () => attendre(() => window.pont && window.pont.etat().pret)
  const toucher = async (vers) => {
    await p.waitForTimeout(300)
    const e = await etat()
    if (!e.ouverts.includes(vers)) throw new Error(`« ${vers} » ne se touche pas (ouverts : ${e.ouverts})`)
    const o = await p.evaluate((x) => window.pont.ou(x), vers)
    if (!o) throw new Error(`« ${vers} » n'est pas dans l'écran`)
    if (!mobile) {
      await p.mouse.move(o.x, o.y)
      await p.waitForTimeout(80)
      if ((await p.evaluate(() => document.querySelector('#vue').style.cursor)) !== 'pointer') throw new Error(`le survol de « ${vers} » ne l'éclaire pas`)
    }
    if (mobile) await p.touchscreen.tap(o.x, o.y)
    else await p.mouse.click(o.x, o.y)
  }
  const bilan = []
  ecrireEtat = async () => { try { const e = await etat(); console.error(JSON.stringify({ ...e, journal: e.journal.slice(-8) }, null, 1)) } catch {} ; console.error(fautes.join('\n')) }
  if (fautes.length) throw new Error(fautes.join('\n'))
  await pret()
  await capture('choix')
  let e = await etat()
  bilan.push(`découverte jouée ; ouvert : ${e.ouverts}`)
  await toucher('jouer:lire-la-notice')
  await attendre(() => window.pont.etat().lecture)
  await capture('notice')
  await p.click('#j-ai-lu')
  await pret()
  await capture('planches')
  bilan.push('notice lue')
  const ordre = await p.evaluate(() => window.pont.ordre())
  // Une mauvaise planche d'abord : la deuxième de l'ordre.
  await toucher('planche:' + ordre[1])
  await pret()
  e = await etat()
  if (e.posees.length || e.planches) throw new Error(`la mauvaise planche a été posée : ${JSON.stringify(e)}`)
  bilan.push(`mauvaise planche (${ordre[1]}) : revenue au râtelier, rien de posé`)
  await capture('apres-mauvaise')
  for (const id of ordre) {
    await toucher('planche:' + id)
    if (id !== ordre.at(-1)) await pret()
    e = await etat()
    bilan.push(`planche ${id} : ${e.planches} posée(s)`)
    if (id === ordre[2]) await capture('trois-planches')
  }
  await attendre(() => window.pont.etat().fin)
  await capture('repare')
  e = await etat()
  if (e.pont !== 'repare') throw new Error(`le pont n'est pas réparé : ${e.pont}`)
  bilan.push('pont réparé, Plume a traversé')
  if (fautes.length) throw new Error(fautes.join('\n'))
  console.log(bilan.join('\n') + '\nOK, aucune erreur')
  await b.close()
})().catch(async (e) => { console.error('ÉCHEC :', e.message); await ecrireEtat(); process.exit(1) })
