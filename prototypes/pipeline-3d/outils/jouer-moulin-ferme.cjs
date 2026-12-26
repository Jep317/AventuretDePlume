// Le robot du chemin du moulin encore fermé (Jérémie, 26/12) : sur la place, il touche le moulin, et Plume dit où aller à la place.
//   tournee : il reste des lettres → « Je finis d'abord ma tournée », puis le but du moment ;
//   barnabe : tout est remis, Barnabé ne le sait pas encore → aller le voir à la poste ;
//   soir    : Barnabé a tout dit → dormir à l'auberge, dite à la poste, sur la place, au mauvais chemin, puis à qui ne touche à rien.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-moulin-ferme.cjs tournee|barnabe|soir [--captures dossier] [--pixel7] [--vite 6]
const { devices } = require('playwright')
const { args, val, verif, lancerNavigateur } = require('./robot.cjs')
const path = require('node:path')
const fs = require('node:fs')
const cas = args.find((a) => ['tournee', 'barnabe', 'soir'].includes(a)) ?? 'barnabe'
const dossier = val('--captures', '/tmp/moulin-ferme')
fs.mkdirSync(dossier, { recursive: true })
const DEPART = { tournee: '&livrer', barnabe: '&annexe=theatre', soir: '' }
;(async () => {
  const b = await lancerNavigateur()
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: 1280, height: 720 } })
  const p = await ctx.newPage()
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const etat = () => p.evaluate(() => window.tournee.etat())
  const pret = async () => { await p.waitForFunction(() => window.tournee && window.tournee.etat().pret, null, { timeout: 120000 }); return etat() }
  const dit = (x, fois = 1) => p.waitForFunction(([t, k]) => window.tournee?.etat()?.journal.filter((l) => l.includes(t)).length >= k, [x, fois], { timeout: 60000 }).catch(async () => { throw new Error(`pas dit ${fois} fois : « ${x} »\n${(await etat().catch(() => null))?.journal.join('\n')}`) })
  const silence = () => p.waitForFunction(() => !window.tournee.parle(), null, { timeout: 60000 })
  const toucher = async (vers) => {
    await pret()
    await p.waitForTimeout(400)
    const o = await p.evaluate((x) => window.tournee.ou(x), vers)
    verif(o, `${vers} n'est pas dans l'écran`)
    await p.mouse.click(o.x, o.y)
    await p.waitForFunction(() => !window.tournee.etat().pret, null, { timeout: 8000 })
  }
  const toucherFerme = async (vers = 'riviere.rive-ouest') => {
    await pret()
    await silence()
    // Quand la caméra ne bouge plus (en arrivant, le panneau peut être hors de l'image).
    let o = null
    for (let k = 0, avant = null; k < 40; k++, avant = o) {
      o = await p.evaluate((v) => window.tournee.ouFerme(v, true), vers)
      if (o && avant && Math.hypot(o.x - avant.x, o.y - avant.y) < 1) break
      await p.waitForTimeout(400)
    }
    if (!o) await p.screenshot({ path: `${dossier}/${cas}-rate.jpg`, type: 'jpeg' })
    verif(o, `${vers} ne se touche nulle part`)
    await p.mouse.click(o.x, o.y)
  }
  await p.goto(require('./heros.cjs').adresse('tournee', path.resolve(__dirname, '../dist-tournee/tournee.html')) + `#vite=${val('--vite', '6')}&muet&sans-annexes${DEPART[cas]}`)
  if (cas === 'soir') {
    await p.waitForFunction(() => window.tournee && window.tournee.etat(), null, { timeout: 120000 })
    await p.evaluate(() => document.querySelector('#choix-btn').click())
    await p.waitForFunction(() => window.tournee.etat().ouverts.includes('jouer:fin-du-prologue') || window.tournee.etat().enCours === 'fin-du-prologue', null, { timeout: 60000 })
    await toucher('jouer:fin-du-prologue')
    await dit('On va dormir à l’auberge, sur la place')
    await toucher('village.place')
    await dit('L’auberge est au fond de la place')
    await toucherFerme('port.quai')                          // (le panneau du moulin est hors de la vue du soir)
    await dit('Ce soir, on dort à l’auberge')
    await dit('L’auberge est au fond de la place', 2)          // il ne touche à rien : elle le redit
  } else if (cas === 'barnabe') {
    await dit('pour finir ma tournée, touche la poste')
    await toucherFerme()
    await dit('D’abord, je vais voir Barnabé à la poste')
    verif(!(await etat()).journal.some((l) => l.includes('Je finis d’abord ma tournée')), 'elle dit que la tournée n’est pas finie')
  } else {
    await toucher('village.place')
    const { but } = await pret()
    await toucherFerme()
    await dit('Je finis d’abord ma tournée')
    await dit(but.texte, 2)                                 // puis où aller
  }
  await p.screenshot({ path: `${dossier}/${cas}.jpg`, quality: 80, type: 'jpeg' })
  verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
  console.log((await etat()).journal.filter((l) => l.startsWith('Plume') || l.startsWith('touché')).join('\n'))
  console.log(`OK (${cas})`)
  await b.close()
})().catch((err) => { console.error(err); process.exit(1) })
