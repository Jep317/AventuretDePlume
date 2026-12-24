// Le robot des jeux annexes de là-haut (lot JA2), dans la page de la montée construite, EN TOUCHANT L'ÉCRAN :
//   etoiles      Anatole propose, on refuse, on le touche, on accepte ; fautes et aides sur un mot ; trois constellations ;
//                le timbre ; on arrête au milieu sans rien perdre ;
//   panneaux     Gisèle propose ; fautes jusqu'aux aides (vert, question, une posée) ; Chevrette rit ; le timbre ;
//   panneaux-observatoire : les pancartes d'en haut, rangées du premier coup ;
//   pelotes      la caisse de laine de la halte : une couleur fausse, une faute de compte et ses aides, trois nombres, l'écharpe pour Anatole.
//   machine      on refuse, on revient par le panneau de bois ; une invention libre ; une commande avec ses aides ; la préférée part au village.
//   chanson      on refuse, on touche Pépin ; trois mots qui ne riment pas et leurs aides ; quatre couplets ; il joue tout ; on change un mot.
// Chaque jeu tourne dans son onglet, en même temps que les autres.
// Joue dans le lien construit (apercus/prologue, ou --dossier).
// Usage : [CHROMIUM=…] [SONDE=dossier] node outils/jouer-annexes-montagne.cjs [--jeu etoiles] [--dossier d] [--captures d] [--taille 1280x720]
const { chromium } = require('playwright')
const fs = require('node:fs'), path = require('node:path')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const captures = val('--captures', '/tmp/annexes-montagne'), dossier = path.resolve(val('--dossier', path.join(__dirname, '../apercus/prologue')))
const [width, height] = val('--taille', '960x540').split('x').map(Number)
fs.mkdirSync(captures, { recursive: true })
const verif = (c, m) => { if (!c) throw new Error(m) }

