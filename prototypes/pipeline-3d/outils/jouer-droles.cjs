// Le robot des répliques drôles (22/12, src/drole.ts) : il ouvre la tournée construite (dist-tournee/tournee.html), va
// dans les lieux où vivent des personnages drôles, TOUCHE chacun à l'écran (au milieu du corps) quand personne ne parle,
// et vérifie qu'au premier toucher il dit son nom (PRESENTATIONS, Jérémie, 23/12).
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-droles.cjs
const { chromium } = require('playwright')
const path = require('path')
const args915 = () => process.argv.includes('--telephone')
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: args915() ? { width: 915, height: 412 } : { width: 1280, height: 720 } })
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  const url = 'file://' + path.resolve(__dirname, '../dist-tournee/tournee.html') + '#vite=4&muet&sans-annexes&repit=0'
  const echecs = []
  for (const [lieu, ids] of [['village.rue-de-mirabou', ['mila', 'milo', 'lucie', 'lucien', 'hector']], ['village.boulangerie', ['rosalie']], ['port.bout-du-quai', ['capitaine']]]) {
    await p.goto('about:blank')                 // seul le dièse change : sans cela, la page ne se recharge pas
    await p.goto(url + '&lieu=' + lieu)
    // le lieu monté, ses gens là, la nuit levée (pas besoin d'un chemin ouvert : on ne fait que toucher pour rire)
    for (let i = 0; ; i++) {
      const e = await p.evaluate(() => window.tournee && window.tournee.etat()).catch(() => null)
      if (e && ids.every((x) => e.gens.includes(x)) && e.noir < 0.05) break
      if (i > 120) throw new Error(`${lieu} : jamais prêt ${JSON.stringify(e && { lieu: e.lieu, gens: e.gens, noir: e.noir })}`)
      await p.waitForTimeout(2000)
    }
    await p.waitForTimeout(1500)
    // que personne ne parle (l'arrivée dans le lieu dit parfois une réplique)
    await p.waitForFunction(() => !window.tournee.etat().bulle, null, { timeout: 60000, polling: 500 }).catch(() => {})
    for (const id of ids) {
      // Hors de l'image dans la rue (Lucie) : longer avec les flèches.
      for (let k = 0; k < 10 && !(await p.evaluate((id) => window.tournee.ouPerso(id, 1), id)); k++) {
        const fl = k < 4 ? '#longer-g' : '#longer-d'
        if (await p.$eval(fl, (x) => !x.hidden && !x.disabled).catch(() => false)) await p.click(fl, { force: true })
        await p.waitForTimeout(1300)
      }
      const o = await p.evaluate((id) => window.tournee.ouPerso(id, 1), id)   // vers la tête : plus bas, une boîte aux lettres peut être devant (l'utile d'abord)
      if (!o) { echecs.push(`${lieu} ${id} : hors de l'écran`); continue }
      await p.mouse.click(o.x, o.y)
      await p.waitForTimeout(300)
      const bulle = await p.evaluate(() => window.tournee.etat().bulle)
      const fin = await p.evaluate(() => window.tournee.etat().journal.slice(-1)[0])
      console.log(`${lieu} ${id} touché → ${bulle ?? '(rien) ; journal : ' + fin}`)
      const nom = { capitaine: 'Capitaine Écaille' }[id] ?? id[0].toUpperCase() + id.slice(1)
      if (bulle && !bulle.includes(nom)) echecs.push(`${lieu} ${id} : ne dit pas son nom (${bulle})`)
      if (process.env.CAPTURES) await p.screenshot({ path: `${process.env.CAPTURES}/${id}.jpg`, type: 'jpeg', quality: 80 })
      if (!bulle) echecs.push(`${lieu} ${id} : pas de réplique`)
      await p.waitForFunction(() => !window.tournee.etat().bulle, null, { timeout: 60000, polling: 500 }).catch(() => {})
      if (await p.evaluate(() => !!window.tournee.etat().boite)) { await p.click('#boite-revenir'); await p.waitForTimeout(2500) }
    }
  }
  await b.close()
  if (erreurs.length) console.log('ERREURS', erreurs)
  console.log(echecs.length ? 'ÉCHECS : ' + echecs.join(' ; ') : 'OK : chaque personnage touché dit son nom')
  process.exit(echecs.length || erreurs.length ? 1 : 0)
})()
