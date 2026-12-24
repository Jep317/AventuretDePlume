// Robot de la journée là-haut (lot JLM) : montagne.html et les pages des lieux (montagne-halte, -foret, -alpage,
// -observatoire), servies ensemble depuis un dossier (même origine : la page du moteur appelle les lieux).
// Il joue comme un enfant, à la souris (ou au doigt avec --doigt) : le premier toucher, les boutons écrits de la halte,
// ce qui se touche dans l'image (là où la page du lieu dit que c'est), la sacoche (choisir la lettre ou la pomme, puis
// toucher à qui la donner), « J'ai lu » quand un écrit est lu de près, le réveil (une mauvaise heure d'abord avec
// --erreur, puis 7 heures), jusqu'au retour à la poste.
// --ordre alpage : halte → forêt → alpage → sentier de crête → observatoire (le jour) → banc → soir → réveil… ;
// --ordre observatoire : halte → observatoire (le jour) → banc → soir → réveil, Anatole, télescope → crête → alpage.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-montagne.cjs [dossier] --ordre alpage|observatoire
//         [--voie A|B|passe|aucune] [--alpage protege|abime] [--observatoire protege|abime] [--pomme 0]
//         [--annexes] (sinon aucun habitant ne propose de petit jeu ; avec, il refuse chaque proposition, faite une seule fois)
//         [--montee balancoire|sentier] [--crete planer|sentier]
//         [--erreur] [--taille 915x412] [--doigt] [--captures /tmp/montagne]
const { mettreAuTableau, passerLaFin } = require('./fin-journee-robot.cjs')
const { chromium } = require('playwright')
const http = require('http')
const path = require('path')
const fs = require('fs')
const { jouerLeTrain, cadreDuTrain } = require('./train-robot.cjs')
;(async () => {
  const args = process.argv.slice(2)
  const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
  const AVEC = ['--max', '--ordre', '--voie', '--alpage', '--observatoire', '--pomme', '--taille', '--captures', '--crete', '--montee']
  const dossier = path.resolve(args.find((a, i) => !a.startsWith('--') && !AVEC.includes(args[i - 1])) ?? 'apercus/montagne')
  const ordre = opt('--ordre', 'alpage'), voie = opt('--voie', 'A'), alpage = opt('--alpage', 'protege'), obs = opt('--observatoire', 'protege'), pomme = opt('--pomme', '1')
  const annexes = args.includes('--annexes')
  // --crete planer (défaut) | sentier : comment on passe de l'alpage à l'observatoire (et retour)
  const crete = opt('--crete', 'planer')
  // --montee balancoire (défaut) | sentier : comment on monte de la forêt à l'alpage
  const montee = opt('--montee', 'balancoire')
  const erreur = args.includes('--erreur')
  const taille = opt('--taille', '1280x720').split('x').map(Number)
  const doigt = args.includes('--doigt')
  const captures = opt('--captures', null)
  if (captures) fs.mkdirSync(captures, { recursive: true })
  const serveur = require('./serveur.cjs').servir(dossier).serveur   // comme un hébergeur : bons types, textes compressés
  const port = serveur.address().port
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
  const p = await b.newPage({ viewport: { width: taille[0], height: taille[1] }, hasTouch: doigt })
  await require('./sonde.cjs')(p, 'montagne')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  require('./serveur.cjs').surveiller(p, erreurs)
  p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('GL Driver') && !m.text().includes('404')) erreurs.push(m.text()) })
  await require('./heros.cjs').choisir(p)
  await p.goto(`http://localhost:${port}/montagne.html#muet&vite&voie=${voie}&alpage=${alpage}&observatoire=${obs}&pomme=${pomme}${annexes ? '&annexes=neuf&repit=0' : '&sans-annexes'}`)
  await p.waitForFunction(() => window.montagne, null, { timeout: 90000 })
  const etat = () => p.evaluate(() => window.montagne.etat())
  const verifier = (ok, quoi, e) => { if (!ok) throw new Error(quoi + ' : ' + JSON.stringify({ ...e, journal: e?.journal?.slice(-12) })) }
  let n = 0
  const photo = async (nom) => { if (captures) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(captures, `${String(++n).padStart(2, '0')}-${nom}.jpg`), quality: 70 }) } }
  const cadre = (page) => p.frames().find((f) => f.url().includes(`/${page}`))
  const toucher = async ([x, y]) => { if (doigt) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y) }
  await photo('depart')
  await p.click('#aller', { force: true })
  let enChemin = 0
  const vus = new Set()
  let heureEssayee = false
  const t0 = Date.now()
  for (let tour = 0; ; tour++) {
    if (Date.now() - t0 > Number(opt('--max', 1800)) * 1000) { const e = await etat(); throw new Error('trop long : ' + JSON.stringify({ ...e, journal: e.journal.slice(-15) })) }
    const e = await etat()
    if (e.erreurs.length || erreurs.length) throw new Error('erreur dans la page : ' + [...e.erreurs, ...erreurs].join(' ; '))
    if (e.fin) break
    // Le soir à la poste (lot CR4) : les papiers au tableau, puis la fin de la journée.
    if (e.attente === 'papiers') { await mettreAuTableau(p, cadre('enquete.html'), photo); await p.waitForFunction(() => window.montagne.etat().attente === 'fin', null, { timeout: 90000 }); await passerLaFin(p, 'la-haut', photo); continue }
    // Un petit jeu proposé : « une autre fois », et l'histoire continue comme sans lui.
    if (e.boutons.includes('annexe-non')) { verifier(annexes, 'une proposition malgré #sans-annexes', e); await photo(`propose-${e.lieu}`); await p.click('[data-choix="annexe-non"]'); await p.waitForTimeout(300); continue }
    const c = e.page ? cadre(e.page) : null
    // Un écrit lu de près : « J'ai lu ».
    if (c && await c.evaluate(() => { const d = document.querySelector('#lecture-pres'); return !!d && !d.hidden }).catch(() => false)) {
      await photo(`lire-${e.lieu}`)
      await c.click('#j-ai-lu')
      await p.waitForTimeout(300)
      continue
    }
    // Les aiguilles du réveil : une mauvaise heure d'abord (--erreur), puis 7 heures.
    if (c && await c.evaluate(() => { const v = document.querySelector('#voila-pilote'); return !!v && !v.hidden }).catch(() => false)) {
      const h = erreur && !heureEssayee ? 8 * 60 : 7 * 60
      heureEssayee = true
      await c.evaluate((h) => window.scene.heure(h), h)
      await photo(`reveil-${h / 60}h`)
      await c.click('#voila-pilote')
      await p.waitForTimeout(300)
      continue
    }
    // La descente en luge : on la lance, puis on touche à gauche ou à droite en regardant la prochaine rangée de bosses.
    if (e.attente === 'luge') {
      const l = await c.evaluate(() => window.scene.etat())
      if (l.pret) { await photo('luge-depart'); await c.click('#glisser'); vus.add('luge'); continue }
      if (l.phase === 'glisse' && l.prochaine && l.prochaine[0] - l.u < 22 && l.prochaine[1].includes(l.couloir)) {
        const but = [-1, 0, 1].filter((x) => !l.prochaine[1].includes(x)).sort((a, b) => Math.abs(a - l.couloir) - Math.abs(b - l.couloir))[0]
        await toucher([but < l.couloir ? taille[0] * 0.25 : taille[0] * 0.75, taille[1] * 0.5])
        if (!vus.has('luge-touche')) { vus.add('luge-touche'); await photo('luge') }
        const l2 = await c.evaluate(() => window.scene.etat())
        verifier(l2.touches > l.touches || l2.phase !== 'glisse', 'toucher un côté déplace la luge', e)
      }
      await p.waitForTimeout(40)
      continue
    }
    // Planer : on touche l'un des courants proposés, là où il est à l'écran (l'un, puis l'autre).
    if (e.attente === 'vol') {
      const v = (await c.evaluate(() => window.scene.etat())).vol
      const k = v ? (v.etape % 2) % Math.max(1, v.offerts.length) : 0
      if (v && v.phase === 'attente' && v.offerts.length && v.ou.every((q) => q)) {
        if (v.etape === 0) await photo('vol-depart')
        await toucher(v.ou[k])
        await p.waitForTimeout(80)
        const v2 = (await c.evaluate(() => window.scene.etat())).vol
        verifier(!v2 || v2.phase !== 'attente' || v2.etape !== v.etape, `toucher un courant (${v.offerts[k]}) y emmène Plume`, e)
        vus.add('vol')
        await photo(`vol-${v.offerts[k]}`)
      }
      await p.waitForTimeout(60)
      continue
    }
    // La balançoire des écureuils : un toucher pendant la montée la fait tourner comme une toupie.
    if (e.attente === 'balancoire') {
      vus.add('en-balancoire')
      const m = (await c.evaluate(() => window.scene.etat())).monte
      if (m && m.enRoute && m.u > 0.12 && m.u < 0.6 && !vus.has('toupie')) {
        await toucher([taille[0] / 2, taille[1] / 2])
        await p.waitForTimeout(80)
        const m2 = (await c.evaluate(() => window.scene.etat())).monte
        // (une machine chargée peut finir la montée avant que le toucher n'arrive : rien à juger alors)
        verifier(m2.toupies >= 1 || !m2.enRoute, 'un toucher pendant la montée la fait tourner', m2)
        vus.add('toupie')
        await photo('balancoire-montee')
      }
      await p.waitForTimeout(60)
      continue
    }
    if (e.attente === 'choix' && (e.choix.includes('balancoire') || e.choix.includes('balancoire-du-sac'))) {
      const b0 = vus.has('montee') ? 'balancoire-du-sac' : 'balancoire'
      verifier(e.choix.join() === `${b0},sentier`, 'les deux boutons Monter en balançoire / Prendre le sentier', e)
      await photo(`${b0}-boutons`)
      if (montee !== 'sentier') vus.add('montee')
      await p.click(`#choix button[data-id="${montee === 'sentier' ? 'sentier' : b0}"]`)
      await p.waitForTimeout(400)
      continue
    }
    if (e.attente === 'choix' && e.choix.includes('planer')) {
      verifier(e.choix.join() === 'planer,sentier', 'les deux boutons Planer / Prendre le sentier', e)
      await photo('crete-boutons')
      vus.add('crete')
      await p.click(`#choix button[data-id="${crete}"]`)
      await p.waitForTimeout(400)
      continue
    }
    if (e.attente === 'choix') {
      const voulu = !vus.has('choix') ? ordre : e.choix[0]
      vus.add('choix')
      verifier(e.choix.length >= 1, 'des boutons écrits à la halte', e)
      if (!vus.has('boutons')) { vus.add('boutons'); verifier(e.choix.join() === ['alpage', 'observatoire', ...(voie === 'A' ? ['train'] : []), ...(annexes ? ['annexe:pelotes'] : [])].join(), 'les deux boutons Vers l’alpage / Vers l’observatoire', e); await photo('halte-boutons')
        // Le petit train (22/12), en voie A : au moulin et retour, puis les boutons reviennent.
        if (voie === 'A') {
          await p.click('#choix button[data-id="train"]')
          await jouerLeTrain(p, await cadreDuTrain(p), ['moulin', 'rive-est'], { doigt })
          await p.waitForSelector('#cadre-train', { state: 'detached', timeout: 60000 })
          vus.delete('choix')
          continue
        }
      }
      // Le poteau répond aussi : « montagne » dit pourquoi pas maintenant ; puis le bras du chemin voulu fait partir Plume.
      const bras = async (id) => { let ou = null; for (let i = 0; i < 24 && !ou; i++) { await p.waitForTimeout(250); ou = await c.evaluate((x) => window.scene.ou(x), id) } verifier(ou, `${id} à l'écran`, e); await toucher(ou) }
      if (!vus.has('poteau')) {
        vus.add('poteau')
        await p.waitForTimeout(2500)
        await photo('halte-poteau')
        await bras('bras:montagne')
        await p.waitForFunction(() => window.montagne.etat().journal.some((l) => l.includes('Ce chemin monte tout en haut')), null, { timeout: 20000 })
        await p.waitForFunction(() => window.montagne.etat().attente === 'choix', null, { timeout: 20000 })
        const v = e.choix.includes(voulu) ? voulu : e.choix[0]
        await bras(`bras:${v}`)
        await p.waitForFunction((x) => window.montagne.etat().journal.some((l) => l.includes(`Plume choisit : ${x} (en touchant`)), v, { timeout: 20000 })
        continue
      }
      await p.click(`#choix button[data-id="${e.choix.includes(voulu) ? voulu : e.choix[0]}"]`)
      await p.waitForTimeout(400)
      continue
    }
    if (e.attente !== 'toucher') { await p.waitForTimeout(250); continue }
    // Ce que l'enfant touche : d'abord ce qui fait avancer ici, puis le chemin.
    const o = e.ouverts, a = (x) => o.includes(x)
    const possede = (x) => e.possede.includes(x)
    let cible = null, donner = null
    if (e.lieu === 'foret.murmures') {
      if (a('papier-bleu')) cible = 'papier-bleu'
      else if (a('tronc-creux') && !vus.has('tronc')) { vus.add('tronc'); cible = 'tronc-creux' }
      else if (!possede('lettre.gisele') && montee !== 'sentier' && a('balancoire')) cible = 'balancoire'
      else cible = possede('lettre.gisele') && a('montagne.alpage') ? 'montagne.alpage' : a('foret.lisiere') ? 'foret.lisiere' : 'montagne.alpage'
    } else if (e.lieu === 'montagne.alpage') {
      if (e.sacoche.includes('lettre.gisele')) { donner = 'lettre.gisele'; cible = 'gisele' }
      else if (a('gisele')) cible = 'gisele'
      // La pomme après le mot de Gisèle : le retour l'attend (Jérémie, 22/12), Plume le rappelle.
      else if (e.sacoche.includes('pomme')) { donner = 'pomme'; cible = 'pierre-plate' }
      else cible = possede('lettre.anatole') ? 'montagne.observatoire' : 'foret.murmures'
    } else if (e.lieu === 'montagne.observatoire') {
      if (a('reveil')) cible = 'reveil'
      else if (e.sacoche.includes('lettre.anatole')) { donner = 'lettre.anatole'; cible = 'anatole' }
      else if (a('telescope')) cible = 'telescope'
      else if (a('attendre:soir') && (ordre === 'observatoire' || !possede('lettre.gisele'))) cible = 'attendre:soir'
      else cible = possede('lettre.gisele') || possede('pomme') ? 'montagne.alpage' : 'riviere.rive-est'
    }
    if (donner && e.choisie !== donner) {
      await photo(`sacoche-${donner}`)
      await p.click(`#sacoche .enveloppe[data-lettre="${donner}"]`)
      await p.waitForFunction((d) => { const s = window.montagne.etat(); return s.choisie === d && s.attente === 'toucher' }, donner, { timeout: 20000 })
      continue
    }
    verifier(cible && o.includes(cible), `${cible} devrait être ouvert à ${e.lieu}`, e)
    // Rien ne désigne : la page du lieu ne fait rien briller ; on touche là où est la chose.
    await p.waitForTimeout(600)
    // La caméra peut encore glisser vers la vue large : on laisse jusqu'à 4 s pour que la chose entre dans l'image.
    const dedans = (q) => q && q[0] > 0 && q[1] > 0 && q[0] < taille[0] && q[1] < taille[1]
    let ou = await c.evaluate((id) => window.scene.ou(id), cible)
    for (let i = 0; i < 16 && !dedans(ou); i++) { await p.waitForTimeout(250); ou = await c.evaluate((id) => window.scene.ou(id), cible) }
    // Plume est encore en chemin (la page du lieu a déjà pris le toucher d'avant) : ce n'est pas un blocage, on relit l'état.
    if (!ou && enChemin++ < 20 && !(await c.evaluate(() => window.scene?.etat?.().pret ?? false).catch(() => false))) { await p.waitForTimeout(1500); continue }
    enChemin = 0
    verifier(ou && ou[0] > 0 && ou[1] > 0 && ou[0] < taille[0] && ou[1] < taille[1], `${cible} devrait être à l'écran (${JSON.stringify(ou)})`, e)
    if (!vus.has(e.lieu + e.moment)) { vus.add(e.lieu + e.moment); await photo(`${e.lieu}-${e.moment}`) }
    await toucher(ou)
    // Large : Plume monte tout le sentier à pied, et une machine chargée dessine lentement. Au pas fin (collisions), un toucher
    // peut se perdre et la patience est déjà multipliée par dix : on retouche vite.
    await p.waitForFunction((av) => { const s = window.montagne.etat(); return s.attente !== 'toucher' || s.ouverts.join() !== av }, o.join(), { timeout: process.env.COLLISIONS ? 4000 : 90000 }).catch(() => {})
  }
  const e = await etat()
  await photo('fin')
  verifier(e.joues['au-telescope'] && e.joues['mot-de-gisele'] && e.joues['retour-de-la-montagne'] && e.joues['de-retour-a-la-poste'], 'la journée finie (Gisèle, Anatole, le télescope, le retour)', e)
  verifier(e.joues['bruit-sous-le-plancher'] && e.joues['au-tableau.berenice-etoiles'], 'les indices au tableau, puis le bruit sous le plancher', e)
  verifier(e.lieu === 'village.poste', 'retour à la poste', e)
  if (pomme !== '0') verifier(e.chevrette === (alpage === 'abime' ? 'au-sommet' : 'clochette'), 'Chevrette selon la nuit', e)
  else verifier(e.chevrette === 'aucune', 'sans pomme, pas de Chevrette', e)
  verifier(e.lumiere === (obs === 'abime' ? 'guirlande' : 'rose'), 'la lumière selon les miroirs', e)
  verifier(e.vues.includes('montagne-alpage.html') && e.vues.includes('montagne-observatoire.html') && (ordre !== 'alpage' || e.vues.includes('montagne-foret.html')), 'les lieux vus', e)
  verifier(vus.has('luge-touche') && e.vues.includes('montagne-luge.html') && e.vues.at(-1) === 'enquete.html', 'le retour en luge, puis la poste', e)
  const son = await p.evaluate(() => window.plumeAmbiance.journal)
  for (const x of ['fond vent', 'fond glisse+vent', 'musique musique-luge', 'musique musique-soir', ...(ordre === 'alpage' ? ['musique flute-pepin'] : []), ...(vus.has('vol') ? ['musique musique-vol'] : [])]) verifier(son.some((l) => l === x || l.startsWith(x + '+')), `le son : « ${x} »`, son)
  const proposes = e.annexes.vus.filter((x) => x.startsWith('propose.')).map((x) => x.slice(8)).sort().join()
  // La machine à inventions est dans la forêt : dans l'autre ordre, on n'y passe pas.
  verifier(proposes === (annexes ? (e.vues.includes('montagne-foret.html') ? 'etoiles,machine,panneaux,pelotes' : 'etoiles,panneaux,pelotes') : ''), `les petits jeux proposés (${proposes})`, e)
  for (const j of annexes ? ['etoiles', 'machine', 'panneaux', 'pelotes'] : []) verifier(e.journal.filter((l) => l === `jeu annexe : ${j}`).length <= 1, `${j} proposé deux fois`, e)
  verifier(!vus.has('crete') || vus.has('vol') === (crete === 'planer'), 'par la crête : en planant si on l’a choisi, à pied sinon', e)
  verifier(ordre !== 'alpage' || vus.has('en-balancoire') === (montee !== 'sentier'), 'vers l’alpage : en balançoire si on l’a choisi, à pied sinon', e)
  if (erreur) verifier(e.journal.some((l) => l.includes('autre-heure')), 'une mauvaise heure : le réveil reste muet', e)
  console.log(`OK ${ordre} voie ${voie}, alpage ${alpage}, observatoire ${obs}, pomme ${pomme} (${taille.join('x')}${doigt ? ', doigt' : ''}) : lieux ${e.vues.join(' → ')} ; Chevrette ${e.chevrette}, lumière ${e.lumiere} ; ${Math.round((Date.now() - t0) / 1000)} s`)
  await b.close()
  serveur.close()
})().catch((e) => { console.error('ÉCHEC', e.message); process.exit(1) })
