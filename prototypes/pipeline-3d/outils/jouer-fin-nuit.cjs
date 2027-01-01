// Le robot de la fin de la partie 3 en ligne (src/parties.ts) : la nuit de tempête passée, la partie attend le matin d'après.
// La partie gardée à la récompense est posée dans le navigateur (`nuit-reveil`, outils/reprise-parties.ts) : « À suivre ! », le village
// d'après la tempête (Lili et ses pots), le pont et la halte, le retour au même village, puis la carte ; la partie ne bouge pas.
// La nuit elle-même, jusqu'à cet écran : jouer-histoire.cjs ../../dist --depuis rive-est --jusque nuit.
// Sur le jeu en ligne construit avec la partie 3 : npm run build:en-ligne (à la racine).
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-fin-nuit.cjs [--lien ../../dist] [--captures dossier]
const { val, verif, lancerNavigateur } = require('./robot.cjs')
const { choisir, cle } = require('./heros.cjs')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')
const captures = val('--captures', '/tmp/fin-nuit')
fs.mkdirSync(captures, { recursive: true })
const CLE = cle('plume.aventure.reprise.essai')

;(async () => {
  const x = JSON.parse(execFileSync('npx', ['tsx', 'outils/reprise-parties.ts'], { cwd: path.join(__dirname, '..'), maxBuffer: 1e8 })).find((y) => y.nom === 'nuit-reveil')
  const partie = JSON.stringify({ version: 1, tableau: { page: x.page, bouton: 'Continuer ▶' }, transmis: x.transmis, point: { etat: x.etat, plus: x.plus } })
  const s = require('./serveur.cjs').servir(path.resolve(val('--lien', path.join(__dirname, '../../../dist'))))
  const b = await lancerNavigateur()
  const p = await (await b.newContext({ viewport: { width: 915, height: 412 } })).newPage(), fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  require('./serveur.cjs').surveiller(p, fautes)
  await choisir(p)
  await p.goto(s.base + 'lien.json')
  await p.evaluate(([k, v]) => localStorage.setItem(k, v), [CLE, partie])
  const photo = (n) => p.screenshot({ path: `${captures}/${n}.jpg`, type: 'jpeg', quality: 80 })
  const aSuivre = async (n) => {
    await p.goto(s.base + 'jouer.html?' + n + '#vite=6&muet&sans-annexes')
    await p.waitForFunction(() => document.querySelector('.titre').textContent === 'À suivre !' && document.querySelector('#carte .fin'), null, { timeout: 60000 })
    const boutons = await p.$$eval('#carte button', (l) => l.filter((y) => y.getClientRects().length).map((y) => y.textContent))
    verif(boutons.join() === '🧭 Continuer à explorer,🌉 Retourner au pont,🗺️ Revenir à la carte,📬 Le courrier du jour', 'les boutons de la fin : ' + boutons)
    await photo(n)
  }
  /** La page `page` est à l'écran, et l'enfant a la main. */
  const arriver = async (page, objet) => {
    await p.waitForFunction((y) => window.prologue.etat().page.startsWith(y) && !window.prologue.etat().carte, page, { timeout: 120000 })
    const f = p.frames().find((y) => y.url().includes('/' + page.split('#')[0]))
    await f.waitForFunction((o) => window[o]?.etat()?.pret, objet, { timeout: 120000 })
    return f
  }
  const viser = async (f, objet, vers) => {
    let m = null
    for (let k = 0, avant = null; k < 60; k++, avant = m) {
      m = await f.evaluate(([o, v]) => window[o].ou(v), [objet, vers])
      if (m && avant && Math.hypot(m.x - avant.x, m.y - avant.y) < 1) break
      await p.waitForTimeout(300)
    }
    verif(m, vers + ' ne se touche pas')
    await p.mouse.click(m.x, m.y)
  }
  const VILLAGE = 'tournee.html#promenade&apres-tempete'

  await aSuivre('a-suivre')
  await p.click('button:has-text("Continuer à explorer")', { force: true })
  let f = await arriver(VILLAGE, 'tournee')
  let e = await f.evaluate(() => window.tournee.etat())
  verif(e.lieu === 'village.rue-de-mirabou' && e.ouverts.includes('annexe:facades'), 'le village d’après la tempête : ' + JSON.stringify([e.lieu, e.ouverts]))
  await photo('village')
  await viser(f, 'tournee', 'village.place')
  await f.waitForFunction(() => window.tournee.etat().lieu === 'village.place' && window.tournee.etat().pret, null, { timeout: 60000 })
  await photo('place')
  await viser(f, 'tournee', 'riviere.rive-ouest')
  f = await arriver('pont.html#promenade', 'pont')
  e = await f.evaluate(() => window.pont.etat())
  verif(e.voie === 'firmin' && e.ouverts.includes('chemin:halte'), 'le pont : ' + JSON.stringify([e.voie, e.ouverts]))
  await viser(f, 'pont', 'chemin:halte')
  f = await arriver('rive-est.html#promenade', 'rive')
  await p.waitForTimeout(1500)
  await photo('halte')
  await viser(f, 'rive', 'riviere.rive-ouest')
  await f.click('#choix-ecrit button[data-choix="partir"]', { force: true, timeout: 60000 })
  f = await arriver('pont.html#promenade', 'pont')
  await viser(f, 'pont', 'aller:village.place')
  await f.click('button:has-text("Rentrer au village")', { force: true, timeout: 60000 })
  await arriver(VILLAGE, 'tournee')
  await aSuivre('a-suivre-revenu')
  await p.click('button:has-text("Retourner au pont")', { force: true })
  await arriver('pont.html#promenade', 'pont')
  verif((await p.evaluate((k) => localStorage.getItem(k), CLE)) === partie, 'la partie gardée a changé')
  verif(!fautes.length, fautes.join(' | '))
  console.log('OK  la fin de la nuit en ligne, et la promenade d’après la tempête')
  await b.close()
  s.serveur.close()
})().catch((e) => { console.error(e); process.exit(1) })
