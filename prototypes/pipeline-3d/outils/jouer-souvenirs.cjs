// Le robot du souvenir de la partie (src/souvenirs.ts, lot S0) : dans le lien (jouer.html), une vraie partie gardée.
//   bateau   : Ondine conduit le bateau, le tableau suivant se charge ; la rive est finit, puis la nuit, ouverte sans rien
//              dans son adresse, sait qu'Ondine a conduit et que la voie est « aucune » ;
//   grottes  : la sortie avec Mamie Bérénice (elle a guidé Plume, deux indices) ;
//   la-haut  : le soir de la journée là-haut (Chevrette, la lumière, l'invitée, les indices au tableau) ;
//   efface   : un essai ne lit ni n'écrit rien, un souvenir illisible n'arrête rien, « Recommencer du début » efface.
// Usage : [CHROMIUM=…] node outils/jouer-souvenirs.cjs [--lien dossier] [--seulement bateau,grottes] [--captures dossier]
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const lien = path.resolve(val('--lien', path.join(__dirname, '../apercus/prologue')))
const captures = val('--captures', '/tmp/souvenirs')
const seulement = val('--seulement', '').split(',').filter(Boolean)
const { heros = 'plume', COMPAGNONS } = require('./heros.cjs')
const cle = (quoi) => `plume.aventure.${quoi}.essai` + (heros === 'plume' ? '' : '.' + heros)
const REPRISE = cle('reprise'), SOUVENIRS = cle('souvenirs')
const VRAI = JSON.stringify({ temoin: 'la vraie sauvegarde', gemmes: 123, companion: COMPAGNONS[heros] })
fs.mkdirSync(captures, { recursive: true })
const pareil = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const verif = (c, m) => { if (!c) throw new Error(m) }

