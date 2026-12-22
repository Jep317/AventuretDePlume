// Le robot des déplacements (lot N) : il ouvre la page construite (dist-tournee/tournee.html) dans un vrai navigateur
// et se promène EN TOUCHANT L'ÉCRAN là où la porte, le bras du poteau, le chemin ou le bateau sont dessinés (aucun
// appel direct au moteur). Il vérifie à chaque pas : ce qui se touche est ce que le moteur ouvre (monde.ts), rien ne
// brille au repos et le survol de la souris éclaire, Plume arrive dans le bon lieu, aucune erreur. Puis « le choix du soir » : les deux options dans
// l'image, « se promener » touché, arrivée sur la place. Dans chaque lieu qui a des farces (lot F0), il les touche toutes
// (outils/farces-robot.cjs). Captures dans le dossier donné.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-tournee.cjs [--captures dossier] [--taille 1280x720 | --pixel7 (couché)] [--vite 4]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const { toucherLesFarces } = require('./farces-robot.cjs')

const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/tournee-captures')
const mobile = args.includes('--pixel7')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })
const TOUR = [
  'village.place', 'port.quai', 'port.bout-du-quai', 'port.quai', 'port.ponton', 'port.quai', 'village.place',
  'village.rue-de-mirabou', 'village.place', 'village.boulangerie', 'village.place', 'dormir', 'village.poste',
]

;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  // --pixel7 : le téléphone couché (on joue ainsi : debout, la place est trop large, la page demande de le tourner).
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const url = 'file://' + path.resolve(__dirname, '../dist-tournee/tournee.html') + '#vite=' + val('--vite', '4') + '&muet'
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
    // Rien n'est désigné au repos (Jérémie, 21/12 : pas de doigt, pas de lueur) ; à la souris, ce qu'on survole s'éclaire.
    const l = await p.evaluate(() => window.tournee.lueurs())
    if (l.v) throw new Error(`${e.lieu} : quelque chose brille au repos (${l.v})`)
    if (!mobile) {
      const o = await p.evaluate((x) => window.tournee.ou(x), e.ouverts[0])
      await p.mouse.move(o.x, o.y)
      await p.waitForTimeout(100)
      // Une zone s'éclaire (lueur) ; un objet nommé (le poteau du quai) s'éclaire par sa matière : le curseur dit les deux.
      const s = await p.evaluate(() => document.querySelector('#vue').style.cursor)
      if (s !== 'pointer') throw new Error(`${e.lieu} : le survol de « ${e.ouverts[0]} » ne l'éclaire pas`)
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

  await p.goto(url + '&lieu=village.poste')   // une partie neuve menée à la poste (la tournée jouable commence, elle, par la fin du tri)
  await pret()
  let e = await verifier('village.poste')
  await capture('poste')
  bilan.push(`poste : ${e.ouverts.join(', ')} ; rien ne brille au repos, le survol éclaire`)
  const farcesVues = new Set()
  for (const vers of TOUR) {
    const de = e.lieu
    await toucher(vers)
    await p.waitForTimeout(400)
    await capture(`${de.split('.')[1]}-part-${vers.split('.').pop()}`)
    await pret()
    e = await verifier(vers === 'dormir' ? 'village.place' : vers)
    await capture(e.lieu.split('.')[1] + (vers === 'dormir' ? '-lendemain' : ''))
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

  // Le choix du soir : à la poste, les deux options dans l'image.
  await p.goto(url + '&choix')
  await p.reload()
  await pret()
  e = await etat()
  if (e.enCours !== 'fin-du-prologue' || !e.ouverts.includes('option:dormir') || !e.ouverts.includes('option:se-promener')) throw new Error(`choix du soir : ${JSON.stringify(e)}`)
  await capture('choix-du-soir')
  bilan.push(`choix du soir : ${e.ouverts.join(', ')}`)
  await toucher('option:se-promener')
  await pret()
  e = await verifier('village.place')
  await capture('apres-le-choix')
  bilan.push(`se promener : ${e.lieu} ; le moteur dit le prologue ${e.journal.some((l) => l.includes('choix : se-promener')) ? 'fini' : '??'}`)
  if (fautes.length) throw new Error('erreurs dans la page : ' + fautes.join(' | '))
  console.log(bilan.join('\n'))
  console.log(`OK, ${n} captures dans ${dossier}`)
  await b.close()
})().catch((err) => { console.error(err); process.exit(1) })
