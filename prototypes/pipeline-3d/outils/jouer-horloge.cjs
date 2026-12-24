// Robot du chapitre de l'horloge (lot JH1) : horloge.html et ses pages de lieux, servies ensemble (même origine).
// Il joue comme un enfant, à la souris ou au doigt (--doigt) : il touche ce que le moteur ouvre là où la page dit que c'est, lit
// (« J'ai lu »), prend une montre puis l'autre, choisit, tourne la grande aiguille du cadran. --erreur : d'abord la mauvaise
// montre et deux mauvaises heures. Il mène l'horloge des lieux lui-même et ne dessine que ses photos.
// PAGES=horloge,horloge-gare npx vite build ; NODE_PATH=$(npm root -g) CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-horloge.cjs
//   [dossier] [--erreur] [--taille 915x412] [--doigt] [--moment apres-midi] [--captures /tmp/horloge] [--max 60]
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2), opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
  const AVEC = ['--taille', '--captures', '--max', '--moment', '--jusque', '--ratio']
  const dossier = path.resolve(args.find((a, i) => !a.startsWith('--') && !AVEC.includes(args[i - 1])) ?? 'dist-lien')
  const [w, h] = opt('--taille', '1100x620').split('x').map(Number), doigt = args.includes('--doigt'), captures = opt('--captures', null)
  if (captures) fs.mkdirSync(captures, { recursive: true })
  const serveur = require('./serveur.cjs').servir(dossier).serveur
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: doigt, deviceScaleFactor: Number(opt('--ratio', 1)) })
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  let n = 0
  const fin = async (code, dit) => { console.log(dit); await b.close(); serveur.close(); process.exit(code) }
  try {
    await p.goto(`http://localhost:${serveur.address().port}/horloge.html#muet&vite&sans-relance&moment=${opt('--moment', 'matin')}${args.includes('--heros') ? '&heros=' + opt('--heros') : ''}`)
    await p.waitForFunction(() => window.horloge, null, { timeout: 60000 })
    const etat = () => p.evaluate(() => window.horloge.etat())
    const cadre = async () => { const e = await etat(); return p.frames().find((f) => e.page && f.url().includes(`/${e.page}`)) }
    const photo = async (nom) => {
      if (!captures) return
      const c = await cadre()
      for (let i = 0; i < 2; i++) { await c?.evaluate(() => { window.scene.avancer(0.01); window.scene.rendre() }); await p.waitForTimeout(60) }
      await p.screenshot({ path: path.join(captures, `${String(++n).padStart(2, '0')}-${nom}.jpg`), quality: 80, type: 'jpeg' })
    }
    const toucher = async ([x, y]) => { if (doigt) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y) }
    const cliquer = (c, sel) => (doigt ? c.tap(sel, { force: true, timeout: 5000 }) : c.click(sel, { force: true, timeout: 5000 }))
    await photo('depart')
    await cliquer(p, '#aller')
    let erreur = args.includes('--erreur') ? 3 : 0, bulle = '', fige = null, recit = ''
    const t0 = Date.now(), vus = new Set()
    for (;;) {
      if (Date.now() - t0 > Number(opt('--max', 100)) * 1000) throw new Error('trop long')
      const e = await etat()
      if (e.erreurs.length || erreurs.length) throw new Error([...e.erreurs, ...erreurs].join(' ; '))
      if (e.fin) { await p.screenshot({ path: '/tmp/horloge-fin.jpg', type: 'jpeg' }); const f = await etat(); console.log(f.journal.join('\n')); return fin(0, `VERT en ${Math.round((Date.now() - t0) / 1000)} s : heure vraie ${f.vraie}, jour ${f.jour}, erreurs montrées ${args.includes('--erreur')}`) }
      const c = await cadre()
      if (!c || e.carte) { await p.waitForTimeout(100); continue }
      if (fige !== c) { await c.waitForFunction(() => window.scene?.avancer); await c.evaluate(() => window.scene.figer()); fige = c }
      const s = await c.evaluate(() => { for (let i = 0; i < 3; i++) window.scene.avancer(0.12); const v = (q) => { const d = document.querySelector(q); return !!d && !d.hidden }; return { ...window.scene.etat(), lit: v('#lecture-pres'), voila: v('#voila-pilote'), boutons: v('#choix-ecrit') ? [...document.querySelectorAll('#choix-ecrit button')].map((x) => x.dataset.choix) : [] } })
      const r = await p.evaluate(() => { const d = document.querySelector('#recit'); return d.hidden ? '' : d.textContent })
      if (r && r !== recit) { recit = r; const k = r.slice(0, 26); for (let i = 0; i < 7; i++) { await c.evaluate(() => window.scene.avancer(0.12)) } await photo('recit-' + k.replace(/[^a-zA-Zé]+/g, '-')); for (let i = 0; i < 9; i++) { await c.evaluate(() => window.scene.avancer(0.12)) } await photo('recit2-' + k.replace(/[^a-zA-Zé]+/g, '-')) }
      if (e.bulle && e.bulle !== bulle) { bulle = e.bulle; await photo('dit-' + bulle.slice(0, 18).replace(/[^a-zA-Zé]+/g, '-')) }
      const poser = async () => { for (let i = 0; i < 15; i++) await c.evaluate(() => window.scene.avancer(0.1)) }
      if (s.lit) { await poser(); await photo('lire'); await cliquer(c, '#j-ai-lu'); continue }
      if (e.choix.length) { await photo('choix'); await cliquer(p, `#choix [data-id="${e.choix[0]}"]`); continue }
      if (s.voila) {
        const cible = erreur > 1 ? 10 : erreur === 1 ? 8 : 9
        if (!vus.has('revoir')) { vus.add('revoir'); await poser(); await photo('cadran'); await cliquer(c, '[data-choix="revoir"]'); continue }
        await poser()
        const [x, y, ray] = await c.evaluate(() => window.scene.robot.cadran())
        // La grande aiguille, tour après tour, jusqu'à l'heure voulue.
        const a = (k) => [x + Math.sin(k) * ray * 0.7, y - Math.cos(k) * ray * 0.7], de = (await c.evaluate(() => window.scene.etat().essai)) / 60 || 12
        const tours = (cible - de + 12) % 12 > 6 ? ((cible - de + 12) % 12) - 12 : (cible - de + 12) % 12
        await p.mouse.move(...a(0.01))
        await p.mouse.down()
        for (let k = 1; k <= Math.abs(tours) * 12; k++) await p.mouse.move(...a(Math.sign(tours) * k * (Math.PI / 6)))
        await p.mouse.up()
        await poser()
        await photo(`cadran-regle-${cible}`)
        if (erreur) erreur--
        await cliquer(c, '#voila-pilote')
        continue
      }
      if (s.boutons.length) {
        await poser()
        await photo('comparer')
        if (!vus.has('loupe')) { vus.add('loupe'); const o = await c.evaluate(() => window.scene.robot.ouMontre('hector')); await toucher(o); await poser(); await photo('loupe'); const g = await c.evaluate(() => window.scene.etat().comparer.loupe); if (g !== 1) throw new Error('la loupe ne s’ouvre pas : ' + g); await toucher(o); await poser() }
        await cliquer(c, `[data-choix="${erreur === 3 ? (erreur--, 'montre-du-capitaine') : 'montre-d-hector'}"]`)
        continue
      }
      if (s.pret && s.ouverts.length) {
        await poser()
        const id = s.ouverts.find((x) => !vus.has(x)) ?? s.ouverts[0]
        const o = await c.evaluate((x) => window.scene.ou(x), id)
        if (!o) throw new Error('pas à l’écran : ' + id)
        await photo('toucher-' + id.replace(/[^a-z]+/g, '-'))
        await toucher(o)
        if (await c.evaluate(() => window.scene.etat().pret)) throw new Error(`toucher ${id} en ${o.map(Math.round)} ne fait rien`)
        if (e.but !== 'demain-matin') vus.add(id)
        continue
      }
      await p.waitForTimeout(30)
    }
  } catch (x) {
    await photoFin(p)
    const e = await p.evaluate(() => window.horloge?.etat?.()).catch(() => null)
    await fin(1, 'ROUGE ' + x.message + '\n' + erreurs.join('\n') + '\n' + (JSON.stringify(e && { ...e, joues: undefined }, null, 1) ?? '').slice(0, 2500))
  }
})()
const photoFin = (p) => p.screenshot({ path: '/tmp/horloge-rouge.jpg', type: 'jpeg' }).catch(() => {})
