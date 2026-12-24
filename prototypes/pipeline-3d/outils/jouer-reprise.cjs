// Le robot de la reprise (src/reprise.ts, lot CR2). Deux sortes d'essais, sur un lien construit (outils/lien.cjs) :
//   - les ENDROITS (outils/reprise-parties.ts) : la partie gardée est posée dans le navigateur, on ouvre jouer.html, on
//     touche « Reprendre », et le tableau doit rendre la main là où l'enfant était (planches, fagots, lettres… en place) ;
//   - le PARCOURS (`parcours`) : jouer vraiment (sacoche, une lettre), recharger la page, reprendre, recommencer ; les
//     sauvegardes illisibles ; et la sauvegarde du vrai jeu, qui ne doit pas bouger d'un octet ;
//   - les MASCOTTES (`mascottes`) : chacune a sa partie, et reprend la sienne quand on revient à elle.
// HEROS=pistache devant : les mêmes essais avec cette mascotte, choisie au vestiaire du jeu.
// Usage : [CHROMIUM=…] node outils/jouer-reprise.cjs [--lien dossier] [--seulement pont,parcours] [--part 1/3] [--captures dossier]
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const lien = path.resolve(val('--lien', path.join(__dirname, '../apercus/prologue')))
const captures = val('--captures', '/tmp/reprise')
const seulement = val('--seulement', '').split(',').filter(Boolean)
const [part, parts] = val('--part', '1/1').split('/').map(Number)
const { heros = 'plume', COMPAGNONS } = require('./heros.cjs')
const cleDe = (h) => 'plume.aventure.reprise.essai' + (h === 'plume' ? '' : '.' + h)
const CLE = cleDe(heros)
const vraie = (h) => JSON.stringify({ temoin: 'la vraie sauvegarde', gemmes: 123, companion: COMPAGNONS[h] })
const VRAI = vraie(heros)
fs.mkdirSync(captures, { recursive: true })
const OBJET = { tri: 'tri', tournee: 'tournee', pont: 'pont', 'rive-est': 'rive', nuit: 'nuit', montagne: 'montagne', 'poste-mystere': 'mystere', descente: 'descente', horloge: 'horloge' }
const pareil = (a, b) => JSON.stringify(a) === JSON.stringify(b)

