// Toute l'histoire d'une seule traite (lot RF) : du bateau d'Ondine au lendemain de la fête, dans jouer.html, avec UNE partie,
// celle que l'enfant garderait. Les robots de chaque tableau jouent tels quels : ce fichier leur prête le cadre du tableau en
// cours au lieu d'une page neuve. Ce qui est jugé en plus d'eux : le tableau suivant s'ouvre, avec les vrais choix.
// La voie jouée : le pont réparé avec Augustin, une nuit où cinq postes sur six tiennent, l'horloge réparée, le poème signé.
// Après chaque chapitre, la partie est rangée dans <captures>/parties/ : `--depuis enquete` reprend là sans rejouer le début.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-histoire.cjs [dossier du lien] [--depuis chapitre] [--jusque chapitre] [--captures dossier]
const playwright = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2), val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const lien = path.resolve(args.find((a, i) => !a.startsWith('--') && !(args[i - 1] ?? '').startsWith('--')) ?? path.join(__dirname, '../apercus/prologue'))
const captures = path.resolve(val('--captures', '/tmp/histoire')), parties = path.join(captures, 'parties')
fs.mkdirSync(parties, { recursive: true })
const T = ['--taille', '915x412']
/** Chaque chapitre : son robot, ses options, le tableau où il joue (null : il conduit lui-même jouer.html). */
const CHAPITRES = [
  ['prologue', 'jouer-prologue.cjs', T, null],
  ['rive-est', 'jouer-rive-est.cjs', ['--arrivee', 'pont', '--tout', ...T], 'rive-est.html'],
  ['nuit', 'jouer-nuit.cjs', ['--voie', 'A', '--plan', 'mieux', ...T, '--doigt', '--mot'], 'nuit.html'],
  ['la-haut', 'jouer-montagne.cjs', ['--ordre', 'alpage', '--voie', 'A', ...T, '--doigt'], 'montagne.html'],
  ['enquete', 'jouer-mystere.cjs', ['--page-ouverte', '--seulement', 'enquete'], null],
  ['horloge', 'jouer-horloge.cjs', ['--facon', 'augustin', '--max', '400', ...T, '--doigt'], 'horloge.html'],
  ['secret', 'jouer-mystere.cjs', ['--page-ouverte', '--seulement', 'nom'], null],
  ['preparatifs', 'jouer-preparatifs.cjs', ['--voie', 'A', ...T, '--doigt'], 'preparatifs.html'],
  ['montee', 'jouer-montee.cjs', ['--voie', 'A', '--devant', 'gisele', ...T, '--doigt'], 'sentier-jeu.html'],
  ['sommet', 'jouer-fete-sommet.cjs', T, 'fete-sommet.html'],
  ['lendemain', 'jouer-preparatifs.cjs', ['--lendemain', ...T, '--doigt'], 'preparatifs.html'],
]
const noms = CHAPITRES.map((c) => c[0]), depuis = noms.indexOf(val('--depuis', noms[0])), jusque = noms.indexOf(val('--jusque', noms.at(-1)))
if (depuis < 0 || jusque < 0) throw new Error(`chapitres : ${noms.join(', ')}`)

// Le robot du sommet mène lui-même l'horloge de la page : elle va à son allure, sans `vite`. Une page lit l'adresse de jouer.html en
// se chargeant : on la règle pendant le chapitre d'avant.
const allure = (nom) => (nom === 'sommet' ? 'muet&sans-annexes' : 'vite=6&muet&sans-annexes')

// Un seul serveur pour tous : la partie gardée appartient à une adresse.
const serveurs = require('./serveur.cjs'), servi = serveurs.servir(lien)
const garde = { ...servi, serveur: { address: () => servi.serveur.address(), close() {}, on() {} }, fermer() {} }
serveurs.servir = () => garde
const JAMAIS = new Promise(() => {}), sortir = process.exit.bind(process)
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms))

