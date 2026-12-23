// Le robot des jeux annexes 12 et 18 (lot JA4), à la poste, dans la page de la tournée construite
// (dist-tournee/tournee.html), EN TOUCHANT L'ÉCRAN. Trois parties, une page chacune :
//   trouves : Milo propose, on refuse (il ne redemande pas), on le touche ; une annonce avec toutes les aides, « Arrêter »
//             au milieu, puis Mila et Milo ; le timbre ; on recharge : le deuxième tour ; on recharge : tout est reperdu ;
//             Mila porte ses lunettes dans la rue ; on voit Milo entrer la première fois, et on sort par la porte ;
//   carte   : Barnabé propose ; l'ami, l'image, la phrase dans le désordre, les deux mots ; la carte au mur, le timbre ;
//             on recharge : la réponse ; on relit le mur ;
//   soir    : « Oui, c'est fini » : Milo rentre avant la casquette.
// Partout : l'histoire n'a pas bougé d'un pas, et Plume se voit à la fin.
// Usage : [CHROMIUM=…] [SONDE=dossier] node outils/jouer-poste-jeux.cjs trouves|carte|soir [--captures dossier] [--taille 960x540 | --pixel7] [--vite 8]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2), partie = args[0]
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/poste-jeux')
const [w, h] = val('--taille', '960x540').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })
if (!['trouves', 'carte', 'soir'].includes(partie)) throw new Error('trouves, carte ou soir ?')

