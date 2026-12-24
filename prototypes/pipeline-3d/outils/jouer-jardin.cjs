// Le robot du lot JA5, EN TOUCHANT L'ÉCRAN. Une partie par lancement :
//   jardin     (6) au bout du quai, le Capitaine propose, on refuse ; on le touche, on accepte ; d'autres images, un mot
//              mal écrit puis juste, la plante, le timbre ; on l'arrose (une fois par jour) ; une autre graine à une place
//              touchée ; on ressort sans choisir ; on y revient par le panneau de la place ; tout est encore là après un
//              rechargement, et l'histoire n'a pas bougé d'un pas.
//   reves      (19) Lucie propose dans la rue ; le mot dans la bulle ; Lucien raconte ; le rêve reste dans la bulle.
//   bateau     (23) tout droit au ruisseau : le nom écrit, le bateau lancé.
//   recroiser  (23) le bateau lancé repasse sous le pont (dist-pont ; le port et la mer : jouer-bateau.cjs --papier).
// Usage : [CHROMIUM=…] [SONDE=dossier] node outils/jouer-jardin.cjs jardin|reves|bateau|recroiser [--captures dossier] [--taille 1280x720 | --pixel7] [--vite 6]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const partie = args[0]
if (!['jardin', 'reves', 'bateau', 'recroiser'].includes(partie)) throw new Error('partie : jardin, reves, bateau ou recroiser')
const dossier = val('--captures', `/tmp/jardin-${partie}`), page = partie === 'recroiser' ? 'pont' : 'tournee'
const [w, h] = val('--taille', '1280x720').split('x').map(Number), mobile = args.includes('--pixel7')
fs.mkdirSync(dossier, { recursive: true })

