// Le robot des outils communs des jeux annexes (lot JA0) : il joue le banc (dist-annexes/annexes.html) EN TOUCHANT
// L'ÉCRAN : écrire un mot (deux erreurs, l'aide, puis juste ; « tout à coup » avec sa touche espace), composer une phrase
// (se tromper trois fois, finir), la phrase libre, payer (trop, pas assez, juste ; la bourse baisse), rendre la monnaie,
// la proposition refusée, un timbre, l'album (28 places, la page d'après), arrêter à tout moment ; et le registre qui
// tient après un rechargement et résiste à un contenu illisible. À chaque écran : tout tient dans l'image, sans défiler.
// Usage : [CHROMIUM=…] node outils/jouer-annexes.cjs [--captures dossier] [--pixel7 | --taille 1280x720 | --debout]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = val('--captures', '/tmp/annexes')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
fs.mkdirSync(dossier, { recursive: true })

;(async () => {
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
  const ctx = await b.newContext(args.includes('--pixel7') ? devices['Pixel 7 landscape'] : args.includes('--debout') ? devices['Pixel 7'] : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  p.setDefaultTimeout(8000)
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const verif = (c, m) => { if (!c) throw new Error(m) }
  const etat = () => p.evaluate(() => window.banc.etat())
  const url = 'file://' + path.resolve(__dirname, '../dist-annexes/annexes.html') + '#muet&sans-relance'
  let n = 0
  // Rien ne dépasse, rien ne défile, chaque bouton visible fait au moins 38 px de haut.
  const cadre = async (nom) => {
    await p.waitForTimeout(450)
    await p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.png` })
    const r = await p.evaluate(() => {
      const a = document.querySelector('.annexe'), out = []
      if (!a) return ['pas de panneau']
      if (a.scrollHeight > a.clientHeight + 1) out.push(`défile (${a.scrollHeight} > ${a.clientHeight})`)
      if (a.scrollWidth > a.clientWidth + 1) out.push(`trop large (${a.scrollWidth} > ${a.clientWidth})`)
      for (const e of a.querySelectorAll('button, .case')) {
        if (getComputedStyle(e).visibility === 'hidden') continue
        const q = e.getBoundingClientRect()
        if (!q.width) continue
        if (q.left < 0 || q.top < 0 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) out.push(`dépasse : ${e.textContent || e.className}`)
        if (e.tagName === 'BUTTON' && q.height < 38) out.push(`trop petit au doigt : ${e.textContent} (${Math.round(q.height)} px)`)
      }
      return out
    })
    verif(!r.length, `${nom} : ${r.join(' ; ')}`)
  }
  const ouvrir = async (id) => { await p.click(`[data-essai="${id}"]`); await p.waitForFunction(() => window.banc.etat().occupe) }
  const fini = async (id) => { await p.waitForFunction(() => !window.banc.etat().occupe); return (await etat()).resultats[id] }
  const taper = async (mot) => {
    for (const c of mot) {
      const t = p.locator(`.touches [data-lettre="${c === '"' ? '\\"' : c}"]`)
      if (!(await t.count())) await p.click('.touches .plus')
      await t.first().click()
      if (await p.locator('.touches .plus.ouvert').count()) await p.click('.touches .plus')
    }
  }
  const valider = () => p.click('.annexe .vert')
  const note = () => p.textContent('.annexe-note')

  await p.goto(url)
  await p.waitForFunction(() => window.banc)
  await p.evaluate(() => localStorage.clear())
  await p.reload()
  await p.waitForFunction(() => window.banc)

  // Écrire : le mot n'est écrit nulle part ; vide, deux erreurs (la case orange), l'aide, puis juste.
  const mot = (await etat()).mots[0]
  await ouvrir('ecrire')
  await p.waitForFunction(() => window.banc.etat().dites.length > 0)
  verif(!(await p.textContent('.annexe')).includes(mot), 'le mot à écrire se lit à l’écran')
  verif((await p.$eval('#bulle', (x) => getComputedStyle(x).visibility)) === 'hidden', 'la bulle de la page montre le mot')
  await valider()
  await cadre('ecrire-vide')
  const faux = mot[0] + (mot[1] === 'z' ? 'x' : 'z')
  await taper(faux); await valider()
  verif((await p.locator('.case.erreur').count()) === 0, 'la première erreur désigne déjà la case')
  await valider()
  verif((await p.locator('.case.erreur').count()) === 1, 'la deuxième erreur ne montre pas la case')
  await cadre('ecrire-erreur')
  await p.click('.annexe .aide')
  await cadre('ecrire-aide')
  const juste = await p.locator('.case.juste').count()
  await taper(mot.slice(juste)); await valider()
  await cadre('ecrire-juste')
  await valider()
  verif((await fini('ecrire')) === 'hinted', `écrire : ${(await etat()).resultats.ecrire}`)
  await ouvrir('tout-a-coup')
  await taper('tout à coup')
  await cadre('ecrire-espace')
  await valider(); await valider()
  verif((await fini('tout-a-coup')) === 'perfect', 'tout à coup')
  // Arrêter à tout moment ; le clavier de l'ordinateur marche aussi.
  await ouvrir('ecrire'); await p.click('.annexe-sortie')
  verif((await fini('ecrire')) === null, 'arrêter ne rend pas null')
  const mot3 = (await etat()).mots[2]
  await ouvrir('ecrire')
  for (const c of mot3) await p.keyboard.press(c)
  await p.keyboard.press('Enter'); await p.keyboard.press('Enter')
  verif((await fini('ecrire')) === 'perfect', `au clavier : ${mot3}`)
  console.log(`écrire : OK (${mot}, tout à coup, ${mot3})`)

  // La phrase : trois erreurs, l'enfant finit quand même.
  const poser = async (l) => { for (const t of l) await p.locator('.phrase-tas .etiquette:not(.prise)', { hasText: new RegExp(`^${t.replace('.', '\\.')}$`) }).click() }
  await ouvrir('phrase')
  await poser(['Le chat', 'sur', 'dort', 'le bateau.'])
  await valider(); verif(/Relis/.test(await note()), 'phrase : première aide')
  await cadre('phrase-relire')
  await valider(); verif((await p.locator('.phrase-ligne .tenue').count()) === 1, 'phrase : le début juste ne reste pas')
  await poser(['sur', 'dort', 'le bateau.']); await valider()
  verif((await p.locator('.phrase-ligne .tenue').count()) === 2, 'phrase : pas d’étiquette posée')
  await cadre('phrase-aide')
  await poser(['dans', 'le bateau.']); await valider(); await cadre('phrase-juste'); await valider()
  verif((await fini('phrase')).join(' ') === 'Le chat dort dans le bateau.', 'phrase')
  await ouvrir('libre'); await poser(['Soupe', 'de cailloux', 'au miel']); await valider(); await valider()
  verif((await fini('libre')).join(' ') === 'Soupe de cailloux au miel', 'phrase libre')
  console.log('étiquettes : OK')

  // Payer 7 : trop, pas assez (le total s'écrit), juste ; la bourse baisse de 7.
  const sac = (v) => p.click(`.reserve [data-sac="${v}"]`)
  const avant = (await etat()).annexes.gemmes
  await ouvrir('acheter')
  await sac(5); await sac(5); await valider(); verif(/trop/.test(await note()), 'payer : trop')
  verif(await p.locator('.payer-total').isHidden(), 'payer : le total est donné d’avance')
  await cadre('payer-trop')
  await p.click('.comptoir .sac'); await valider(); verif(/manque/.test(await note()), 'payer : pas assez')
  verif(await p.locator('.payer-total').isVisible(), 'payer : le total ne vient pas aider')
  await sac(2); await cadre('payer-juste'); await valider(); await valider()
  verif((await fini('acheter')) === true && (await etat()).annexes.gemmes === avant - 7, 'payer : la bourse')
  await ouvrir('acheter'); await p.click('.annexe-sortie'); await fini('acheter')
  verif((await etat()).annexes.gemmes === avant - 7, 'arrêter a coûté des gemmes')
  await ouvrir('rendre'); await sac(2); await sac(2); await cadre('rendre'); await valider(); await valider()
  verif((await fini('rendre')) === true, 'rendre la monnaie')
  for (const g of [23, 16, 9]) { await ouvrir('acheter'); await sac(5); await sac(2); await valider(); await valider(); await fini('acheter'); verif((await etat()).annexes.gemmes === g - 7, 'achats de suite') }
  await p.click('[data-essai="acheter"]'); await p.waitForTimeout(200)
  verif(!(await p.locator('.annexe').count()), 'une bourse trop petite ouvre quand même le comptoir')
  await fini('acheter')
  console.log('payer : OK')

  await ouvrir('proposer'); await p.click('[data-choix="annexe-non"]'); verif((await fini('proposer')) === false, 'une autre fois')
  await ouvrir('proposer'); await p.click('[data-choix="annexe-oui"]'); verif((await fini('proposer')) === true, 'je t’aide')

  // Le timbre, l'album : 28 places en tout, le timbre gagné en couleurs, encore là après un rechargement.
  await ouvrir('timbre'); await cadre('timbre'); await valider(); await fini('timbre')
  await p.reload(); await p.waitForFunction(() => window.banc)
  await ouvrir('album')
  verif((await p.locator('.album-page .timbre:not(.vide)').count()) === 1, 'album : le timbre gagné ne se voit pas')
  let places = 0
  for (let k = 0; k < 7; k++) {
    places += await p.locator('.place-timbre').count()
    await p.locator('.place-timbre').last().click()
    await cadre(`album-${k + 1}`)
    if (k < 6) await p.click('.album-pages button:last-child')
  }
  verif(places === 28, `album : ${places} places`)
  await p.click('.annexe-sortie'); await fini('album')
  // Tous gagnés (pour juger les 28 dessins).
  for (let k = 1; k < 28; k++) { await p.click('[data-essai="timbre"]'); await p.click('.annexe .vert'); await fini('timbre') }
  await ouvrir('album')
  for (let k = 7; k > 0; k--) { await cadre(`album-plein-${k}`); if (k > 1) await p.click('.album-pages button:first-child') }
  await p.click('.annexe-sortie')
  // Un registre illisible : la page repart à neuf, sans erreur.
  await p.evaluate(() => localStorage.setItem('plume.aventure.annexes.essai', '{cassé'))
  await p.reload(); await p.waitForFunction(() => window.banc)
  verif((await etat()).annexes.timbres.length === 0, 'registre illisible')
  verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
  console.log(`album, registre : OK ; ${n} captures dans ${dossier}`)
  await b.close()
})().catch((e) => { console.error(e); process.exit(1) })