;(async () => {
  const lancer = playwright.chromium.launch.bind(playwright.chromium)
  const b = await lancer({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] })
  const rangee = depuis ? JSON.parse(fs.readFileSync(path.join(parties, `${noms[depuis]}.json`), 'utf8')) : undefined
  for (const o of rangee?.origins ?? []) o.origin = servi.base.replace(/\/$/, '')
  const ctx = await b.newContext({ viewport: { width: 915, height: 412 }, hasTouch: true, storageState: rangee })
  const vraie = await ctx.newPage()
  vraie.setDefaultTimeout(180000)
  const fautes = []
  vraie.on('pageerror', (e) => fautes.push(String(e)))
  const cadre0 = () => vraie.evaluate(() => window.prologue?.etat() ?? null).catch(() => null)
  if (depuis) await vraie.goto(`${servi.base}jouer.html#${allure(noms[depuis])}`)

  /** La page que reçoit un robot : jouer.html elle-même, ou (`page`) le cadre de ce tableau. */
  const preter = (page, enVie) => {
    let cadre = null
    const DU_CADRE = new Set(['evaluate', 'evaluateHandle', 'waitForFunction', 'waitForSelector', 'click', 'tap', 'locator', 'getByRole', 'getByText', '$', '$$', '$eval', '$$eval', 'isVisible', 'textContent', 'content'])
    const entrer = async () => {
      await vraie.waitForFunction((x) => { const e = window.prologue?.etat(); return e && e.page.split('#')[0] === x && (e.pret || !e.carte) }, page)
      if ((await cadre0()).carte) await vraie.click('#aller', { force: true })
      await vraie.waitForFunction(() => !window.prologue.etat().carte)
      cadre = vraie.frames().filter((f) => f.parentFrame() === vraie.mainFrame() && f.url().includes('/' + page)).at(-1)
    }
    const contexte = new Proxy(ctx, { get: (o, k) => (k === 'newPage' ? async () => pret : k === 'close' ? async () => {} : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) })
    const pret = new Proxy(vraie, {
      get(o, k) {
        if (k === 'context') return () => contexte
        if (k === 'setDefaultTimeout') return () => {}
        if (k === 'goto' && enVie.sansAller) return page ? entrer : async () => {}
        const c = page && DU_CADRE.has(k) ? cadre : o
        if (typeof c?.[k] !== 'function') return c?.[k]
        if (!page || !DU_CADRE.has(k) || k === 'locator' || k.startsWith('getBy')) return c[k].bind(c)
        return async (...a) => {
          // Le premier bouton d'une page seule (« Entrer »…) : dans l'histoire, c'est celui de jouer.html, déjà touché.
          if ((k === 'click' || k === 'tap') && a[0] === '#aller') return
          if (k === 'evaluate' && String(a[0]).includes("'#aller'")) return
          if (enVie.fini) return JAMAIS
          try { return await c[k](...a) } catch (e) { if (/detached|destroyed|closed/i.test(e.message)) { await attendre(1500); if (enVie.fini) return JAMAIS } throw e }
        }
      },
    })
    return { contexte, pret }
  }

  async function jouer([nom, robot, options, page]) {
    const t0 = Date.now()
    const enVie = { fini: false, sansAller: nom !== 'prologue' }
    let rendre
    const bout = new Promise((ok) => (rendre = ok))
    const { contexte, pret } = preter(page, enVie)
    playwright.chromium.launch = async () => ({ newContext: async () => contexte, newPage: async () => pret, contexts: () => [], close: async () => { const mal = process.exitCode ? 'le robot a échoué' : null; process.exitCode = 0; setTimeout(() => rendre(mal), 300) /* un robot rouge ferme souvent le navigateur AVANT de sortir en erreur */ } })
    process.argv = [process.argv[0], robot, ...(robot === 'jouer-rive-est.cjs' || robot === 'jouer-fete-sommet.cjs' || robot === 'jouer-montee.cjs' || robot === 'jouer-prologue.cjs' ? [] : [lien]), ...options, ...(robot === 'jouer-fete-sommet.cjs' ? ['--images'] : ['--captures']), path.join(captures, nom)]
    process.exit = (c) => { rendre(c ? 'le robot a échoué' : null); return JAMAIS }
    const rate = (e) => rendre(String(e?.stack ?? e))
    process.on('unhandledRejection', rate)
    if (page) (async () => {
      let r = null
      while (r === null || !enVie.fini) {
        const e = await cadre0()
        if (r === null && e?.page.startsWith(page) && !e.carte) r = e.rang
        else if (r !== null && e && ((e.fin && e.carte) || e.rang !== r)) { enVie.fini = true; rendre(null) }
        await attendre(300)
      }
    })()
    const apres = noms[noms.indexOf(nom) + 1]
    if (apres && enVie.sansAller) await vraie.evaluate((h) => history.replaceState(history.state, '', '#' + h), allure(apres))
    // robot.cjs lit les options une seule fois, au chargement : sans l'oublier aussi, chaque chapitre garderait celles du premier.
    for (const m of ['./robot.cjs', './' + robot]) delete require.cache[require.resolve(m)]
    require('./' + robot)
    const mal = await Promise.race([bout, attendre(Number(val('--max', 1500)) * 1000).then(() => 'trop long')])
    process.off('unhandledRejection', rate)
    await vraie.screenshot({ path: path.join(captures, `${nom}-bout.jpg`), type: 'jpeg', quality: 80 }).catch(() => {})
    const e = await cadre0(), dits = `${nom} (${Math.round((Date.now() - t0) / 1000)} s) → ${e?.fin ? 'fin' : e?.page}`
    if (mal || fautes.length) throw new Error(`✗ ${dits} : ${mal ?? ''} ${fautes.join(' | ')}`)
    // Un chapitre qui laisse l'histoire au milieu de son tableau serait un blocage : le suivant doit être là.
    const suivant = CHAPITRES[noms.indexOf(nom) + 1]
    if (page && suivant?.[3] && noms.indexOf(nom) < jusque && !e.page.startsWith(suivant[3])) throw new Error(`✗ ${dits} : attendu ${suivant[3]}`)
    if (suivant) fs.writeFileSync(path.join(parties, `${suivant[0]}.json`), JSON.stringify(await ctx.storageState()))
    console.log(`✓✓ ${dits}`)
  }
  let code = 0
  try {
    for (const c of CHAPITRES.slice(depuis, jusque + 1)) await jouer(c)
    if (jusque === noms.length - 1) {
      const titre = await vraie.textContent('.titre')
      if (titre !== 'L’île est à toi !') throw new Error(`la fin dit « ${titre} »`)
      const s = await vraie.evaluate(() => JSON.parse(Object.entries(localStorage).find(([k]) => k.startsWith('plume.aventure.souvenirs'))[1]))
      console.log('TOUTE L’HISTOIRE, d’une seule traite. Ce qu’elle a retenu : ' + JSON.stringify(s))
    }
  } catch (e) { console.error(e.message); code = 1 }
  await b.close()
  sortir(code)
})()
