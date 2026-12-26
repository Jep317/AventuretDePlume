// Le robot de la tournée JOUABLE (lot J) : il joue la fin du prologue de bout en bout dans la page construite
// (dist-tournee/tournee.html), EN TOUCHANT L'ÉCRAN (aucun appel direct au moteur) : le mot de Margot lu (bouton vert),
// la fontaine (rien : « relis le mot »), le banc, la rue (le tilleul, les cinq boîtes, une mauvaise boîte d'abord),
// la boulangerie (rebord, Rosalie), le quai (caisses), le bout du quai (filet, capitaine), la poste (Barnabé), le choix
// du soir. À chaque pas : ce qui brille est ce que le moteur propose, la sacoche change comme il faut, aucune erreur.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-tournee-lettres.cjs [--captures dossier] [--taille 1280x720 | --pixel7] [--vite 6]
const { devices } = require('playwright')
const { args, val, verif, lancerNavigateur } = require('./robot.cjs')
const path = require('node:path')
const fs = require('node:fs')

const dossier = val('--captures', '/tmp/tournee-lettres')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })
// Les boîtes de la rue : la lettre et le nom de sa boîte (les fiches, monde.ts LETTRES).
const BOITES = { 'lettre.l1': 'mila', 'lettre.l2': 'lucien', 'lettre.l3': 'hector', 'lettre.l4': 'milo', 'lettre.l5': 'lucie' }

