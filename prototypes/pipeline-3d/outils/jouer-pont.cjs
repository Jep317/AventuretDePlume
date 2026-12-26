// Le robot du pont du moulin (lot PF1) : il ouvre la page construite (dist-pont/pont.html) et joue EN TOUCHANT L'ÉCRAN :
// la découverte, Augustin touché, la notice lue (« J'ai lu »), une mauvaise planche d'abord (Lola : elle doit glisser à
// l'eau et revenir, rien n'est posé), puis les cinq planches dans l'ordre de la notice ; le pont réparé, Plume traverse.
// À chaque pas : ce qui se touche est dans l'écran, rien ne brille au repos, le survol de la souris l'éclaire ; aucune
// erreur. Captures dans le dossier donné.
// Lot PF2 : `--voie A` (A seul, puis le chemin de l'est), `B` (B seul : fagots, passerelle, traversée), `BR` (B puis la
// réconciliation et le pont reconstruit ensemble), `AB` (A puis B, puis la réconciliation).
// Lot PF3 (carrefour libre) : après chaque solution, on revient sur la rive (Augustin, le poteau, Firmin, le chemin du
// village, le chemin de l'est). `B` finit par la passerelle ; `BR` : B, le chemin du village (la nuit, la boulangerie),
// le plan d'Augustin, la réconciliation, le pont reconstruit ensemble ; `AB` : A puis B, le chemin du village, puis le plan ; `BA` : B, puis
// A (Augustin ou le poteau), le chemin du village, puis le plan.
// Lot J2 (trois voies, 21/12) : les voies sont exclusives. `A` : les castors boudent, une mauvaise planche (Brindille la
// repêche), le pont, le train ; ensuite Firmin ne se touche plus. `B` : les fagots (sureau, bouleau refusés ; trois saules
// au tas du chantier, AUCUN cran), le chantier touché, le plan du barrage lu, la poutre d'abord à une mauvaise place
// (aucun cran), puis chaque élément à sa place (un cran chacun), la passerelle ; ensuite la notice ne se touche plus.
// AB, BA, BR (réconciliation de PF2) sont retirés : le lot R les remplace (G, GA, PG).
// Lot J1 (pont en trois voies) : `G` (le grenier d'abord, une mauvaise case, le plan recollé, la passe, la fin), `GA` (le
// grenier quitté après un morceau, puis A), `PG` (A d'abord, puis le grenier : l'indice seul, pas de passe).
// Lot JC (radeau des écureuils) : `C` (Plume a la corde du Capitaine : le sentier de la berge, le plan lu, quatre troncs
// portés au chantier, la corde attachée en deux touchers, le plan rouvert à chaque moment, le radeau poussé en gardant
// le doigt dessus, lâché une fois trop tôt, la traversée, le débarcadère, la halte) ; `CL` (sans corde : les lianes
// pendant que les écureuils tressent, lâché une fois trop tôt). Le pont et le barrage restent tels quels.
// 22/12 : `C` descend à la berge par la liane (balançoire touchée, toupie, « Encore »), `CL` à pied.
// Lot TJ-R (le matin après la tempête, la page ouverte sur #apres-tempete) : `TS` (sans le vieux plan : NR1-NR4, les
// deux mots lus, un mauvais dessin d'abord, puis le barrage bas avec sa passe ; NR5-NR6 ; pont des piétons, barrage bas ;
// la fin), `TP` (avec le vieux plan, #apres-tempete=plan : NR3, la passe proposée, un trou d'abord, puis la passe ; la fin).
// 22/12 : `F` (#firmin, les voisins réconciliés) : Firmin touché dans l'image, la traversée sur son dos (il plonge, il
// remonte sous Plume), l'autre rive ; le retour par le bouton ; puis le chemin de la forêt. Avant la réconciliation (A, B,
// G…), Firmin ne propose jamais de porter Plume.
// Lot CR7 : `GR` (le sentier des grottes, rester puis y aller), `PO` (le chemin du village : le port et le bateau).
// Le petit train (22/12, PAGE=train construite) : `TR` : pas de train avant la dispute ; « Pas encore », puis le train jusqu'à
// Mirabou et retour (Rive est n'est pas proposée, la voie est coupée) ; le train jusqu'au village, la nuit, le retour au
// pont. `TRA` : A d'abord, puis « Passer le pont en train » (une escale à Mirabou d'abord) : la page finit à la rive est.
// `TRB` : A, le pont passé à pied, retour au moulin ; le train du carrefour passe la rivière.
// `PR-augustin`, `PR-firmin`, `PR-partagee` (26/12, #promenade) : le pont rouvert pour le plaisir, cette voie faite ; le chemin de
// l'est dit que la suite est fermée, le radeau ramène au moulin, puis le grenier. Avec `--page ../../dist/pont.html` : le jeu en ligne.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-pont.cjs [--voie A|B|G|GA|PG|GR|PO|TR|TRA|TRB|RB|PR-augustin|PR-firmin|PR-partagee] [--captures dossier] [--taille 1280x720 | --pixel7] [--vite 6]
const { devices } = require('playwright')
const { args, val, lancerNavigateur } = require('./robot.cjs')
const path = require('node:path')
const fs = require('node:fs')
const { toucherLesFarces } = require('./farces-robot.cjs')
const { jouerLeTrain, cadreDuTrain, poserLeTrain } = require('./train-robot.cjs')
const { lisible } = require('./lire-de-pres.cjs')

const dossier = val('--captures', '/tmp/pont-captures')
const mobile = args.includes('--pixel7')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })

;let ecrireEtat = async () => {}
;(async () => {
  const b = await lancerNavigateur()
  const ctx = await b.newContext(mobile ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./sonde.cjs')(p, 'pont')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  p.on('response', (r) => { if (r.status() >= 400) fautes.push(`${r.status()} ${r.url()}`) })
  p.on('console', (m) => { if (m.type() === 'error') fautes.push(m.text()) })
  const voieDemandee = val('--voie', 'A')
  if (voieDemandee.startsWith('TR')) poserLeTrain('dist-pont')
  const apres = { TS: '&apres-tempete', TP: '&apres-tempete=plan', C: '&corde', CL: '&sans-corde', F: '&firmin', CH: '&chantier', CH3: '&chantier=3' }[voieDemandee] ?? (voieDemandee.startsWith('PR-') ? `&promenade&voie=${voieDemandee.slice(3)}&corde` : '')
  await require('./heros.cjs').choisir(p)
  // Un petit jeu se propose en chemin (Lino, au retour sur le pont) : « Une autre fois », et l'histoire continue.
  await p.addInitScript(() => setInterval(() => { const e = document.querySelector('[data-choix="annexe-non"], #choix-ecrit [data-choix="continuer"]'); if (e?.getClientRects().length) e.click() }, 400))      // (« continuer » : Gribouille laisse le gros rocher)
  await p.goto(require('./heros.cjs').adresse('pont', path.resolve(val('--page', path.join(__dirname, '../dist-pont/pont.html')))) + '#vite=' + val('--vite', '6') + '&muet' + apres, { timeout: 300000 })
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.pont.etat())
  const attendre = (f, arg) => p.waitForFunction(f, arg, { timeout: 240000 })
  const pret = () => attendre(() => window.pont && window.pont.etat().pret)
  // 22/12 (Jérémie : « Il vient de passer sur le pont cassé ») : à chaque instant, Plume n'est jamais au-dessus du trou.
  // (sur l'eau : le radeau, plus bas en aval, et le dos de Firmin ne comptent pas : z du pont seulement)
  await pretSurveille()
  async function pretSurveille() {
    await attendre(() => !!window.pont)
    await p.evaluate(() => { window.surLeTrou = []; setInterval(() => { const e = window.pont.etat(); if (e.ici === 'riviere.rive-ouest' && e.pont !== 'repare' && !e.pietons && e.noir < 0.9 && Math.abs(e.plume[0]) < 1.2 && Math.abs(e.plume[2]) < 1.5) window.surLeTrou.push(`${e.plume.map((v) => +v.toFixed(2)).join(',')} après « ${e.journal.at(-1)} »`)
      // 26/12 (Jérémie) : le gros rocher ne ramène jamais Plume de l'autre rive (jouer-passages.cjs joue le passage lui-même).
      if (e.ici === 'riviere.rive-ouest' && Math.hypot(e.plume[0] + 9.3, e.plume[2] + 6.9) < 3.5) { window.auRocher = true; if (window.avantX > 5) window.ramenee ??= e.journal.slice(-6).join(" ; ") }
      window.avantX = e.plume[0] }, 60) })
  }
  const jamaisSurLeTrou = async () => { const l = await p.evaluate(() => window.surLeTrou); if (l.length) throw new Error(`Plume est passée au-dessus du pont cassé : ${l.slice(0, 5).join(' ; ')}`); bilan.push('jamais au-dessus du pont cassé'); await jamaisRamenee() }
  const jamaisRamenee = async () => {
    const r = await p.evaluate(() => window.ramenee); if (r) throw new Error(`le gros rocher a ramené Plume de l’autre rive : ${r}`)
    bilan.push(`le gros rocher : ${(await p.evaluate(() => window.auRocher)) ? 'montré avant la traversée' : 'pas montré'}`) }
  const toucher = async (vers) => {
    await p.waitForTimeout(300)
    const e = await etat()
    if (!e.ouverts.includes(vers)) throw new Error(`« ${vers} » ne se touche pas (ouverts : ${e.ouverts})`)
    let o = await p.evaluate((x) => window.pont.ou(x), vers)
    if (!o) throw new Error(`« ${vers} » n'est pas dans l'écran`)
    // La caméra glisse encore quand on peut déjà toucher : on vise une fois l'image posée (à la souris, 1 cm de marge seulement).
    for (let k = 0; k < 40; k++) {
      const avant = o
      await p.waitForTimeout(150)
      o = (await p.evaluate((x) => window.pont.ou(x), vers)) ?? avant
      if (Math.hypot(o.x - avant.x, o.y - avant.y) < 0.5) { if (k) console.log(`« ${vers} » : visé après ${k} image(s) de caméra`); break }
    }
    if (!mobile) {
      await p.mouse.move(o.x, o.y)
      await p.waitForTimeout(80)
      if ((await p.evaluate(() => document.querySelector('#vue').style.cursor)) !== 'pointer') throw new Error(`le survol de « ${vers} » ne l'éclaire pas (en ${Math.round(o.x)},${Math.round(o.y)})`)
    }
    if (mobile) await p.touchscreen.tap(o.x, o.y)
    else await p.mouse.click(o.x, o.y)
  }
  // Guidage (22/12) : les boutons écrits (au bout du pont : chemin de la forêt, revenir au moulin ; le chemin du village).
  const bouton = async (id) => {
    await p.waitForFunction((id) => window.pont.etat().boutons.includes(id), id, { timeout: 240000 })
    await p.click(`#choix-ecrit button[data-choix="${id}"]`)
  }
  const bilan = []
  // Lot JC : garder le doigt (ou le bouton) sur le radeau. Au doigt : un vrai toucher (CDP).
  let cdp = null
  const doigt = async (type, pts) => { cdp = cdp ?? (await p.context().newCDPSession(p)); await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q) => ({ x: q.x, y: q.y })) }) }
  // jusqu'à l'avance `s`, ou (s nul) jusqu'à ce que le geste soit fini : le rendu logiciel du robot est lent, l'avance suit le vrai temps
  // des images (au plus 0,25 s par image), on attend donc qu'elle arrive au bout plutôt qu'un temps fixe.
  async function garder(s) {
    const q = await p.evaluate(() => window.pont.ouRadeau())
    const tenir = async () => { if (s) await p.waitForFunction((s) => (window.pont.etat().maintenir ?? 1) >= s, s, { timeout: 60000 }); else await p.waitForFunction(() => window.pont.etat().maintenir === null, null, { timeout: 60000 }) }
    if (!mobile) { await p.mouse.move(q.x, q.y); await p.waitForTimeout(80); if ((await p.evaluate(() => document.querySelector('#vue').style.cursor)) !== 'grab') throw new Error('le survol du radeau ne le prend pas'); await p.mouse.down(); await tenir(); await p.mouse.up() }
    else { await doigt('touchStart', [q]); await tenir(); await doigt('touchEnd', []) }
  }
  // Lot F3 : les farces du lieu (rive, berge, hutte) : chacune se touche, part, et ne change rien au jeu.
  async function farcesDuLieu(lieu, minimum) {
    const av = await etat()
    bilan.push(await toucherLesFarces(p, 'pont', { mobile, capture, minimum, lieu }))
    const ap = await etat()
    if (ap.ouverts.join() !== av.ouverts.join() || ap.enCours !== av.enCours || ap.lieu !== av.lieu) throw new Error(`${lieu} : une farce a changé le jeu`)
  }
  /** Du haut de la berge à la grève : par la liane (C : une balançoire touchée, une toupie, une deuxième glissade par le
   *  bouton), ou à pied (CL). */
  async function descendre(parLaLiane) {
    await attendre(() => window.pont.etat().boutons.includes('a-pied'))
    await p.waitForTimeout(600)
    await capture('haut-de-la-berge')
    if (!parLaLiane) { await bouton('a-pied'); await capture('a-pied'); bilan.push('descente à pied'); return }
    const v = mobile ? p.viewportSize() : { width: w, height: h }
    await toucher('liane')
    await attendre(() => window.pont.etat().liane.phases[1] === 'glisse')
    for (let k = 0; k < 8; k++) {
      const l = (await etat()).liane
      if (l.toupies || !l.enRoute) break
      if (mobile) await p.touchscreen.tap(v.width / 2, v.height / 3); else await p.mouse.click(v.width / 2, v.height / 3)
    }
    await capture('glissade')
    if (!(await etat()).liane.toupies) throw new Error('un toucher ne fait pas tourner la balançoire')
    const arrives = async (nom) => {
      await attendre(() => !window.pont.etat().liane.enRoute && window.pont.etat().boutons.includes('radeau'))
      await capture(nom)
      if ((await etat()).liane.phases.some((x) => x !== 'debout')) throw new Error('quelqu’un est resté sur la liane ou dans les feuilles')
    }
    await arrives('dans-les-feuilles')
    await bouton('encore')
    await attendre(() => window.pont.etat().liane.enRoute)
    await arrives('dans-les-feuilles-2')
    bilan.push('liane : balançoire touchée, toupie, arrivée dans les feuilles, puis encore une glissade')
    await bouton('radeau')
  }
  async function voieDuRadeau(corde) {
    // Sa voie faite, le sentier de la berge retrouve son rond doré ; avant, c'est un bouton.
    await (voie.startsWith('PR-') ? toucher : bouton)('aller:riviere.berge-aux-saules')
    await descendre(corde)
    await lire('plan-du-radeau')
    await pret()
    await p.waitForTimeout(2500)
    await capture('tout-montre')
    await farcesDuLieu('berge', 2)
    e = await etat()
    if (e.corde !== corde) throw new Error(`corde ${e.corde}, attendu ${corde}`)
    bilan.push(`berge : plan lu ; ouverts ${e.ouverts}`)
    // L'ordre est à lire (23/12) : tout se touche dès le début, et trop tôt on est renvoyé au plan, sans rien changer.
    for (const v of ['tronc:1', 'attache', 'radeau', 'plan']) if (!e.ouverts.includes(v)) throw new Error(`« ${v} » devrait se toucher dès le début`)
    for (const v of ['radeau', 'attache']) {
      await toucher(v)
      await attendre(() => window.pont.etat().journal.at(-1) !== undefined && window.pont.etat().pret)
      e = await etat()
      if (e.troncs || e.radeau !== 'vide' || !e.journal.some((j) => j.startsWith('trop tôt'))) throw new Error(`${v} trop tôt : ${e.radeau}`)
      if (/tronc|corde|liane|pousse/i.test(e.bulle ?? '')) throw new Error(`la réplique dit la suite : ${e.bulle}`)
    }
    await capture('trop-tot')
    bilan.push('trop tôt (radeau, attache) : renvoyé au plan, rien ne change')
    /** Toucher le plan dans l'image : il s'ouvre, se ferme, et le jeu reprend. */
    const relireLePlan = async (quand, ou) => {
      const q = ou ?? (await p.evaluate(() => window.pont.ouPlan()))
      if (mobile) await p.touchscreen.tap(q.x, q.y); else await p.mouse.click(q.x, q.y)
      await p.waitForFunction(() => window.pont.etat().lecture, null, { timeout: 20000 })
      await capture(`plan-${quand}`)
      await p.click('#j-ai-lu')
      await attendre(() => !window.pont.etat().relecture)
      bilan.push(`plan touché ${quand} : ouvert, puis refermé`)
    }
    await relireLePlan('au-repos')
    await pret()
    // Le tas : on touche le tronc qui se présente (celui du dessus d'abord) ; chacun en ajoute un au chantier.
    for (let n = 1; n <= 5; n++) {      // un de trop : le plan en demande quatre
      e = await etat()
      const k = e.ouverts.filter((x) => x.startsWith('tronc:')).sort().at(-1)
      await toucher(k)
      if (n === 2) { await p.waitForTimeout(500); if ((await etat()).pret) throw new Error('le tronc est déjà posé : on voulait lire pendant'); await relireLePlan('tronc-en-main') }
      if (n < 5) await pret(); else await attendre(() => window.pont.etat().troncs === 5)
      e = await etat()
      if (e.troncs !== n) throw new Error(`${k} : ${e.troncs} tronc(s) au chantier, attendu ${n}`)
      bilan.push(`${k} : ${e.troncs} au chantier (${e.radeau})`)
      if (n === 2) await capture('deux-troncs')
    }
    await pret()
    await p.waitForTimeout(1200)
    await capture('cinq-troncs')
    // Le compte est faux : la corde ne part pas, le sixième tronc ne trouve pas de place ; on rend un tronc.
    for (const v of ['attache', 'attache', 'tronc:']) {
      e = await etat()
      await toucher(e.ouverts.find((x) => x.startsWith(v)))
      await pret()
      e = await etat()
      if (e.troncs !== 5 || e.radeau !== 'troncs-5') throw new Error(`compte faux (${v}) : ${e.troncs}, ${e.radeau}`)
      if (/trois|quatre|cinq|six|trop|[0-9]/i.test(e.bulle ?? '')) throw new Error(`la réplique dit le compte : ${e.bulle}`)
    }
    await capture('plus-de-place')
    await toucher('radeau')
    await attendre(() => window.pont.etat().boutons.includes('reprendre'))
    await capture('enlever-ou-pousser')
    await bouton('pousser')
    await pret()
    if ((await etat()).radeau !== 'troncs-5') throw new Error('pousser avant d’attacher ne devrait rien changer')
    await toucher('radeau')
    await bouton('reprendre')
    await attendre(() => window.pont.etat().troncs === 4 && window.pont.etat().pret)
    await p.waitForTimeout(600)
    await capture('quatre-troncs')
    bilan.push('compte faux : renvoyé au plan ; un tronc rendu, il en reste quatre')
    await toucher('attache')
    await attendre(() => window.pont.etat().pret && !window.pont.etat().ouverts.includes('attache'))
    await p.waitForTimeout(800)
    await capture(corde ? 'corde-en-main' : 'lianes-en-main')
    if (corde && !(await etat()).cordeTenue) throw new Error('la corde devrait être dans les ailes')
    await relireLePlan(corde ? 'corde-en-main' : 'lianes-en-main')
    await pret()
    await toucher('radeau')
    if (corde) { await attendre(() => window.pont.etat().noeud); await p.waitForTimeout(250); await capture('noeud') }
    await attendre(() => window.pont.etat().radeau === 'attache' && window.pont.etat().pret)
    await p.waitForTimeout(600)
    await capture('attache')
    bilan.push('attaché en deux touchers')
    // Pousser : un simple toucher (l'anneau montre qu'il faut rester appuyé), lâcher trop tôt (rien ne recule), puis tenir.
    const q = await p.evaluate(() => window.pont.ouRadeau())
    if (mobile) await p.touchscreen.tap(q.x, q.y); else await p.mouse.click(q.x, q.y)
    await attendre(() => window.pont.etat().maintenir !== null)
    await p.waitForTimeout(900)
    await capture('reste-appuye')
    if (!/appuyé/.test((await etat()).bulle ?? '')) bilan.push('(la consigne « reste appuyé » était déjà finie)')
    await garder(0.4)
    const p1 = (await etat()).maintenir
    await p.waitForTimeout(700)
    const p2 = (await etat()).maintenir
    if (!(p1 >= 0.35 && p2 >= p1 - 0.01)) throw new Error(`lâché trop tôt : avance ${p1} puis ${p2}`)
    await garder(0)
    bilan.push(`pousser : lâché trop tôt (avance gardée, ${p2.toFixed(2)}), puis tenu jusqu'au bout`)
    await attendre(() => window.pont.etat().radeau === 'au-ponton' || window.pont.etat().enCours === null)
    await p.waitForTimeout(2500)
    await capture('radeau-a-l-eau')
    if (voie.startsWith('PR-')) {
      await attendre(() => window.pont.etat().pret && window.pont.etat().ouverts.includes('aller:village.place'))
      await p.waitForTimeout(1500)
      await capture('radeau-retour')
      e = await etat()
      if (e.lieu !== 'riviere.rive-ouest' || e.radeau !== 'au-ponton' || e.fin) throw new Error(`promenade : après le radeau, ${e.lieu}, ${e.radeau}`)
      bilan.push('radeau : traversée, puis retour au moulin')
      return
    }
    await attendre(() => window.pont.etat().fin, null)
    await capture('fin-radeau')
    e = await etat()
    if (e.lieu !== 'riviere.rive-est' || e.pont === 'repare' || e.barrage === 'ferme') throw new Error(`fin du radeau : lieu ${e.lieu}, pont ${e.pont}, barrage ${e.barrage}`)
    bilan.push(`radeau ${e.radeau}, traversée, fin : lieu ${e.lieu}, pont ${e.pont}, barrage ${e.barrage}, voie ${e.voie}`)
  }
  ecrireEtat = async () => { try { const e = await etat(); console.error(JSON.stringify({ ...e, journal: e.journal.slice(-8) }, null, 1)) } catch {} ; console.error(fautes.join('\n')) }
  if (fautes.length) throw new Error(fautes.join('\n'))
  const voie = val('--voie', 'A')
  const lire = async (nom) => { await attendre(() => window.pont.etat().lecture); await capture(nom); await p.click('#j-ai-lu') }
  /** L'aide qui vient d'être dite après une erreur (src/aides.ts). */
  const aide = async (debut) => { await p.waitForFunction((d) => window.pont.etat().journal.slice(-6).some((j) => j.includes(d)), debut, { timeout: 60000 }); await capture('aide'); bilan.push(`aide : « ${debut}… »`) }
  const fin = async () => { await attendre(() => window.pont.etat().fin); await capture('fin'); e = await etat(); bilan.push(`fin : lieu ${e.lieu}, jour ${e.jour}, pont ${e.pont}, barrage ${e.barrage}, traversée ${e.traversee}`); if (!e.traversee) throw new Error('pas de traversée') }
  async function voieA(passer = 'pont:a-pied') {
    await attendre(() => window.pont.etat().journal.some((j) => j.includes('tournent le dos')))
    await p.waitForTimeout(500)
    await capture('castors-boudent')
    await lire('notice')
    await pret()
    bilan.push(await lisible(p, 'pont', 5, 'planches'))
    await capture('planches')
    // « Revenir » montre le lieu ; toucher le râtelier rapproche.
    await p.click('#revenir-de-pres')
    await pret()
    await p.waitForTimeout(400)
    await capture('ratelier-entier')
    await toucher('lire:de-pres')
    await pret()
    await lisible(p, 'pont', 5, 'planches, deuxième fois')
    bilan.push('notice lue')
    const ordre = await p.evaluate(() => window.pont.ordre())
    // Une mauvaise planche d'abord : la deuxième de l'ordre.
    await toucher('planche:' + ordre[1])
    await attendre(() => window.pont.etat().journal.some((j) => j.startsWith('Brindille nage')))
    await p.waitForTimeout(150)
    await capture('brindille-repeche')
    await attendre(() => window.pont.etat().journal.some((j) => j.startsWith('Brindille renvoie')))
    await capture('planche-renvoyee')
    await pret()
    e = await etat()
    if (e.posees.length || e.planches) throw new Error(`la mauvaise planche a été posée : ${JSON.stringify(e)}`)
    if (!e.journal.some((j) => j.includes('Brindille') || j.includes('repêche'))) bilan.push('(Brindille absente du journal : elle repêche sans parler)')
    bilan.push(`mauvaise planche (${ordre[1]}) : revenue au râtelier, rien de posé ; voie ${e.voie}`)
    // Encore deux fois : un indice, puis on relit la notice ensemble (src/aides.ts).
    await toucher('planche:' + ordre[1])
    await aide('Regarde bien la fin des prénoms')
    await pret()
    await toucher('planche:' + ordre[1])
    await aide('On relit ensemble')
    await lire('notice-relue-ensemble')
    await pret()
    for (const id of ordre) {
      await toucher('planche:' + id)
      // La dernière posée : à pied, ou en train (26/12).
      if (id === ordre.at(-1)) await attendre(() => window.pont.etat().boutons.includes('pont:a-pied'))
      else await pret()
      e = await etat()
      bilan.push(`planche ${id} : ${e.planches} posée(s)`)
    }
    e = await etat()
    if (e.pont !== 'repare') throw new Error(`le pont n'est pas réparé : ${e.pont}`)
    if (e.boutons.join() !== 'pont:en-train,pont:a-pied') throw new Error(`passer le pont : ${e.boutons}`)
    await p.waitForTimeout(2500)
    await capture('a-pied-ou-en-train')
    if (!passer) return
    await bouton(passer)
    await pret()
    e = await etat()
    await capture('repare-est')
    bilan.push(`pont réparé, Plume a traversé ; ouvert : ${e.ouverts}`)
  }
  async function voieB() {
    await attendre(() => window.pont.etat().ici === 'riviere.hutte')
    await lire('liste')
    await pret()
    bilan.push(await lisible(p, 'pont', 6, 'fagots'))
    await capture('fagots')
    await p.click('#revenir-de-pres')
    await pret()
    await p.waitForTimeout(400)
    await farcesDuLieu('hutte', 2)
    await toucher('lire:de-pres')
    await pret()
    await lisible(p, 'pont', 6, 'fagots, deuxième fois')
    bilan.push('liste des fagots lue')
    const bons = await p.evaluate(() => window.pont.bons())
    // Un sureau, un bouleau d'abord : ils reviennent sur le tas.
    for (const f of ['sureau-1', 'bouleau-1']) {
      await toucher('fagot:' + f)
      await pret()
      e = await etat()
      if (e.crans) throw new Error(`le ${f} a monté le barrage`)
      bilan.push(`${f} : refusé, ${e.journal.filter((j) => j.startsWith('Firmin')).at(-1)}`)
    }
    if (!e.journal.some((j) => j.includes('Saule et sureau commencent pareil'))) throw new Error('pas d’indice à la deuxième erreur')
    await toucher('fagot:sureau-1')
    await aide('On relit ensemble')
    await lire('liste-relue-ensemble')
    await pret()
    for (const f of bons) {
      await toucher('fagot:' + f)
      await pret()
      e = await etat()
      bilan.push(`${f} : ${e.fagots} fagot(s) au tas du chantier, ${e.crans} cran(s)`)
      if (e.crans) throw new Error('un fagot a monté le barrage (le chantier suit)')
    }
    await capture('tas-du-chantier')
    // Le chantier : Firmin tend son plan, lu de près.
    await toucher('jouer:le-plan-du-barrage')
    await lire('plan-du-barrage')
    await pret()
    bilan.push(await lisible(p, 'pont', 4, 'piquets du chantier'))
    await capture('poutre-apportee')
    const places = await p.evaluate(() => window.pont.places())
    // La poutre d'abord devant : elle revient, aucun cran.
    await toucher('place:devant')
    await pret()
    e = await etat()
    if (e.crans) throw new Error('la poutre « devant » a monté le barrage')
    bilan.push(`poutre → devant : refusée (${e.journal.filter((j) => j.startsWith('Firmin')).at(-1)}), ${e.crans} cran`)
    await toucher('place:devant')
    await aide('Cherche dans le plan')
    await pret()
    await toucher('place:devant')
    await aide('On relit ensemble')
    await lire('plan-relu-ensemble')
    await pret()
    for (const [x, place] of Object.entries(places)) {
      await toucher('place:' + place)
      if (x !== 'barrage.pierres') await pret()
      else await attendre(() => window.pont.etat().passerelle && window.pont.etat().pret)
      e = await etat()
      bilan.push(`${x} → ${place} : ${e.crans} cran(s), couches ${e.chantier}, barrage ${e.barrage}`)
      await capture('chantier-' + x.slice(8))
    }
    if (!e.passerelle) throw new Error('pas de passerelle')
    await capture('passerelle')
    await toucher('passerelle')
    await attendre(() => window.pont.etat().traversee)
    await capture('traversee-passerelle')
    bilan.push('passerelle posée, traversée')
  }
  // Lot J1 : le grenier (le vieux plan déchiré) ; `n` morceaux recollés, puis on redescend (par la trappe si n < 6).
  let premiereFois = true
  async function grenier(n) {
    await toucher('aller:riviere.grenier')
    await attendre(() => window.pont.etat().ici === 'riviere.grenier' && window.pont.etat().pret)
    await capture('grenier')
    const paires = await p.evaluate(() => window.pont.paires())
    if (premiereFois) {
      premiereFois = false
      // Le bric-à-brac (pour le plaisir) : chaque farce visible se touche, part, et ne change rien au puzzle.
      const avant = await etat()
      const { noms } = await p.evaluate(() => window.pont.farces())
      const vues = []
      for (const nom of noms) {
        const o = await p.evaluate((x) => window.pont.ouFarce(x), nom)
        if (!o) continue
        if (!mobile) {
          await p.mouse.move(o.x, o.y)
          await p.waitForTimeout(80)
          if ((await p.evaluate(() => document.querySelector('#vue').style.cursor)) !== 'pointer') throw new Error(`le survol de la farce « ${nom} » ne l'éclaire pas`)
          await p.mouse.click(o.x, o.y)
        } else await p.touchscreen.tap(o.x, o.y)
        await p.waitForTimeout(250)
        const f = await p.evaluate(() => window.pont.farces())
        if (!f.jouees.includes(nom)) throw new Error(`la farce « ${nom} » n'est pas partie`)
        vues.push(nom)
        if (vues.length === 3) await capture('grenier-farces')
      }
      const apres = await etat()
      if (apres.morceaux !== avant.morceaux || apres.enCours !== avant.enCours || apres.ouverts.join() !== avant.ouverts.join()) throw new Error('une farce a touché au puzzle')
      if (vues.length < 5) throw new Error(`trop peu de farces dans l'écran : ${vues}`)
      bilan.push(`farces du grenier : ${vues.join(', ')} (le puzzle n'a pas bougé)`)
      await p.waitForTimeout(1500)
      // Une mauvaise case d'abord : le morceau tombe doucement et revient par terre, rien n'est recollé.
      // Les relances (rien n'est touché) : Lola, puis Plume ; le morceau tenu, Lola demande la case.
      const dit = (bout) => attendre((b) => window.pont.etat().journal.some((j) => j.includes(b)), bout)
      await dit('bouts de papier par terre')
      await dit('son autre moitié')
      await capture('relance')
      bilan.push('relances du grenier : Lola puis Plume')
      await pret()
      await toucher('morceau:' + paires[0][0])
      await pret()
      await dit('Sur quel début de mot')
      await pret()
      bilan.push(await lisible(p, 'pont', 6, 'cases du cadre'))
      await capture('morceau-tenu')
      await toucher('case:' + paires[1][1])
      await pret()
      e = await etat()
      if (e.morceaux) throw new Error('la mauvaise case a recollé')
      bilan.push(`« ${paires[0][0]} » sur « ${paires[1][1]} » : refusé, ${e.journal.filter((j) => j.startsWith('Lola')).at(-1)}`)
    }
    for (const [fin, debut] of paires.slice(0, n)) {
      await toucher('morceau:' + fin)
      await pret()
      await toucher('case:' + debut)
      if (fin !== paires[n - 1][0]) { await pret(); e = await etat(); bilan.push(`${debut}|${fin} : ${e.morceaux} recollé(s)`) }
    }
    if (n < paires.length) { await pret(); await capture('grenier-en-cours'); await toucher('aller:riviere.rive-ouest') }
    await attendre(() => window.pont.etat().ici === 'riviere.rive-ouest' && window.pont.etat().pret)
    e = await etat()
    bilan.push(`grenier : ${e.morceaux} morceau(x) recollé(s), plan ${e.joues['plan-recolle'] ? 'recollé' : 'pas fini'}`)
  }
  // Le chantier à trois (23/12) : les deux plans lus, une erreur de taille et une erreur d'ordre à chacun (rien ne se construit),
  // puis les bons morceaux ; chaque morceau posé se voit (un cran), le jumeau reste.
  async function chantierATrois(deja = 0) {
    let crans = 0
    for (const P of await p.evaluate(() => window.pont.chantierATrois())) {
      const faits = Math.max(0, Math.min(P.etapes.length, deja - crans))
      crans += faits
      if (faits === P.etapes.length) continue
      const etapes = P.etapes.slice(faits)
      if (!faits) {
        // Chaque sorte est nommée, ses deux tailles clignotent ensemble.
        const sortes = P.qui === 'firmin' ? ['passes', 'poutres'] : ['cordes', 'poutres', 'rondins']
        await p.waitForFunction((x) => window.pont.etat().journal.some((l) => l.includes(`ce sont des ${x}`)), sortes[0], { timeout: 60000 })
        await capture('sorte-' + sortes[0])
        await lire(P.defi)
        const j = (await etat()).journal.join(' | ')
        for (const x of sortes) if (!j.includes(`ce sont des ${x}`)) throw new Error(`les ${x} ne sont pas présentées`)
      }
      await pret()
      await p.waitForTimeout(500)
      await capture('chantier-' + P.qui)
      for (const faux of [etapes[0].jumeau, etapes[1].bon]) {
        await toucher('piece:' + faux)
        await p.waitForFunction(() => document.querySelector('#relire').classList.contains('a-relire'), null, { timeout: 15000, polling: 50 })   // une erreur renvoie au plan
        if (faux === etapes[0].jumeau) await capture('plan-allume')
        await pret()
        e = await etat()
        if (e.chantierATrois !== crans) throw new Error(`« ${faux} » s'est construit`)
        bilan.push(`${faux} : refusé, ${e.journal.filter((j) => / : (Pas encore|Hum)/.test(j)).at(-1)}`)
      }
      // La troisième erreur : on relit le plan ensemble.
      if (!e.journal.some((j) => j.includes('Chaque morceau a deux tailles'))) throw new Error('pas d’indice à la deuxième erreur')
      await toucher('piece:' + etapes[0].jumeau)
      await aide('On relit ensemble')
      await lire(P.defi + '-relu-ensemble')
      await pret()
      for (const { bon } of etapes) {
        await toucher('piece:' + bon)
        await p.waitForTimeout(300)
        crans++
        await p.waitForFunction((n) => window.pont.etat().chantierATrois === n, crans, { timeout: 60000 })
        await attendre(() => window.pont.etat().pret || !window.pont.etat().ouverts.length && !document.querySelector('#lecture-pres').hidden)
        await capture('pose-' + bon)
        bilan.push(`${bon} : posé (${crans})`)
      }
    }
    await attendre(() => window.pont.etat().pont === 'repare' && window.pont.etat().pret)
  }
  async function passe() {
    await lire('plan-passe')
    await pret()
    bilan.push(await lisible(p, 'pont', 3, 'étiquettes'))
    await capture('etiquettes-passe')
    await toucher('etiquette:un-trou')
    await pret()
    e = await etat()
    if (e.voie !== 'aucune') throw new Error('« un trou » a choisi une voie')
    bilan.push(`un trou : refusé, ${e.journal.filter((j) => j.startsWith('Firmin')).at(-1)}`)
    await toucher('etiquette:une-passe')
    await chantierATrois()
    e = await etat()
    if (!e.pietons || e.pont !== 'repare' || !e.reconcilies) throw new Error(`la passe : ${JSON.stringify({ pietons: e.pietons, pont: e.pont, reconcilies: e.reconcilies })}`)
    await capture('pietons')
    bilan.push(`une passe : voie partagée, pont des piétons, barrage ${e.barrage}, réconciliés`)
  }
  // Traverser sur le dos de Firmin : d'une rive à l'autre, avec le plongeon pour rire.
  async function surLeDos(depart, parBouton) {
    await pret()
    // Firmin nage jusqu'au bord : on attend qu'il y soit pour le toucher.
    await p.waitForFunction((s) => { const d = window.pont.etat().dos; return d.firmin[0] * s > 3 }, depart === 'ouest' ? -1 : 1, { timeout: 60000 })
    await p.waitForTimeout(500)
    await capture(`firmin-attend-${depart}`)
    if (parBouton) await bouton('dos:firmin'); else await toucher('dos:firmin')
    await attendre(() => window.pont.etat().dos.enRoute)
    await capture('sur-son-dos')
    await attendre(() => window.pont.etat().dos.plongee)
    await capture('il-plonge')
    await attendre(() => { const d = window.pont.etat().dos; return !d.plongee && d.enRoute && d.u > 0.5 })
    await p.waitForTimeout(400)
    await capture('il-remonte')
    await attendre(() => !window.pont.etat().dos.enRoute)
    await pret()
    const d = (await etat()).dos
    if ((d.x > 0 ? 'est' : 'ouest') === depart) throw new Error(`Plume n'a pas changé de rive (partie de la rive ${depart}, x ${d.x})`)
    bilan.push(`sur le dos de Firmin depuis la rive ${depart} (${parBouton ? 'bouton' : 'touché dans l’image'}) : plongeon, puis l'autre rive (x ${d.x.toFixed(1)})`)
  }
  if (val('--voie', 'A') !== 'CH') await pret()
  await capture('carrefour')
  let e = await etat()
  if (val('--voie', 'A') === 'F') {
    await surLeDos('ouest', false)
    await surLeDos('est', true)
    await toucher('chemin:est')
    await fin()
    if (fautes.length) throw new Error(fautes.join('\n'))
    console.log(bilan.join('\n') + '\nOK, aucune erreur')
    await b.close()
    return
  }
  if (voie.startsWith('PR-')) {
    if (e.voie !== voie.slice(3) || e.lieu !== 'riviere.rive-ouest') throw new Error(`promenade : voie ${e.voie}, lieu ${e.lieu}`)
    bilan.push(`promenade ; ouvert : ${e.ouverts}`)
    if (e.boutons.includes('chemin:est')) throw new Error('un bouton mène à la suite fermée')
    await toucher('chemin:est')
    await attendre(() => window.pont.etat().journal.some((j) => j.includes('Elle est encore fermée')))
    await pret()
    if (!args.includes('--court')) {
      await voieDuRadeau(true)
      if (e.morceaux === 0) { premiereFois = false; await grenier(6); await pret() }
      if ((await etat()).fin) throw new Error('la promenade a fini')
    }
    await jamaisSurLeTrou()
    if (fautes.length) throw new Error(fautes.join('\n'))
    console.log(bilan.join('\n') + '\nOK, aucune erreur')
    await b.close()
    return
  }
  if (voie.startsWith('CH')) {
    // Le chantier à trois seul (`CH3` : repris au milieu, trois morceaux déjà là), puis le carrefour et la suite.
    await chantierATrois(voie === 'CH3' ? 3 : 0)
    await attendre(() => window.pont.etat().boutons.includes('chemin:est'))
    e = await etat()
    if (!e.pietons || e.barrage !== 'avec-passe' || !e.reconcilies) throw new Error(`après le chantier : ${JSON.stringify([e.pietons, e.barrage, e.reconcilies])}`)
    await capture('de-l-autre-cote')
    await bouton('chemin:est'); await fin(); await jamaisSurLeTrou()
    if (fautes.length) throw new Error(fautes.join('\n'))
    console.log(bilan.join('\n') + '\nOK, aucune erreur')
    await b.close()
    return
  }
  if (!['TS', 'TP'].includes(voie)) await farcesDuLieu('rive', 2)
  e = await etat()
  bilan.push(`découverte jouée ; ouvert : ${e.ouverts}`)
  if (e.ouverts.includes('chemin:est')) throw new Error('le chemin de l’est se touche avant toute solution')
  if (!['TS', 'TP'].includes(voie)) {   // la découverte : seulement le premier jour (TS et TP ouvrent au matin d'après la tempête)
    if (!e.journal.some((j) => j.startsWith('Lili : Non… Moi, je suis sûre'))) throw new Error('Lili n’a pas poussé Plume vers les grognons')
    if (!e.journal.some((j) => j.startsWith('Plume : Oh là là… Augustin et Firmin se disputent'))) throw new Error('Plume ne dit pas que les deux voisins se disputent')
    if (e.journal.some((j) => j.startsWith('Augustin : Mon pont'))) throw new Error('la dispute s’explique avant qu’on s’approche')
    for (const x of ['jouer:la-dispute', 'aller:riviere.grenier']) if (!e.ouverts.includes(x)) throw new Error(`« ${x} » ne se touche pas à l’arrivée`)
  }
  const carrefour = async (nom) => { await attendre(() => { const x = window.pont.etat(); return x.pret && !x.boutons.includes('continuer') }); e = await etat(); await capture('carrefour-' + nom); bilan.push(`carrefour (${nom}) : ${e.ouverts}`) }
  // Arrivée revue (21/12) : la première fois, on touche un des deux voisins (ou le tas de poutres) : la dispute de près ;
  // ensuite le choix annoncé, en boutons écrits ; « Pas encore » laisse la rive libre.
  const aider = async (vers, attendus) => {
    e = await etat()
    const premiere = e.ouverts.includes('jouer:la-dispute')
    await toucher(premiere ? 'jouer:la-dispute' : 'choix')
    await attendre(() => window.pont.etat().choix.length > 0)
    e = await etat()
    await capture('choix')
    if (premiere && !e.journal.some((j) => j.startsWith('Augustin : Mon pont'))) throw new Error('la dispute ne s’est pas expliquée')
    // Les boutons viennent avec la question, et disent ce que chaque choix fait (Jérémie, 26/12).
    if (!e.journal.some((j) => j.includes('Qui est-ce que j’aide'))) throw new Error('la question ne vient pas avec les boutons')
    const mots = await p.locator('#choix-ecrit button[data-choix]').allTextContents()
    if (e.choix.includes('jouer:lire-la-notice') && !mots.some((m) => m.includes('Aider Augustin') && m.includes('Réparer le pont'))) throw new Error(`boutons : ${mots}`)
    if (attendus && e.choix.join() !== attendus.join()) throw new Error(`boutons : ${e.choix} (attendus : ${attendus})`)
    bilan.push(`${premiere ? 'dispute entendue ; ' : ''}boutons : ${e.choix} → ${vers}`)
    // Rester au pont se trouve derrière « Aucun des deux », tant qu'il y a une autre idée.
    if (vers === 'pas-encore' && e.choix.includes('aucun')) { await bouton('aucun'); await p.waitForTimeout(1500); await capture('aucun-des-deux') }
    await bouton(vers)
  }
  /** Firmin ne porte Plume qu'une fois les voisins réconciliés. */
  const porte = () => { if (e.ouverts.includes('dos:firmin') !== !!e.reconcilies) throw new Error(`le dos de Firmin : ${e.ouverts} (réconciliés : ${e.reconcilies})`) }
  const est = async () => { await carrefour('fin'); porte(); await toucher('chemin:est'); await fin() }
  if (voie === 'GR') {
    // Lot CR7 : le sentier des grottes (« Rester au pont » d'abord), puis la page finit pour laisser place aux grottes.
    if (e.ouverts.includes('aller:grottes.entree')) throw new Error('le sentier des grottes est ouvert avant la dispute')
    await aider('pas-encore')
    await carrefour('pas-encore')
    await toucher('aller:grottes.entree')
    await bouton('rester')
    await carrefour('reste-au-pont')
    await toucher('aller:grottes.entree')
    await attendre(() => window.pont.etat().boutons.includes('grottes'))
    await capture('sentier-des-grottes')
    await bouton('grottes')
    await attendre(() => window.pont.etat().fin)
    e = await etat()
    if (e.voie !== 'aucune' || !e.journal.some((j) => j.startsWith('(fin) Plume monte vers les grottes'))) throw new Error('le sentier des grottes n’a pas fini la page')
    bilan.push('sentier des grottes : rester, puis y aller')
  } else if (voie === 'PO') {
    // Lot CR7 : le chemin du village, trois boutons tant que la rive est n'est pas ouverte ; le port.
    await aider('pas-encore')
    await carrefour('pas-encore')
    await toucher('aller:village.place')
    await attendre(() => window.pont.etat().boutons.length > 0)
    e = await etat()
    await capture('village-ou-port')
    if (e.boutons.join() !== 'village,port,rester') throw new Error(`boutons du chemin du village : ${e.boutons}`)
    await bouton('port')
    await attendre(() => window.pont.etat().fin)
    bilan.push('chemin du village : trois boutons, le port')
  } else if (voie === 'A') {
    // « Pas encore » d'abord : la rive reste libre, le choix revient. (Gribouille aide tout de suite Augustin : le gros rocher
    // ne s'est pas encore montré quand le pont est fini, il vient alors avant la traversée.)
    if (require('./heros.cjs').heros !== 'gribouille') {
    await aider('pas-encore', ['jouer:lire-la-notice', 'aller:riviere.hutte', 'aucun']); await carrefour('pas-encore')
    if (!e.journal.some((j) => j.includes('Viens au grenier'))) throw new Error('« Pas encore » : Lola n’a pas parlé du grenier')
    if (!e.boutons.includes('choix')) throw new Error(`pas de bouton pour choisir qui aider : ${e.boutons}`)
    if (e.voie !== 'aucune' || !e.ouverts.includes('choix')) throw new Error('« Pas encore » a choisi, ou le choix ne revient pas')
    }
    await aider('jouer:lire-la-notice', ['jouer:lire-la-notice', 'aller:riviere.hutte', 'aucun']); await voieA(); await carrefour('apres-A'); porte()
    if (e.ouverts.includes('choix')) throw new Error('après A, le choix ne devrait plus revenir')
    await toucher('chemin:est'); await fin(); await jamaisRamenee()
  } else if (voie === 'B' || voie === 'BE') {
    await aider('aller:riviere.hutte'); await voieB()
    // 22/12 : après la traversée, Plume RESTE sur la rive est, chez les castors (le but dit, deux boutons écrits).
    await attendre(() => window.pont.etat().boutons.includes('chemin:est') && window.pont.etat().noir < 0.05)
    e = await etat()
    await capture('de-l-autre-cote')
    if (e.ici !== 'riviere.hutte' || e.lieu !== 'riviere.rive-est' || e.dos.x < 3) throw new Error(`après la traversée, Plume n'est pas restée de l'autre côté (${e.ici}, ${e.lieu}, x ${e.dos.x})`)
    bilan.push(`après la traversée : ${e.ici}, x ${e.dos.x.toFixed(1)}, boutons ${e.boutons}`)
    if (voie === 'B') { await bouton('chemin:est'); await fin(); await jamaisSurLeTrou() } else {
      // BE : revenir au moulin, faire autre chose (le village, « Rester »), puis le chemin de l'est : jamais sur le pont cassé.
      await bouton('retour')
      await attendre(() => window.pont.etat().ici === 'riviere.rive-ouest')
      await carrefour('apres-B'); porte()
      if (e.ouverts.includes('choix')) throw new Error('après B, le choix ne devrait plus revenir')
      await toucher('aller:village.place')
      await bouton('rester')
      await pret()
      await carrefour('reste')
      if (e.dos.x > 0) throw new Error('Plume est passée de l’autre côté toute seule')
      await toucher('chemin:est'); await fin(); await jamaisSurLeTrou()
    }
  } else if (voie === 'G') {
    // Lot J1 : le grenier d'abord (une mauvaise case, puis les six morceaux), puis la passe au tas de poutres.
    await grenier(6)
    await carrefour('apres-grenier')
    if (!e.sait.includes('passe-a-eau')) throw new Error('après le plan recollé, la passe devrait se savoir')
    if (e.ouverts.includes('aller:riviere.grenier')) throw new Error('le grenier se touche encore, plan recollé')
    await aider('jouer:proposer-la-passe', ['jouer:lire-la-notice', 'aller:riviere.hutte', 'jouer:proposer-la-passe', 'aucun'])
    await passe()
    await carrefour('apres-passe')
    if (e.ouverts.includes('choix')) throw new Error('après la passe, le choix revient encore')
    await est()
  } else if (voie === 'GA') {
    // Le grenier quitté en route (un morceau recollé), puis A ; la passe ne se propose pas.
    await grenier(1)
    await carrefour('grenier-quitte')
    if (!e.ouverts.includes('aller:riviere.grenier')) throw new Error('le grenier devrait se toucher encore')
    // La passe ne se propose pas sans le plan recollé.
    await aider('jouer:lire-la-notice', ['jouer:lire-la-notice', 'aller:riviere.hutte', 'aucun']); await voieA(); await est()
  } else if (voie === 'PG') {
    // Le pont d'abord (A), puis le grenier : le plan recollé ne donne que l'indice (pas de passe).
    await aider('jouer:lire-la-notice'); await voieA()
    await carrefour('bout-du-pont')
    if (e.ouverts.join() !== 'chemin:est' || !e.boutons.includes('retour')) throw new Error(`au bout du pont : le chemin de l'est et « revenir » (ouverts : ${e.ouverts} ; boutons : ${e.boutons})`)
    if (!e.journal.some((l) => l.includes('Je prends le chemin de la forêt'))) throw new Error('le but (le chemin de la forêt) n’est pas dit')
    await bouton('retour')
    await carrefour('apres-A')
    if (!e.ouverts.includes('aller:riviere.grenier')) throw new Error('après A, le grenier devrait se toucher')
    if (!e.boutons.includes('chemin:est')) throw new Error('au carrefour, le bouton du chemin de la forêt manque')
    await toucher('aller:village.place')
    await bouton('rester')
    await carrefour('reste-au-pont')
    await grenier(6)
    await carrefour('apres-grenier')
    if (e.sait.includes('passe-a-eau') || e.ouverts.includes('choix')) throw new Error('après A, le plan ne doit pas donner la passe')
    if (!e.sait.includes('indice.passages-sous-le-moulin')) throw new Error('pas d’indice des passages')
    if (!e.journal.some((j) => j.includes('Je garde le plan'))) throw new Error('après A, la fin du plan ne dit pas ce qu’on a manqué')
    bilan.push('fin du plan après A : ' + e.journal.filter((j) => j.startsWith('Lola : Trop tard')).join(''))
    bilan.push('indice des passages appris, pas de passe')
    await est()
  } else if (voie.startsWith('TR')) {
    if (e.boutons.includes('train')) throw new Error('le train se propose avant la dispute')
    const train = async (trajet, gares, id = 'train') => {
      await bouton(id)
      const c = await cadreDuTrain(p)
      await c.waitForFunction(() => window.train.etat().billets.length, null, { timeout: 120000 })
      const b = (await c.evaluate(() => window.train.etat())).billets
      if (b.join() !== gares.join()) throw new Error(`billets : ${b} (attendus : ${gares})`)
      await jouerLeTrain(p, c, trajet, { doigt: mobile, captures: dossier })
      await p.waitForSelector('#cadre-train', { state: 'detached', timeout: 60000 })
      bilan.push(`train : billets [${b}], trajet ${trajet.join(' → ')}`)
    }
    if (voie === 'TR') {
      await aider('pas-encore'); await carrefour('avant-le-train')
      await train(['mirabou', 'moulin'], ['mirabou'])
      await carrefour('retour-du-train')
      if (e.lieu !== 'riviere.rive-ouest') throw new Error('Plume devrait être au moulin : ' + e.lieu)
      const jour = e.jour
      await train(['mirabou'], ['mirabou'])
      await carrefour('apres-le-village')
      if (e.jour !== jour + 1) throw new Error(`le village devrait mener au lendemain (jour ${jour} → ${e.jour})`)
    } else if (voie === 'TRA') {
      await aider('jouer:lire-la-notice'); await voieA('')
      await train(['mirabou', 'rive-est'], ['mirabou', 'rive-est'], 'pont:en-train')
      await fin()
    } else {
      await aider('jouer:lire-la-notice'); await voieA()
      await bouton('retour')
      await carrefour('apres-A')
      await train(['rive-est'], ['mirabou', 'rive-est'])
      await fin()
    }
  } else if (voie === 'C' || voie === 'CL') {
    if (!e.ouverts.includes('aller:riviere.berge-aux-saules')) throw new Error('le sentier de la berge ne se touche pas')
    await voieDuRadeau(voie === 'C')
  } else if (voie === 'RB') {
    // Descendre à la berge n'engage à rien (26/12) : du haut, puis de la grève un tronc posé, Plume remonte ; le tronc reste.
    const berge = 'aller:riviere.berge-aux-saules', remonte = async (dit) => { await bouton('retour'); await attendre((b) => window.pont.etat().boutons.includes(b), berge); e = await etat(); if (e.lieu !== 'riviere.rive-ouest') throw new Error(`${dit} : ${e.lieu}`); await p.waitForTimeout(2500); await capture(dit); bilan.push(`${dit} : ${e.boutons}`) }
    await bouton(berge); await remonte('remontee-du-haut')
    await bouton(berge); await bouton('a-pied'); await lire('plan-du-radeau'); await pret(); await p.waitForTimeout(2500); await capture('greve')
    await toucher('tronc:1'); await pret()
    if ((await etat()).troncs !== 1) throw new Error('le tronc ne se pose pas')
    await remonte('remontee-de-la-greve')
    await aider('pas-encore'); await carrefour('sans-la-berge')
    if (e.ouverts.includes(berge)) throw new Error('la flèche de la berge est sous Augustin et Firmin tant que le choix reste à faire')
    await toucher('choix'); await bouton('aucun'); await bouton('retour'); await attendre(() => window.pont.etat().choix.includes('aucun'))
    await bouton('aucun'); await bouton(berge); await bouton('retour'); await pret()
    if ((await etat()).troncs !== 1) throw new Error('le tronc posé a disparu')
    await bouton('choix'); await bouton('jouer:lire-la-notice'); await lire('notice')
    bilan.push('après la berge, on aide Augustin')
  } else if (voie === 'TS' || voie === 'TP') {
    // Le matin après la tempête : les deux voisins côte à côte (NR1, NR2), Plume parle (NR3 avec le plan, NR4 sans).
    const dits = e.journal.join('\n')
    if (!e.joues['voisins-apres-la-tempete']) throw new Error('voisins-apres-la-tempete pas joué')
    if (!dits.includes('on a tiré la même branche') || !dits.includes('qu’elle reste')) throw new Error('NR1 ou NR2 absent du journal')
    if (e.voie !== 'aucune' || e.reconcilies) throw new Error(`la dispute devrait être ouverte : voie ${e.voie}`)
    bilan.push(`matin après la tempête : jour ${e.jour}, ${e.moment} ; NR1, NR2 dits`)
    if (voie === 'TS') {
      if (!dits.includes('Écrivez-moi ce que vous voulez')) throw new Error('NR4 absent')
      if (e.ouverts.includes('jouer:proposer-la-passe') || !e.ouverts.includes('jouer:les-deux-mots')) throw new Error(`sans le plan, les deux mots devraient se proposer (ouverts : ${e.ouverts})`)
      await toucher('jouer:les-deux-mots')
      await lire('deux-mots')
      await pret()
      await capture('trois-dessins')
      await toucher('dessin:grand-barrage')
      await pret()
      e = await etat()
      if (e.voie !== 'aucune') throw new Error('le grand barrage a choisi une voie')
      bilan.push(`grand barrage : refusé, ${e.journal.filter((j) => j.startsWith('Augustin')).at(-1)}`)
      await toucher('dessin:pas-de-barrage')
      await pret()
      e = await etat()
      if (e.voie !== 'aucune') throw new Error('pas de barrage a choisi une voie')
      bilan.push(`pas de barrage : refusé, ${e.journal.filter((j) => j.startsWith('Firmin')).at(-1)}`)
      await toucher('dessin:barrage-bas-avec-passe')
      await chantierATrois()
      e = await etat()
      const d = e.journal.join('\n')
      if (!d.includes('L’eau reste, et elle coule') || !d.includes('on partage les poutres')) throw new Error('NR5 ou NR6 absent')
      if (!e.pietons || e.pont !== 'repare' || !e.reconcilies || e.barrage !== 'avec-passe') throw new Error(`les deux mots : ${JSON.stringify({ pietons: e.pietons, pont: e.pont, reconcilies: e.reconcilies, barrage: e.barrage })}`)
      await capture('pietons')
      bilan.push(`barrage bas avec passe : voie partagée, NR5, NR6, pont des piétons, barrage ${e.barrage}, réconciliés`)
    } else {
      if (!dits.includes('le vieux plan du grenier')) throw new Error('NR3 absent')
      if (e.ouverts.includes('jouer:les-deux-mots') || !e.ouverts.includes('jouer:proposer-la-passe')) throw new Error(`avec le plan, la passe devrait se proposer (ouverts : ${e.ouverts})`)
      await toucher('jouer:proposer-la-passe')
      await passe()
    }
    await carrefour('apres-matin')
    for (const x of ['jouer:lire-la-notice', 'jouer:proposer-la-passe', 'jouer:les-deux-mots']) if (e.ouverts.includes(x)) throw new Error(`après la réconciliation, « ${x} » se touche encore`)
    await est()
  } else throw new Error('voie inconnue : ' + voie)
  if (fautes.length) throw new Error(fautes.join('\n'))
  console.log(bilan.join('\n') + '\nOK, aucune erreur')
  await b.close()
})().catch(async (e) => { console.error('ÉCHEC :', e.message); await ecrireEtat(); process.exit(1) })
