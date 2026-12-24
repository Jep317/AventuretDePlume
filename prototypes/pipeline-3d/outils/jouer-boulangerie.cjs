// Le robot des jeux annexes 1 et 28 (lot JA1), dans la page de la tournée construite (dist-tournee/tournee.html), EN
// TOUCHANT L'ÉCRAN. Quatre parties, à lancer à la fois (une page chacune) :
//   gouter  : Rosalie propose, on refuse (elle ne redemande pas), on la touche ; trois billets, avec toutes les aides du
//             plateau, une gourmandise reposée, la somme, la monnaie ; une gourmandise à offrir ; le timbre ;
//   offrir  : (registre préparé) le carnet, un cadeau gentil et un péché mignon dans la rue, Mila et ses deux boutons,
//             Barnabé à la poste ;
//   acheter : chez Rosalie avec ses gemmes, manger ; pas assez pour la suite ; sortir ;
//   ardoise : Hector a faim, Suzette demande ; la phrase dans le désordre, l'aide, le menu écrit, le plat, le timbre ; il est
//             encore là après un rechargement ; Hector et Milo sont rentrés dans la rue.
// Partout : l'histoire n'a pas bougé d'un pas, et Plume se voit à la fin.
// Usage : [CHROMIUM=…] [SONDE=dossier] node outils/jouer-boulangerie.cjs gouter|offrir|acheter|ardoise [--captures dossier] [--taille 960x540 | --pixel7] [--vite 8]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2), partie = args[0]
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/boulangerie')
const [w, h] = val('--taille', '960x540').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })
if (!['gouter', 'offrir', 'acheter', 'ardoise'].includes(partie)) throw new Error('gouter, offrir, acheter ou ardoise ?')

