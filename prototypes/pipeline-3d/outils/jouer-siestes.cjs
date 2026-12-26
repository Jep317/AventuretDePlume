// Le robot des siestes du chat (jeu annexe 21, lot JA11), dans les trois pages construites, au doigt :
//   premiere : (tournée) on dit « une autre fois », on touche le chat, le carnet, une mauvaise phrase, la bonne ; le banc est vide ;
//              le carnet se relit par son bouton ;
//   banc     : (tournée, la lettre du banc pas encore trouvée) après le jeu, Plume rappelle le banc ; on y prend la lettre ;
//   pain     : (tournée, registre préparé) la boulangerie ;
//   poste, rue : (tournée, registre préparé) la poste (pendant que Barnabé attend la réponse), la rue de Mirabou ;
//   port     : (tournée, registre préparé) le bout du quai ;
//   pont     : (registre préparé) il dort près du moulin ;
//   halte    : (registre préparé) la septième sieste : la dernière ligne du carnet, le timbre ;
//   retour   : (tournée, tout est trouvé) le chat est revenu sur son banc, plus de carnet ni de jeu.
// Usage : [CHROMIUM=…] node outils/jouer-siestes.cjs <partie> [--captures dossier] [--taille 915x412] [--pixel7]
const { devices } = require('playwright')
const { args, val, verif, lancerNavigateur } = require('./robot.cjs')
const path = require('node:path'), fs = require('node:fs')
const partie = args[0]
const dossier = val('--captures', '/tmp/siestes'), [width, height] = val('--taille', '915x412').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
const PARTIES = {
  premiere: { page: 'tournee', deja: null },
  banc: { page: 'tournee', deja: null },
  pain: { page: 'tournee', deja: ['dimanche'] },
  poste: { page: 'tournee', deja: ['dimanche', 'lundi'] },
  rue: { page: 'tournee', deja: ['dimanche', 'lundi', 'mardi'] },
  port: { page: 'tournee', deja: ['dimanche', 'lundi', 'mardi', 'mercredi'] },
  pont: { page: 'pont', deja: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi'] },
  halte: { page: 'rive-est', deja: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'] },
  retour: { page: 'tournee', deja: JOURS },
}
const P = PARTIES[partie]
if (!P) throw new Error('partie ? ' + Object.keys(PARTIES).join(', '))
const API = P.page === 'rive-est' ? 'rive' : P.page
let rater
;(async () => {
  const b = await lancerNavigateur()
  const p = await (await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width, height }, hasTouch: true })).newPage()
  await require('./heros.cjs').choisir(p)
  p.setDefaultTimeout(60000)
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${partie}-${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate((a) => window[a].etat(), API)
  const journal = () => p.$eval('#journal', (x) => x.textContent)
  rater = async () => { await capture('rate'); return JSON.stringify({ journal: (await journal()).split('\n').slice(-9), fautes }) }
  const dit = (x) => p.waitForFunction((x) => document.querySelector('#journal').textContent.includes(x), x)
  const toucher = async (vers) => {
    await p.waitForFunction(([a, v]) => { const e = window[a]?.etat(); return e?.pret && (!e.ouverts || e.ouverts.includes(v)) && window[a].ou(v) }, [API, vers])
    let o = null, avant = null
    for (let k = 0; k < 40; k++) { avant = o; await p.waitForTimeout(200); o = await p.evaluate(([a, x]) => window[a].ou(x), [API, vers]); if (o && avant && Math.hypot(o.x - avant.x, o.y - avant.y) < 3) break }
    verif(o, `${vers} n'est pas dans l'écran`)
    await p.touchscreen.tap(o.x, o.y)
  }
  const traces = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).traces.siestes, cle)
  const trouver = async (jour, seTromper) => {
    await capture(`${jour}-il-dort`)
    if (P.page !== 'tournee') console.log(await p.evaluate((a) => JSON.stringify([window[a].chat(), window[a].ou('annexe:siestes')]), API))
    await toucher('annexe:siestes')
    await choisir(jour, seTromper)
    await dit(`sieste trouvée : ${jour}`)
  }
  const choisir = async (jour, seTromper) => {
    await p.waitForSelector('.carnet-chat [data-mot]')
    const taille = await p.$eval('.carnet-chat .ligne-carnet', (x) => parseFloat(getComputedStyle(x).fontSize))
    verif(taille >= 28, `phrases trop petites : ${taille}`)
    await capture(`${jour}-phrases`)
    const carte = (j, oui = true) => p.locator('.carnet-chat .ligne-carnet', oui ? { hasText: new RegExp(j, 'i') } : { hasNotText: new RegExp(j, 'i') }).first()
    if (seTromper) { await carte(jour, false).tap(); await p.waitForFunction(() => document.querySelector('.carnet-chat .ligne-carnet[disabled], .carnet-chat .ecartee')) }
    await carte(jour).tap()
  }
  const aller = async (l) => { await toucher(l); await p.waitForFunction((l) => { const e = window.tournee.etat(); return e.lieu === l && e.pret }, l); await p.waitForTimeout(900) }
  const cle = require('./heros.cjs').cle('plume.aventure.annexes.essai')
  const vus = ['album', 'passage.rocher', ...['lino-lit', 'facades', 'souhaits', 'boulangerie', 'mot-doux', 'ardoise', 'theatre', 'objets-trouves', 'carte-postale', 'jardin', 'reves', 'gazette', 'marelle', 'blagues', 'album-capitaine', 'bouteilles', ...(P.deja ? ['siestes'] : [])].map((x) => `propose.${x}`)]
  const fini = P.deja?.length === 7
  const r = { version: 1, reussis: fini ? { siestes: 1 } : {}, timbres: fini ? ['siestes'] : [], traces: P.deja ? { siestes: P.deja } : {}, gemmes: 6, vus }
  await p.addInitScript(({ k, r }) => { if (/^(file|http)/.test(location.protocol) && !localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(r)) }, { k: cle, r })
  await p.goto(`${require('./heros.cjs').adresse(P.page, path.resolve(__dirname, `../dist-${P.page}/${P.page}.html`))}#${partie === 'banc' ? 'livrer' : 'annexe=siestes'}&vite=8&muet&calme${partie === 'halte' ? '&arrivee=pont' : ''}`)
  if (partie === 'premiere') {
    await p.waitForSelector('[data-choix="annexe-non"]'); await p.waitForTimeout(700); await capture('proposition')
    const joues = (await etat()).joues.join()
    await p.click('[data-choix="annexe-non"]'); await dit('une autre fois')
    await toucher('annexe:siestes'); await p.waitForSelector('[data-choix="annexe-oui"]'); await p.waitForTimeout(400); await p.click('[data-choix="annexe-oui"]')
    // Le but, puis tout de suite la question : trois phrases, pas le carnet entier.
    await choisir('dimanche', true); await dit('sieste trouvée : dimanche')
    await dit('une sieste de plus')
    verif(!(await p.isVisible('.annexe')), 'le carnet s’est ouvert tout seul')
    verif(!(await journal()).includes('avec ce banc'), 'Plume parle du banc, sa lettre est déjà trouvée')
    await p.waitForFunction(() => window.tournee.etat().pret); await p.waitForTimeout(700); await capture('banc-vide')
    verif(!(await etat()).ouverts.includes('annexe:siestes'), 'le chat est encore sur le banc')
    await p.click('#carnet-chat'); await p.waitForSelector('.carnet-chat p.ligne-carnet >> text=Lundi'); await capture('carnet')
    for (let k = 0; k < 4; k++) await p.click('.carnet-chat [aria-label="Page d’après"]')
    await p.waitForSelector('.carnet-chat >> text=plus loin')
    for (let k = 0; k < 5; k++) await p.click('.carnet-chat [aria-label="Page d’avant"]'); await p.waitForSelector('.carnet-chat .vue'); await capture('relu'); await p.click('.annexe .vert')
    verif((await etat()).joues.join() === joues, 'le jeu a fait avancer l’histoire')
    verif((await traces()).join() === 'dimanche', 'registre : ' + (await traces()))
  } else if (partie === 'banc') {
    // De la rue, les lettres encore en main : le chat propose son jeu dès l'arrivée sur la place.
    await p.waitForFunction(() => window.tournee?.etat().pret); await toucher('village.place')
    await p.waitForSelector('[data-choix="annexe-oui"]'); await p.waitForTimeout(700); await p.click('[data-choix="annexe-oui"]')
    await choisir('dimanche'); await dit('une sieste de plus'); await dit('avec ce banc ?'); await capture('le-banc')
    await toucher('jouer:lettre-sous-le-banc'); await dit('Elle était bien cachée')
  } else if (partie === 'pain') {
    await p.waitForFunction(() => window.tournee?.etat().pret); await aller('village.boulangerie'); await trouver('lundi')
  } else if (partie === 'poste') {
    await p.waitForFunction(() => window.tournee?.etat().pret)
    await aller('village.poste'); await trouver('mardi')
    verif((await traces()).length === 3, 'registre : ' + (await traces()))
  } else if (partie === 'rue') {
    await p.waitForFunction(() => window.tournee?.etat().pret); await aller('village.rue-de-mirabou'); await trouver('mercredi')
    verif((await traces()).length === 4, 'registre : ' + (await traces()))
  } else if (partie === 'port') {
    await p.waitForFunction(() => window.tournee?.etat().pret); await aller('port.quai'); await aller('port.bout-du-quai'); await trouver('jeudi')
    verif((await traces()).length === 5, 'registre : ' + (await traces()))
  } else if (partie === 'pont') { 
    // Le chat se montre une fois la dispute entendue (26/12) : on l'écoute, puis on reste au pont sans choisir.
    for (const id of ['jouer:la-dispute', 'aucun', 'pas-encore']) await p.locator(`#choix-ecrit button[data-choix="${id}"]`).click()
    await p.waitForFunction(() => window.pont.etat().pret && window.pont.etat().ouverts.includes('annexe:siestes')); await p.waitForTimeout(3000); await trouver('vendredi')
  }
  else if (partie === 'halte') {
    await p.waitForFunction(() => { if (window.rive?.etat().pret) return true; document.querySelector('#lecture-pres:not([hidden]) #j-ai-lu')?.click(); return false }, null, { polling: 300 }); await p.waitForTimeout(1200)
    await trouver('samedi'); await p.waitForSelector('.carnet-chat >> text=Aujourd’hui'); await capture('derniere-ligne')
    await p.click('.annexe .vert'); await p.waitForSelector('.annexe.gagne'); await capture('timbre'); await p.click('.annexe .vert')
    verif((await traces()).length === 7, 'registre'); await p.waitForTimeout(300)
    verif(!(await p.isVisible('#carnet-chat')), 'le bouton du carnet reste')
  } else {
    await p.waitForFunction(() => window.tournee?.etat().pret); await p.waitForTimeout(900); await capture('sur-son-banc')
    verif(!(await etat()).ouverts.includes('annexe:siestes') && !(await p.isVisible('#carnet-chat')), 'le jeu est encore ouvert')
  }
  verif(!fautes.length, 'erreur : ' + fautes.join(' | '))
  console.log(`siestes, ${partie} : OK, ${n} captures dans ${dossier}`)
  await b.close()
})().catch(async (e) => { console.error(`siestes, ${partie} : ÉCHEC`, e.message.slice(0, 300), await rater?.().catch(() => '')); process.exit(1) })
