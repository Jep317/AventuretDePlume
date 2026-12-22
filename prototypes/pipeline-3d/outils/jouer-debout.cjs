// L'aventure sur un téléphone tenu DEBOUT qui ne sait pas se verrouiller en paysage (iPhone) : la page se couche d'un
// quart de tour (src/jouer.css, #tout) ; ce robot vérifie que le tableau voit bien un écran couché et que le doigt
// tombe juste, même un peu à côté de la cible (marge du doigt, src/navigation.ts).
// Usage : node outils/jouer-debout.cjs [dossier du lien, apercus/prologue par défaut] [--captures dossier]
const path = require('path')
const { chromium } = require('playwright')
const args = process.argv.slice(2)
const k = args.indexOf('--captures'), captures = k < 0 ? null : args.splice(k, 2)[1]
const L = 412, H = 915
const verifier = (ok, quoi) => { if (!ok) throw new Error(quoi); console.log('ok :', quoi) }

;(async () => {
  const { serveur } = require('./serveur.cjs').servir(path.resolve(args[0] ?? path.join(__dirname, '../apercus/prologue')))
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const c = await b.newContext({ viewport: { width: L, height: H }, hasTouch: true, isMobile: true })
    await c.addInitScript(() => { Element.prototype.requestFullscreen = undefined })   // comme un iPhone
    const p = await c.newPage(), erreurs = []
    p.on('pageerror', (e) => erreurs.push(e.message))
    const photo = (n) => (captures ? p.screenshot({ path: path.join(captures, `debout-${n}.png`) }) : null)
    await p.goto(`http://localhost:${serveur.address().port}/jouer.html#tableau=rive-est&arrivee=pont&vite=6&muet`)
    await p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 240000 })
    await p.tap('#aller', { force: true })   // le bouton respire : jamais « immobile » pour le robot
    const f = p.frames().find((x) => x.url().includes('/rive-est.html'))
    const [w, h] = await f.evaluate(() => [innerWidth, innerHeight])
    verifier(w === H && h === L, `le tableau est couché (${w} × ${h})`)
    const toucher = ({ x, y }) => p.touchscreen.tap(L - y, x)   // du tableau couché à l'écran debout
    await f.waitForSelector('#j-ai-lu', { state: 'visible', timeout: 240000 })
    await p.waitForTimeout(500)
    await toucher(await f.evaluate(() => { const r = document.querySelector('#j-ai-lu').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } }))
    await f.waitForFunction(() => window.rive.etat().pret, null, { timeout: 240000 })
    await p.waitForTimeout(2500)
    await photo('halte')
    const o = await f.evaluate(() => window.rive.ou('jouer:regarder-au-loin'))
    await toucher({ x: o.x + 18, y: o.y })
    await p.waitForTimeout(1200)
    const journal = await f.evaluate(() => window.rive.etat().journal)
    verifier(journal.some((l) => l.startsWith('touché') && l.includes('regarder-au-loin')), 'le doigt, 18 points à côté, touche la longue-vue')
    verifier(!erreurs.length, `aucune erreur de page ${erreurs}`)
  } finally { await b.close(); serveur.close() }
})().catch((e) => { console.error(e); process.exit(1) })
