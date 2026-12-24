// Le robot du tableau d'enquête de la poste (lot MQ) : de vrais touchers dans la page, comme un enfant.
//   PAGE=enquete npx vite build ; CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-enquete.cjs [dossier] [--pixel7]
// Il lit la lettre violette par terre et l'épingle dans « Comment ? » ; il lit le poème bleu sur la tablette et l'épingle
// dans « Qui ? », puis le déplace dans « Pourquoi ? » ; il épingle le mot de Gisèle et une carte, la reprend et la repose
// sur la tablette ; une case touchée sans papier ne fait rien ; une case pleine refuse ; rien ne brille au repos ;
// aucune erreur.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const pixel7 = process.argv.includes('--pixel7')
  const dir = process.argv.slice(2).find((a) => !a.startsWith('--')) || '/tmp/jouer-enquete'
  const suf = pixel7 ? '-pixel7' : ''
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const ctx = await b.newContext(pixel7 ? { viewport: { width: 915, height: 412 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })
  const p = await ctx.newPage()
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  // (le vestiaire se lit par fetch : refusé en file://, sans rapport avec ce décor)
  p.on('console', (m) => m.type() === 'error' && !/vestiaire|ERR_FAILED/.test(m.text()) && erreurs.push(m.text()))
  await p.goto('file://' + path.resolve(__dirname, '../dist-enquete/enquete.html') + '#vue=meuble')
  await p.waitForFunction(() => window.essai, null, { timeout: 120000 })
  const etat = () => p.evaluate(() => window.essai.etat())
  const attendre = (f, ms = 15000) => p.waitForFunction(f, null, { timeout: ms, polling: 100 })
  let ok = true
  const verifier = (c, quoi) => { console.log(`${c ? 'OK  ' : 'RATÉ'} ${quoi}`); if (!c) ok = false }
  const vue = async (v) => { await p.evaluate((x) => window.essai.cadrer(x), v); await p.waitForTimeout(300) }
  async function toucher(nom) {
    const xy = await p.evaluate((n) => window.essai.ecran(n), nom)
    if (!xy) throw new Error(`rien à l'écran pour ${nom}`)
    if (pixel7) await p.touchscreen.tap(xy[0], xy[1])
    else await p.mouse.click(xy[0], xy[1])
    await p.waitForTimeout(250)
  }
  /** Lire un papier de près, puis « J'ai lu » : on le tient. */
  async function lireEtTenir(id, photo) {
    await toucher(`papier.${id}`)
    await attendre(() => window.essai.etat().lecture, 8000)
    if (photo) await p.screenshot({ path: path.join(dir, `lire-${id}${suf}.png`) })
    await p.click('#j-ai-lu')
    await attendre(() => !window.essai.etat().lecture)
    await p.waitForTimeout(1300)
    verifier((await etat()).tenu === id, `${id} lu de près, puis tenu`)
  }
  async function epingler(id, cas) {
    await toucher(`case.${cas}`)
    await attendre(() => window.essai.etat().immobiles)
  }
  await p.waitForTimeout(1500)
  const e0 = await etat()
  verifier(e0.papiers.lettre_violette_2 === 'sol' && e0.papiers.poeme === 'tablette.1' && e0.lueurs === 0, 'au matin : la lettre par terre, les papiers sur la tablette, rien ne brille')
  verifier(await p.evaluate(() => { const v = window.essai.visibles(); return v.includes('vieux_meuble') && v.includes('plan') && !v.some((x) => String(x).startsWith('pion.')) }), 'le vieux meuble et le grand plan sont là, sans les portraits')
  await p.screenshot({ path: path.join(dir, `meuble${suf}.png`) })
  // 1. La lettre violette, lue par terre, épinglée dans « Comment ? ».
  await lireEtTenir('lettre_violette_2', true)
  await vue('tableau')
  await epingler('lettre_violette_2', 'comment')
  verifier((await etat()).papiers.lettre_violette_2 === 'comment.1', 'la lettre violette épinglée dans « Comment ? »')
  // 2. Une case touchée sans papier ne fait rien.
  await toucher('case.qui')
  verifier(Object.values((await etat()).papiers).filter((x) => x.startsWith('qui.')).length === 0, 'une case touchée sans papier ne fait rien')
  // 3. Le poème bleu dans « Qui ? », puis déplacé dans « Pourquoi ? ».
  await lireEtTenir('poeme')
  await epingler('poeme', 'qui')
  verifier((await etat()).papiers.poeme === 'qui.1', 'le poème bleu épinglé dans « Qui ? »')
  await lireEtTenir('poeme')
  await epingler('poeme', 'pourquoi')
  verifier((await etat()).papiers.poeme === 'pourquoi.1', 'le poème bleu déplacé dans « Pourquoi ? »')
  // 4. Le mot de Gisèle et les deux cartes dans « Comment ? » : la case se remplit (3 places), le quatrième est refusé.
  for (const id of ['mot', 'carte.1']) { await lireEtTenir(id); await epingler(id, 'comment') }
  const e4 = await etat()
  verifier(e4.papiers.mot === 'comment.2' && e4.papiers['carte.1'] === 'comment.3', 'le mot de Gisèle et une carte rejoignent « Comment ? », chacun à sa place')
  await lireEtTenir('carte.2')
  await epingler('carte.2', 'comment')
  verifier((await etat()).papiers['carte.2'] === 'tablette.4' && (await etat()).journal.includes('plein comment'), 'une case pleine refuse : la carte reste sur la tablette')
  await toucher('papier.carte.2')                                            // reprendre la carte tenue la relit
  await attendre(() => window.essai.etat().lecture, 8000)
  await p.click('#j-ai-lu')
  await attendre(() => !window.essai.etat().lecture)
  await p.waitForTimeout(1300)
  await toucher('case.qui')
  await attendre(() => window.essai.etat().immobiles)
  verifier((await etat()).papiers['carte.2'] === 'qui.1', 'la carte trouve sa place dans « Qui ? »')
  await p.screenshot({ path: path.join(dir, `tableau-rempli${suf}.png`) })
  // 5. Une carte reprise du tableau et reposée sur la tablette.
  await lireEtTenir('carte.1')
  await toucher('tablette')
  await attendre(() => window.essai.etat().immobiles)
  verifier((await etat()).papiers['carte.1'].startsWith('tablette.'), 'une carte reprise du tableau, reposée sur la tablette')
  // 6. Toucher ailleurs lâche le papier tenu, sans le bouger.
  await lireEtTenir('mot')
  if (pixel7) await p.touchscreen.tap(20, 200); else await p.mouse.click(20, 200)
  await p.waitForTimeout(300)
  const e6 = await etat()
  verifier(e6.tenu === null && e6.papiers.mot === 'comment.2' && e6.lueurs === 0, 'toucher ailleurs lâche le papier, il reste à sa place ; rien ne brille')
  await vue('enquete')
  await p.waitForTimeout(400)
  await p.screenshot({ path: path.join(dir, `enquete${suf}.png`) })
  verifier(erreurs.length === 0, `aucune erreur${erreurs.length ? ' : ' + erreurs.join(' | ') : ''}`)
  await b.close()
  console.log(ok ? 'ROBOT VERT' : 'ROBOT ROUGE')
  process.exit(ok ? 0 : 1)
})()
