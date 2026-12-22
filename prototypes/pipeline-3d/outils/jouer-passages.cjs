// Le robot des passages des mascottes à coin caché (src/passage-coin.ts), en TOUCHANT L'ÉCRAN, l'endroit tout de suite :
//   HEROS=boulon node outils/jouer-passages.cjs machine          (la vieille machine du quai)
//   HEROS=gribouille node outils/jouer-passages.cjs rocher        (le gros rocher derrière le moulin)
// La mascotte qui sait ouvrir : l'endroit touché, l'écrit lu, deux objets faux (l'écrit se relit de près), relu une fois par
// le bouton, puis le bon ; le souvenir est gardé, on revient d'où l'on vient. `--passage non` : elle refuse, rien n'est
// gardé. Une autre (sans HEROS : Plume) : on en parle, aucun bouton, on continue.
// Usage : [CHROMIUM=…] [SERVEUR=…] [HEROS=…] node outils/jouer-passages.cjs machine [--passage non] [--captures dossier] [--pixel7] [--version P5] [--vite 4]
const { chromium, devices } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const heros = require('./heros.cjs')

/** Pour chaque passage : sa page, son nom dans la fenêtre, qui l'ouvre, le bon objet puis les autres. */
const PASSAGES = {
  machine: { page: 'tournee', fenetre: 'tournee', qui: 'boulon', hash: 'machine&calme', objets: ['petite-roue', 'grande-roue', 'petite-cle'] },
  rocher: { page: 'pont', fenetre: 'pont', qui: 'gribouille', hash: 'rocher', objets: ['fleur', 'feuille', 'plume'] },
}
const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const quoi = args[0], P = PASSAGES[quoi]
if (!P) throw new Error(`quel passage ? ${Object.keys(PASSAGES).join(', ')}`)
const dossier = val('--captures', `/tmp/passage-${quoi}`), mobile = args.includes('--pixel7')
fs.mkdirSync(dossier, { recursive: true })

;(async () => {
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const p = await (await b.newContext(mobile ? { ...devices['Pixel 7 landscape'] } : { viewport: { width: 1280, height: 720 } })).newPage()
  await require('./sonde.cjs')(p, P.fenetre)
  const fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  p.on('console', (m) => { if (m.type() === 'error') fautes.push(m.text()) })
  await p.route('**/favicon*', (r) => r.fulfill({ status: 204 }))
  await heros.choisir(p)
  await p.goto(heros.adresse(P.page, path.join(__dirname, `../dist-${P.page}/${P.page}.html`)) + `#vite=${val('--vite', '4')}&muet&sans-annexes&version=${val('--version', 'P1')}&${P.hash}`, { timeout: 180000 })
  let n = 0
  const capture = (nom) => p.screenshot({ path: `${dossier}/${String(++n).padStart(2, '0')}-${nom}.jpg`, quality: 80, type: 'jpeg' })
  const dire = (m) => console.log('OK', m)
  const F = P.fenetre
  const quand = (f, arg) => p.waitForFunction(f, { F, a: arg }, { timeout: 150000 })
  const journal = (mot) => quand(({ F, a }) => window[F]?.etat().journal.some((x) => x.includes(a)), mot)
  const passage = () => p.evaluate((F) => window[F].passage(), F)
  const toucher = async (vers) => {
    await quand(({ F, a }) => window[F].etat().pret && window[F].etat().ouverts.includes(a), vers)
    await p.waitForTimeout(300)
    const o = await p.evaluate(([F, v]) => window[F].ou(v), [F, vers])
    if (!o) throw new Error(`${vers} n'est pas dans l'écran`)
    const dessus = await p.evaluate((o) => document.elementFromPoint(o.x, o.y)?.id, o)
    if (dessus !== 'vue') throw new Error(`${vers} est caché par #${dessus}`)
    await p.mouse.click(o.x, o.y)
  }
  const lire = async (nom) => {
    await quand(({ F }) => window[F].passage().lire)
    await p.waitForTimeout(200)
    if (nom) await capture(nom)
    await p.locator('#lecture-pres button.vert:visible').click()
    await quand(({ F }) => !window[F].passage().lire)
  }
  if (heros.heros !== P.qui) {
    await journal('peut-être')
    await p.waitForTimeout(200)
    await capture('reste-ferme')
    await journal('le passage reste fermé')
    if (await p.locator('#choix-ecrit button[data-choix="ouvrir"]').count()) throw new Error('des boutons, alors que cette mascotte ne sait pas ouvrir')
    await quand(({ F }) => window[F].etat().pret)
    dire(`${heros.heros ?? 'plume'} : on en parle, et on continue`)
  } else {
    await p.waitForSelector('#choix-ecrit button[data-choix="ouvrir"]', { timeout: 150000 })
    await p.waitForTimeout(300)
    await capture('demande')
    if (val('--passage') === 'non') {
      await p.click('#choix-ecrit button[data-choix="continuer"]')
      await journal('une autre fois')
      await quand(({ F }) => window[F].etat().pret)
      if ((await passage()).souvenir) throw new Error('refusé, et pourtant un souvenir')
      dire('refus : on continue, rien n\'est gardé')
    } else {
      await toucher('passage')
      await journal('le passage s’ouvre')
      await capture('ouvre')
      dire('l\'endroit touché : le passage s\'ouvre')
      await quand(({ F }) => window[F].passage().coin)
      await p.waitForTimeout(900)
      await capture('coin')
      await lire('lire')
      await p.waitForSelector('#relire-passage:not([hidden])')
      await capture('choix')
      const [bon, ...faux] = P.objets
      await toucher('choix:' + faux[0])
      await toucher('choix:' + faux[1])
      await lire()
      dire('deux erreurs : l\'écrit se relit de près')
      await p.waitForSelector('#relire-passage:not([hidden])')
      await p.click('#relire-passage')
      await lire()
      dire('le bouton relit l\'écrit')
      await toucher('choix:' + bon)
      await p.waitForTimeout(700)
      await capture('trouve')
      await quand(({ F }) => window[F].passage().panneau)
      await p.waitForTimeout(300)
      await capture('souvenir')
      await p.getByText('Continuer ▶').click()
      await quand(({ F }) => !window[F].passage().coin && window[F].etat().pret)
      if (!(await passage()).souvenir) throw new Error('le souvenir n\'est pas gardé')
      const cle = await p.evaluate((k) => localStorage.getItem(k), heros.cle('plume.aventure.annexes.essai'))
      if (!cle?.includes(quoi)) throw new Error('le souvenir n\'est pas dans le registre de la mascotte')
      dire('le souvenir est gardé, on est revenu')
    }
    await capture('retour')
  }
  if (fautes.length) throw new Error('erreurs dans la page : ' + fautes.slice(0, 3).join(' | '))
  dire('aucune erreur dans la page')
  await b.close()
  process.exit(0)
})().catch((e) => { console.error('RATÉ', e.message ?? e); process.exit(1) })
