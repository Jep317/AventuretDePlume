// Le robot de la caméra fixe (23/12, rendu.ts : CAMERA_FIXE) : dans chaque page du lien construit, dès qu'une vue est posée,
// il glisse le doigt (ou la souris), tourne la molette et pince : la caméra ne doit pas bouger. Puis la même page avec
// `#camera=libre` : elle doit bouger (sinon l'essai ne prouverait rien).
// Usage : [CHROMIUM=…] node outils/jouer-camera-fixe.cjs [--lien dossier] [--pages tournee,pont] [--doigt]
const { chromium, devices } = require('playwright')
const args = process.argv.slice(2), val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const doigt = args.includes('--doigt')
const pages = val('--pages', 'arrivee,tri,tournee,pont,rive-est,grottes-jeu,bateau,montagne-alpage,qg,ponton').split(',')
;(async () => {
  const s = require('./serveur.cjs').servir(val('--lien', __dirname + '/../apercus/prologue'))
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const fautes = []
  /** De combien la caméra bouge quand on la tire (m), la page arrêtée : ses propres mouvements ne comptent pas. */
  const essai = async (page, plus) => {
    const c = await b.newContext(doigt ? { ...devices['Pixel 7 landscape'], deviceScaleFactor: 1 } : { viewport: { width: 960, height: 540 } })
    const p = await c.newPage()
    await p.goto(`${s.base}${page}.html#muet${plus}`)
    await p.waitForFunction(() => window.rendu && window.rendu.camera.position.length() > 0.01 && document.querySelector('canvas').width > 300, null, { timeout: 90000 })
    await p.waitForTimeout(1500)
    const d = await p.evaluate(({ doigt }) => {
      const R = window.rendu, v = document.querySelector('canvas'), ou = () => [...R.camera.position.toArray(), ...R.orbit.target.toArray()]
      const jete = (type, id, x, y) => v.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: doigt ? 'touch' : 'mouse', button: 0, buttons: 1, clientX: x, clientY: y, bubbles: true, cancelable: true }))
      // Sans capture : un pointeur fabriqué n'en a pas. Tout se joue d'un trait : aucune image de la page entre-temps.
      v.setPointerCapture = v.releasePointerCapture = () => {}
      const avant = ou()
      jete('pointerdown', 7, 400, 200); for (let i = 1; i < 12; i++) jete('pointermove', 7, 400 + 20 * i, 200 + 6 * i)
      if (doigt) { jete('pointerdown', 8, 200, 300); for (let i = 1; i < 12; i++) jete('pointermove', 8, 200 - 10 * i, 300) ; jete('pointerup', 8, 90, 300) }
      jete('pointerup', 7, 620, 266)
      v.dispatchEvent(new WheelEvent('wheel', { deltaY: 400, clientX: 400, clientY: 200, bubbles: true, cancelable: true }))
      R.orbit.update()
      const apres = ou()
      return Math.max(...apres.map((x, i) => Math.abs(x - avant[i])))
    }, { doigt })
    await c.close()
    return d
  }
  for (const page of pages) {
    const fixe = await essai(page, ''), libre = await essai(page, '&camera=libre')
    const ok = fixe < 1e-3 && libre > 0.02
    console.log(`${ok ? 'OK' : 'NON'} ${page} : tirée, elle bouge de ${fixe.toFixed(3)} m ; libre, de ${libre.toFixed(2)} m`)
    if (!ok) fautes.push(page)
  }
  await b.close()
  if (fautes.length) { console.log('ECHEC : ' + fautes.join(', ')); process.exit(1) }
  console.log('La caméra est fixe partout.')
  process.exit(0)
})().catch((e) => { console.error(e); process.exit(1) })
