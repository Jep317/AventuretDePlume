// Le robot du petit train en promenade (Jérémie, 26/12) : la partie ouverte en ligne finie, « Continuer à explorer », le rond de la
// gare au bout de la rue, le train, et l'on descend au moulin (le pont) ou à la halte de l'autre rive, puis on en revient.
//   augustin : le pont d'Augustin est réparé : la halte, ce qui y est encore fermé, le moulin en train, la halte, le village à pied ;
//   firmin, aucune… : la voie est coupée : Hector le dit, un seul billet, le moulin, puis Mirabou.
// La partie gardée ne change pas. Sur le jeu en ligne construit (npm run build:en-ligne, à la racine).
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-train-promenade.cjs [augustin|partagee|firmin|aucune] [--lien ../../dist] [--captures dossier] [--taille 915x412]
const { args, val, verif, lancerNavigateur } = require('./robot.cjs')
const { choisir, cle } = require('./heros.cjs')
const { jouerLeTrain } = require('./train-robot.cjs')
const path = require('node:path')
const fs = require('node:fs')
const voie = args.find((a) => ['augustin', 'partagee', 'firmin', 'aucune'].includes(a)) ?? 'augustin'
const captures = val('--captures', '/tmp/train-promenade')
const [width, height] = val('--taille', '915x412').split('x').map(Number)
fs.mkdirSync(captures, { recursive: true })
const REPRISE = cle('plume.aventure.reprise.essai')

;(async () => {
  const s = require('./serveur.cjs').servir(path.resolve(val('--lien', path.join(__dirname, '../../../dist'))))
  const b = await lancerNavigateur()
  const p = await (await b.newContext({ viewport: { width, height } })).newPage(), fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const photo = (n) => p.screenshot({ path: `${captures}/${voie}-${n}.jpg`, type: 'jpeg', quality: 80 })
  const garde = () => p.evaluate((k) => localStorage.getItem(k), REPRISE)
  /** Le tableau `page`, quand l'enfant y a la main. */
  const dans = async (page, nom) => {
    await p.waitForFunction((x) => window.prologue?.etat().page.startsWith(x) && !window.prologue.etat().carte, page, { timeout: 180000 })
    const f = p.frames().find((x) => x.url().includes('/' + page.split('#')[0]))
    await f.waitForFunction((n) => window[n]?.etat()?.pret, nom, { timeout: 180000 })
    return f
  }
  const toucher = async (f, nom, vers) => {
    let m = null
    for (let k = 0, avant = null; k < 60; k++, avant = m) {
      m = await f.evaluate(([n, v]) => window[n].ou(v), [nom, vers])
      if (m && avant && Math.hypot(m.x - avant.x, m.y - avant.y) < 1) break
      await p.waitForTimeout(250)
    }
    verif(m && m.x > 0 && m.y > 0 && m.x < width && m.y < height, `${vers} n'est pas dans l'image : ${JSON.stringify(m)}`)
    await p.mouse.click(m.x, m.y)
  }
  /** Le train s'ouvre par-dessus le tableau. */
  const leTrain = async () => {
    await p.waitForFunction(() => [...document.querySelectorAll('iframe')].some((c) => c.contentDocument?.querySelector('#cadre-train')), null, { timeout: 60000 })
    let f
    for (let k = 0; k < 240 && !(f = p.frames().find((x) => x.url().includes('/train.html'))); k++) await p.waitForTimeout(250)
    await f.waitForFunction(() => window.train?.etat().billets.length, null, { timeout: 120000 })
    return f
  }
  try {
    await choisir(p)
    await p.goto(s.base + 'lien.json')
    await p.evaluate(([k, ks, voie]) => {
      localStorage.setItem(k, JSON.stringify({ version: 1, tableau: { page: 'rive-est.html#arrivee=pont', bouton: 'Continuer ▶' }, transmis: { voie }, point: { etat: { lieu: 'riviere.rive-est' }, plus: { reveil: true } } }))
      if (voie !== 'aucune') localStorage.setItem(ks, JSON.stringify({ version: 1, faits: { 'riviere.voie': voie }, indices: [], traversees: [] }))
    }, [REPRISE, cle('plume.aventure.souvenirs.essai'), voie])
    await p.goto(s.base + 'jouer.html#vite=6&muet&sans-annexes')
    await p.click('button:has-text("Continuer à explorer")', { force: true, timeout: 60000 })
    const avant = await garde()
    const v = await dans('tournee.html#promenade', 'tournee')
    await photo('1-rue')
    await toucher(v, 'tournee', 'village.gare')
    let t = await leTrain()
    const billets = await t.evaluate(() => window.train.etat().billets)
    verif(billets.join() === (voie === 'augustin' ? 'moulin,rive-est' : 'moulin'), `les billets : ${billets}`)
    if (voie !== 'augustin') await t.waitForFunction(() => window.train.etat().journal.some((x) => x.includes('ne passe pas encore la rivière')), null, { timeout: 30000 })
    await photo('2-gare')
    if (voie === 'augustin') {
      await jouerLeTrain(p, t, ['rive-est'], {})
      let h = await dans('rive-est.html#promenade', 'rive')
      await p.waitForTimeout(2500)
      await photo('3-halte')
      const e = await h.evaluate(() => window.rive.etat())
      console.log('    ouvert à la halte : ' + e.ouverts.join(', ') + ' ; ronds : ' + JSON.stringify(await h.evaluate(() => window.rive.ronds())))
      await toucher(h, 'rive', 'ferme:foret.lisiere')
      await h.waitForFunction(() => window.rive.etat().journal.some((x) => x.includes('Elle est encore fermée')), null, { timeout: 30000 })
      await photo('4-halte-fermee')
      await h.waitForFunction(() => window.rive.etat().pret, null, { timeout: 60000 })
      await h.click('#choix-ecrit button[data-choix="train"]', { force: true })
      await jouerLeTrain(p, await leTrain(), ['moulin'], {})
      const q = await dans('pont.html#promenade', 'pont')
      await photo('5-pont')
      await q.click('#choix-ecrit button[data-choix="train"]', { force: true })
      await jouerLeTrain(p, await leTrain(), ['rive-est'], {})
      h = await dans('rive-est.html#promenade', 'rive')
      await toucher(h, 'rive', 'riviere.rive-ouest')
      await h.click('#choix-ecrit button[data-choix="partir"]', { force: true, timeout: 60000 })
    } else await jouerLeTrain(p, t, ['moulin'], {})
    const q = await dans('pont.html#promenade', 'pont')
    verif((await q.evaluate(() => window.pont.etat().voie)) === voie, 'la voie du pont a changé')
    await photo('6-pont')
    // Le retour en train, sauf si la dispute n'est pas encore entendue de près (voie « aucune »).
    if (await q.$('#choix-ecrit button[data-choix="train"]')) {
      await q.click('#choix-ecrit button[data-choix="train"]', { force: true })
      await jouerLeTrain(p, await leTrain(), ['mirabou'], {})
      await dans('tournee.html#promenade', 'tournee')
      await photo('7-retour')
    } else console.log('    (pas de train au moulin)')
    verif((await garde()) === avant, 'la promenade a touché à la partie gardée')
    verif(!fautes.length, fautes.join(' | '))
    console.log(`OK (${voie})`)
  } catch (e) { await photo('rate'); console.error('RATÉ', voie, e.message, fautes.join(' | ')); process.exitCode = 1 }
  await b.close()
  s.serveur.close()
})()
