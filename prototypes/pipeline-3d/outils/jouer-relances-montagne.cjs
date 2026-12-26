// Robot des relances de la montée (24/12) : une fois le chemin choisi à la halte, « L'alpage ou l'observatoire ? » ne se
// redit plus. À la vitesse du jeu : la consigne à la halte, le bouton « Vers l'alpage », puis dans la forêt l'enfant
// attend sans rien toucher (la première relance dit le but, le papier bleu ; la deuxième, les chemins d'ici), touche le sentier de l'alpage, et Plume monte sans que
// rien ne soit redit en marchant.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-relances-montagne.cjs [dossier]
const { lancerNavigateur } = require('./robot.cjs')
const path = require('path')
;(async () => {
  const serveur = require('./serveur.cjs').servir(path.resolve(process.argv[2] ?? 'apercus/prologue')).serveur
  const b = await lancerNavigateur()
  const p = await b.newPage({ viewport: { width: 640, height: 360 } })
  const etat = () => p.evaluate(() => window.montagne.etat())
  const attendre = (f, a, ms = 120000) => p.waitForFunction(f, a, { timeout: ms, polling: 200 })
  const verifier = (ok, quoi, l) => { if (!ok) throw new Error(`${quoi}\n${l.join('\n')}`); console.log('ok :', quoi) }
  // Tout ce qui s'écrit dans la bulle, avec l'heure.
  await p.goto(`http://localhost:${serveur.address().port}/montagne.html#muet&sans-annexes`)
  await p.waitForFunction(() => window.montagne, null, { timeout: 90000 })
  await p.evaluate(() => {
    window.dites = []
    let avant = ''
    setInterval(() => { const b = document.querySelector('#bulle'), t = b.hidden ? '' : document.querySelector('#dit').textContent; if (t && t !== avant) window.dites.push(t); avant = t }, 50)
  })
  const dites = () => p.evaluate(() => window.dites)
  const MO17 = /alpage ou l.observatoire/
  await p.click('#aller', { force: true })
  await attendre(() => window.montagne.etat().attente === 'choix')
  await p.waitForTimeout(4000)
  verifier((await dites()).some((t) => MO17.test(t)), 'la halte demande le chemin', await dites())
  await p.click('#choix button[data-id="alpage"]')
  const auChoix = (await dites()).length
  await attendre(() => { const e = window.montagne.etat(); return e.lieu === 'foret.murmures' && e.attente === 'toucher' && window.montagne.scene().etat().pret })
  // Les chemins se disent à l'arrivée ; puis rien n'est touché : la relance.
  const nb = () => p.evaluate(() => window.dites.filter((t) => t.includes('monte à l’alpage')).length)
  await attendre(() => window.dites.filter((t) => t.includes('monte à l’alpage')).length >= 2, null, 90000)
  verifier((await nb()) === 2, 'dans la forêt, la deuxième relance dit les chemins d’ici', await dites())
  { const l = await dites(), but = l.findIndex((t) => t.includes('Tiens, un papier bleu')); verifier(but >= 0 && but < l.map((t) => t.includes('monte à l’alpage')).lastIndexOf(true), 'la première dit le but : le papier bleu', l) }
  await attendre(() => document.querySelector('#bulle').hidden)
  let ou = null
  for (let i = 0; i < 40 && !ou; i++) { ou = await p.evaluate(() => window.montagne.scene().ou('montagne.alpage')); if (!ou) await p.waitForTimeout(250) }
  await p.mouse.click(...ou)
  // La balançoire des écureuils ou le sentier (lot BA) : à pied.
  await attendre(() => window.montagne.etat().attente === 'choix')
  await p.click('#choix button[data-id="sentier"]')
  await attendre(() => !window.montagne.scene().etat().pret, null, 10000)
  const enRoute = (await dites()).length, t0 = Date.now()
  await attendre(() => window.montagne.etat().lieu === 'montagne.alpage', null, 300000)
  const marche = Math.round((Date.now() - t0) / 1000)
  verifier((await dites()).length === enRoute, `rien n'est redit pendant la montée (${marche} s de marche)`, (await dites()).slice(enRoute))
  verifier(!(await dites()).slice(auChoix).some((t) => MO17.test(t)), 'une fois le chemin choisi, la question ne revient pas', await dites())
  const e = await etat()
  if (e.erreurs.length) throw new Error(e.erreurs.join(' ; '))
  await b.close(); serveur.close()
})().catch((e) => { console.error(e); process.exit(1) })
