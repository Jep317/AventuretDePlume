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

/** Toucher ce que rend `ou` (dans le cadre `f`), une fois l'image posée. */
async function viser(p, f, ou, quoi) {
  let m = null
  for (let k = 0, avant = null; k < 60; k++, avant = m) {
    m = await f.evaluate(ou)
    if (m && avant && Math.hypot(m.x - avant.x, m.y - avant.y) < 1) break
    await p.waitForTimeout(300)
  }
  verif(m, `${quoi} ne se touche pas`)
  await p.mouse.click(m.x, m.y)
}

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
      verif(boutons.join() === '🧭 Continuer à explorer,🌉 Retourner au pont,🗺️ Revenir à la carte,📬 Le courrier du jour', `${nom} : les boutons de la fin : ${boutons}`)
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
      // Sur la place, le chemin du moulin mène au pont, avec la voie de l'enfant (Jérémie, 26/12) ; de là, on rentre au village.
      const o = await v.evaluate(() => window.tournee.ou('village.place'))
      await p.mouse.click(o.x, o.y)
      await v.waitForFunction(() => window.tournee.etat().lieu === 'village.place' && window.tournee.etat().pret, null, { timeout: 120000 })
      console.log('    ouvert sur la place : ' + (await v.evaluate(() => window.tournee.etat().ouverts)).join(', '))
      await viser(p, v, () => window.tournee.ou('riviere.rive-ouest'), 'le chemin du moulin')
      const auPont = async () => {
        await p.waitForFunction(() => window.prologue.etat().page.startsWith('pont.html#promenade') && !window.prologue.etat().carte, null, { timeout: 240000 })
        const f = p.frames().find((x) => x.url().includes('/pont.html'))
        await f.waitForFunction(() => window.pont?.etat().pret, null, { timeout: 240000 })
        return f
      }
      let q = await auPont(), r = await q.evaluate(() => window.pont.etat())
      console.log('    ouvert au pont : ' + r.ouverts.join(', '))
      verif(r.voie === voie && [...(voie === 'partagee' ? [] : ['aller:riviere.grenier']), 'aller:riviere.berge-aux-saules', 'aller:grottes.entree', 'aller:village.place'].every((x) => r.ouverts.includes(x)), `${nom} : le pont de la promenade : ${JSON.stringify([r.voie, r.pont, r.ouverts])}`)
      await p.waitForTimeout(2500)
      await photo('promenade-pont')
      // À pied jusqu'à la halte, où la suite est fermée, et retour.
      verif(!r.ouverts.includes('chemin:est'), `${nom} : le pont de la promenade mène à la suite`)
      if (r.ouverts.includes('chemin:halte')) {
        await viser(p, q, () => window.pont.ou('chemin:halte'), 'le chemin de la halte')
        await p.waitForFunction(() => window.prologue.etat().page.startsWith('rive-est.html#promenade') && !window.prologue.etat().carte, null, { timeout: 240000 })
        const h = p.frames().find((f) => f.url().includes('/rive-est.html'))
        await h.waitForFunction(() => window.rive?.etat()?.pret, null, { timeout: 240000 })
        await p.waitForTimeout(2500)
        await photo('promenade-halte')
        const e = await h.evaluate(() => ({ ...window.rive.etat(), ronds: window.rive.ronds().map((x) => x.vers) }))
        console.log('    ronds à la halte : ' + e.ronds.join(', '))
        verif(e.ronds.every((x) => ['train', 'riviere.rive-ouest'].includes(x)) && e.ouverts.includes('train') === (voie === 'augustin'), `${nom} : la halte de la promenade : ${JSON.stringify([e.ronds, e.ouverts])}`)
        await viser(p, h, () => window.rive.ou('ferme:foret.lisiere'), 'la forêt')
        await h.waitForFunction(() => document.body.textContent.includes('Elle est encore fermée'), null, { timeout: 60000 })
        await photo('promenade-suite-fermee')
        await h.waitForFunction(() => window.rive.etat().pret, null, { timeout: 120000 })
        await viser(p, h, () => window.rive.ou('riviere.rive-ouest'), 'le chemin du pont')
        await h.click('#choix-ecrit button[data-choix="partir"]', { force: true, timeout: 60000 })
        q = await auPont()
      }
      // Aux grottes et retour, puis au village : le pont est toujours là.
      await viser(p, q, () => window.pont.ou('aller:grottes.entree'), 'le sentier des grottes')
      await q.click('button:has-text("Aller aux grottes")', { force: true, timeout: 60000 })
      await p.waitForFunction(() => window.prologue.etat().page === 'grottes-jeu.html#promenade' && !window.prologue.etat().carte, null, { timeout: 240000 })
      const g = p.frames().find((x) => x.url().includes('/grottes-jeu.html'))
      await g.evaluate(() => parent.postMessage({ plume: true, fin: true, suite: { vers: 'riviere' } }, '*'))
      q = await auPont()
      await viser(p, q, () => window.pont.ou('aller:village.place'), 'le chemin du village')
      await q.click('button:has-text("Rentrer au village")', { force: true, timeout: 60000 })
      await p.waitForFunction(() => window.prologue.etat().page === 'tournee.html#promenade' && !window.prologue.etat().carte, null, { timeout: 240000 })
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
