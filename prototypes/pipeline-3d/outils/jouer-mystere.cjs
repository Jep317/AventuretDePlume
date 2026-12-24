// Robot de l'enquête d'un bout à l'autre (lot RE), dans jouer.html, EN TOUCHANT L'ÉCRAN : ce qui compte ici est ce qui passe
// d'une page à l'autre (la partie entière, les boutons, la reprise), pas chaque scène (outils/jouer-poste-mystere.cjs, -visites,
// -guet, -descente, -pepin, -poeme). Sept parcours, chacun depuis une partie gardée (outils/reprise-parties.ts) :
//   debut    la journée là-haut finie → la poste, ses trois questions
//   nuit     la poste → le village → la poste → « Guetter ce soir » → la nuit → la poste, le matin du nom
//   secret   le trou → Mamie → la poste, Margot → la vieille porte → Pépin (la page rechargée en route) → Rosalie → le coffre → la fête
//   flute    sans poème trouvé : proposer la flûte → la forêt (le papier bleu, Pépin) → Rosalie → la poste, l'enquête continue
//   tot      le matin du nom → la fête → « Pas encore » → la poste, reprise → la fête → « On y va quand même ! »
//   remise   l'enquête finie, l'horloge arrêtée → « Pas encore » → la poste : l'horloge ou la fête, au choix
//   horloge  la poste → l'horloge → la poste, reprise où elle était ; l'horloge réparée ne se propose plus
// Usage : CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-mystere.cjs [dossier du lien] [--seulement nuit,secret] [--captures dossier]
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2), val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const dossier = path.resolve(args.find((a, i) => !a.startsWith('--') && !(args[i - 1] ?? '').startsWith('--')) ?? path.join(__dirname, '../apercus/prologue'))
const captures = val('--captures', '/tmp/mystere'), seulement = val('--seulement', '').split(',').filter(Boolean)
fs.mkdirSync(captures, { recursive: true })
const { choisir, cle } = require('./heros.cjs')
const REPRISE = cle('plume.aventure.reprise.essai'), SOUVENIRS = cle('plume.aventure.souvenirs.essai')
const verif = (c, m) => { if (!c) throw new Error(m) }

