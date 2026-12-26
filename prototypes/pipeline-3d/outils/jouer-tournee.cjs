// Le robot des déplacements (lot N) : il ouvre la page construite (dist-tournee/tournee.html) dans un vrai navigateur
// et se promène EN TOUCHANT L'ÉCRAN là où la porte, le bras du poteau, le chemin ou le bateau sont dessinés (aucun
// appel direct au moteur). Il vérifie à chaque pas : ce qui se touche est ce que le moteur ouvre (monde.ts), un rond doré sur
// chaque chemin et rien d'autre, le survol de la souris éclaire, Plume arrive dans le bon lieu, aucune erreur. Puis le soir : l'heure de dormir,
// l'auberge trouvée sur la place, Rosalie qui accueille, le matin. Dans chaque lieu qui a des farces (lot F0), il les touche toutes
// (outils/farces-robot.cjs). Captures dans le dossier donné.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-tournee.cjs [--captures dossier] [--taille 1280x720 | --pixel7 (couché)] [--vite 4] [--soir]
const { devices } = require('playwright')
const { args, val, lancerNavigateur } = require('./robot.cjs')
const path = require('node:path')
const fs = require('node:fs')
const { toucherLesFarces } = require('./farces-robot.cjs')

const dossier = val('--captures', '/tmp/tournee-captures')
const mobile = args.includes('--pixel7')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })
// `--soir` : seulement la fin du prologue (la casquette, l'auberge).
const TOUR = args.includes('--soir') ? [] : [
  'village.place', 'port.quai', 'port.bout-du-quai', 'port.quai', 'port.ponton', 'port.quai', 'village.place',
  'village.rue-de-mirabou', 'village.place', 'village.boulangerie', 'village.place', 'dormir', 'village.poste',
]

