// Robot du passage sous la poste (lots JE4, RE) : descente.html et sa page de lieux, servies ensemble depuis un dossier.
// Il joue comme un enfant : la corde du tunnel, la feuille de Mamie (« J'ai lu »), Mamie encore une fois, le tunnel dans l'autre
// sens, et remonte (la suite est à la poste : outils/jouer-poste-mystere.cjs) ; avec `--porte`, un pas dans la
// galerie des grottes, et retour. Par cette porte on va aussi à la forêt de Pépin, plus tard : outils/jouer-mystere.cjs. Il touche là où la page du lieu dit que
// c'est, et vérifie que c'est à l'image, hors des boutons du coin.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-descente.cjs [dossier] [--pourquoi 0] [--berenice 0] [--poeme 0]
//         [--taille 915x412] [--doigt] [--porte] [--tout-droit] (sans revoir Mamie) [--captures dossier] [--film] (une image
//         toutes les 0,7 s, entre deux touchers) [--lent] (au vrai rythme)
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2)
  const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
  const AVEC = ['--pourquoi', '--berenice', '--poeme', '--taille', '--captures', '--max']
  const dossier = path.resolve(args.find((a, i) => !a.startsWith('--') && !AVEC.includes(args[i - 1])) ?? 'dist-lien')
  const [pourquoi, berenice, poeme] = ['--pourquoi', '--berenice', '--poeme'].map((n) => opt(n, '1'))
  const taille = opt('--taille', '1280x720').split('x').map(Number)
  const doigt = args.includes('--doigt'), droit = args.includes('--tout-droit'), porte = args.includes('--porte'), film = args.includes('--film'), captures = opt('--captures', null)
  if (captures) fs.mkdirSync(captures, { recursive: true })
  const serveur = require('./serveur.cjs').servir(dossier).serveur
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
  const p = await b.newPage({ viewport: { width: taille[0], height: taille[1] }, hasTouch: doigt })
  await require('./sonde.cjs')(p, 'descente')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  require('./serveur.cjs').surveiller(p, erreurs)
  p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GL Driver') && !m.text().includes('404')) erreurs.push(m.text()) })
  await require('./heros.cjs').choisir(p)
  await p.goto(`http://localhost:${serveur.address().port}/descente.html#muet${args.includes('--lent') ? '' : '&vite'}&pourquoi=${pourquoi}&berenice=${berenice}&poeme=${poeme}`)
  await p.waitForFunction(() => window.descente, null, { timeout: 90000 })
  const etat = () => p.evaluate(() => window.descente.etat())
  const verifier = (ok, quoi, e) => { if (!ok) throw new Error(quoi + ' : ' + JSON.stringify({ ...e, journal: e?.journal?.slice(-14) })) }
  let n = 0, derniere = 0
  const photo = async (nom) => { if (!captures) return; derniere = Date.now(); await p.screenshot({ path: path.join(captures, `${String(++n).padStart(3, '0')}-${nom}.jpg`), quality: 70 }) }
  const cadre = (page) => p.frames().find((f) => f.url().includes(`/${page}`))
  await photo('depart')
  await p.click('#aller', { force: true })
  const t0 = Date.now(), vus = new Set(), touches = []
  for (;;) {
    const e = await etat()
    if (Date.now() - t0 > Number(opt('--max', 420)) * 1000) throw new Error('trop long : ' + JSON.stringify({ ...e, journal: e.journal.slice(-15) }))
    if (e.erreurs.length || erreurs.length) throw new Error('erreur dans la page : ' + [...e.erreurs, ...erreurs].join(' ; '))
    if (e.fin) break
    const c = e.page ? cadre(e.page) : null
    if (c && await c.evaluate(() => { const d = document.querySelector('#lecture-pres'); return !!d && !d.hidden }).catch(() => false)) { await photo('lire'); vus.add('lire'); await c.click('#j-ai-lu'); await p.waitForTimeout(300); continue }
    if (e.attente !== 'toucher' || !(await c.evaluate(() => window.scene.etat().pret))) { if (film && !e.carte && Date.now() - derniere > 700) await photo(`film-${e.lieu}`); await p.waitForTimeout(120); continue }
    const a = (x) => e.ouverts.includes(x), R = e.faits['mystere.resolu']
    const cible = e.lieu === 'village.sous-la-poste' ? (R ? 'village.poste' : 'grottes.terrier')
      : e.lieu === 'grottes.galerie' ? 'grottes.terrier'
      : a('feuilles') ? 'feuilles' : !droit && !vus.has('fauteuil') ? 'fauteuil' : porte && !vus.has('galerie') ? 'grottes.galerie' : 'village.sous-la-poste'
    verifier(a(cible), `${cible} devrait être ouvert à ${e.lieu}`, e)
    if (cible === 'grottes.galerie') vus.add('galerie')
    if (cible === 'fauteuil') vus.add('fauteuil')
    await p.waitForTimeout(args.includes('--lent') ? 1800 : 900)
    const dedans = (q) => q && q[0] > 0 && q[1] > 0 && q[0] < taille[0] && q[1] < taille[1] && !(q[0] < 90 && q[1] > taille[1] - 90)
    let ou = null
    for (let i = 0; i < 16; i++) { ou = await c.evaluate((id) => window.scene.ou(id), cible); if (dedans(ou)) break; await p.waitForTimeout(250) }
    if (!ou && !(await c.evaluate(() => window.scene.etat().pret))) continue
    verifier(dedans(ou), `${cible} devrait être à l'écran (${JSON.stringify(ou)})`, e)
    await photo(`${e.lieu}--${cible}`)
    touches.push(cible)
    if (doigt) await p.touchscreen.tap(...ou); else await p.mouse.click(...ou)
    await p.waitForTimeout(400)
  }
  const e = await etat()
  await photo('fin')
  const dit = (t) => e.journal.some((l) => l.includes(t))
  verifier(e.faits['mystere.resolu'] && e.faits['passage.terrier'], 'secret appris, passage ouvert', e)
  verifier(e.journal.some((l) => l === 'Fin : vers poste'), 'la page finit au bon endroit', e)
  verifier(dit('Tu cherches un nouveau gardien') === (pourquoi !== '0') && dit('Je suis la gardienne de la Grande Lanterne') === (pourquoi === '0'), 'la variante selon le pourquoi', e)
  verifier(dit('C’était toi') === (berenice !== '0'), 'la clochette, si Mamie a guidé Plume', e)
  verifier(vus.has('lire') && (droit || e.joues['revoir-mamie']) && (!porte || vus.has('galerie')), 'le brouillon lu, Mamie revue', e)
  // Sept bouts de corde au moins (quatre à l'aller… selon les haltes), et aucun but redit plus de deux fois.
  const redits = Object.entries(e.journal.filter((l) => l.startsWith('Plume : ')).reduce((o, l) => ({ ...o, [l]: (o[l] ?? 0) + 1 }), {})).filter(([, k]) => k > 2)
  verifier(!redits.length, `des buts trop redits (${JSON.stringify(redits)})`, e)
  if (args.includes('--journal')) console.log(e.journal.join('\n'))
  console.log(`OK descente pourquoi ${pourquoi}, berenice ${berenice}, poeme ${poeme} (${taille.join('x')}${doigt ? ', doigt' : ''}) : ${touches.length} touchers, ${Math.round((Date.now() - t0) / 1000)} s`)
  await b.close()
  serveur.close()
})().catch((e) => { console.error('ÉCHEC', e.message); process.exit(1) })
