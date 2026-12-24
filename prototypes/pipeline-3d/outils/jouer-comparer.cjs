// Le robot du geste commun « comparer » (lot EG) : de vrais touchers sur le banc, comme un enfant.
//   PAGE=comparer npx vite build ; CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-comparer.cjs [dossier] [--pixel7]
// Il pose un papier et le reprend ; il compare une lettre violette au poème (se trompe trois fois : une aide de plus à chaque
// fois, jamais la réponse ; les loupes ; puis répond), les deux lettres violettes, le mot de Gisèle, deux réveils. Même
// agrandissement des deux côtés, tout tient dans l'image, chaque écriture se lit à la loupe, tout revient à sa place.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const { servir } = require('./serveur.cjs')
const SEUIL = 28
;(async () => {
  const pixel7 = process.argv.includes('--pixel7')
  const dir = process.argv.slice(2).find((a) => !a.startsWith('--')) || '/tmp/jouer-comparer'
  const suf = pixel7 ? '-pixel7' : ''
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const ctx = await b.newContext(pixel7 ? { viewport: { width: 915, height: 412 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })
  const p = await ctx.newPage()
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()))
  const s = servir(path.resolve(__dirname, '../dist-comparer'))
  await p.goto(`${s.base}comparer.html#vite&sans-relance`)
  await p.waitForFunction(() => window.comparer && !window.comparer.etat().occupe, null, { timeout: 120000 })
  let ok = true
  const verifier = (c, quoi) => { console.log(`${c ? 'OK  ' : 'RATÉ'} ${quoi}`); if (!c) ok = false }
  const etat = () => p.evaluate(() => window.comparer.etat())
  const attendre = (f, a) => p.waitForFunction(f, a, { timeout: 60000, polling: 100 })
  const places = () => p.evaluate(() => JSON.stringify(window.comparer.places()))
  const photo = (nom) => p.screenshot({ path: path.join(dir, `${nom}${suf}.png`) })
  const tap = (x, y) => (pixel7 ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
  const toucher = async (id) => tap(...(await p.evaluate((i) => window.comparer.ecran(i), id)))
  const bouton = (id) => p.click(`#choix-ecrit [data-choix="${id}"]`)
  const calme = () => attendre(() => { const e = window.comparer.etat(); return !e.occupe && !e.ouvert && !e.ids.some(Boolean) })
  /** La loupe a fini de bouger. */
  const loupe = async (cote) => { await attendre((c) => { const e = window.comparer.etat(); return e.pret && e.loupe === c }, cote); await p.waitForTimeout(200) }
  async function poser(a, c) {
    await toucher(a)
    await attendre((i) => { const e = window.comparer.etat(); return !e.occupe && e.ids.includes(i) }, a)
    await toucher(c)
    await attendre(() => window.comparer.etat().boutons > 60 && document.querySelector('#choix-ecrit [data-choix]'))
  }
  /** Les deux choses, côte à côte : même facteur, dans l'image, pas sous les boutons, l'une à côté de l'autre. */
  async function coteACote(quoi) {
    const e = await etat(), [g, d] = await Promise.all(e.ids.map((i) => p.evaluate((x) => window.comparer.boite(x), i)))
    const v = p.viewportSize(), bas = v.height - e.boutons + 3
    verifier(Math.abs(e.choses[0].facteur - e.choses[1].facteur) < 1e-3, `${quoi} : agrandies du même facteur (× ${e.choses[0].facteur.toFixed(2)})`)
    verifier(g[2] < d[0] && [g, d].every((r) => r[0] > 0 && r[1] > 0 && r[2] < v.width && r[3] < bas), `${quoi} : côte à côte, entières, au-dessus des boutons (hauteurs ${Math.round(g[3] - g[1])} et ${Math.round(d[3] - d[1])} points)`)
    return e
  }

  const depart = await places()
  await photo('depart')
  // 1. Une chose posée puis reprise.
  await toucher('poeme')
  await attendre(() => { const e = window.comparer.etat(); return !e.occupe && e.ids[0] === 'poeme' })
  verifier(!(await etat()).ouvert, 'un seul papier posé : la caméra n’a pas bougé, pas encore de question')
  await toucher('poeme')
  await calme()
  verifier((await places()) === depart, 'repris, il retourne à sa place')
  // 2. La lettre violette et le poème bleu.
  await poser('violette.1', 'poeme')
  const e2 = await coteACote('lettre et poème')
  verifier(e2.choses[0].px[0] > 1.8 * e2.choses[1].px[0], `les grosses lettres restent bien plus grosses (${e2.choses.map((x) => x.px[0]).join(' et ')} points)`)
  await photo('cote-a-cote')
  // Le papier ne répond pas à la place de l'enfant : même feuille, même fond, même encre des deux côtés.
  const f = await p.evaluate(() => window.comparer.feuilles())
  verifier(f.length === 2 && f[0].morceaux === 1 && JSON.stringify(f[0]) === JSON.stringify(f[1]), `la même feuille des deux côtés, sans bord ni couleur (${JSON.stringify(f[0])})`)
  const tailles = []
  for (const [id, cote] of [['violette.1', 0], ['poeme', 1]]) {
    await toucher(id)
    await loupe(cote)
    const c = (await etat()).choses.find((x) => x.id === id)
    tailles.push(c)
    verifier(c.px[0] >= SEUIL, `à la loupe, ${id} se lit (${c.px[0]} points)`)
    verifier((await p.isVisible('#choix-ecrit')) && (await p.isVisible('#comparer-les-deux')), 'les deux réponses et « Voir les deux » restent là')
    await photo(`loupe-${id}`)
    if (cote) await p.click('#comparer-les-deux')
    else await tap(p.viewportSize().width / 2, p.viewportSize().height / 2)
    await loupe(null)
  }
  verifier(Math.abs(tailles[0].facteur - tailles[1].facteur) < 1e-3, `la même loupe pour les deux (× ${tailles[0].facteur.toFixed(2)})`)
  const dits = []
  for (let k = 0; k < 4; k++) {
    const n = (await etat()).journal.length
    await bouton('pareil')
    await attendre((x) => window.comparer.etat().journal.length > x && document.querySelector('#choix-ecrit [data-choix]') && !document.querySelector('#choix-ecrit').hidden, n)
    dits.push((await etat()).bulle)
  }
  verifier(new Set(dits.slice(0, 3)).size === 3 && dits[3] === dits[2], 'trois erreurs, trois aides différentes, la dernière se répète')
  verifier(!dits.some((x) => /même|pareil|différent|faux|non/i.test(x)), 'aucune aide ne dit la réponse, ni « faux »')
  await bouton('different')
  await calme()
  verifier((await etat()).journal.includes('trouvé different en 5'), 'la bonne réponse finit la comparaison')
  verifier((await places()) === depart, 'tout est revenu à sa place')
  // 3. La même main, puis des lettres attachées.
  await poser('violette.2', 'violette.1')
  await coteACote('deux lettres violettes')
  await photo('meme-main')
  await bouton('pareil')
  await calme()
  await poser('gisele', 'violette.1')
  await coteACote('mot de Gisèle')
  await photo('gisele')
  await bouton('different')
  await calme()
  // 4. Des réveils : le même geste.
  await p.click('[data-quoi="reveils"]')
  await attendre(() => window.comparer.etat().quoi === 'reveils' && !window.comparer.etat().occupe)
  const avant = await places()
  await poser('reveil.1', 'reveil.3')
  await coteACote('deux réveils')
  await photo('reveils')
  await toucher('reveil.3')
  await loupe(1)
  const r3 = await p.evaluate(() => window.comparer.boite('reveil.3')), v3 = p.viewportSize()
  verifier(r3[0] > 0 && r3[1] > 0 && r3[2] < v3.width && r3[3] < v3.height, `à la loupe, le réveil tient entier (${Math.round(r3[3] - r3[1])} points de haut)`)
  await photo('loupe-reveil')
  await bouton('pareil')
  await calme()
  verifier((await places()) === avant, 'les réveils sont revenus à leur place')
  verifier(!erreurs.length, `aucune erreur ${erreurs.join(' | ')}`)
  await b.close()
  console.log(ok ? 'ROBOT VERT' : 'ROBOT ROUGE')
  process.exit(ok ? 0 : 1)
})().catch((e) => { console.error(e); process.exit(1) })
