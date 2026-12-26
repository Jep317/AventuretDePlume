// Le robot du jeu annexe 2, le petit théâtre (lot JA3), dans la page de la tournée construite (dist-tournee/tournee.html),
// EN TOUCHANT L'ÉCRAN : Hector propose devant son théâtre, on refuse (il ne redemande pas), on le touche ; on lit
// et on choisit les quatre cartes ; on écrit (une erreur, puis juste), on s'en va au milieu, on revient et on reprend au même
// mot ; on relit, la troupe joue ; l'affiche, le timbre. Puis on rouvre le cahier, on dit sa préférée, on rejoue, on passe la
// fin. Rechargé : tout est là. Dans la rue, chacun est rentré chez soi. L'histoire n'a pas bougé d'un pas.
// Usage : [CHROMIUM=…] [SONDE=dossier] node outils/jouer-theatre.cjs [--piece hector,mer,cheval,musique] [--captures dossier]
//         [--taille 1280x720 | --pixel7 | --debout] [--vite 6] [--spectacle : seulement jouer la pièce, une image par réplique]
//         [--lettre : la lettre de la boulangerie touchée pendant la visite, à chaque moment, puis le théâtre retrouvé ; --des 3 : à partir du quatrième moment]
const { devices } = require('playwright')
const { args, val, verif, lancerNavigateur } = require('./robot.cjs')
const path = require('node:path')
const fs = require('node:fs')
const dossier = val('--captures', '/tmp/theatre')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
const [hero, ou, probleme, fin] = val('--piece', 'margot,mer,cheval,voyage').split(',')
fs.mkdirSync(dossier, { recursive: true })
const FAUTE = 'zz'

