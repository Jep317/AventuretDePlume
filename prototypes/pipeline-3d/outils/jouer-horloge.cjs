// Robot du chapitre de l'horloge (lot JH1) : horloge.html et ses pages de lieux, servies ensemble (même origine).
// Il joue comme un enfant, à la souris ou au doigt (--doigt) : il touche ce que le moteur ouvre là où la page dit que c'est, lit
// (« J'ai lu »), prend une montre puis l'autre, choisit, tourne la grande aiguille du cadran. --erreur : d'abord la mauvaise
// montre et quatre mauvaises heures (une aide de plus à chaque fois, puis on relit ensemble : src/aides.ts). Il mène l'horloge des lieux lui-même et ne dessine que ses photos.
// PAGES=horloge,horloge-gare npx vite build ; NODE_PATH=$(npm root -g) CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-horloge.cjs
//   Avec --facon augustin|ecureuils|commande|boulon (lot JH2, l'heure vraie déjà trouvée ; bâtir aussi horloge-riviere) : il va jusqu'à la fin du chapitre
//   (la lettre d'Anatole), par ce chemin-là (--roue : il s'arrête avec la roue dans la tour) ; avec --erreur, d'abord les mauvaises roues, les mauvais colis, le mauvais compte. Pour
//   Boulon : HEROS=boulon, et public/trois/mascottes copié dans le dossier servi.
//   [dossier] [--erreur] [--taille 915x412] [--doigt] [--moment apres-midi] [--captures /tmp/horloge] [--max 400]
const { args, val, lancerNavigateur } = require('./robot.cjs')
const { passerLaFin } = require('./fin-journee-robot.cjs')
const path = require('path')
const fs = require('fs')
;(async () => {
  const AVEC = ['--taille', '--captures', '--max', '--moment', '--jusque', '--ratio', '--facon', '--de', '--heros', '--depuis'], facon = val('--facon', null)
  const dossier = path.resolve(args.find((a, i) => !a.startsWith('--') && !AVEC.includes(args[i - 1])) ?? 'dist-lien')
  const [w, h] = val('--taille', '1100x620').split('x').map(Number), doigt = args.includes('--doigt'), captures = val('--captures', null)
  if (captures) fs.mkdirSync(captures, { recursive: true })
  const serveur = require('./serveur.cjs').servir(dossier).serveur
  const b = await lancerNavigateur()
  const p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: doigt, deviceScaleFactor: Number(val('--ratio', 1)) })
  const erreurs = []
  await require('./heros.cjs').choisir(p)
  await require('./sonde.cjs')(p, 'horloge')
  p.on('pageerror', (e) => erreurs.push(e.message))
  let n = 0
  const fin = async (code, dit) => { console.log(dit); await b.close(); serveur.close(); process.exit(code) }
  try {
    await p.goto(`http://localhost:${serveur.address().port}/horloge.html#muet&vite&sans-relance${facon ? `&depuis=${val('--depuis', 'roue')}&de=${val('--de', facon === 'boulon' ? 'robot' : facon === 'augustin' ? 'dino' : 'owl')}` : '&jusque=heure'}&moment=${val('--moment', 'matin')}${args.includes('--roue') ? '&jusque=roue' : ''}${args.includes('--heros') ? '&heros=' + val('--heros') : ''}`)
    await p.waitForFunction(() => window.horloge, null, { timeout: 60000 })
    const etat = () => p.evaluate(() => window.horloge.etat())
    const cadre = async () => { const e = await etat(); return p.frames().find((f) => e.page && f.url().includes(`/${e.page}`)) }
    const photo = async (nom) => {
      if (!captures) return
      const c = await cadre()
      for (let i = 0; i < 2; i++) { await c?.evaluate(() => { window.scene?.avancer(0.01); window.scene?.rendre() }); await p.waitForTimeout(60) }
      await p.screenshot({ path: path.join(captures, `${String(++n).padStart(2, '0')}-${nom}.jpg`), quality: 80, type: 'jpeg' })
    }
    const toucher = async ([x, y]) => { if (doigt) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y) }
    const cliquer = (c, sel) => (doigt ? c.tap(sel, { force: true, timeout: 5000 }) : c.click(sel, { force: true, timeout: 5000 }))
    await photo('depart')
    await cliquer(p, '#aller')
    let erreur = args.includes('--erreur') ? 5 : 0, bulle = '', fige = null, recit = '', attendu = 0, recompense = args.includes('--roue') || !facon   // (arrêté avant la fin : pas de récompense)
    const t0 = Date.now(), vus = new Set(), essais = {}
    for (;;) {
      if (Date.now() - t0 > Number(val('--max', 400)) * 1000) throw new Error('trop long')
      const e = await etat()
      if (e.erreurs.length || erreurs.length) throw new Error([...e.erreurs, ...erreurs].join(' ; '))
      if (e.fin) { await p.screenshot({ path: '/tmp/horloge-fin.jpg', type: 'jpeg' }); const f = await etat(); console.log(f.journal.join('\n')); if (args.includes('--erreur') && args.includes('heure') && !f.journal.some((l) => l.includes('On relit ensemble'))) throw new Error('après quatre erreurs, on n’a pas relu ensemble'); return fin(0, `VERT en ${Math.round((Date.now() - t0) / 1000)} s : roue ${f.roue}, heure vraie ${f.vraie}, jour ${f.jour}, erreurs montrées ${args.includes('--erreur')}`) }
      // La récompense de la journée (src/fin-journee.ts), à la fin du chapitre.
      if (e.attente === 'fin' && !recompense) { recompense = true; await passerLaFin(p, 'horloge', photo); continue }
      const c = await cadre()
      if (!c || e.carte) { await p.waitForTimeout(100); continue }
      if (fige !== c) { await c.waitForFunction(() => window.scene?.avancer); await c.evaluate(() => window.scene.figer()); fige = c }
      const s = await c.evaluate(() => { for (let i = 0; i < 3; i++) window.scene.avancer(0.12); const v = (q) => { const d = document.querySelector(q); return !!d && !d.hidden }; return { ...window.scene.etat(), lit: v('#lecture-pres'), voila: v('#voila-pilote'), boutons: v('#choix-ecrit') ? [...document.querySelectorAll('#choix-ecrit button')].map((x) => x.dataset.choix) : [] } })
      const r = await p.evaluate(() => { const d = document.querySelector('#recit'); return d.hidden ? '' : d.textContent })
      if (r && r !== recit) { recit = r; const k = r.slice(0, 26); for (let i = 0; i < 7; i++) { await c.evaluate(() => window.scene.avancer(0.12)) } await photo('recit-' + k.replace(/[^a-zA-Zé]+/g, '-')); for (let i = 0; i < 9; i++) { await c.evaluate(() => window.scene.avancer(0.12)) } await photo('recit2-' + k.replace(/[^a-zA-Zé]+/g, '-')) }
      if (e.bulle && e.bulle !== bulle) { bulle = e.bulle; await photo('dit-' + bulle.slice(0, 18).replace(/[^a-zA-Zé]+/g, '-')) }
      const poser = async () => { for (let i = 0; i < 15; i++) await c.evaluate(() => window.scene.avancer(0.1)) }
      if (s.lit) { await poser(); await photo('lire'); await cliquer(c, '#j-ai-lu'); continue }
      if (e.choix.length) {
        const veut = e.choix.find((x) => x === facon || x === e.vers) ?? e.choix[0]
        await photo('choix-' + veut.replace(/[^a-z]+/g, '-'))
        await cliquer(p, `#choix [data-id="${veut}"]`)
        continue
      }
      // La manivelle (lot JH3) : garder le doigt dessus pendant que Plume tourne.
      if (s.tourne) {
        await p.mouse.move(...(await c.evaluate(() => window.scene.robot.ouManivelle())))
        await photo('manivelle')
        await p.mouse.down()
        for (let i = 0; i < 60 && (await c.evaluate(() => { window.scene.avancer(0.12); return window.scene.etat().tourne })); i++) { if (i === 12 || i === 26) await photo('manivelle-tourne'); await p.waitForTimeout(90) }
        await p.mouse.up()
        continue
      }
      // Les trois gestes de la notice : l'ordre lu ; avec --erreur, d'abord la manivelle, puis la porte.
      if (e.attente === 'geste' && e.geste === 'mecanisme') {
        if (!s.pret) continue
        await poser()
        const k = essais.mecanisme ?? 0, fautes = args.includes('--erreur') ? ['tourner-la-manivelle', 'fermer-la-porte', 'tourner-la-manivelle'] : []
        if (!vus.has('notice-tour')) { vus.add('notice-tour'); await photo('mecanisme'); await cliquer(p, '#relire-notice'); await p.waitForTimeout(80); await cliquer(c, '#j-ai-lu'); continue }
        const id = 'geste:' + (fautes[k] ?? GESTES[k - fautes.length])
        if (!s.ouverts.includes(id)) continue          // la page n'a pas encore reçu ce que le moteur ouvre
        for (const x of s.ouverts) if (!(await c.evaluate((q) => window.scene.ou(q), x))) throw new Error('pas à l’écran : ' + x)
        await photo(id.replace(':', '-'))
        const o = await c.evaluate((q) => window.scene.ou(q), id)
        await toucher(o)
        await p.waitForTimeout(60)
        if (await c.evaluate(() => window.scene.etat().pret)) throw new Error(`toucher ${id} en ${o.map(Math.round)} ne fait rien`)
        essais.mecanisme = k + 1
        continue
      }
      // Les gestes de la roue (lot JH2).
      if (e.attente === 'geste' && facon && ROUE[e.geste]) {
        await poser()
        const faux = args.includes('--erreur') ? ROUE[e.geste].faux ?? [] : [], cle = `${e.geste}:${essais[e.geste] ?? 0}`
        if (e.geste === 'guichet') {
          if (!(await c.$('.reserve .sac-10'))) continue
          const sacs = faux[essais.guichet ?? 0] ?? ['10', '2']
          for (const x of sacs) await cliquer(c, `.reserve .sac-${x}`)
          await photo(cle)
          await cliquer(c, '.annexe-boutons .vert')
        } else if (e.geste === 'vieille-roue') {
          if (!(await c.$('.maintenir, .anneau, svg')) && s.pret) continue
          const o = await c.evaluate(() => window.scene.robot.ouRoue('vieille-roue'))
          await p.mouse.move(...o)
          await p.mouse.down()
          for (let i = 0; i < 40 && (await etat()).geste === 'vieille-roue'; i++) { await c.evaluate(() => window.scene.avancer(0.12)); if (i === 14) await photo('boulon-serre'); await p.waitForTimeout(10) }
          await p.mouse.up()
          if ((await etat()).geste) continue
        } else {
          const m = await c.evaluate(() => window.scene.etat().mots)
          if (!m?.pret) continue
          // La caméra s'approche encore ? On attend qu'elle soit arrivée.
          if (m.mots.some((x) => x.px < 28 || !x.entier) && (attendu = (attendu ?? 0) + 1) < 5) continue
          for (const x of m.mots) if (x.px < 28 || !x.entier) throw new Error('illisible : ' + JSON.stringify(x))
          if (!vus.has('notice')) { vus.add('notice'); await photo('notice-bouton'); await cliquer(p, '#relire-notice'); await p.waitForTimeout(80); if (!(await c.isVisible('#j-ai-lu'))) throw new Error('la notice recopiée ne s’ouvre pas'); await photo('notice-relue'); await cliquer(c, '#j-ai-lu'); continue }
          await photo(cle)
          const id = faux[essais[e.geste] ?? 0] ?? ROUE[e.geste].bon
          await toucher(await c.evaluate(([g, x]) => (g === 'roues-en-bois' ? window.scene.ecran(x) : window.scene.robot.ouRoue(x)), [e.geste, id]))
        }
        essais[e.geste] = (essais[e.geste] ?? 0) + 1
        await p.waitForTimeout(60)
        continue
      }
      if (s.voila) {
        const tour = e.geste === 'grandes-aiguilles'          // (--erreur : l'heure de sa montre, puis une heure de plus)
        const cible = tour ? (args.includes('--erreur') ? [5, 6][essais.tour ?? 0] ?? 4 : 4) : erreur > 1 ? 10 : erreur === 1 ? 8 : 9
        if (!vus.has('revoir' + tour)) { vus.add('revoir' + tour); await poser(); await photo('cadran'); await cliquer(c, '[data-choix="revoir"]'); continue }
        await poser()
        const [x, y, ray] = await c.evaluate((t) => window.scene.robot[t ? 'cadranTour' : 'cadran'](), tour)
        // La grande aiguille, tour après tour, jusqu'à l'heure voulue.
        const a = (k) => [x + Math.sin(k) * ray * 0.7, y - Math.cos(k) * ray * 0.7], de = Math.round((await c.evaluate((t) => { const s = window.scene.etat(); return t ? s.cadranTour : s.essai }, tour)) / 60) || 12
        const tours = (cible - de + 12) % 12 > 6 ? ((cible - de + 12) % 12) - 12 : (cible - de + 12) % 12
        await p.mouse.move(...a(0.01))
        await p.mouse.down()
        for (let k = 1; k <= Math.abs(tours) * 12; k++) await p.mouse.move(...a(Math.sign(tours) * k * (Math.PI / 6)))
        await p.mouse.up()
        await poser()
        await photo(`cadran-regle-${cible}`)
        if (tour) essais.tour = (essais.tour ?? 0) + 1
        else if (erreur) erreur--
        await cliquer(c, '#voila-pilote')
        continue
      }
      if (s.boutons.length) {
        await poser()
        await photo('comparer')
        if (!vus.has('loupe')) { vus.add('loupe'); const o = await c.evaluate(() => window.scene.robot.ouMontre('hector')); await toucher(o); await poser(); await photo('loupe'); const g = await c.evaluate(() => window.scene.etat().comparer.loupe); if (g !== 1) throw new Error('la loupe ne s’ouvre pas : ' + g); await toucher(o); await poser() }
        await cliquer(c, `[data-choix="${erreur === 5 ? (erreur--, 'montre-du-capitaine') : 'montre-d-hector'}"]`)
        continue
      }
      if (s.pret && s.ouverts.length) {
        await poser()
        const GARE = 'village.gare', chez = (x) => s.ouverts.includes(x) && x
        // Avec une façon : ce qui se fait ici pour le but dit, sinon le chemin vers son lieu.
        const suivre = () => (e.vers === e.lieu && (chez(ICI[e.but]) || s.ouverts.find((x) => !x.startsWith('village.') && !x.startsWith('riviere.')))) || chez(e.vers) || (e.vers?.startsWith('riviere.') && chez('village.rue-de-mirabou')) || chez(GARE)
        const id = (facon && e.vraie && suivre()) || (s.ouverts.find((x) => !vus.has(x)) ?? s.ouverts[0])
        const o = await c.evaluate((x) => window.scene.ou(x), id)
        if (!o) throw new Error('pas à l’écran : ' + id)
        await photo('toucher-' + id.replace(/[^a-z]+/g, '-'))
        await toucher(o)
        // Au doigt, le navigateur donne un toucher trop près d'un bouton rond du bas à ce bouton : l'enfant vise le rond, un peu plus haut.
        if (doigt && await c.evaluate(() => window.scene.etat().pret)) await toucher([o[0], o[1] - 20])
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
/** Ce qui se touche pour chaque but, là où il se fait. */
const ICI = { 'la-notice': 'notice-de-l-horloge', 'qui-a-une-roue': 'chef-de-gare', 'au-guichet': 'guichet', 'la-vieille-roue': 'vieille-roue', 'chez-augustin': 'augustin', 'chez-les-ecureuils': 'roues-en-bois', 'remonter': 'mecanisme', 'mettre-a-l-heure': 'grandes-aiguilles' }
const GESTES = ['poser-la-roue', 'fermer-la-porte', 'tourner-la-manivelle']
/** Les gestes de la roue : le bon, et ce que --erreur essaie d'abord. */
const ROUE = {
  guichet: { faux: [['10', '5'], ['10', '5'], ['10', '5']] }, 'vieille-roue': {},
  'roues-en-bois': { bon: 'douze-dents', faux: ['huit-dents', 'dix-dents', 'huit-dents'] },
  'colis-du-train': { bon: 'roue-d-horloge', faux: ['roue-de-velo', 'roue-de-moulin', 'roue-de-velo'] },
}
const photoFin = (p) => p.screenshot({ path: '/tmp/horloge-rouge.jpg', type: 'jpeg' }).catch(() => {})
