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
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-pont.cjs [--voie A|B] [--captures dossier] [--taille 1280x720 | --pixel7] [--vite 6]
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
    await attendre(() => window.pont.etat().journal.some((j) => j.includes('tournent le dos')))
    await p.waitForTimeout(500)
    await capture('castors-boudent')
    await lire('notice')
    await pret()
    await capture('planches')
    bilan.push('notice lue')
    const ordre = await p.evaluate(() => window.pont.ordre())
    // Une mauvaise planche d'abord : la deuxième de l'ordre.
    await toucher('planche:' + ordre[1])
    await p.waitForTimeout(700)
    await capture('brindille-repeche')
    await pret()
    e = await etat()
    if (e.posees.length || e.planches) throw new Error(`la mauvaise planche a été posée : ${JSON.stringify(e)}`)
    if (!e.journal.some((j) => j.includes('Brindille') || j.includes('repêche'))) bilan.push('(Brindille absente du journal : elle repêche sans parler)')
    bilan.push(`mauvaise planche (${ordre[1]}) : revenue au râtelier, rien de posé ; voie ${e.voie}`)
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
      bilan.push(`${f} : ${e.fagots} fagot(s) au tas du chantier, ${e.crans} cran(s)`)
      if (e.crans) throw new Error('un fagot a monté le barrage (le chantier suit)')
    }
    await capture('tas-du-chantier')
    // Le chantier : Firmin tend son plan, lu de près.
    await toucher('jouer:le-plan-du-barrage')
    await lire('plan-du-barrage')
    await pret()
    await capture('poutre-apportee')
    const places = await p.evaluate(() => window.pont.places())
    // La poutre d'abord devant : elle revient, aucun cran.
    await toucher('place:devant')
    await pret()
    e = await etat()
    if (e.crans) throw new Error('la poutre « devant » a monté le barrage')
    bilan.push(`poutre → devant : refusée (${e.journal.filter((j) => j.startsWith('Firmin')).at(-1)}), ${e.crans} cran`)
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
  await pret()
  await capture('carrefour')
  let e = await etat()
  bilan.push(`découverte jouée ; ouvert : ${e.ouverts}`)
  if (e.ouverts.includes('chemin:est')) throw new Error('le chemin de l’est se touche avant toute solution')
  const carrefour = async (nom) => { await pret(); e = await etat(); await capture('carrefour-' + nom); bilan.push(`carrefour (${nom}) : ${e.ouverts}`) }
  const est = async () => { await carrefour('fin'); await toucher('chemin:est'); await fin() }
  if (voie === 'A') {
    await toucher('jouer:lire-la-notice'); await voieA(); await carrefour('apres-A')
    if (e.ouverts.includes('aller:riviere.hutte')) throw new Error('après A, Firmin ne devrait plus se toucher')
    await toucher('chemin:est'); await fin()
  } else if (voie === 'B') {
    await toucher('aller:riviere.hutte'); await voieB(); await carrefour('apres-B')
    if (e.ouverts.some((x) => x === 'jouer:lire-la-notice')) throw new Error('après B, la notice ne devrait plus se toucher')
    await toucher('chemin:est'); await fin()
  } else throw new Error('voie inconnue : ' + voie)
  if (fautes.length) throw new Error(fautes.join('\n'))
  console.log(bilan.join('\n') + '\nOK, aucune erreur')
  await b.close()
})().catch(async (e) => { console.error('ÉCHEC :', e.message); await ecrireEtat(); process.exit(1) })
