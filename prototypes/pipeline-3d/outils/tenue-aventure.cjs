// La tenue du vestiaire se voit-elle dans l'aventure ? On écrit une sauvegarde du jeu (comme si l'enfant avait équipé ces
// objets), on ouvre chaque tableau servi à côté, et on lit ce que Plume y porte. Deux cas de plus : Plume jouée (#heros=plume) sans être le
// compagnon du moment (sa tenue est gardée à part, `outfits.owl`) ; un objet pas encore fait en 3D (laissé de côté).
// Usage : [CHROMIUM=…] node outils/tenue-aventure.cjs <dossier des pages> <dossier d'images> page.html,page2.html [beanie:bleu,…]
const { chromium } = require('playwright')
const fs = require('fs'), path = require('path')
;(async () => {
  const [dossier, sortie, pages, tenue_] = process.argv.slice(2)
  const tenue = (tenue_ || 'beanie:bleu,scarf:rouge,sweater:jaune,boots:rouge').split(',')
  fs.mkdirSync(sortie, { recursive: true })
  const srv = require('./serveur.cjs').servir(dossier).serveur
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  let rate = 0
  // Après la première journée, la casquette de Barnabé remplace le chapeau (tant qu'il n'a pas été choisi depuis).
  const AVANT = ['arrivee.html', 'tri.html', 'tournee.html'], CHAPEAUX = ['beanie', 'crown', 'casquette']
  const essai = async (page, cas, save, ids, plus = '') => {
    const attendu = AVANT.includes(page) ? ids : [...ids.filter((x) => !CHAPEAUX.includes(x)), 'casquette']
    const c = await b.newContext({ viewport: { width: 1280, height: 720 } })
    await c.addInitScript((s) => localStorage.setItem('plume.save', JSON.stringify(s)), save)
    const p = await c.newPage()
    const fautes = []
    p.on('pageerror', (e) => fautes.push(e.message))
    require('./serveur.cjs').surveiller(p, fautes)
    await p.goto(`http://localhost:${srv.address().port}/${page}#partie&muet${plus}`)
    await p.waitForFunction(() => { let n = 0; window.rendu?.monde.traverse((o) => { if (o.name === 'perso:plume') n++ }); return n > 0 }, null, { timeout: 180000 })
    await p.waitForTimeout(Number(process.env.ATTENDRE || 3000))
    const vus = await p.evaluate((ids) => { const s = new Set(); window.rendu.monde.traverse((o) => { if (o.name === 'perso:plume') o.traverse((x) => { if (x.isSkinnedMesh && ids.includes(x.name)) s.add(x.name) }) }); return [...s].sort() }, attendu.concat('inconnu'))
    const ok = vus.join() === [...attendu].sort().join() && !fautes.length
    if (!ok) rate++
    console.log(`${ok ? 'OK    ' : 'DÉFAUT'} ${page} (${cas}) : ${vus.join(', ') || 'rien'}${fautes.length ? ' ; erreurs : ' + fautes.join(' | ') : ''}`)
    await p.screenshot({ path: `${sortie}/${page.replace('.html', '')}-${cas}.jpg`, type: 'jpeg', quality: 85 })
    await c.close()
  }
  const ids = tenue.map((k) => k.split(':')[0])
  for (const [i, page] of pages.split(',').entries()) {
    await essai(page, 'equipee', { companion: 'owl', equipped: tenue }, ids)
    if (i) continue
    await essai(page, 'autre-compagnon', { companion: 'dragon', equipped: ['crown:dore'], outfits: { owl: tenue.slice(0, 2) } }, ids.slice(0, 2), '&heros=plume')
    await essai(page, 'pas-en-3d', { companion: 'owl', equipped: ['inconnu:rose', tenue[0]] }, ids.slice(0, 1))
  }
  await b.close(); srv.close()
  process.exit(rate ? 1 : 0)
})()
