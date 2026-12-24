// Le robot des petits objets et des gestes du mystère (lot ED3) : l'album du Capitaine et les six gestes.
//   PAGE=mystere-objets npx vite build && PAGE=mystere-gestes npx vite build
//   CHROMIUM=/opt/pw-browsers/chromium node outils/jouer-mystere-objets.cjs [dossier]      (téléphone couché, 915 × 412)
// L'album : fermé, touché il s'ouvre, touché il se lit de près (28 points au moins, les trois longueurs), « J'ai lu » en sort.
// Les gestes : les mains atteignent ce qu'elles touchent du début à la fin ; la patte pose sa lettre et s'en va.
const { chromium, devices } = require('playwright')
const path = require('path')
const fs = require('fs')
;(async () => {
  const dir = process.argv[2] || '/tmp/jouer-mystere-objets'
  fs.mkdirSync(dir, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const ctx = await b.newContext({ ...devices['Pixel 7'], viewport: { width: 915, height: 412 }, deviceScaleFactor: 1 })
  const erreurs = []
  let ok = true
  const verifier = (c, quoi) => { console.log(`${c ? 'OK  ' : 'RATÉ'} ${quoi}`); if (!c) ok = false }
  const ouvrir = async (page) => {
    const p = await ctx.newPage()
    p.on('pageerror', (e) => erreurs.push(e.message))
    // Ouverte en fichier, la page ne peut pas lire l'index du vestiaire : ce n'est pas une erreur du lot.
    p.on('console', (m) => m.type() === 'error' && !/vestiaire|ERR_FAILED/.test(m.text()) && erreurs.push(m.text()))
    await p.goto('file://' + path.resolve(__dirname, `../dist-${page}/${page}.html`))
    await p.waitForFunction(() => window.essai, null, { timeout: 90000 })
    return p
  }
  const album = async () => {
    const p = await ouvrir('mystere-objets')
    const toucher = async () => { const [x, y] = await p.evaluate(() => window.essai.ecran()); await p.touchscreen.tap(x, y) }
    await p.tap('[data-vue=album]')
    verifier(!(await p.evaluate(() => window.essai.ouvert())), 'album fermé au départ')
    await toucher()
    await p.waitForFunction(() => window.essai.ouvert(), null, { timeout: 5000 }).catch(() => {})
    verifier(await p.evaluate(() => window.essai.ouvert()), 'touché, il s\'ouvre')
    for (const n of ['court', 'moyen', 'long']) {
      await p.waitForTimeout(300)
      await toucher()
      await p.waitForFunction(() => window.essai.lecture(), null, { timeout: 20000 })
      const px = await p.evaluate(() => window.essai.ecrits()[0]?.px ?? 0)
      verifier(px >= 28, `la page (${n}) se lit de près : ${px} points`)
      await p.screenshot({ path: path.join(dir, `album-${n}.png`) })
      await p.tap('#j-ai-lu')
      await p.waitForTimeout(2500)
      if (n !== 'long') await p.tap('#longueur')
    }
  }
  const gestes = async () => {
    const p = await ouvrir('mystere-gestes')
    const voir = (s, t, vue, c) => p.evaluate((a) => window.essai.voir(...a), [s, t, vue ?? undefined, c])
    const pire = async (s, qui, t0, t1, mains, c) => {
      let m = 0
      for (let i = 0; i <= 8; i++) { await voir(s, t0 + ((t1 - t0) * i) / 8, null, i ? undefined : c); const x = await p.evaluate((q) => window.essai.manque(q), qui); m = Math.max(m, ...mains.map((k) => x[k])) }
      return Math.round(m * 1000)
    }
    for (const [s, qui, t0, t1, mains, max, c] of [['mamie', 'mamie', 1.2, 8, ['L', 'R'], 8], ['pepin', 'pepin', 4, 7.4, ['R'], 8], ['patte', 'patte', 1, 7, ['R'], 15], ['meuble', 'barnabe', 1.2, 6.5, ['L'], 8], ['cachette', 'plume', 1.5, 5, ['L', 'R'], 8, 'comptoir'], ['boulangerie', 'rosalie', 1.5, 5, ['L', 'R'], 8]]) {
      const m = await pire(s, qui, t0, t1, mains, c)
      verifier(m <= max, `${s} : les mains de ${qui} arrivent (il manque ${m} mm au pire)`)
      await p.screenshot({ path: path.join(dir, `${s}.png`) })
    }
    await voir('patte', 1)
    verifier(!(await p.evaluate(() => window.essai.lettre()[0])), 'la patte sort d\'abord sans lettre')
    await voir('patte', 8.4)
    const l = await p.evaluate(() => window.essai.lettre())
    verifier(l[0] && Math.abs(l[1] - 0.2) < 0.005 && l[2] < 0.005, 'la patte partie, la lettre reste au sol')
    for (const n of [0, 1, 2]) { const px = await p.evaluate((k) => window.essai.carnet(k), n); verifier(px[0] >= 28, `le carnet de Rosalie (${n + 1} sur 3) se lit de près : ${px[0]} points`); await p.screenshot({ path: path.join(dir, `carnet-${n}.png`) }) }
  }
  await album()                                     // l'une après l'autre : une page cachée ne reçoit pas les touchers
  await gestes()
  verifier(!erreurs.length, `aucune erreur ${erreurs.slice(0, 3).join(' | ')}`)
  await b.close()
  process.exit(ok ? 0 : 1)
})()
