// Le robot des grottes jouables (lot JD) : il ouvre la page construite (dist-grottes-jeu/grottes-jeu.html) et joue EN
// TOUCHANT L'ÉCRAN : la bouche touchée (Plume n'ose pas), l'inscription lue (« J'ai lu »), la cloche sonnée deux fois
// seulement (seul l'écho répond, Plume propose de relire), puis trois fois (toucher, tirer vers le bas : Mamie Bérénice sort de
// l'ombre, prend le rouleau) ; la bouche de nouveau : la galerie dans le noir, la corde déroulée ; au carrefour, la
// salle des cristaux d'abord (Mamie dit non, on reste), puis la sortie ; la tache violette, la lisière.
// `--voie trop` : quatre coups d'abord (Mamie rit de loin et ne vient pas), la pierre touchée et relue, puis trois. `--voie retour` : on redescend vers la rivière sans entrer.
// HEROS=pistache : il allume le brasero (deux pierres fausses, puis la bonne) ; --passage non : il continue son chemin.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-grottes.cjs [--voie D|trop|retour] [--captures dossier] [--taille 1280x720 | --pixel7] [--vite 6] [--version P1|P3|P5] [--patience]
const { devices } = require('playwright')
const { args, val, lancerNavigateur } = require('./robot.cjs')
const path = require('node:path')
const fs = require('node:fs')
const { toucherLesFarces } = require('./farces-robot.cjs')

const dossier = val('--captures', '/tmp/grottes-captures')
const mobile = args.includes('--pixel7')
const [w, h] = val('--taille', '1280x720').split('x').map(Number)
const voie = val('--voie', 'D')
fs.mkdirSync(dossier, { recursive: true })

