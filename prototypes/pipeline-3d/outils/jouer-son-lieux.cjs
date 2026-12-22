// Le robot du son des autres lieux (src/ambiance-lieux.ts) : il ouvre chaque tableau dans jouer.html, SON OUVERT, sur le
// serveur qui renvoie les sons ailleurs comme githack ; il vérifie que le fond du lieu sonne, qu'aucun son ne manque, que
// 🎵 est là et le coupe. Ce que l'histoire demande plus loin (la flûte, la luge, la tempête) est vérifié par
// jouer-montagne.cjs et jouer-nuit.cjs ; que chaque fichier existe, par src/ambiance-lieux.test.ts.
// Usage : [CHROMIUM=…] node outils/jouer-son-lieux.cjs [tableau…] [--captures dossier] [--dossier lien] (une minute environ)
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const { servir, surveiller } = require('./serveur.cjs')
const args = process.argv.slice(2), ic = args.indexOf('--captures')
const dossier = ic >= 0 ? args.splice(ic, 2)[1] : '/tmp/son-lieux'
const id = args.indexOf('--dossier'), DOSSIER = id >= 0 ? args.splice(id, 2)[1] : path.resolve(__dirname, '../apercus/prologue')
fs.mkdirSync(dossier, { recursive: true })
// tableau : (le reste de l'adresse, ce qui doit sonner au début)
const ATTENDUS = {
  tri: ['', ['pendule']], tournee: ['', ['pendule']], pont: ['', ['riviere']], 'rive-est': ['&arrivee=radeau', ['riviere', 'vent']],
  'grottes-jeu': ['', ['vent', 'grotte']], bateau: ['', ['port']], nuit: ['&voie=A', ['pluie', 'hurlement', 'pendule']], montagne: ['', ['riviere', 'vent']],
}
const verif = (c, m) => { if (!c) throw new Error(m) }
;(async () => {
  const s = servir(path.resolve(DOSSIER))
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const rates = []
  for (const t of args.length ? args : Object.keys(ATTENDUS)) {
    const [plus, fonds] = ATTENDUS[t]
    const ctx = await b.newContext({ ...devices['Pixel 7 landscape'], deviceScaleFactor: 1 }), p = await ctx.newPage(), fautes = []
    p.on('pageerror', (e) => fautes.push(String(e)))
    p.on('response', (r) => { if (r.url().includes('/sons/') && r.status() >= 400) fautes.push(`${r.status()} ${r.url()}`) })
    surveiller(p, fautes)
    try {
      await p.goto(`${s.base}jouer.html#sans-annexes&vite=3&seulement&tableau=${t}${plus}`)
      await p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 120000 })
      await p.click('#aller', { force: true })
      const f = p.frames().find((x) => x.url().includes(`/${t}.html`))
      await f.waitForFunction((l) => { const e = window.plumeAmbiance?.etat(); return e?.contexte === 'running' && l.every((x) => e.fonds.includes(x)) }, fonds, { timeout: 60000 })
      verif(await p.isVisible('#ambiance'), 'pas de bouton 🎵')
      const e = await f.evaluate(() => window.plumeAmbiance.etat())
      await p.screenshot({ path: `${dossier}/${t}.jpg`, type: 'jpeg', quality: 80 })
      await p.click('#ambiance', { force: true })
      await f.waitForFunction(() => window.plumeAmbiance.etat().volumes.general < 0.02, null, { timeout: 10000 })
      verif(!fautes.length, fautes.join(' | '))
      console.log(`${t} : ${e.fonds.join(' + ')}${e.musique ? ' ; ' + e.musique : ''}`)
    } catch (e) { rates.push(t); console.log(`${t} : RATÉ, ${e.message.split('\n')[0]} ${fautes.join(' | ')} ${JSON.stringify(await p.frames().at(-1)?.evaluate(() => window.plumeAmbiance?.etat()).catch(() => null))}`) }
    await ctx.close()
  }
  await b.close(); s.fermer()
  if (rates.length) { console.error('ÉCHEC', rates.join(', ')); process.exit(1) }
  console.log('Robot du son des lieux : OK')
})().catch((e) => { console.error(e); process.exit(1) })
