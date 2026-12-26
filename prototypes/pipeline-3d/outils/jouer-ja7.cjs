// Le robot des jeux annexes 8, 11 et 20 (lot JA7), EN TOUCHANT L'ÉCRAN. À lancer à la fois (une page chacune) :
//   marelle : (tournée construite) Lulu propose, on refuse, on la touche ; une case trop tôt ne fait pas sauter Plume, puis
//             trois phrases sautées dans l'ordre, et « Ciel » ;
//   blagues : (tournée construite) Lino propose ; une fin sérieuse, puis les bonnes ; trois visiteurs, Barnabé éclate de rire ;
//   lino    : (pont construit) Lino propose ; un mot bien lu touché, puis les bons ; « Bien lu ! » quand tout est juste.
// Partout : les boutons se touchent au doigt, l'histoire n'a pas bougé d'un pas, et Plume se voit à la fin.
// Usage : node outils/jouer-ja7.cjs marelle|blagues|lino [--captures dossier] [--taille 915x412 | --pixel7] [--vite 8]
const { jouerAnnexe } = require('./robot-annexe.cjs')
const fs = require('node:fs')
const path = require('node:path')
const JEUX = { marelle: 'marelle', blagues: 'blagues', lino: 'lino-lit' }
const texte = (f) => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')

jouerAnnexe({ nom: 'ja7', parties: Object.keys(JEUX), page: (partie) => (partie === 'lino' ? 'pont' : 'tournee'), taille: '915x412' }, async ({ p, partie, page, adresse, capture, etat, verif, dit, pret, choix, toucher, plumeSeVoit }) => {
  /** Tout ce qui se touche dans le panneau est assez grand pour un doigt, et dans l'écran. */
  const auDoigt = async (ou) => {
    const petits = await p.$$eval(`${ou} button`, (l) => l.map((x) => { const r = x.getBoundingClientRect(); return { t: x.textContent, ok: r.width >= 40 && r.height >= 40 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight } }).filter((x) => !x.ok).map((x) => x.t))
    verif(!petits.length, 'boutons trop petits ou hors de l’écran : ' + petits.join(', '))
  }
  await p.goto(adresse(JEUX[partie]))
  await p.waitForSelector('[data-choix="annexe-oui"]')
  const joues = JSON.stringify((await etat()).joues)
  await p.waitForTimeout(600)
  await capture('propose')
  await choix('annexe-non')
  await pret()
  await p.waitForTimeout(900)
  await capture('large')
  await toucher(`annexe:${JEUX[partie]}`)
  await choix('annexe-oui')

  if (partie === 'marelle') {
    const phrases = [...texte('marelle.textes.ts').matchAll(/phrase: '([^']+)', cases: \[([\d, ]+)\]/g)].slice(0, 3).map((m) => ({ mots: m[1].split(' '), cases: m[2].split(',').map(Number) }))
    for (const [i, { mots, cases }] of phrases.entries()) {
      const premiere = `marelle#${cases.indexOf(0)}`
      await p.waitForFunction(([k, c]) => { const e = window.tournee.etat(); return e.pret && e.ouverts.includes(k) && e.ouverts.filter((v) => v.startsWith('marelle#')).length === c }, [premiere, mots.length])
      if (!i) {
        const avant = await p.evaluate(() => window.tournee.plume())
        await toucher(`marelle#${cases.indexOf(2)}`)
        await p.waitForSelector('.marelle-phrase .billet-note:not([hidden])')
        const apres = await p.evaluate(() => window.tournee.plume())
        verif(Math.hypot(avant.x - apres.x, avant.y - apres.y) < 0.12, 'une case trop tôt a fait sauter Plume')
      }
      await p.waitForTimeout(500)
      await capture('phrase')
      await auDoigt('.marelle-phrase')
      for (const [k] of mots.entries()) {
        await toucher(`marelle#${cases.indexOf(k)}`)
        await p.waitForFunction((d) => document.querySelector('.marelle-phrase .billet-texte')?.textContent.startsWith(d), mots.slice(0, k + 1).join(' '))
        if (k === 1) { await p.waitForTimeout(500); await capture('saute') }
      }
      await toucher('marelle#ciel')
      await p.waitForSelector('.marelle-phrase', { state: 'detached' })
      if (i === 2) await capture('ciel')
    }
  } else if (partie === 'blagues') {
    for (let i = 0; i < 4; i++) {
      await p.waitForSelector('.annexe.blagues')
      if (!i) {
        await auDoigt('.annexe')
        await p.click('.annexe [data-mot="serieuse"]')
        await p.click('.annexe .vert')
        await p.waitForSelector('.annexe-note:not([hidden])')
        await auDoigt('.annexe')
      }
      await p.click('.annexe [data-mot="drole"]')
      await capture('blague')
      await p.click('.annexe .vert')
      await p.waitForSelector('.annexe.blagues', { state: 'detached' })
      if (i < 3) { await dit(['toujours mouillée', 'les poissons détestent', 'les oiseaux volent'][i]); await capture('visite') }
      if (i === 2) { await dit('Je tousse'); await capture('barnabe') }
    }
    await dit('HA HA HA')
    await p.waitForTimeout(200)
    await capture('rit')
  } else {
    const phrases = [...texte('lino-lit.textes.ts').split('phrases: [')[1].split('] },')[0].matchAll(/^\s+'([^']+)',$/gm)].map((m) => m[1])
    verif(phrases.length === 5, 'cinq phrases attendues')
    for (const [i, t] of phrases.entries()) {
      await p.waitForFunction((k) => document.querySelector('.lino-titre')?.textContent.includes(`${k} / 5`), i + 1)
      const debut = t.indexOf('['), faux = debut < 0 ? -1 : t.slice(0, debut).split(' ').length - 1
      if (!i) {
        await p.waitForTimeout(400)
        await auDoigt('.annexe')
        await p.click('.lino-mot >> nth=0')
        await p.waitForSelector('.annexe-note:not([hidden])')
        await capture('aide')
        await auDoigt('.annexe')
      }
      await p.click(faux < 0 ? '.annexe [data-mot="bien"]' : `.lino-mot >> nth=${faux}`)
      await p.waitForSelector('.annexe .trouve')
      if (i < 2) await capture('trouve')
    }
  }
  // Le timbre, puis la main rendue.
  await p.waitForSelector('.annexe.gagne')
  await capture('timbre')
  await p.click('.annexe.gagne button')
  // Le tout premier timbre reçu à la poste : Barnabé ouvre aussitôt son album.
  const album = p.waitForSelector('.annexe .annexe-sortie').then((x) => x.click()).catch(() => {})
  const e = await pret()
  void album
  verif(JSON.stringify(e.joues) === joues, 'le jeu annexe a fait avancer l’histoire')
  await p.waitForTimeout(1200)
  await capture('fin')
  if (page === 'tournee') await plumeSeVoit()
})
