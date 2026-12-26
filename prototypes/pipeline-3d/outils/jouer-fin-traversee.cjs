// Le robot de la fin de la partie 2 en ligne (src/parties.ts) : la rivière passée, par CHAQUE chemin, sans rejouer le pont.
// Pour chacun : la partie gardée au début de la rive est, « Reprendre », la halte et son panneau, la récompense (la phrase du
// chemin, 20 gemmes, les deux lettres), « À suivre ! », la même chose en rouvrant la page, et le courrier du jour qui s'ouvre.
// Sur le jeu en ligne construit avec la partie 2 : npm run build:en-ligne (à la racine).
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-fin-traversee.cjs [--lien ../../dist] [--seulement pont,train] [--captures dossier] [--taille 915x412]
const { passerLaFin } = require('./fin-journee-robot.cjs')
const { val, verif, lancerNavigateur } = require('./robot.cjs')
const { choisir, cle } = require('./heros.cjs')
const path = require('node:path')
const fs = require('node:fs')
const captures = val('--captures', '/tmp/fin-traversee')
const [width, height] = val('--taille', '915x412').split('x').map(Number)
fs.mkdirSync(captures, { recursive: true })
// Le chemin : ce que jouer.ts met dans l'adresse, la voie de la rivière, un bout de la phrase attendue.
const CHEMINS = {
  pont: ['arrivee=pont', 'augustin', 'Le pont est réparé'],
  train: ['arrivee=pont&train', 'augustin', 'Le petit train'],
  ensemble: ['arrivee=pont', 'partagee', 'Augustin et Firmin'],
  passerelle: ['arrivee=passerelle', 'firmin', 'Le barrage des castors'],
  radeau: ['arrivee=radeau', 'aucune', 'Notre radeau'],
  grottes: ['arrivee=grottes', 'aucune', 'par-dessous'],
  crique: ['arrivee=crique', 'aucune', 'en bateau'],
}
const seulement = val('--seulement', Object.keys(CHEMINS).join(',')).split(',')
const REPRISE = cle('plume.aventure.reprise.essai')

