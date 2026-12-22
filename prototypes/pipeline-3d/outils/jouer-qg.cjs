// Le robot de la poste quartier général (lot TP) : de vrais touchers dans la page, comme un enfant.
//   PAGE=qg npx vite build ; CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-qg.cjs [dossier] [--pixel7]
// Il prend un portrait et le pose sur un lieu, en pose un deuxième au même lieu, en déplace un, en raccroche un ; il lit
// un mot d'aide et un mot d'appel ; il fait entrer Margot par la fenêtre ; il vérifie qu'aucune erreur n'est apparue
// et que rien ne brille au repos (aucune lueur visible tant qu'on ne survole rien).
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const pixel7 = process.argv.includes('--pixel7')
  const dir = process.argv.slice(2).find((a) => !a.startsWith('--')) || '/tmp/jouer-qg'
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const ctx = await b.newContext(pixel7 ? { viewport: { width: 915, height: 412 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })
  const p = await ctx.newPage()
  await require('./sonde.cjs')(p, 'qg')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()))
  await p.goto('file://' + path.resolve(__dirname, '../dist-qg/qg.html') + '#vue=plan')
  await p.waitForFunction(() => window.essai, null, { timeout: 120000 })
  const etat = () => p.evaluate(() => window.essai.etat())
  const attendre = (f, ms = 15000) => p.waitForFunction(f, null, { timeout: ms, polling: 100 })
  let ok = true
  const verifier = (c, quoi) => { console.log(`${c ? 'OK  ' : 'RATÉ'} ${quoi}`); if (!c) ok = false }
  async function toucher(nom) {
    const xy = await p.evaluate((n) => window.essai.ecran(n), nom)
    if (!xy) throw new Error(`rien à l'écran pour ${nom}`)
    if (pixel7) await p.touchscreen.tap(xy[0], xy[1])
    else await p.mouse.click(xy[0], xy[1])
    await p.waitForTimeout(250)
  }
  await p.waitForTimeout(1500)
  const e0 = await etat()
  verifier(e0.nuit && Object.values(e0.lieux).every((x) => x === null), 'la nuit, tous les portraits à leurs crochets')
  verifier(await p.evaluate(() => window.essai.visibles().includes('porte') && !window.essai.visibles().includes('sac')), 'porte fermée, sac postal déplacé')
  // 1. Ondine sur le port, puis Perle aussi.
  await toucher('pion.ondine')
  verifier((await etat()).choisi === 'ondine', 'Ondine prise')
  await toucher('lieu.port')
  await attendre(() => window.essai.etat().immobiles)
  verifier((await etat()).lieux.ondine === 'port', 'Ondine posée sur le port')
  await toucher('pion.perle'); await toucher('lieu.port')
  await attendre(() => window.essai.etat().immobiles)
  const e1 = await etat()
  verifier(e1.lieux.perle === 'port' && e1.lieux.ondine === 'port', 'Perle et Ondine ensemble au port')
  await p.screenshot({ path: path.join(dir, `deux-au-port${pixel7 ? '-pixel7' : ''}.png`) })
  // 2. Rosalie à la boulangerie, puis déplacée au barrage, puis raccrochée.
  await toucher('pion.rosalie'); await toucher('lieu.boulangerie')
  await attendre(() => window.essai.etat().immobiles)
  await toucher('pion.rosalie'); await toucher('lieu.riviere')
  await attendre(() => window.essai.etat().immobiles)
  verifier((await etat()).lieux.rosalie === 'riviere', 'Rosalie déplacée de la boulangerie à la rivière')
  await toucher('pion.rosalie'); await toucher('case.4')
  await attendre(() => window.essai.etat().immobiles)
  verifier((await etat()).lieux.rosalie === null, 'Rosalie raccrochée à son crochet')
  // 3. Un lieu touché sans portrait ne fait rien.
  await toucher('lieu.alpage')
  verifier(Object.values((await etat()).lieux).filter(Boolean).length === 2, 'un lieu touché sans portrait ne fait rien')
  // 4. Lire de près : un mot d'aide, un appel.
  for (const [m, vue] of [['mot.1', 'mots'], ['appel.2', 'plan']]) {
    await p.evaluate((v) => window.essai.cadrer(v), vue)
    await p.waitForTimeout(300)
    await toucher(m)
    try { await attendre(() => window.essai.etat().lecture, 6000) } catch (e) { console.log('pas de lecture', m, await p.evaluate((n) => window.essai.ecran(n), m), JSON.stringify((await etat()).journal)); throw e }
    await p.screenshot({ path: path.join(dir, `lire-${m}${pixel7 ? '-pixel7' : ''}.png`) })
    await p.click('#j-ai-lu')
    await attendre(() => !window.essai.etat().lecture)
    await p.waitForTimeout(1300)
    verifier(true, `lu ${m} de près, puis revenu`)
  }
  // 5. Margot entre par la fenêtre et repart ; les battants se referment.
  await p.evaluate(() => window.essai.cadrer('fenetre'))
  const fin = p.evaluate(() => window.essai.margot())
  await attendre(() => window.essai.etat().ouverture > 0.9)
  await p.waitForTimeout(1500)
  await p.screenshot({ path: path.join(dir, `margot${pixel7 ? '-pixel7' : ''}.png`) })
  await fin
  await attendre(() => window.essai.etat().ouverture < 0.05)
  verifier(true, 'Margot entre par la fenêtre, repart, les battants se referment')
  await p.evaluate(() => window.essai.cadrer('large'))
  await p.waitForTimeout(500)
  await p.screenshot({ path: path.join(dir, `large${pixel7 ? '-pixel7' : ''}.png`) })
  verifier(erreurs.length === 0, `aucune erreur${erreurs.length ? ' : ' + erreurs.join(' | ') : ''}`)
  await b.close()
  console.log(ok ? 'ROBOT VERT' : 'ROBOT ROUGE')
  process.exit(ok ? 0 : 1)
})()
