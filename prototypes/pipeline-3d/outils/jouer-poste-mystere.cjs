// Le robot de la poste de l'enquête jouable (lot JE1) : il touche l'écran comme un enfant, jamais le moteur.
//   PAGE=poste-mystere npx vite build ; CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-poste-mystere.cjs [dossier] [--pixel7] [--matin|--nom]
// Le matin : une piste, un papier épinglé (une mauvaise case d'abord), le meuble en trois fois, les écritures comparées (une
// mauvaise réponse d'abord), le village, le guet. Le matin du nom : les autres suspects (leur scène drôle), Bérénice, un
// indice qui ne colle pas, deux qui collent, le trou ; au retour, Barnabé, Margot et « C'est un secret ! », la forêt et le
// village (joués en coulisse), le coffre et le carnet. Au bout : aucune erreur, tout mot à lire assez grand.
const { lancerNavigateur } = require('./robot.cjs')
const path = require('path')
const fs = require('fs')
;(async () => {
  const arg = (a) => process.argv.includes(a), pixel7 = arg('--pixel7')
  const dir = process.argv.slice(2).find((a) => !a.startsWith('--')) || '/tmp/jouer-poste-mystere'
  const suf = pixel7 ? '-pixel7' : ''
  fs.mkdirSync(dir, { recursive: true })
  const b = await lancerNavigateur()
  const ctx = await b.newContext(pixel7 ? { viewport: { width: 915, height: 412 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })
  const p = await ctx.newPage()
  await require('./heros.cjs').choisir(p)
  await require('./sonde.cjs')(p, 'poste-mystere')
  const erreurs = []
  let ok = true, rang = 0
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => m.type() === 'error' && !/vestiaire|voix|ERR_FAILED|404/.test(m.text()) && erreurs.push(m.text()))
  const verifier = (c, quoi) => { console.log(`${c ? 'OK  ' : 'RATÉ'} ${quoi}`); if (!c) ok = false }
  const etat = () => p.evaluate(() => window.mystere.etat())
  const attendre = async (f, quoi, ms = 30000, x) => p.waitForFunction(f, x, { timeout: ms, polling: 60 }).catch(async () => { await photo('bloque'); const e = await etat(); throw new Error(`attendu : ${quoi} ; ${JSON.stringify({ ...e, faits: 0, sait: 0, journal: e.journal.slice(-6) })}`) })
  const photo = (n) => p.screenshot({ path: path.join(dir, `${String(++rang).padStart(2, '0')}-${n}${suf}.jpg`), type: 'jpeg', quality: 82 })
  const main = (quoi) => attendre(() => window.mystere.etat().main, `la main (${quoi})`)
  const taper = async (x, y) => (pixel7 ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
  async function toucher(nom) {
    await main(nom)
    let xy = null
    for (let k = 0; k < 20 && !xy; k++) { xy = await p.evaluate((n) => window.mystere.ou(n), nom); if (!xy) await p.waitForTimeout(150) }
    if (!xy) { await photo('hors-ecran'); throw new Error(`rien à l'écran pour ${nom}`) }
    await taper(xy.x, xy.y)
    await p.waitForTimeout(120)
  }
  const bouton = async (s) => { await p.waitForSelector(s, { state: 'visible', timeout: 30000 }); await p.click(s, { timeout: 8000 }) }
  const vue = (v) => attendre((x) => window.mystere.etat().vue === x && window.mystere.etat().main, `vue ${v}`, 30000, v).then(() => p.waitForTimeout(500))
  const dit = async (morceau) => verifier((await etat()).journal.some((l) => l.includes(morceau)), `entendu : « ${morceau} »`)
  const lireDePres = async (nom) => { await toucher(`papier.${nom}`); await attendre(() => window.mystere.etat().lecture, `${nom} de près`) }

  async function matin() {
    await vue('tableau')
    await photo('tableau')
    // Une longue réplique posée dans la bulle : les trois questions restent dégagées, et ne se touchent pas entre elles.
    const couverts = await p.evaluate(() => {
      const bulle = document.querySelector('#bulle'), dit = document.querySelector('#dit'), avant = [bulle.hidden, dit.textContent]
      bulle.hidden = false
      dit.textContent = 'Touche le vieux meuble pour le pousser, ou une question du tableau pour une piste.'
      const boites = [bulle, ...document.querySelectorAll('#titres button'), document.querySelector('#reculer')].map((e) => e.getBoundingClientRect())
      ;[bulle.hidden, dit.textContent] = avant
      return boites.some((a, i) => boites.slice(i + 1).some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom))
    })
    verifier(!couverts, 'la bulle laisse voir les trois questions')
    await p.click('#titres [data-touche="piste.comment"]')
    await vue('large')
    await dit('Le bruit d’hier venait du vieux meuble')
    await photo('large')
    // Un papier : lu, tenu, une mauvaise case, puis la bonne.
    await toucher('tablette')
    await vue('tableau')
    await lireDePres('merci-pour-la-nuit')
    await photo('lu')
    await p.click('#j-ai-lu')
    await attendre(() => window.mystere.etat().tenu, 'le papier tenu')
    await toucher('case.comment')
    await attendre(() => window.mystere.etat().enCours === 'au-tableau.merci-pour-la-nuit' && window.mystere.etat().main, 'l’aide de la case')
    await toucher('case.qui')
    await attendre(() => window.mystere.etat().papiers['merci-pour-la-nuit'].startsWith('qui'), 'épinglé')
    verifier(true, 'papier épinglé, après une aide')
    await vue('large')
    // Le meuble, en trois fois.
    await toucher('meuble')
    for (let k = 1; k <= 3; k++) {
      await attendre(() => window.mystere.etat().vue === 'meuble', 'devant le meuble')
      if (k === 1) { await p.waitForTimeout(900); await photo('avant-de-pousser') }
      await toucher('meuble')
      await attendre((n) => window.mystere.etat().pousse >= n, `poussée ${k}`, 30000, k)
      await photo(`pousse-${k}`)
    }
    await attendre(() => window.mystere.etat().vue === 'planche' && window.mystere.etat().noir === 0, 'la planche')
    await p.waitForTimeout(500)
    await photo('planche')
    await dit('De la terre toute fraîche')
    await attendre(() => window.mystere.etat().main && window.mystere.etat().vue === 'tableau', 'la trouvaille à épingler')
    await dit('Fermée par en dessous')
    await bouton('#reculer')
    await vue('large')
    await dit('On guette ce soir, ou on cherche encore')                        // la question vient avec les boutons…
    await photo('apres-le-meuble')
    // La loupe : deux fois.
    for (const [a, c, bon, mauvais] of [['encre-violette', 'lettres-attachees', 'pas-la-meme', 'la-meme'], ['poeme-bleu', 'porte-fermee', 'pas-la-meme', null], ['encre-violette', 'porte-fermee', 'la-meme', null]]) {
      await toucher('loupe')
      await vue('comparer')
      if (mauvais) await photo('choisir')
      await toucher(`papier.${a}`)
      await attendre(() => window.mystere.etat().comparer.choses.length === 1 && window.mystere.etat().main, 'le premier papier')
      await toucher(`papier.${c}`)
      await p.waitForSelector('[data-choix="la-meme"]', { state: 'visible', timeout: 30000 })
      await photo(`compare-${c}`)
      if (mauvais) { await bouton(`[data-choix="${mauvais}"]`); await p.waitForTimeout(300); await p.waitForSelector(`[data-choix="${bon}"]`, { state: 'visible', timeout: 30000 }); await dit('Regarde encore') }
      await bouton(`[data-choix="${bon}"]`)
      await attendre(() => window.mystere.etat().vue === 'large' && window.mystere.etat().main, 'comparé', 40000)
      verifier((await etat()).comparer.choses.length === 0, `comparés : ${a}, ${c}`)
    }
    const e = await etat()
    verifier(e.ecartes.sort().join() === 'flute,gisele', `écartés : ${e.ecartes}`)
    await photo('ecartes')
    await toucher('suspect.berenice')
    await vue('large')
    await dit('Pas si vite')
    // Le village (joué en coulisse), puis le guet.
    await bouton('[data-choix="village"]')
    await attendre(() => window.mystere.etat().carton, 'le carton du village')
    await p.waitForTimeout(200)
    await photo('carton')
    await attendre(() => !window.mystere.etat().carton && window.mystere.etat().main, 'le retour à la poste')
    verifier((await etat()).ecartes.includes('rosalie'), 'Rosalie écartée au retour')
    await photo('retour')
    await bouton('#reculer')
    const questions = async () => (await etat()).journal.filter((l) => l.includes('On guette ce soir')).length, avant = await questions()
    await bouton('[data-choix="guetter"]')
    await attendre(() => window.mystere.etat().faits['guet.fait'], 'le guet joué', 40000)
    verifier((await questions()) === avant, 'Guetter ce soir : la question ne revient pas après le choix')   // … jamais après
  }
  async function nom(seul) {
    await main('le matin du nom')
    await attendre(() => window.mystere.etat().faits['guet.fait'] && window.mystere.etat().main, 'le matin du nom')
    await dit('Dis-moi qui c’est, et on descend.')
    await vue('suspects')
    await bouton('#reculer')
    await vue('large')
    await photo('matin-du-nom')
    await toucher('suspect.gisele')
    await vue('suspects')
    await photo('suspects')
    if (seul) for (const s of ['gisele', 'flute', 'rosalie']) {
      if ((await etat()).vue !== 'suspects') { await toucher(`suspect.${s}`); await vue('suspects') }
      await toucher(`suspect.${s}`)
      await attendre((x) => window.mystere.etat().reve === x && window.mystere.etat().noir === 0, `la scène de ${s}`, 30000, s)
      await p.waitForTimeout(450)
      await photo(`reve-${s}`)
      if (s === 'rosalie') { await vue('large'); await dit('Va relire son carnet'); continue }
      await attendre(() => window.mystere.etat().comparer.choses.length === 1 && window.mystere.etat().main, 'son mot, prêt à comparer')
      await toucher('papier.encre-violette')
      await bouton('[data-choix="pas-la-meme"]')
      await vue('suspects')
      verifier((await etat()).ecartes.includes(s), `${s} écarté après avoir relu son mot`)
    }
    else { await toucher('ecarte.gisele'); await vue('suspects'); await dit('On a comparé : Gisèle') }
    if ((await etat()).vue !== 'suspects') { await toucher('suspect.berenice'); await vue('suspects') }
    await toucher('suspect.berenice')
    await attendre(() => window.mystere.etat().cartes && window.mystere.etat().main, 'les indices à choisir')
    await photo('indices')
    const petits = await p.evaluate(() => [...document.querySelectorAll('#cartes-indices button')].filter((x) => x.scrollHeight > x.clientHeight + 2 || x.scrollWidth > x.clientWidth + 2 || x.getBoundingClientRect().height < 48).map((x) => x.textContent))
    verifier(!petits.length, `les indices tiennent dans leur carte ${petits}`)
    await p.click('[data-indice="terre-fraiche"]')
    await p.waitForTimeout(300)
    await attendre(() => window.mystere.etat().cartes && window.mystere.etat().main, 'encore les indices')
    await dit('Ça, ça dit par où on passe')
    await p.click('[data-indice="patte-violette"]')
    await p.waitForTimeout(300)
    await attendre(() => window.mystere.etat().cartes && window.mystere.etat().main, 'le deuxième indice')
    await dit('Il m’en faut encore un')
    await p.click('[data-indice="grosses-lettres"]')
    await attendre(() => window.mystere.etat().faits['mystere.devine'] && window.mystere.etat().main, 'deviné')
    await dit('Descends lui demander pourquoi')
    await photo('trou')
    await toucher('planche')
    await attendre(() => window.mystere.etat().carton, 'le carton du tunnel')
    verifier(true, 'le trou touché : la suite est sous la poste')
    await auRetour()
  }
  // Plume remonte : la terre, le secret dit à Barnabé tout bas, Margot à la fenêtre, son bouton ; puis Pépin, et la fin.
  async function auRetour() {
    await attendre(() => !window.mystere.etat().carton && window.mystere.etat().vue === 'oreille', 'à l’oreille de Barnabé', 60000)
    await p.waitForTimeout(700)
    await photo('oreille')
    await attendre(() => window.mystere.etat().margot, 'Margot à la fenêtre', 40000)
    // Plume répond d'elle-même : un bouton seul n'est pas un choix (Jérémie, 26/12).
    await attendre(() => window.mystere.etat().journal.some((l) => l.includes('C’est un secret !')), 'Plume répond', 40000)
    await photo('margot')
    verifier(!(await p.$$eval('[data-choix]', (l) => l.filter((x) => x.offsetParent && x.textContent.includes('secret')).length)), 'aucun bouton pour le secret')
    await attendre(() => window.mystere.etat().main && window.mystere.etat().faits['secret.garde'] && !window.mystere.etat().margot, 'le secret gardé', 40000)
    verifier((await etat()).faits['secret.barnabe'], 'le secret dit à Barnabé')
    await photo('secret-garde')
    if (!(await etat()).faits['pepin.rencontre']) {
      // Pépin attend dans la forêt : par le trou, jusqu'à la vieille porte de Mamie.
      const ids = await p.$$eval('[data-choix]', (l) => l.filter((x) => x.offsetParent).map((x) => x.dataset.choix))
      verifier(ids.join() === 'fete', `les boutons : ${ids}`)
      await toucher('planche')
      await attendre(() => window.mystere.etat().faits['pepin.rencontre'], 'Pépin rencontré', 60000)
    }
    await p.waitForSelector('.fj-coffre', { timeout: 60000 })
    await require('./fin-journee-robot.cjs').passerLaFin(p, 'enquete', photo)
    await attendre(() => window.mystere.etat().fin, 'la fin')
    await photo('fin')
    verifier(true, 'la journée récompensée, l’enquête finie')
  }
  try {
    const seul = arg('--nom')
    await p.goto(require('./heros.cjs').adresse('poste-mystere', path.join(__dirname, '../dist-poste-mystere/poste-mystere.html')) + `#muet&sans-relance&vite=5${seul ? '&etape=nom' : ''}`)
    await p.waitForFunction(() => window.mystere, null, { timeout: 120000 })
    if (!seul) await matin()
    if (!arg('--matin')) await nom(seul)
  } catch (e) { verifier(false, e.message) }
  verifier(!erreurs.length, `aucune erreur ${erreurs.slice(0, 3).join(' | ')}`)
  await b.close()
  console.log(ok ? 'TOUT VERT' : 'À REPRENDRE')
  process.exit(ok ? 0 : 1)
})()
