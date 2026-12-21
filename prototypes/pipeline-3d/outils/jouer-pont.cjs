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
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-pont.cjs [--voie A|B|BR|AB|BA] [--captures dossier] [--taille 1280x720 | --pixel7] [--vite 6]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')

const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/pont-captures')
const mobile = args.includes('--pixel7')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })

;let ecrireEtat = async () => {}
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const ctx = await b.newContext(mobile ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  p.on('console', (m) => { if (m.type() === 'error') fautes.push(m.text()) })
  await p.goto('file://' + path.resolve(__dirname, '../dist-pont/pont.html') + '#vite=' + val('--vite', '6') + '&muet')
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.pont.etat())
  const attendre = (f, arg) => p.waitForFunction(f, arg, { timeout: 240000 })
  const pret = () => attendre(() => window.pont && window.pont.etat().pret)
  const toucher = async (vers) => {
    await p.waitForTimeout(300)
    const e = await etat()
    if (!e.ouverts.includes(vers)) throw new Error(`« ${vers} » ne se touche pas (ouverts : ${e.ouverts})`)
    const o = await p.evaluate((x) => window.pont.ou(x), vers)
    if (!o) throw new Error(`« ${vers} » n'est pas dans l'écran`)
    if (!mobile) {
      await p.mouse.move(o.x, o.y)
      await p.waitForTimeout(80)
      if ((await p.evaluate(() => document.querySelector('#vue').style.cursor)) !== 'pointer') throw new Error(`le survol de « ${vers} » ne l'éclaire pas`)
    }
    if (mobile) await p.touchscreen.tap(o.x, o.y)
    else await p.mouse.click(o.x, o.y)
  }
  const bilan = []
  ecrireEtat = async () => { try { const e = await etat(); console.error(JSON.stringify({ ...e, journal: e.journal.slice(-8) }, null, 1)) } catch {} ; console.error(fautes.join('\n')) }
  if (fautes.length) throw new Error(fautes.join('\n'))
  const voie = val('--voie', 'A')
  const lire = async (nom) => { await attendre(() => window.pont.etat().lecture); await capture(nom); await p.click('#j-ai-lu') }
  const fin = async () => { await attendre(() => window.pont.etat().fin); await capture('fin'); e = await etat(); bilan.push(`fin : lieu ${e.lieu}, jour ${e.jour}, pont ${e.pont}, barrage ${e.barrage}, traversée ${e.traversee}`); if (!e.traversee) throw new Error('pas de traversée') }
  async function voieA() {
    await lire('notice')
    await pret()
    await capture('planches')
    bilan.push('notice lue')
    const ordre = await p.evaluate(() => window.pont.ordre())
    // Une mauvaise planche d'abord : la deuxième de l'ordre.
    await toucher('planche:' + ordre[1])
    await pret()
    e = await etat()
    if (e.posees.length || e.planches) throw new Error(`la mauvaise planche a été posée : ${JSON.stringify(e)}`)
    bilan.push(`mauvaise planche (${ordre[1]}) : revenue au râtelier, rien de posé`)
    for (const id of ordre) {
      await toucher('planche:' + id)
      await pret()
      e = await etat()
      bilan.push(`planche ${id} : ${e.planches} posée(s)`)
    }
    e = await etat()
    if (e.pont !== 'repare') throw new Error(`le pont n'est pas réparé : ${e.pont}`)
    await capture('repare-est')
    bilan.push(`pont réparé, Plume a traversé ; ouvert : ${e.ouverts}`)
  }
  async function voieB() {
    await attendre(() => window.pont.etat().ici === 'riviere.hutte')
    await lire('liste')
    await pret()
    await capture('fagots')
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
    for (const f of bons) {
      await toucher('fagot:' + f)
      await pret()
      e = await etat()
      bilan.push(`${f} : ${e.crans} cran(s), barrage ${e.barrage}`)
      if (f === bons[1]) await capture('deux-crans')
    }
    if (!e.passerelle) throw new Error('pas de passerelle')
    await capture('passerelle')
    await toucher('passerelle')
    await attendre(() => window.pont.etat().traversee)
    await capture('traversee-passerelle')
    bilan.push('passerelle posée, traversée')
  }
  async function village() {
    await pret()
    await toucher('aller:village.place')
    await attendre(() => window.pont.etat().ici === 'village.boulangerie' && window.pont.etat().bulle)
    await capture('rosalie')
    bilan.push(`le village, le lendemain : ${(await etat()).bulle}`)
  }
  async function reconciliation() {
    await pret()
    e = await etat()
    bilan.push(`le moulin : roue ${e.roue}, ${e.journal.filter((j) => j.startsWith('Augustin')).at(-1)}`)
    await capture('roue-lente')
    await toucher('jouer:augustin-montre-son-plan')
    await lire('plan')
    await pret()
    await capture('hutte-plan')
    await toucher('montrer')
    await pret()
    await capture('etiquettes')
    await toucher('etiquette:un-mur')
    await pret()
    e = await etat()
    if (e.reconcilies) throw new Error('« un mur » a réconcilié')
    bilan.push(`un mur : refusé, ${e.journal.filter((j) => j.startsWith('Firmin')).at(-1)}`)
    await toucher('etiquette:une-passe')
    await attendre(() => window.pont.etat().reconcilies && !window.pont.etat().enCours)
    await capture('passe')
    bilan.push('une passe : réconciliés, barrage ' + (await etat()).barrage)
  }
  await pret()
  await capture('carrefour')
  let e = await etat()
  bilan.push(`découverte jouée ; ouvert : ${e.ouverts}`)
  if (e.ouverts.includes('chemin:est')) throw new Error('le chemin de l’est se touche avant toute solution')
  const carrefour = async (nom) => { await pret(); e = await etat(); await capture('carrefour-' + nom); bilan.push(`carrefour (${nom}) : ${e.ouverts}`) }
  const est = async () => { await carrefour('fin'); await toucher('chemin:est'); await fin() }
  if (voie === 'A') { await toucher('jouer:lire-la-notice'); await voieA(); await est() }
  else if (voie === 'AB') { await toucher('jouer:lire-la-notice'); await voieA(); await carrefour('apres-A'); await toucher('aller:riviere.hutte'); await voieB(); await village(); await reconciliation(); await est() }
  else if (voie === 'B') { await toucher('aller:riviere.hutte'); await voieB(); await est() }
  else if (voie === 'BR') {
    await toucher('aller:riviere.hutte'); await voieB(); await village(); await reconciliation(); await est()
    if (!e.joues['pont-reconstruit-ensemble']) throw new Error('pont pas reconstruit ensemble')
    bilan.push('pont reconstruit ensemble')
  } else if (voie === 'BA') {
    await toucher('aller:riviere.hutte'); await voieB(); await carrefour('apres-B')
    if (!e.ouverts.includes('jouer:lire-la-notice')) throw new Error('après B, la notice devrait se toucher')
    await toucher('jouer:lire-la-notice'); await voieA(); await village(); await reconciliation(); await est()
  } else throw new Error('voie inconnue : ' + voie)
  if (fautes.length) throw new Error(fautes.join('\n'))
  console.log(bilan.join('\n') + '\nOK, aucune erreur')
  await b.close()
})().catch(async (e) => { console.error('ÉCHEC :', e.message); await ecrireEtat(); process.exit(1) })
