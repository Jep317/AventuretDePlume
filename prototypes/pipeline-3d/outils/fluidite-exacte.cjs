// Contrôle de la fluidité (matrices.ts, ombres.ts, regrouper.ts) : la MÊME image, au même instant, dessinée avec et sans les
// raccourcis. Pixel par pixel, avec le nombre de commandes et de triangles envoyés à la carte graphique avant et après, et les matrices
// recalculées à la façon de three.js (écart attendu : aucun).
// À lancer après tout changement de ces trois fichiers, d'une matière d'arbre ou d'eau, ou sur un tableau tout neuf.
// Usage : npx vite build avec PAGES=… (dist-lien), puis
//         node outils/fluidite-exacte.cjs dist-lien pont.html,montagne-foret.html[,fete-sommet.html#danse&pepin] [--allege] [--images dossier]
//   --allege : après que la cadence a simplifié les ombres (téléphone lent) ; --images : l'image, les pixels différents en blanc.
// Ce qui est normal : moins de 100 pixels sur 204 800, au bord des petites choses lointaines. Au-delà, regarder l'image.
const { chromium } = require('playwright')
const fs = require('node:fs')
const { servir } = require('./serveur.cjs')
const args = process.argv.slice(2), images = args.includes('--images') ? args[args.indexOf('--images') + 1] : null, allege = args.includes('--allege')
const [dossier, liste] = args
;(async () => {
  if (images) fs.mkdirSync(images, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const serveur = servir(dossier), reste = liste.split(',')
  let ko = 0
  const un = async (page) => {
    const p = await b.newPage({ viewport: { width: 640, height: 320 } }), erreurs = []
    p.on('pageerror', (e) => erreurs.push(e.message))
    try {
      await p.goto(`${serveur.base}${page}${page.includes('#') ? '&' : '#'}muet&qualite=max&niveaux=non`)
      await p.waitForFunction(() => window.rendu && window.rendu.renderer.info.render.frame > 5, null, { timeout: 60000 })
      await p.waitForTimeout(3000)
      const r = await p.evaluate((allege) => {
        const R = window.rendu, r = R.renderer, M = R.monde, sm = r.shadowMap, gl = r.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight
        // Le vent et l'eau lisent l'heure : elle s'arrête, sinon deux images ne se comparent pas.
        r.setAnimationLoop(null)
        const fige = performance.now(); performance.now = () => fige
        const lire = () => {
          r.info.autoReset = false; r.info.reset()
          r.render(M, R.camera)
          const a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a)
          const n = { a, appels: r.info.render.calls, triangles: r.info.render.triangles }
          r.info.autoReset = true
          return n
        }
        if (allege) {
          sm.type = 1          // PCFShadowMap, comme rendu.ts
          M.traverse((o) => { if (o.material) for (const m of [o.material].flat()) m.needsUpdate = true })
          sm.needsUpdate = true
        }
        lire()          // une image d'échauffement
        const neuf = lire()
        // Sans les lots (les crochets de la scène) ni l'ombre gardée (`needsUpdate` à la main : tout est redessiné).
        const avant = M.onBeforeRender, apres = M.onAfterRender, auto = sm.autoUpdate
        M.onBeforeRender = M.onAfterRender = () => {}
        if (auto) { sm.autoUpdate = false; sm.needsUpdate = true }
        const vieux = lire()
        sm.autoUpdate = auto; M.onBeforeRender = avant; M.onAfterRender = apres
        // Les matrices du monde, refaites à la main de la racine aux feuilles.
        let fausses = 0
        const V = M.position.constructor
        const refaire = (o, parent) => {
          let W = o.matrixWorld
          if (o.matrixAutoUpdate && o.matrixWorldAutoUpdate) {
            const L = o.matrix.clone().compose(new V().copy(o.position), o.quaternion, o.scale)
            W = parent ? L.premultiply(parent) : L
            if (W.elements.some((x, i) => x !== o.matrixWorld.elements[i])) fausses++
          }
          for (const e of o.children) refaire(e, W)
        }
        refaire(M, null)
        const nb = [0, 0, 0], img = new Uint8ClampedArray(w * h * 4)
        for (let i = 0; i < w * h; i++) {
          let e = 0
          for (let k = 0; k < 3; k++) e = Math.max(e, Math.abs(neuf.a[i * 4 + k] - vieux.a[i * 4 + k]))
          if (e > 0) nb[0]++; if (e > 8) nb[1]++; if (e > 40) nb[2]++
          const q = ((h - 1 - Math.floor(i / w)) * w + (i % w)) * 4
          for (let k = 0; k < 3; k++) img[q + k] = e > 8 ? 255 : vieux.a[i * 4 + k] * 0.4
          img[q + 3] = 255
        }
        const c = document.createElement('canvas'); c.width = w; c.height = h
        c.getContext('2d').putImageData(new ImageData(img, w, h), 0, 0)
        return { nb, fausses, appels: [vieux.appels, neuf.appels], triangles: [vieux.triangles, neuf.triangles], image: c.toDataURL('image/png').split(',')[1] }
      }, allege)
      if (images) fs.writeFileSync(`${images}/${page.split('.')[0]}.png`, Buffer.from(r.image, 'base64'))
      const bon = r.nb[1] < 100 && !r.fausses && !erreurs.length
      if (!bon) ko++
      console.log(`${bon ? 'OK ' : 'NON'} ${page} : pixels qui diffèrent un peu ${r.nb[0]}, nettement ${r.nb[1]}, fort ${r.nb[2]} ; matrices fausses ${r.fausses} ; commandes ${r.appels.join(' → ')} ; triangles ${r.triangles.join(' → ')}${erreurs.length ? ' ; ' + erreurs.join(' | ') : ''}`)
    } catch (e) { ko++; console.log(`NON ${page} : ${e.message.split('\n')[0]}`) }
    await p.close()
  }
  await Promise.all([0, 1, 2].map(async () => { while (reste.length) await un(reste.shift()) }))
  await b.close()
  process.exit(ko ? 1 : 0)
})()