const JEUX = {
  async etoiles({ p, capture, choix, etat, retoucher }) {
    await choix('annexe-non')
    await retoucher('annexe:etoiles')
    await capture('proposition')
    await choix('annexe-oui')
    const vider = async () => { const t = p.locator('.etoiles >> text=Tout effacer'); if (await t.isEnabled()) await t.click() }
    const relier = async (mot) => { for (const c of mot) await p.locator(`.ciel-etoile:not(.prise)[data-lettre="${c}"]`).first().click() }
    const mots = ['fleur', 'bateau', 'cheval']
    for (const [k, mot] of mots.entries()) {
      await p.waitForSelector('.annexe.etoiles')
      await p.waitForTimeout(700)
      if (!k) {
        // Deux fautes : la note dit quoi, l'aide paraît ; rien n'est perdu.
        for (const faux of ['fle', 'fluer']) {
          await vider()
          await relier(faux.slice(await p.locator('.ciel-etoile.prise').count())); await p.click('.etoiles .vert')
          verif(await p.locator('.etoiles .annexe-note').isVisible(), 'pas de note après une faute')
        }
        await capture('faute')
        verif(await p.locator('.etoiles .aide').isVisible(), 'pas d’aide après deux fautes')
        const n = await p.locator('.ciel-etoile.sure').count()
        await vider()
        await relier(mot.slice(await p.locator('.ciel-etoile.prise').count()))
        verif(n >= 1, 'le début juste n’est pas gardé')
      } else await relier(mot)
      await capture(`relie-${mot}`)
      await p.click('.etoiles .vert'); await p.waitForSelector('.etoiles.reussie'); await p.waitForTimeout(1800)
      await capture(`trouve-${mot}`)
      await p.click('.etoiles .vert')
      await p.waitForSelector('[data-choix="etoiles-encore"]')
      await capture(`ciel-${mot}`)
      await choix('etoiles-encore')
    }
    // Le quatrième mot : on arrête au milieu ; les trois autres restent dans le ciel.
    await p.waitForSelector('.annexe.etoiles'); await p.click('.annexe-sortie')
    await p.waitForSelector('.annexe.gagne'); await capture('timbre'); await p.click('.annexe .vert')
    const e = await etat()
    verif(JSON.stringify(e.annexes.traces.etoiles) === JSON.stringify(mots) && e.annexes.timbres.join() === 'etoiles', 'registre : ' + JSON.stringify(e.annexes))
    await p.waitForTimeout(1500); await capture('apres')
  },
  async panneaux(o) {
    const { p, capture, choix, etat, retoucher } = o
    await capture('proposition')
    await choix('annexe-non')
    await retoucher('annexe:panneaux')
    await choix('annexe-oui')
    await p.waitForSelector('.annexe.panneaux'); await p.waitForTimeout(2200)
    await capture('melange')
    const note = () => p.textContent('.panneaux .annexe-note')
    await p.click('.panneaux .vert'); verif((await note()).includes('quatre pancartes'), 'première aide : ' + (await note()))
    await p.click('[data-place="ferme"]'); await p.click('.panneaux >> text=Lire avec Plume'); await capture('tenue'); await p.click('[data-place="enclos"]')
    await p.click('.panneaux .vert'); verif((await note()).includes('?'), 'pas de question : ' + (await note())); await capture('question')
    await p.click('.panneaux .vert'); await p.waitForTimeout(200); verif((await p.locator('.pancarte.sure').count()) >= 1, 'aucune pancarte figée'); await capture('aide')
    await ranger(o)
    await capture('range')
    await p.click('.panneaux .vert')
    await p.waitForFunction(() => montagne.etat().journal.some((l) => l.includes('Hi hi'))); await capture('chevrette')
    await p.waitForSelector('.annexe.gagne'); await p.click('.annexe .vert')
    const e = await etat()
    verif(e.annexes.traces.panneaux.join() === 'montagne.alpage' && e.annexes.timbres.join() === 'panneaux', 'registre : ' + JSON.stringify(e.annexes))
    await p.waitForTimeout(1200); await capture('apres')
  },
  async 'panneaux-observatoire'(o) {
    const { p, capture, choix, etat } = o
    await choix('annexe-oui')
    await p.waitForSelector('.annexe.panneaux'); await p.waitForTimeout(2200); await capture('melange')
    await ranger(o); await capture('range'); await p.click('.panneaux .vert')
    await p.waitForFunction(() => montagne.etat().annexes.reussis.panneaux === 1)
    await p.waitForTimeout(2500); await capture('apres')
    verif((await etat()).annexes.traces.panneaux.join() === 'montagne.observatoire', 'registre')
  },
  async pelotes({ p, capture, choix, etat, retoucher }) {
    await capture('proposition')
    await choix('annexe-non')
    await retoucher('annexe:pelotes')
    await choix('annexe-oui')
    const prendre = async (dix, un, couleur) => { for (const [v, n] of [[10, dix], [1, un]]) for (let i = 0; i < n; i++) await p.click(`.reserve [data-sac="${v}"][data-variete="${couleur}"]`) }
    const valider = () => p.click('.payer .annexe-boutons .vert')
    const nombres = { quinze: [1, 5, 'bleu'], trente: [3, 0, 'jaune'], quarante: [4, 0, 'rouge'] }
    for (const [k, [mot, [dix, un, couleur]]] of Object.entries(nombres).entries()) {
      await p.waitForFunction((m) => document.querySelector('.commande')?.textContent.startsWith(m), mot)
      if (!k) {
        await capture('commande')
        // Le bon nombre, mais des pelotes rouges mêlées : la note invite à relire, sans dire la couleur ; la troisième fois, elles s'en vont.
        await prendre(1, 3, couleur); await prendre(0, 2, 'rouge')
        await valider()
        const note = await p.textContent('.payer .annexe-note')
        verif(note.includes('Relis') && !note.includes('bleu'), 'couleur fausse : ' + note)
        await capture('couleur-fausse')
        await valider(); await valider()
        verif((await p.locator('.comptoir .sac').count()) === 4 && !(await p.locator('.comptoir [data-variete="rouge"]').count()), 'les mauvaises pelotes sont restées')
        await capture('couleur-rangee')
        await valider(); await valider()
        verif((await p.textContent('.payer .annexe-note')).includes('15') && (await p.locator('.payer-total').isVisible()), 'pas d’aide après deux erreurs')
        await capture('aide')
        await prendre(0, 2, couleur)
      } else await prendre(dix, un, couleur)
      await valider()
      await p.waitForFunction(() => document.querySelector('.payer .annexe-boutons .vert')?.textContent.includes('Continuer'))
      await capture(mot)
      await valider()
    }
    await p.waitForSelector('.annexe.bon-echarpe'); await p.click('[data-id="bleu"]'); await p.click('[data-id="anatole"]'); await capture('echarpe'); await p.click('.bon-echarpe .vert')
    await p.waitForSelector('.annexe.gagne'); await p.click('.annexe .vert')
    const { traces, timbres } = (await etat()).annexes
    verif(traces.laine === 'en-route' && traces.echarpe.pour === 'anatole' && traces.echarpe.couleur === 'bleu' && !traces.echarpe.tricotee && timbres.join() === 'pelotes', 'registre : ' + JSON.stringify(traces))
    await p.waitForTimeout(2000); await capture('apres')
  },
  async machine({ p, capture, choix, etat, retoucher }) {
    await capture('appel')
    await choix('annexe-non')
    await retoucher('annexe:machine')
    await choix('annexe-oui')
    await p.waitForSelector('.annexe.machine')
    await p.waitForTimeout(1200)
    await capture('atelier')
    const mot = (r) => p.textContent(`[data-rouleau="${r}"] .machine-mot`)
    const mettre = async (...mots) => { for (const [r, m] of mots.entries()) for (let i = 0; m && !(await mot(r)).includes(m); i++) { verif(i < 7, `« ${m} » introuvable`); await p.click(`[data-rouleau="${r}"] button >> nth=1`) } }
    const levier = () => p.click('.machine-levier')
    await mettre('auto', 'vole', 'moustache')
    await capture('phrase')
    await levier()
    await p.waitForTimeout(900); await capture('marche')
    await p.waitForSelector('[data-choix="machine-commande"]')
    verif((await p.evaluate(() => montagne.scene().etat().invention)) === 'Une auto qui vole avec une moustache.', 'ce qui sort n’est pas ce qui est écrit')
    await capture('invention')
    await choix('machine-commande')
    await p.waitForSelector('.machine-commande')
    verif(!/bateau|chante|parapluie/.test(await p.textContent('.machine-commande')), 'la commande nomme la réponse')
    await capture('commande')
    // Trois erreurs : relire ; ce qui va bien est gardé et une question vient ; Plume tourne un rouleau ; la fin est à l'enfant.
    await mettre('ballon', 'chante', 'chapeau'); await levier(); await p.waitForSelector('.machine .annexe-note:not([hidden])')
    verif((await p.textContent('.machine .annexe-note')).includes('Relis'), 'pas d’invitation à relire')
    await capture('erreur')
    await levier(); await p.waitForSelector('.machine-rouleau.sure')
    verif((await p.locator('.machine-rouleau.sure').count()) === 1, 'le rouleau juste n’est pas gardé')
    await capture('question')
    await p.waitForFunction(() => !document.querySelector('.machine-levier').disabled)
    await levier(); await p.waitForFunction(() => document.querySelectorAll('.machine-rouleau.sure').length === 2)
    await capture('aide')
    await mettre(null, null, 'parapluie'); await levier()
    await p.waitForSelector('.annexe.gagne'); await capture('timbre'); await p.click('.annexe .vert')
    await choix('machine-installer')
    await p.waitForSelector('[data-choix="machine-fini"]')
    verif(!(await p.locator('[data-choix="machine-installer"]').count()), 'la préférée se propose deux fois')
    await capture('installee')
    await choix('machine-fini')
    await p.waitForFunction(() => montagne.scene().etat().ouverts.includes('annexe:machine'))
    const { traces, timbres } = (await etat()).annexes
    verif(traces.machine.faites === 5 && traces.machine.commandes.join() === 'capitaine' && traces.machine.preferee.join() === '0,0,4' && timbres.join() === 'machine', 'registre : ' + JSON.stringify(traces))
    await p.waitForTimeout(1500); await capture('retour')
  },
  async chanson({ p, capture, choix, etat, retoucher }) {
    await choix('annexe-non')
    await retoucher('annexe:chanson')
    await capture('proposition')
    await choix('annexe-oui')
    const mot = (m) => p.click(`[data-mot="${m}"]`), chanter = () => p.click('.annexe.chanson .vert')
    const couplet = (t) => p.waitForFunction((x) => document.querySelector('.chanson-vers')?.textContent.includes(x), t)
    const note = () => p.waitForFunction(() => { const n = document.querySelector('.annexe.chanson .annexe-note'); return n && !n.hidden && n.textContent })
    await couplet('Je joue un air')
    await p.waitForTimeout(2500); await capture('couplet')
    await mot('mouton'); await chanter(); await note(); await capture('faux')
    verif(!(await p.locator('.chanson-ecouter').isVisible()), 'l’écoute vient trop tôt')
    await mot('renard'); await chanter(); await p.waitForSelector('.chanson-ecouter', { state: 'visible' })
    await p.click('.chanson-ecouter'); await capture('ecoute')
    await chanter(); await p.waitForSelector('[data-mot="renard"]:disabled', { state: 'attached' }); await capture('moins')
    verif(await p.locator('[data-mot="oiseau"]').isEnabled(), 'un mot qui rime est parti')
    for (const [vers, m] of [['Je joue un air', 'chapeau'], ['Il rêve', 'pain'], ['Elle danse', 'serpent'], ['Je t’ai gardé', 'poisson']]) { await couplet(vers); await mot(m); await chanter() }
    await p.waitForSelector('.chanson-paroles p + p'); await p.waitForTimeout(400); await capture('il-joue')
    await p.waitForSelector('.annexe.gagne'); await capture('timbre'); await p.click('.annexe .vert')
    await choix('chanson-changer')
    for (const [vers, m] of [['Je joue un air', 'oiseau'], ['Il rêve', 'pain'], ['Elle danse', 'serpent'], ['Je t’ai gardé', 'bonbon']]) { await couplet(vers); await mot(m); await chanter() }
    await choix('chanson-fini')
    await p.waitForFunction(() => montagne.scene().etat().ouverts.includes('annexe:chanson'))
    const { traces, timbres } = (await etat()).annexes
    verif(traces.chanson.join() === 'oiseau,pain,serpent,bonbon' && timbres.join() === 'chanson', 'registre : ' + JSON.stringify(traces))
    await p.waitForTimeout(1500); await capture('retour')
  },
}
/** Lit chaque pancarte et la met à sa place, puis valide. */
const MOTS = { etable: 'brebis', ferme: 'Gisèle', abreuvoir: 'boit', enclos: 'barrière', banc: 'Assieds-toi', miroirs: 'miroirs', lunette: 'étoiles', escalier: 'escalier' }
async function ranger({ p }) {
  const places = await p.$$eval('.pancarte', (l) => l.map((b) => b.dataset.place))
  for (const place of places) {
    const ou = await p.$$eval('.pancarte', (l, m) => l.find((b) => b.textContent.includes(m)).dataset.place, MOTS[place])
    if (ou !== place) { await p.click(`[data-place="${ou}"]`); await p.click(`[data-place="${place}"]`) }
  }
  await p.click('.panneaux .vert')
  await p.waitForFunction(() => document.querySelector('.panneaux .vert')?.textContent.includes('Continuer'))
}