;(async () => {
  const b = await lancerNavigateur()
  const ctx = await b.newContext(mobile ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await require('./sonde.cjs')(p, 'grottes')
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  p.on('console', (m) => { if (m.type() === 'error') fautes.push(m.text()) })
  await require('./heros.cjs').choisir(p)
  await p.goto(require('./heros.cjs').adresse('grottes-jeu', path.join(__dirname, '../dist-grottes-jeu/grottes-jeu.html')) + '#vite=' + val('--vite', '6') + '&muet&sans-annexes&version=' + val('--version', 'P1'), { timeout: 300000 })   // une machine lente met plus de 30 s à charger la page
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const etat = () => p.evaluate(() => window.grottes.etat())
  const attendre = (f, arg) => p.waitForFunction(f, arg, { timeout: Number(process.env.ATTENTE || 240000) })
  const ouvert = (vers) => attendre((v) => window.grottes && window.grottes.etat().pret && window.grottes.etat().ouverts.includes(v), vers)
  const toucher = async (vers) => {
    await ouvert(vers)
    await p.waitForTimeout(300)
    const o = await p.evaluate((x) => window.grottes.ou(x), vers)
    if (!o) throw new Error(`« ${vers} » n'est pas dans l'écran`)
    if (!mobile) {
      await p.mouse.move(o.x, o.y)
      await p.waitForTimeout(80)
      if ((await p.evaluate(() => document.querySelector('#vue').style.cursor)) !== 'pointer') throw new Error(`le survol de « ${vers} » ne l'éclaire pas`)
    }
    if (mobile) await p.touchscreen.tap(o.x, o.y)
    else await p.mouse.click(o.x, o.y)
  }
  /** Sonner `k` coups, tantôt en touchant la corde, tantôt en la tirant vers le bas ; puis attendre que la page rende le nombre au moteur. */
  const sonner = async (k) => {
    await attendre(() => window.grottes.etat().sonne)
    await p.waitForTimeout(400)
    for (let i = 0; i < k; i++) {
      const c = await p.evaluate(() => window.grottes.ouCorde())
      if (!c.dedans) throw new Error('la corde de la cloche n\'est pas dans l\'écran')
      if (i % 2) {                       // tirer : le coup part avant qu'on lâche, et un seul
        await p.mouse.move(c.x, c.y)
        await p.mouse.down()
        await p.mouse.move(c.x, c.y + 45, { steps: 3 })
        await p.mouse.up()
      } else if (mobile) await p.touchscreen.tap(c.x, c.y)
      else await p.mouse.click(c.x, c.y)
      await p.waitForFunction((x) => window.grottes.etat().coups > x, i, { timeout: 15000 })
      const e = await etat()
      if (e.coups !== i + 1) throw new Error(`${i + 1} gestes, ${e.coups} coups`)
      await p.waitForTimeout(350)
    }
    await attendre(() => !window.grottes.etat().sonne)
  }
  const bilan = []
  const verifier = (c, quoi) => { if (!c) throw new Error('RATÉ : ' + quoi); bilan.push('OK ' + quoi) }
  try {
    await ouvert('jouer:entree-des-grottes')
    await capture('entree')
    // Les farces de l'entrée (lot F4) : chacune touchée (survol puis clic, ou tapotement), rien d'utile ne bouge ;
    // ensuite la bouche doit toujours se toucher (l'utile garde son toucher).
    bilan.push(await toucherLesFarces(p, 'grottes', { mobile, capture, minimum: 3, lieu: 'entree' }))
    if (voie === 'retour') {
      await toucher('aller:riviere.rive-ouest')
      await attendre(() => window.grottes.etat().fin)
      const e = await etat()
      verifier(e.lieu === 'riviere.rive-ouest' && !e.mamie, `redescendue à la rivière sans entrer (${e.lieu})`)
    } else {
      await toucher('jouer:entree-des-grottes')
      await attendre(() => window.grottes.etat().journal.some((j) => j.includes('Je n’ose pas')))
      await capture('n-ose-pas')
      verifier(true, 'RD1 : Plume n\'ose pas entrer seule')
      await attendre(() => window.grottes.etat().journal.some((j) => j.includes('Il y a un mot écrit sur la pierre')))
      verifier(true, 'Plume dit de lire la pierre')
      await capture('lis-la-pierre')
      await attendre(() => window.grottes.etat().lecture)
      await capture('inscription')
      await p.click('#j-ai-lu')
      const attendu = await p.evaluate(() => window.grottes.attendu())
      await sonner(attendu - 1)
      let e = await etat()
      verifier(e.journal.some((j) => j.includes('« trop-peu »')) && !e.mamie && e.avec === null, 'trop peu de coups : seul l\'écho, Mamie ne vient pas')
      await attendre(() => window.grottes.etat().journal.some((j) => j.includes('On relit la pierre')))
      verifier(true, 'trop peu : Plume propose de relire')
      if (voie === 'trop') {
        await sonner(attendu + 1)
        await attendre(() => window.grottes.etat().journal.some((j) => j.includes('quel vacarme')))
        await capture('mamie-rit-de-loin')
        e = await etat()
        verifier(!e.mamie && e.avec === null, 'trop de coups : Mamie rit de loin et ne vient pas')
        await attendre(() => window.grottes.etat().sonne)
        await p.waitForTimeout(500)
        const o = await p.evaluate(() => window.grottes.ouPierre())
        if (mobile) await p.touchscreen.tap(o.x, o.y)
        else await p.mouse.click(o.x, o.y)
        await attendre(() => window.grottes.etat().lecture)
        verifier(true, 'la pierre touchée se relit de près')
        await p.click('#j-ai-lu')
        await attendre(() => !window.grottes.etat().lecture)
        await p.waitForTimeout(1500)
      }
      if (args.includes('--patience')) {
        await attendre(() => window.grottes.etat().journal.some((j) => j.includes('puis tire sur la corde')))
        verifier(true, 'l\'enfant ne fait rien : Plume le renvoie à la pierre')
      }
      await sonner(attendu)
      await attendre(() => window.grottes.etat().mamie)
      await p.waitForTimeout(1500)
      await capture('mamie-arrive')
      await ouvert('aller:grottes.galerie')
      e = await etat()
      verifier(e.avec === 'mamie-berenice' && !e.rouleau, `Mamie accompagne Plume et a pris le rouleau (trois coups)`)
      await capture('bouche-avec-mamie')
      await toucher('aller:grottes.galerie')
      await attendre(() => window.grottes.etat().ici === 'grottes.galerie' && window.grottes.etat().noir < 0.1)
      // À l'écho : à chaque halte, toucher le côté de la clochette ; à la deuxième, d'abord la flaque (elle en revient) ;
      // avec --patience, ne rien faire à la première : Mamie appelle (la relance).
      const { haltes } = await etat()
      for (let i = 0; i < haltes; i++) {
        const pret = () => attendre((k) => window.grottes.etat().echo === k, i)
        const cote = async (bon) => {
          const o = await p.evaluate((x) => window.grottes.ouEcho(x), bon)
          if (!o.dedans) throw new Error(`halte ${i + 1} : ${bon ? 'la clochette' : 'la flaque'} n'est pas dans l'écran`)
          if (mobile) await p.touchscreen.tap(o.x, o.y)
          else await p.mouse.click(o.x, o.y)
        }
        await pret()
        if (i === 0 && args.includes('--patience')) {
          await attendre(() => window.grottes.etat().journal.some((j) => j.includes('Je suis par ici')))
          verifier(true, 'l\'enfant ne fait rien : Mamie l\'appelle')
          await pret()
        }
        if (i === 1) {
          await cote(false)
          await attendre(() => window.grottes.etat().flaques === 1 && window.grottes.etat().echo === null)
          await capture('echo-flaque')
          await pret()
        }
        const [bonne, autre] = await p.evaluate(() => [window.grottes.ouEcho(true), window.grottes.ouEcho(false)])
        bilan.push(`   halte ${i + 1} : clochette et flaque à ${Math.round(Math.abs(bonne.x - autre.x) / p.viewportSize().height * 100)} % de la hauteur l'une de l'autre`)
        if (Math.abs(bonne.x - autre.x) < 0.12 * p.viewportSize().height) throw new Error(`halte ${i + 1} : la clochette et la flaque se confondent à l'écran`)
        await capture(`echo-${i + 1}`)
        await cote(true)
        await attendre((k) => window.grottes.etat().echo !== k, i)
      }
      e = await etat()
      verifier(e.flaques === 1 && e.tintements >= haltes, `à l'écho : ${haltes} haltes, une flaque, ${e.tintements} tintements`)
      // Le brasero froid (src/passages.ts) : tout le monde le voit ; seul Pistache l'allume (--passage non : il continue).
      await attendre(() => window.grottes.etat().journal.some((j) => j.includes('un vieux brasero')))
      if (process.env.HEROS === 'pistache') {
        const choix = (id) => p.click(`[data-choix=${id}]`, { timeout: 240000 })
        const non = val('--passage', 'oui') === 'non'
        if (args.includes('--patience')) await attendre(() => window.grottes.etat().journal.some((j) => j.includes('Je souffle sur le brasero ?')))
        if (non) await choix('continuer')
        else {
          // en touchant le brasero lui-même (téléphone), ou par le bouton
          if (mobile) await toucher('passage')
          else await choix('ouvrir')
          await attendre(() => window.grottes.etat().lecture)
          verifier((await etat()).feu > 0.8, 'la flamme de Pistache a allumé le brasero')
          await capture('mots-peints')
          await p.click('#j-ai-lu')
          await toucher('choix:rouge')
          await attendre(() => window.grottes.etat().journal.some((j) => j.includes('pas celle-là')))
          await ouvert('choix:rose')
          await p.click('#relire-passage')
          await attendre(() => window.grottes.etat().lecture)
          await p.click('#j-ai-lu')
          await toucher('choix:bleue')
          await attendre(() => window.grottes.etat().lecture)
          verifier(true, 'deux erreurs : les mots se relisent de près')
          await p.click('#j-ai-lu')
          await toucher('choix:rose')
          await attendre(() => window.grottes.etat().panneau)
          await capture('souvenir')
          await p.click('.annexe.gagne .vert')
          verifier(await p.evaluate(() => JSON.parse(localStorage.getItem('plume.aventure.annexes.essai.pistache')).traces.souvenir) === 'brasero', 'le souvenir est gardé dans le registre de Pistache')
        }
      }
      await ouvert('case:salle')
      e = await etat()
      const chezLui = process.env.HEROS === 'pistache' && val('--passage', 'oui') !== 'non'
      verifier((e.feu > 0.8) === chezLui && e.journal.some((j) => j.includes('le jour n’est plus')), chezLui ? 'retour au chemin, le feu brûle' : 'le brasero reste froid, on continue')
      e = await etat()
      verifier(e.deroule > 0.3 && e.deroule < 0.7, `la corde déroulée jusqu'au carrefour (${e.deroule.toFixed(2)})`)
      await capture('carrefour')
      if (args.includes('--patience')) {
        await attendre(() => window.grottes.etat().journal.some((j) => j.includes('Touche la plaque qui mène dehors')))
        await attendre(() => window.grottes.etat().journal.filter((j) => j.includes('Je veux revoir le jour, moi')).length > 1)
        verifier(true, 'deux relances devant les plaques : le geste, puis ce que Mamie veut')
        e = await etat()
      }
      verifier(!e.journal.some((j) => /^(Mamie|Plume).* : .*\bsorti(r|e)\b/.test(j)), 'personne ne dit le mot de la plaque avant qu’on la lise')
      await toucher('case:salle')
      await p.waitForTimeout(800)
      await capture('mamie-dit-non')
      e = await etat()
      verifier(e.lieu === 'grottes.galerie' && e.corde === 'absente', 'la salle des cristaux : on reste au carrefour')
      await toucher('case:sortie')
      await attendre(() => window.grottes.etat().journal.some((j) => j.includes('tache violette sur la corde')))
      await p.waitForTimeout(2200)
      await capture('tache-violette')
      await attendre(() => window.grottes.etat().fin)
      e = await etat()
      verifier(e.lieu === 'foret.lisiere', `sortie à la lisière (${e.lieu})`)
      verifier(e.corde === 'posee' && e.deroule === 1, 'la corde-guide posée jusqu\'au crochet de sortie')
      verifier(e.sait.includes('indice.tache-violette') && e.sait.includes('indice.odeur-de-mure'), 'indices : odeur de mûre, tache violette')
      verifier(e.avec === null && e.evenements.includes('grottes.traversees'), 'Mamie est repartie ; grottes traversées')
    }
    await capture('fin')
    verifier(fautes.length === 0, 'aucune erreur dans la page' + (fautes.length ? ' : ' + fautes.join(' | ') : ''))
    console.log(bilan.join('\n'))
    console.log(`Grottes, voie ${voie}, ${mobile ? 'Pixel 7' : `${w}x${h}`} : tout est bon`)
    await b.close()
  } catch (err) {
    console.log(bilan.join('\n'))
    console.error(String(err))
    try { const e = await etat(); console.error(JSON.stringify({ ...e, journal: e.journal.slice(-10) }, null, 1)) } catch {}
    console.error(fautes.join('\n'))
    await capture('echec').catch(() => {})
    await b.close()
    process.exit(1)
  }
})()
