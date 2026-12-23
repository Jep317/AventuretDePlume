// Le robot du courrier du jour (src/tournee.ts, `#courrier`), EN TOUCHANT L'ÉCRAN, dans le lien construit (outils/lien.cjs) :
//   - une journée : Barnabé donne trois lettres ; chacune est lue (l'enveloppe), essayée chez une mauvaise personne (elle
//     revient), puis remise (une fois par la boîte aux lettres de la rue) ; retour à la poste, « J'ai fini » ;
//   - un petit mot : lu, essayé sur une chose où il n'y a rien, puis fait ; une fois, laissé pour demain (`--demain`) ;
//   - un petit mot qui dit le matin ou le soir : le soir, essayé d'abord en plein jour (il reste en main), puis le bouton
//     « Attendre le soir » ; `--matin` : un mot du matin lu trop tard, « Attendre demain matin », puis fait ;
//   - un colis (deux étoiles à sa dictée) : l'étiquette est blanche ; une erreur, « Arrêter », puis le mot dicté est écrit ; un jour
//     sur deux en touchant le colis, sinon par le bouton de Barnabé ; le mot se lit alors sur l'étiquette ;
//   - la page rechargée au milieu reprend la journée ; la partie de l'histoire et la sauvegarde du jeu ne bougent pas ;
//   - avec toutes les étoiles (`--etoiles`), « Encore du courrier » jusqu'à la dernière lettre.
// Usage : [CHROMIUM=…] node outils/jouer-courrier.cjs [--lien dossier] [--taille 915x412] [--captures dossier] [--etoiles] [--demain] [--matin] [--mots d4-2,d5-1] [--conduit ondine|perle]
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const lien = path.resolve(val('--lien', path.join(__dirname, '../apercus/prologue')))
const captures = val('--captures', '/tmp/courrier')
const [width, height] = val('--taille', '915x412').split('x').map(Number)
const ETOILES = args.includes('--etoiles'), DEMAIN = args.includes('--demain'), MATIN = args.includes('--matin')
const CHOISIS = val('--mots', MATIN ? 'd3-3' : '')          // ces courriers-là seulement (pour partager `--etoiles`, long, en morceaux)
const TOTAL = CHOISIS ? CHOISIS.split(',').length : ETOILES ? 49 : 10
fs.mkdirSync(captures, { recursive: true })
const POUR = { 'd1-2': 'barnabe', 'd2-2': 'capitaine', 'd3-2': 'milo', 'd4-2': 'hector', 'd5-2': 'mila', 'd6-2': 'barnabe', 'd7-2': 'capitaine', 'd7p-2': 'milo', 'd10-2': 'capitaine', 'd8-2': 'perle', 'd9-2': 'margot' }
const LIEU = { barnabe: 'village.poste', capitaine: 'port.bout-du-quai', milo: 'village.rue-de-mirabou', hector: 'village.rue-de-mirabou', mila: 'village.rue-de-mirabou', perle: 'port.ponton', margot: 'port.quai' }
// Les petits mots : où, ce qui s'y touche, et une chose du même lieu où il n'y a rien.
const MOTS = { 'd2-1': ['village.rue-de-mirabou', 'moineaux', 'tilleul'], 'd3-1': ['village.place', 'fontaine', 'banc'], 'd7-3': ['village.poste', 'sac-de-lettres', 'barnabe'], 'd8-3': ['village.place', 'dent', 'panneau-d-affichage'],
  'd3-3': ['port.quai', 'voilier', 'caisses'], 'd5-1': ['village.boulangerie', 'rosalie', 'fenetre'], 'd7p-1': ['village.rue-de-mirabou', 'cadeau', 'tilleul'], 'd8-1': ['port.bout-du-quai', 'lunettes', 'capitaine'],
  'd2-3': ['village.rue-de-mirabou', 'lucien', 'hector'], 'd4-3': ['port.bout-du-quai', 'capitaine', 'filet-de-peche'], 'd5-3': ['village.place', 'milo', 'banc'], 'd6-3': ['village.place', 'rosalie', 'milo'],
  'd4-1': ['port.ponton', 'bateau-des-loutres', 'horloge-du-ponton'], 'd7-1': ['port.ponton', 'horloge-du-ponton', 'bateau-des-loutres'], 'd7p-3': ['port.ponton', 'bateau-des-loutres', 'horloge-du-ponton'], 'm-7-1': ['port.ponton', 'bateau-des-loutres', 'horloge-du-ponton'],
  'd1-3': ['port.quai', 'ane', 'caisses'], 'd6-1': ['port.quai', 'cheval', 'caisses'],
  'd9-1': ['village.rue-de-mirabou', 'branche', 'tilleul'], 'd9-3': ['village.poste', 'gros-colis', 'sac-de-lettres'], 'd10-1': ['port.quai', 'telephone', null], 'd10-3': ['village.place', 'rosalie', 'banc'],
  'm-456-1': ['village.poste', 'barnabe', 'sac-de-lettres'], 'm-8910-1': ['village.rue-de-mirabou', 'hector', 'tilleul'], 'm-3610-1': ['village.place', 'rosalie', 'banc'], 'd1-1': ['village.place', 'fontaine', 'banc'], 'm-123-1': ['village.poste', 'barnabe', null] }
