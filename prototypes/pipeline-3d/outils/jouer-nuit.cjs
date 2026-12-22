// Robot de la nuit de tempête jouée (lot TJ) : nuit.html et les pages des lieux (qg, ponton, boulangerie-nuit,
// tempete-barrage), servies ensemble depuis un dossier (même origine : la page du moteur appelle les lieux).
// Il joue comme un enfant, à la souris (ou au doigt avec --doigt) : le premier toucher, les portraits posés sur le plan
// (toucher le portrait, puis le lieu), la porte, le choix du lieu, la tâche de la veille (le nœud d'Ondine au port, tenir
// les volets à la boulangerie, lever la lanterne à la rivière), trois fois ; puis le matin dans chaque lieu.
// Les farces de la poste (lot F5) : touchées quand l'enfant a la main (au plan, puis vers la porte), et fermées pendant
// le choix du lieu (Margot parle, on part en veille).
// --plan mieux : dix aides posés pour protéger cinq postes sur six (on ne peut pas tout sauver) ;
// --plan abime : personne n'est posé, Plume va trois fois au port toute seule : tout est abîmé.
// Au matin (lot JL0) : la 2e lettre violette à la poste (attendre la relance, la ramasser, la lire, « J'ai lu »), le
// tableau d'enquête (une mauvaise case d'abord : Barnabé pose la question, puis la bonne), le but dit.
// --matin : commencer au dernier geste de la nuit (nuit.html#matin), pour n'essayer que le matin.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-nuit.cjs [dossier des pages] --voie A|B|passe|aucune
//         --plan mieux|abime [--taille 915x412] [--doigt] [--captures /tmp/nuit]
const { chromium } = require('playwright')
const http = require('http')
const path = require('path')
const fs = require('fs')
const { toucherLesFarces } = require('./farces-robot.cjs')
;(async () => {
  const args = process.argv.slice(2)
  const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
  const AVEC = ['--voie', '--plan', '--taille', '--captures', '--veilles']
  const dossier = path.resolve(args.find((a, i) => !a.startsWith('--') && !AVEC.includes(args[i - 1])) ?? 'apercus/tempete')
  const voie = opt('--voie', 'A'), plan = opt('--plan', 'mieux')
  const taille = opt('--taille', '1280x720').split('x').map(Number)
  const doigt = args.includes('--doigt')
  const captures = opt('--captures', null)
  if (captures) fs.mkdirSync(captures, { recursive: true })
  // Un petit serveur pour le dossier (file:// donnerait une origine à chaque cadre).
  const serveur = http.createServer((q, r) => {
    const f = path.join(dossier, decodeURIComponent(q.url.split(/[?#]/)[0]))
    if (!f.startsWith(dossier) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return }
    r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' })
    fs.createReadStream(f).pipe(r)
  }).listen(0)
  const port = serveur.address().port
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
  const p = await b.newPage({ viewport: { width: taille[0], height: taille[1] }, hasTouch: doigt })
  await require('./sonde.cjs')(p, 'nuit')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GL Driver') && !m.text().includes('404')) erreurs.push(m.text()) })
  const MATIN = args.includes('--matin')
  await p.goto(`http://localhost:${port}/nuit.html#muet&vite&voie=${voie}${MATIN ? '&matin' : ''}`)
  await p.waitForFunction(() => window.nuit, null, { timeout: 60000 })
  const etat = () => p.evaluate(() => window.nuit.etat())
  const attendre = async (f, quoi, ms = 240000) => {
    const t0 = Date.now()
    for (;;) {
      const e = await etat()
      if (e.erreurs.length) throw new Error('erreur dans la page : ' + e.erreurs.join(' ; '))
      if (f(e)) return e
      if (Date.now() - t0 > ms) throw new Error(`trop long : ${quoi} — ${JSON.stringify({ ...e, journal: e.journal.slice(-8) })}`)
      await p.waitForTimeout(200)
    }
  }
  const verifier = (ok, quoi, e) => { if (!ok) throw new Error(quoi + ' : ' + JSON.stringify(e)) }
  let n = 0
  const photo = async (nom) => { if (captures) { await p.waitForTimeout(300); await p.screenshot({ path: path.join(captures, `${String(++n).padStart(2, '0')}-${nom}.png`) }) } }
  const cadre = (page) => p.frames().find((f) => f.url().includes(`/${page}`))
  const ecran = (page, nom) => cadre(page).evaluate((nom) => window.scene.ecran(nom), nom)
  const cdp = doigt ? await p.context().newCDPSession(p) : null
  const toucher = async ([x, y]) => { if (doigt) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y) }
  // Garder appuyé `s` secondes, ou jusqu'à ce que `assez()` (la page peut être lente : on tient tant qu'il faut).
  const appuyer = async ([x, y], s, assez = null) => {
    if (doigt) await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    else { await p.mouse.move(x, y); await p.mouse.down() }
    const t0 = Date.now()
    if (assez) { while (!(await assez()) && Date.now() - t0 < 30000) await p.waitForTimeout(150) } else await p.waitForTimeout(s * 1000)
    if (doigt) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    else await p.mouse.up()
  }
  const trace = async (pts) => {
    if (doigt) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1] }] })
      for (const q of pts.slice(1)) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: q[0], y: q[1] }] }); await p.waitForTimeout(12) }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } else {
      await p.mouse.move(...pts[0]); await p.mouse.down()
      for (const q of pts.slice(1)) await p.mouse.move(...q)
      await p.mouse.up()
    }
  }
  const vuePoste = (v) => cadre('qg.html').click(`.vues-pilote [data-v="${v}"]`)
  // Le robot commun des farces (farces-robot.cjs) joue dans le cadre de la poste : la page, vue depuis le cadre.
  const dansPoste = () => ({ evaluate: (f, a) => cadre('qg.html').evaluate(f, a), mouse: p.mouse, touchscreen: p.touchscreen, waitForTimeout: (ms) => p.waitForTimeout(ms) })
  const farcesPoste = () => cadre('qg.html').evaluate(() => window.essai.farces())

  let e
  // Le matin à la poste (lot JL0) : la lettre, le tableau, une mauvaise case puis la bonne, le but.
  const scene = () => cadre('enquete.html').evaluate(() => window.scene.etat())
  const attendreScene = async (f, quoi, ms = 60000) => {
    const t0 = Date.now()
    for (;;) {
      const s = await scene()
      if (f(s)) return s
      if (Date.now() - t0 > ms) throw new Error(`trop long : ${quoi} — ${JSON.stringify(s)}`)
      await p.waitForTimeout(200)
    }
  }
  const laLettreEtLeTableau = async () => {
    let s = await attendreScene((x) => x.attendu === 'lettre-par-terre', 'la lettre par terre')
    verifier(!s.tableau && s.papiers.lettre_violette_2 === 'sol', 'au début, la lettre est par terre et le tableau pas encore là', s)
    await photo('matin-lettre-par-terre')
    // L'enfant ne fait rien : la consigne revient (relance).
    e = await attendre((x) => x.journal.some((l) => l.startsWith('(relance)')), 'la relance', 30000)
    await toucher(await ecran('enquete.html', 'papier.lettre_violette_2'))
    s = await attendreScene((x) => x.lecture, 'la lettre lue de près')
    await photo('matin-lettre-de-pres')
    await cadre('enquete.html').click('#j-ai-lu')
    s = await attendreScene((x) => x.attendu === 'tableau-d-enquete' && x.immobiles, 'le tableau accroché')
    e = await etat()
    verifier(s.tableau && s.tenu === 'lettre_violette_2' && /^tablette\./.test(s.papiers.lettre_violette_2), 'le tableau est là, Plume tient la lettre', s)
    verifier(e.enquete.lettre && e.enquete.ouverte && !e.enquete.but, 'lettre ramassée, tableau ouvert, but pas encore dit', e.enquete)
    verifier(e.journal.some((l) => l.startsWith('Barnabé : Épingle la lettre')), 'Barnabé dit d’épingler la lettre', e.journal)
    await photo('matin-tableau')
    await toucher(await ecran('enquete.html', 'case.qui'))
    e = await attendre((x) => x.attente === 'geste' && x.journal.some((l) => l.startsWith('Barnabé : Hmpf. Est-ce que ça nous dit QUI')), 'la question de Barnabé', 30000)
    s = await attendreScene((x) => x.tenu === 'lettre_violette_2' && x.immobiles && /^tablette\./.test(x.papiers.lettre_violette_2), 'la lettre revenue, tenue')
    verifier(!e.enquete.epinglee, 'mauvaise case : rien n’est épinglé', e.enquete)
    await toucher(await ecran('enquete.html', 'case.comment'))
    s = await attendreScene((x) => x.immobiles && /^comment\./.test(x.papiers.lettre_violette_2), 'la lettre épinglée')
    await photo('matin-lettre-epinglee')
    e = await attendre((x) => x.enquete.but, 'le but de la journée', 30000)
    verifier(e.enquete.epinglee && /^comment\./.test(s.papiers.lettre_violette_2), 'la lettre épinglée dans « Comment ? »', s)
    verifier(e.journal.some((l) => l.startsWith('Barnabé : Et ces deux lettres-là attendent là-haut')), 'Barnabé dit le but (MO3)', e.journal)
  }

  if (MATIN) {
    await p.click('#aller', { force: true })
  } else {
  // 1. Le premier toucher : le retour à la poste, le quartier général
  await photo('depart')
  await p.click('#aller', { force: true })
  e = await attendre((x) => x.attente === 'poste', 'le quartier général')
  verifier(e.page === 'qg.html' && e.lieu === 'village.poste' && e.veilles === 0, 'la nuit devrait commencer à la poste', e)
  await photo('poste-plan')

  // 1 bis. Les farces de la poste : l'enfant a la main ; au plan (le volet dehors), puis vers la porte (bougie, chapeau,
  // parapluie, seau). Rien d'utile ne bouge (la porte, le plan, les portraits) ; aucun portrait n'est pris.
  verifier((await farcesPoste()).ouvertes === true, 'les farces de la poste devraient être ouvertes (l\'enfant a la main)', await farcesPoste())
  const bilanFarces = []
  bilanFarces.push(await toucherLesFarces(dansPoste(), 'essai', { mobile: doigt, capture: photo, minimum: 1, lieu: 'poste-plan', attente: 300 }))
  await vuePoste('porte')
  await p.waitForTimeout(900)
  bilanFarces.push(await toucherLesFarces(dansPoste(), 'essai', { mobile: doigt, capture: photo, minimum: 3, lieu: 'poste-porte', attente: 300 }))
  e = await etat()
  verifier(e.attente === 'poste' && Object.values(e.lieux).every((x) => x === null), 'une farce ne pose aucun portrait ni ne fait partir', e)
  verifier((await farcesPoste()).jouees.length === 5, 'les cinq farces de la poste', await farcesPoste())
  console.log(bilanFarces.join('\n'))

  // 2. Les portraits sur le plan (toucher le portrait, puis le lieu), dans un ordre où chacun vient
  const PLAN = [['lola', 'remise'], ['brindille', 'riviere'], ['ondine', 'port'], ['hector', 'remise'], ['rosalie', 'boulangerie'], ['augustin', 'boulangerie'],
    ['firmin', 'riviere'], ['noisette', 'alpage'], ['perle', 'alpage'], ['capitaine', 'observatoire']]
  if (plan === 'mieux') {
    for (const [pion, lieu] of PLAN) {
      e = await etat()
      verifier(e.presents.includes(pion), `${pion} devrait être sur le plan`, e)
      await vuePoste('plan')
      await p.waitForTimeout(400)
      await toucher(await ecran('qg.html', `pion.${pion}`))
      await p.waitForTimeout(250)
      await toucher(await ecran('qg.html', `lieu.${lieu}`))
      e = await attendre((x) => x.lieux[pion] === lieu, `${pion} posé sur ${lieu}`, 15000)
    }
    verifier(e.lieux.moka === 'alpage', 'Moka part avec Noisette', e)
    await p.waitForTimeout(900)
    await photo('portraits-poses')
  }
  // Un portrait refusé : le loir n'a pas de portrait ; Firmin, en voie A, n'est là qu'avec les castors (vérifié plus haut).

  // 3. Trois veilles : la porte, Margot, le choix, la tâche de Plume
  const veilles = opt('--veilles', plan === 'mieux' ? 'port,boulangerie,riviere' : 'port,port,port').split(',')
  const PAGE = { port: 'ponton.html', boulangerie: 'boulangerie-nuit.html', riviere: 'tempete-barrage.html' }
  for (const [i, v] of veilles.entries()) {
    await vuePoste('porte')
    await p.waitForTimeout(600)
    await toucher(await ecran('qg.html', 'porte'))
    e = await attendre((x) => x.attente === 'choix', 'le choix du lieu', 60000)
    verifier(e.choix.join() === 'port,boulangerie,riviere', 'trois lieux proches au choix', e)
    if (i === 0) await photo('margot-choix')
    verifier((await farcesPoste()).ouvertes === false, 'pas de farce pendant le choix et la veille', await farcesPoste())
    await p.click(`#choix button[data-id="${v}"]`)
    e = await attendre((x) => x.attente === 'geste' && x.page === PAGE[v], `la veille ${v}`)
    await p.waitForTimeout(800)
    if (i < 3 && (plan === 'mieux' || i === 0)) await photo(`veille-${v}`)
    if (v === 'port') {
      // Le nœud d'Ondine : deux tours autour de la bitte, croiser, tirer (comme outils/jouer-port.cjs)
      const ec = await cadre('ponton.html').evaluate(() => window.essai.ecranNoeud())
      const L = Math.hypot(...ec.versBout), ux = ec.versBout[0] / L, uy = ec.versBout[1] / L, r = 1.6 * L
      const cercle = (part, sens) => Array.from({ length: Math.round(24 * part) + 1 }, (_, k) => { const a = sens * (k / 24) * 2 * Math.PI; return [ec.x + (ux * Math.cos(a) - uy * Math.sin(a)) * r, ec.y + (uy * Math.cos(a) + ux * Math.sin(a)) * r] })
      const etape = () => cadre('ponton.html').evaluate(() => window.scene.etat().etape)
      let sens = 1
      await trace(cercle(1.1, sens)); await p.waitForTimeout(300)
      if ((await etape()) === 0) { sens = -1; await trace(cercle(1.1, sens)); await p.waitForTimeout(300) }
      await trace(cercle(1.1, sens)); await p.waitForTimeout(300)
      await trace(Array.from({ length: 12 }, (_, k) => [ec.x + ux * L * (0.4 + 2.6 * k / 11), ec.y + uy * L * (0.4 + 2.6 * k / 11)])); await p.waitForTimeout(300)
      await trace(Array.from({ length: 12 }, (_, k) => [ec.x - ux * L * (0.4 + 3.6 * k / 11), ec.y - uy * L * (0.4 + 3.6 * k / 11)])); await p.waitForTimeout(300)
      verifier((await etape()) === 4, 'le nœud devrait être fait en quatre étapes', await cadre('ponton.html').evaluate(() => window.scene.etat()))
    } else if (v === 'boulangerie') {
      // Lâcher trop tôt : l'avance redescend ; puis tenir jusqu'au bout
      const ou = await ecran(PAGE[v])
      const avance = () => cadre(PAGE[v]).evaluate(() => window.maintenir.p)
      // (la page peut n'avoir que quelques images par seconde ici : on suit l'avance plutôt que l'horloge)
      await appuyer(ou, 0, async () => (await avance()) > 0.2)
      const a = await avance()
      const t0 = Date.now()
      while ((await avance()) >= a && Date.now() - t0 < 15000) await p.waitForTimeout(200)
      verifier((await avance()) < a, 'tenir puis lâcher : l\'avance monte puis redescend', [a, await avance()])
      await appuyer(ou, 0, async () => (await avance()) >= 1)
    } else {
      const ou = await ecran(PAGE[v])
      await appuyer(ou, 0, async () => (await cadre(PAGE[v]).evaluate(() => window.maintenir.p)) >= 1)
    }
    if (plan === 'mieux') await photo(`fait-${v}`)
    e = await attendre((x) => x.attente !== 'geste', `après la veille ${v}`, 30000)
    if (i < 2) {
      e = await attendre((x) => x.attente === 'poste', 'le retour à la poste')
      verifier(e.veilles === i + 1, 'une veille de plus', e)
    }
  }

  }
  // 4. La fin de la nuit, le matin : les nouvelles à la poste, la 2e lettre violette, puis chaque lieu
  e = await attendre((x) => x.passee, 'le matin', 120000)
  const vus = new Set()
  let lettre = false
  for (;;) {
    e = await etat()
    if (!lettre && e.attente === 'geste' && e.page === 'enquete.html') { lettre = true; await laLettreEtLeTableau(); continue }
    if (!vus.has(e.page) && !e.carte) { vus.add(e.page); await p.waitForTimeout(700); await photo(`matin-${e.page.replace('.html', '')}`) }
    if (e.attente === 'fin') break
    if (e.erreurs.length) throw new Error(e.erreurs.join(' ; '))
    await p.waitForTimeout(250)
  }
  await photo('fin')
  verifier(lettre && e.enquete.but, 'le matin passe par la lettre et le tableau', e.enquete)
  // (la poste du retour est vue « nuit » : le matin se lève pendant que Plume y est)
  const ie = e.vues.indexOf('matin:enquete.html')
  verifier(ie > 0 && e.vues[ie - 1].endsWith(':qg.html'), 'au matin, la poste (les nouvelles) puis le tableau', e.vues)
  if (MATIN) {
    if (erreurs.length) throw new Error(erreurs.join(' ; '))
    console.log(`Matin à la poste, voie ${voie} : OK (${doigt ? 'au doigt' : 'à la souris'}, ${taille.join('x')}) — ${e.vues.join(', ')}`)
    await b.close(); serveur.close(); return
  }
  const bilans = Object.values(e.bilans)
  if (plan === 'mieux') verifier(bilans.filter((x) => x === 'protege').length === 5 && e.bilans.observatoire === 'abime', 'cinq postes protégés sur six', e.bilans)
  else verifier(bilans.every((x) => x === 'abime'), 'tout est abîmé', e.bilans)
  const SUITES = plan === 'mieux' ? ['bateau.au-ponton', 'piste.lentille-du-capitaine', 'gateau.habituel', 'riviere.a-tenu', 'chevres.a-l-abri', 'eclats.guirlande']
    : ['piste.bateau-a-la-crique', 'lentille.trouvee', 'recette.a-inventer', 'riviere.a-deborde', 'piste.chevrette', 'eclats.guirlande']
  verifier(SUITES.every((s) => e.sait.includes(s)), 'une suite apprise par poste', e.sait)
  if (plan === 'mieux') verifier(e.portesDites >= 1, `guidage : Barnabé dit d'aller à la porte quand tout le monde est posé (${e.portesDites} fois)`, e.journal)
  const dits = e.journal.filter((l) => /parce qu/.test(l))
  verifier(dits.length >= 5, 'les répliques « parce que » du matin', e.journal)
  if (voie === 'A' && plan === 'abime') verifier(e.journal.some((l) => l.startsWith('Brindille : Augustin')), 'voie A, hutte inondée : le germe de la hutte perchée', e.journal)
  verifier(['ponton.html', 'boulangerie-nuit.html', 'tempete-barrage.html'].every((x) => e.vues.includes('matin:' + x)), 'le matin passe par chaque lieu', e.vues)
  if (erreurs.length) throw new Error(erreurs.join(' ; '))
  console.log(`Nuit de tempête, voie ${voie}, plan ${plan} : OK (${doigt ? 'au doigt' : 'à la souris'}, ${taille.join('x')}) — ${Object.entries(e.bilans).map(([k, v]) => `${k} ${v}`).join(', ')}`)
  await b.close()
  serveur.close()
})().catch((e) => { console.error(e); process.exit(1) })