;(async () => {
  const s = require('./serveur.cjs').servir(path.resolve(val('--lien', path.join(__dirname, '../../../dist'))))
  const b = await lancerNavigateur()
  for (const nom of seulement) {
    const [adresse, voie, phrase] = CHEMINS[nom]
    const c = await b.newContext({ viewport: { width, height } })
    const p = await c.newPage(), fautes = []
    p.on('pageerror', (e) => fautes.push(String(e)))
    require('./serveur.cjs').surveiller(p, fautes)
    await choisir(p)
    await p.goto(s.base + 'lien.json')
    await p.evaluate(([k, ks, page, voie]) => {
      const jeu = JSON.parse(localStorage.getItem('plume.save') ?? '{"version":2}')
      localStorage.setItem('plume.save', JSON.stringify({ ...jeu, gems: 7 }))
      localStorage.setItem(k, JSON.stringify({ version: 1, tableau: { page, bouton: 'Continuer ▶' }, transmis: { voie }, point: null }))
      if (voie !== 'aucune') localStorage.setItem(ks, JSON.stringify({ version: 1, faits: { 'riviere.voie': voie }, indices: [], traversees: [] }))
    }, [REPRISE, cle('plume.aventure.souvenirs.essai'), `rive-est.html#${adresse}`, voie])
    await p.goto(s.base + 'jouer.html#vite=6&muet&sans-annexes')
    await p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 180000 })
    await p.click('#aller', { force: true })
    const f = p.frames().find((x) => x.url().includes('/rive-est.html'))
    await f.waitForFunction(() => window.rive?.etat().lecture, null, { timeout: 240000 })
    await f.click('#j-ai-lu', { force: true })
    const photo = (n) => p.screenshot({ path: `${captures}/${nom}-${n}.jpg`, type: 'jpeg', quality: 80 })
    await f.waitForSelector('.fin-journee[data-etape="journee"]', { timeout: 240000 })
    const dite = await f.evaluate(() => document.querySelector('.fj-parole').textContent.replace(/\u00a0/g, ' '))
    verif(dite.includes(phrase), `${nom} : la phrase est « ${dite} »`)
    await photo('phrase')
    await passerLaFin(f, 'traversee', photo)
    const aSuivre = async (n) => {
      await p.waitForFunction(() => document.querySelector('.titre').textContent === 'À suivre !' && document.querySelector('#carte .fin'), null, { timeout: 60000 })
      const boutons = await p.$$eval('#carte button', (l) => l.filter((x) => x.getClientRects().length).map((x) => x.textContent))
      verif(boutons.join() === '🧭 Continuer à explorer,🗺️ Revenir à la carte,📬 Le courrier du jour', `${nom} : les boutons de la fin : ${boutons}`)
      await photo(n)
    }
    const garde = () => p.evaluate((k) => localStorage.getItem(k), REPRISE)
    await aSuivre('a-suivre')
    const avant = await garde(), partie = JSON.parse(avant)
    verif(partie.point.plus.reveil === true && partie.point.etat.lieu === 'riviere.rive-est' && partie.tableau.page === `rive-est.html#${adresse}`, `${nom} : la partie gardée n'attend pas la suite`)
    await p.reload()
    await aSuivre('a-suivre-rouvert')
    verif((await garde()) === avant, `${nom} : la partie gardée a changé`)
    verif((await p.evaluate(() => JSON.parse(localStorage.getItem('plume.save')).gems)) === 27, `${nom} : les 20 gemmes ne sont pas dans la bourse, une seule fois`)
    if (nom === seulement[0]) {
      // Continuer à explorer : le village d'avant la tempête, sans toucher à la partie gardée ; la maison ramène à la carte.
      await p.click('button:has-text("Continuer à explorer")', { force: true })
      await p.waitForFunction(() => window.prologue.etat().page === 'tournee.html#promenade' && !window.prologue.etat().carte, null, { timeout: 240000 })
      const v = p.frames().find((x) => x.url().includes('/tournee.html'))
      await v.waitForFunction(() => window.tournee?.etat().pret, null, { timeout: 240000 })
      const e = await v.evaluate(() => window.tournee.etat())
      verif(e.lieu === 'village.rue-de-mirabou' && !e.ouverts.includes('annexe:facades'), `${nom} : la promenade : ${JSON.stringify([e.lieu, e.ouverts])}`)
      console.log('    ouvert dans la rue : ' + e.ouverts.join(', '))
      await photo('promenade')
      // Sur la place, le chemin du moulin mène à la suite : la mascotte dit qu'elle est encore fermée.
      const o = await v.evaluate(() => window.tournee.ou('village.place'))
      await p.mouse.click(o.x, o.y)
      await v.waitForFunction(() => window.tournee.etat().lieu === 'village.place' && window.tournee.etat().pret, null, { timeout: 120000 })
      let m = null
      for (let k = 0, avant = null; k < 40; k++, avant = m) {
        m = await v.evaluate(() => window.tournee.ouFerme('riviere.rive-ouest', true))
        if (m && avant && Math.hypot(m.x - avant.x, m.y - avant.y) < 1) break
        await p.waitForTimeout(400)
      }
      verif(m, `${nom} : le chemin du moulin ne se touche pas`)
      await p.mouse.click(m.x, m.y)
      await v.waitForFunction(() => window.tournee.etat().journal.some((l) => l.includes('Elle est encore fermée')), null, { timeout: 60000 })
      await photo('promenade-suite-fermee')
      console.log('    ouvert sur la place : ' + (await v.evaluate(() => window.tournee.etat().ouverts)).join(', '))
      verif((await garde()) === avant, `${nom} : la promenade a touché à la partie de l'histoire`)
      await p.click('#maison', { force: true })
      await p.waitForURL((u) => !u.pathname.endsWith('jouer.html'), { timeout: 60000 })
      await p.goto(s.base + 'jouer.html#vite=6&muet&sans-annexes')
      await aSuivre('a-suivre-revenu')
      await p.click('button:has-text("Le courrier du jour")', { force: true })
      await p.waitForFunction(() => window.prologue.etat().page === 'tournee.html#courrier' && !window.prologue.etat().carte, null, { timeout: 240000 })
      verif((await garde()) === avant, `${nom} : le courrier a touché à la partie de l'histoire`)
      await photo('courrier')
    }
    verif(!fautes.length, `${nom} : ${fautes.join(' | ')}`)
    console.log(`OK  ${nom} : « ${dite} »`)
    await c.close()
  }
  await b.close()
  s.serveur.close()
})().catch((e) => { console.error(e); process.exit(1) })
