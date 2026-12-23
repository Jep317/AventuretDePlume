// Le robot des fins de journée (lot CR4), sans rejouer toute l'histoire : la première (la casquette → l'auberge sur la place → la
// récompense → la gazette → les cris → le chemin du moulin), et la casquette dans la suite de l'histoire et au vestiaire du jeu.
// La nuit et « Là-haut » finissent dans leurs robots (jouer-nuit.cjs --matin, jouer-montagne.cjs).
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-fin-journee.cjs [dossier des pages] [--captures dossier] [--taille 915x412]
const { lireLaGazette, passerLaFin } = require('./fin-journee-robot.cjs')
const { chromium } = require('playwright')
const fs = require('node:fs')
const args = process.argv.slice(2)
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const AVEC = ['--captures', '--taille']
const dossier = args.find((a, i) => !a.startsWith('--') && !AVEC.includes(args[i - 1])) ?? 'apercus/prologue'
const captures = opt('--captures', null)
const [width, height] = opt('--taille', '915x412').split('x').map(Number)
if (captures) fs.mkdirSync(captures, { recursive: true })
const verifier = (ok, quoi, plus) => { if (!ok) throw new Error(`${quoi} : ${JSON.stringify(plus)}`); console.log('OK  ' + quoi) }
;(async () => {
  const { serveur } = require('./serveur.cjs').servir(dossier)
  const url = (p) => `http://localhost:${serveur.address().port}/${p}`
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const c = await b.newContext({ viewport: { width, height } })
  const fautes = []
  c.on('weberror', (e) => fautes.push(e.error().message))
  const p = await c.newPage()
  require('./serveur.cjs').surveiller(p, fautes)
  let n = 0
  const photo = async (nom) => { if (captures) { await p.waitForTimeout(500); await p.screenshot({ path: `${captures}/${String(++n).padStart(2, '0')}-${nom}.jpg`, type: 'jpeg', quality: 80 }) } }
  // Une vraie sauvegarde du jeu, avec un chapeau : l'aventure n'y touche pas.
  const SAUVEGARDE = JSON.stringify({ version: 2, gems: 7, owned: ['beanie:bleu'], equipped: ['beanie:bleu'], companion: 'owl' })
  await p.goto(url('vestiaire/plume/index.json'))
  await p.evaluate((s) => localStorage.setItem('plume.save', s), SAUVEGARDE)
  await p.goto(url('tournee.html#partie&choix&muet&vite=8&calme&sans-annexes'))
  const etat = () => p.evaluate(() => window.tournee.etat())
  // Le tiroir de la casquette, puis la porte, et l'auberge sur la place.
  for (const quoi of ['jouer:fin-du-prologue', 'village.place', 'jouer:a-l-auberge']) {
    await p.waitForFunction((x) => window.tournee?.etat().pret && window.tournee.etat().ouverts.includes(x), quoi, { timeout: 120000 })
    await p.waitForTimeout(600)
    const o = await p.evaluate((x) => window.tournee.ou(x), quoi)
    await p.mouse.click(o.x, o.y)
  }
  await passerLaFin(p, 'tournee', photo)
  await lireLaGazette(p, photo)
  await p.waitForFunction(() => { const e = window.tournee.etat(); return e.pret && e.ouverts.join() === 'riviere.rive-ouest' }, null, { timeout: 120000 })
  const e = await etat()
  await photo('matin')
  verifier(e.joues.includes('gazette-1') && e.joues.includes('des-cris-au-loin'), 'la gazette, puis les cris ; il reste le chemin du moulin', e.joues)
  verifier((await p.evaluate(() => localStorage.getItem('plume.save'))) === SAUVEGARDE, 'la sauvegarde du jeu est la même', null)
  // La suite de l'histoire : la casquette remplace le bonnet qu'elle portait alors ; un autre chapeau choisi depuis l'emporte.
  const porte = async (page) => {
    await p.goto('about:blank')
    await p.goto(url(page))
    await p.waitForFunction(() => { let v = 0; window.rendu?.monde.traverse((o) => { if (o.name === 'perso:plume') v++ }); return v }, null, { timeout: 90000 })
    await p.waitForTimeout(4000)                        // Plume est là avant ce qu'elle porte
    return p.evaluate(() => { const l = new Set(); window.rendu.monde.traverse((o) => { if (o.name === 'perso:plume') o.traverse((x) => { if (x.isSkinnedMesh && ['casquette', 'beanie', 'crown'].includes(x.name)) l.add(x.name) }) }); return [...l].join() })
  }
  verifier((await porte('qg.html#partie&muet')) === 'casquette', 'la nuit, Plume porte la casquette', null)
  await photo('casquette-qg')
  await p.evaluate(() => localStorage.setItem('plume.save', JSON.stringify({ ...JSON.parse(localStorage.getItem('plume.save')), owned: ['beanie:bleu', 'crown:dore'], equipped: ['crown:dore'] })))
  const autre = await porte('qg.html#partie&muet')
  verifier(autre === 'crown', 'un chapeau choisi depuis au vestiaire l’emporte', autre)
  const avant = await porte('tri.html#partie&muet')
  verifier(avant === 'crown', 'avant de la recevoir (le tri), pas de casquette', avant)
  verifier(!fautes.length, 'aucune erreur', fautes)
  await b.close()
  serveur.close()
})().catch((e) => { console.error('ÉCHEC', e.message); process.exit(1) })
