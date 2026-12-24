// Le robot des jeux annexes 4 et 13 (lot JA6), dans la page de la tournée construite (dist-tournee/tournee.html), EN
// TOUCHANT L'ÉCRAN. À lancer à la fois (une page chacune) :
//   facades  : après la tempête, Lili propose, on refuse (elle ne redemande pas), on la touche ; une maison abandonnée au
//              milieu redevient comme avant ; puis elle est repeinte pour de bon ;
//   enseigne : (registre préparé) la troisième maison, le timbre, l'enseigne de l'auberge ; tout est encore là après un
//              rechargement ;
//   rosalie  : (registre préparé) la boulangerie, dans son lieu, et « Chez Rosalie » ;
//   souhaits : Lucie propose ; un souhait lu, la mauvaise image, puis la bonne ; la balançoire est construite, elle est
//              encore là après un rechargement, et on passe toujours de la place à la poste, à la rue et à la boulangerie ;
//   kiosque, table : (registre préparé) les deux autres choses, et les mêmes passages.
// Partout : l'histoire n'a pas bougé d'un pas, et Plume se voit à la fin.
// Usage : [CHROMIUM=…] [SONDE=dossier] node outils/jouer-couleurs.cjs facades|enseigne|rosalie|souhaits|kiosque|table [--captures dossier] [--taille 960x540 | --pixel7] [--vite 8] [--lien]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2), partie = args[0]
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/couleurs')
const [w, h] = val('--taille', '960x540').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })
if (!['facades', 'enseigne', 'rosalie', 'souhaits', 'kiosque', 'table'].includes(partie)) throw new Error('facades, enseigne, rosalie, souhaits, kiosque ou table ?')