;(async () => {
  const b = await lancerNavigateur()
  // --pixel7 : le téléphone couché (on joue ainsi : debout, la place est trop large, la page demande de le tourner).
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./sonde.cjs')(p, 'tournee')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const url = require('./heros.cjs').adresse('tournee', path.join(__dirname, '../dist-tournee/tournee.html')) + '#vite=' + val('--vite', '4') + '&muet&sans-annexes'
  let n = 0
  const capture = async (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.tournee.etat())
  const pret = () => p.waitForFunction(() => window.tournee && window.tournee.etat().pret, null, { timeout: 180000 })
  const bilan = []
  const verifier = async (lieu) => {
    const e = await etat()
    if (lieu && e.lieu !== lieu) throw new Error(`attendu ${lieu}, le moteur est à ${e.lieu}`)
    if (e.decor !== e.lieu) throw new Error(`l'image montre ${e.decor}, le moteur est à ${e.lieu}`)
    // Dormir est toujours permis par le moteur, mais ne se touche que là où il y a un lit (l'auberge, sur la place).
    const fiches = e.fiches.filter((v) => v !== 'dormir' || e.lieu === 'village.place')
    const manque = fiches.filter((v) => !e.ouverts.includes(v)), deTrop = e.ouverts.filter((v) => !e.fiches.includes(v))
    if (manque.length || deTrop.length) throw new Error(`${e.lieu} : le moteur ouvre ${e.fiches}, l'image montre ${e.ouverts}`)
    // Les chemins se voient (Jérémie, 23/12), chacun son rond doré ; rien d'autre n'est désigné au repos.
    const chemins = e.ouverts.filter((v) => /^[a-z-]+\.[a-z-]+$/.test(v))
    // (à la souris, ils ne sont là que par moments : on les lit à l'instant où ils se montrent)
    const ronds = await p.waitForFunction((n) => { const r = window.tournee.reperes(); return r.length === n && r }, chemins.length, { timeout: 20000 }).then((r) => r.jsonValue(), () => [])
    if (ronds.map((r) => r.vers).sort().join() !== [...chemins].sort().join()) throw new Error(`${e.lieu} : chemins ${chemins}, ronds ${ronds.map((r) => r.vers)}`)
    const l = await p.evaluate(() => window.tournee.lueurs())
    if (l.v) throw new Error(`${e.lieu} : quelque chose d'autre brille au repos (${l.v})`)
    if (!mobile) {
      const o = await p.evaluate((x) => window.tournee.ou(x), e.ouverts[0])
      await p.mouse.move(o.x, o.y)
      await p.waitForTimeout(100)
      // Une zone s'éclaire (lueur) ; un objet nommé (le poteau du quai) s'éclaire par sa matière : le curseur dit les deux.
      const s = await p.evaluate(() => document.querySelector('#vue').style.cursor)
      if (s !== 'pointer') throw new Error(`${e.lieu} : le survol de « ${e.ouverts[0]} » ne l'éclaire pas`)
      // Un chemin survolé montre son rond, et le sol ne s'éclaire pas en plus (Jérémie, 23/12 : « Bizarre les doubles cercles »).
      if (chemins.includes(e.ouverts[0])) {
        await p.waitForFunction((v) => window.tournee.reperes().some((r) => r.vers === v), e.ouverts[0], { timeout: 5000 }).catch(() => { throw new Error(`${e.lieu} : « ${e.ouverts[0]} » survolé n'a pas son rond`) })
        const sol = await p.evaluate(() => window.tournee.lueurs())
        if (e.lieu === 'village.rue-de-mirabou' && sol.v) throw new Error(`${e.lieu} : le sol s'éclaire en plus du rond (${sol.v})`)
      }
      await p.mouse.move(2, 2)
    }
    return e
  }
  const toucher = async (vers) => {
    await p.waitForTimeout(500)
    const o = await p.evaluate((x) => window.tournee.ou(x), vers)
    if (!o) throw new Error(`${vers} n'est pas dans l'écran`)
    await p.mouse.click(o.x, o.y)
    await p.waitForFunction(() => !window.tournee.etat().pret, null, { timeout: 5000 })
  }

  // La place vit (lot H, place-vie.ts ; perdu une fois, Jérémie 21/12) : la fontaine coule, les moineaux picorent et
  // s'envolent quand on les touche, le chat couché sur le banc fait sa toilette quand on le touche, lui et pas le banc.
  const placeVivante = async () => {
    const T = (f, a) => p.evaluate(f, a)
    const e0 = await etat()
    const vie = await T(() => window.tournee.vie())
    for (const n of ['moineau.0', 'moineau.1', 'moineau.2', 'chat', 'girouette']) if (!vie.noms.includes(n)) throw new Error(`place : « ${n} » ne se touche pas (${vie.noms})`)
    await T(() => window.tournee.figer())
    // Sur 3 s (un moineau picore par moments : on regarde plusieurs instants).
    const vu = () => T(() => ({ rond: window.tournee.ouObjetVie('rond.0'), m: window.tournee.ouObjetVie('moineau.1'), q: window.tournee.ouObjetVie('chat.queue') }))
    const avant = await vu()
    let fontaine = false, queue = false, picore = false
    for (let k = 0; k < 10; k++) {
      await T(() => window.tournee.avancer(0.3))
      const apres = await vu()
      fontaine ||= Math.abs(apres.rond.s - avant.rond.s) > 1e-3
      queue ||= Math.abs(apres.q.r[1] - avant.q.r[1]) > 1e-3
      picore ||= JSON.stringify(apres.m) !== JSON.stringify(avant.m)
    }
    if (!fontaine) throw new Error('place : la fontaine ne bouge pas (rond.0)')
    if (!queue) throw new Error('place : la queue du chat ne bat pas')
    if (!picore) throw new Error('place : le moineau ne picore pas')
    await T(() => window.tournee.reprendre())
    // Toucher un moineau à l'écran : la bande s'envole (il monte), le moteur n'a rien vu.
    // Un moineau visible (sur un téléphone couché, la barre du bas peut en cacher : on touche celui qu'on voit).
    const libre = async (n) => T((n) => { const o = window.tournee.ouVie(n); return o && document.elementFromPoint(o.x, o.y)?.id === 'vue' ? o : null }, n)
    let oiseau = null
    for (const n of ['moineau.1', 'moineau.0', 'moineau.2']) if (!oiseau && (await libre(n))) oiseau = n
    if (!oiseau) throw new Error('place : aucun moineau à toucher dans l\'écran')
    for (const nom of [oiseau, 'chat']) {
      const o = await libre(nom)
      if (!o) throw new Error(`place : « ${nom} » n'est pas dans l'écran (ou sous la barre)`)
      const y0 = (await T((n) => window.tournee.ouObjetVie(n), oiseau)).p[1]
      await p.mouse.click(o.x, o.y)
      await T(() => window.tournee.figer())
      const v = await T(() => window.tournee.vie())
      if (!v.jouees.includes(nom)) throw new Error(`place : toucher « ${nom} » ne le fait pas partir (${v.jouees})`)
      if (nom.startsWith('moineau')) {
        await T(() => window.tournee.avancer(0.3))
        const y = (await T((n) => window.tournee.ouObjetVie(n), oiseau)).p[1]
        if (y < y0 + 0.3) throw new Error(`place : le moineau touché ne s'envole pas (${y0.toFixed(2)} → ${y.toFixed(2)})`)
      } else {
        await T(() => window.tournee.avancer(1.5))
        const c = await T(() => window.tournee.ouObjetVie('chat'))
        if (c.r[2] < 0.3) throw new Error('place : le chat touché ne se redresse pas')
      }
      const e = await etat()
      if (e.lieu !== e0.lieu || !e.pret || e.journal.length !== e0.journal.length + 1) throw new Error(`place : toucher « ${nom} » a joué autre chose (${e.journal.slice(-2)})`)
      e0.journal.push('')
      await capture(`place-${nom}`)
      await T(() => window.tournee.reprendre())
    }
    bilan.push('place vivante : fontaine, queue du chat, moineaux qui picorent ; moineau touché → la bande s\'envole ; chat touché → toilette (pas le banc)')
  }

  await require('./heros.cjs').choisir(p)

  await p.goto(url + '&lieu=village.poste')   // une partie neuve menée à la poste (la tournée jouable commence, elle, par la fin du tri)
  await pret()
  let e = await verifier('village.poste')
  await capture('poste')
  bilan.push(`poste : ${e.ouverts.join(', ')} ; un rond par chemin, rien d'autre ne brille, le survol éclaire`)
  const farcesVues = new Set()
  for (const vers of TOUR) {
    const de = e.lieu
    await toucher(vers)
    await p.waitForTimeout(400)
    await capture(`${de.split('.')[1]}-part-${vers.split('.').pop()}`)
    await pret()
    e = await verifier(vers === 'dormir' ? 'village.place' : vers)
    await capture(e.lieu.split('.')[1] + (vers === 'dormir' ? '-lendemain' : ''))
    if (de === 'village.poste' && vers === 'village.place') await placeVivante()
    bilan.push(`${de} → ${vers} : ${e.lieu} (jour ${e.jour}, ${e.moment}) ; touchable : ${e.ouverts.join(', ')}`)
    // Les farces (lot F0) : la première fois dans un lieu qui en a, chacune se touche, part, et ne déplace rien d'utile ;
    // puis la navigation marche toujours (le pas suivant du tour).
    if (!farcesVues.has(e.lieu) && (await p.evaluate(() => window.tournee.farces().noms.length))) {
      farcesVues.add(e.lieu)
      // Le ponton partage le décor du quai (lot F1) : ses farces sont hors de son plan, aucune n'y est attendue.
      bilan.push(await toucherLesFarces(p, 'tournee', { mobile, capture, lieu: e.lieu.split('.')[1], minimum: e.lieu === 'port.ponton' ? 0 : 1 }))
      await p.waitForTimeout(1500)
    }
  }

  // La fin du prologue : la casquette, puis l'auberge.
  await p.goto(url + '&choix')
  await p.reload()
  await pret()
  e = await etat()
  // Barnabé demande d'ouvrir le tiroir (la casquette) : on le touche, puis viennent ses mots.
  if (e.enCours !== 'fin-du-prologue' || !e.ouverts.includes('jouer:fin-du-prologue')) throw new Error(`tiroir de la casquette : ${JSON.stringify(e)}`)
  await capture('tiroir-de-la-casquette')
  // La casquette passe de main en main sans jamais entrer dans une tête (Jérémie, 22/12), jusqu'à ce que Barnabé la pose.
  await p.evaluate(() => { const w = window; w.pireTete = { cm: 0, vues: 0 }; w.suiviTete = setInterval(() => { const c = w.tournee.casquette(); if (c?.pose && c.chapeau && c.chapeau !== 'casquette') w.pireTete.chapeau = c.chapeau; if (!c || c.pose) return; w.pireTete.vues++; if (c.cm > w.pireTete.cm) Object.assign(w.pireTete, c) }, 60) })
  await toucher('jouer:fin-du-prologue')
  await pret()
  e = await etat()
  const tete = await p.evaluate(() => { clearInterval(window.suiviTete); return window.pireTete })
  if (!tete.vues || tete.cm > 1) throw new Error(`casquette : elle entre de ${tete.cm} cm dans ${tete.qui} (${tete.vues} images vues)`)
  // Un chapeau du vestiaire est ôté d'abord (Jérémie, 26/12) ; à essayer avec HEROS=plume TENUE=tophat:noir.
  if (tete.chapeau) throw new Error(`casquette : posée par-dessus « ${tete.chapeau} »`)
  bilan.push(`casquette : jamais dans une tête (au pire ${tete.cm} cm, ${tete.vues} images)`)
  bilan.push(`casquette : tiroir touché, ${e.journal.filter((l) => l.startsWith('Barnabé')).length} répliques de Barnabé`)
  // Plus de choix (Jérémie, 23/12) : il est l'heure de dormir. On sort par la porte ; sur la place, seule l'auberge s'ouvre.
  if (e.ouverts.join() !== 'village.place' || (e.boutons ?? []).length) throw new Error(`le soir, à la poste : ${JSON.stringify(e)}`)
  await capture('heure-de-dormir')
  await toucher('village.place')
  await pret()
  e = await etat()
  if (e.lieu !== 'village.place' || e.moment !== 'soir' || e.ouverts.join() !== 'jouer:a-l-auberge') throw new Error(`le soir, sur la place : ${JSON.stringify(e)}`)
  await capture('soir-sur-la-place')
  // Un autre chemin : Plume dit qu'il est tard, et l'on reste là.
  for (const vers of ['port.quai', 'village.rue-de-mirabou']) {
    await p.waitForFunction(() => window.tournee.etat().pret && !window.tournee.parle(), null, { timeout: 30000 })
    const x = await p.evaluate((v) => window.tournee.ouFerme(v), vers)
    const avant = (await etat()).journal.filter((l) => l.includes('Il est tard')).length
    await p.mouse.click(x.x, x.y)
    await p.waitForTimeout(500)
    e = await etat()
    if (e.lieu !== 'village.place' || e.journal.filter((l) => l.includes('Il est tard')).length <= avant) throw new Error(`le soir, toucher ${vers} : ${e.journal.slice(-3)}`)
  }
  await toucher('jouer:a-l-auberge')
  await p.waitForFunction(() => window.tournee.etat().journal.some((l) => l.includes(' : Bonsoir !')), null, { timeout: 60000 })
  await capture('suzette-accueille')
  await p.waitForFunction(() => window.tournee.etat().jour === 2 && window.tournee.etat().pret, null, { timeout: 60000 })
  e = await verifier('village.place')
  if (e.moment !== 'matin') throw new Error(`après l'auberge : ${e.moment}`)
  await capture('le-lendemain')
  bilan.push('le soir : la porte, la place (seule l\'auberge s\'ouvre, les autres chemins attendent demain), Suzette accueille, puis le matin')
  if (fautes.length) throw new Error('erreurs dans la page : ' + fautes.join(' | '))
  console.log(bilan.join('\n'))
  console.log(`OK, ${n} captures dans ${dossier}`)
  await b.close()
})().catch((err) => { console.error(err); process.exit(1) })