;(async () => {
  const b = await lancerNavigateur()
  const ctx = await b.newContext(args.includes('--pixel7') ? { ...devices['Pixel 7 landscape'] } : args.includes('--debout') ? { ...devices['Pixel 7'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./heros.cjs').choisir(p)
  p.setDefaultTimeout(60000)
  await require('./sonde.cjs')(p, 'theatre')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  const page = require('./heros.cjs').adresse('tournee', path.resolve(__dirname, '../dist-tournee/tournee.html')), reste = `annexe=theatre&vite=${val('--vite', '6')}&muet&calme&sans-relance`
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.tournee.etat())
  const sain = () => verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
  const dit = async (morceau, fois = 1) => p.waitForFunction(([x, k]) => window.tournee.etat().journal.filter((l) => l.includes(x)).length >= k, [morceau, fois])
  const pret = async () => { await p.waitForFunction(() => { const e = window.tournee?.etat(); return e?.pret && e.noir < 0.05 && !e.panneau }); sain(); return etat() }
  const toucher = async (vers) => {
    const e = await pret()
    verif(e.ouverts.includes(vers), `« ${vers} » ne se touche pas (${e.ouverts.join(', ')})`)
    await p.waitForTimeout(500)
    const o = await p.evaluate((x) => window.tournee.ou(x), vers)
    verif(o, `${vers} n'est pas dans l'écran`)
    await p.mouse.click(o.x, o.y)
  }
  // Un panneau tient dans l'écran, sans défiler, et ses boutons se touchent au doigt.
  const cadre = async (nom) => {
    await p.waitForTimeout(400)
    await capture(nom)
    const r = await p.evaluate(() => {
      const a = document.querySelector('.annexe'), out = []
      if (!a) return ['pas de panneau']
      if (a.scrollHeight > a.clientHeight + 1 || a.scrollWidth > a.clientWidth + 1) out.push(`défile (${a.scrollWidth}x${a.scrollHeight} dans ${a.clientWidth}x${a.clientHeight})`)
      for (const e of a.querySelectorAll('button, .case, .trou, .texte-piece p')) {
        const q = e.getBoundingClientRect()
        if (getComputedStyle(e).visibility === 'hidden' || !q.width) continue
        if (q.left < 0 || q.top < 0 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) out.push(`dépasse : ${e.textContent || e.className}`)
        if (e.tagName === 'BUTTON' && q.height < 38) out.push(`trop petit au doigt : ${e.textContent} (${Math.round(q.height)} px)`)
      }
      return out
    })
    verif(!r.length, `${nom} : ${r.join(' ; ')}`)
  }
  // Pendant l'écriture, la 3D derrière le panneau est figée : sans carte graphique, chaque toucher attendrait son image.
  const figer = () => p.evaluate(() => window.tournee.figer()), reprendre = () => p.evaluate(() => window.tournee.reprendre())
  const carte = async (titre, id) => {
    await p.waitForSelector(`.annexe.theatre >> text=${titre}`)
    verif(await p.locator('.annexe .vert').isDisabled(), `« ${titre} » : une carte est déjà choisie`)
    await p.click(`[data-mot="${id}"]`)
    await cadre(`carte-${id}`)
    await p.click('.annexe .vert')
  }
  const taper = async (mot) => { for (const c of mot) await p.locator(`.touches [data-lettre="${c}"]`).first().click() }
  const valider = () => p.click('.annexe .vert')
  const ecrire = async (mot, erreur) => {
    await p.waitForSelector('.annexe.ecrire .trou:not(.plus-tard)')
    verif(!(await p.textContent('.annexe.ecrire')).toLowerCase().includes(mot), `« ${mot} » se lit à l'écran`)
    if (erreur) { await taper(FAUTE); await valider(); await cadre('ecrire-erreur'); await p.click('.annexe >> text=Tout effacer') }
    await taper(mot)
    await valider()
    await cadre(`ecrit-${mot.replace(/\W/g, '-')}`)
    await valider()
  }
  const MOTS = [{ cheval: 'cheval', soleil: 'chaud', boite: 'cadeau' }[probleme], 'tout à coup', { cheval: 'anorak', soleil: 'eau', boite: 'ballon' }[probleme], { musique: 'chanter', dodo: 'lit', voyage: 'bateau' }[fin]]
  const HEROS = { hector: 'Hector', lucien: 'Lucien', margot: 'Margot' }

  if (args.includes('--spectacle')) {
    // Seulement la représentation : une image à chaque réplique, pour juger à l'œil (et la sonde pendant ce temps).
    await p.goto(`${page}#${reste}&sans-annexes&annexes=neuf`)
    await p.waitForFunction(() => window.tournee?.etat().pret, null, { timeout: 120000 })
    await p.evaluate((x) => { window.fini = false; void window.tournee.jouerPiece(x).then(() => (window.fini = true)) }, { hero, ou, probleme, fin })
    let avant = null
    while (!(await p.evaluate(() => window.fini))) {
      const e = await etat()
      if (e.bulle && e.bulle !== avant) { avant = e.bulle; await p.waitForTimeout(120); await capture(e.bulle.slice(0, 24).normalize('NFD').replace(/[^\w]+/g, '-')) }
      await p.waitForTimeout(60)
    }
    sain()
    console.log(`spectacle ${hero}, ${ou}, ${probleme}, ${fin} : OK ; ${n} images dans ${dossier}`)
    return b.close()
  }

  if (args.includes('--lettre')) {
    // De la porte du théâtre, on voit la lettre du rebord : la toucher arrête la visite, quoi qu'il se passe, et Plume la prend.
    const bouton = (id) => p.locator(`[data-choix="${id}"]`)
    const MOMENTS = {
      'pendant qu’Hector parle': () => dit('Nous avons une scène'),
      'pendant la question': () => bouton('annexe-oui').waitFor(),
      'après « Une autre fois »': async () => { await bouton('annexe-non').click(); await dit('Le rideau t’attendra') },
      'en marchant vers la porte': () => bouton('annexe-oui').click(),
    }
    for (const [nom, attendre] of Object.entries(MOMENTS).slice(Number(val('--des', '0')))) {
      await p.goto('about:blank'); await p.goto(`${page}#${reste.replace(/vite=\d+/, nom.startsWith('en marchant') ? 'vite=1' : 'vite=2')}&annexes=neuf`)
      await p.waitForFunction(() => window.tournee, null, { timeout: 120000 })
      await attendre()
      // (L'image s'approche encore, parfois : on vise la lettre quand elle ne bouge plus. Le pas de la porte, lui, ne dure pas : l'image est posée.)
      let o = nom.startsWith('en marchant') ? await p.evaluate(() => window.tournee.lettreRebord().find((x) => x.ou === 'place')) : null
      for (let k = 0; k < 40 && !nom.startsWith('en marchant'); k++) {
        const vue = await p.evaluate(() => window.tournee.lettreRebord().find((x) => x.ou === 'place'))
        const calme = o && Math.hypot(vue.x - o.x, vue.y - o.y) < 4
        o = vue
        if (calme) break
        await p.waitForTimeout(120)
      }
      verif(o?.vu && o.dedans, `${nom} : la lettre n'est pas dans l'image`)
      await (args.includes('--pixel7') ? p.touchscreen.tap(o.x, o.y) : p.mouse.click(o.x, o.y))
      await dit('la visite du théâtre s’arrête')
      const avant = (await etat()).journal.length
      await p.waitForFunction(() => { const e = window.tournee.etat(); return e.pret && e.noir < 0.05 && e.decor === 'village.boulangerie' })
      await p.waitForTimeout(1500)
      const e = await etat()
      await capture('lettre-prise')
      verif(e.joues.includes('lettre-de-la-fenetre') && e.sacoche.includes('lettre-recette') && !e.lettresVues.includes('lettre'), `${nom} : la lettre n'est pas prise`)
      verif(e.pret && !e.panneau && !e.boutons.length && !e.journal.slice(avant).some((l) => l.startsWith('Hector')), `${nom} : la visite continue (${e.boutons} ; ${e.journal.slice(avant).join(' / ')})`)
      sain()
      console.log(`lettre touchée ${nom} : prise, OK ; dit ensuite : ${e.but?.texte}`)
    }
    // La lettre remise à Rosalie, puis le théâtre comme avant.
    await toucher('jouer:remettre.recette'); await dit('remettre.recette')
    await toucher('village.place'); await p.waitForFunction(() => window.tournee.etat().decor === 'village.place')
    await toucher('annexe:theatre'); await bouton('annexe-oui').click()
    await p.waitForSelector('.annexe.theatre'); await cadre('theatre-apres')
    sain()
    console.log(`lettre donnée, théâtre retrouvé, on y entre : OK ; ${n} captures dans ${dossier}`)
    return b.close()
  }

  await p.goto(`${page}#${reste}&annexes=neuf`)
  await p.waitForSelector('[data-choix="annexe-non"]', { state: 'visible', timeout: 120000 })
  await p.waitForTimeout(500); await capture('proposition')
  await p.click('[data-choix="annexe-non"]')
  await dit('Le rideau t’attendra')
  let e = await pret()
  verif(e.lieu === 'village.place' && !e.annexes.timbres.length && (await p.evaluate(() => window.tournee.theatre().dresse)), 'refuser a changé quelque chose')
  const joues = e.joues.join()
  await p.waitForTimeout(1200)
  verif((await etat()).pret && !(await p.locator('[data-choix="annexe-oui"]').count()), 'Hector redemande')
  const sol = await p.evaluate(() => window.tournee.ouEst('plume'))
  verif(Math.hypot(sol.x - 0.4, sol.z + 1) > 1, `Plume est dans la fontaine (${sol.x}, ${sol.z})`)
  await capture('place')

  // Inventer, commencer à écrire, s'en aller.
  await toucher('annexe:theatre'); await p.click('[data-choix="annexe-oui"]')
  await p.waitForSelector('.annexe.theatre'); await figer()
  await carte('Qui est le héros', hero); await carte('Où est-on', ou); await carte('Quel est le problème', probleme); await carte('Comment ça finit', fin)
  await ecrire(MOTS[0], true)
  await p.waitForSelector('.annexe.ecrire .mot-ecrit, .annexe.ecrire .trou'); await p.click('.annexe-sortie'); await reprendre()
  e = await pret()
  verif(e.annexes.traces.theatre?.brouillon?.[0]?.ecrits === 1 && !e.annexes.timbres.length, 'le brouillon n’est pas gardé : ' + JSON.stringify(e.annexes.traces))
  // Revenir : au même mot, sans rechoisir.
  await toucher('annexe:theatre'); await dit('n’est pas finie'); await p.click('[data-choix="annexe-oui"]')
  await p.waitForSelector('.annexe.ecrire'); await figer()
  for (const m of MOTS.slice(1)) await ecrire(m)
  await p.waitForSelector('.annexe.relire')
  const texte = await p.$$eval('.texte-piece p', (l) => l.map((x) => x.textContent))
  verif(texte.length === 4 && texte[0].startsWith(HEROS[hero]) && MOTS.every((m) => texte.join(' ').toLowerCase().includes(m)), 'le texte relu : ' + texte.join(' / '))
  await cadre('relire')
  await p.click('.annexe .vert'); await reprendre()
  for (const [k, t] of texte.entries()) {
    await dit(`Plume : ${t}`); await p.waitForTimeout(250); await capture(`scene-${k + 1}`)
    const vue = await p.evaluate(() => window.tournee.plume())
    verif(Math.abs(vue.x) < 1, 'Plume n’est pas dans la salle')
  }
  await dit('Tu peux te relever'); await capture('trop-saluer')
  await p.waitForSelector('.annexe.gagne')
  const joue = (await etat()).journal, dites = joue.slice(joue.findLastIndex((l) => l.includes('on joue : '))).filter((l) => / : [A-ZÉ]/.test(l))
  verif(dites.length > 6 && new Set(dites).size === dites.length, 'une réplique est dite deux fois : ' + dites.join(' / '))
  await p.waitForTimeout(700); await capture('timbre'); await p.click('.annexe .vert')
  e = await pret()
  verif(e.annexes.timbres.join() === 'theatre' && e.annexes.traces.theatre.pieces.length === 1 && !e.annexes.traces.theatre.brouillon.length, 'registre : ' + JSON.stringify(e.annexes))
  verif(e.joues.join() === joues, 'le jeu annexe a fait avancer l’histoire')
  await p.waitForTimeout(500); await capture('affiche')
  console.log(`théâtre : refus, cartes, brouillon repris, ${MOTS.join(', ')}, la pièce, l'affiche, le timbre : OK`)

  // Le cahier : la préférée, rejouer, passer la fin.
  await toucher('annexe:theatre'); await p.click('[data-choix="annexe-oui"]'); await p.click('[data-choix="theatre-revoir"]')
  await p.waitForSelector('.annexe.cahier'); await p.click('.page-cahier'); await p.click('.annexe >> text=Ma préférée')
  await dit('Ta préférée'); await cadre('cahier')
  await p.click('.annexe .vert')
  await dit(`Plume : ${texte[1]}`, 2); await p.click('.theatre-passer')
  e = await pret()
  verif(e.annexes.traces.theatre.preferee === 0 && e.annexes.traces.theatre.pieces.length === 1 && e.annexes.timbres.length === 1, 'la préférée : ' + JSON.stringify(e.annexes.traces))
  verif(!(await p.evaluate(() => window.tournee.theatre().enScene)) && !(await p.locator('.theatre-passer').isVisible()), 'la pièce passée n’est pas finie')
  console.log('cahier : préférée, rejouée, passée : OK')

  // Dans la rue, chacun est rentré ; Mila ne propose pas son mot doux juste après (proposer.ts, REPIT).
  // De la boulangerie, on voit le théâtre : Hector est resté devant sa porte (Jérémie, 23/12).
  const ouHector = () => p.evaluate(() => window.tournee.ouSeTient('hector'))
  const devant = await ouHector()
  await toucher('village.boulangerie')
  await p.waitForFunction(() => window.tournee.etat().decor === 'village.boulangerie')
  await pret(); await capture('boulangerie')
  const vuDeLa = await ouHector()
  verif(devant.length === 1 && vuDeLa.length === 1 && vuDeLa[0].cle === 'place' && vuDeLa[0].vu && Math.hypot(vuDeLa[0].x - devant[0].x, vuDeLa[0].z - devant[0].z) < 0.1, `de la boulangerie, Hector n'est plus devant son théâtre (${JSON.stringify([devant, vuDeLa])})`)
  await toucher('village.place')
  await p.waitForFunction(() => window.tournee.etat().decor === 'village.place')
  await pret()
  await toucher('village.rue-de-mirabou')
  await p.waitForFunction(() => window.tournee.etat().lieu === 'village.rue-de-mirabou')
  e = await pret(); await capture('rue')
  verif(['mila', 'lucien', 'hector', 'milo', 'lucie'].every((x) => e.gens.includes(x)), 'il manque quelqu’un dans la rue')
  const chez = await p.evaluate(() => { const o = window.tournee.ouEst('perso:hector'); return [o.x, o.y, o.z].map((v) => Math.round(v * 100) / 100).join() })
  verif(chez === '-1.7,0,-1', `Hector n'est pas chez lui (${chez})`)

  // (L'ardoise de l'auberge et la boîte à souhaits, sur la même place, se proposeraient : on les a déjà entendues.)
  await p.evaluate((k) => { const r = JSON.parse(localStorage.getItem(k)); r.vus.push('propose.ardoise', 'propose.souhaits', 'propose.gazette'); localStorage.setItem(k, JSON.stringify(r)) }, require('./heros.cjs').cle('plume.aventure.annexes.essai'))
  // Un autre petit jeu de la place peut encore se proposer (la sieste du chat, la table de Milo) : « Une autre fois ».
  await p.addInitScript(() => setInterval(() => { const e = document.querySelector('[data-choix="annexe-non"]'); if (e?.getClientRects().length) e.click() }, 400))
  await p.goto('about:blank'); await p.goto(`${page}#${reste}`)
  await p.waitForFunction(() => window.tournee?.etat().pret, null, { timeout: 120000 })
  e = await pret()
  verif(e.annexes.traces.theatre.preferee === 0 && e.ouverts.includes('annexe:theatre'), 'registre perdu')
  await capture('recharge')
  console.log(`rechargé : OK ; ${n} captures dans ${dossier}`)
  await b.close()
})().catch((err) => { console.error(err); process.exit(1) })
