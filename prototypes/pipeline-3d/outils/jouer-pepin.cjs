// Le robot de la rencontre avec Pépin (chapitre du mystère, lot JE5), dans la page de la montée construite, EN TOUCHANT
// L'ÉCRAN : montagne.html#pepin. Deux parties en même temps :
//   signer     le poème choisi dans la sacoche puis le tronc ; il signe ; on lit le poème ; Pépin propose sa chanson
//              (« une autre fois ») ; on redescend vers le village avec le poème signé ;
//   sans-nom   au téléphone couché : le tronc touché tout de suite ; le poème sans nom ; la chanson de même ; on redescend.
// Vérifié : rien d'autre ne s'ouvre tant que Pépin attend, la relance du choix se dit, l'état du moteur à la fin.
// Usage : [CHROMIUM=…] node outils/jouer-pepin.cjs [--voie signer] [--dossier d] [--captures d] [--taille 640x360]
const { chromium } = require('playwright')
const fs = require('node:fs'), path = require('node:path')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const captures = val('--captures', '/tmp/pepin'), dossier = path.resolve(val('--dossier', path.join(__dirname, '../apercus/prologue')))
fs.mkdirSync(captures, { recursive: true })
const verif = (c, m) => { if (!c) throw new Error(m) }
const VOIES = { signer: { taille: '1280x720', objet: 'poeme-signe', fait: 'signe' }, 'sans-nom': { taille: '915x412', doigt: true, objet: 'poeme-bleu', fait: 'sans-nom' } }

;(async () => {
  const { serveur } = require('./serveur.cjs').servir(dossier)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  let rate = 0
  await Promise.all(Object.entries(VOIES).filter(([v]) => val('--voie', v) === v).map(async ([voie, V]) => {
    const debut = Date.now(), [width, height] = val('--taille', V.taille).split('x').map(Number)
    const p = await (await b.newContext({ viewport: { width, height }, hasTouch: !!V.doigt })).newPage()
    const fautes = []; let n = 0
    p.setDefaultTimeout(60000); p.on('pageerror', (e) => fautes.push(e.message))
    const capture = (nom) => p.screenshot({ path: `${captures}/${voie}-${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 82, type: 'jpeg' })
    const etat = () => p.evaluate(() => window.montagne.etat())
    const toucher = async (id) => {
      await p.waitForFunction((x) => montagne.scene()?.etat().ouverts.includes(x), id); await p.waitForTimeout(1200)
      const [x, y] = await p.evaluate((i) => montagne.scene().ou(i), id)
      await (V.doigt ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
    }
    try {
      await p.goto(`http://localhost:${serveur.address().port}/montagne.html#muet&vite&annexes=neuf&pepin`)
      await p.waitForSelector('#aller', { state: 'visible' }); await capture('depart'); await p.click('#aller', { force: true })
      await p.waitForFunction(() => montagne.etat().attente === 'toucher')
      let e = await etat()
      verif(e.ouverts.join() === 'tronc-creux' && e.sacoche.join() === 'poeme-bleu', `au départ : ${e.ouverts} / ${e.sacoche}`)
      await p.waitForTimeout(1500); await capture('le-tronc')
      if (voie === 'signer') { await p.click('#sacoche .enveloppe'); await p.waitForFunction(() => montagne.etat().choisie === 'poeme-bleu'); await capture('poeme-en-main') }
      await toucher('tronc-creux')
      await p.waitForFunction(() => montagne.etat().choix.length === 2)
      await p.waitForTimeout(800); await capture('le-choix')
      e = await etat()
      verif(e.choix.join() === 'sans-nom,signer', `les boutons : ${e.choix}`)
      const avant = e.journal.length
      if (voie === 'signer') {
        await p.waitForFunction((k) => montagne.etat().journal.slice(k - 60).filter((l) => l.includes('Que fait-on')).length >= 2, avant)
        await capture('relance')
      }
      await p.click(`#choix button[data-id="${voie}"]`)
      if (voie === 'signer') {
        await p.waitForSelector('#recit:not([hidden])'); await capture('il-signe')
        const cadre = p.frameLocator('iframe').last()
        await cadre.locator('#j-ai-lu').waitFor({ state: 'visible' }); await p.waitForTimeout(500); await capture('le-poeme-signe')
        await cadre.locator('#j-ai-lu').click()
      }
      await p.waitForSelector('[data-choix="annexe-non"]'); await p.waitForTimeout(700); await capture('la-chanson')
      await p.click('[data-choix="annexe-non"]')
      await p.waitForFunction(() => montagne.etat().attente === 'toucher')
      e = await etat()
      verif(e.ouverts.includes('foret.lisiere') && e.ouverts.includes('annexe:chanson') && !e.ouverts.includes('montagne.alpage'), `après : ${e.ouverts}`)
      verif(e.possede.includes(V.objet), `la sacoche : ${e.possede}`)
      await p.waitForTimeout(2500); await capture('apres')
      await toucher('foret.lisiere')
      await p.waitForFunction(() => montagne.etat().fin); await capture('fin')
      e = await etat()
      verif(e.lieu === 'village.place' && e.possede.includes(V.objet) && e.joues['pepin-confie-son-poeme'], `à la fin : ${e.lieu} ${e.possede}`)
      verif(e.journal.some((l) => l.includes(`"poeme":"${V.fait}"`)), 'le choix n’est pas gardé')
      fautes.push(...e.erreurs)
      verif(!fautes.length, 'erreurs : ' + fautes.join(' | '))
      console.log(`${voie} : OK (${n} captures, ${Math.round((Date.now() - debut) / 1000)} s)`)
    } catch (x) { rate++; await capture('echec').catch(() => {}); console.log(`${voie} : ÉCHEC ${x.message.split('\n')[0]} ${fautes.join(' | ')}\n${JSON.stringify((await etat().catch(() => ({}))).journal?.slice(-12))}`) }
  }))
  await b.close(); serveur.close()
  process.exit(rate ? 1 : 0)
})()