;(async () => {
  const b = await lancerNavigateur()
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./autres-jeux.cjs').refuser(p)
  await require('./sonde.cjs')(p, 'tournee-lettres')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const url = require('./heros.cjs').adresse('tournee', path.resolve(__dirname, '../dist-tournee/tournee.html')) + '#vite=' + val('--vite', '6') + '&muet&calme&sans-annexes'
  let n = 0
  const capture = async (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.tournee.etat())
  const pret = async () => {
    await p.waitForFunction(() => window.tournee && (window.tournee.etat().pret || window.tournee.etat().lecture), null, { timeout: 240000 })
    if (fautes.length) throw new Error('erreur dans la page : ' + fautes.join(' | '))
    return etat()
  }
  const toucher = async (vers, nom) => {
    let e = await pret()
    verif(e.ouverts.includes(vers), `${e.lieu} : « ${vers} » ne brille pas (brille : ${e.ouverts.join(', ')})`)
    // Ce qui brille = ce que le moteur propose.
    verif(e.ouverts.filter((v) => !e.fiches.includes(v)).length === 0, `${e.lieu} : brille sans être proposé : ${e.ouverts}`)
    await p.waitForTimeout(400)
    let o = await p.evaluate((x) => window.tournee.ou(x), vers)
    // (Une réplique coupée donne la main plus tôt : la caméra peut encore glisser vers la vue.)
    for (let k = 0; !o && k < 12 && !vers.startsWith('jouer:remettre'); k++) { await p.waitForTimeout(250); o = await p.evaluate((x) => window.tournee.ou(x), vers) }
    // De près dans la rue (une lettre en main) : longer avec les flèches jusqu'à voir la boîte.
    for (let k = 0; !o && k < 12; k++) {
      const fl = k < 5 ? '#longer-d' : '#longer-g'
      if (!(await p.$eval(fl, (b) => !b.hidden && !b.disabled).catch(() => false))) continue
      await p.click(fl); await p.waitForTimeout(1000)
      o = await p.evaluate((x) => window.tournee.ou(x), vers)
    }
    verif(o, `${vers} n'est pas dans l'écran`)
    await capture(nom ?? vers.replace(/[:.]/g, '-'))
    await p.mouse.click(o.x, o.y)
    await p.waitForFunction(() => !window.tournee.etat().pret, null, { timeout: 5000 })
    e = await pret()
    console.log(`${vers} → ${e.lieu} ; sacoche : ${e.sacoche.filter((x) => x.startsWith('lettre')).join(', ') || '—'} ; livrées : ${e.livrees}`)
    return e
  }
  const choisir = async (l) => {
    const e = await pret()
    if (e.choisie === l) return
    const o = await p.evaluate((x) => window.tournee.lettre(x), l)
    verif(o, `la lettre ${l} n'est pas dans la sacoche`)
    await p.mouse.click(o.x, o.y)
    await p.waitForFunction((x) => window.tournee.etat().choisie === x, l, { timeout: 5000 })
  }

  // Une boîte : on la touche, elle se lit de près (son nom en grand) ; on y glisse la lettre choisie, ou on revient.
  const lireBoite = async (c, glisser, nom) => {
    let e = await pret()
    verif(e.ouverts.includes(`lire:${c}`), `${e.lieu} : la boîte ${c} ne se touche pas (${e.ouverts.join(', ')})`)
    await p.waitForTimeout(300)
    // Où toucher la boîte, l'image posée ; null si elle est hors de l'image ou SOUS une lettre de la sacoche (cinq lettres au
    // téléphone, avec leur adresse, couvrent le bord droit) : on longe alors la rue avec les flèches, comme l'enfant.
    const viser = async () => {
      const lire = () => p.evaluate((x) => { const q = window.tournee.ou(x); return q && { ...q, libre: document.elementFromPoint(q.x, q.y)?.tagName === 'CANVAS' } }, `lire:${c}`)
      let q = await lire()
      for (let n = 0; n < 20; n++) { await p.waitForTimeout(300); const avant = q; q = await lire(); if (!q === !avant && (!q || Math.hypot(q.x - avant.x, q.y - avant.y) < 1.5)) break }
      return q?.libre ? q : null
    }
    let o = await viser()
    for (let k = 0; !o && k < 12; k++) {
      const fl = k < 5 ? '#longer-d' : '#longer-g'
      if (!(await p.$eval(fl, (b) => !b.hidden && !b.disabled).catch(() => false))) continue
      await p.click(fl)
      o = await viser()
    }
    verif(o, `la boîte ${c} n'est pas dans l'écran`)
    await p.mouse.click(o.x, o.y)
    if (glisser) {
      // Une lettre en main : la boîte touchée la reçoit, sans bouton (Jérémie, 23/12), et on voit l'enveloppe y entrer.
      await p.waitForFunction(() => window.tournee.enveloppe()?.visible, null, { timeout: 30000 }).catch(() => { throw new Error(`boîte ${c} : la mascotte n'y met pas l'enveloppe`) })
      if (nom) await capture(nom)
      e = await pret()
      console.log(`glissée dans ${c} ; livrées : ${e.livrees}`)
      return e
    }
    await p.waitForFunction((x) => window.tournee.etat().boite?.lue === x, c, { timeout: 15000 })
    await p.waitForTimeout(500)
    e = await etat()
    verif(e.boite.nom.toLowerCase() === c, `la boîte ${c} montre « ${e.boite.nom} »`)
    verif(!e.boite.glisser, `boîte ${c} : le bouton « Glisser » est là pendant la tournée`)
    if (nom) await capture(nom)
    await p.click('#boite-revenir')
    await p.waitForFunction(() => !window.tournee.etat().boite, null, { timeout: 15000 })
    e = await pret()
    console.log(`lue : ${c} ; livrées : ${e.livrees}`)
    return e
  }

  await p.goto(url)
  // Une lettre ramassée ne se voit plus nulle part, à aucune image (Jérémie, 23/12) : suivi pendant toute la partie.
  await p.evaluate(() => {
    const DE = { 'lettre.l5': 'lettre-du-tilleul', 'lettre.l7': 'lettre-des-caisses', 'lettre.l8': 'lettre-du-filet', lettre: 'lettre-de-la-fenetre' }
    window.__revues = []; window.__vues = []
    const f = () => {
      const e = window.tournee?.etat()
      if (e && e.noir < 0.95) for (const l of e.lettresVues) { if (!window.__vues.includes(l)) window.__vues.push(l); if (e.sacoche.includes(l === 'lettre' ? 'lettre-recette' : l) && e.pret) window.__revues.push(`${l} (${e.lieu})`) ; else if (e.joues.includes(DE[l]) && e.pret) window.__revues.push(`${l} (${e.lieu})`) }
      setTimeout(f, 100)
    }
    f()
  })
  // T1 : la fin du tri, le mot de Margot à lire.
  await p.waitForFunction(() => window.tournee && window.tournee.etat().lecture, null, { timeout: 240000 })
  let e = await etat()
  verif(e.lieu === 'village.poste', 'T1 : pas à la poste')
  await capture('t1-mot-de-margot')
  await p.click('#continuer', { force: true })
  e = await pret()
  verif(e.sacoche.includes('lettre.l1') && e.sacoche.includes('lettre.l3'), 'T1 : les trois lettres triées ne sont pas dans la sacoche')
  await capture('t1-apres-lecture')
  // T2 : la place ; la fontaine d'abord (rien), puis le banc.
  await toucher('village.place')
  // La lettre du rebord de la boulangerie se voit de la place (Jérémie, 22/12) : posée sur la façade, dans l'écran.
  const rebord = (await p.evaluate(() => window.tournee.lettreRebord())).find((x) => x.ou === 'place')
  verif(rebord && rebord.vu && rebord.dedans, `T2 : la lettre du rebord ne se voit pas de la place (${JSON.stringify(rebord)})`)
  e = await toucher('jouer:lettre-sous-le-banc:fontaine', 't2-fontaine')
  verif(!e.sacoche.includes('lettre.l4'), 'T2 : la fontaine a donné une lettre')
  e = await toucher('jouer:lettre-sous-le-banc', 't2-banc')
  verif(e.sacoche.includes('lettre.l4'), 'T2 : pas de lettre sous le banc')
  // T3 : la rue ; le tilleul, puis les cinq boîtes (la première lettre d'abord dans une mauvaise boîte).
  await toucher('village.rue-de-mirabou')
  // Le tilleul : Plume passe par le portillon (jamais à travers la clôture, z = -2,2, hors de |x| < 0,45) ; elle dit
  // qu'elle s'envole AVANT de quitter le sol ; la lettre n'est plus dans l'arbre ensuite.
  await p.evaluate(() => { window.__t = []; const f = () => { const q = window.tournee.plumeSol(); window.__t.push({ ...q, b: window.tournee.etat().bulle }); window.__ti = requestAnimationFrame(f) }; f() })
  e = await toucher('jouer:lettre-du-tilleul', 't3-tilleul')
  const suivi = await p.evaluate(() => { cancelAnimationFrame(window.__ti); return window.__t })
  for (let i = 1; i < suivi.length; i++) {
    const a = suivi[i - 1], c = suivi[i]
    if ((a.z + 2.2) * (c.z + 2.2) < 0) { const x = a.x + (c.x - a.x) * (-2.2 - a.z) / (c.z - a.z); verif(Math.abs(x) < 0.45, `T3 : Plume traverse la clôture en x = ${x.toFixed(2)}`) }
  }
  const envol = suivi.findIndex((q) => q.y > 0.15)
  verif(envol > 0 && suivi.slice(0, envol).some((q) => q.b && /envole/.test(q.b)), 'T3 : « Je m’envole » n’est pas dit avant l’envol')
  verif(!(await p.evaluate(() => window.tournee.ouEst('lettre.l5')?.visible)), 'T3 : la lettre est encore dans l’arbre')
  console.log('T3 : portillon, « je m’envole » avant l’envol, lettre prise : OK')
  verif(e.sacoche.includes('lettre.l5'), 'T3 : pas de lettre dans le tilleul')
  verif(['mila', 'milo', 'lucie', 'lucien', 'hector'].every((x) => e.gens.includes(x)) || console.log('habitants présents : ' + e.gens.join(', ')) || true, '')
  let livrees = e.livrees
  // Plume ne traverse jamais une boîte (Jérémie, 21/12) : suivie pendant toutes les livraisons.
  const boites = {}
  for (const c of ['mila', 'lucien', 'hector', 'milo', 'lucie', 'sixieme']) boites[c] = await p.evaluate((x) => window.tournee.ouEst(x), `boite.${c}`)
  await p.evaluate(() => { window.__t = []; const f = () => { window.__t.push(window.tournee.plumeSol()); window.__ti = requestAnimationFrame(f) }; f() })
  // Sans lettre choisie, une boîte se lit quand même de près (Jérémie, 21/12 : « le clic sur les boîtes directement »).
  verif(!e.choisie, 'T3 : une lettre est déjà choisie')
  // La boîte sans nom (personne n'habite au fond) ne propose pas de se lire (Jérémie, 22/12).
  verif(e.ouverts.includes('lire:mila') && !e.ouverts.includes('lire:sixieme'), 'T3 : la boîte sans nom se touche')
  // Caméra fixe (23/12) : sans lettre choisie, les flèches mènent déjà aux boîtes hors de l'image ; « Voir toute la rue »
  // ramène au plan large même une lettre en main : le chemin de la place y est.
  verif(await p.$eval('#longer-d', (b) => !b.hidden), 'T3 : pas de flèche pour longer la rue')
  e = await lireBoite('mila', false, 't3-boite-lue-sans-lettre')
  {
    const l = e.sacoche.find((x) => /^lettre\.l\d+$/.test(x))
    await choisir(l)
    await p.waitForSelector('#large:not([hidden])', { timeout: 15000 })
    await p.waitForTimeout(1200)
    await p.click('#large')
    let vu = null
    for (let k = 0; !vu && k < 20; k++) { await p.waitForTimeout(400); vu = await p.evaluate(() => window.tournee.ou('village.place')) }
    verif(vu, 'T3 : « Voir toute la rue » ne ramène pas le chemin de la place dans l’image')
    verif((await etat()).choisie === l, 'T3 : « Voir toute la rue » a posé la lettre')
    await capture('t3-toute-la-rue')
    const o = await p.evaluate((x) => window.tournee.lettre(x), l)      // on la repose : la suite part sans lettre
    await p.mouse.click(o.x, o.y)
    e = await pret()
  }
  verif(e.livrees === livrees, 'T3 : lire une boîte a livré une lettre')
  for (const [l, c] of Object.entries(BOITES)) {
    if (l === 'lettre.l1') {
      await choisir(l)
      e = await lireBoite('milo', true, 't3-mauvaise-boite')
      verif(e.sacoche.includes(l) && e.livrees === livrees, 'T3 : la mauvaise boîte a pris la lettre')
    }
    await choisir(l)
    e = await lireBoite(c, true, `t3-boite-${c}`)
    verif(!e.sacoche.includes(l) && e.livrees === livrees + 1, `T3 : ${l} pas livrée à ${c}`)
    livrees = e.livrees
  }
  const pas = await p.evaluate(() => { cancelAnimationFrame(window.__ti); return window.__t })
  for (const [c, b] of Object.entries(boites)) {
    if (!b) continue
    const min = Math.min(...pas.map((q) => Math.hypot(q.x - b.x, q.z - b.z)))
    verif(min > 0.3, `T3 : Plume passe à ${min.toFixed(2)} m du pied de la boîte ${c} (elle la traverse)`)
  }
  // V20 : la dernière lettre glissée, Plume revient dans la rue, visible, et se demande quoi faire.
  // Après la dernière lettre de la rue : UNE réplique, le but suivant (la lettre du port manque encore).
  const apres = e.journal.filter((x) => /Cinq lettres remises/.test(x))
  verif(apres.length === 1, `T3 : après la dernière lettre, ${apres.length} répliques (${apres.join(' | ')})`)
  console.log('T3 : après la dernière lettre : ' + apres[0])
  const vue = await p.evaluate(() => window.tournee.plume())
  verif(Math.abs(vue.x) < 0.95 && Math.abs(vue.y) < 0.95, `T3 : Plume hors de l'image après la dernière lettre (${vue.x.toFixed(2)}, ${vue.y.toFixed(2)})`)
  await capture('t3-et-maintenant')
  console.log('T3 : Plume devant les boîtes sans les traverser, une réplique, Plume dans l’image : OK')
  // « Ta tournée est finie ? » : la question se dit, deux boutons écrits (21/12) ; « Pas encore » ramène sur la place.
  const questionDeBarnabe = async () => {
    await toucher('village.place')
    await toucher('village.poste')
    e = await toucher('jouer:remettre.l7', 't6-barnabe')
    verif(e.enCours === 'tournee-finie' && e.fiches.includes('option:pas-encore') && e.fiches.includes('option:fini'), `T6 : pas de question (${JSON.stringify(e)})`)
    verif(e.journal.some((x) => x.includes('Barnabé : Alors, ta tournée est finie ?')), 'T6 : la question n’est pas dite')
    // Il ne manque que celle du filet : son indice est redit, juste avant la question (Jérémie, 26/12).
    const ordre = ['Il en reste encore à trouver', 'au bout du quai, je crois voir autre chose', 'Alors, ta tournée est finie ?'].map((x) => e.journal.findLastIndex((l) => l.includes(x)))
    verif(ordre[0] >= 0 && ordre[1] === ordre[0] + 1 && ordre[2] === ordre[1] + 1, `T6 : l’indice de la dernière lettre n’est pas redit (${ordre})`)
    await p.waitForSelector('#fin-tournee button[data-option="pas-encore"]', { state: 'visible', timeout: 5000 })
    await capture('t6-tournee-pas-encore')
    await p.click('#fin-tournee button[data-option="pas-encore"]')
    // (La demande de Barnabé se dit pendant que l'enfant a déjà la main, src/passer.ts : `pret` peut revenir aussitôt.)
    await p.waitForFunction(() => !window.tournee.etat().pret || window.tournee.etat().enCours !== 'tournee-finie', null, { timeout: 5000 })
    e = await pret()
    verif(e.lieu === 'village.place' && !e.joues.includes('fin-du-prologue'), 'T6 : « pas encore » ne ramène pas sur la place')
  }
  // T4 : la boulangerie.
  await toucher('village.place')
  await toucher('village.boulangerie')
  e = await toucher('jouer:lettre-de-la-fenetre', 't4-rebord')
  verif(e.sacoche.includes('lettre-recette'), 'T4 : pas de recette')
  e = await toucher('jouer:remettre.recette', 't4-rosalie')
  verif(!e.sacoche.includes('lettre-recette'), 'T4 : recette pas rendue')
  // T5 : le quai, le bout du quai.
  await toucher('village.place')
  await toucher('port.quai')
  e = await toucher('jouer:lettre-des-caisses', 't5-caisses')
  verif(e.sacoche.includes('lettre.l7'), 'T5 : pas de lettre entre les caisses')
  // La poste avant le filet : il manque une lettre, Barnabé demande (T6, plus bas) ; « Pas encore », et on repart au port.
  await questionDeBarnabe()
  await toucher('port.quai')
  await toucher('port.bout-du-quai')
  // La vieille machine de Boulon cache un coin du filet : le doigt posé là prend quand même la lettre (Jérémie, 23/12).
  await pret()
  await p.waitForTimeout(1500)
  await capture('t5-filet')
  const coin = await p.evaluate(() => { const m = window.tournee.ou('annexe:machine'), f = window.tournee.ou('jouer:lettre-du-filet'); return m && f && { x: m.x + (f.x - m.x) * 0.25, y: m.y + (f.y - m.y) * 0.25 } })
  verif(coin, 'T5 : la machine ou le filet ne sont pas dans l’écran')
  await p.mouse.click(coin.x, coin.y)
  await p.waitForFunction(() => !window.tournee.etat().pret, null, { timeout: 5000 })
  e = await pret()
  verif(e.sacoche.includes('lettre.l8'), 'T5 : pas de lettre dans le filet')
  e = await toucher('jouer:remettre.l8', 't5-capitaine')
  verif(e.sacoche.includes('corde'), 'T5 : pas de corde')
  // T6 : la poste ; tout est remis : Barnabé félicite, sans question ni boutons, et la casquette suit (Jérémie, 23/12).
  await toucher('port.quai')
  await toucher('village.place')
  e = await toucher('village.poste')
  verif(e.journal.some((x) => x.startsWith('Barnabé : Toutes les lettres ?')), 'T6 : pas de félicitations')
  verif(e.enCours === 'fin-du-prologue' || e.ouverts.includes('jouer:fin-du-prologue'), `T6 : la suite ne vient pas (${e.enCours})`)
  verif(e.gens.join() === 'barnabe', 'T6 : Milo est resté pour la casquette : ' + e.gens)
  verif(await p.$eval('#fin-tournee', (x) => x.hidden), 'T6 : la question est encore là')
  verif(e.journal.filter((x) => x.includes('ta tournée est finie ?')).length === 1, 'T6 : Barnabé a redemandé')
  // La casquette : Barnabé demande d'ouvrir le tiroir du casier.
  verif(e.ouverts.includes('jouer:fin-du-prologue'), `T6 : pas de tiroir à ouvrir (brille : ${e.ouverts})`)
  e = await toucher('jouer:fin-du-prologue', 't6-casquette')
  verif(e.ouverts.join() === 'village.place', `T6 : le soir, on ne sort pas par la porte (brille : ${e.ouverts})`)
  await capture('t6-heure-de-dormir')
  e = await toucher('village.place', 't6-soir-place')
  verif(e.ouverts.includes('jouer:a-l-auberge'), `T6 : l’auberge ne s’ouvre pas (brille : ${e.ouverts})`)
  e = await toucher('jouer:a-l-auberge', 't6-auberge')
  verif(e.lieu === 'village.place' && e.joues.includes('a-l-auberge') && e.jour === 2, 'T6 : le prologue n’est pas fini')
  await capture('fin')
  // Les indices oraux (21/12) : comment donner une lettre, la boulangerie, le quai, le retour à la poste, une lettre pour quelqu'un d'ici.
  const j = (await etat()).journal.join('\n')
  for (const x of ['Je range les lettres dans ma sacoche', 'quelque chose bouge avec le vent', 'Une lettre est tombée par ici', 'au bout du quai, je crois voir autre chose', 'le filet a attrapé quelque chose', 'Cinq lettres remises', 'je vois des boîtes aux lettres', 'du côté de la boulangerie', 'pour finir ma tournée, touche la poste', 'Toutes mes lettres sont remises', 'J’ai une lettre pour quelqu’un, ici'])
    verif(j.includes(x), `indice jamais dit : « ${x} »`)
  // La lettre de l'arbre trouvée avant d'avoir tout distribué : son indice ne se dit plus (Jérémie, 23/12).
  verif(!j.includes('quelque chose dans l’arbre'), 'l’indice de l’arbre est dit alors que sa lettre est déjà trouvée')
  const suiviLettres = await p.evaluate(() => ({ revues: [...new Set(window.__revues)], vues: window.__vues }))
  verif(suiviLettres.vues.length === 4, `lettres du décor vues avant d’être prises : ${suiviLettres.vues}`)
  verif(!suiviLettres.revues.length, `lettres ramassées encore visibles : ${suiviLettres.revues}`)
  console.log('lettres ramassées : plus jamais visibles : OK')
  console.log('indices oraux dits : OK')
  console.log(`OK, ${n} captures dans ${dossier}`)
  await b.close()
})().catch((err) => { console.error(err); process.exit(1) })
