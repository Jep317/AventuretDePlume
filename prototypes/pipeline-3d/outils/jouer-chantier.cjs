// Robot du banc du chantier du barrage (lot T2 du pont) : joue les gestes des castors (Copeau taille, Brindille cale et
// repêche, Firmin dirige et tient son plan, ils boudent), puis monte le barrage d'après le plan en TOUCHANT l'image comme
// l'enfant (une chose, puis un piquet) : une mauvaise place d'abord (elle doit revenir sur la berge, rien de posé), puis
// les quatre bonnes ; le barrage doit être fermé (le lac haut, l'eau d'aval basse). Captures dans le dossier donné.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-chantier.cjs [dossier] [--taille 915x412]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2)
  const dir = args.find((a) => !a.startsWith('--') && !/^\d+x\d+$/.test(a)) ?? '/tmp/chantier'
  const taille = (args.includes('--taille') ? args[args.indexOf('--taille') + 1] : '1280x720').split('x').map(Number)
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: taille[0], height: taille[1] } })
  await require('./sonde.cjs')(p, 'chantier')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if ((m.type() === 'warning' || m.type() === 'error') && !m.text().includes('GL Driver')) erreurs.push(m.text()) })
  await p.goto('file://' + path.resolve('dist-chantier/chantier.html'))
  await p.waitForFunction(() => window.essai, null, { timeout: 90000 })
  const etat = () => p.evaluate(() => window.essai.etat)
  const avancer = (s) => p.evaluate((s) => window.essai.avancer(s), s)
  let n = 0
  const photo = async (nom) => p.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}-${nom}.png`) })
  const vue = (v) => p.evaluate((v) => window.essai.cadrer(v), v)
  /** Joue jusqu'à ce que la page ne soit plus occupée. */
  async function finir(max = 40) { for (let s = 0; s < max; s += 0.5) { await avancer(0.5); if (!(await etat()).occupe) return } throw new Error('trop long : ' + JSON.stringify(await etat())) }
  async function toucher(qui) {
    const [x, y] = await p.evaluate((q) => window.essai.ecran(q), qui)
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.up()
  }
  const faits = []
  await avancer(0.5)
  await photo('debut')
  // Les gestes, un par un.
  await vue('berge')
  await p.evaluate(() => window.essai.lancer('tailler'))
  await avancer(1.8); await photo('copeau-ronge'); await avancer(2.5)
  await vue('chantier')
  await p.evaluate(() => window.essai.lancer('caler'))
  await avancer(3.2); await photo('brindille-cale'); await avancer(5.5)
  await p.evaluate(() => window.essai.lancer('repecher'))
  await avancer(3.6); await photo('brindille-repeche'); await avancer(4.0); await photo('planche-poussee'); await avancer(2)
  await p.evaluate(() => window.essai.lancer('plan'))
  await avancer(1.2); await vue('berge'); await photo('firmin-plan')
  await p.evaluate(() => window.essai.lancer('plan'))
  await p.evaluate(() => window.essai.lancer('bouder'))
  await avancer(1.2); await photo('ils-boudent')
  await p.evaluate(() => window.essai.lancer('bouder'))
  await avancer(1)
  faits.push('gestes joués')
  // Le chantier, en touchant l'image : d'abord une mauvaise place (la pierre en bas).
  await vue('berge')
  await avancer(0.3)
  await toucher('pierre')
  if ((await p.evaluate(() => window.essai.choisie)) !== 'pierre') throw new Error('la pierre ne se touche pas')
  await vue('piquets'); await avancer(0.2)
  await toucher('place.en-bas')
  await avancer(5); await photo('mauvaise-place')
  await finir()
  let e = await etat()
  if (e.posees.length) throw new Error('la mauvaise place a été posée : ' + JSON.stringify(e))
  faits.push('mauvaise place revenue')
  const lac0 = e.lac
  for (const [c, pl] of [['poutre', 'en-bas'], ['fagot', 'dessus'], ['boue', 'entre'], ['pierre', 'devant']]) {
    await vue('berge'); await avancer(0.2)
    await toucher(c)
    if ((await p.evaluate(() => window.essai.choisie)) !== c) throw new Error(`${c} ne se touche pas`)
    await vue('piquets'); await avancer(0.2)
    await toucher('place.' + pl)
    await finir()
    e = await etat()
    if (!e.posees.includes(pl)) throw new Error(`${c} pas posé : ` + JSON.stringify(e))
    await vue('chantier'); await avancer(0.2); await photo('pose-' + pl)
    faits.push(`${c} ${pl} (lac ${e.lac.toFixed(2)})`)
  }
  if (e.etat !== 'ferme' || !(e.lac > lac0 + 0.3) || !(e.aval < -0.7)) throw new Error('barrage pas fermé : ' + JSON.stringify(e))
  await vue('piquets'); await avancer(0.2); await photo('barrage-fini')
  console.log(faits.join(' ; '))
  if (erreurs.length) { console.log('ERREURS', erreurs); process.exitCode = 1 } else console.log(`OK (${taille.join('x')})`)
  await b.close()
})()
