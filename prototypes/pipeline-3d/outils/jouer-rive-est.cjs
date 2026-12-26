// Le robot de la rive est jouable (lot JR) : il ouvre la page construite (dist-rive-est/rive-est.html) et joue EN
// TOUCHANT L'ÉCRAN. `--arrivee pont|passerelle|radeau|grottes|crique` : Plume arrive par ce chemin et le moteur la mène à
// la halte (le panneau du butoir lu de près, les deux lettres dans la sacoche). `--tout` : ensuite la halte entière :
// la longue-vue (la Grande Lanterne, l'alpage, l'observatoire), le poteau (une lettre choisie, un mauvais bras d'abord,
// puis le bon ; l'autre lettre), la lisière et retour, le banc (le soir), la station (le mot lu, un mauvais mot, puis
// « tempête »), Margot prévenue, la fin. À chaque pas : ce qui se touche est dans l'écran, le survol de la souris
// l'éclaire ; aucune erreur dans la page. Captures dans le dossier donné.
// Le petit train (22/12) : en voie A, `--tout` prend aussi le train au butoir (une escale au moulin, puis retour) ; `--train` :
// Plume est arrivée en train (rive-est.html#train).
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-rive-est.cjs [--arrivee pont] [--tout] [--captures dossier] [--taille 1280x720 | --pixel7] [--vite 6]
const { devices } = require('playwright')
const { args, val, lancerNavigateur } = require('./robot.cjs')
const path = require('node:path')
const fs = require('node:fs')
const { toucherLesFarces } = require('./farces-robot.cjs')
const { jouerLeTrain, cadreDuTrain, poserLeTrain } = require('./train-robot.cjs')
const { lisible } = require('./lire-de-pres.cjs')

const arrivee = val('--arrivee', 'pont')
const dossier = val('--captures', `/tmp/rive-est-${arrivee}`)
const MOT = val('--mot', 'margot')
const mobile = args.includes('--pixel7')
// `--soir` : tout de suite le soir, sans la longue-vue, le poteau ni la lisière (essayer le mot de l'hirondelle).
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })

;(async () => {
  const b = await lancerNavigateur()
  const ctx = await b.newContext(mobile ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./sonde.cjs')(p, 'rive-est')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  p.on('console', (m) => { if (m.type() === 'error') fautes.push(m.text()) })
  await require('./heros.cjs').choisir(p)
  await p.goto(require('./heros.cjs').adresse('rive-est', path.join(__dirname, '../dist-rive-est/rive-est.html')) + `#arrivee=${arrivee}&vite=${val('--vite', '6')}&muet${args.includes('--train') ? '&train' : ''}`, { timeout: 300000 })   // une machine lente met plus de 30 s à charger la page
  await p.waitForFunction(() => window.rive, null, { timeout: 120000 })
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.rive.etat())
  const attendre = (f, arg) => p.waitForFunction(f, arg, { timeout: 240000 })
  const pret = () => attendre(() => window.rive && window.rive.etat().pret)
  const verifier = (c, quoi) => { if (!c) throw new Error('RATÉ : ' + quoi); console.log('OK ', quoi) }
  const toucher = async (vers) => {
    await pret()
    await p.waitForTimeout(250)
    const e = await etat()
    if (!e.ouverts.includes(vers)) throw new Error(`« ${vers} » ne se touche pas (ouverts : ${e.ouverts})`)
    const o = await p.evaluate((x) => window.rive.ou(x), vers)
    if (!o) throw new Error(`« ${vers} » n'est pas dans l'écran`)
    if (!mobile) {
      await p.mouse.move(o.x, o.y)
      await p.waitForTimeout(80)
      if ((await p.evaluate(() => document.querySelector('#vue').style.cursor)) !== 'pointer') throw new Error(`le survol de « ${vers} » ne l'éclaire pas (en ${Math.round(o.x)},${Math.round(o.y)})`)
    }
    const avant = e.journal.length
    if (mobile) await p.touchscreen.tap(o.x, o.y)
    else await p.mouse.click(o.x, o.y)
    // Le toucher est reçu quand le journal le dit (un mauvais bras rouvre les mêmes cases très vite : « pret » repasse à vrai).
    await attendre(([v, n]) => window.rive.etat().journal.slice(n).some((l) => l === `touché : ${v}`), [vers, avant])
  }
  const lire = async (nom) => { await attendre(() => window.rive.etat().lecture); await capture(nom); await p.click('#j-ai-lu') }
  try {
    await capture('debut')
    // L'arrivée, jusqu'au panneau du butoir (lu de près), puis la halte en carrefour.
    await lire('panneau-du-butoir')
    await pret()
    let e = await etat()
    await capture('halte-carrefour')
    verifier(e.lieu === 'riviere.rive-est' && e.montre === 'riviere.rive-est', `arrivée ${arrivee} : Plume est à la halte`)
    verifier(e.sacoche.includes('lettre.gisele') && e.sacoche.includes('lettre.anatole'), 'les deux lettres de la rive est sont dans la sacoche')
    verifier(e.train === (e.voie === 'augustin'), `le petit train au butoir seulement en voie A (voie ${e.voie}, train ${e.train})`)
    for (const v of ['jouer:regarder-au-loin', 'jouer:poteau-de-l-est', 'attendre:soir', 'foret.lisiere']) verifier(e.ouverts.includes(v), `« ${v} » se touche`)
    const retour = { pont: 'riviere.rive-ouest', passerelle: 'riviere.hutte', radeau: 'riviere.berge-aux-saules' }[arrivee]
    if (retour) verifier(e.ouverts.includes(retour), `le chemin du retour (${retour}) se touche`)
    for (const v of e.ouverts) verifier(await p.evaluate((x) => !!window.rive.ou(x), v), `« ${v} » est dans l'écran`)
    // Les farces de la halte (lot F4) : chacune touchée dans l'écran, rien d'utile ne bouge, puis le jeu continue.
    console.log(await toucherLesFarces(p, 'rive', { mobile, capture, minimum: 2, lieu: 'halte' }))
    await p.waitForTimeout(3500)
    const SOIR = args.includes('--soir')
    if (args.includes('--tout') || SOIR) {
      if (!SOIR) {
      // La longue-vue.
      await toucher('jouer:regarder-au-loin')
      await attendre(() => window.rive.etat().longueVue)
      await p.waitForTimeout(1500)
      await capture('longue-vue')
      await pret()
      e = await etat()
      verifier(e.sait.includes('lanterne.fendue') && !e.longueVue, 'la longue-vue : la Grande Lanterne fendue vue, on revient')
      // Le poteau : une lettre, un mauvais bras d'abord.
      await toucher('jouer:poteau-de-l-est')
      await pret()
      await capture('poteau')
      e = await etat()
      verifier(e.lettres.length === 2, 'la sacoche montre les deux enveloppes au poteau')
      // Sans lettre en main, un bras répond : d'abord choisir une lettre.
      const ditAu = async (bout) => attendre((x) => window.rive.etat().journal.some((l) => l.includes(x)), bout)
      await toucher('bras:foret')
      await ditAu('D’abord, je choisis une lettre')
      const adresses = await p.evaluate(() => window.rive.adresses())
      for (const [i, l] of ['lettre.gisele', 'lettre.anatole'].entries()) {
        await p.click(`#sacoche [data-lettre="${l}"]`)
        await pret()
        const m = `adresse.${l.slice(7)}`
        if (i === 0) {
          const faux = ['foret', 'alpage', 'montagne', 'observatoire'].find((c) => c !== adresses[l])
          console.log(await lisible(p, 'rive', 4, 'poteau'))
          await capture('lettre-choisie')
          // « Revenir » : la lettre retourne dans la sacoche, on revoit la clairière ; puis on la reprend.
          await p.click('#revenir-de-pres')
          await pret()
          verifier((await etat()).choisie === null && (await p.evaluate(() => window.rive.pres())) === null, '« Revenir » : la lettre est remise, la clairière entière')
          await p.click(`#sacoche [data-lettre="${l}"]`)
          await lisible(p, 'rive', 4, 'poteau, deuxième fois')
          await toucher(`case:${m}:${faux}`)
          await pret()
          e = await etat()
          verifier(!e.sait.includes(`chemin.${adresses[l]}`) && e.enCours === m, 'un mauvais bras : rien n’est trouvé, on peut retoucher')
          // Encore : un indice (nom, puis lieu), jamais deux fois la même phrase de suite (src/aides.ts).
          const dits = () => p.evaluate(() => window.rive.etat().journal.filter((x) => /C’est le lieu que je cherche|enveloppe/.test(x)).length)
          const avant = await dits()
          await toucher(`case:${m}:${faux}`)
          await attendre((x) => window.rive.etat().journal.some((l) => l.includes(x)), 'C’est le lieu que je cherche')
          await capture('poteau-indice')
          await pret()
          verifier((await dits()) > avant, 'deuxième mauvais bras : l’indice de l’enveloppe')
        }
        await toucher(`case:${m}:${adresses[l]}`)
        await pret()
        e = await etat()
        verifier(e.sait.includes(`chemin.${adresses[l]}`), `le bon bras pour ${l} (${adresses[l]})`)
      }
      verifier(e.joues['chemins-trouves'] === 1, 'les deux chemins trouvés (RE5)')
      await ditAu('Ce chemin ne va pas chez')
      await ditAu('C’est par là')
      await ditAu('Et mon autre lettre')
      await ditAu('Je peux m’asseoir sur le banc')
      await capture('et-maintenant')
      await toucher('bras:alpage')
      await ditAu('C’est trop loin pour ce soir')
      // La lisière et retour.
      if (retour) {
        // Guidage : un chemin qui quitte la page se confirme par deux boutons écrits ; on reste.
        await toucher(retour)
        await attendre(() => window.rive.etat().boutons.includes('rester'))
        await capture('quitter-ou-rester')
        await p.click('#choix-ecrit button[data-choix="rester"]')
        await pret()
        e = await etat()
        verifier(e.montre === 'riviere.rive-est' && !e.fin, 'guidage : « Rester à la halte » garde Plume à la halte')
      }
      if (e.train) {
        poserLeTrain('dist-rive-est')
        await toucher('train')
        const c = await cadreDuTrain(p)
        await c.waitForFunction(() => window.train.etat().billets.length, null, { timeout: 120000 })
        await jouerLeTrain(p, c, ['moulin', 'rive-est'], { doigt: mobile, captures: dossier })
        await p.waitForSelector('#cadre-train', { state: 'detached', timeout: 60000 })
        await pret()
        e = await etat()
        verifier(e.montre === 'riviere.rive-est' && !e.fin && e.ouverts.includes('train'), 'le petit train : au moulin et retour, Plume est à la halte')
        await capture('retour-du-train')
      }
      await toucher('foret.lisiere')
      await pret()
      e = await etat()
      await capture('lisiere')
      verifier(e.montre === 'foret.lisiere' && e.lieu === 'foret.lisiere', 'à la lisière')
      console.log(await toucherLesFarces(p, 'rive', { mobile, capture, minimum: 2, lieu: 'lisiere' }))
      await p.waitForTimeout(3500)
      await toucher('riviere.rive-est')
      await pret()
      // Le banc : le soir.
      e = await etat()
      verifier(e.journal.some((l) => l.includes('Je peux m’asseoir sur le banc')) && e.boutons.includes('attendre:soir') && e.boutons.includes('foret.lisiere'), `guidage : après le poteau, Plume dit les choix ouverts, en boutons (${e.boutons})`)
      }
      await toucher('attendre:soir')
      await pret()
      e = await etat()
      await capture('soir')
      verifier(e.moment === 'soir' && e.soir > 0.9, 'le soir est tombé')
      // La station : le mot du professeur, un mauvais mot, puis tempête.
      await pret()
      e = await etat()
      verifier(e.journal.some((l) => l.includes('L’aiguille du baromètre a bougé')), 'guidage : le soir, Plume dit le baromètre')
      await toucher('jouer:le-barometre')
      await lire('mot-du-professeur')
      await pret()
      console.log(await lisible(p, 'rive', 4, 'baromètre'))
      await capture('barometre')
      await toucher('case:le-barometre:pluie')
      await pret()
      e = await etat()
      verifier(!e.annoncee && e.enCours === 'le-barometre', 'un mauvais mot : on peut retoucher')
      await toucher('case:le-barometre:tempete')
      // Le mot de l'hirondelle (22/12) : on la touche, on écrit « dehors » (une erreur d'abord, « Arrêter » puis reprise), on
      // choisit à qui (`--mot margot|ondine|rosalie`), en relisant d'abord le mot du professeur ; Margot vient de loin.
      await pret()
      await p.waitForTimeout(500)
      e = await etat()
      await capture('hirondelle-au-nid')
      verifier(!e.annoncee && !e.margot && e.ouverts.length === 1, 'Margot n’est pas là : seule l’hirondelle peut porter un mot')
      await toucher('case:le-barometre:envoyee')
      const clic = (s) => (mobile ? p.tap(s) : p.click(s))
      await p.waitForSelector('.annexe.ecrire')
      await p.waitForTimeout(400)
      const dansLEcran = async (s) => p.$$eval(s, (bs) => bs.filter((x) => x.offsetParent).every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 }))
      verifier(await dansLEcran('.annexe.ecrire button'), 'le clavier tient dans l’écran')
      await capture('mot-a-ecrire')
      await clic('.annexe-sortie')
      await p.waitForSelector('#choix-ecrit button[data-choix="ecrire"]')
      await clic('#choix-ecrit button[data-choix="ecrire"]')
      const ecrire = async (m) => { for (const c of m) await clic(`.annexe.ecrire [data-lettre="${c}"]`); await p.click('.annexe.ecrire button.vert') }
      await p.waitForSelector('.annexe.ecrire')
      await ecrire('deor')
      await p.waitForTimeout(300)
      verifier(!!(await p.$('.annexe.ecrire')) && !(await etat()).annoncee, 'une faute : le clavier reste, l’hirondelle attend')
      await capture('mot-faute')
      await p.click('.annexe.ecrire button:has-text("Tout effacer")')
      await ecrire('dehors')
      await capture('mot-ecrit')
      await p.click('.annexe.ecrire button.vert')
      await p.waitForSelector('#choix-ecrit button[data-choix="margot"]')
      await p.waitForTimeout(1200)
      e = await etat()
      verifier(e.boutons.join() === 'ondine,margot,rosalie,relire' && (await dansLEcran('#choix-ecrit button')), `à qui : trois noms, et relire (${e.boutons})`)
      await capture('a-qui')
      await clic('#choix-ecrit button[data-choix="relire"]')
      await lire('mot-du-professeur-relu')
      await p.waitForSelector(`#choix-ecrit button[data-choix="${MOT}"]`)
      await clic(`#choix-ecrit button[data-choix="${MOT}"]`)
      await attendre(() => window.rive.etat().journal.some((l) => l.startsWith('(temps) le vent souffle')))
      verifier(!(await etat()).annoncee, 'l’hirondelle est partie, rien n’est encore annoncé')
      await capture('hirondelle-partie')
      await attendre(() => window.rive.etat().journal.some((l) => l.includes('Là-bas ! La voilà !')))
      await capture('margot-au-loin')
      await attendre(() => window.rive.etat().journal.some((l) => l.startsWith('Margot : Une tempête')))
      await capture('margot')
      verifier((await etat()).journal.some((l) => l.includes(MOT === 'margot' ? 'arrivé tout droit chez moi' : 'Elle m’a passé ton mot')), `Margot dit comment le mot est arrivé (${MOT})`)
      await attendre(() => window.rive.etat().fin)
      e = await etat()
      await capture('fin')
      verifier(!e.journal.some((l) => l.startsWith('Barnabé')), 'Barnabé ne parle pas à la halte : il est à la poste (la nuit commence dans sa page)')
      verifier(e.annoncee && e.joues['le-barometre'] === 1, `la tempête annoncée, Margot prévenue (« ${e.finTexte} »)`)
    }
    verifier(!fautes.length, 'aucune erreur dans la page' + (fautes.length ? ' : ' + fautes.join(' | ') : ''))
    console.log(`Rive est (${arrivee}${args.includes('--tout') ? ', tout' : ''}) ${mobile ? 'Pixel 7' : `${w}x${h}`} : tout est bon`)
  } catch (x) {
    await capture('erreur').catch(() => {})
    try { const e = await etat(); console.error(JSON.stringify({ ...e, journal: e.journal.slice(-14) }, null, 1)) } catch {}
    console.error(fautes.join('\n'))
    console.error(String(x))
    process.exitCode = 1
  }
  await b.close()
})()
