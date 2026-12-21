// Banc de fluidité d'une page de tableau : ce que coûte une image (JS de l'animation, puis rendu), combien
// d'appels de dessin, de triangles, d'objets qui portent ombre, et la régularité du pas de temps de la boucle.
// Usage : node outils/fluidite.cjs dist-arrivee/arrivee.html [secondes d'attente=8] [1280x720]
// Le navigateur du conteneur rend sans carte graphique (SwiftShader) : les millisecondes sont bien plus
// fortes que sur un vrai PC, seules les COMPARAISONS avant/après et les comptes ont du sens.
const { chromium } = require('playwright')
const path = require('node:path')
const [fichier, attente = '8', taille = '1280x720'] = process.argv.slice(2)
const [w, h] = taille.split('x').map(Number)
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await b.newPage({ viewport: { width: w, height: h } })
  const t0 = Date.now()
  await p.goto('file://' + path.resolve(fichier) + '#muet')
  await p.waitForFunction(() => window.rendu, null, { timeout: 120000 })
  const charge = Date.now() - t0
  await p.waitForTimeout(Number(attente) * 1000)
  const r = await p.evaluate(async () => {
    const R = window.rendu
    const page = window.arrivee || window.tri
    // 1) la boucle telle quelle : intervalles entre images (rAF) pendant 3 s
    const iv = []
    await new Promise((ok) => { let a = performance.now(); const fin = a + 3000; const f = () => { const n = performance.now(); iv.push(n - a); a = n; n < fin ? requestAnimationFrame(f) : ok() }; requestAnimationFrame(f) })
    iv.sort((x, y) => x - y)
    // 2) l'horloge arrêtée : le coût séparé de l'animation (JS) et du rendu
    page.figer()
    let objets = 0, ombres = 0, peaux = 0
    R.monde.traverse((o) => { if (o.isMesh) { objets++; if (o.castShadow && o.visible) ombres++; if (o.isSkinnedMesh) peaux++ } })
    const N = 30
    let ta = performance.now(); for (let i = 0; i < N; i++) page.avancer(1 / 60, 1 / 60); const avancer = (performance.now() - ta) / N
    const gl = R.renderer.getContext(); gl.finish()
    ta = performance.now(); for (let i = 0; i < N; i++) { R.renderer.render(R.monde, R.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)) } const rendre = (performance.now() - ta) / N
    R.renderer.info.reset !== undefined
    R.renderer.render(R.monde, R.camera)
    const info = { ...R.renderer.info.render }
    const sm = R.renderer.shadowMap.enabled
    R.renderer.shadowMap.enabled = false; R.monde.traverse((o) => { if (o.material) o.material.needsUpdate = true }); R.renderer.render(R.monde, R.camera)
    ta = performance.now(); for (let i = 0; i < N; i++) { R.renderer.render(R.monde, R.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)) } const sansOmbre = (performance.now() - ta) / N
    R.renderer.shadowMap.enabled = sm
    return { mediane: iv[iv.length >> 1].toFixed(1), p95: iv[Math.floor(iv.length * 0.95)].toFixed(1), images: iv.length, avancerAvecRendu: avancer.toFixed(1), rendre: rendre.toFixed(1), rendreSansOmbres: sansOmbre.toFixed(1), appels: info.calls, triangles: info.triangles, objets, ombres, peaux, ratio: R.renderer.getPixelRatio(), etape: page.etat().etape }
  })
  console.log(JSON.stringify({ page: path.basename(fichier), chargementMs: charge, ...r }))
  await b.close()
})()
