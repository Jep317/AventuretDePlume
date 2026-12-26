// Le robot du tableau jouable de la sacoche et du tri : il ouvre la page construite (dist-tri/tri.html) dans un vrai
// navigateur, attend que la page laisse toucher, et TOUCHE L'ÉCRAN là où la case est dessinée (pas
// d'appel direct au moteur). D'abord l'entrée de Plume (R9 dit depuis le seuil), puis la sacoche tendue : il la touche et attend qu'elle soit portée. Pour chaque lettre : d'abord une mauvaise case (pour voir l'aide), puis
// la bonne. Il vérifie que le moteur avance comme prévu et prend des captures.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-tri.cjs [--captures dossier] [--taille 1280x720] [--erreurs N] [--vite 3]
// HEROS=pistache devant la commande : une mascotte à la place de Plume (outils/heros.cjs).
const { val, lancerNavigateur } = require('./robot.cjs')
const path = require('node:path')
const fs = require('node:fs')
const { toucherLesFarces } = require('./farces-robot.cjs')
const { lisible } = require('./lire-de-pres.cjs')

const dossier = val('--captures', '/tmp/tri-captures')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
const erreurs = Number(val('--erreurs', '1'))
fs.mkdirSync(dossier, { recursive: true })

;(async () => {
  const b = await lancerNavigateur()
  const p = await b.newPage({ viewport: { width: w, height: h } })
  await require('./sonde.cjs')(p, 'tri')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const { adresse, choisir } = require('./heros.cjs')          // HEROS=pistache : une mascotte joue
  await choisir(p)
  await p.goto(adresse('tri', path.join(__dirname, '../dist-tri/tri.html')) + '#vite=' + val('--vite', '3') + '&muet')
  // Ce que la page dit et montre, relevé en route (le prologue vivant : répliques du moteur, cible qui brille ; plus de doigt).
  await p.waitForFunction(() => window.tri && window.tri.etat, null, { timeout: 120000 })
  await p.evaluate(() => { window.__vu = { bulles: [], brille: 0 }; setInterval(() => { const e = window.tri.etat(); if (e.bulle && window.__vu.bulles.at(-1) !== e.bulle) window.__vu.bulles.push(e.bulle); window.__vu.brille = Math.max(window.__vu.brille, e.brille) }, 40) })
  await p.waitForFunction(() => window.tri.etat().pret, null, { timeout: 120000 })
  let n = 0
  const capture = async (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const toucher = async (id) => {
    const o = await p.evaluate((x) => window.tri.ou(x), id)
    await p.mouse.click(o.x, o.y)
  }
  const bilan = []
  // Les farces de la poste (lot F1) : ouvertes seulement quand rien ne se passe (avant la sacoche, entre deux répliques).
  const ouvertes = await p.waitForFunction(() => window.tri.farces().ouvertes, null, { timeout: 30000 }).then(() => true, () => false)
  bilan.push(ouvertes ? await toucherLesFarces(p, 'tri', { minimum: 2, lieu: 'poste' }) : 'farces de la poste : fermées 30 s d\'affilée au début du tri (la sacoche, puis les cases : un geste guidé, un défi), comme voulu')
  // La sacoche : tendue, touchée, prise, portée.
  const e0 = await p.evaluate(() => window.tri.etat())
  if (e0.moment !== 'la-sacoche') throw new Error(`la page commence à « ${e0.moment} », pas à la sacoche`)
  await capture('sacoche-tendue')
  await toucher('sacoche')
  await p.waitForTimeout(150)
  await capture('sacoche-prise')
  await p.waitForFunction(() => window.tri.etat().sacochePortee, null, { timeout: 60000 })
  await capture('sacoche-portee')
  bilan.push('sacoche touchée, prise, portée')
  for (let lettre = 1; lettre <= 3; lettre++) {
    await p.waitForFunction(() => window.tri.etat().pret, null, { timeout: 60000 })
    const bonne = await p.evaluate(() => window.tri.bonne())
    const cases = await p.evaluate(() => window.tri.cases())
    bilan.push(await lisible(p, 'tri', 6, 'casier'))
    await capture(`lettre${lettre}-tenue`)
    // `--patience` : l'enfant attend ; le geste est dit, puis la consigne revient (src/tri.ts, relancerAuCasier).
    if (lettre === 1 && process.argv.includes('--patience')) {
      const dites = (t) => p.waitForFunction((x) => window.__vu.bulles.some((j) => j.includes(x)), t, { timeout: 90000 })
      await dites('Touche une case du casier')
      await p.waitForFunction(() => document.querySelector('#bulle').hidden)
      await p.waitForFunction(() => !document.querySelector('#bulle').hidden && document.querySelector('#bulle').textContent.includes('Lis les prénoms'), null, { timeout: 60000 })
      bilan.push('deux relances devant le casier : le geste, puis la consigne')
    }
    for (let k = 0; k < erreurs; k++) {
      const fausse = cases.find((c) => c !== bonne && !c.startsWith(bonne.slice(0, 2)))
      await toucher(fausse)
      await p.waitForFunction(() => window.tri.etat().pret, null, { timeout: 60000 })
      await lisible(p, 'tri', 6, 'casier après une erreur')
      const e = await p.evaluate(() => window.tri.etat())
      bilan.push(`lettre ${lettre} : case « ${fausse} » touchée, aides ${e.aides}`)
      await capture(`lettre${lettre}-aide${e.aides}`)
    }
    await toucher(bonne)
    await p.waitForTimeout(600)
    await capture(`lettre${lettre}-glisse`)
    await p.waitForFunction((k) => window.tri.etat().lettres >= k, lettre, { timeout: 60000 })
    bilan.push(`lettre ${lettre} : case « ${bonne} » touchée, lettre rangée`)
  }
  await p.waitForFunction(() => window.tri.etat().fin, null, { timeout: 60000 })
  await capture('fin')
  const fin = await p.evaluate(() => window.tri.etat())
  const vu = await p.evaluate(() => window.__vu)
  const attendues = ['Bonjour ! Il y a quelqu’un ?', 'Il me tend sa sacoche. Touche-la pour la prendre !', 'Lis les prénoms sur le casier. Touche la bonne case !', 'Bravo ! Oui, c’est là !', 'Et celle-ci ? Lis l’enveloppe.']
  const lisse = (t) => t.replace(/\s+/g, ' ')          // « ! » et « ? » tiennent au mot par une espace insécable
  const manquent = attendues.filter((t) => !vu.bulles.some((b) => lisse(b) === t))
  bilan.push(`répliques vues : ${vu.bulles.length} ; R9 à R12 ${manquent.length ? 'MANQUENT : ' + manquent.join(' | ') : 'toutes dites'} ; cible qui brille : ${vu.brille ? 'oui' : 'NON'}`)
  console.log(bilan.join('\n'))
  console.log('moments joués :', Object.keys(fin.joues).join(', '))
  console.log('erreurs de page :', fautes.length ? fautes : 'aucune')
  await b.close()
  const ok = ['la-sacoche', 'trier.l1', 'trier.l2', 'trier.l3'].every((m) => fin.joues[m]) && !fautes.length && !manquent.length && vu.brille > 0
  console.log(ok ? 'SACOCHE ET TRI JOUÉS DE BOUT EN BOUT' : 'ÉCHEC')
  process.exit(ok ? 0 : 1)
})()
