// Le robot du poème de Pépin porté à Rosalie (chapitre du mystère, lot JE5), dans la page du village construite
// (dist-tournee/tournee.html#enquete&poeme=…), EN TOUCHANT L'ÉCRAN :
//   signer   le jour : la place, le chemin de la boulangerie, le poème choisi dans la sacoche, puis Rosalie ; elle est invitée
//            à la fête avec Pépin ;
//   sans-nom le soir : Rosalie est sur la place ; on la touche tout de suite ; la flûte au loin.
// Les deux à la fois. Vérifié : le but dit, l'objet parti de la sacoche, le moment joué, Plume et Rosalie dans l'image.
// Usage : [CHROMIUM=…] node outils/jouer-poeme.cjs [--voie signer|sans-nom] [--taille 915x412] [--captures dossier] [--vite 6]
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2), val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const captures = val('--captures', '/tmp/poeme')
fs.mkdirSync(captures, { recursive: true })
const verif = (c, m) => { if (!c) throw new Error(m) }
const VOIES = { signer: { taille: '1280x720', objet: 'poeme-signe', moment: 'porter-le-poeme.signe', but: 'Rosalie est à la boulangerie', dit: 'C’est Pépin !' }, 'sans-nom': { taille: '915x412', plus: '&soir', objet: 'poeme-bleu', moment: 'porter-le-poeme.sans-nom', but: 'Rosalie est là !', dit: 'Comme c’est joli' } }
const { choisir, adresse } = require('./heros.cjs')
;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const base = adresse('tournee', path.resolve(__dirname, '../dist-tournee/tournee.html'))
  let rate = 0
  await Promise.all(Object.entries(VOIES).filter(([v]) => val('--voie', v) === v).map(async ([voie, V]) => {
    const debut = Date.now(), [width, height] = val('--taille', V.taille).split('x').map(Number)
    const p = await (await b.newContext({ viewport: { width, height } })).newPage()
    await choisir(p)
    p.setDefaultTimeout(180000)   // deux pages à la fois sur une machine chargée
    const fautes = []; let n = 0
    p.on('pageerror', (e) => fautes.push(e.message))
    const capture = (nom) => p.screenshot({ path: `${captures}/${voie}-${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 82, type: 'jpeg' })
    const etat = () => p.evaluate(() => window.tournee.etat())
    const dit = (x) => p.waitForFunction((x) => window.tournee?.etat().journal.some((l) => l.includes(x)), x)
    const toucher = async (vers) => {
      await p.waitForFunction((v) => { const e = window.tournee?.etat(); return e?.pret && e.ouverts.includes(v) }, vers)
      let o = null
      for (let k = 0, fixe = 0; k < 90 && fixe < 4; k++) { const a = o; await p.waitForTimeout(150); o = await p.evaluate((x) => window.tournee.ou(x), vers); fixe = o && a && Math.hypot(o.x - a.x, o.y - a.y) < 1 ? fixe + 1 : 0 }
      await p.mouse.click(o.x, o.y)
    }
    try {
      await p.goto(`${base}#enquete&poeme=${voie}${V.plus ?? ''}&vite=${val('--vite', '6')}&muet&calme`)
      await dit(V.but); await capture('place')
      if (voie === 'signer') {
        await toucher('village.boulangerie')
        await dit('J’ai le poème pour Rosalie')
        await p.waitForFunction(() => window.tournee.etat().pret); await p.waitForTimeout(600); await capture('chez-rosalie')
        verif((await etat()).ouverts.includes('jouer:chez-rosalie'), 'le carnet ne se touche plus')
        await p.click('#sacoche .enveloppe'); await p.waitForFunction((o) => window.tournee.etat().choisie === o, V.objet)
      }
      await toucher(`jouer:${V.moment}`)
      for (let k = 0; k < 4; k++) { await p.waitForTimeout(250); await capture(`donne-${k}`) }
      await dit(V.dit); await capture('elle-dit')
      await p.waitForFunction((m) => window.tournee.etat().pret && window.tournee.etat().joues.includes(m), V.moment)
      await p.waitForTimeout(700); await capture('apres')
      const e = await etat()
      verif(!e.sacoche.includes(V.objet), `encore dans la sacoche : ${e.sacoche}`)
      const v = await p.evaluate(() => window.tournee.plume())
      verif(Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95, 'Plume hors de l’image')
      verif(!fautes.length, 'erreurs : ' + fautes.join(' | '))
      console.log(`${voie} : OK (${n} captures, ${Math.round((Date.now() - debut) / 1000)} s)`)
    } catch (x) { rate++; await capture('echec').catch(() => {}); const e = await etat().catch(() => ({})); console.log(`${voie} : ÉCHEC ${x.message.split('\n')[0]} ${fautes.join(' | ')}\n${JSON.stringify({ lieu: e.lieu, ouverts: e.ouverts, but: e.but, journal: e.journal?.slice(-12) })}`) }
  }))
  await b.close()
  process.exit(rate ? 1 : 0)
})()
