// Chaque bouton « Jouer » de l'onglet « Jeux et défis » (page de relecture) : l'adresse s'ouvre, « Commencer » se touche, le
// tableau rend la main sans erreur. Une image par jeu, à regarder. (Le jeu lui-même est joué par les robots de son tableau.)
// Usage : node outils/jouer-seuls.cjs <donnees.json de la page> [--seulement mot,mot] [--captures dossier] [--pareil 3]
const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/seuls')
const filtre = val('--seulement', '').split(',').filter(Boolean)
fs.mkdirSync(dossier, { recursive: true })
const jeux = JSON.parse(fs.readFileSync(args[0], 'utf8')).jeux.flatMap((g) => g.l).filter((d) => !filtre.length || filtre.some((f) => d.essai.includes(f)))
/** Tout ce que les pages exposent aux robots, d'où qu'elles soient dans les cadres. */
const lire = (p) => Promise.all(p.frames().slice(1).map((f) => f.evaluate(() => {
  for (const k of ['tournee', 'pont', 'tri', 'rive', 'nuit', 'montagne', 'grottes', 'bateau', 'arrivee']) if (window[k]?.etat) { const e = window[k].etat(); return { k, pret: e.pret === true || e.lecture === true || (typeof e.attente === 'string' && !['occupe', 'depart'].includes(e.attente)) || !!document.querySelector('.annexe, [data-choix]')?.getClientRects().length, lieu: e.lieu ?? e.ici, erreurs: e.erreurs ?? [] } }
  return null
}).catch(() => null))).then((l) => l.find(Boolean))
;(async () => {
  const s = require('./serveur.cjs').servir(path.resolve(__dirname, '../apercus/prologue'))
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  let rates = 0
  const file = jeux.map((d, i) => [d, i])
  await Promise.all(Array.from({ length: Number(val('--pareil', 3)) }, async () => {
    for (let x; (x = file.shift());) {
      const [d, i] = x, c = await b.newContext({ viewport: { width: 915, height: 412 } }), p = await c.newPage(), fautes = [], t = Date.now()
      p.on('pageerror', (e) => fautes.push(String(e)))
      let e = null
      try {
        await p.goto(`${s.base}jouer.html#${d.essai}${d.heros ? '&heros=' + d.heros : process.env.HEROS ? '&heros=' + process.env.HEROS : ''}&muet&vite=8`)
        await p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 90000 })
        await p.click('#aller', { force: true })
        for (let k = 0; k < 180 && !(e = await lire(p))?.pret; k++) await p.waitForTimeout(500)
        await p.waitForTimeout(1500)
        if (!e?.pret) throw new Error('la main n’est pas rendue ' + JSON.stringify(e))
        if (fautes.length || e.erreurs.length) throw new Error([...fautes, ...e.erreurs].join(' | '))
        console.log(`✓ ${d.essai} (${e.k} ${e.lieu ?? ''}, ${Math.round((Date.now() - t) / 1000)} s)`)
      } catch (f) { rates++; console.log(`✗ ${d.essai} : ${String(f.message).split('\n')[0].slice(0, 300)} ${fautes.join(' | ')}`) }
      await p.screenshot({ path: `${dossier}/${String(i).padStart(2, '0')}-${d.essai.replace(/[^a-z0-9]+/g, '-').slice(0, 60)}.jpg`, type: 'jpeg', quality: 75 }).catch(() => {})
      await c.close()
    }
  }))
  await b.close(); s.fermer?.()
  console.log(`${jeux.length - rates} jeux ouverts sur ${jeux.length}`)
  process.exit(rates ? 1 : 0)
})()
