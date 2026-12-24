// Le robot de la poste de l'enquête (lot ED1) : de vrais touchers sur le banc d'essai, comme un enfant.
//   PAGE=poste-enquete npx vite build ; CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-poste-enquete.cjs [dossier] [--pixel7]
// Le meuble en trois fois (la planche refuse avant), la terre et le trou qui se découvrent, un portrait écarté puis rendu,
// la lampe éteinte d'un toucher, les trois cachettes (les yeux à la même hauteur), le retour au jour ; aucune erreur.
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const pixel7 = process.argv.includes('--pixel7')
  const dir = process.argv.slice(2).find((a) => !a.startsWith('--')) || '/tmp/jouer-poste-enquete'
  const suf = pixel7 ? '-pixel7' : ''
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const ctx = await b.newContext(pixel7 ? { viewport: { width: 915, height: 412 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } })
  const p = await ctx.newPage()
  const erreurs = []
  p.on('pageerror', (e) => erreurs.push(e.message))
  // (le vestiaire se lit par fetch : refusé en file://, sans rapport avec ce décor)
  p.on('console', (m) => m.type() === 'error' && !/vestiaire/.test(m.text()) && !/ERR_FAILED/.test(m.text()) && erreurs.push(m.text()))
  await p.goto('file://' + path.resolve(__dirname, '../dist-poste-enquete/poste-enquete.html'))
  await p.waitForFunction(() => window.essai, null, { timeout: 120000 })
  let ok = true
  const verifier = (c, quoi) => { console.log(`${c ? 'OK  ' : 'RATÉ'} ${quoi}`); if (!c) ok = false }
  const etat = () => p.evaluate(() => window.essai.etat())
  const visible = (id) => p.evaluate((x) => window.essai.visible(x), id)
  const pose = () => p.waitForFunction(() => window.essai.etat().immobile, null, { timeout: 20000, polling: 100 })
  const photo = (n) => p.screenshot({ path: path.join(dir, `${n}${suf}.png`) })
  const vue = async (v) => { await p.evaluate((x) => window.essai.cadrer(x), v); await p.waitForTimeout(400) }
  async function toucher(nom) {
    const xy = await p.evaluate((n) => window.essai.ecran(n), nom)
    if (!xy) throw new Error(`rien à l'écran pour ${nom}`)
    if (pixel7) await p.touchscreen.tap(xy[0], xy[1]); else await p.mouse.click(xy[0], xy[1])
    await p.waitForTimeout(300)
    await pose()
    const j = (await etat()).journal
    verifier(j[j.length - 1] === nom, `toucher « ${nom} » (lu : ${j[j.length - 1]})`)
  }
  const bouton = (s) => p.evaluate((x) => document.querySelector(x).click(), s)
  // Le jour : le meuble, la planche.
  verifier(!(await visible('terre')) && !(await visible('trou')) && !(await visible('empreinte')) && !(await visible('grand_sac')), 'au matin, rien ne trahit la planche')
  await vue('large'); await photo('large')
  await bouton('[data-planche="ouverte"]')
  verifier((await etat()).planche === 'fermee', 'la planche ne s\'ouvre pas sous le meuble')
  await vue('meuble'); await photo('meuble-en-place')
  for (let k = 1; k <= 3; k++) { await toucher('meuble'); verifier((await etat()).pousse === k, `poussée ${k} sur 3`) }
  verifier(await visible('terre'), 'la terre fraîche se découvre'); await photo('meuble-pousse')
  await vue('trappe'); await photo('planche-fermee')
  await bouton('[data-planche="soulevee"]'); await pose(); await p.waitForTimeout(300); await photo('planche-soulevee')
  await bouton('[data-planche="ouverte"]'); await pose(); await p.waitForTimeout(300); await photo('planche-ouverte')
  verifier(await visible('trou'), 'le trou se voit, planche ouverte')
  // Les suspects.
  await vue('suspects'); await photo('suspects')
  for (const s of ['gisele', 'rosalie']) await toucher(`suspect.${s}`)
  verifier((await etat()).ecartes.join() === 'gisele,rosalie', 'deux portraits dans la rangée des écartés'); await photo('ecartes')
  await toucher('ecarte.gisele')
  verifier((await etat()).ecartes.join() === 'rosalie', 'un portrait écarté reprend sa place')
  // La nuit de guet.
  await bouton('#guet'); await p.waitForTimeout(500); await photo('guet-lampe')
  verifier(await visible('grand_sac'), 'le grand sac est là la nuit')
  await toucher('lampe')
  verifier(!(await etat()).lampe, 'la lampe s\'éteint d\'un toucher'); await photo('guet-noir')
  for (const c of ['sac', 'comptoir', 'porte']) {
    await vue('guet')
    await toucher(`cachette.${c}`)
    verifier((await etat()).cachette === c, `cachée : ${c}`)
    await p.waitForTimeout(500); await photo(`cachette-${c}`)
  }
  await bouton('#patte'); await p.waitForTimeout(600); await photo('apres-la-patte')
  verifier(await visible('empreinte') && await visible('lettre_violette_3'), 'l\'empreinte et la troisième lettre')
  await bouton('#guet'); await p.waitForTimeout(300)
  verifier(!(await visible('grand_sac')) && await visible('empreinte'), 'au matin suivant : plus de sac, l\'empreinte est restée')
  verifier(erreurs.length === 0, `aucune erreur${erreurs.length ? ' : ' + erreurs.join(' | ') : ''}`)
  await b.close()
  console.log(ok ? 'ROBOT VERT' : 'ROBOT ROUGE')
  process.exit(ok ? 0 : 1)
})()
