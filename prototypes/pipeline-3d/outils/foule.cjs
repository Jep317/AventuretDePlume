// Banc de la foule (lot FT) : ce que coûte une image avec 0, 10, 20 ou 29 habitants, selon la façon de montrer la foule
// (src/foule.ts). Même méthode que fluidite.cjs : sans carte graphique (SwiftShader), les millisecondes de rendu ne valent
// que comparées entre elles (le meilleur de sept essais) ; les comptes (appels, triangles, mémoire d'images) sont exacts.
// Usage : FOULE_BRUTE=1 PAGES=foule npx vite build ; node outils/foule.cjs regle|legers|brute|tout-leger|figee|fete [20,29] [--image dossier]
//   (tout-leger : personne en entier ; figee : et les ombres du décor dessinées une fois ; fete : et la moitié du décor semé)
//   node outils/foule.cjs page <dossier> <page.html> [secondes] : les mêmes comptes sur une page du lien, pour comparer.
const { chromium } = require('playwright')
const { servir } = require('./serveur.cjs')
const args = process.argv.slice(2)
const image = args.includes('--image') ? args.splice(args.indexOf('--image'), 2)[1] : null
const [quoi = 'regle', a, b, c] = args

/** Dans la page : les comptes d'une image, la mémoire des images de peau, le temps de rendu. */
const compter = (fois) => {
  const R = window.rendu, r = R.renderer, gl = r.getContext()
  const lire = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  const temps = () => { r.render(R.monde, R.camera); lire(); const l = []; for (let i = 0; i < fois; i++) { const t = performance.now(); r.render(R.monde, R.camera); lire(); l.push(performance.now() - t) } return Math.min(...l) }
  const rendre = temps()
  // three.js remet ses comptes à zéro après les ombres : une image comptée à part, puis tout ensemble.
  r.render(R.monde, R.camera)
  const vue = { ...r.info.render }
  r.info.autoReset = false
  r.info.reset()
  r.render(R.monde, R.camera)
  const tout = { ...r.info.render }
  r.info.autoReset = true
  const images = new Set(); let points = 0, peaux = 0
  R.monde.traverseVisible((o) => {
    if (o.isSkinnedMesh) { peaux++; points += o.geometry.attributes.position.count }
    for (const m of [o.material].flat()) if (m && m.map && m.map.image) images.add(m.map)
  })
  let memoire = 0
  for (const t of images) memoire += (t.image.width * t.image.height * 4 * 4) / 3
  return { rendreMs: +rendre.toFixed(0), appels: tout.calls, trianglesVue: vue.triangles, trianglesOmbres: tout.triangles - vue.triangles, personnages: peaux, points, imagesMo: +(memoire / 1e6).toFixed(0) }
}

;(async () => {
  const nav = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  // Le téléphone de référence (Redmi Note 11), couché ; finesse 1, celle où il se stabilise (rendu.ts).
  const p = await nav.newPage({ viewport: { width: 873, height: 393 }, deviceScaleFactor: image ? 2 : 1 })
  p.on('pageerror', (e) => console.error('ERREUR', e.message))
  const autre = quoi === 'page'
  const reglage = { 'tout-leger': { entiers: 0 }, figee: { entiers: 0, figees: true }, fete: { entiers: 0, figees: true, moitie: true } }[quoi]
  const s = servir(autre ? a : 'dist-lien')
  const t0 = Date.now()
  await p.goto(`${s.base}${autre ? b : 'foule.html'}#muet&qualite=max&foule=${reglage ? 'regle' : quoi}`)
  await p.waitForFunction((autre) => window.rendu && (autre || window.foule), autre, { timeout: 90000 })
  if (autre) {
    await p.waitForTimeout(Number(c ?? 6) * 1000)
    console.log(JSON.stringify({ page: b, ...(await p.evaluate(compter, 7)) }))
  } else {
    await p.evaluate(() => { window.foule.figer(); window.foule.boite(false) })
    const pretMs = Date.now() - t0
    for (const n of (a ?? '0,10,20,29').split(',').map(Number)) {
      await p.evaluate((r) => { window.foule.large(); window.foule.regler(r); for (let i = 0; i < 40; i++) window.foule.image(1 / 30) }, { n, ...reglage })
      const comptes = await p.evaluate(compter, 7)
      // Le calcul des poses, tout le monde faisant le même grand geste (le pire moment) : le meilleur de dix essais, le
      // moins gêné par le reste de la machine. Un téléphone d'entrée de gamme met environ six fois plus de temps.
      const calculMs = await p.evaluate(() => {
        let mieux = Infinity
        for (let k = 0; k < 10; k++) { window.foule.ensemble('joie'); const t = performance.now(); for (let i = 0; i < 40; i++) window.foule.image(1 / 30); mieux = Math.min(mieux, (performance.now() - t) / 40) }
        return +mieux.toFixed(2)
      })
      console.log(JSON.stringify({ foule: quoi, n, calculMs, ...comptes, pretMs }))
      if (image) { await p.evaluate(() => { for (let i = 0; i < 40; i++) window.foule.image(1 / 30); const R = window.rendu; R.renderer.render(R.monde, R.camera) }); await p.screenshot({ path: `${image}/${quoi}-${n}.png` }) }
      // De près sur le premier rang (Barnabé, Mamie Bérénice, Pépin) : ce que l'on voit d'un modèle léger.
      if (image) { await p.evaluate(() => { window.foule.cadrer([-0.5, 1.25, 7.2, -0.6, 0.75, 3.5], 32); const R = window.rendu; R.renderer.render(R.monde, R.camera) }); await p.screenshot({ path: `${image}/${quoi}-${n}-pres.png` }) }
    }
  }
  await nav.close()
  s.fermer()
})().catch((e) => { console.error(e); process.exit(1) })