let rater          // ce que la page montrait quand ça a raté
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./autres-jeux.cjs').refuser(p, ['facades', 'souhaits'])
  await require('./heros.cjs').choisir(p)
  p.setDefaultTimeout(90000)   // la rue met plus de 40 s à venir quand trois robots jouent
  await require('./sonde.cjs')(p, 'couleurs-' + partie)
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const page = args.includes('--lien') ? path.resolve(__dirname, '../apercus/prologue/tournee-couleurs.html') : path.resolve(__dirname, '../dist-tournee/tournee.html')
  const adresse = (annexe, plus = '') => `${require('./heros.cjs').adresse('tournee', page)}#annexe=${annexe}&vite=${val('--vite', '8')}&muet&calme${plus}`
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${partie}-${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.tournee.etat())
  const verif = (c, m) => { if (!c) throw new Error(m) }
  const dit = (x) => p.waitForFunction((x) => window.tournee?.etat().journal.some((l) => l.includes(x)), x)
  const pret = async () => { await p.waitForFunction(() => window.tournee?.etat().pret); verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | ')); return etat() }
  rater = async () => { await capture('rate'); const e = await etat(); return JSON.stringify({ lieu: e.lieu, pret: e.pret, ouverts: e.ouverts, boutons: e.boutons, bulle: e.bulle, journal: e.journal.slice(-8), fautes }) }
  const choix = (id) => p.click(`[data-choix="${id}"]`)
  const toucher = async (vers) => {
    await p.waitForFunction((v) => { const e = window.tournee.etat(); return e.pret && e.ouverts.includes(v) }, vers)
    let o = null, avant = null
    for (let k = 0; k < 40; k++) { avant = o; await p.waitForTimeout(200); o = await p.evaluate((x) => window.tournee.ou(x), vers); if (o && avant && Math.hypot(o.x - avant.x, o.y - avant.y) < 1) break }
    verif(o, `${vers} n'est pas dans l'écran`)
    await p.mouse.click(o.x, o.y)
  }
  const vueFin = async (joues) => {
    const e = await pret()
    verif(e.joues.join() === joues, 'le jeu annexe a fait avancer l’histoire')
    await p.waitForTimeout(500)
    const v = await p.evaluate(() => window.tournee.plume())
    verif(Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95, 'Plume hors de l’image')
    return e
  }
  const carte = async (id, verbe) => { await p.click(`.annexe [data-mot="${id}"]`); if (verbe) await capture(verbe); await p.click('.annexe .vert') }
  /** Peint les trois rôles, avec les boutons du panneau ; vérifie que tout tient dans l'écran et que rien ne se touche en petit. */
  const peindre = async (pots, nom) => {
    await p.waitForSelector('.annexe.peinture')
    const petits = await p.$$eval('.annexe.peinture button', (l) => l.map((x) => { const r = x.getBoundingClientRect(); return { t: x.textContent, ok: r.width >= 40 && r.height >= 40 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight } }).filter((x) => !x.ok).map((x) => x.t))
    verif(!petits.length, 'boutons trop petits ou hors de l’écran : ' + petits.join(', '))
    for (const [i, pot] of pots.entries()) { await p.click(`.annexe [data-pot="${pot}"]`); if (!i && nom) { await p.waitForTimeout(90); await capture(nom + '-monte') } if (i < pots.length - 1 || pots.length === 3) { if (i === 2 && nom) { await p.waitForTimeout(500); await capture(nom) } await p.click('.annexe.peinture .vert') } }
  }
  const ecrire = async (mot) => { await p.waitForSelector('.annexe.ecrire'); for (const l of mot) await p.keyboard.press(l); await capture('ecrit-' + mot); await p.click('.annexe.ecrire .vert'); await p.waitForFunction(() => document.querySelector('.annexe.ecrire .vert')?.textContent.includes('Continuer')); await p.click('.annexe.ecrire .vert') }
  /** Les passages de la place restent libres : la poste, la rue, la boulangerie, chacune touchée dans l'image. */
  const passages = async () => { for (const l of ['village.poste', 'village.rue-de-mirabou', 'village.boulangerie']) { await toucher(l); await p.waitForFunction((l) => window.tournee.etat().lieu === l && window.tournee.etat().pret, l); await toucher('village.place'); await p.waitForFunction(() => window.tournee.etat().lieu === 'village.place' && window.tournee.etat().pret) } }
  const cle = require('./heros.cjs').cle('plume.aventure.annexes.essai')
  const registre = (traces, reussis) => p.addInitScript(({ k, r }) => { if (/^(file|http)/.test(location.protocol) && !localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(r)) }, { k: cle, r: { version: 1, reussis, timbres: Object.keys(reussis), traces, gemmes: 6, vus: ['album', 'propose.facades', 'propose.souhaits', 'propose.gazette', 'propose.boulangerie', 'propose.mot-doux', 'propose.ardoise', 'propose.theatre', 'propose.objets-trouves', 'propose.carte-postale', 'propose.jardin', 'propose.reves'] } })

  const M = { mur: 'mer', volet: 'lait', porte: 'soleil' }
  if (partie === 'facades') {
    await p.goto(adresse('facades', '&annexes=neuf'))
    await p.waitForSelector('[data-choix="annexe-non"]'); await capture('proposition')
    const joues = (await etat()).joues.join()
    await choix('annexe-non'); await dit('Je garde les pinceaux'); await pret(); await p.waitForTimeout(700)
    verif(!(await p.locator('[data-choix="annexe-oui"]').count()), 'Lili redemande')
    await toucher('annexe:facades'); await choix('annexe-oui')
    await carte('mila', 'mots'); await p.waitForSelector('.annexe.peinture'); await p.click('.annexe [data-pot="cerise"]'); await p.click('.annexe-sortie'); await pret()
    verif(!('facades' in (await etat()).annexes.traces), 'une maison abandonnée a été gardée')
    await toucher('annexe:facades'); await choix('annexe-oui')
    await carte('mila'); await p.waitForSelector('.annexe.peinture'); await p.click('.peinture-relire'); await p.waitForTimeout(900); await capture('mot'); await p.click('.peinture-relire')
    await peindre(['mer', 'lait', 'soleil'], 'mila'); await dit('entendre les vagues'); await capture('mila-content')
    await choix('assez'); const e = await vueFin(joues); await capture('rue')
    verif(!e.annexes.timbres.length && JSON.stringify(e.annexes.traces.facades) === JSON.stringify({ maisons: { mila: M }, enseignes: [] }), 'registre : ' + JSON.stringify(e.annexes))
  }

  if (partie === 'enseigne') {
    await registre({ facades: { maisons: { mila: M, lucien: { mur: 'nuit', volet: 'lavande', porte: 'mer' } }, enseignes: [] } }, {})
    await p.goto(adresse('facades')); await pret()
    const joues = (await etat()).joues.join()
    await toucher('annexe:facades'); await choix('annexe-oui')
    await carte('hector'); await peindre(['rose', 'cerise', 'rose'], 'hector'); await dit('ne lèche mon mur')
    await p.waitForSelector('.annexe.gagne'); await p.click('.annexe .vert')
    await choix('auberge'); await ecrire('beau'); await ecrire('bateau'); await dit('enseigne : Au beau bateau'); await p.waitForTimeout(150); await capture('enseigne')
    let e = await vueFin(joues); await capture('place')
    verif(e.annexes.timbres.join() === 'facades' && Object.keys(e.annexes.traces.facades.maisons).join() === 'mila,lucien,hector' && e.annexes.traces.facades.enseignes.join() === 'auberge', 'registre : ' + JSON.stringify(e.annexes))
    await p.goto('about:blank'); await p.goto(adresse('facades', '&sans-annexes')); e = await pret(); await p.waitForTimeout(400); await capture('retour')
    verif(e.ouverts.includes('annexe:facades'), 'Lili ne se touche plus')
  }

  if (partie === 'rosalie') {
    await registre({ facades: { maisons: { mila: M, lucien: { mur: 'nuit', volet: 'lavande', porte: 'mer' }, hector: { mur: 'herbe', volet: 'lait', porte: 'carotte' }, milo: { mur: 'carotte', volet: 'cerise', porte: 'soleil' }, lucie: { mur: 'lavande', volet: 'lait', porte: 'rose' } }, enseignes: ['auberge'] } }, { facades: 1 })
    await p.goto(adresse('facades')); await pret(); await capture('rue')
    const joues = (await etat()).joues.join()
    await toucher('annexe:facades'); await choix('annexe-oui'); await carte('rosalie')
    await peindre(['soleil', 'cerise', 'cerise'], 'rosalie'); await dit('Mon pain va dorer')
    await ecrire('chez'); await dit('enseigne : Chez Rosalie'); await p.waitForTimeout(150); await capture('enseigne')
    await choix('assez'); await vueFin(joues); await capture('fin')
    await toucher('village.place'); await p.waitForFunction(() => window.tournee.etat().lieu === 'village.place' && window.tournee.etat().pret); await p.waitForTimeout(400); await capture('place')
  }

  if (partie === 'souhaits') {
    await p.goto(adresse('souhaits', '&annexes=neuf'))
    await p.waitForSelector('[data-choix="annexe-oui"]'); await capture('proposition')
    const joues = (await etat()).joues.join()
    await choix('annexe-oui'); await carte('balancoire', 'souhaits')
    await p.waitForSelector('.question-images'); await p.waitForTimeout(200); await capture('images'); await p.click('[data-image="table"]'); await dit('je ne crois pas')
    await carte('balancoire'); await p.click('[data-image="balancoire"]')
    await dit('construit : balancoire'); await dit('le toit de la poste'); await capture('construit')
    await p.waitForSelector('.annexe.gagne'); await p.click('.annexe .vert')
    const e = await vueFin(joues); await capture('place')
    verif(e.annexes.traces.souhaits === 'balancoire' && e.annexes.timbres.join() === 'souhaits', 'registre : ' + JSON.stringify(e.annexes))
    await p.goto('about:blank'); await p.goto(adresse('souhaits', '&apres-tempete&sans-annexes')); await pret()
    verif((await p.evaluate(() => window.tournee.souhait())) === 'balancoire', 'la balançoire a disparu')
    await passages(); await capture('retour')
    verif((await etat()).gens.includes('lucie'), 'Lucie n’est plus sur la place')
  }

  if (partie === 'kiosque' || partie === 'table') {
    await registre({ souhaits: partie }, { souhaits: 1 })
    await p.goto(adresse('souhaits', '&apres-tempete')); await pret()
    await passages(); await p.waitForTimeout(300); await capture('place')
    await toucher('annexe:souhaits'); await p.waitForSelector('[data-choix="annexe-non"]'); await p.waitForTimeout(400); await capture('redemander'); await choix('annexe-non'); await pret()
  }
  verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
  console.log(`${partie} : OK ; ${n} captures dans ${dossier}`)
  await b.close()
})().catch(async (err) => { console.error(partie, err.message, await rater?.().catch(() => '')); process.exit(1) })
