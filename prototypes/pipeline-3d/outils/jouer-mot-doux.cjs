// Le robot du jeu annexe 27, le mot doux (lot JA0), dans la page de la tournée construite (dist-tournee/tournee.html), EN
// TOUCHANT L'ÉCRAN : Mila propose, on refuse (elle ne redemande pas d'elle-même), on la touche, on accepte ; on lit, on
// choisit, on se trompe de boîte (la sienne), on change de mot, on le glisse à Milo ; sa joie, le petit
// cœur, le timbre ; à la poste Barnabé présente l'album une seule fois, puis l'album se touche ; et tout est encore là
// après un rechargement. L'histoire, elle, n'a pas bougé d'un pas.
// Usage : [CHROMIUM=…] [SONDE=dossier] node outils/jouer-mot-doux.cjs [--captures dossier] [--taille 1280x720 | --pixel7] [--vite 6] [--lien]
//   --lien : joue la page du lien ★ (apercus/prologue/tournee.html, fichiers partagés) au lieu de dist-tournee.
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/mot-doux')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })

let laPage
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./autres-jeux.cjs').refuser(p, ['mot-doux', 'reves'])
  laPage = p
  p.setDefaultTimeout(40000)
  await require('./sonde.cjs')(p, 'mot-doux')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  require('./serveur.cjs').surveiller(p, fautes)
  const lien = args.includes('--lien') ? require('./serveur.cjs').servir(path.resolve(__dirname, '../apercus/prologue')).serveur : null
  const page = lien ? `http://127.0.0.1:${lien.address().port}/tournee.html` : 'file://' + path.resolve(__dirname, '../dist-tournee/tournee.html'), reste = `annexe=mot-doux&repit=0&vite=${val('--vite', '6')}&muet&calme`
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.tournee.etat())
  const verif = (c, m) => { if (!c) throw new Error(m) }
  const dit = async (morceau) => p.waitForFunction((x) => window.tournee.etat().journal.some((l) => l.includes(x)), morceau)
  const attendre = (f, x) => p.waitForFunction(f, x)
  const pret = async () => { await attendre(() => window.tournee?.etat().pret); verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | ')); return etat() }
  // « Plus tard » à tout autre jeu qu'on propose en passant (les goûters, les rêves, les objets trouvés…).
  const refuser = async () => {
    for (;;) {
      await p.waitForFunction(() => window.tournee.etat().pret || window.tournee.etat().boutons.includes('annexe-non'))
      if ((await etat()).pret) break
      await p.click('[data-choix="annexe-non"]'); await p.waitForTimeout(500)
    }
  }
  // Toucher une chose dans l'image ; de près dans la rue, longer jusqu'à la voir.
  const toucher = async (vers) => {
    const e = await pret()
    verif(e.ouverts.includes(vers), `« ${vers} » ne se touche pas (${e.ouverts.join(', ')})`)
    await p.waitForTimeout(400)
    let o = await p.evaluate((x) => window.tournee.ou(x), vers)
    for (let k = 0; !o && k < 14; k++) {
      const fl = k < 5 ? '#longer-d' : '#longer-g'
      if (!(await p.$eval(fl, (x) => !x.hidden && !x.disabled))) continue
      await p.click(fl); await p.waitForTimeout(900)
      o = await p.evaluate((x) => window.tournee.ou(x), vers)
    }
    verif(o, `${vers} n'est pas dans l'écran`)
    await p.mouse.click(o.x, o.y)
  }
  const boite = async (c, nom) => {
    await toucher(`lire:${c}`)
    await attendre((x) => window.tournee.etat().boite?.lue === x, c)
    verif((await p.textContent('#boite-glisser')).includes('le mot') && (await p.locator('#boite-glisser').isVisible()), `boîte ${c} : pas de « Glisser le mot »`)
    if (nom) { await p.waitForTimeout(500); await capture(nom) }
    await p.click('#boite-glisser')
  }
  const prendreMot = async (id) => { await p.click(`[data-mot="${id}"]`); await p.click('.annexe .vert') }

  await p.goto(`${page}#${reste}&annexes=neuf`)
  // Elle propose d'elle-même ; « une autre fois » ne coûte rien, et elle ne redemande pas.
  await p.waitForSelector('[data-choix="annexe-non"]', { state: 'visible', timeout: 120000 })
  await capture('proposition')
  await p.click('[data-choix="annexe-non"]')
  await dit('Si tu changes d’avis')
  // Sans répit, Lucie propose aussitôt un rêve pour Lucien : une autre fois.
  await p.waitForFunction(() => window.tournee.etat().journal.includes('jeu annexe : reves'))
  await p.click('[data-choix="annexe-non"]')
  await dit('ronfler')
  let e = await pret()
  verif(e.lieu === 'village.rue-de-mirabou' && !e.annexes.timbres.length, 'refuser a changé quelque chose')
  const joues = e.joues.join()
  await p.waitForTimeout(1500)
  verif((await etat()).pret && !(await p.locator('[data-choix="annexe-oui"]').count()), 'Mila redemande')
  await capture('refuse')
  // On va la voir.
  await toucher('annexe:mot-doux')
  await p.click('[data-choix="annexe-oui"]')
  await p.waitForSelector('.annexe.mots')
  verif((await p.locator('.mot-doux').count()) === 3 && (await p.locator('.annexe .vert').isDisabled()), 'trois mots, rien de choisi')
  await p.click('[data-mot="heure"]'); await p.click('.annexe >> text=Lire avec Plume')
  await capture('mots')
  await prendreMot('heure')
  await dit('Choisis à qui tu veux le donner')
  verif((await p.textContent('.mot-tenu')).includes('Choisis à qui tu veux le donner'), 'la consigne ne reste pas écrite avec le mot')
  await pret(); await capture('mot-en-main')
  await boite('mila', 'boite-mila'); await dit('c’est ma boîte')
  // Changer de mot, puis le glisser à Milo.
  await pret(); await p.click('.mot-tenu >> text=Changer')
  await p.waitForSelector('.annexe.mots'); await prendreMot('rire')
  await boite('milo')
  await dit('je suis drôle'); await p.waitForTimeout(250); await capture('reaction')
  await p.waitForSelector('.annexe.gagne'); await p.waitForTimeout(700); await capture('timbre')
  await p.click('.annexe .vert')
  e = await pret()
  const t = e.annexes.traces['mot-doux']
  verif(t?.a === 'milo' && t.mot === 'rire' && e.annexes.timbres.join() === 'mot-doux', 'registre : ' + JSON.stringify(e.annexes))
  verif(e.joues.join() === joues, 'le jeu annexe a fait avancer l’histoire')
  const vue = await p.evaluate(() => window.tournee.plume())
  verif(Math.abs(vue.x) < 0.95 && Math.abs(vue.y) < 0.95, 'Plume hors de l’image après le jeu')
  await p.waitForTimeout(600); await capture('rue-apres')
  console.log('mot doux : refus, boîtes, changer, Milo, timbre : OK')

  // À la poste : l'album, présenté une fois.
  await toucher('village.place'); await attendre(() => window.tournee.etat().lieu === 'village.place')
// Sans répit, la place propose ses jeux l'un après l'autre (le théâtre, l'ardoise) : une autre fois, à chacun.
  await p.click('[data-choix="annexe-non"]')
  await refuser()
  await toucher('village.poste')
  await dit('sous ton aile'); await p.waitForTimeout(150); await capture('barnabe-presente')
  await p.waitForSelector('.annexe.album'); await capture('album')
  verif((await p.locator('.album-page .timbre:not(.vide)').count()) === 1, 'le timbre n’est pas dans l’album')
  await p.click('.annexe-sortie'); await refuser()
  e = await pret(); await capture('poste')
  const presente = e.journal.filter((x) => x === 'jeu annexe : album').length
  await toucher('annexe:album'); await p.waitForSelector('.annexe.album'); await p.click('.annexe-sortie')
  e = await pret()
  verif(presente === 1 && e.ouverts.includes('annexe:album'), 'l’album présenté deux fois, ou plus touchable')
  console.log('album : présenté une fois, se touche ensuite : OK')

  // Une autre page (ici : la même, rechargée) retrouve le registre ; Mila ne propose plus d'elle-même.
  await p.goto('about:blank'); await p.goto(`${page}#${reste}`)
  await p.waitForFunction(() => window.tournee?.etat().pret, null, { timeout: 120000 })
  e = await pret()
  verif(e.annexes.timbres.join() === 'mot-doux' && e.ouverts.includes('annexe:mot-doux'), 'registre perdu')
  await toucher('annexe:mot-doux'); await p.click('[data-choix="annexe-oui"]')
  await p.waitForSelector('.annexe.mots'); await p.click('.annexe-sortie')
  await pret()
  verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
  console.log(`rechargé : OK ; ${n} captures dans ${dossier}`)
  await b.close(); lien?.close()
})().catch(async (err) => {
  console.error(err)
  // Où en était la page : son état et une image.
  await laPage?.screenshot({ path: `${dossier}/panne.jpg`, quality: 80, type: 'jpeg' }).catch(() => {})
  console.error(await laPage?.evaluate(() => JSON.stringify(window.tournee?.etat())).catch(() => ''))
  process.exit(1)
})