let laPage
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await b.newContext(mobile ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = (laPage = await ctx.newPage())
  p.setDefaultTimeout(180000)   // la place met plus d’une minute à s’afficher sans carte graphique
  await require('./sonde.cjs')(p, `jardin-${partie}`)
  await require('./heros.cjs').choisir(p)
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const adresse = require('./heros.cjs').adresse(page, path.join(__dirname, `../dist-${page}/${page}.html`))
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const verif = (c, m) => { if (!c) throw new Error(m) }
  const attendre = (f, x) => p.waitForFunction(f, x)
  const etat = () => p.evaluate((x) => window[x].etat(), page)
  const dit = (morceau) => attendre(([x, m]) => window[x].etat().journal.some((l) => l.includes(m)), [page, morceau])
  const pret = async () => { await attendre((x) => window[x]?.etat().pret, page); verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | ')); return etat() }
  /** Le même lieu propose parfois un autre jeu annexe (le mot doux dans la rue, la bouteille au port) : une autre fois. */
  const passerLesAutres = async () => {
    for (let k = 0; k < 6; k++) {
      await attendre(() => window.tournee.etat().pret || window.tournee.etat().boutons.includes('annexe-non'))
      if ((await etat()).pret) break
      await clic('[data-choix="annexe-non"]'); await p.waitForTimeout(500)
    }
    return pret()
  }
  const taper = (x, y) => (mobile ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
  const clic = (sel) => (mobile ? p.tap(sel) : p.click(sel))
  const ecrire = async (mot) => {
    await p.waitForSelector('.annexe.ecrire')
    verif(!(await p.locator('.annexe.ecrire').innerText()).toLowerCase().includes(mot), `« ${mot} » est écrit à l'écran`)
    for (const c of mot) await p.keyboard.press(c)
  }
  const prendre = async (mot) => {
    await p.waitForSelector('.mots-images')
    for (let k = 0; !(await p.locator(`.carte-image[data-mot="${mot}"]`).count()); k++) {
      verif(k < 8, `« ${mot} » n'est dans aucune image`)
      await clic('.mots-images >> text=D’autres images')
    }
    await clic(`.carte-image[data-mot="${mot}"]`)
  }
  /** Écrire juste, puis « continuer » si le panneau l'attend. */
  const valider = async () => { await clic('.ecrire .vert'); await p.waitForTimeout(500); if (await p.locator('.ecrire .vert').count()) await clic('.ecrire .vert') }
  const timbre = async () => { await p.waitForSelector('.annexe.gagne'); await p.waitForTimeout(500); await capture('timbre'); await clic('.annexe .vert') }
  // Au jardin : attendre le tour de l'enfant (les boutons écrits), toucher une place dans l'image.
  const auJardin = async () => { await attendre(() => window.tournee.etat().boutons.includes('revenir')); await p.waitForTimeout(700); verif(!fautes.length, fautes.join(' | ')) }
  const toucher = async (vers) => {
    const o = await p.evaluate(([x, v]) => window[x].ou(v), [page, vers])
    verif(o, `${vers} n'est pas dans l'écran`)
    await taper(o.x, o.y)
  }
  const ouvrir = async (hash) => { await p.goto('about:blank'); await p.goto(adresse + '#' + hash) }
  const commun = `repit=0&muet&calme&vite=${val('--vite', '6')}`

  if (partie === 'recroiser') {
    await require('./bateau-papier.cjs').lancer(p)
    await require('./autres-jeux.cjs').refuser(p)
    await ouvrir('muet&calme&firmin&vite=2')
    await pret()
    await attendre(() => window.pont.etat().papier)
    await require('./bateau-papier.cjs').revu(p, 'pont')
    await dit('Mon petit bateau de papier'); await p.waitForTimeout(500); await capture('sous-le-pont')
    await p.waitForTimeout(9000); await capture('en-aval')
    await toucher('chemin:est')
  }
  if (partie === 'bateau') {
    await ouvrir(`annexe=bateau-papier&${commun}&annexes=neuf`)
    await prendre('fleur'); await ecrire('fleur'); await capture('ecrire'); await valider()
    await dit('Bon voyage'); await capture('lance')
    await dit('tu le reverras'); await capture('il-part')
    await timbre(); await auJardin(); await capture('jardin')
    const t = (await etat()).annexes.traces['bateau-papier']
    verif(t?.nom === 'fleur' && t.vus.length === 0, 'trace : ' + JSON.stringify(t))
    await clic('[data-choix="revenir"]'); await pret()
  }
  if (partie === 'reves') {
    await ouvrir(`annexe=reves&${commun}&annexes=neuf`)
    await p.waitForSelector('[data-choix="annexe-oui"]', { state: 'visible' }); await capture('proposition')
    const joues = (await etat()).joues.join()
    await clic('[data-choix="annexe-oui"]')
    await prendre('bateau'); await ecrire('bateau'); await valider()
    await dit('Il en rêve'); await p.waitForTimeout(300); await capture('bulle')
    await dit('baignoire'); await p.waitForTimeout(200); await capture('raconte')
    await timbre()
    const e = await passerLesAutres(); await p.waitForTimeout(800); await capture('rue-apres')
    verif(e.annexes.traces.reves?.mot === 'bateau' && e.annexes.timbres.join() === 'reves', 'registre : ' + JSON.stringify(e.annexes))
    verif(e.joues.join() === joues, 'le jeu annexe a fait avancer l’histoire')
    verif(e.ouverts.includes('annexe:reves'), 'Lucie ne se touche plus')
  }
  if (partie === 'jardin') {
    await ouvrir(`annexe=jardin&${commun}&annexes=neuf`)
    await p.waitForSelector('[data-choix="annexe-non"]', { state: 'visible' }); await capture('proposition')
    await clic('[data-choix="annexe-non"]'); await dit('Les graines savent attendre')
    let e = await passerLesAutres()
    const joues = e.joues.join()
    verif(e.lieu === 'port.bout-du-quai' && !e.annexes.timbres.length, 'refuser a changé quelque chose')
    await toucher('annexe:jardin'); await clic('[data-choix="annexe-oui"]')
    await p.waitForSelector('.mots-images'); await p.waitForTimeout(400); await capture('images')
    await prendre('cheval')
    await ecrire('chevau'); await clic('.ecrire .vert'); await p.waitForTimeout(500); await capture('erreur')
    verif(!(await etat()).annexes.traces.jardin, 'un mot mal écrit a poussé')
    for (let k = 0; k < 6; k++) await p.keyboard.press('Backspace')
    await ecrire('cheval'); await valider()
    await dit('mangera pas mes salades'); await capture('plante')
    await timbre(); await auJardin(); await capture('jardin')
    // Arroser : elle grandit ; le même jour, elle n'a plus soif.
    await toucher('place:0'); await dit('Elle a bien bu'); await capture('arrose'); await auJardin()
    verif((await etat()).annexes.traces.jardin[0].eau === 1, 'elle n’a pas bu')
    await toucher('place:0'); await p.waitForSelector('[data-choix="laisser"]'); await p.waitForTimeout(600); await capture('deux-choix')
    await clic('[data-choix="laisser"]'); await auJardin()
    verif((await etat()).annexes.traces.jardin[0].eau === 1, 'elle a bu deux fois le même jour')
    // Une autre graine, à la place touchée ; puis on ressort des images sans rien choisir.
    await toucher('place:4'); await prendre('chien'); await ecrire('chien'); await valider(); await dit('plus sage du village'); await auJardin(); await capture('deux-plantes')
    await clic('[data-choix="planter"]'); await p.waitForSelector('.mots-images'); await clic('.annexe-sortie'); await auJardin()
    await clic('[data-choix="revenir"]')
    e = await pret()
    const plantes = e.annexes.traces.jardin.map((x) => `${x.place} ${x.mot} ${x.eau}`).join()
    verif(plantes === '0 cheval 1,4 chien 0' && e.annexes.timbres.join() === 'jardin', 'registre : ' + JSON.stringify(e.annexes))
    verif(e.joues.join() === joues && e.lieu === 'port.bout-du-quai', 'le jeu annexe a fait avancer l’histoire')
    // Après un rechargement, par le panneau de la place.
    await ouvrir(`annexe=jardin&${commun}&sans-annexes`)
    for (const v of ['port.quai', 'village.place']) { await pret(); await p.waitForTimeout(500); await toucher(v); await attendre((x) => window.tournee.etat().lieu === x, v) }
    e = await pret(); await p.waitForTimeout(1200); await capture('place-panneau')
    verif(e.ouverts.includes('annexe:jardin:place'), 'pas de panneau sur la place')
    await toucher('annexe:jardin:place'); await auJardin(); await capture('de-retour')
    verif((await etat()).journal.some((x) => x.startsWith('le jardin : 0 cheval') && x.includes('4 chien')), 'les plantes ne sont plus là')
    await clic('[data-choix="revenir"]')
    e = await pret()
    verif(e.lieu === 'village.place', 'on ne revient pas sur la place')
    await p.waitForTimeout(800); await capture('place-apres')
  }
  verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
  console.log(`${partie}${mobile ? ' (Pixel 7)' : ''} : OK ; ${n} captures dans ${dossier}`)
  await b.close()
  process.exit(0)
})().catch(async (err) => {
  console.error(err)
  await laPage?.screenshot({ path: `${dossier}/panne.jpg`, quality: 80, type: 'jpeg' }).catch(() => {})
  console.error(await laPage?.evaluate((x) => JSON.stringify(window[x]?.etat()), page).catch(() => ''))
  process.exit(1)
})
