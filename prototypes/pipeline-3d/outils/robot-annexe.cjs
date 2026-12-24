// Le squelette d'un robot de jeu annexe joué dans la page d'un lieu (la tournée, le pont) : il ouvre la page construite, prête de quoi
// toucher, choisir, attendre et photographier, et dit ce que la page montrait quand ça rate.
//   jouerAnnexe({ nom: 'gazette', parties: ['vrai', 'faux'] }, async ({ p, partie, toucher, choix, dit, verif }) => { … })
// Options de la ligne de commande : <partie> [--captures dossier] [--taille 960x540 | --pixel7] [--vite 8] [--lien]
const { devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const heros = require('./heros.cjs')
const { args, val, verif, lancerNavigateur } = require('./robot.cjs')

/**
 * nom : celui du dossier des captures et de la sonde ; parties : ce qu'on peut lui demander de jouer ; page : la page du lieu ;
 * taille : l'écran par défaut ; doigt : il touche au lieu de cliquer ; patience : l'attente la plus longue (ms) ;
 * immobile : de combien une chose peut encore bouger quand on la touche (points : une bouteille flotte) ;
 * degage : un bouton peut couvrir le milieu, on touche plus haut, comme un doigt ;
 * aPart : les moments de l'histoire qui peuvent se jouer d'eux-mêmes pendant le jeu, à ne pas compter ;
 * approcher(p, k) : la chose n'est pas à l'image ; faire un pas vers elle (essai k) ou rendre false quand on ne peut pas.
 */
function jouerAnnexe({ nom, parties, page = 'tournee', taille = '960x540', doigt = false, patience = 90000, immobile = 1, degage = false, aPart = [], approcher }, jouer) {
  const partie = args[0]
  if (!parties.includes(partie)) throw new Error(`${parties.join(', ')} ?`)
  const g = typeof page === 'function' ? page(partie) : page
  const dossier = val('--captures', '/tmp/' + nom), [width, height] = val('--taille', taille).split('x').map(Number)
  fs.mkdirSync(dossier, { recursive: true })
  let rater = async () => ''
  void (async () => {
    const b = await lancerNavigateur()
    const p = await (await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width, height }, hasTouch: doigt })).newPage()
    await heros.choisir(p)
    p.setDefaultTimeout(patience)
    await require('./sonde.cjs')(p, `${nom}-${partie}`)
    const fautes = []
    p.on('pageerror', (e) => fautes.push(String(e)))
    const fichier = path.resolve(__dirname, args.includes('--lien') ? `../apercus/prologue/${g}.html` : `../dist-${g}/${g}.html`)
    const adresse = (annexe, plus = '') => `${heros.adresse(g, fichier)}#annexe=${annexe}&vite=${val('--vite', '8')}&muet&calme${plus}`
    let n = 0
    const capture = (quoi) => p.screenshot({ path: `${dossier}/${partie}-${String(++n).padStart(2, '0')}-${quoi}.jpg`, quality: 80, type: 'jpeg' })
    const etat = () => p.evaluate((g) => window[g].etat(), g)
    const sansFaute = () => verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
    rater = async () => {
      await capture('rate')
      const e = await etat()
      return JSON.stringify({ lieu: e.lieu, pret: e.pret, ouverts: e.ouverts, boutons: e.boutons, bulle: e.bulle, gens: e.gens, traces: e.annexes?.traces, journal: e.journal.slice(-9), fautes })
    }
    /** Le journal de la page contient ces mots. */
    const dit = (x) => p.waitForFunction(([g, x]) => window[g]?.etat().journal.some((l) => l.includes(x)), [g, x])
    /** L'enfant a la main. */
    const pret = async () => { await p.waitForFunction((g) => window[g]?.etat().pret, g); sansFaute(); return etat() }
    const choix = (id) => p.click(`[data-choix="${id}"]`)
    const ou = (vers) => p.evaluate(([g, x]) => window[g].ou(x), [g, vers])
    /** Touche une chose du lieu, quand elle est ouverte et que la caméra ne bouge plus. */
    const toucher = async (vers) => {
      await p.waitForFunction(([g, v]) => { const e = window[g]?.etat(); return e?.pret && e.ouverts.includes(v) }, [g, vers])
      let o = null, avant = null
      for (let k = 0; k < 40; k++) { avant = o; await p.waitForTimeout(200); o = await ou(vers); if (o && avant && Math.hypot(o.x - avant.x, o.y - avant.y) < immobile) break }
      for (let k = 0; approcher && !o && k < 14; k++) if (await approcher(p, k)) o = await ou(vers)
      verif(o, `${vers} n'est pas dans l'écran`)
      if (degage) {
        o.y = await p.evaluate(({ x, y }) => { for (let k = 0; k < 14; k++) if (document.elementFromPoint(x, y - k * 8)?.id === 'vue') return y - k * 8; return null }, o)
        verif(o.y !== null, `${vers} est sous un bouton`)
      }
      await (doigt ? p.touchscreen.tap(o.x, o.y) : p.mouse.click(o.x, o.y))
    }
    const plumeSeVoit = async () => { const v = await p.evaluate((g) => window[g].plume(), g); verif(Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95, 'Plume hors de l’image') }
    /** Le jeu est fini : l'histoire n'a pas bougé d'un pas, et Plume se voit. */
    const vueFin = async (joues) => {
      // Un autre jeu du même lieu peut se proposer aussitôt : on dit non.
      for (;;) {
        await p.waitForFunction((g) => { const e = window[g].etat(); return e.pret || e.boutons.includes('annexe-non') }, g)
        if (!(await etat()).boutons.includes('annexe-non')) break
        await choix('annexe-non')
        await p.waitForFunction((g) => !window[g].etat().boutons.includes('annexe-non'), g)
      }
      const e = await pret()
      verif(e.joues.filter((j) => !aPart.includes(j)).join() === joues, 'le jeu annexe a fait avancer l’histoire')
      await p.waitForTimeout(500)
      await plumeSeVoit()
      return e
    }
    await jouer({ p, partie, page: g, fautes, adresse, capture, etat, verif, dit, pret, choix, toucher, vueFin, plumeSeVoit })
    sansFaute()
    console.log(`${partie} : OK ; ${n} captures dans ${dossier}`)
    await b.close()
  })().catch(async (err) => { console.error(partie, err.message.slice(0, 400), await rater().catch(() => '')); process.exit(1) })
}
module.exports = { jouerAnnexe }
