// Robot des préparatifs de la fête (lot JF1) : preparatifs.html et ses deux lieux (preparatifs-poste, preparatifs-place),
// servis ensemble. Il joue comme un enfant : le carnet (« Pas encore » d'abord, puis « Préparer la fête »), les trois cartons
// (lettre à lettre sur le clavier de la page ; --arret : il arrête d'écrire une fois, et reprend), la porte, les caisses et les
// lumières là où la page du lieu dit qu'elles sont, « Pas encore » au départ, puis « Partir pour le sommet ».
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-preparatifs.cjs [dossier=dist-lien] [--voie A|B|passe|aucune]
//         [--plus "miroir=eclats&pepin=0&etape=place"] [--lumieres lucioles,miroir] [--arret] [--taille 915x412] [--doigt] [--captures dossier]
//         [--lendemain] : seulement le matin d'après la fête (la carte au mur, touchée une fois dans l'image, puis « Aller sur l'île »).
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2)
  const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
  const AVEC = ['--voie', '--plus', '--lumieres', '--taille', '--captures', '--max']
  const dossier = path.resolve(args.find((a, i) => !a.startsWith('--') && !AVEC.includes(args[i - 1])) ?? 'dist-lien')
  const voie = opt('--voie', 'A'), plus = opt('--plus', ''), captures = opt('--captures', null)
  const voulues = opt('--lumieres', 'lucioles,miroir').split(',')
  const [large, haut] = opt('--taille', '1280x720').split('x').map(Number)
  const lendemain = args.includes('--lendemain')
  const doigt = args.includes('--doigt')
  if (captures) fs.mkdirSync(captures, { recursive: true })
  const { serveur } = require('./serveur.cjs').servir(dossier)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
  try {
    const p = await b.newPage({ viewport: { width: large, height: haut }, hasTouch: doigt })
    const erreurs = []
    p.on('pageerror', (e) => erreurs.push(e.message))
    require('./serveur.cjs').surveiller(p, erreurs)
    p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GL Driver') && !m.text().includes('404')) erreurs.push(m.text()) })
    await require('./heros.cjs').choisir(p)
    await p.goto(`http://localhost:${serveur.address().port}/preparatifs.html#muet&vite${lendemain ? '&lendemain' : ''}&voie=${voie}${plus ? '&' + plus : ''}`)
    await p.waitForFunction(() => window.preparatifs, null, { timeout: 90000 })
    const etat = () => p.evaluate(() => window.preparatifs.etat())
    const verifier = (ok, quoi, e) => { if (!ok) throw new Error(quoi + ' : ' + JSON.stringify({ ...e, faits: undefined, joues: undefined, journal: e?.journal?.slice(-12) })) }
    let n = 0
    const photo = async (nom) => { if (captures) { await p.waitForTimeout(500); await p.screenshot({ path: path.join(captures, `${String(++n).padStart(2, '0')}-${nom}.jpg`), quality: 75 }) } }
    const toucher = async ([x, y]) => { if (doigt) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y) }
    /** Toucher `id` dans l'image, là où il est (la caméra peut encore bouger : on attend qu'il s'arrête). */
    const surImage = async (id) => {
      // Quatre mesures pareilles : sur une machine chargée, deux mesures peuvent tomber sur la même image.
      let avant = null, pareil = 0
      for (let k = 0; k < 90; k++) {
        const ou = await p.evaluate((x) => window.preparatifs.scene()?.ou?.(x) ?? null, id)
        pareil = ou && avant && Math.hypot(ou[0] - avant[0], ou[1] - avant[1]) < 1 ? pareil + 1 : 0
        if (pareil >= 4) return toucher(ou)
        avant = ou
        await p.waitForTimeout(200)
      }
      verifier(false, `« ${id} » n'est pas à toucher à l'écran`, await etat())
    }
    await photo('depart')
    await p.click('#aller', { force: true })
    const refuses = new Set()
    let revue = false
    let arrete = !args.includes('--arret'), revu = false
    const t0 = Date.now()
    for (;;) {
      const e = await etat()
      if (e.erreurs.length || erreurs.length) throw new Error('erreur dans la page : ' + [...e.erreurs, ...erreurs].join(' ; '))
      if (e.fin) break
      if (Date.now() - t0 > Number(opt('--max', 480)) * 1000) verifier(false, 'trop long', e)
      if (e.attente === 'toucher') {
        verifier(e.ouverts.length > 0 && e.consigne, 'toujours quelque chose à toucher, et un but dit', e)
        // Le carnet se rouvre une fois, entre deux cartons.
        const id = !revu && e.ouverts.includes('carnet') && e.joues['carton.soir'] ? 'carnet' : e.ouverts.includes('lumieres') && e.joues['charger.vaisselle'] ? 'lumieres' : e.ouverts.find((o) => o !== 'carnet' && o !== 'lumieres') ?? e.ouverts[0]
        await photo(`${e.lieu.split('.')[1]}-${id}`)
        const ouverts = e.ouverts.join()
        await surImage(id)
        await p.waitForFunction((o) => { const s = window.preparatifs.etat(); return s.attente !== 'toucher' || s.ouverts.join() !== o }, ouverts, { timeout: 15000 }).catch(async () => verifier(false, `toucher « ${id} » ne fait rien`, await etat()))
      } else if (e.attente === 'carnet') {
        revu = true
        await photo('carnet-rouvert')
        await p.getByRole('button', { name: 'Fermer le carnet' }).click()
      } else if (e.attente === 'mot') {
        const mot = await p.evaluate(() => window.preparatifs.mot())
        const ecrit = await p.evaluate(() => document.querySelector('.annexe.ecrire')?.innerText ?? '')
        verifier(!ecrit.toLowerCase().includes(mot), 'le mot dicté est écrit à l\'écran', { mot, ecrit })
        if (!arrete) { arrete = true; await p.click('.annexe-sortie'); await p.waitForTimeout(400); continue }
        for (const l of mot) await p.click(`.annexe.ecrire [data-lettre="${l}"]`)
        { const ecrit = await p.evaluate(() => [...document.querySelectorAll('.annexe.ecrire .case')].map((c) => c.textContent).join('')); verifier(ecrit === mot, 'chaque lettre touchée s\'écrit, et rien d\'autre', { mot, ecrit }) }
        await photo(`mot-${mot}`)
        await p.click('.annexe.ecrire button.vert')
        await p.click('.annexe.ecrire button.vert')
        await p.waitForTimeout(200)
        if (captures) { await p.waitForTimeout(700); await photo(`carton-${mot}`) }
      } else if (e.attente === 'choix' && lendemain) {
        verifier(e.choix.join() === 'revoir,sortir' && e.joues['le-lendemain-de-la-fete'], 'Barnabé a parlé, la carte se revoit, la sortie est écrite', e)
        await photo(revue ? 'carte-revue' : 'carte-au-mur')
        if (revue) await p.click('#choix button[data-id="sortir"]')
        else { await surImage('carte-postale'); if (captures) { await p.waitForTimeout(1500); await photo('carte-de-pres') } }
        revue = true
        await p.waitForTimeout(300)
      } else if (e.attente === 'choix') {
        const non = ['plus-tard', 'pas-encore'].find((x) => e.choix.includes(x))
        await photo(`choix-${e.choix.join('-')}`)
        const lumiere = voulues.find((l) => e.choix.includes(l))
        const id = non && !refuses.has(e.choix.join()) ? (refuses.add(e.choix.join()), non) : lumiere ?? e.choix.find((x) => x !== non)
        // Une lumière sur deux se choisit dans l'image.
        if (lumiere === id && voulues.indexOf(id) === 0) await surImage(`lumiere.${id}`)
        else await p.click(`#choix button[data-id="${id}"]`)
        await p.waitForTimeout(250)
      } else await p.waitForTimeout(100)
    }
    const e = await etat()
    await photo('fin')
    if (lendemain) return console.log(`Lendemain de la fête (${large}x${haut}) en ${Math.round((Date.now() - t0) / 1000)} s\n${e.journal.join('\n')}`)
    verifier(e.lieu === 'montagne.sentier', 'on part vers le sentier', e)
    verifier(['soir', 'cadeau', 'place'].every((c) => e.joues[`carton.${c}`]) || plus.includes('etape=place'), 'les trois cartons', e)
    verifier(['vaisselle', 'musique', 'decorations'].every((c) => e.joues[`charger.${c}`]), 'les trois caisses', e)
    verifier(e.faits['lanterne.lumiere.1'] !== 'aucune', 'une lumière est choisie', e)
    console.log(`Préparatifs joués (voie ${voie}${plus ? ', ' + plus : ''}, ${large}x${haut}) en ${Math.round((Date.now() - t0) / 1000)} s`)
    console.log(e.journal.join('\n'))
  } catch (x) {
    if (captures) await b.contexts()[0]?.pages()[0]?.screenshot({ path: path.join(captures, 'erreur.jpg'), quality: 75 }).catch(() => {})
    console.error(String(x.message ?? x).slice(0, 3500))
    process.exitCode = 1
  } finally { await b.close(); serveur.close() }
})()