;(async () => {
  const { soir, haut } = JSON.parse(execFileSync('npx', ['tsx', 'outils/souvenirs-parties.ts'], { cwd: path.join(__dirname, '..'), maxBuffer: 1e8 }))
  const s = require('./serveur.cjs').servir(lien)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const rates = []
  const partie = (page, etat, transmis = {}) => JSON.stringify({ version: 1, tableau: { page, bouton: 'Continuer ▶' }, transmis, point: etat ? { etat, plus: {} } : null })
  /** Ouvre le lien avec ce qui est gardé (null : la clé s'en va). */
  const ouvrir = async (p, garde, adresse = '') => {
    await p.goto(s.base + 'lien.json')
    await p.evaluate((x) => { for (const [k, v] of Object.entries(x)) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v) }, { 'plume.save': VRAI, ...garde })
    await p.goto(s.base + 'jouer.html#vite=6&muet&sans-annexes' + adresse)
    await p.waitForFunction(() => window.prologue?.etat().pret, null, { timeout: 120000 })
  }
  const cadre = async (nom, objet) => {
    const f = p0.frames().find((y) => y.url().includes(`/${nom}.html`))
    await f.waitForFunction((o) => window[o], objet, { timeout: 120000 })
    return f
  }
  const souvenir = () => p0.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), SOUVENIRS)
  const suivant = (nom) => p0.waitForFunction((n) => window.prologue.etat().page.startsWith(n), nom, { timeout: 180000 })
  const partir = () => p0.click('#aller', { force: true })
  let p0
  const ESSAIS = {
    bateau: async () => {
      await ouvrir(p0, { [REPRISE]: partie('bateau.html#abord') })
      await partir()
      const f = await cadre('bateau', 'bateau')
      await f.waitForFunction(() => { const e = window.bateau.etat(); return e.choix && e.pret }, null, { timeout: 120000 })
      await p0.waitForTimeout(800)
      await f.locator('#choix button[data-option="ondine"]').click({ force: true })
      await suivant('rive-est')
      let x = await souvenir()
      verif(x.faits['bateau.conductrice'] === 'ondine' && x.faits['perle.a-vu-ondine-naviguer'] && !('perle.a-conduit-plume' in x.faits) && pareil(x.traversees, ['crique']), 'après le bateau : ' + JSON.stringify(x))
      // La rive est, reprise le soir où Margot est prévenue : elle finit, et ne change pas qui a conduit.
      await ouvrir(p0, { [REPRISE]: partie('rive-est.html#arrivee=grottes', soir, { voie: 'aucune' }) })
      await partir()
      await suivant('nuit')
      x = await souvenir()
      verif(x.faits['plume.a-prevenu-margot'] && x.faits['bateau.conductrice'] === 'ondine' && !x.faits['perle.a-conduit-plume'], 'après la rive est : ' + JSON.stringify(x))
      // La nuit, sans rien dans l'adresse : elle relit le souvenir.
      await ouvrir(p0, { [REPRISE]: partie('nuit.html') })
      const e = await (await cadre('nuit', 'nuit')).evaluate(() => window.nuit.etat())
      verif(pareil([e.voie, e.conductrice], ['aucune', 'ondine']), 'la nuit a lu : ' + JSON.stringify([e.voie, e.conductrice]))
    },
    grottes: async () => {
      await ouvrir(p0, { [REPRISE]: partie('grottes-jeu.html#carrefour') })
      await partir()
      const f = await cadre('grottes-jeu', 'grottes')
      for (let k = 0; k < 600 && !(await p0.evaluate(() => window.prologue.etat().page)).startsWith('rive-est'); k++) {
        const o = await f.evaluate(() => { const e = window.grottes.etat(); return e.pret && e.ouverts.includes('case:sortie') ? window.grottes.ou('case:sortie') : null }).catch(() => null)
        if (o) await p0.mouse.click(o.x, o.y)
        await p0.waitForTimeout(400)
      }
      const x = await souvenir()
      verif(x?.faits['mamie.a-guide-plume'] && pareil(x.traversees, ['grottes']) && ['indice.odeur-de-mure', 'indice.tache-violette'].every((i) => x.indices.includes(i)), 'après les grottes : ' + JSON.stringify(x))
    },
    'la-haut': async () => {
      await ouvrir(p0, { [REPRISE]: partie('montagne.html#voie=B&alpage=protege&observatoire=abime&pomme=1', haut, { voie: 'firmin' }) })
      await partir()
      const f = await cadre('montagne', 'montagne')
      for (let k = 0; k < 600 && !(await p0.evaluate(() => window.prologue.etat().carte && window.prologue.etat().fin)); k++) {
        await f.evaluate(() => { document.querySelector('.fj-coffre:not([disabled])')?.click(); document.querySelector('.fj-continuer')?.click() }).catch(() => {})
        await p0.waitForTimeout(300)
      }
      const x = await souvenir()
      verif(x && pareil([x.faits.chevrette, x.faits['fete.lumiere'], x.faits['fete.invite.gisele'], x.faits['enquete.pose.poeme-bleu'], x.indices.includes('indice.poeme-bleu')], ['clochette', 'guirlande', true, true, true]), 'après là-haut : ' + JSON.stringify(x))
      // La voie vient de la partie d'avant (complétée à la reprise), pas de ce que la page a supposé des bilans.
      verif(x.faits['riviere.voie'] === 'firmin' && !Object.keys(x.faits).some((k) => k.startsWith('tempete.bilan')), 'supposé par la page : ' + JSON.stringify(x))
    },
    efface: async () => {
      const garde = JSON.stringify({ version: 1, faits: { chevrette: 'clochette' }, indices: [], traversees: ['pont'] })
      const lu = () => p0.evaluate((k) => localStorage.getItem(k), SOUVENIRS)
      const boutons = (t) => p0.locator('#carte button', { hasText: t }).click({ force: true })
      await ouvrir(p0, { [REPRISE]: partie('tri.html'), [SOUVENIRS]: garde })
      await ouvrir(p0, {}, '&tableau=arrivee')
      await partir()
      await p0.waitForTimeout(600)
      verif((await lu()) === garde, 'un essai a changé le souvenir')
      await ouvrir(p0, {})
      await boutons('Recommencer'); await boutons('Oui')
      verif((await lu()) === garde, 'effacé avant le nouveau départ')
      await p0.waitForFunction(() => window.prologue.etat().rang === 0 && window.prologue.etat().page === 'arrivee.html' && window.prologue.etat().pret, null, { timeout: 60000 })
      await partir()
      verif((await lu()) === null, 'pas effacé : ' + (await lu()))
      await ouvrir(p0, { [REPRISE]: partie('nuit.html'), [SOUVENIRS]: '{oups' })
      const e = await (await cadre('nuit', 'nuit')).evaluate(() => window.nuit.etat())
      verif(pareil([e.voie, e.conductrice], ['A', 'aucune']), 'illisible, la nuit a lu : ' + JSON.stringify([e.voie, e.conductrice]))
    },
  }
  for (const [nom, f] of Object.entries(ESSAIS).filter(([n]) => !seulement.length || seulement.includes(n))) {
    const t = Date.now(), fautes = []
    p0 = await (await b.newContext({ viewport: { width: 915, height: 412 } })).newPage()
    p0.on('pageerror', (e) => fautes.push(String(e)))
    require('./serveur.cjs').surveiller(p0, fautes)
    try {
      await f()
      verif(!fautes.length, 'erreur dans la page : ' + fautes.join(' | '))
      verif((await p0.evaluate(() => localStorage.getItem('plume.save'))) === VRAI, 'la vraie sauvegarde a changé')
      console.log(`✓ ${nom} (${Math.round((Date.now() - t) / 1000)} s)`)
    } catch (e) { rates.push(nom); console.log(`✗ ${nom} : ${String(e.message ?? e).split('\n')[0]}`); await p0.screenshot({ path: `${captures}/${nom}.jpg`, type: 'jpeg', quality: 75 }).catch(() => {}) }
    await p0.context().close()
  }
  await b.close()
  s.fermer()
  process.exit(rates.length ? 1 : 0)
})()