const PARCOURS = {
  debut: { async jouer(o) {
    await o.pret('montagne.html')
    await o.finir('montagne.html', { chevrette: 'deliee', lumiere: 'rose' })
    await o.pret('poste-mystere.html')
    verif((await o.bouton()) === 'Mener l’enquête ▶', `le bouton : ${await o.bouton()}`)
    await o.photo('carte')
    await o.p.click('#aller', { force: true })
    await o.poste((e) => e.main)
    verif((await o.mystere()).journal.some((l) => l.includes('Qui')), 'les trois questions')
    await o.photo('poste')
  } },
  nuit: { de: 'mystere-matin', async jouer(o) {
    await o.poste((e) => e.main)
    await o.reculer()
    await o.choix('poste-mystere.html', 'village')
    await o.tournee('village.poste', 'village.place')
    await o.photo('village')
    await o.toucherTournee('village.poste')
    await o.poste((e) => e.main)
    await o.reculer()
    for (const k of [0, 1, 2, 3]) { await o.toucherPoste('meuble'); if (k) await (await o.page('poste-mystere.html')).waitForFunction((n) => window.mystere.etat().pousse >= n, k) }
    await o.poste((e) => e.main && e.faits['meuble.pousse'] && e.vue !== 'meuble')
    await o.reculer()
    await o.choix('poste-mystere.html', 'guetter')
    const f = await o.page('guet.html')
    const guet = (g, x) => f.waitForFunction(g, x)
    const taper = async (v) => { await guet((x) => window.guet.etat().pret && window.guet.etat().ouverts.includes(x), v); await o.taper(() => f.evaluate((x) => window.guet.ou(x), v)) }
    await guet(() => window.guet?.etat().ouverts.length === 3)
    await o.photo('guet')
    await f.click('#choix-ecrit button[data-choix="sac"]')
    await taper('lampe')
    await taper('lettre')
    await f.waitForSelector('#j-ai-lu', { state: 'visible' })
    await f.click('#j-ai-lu')
    await o.poste((e) => e.main && e.faits['guet.fait'] && e.vue === 'suspects')
    verif((await o.mystere()).journal.some((l) => l.includes('Dis-moi qui c’est')), 'le matin du nom')
    await o.photo('matin-du-nom')
  } },
  secret: { de: 'mystere-trou', async jouer(o) {
    await o.poste((e) => e.main)
    await o.toucherPoste('planche')
    await o.descente(['grottes.terrier', 'feuilles', 'village.sous-la-poste', 'village.poste'])
    const f = await o.poste((e) => e.margot && e.main)
    await f.click('[data-choix]')
    await o.poste((e) => e.main && !e.margot && e.faits['secret.garde'])
    await o.photo('le-secret-garde')
    await o.toucherPoste('planche')
    await o.descente(['grottes.terrier', 'grottes.galerie'])
    await o.foret(['tronc-creux'])
    // La page rechargée au milieu : on reprend dans la forêt, Pépin a déjà parlé.
    await o.p.reload()
    await o.reprendre()
    await o.foret([], true)
    await o.tournee('village.boulangerie', 'village.place')
    await o.toucherTournee('village.boulangerie')
    await o.toucherTournee('jouer:porter-le-poeme.signe')
    const t = await o.page('tournee.html')
    await require('./fin-journee-robot.cjs').passerLaFin(t, 'enquete', (n) => o.photo(n))
    await o.pret('preparatifs.html')
    verif((await o.bouton()) === 'Préparer la fête ▶', `le bouton : ${await o.bouton()}`)
    await o.photo('la-fete')
    await o.p.click('#aller', { force: true })
    const s = await o.souvenirs()
    verif(s.faits['mystere.resolu'] && s.faits['secret.garde'] && s.faits['pepin.poeme'] === 'signe', `les souvenirs : ${JSON.stringify(s.faits)}`)
  } },
  flute: { de: 'mystere-nom-sans-poeme', async jouer(o) {
    await o.poste((e) => e.main)
    await o.toucherPoste('suspect.flute')
    await o.poste((e) => e.main && e.faits['enquete.propose.flute'])
    await o.reculer()
    await o.photo('poste')
    await o.choix('poste-mystere.html', 'foret')
    await o.foret(['papier-bleu', 'tronc-creux'])
    await o.foret([], true)
    await o.tournee('village.boulangerie', 'village.place')
    await o.toucherTournee('village.boulangerie')
    await o.toucherTournee('jouer:porter-le-poeme.signe')
    await o.tournee('village.place', 'village.boulangerie')
    await o.toucherTournee('village.place')
    await o.toucherTournee('village.poste')
    const f = await o.poste((e) => e.main && e.faits['pepin.rencontre'])
    verif(!(await f.evaluate(() => window.mystere.etat().faits['mystere.devine'])), 'l’enquête continue')
    await o.photo('retour')
  } },
  // Deux morceaux de l'histoire entière (outils/jouer-histoire.cjs, `--page-ouverte`) : la partie est celle que l'enfant a en route.
  enquete: { entier: true, async jouer(o) {
    await o.pret('poste-mystere.html')
    await o.p.click('#aller', { force: true })
    await PARCOURS.nuit.jouer(o)
    await o.reculer()
    await o.choix('poste-mystere.html', 'horloge')
    await o.pret('horloge.html')
  } },
  nom: { entier: true, async jouer(o) {
    // Au sortir de l'horloge, l'écran d'attente se lève parfois tout seul : on ne touche « Reprendre » que s'il reste là.
    for (let i = 0; i < 240 && (await o.p.evaluate(() => window.prologue.etat().carte)); i++) {
      if (await o.p.isVisible('#aller')) await o.p.click('#aller', { force: true, timeout: 2000 }).catch(() => {})
      await o.p.waitForTimeout(500)
    }
    let f = await o.poste((e) => e.main)
    if ((await o.mystere()).vue !== 'suspects') { await o.toucherPoste('suspect.berenice'); await o.poste((e) => e.main && e.vue === 'suspects') }
    await o.toucherPoste('suspect.berenice')
    for (const i of ['patte-violette', 'grosses-lettres']) { f = await o.poste((e) => e.main && e.cartes); await f.click(`[data-indice="${i}"]`); await o.p.waitForTimeout(500) }
    await o.poste((e) => e.main && e.faits['mystere.devine'])
    await PARCOURS.secret.jouer(o)
  } },
  tot: { de: 'mystere-nom', async jouer(o) {
    await o.poste((e) => e.main)
    await o.reculer()
    const avant = (await o.mystere()).papiers
    await o.choix('poste-mystere.html', 'fete')
    await o.carnet('pas-encore')
    await o.poste((e) => e.main && e.faits['guet.fait'] && e.faits['fete.etape'] === 'pas-encore')
    await o.reculer()
    verif(JSON.stringify((await o.mystere()).papiers) === JSON.stringify(avant), 'l’enquête reprise où elle était')
    await o.photo('retour')
    await o.choix('poste-mystere.html', 'fete')
    await o.carnet(null)                                                    // Barnabé ne le redemande pas
  } },
  remise: { de: 'mystere-fini', async jouer(o) {
    // La récompense a son robot (parcours `secret`) : ici on la traverse, le coffre a pu s'ouvrir tout seul.
    const f0 = await o.page('poste-mystere.html')
    while ((await o.p.evaluate(() => window.prologue.etat().page)) === 'poste-mystere.html') { await f0.evaluate(() => { document.querySelector('.fj-coffre:not([disabled])')?.click(); document.querySelector('.fj-continuer')?.click() }).catch(() => {}); await o.p.waitForTimeout(300) }
    await o.carnet('pas-encore')
    const f = await o.poste((e) => e.main && e.vue === 'large')
    await f.waitForSelector('[data-choix="horloge"]:visible')
    await o.photo('horloge-ou-fete')
    await o.p.reload()
    await o.reprendre()
    await o.poste((e) => e.main)
    await o.choix('poste-mystere.html', 'horloge')
    await o.pret('horloge.html')
    await o.p.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)) ?? { version: 1, faits: {}, indices: [], traversees: [] }; s.faits['horloge.etat'] = 'juste'; localStorage.setItem(k, JSON.stringify(s)) }, SOUVENIRS)
    await o.finir('horloge.html', { horloge: 'juste' })
    const g = await o.poste((e) => e.main)
    verif(!(await g.$('[data-choix="horloge"]:visible')), 'l’horloge réparée ne se propose plus')
    await o.photo('fete-seule')
    await o.choix('poste-mystere.html', 'fete')
    await o.carnet(null)
  } },
  horloge: { de: 'mystere-nom', async jouer(o) {
    await o.poste((e) => e.main)
    await o.reculer()
    const avant = (await o.mystere()).papiers
    await o.choix('poste-mystere.html', 'horloge')
    await o.pret('horloge.html')
    await o.photo('horloge')
    await o.p.waitForTimeout(500)
    await o.p.reload()                                                      // l'enquête quittée se garde aussi
    await o.reprendre()
    // L'horloge a son robot (outils/jouer-horloge.cjs) : on fait comme si elle venait de finir, réparée.
    await o.p.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)) ?? { version: 1, faits: {}, indices: [], traversees: [] }; s.faits['horloge.etat'] = 'juste'; localStorage.setItem(k, JSON.stringify(s)) }, SOUVENIRS)
    await o.finir('horloge.html', { horloge: 'juste' })
    const f = await o.poste((e) => e.main)
    await o.reculer()
    const e = await o.mystere()
    verif(JSON.stringify(e.papiers) === JSON.stringify(avant) && e.faits['guet.fait'], 'l’enquête reprise où elle était')
    verif(!(await f.$('[data-choix="horloge"]:visible')), 'l’horloge réparée ne se propose plus')
    await o.photo('retour')
  } },
}
;(async () => {
  const parties = JSON.parse(execFileSync('npx', ['tsx', 'outils/reprise-parties.ts'], { cwd: path.join(__dirname, '..'), maxBuffer: 1e8 }))
  const s = require('./serveur.cjs').servir(dossier)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  let rates = 0
  const un = async ([nom, P]) => {
    const debut = Date.now(), fautes = [], chemin = []
    const p = await (await b.newContext({ viewport: { width: 915, height: 412 } })).newPage()
    await choisir(p)
    p.setDefaultTimeout(90000)
    p.on('pageerror', (e) => fautes.push(e.message))
    require('./serveur.cjs').surveiller(p, fautes)
    p.on('framenavigated', (f) => { if (f.parentFrame() === p.mainFrame() && f.url().startsWith('http')) chemin.push(path.basename(f.url().split('#')[0], '.html')) })
    let n = 0
    const o = {
      p,
      photo: (q) => p.screenshot({ path: `${captures}/${nom}-${String(++n).padStart(2, '0')}-${q}.jpg`, type: 'jpeg', quality: 80 }),
      bouton: () => p.evaluate(() => window.prologue.etat().bouton),
      souvenirs: () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), SOUVENIRS),
      pret: (page) => p.waitForFunction((x) => { const e = window.prologue?.etat(); return e && e.page.split('#')[0] === x && e.pret }, page),
      /** Le cadre du tableau en cours, quand c'est bien celui-là et que la carte d'attente est partie. */
      async page(page) {
        await p.waitForFunction((x) => { const e = window.prologue?.etat(); return e && e.page.split('#')[0] === x && !e.carte }, page).catch(async () => { throw new Error(`${page} n'arrive pas : ${JSON.stringify(await p.evaluate(() => window.prologue.etat()))}`) })
        return p.frames().filter((f) => f.parentFrame() === p.mainFrame() && f.url().includes('/' + page)).at(-1)
      },
      async finir(page, suite) { const f = await o.page(page).catch(() => p.frames().find((x) => x.url().includes('/' + page))); await f.evaluate((x) => parent.postMessage({ plume: true, fin: true, suite: x }, '*'), suite) },
      async reprendre() { await p.waitForFunction(() => window.prologue?.etat().pret); await p.click('#aller', { force: true }) },
      /** Touche un point de l'image quand il ne bouge plus. */
      async taper(ou) {
        let q = null
        for (let k = 0, fixe = 0; k < 120 && fixe < 3; k++) { const a = q; await p.waitForTimeout(150); q = await ou(); if (Array.isArray(q)) q = { x: q[0], y: q[1] }; fixe = q && a && Math.hypot(q.x - a.x, q.y - a.y) < 1 ? fixe + 1 : 0 }
        verif(q, 'rien à toucher à l’écran')
        await p.mouse.click(q.x, q.y)
      },
      async choix(page, id) { const f = await o.page(page); await f.click(`[data-choix="${id}"]:visible`) },
      async poste(bon) {
        const f = await o.page('poste-mystere.html')
        await f.waitForFunction(`(${bon})(window.mystere?.etat() ?? {})`).catch(async () => { const e = await f.evaluate(() => window.mystere.etat()); throw new Error(`à la poste, attendu ${bon} : ${JSON.stringify({ vue: e.vue, main: e.main, moment: e.moment, journal: e.journal.slice(-8) })}`) })
        return f
      },
      /** Aux préparatifs : le carnet, « Préparer la fête », puis (`reste`) la réponse à « On y va quand même ? » ; null : elle n'est pas posée. */
      async carnet(reste) {
        await o.pret('preparatifs.html')
        await p.click('#aller', { force: true })
        const f = await o.page('preparatifs.html')
        const attend = (x, y) => f.waitForFunction(([a, c]) => { const e = window.preparatifs?.etat(); return e?.attente === a && (!c || e.choix.includes(c) || e.ouverts.includes(c)) }, [x, y])
        const leCarnet = async () => { await attend('toucher', 'carnet'); await o.taper(() => f.evaluate(() => window.preparatifs.scene()?.ou?.('carnet') ?? null)) }
        await leCarnet()
        await attend('choix', 'preparer')
        await f.click('#choix button[data-id="preparer"]')
        if (reste) { await leCarnet(); await attend('choix', reste); await o.photo('on-y-va'); await f.click(`#choix button[data-id="${reste}"]`) }
        if (reste !== 'pas-encore') await f.waitForFunction(() => window.preparatifs.etat().ouverts.some((x) => x.startsWith('carton.')))
      },
      mystere: async () => (await o.page('poste-mystere.html')).evaluate(() => window.mystere.etat()),
      async reculer() { const f = await o.poste((e) => e.main); if (await f.isVisible('#reculer')) { await f.click('#reculer'); await o.poste((e) => e.main && e.vue === 'large') } },
      async toucherPoste(quoi) { const f = await o.poste((e) => e.main); await o.taper(() => f.evaluate((x) => window.mystere.ou(x), quoi)) },
      async tournee(ouvert, lieu) {
        const f = await o.page('tournee.html')
        await f.waitForFunction(([v, l]) => { const e = window.tournee?.etat(); return e?.pret && e.lieu === l && e.ouverts.includes(v) }, [ouvert, lieu]).catch(async () => { const e = await f.evaluate(() => window.tournee.etat()); throw new Error(`au village, attendu ${ouvert} à ${lieu} : ${JSON.stringify({ lieu: e.lieu, pret: e.pret, ouverts: e.ouverts, journal: e.journal.slice(-8) })}`) })
        return f
      },
      async toucherTournee(vers) {
        const f = await o.page('tournee.html')
        await f.waitForFunction((v) => { const e = window.tournee?.etat(); return e?.pret && e.ouverts.includes(v) }, vers).catch(async () => { const e = await f.evaluate(() => window.tournee.etat()); throw new Error(`au village, ${vers} n'est pas ouvert : ${JSON.stringify({ lieu: e.lieu, ouverts: e.ouverts, journal: e.journal.slice(-8) })}`) })
        await o.taper(() => f.evaluate((x) => window.tournee.ou(x), vers))
      },
      /** Une page faite de pages de lieux (le souterrain, la forêt) : touche ces choses, l'une après l'autre. */
      async lieux(page, objet, choses, avant = async () => {}) {
        for (const id of choses) {
          const f = await o.page(page), etat = () => f.evaluate((x) => { const e = window[x]?.etat(); return e && { attente: e.attente, lieu: e.lieu, ouverts: e.ouverts, journal: e.journal.slice(-8) } }, objet)
          const fin = Date.now() + 90000
          for (let k = 0; ;) {
            const la = await f.evaluate(([x, i]) => { const w = window[x], e = w?.etat(); return !!e && e.attente === 'toucher' && e.ouverts.includes(i) && w.scene()?.etat?.().pret !== false }, [objet, id])
            if (la && ++k > 4) break
            if (!la) { k = 0; await avant(f) }
            verif(Date.now() < fin, `${page}, ${id} n'est pas ouvert : ${JSON.stringify(await etat())}`)
            await p.waitForTimeout(150)
          }
          await o.taper(() => f.evaluate(([x, i]) => window[x].scene().ou(i), [objet, id]))
          await p.waitForTimeout(500)
        }
      },
      /** « J'ai lu », dans la page du lieu. */
      async jAiLu(f) { for (const c of f.childFrames()) if (await c.isVisible('#j-ai-lu').catch(() => false)) await c.click('#j-ai-lu').catch(() => {}) },
      async descente(choses) {
        // La corde se suit de bout en bout en plusieurs touchers.
        const f = await o.page('descente.html')
        await o.photo('souterrain')
        const partie = () => p.evaluate(() => window.prologue.etat().page)
        for (const id of choses) {
          const but = Date.now() + 90000
          for (;;) {
            if (!(await partie()).startsWith('descente')) return
            const e = await f.evaluate((i) => { const x = window.descente?.etat(); return x && { lieu: x.lieu, joues: x.joues, la: x.attente === 'toucher' && x.ouverts.includes(i) && window.descente.scene()?.etat?.().pret === true, journal: x.journal.slice(-6), ouverts: x.ouverts } }, id).catch(() => null)
            if (e && (id === 'feuilles' ? e.joues['le-brouillon'] : e.lieu === id)) break
            verif(Date.now() < but, `sous la poste, ${id} : ${JSON.stringify(e && { ...e, joues: 0 })}`)
            await o.jAiLu(f)
            if (e?.la) { await p.waitForTimeout(700); const q = await f.evaluate((i) => window.descente.scene().ou(i), id).catch(() => null); if (q) await p.mouse.click(q[0], q[1]) }
            await p.waitForTimeout(250)
          }
        }
      },
      /** Dans la forêt : `choses` à toucher jusqu'à Pépin, qui signe ; puis (`repartir`) sa chanson refusée, et le chemin du village. */
      async foret(choses, repartir = false) {
        const f = await o.page('montagne.html')
        await o.lieux('montagne.html', 'montagne', choses, () => o.jAiLu(f))
        if (choses.length) {
          await f.waitForFunction(() => window.montagne.etat().choix.length === 2)
          await o.photo('pepin')
          await f.click('#choix button[data-id="signer"]')
          for (let k = 0; k < 200 && !(await f.evaluate(() => window.montagne.etat().joues['pepin-confie-son-poeme'] || !!document.querySelector('[data-choix="annexe-non"]'))); k++) { await o.jAiLu(f); await p.waitForTimeout(250) }
          await p.waitForTimeout(500)
        }
        if (!repartir) return
        for (let k = 0; k < 200 && !(await f.evaluate(() => window.montagne?.etat().attente === 'toucher' && window.montagne.etat().ouverts.includes('foret.lisiere'))); k++) { if (await f.isVisible('[data-choix="annexe-non"]')) await f.click('[data-choix="annexe-non"]').catch(() => {}); await o.jAiLu(f); await p.waitForTimeout(250) }
        await o.lieux('montagne.html', 'montagne', ['foret.lisiere'])
      },
    }
    try {
      const x = P.de && parties.find((y) => y.nom === P.de)
      if (P.entier) { await P.jouer(o); return }
      await p.goto(s.base + 'lien.json')
      if (x) await p.evaluate(([k, v]) => localStorage.setItem(k, v), [REPRISE, JSON.stringify({ version: 1, tableau: { page: x.page, bouton: 'Continuer ▶' }, transmis: { voie: 'augustin' }, point: { etat: x.etat, plus: {} } })])
      await p.goto(`${s.base}jouer.html#muet&vite=8&sans-annexes${x ? '' : '&tableau=montagne&voie=A'}`)
      if (x) await o.reprendre()
      await P.jouer(o)
      verif(!fautes.length, 'erreurs : ' + fautes.join(' | '))
      console.log(`✓ ${nom} : ${chemin.join(' → ')} (${Math.round((Date.now() - debut) / 1000)} s)`)
    } catch (e) { rates++; if (args.includes('--page-ouverte')) process.exitCode = 1; await o.photo('echec').catch(() => {}); console.log(`✗ ${nom} : ${e.message.split('\n')[0]} ${fautes.slice(0, 3).join(' | ')} (${chemin.join(' → ')})`) }
    await p.context().close()
  }
  await Promise.all(Object.entries(PARCOURS).filter(([k, P]) => (seulement.length ? seulement.includes(k) : !P.entier)).map(un))
  await b.close()
  s.fermer()
  process.exit(rates ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