const SOIR = ['d2-3', 'd4-3', 'd5-3', 'd6-3', 'd9-1', 'd9-3', 'd10-3', 'm-456-1', 'm-8910-1', 'm-3610-1', 'd1-1']
/** Ceux d'un jour : reçus le lundi, faits le mardi (en dernier : avec le nouveau courrier de ce matin-là). */
const MARDI = ['m-123-1', 'd1-1', 'd1-3']
/** L'ordre de l'enfant : les lettres, les petits mots du jour, puis ceux du soir. */
const rang = (id, semaine = '') => (MARDI.includes(id) && !semaine.startsWith('mardi') ? 3 : id === 'm-123-1' ? -1 : SOIR.includes(id) ? 2 : MOTS[id] ? 1 : 0)
// (`#mots=` : une partie d'essai avec ce courrier-là seulement ; elle n'est pas gardée.)
const SEULS = CHOISIS ? '&mots=' + CHOISIS : ''
const DICTEES = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd7-plus', 'd8', 'd9', 'd10']
// `--conduit ondine|perle` (avec `--etoiles --mots m-7-1`) : qui a conduit Plume dans l'histoire ; Perle y revient avant le tour.
const CONDUIT = val('--conduit', '')
const HISTOIRE = JSON.stringify({ version: 1, tableau: { page: 'pont.html', bouton: 'Aller voir le pont ▶' }, transmis: CONDUIT ? { conduit: CONDUIT } : {}, point: null })
const JEU = JSON.stringify({ temoin: 1, companion: 'owl', progress: ETOILES ? Object.fromEntries(DICTEES.map((d) => [d, { bestStars: 3, words: {} }])) : {} })
const route = (de, a) => {
  if (de === a) return []
  const versPlace = { 'village.place': [], 'port.bout-du-quai': ['port.quai', 'village.place'], 'port.ponton': ['port.quai', 'village.place'], 'port.quai': ['village.place'] }[de] ?? ['village.place']
  const depuis = { 'village.place': [], 'port.bout-du-quai': ['port.quai', 'port.bout-du-quai'], 'port.ponton': ['port.quai', 'port.ponton'] }[a] ?? [a]
  if (de.startsWith('port.') && a.startsWith('port.')) return de === 'port.quai' || a === 'port.quai' ? [a] : ['port.quai', a]
  return [...versPlace, ...depuis]
}
;(async () => {
  const s = require('./serveur.cjs').servir(lien)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await (await b.newContext({ viewport: { width, height } })).newPage()
  await require('./sonde.cjs')(p, 'courrier')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e.stack || e).slice(0, 600)))
  const verif = (c, m) => { if (!c) throw new Error(m) }
  let k = 0, f
  const vue = (nom) => p.screenshot({ path: `${captures}/${String(++k).padStart(2, '0')}-${nom}.jpg`, type: 'jpeg', quality: 80 })
  const etat = () => f.evaluate(() => window.tournee.etat())
  const attendre = async (cond, quoi, delai = 90000) => {
    for (const fin = Date.now() + delai; Date.now() < fin; ) {
      if (fautes.length) throw new Error('erreur dans la page : ' + fautes.join(' | '))
      const e = await etat().catch(() => null)
      if (e && cond(e)) return e
      await p.waitForTimeout(150)
    }
    const e = await etat().catch(() => null)
    throw new Error(`${quoi} : jamais vu ; ${JSON.stringify({ ...e, journal: e?.journal.slice(-6) })}`)
  }
  const pret = () => attendre((e) => e.pret && e.noir === 0, 'la main à l’enfant')
  const cadre = async () => { for (let i = 0; i < 400; i++) { f = p.frames().find((y) => y.url().includes('/tournee.html')); if (f && (await f.evaluate(() => !!window.tournee).catch(() => false))) return; await p.waitForTimeout(150) } throw new Error('la page du courrier ne vient pas') }
  const toucher = async (vers) => {
    // (La sortie de la rue est tout au bord, juste au-dessus de la flèche de gauche : elle se touche quand même.)
    const dedans = (o) => o && o.x > 40 && !(o.x < 70 && o.y > height / 2 - 30 && o.y < height / 2 + 30) && o.x < width - 110 && o.y > 0 && o.y < height - 50
    let o
    // Hors de l'image (la rue) : longer avec les flèches, comme l'enfant ; d'abord à droite, puis à gauche.
    for (const sens of ['', ...Array(6).fill('d'), ...Array(8).fill('g')]) {
      if (sens) { const fl = `#longer-${sens}`; if (!(await f.isVisible(fl)) || (await f.isDisabled(fl))) continue; await f.click(fl) }
      await p.waitForTimeout(900)                     // la caméra se pose
      // Viser quand l'image est posée : machine chargée, la caméra bouge encore, et le doigt tombait à côté de la boîte.
      const voir = () => f.evaluate((v) => window.tournee.ou(v), vers)
      o = await voir()
      for (let n = 0; n < 20; n++) { await p.waitForTimeout(300); const avant = o; o = await voir(); if (!o === !avant && (!o || Math.hypot(o.x - avant.x, o.y - avant.y) < 1.5)) break }
      if (dedans(o)) break
    }
    verif(o && o.x > 0 && o.x < width && o.y > 0 && o.y < height, `${vers} n'est pas dans l'écran`)
    await p.mouse.click(o.x, o.y)
  }
  const aller = async (a) => { if (await f.isVisible('#large')) await f.click('#large'); for (const vers of route((await etat()).lieu, a)) { await toucher(vers); await attendre((e) => e.lieu === vers, `arriver : ${vers}`); await pret() } }
  const lire = async (l) => {
    await f.click(`#sacoche [data-lettre="${l}"]`)
    await attendre((e) => e.lecture, 'la lettre ouverte')
    const t = await f.evaluate(() => { const q = document.querySelector('#lecture').getBoundingClientRect(), x = document.querySelector('#texte-lettre'); return { bas: q.bottom, haut: q.top, police: getComputedStyle(x).fontFamily, taille: parseFloat(getComputedStyle(x).fontSize), texte: x.textContent } })
    verif(t.haut >= 0 && t.bas <= height, `la lettre ne tient pas dans l'écran (${t.haut} à ${t.bas})`)
    verif(t.police.includes('Playwrite') && t.taille >= 18, `écriture : ${t.police} ${t.taille}`)
    return t.texte
  }
  const fermer = async () => { await f.click('#continuer', { force: true }); await pret() }
  // Quelqu'un, sous le doigt : la lettre est dans la main, la page dit ce que ce toucher devient.
  const donnerA = async (l, qui) => { const e = await pret(); const v = e.ouverts.find((x) => x === `jouer:porter.${l}` && POUR[l] === qui) ?? e.ouverts.find((x) => x === `jouer:refuser.${l}.${qui}`); verif(v, `${qui} ne se touche pas (${e.ouverts})`); await toucher(v); await attendre((x) => !x.pret, 'le toucher compris', 8000) }

  // Un petit mot : on le lit, on va où il dit, on touche d'abord une chose où il n'y a rien, puis la bonne.
  // Rend vrai si la partie s'arrête là (--demain : le mot reste dans la sacoche, et il y est encore au retour).
  const petitMot = async (id, l, jour) => {
    const [lieu, bon, faux] = MOTS[id]
    await pret()
    if (DEMAIN && lieu !== 'village.poste') {
      if ((await etat()).lieu === 'village.poste') await aller('village.place')
      await aller('village.poste').catch(async (x) => { if ((await etat()).lieu !== 'village.poste') throw x })
      await attendre((x) => x.boutons.includes('mot') && x.boutons.includes('soir'), 'la question : maintenant, ce soir ou demain')
      await vue('mot-reste')
      await f.click('#choix-ecrit button[data-choix="fini"]')
      await p.waitForFunction(() => window.prologue.etat().fin, null, { timeout: 30000 })
      await p.reload()
      await p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 90000 })
      await p.click('text=📬 Le courrier du jour', { force: true })
      await cadre()
      const e = await attendre((x) => x.pret && x.jour === jour + 1 && x.sacoche.includes(l), 'le lendemain, le mot toujours là')
      console.log(`✓ ${id} gardé pour demain (jour ${e.jour}, ${e.sacoche.length} dans la sacoche)`)
      return true
    }
    const texte = await lire(l)
    await vue(`jour${jour}-lire-${id}`)
    await fermer()
    await aller(lieu)
    if (MARDI.includes(id) && !(await etat()).semaine?.startsWith('mardi')) {
      // La veille : au bon endroit, matin et soir, rien ne se passe ; puis on attend le lendemain.
      verif((await etat()).semaine?.startsWith('lundi'), `reçu un autre jour que lundi : ${(await etat()).semaine}`)
      // (L'âne, lui, n'est pas encore au port la veille : rien à toucher.)
      if (id === 'd1-3') verif(!(await pret()).ouverts.includes(`jouer:suivre.${id}`), 'l’âne est déjà là le lundi')
      else { await toucher(`jouer:suivre.${id}`); await attendre((x) => x.bulle, 'pas le bon jour, dit') }
      verif((await pret()).sacoche.includes(l), 'le mot du mardi s’est fait un lundi')
      await vue(`jour${jour}-${id}-la-veille`)
      for (const m of ['soir', 'matin']) { await f.click('#heure'); await attendre((x) => x.moment === m && x.pret && x.noir === 0, m) }
      verif((await etat()).semaine?.startsWith('mardi'), 'le lendemain du lundi n’est pas mardi')
      await vue(`jour${jour}-mardi`)
      return 'demain'
    }
    if (SOIR.includes(id) && (await etat()).moment !== 'soir') {
      // En plein jour : la bonne personne, si elle est là, renvoie au mot, qui reste en main.
      const j = await pret(), tot = j.ouverts.find((x) => x === `jouer:suivre.${id}`)
      if (tot) { await toucher(tot); await attendre((x) => x.bulle, 'pas maintenant, dit'); await vue(`jour${jour}-${id}-trop-tot`); verif((await pret()).sacoche.includes(l), 'le mot du soir s’est fait en plein jour') }
      verif((await etat()).heure?.includes('le soir'), 'le bouton « Attendre le soir » manque')
      await f.click('#heure')
      await attendre((x) => x.moment === 'soir', 'le soir')
      await pret()
    }
    if (MATIN) {
      await f.click('#heure')
      await attendre((x) => x.moment === 'soir' && x.pret && x.noir === 0, 'le soir')
      // (Le voilier n'est plus là ; le bateau des loutres, lui, l'est encore : touché, il renvoie au petit mot.)
      if ((await etat()).ouverts.includes(`jouer:suivre.${id}`)) { await toucher(`jouer:suivre.${id}`); await attendre((x) => x.bulle, 'pas maintenant, dit'); verif((await pret()).sacoche.includes(l), 'le mot du matin se fait le soir') }
      await vue('matin-trop-tard')
      verif((await etat()).heure?.includes('demain matin'), 'le bouton « Attendre demain matin » manque')
      await f.click('#heure')
      await attendre((x) => x.moment === 'matin' && x.jour === jour + 1, 'le lendemain matin')
      await pret()
    }
    await p.waitForTimeout(700)
    await vue(`jour${jour}-${id}-arrivee`)
    if (args.includes('--journal')) console.log((await etat()).journal.slice(-6).join('\n'))
    let e = await pret()
    const v = `jouer:suivre.${id}`, w = `jouer:chercher.${id}.${faux}`
    verif(e.ouverts.includes(v) && (!faux || e.ouverts.includes(w)), `${id} : ${e.ouverts}`)
    if (faux) {
      await toucher(w)
      await attendre((x) => x.bulle, 'rien ici, dit')
      await vue(`jour${jour}-${id}-rien`)
    }
    e = await pret()
    // Les répliques passent vite (vite=8) : la page les note.
    await f.evaluate(() => { window.dites = []; new MutationObserver(() => window.dites.push(document.querySelector('#dit').textContent)).observe(document.querySelector('#dit'), { childList: true, characterData: true, subtree: true }) })
    verif(e.sacoche.includes(l) && e.choisie === l, 'le petit mot n’est plus en main')
    await toucher(v)
    if (id === 'd7-1') {
      // L'horloge : une mauvaise heure d'abord (Perle explique), le petit mot relu, puis quinze heures, au doigt.
      const cadran = () => f.evaluate(() => window.tournee.cadran())
      const voir = async (quoi) => { for (let j = 0; j < 200; j++) { const c = await cadran(); if (quoi(c)) return c; await p.waitForTimeout(150) } throw new Error('l’horloge ne se montre pas') }
      const tourner = async (tours) => {
        const c = await voir((x) => x), en = (a) => [c.x + Math.sin(a) * c.r * 0.7, c.y - Math.cos(a) * c.r * 0.7]
        await p.mouse.move(...en(0)); await p.mouse.down()
        for (let j = 1; j <= Math.abs(tours) * 12; j++) await p.mouse.move(...en((Math.sign(tours) * j * Math.PI) / 6))
        await p.mouse.up()
        return (await cadran()).heure
      }
      await voir((x) => x)
      await p.waitForTimeout(900)
      await vue(`jour${jour}-${id}-horloge`)
      const h1 = await tourner(3)
      verif(h1 !== '15:00', `déjà ${h1}`)
      await f.click('#horloge-du-mot [data-id="voila"]')
      await attendre((x) => x.bulle, 'une aide')
      await vue(`jour${jour}-${id}-aide`)
      await f.click('#horloge-du-mot [data-id="mot"]')
      await attendre((x) => x.lecture, 'le petit mot relu')
      await f.click('#continuer', { force: true })
      await voir((x) => x)
      const h2 = await tourner(1)
      verif(h2 === '15:00', `quinze heures attendu : ${h2}`)
      await vue(`jour${jour}-${id}-quinze-heures`)
      await f.click('#horloge-du-mot [data-id="voila"]')
      await attendre((x) => x.moment === 'apres-midi', 'l’après-midi')
    }
    await attendre((x) => !x.sacoche.includes(l), `${id} fait`)
    for (let i = 0; i < 3; i++) await vue(`jour${jour}-${id}-fait${i}`)
    await f.waitForFunction(() => window.dites.some((x) => x), null, { timeout: 30000 })
    await vue(`jour${jour}-${id}-dit`)
    if (CONDUIT && id === 'm-7-1') verif((await etat()).journal.some((l) => l.includes(CONDUIT === 'ondine' ? 'Je te fais confiance' : 'Tu verras peut-être un dauphin')), 'Perle ne dit rien de la traversée avant le tour')
    console.log(`✓ jour ${jour}, petit mot ${id} → ${bon} : ${texte.slice(0, 40)}…`)
    return false
  }

  // Un colis : la dictée s'ouvre (au toucher, ou par le bouton) ; au premier, une erreur puis « Arrêter » : il attend encore.
  let colisVus = 0
  const ecrireColis = async (jour, auToucher) => {
    const ouvrir = async () => {
      if (auToucher) await toucher((await pret()).ouverts.find((x) => x.startsWith('jouer:etiqueter.')))
      else { await attendre((x) => x.boutons.includes('colis'), 'la question du colis'); await f.click('#choix-ecrit button[data-choix="colis"]') }
      await f.waitForSelector('.annexe.ecrire')
      const mot = await f.evaluate(() => window.tournee.motDicte())
      verif(mot, 'aucun mot dicté')
      verif(!(await f.evaluate((m) => new RegExp(`(^|[^\\p{L}])${m}([^\\p{L}]|$)`, 'u').test(document.querySelector('.annexe.ecrire').innerText.toLowerCase().replace('écris le mot sur l’étiquette.', '')), mot)), `le mot « ${mot} » est écrit sur l'écran`)
      const r = await f.evaluate(() => { const b = document.querySelector('.annexe.ecrire'), q = b.getBoundingClientRect(); return { haut: q.top, bas: q.bottom, defile: b.scrollHeight > b.clientHeight + 1 } })
      verif(r.haut >= 0 && r.bas <= height && !r.defile, `le clavier ne tient pas dans l'écran : ${JSON.stringify(r)}`)
      return mot
    }
    // (Les touches de l'écran, comme au téléphone ; les signes rares sont derrière « â… ».)
    const taper = async (m) => { for (const c of m) await f.click(`.annexe.ecrire .touches [data-lettre="${c}"]`) }
    const id = (await etat()).colis[0]
    let mot = await ouvrir()
    if (!colisVus++) {
      await taper('zz')
      await f.click('.annexe.ecrire .vert')
      await p.waitForTimeout(400)
      await vue(`jour${jour}-${id}-erreur`)
      await f.click('.annexe.ecrire .annexe-sortie')
      verif((await attendre((x) => x.pret || x.boutons.includes('colis'), 'après « Arrêter »')).colis[0] === id, 'le colis arrêté n’attend plus')
      const encore = await ouvrir()
      verif(encore === mot, `le mot a changé : ${mot}, ${encore}`)
    }
    await vue(`jour${jour}-${id}-dictee`)
    await taper(mot)
    await f.click('.annexe.ecrire .vert')
    await p.waitForTimeout(300)
    await f.click('.annexe.ecrire .vert')
    await attendre((x) => !x.colis.includes(id) && x.etiquettes.includes(mot), `${id} : « ${mot} » sur l'étiquette`)
    await vue(`jour${jour}-${id}-fait`)
    total++
    console.log(`✓ jour ${jour}, ${id} : « ${mot} »${auToucher ? ' (touché)' : ''}`)
  }

  let total = 0
  try {
    await p.goto(s.base + 'lien.json')
    await p.evaluate(([h, j]) => { localStorage.setItem('plume.aventure.reprise.essai', h); localStorage.setItem('plume.save', j) }, [HISTOIRE, JEU])
    await p.goto(s.base + 'jouer.html#vite=8&muet&sans-relance' + SEULS)
    await p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 90000 })
    verif((await p.$$eval('#carte button', (x) => x.map((y) => y.textContent))).includes('📬 Le courrier du jour'), 'le bouton du courrier manque')
    await vue('accueil')
    await p.click('text=📬 Le courrier du jour', { force: true })
    let repris = false
    const fin = async () => { verif(!fautes.length, fautes.join(' | ')); console.log(`OK : ${total} courrier, ${k} captures dans ${captures}`); await b.close(); process.exit() }
    let dernier = 0, i = 0
    // À chaque tour, le courrier qui vient d'abord, comme l'enfant ; le lundi, un mot du mardi se garde pour le lendemain.
    for (;;) {
      await cadre()
      // (Rentré à la poste par un petit mot fait là : la question « Encore du courrier ? » est déjà posée.)
      let e = await attendre((x) => (x.pret || x.boutons.includes('fini')) && x.noir === 0, 'la main à l’enfant')
      const jour = e.jour, lettres = e.sacoche.filter((o) => o.startsWith('courrier.')).map((o) => o.slice(9)).sort((x, y) => rang(x, e.semaine) - rang(y, e.semaine))
      if (jour !== dernier) {
        dernier = jour
        i = 0
        verif(!e.sacoche.length || e.colis.length <= 1, `trop de colis à la fois : ${e.colis}`)
        if (jour === 1 && !SEULS) verif(lettres.length + e.colis.length === 3 && !lettres.some((x) => MARDI.includes(x)), `jour 1 : ${lettres}`)
        await vue(`jour${jour}-recu`)
        if (!e.choisie) verif(!e.ouverts.some((x) => x.startsWith('jouer:') && !x.startsWith('jouer:etiqueter.')), 'une lettre pas encore lue se donne déjà')
      }
      if (lettres.length && jour % 2 && e.pret && e.lieu === 'village.poste' && e.colis.length) { await ecrireColis(jour, true); if (SEULS && total === TOTAL) await fin(); continue }
      if (lettres.length) {
        const id = lettres[0], qui = POUR[id], l = `courrier.${id}`
        if (MOTS[id]) {
          const suite = await petitMot(id, l, jour)
          if (suite === true) { verif(!fautes.length, fautes.join(' | ')); console.log('OK : gardé pour demain'); await b.close(); process.exit() }
          // Le mardi matin, d'abord à la poste : Barnabé donne le courrier de ce jour-là.
          if (suite === 'demain') { if ((await etat()).lieu !== 'village.poste') await aller('village.poste'); continue }
          total++
          if (SEULS && total === TOTAL) await fin()
          continue
        }
        const texte = await lire(l)
        await vue(`jour${jour}-lire-${id}`)
        await fermer()
        // La première lettre, d'abord chez quelqu'un d'autre : elle revient, rien n'est perdu.
        if (i++ === 0) {
          const faux = qui === 'barnabe' ? 'capitaine' : 'barnabe'
          await aller(LIEU[faux])
          await donnerA(id, faux)
          await attendre((x) => x.bulle, 'le refus dit')
          await vue(`jour${jour}-refus-${faux}`)
          e = await pret()
          verif(e.sacoche.includes(l) && e.choisie === l, 'la lettre refusée n’est plus en main')
        }
        await aller(LIEU[qui])
        if (jour === 1 && !repris && !SEULS) {
          // Recharger la page au milieu : la journée reprend, les deux autres sauvegardes n'ont pas bougé.
          repris = true
          await p.reload()
          await p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 90000 })
          await p.click('text=📬 Le courrier du jour', { force: true })
          await cadre()
          e = await pret()
          verif(e.lieu === LIEU[qui] && e.sacoche.includes(l) && e.lues.includes(l), `reprise : ${JSON.stringify([e.lieu, e.sacoche, e.lues])}`)
          await lire(l)
          await fermer()
        }
        if (qui === 'milo') {
          // Par sa boîte aux lettres : on lit le nom, puis on y glisse la lettre.
          await toucher('lire:milo')
          await attendre((x) => x.boite?.glisser, 'glisser la lettre')
          await vue(`jour${jour}-boite`)
          await f.click('#boite-glisser')
        } else {
          // Au fond de la rue, Hector passe devant eux : on s'approche d'abord, avec la flèche, comme l'enfant.
          if (qui === 'mila') for (let j = 0; j < 2 && !(await f.isDisabled('#longer-g')); j++) { await f.click('#longer-g'); await p.waitForTimeout(700) }
          await donnerA(id, qui)
        }
        await attendre((x) => !x.sacoche.includes(l), `${id} remise`)
        await attendre((x) => x.bulle, 'le merci dit')
        verif(!(await f.$(`#sacoche [data-lettre="${l}"]`)), 'la lettre remise se voit encore dans la sacoche')
        await vue(`jour${jour}-merci-${qui}`)
        total++
        console.log(`✓ jour ${jour}, ${id} → ${qui} : ${texte.slice(0, 40)}…`)
        if (SEULS && total === TOTAL) await fin()
        continue
      }
      if ((await etat()).lieu !== 'village.poste') { await pret(); await aller('village.poste').catch(async (x) => { if ((await etat()).lieu !== 'village.poste') throw x }) }
      e = await attendre((x) => x.boutons.includes('fini'), 'le choix de la fin')
      if (e.boutons.includes('colis')) { await ecrireColis(jour, false); if (SEULS && total === TOTAL) await fin(); continue }
      await vue(`jour${jour}-fin`)
      const encore = e.boutons.includes('encore')
      verif(encore === total < TOTAL, `« encore » : ${encore} au jour ${jour}, ${total} faits`)
      await f.click(`#choix-ecrit button[data-choix="${encore ? 'encore' : 'fini'}"]`)
      if (!encore) break
      await attendre((x) => x.jour > jour, 'le lendemain')
    }
    await p.waitForFunction(() => window.prologue.etat().fin, null, { timeout: 30000 })
    await vue('a-bientot')
    const g = await p.evaluate(() => [localStorage.getItem('plume.aventure.reprise.essai'), localStorage.getItem('plume.save'), !!localStorage.getItem('plume.aventure.courrier.essai')])
    verif(g[0] === HISTOIRE && g[1] === JEU && g[2], 'une autre sauvegarde a changé')
    verif(total === TOTAL, `${total} lettres remises`)
    // Revenir : l'histoire est toujours là ; et le courrier, sans lettre qui attend, le dit et se quitte.
    await p.click('text=▶ Continuer l’histoire')
    await p.waitForFunction(() => window.prologue?.etat().page?.startsWith('pont.html') && window.prologue.etat().pret, null, { timeout: 90000 })
    await p.click('text=📬 Le courrier du jour', { force: true })
    await cadre()
    const e = await attendre((x) => x.boutons.includes('fini'), 'plus de courrier : le dire et pouvoir finir')
    verif(!e.boutons.includes('encore') && e.jour > 1, 'il ne devrait plus rien rester')
    await vue('plus-rien')
    verif(!fautes.length, fautes.join(' | '))
    console.log(`OK : ${total} lettres, ${k} captures dans ${captures}`)
  } catch (x) { await vue('echec').catch(() => {}); console.error('✗', x.message); process.exitCode = 1 }
  await b.close()
  process.exit()
})()