;(async () => {
  const parties = JSON.parse(execFileSync('npx', ['tsx', 'outils/reprise-parties.ts'], { cwd: path.join(__dirname, '..'), maxBuffer: 1e8 }))
  const s = require('./serveur.cjs').servir(lien)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const rates = []
  const page = async (stockage = {}) => {
    const c = await b.newContext({ viewport: { width: 915, height: 412 } })
    // Une lettre ramassée ne doit pas se voir, même un instant, pendant que l'image arrive.
    await c.addInitScript(() => { window.__lettres = []; const f = () => { const e = window.tournee?.etat?.(); if (e && e.noir < 0.95) window.__lettres.push(...e.lettresVues); requestAnimationFrame(f) }; requestAnimationFrame(f) })
    const p = await c.newPage()
    p.fautes = []
    p.on('pageerror', (e) => p.fautes.push(String(e)))
    require('./serveur.cjs').surveiller(p, p.fautes)
    await p.goto(s.base + 'lien.json')
    await p.evaluate((x) => { for (const [k, v] of Object.entries(x)) localStorage.setItem(k, v) }, { 'plume.save': VRAI, ...stockage })
    await p.goto(s.base + 'jouer.html#vite=6&muet&sans-annexes')
    return p
  }
  const pret = (p) => p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 120000 })
  const verif = (c, m) => { if (!c) throw new Error(m) }
  const boutons = (p) => p.$$eval('#carte button', (l) => l.filter((x) => x.getClientRects().length).map((x) => x.textContent))
  const intact = async (p) => verif((await p.evaluate(() => localStorage.getItem('plume.save'))) === VRAI, 'la vraie sauvegarde a changé')
  const essai = async (nom, f) => {
    const t = Date.now()
    let p
    try {
      p = await f()
      verif(!p.fautes.length, 'erreur dans la page : ' + p.fautes.join(' | '))
      await intact(p)
      console.log(`✓ ${nom} (${Math.round((Date.now() - t) / 1000)} s)`)
    } catch (e) { rates.push(nom); console.log(`✗ ${nom} : ${String(e.message ?? e).split('\n')[0]}`) }
    if (p) await p.context().close()
  }

  const liste = [...parties.map((x) => x.nom), 'village', 'parcours', 'mascottes', 'illisibles'].filter((n) => !seulement.length || seulement.some((x) => n.startsWith(x))).filter((_, i) => i % parts === part - 1)
  // Le village après la tempête (jeux annexes 4 et 13) : ouvert depuis la reprise, il ne touche pas à la partie gardée.
  if (liste.includes('village')) await essai('village', async () => {
    const x = parties.find((y) => y.page.includes('apres-tempete')), partie = JSON.stringify({ version: 1, tableau: { page: x.page, bouton: 'Continuer ▶' }, transmis: x.transmis, point: { etat: x.etat, plus: x.plus } })
    const p = await page({ [CLE]: partie })
    await pret(p)
    await p.click('text=Se promener au village', { force: true })
    const cadre = () => p.frames().find((y) => y.url().includes('/tournee.html'))
    for (let k = 0; k < 240 && !(await cadre()?.evaluate(() => window.tournee?.etat().pret).catch(() => false)); k++) await p.waitForTimeout(250)
    const e = await cadre().evaluate(() => window.tournee.etat())
    verif(e.pret && e.lieu === 'village.rue-de-mirabou' && e.ouverts.includes('annexe:facades'), 'le village : ' + JSON.stringify([e.lieu, e.ouverts]))
    await p.screenshot({ path: `${captures}/village.jpg`, type: 'jpeg', quality: 80 })
    verif((await p.evaluate((k) => localStorage.getItem(k), CLE)) === partie, 'la partie gardée a changé')
    return p
  })
  for (const x of parties.filter((y) => liste.includes(y.nom))) await essai(x.nom, async () => {
    const nom = x.page.split('.')[0]
    const p = await page({ [CLE]: JSON.stringify({ version: 1, tableau: { page: x.page, bouton: 'Continuer ▶' }, transmis: x.transmis, point: { etat: x.etat, plus: x.plus } }) })
    await pret(p)
    // une fois la tournée du village faite, le courrier du jour est proposé aussi (src/jouer.ts, tourneeFaite)
    // et le village à repeindre, une fois la tempête passée (tempetePassee)
    const enquete = x.nom.startsWith('mystere-')
    const village = nom === 'montagne' || nom === 'horloge' || enquete || x.page.includes('apres-tempete')
    const courrier = enquete || !['arrivee', 'tri', 'tournee'].includes(nom)
    verif(pareil(await boutons(p), ['▶ Reprendre', ...(courrier ? ['📬 Le courrier du jour'] : []), ...(village ? ['🎨 Se promener au village'] : []), '↻ Recommencer du début']), 'boutons : ' + (await boutons(p)).join(', '))
    await p.click('#aller', { force: true })
    const f = p.frames().find((y) => y.url().includes(`/${nom}.html`))
    let e
    const bon = () => Object.entries(x.attendu).filter(([k, v]) => (k === 'ouvertsAvec' ? !e.ouverts?.includes(v) : !pareil(e[k], v)))
    for (let k = 0; k < 160; k++) {
      e = await f.evaluate((o) => window[o]?.etat(), OBJET[nom])
      if ((e && !bon().length) || p.fautes.length) break
      await p.waitForTimeout(250)
    }
    await p.waitForTimeout(1200)
    await p.screenshot({ path: `${captures}/${x.nom}.jpg`, type: 'jpeg', quality: 75 })
    verif(e && !bon().length, 'attendu ' + JSON.stringify(Object.fromEntries(bon())) + ', vu ' + JSON.stringify(Object.fromEntries(bon().map(([k]) => [k, e?.[k] ?? e?.ouverts]))) + ' ; ' + p.fautes.join(' | ') + ' ' + (e?.journal ?? []).slice(-3).join(' / '))
    if (x.attendu.lettresVues) { const vues = await f.evaluate(() => [...new Set(window.__lettres)]).then((v) => v.filter((l) => !x.attendu.lettresVues.includes(l))); verif(!vues.length, 'lettres ramassées vues en arrivant : ' + vues) }
    return p
  })

  if (liste.includes('parcours')) await essai('parcours', async () => {
    const p = await page()
    await pret(p)
    verif(pareil(await boutons(p), ['⛵ Monter à bord']), 'première fois : ' + (await boutons(p)).join(', '))
    // La poste, comme si l'arrivée venait de finir ; puis on joue vraiment la sacoche et une lettre.
    await p.click('#aller', { force: true })
    await p.waitForTimeout(500)
    verif((await p.evaluate((k) => JSON.parse(localStorage.getItem(k)).tableau.page, CLE)) === 'arrivee.html', 'le premier tableau n’est pas gardé')
    await p.frames().find((y) => y.url().includes('/arrivee.html')).evaluate(() => parent.postMessage({ plume: true, fin: true }, '*'))
    const tri = async () => { await p.waitForFunction(() => window.prologue?.etat().page.startsWith('tri') && window.prologue.etat().pret, null, { timeout: 60000 }); return p.frames().find((y) => y.url().includes('/tri.html')) }
    let f = await tri()
    const libre = () => f.waitForFunction(() => window.tri?.etat().pret, null, { timeout: 90000 })
    const toucher = async (id) => { const o = await f.evaluate((x) => window.tri.ou(x), id); await p.mouse.click(o.x, o.y) }
    await libre(); await toucher('sacoche')
    await f.waitForFunction(() => window.tri.etat().sacochePortee, null, { timeout: 60000 })
    await libre(); await toucher(await f.evaluate(() => window.tri.bonne()))
    await f.waitForFunction(() => window.tri.etat().lettres === 1 && window.tri.etat().pret, null, { timeout: 60000 })
    await p.reload()
    await pret(p)
    await p.screenshot({ path: `${captures}/parcours-reprendre.jpg`, type: 'jpeg', quality: 80 })
    await p.click('#aller', { force: true })
    f = await tri(); await libre()
    const e = await f.evaluate(() => window.tri.etat())
    verif(e.lettres === 1 && e.moment === 'trier.l2', `repris : ${e.lettres} lettre(s), ${e.moment}`)
    // Recommencer : demandé deux fois, la partie n'est remplacée qu'au départ du bateau.
    await p.reload(); await pret(p)
    const cliquer = (t) => p.locator('#carte button', { hasText: t }).click({ force: true })
    await cliquer('Recommencer')
    await p.screenshot({ path: `${captures}/parcours-recommencer.jpg`, type: 'jpeg', quality: 80 })
    await cliquer('Non, je reprends')
    verif((await boutons(p))[0] === '▶ Reprendre', 'non : ' + (await boutons(p)).join(', '))
    await cliquer('Recommencer'); await cliquer('Oui')
    const gardee = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).tableau.page, CLE)
    verif((await gardee()) === 'tri.html', 'la partie est partie avant le nouveau départ')
    await p.waitForFunction(() => window.prologue.etat().rang === 0 && window.prologue.etat().pret, null, { timeout: 60000 })
    await p.click('#aller', { force: true })
    verif((await gardee()) === 'arrivee.html', 'la nouvelle partie n’est pas gardée')
    return p
  })

  if (liste.includes('mascottes')) await essai('mascottes', async () => {
    const autre = heros === 'plume' ? 'pistache' : 'plume'
    const garde = JSON.stringify({ version: 1, tableau: { page: 'tri.html', bouton: 'x' }, transmis: {}, point: null })
    const p = await page({ [CLE]: garde })
    const jouerAvec = async (h) => { await p.evaluate((x) => localStorage.setItem('plume.save', x), vraie(h)); await p.reload(); await pret(p) }
    await jouerAvec(autre)
    verif(pareil(await boutons(p), ['⛵ Monter à bord']), `${autre} commence du début : ` + (await boutons(p)).join(', '))
    await p.click('#aller', { force: true })
    await p.waitForFunction((k) => localStorage.getItem(k), cleDe(autre), { timeout: 20000 })
    verif((await p.evaluate((k) => localStorage.getItem(k), CLE)) === garde, `la partie de ${heros} a changé`)
    await jouerAvec(heros)
    verif((await boutons(p))[0] === '▶ Reprendre' && (await p.evaluate(() => window.prologue.etat().page)).startsWith('tri'), `${heros} reprend : ` + (await boutons(p)).join(', '))
    return p
  })

  if (liste.includes('illisibles')) await essai('illisibles', async () => {
    const T = { page: 'tri.html', bouton: 'x' }
    let p
    for (const [quoi, v, bouton] of [
      ['pas du JSON', '{oups', '⛵'], ['une autre version', JSON.stringify({ version: 99, tableau: T }), '⛵'],
      ['une page inconnue', JSON.stringify({ version: 1, tableau: { page: 'https://ailleurs.example/x.html', bouton: 'x' } }), '⛵'],
      ['un état illisible', JSON.stringify({ version: 1, tableau: T, point: { etat: { lieu: 3 }, plus: {} } }), '▶ Reprendre'],
    ]) {
      if (p) await p.context().close()
      p = await page({ [CLE]: v })
      await pret(p)
      verif((await boutons(p))[0].startsWith(bouton), `${quoi} : ${(await boutons(p)).join(', ')}`)
    }
    // L'état illisible : le tableau repart de son début (la sacoche à prendre).
    await p.click('#aller', { force: true })
    const f = p.frames().find((y) => y.url().includes('/tri.html'))
    await f.waitForFunction(() => window.tri.etat().pret && window.tri.etat().moment === 'la-sacoche', null, { timeout: 90000 })
    // Un essai (`#tableau=…`) ne lit ni ne remplace la partie.
    const avant = await p.evaluate((k) => localStorage.getItem(k), CLE)
    await p.goto(s.base + 'jouer.html?essai#tableau=tri&vite=6&muet')
    await pret(p)
    verif((await boutons(p)).length === 1, 'essai : ' + (await boutons(p)).join(', '))
    await p.click('#aller', { force: true })
    await p.waitForTimeout(800)
    verif((await p.evaluate((k) => localStorage.getItem(k), CLE)) === avant, 'un essai a remplacé la partie')
    return p
  })
  await b.close()
  s.fermer()
  console.log(rates.length ? `RATÉS : ${rates.join(', ')}` : `reprise : ${liste.length} essais bons`)
  process.exit(rates.length ? 1 : 0)
})()
