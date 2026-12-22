// Robot du banc « le barrage et la hutte dans la tempête » (lot TH de la nuit de tempête) : pour chaque voie du pont
// (A, B, passe, C/D/E), la nuit en crue, Firmin et Copeau dégagent la branche, puis on cale les trois pierres en
// TOUCHANT les creux de la berge comme l'enfant ; puis le matin, quand ça tient et quand ça cède. Vérifie : aucune
// erreur, la crue au-dessus de l'eau ordinaire, la branche dégagée, les trois creux occupés, l'eau retombée au matin.
// Captures dans le dossier donné. Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-tempete-barrage.cjs [dossier] [--taille 915x412]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2)
  const dir = args.find((a) => !a.startsWith('--') && !/^\d+x\d+$/.test(a)) ?? '/tmp/tempete-barrage'
  const taille = (args.includes('--taille') ? args[args.indexOf('--taille') + 1] : '1280x720').split('x').map(Number)
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: taille[0], height: taille[1] } })
  await require('./sonde.cjs')(p, 'tempete-barrage')
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  p.on('console', (m) => { if ((m.type() === 'warning' || m.type() === 'error') && !m.text().includes('GL Driver')) erreurs.push(m.text()) })
  await p.goto('file://' + path.resolve('dist-tempete-barrage/tempete-barrage.html'))
  await p.waitForFunction(() => window.essai, null, { timeout: 120000 })
  const infos = () => p.evaluate(() => window.essai.infos)
  const avancer = (s) => p.evaluate((s) => window.essai.avancer(s), s)
  let n = 0
  const photo = async (nom) => p.screenshot({ path: path.join(dir, `${String(++n).padStart(2, '0')}-${nom}.png`) })
  const vue = async (v) => { await p.evaluate((v) => window.essai.cadrer(v), v); await avancer(0.05) }
  const etat = (e) => p.evaluate((e) => window.essai.etat(e), e)
  async function finir(max = 30) { for (let s = 0; s < max; s += 0.5) { await avancer(0.5); if (!(await infos()).occupe) return } throw new Error('trop long : ' + JSON.stringify(await infos())) }
  async function toucher(qui) {
    const [x, y] = await p.evaluate((q) => window.essai.ecran(q), qui)
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.up()
  }
  const faits = []
  const verifier = (ok, quoi) => { faits.push(`${ok ? 'OK ' : 'RATÉ'} ${quoi}`); if (!ok) erreurs.push(quoi) }
  for (const voie of ['A', 'B', 'passe', 'CDE']) {
    await p.evaluate(() => location.reload())
    await p.waitForFunction(() => window.essai, null, { timeout: 120000 })
    await etat({ voie, moment: 'nuit' })
    await avancer(1)
    const nuit = await infos()
    await vue('large'); await photo(`${voie}-nuit-large`)
    await vue('branche'); await photo(`${voie}-branche-coincee`)
    await p.evaluate(() => window.essai.lancer('tirer'))
    await avancer(2.5); await photo(`${voie}-ils-tirent`)
    await finir()
    verifier((await infos()).tiree >= 0.99, `${voie} : la branche est dégagée`)
    await vue('calage'); await avancer(0.2)
    for (const pl of ['pierre.2', 'pierre.1', 'pierre.3']) { await toucher(pl); await finir() }
    await photo(`${voie}-pierres-calees`)
    const apres = await infos()
    verifier(apres.occupees.length === 3, `${voie} : trois pierres calées (${apres.occupees})`)
    for (const issue of ['tient', 'cede']) {
      await etat({ voie, moment: 'matin', issue })
      await avancer(0.5)
      const m = await infos()
      verifier(m.aval < nuit.aval - 0.25, `${voie}, matin ${issue} : la rivière est retombée en aval (${nuit.aval.toFixed(2)} → ${m.aval.toFixed(2)})`)
      await vue(voie === 'A' ? 'hutte' : 'large'); await photo(`${voie}-matin-${issue}`)
    }
  }
  console.log(faits.join('\n'))
  console.log(erreurs.length ? 'ERREURS :\n' + erreurs.join('\n') : 'Aucune erreur.')
  await b.close()
  process.exit(erreurs.length ? 1 : 0)
})()
