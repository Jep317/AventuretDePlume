// Le robot des boutons reliés à leur flèche (Jérémie, 24/12, src/liens-boutons.ts), à la souris :
//   - la halte du matin (montagne.html : les boutons sont dans une page, les flèches dans l'autre) : sur « Vers l'alpage »,
//     une fois les ronds éteints, la flèche de la lisière se montre SEULE ; sur la flèche, le bouton s'éclaire, lui seul ;
//   - la halte de la rive est (rive-est.html, boutons communs de src/boutons.ts) : « Prendre le petit train », et le train.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-boutons-fleches.cjs [dossier construit] [--captures dossier]
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2)
const captures = args.includes('--captures') ? args[args.indexOf('--captures') + 1] : null
const dossier = path.resolve(args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--captures') ?? 'apercus/prologue')
const verifier = (ok, quoi, vu) => { if (!ok) throw new Error(`RATÉ : ${quoi} ${JSON.stringify(vu)}`); console.log('OK ', quoi) }
;(async () => {
  if (captures) fs.mkdirSync(captures, { recursive: true })
  const { serveur } = require('./serveur.cjs').servir(dossier)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: 1145, height: 840 } })
  const fautes = []
  p.on('pageerror', (e) => fautes.push(e.message))
  await require('./heros.cjs').choisir(p)
  const photo = async (nom) => { if (captures) await p.screenshot({ path: path.join(captures, `${nom}.jpg`), quality: 85 }) }
  const eclaires = () => p.evaluate(() => Array.from(document.querySelectorAll('button.designe'), (x) => x.dataset.id ?? x.dataset.choix))
  /** `page` : celle des flèches ; `ronds` et `ou` : ce qu'elle dit au robot. */
  async function essayer(quoi, page, ronds, ou, bouton, vers, id) {
    const vus = () => page.evaluate(ronds)
    // La souris loin de tout ; les ronds de l'arrivée s'éteignent.
    await p.mouse.move(600, 640)
    for (let i = 0; (await vus()).length; i++) { if (i > 400) throw new Error('les ronds ne s’éteignent pas'); await p.waitForTimeout(100) }
    await p.hover(bouton)
    let l = []
    for (let i = 0; i < 40 && !l.length; i++) { l = await vus(); await p.waitForTimeout(40) }
    verifier(l.length && l[0].vers === vers, `${quoi} : sur le bouton, sa flèche se montre`, l)
    verifier(l.length === 1, `${quoi} : elle seule`, l)
    await p.waitForTimeout(500)
    await photo(`${id}-bouton`)
    l = await vus()
    const r = l.find((x) => x.vers === vers) ?? (await page.evaluate(ou, vers))
    await p.mouse.move(r.x, r.y)
    await p.waitForFunction(() => document.querySelector('button.designe'), null, { timeout: 15000 }).catch(() => {})
    const e = await eclaires()
    verifier(e.join() === id, `${quoi} : sur la flèche, son bouton s'éclaire, lui seul`, e)
    await photo(`${id}-fleche`)
    await p.mouse.move(600, 640)
    await p.waitForFunction(() => !document.querySelector('button.designe'), null, { timeout: 15000 })
    verifier(true, `${quoi} : la souris partie, il s'éteint`)
  }
  try {
    const port = serveur.address().port
    await p.goto(`http://localhost:${port}/montagne.html#muet&vite&voie=A&sans-annexes`)
    await p.waitForFunction(() => window.montagne, null, { timeout: 90000 })
    await p.click('#aller', { force: true })
    await p.waitForFunction(() => window.montagne.etat().attente === 'choix', null, { timeout: 120000 })
    await p.waitForTimeout(2500)
    const c = p.frames().find((f) => f.url().includes('/montagne-halte'))
    const R = () => window.scene.ronds(), O = (v) => { const q = window.scene.ou(v); return q && { x: q[0], y: q[1] } }
    await essayer('halte, alpage', c, R, O, '#choix button[data-id="alpage"]', 'foret.lisiere', 'alpage')
    await essayer('halte, observatoire', c, R, O, '#choix button[data-id="observatoire"]', 'montagne.observatoire', 'observatoire')

    await p.goto(`http://localhost:${port}/rive-est.html#arrivee=pont&vite=6&muet`)
    await p.waitForFunction(() => window.rive?.etat().lecture, null, { timeout: 180000 })
    await p.click('#j-ai-lu')
    await p.waitForFunction(() => window.rive.etat().pret && window.rive.etat().boutons.includes('train'), null, { timeout: 60000 })
    await p.waitForTimeout(2500)
    await essayer('rive est, train', p, () => window.rive.ronds(), (v) => window.rive.ou(v), '#choix-ecrit button[data-choix="train"]', 'train', 'train')
    verifier(!fautes.length, 'aucune erreur dans la page', fautes)
  } catch (e) { console.error(e.message, fautes); await photo('rate'); process.exitCode = 1 }
  await b.close()
  serveur.close()
})()
