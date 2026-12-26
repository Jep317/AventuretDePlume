// Le robot du prologue joué d'un bout à l'autre (apercus/prologue/) : il part du JEU (l'île de Plume, le bateau
// d'Ondine au ponton), touche le bateau, puis joue dans la page qui enchaîne (jouer.html) : la traversée et le quai
// (lire la lettre), la poste (la sacoche, trois lettres au casier), la tournée jusqu'au choix du soir. Il touche
// l'écran comme l'enfant (les tableaux sont dans un cadre plein écran) ; il vérifie qu'aucune barre ni bouton d'essai
// n'est visible, qu'aucune erreur n'arrive, et prend des captures.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-prologue.cjs [--captures dossier] [--taille 1280x720 | --pixel7] [--vite 6]
//   --lien ../../dist --partie1 : le jeu EN LIGNE (outils/en-ligne.cjs à la racine). Le bateau attend une première dictée réussie ;
//   l'aventure s'arrête à la récompense de la première journée, et la partie gardée attend la suite.
const { lireLaGazette, passerLaFin } = require('./fin-journee-robot.cjs')
const { devices } = require('playwright')
const { args, val, verif, lancerNavigateur } = require('./robot.cjs')
const path = require('node:path')
const fs = require('node:fs')
const http = require('node:http')

const dossier = val('--captures', '/tmp/prologue')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
const vite = val('--vite', '6')
fs.mkdirSync(dossier, { recursive: true })
const BOITES = { 'lettre.l1': 'mila', 'lettre.l2': 'lucien', 'lettre.l3': 'hector', 'lettre.l4': 'milo', 'lettre.l5': 'lucie' }
const racine = path.resolve(val('--lien', path.join(__dirname, '../apercus/prologue')))

