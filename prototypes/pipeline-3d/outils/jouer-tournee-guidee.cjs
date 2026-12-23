// Le robot qui se laisse guider (Jérémie, 23/12 : le début de la tournée pas à pas). Il ne sait rien de l'histoire : il va
// où Plume dit d'aller (le but du moment, tournee.etat().but), distribue les lettres de la rue, et ne prend que les deux
// lettres du mot de Margot (le banc, le port). Il passe à côté de l'arbre, de la fenêtre et du filet : la tournée doit
// se finir quand même. Il vérifie aussi, sur la place, que Plume redit le but puis ses choix à qui ne touche à rien,
// et qu'elle ne redit pas le même but à chaque lieu traversé.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-tournee-guidee.cjs [--captures dossier] [--taille 1280x720 | --pixel7] [--vite 6]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/tournee-guidee')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })
const BOITES = { 'lettre.l1': 'mila', 'lettre.l2': 'lucien', 'lettre.l3': 'hector', 'lettre.l4': 'milo' }
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const verif = (c, m) => { if (!c) throw new Error(m) }
  const etat = () => p.evaluate(() => window.tournee.etat())
  const pret = async () => {
    await p.waitForFunction(() => window.tournee && window.tournee.etat().pret, null, { timeout: 240000 })
    verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
    return etat()
  }
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const dit = (x) => p.waitForFunction((t) => window.tournee.etat().journal.some((l) => l.includes(t)), x, { timeout: 60000 }).catch(() => { throw new Error(`jamais dit : « ${x} »`) })
  const ou = async (vers) => {
    for (let k = 0; k < 40; k++) {
      // (Une lettre choisie rapproche la caméra : on touche quand l'image ne bouge plus, comme l'enfant.)
      const o = await p.evaluate((x) => window.tournee.ou(x), vers)
      await p.waitForTimeout(250)
      const o2 = await p.evaluate((x) => window.tournee.ou(x), vers)
      if (o && o2 && Math.hypot(o.x - o2.x, o.y - o2.y) < 1) return o2
      if (o || o2) continue
      const fl = k % 12 < 6 ? '#longer-d' : '#longer-g'
      if (await p.$eval(fl, (x) => !x.hidden && !x.disabled).catch(() => false)) await p.click(fl)
      await p.waitForTimeout(700)
    }
    throw new Error(`${vers} n'est pas dans l'écran`)
  }
  const toucher = async (vers) => {
    await pret()
    await p.waitForTimeout(400)
    const o = await ou(vers)
    await p.mouse.click(o.x, o.y)
    await p.waitForFunction(() => !window.tournee.etat().pret, null, { timeout: 8000 })
    return pret()
  }
  await p.goto('file://' + path.resolve(__dirname, '../dist-tournee/tournee.html') + `#vite=${val('--vite', '6')}&muet&sans-annexes`)
  await p.waitForFunction(() => window.tournee && window.tournee.etat().lecture, null, { timeout: 240000 })
  await p.click('#continuer', { force: true })
  const etapes = []
  let attendu = false, attenduRue = false
  for (let k = 0; k < 40; k++) {
    let e = await pret()
    if (e.enCours === 'tournee-finie') break
    const { but, lieu } = e
    verif(but, `${lieu} : aucun but, l'enfant ne sait pas quoi faire`)
    etapes.push(`${lieu} → ${but.cle}`)
    console.log(`${lieu} : « ${but.texte} »`)
    // La première fois sur la place : l'enfant ne touche à rien ; le but se redit, puis les choix.
    if (lieu === 'village.place' && !attendu) {
      attendu = true
      await dit('je vois des boîtes aux lettres')
      await capture('place-boites-aux-lettres')
      await p.waitForFunction(() => window.tournee.etat().journal.filter((l) => l.includes('je vois des boîtes aux lettres')).length > 1, null, { timeout: 60000 })
      await dit('D’ici, je peux aller')
      await capture('place-les-choix')
      e = await pret()
    }
    if (lieu === 'village.rue-de-mirabou' && but.cle === 'V5') {
      // La première fois dans la rue : il ne touche à rien ; Plume redit de toucher une boîte pour lire son nom.
      if (!attenduRue) {
        attenduRue = true
        await p.waitForFunction(() => window.tournee.etat().journal.filter((l) => l.includes('Touche une boîte pour lire son nom')).length > 1, null, { timeout: 90000 }).catch(() => { throw new Error('la rue : « Touche une boîte pour lire son nom » pas redit') })
        // Le geste à faire est la dernière chose dite en arrivant (la sacoche avant).
        const j = (await etat()).journal, rang = (t) => j.findIndex((l) => l.includes(t))
        verif(rang('dans ma sacoche. Touche une lettre') >= 0 && rang('dans ma sacoche. Touche une lettre') < rang('Touche une boîte'), 'la rue : « Touche une boîte » recouvert par la phrase de la sacoche')
        await capture('rue-toucher-une-boite')
        e = await pret()
      }
      const l = Object.keys(BOITES).find((x) => e.sacoche.includes(x))
      const s = await p.evaluate((x) => window.tournee.lettre(x), l)
      await p.mouse.click(s.x, s.y)
      await p.waitForFunction((x) => window.tournee.etat().choisie === x, l, { timeout: 5000 })
      const o = await ou(`lire:${BOITES[l]}`)
      await p.mouse.click(o.x, o.y)
      await p.waitForFunction((x) => window.tournee.etat().boite?.lue === x, BOITES[l], { timeout: 15000 })
      await p.waitForTimeout(400)
      await p.click('#boite-glisser')
      await p.waitForFunction((x) => !window.tournee.etat().sacoche.includes(x), l, { timeout: 30000 })
      continue
    }
    if (but.mot && lieu === 'village.place') { await capture('mot-de-margot'); await toucher('jouer:lettre-sous-le-banc'); continue }
    if (but.cle === 'V14a') {
      await toucher('jouer:lettre-des-caisses')
      // Le but dit une fois, il se promène au bout du quai et revient : Plume attend avant de le redire (Jérémie, 23/12).
      const RETOUR = 'une lettre pour quelqu’un de la poste'
      const fois = async () => (await etat()).journal.filter((l) => l.includes(RETOUR)).length
      await dit(RETOUR)
      const avant = await fois()
      await toucher('port.bout-du-quai')
      await p.waitForTimeout(5000)
      verif(await fois() === avant, 'bout du quai : le but redit dès l’arrivée')
      await p.waitForFunction(([t, k]) => window.tournee.etat().journal.filter((l) => l.includes(t)).length > k, [RETOUR, avant], { timeout: 40000 }).catch(() => { throw new Error('bout du quai : le but jamais redit à qui s’arrête') })
      for (const vers of ['port.quai', 'village.place']) {
        await toucher(vers)
        await p.waitForTimeout(5000)
        verif(await fois() === avant + 1, `${vers} : le but redit alors que l’enfant y va`)
      }
      continue
    }
    if (but.cle === 'V5b.village.poste') { await toucher('jouer:remettre.l7'); continue }
    verif(but.vers && e.ouverts.includes(but.vers), `${lieu} : Plume envoie vers « ${but.vers} », qui n'est pas ouvert`)
    await toucher(but.vers)
    await capture(`arrivee-${but.vers.split('.')[1]}`)
  }
  const e = await etat()
  console.log(etapes.join('\n'))
  verif(e.enCours === 'tournee-finie', 'la tournée ne se finit pas en suivant Plume')
  verif(!['lettre-du-tilleul', 'lettre-de-la-fenetre', 'lettre-du-filet'].some((m) => e.joues.includes(m)), 'une lettre facultative a été prise')
  for (const x of ['quelque chose dans l’arbre', 'rebord de la fenêtre de la boulangerie']) verif(e.journal.some((l) => l.includes(x)), `indice jamais dit : « ${x} »`)
  await capture('tournee-finie')
  console.log(`OK, ${etapes.length} étapes, ${n} captures dans ${dossier}`)
  await b.close()
})().catch((err) => { console.error(err); process.exit(1) })