;(async () => {
  const { serveur } = require('./serveur.cjs').servir(dossier)   // comme un hébergeur : bons types
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  let rate = 0
  await Promise.all(Object.keys(JEUX).filter((j) => !args.includes('--jeu') || val('--jeu') === j).map(async (jeu) => {
    const debut = Date.now()
    const p = await (await b.newContext({ viewport: { width, height } })).newPage()
    await require('./heros.cjs').choisir(p)
    await require('./sonde.cjs')(p, `annexes-${jeu}`)
    const fautes = []; let n = 0
    p.setDefaultTimeout(60000); p.on('pageerror', (e) => fautes.push(e.message))
    const capture = (nom) => p.screenshot({ path: `${captures}/${jeu}-${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 82, type: 'jpeg' })
    const etat = () => p.evaluate(() => window.montagne.etat())
    const choix = async (id) => { await p.waitForSelector(`[data-choix="${id}"]`); await p.click(`[data-choix="${id}"]`) }
    const retoucher = async (id) => {
      await p.waitForFunction((x) => montagne.scene()?.etat().ouverts.includes(x), id); await p.waitForTimeout(1500)
      const [x, y] = await p.evaluate((i) => montagne.scene().ou(i), id); await p.mouse.click(x, y)
    }
    try {
      await p.goto(`http://localhost:${serveur.address().port}/montagne.html#muet&vite&annexes=neuf&annexe=${jeu}`)
      await p.waitForSelector('#aller', { state: 'visible' }); await p.click('#aller', { force: true })
      await p.waitForSelector('[data-choix="annexe-oui"]')
      await JEUX[jeu]({ p, capture, choix, etat, retoucher })
      fautes.push(...(await etat()).erreurs)
      verif(!fautes.length, 'erreurs : ' + fautes.join(' | '))
      console.log(`${jeu} : OK (${n} captures, ${Math.round((Date.now() - debut) / 1000)} s)`)
    } catch (e) { rate++; await capture('echec').catch(() => {}); console.log(`${jeu} : ÉCHEC ${e.message.split('\n')[0]} ${fautes.join(' | ')}\n${JSON.stringify((await etat().catch(() => ({}))).journal?.slice(-6))}`) }
  }))
  await b.close(); serveur.close()
  process.exit(rate ? 1 : 0)
})()