;(async () => {
  // Un petit serveur, comme githack : même origine pour le jeu, la page qui enchaîne et les tableaux.
  const serveur = require('./serveur.cjs').servir(racine).serveur   // comme un hébergeur : bons types, textes compressés
  const base = `http://127.0.0.1:${serveur.address().port}/`
  const b = await lancerNavigateur()
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./sonde.cjs')(p, 'prologue')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  require('./serveur.cjs').surveiller(p, fautes)
  let n = 0
  const capture = async (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 75, type: 'jpeg' })
  const shell = () => p.evaluate(() => window.prologue.etat())
  const cadre = (nom) => p.frames().find((f) => f.url().includes(nom))
  const sansFautes = () => { if (fautes.length) throw new Error('erreur dans la page : ' + fautes.join(' | ')) }
  // Rien d'essai à l'écran : pas de barre, pas de bouton « Moteur », pas de fenêtre de fin du tableau.
  const rienDEssai = async (f, nom) => {
    const vus = await f.evaluate(() => ['#barre', '#journal-btn', '#journal', '#fin', '#choix-btn', '#recommencer'].filter((s) => { const e = document.querySelector(s); return e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' }))
    verif(vus.length === 0, `${nom} : visibles alors qu'ils ne devraient pas : ${vus.join(', ')}`)
  }
  // Le tableau suivant est chargé et attend le toucher de l'enfant : on touche le gros bouton.
  const partir = async (rang, nom) => {
    await p.waitForFunction((r) => window.prologue && window.prologue.etat().rang === r && window.prologue.etat().pret, rang, { timeout: 600000 })
    sansFautes()
    const s = await shell()
    console.log(`${nom} prêt ; bouton « ${s.bouton} »`)
    await capture(`${nom}-entree`)
    await p.click('#aller', { force: true })
    return cadre(nom)
  }

  // Le jeu : l'île de Plume, le bateau d'Ondine au ponton.
  await require('./heros.cjs').choisir(p)
  await p.goto(base + 'index.html')
  const PARTIE1 = args.includes('--partie1')
  const reussir = () => p.evaluate(() => localStorage.setItem('plume.save', JSON.stringify({ version: 2, gems: 7, progress: { d1: { gauge: 0, challengeUnlocked: true, bestStars: 2, challengesDone: 1, words: {} } } })))
  await p.waitForTimeout(1500)
  for (let k = 0; k < 6 && !(await p.$('.adventure-dock')); k++) {
    // L'écran d'accueil du jeu : on entre (le premier bouton), jusqu'à la carte.
    const bouton = await p.$('.splash button, button.btn-primary')
    if (bouton) await bouton.click()
    await p.waitForTimeout(800)
  }
  let dock = await p.$('.adventure-dock')
  if (PARTIE1) {
    verif(await p.$('.adventure-dock.dock-avant'), 'le bateau est là avant la première dictée réussie')
    await dock.click()
    await p.waitForSelector('.adventure-intro')
    await capture('ile-sans-bateau')
    await reussir()
    await p.reload()
    await p.waitForTimeout(1500)
    for (let k = 0; k < 6 && !(await p.$('.adventure-dock')); k++) { await (await p.$('.splash button, button.btn-primary'))?.click(); await p.waitForTimeout(800) }
    dock = await p.$('.adventure-dock.dock-premiere')
  }
  verif(dock, 'pas de bateau sur l’île de Plume')
  await dock.scrollIntoViewIfNeeded()
  verif(!(await p.$('.dock-maquette')), 'la barre « Maquette » est là')
  await capture('ile-bateau')
  await Promise.all([p.waitForURL(/jouer\.html/), dock.click()])
  await p.evaluate((v) => { location.hash = `vite=${v}&muet&sans-annexes`; location.reload() }, vite)

  // 1. La traversée et l'arrivée au quai : la lettre violette à lire.
  let f = await partir(0, 'arrivee')
  await f.waitForFunction(() => window.arrivee && window.arrivee.etat().lecture, null, { timeout: 240000 })
  await rienDEssai(f, 'arrivée')
  await capture('arrivee-lettre')
  await f.click('#continuer', { force: true })
  // Aller à la poste : pas de bouton ; on touche le chemin dans l'image (le panneau à l'enveloppe, la rue), comme l'enfant.
  await f.waitForFunction(() => window.arrivee.ouverts().includes('village.place'), null, { timeout: 240000 })
  await p.waitForTimeout(1500)
  await capture('arrivee-chemin-de-la-poste')
  const ou = await f.evaluate(() => window.arrivee.ecran('village.place'))
  verif(ou, "le chemin de la poste n'est pas dans l'image")
  const r = await (await f.frameElement()).boundingBox()
  await p.mouse.click(r.x + ou.x, r.y + ou.y)

  // 2. La poste : elle part seule, sans bouton, dès qu'elle est prête ; la sacoche, puis les trois lettres au casier.
  await p.waitForFunction(() => window.prologue.etat().rang === 1 && window.prologue.etat().pret, null, { timeout: 240000 })
  sansFautes()
  verif((await shell()).carte === false, "un écran s'est mis entre le quai et la poste")
  f = cadre('tri')
  await f.waitForFunction(() => window.tri && window.tri.etat().pret, null, { timeout: 240000 })
  await rienDEssai(f, 'poste')
  const toucherTri = async (id) => { const o = await f.evaluate((x) => window.tri.ou(x), id); await p.mouse.click(o.x, o.y) }
  await capture('poste-sacoche')
  await toucherTri('sacoche')
  await f.waitForFunction(() => window.tri.etat().sacochePortee, null, { timeout: 60000 })
  for (let l = 1; l <= 3; l++) {
    await f.waitForFunction(() => window.tri.etat().pret, null, { timeout: 60000 })
    await toucherTri(await f.evaluate(() => window.tri.bonne()))
    await f.waitForFunction((k) => window.tri.etat().lettres >= k, l, { timeout: 60000 })
  }
  await capture('poste-trie')

  // 3. La tournée, jusqu'au choix du soir.
  // Elle part seule : on est toujours à la poste, Margot arrive (Jérémie, 23/12 : pas de bouton ici).
  await p.waitForFunction(() => { const e = window.prologue.etat(); return e.rang === 2 && e.pret && !e.carte }, null, { timeout: 600000 })
  sansFautes()
  f = cadre('tournee')
  const etat = () => f.evaluate(() => window.tournee.etat())
  const pret = async () => {
    await f.waitForFunction(() => window.tournee && (window.tournee.etat().pret || window.tournee.etat().lecture), null, { timeout: 240000 })
    sansFautes()
    return etat()
  }
  const toucher = async (vers, nom, dernier = false) => {
    let e = await pret()
    verif(e.ouverts.includes(vers), `${e.lieu} : « ${vers} » pas proposé (${e.ouverts.join(', ')})`)
    await p.waitForTimeout(300)
    let o = await f.evaluate((x) => window.tournee.ou(x), vers)
    // De près dans la rue (une lettre en main) : longer avec les flèches jusqu'à voir la boîte.
    for (let k = 0; !o && k < 12; k++) {
      const fl = k < 5 ? '#longer-d' : '#longer-g'
      if (!(await f.$eval(fl, (b) => !b.hidden && !b.disabled).catch(() => false))) continue
      await f.click(fl); await p.waitForTimeout(1000)
      o = await f.evaluate((x) => window.tournee.ou(x), vers)
    }
    verif(o, `${vers} n'est pas dans l'écran`)
    if (nom) await capture(nom)
    await p.mouse.click(o.x, o.y)
    if (dernier) return null
    await f.waitForFunction(() => !window.tournee.etat().pret, null, { timeout: 5000 })
    e = await pret()
    console.log(`  ${vers} → ${e.lieu} ; livrées : ${e.livrees}`)
    return e
  }
  // Une boîte : on la touche, elle se lit de près (son nom en grand) ; on revient. Une lettre en main, la boîte touchée la reçoit.
  const lireBoite = async (c, glisser, nom) => {
    let e = await pret()
    verif(e.ouverts.includes(`lire:${c}`), `${e.lieu} : la boîte ${c} ne se touche pas (${e.ouverts.join(', ')})`)
    await f.waitForTimeout(300)
    // (Une lettre choisie rapproche la caméra : on touche quand l'image ne bouge plus, comme l'enfant.)
    const ouEst = async () => {
      let avant = null
      for (let k = 0; k < 20; k++) {
        const ici = await f.evaluate((x) => window.tournee.ou(x), `lire:${c}`)
        if (k && (ici ? avant && Math.hypot(ici.x - avant.x, ici.y - avant.y) < 1 : !avant)) return ici
        avant = ici
        await p.waitForTimeout(250)
      }
      return avant
    }
    let o = await ouEst()
    for (let k = 0; !o && k < 12; k++) {
      const fl = k < 5 ? '#longer-d' : '#longer-g'
      if (!(await f.$eval(fl, (b) => !b.hidden && !b.disabled).catch(() => false))) continue
      await f.click(fl); await p.waitForTimeout(400)
      o = await ouEst()
    }
    verif(o, `la boîte ${c} n'est pas dans l'écran`)
    await p.mouse.click(o.x, o.y)
    if (glisser) {
      // Une lettre en main : la boîte touchée la reçoit, sans bouton (Jérémie, 23/12), et on voit l'enveloppe y entrer.
      await f.waitForFunction(() => window.tournee.enveloppe()?.visible, null, { timeout: 30000 }).catch(() => { throw new Error(`boîte ${c} : la mascotte n'y met pas l'enveloppe`) })
      if (nom) await capture(nom)
      e = await pret()
      console.log(`glissée dans ${c} ; livrées : ${e.livrees}`)
      return e
    }
    await f.waitForFunction((x) => window.tournee.etat().boite?.lue === x, c, { timeout: 15000 })
    await p.waitForTimeout(500)
    e = await etat()
    verif(e.boite.nom.toLowerCase() === c, `la boîte ${c} montre « ${e.boite.nom} »`)
    if (nom) await capture(nom)
    await f.click('#boite-revenir')
    await f.waitForFunction(() => !window.tournee.etat().boite, null, { timeout: 15000 })
    e = await pret()
    console.log(`lue : ${c} ; livrées : ${e.livrees}`)
    return e
  }
  const choisir = async (l) => {
    const e = await pret()
    if (e.choisie === l) return
    const o = await f.evaluate((x) => window.tournee.lettre(x), l)
    await p.mouse.click(o.x, o.y)
    await f.waitForFunction((x) => window.tournee.etat().choisie === x, l, { timeout: 5000 })
  }
  await f.waitForFunction(() => window.tournee && window.tournee.etat().lecture, null, { timeout: 240000 })
  await rienDEssai(f, 'tournée')
  await capture('tournee-mot-de-margot')
  await f.click('#continuer', { force: true })
  await toucher('village.place')
  await toucher('jouer:lettre-sous-le-banc')
  const mot = await f.evaluate(() => { const b = document.querySelector('#mot-btn'); return b && !b.hidden && b.closest('#flottants') ? b.getBoundingClientRect().toJSON() : null })
  verif(mot, 'le bouton du mot de Margot n’est pas posé sur l’image')
  await capture('tournee-place')
  await toucher('village.rue-de-mirabou')
  await toucher('jouer:lettre-du-tilleul')
  for (const [l, c] of Object.entries(BOITES)) { await choisir(l); await lireBoite(c, true) }
  await capture('tournee-rue')
  await toucher('village.place')
  await toucher('village.boulangerie')
  await toucher('jouer:lettre-de-la-fenetre')
  await toucher('jouer:remettre.recette')
  await toucher('village.place')
  await toucher('port.quai')
  await toucher('jouer:lettre-des-caisses')
  await toucher('port.bout-du-quai')
  await toucher('jouer:lettre-du-filet')
  await toucher('jouer:remettre.l8')
  await toucher('port.quai')
  await toucher('village.place')
  await toucher('village.poste')
  let e = await toucher('jouer:remettre.l7')
  // Toutes les lettres sont remises : Barnabé félicite, sans demander « Ta tournée est finie ? » (Jérémie, 23/12).
  verif(e.journal.some((x) => x.startsWith('Barnabé : Toutes les lettres ?')), 'pas de félicitations')
  verif(await f.$eval('#fin-tournee', (x) => x.hidden), 'la question « tournée finie ? » est encore posée')
  verif(e.ouverts.includes('jouer:fin-du-prologue'), 'pas de tiroir à ouvrir (casquette)')
  e = await toucher('jouer:fin-du-prologue', 'tournee-casquette')
  // L'heure de dormir (23/12) : l'enfant sort, et trouve l'auberge sur la place ; Rosalie l'accueille.
  verif(e.ouverts.join() === 'village.place', `le soir, à la poste : ${e.ouverts}`)
  e = await toucher('village.place', 'tournee-soir')
  verif(e.ouverts.includes('jouer:a-l-auberge'), `le soir, l'auberge ne s'ouvre pas : ${e.ouverts}`)
  await toucher('jouer:a-l-auberge', 'tournee-auberge', true)
  // La fin de la première journée, puis la gazette de Margot au panneau de la place (lot CR4).
  await passerLaFin(f, 'tournee', capture)
  if (PARTIE1) {
    const aSuivre = async (nom) => {
      await p.waitForFunction(() => document.querySelector('.titre').textContent === 'À suivre !' && document.querySelectorAll('#carte .fin button').length === 1 && document.querySelector('#phrase').textContent.includes('autre mascotte') && !document.querySelector('iframe'), null, { timeout: 60000 })
      await capture(nom)
    }
    const gardee = () => p.evaluate(() => localStorage.getItem('plume.aventure.reprise.essai'))
    await aSuivre('a-suivre')
    const avant = await gardee()
    verif(JSON.parse(avant).point.plus.reveil === true, 'la partie gardée n’attend pas la suite')
    fs.writeFileSync(`${dossier}/partie-gardee.json`, avant)
    await p.reload()
    await aSuivre('a-suivre-rouvert')
    verif((await gardee()) === avant, 'la partie gardée a changé')
    const gemmes = () => p.evaluate(() => JSON.parse(localStorage.getItem('plume.save')).gems)
    verif((await gemmes()) === 27, `les gemmes de l'aventure ne sont pas dans la bourse du jeu : ${await gemmes()}`)
    await Promise.all([p.waitForURL(/index\.html/), p.click('#carte .fin button:nth-child(1)')])
    // De retour dans le jeu : les 27 gemmes sont là.
    await p.waitForSelector('.splash button, button.btn-primary')
    await p.click('.splash button, button.btn-primary')
    await p.waitForFunction(() => [...document.querySelectorAll('.topbar .counter')].some((e) => e.textContent.trim() === '27'), null, { timeout: 15000 })
    await capture('retour-au-jeu')
    sansFautes()
    console.log(`OK : la première partie en ligne, du jeu à « À suivre ! », ${n} captures dans ${dossier}`)
    await b.close()
    return serveur.close()
  }
  await lireLaGazette(f, capture)
  // Le lendemain matin, sur la place (revu 21/12) : des cris au loin, Margot ; seul le chemin du moulin s'ouvre, et on
  // le trouve dans l'image (le bras « MOULIN » du poteau ou le chemin), sans bouton.
  await f.waitForFunction(() => window.tournee.etat().pret && window.tournee.etat().ouverts.includes('riviere.rive-ouest'), null, { timeout: 240000 })
  const em = await etat()
  verif(em.journal.some((j) => j.startsWith('Margot : Plume ! Tu entends')), 'le matin : Margot n’a rien dit')
  verif(em.ouverts.every((v) => v === 'riviere.rive-ouest'), `le matin, d'autres choses se touchent : ${em.ouverts}`)
  await toucher('riviere.rive-ouest', 'matin-chemin-du-moulin', true)
  // Le pont part seul, sans bouton (enchaîné) : les deux appels, puis la dispute de près et le choix en boutons.
  await p.waitForFunction(() => window.prologue.etat().rang === 3 && window.prologue.etat().pret, null, { timeout: 240000 })
  sansFautes()
  verif((await shell()).carte === false, "un écran s'est mis entre la place et le pont")
  const g = cadre('pont')
  await g.waitForFunction(() => window.pont && window.pont.etat().journal.length > 0, null, { timeout: 240000 })
  await rienDEssai(g, 'pont')
  const pretPont = () => g.waitForFunction(() => window.pont && window.pont.etat().pret, null, { timeout: 240000 })
  const toucherPont = async (vers) => {
    // La caméra peut encore glisser vers la vue du choix : viser quand la cible ne bouge plus à l'écran.
    let o = null
    for (let k = 0; k < 40; k++) {
      await p.waitForTimeout(250)
      const o2 = await g.evaluate((x) => window.pont.ou(x), vers)
      if (o && o2 && Math.hypot(o.x - o2.x, o.y - o2.y) < 1) break
      o = o2
    }
    verif(o, `pont : « ${vers} » n'est pas dans l'écran`)
    if (args.includes('--pixel7')) await p.touchscreen.tap(o.x, o.y)
    else await p.mouse.click(o.x, o.y)
  }
  await pretPont()
  await capture('pont-arrivee')
  await toucherPont('jouer:la-dispute')
  await g.waitForFunction(() => window.pont.etat().choix.length > 0, null, { timeout: 240000 })
  await capture('pont-choix')
  const bouton = await g.evaluate(() => { const r = document.querySelector('#choix-ecrit button[data-choix="jouer:lire-la-notice"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
  const rc = await (await g.frameElement()).boundingBox()
  if (args.includes('--pixel7')) for (let k = 0; k < 2; k++) await p.touchscreen.tap(rc.x + bouton.x, rc.y + bouton.y)      // au doigt : montrer, puis choisir
  else await p.mouse.click(rc.x + bouton.x, rc.y + bouton.y)
  await g.waitForFunction(() => window.pont.etat().lecture, null, { timeout: 240000 })
  await capture('pont-notice')
  await g.click('#j-ai-lu')
  const ordre = await g.evaluate(() => window.pont.ordre())
  for (const id of ordre) {
    await pretPont()
    if (id === ordre[0]) await capture('pont-ratelier')
    await toucherPont('planche:' + id)
  }
  await g.waitForFunction(() => window.pont.etat().pont === 'repare', null, { timeout: 240000 })
  await capture('pont-repare')
  // À pied, ou en train (26/12) : à pied.
  await g.waitForSelector('#choix-ecrit button[data-choix="pont:a-pied"]', { timeout: 240000 })
  await g.click('#choix-ecrit button[data-choix="pont:a-pied"]')
  // Lot PF2 : après la traversée, Firmin (aller l'aider) ou le chemin de l'est (la suite) : le chemin.
  await pretPont()
  // (La caméra peut partir juste après la visée : le doigt tombe à côté du rond. On retouche, comme l'enfant.)
  for (let k = 0; k < 3; k++) {
    await toucherPont('chemin:est')
    await p.waitForTimeout(3000)
    if (!(await g.evaluate(() => window.pont.etat().pret).catch(() => false))) break
  }
  // Lot TR : le pont mène à la rive est (arrivée par le pont réparé) ; on la lance et on vérifie qu'elle démarre
  // (la rive est, la nuit et le matin ont leurs propres robots).
  await p.waitForFunction(() => { const e = window.prologue.etat(); return e.page.startsWith('rive-est.html') && e.pret }, null, { timeout: 300000 })
  const suite = await p.evaluate(() => window.prologue.etat())
  verif(suite.page === 'rive-est.html#arrivee=pont', `après le pont : ${suite.page}`)
  // Le souvenir de la partie (src/souvenirs.ts) : ce que l'arrivée, la tournée et le pont ont laissé.
  const souvenir = await p.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('plume.aventure.souvenirs'))?.[1] ?? 'null'))
  verif(souvenir?.faits['riviere.voie'] === 'augustin' && souvenir.traversees.join() === 'pont' && souvenir.indices.includes('indice.encre-violette') && souvenir.faits['rosalie.a-retrouve-sa-recette'], 'le souvenir de la partie : ' + JSON.stringify(souvenir))
  await p.click('#aller', { force: true })
  await p.waitForTimeout(8000)
  sansFautes()
  await capture('rive-est')
  console.log(`OK : le prologue et le pont joués de bout en bout, puis la rive est lancée (${suite.page}), ${n} captures dans ${dossier}`)
  await b.close()
  serveur.close()
})().catch((err) => { console.error(err); process.exit(1) })
