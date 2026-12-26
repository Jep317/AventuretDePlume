// Robot de la nuit de tempête jouée (lot TJ) : nuit.html et les pages des lieux (qg, ponton, boulangerie-nuit,
// tempete-barrage), servies ensemble depuis un dossier (même origine : la page du moteur appelle les lieux).
// Il joue comme un enfant, à la souris (ou au doigt avec --doigt) : le premier toucher, les portraits posés sur le grand
// plan (toucher le portrait, lire son mot, puis toucher le lieu), « Partir » ou la porte, la nouvelle de Margot à lire, le
// choix du lieu, la tâche de la veille (le nœud d'Ondine au port, le volet et le crochet à la boulangerie, toucher la lanterne à
// la rivière), trois fois ; après la première veille, qui Margot prévient là-haut ; puis le matin : la gazette sur la
// place (une mauvaise image d'abord, on relit, puis la bonne), et chaque lieu.
// Nuit simplifiée (lot CR3, 22/12) : cinq aides, trois lieux. Le robot mesure aussi ce qui se lit : au téléphone couché
// (915 x 412), un mot à lire fait au moins 28 points, un portrait à toucher au moins 48.
// Les farces de la poste (lot F5) : touchées quand l'enfant a la main et regarde la poste (👀), et fermées pendant
// le choix du lieu (Margot parle, on part en veille).
// --plan mieux : les cinq aides posés d'après leur mot, Plume va partout : les trois lieux et la remise sont protégés,
// Margot prévient Gisèle (l'alpage) : cinq postes sur six (on ne peut pas tout sauver) ;
// --plan abime : personne n'est posé, Plume va toute seule aux trois lieux que Margot dit : tout est abîmé, sauf l'alpage prévenu.
// Au matin (lot JL0) : la 2e lettre violette à la poste (attendre la relance, la ramasser, la lire, « J'ai lu »), le
// tableau d'enquête (une mauvaise case d'abord : Barnabé pose la question, puis la bonne), le but dit.
// --matin : commencer au dernier geste de la nuit (nuit.html#matin), pour n'essayer que le matin.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-nuit.cjs [dossier des pages] --voie A|B|passe|aucune
//         --plan mieux|abime|rattrape [--taille 915x412] [--doigt] [--captures /tmp/nuit]
const { passerLaFin } = require('./fin-journee-robot.cjs')
const { args, val, lancerNavigateur } = require('./robot.cjs')
const http = require('http')
const path = require('path')
const fs = require('fs')
const { toucherLesFarces } = require('./farces-robot.cjs')
;(async () => {
  const AVEC = ['--voie', '--plan', '--taille', '--captures', '--veilles', '--conduit']
  const dossier = path.resolve(args.find((a, i) => !a.startsWith('--') && !AVEC.includes(args[i - 1])) ?? 'apercus/tempete')
  const voie = val('--voie', 'A'), plan = val('--plan', 'mieux')
  const taille = val('--taille', '1280x720').split('x').map(Number)
  const doigt = args.includes('--doigt')
  const captures = val('--captures', null)
  if (captures) fs.mkdirSync(captures, { recursive: true })
  // Un petit serveur pour le dossier (file:// donnerait une origine à chaque cadre).
  const serveur = require('./serveur.cjs').servir(dossier).serveur   // comme un hébergeur : bons types, textes compressés
  const port = serveur.address().port
  const b = await lancerNavigateur({ son: true })
  const p = await b.newPage({ viewport: { width: taille[0], height: taille[1] }, hasTouch: doigt })
  await require('./sonde.cjs')(p, 'nuit')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  require('./serveur.cjs').surveiller(p, erreurs)
  p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GL Driver') && !m.text().includes('404')) erreurs.push(m.text()) })
  const MATIN = args.includes('--matin')
  // `--mot` : l'hirondelle a porté le mot tout droit à Margot (rive est) ; elle a prévenu les deux, là-haut.
  const MOT = args.includes('--mot')
  // `--conduit ondine|perle` : Plume est passée par le bateau ; au matin, au ponton, les loutres en reparlent.
  const CONDUIT = val('--conduit', null)
  await require('./heros.cjs').choisir(p)
  await p.goto(`http://localhost:${port}/nuit.html#muet&vite&voie=${voie}${MATIN ? '&matin' : ''}${MOT ? '&mot=margot' : ''}${CONDUIT ? `&conduit=${CONDUIT}` : ''}`)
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
  const vuePoste = (v) => cadre('qg.html').evaluate((v) => window.essai.cadrer(v), v)
  // Ce qui se lit et se touche, mesuré à l'écran (points) : la hauteur des lettres (la taille de la police, à l'échelle).
  const mesure = (sel, f = p) => f.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); const k = r.width / (e.offsetWidth || r.width); return { police: parseFloat(getComputedStyle(e).fontSize) * k, l: r.width, h: r.height, texte: e.textContent, dedans: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 } }, sel)
  const TEL = taille[0] === 915 && taille[1] === 412
  const lisible = (m, quoi) => verifier(m && m.dedans && (!TEL || m.police >= 27.9), `à lire, au moins 28 points et dans l'écran : ${quoi}`, m)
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
    // Plume et Barnabé raisonnent, et écrivent les trois titres à la main, l'un après l'autre.
    for (const [qui, titre] of [['Plume', 'Qui'], ['Barnabé', 'Comment'], ['Plume', 'Pourquoi']]) {
      await attendre((x) => x.journal.some((l) => l.includes(`${qui} écrit un titre : « ${titre} ?`)), `${qui} écrit « ${titre} ? »`)
      await p.waitForTimeout(1500)
      await photo(`matin-ecrit-${titre.toLowerCase()}`)
    }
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
  // 1. Le premier toucher : le retour à la poste, Bérénice vient s'abriter, le grand plan s'ouvre
  await photo('depart')
  await p.click('#aller', { force: true })
  e = await attendre((x) => x.attente === 'poste', 'le quartier général')
  verifier(e.page === 'qg.html' && e.lieu === 'village.poste' && e.veilles === 0 && e.plan, 'la nuit devrait commencer à la poste, le grand plan ouvert', e)
  verifier(e.journal.some((l) => /^Mamie Bérénice : .*m’abriter ici/.test(l)), 'Bérénice vient s’abriter à la poste', e.journal)
  // Le but est dit avant le plan (Jérémie, 22/12) : la tempête, l'équipe, un lieu chacun ; puis seulement la consigne de Plume.
  const but = e.journal.findIndex((l) => /^Barnabé : Alors on forme une équipe/.test(l))
  verifier(e.journal.some((l) => /^Barnabé : La tempête va faire des dégâts/.test(l)) && but >= 0 && but < e.journal.findIndex((l) => /^Plume : Qui va où/.test(l)), 'Barnabé dit le but avant le plan : des dégâts, une équipe, un lieu chacun', e.journal)
  // Le choix compte, et c'est dit avant le plan (Jérémie, 22/12 : « on a l'impression qu'il faut juste remplir les trous »).
  const compte = e.journal.findIndex((l) => /^Barnabé : Choisis bien, Plume\. .*Sinon, le lieu sera abîmé/.test(l))
  verifier(compte > but && compte < e.journal.findIndex((l) => /^Plume : Qui va où/.test(l)), 'Barnabé dit que le placement compte, avant le plan', e.journal)
  verifier(!e.journal.some((l) => /à écrire/.test(l)), 'plus rien « à écrire » dans la nuit', e.journal.filter((l) => /à écrire/.test(l)))
  await photo('poste-plan')
  verifier(await p.evaluate(() => document.querySelector('#pn-partir').matches('.seul:not(.pret)')), 'personne n’est placé : « Partir » reste petit et gris', e)
  // Le plan : trois lieux, chacun avec son appel à lire ; cinq portraits en bande, assez gros pour un doigt.
  verifier((await p.locator('#plan-nuit .pn-lieu').count()) === 3 && (await p.locator('#plan-nuit .pn-aide').count()) === 5, 'trois lieux et cinq portraits', e)
  for (const l of ['port', 'boulangerie', 'riviere']) lisible(await mesure(`#plan-nuit [data-lieu="${l}"] .pn-appel`), `l'appel (${l})`)
  for (const a of ['capitaine', 'hector', 'berenice', 'augustin', 'firmin']) { const m = await mesure(`#plan-nuit .pn-aide[data-aide="${a}"] img`); verifier(m && m.dedans && m.l >= (TEL ? 48 : 40) && m.h >= (TEL ? 48 : 40), `le portrait de ${a} : au moins 48 points`, m) }

  // 1 bis. Les farces de la poste : l'enfant regarde la poste (👀) ; vue large, puis vers la porte (bougie, chapeau,
  // parapluie, seau). Rien d'utile ne bouge (la porte, le plan) ; aucun portrait n'est posé. Puis il rouvre le plan.
  await p.click('#pn-voir')
  e = await attendre((x) => !x.plan, 'le plan rangé', 5000)
  const s0 = await cadre('qg.html').evaluate(() => window.scene.etat())
  verifier(s0.berenice === true, 'Bérénice est à la poste, au chaud', s0)
  await p.waitForTimeout(600)
  await photo('poste')
  verifier((await farcesPoste()).ouvertes === true, 'les farces de la poste devraient être ouvertes (l\'enfant a la main)', await farcesPoste())
  const bilanFarces = []
  await vuePoste('plan')
  await p.waitForTimeout(600)
  bilanFarces.push(await toucherLesFarces(dansPoste(), 'essai', { mobile: doigt, capture: photo, minimum: 1, lieu: 'poste-plan', attente: 300 }))
  await cadre('qg.html').click('.vues-pilote [data-v="porte"]')
  await p.waitForTimeout(900)
  bilanFarces.push(await toucherLesFarces(dansPoste(), 'essai', { mobile: doigt, capture: photo, minimum: 3, lieu: 'poste-porte', attente: 300 }))
  e = await etat()
  verifier(e.attente === 'poste' && Object.values(e.lieux).every((x) => x === null), 'une farce ne pose aucun portrait ni ne fait partir', e)
  verifier((await farcesPoste()).jouees.length === 5, 'les cinq farces de la poste', await farcesPoste())
  console.log(bilanFarces.join('\n'))
  // Le plan du mur, touché, rouvre le grand plan (comme le bouton 🗺️).
  await vuePoste('plan')
  await p.waitForTimeout(600)
  await toucher(await ecran('qg.html', 'plan'))
  e = await attendre((x) => x.plan, 'le grand plan rouvert en touchant le plan du mur', 8000)

  // 2. Les portraits sur le plan : toucher le portrait (son mot s'écrit en grand), puis le lieu que le mot désigne
  const PLAN = [['capitaine', 'port'], ['hector', 'boulangerie'], ['berenice', 'boulangerie'], ['augustin', 'riviere'], ['firmin', 'riviere']]
  const tap = async (sel) => { const r = await p.locator(sel).first().boundingBox(); await toucher([r.x + r.width / 2, r.y + r.height / 2]) }
  // --plan rattrape : le Capitaine et Hector échangés au départ, puis remis à leur place quand Barnabé le propose.
  if (plan === 'rattrape') { PLAN[0][1] = 'boulangerie'; PLAN[1][1] = 'port' }
  if (plan !== 'abime') {
    for (const [aide, lieu] of PLAN) {
      await tap(`#plan-nuit .pn-aide[data-aide="${aide}"]`)
      e = await attendre((x) => x.tenu === aide, `${aide} tenu`, 5000)
      lisible(await mesure('#plan-nuit .pn-mot'), `le mot de ${aide}`)
      if (aide === 'hector') await photo('portrait-tenu')
      await tap(`#plan-nuit [data-lieu="${lieu}"] .pn-appel`)
      e = await attendre((x) => x.lieux[aide] === lieu, `${aide} posé sur ${lieu}`, 15000)
    }
    // Un portrait posé se reprend : Firmin revient dans la bande, puis repart à la rivière.
    await tap('#plan-nuit .pn-pose[data-aide="firmin"]')
    await tap('#plan-nuit .pn-aides')
    e = await attendre((x) => x.lieux.firmin === null, 'Firmin raccroché', 8000)
    await tap('#plan-nuit .pn-aide[data-aide="firmin"]')
    await tap('#plan-nuit [data-lieu="riviere"] .pn-tete')
    e = await attendre((x) => x.lieux.firmin === 'riviere', 'Firmin reposé à la rivière', 8000)
    verifier(!(await cadre('qg.html').evaluate(() => window.scene.etat())).berenice, 'Bérénice posée sur le plan : elle n’est plus à la poste', e)
    // Le départ est guidé (Jérémie, 22/12) : Barnabé dit que Margot dira où aller, et le bouton « Partir » bat.
    e = await attendre((x) => x.journal.some((l) => /^Barnabé : L’équipe est prête/.test(l)), 'Barnabé dit de partir et pourquoi', 20000)
    verifier(e.journal.some((l) => /Margot te dira où on a besoin de toi/.test(l)) && await p.evaluate(() => document.querySelector('#pn-partir').classList.contains('pret')), 'le départ est guidé : où l’on va, et le bouton « Partir » se montre', e.journal.slice(-4))
    await p.waitForTimeout(900)
    await photo('portraits-poses')
  }

  // 3. Trois veilles : « Partir » (ou la porte), la nouvelle de Margot à lire, le choix, la tâche de Plume
  // Le message dit ce qui se passe, jamais le nom écrit sur le bouton (Jérémie, 26/12) : le robot en déduit le lieu, comme l'enfant.
  const LU = [[/hutte/, 'riviere'], [/bateau/, 'port'], [/Rosalie/, 'boulangerie']]
  const allees = []
  const PAGE = { port: 'ponton.html', boulangerie: 'boulangerie-nuit.html', riviere: 'tempete-barrage.html' }
  const MODELE = { berenice: 'berenice' }
  for (const i of [0, 1, 2]) {
    // Entre deux veilles, le plan ne se rouvre pas : Margot revient d'elle-même avec son message (Jérémie, 23/12).
    if (i === 0) await tap('#pn-partir')
    e = await attendre((x) => x.attente === 'choix' && x.choix.includes('riviere'), 'le choix du lieu', 60000)
    verifier(!e.plan, 'le plan est rangé', e)
    verifier(e.choix.join() === 'port,boulangerie,riviere', 'trois lieux proches au choix', e)
    // La nouvelle de Margot : un écrit à lire (jamais dit par la voix), encore à l'écran quand on choisit.
    verifier(e.ecrit && e.ecrit.texte.length > 8 && !e.journal.some((l) => l === `Margot : ${e.ecrit.texte}`), 'la nouvelle de Margot est à lire, pas dite', e.ecrit)
    lisible(await mesure('#ecrit-nuit .en-papier'), 'la nouvelle de Margot')
    if (i === 0) await photo('margot-nouvelle')
    verifier((await farcesPoste()).ouvertes === false, 'pas de farce pendant le choix et la veille', await farcesPoste())
    // Margot est déjà repartie : le message est pour Plume.
    verifier((await cadre('qg.html').evaluate(() => window.scene.etat())).margot === false, 'Margot repart avant qu’on lise', e.journal.slice(-6))
    verifier(e.journal.some((l) => /^Plume : C’est à moi d’y aller/.test(l)), 'Plume dit que c’est elle qui part', e.journal.slice(-6))
    const v = LU.find(([m]) => m.test(e.ecrit.texte))?.[1]
    verifier(!e.choix.some((l) => new RegExp({ port: 'port', boulangerie: 'boulangerie', riviere: 'rivière' }[l]).test(e.ecrit.texte)), 'le message ne contient aucun nom de bouton', e.ecrit)
    verifier(v && !allees.includes(v), 'le message parle d’un lieu où Plume n’est pas encore allée', { ecrit: e.ecrit, allees })
    allees.push(v)
    if (i === 0) {
      // Un autre lieu d'abord : on ne part pas, le message reste, Plume le relit ; aucune veille n'est perdue.
      const message = e.ecrit.texte
      await tap(`#ecrit-nuit button[data-id="${LU.map(([, l]) => l).find((l) => l !== v)}"]`)
      e = await attendre((x) => x.journal.some((l) => /^Plume : Je relis le message/.test(l)), 'Plume relit le message', 10000)
      verifier(e.attente === 'choix' && e.ecrit?.texte === message && e.page === 'qg.html' && e.veilles === 0, 'un autre lieu : le message reste à lire', e)
      lisible(await mesure('#ecrit-nuit .en-papier'), 'le message relu')
      await photo('message-relu')
      // Encore un autre lieu : cette fois un indice (src/aides.ts).
      await tap(`#ecrit-nuit button[data-id="${LU.map(([, l]) => l).findLast((l) => l !== v)}"]`)
      e = await attendre((x) => x.journal.some((l) => /À quel endroit est-ce qu’on voit ça/.test(l)), 'l’indice du message', 15000)
      verifier(e.attente === 'choix' && e.ecrit?.texte === message && e.veilles === 0, 'l’indice : le message reste à lire', e)
    }
    await tap(`#ecrit-nuit button[data-id="${v}"]`)
    e = await attendre((x) => x.attente === 'geste' && x.page === PAGE[v], `la veille ${v}`)
    await p.waitForTimeout(800)
    // L'équipe posée là est à l'image (lot CR3) : les mêmes que sur le plan.
    if (plan === 'rattrape' && i === 1) { PLAN[0][1] = 'port'; PLAN[1][1] = 'boulangerie' }
    const la = (plan !== 'abime' ? PLAN.filter(([, l]) => l === v).map(([a]) => MODELE[a] ?? a) : []).sort()
    const vus = (await cadre(PAGE[v]).evaluate(() => window.scene.etat().equipe)).sort()
    verifier(vus.join() === la.join(), `l'équipe à l'image (${v})`, { vus, la })
    if (i < 3 && (plan === 'mieux' || i === 0)) await photo(`veille-${v}`)
    if (v === 'port') {
      // Le dessin d'Ondine se lit en grand pendant le nœud (texte relu).
      const leg = await cadre('ponton.html').evaluate(() => { const b = [...document.body.children].find((x) => x.tagName === 'DIV' && /deux tours/.test(x.textContent)); if (!b) return null; const r = b.getBoundingClientRect(); return { police: parseFloat(getComputedStyle(b).fontSize), texte: b.textContent, dedans: r.left >= 0 && r.right <= innerWidth && r.top >= 0 } })
      verifier(leg && leg.texte === 'Fais deux tours autour du poteau. Passe la corde dessous. Tire fort !' && leg.dedans && (!TEL || leg.police >= 27.9), 'le nœud d’Ondine, à lire en grand', leg)
      // Le nœud d'Ondine (comme outils/jouer-port.cjs) : la corde, un toucher sur la bitte par tour, la corde pour tirer
      const dansLePort = () => cadre('ponton.html').evaluate(() => window.scene.etat())
      const toucher = async (quoi) => { const q = (await cadre('ponton.html').evaluate(() => window.essai.ecranNoeud()))[quoi]; await trace([q, q]) }
      const quandLePort = async (f, quoi) => { for (let k = 0; k < 800; k++) { if (f(await dansLePort())) return; await p.waitForTimeout(200) } throw new Error(quoi + ' : ' + JSON.stringify(await dansLePort())) }
      const nouer = async (tours, nom) => {
        await toucher('corde'); await quandLePort((x) => x.cordeTenue, 'Plume devrait tenir la corde')
        if (nom) await photo('corde-tenue-' + nom)
        for (let k = 1; k <= tours; k++) {
          await toucher('bitte')
          // Au pas fin (collisions), un toucher peut se perdre : s'il n'a rien lancé, on retouche.
          for (let r = 0; process.env.COLLISIONS && r < 6; r++) { await p.waitForTimeout(6000); if ((await dansLePort()).tours > k - 1 + 0.001) break; await toucher('bitte') }
          await quandLePort((x) => x.tours > k - 0.01, `le tour ${k}`)
        }
        if (nom) await photo('tours-' + nom)
        await toucher('corde')
      }
      const compte = async (re) => (await etat()).journal.filter((l) => re.test(l)).length
      if (plan === 'mieux') {
        verifier(await compte(/^Plume : Ondine a écrit comment faire le nœud/) === 1, 'la mascotte dit de lire le mot', (await etat()).journal)
        // Un tour, puis trois : le nœud glisse, une réplique renvoie au mot sans dire combien, tout repart du début.
        for (const [tours, re, nom] of [[1, /^Plume : Oups, le nœud a glissé/, 'un'], [3, /^Plume : Oh là là, quel sac de nœuds/, 'trois']]) {
          await nouer(tours, nom)
          await attendre((x) => x.journal.some((l) => re.test(l)), `la réplique (${tours} tour)`, 30000)
          await photo('rate-' + nom)
          const x = await dansLePort()
          verifier(x.tours === 0 && !x.cordeTenue && (await etat()).attente === 'geste', 'tout repart du début', x)
        }
        verifier(await compte(/^Plume : Je tiens la corde/) === 1, 'le geste s’explique une seule fois', (await etat()).journal)
      }
      await nouer(2, plan === 'mieux' ? 'deux' : null)
      await quandLePort((x) => x.etape === 4, 'deux tours : le nœud tient')
    } else if (v === 'boulangerie') {
      // De simples touchers : le volet qui claque, à l'étage ; Hector l'attrape, puis le crochet (Plume y met la corde).
      // Sans Hector : c'est trop haut, elle le dit et rentre.
      const la = () => cadre(PAGE[v]).evaluate(() => window.scene.etat())
      verifier((await la()).attendu === 'volets', 'le volet est à toucher', await la())
      await toucher(await ecran(PAGE[v], 'corde-du-volet'))
      await p.waitForTimeout(400)
      verifier((await la()).attendu === 'volets' && (await la()).cou === 0, 'le crochet touché trop tôt ne fait rien', await la())
      await toucher(await ecran(PAGE[v], 'volets'))
      if (vus.includes('hector')) {
        for (let k = 0; k < 800 && (await la()).attendu !== 'corde-du-volet'; k++) await p.waitForTimeout(200)
        verifier((await la()).tenue >= 1 && (await la()).attendu === 'corde-du-volet', 'Hector tient le volet, le crochet est à toucher', await la())
        await photo('hector-tient-le-volet')
        await toucher(await ecran(PAGE[v], 'corde-du-volet'))
        for (let k = 0; k < 800 && !((await la()).fixe && (await la()).volets.e0d === 'ferme'); k++) await p.waitForTimeout(100)
        verifier((await la()).fixe && (await la()).volets.e0d === 'ferme', 'la corde est accrochée, le volet fermé', await la())
      } else e = await attendre((x) => x.journal.some((l) => /C’est trop haut pour moi/.test(l)), 'Plume dit que c’est trop haut', 30000)
    } else {
      // La lanterne (Jérémie, 23/12) : pourquoi et quoi toucher sont dits ; toucher ailleurs ne fait rien ; un seul toucher
      // court lève le bras et la branche vient.
      const riviere = () => cadre(PAGE[v]).evaluate(() => window.scene.etat())
      e = await attendre((x) => x.journal.some((l) => /^Plume : Touche ma lanterne/.test(l)), 'Plume dit de toucher la lanterne', 30000)
      verifier(e.journal.some((l) => /^Plume : Il fait trop noir/.test(l)), 'Plume dit d’abord pourquoi', e.journal)
      const aide = await mesure('#aide-geste', cadre(PAGE[v]))
      verifier(aide && aide.dedans && aide.texte === 'Touche la lanterne !', 'l’aide écrite du geste', aide)
      await toucher([taille[0] * 0.75, taille[1] * 0.6]); await p.waitForTimeout(400)
      let r = await riviere()
      verifier(r.appel && r.leve === 0, 'toucher l’eau ne lève pas la lanterne', r)
      await toucher(await ecran(PAGE[v]))
      const t0 = Date.now()
      while ((r = await riviere()).tiree < 0.3 && Date.now() - t0 < 60000) await p.waitForTimeout(150)
      verifier(!r.appel && r.leve === 1 && r.tiree >= 0.3, 'un seul toucher : le bras est levé et la branche vient', r)
    }
    if (plan === 'mieux') await photo(`fait-${v}`)
    e = await attendre((x) => x.attente !== 'geste', `après la veille ${v}`, 30000)
    if (i === 0 && !MOT) {
      // Après la première veille : Margot n'a que deux ailes. Deux boutons écrits ; on prévient Gisèle.
      e = await attendre((x) => x.attente === 'choix' && x.choix.join() === 'alpage,observatoire', 'qui Margot prévient là-haut')
      verifier(e.journal.some((l) => /^Margot : Là-haut aussi, ça souffle/.test(l)), 'Margot demande qui prévenir', e.journal)
      for (const b of ['alpage', 'observatoire']) { const m = await mesure(`#choix button[data-id="${b}"]`); verifier(m && m.dedans && (!TEL || m.police >= 27.9), `le bouton de là-haut (${b}) : écrit, dans l'écran`, m) }
      await photo('la-haut')
      await tap('#choix button[data-id="alpage"]')
    }
    if (i < 2) {
      e = await attendre((x) => x.veilles === i + 1 && x.attente === 'choix' && x.choix.join() !== 'alpage,observatoire', 'la suite de la nuit', 60000)
      verifier(e.prevenu === (MOT ? 'les-deux' : 'alpage'), 'là-haut prévenu', e)
      // Changer l'équipe : proposé seulement si Plume est allée au lieu et que cela n'a pas suffi.
      const manque = plan === 'abime' || (plan === 'rattrape' && i === 0)
      verifier((e.choix.join() === 'changer,garder') === manque, `changer l'équipe ${manque ? 'devrait' : 'ne devrait pas'} être proposé`, e)
      if (manque) {
        for (const b of ['changer', 'garder']) { const m = await mesure(`#choix button[data-id="${b}"]`); verifier(m && m.dedans && (!TEL || m.police >= 27.9), `le bouton (${b}) : écrit, dans l'écran`, m) }
        if (i === 0) await photo('changer-l-equipe')
        await tap(`#choix button[data-id="${plan === 'rattrape' ? 'changer' : 'garder'}"]`)
      }
      if (plan === 'rattrape' && i === 0) {
        e = await attendre((x) => x.attente === 'poste' && x.plan, 'le plan rouvert')
        for (const [aide, lieu] of [['capitaine', 'port'], ['hector', 'boulangerie']]) {
          await tap(`#plan-nuit .pn-pose[data-aide="${aide}"]`)
          e = await attendre((x) => x.tenu === aide, `${aide} repris`, 5000)
          await tap(`#plan-nuit [data-lieu="${lieu}"] .pn-tete`)
          e = await attendre((x) => x.lieux[aide] === lieu, `${aide} déplacé vers ${lieu}`, 15000)
        }
        // On repart par la porte de la poste, pour changer : 👀, la vue de la porte, la porte.
        await p.click('#pn-voir')
        await cadre('qg.html').click('.vues-pilote [data-v="porte"]')
        await p.waitForTimeout(700)
        await toucher(await ecran('qg.html', 'porte'))
      }
    }
  }

  }
  // 4. La fin de la nuit, le matin : les nouvelles à la poste, la 2e lettre violette, puis chaque lieu
  e = await attendre((x) => x.passee, 'le matin', 120000)
  await passerLaFin(p, 'nuit', photo)
  const vus = new Set()
  let lettre = false, gazette = 0
  for (;;) {
    e = await etat()
    if (!lettre && e.attente === 'geste' && e.page === 'enquete.html' && !e.ecrit) { lettre = true; await laLettreEtLeTableau(); continue }
    // La gazette de Margot, sur la place (le panneau commun, src/gazette.ts) : on la lit (« J'ai lu »), puis une image ;
    // la mauvaise d'abord : on relit, puis la bonne.
    if (e.panneau && e.panneau.includes('gazette')) {
      if (!gazette) {
        const m = await mesure('.gazette-texte')
        verifier(m && /horloge de la gare est arrêtée/.test(m.texte) && (!TEL || m.police >= 27.9), 'la gazette du matin, à lire en grand', m)
        await photo('gazette')
      }
      gazette++
      await p.click('.annexe.gazette .vert', { force: true }); await p.waitForTimeout(300); continue
    }
    if (e.panneau && e.panneau.includes('question-images') && e.attente === 'geste') {
      const images = await p.evaluate(() => [...document.querySelectorAll('.carte-image')].map((b) => b.dataset.image))
      verifier(images.join() === 'horloge,moulin,bateau', 'trois images : l’horloge, le moulin, le bateau', images)
      if (gazette === 1) await photo('gazette-images')
      await p.click(`[data-image="${gazette === 1 ? 'moulin' : 'horloge'}"]`, { force: true })
      await p.waitForTimeout(400); continue
    }
    if (!vus.has(e.page) && !e.carte) { vus.add(e.page); await p.waitForTimeout(700); await photo(`matin-${e.page.replace('.html', '')}`) }
    if (e.attente === 'fin') break
    if (e.erreurs.length) throw new Error(e.erreurs.join(' ; '))
    await p.waitForTimeout(250)
  }
  await photo('fin')
  verifier(lettre && e.enquete.but, 'le matin passe par la lettre et le tableau', e.enquete)
  verifier(e.gazette && gazette === 2 && e.journal.some((l) => /^Hector : L’horloge de la gare s’est arrêtée/.test(l)), 'la gazette lue, relue après la mauvaise image, puis Hector et l’horloge', { gazette, journal: e.journal.slice(-30) })
  // (la poste du retour est vue « nuit » : le matin se lève pendant que Plume y est)
  const ie = e.vues.indexOf('matin:enquete.html')
  verifier(ie > 0 && e.vues[ie - 1].endsWith(':qg.html'), 'au matin, la poste (les nouvelles) puis le tableau', e.vues)
  const loutres = e.journal.filter((l) => /^(Perle : Ondine, la prochaine fois|Perle : Avec Plume, on a vu un dauphin)/.test(l))
  verifier(CONDUIT ? loutres.length === 1 && loutres[0].includes(CONDUIT === 'ondine' ? 'toute seule' : 'dauphin') : !loutres.length, 'au ponton, le matin, les loutres reparlent de la traversée selon celle qui a conduit', e.journal)
  if (MATIN) {
    if (erreurs.length) throw new Error(erreurs.join(' ; '))
    console.log(`Matin à la poste, voie ${voie} : OK (${doigt ? 'au doigt' : 'à la souris'}, ${taille.join('x')}) — ${e.vues.join(', ')}`)
    await b.close(); serveur.close(); return
  }
  const bilans = Object.values(e.bilans)
  if (plan !== 'abime' && MOT) verifier(bilans.every((x) => x === 'protege'), 'le mot bien envoyé : tout est protégé', e.bilans)
  else if (plan !== 'abime') verifier(bilans.filter((x) => x === 'protege').length === 5 && e.bilans.observatoire === 'abime', 'cinq postes protégés sur six', e.bilans)
  else verifier(bilans.filter((x) => x === 'abime').length === 5 && e.bilans.alpage === 'protege', 'tout est abîmé, sauf l’alpage que Margot a prévenu', e.bilans)
  const SUITES = plan !== 'abime' ? ['bateau.au-ponton', 'piste.lentille-du-capitaine', 'gateau.habituel', 'riviere.a-tenu', 'chevres.a-l-abri', MOT ? 'lumiere.rose' : 'eclats.guirlande']
    : ['piste.bateau-a-la-crique', 'lentille.trouvee', 'recette.a-inventer', 'riviere.a-deborde', 'chevres.a-l-abri', MOT ? 'lumiere.rose' : 'eclats.guirlande']
  verifier(SUITES.every((s) => e.sait.includes(s)), 'une suite apprise par poste', e.sait)
  if (plan !== 'abime') verifier(e.portesDites >= 1, `guidage : Barnabé dit d'aller à la porte quand tout le monde est posé (${e.portesDites} fois)`, e.journal)
  const dits = e.journal.filter((l) => /parce qu/.test(l))
  verifier(dits.length >= 5, 'les répliques « parce que » du matin', e.journal)
  if (voie === 'A' && plan === 'abime') verifier(e.journal.some((l) => l.startsWith('Brindille : Augustin')), 'voie A, hutte inondée : le germe de la hutte perchée', e.journal)
  verifier(['ponton.html', 'boulangerie-nuit.html', 'tempete-barrage.html'].every((x) => e.vues.includes('matin:' + x)), 'le matin passe par chaque lieu', e.vues)
  const son = await p.evaluate(() => window.plumeAmbiance.journal)
  for (const x of ['musique musique-tempete', 'fond pluie+hurlement+pendule', 'fond pendule', 'fond port', 'musique musique-soir']) verifier(son.includes(x), `le son : « ${x} »`, son)
  verifier(son.some((x) => x.startsWith('bruit tonnerre')), 'le tonnerre suit un éclair', son)
  if (erreurs.length) throw new Error(erreurs.join(' ; '))
  console.log(`Nuit de tempête, voie ${voie}, plan ${plan} : OK (${doigt ? 'au doigt' : 'à la souris'}, ${taille.join('x')}) — ${Object.entries(e.bilans).map(([k, v]) => `${k} ${v}`).join(', ')}`)
  await b.close()
  serveur.close()
})().catch((e) => { console.error(e); process.exit(1) })
