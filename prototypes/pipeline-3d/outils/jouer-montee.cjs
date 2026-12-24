// Robot de la montée au sommet (lot JF2) : sentier-jeu.html, joué comme un enfant, à la souris ou au doigt : qui marche
// devant (bouton), la lettre (« J'ai lu »), une planche fausse d'abord (--erreur), l'aide demandée (--aide), la bonne planche
// aux trois carrefours, jusqu'au sommet. Il vérifie que rien ne reste bloqué, que les planches se touchent là où on les voit,
// que Chevrette est retrouvée si elle s'était sauvée, et que rien ne désigne la planche.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-montee.cjs [dist-sentier-jeu/sentier-jeu.html] [--voie A|B|passe|aucune]
//   [--chevrette echappee] [--devant margot|gisele|mascotte] [--erreur] [--aide] [--taille 915x412] [--doigt] [--carrefour 2] [--captures dossier]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { choisir, adresse } = require('./heros.cjs')
;(async () => {
  const args = process.argv.slice(2)
  const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
  const fichier = args[0] && !args[0].startsWith('--') ? args[0] : 'dist-sentier-jeu/sentier-jeu.html'
  const voie = opt('--voie', 'A'), chevrette = opt('--chevrette', 'abri'), devant = opt('--devant', 'margot'), captures = opt('--captures')
  const erreur = args.includes('--erreur'), aide = args.includes('--aide'), doigt = args.includes('--doigt'), depuis = Number(opt('--carrefour', 1))
  const [width, height] = opt('--taille', '1280x720').split('x').map(Number)
  if (captures) fs.mkdirSync(captures, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width, height }, hasTouch: doigt })
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => m.type() === 'error' && !/GL Driver|404|ERR_FAILED/.test(m.text()) && erreurs.push(m.text()))
  await choisir(p)
  await p.goto(`${adresse('sentier-jeu', fichier)}#muet&vite&sans-relance&voie=${voie}&chevrette=${chevrette}${depuis > 1 ? `&carrefour=${depuis}&devant=${devant}` : ''}`)
  await p.waitForFunction(() => window.montee, null, { timeout: 120000 })
  const etat = () => p.evaluate(() => window.montee.etat())
  const toucher = ([x, y]) => (doigt ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
  let n = 0
  const photo = async (nom) => { if (captures) await p.screenshot({ path: path.join(captures, `${String(++n).padStart(2, '0')}-${nom}.jpg`), type: 'jpeg', quality: 80 }) }
  const exiger = (ok, quoi, e) => { if (!ok) throw new Error(`${quoi} : ${JSON.stringify(e)}`) }
  const t0 = Date.now(), faux = new Set(), aides = new Set(), vus = new Set()
  let dernierRecit = ''
  try {
    for (;;) {
      const e = await etat()
      exiger(!erreurs.length && !e.erreurs.length, 'erreur dans la page', [...erreurs, ...e.erreurs])
      exiger(Date.now() - t0 < 420000, 'bloqué', e)
      const recit = e.journal.filter((l) => l.startsWith('(')).at(-1)
      if (captures && recit !== dernierRecit && e.voile < 0.3) { dernierRecit = recit; await photo('recit') }
      if (e.fin) { await photo('fin'); break }
      if (e.attente === 'choix' && (await p.locator('#choix-ecrit button').count())) { await photo('choix'); await p.click(`#choix-ecrit [data-choix="${devant}"]`) }
      else if (e.lettre && e.attente === 'lettre' && e.voile < 0.05) { if (!vus.has('l' + e.carrefour)) { vus.add('l' + e.carrefour); await photo(`lettre-${e.carrefour + 1}`) } await p.click('#lettre-lue') }
      else if (e.attente === 'planche' && e.pret && !e.lettre) {
        const bon = await p.evaluate(() => window.montee.bonne()), k = e.carrefour
        const planches = e.ouverts.filter((x) => x.startsWith('planche:'))
        exiger(planches.length === 3, 'trois planches ouvertes', e)
        if (aide && !aides.has(k)) { aides.add(k); await p.click('#demander'); await p.waitForTimeout(300); await photo(`aide-${k + 1}`); continue }
        if (!vus.has(k)) { vus.add(k); await photo(`carrefour-${k + 1}`) }
        let cible = `planche:${bon}`
        if (erreur && !faux.has(k)) { faux.add(k); cible = planches.find((x) => x !== cible) }
        const ou = await p.evaluate((id) => window.montee.ou(id), cible)
        exiger(ou && ou[0] > 0 && ou[1] > 0 && ou[0] < width && ou[1] < height, `${cible} hors de l'image`, ou)
        await toucher(ou)
        await p.waitForTimeout(400)
      }
      await p.waitForTimeout(150)
    }
    const e = await etat()
    exiger(e.lieu === 'montagne.sommet' && e.carrefour === 3, 'arrivé au sommet', e)
    exiger(chevrette !== 'echappee' || e.retrouvee, 'Chevrette retrouvée', e)
    for (const k of faux) exiger(e.journal.some((l) => l.includes('on revient')), `l'erreur du carrefour ${k + 1}`, e)
    if (aide) exiger(e.journal.filter((l) => l.startsWith("(on demande de l'aide)")).length === aides.size, 'les aides', e)
    console.log(`Montée voie ${voie} (${e.provisions}), Chevrette ${chevrette}, devant ${devant}, ${width}x${height}${erreur ? ', avec erreurs' : ''}${aide ? ', avec aides' : ''} : arrivée au sommet en ${Math.round((Date.now() - t0) / 1000)} s`)
    if (args.includes('--journal')) console.log(e.journal.join('\n'))
  } catch (x) { console.log('NON', x.message.slice(0, 3000)); await photo('echec'); process.exitCode = 1 }
  await b.close()
  process.exit()
})()