let rater          // ce que la page montrait quand ça a raté
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./heros.cjs').choisir(p)
  p.setDefaultTimeout(60000)
  await require('./sonde.cjs')(p, 'poste-jeux-' + partie)
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const adresse = (annexe, plus = '') => `${require('./heros.cjs').adresse('tournee', path.resolve(__dirname, '../dist-tournee/tournee.html'))}#annexe=${annexe}&vite=${val('--vite', '8')}&muet&calme${plus}`
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${partie}-${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.tournee.etat())
  const verif = (c, m) => { if (!c) throw new Error(m) }
  const dit = (x) => p.waitForFunction((x) => window.tournee?.etat().journal.some((l) => l.includes(x)), x)
  const pret = async () => { await p.waitForFunction(() => window.tournee?.etat().pret); verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | ')); return etat() }
  rater = async () => { await capture('rate'); const e = await etat(); return JSON.stringify({ lieu: e.lieu, pret: e.pret, ouverts: e.ouverts, boutons: e.boutons, bulle: e.bulle, gens: e.gens, traces: e.annexes.traces, journal: e.journal.slice(-8) }) }
  const choix = (id) => p.click(`[data-choix="${id}"]`)
  const ouvrir = async (a) => { await p.goto('about:blank'); await p.goto(a) }
  const toucher = async (vers) => {
    await p.waitForFunction((v) => { const e = window.tournee.etat(); return e.pret && e.ouverts.includes(v) }, vers)
    let o = null, avant = null
    for (let k = 0; k < 40; k++) { avant = o; await p.waitForTimeout(250); o = await p.evaluate((x) => window.tournee.ou(x), vers); if (o && avant && Math.hypot(o.x - avant.x, o.y - avant.y) < 1) break }
    verif(o, `${vers} n'est pas dans l'écran`)
    const libre = await p.evaluate(({ x, y }) => { for (let k = 0; k < 14; k++) if (document.elementFromPoint(x, y - k * 8)?.id === 'vue') return y - k * 8; return null }, o)
    verif(libre !== null, `${vers} est sous un bouton`)
    await p.mouse.click(o.x, libre)
  }
  const rendus = async () => (await etat()).annexes.traces['objets-trouves']?.rendus.join() ?? ''
  const objet = (z) => toucher('trouves#' + z)
  const note = (x) => p.waitForFunction((x) => document.querySelector('.billet-note')?.textContent.includes(x), x)
  const annonce = (qui) => p.waitForFunction((q) => document.querySelector('.annonce-nom')?.textContent === q, qui)
  // Rien de ce qu'on touche n'est sous l'annonce, chaque objet est assez gros pour le doigt.
  const dessous = async () => {
    await p.waitForTimeout(1200)
    const r = await p.evaluate(() => { const c = document.querySelector('.billet').getBoundingClientRect(); return { d: c.bottom, r: c.right, z: window.tournee.etat().ouverts.map((v) => [v, window.tournee.ou(v)]) } })
    const caches = r.z.filter(([, o]) => !o || (o.x < r.r + 12 && o.y < r.d)).map(([v]) => v)
    verif(!caches.length, 'sous l’annonce ou hors de l’écran : ' + caches.join(', '))
    let pas = Infinity
    for (const [i, [, a]] of r.z.entries()) for (const [, c] of r.z.slice(i + 1)) pas = Math.min(pas, Math.hypot(a.x - c.x, a.y - c.y))
    verif(pas >= 44, `les objets sont trop serrés pour le doigt : ${Math.round(pas)} px`)
    return Math.round(pas)
  }
  const vueFin = async (joues) => {
    const e = await pret()
    verif(e.joues.filter((j) => j !== 'tournee-finie').join() === joues, 'le jeu annexe a fait avancer l’histoire')
    await p.waitForTimeout(500)
    const v = await p.evaluate(() => window.tournee.plume())
    verif(Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95, 'Plume hors de l’image')
    return e
  }
  const timbre = async () => { await p.waitForSelector('.annexe.gagne'); await capture('timbre'); await p.click('.annexe .vert') }
  // L'horloge et les autres jeux se proposeraient : ils ont leurs robots.
  const vus = (...v) => p.evaluate(([k, v]) => { const r = JSON.parse(localStorage.getItem(k)); r.vus = [...new Set([...r.vus, ...v])]; localStorage.setItem(k, JSON.stringify(r)) }, [require('./heros.cjs').cle('plume.aventure.annexes.essai'), v])

  if (partie === 'trouves') {
    await p.goto(adresse('objets-trouves', '&annexes=neuf'))
    await dit('Milo arrive à la poste'); await p.waitForTimeout(300); await capture('milo-entre')
    await p.waitForSelector('[data-choix="annexe-non"]'); await p.waitForTimeout(400); await capture('proposition')
    const joues = (await etat()).joues.filter((j) => j !== 'tournee-finie').join()
    await choix('annexe-non'); await dit('j’essaie'); await pret(); await p.waitForTimeout(1000)
    verif(!(await p.locator('[data-choix="annexe-oui"]').count()), 'Milo redemande')
    verif(await p.locator('#fin-tournee').isVisible(), 'la question de Barnabé n’est pas là')
    await capture('large')
    await toucher('annexe:objets-trouves'); await choix('annexe-oui')
    await annonce('Lucien'); await pret(); console.log(`objets : ${await dessous()} px l’un de l’autre`); await capture('annonce')
    await objet('moufles'); await note('Je relis'); await capture('aide'); await objet('collier'); await note('du début à la fin')
    await objet('toupie'); await note('de côté'); await p.waitForTimeout(300)
    let e = await pret(); verif(e.ouverts.length === 5 && !e.ouverts.includes('trouves#moufles'), 'mis de côté : ' + e.ouverts); await capture('de-cote')
    await p.click('.billet >> text=Lire avec')
    await objet('chaussettes'); await p.waitForFunction(() => window.tournee.etat().gens.includes('lucien')); await p.waitForTimeout(700); await capture('lucien-entre')
    await dit('Je vais mieux dormir'); await capture('lucien')
    await annonce('Mila'); verif(!(await etat()).gens.includes('lucien'), 'Lucien est resté')
    await p.click('.billet >> text=Arrêter'); await pret(); verif((await rendus()) === 'lucien', 'rendu : ' + (await rendus()))
    await toucher('annexe:objets-trouves'); await choix('annexe-oui')
    await annonce('Mila'); await objet('lunettes'); await dit('de la confiture'); await capture('mila')
    await annonce('Milo'); await objet('helice'); await dit('qui ai écrit'); await capture('milo')
    await timbre(); await p.waitForSelector('.annexe.album'); await p.click('.annexe-sortie'); await p.waitForSelector('.annexe.album', { state: 'detached' })
    e = await vueFin(joues); await capture('fin')
    verif(e.gens.join() === 'barnabe,milo', 'à la poste : ' + e.gens)
    await vus('propose.carte-postale', 'album')
    // Le deuxième tour, puis tout est reperdu.
    await ouvrir(adresse('objets-trouves')); await pret()
    await toucher('annexe:objets-trouves'); await choix('annexe-oui')
    await annonce('Hector'); await pret(); verif((await etat()).ouverts.length === 5, 'il reste cinq objets')
    await objet('montre'); await dit('trois minutes'); await capture('hector')
    await annonce('Lucie'); await objet('collier'); await dit('les croquer'); await capture('lucie'); await dit('sans maître'); await pret()
    await ouvrir(adresse('mot-doux', '&sans-annexes')); await pret(); await p.waitForTimeout(600); await capture('rue')
    await ouvrir(adresse('objets-trouves')); await pret()
    await toucher('annexe:objets-trouves'); await dit('encore tout perdu'); await choix('annexe-oui'); await annonce('Lucien')
    e = await pret(); verif(e.ouverts.length === 8 && e.annexes.traces['objets-trouves'].tour === 1, 'tout est revenu sur l’étagère'); await capture('reperdu')
    verif((await p.locator('.billet-texte').textContent()).includes('deux amies'), 'une autre annonce')
    await p.click('.billet >> text=Arrêter'); await vueFin(joues)
    // La porte se touche aussi pendant la question de Barnabé, et Milo n'est pas devant : c'est « Pas encore ».
    await toucher('option:pas-encore'); await p.waitForFunction(() => window.tournee.etat().lieu === 'village.place')
  }

  if (partie === 'carte') {
    await p.goto(adresse('carte-postale', '&annexes=neuf'))
    await p.waitForSelector('[data-choix="annexe-oui"]'); await p.waitForTimeout(400); await capture('proposition')
    const joues = (await etat()).joues.filter((j) => j !== 'tournee-finie').join()
    await choix('annexe-oui')
    await p.waitForSelector('[data-mot="pistache"]'); await p.click('[data-mot="pistache"]'); await capture('ami'); await p.click('.annexe .vert')
    await p.waitForSelector('[data-mot="phare"]'); await p.click('[data-mot="phare"]'); await capture('image'); await p.click('.annexe .vert')
    const poser = async (l) => { for (const t of l) await p.click(`.phrase-tas .etiquette:text-is("${t}")`) }
    await p.waitForSelector('.annexe.phrase'); await poser(['Ici,', 'brille', 'un grand phare', 'sur la mer.']); await capture('phrase')
    await p.click('.annexe .vert'); await p.click('.annexe .vert')          // relire ; puis le début juste reste
    await poser(['un grand phare', 'brille', 'sur la mer.']); await p.click('.annexe .vert'); await p.waitForSelector('.phrase-tas[hidden]', { state: 'attached' }); await p.click('.annexe .vert')
    for (const mot of ['bateau', 'vacances']) {
      await p.waitForSelector('.annexe.ecrire'); if (mot === 'bateau') await capture('ecrire')
      verif(!(await p.locator('.annexe').textContent()).includes(mot), 'le mot est écrit d’avance')
      for (const c of mot) await p.click(`[data-lettre="${c}"]`)
      await p.click('.annexe .vert'); await p.waitForSelector('.case.juste'); await p.click('.annexe .vert')
    }
    await p.waitForSelector('.annexe.postale'); await capture('ma-carte')
    verif((await p.locator('.carte-texte').textContent()).includes('Il y a aussi un bateau bleu.'), 'le texte de la carte')
    await p.click('.annexe .vert'); await dit('C’est pour décorer'); await capture('au-mur')
    await timbre(); await p.waitForSelector('.annexe.album'); await p.click('.annexe-sortie'); await p.waitForSelector('.annexe.album', { state: 'detached' })
    let e = await vueFin(joues); await capture('fin')
    verif(e.annexes.traces['carte-postale'].cartes.length === 1 && !e.annexes.traces['carte-postale'].cartes[0].recu, 'registre : ' + JSON.stringify(e.annexes))
    await vus('propose.objets-trouves', 'album')
    await ouvrir(adresse('carte-postale')); await dit('Du courrier'); await p.waitForSelector('.annexe.postale'); await capture('reponse')
    verif((await p.locator('.carte-texte').textContent()).includes('petit trou noir'), 'la réponse de Pistache')
    await p.click('.annexe .vert'); await dit('chaud au cœur'); e = await vueFin(joues)
    verif(e.annexes.traces['carte-postale'].cartes[0].recu, 'la réponse n’est pas gardée')
    await toucher('annexe:mes-cartes'); await p.waitForSelector('.album-pages'); await p.click('[aria-label="Carte d’après"]'); await capture('le-mur')
    await p.click('.annexe-sortie'); await pret()
    await toucher('annexe:carte-postale'); await dit('Encore une carte'); await choix('annexe-non'); await dit('s’envoler'); await vueFin(joues)
  }

  if (partie === 'soir') {
    await p.goto(adresse('objets-trouves', '&annexes=neuf&sans-annexes')); await pret()
    verif((await etat()).gens.includes('milo'), 'Milo n’est pas venu')
    await p.click('#fin-tournee button >> text=Oui'); await dit('choix : fini')
    await p.waitForFunction(() => window.tournee.etat().enCours === 'fin-du-prologue'); await capture('casquette')
    verif((await etat()).gens.join() === 'barnabe', 'Milo est resté : ' + (await etat()).gens)
  }
  verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
  console.log(`${partie} : OK ; ${n} captures dans ${dossier}`)
  await b.close()
})().catch(async (err) => { console.error(partie, err.message, await rater?.().catch(() => '')); process.exit(1) })
