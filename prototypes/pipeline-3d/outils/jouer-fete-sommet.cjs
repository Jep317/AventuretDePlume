// Le robot du sommet de la fête, JOUÉ (lot JF3) : l'arrivée dans le brouillard, les invités qui viennent tous, les décorations posées
// (au doigt, puis en glissant), la table dressée, « C'est prêt ! », le soir, le secret de Mamie Bérénice, la règle lue, la clochette
// reçue ; la page s'arrête juste avant « le-ciel-s-assombrit ». Vérifie aussi la règle de la foule (deux modèles entiers de loin).
// Usage : node outils/jouer-fete-sommet.cjs [dist-fete-sommet/fete-sommet.html] [--taille 915x412] [--images dossier] [--adresse voie=A&devine] [--peu]
//   --peu : une décoration seulement ; --adresse secret : commence au tableau 6.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d }
  const fichier = args.find((a) => a.endsWith('.html')) ?? 'dist-fete-sommet/fete-sommet.html'
  const [w, h] = opt('--taille', '1280x720').split('x').map(Number), images = opt('--images', null), adresse = opt('--adresse', '')
  if (images) fs.mkdirSync(images, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: w, height: h } })
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  await p.goto('file://' + path.resolve(fichier) + `#muet&${adresse}`)
  await p.waitForFunction(() => window.feteSommet, null, { timeout: 120000 })
  let rates = 0, n = 0
  const verifier = (c, quoi) => { if (!c) rates++; console.log(c ? 'OK ' : 'RATÉ', quoi) }
  const etat = () => p.evaluate(() => window.feteSommet.etat())
  /** Fait passer `s` secondes de jeu (la boucle est arrêtée : rien n'est dessiné, sauf à chaque réplique pour la page de relecture). */
  const passer = async (s) => { for (let k = 0; k < s * 4; k++) { await p.evaluate(async (relecture) => { for (let k = 0; k < 5; k++) { window.feteSommet.avancer(0.05); await 0 } if (relecture) { const d = document.querySelector('#bulle').hidden ? '' : document.querySelector('#dit').textContent; if (d !== window.dernierDit) { window.dernierDit = d; window.feteSommet.rendre() } } }, !!process.env.RELECTURE); await p.evaluate(() => new Promise((ok) => setTimeout(ok, 0))) } }
  const image = async (nom) => { if (!images) return; await p.evaluate(() => window.feteSommet.rendre()); await p.screenshot({ path: path.join(images, `${String(++n).padStart(2, '0')}-${nom}.jpg`), quality: 82 }) }
  const attendre = async (f, quoi, arg, s = 120) => {
    for (let k = 0; k < s * 4; k++) { if (await p.evaluate(f, arg)) return; await passer(0.25) }
    console.log('RATÉ', 'attendu : ' + quoi, JSON.stringify((await etat()).journal.slice(-6)), (await etat()).erreurs.join())
    await image('bloque'); await b.close(); process.exit(1)
  }
  const secret = adresse.includes('secret')
  await p.evaluate(() => window.feteSommet.figer())
  await p.evaluate(() => document.querySelector('#aller').click())          // (le bouton respire : jamais « stable »)
  if (!secret) {
    await passer(0.9); await image('arrivee')
    await passer(3); await image('leve'); await attendre(() => window.feteSommet.etat().vue === 'ile', 'la vue de l’île'); await passer(3); await image('ile'); await attendre(() => window.feteSommet.etat().vue === 'large', 'le retour'); await passer(3); await image('arrivent')
    await attendre(() => window.feteSommet.etat().vue === 'barnabe', 'Barnabé parle'); await passer(0.9); await image('barnabe')
    await attendre(() => window.feteSommet.etat().attente === 'plateau', 'le plateau de décorations'); await passer(1.5)
    let e = await etat()
    const attendus = e.fete.invites.filter((i) => i.qui !== 'barnabe' && (i.qui !== 'pepin' || i.place === 'estrade')).length
    verifier(e.ici === attendus && e.marchent === 0, `les ${attendus} invités sont tous arrivés (${e.ici}, ${e.marchent} en marche)`)
    verifier(e.brume === 0, 'le brouillard s’est levé')
    verifier(e.entiers <= 2, `${e.entiers} modèles entiers dans la vue large`)
    await image('plateau')
    // Les décorations : la première au toucher, la deuxième en glissant le jeton, puis les autres.
    const milieu = async (s) => { const r = await p.locator(s).first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2] }
    const decos = e.jetons.filter((j) => !['assiettes', 'gateau', 'corbeille', 'gourmandise'].includes(j)), plats = e.jetons.filter((j) => !decos.includes(j))
    verifier(decos.length === 6, 'six décorations sur le plateau')
    const poser = async (j, k) => {
      const [x, y] = await milieu(`[data-jeton="${j}"]`)
      if (k === 1) { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 20, y - 40, { steps: 3 }) } else await p.mouse.click(x, y)
      await passer(0.5)
      if (k === 0 || j === 'gateau') await image(`pris-${j}`)
      const ronds = await p.locator('.endroit').count()
      if (!ronds) verifier(false, `aucun endroit pour ${j}`)
      const dehors = await p.evaluate(() => Array.from(document.querySelectorAll('.endroit'), (o) => { const r = o.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return x < 5 || y < 5 || x > innerWidth - 5 || y > innerHeight - 5 || (document.elementFromPoint(x, y) !== o && !document.elementFromPoint(x, y)?.classList.contains('endroit')) ? o.dataset.endroit : null }).filter(Boolean))
      verifier(!dehors.length, `${j} : ${ronds} endroits, tous à portée${dehors.length ? ' SAUF ' + dehors.join(', ') : ''}`)
      const [a, c] = await milieu('.endroit')
      if (k === 1) { await p.mouse.move(a, c, { steps: 4 }); await p.mouse.up() } else await p.mouse.click(a, c)
      await attendre((j) => { const e = window.feteSommet.etat(); return e.accroches.some((x) => x.startsWith(j + '@')) || e.servis.includes(j) }, `${j} posé`, j, 10)
      await attendre(() => window.feteSommet.etat().attente === 'plateau', 'le plateau revient')
    }
    const l = args.includes('--peu') ? decos.slice(0, 1) : decos
    for (const [k, j] of l.entries()) await poser(j, k)
    e = await etat()
    verifier(e.faits['fete.decorations'] === l.length, `le moteur compte ${l.length} décoration(s)`)
    verifier(!e.pret, 'pas de bouton « C’est prêt ! » avant la table')
    await passer(0.7); await image('decore')
    for (const j of plats) await poser(j, 9)
    await attendre(() => window.feteSommet.etat().pret, 'le bouton « C’est prêt ! »')
    await passer(0.7); await image('table')
    verifier((await etat()).joues['dresser-la-table'] === 1, 'la table est dressée')
    await p.evaluate(() => document.querySelector('#plateau .pret').click())
  }
  await attendre(() => window.feteSommet.etat().vue === 'mamie', 'Mamie s’avance'); await passer(1.5); await image('mamie')
  await attendre(() => window.feteSommet.etat().vue === 'barnabe', 'Barnabé répond'); await passer(0.5); await image('barnabe-soir')
  await attendre(() => window.feteSommet.etat().attente === 'toucher', 'la règle à toucher'); await passer(1.5); await image('regle-a-toucher')
  let e = await etat()
  verifier(e.moment === 'soir' && e.soir === 1, 'le soir est tombé')
  verifier(e.ouvert.includes('regle-gravee'), 'la règle gravée se touche')
  const ou = await p.evaluate(() => window.feteSommet.ou('regle-gravee'))
  verifier(ou && ou[0] > 0 && ou[0] < w && ou[1] > 0 && ou[1] < h, `la règle est dans l’image (${ou?.map(Math.round)})`)
  await p.mouse.click(...ou)
  await attendre(() => window.feteSommet.etat().lit, 'la règle lue de près'); await passer(0.5); await image('regle-lue')
  await p.evaluate(() => document.querySelector('#j-ai-lu').click())
  await attendre(() => window.feteSommet.etat().don > 0.05, 'le passage'); await image('passage'); await attendre(() => window.feteSommet.etat().don === 1, 'la lampe et la clochette dans les ailes'); await passer(0.15); await image('clochette')
  await attendre(() => window.feteSommet.etat().vue === 'tous', 'tout le monde applaudit'); await passer(0.7); await image('tous')
  await attendre(() => window.feteSommet.etat().fin, 'la fin')
  e = await etat()
  verifier(e.sacoche.includes('clochette-des-gardiens'), 'la clochette est dans la sacoche')
  verifier(e.attend === 'le-ciel-s-assombrit', 'le moteur est prêt pour la première étoile')
  const dits = e.journal.filter((l) => /^(Mamie|Plume|Barnabé|Rosalie|Bérénice)/.test(l))
  console.log(dits.join('\n'))
  verifier(!erreurs.length && !e.erreurs.length, `aucune erreur${erreurs.length + e.erreurs.length ? ' : ' + [...erreurs, ...e.erreurs].join(' | ') : ''}`)
  await b.close()
  console.log(rates ? `${rates} vérification(s) ratée(s)` : `Sommet de la fête ${w}x${h} ${adresse} : tout est bon`)
  process.exit(rates ? 1 : 0)
})()
