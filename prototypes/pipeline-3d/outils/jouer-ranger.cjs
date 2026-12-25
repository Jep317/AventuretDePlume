// Le robot du tableau à ranger (`#etape=ranger`, page des indices) : les quinze papiers, lus puis rangés un à un.
//   PAGE=poste-mystere npx vite build ; node outils/jouer-ranger.cjs [dossier] [--fin (seulement l'arrivée et la fin)]
const { lancerNavigateur } = require('./robot.cjs')
const path = require('path'), fs = require('fs')
const CASES = { 'encre-violette': 'qui', 'grosses-lettres': 'qui', 'odeur-de-mure': 'qui', 'tache-violette': 'comment', 'porte-fermee': 'comment', 'poeme-bleu': 'qui', 'laine-violette': 'qui', 'lettres-attachees': 'qui', 'berenice-etoiles': 'pourquoi', 'merci-pour-la-nuit': 'qui', 'terre-fraiche': 'comment', 'regle-des-gardiens': 'pourquoi', 'derniere-gardienne': 'qui', 'patte-violette': 'qui', clochette: 'qui' }
;(async () => {
  const dir = process.argv.slice(2).find((a) => !a.startsWith('--')) || '/tmp/jouer-ranger', fin = process.argv.includes('--fin')
  fs.mkdirSync(dir, { recursive: true })
  const b = await lancerNavigateur(), erreurs = []
  const p = await (await b.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })).newPage()
  p.on('pageerror', (e) => erreurs.push(e.message))
  const etat = () => p.evaluate(() => window.mystere.etat())
  const attendre = (f, x) => p.waitForFunction(f, x, { timeout: 25000, polling: 60 })
  const photo = (n) => p.screenshot({ path: path.join(dir, n + '.jpg'), type: 'jpeg', quality: 88 })
  const toucher = async (nom) => {
    await attendre(() => window.mystere.etat().main)
    const xy = await p.evaluate((n) => window.mystere.ou(n), nom)
    await p.touchscreen.tap(xy.x, xy.y)
    await p.waitForTimeout(100)
  }
  try {
    await p.goto('file://' + path.join(__dirname, '../dist-poste-mystere/poste-mystere.html') + '#muet&sans-relance&vite=5&etape=ranger')
    await attendre(() => window.mystere?.etat().vue === 'tableau' && window.mystere.etat().main)
    await p.waitForTimeout(900); await photo('arrivee')
    for (const [id, bonne] of Object.entries(CASES)) {
      await attendre((i) => window.mystere.etat().papiers[i]?.startsWith('tablette') && window.mystere.etat().vue === 'tableau' && window.mystere.etat().main, id)
      await p.waitForTimeout(400)
      await toucher(`papier.${id}`)
      await attendre(() => window.mystere.etat().lecture)
      await p.waitForTimeout(700)
      if (!fin) await photo(id)
      await p.click('#j-ai-lu')
      await attendre(() => window.mystere.etat().tenu)
      await toucher(`case.${bonne}`)
      await attendre(([i, c]) => window.mystere.etat().papiers[i].startsWith(c), [id, bonne])
    }
    await p.waitForTimeout(2500); await photo('fin')
    console.log('OK   les quinze indices rangés ;', JSON.stringify((await etat()).papiers))
  } catch (e) { await photo('bloque'); console.log('RATÉ', e.message.slice(0, 300), JSON.stringify(await etat()).slice(0, 900)); process.exitCode = 1 }
  if (erreurs.length) { console.log('ERREURS', erreurs); process.exitCode = 1 }
  await b.close()
})()
