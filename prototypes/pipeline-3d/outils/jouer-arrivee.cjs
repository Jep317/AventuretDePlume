// Le robot du tableau jouable de l'arrivée au quai : il ouvre la page construite (dist-arrivee/arrivee.html) dans
// un vrai navigateur, laisse dérouler l'ouverture en mer (dialogue d'Ondine et Plume, une capture par réplique),
// puis le moteur (bateau, saut, Margot, la lettre sortie), attend que le
// texte de la lettre soit à l'écran, vérifie qu'il vient des fiches, TOUCHE « J'ai lu » comme l'enfant, et
// TOUCHE le chemin de la poste dans l'image (le panneau, la rue : pas de bouton), et attend la fin (le moteur a joué
// « arrivee » et propose la poste). Il prend des captures en route.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-arrivee.cjs [--captures dossier] [--taille 1280x720] [--version P1|P3|P5]
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const { toucherLesFarces } = require('./farces-robot.cjs')

const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/arrivee-captures')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
const version = val('--version', 'P1')
fs.mkdirSync(dossier, { recursive: true })

;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ viewport: { width: w, height: h } })
  await require('./sonde.cjs')(p, 'arrivee')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  await require('./heros.cjs').choisir(p)
  await p.goto(require('./heros.cjs').adresse('arrivee', path.join(__dirname, '../dist-arrivee/arrivee.html')) + `#vite=${val("--vite", "3")}&muet&version=${version}`)
  await p.waitForFunction(() => window.arrivee, null, { timeout: 120000 })
  let n = 0
  const capture = async (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.arrivee.etat())
  const bilan = []
  const e0 = await etat()
  if (e0.etape !== 'mer') throw new Error(`la page commence à « ${e0.etape} », pas en mer`)
  // L'ouverture en mer et le port : une capture à chaque réplique nouvelle (elle se voit dans la bulle).
  const vues = new Set()
  for (let i = 0; i < 600; i++) {
    const e = await etat()
    if (e.moment === 'arrivee' && e.pas === 'temps' && e.rang === 2) break
    if (e.lecture) break
    if (e.bulle && !vues.has(e.bulle)) {
      vues.add(e.bulle)
      await capture(`${e.etape}-${String(vues.size).padStart(2, '0')}`)
      bilan.push(`${e.etape} : ${e.parle ?? '?'} « ${e.bulle} »`)
    }
    await p.waitForTimeout(150)
  }
  if (![...vues].some((x) => x.startsWith('Terre en vue'))) throw new Error("l'ouverture en mer n'a pas été jouée (M1 jamais dit)")
  if (![...vues].some((x) => x.startsWith('Une nouvelle'))) throw new Error('Margot n\'a pas annoncé la nouvelle')
  await p.waitForFunction(() => window.arrivee.etat().lecture, null, { timeout: 60000 })
  await p.waitForTimeout(300)
  const e1 = await etat()
  if (!e1.lettreVisible) throw new Error('la lettre n\'est pas dans la main de Plume au moment de lire')
  if (!e1.texte) throw new Error('aucun texte à lire')
  await capture('lettre-a-lire')
  bilan.push(`lettre sortie et montrée ; texte (${version}) : « ${e1.texte} »`)
  if ((await p.isHidden('#reentendre')) && (await p.isHidden('#rappel'))) throw new Error('pas de bouton pour réentendre la consigne')
  await p.click('#continuer', { force: true })   // le bouton s'anime (il attend) : jamais « stable »
  // Après la lecture : Margot répond, Plume remercie, le coup de vent, Margot s'envole derrière les lettres (R8a), Plume la rappelle (R8b).
  for (let i = 0; i < 800 && !(await etat()).fin; i++) {
    const e = await etat()
    if (e.etape === 'chemin' && (await p.evaluate(() => window.arrivee.ouverts())).length) break
    if (e.bulle && !vues.has(e.bulle)) {
      vues.add(e.bulle)
      await capture(`apres-lecture-${String(vues.size).padStart(2, '0')}`)
      bilan.push(`${e.etape} : ${e.parle ?? '?'} « ${e.bulle} »`)
    }
    await p.waitForTimeout(150)
  }
  // La bulle de R8a peut passer entre deux coups d'œil (muet, accéléré) : le journal du moteur la garde.
  const dit = [...vues].join('\n') + (await p.evaluate(() => document.querySelector('#journal').textContent))
  if (!dit.includes('Oh ! Des lettres qui volent')) throw new Error("Margot n'a pas vu les lettres s'envoler (R8a)")
  // Aller à la poste : pas de bouton, l'enfant touche le chemin dans l'image (le panneau à l'enveloppe, la rue).
  await p.waitForFunction(() => window.arrivee.ouverts().length > 0, null, { timeout: 120000 })
  const ouverts = await p.evaluate(() => window.arrivee.ouverts())
  if (ouverts.join() !== 'village.place') throw new Error(`au quai, ce qui se touche : ${ouverts.join(', ')} (attendu : le chemin de la poste)`)
  await p.waitForTimeout(2500)
  await capture('chemin-de-la-poste')
  // Les farces du quai (lot F1) : quand plus personne ne parle, chacune se touche, part, et ne déplace rien d'utile.
  await p.waitForFunction(() => window.arrivee.farces().ouvertes, null, { timeout: 60000 })
  bilan.push(await toucherLesFarces(p, 'arrivee', { capture, minimum: 1, lieu: 'quai' }))
  await p.waitForTimeout(4000)
  const ou = await p.evaluate(() => window.arrivee.ecran('village.place'))
  if (!ou) throw new Error("le chemin de la poste n'est pas dans l'image")
  // Rien ne brille au repos ; à la souris, le survol éclaire et met la main.
  await p.mouse.move(ou.x, ou.y)
  await p.waitForTimeout(200)
  if (await p.evaluate(() => document.querySelector('#vue').style.cursor) !== 'pointer') throw new Error('pas de main au survol du chemin de la poste')
  await capture('chemin-survol')
  await p.mouse.click(ou.x, ou.y)
  bilan.push(`chemin de la poste touché en ${Math.round(ou.x)}, ${Math.round(ou.y)}`)
  await p.waitForFunction(() => window.arrivee.etat().fin, null, { timeout: 120000 })
  const e2 = await etat()
  if (!e2.joues.arrivee) throw new Error('le moteur n\'a pas compté l\'arrivée comme jouée')
  await capture('fin')
  bilan.push(`fin : moteur ${Object.keys(e2.joues).join(', ')}`)
  const journal = await p.evaluate(() => document.querySelector('#journal').textContent)
  await b.close()
  console.log(bilan.join('\n'))
  console.log('\nJournal du moteur :\n' + journal)
  if (fautes.length) { console.log('\nERREURS DE LA PAGE :\n' + fautes.join('\n')); process.exit(1) }
  console.log(`\nRobot : arrivée jouée jusqu'au bout. Captures : ${dossier}`)
})().catch((e) => { console.error(e); process.exit(1) })