let rater          // ce que la page montrait quand ça a raté
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./autres-jeux.cjs').refuser(p, ['boulangerie', 'ardoise'])
  await require('./heros.cjs').choisir(p)
  p.setDefaultTimeout(60000)
  await require('./sonde.cjs')(p, 'boulangerie-' + partie)
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const adresse = (annexe, plus = '') => `${require('./heros.cjs').adresse('tournee', path.resolve(__dirname, '../dist-tournee/tournee.html'))}#annexe=${annexe}&vite=${val('--vite', '8')}&muet&calme${plus}`
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${partie}-${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.tournee.etat())
  const verif = (c, m) => { if (!c) throw new Error(m) }
  const dit = (x) => p.waitForFunction((x) => window.tournee?.etat().journal.some((l) => l.includes(x)), x)
  const pret = async () => { await p.waitForFunction(() => window.tournee?.etat().pret); verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | ')); return etat() }
  rater = async () => { await capture('rate'); const e = await etat(); return JSON.stringify({ lieu: e.lieu, pret: e.pret, ouverts: e.ouverts, boutons: e.boutons, bulle: e.bulle, journal: e.journal.slice(-8) }) }
  const choix = (id) => p.click(`[data-choix="${id}"]`)
  const toucher = async (vers) => {
    await p.waitForFunction((v) => { const e = window.tournee.etat(); return e.pret && e.ouverts.includes(v) }, vers)
    // La caméra peut encore bouger : on touche quand la chose ne bouge plus.
    let o = null, avant = null
    for (let k = 0; k < 40; k++) { avant = o; await p.waitForTimeout(250); o = await p.evaluate((x) => window.tournee.ou(x), vers); if (o && avant && Math.hypot(o.x - avant.x, o.y - avant.y) < 1) break }
    // Dans la rue, on se rapproche avec les flèches si l'on ne voit pas quelqu'un.
    for (let k = 0; !o && k < 14; k++) {
      const fl = k < 5 ? '#longer-d' : '#longer-g'
      if (!(await p.$eval(fl, (x) => !x.hidden && !x.disabled))) continue
      await p.click(fl); await p.waitForTimeout(900)
      o = await p.evaluate((x) => window.tournee.ou(x), vers)
    }
    verif(o, `${vers} n'est pas dans l'écran`)
    // Un bouton de la page peut couvrir le milieu (la question de Barnabé sur lui) : on touche plus haut, comme un doigt.
    const libre = await p.evaluate(({ x, y }) => { for (let k = 0; k < 14; k++) if (document.elementFromPoint(x, y - k * 8)?.id === 'vue') return y - k * 8; return null }, o)
    verif(libre !== null, `${vers} est sous un bouton`)
    await p.mouse.click(o.x, libre)
  }
  const zone = async (z) => { await toucher('dedans#' + z); await p.waitForTimeout(150) }
  const note = (x) => p.waitForFunction((x) => document.querySelector('.billet-note')?.textContent.includes(x), x)
  const payer = async (sacs, nom) => { await p.waitForSelector('.annexe.payer'); for (const s of sacs) await p.click(`.reserve [data-sac="${s}"]`); if (nom) await capture(nom); await p.click('.annexe .vert'); await p.waitForSelector('.comptoir.juste'); await p.click('.annexe .vert') }
  const billet = (x) => p.waitForFunction((x) => document.querySelector('.billet-texte')?.textContent.includes(x), x)
  // Rien de ce qu'on touche ne doit être sous le billet, et chaque chose doit être assez grosse pour le doigt.
  const dessous = async () => {
    const r = await p.evaluate(() => { const c = document.querySelector('.billet').getBoundingClientRect(); return { d: c.bottom, r: c.right, z: window.tournee.etat().ouverts.map((v) => [v, window.tournee.ou(v)]) } })
    const caches = r.z.filter(([, o]) => !o || (o.x < r.r && o.y < r.d)).map(([v]) => v)
    verif(!caches.length, 'sous le billet ou hors de l’écran : ' + caches.join(', '))
    const xs = r.z.filter(([v]) => !v.includes('place.')).map(([, o]) => o.x)
    const pas = Math.min(...xs.slice(1).map((x, i) => x - xs[i]))
    verif(pas >= 40, `les assiettes sont trop serrées pour le doigt : ${Math.round(pas)} px`)
    return pas
  }
  const vueFin = async (joues) => {
    const e = await pret()
    verif(e.joues.join() === joues, 'le jeu annexe a fait avancer l’histoire')
    await p.waitForTimeout(500)
    const v = await p.evaluate(() => window.tournee.plume())
    verif(Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95, 'Plume hors de l’image')
    return e
  }

  if (partie === 'gouter') {
    await p.goto(adresse('boulangerie', '&annexes=neuf'))
    await p.waitForSelector('[data-choix="annexe-non"]'); await capture('proposition')
    const joues = (await etat()).joues.join()
    await choix('annexe-non'); await dit('toujours ouverte'); await pret()
    await p.waitForTimeout(1200)
    verif(!(await p.locator('[data-choix="annexe-oui"]').count()), 'Rosalie redemande')
    await toucher('annexe:boulangerie'); await choix('annexe-oui')
    // Arrêter au milieu : on ressort, rien n'est perdu.
    await billet('baguettes'); await zone('tarte'); await p.click('.billet >> text=Arrêter')
    await p.waitForFunction(() => window.tournee.etat().decor === 'village.boulangerie' && window.tournee.etat().pret)
    await toucher('annexe:boulangerie'); await choix('annexe-oui')
    await billet('baguettes'); await pret()
    console.log(`assiettes : ${Math.round(await dessous())} px l’une de l’autre`)
    // Toutes les aides : vide, relire, pas demandé, puis ce qui est bon reste.
    await p.click('.billet .vert'); await note('vide')
    await zone('baguette'); await zone('tarte'); await capture('plateau')
    await p.click('.billet .vert'); await note('Je relis'); await p.click('.billet .vert'); await note('ne demande pas'); await capture('aide')
    await p.click('.billet .vert'); await note('ce qui est bon'); await p.waitForTimeout(1000)   // ce qui est refusé quitte le plateau
    await zone('chou'); await zone('place.1'); await zone('baguette')
    await p.click('.billet >> text=Lire avec'); await p.click('.billet .vert')
    await payer([2, 2], 'payer'); await dit('Rien ne dépasse')
    await billet('Deux brioches'); await zone('brioche'); await zone('brioche'); await capture('milo'); await p.click('.billet .vert'); await payer([5, 1])
    await billet('un sablé'); for (const z of ['brioche', 'sable', 'brioche']) await zone(z)
    await p.click('.billet .vert'); await payer([2, 1], 'monnaie')
    await dit('elle est pour toi'); await zone('croissant'); await p.waitForSelector('[data-choix="offrir"]'); await capture('choisir'); await choix('offrir')
    await p.waitForSelector('.annexe.gagne'); await p.click('.annexe .vert')
    await p.waitForFunction(() => window.tournee.etat().decor === 'village.boulangerie')
    const e = await vueFin(joues); await capture('dehors')
    verif(e.annexes.timbres.join() === 'boulangerie' && e.annexes.traces.boulangerie.panier.join() === 'croissant' && e.gens.includes('rosalie'), 'registre : ' + JSON.stringify(e.annexes))
  }

  // Un registre préparé (un goûter déjà servi, 6 gemmes) ; rien n'est proposé de soi-même.
  if (partie === 'offrir' || partie === 'acheter') await p.addInitScript((panier) => { if (!/^(file|http)/.test(location.protocol)) return; const k = 'plume.aventure.annexes.essai'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ version: 1, reussis: { boulangerie: 1 }, timbres: ['boulangerie'], traces: { boulangerie: { panier, offerts: {}, trouves: [] } }, gemmes: 6, vus: ['album', 'propose.boulangerie', 'propose.mot-doux', 'propose.ardoise', 'propose.reves', 'propose.jardin'] })) }, partie === 'offrir' ? ['chou', 'tarte', 'sable'] : [])

  if (partie === 'offrir') {
    await p.goto(adresse('mot-doux'))
    await pret()
    const joues = (await etat()).joues.join()
    await p.click('#panier'); await p.waitForSelector('.annexe.carnet'); await capture('carnet'); await p.click('.annexe-sortie')
    await toucher('annexe:offrir:milo'); await p.waitForSelector('[data-choix="chou"]'); await capture('a-milo'); await choix('chou')
    await dit('une moustache'); await capture('milo-content'); await dit('sur ma tête')
    await toucher('annexe:reves'); await p.waitForSelector('[data-choix="autre"]'); await p.waitForSelector('[data-choix="non"]'); await capture('a-lucie'); await choix('non'); await pret()
    await toucher('annexe:mot-doux'); await p.waitForSelector('[data-choix="autre"]'); await choix('sable'); await dit('la partager avec Milo')
    if (await p.locator('#large').isVisible()) await p.click('#large')
    await toucher('village.place'); await p.waitForFunction(() => window.tournee.etat().lieu === 'village.place')
    await toucher('village.poste'); await p.waitForFunction(() => window.tournee.etat().lieu === 'village.poste')
    await toucher('annexe:offrir:barnabe'); await choix('tarte'); await dit('gentil'); await capture('barnabe')
    const e = await vueFin(joues), t = e.annexes.traces.boulangerie
    verif(!t.panier.length && t.trouves.join() === 'milo' && t.offerts.chou === 1 && t.offerts.sable === 1 && t.offerts.tarte === 1, 'offrir : ' + JSON.stringify(t))
    verif(!(await p.locator('#panier').isVisible()), 'panier vide encore montré')
  }

  if (partie === 'acheter') {
    // Avec ses 6 gemmes : un croissant (2), mangé ; puis une tarte (5) : pas assez.
    await p.goto(adresse('boulangerie')); await pret()
    await toucher('annexe:boulangerie'); await p.waitForSelector('[data-choix="acheter"]'); await capture('revenir'); await choix('acheter')
    await zone('croissant'); await payer([2], 'acheter'); await choix('manger'); await dit('tout chaud')
    await zone('tarte'); await dit('pas assez de gemmes')
    await p.waitForSelector('[data-choix="sortir"]'); await choix('sortir')
    await p.waitForFunction(() => window.tournee.etat().decor === 'village.boulangerie')
    const e = await pret()
    verif(e.annexes.gemmes === 4, `il reste ${e.annexes.gemmes} gemmes (4 attendues)`)
  }

  if (partie === 'ardoise') {
    await p.goto(adresse('ardoise', '&annexes=neuf'))
    await p.waitForSelector('[data-choix="annexe-oui"]'); await capture('proposition')
    const joues = (await etat()).joues.join()
    await choix('annexe-oui'); await p.waitForSelector('.annexe.phrase')
    const poser = async (l) => { for (const t of l) await p.click(`.phrase-tas .etiquette:text-is("${t}")`) }
    await poser(['Une soupe', 'au chocolat', 'de chaussettes']); await capture('phrase')
    await p.click('.annexe .vert'); await p.click('.annexe .vert')          // relire ; puis le début juste reste
    await poser(['de chaussettes', 'au chocolat']); await p.click('.annexe .vert'); await p.waitForSelector('.phrase-tas[hidden]', { state: 'attached' }); await p.click('.annexe .vert')
    await p.waitForTimeout(900); await capture('ecrit')
    await dit('propres'); await capture('plat'); await dit('meilleur plat')
    await p.waitForSelector('.annexe.gagne'); await p.click('.annexe .vert')
    let e = await vueFin(joues); await capture('place')
    const m = e.annexes.traces.ardoise
    verif(m.base === 'soupe' && m.garni === 'chaussettes' && m.sauce === 'chocolat' && e.annexes.timbres.join() === 'ardoise', 'registre : ' + JSON.stringify(e.annexes))
    // On passe la porte de l'auberge et on va dans la rue : Hector et Milo y sont rentrés.
    await toucher('village.rue-de-mirabou'); await p.waitForFunction(() => window.tournee.etat().lieu === 'village.rue-de-mirabou')
    await p.waitForFunction(() => window.tournee.etat().noir === 0)
    verif((await etat()).gens.join() === 'mila,lucien,hector,milo,lucie', 'dans la rue : ' + (await etat()).gens.join())
    // (Le théâtre, sur la même place, se proposerait : on l'a déjà entendu.)
    await p.evaluate((k) => { const r = JSON.parse(localStorage.getItem(k)); r.vus.push('propose.theatre'); localStorage.setItem(k, JSON.stringify(r)) }, require('./heros.cjs').cle('plume.aventure.annexes.essai'))
    // (La boîte à souhaits, sur la même place, se proposerait : on l'a déjà entendue.)
    await p.evaluate((k) => { const r = JSON.parse(localStorage.getItem(k)); r.vus.push('propose.souhaits', 'propose.gazette'); localStorage.setItem(k, JSON.stringify(r)) }, require('./heros.cjs').cle('plume.aventure.annexes.essai'))
    await p.goto('about:blank'); await p.goto(adresse('ardoise')); e = await pret()
    verif(e.ouverts.includes('annexe:table:milo') && !e.boutons.length, 'l’ardoise ne se touche plus, ou est proposée encore')
    await toucher('annexe:table:milo'); await p.waitForSelector('[data-choix="annexe-oui"]'); verif((await etat()).lieu === 'village.place', 'on a quitté la place'); await capture('retour'); await choix('annexe-non'); await pret()
  }
  verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
  console.log(`${partie} : OK ; ${n} captures dans ${dossier}`)
  await b.close()
})().catch(async (err) => { console.error(partie, err.message, await rater?.().catch(() => '')); process.exit(1) })
