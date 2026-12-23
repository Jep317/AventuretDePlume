// La lettre que Plume montre reste-t-elle lisible avec chaque objet du vestiaire ? Pour chaque tenue : la lettre levée,
// vue de près, ce qui dépasse devant sa face (mm), et une image.
// Usage : [CHROMIUM=…] node outils/lettre-tenues.cjs <dossier avec arrivee.html et vestiaire/> <dossier d'images> [tenue;tenue…] [--taille 915x412]
//   (une tenue : beard:blanc,coat:rouge ; sans liste : aucun objet, puis chacun seul)
const { chromium } = require('playwright')
const fs = require('node:fs')
const { servir } = require('./serveur.cjs')
const args = process.argv.slice(2)
const t = args.indexOf('--taille')
const [w, h] = (t >= 0 ? args.splice(t, 2)[1] : '915x412').split('x').map(Number)
const [dossier, sortie, liste] = args
;(async () => {
  fs.mkdirSync(sortie, { recursive: true })
  const rayon = JSON.parse(fs.readFileSync(`${dossier}/vestiaire/plume/index.json`, 'utf8'))
  const tenues = liste ? liste.split(';') : ['', ...Object.entries(rayon).map(([id, r]) => `${id}:${r.couleurs[0]}`)]
  const s = await servir(dossier)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  let genes = 0
  const essai = async () => {
    const p = await b.newPage({ viewport: { width: w, height: h } })
    for (let tenue; (tenue = tenues.shift()) !== undefined;) {
      await p.goto('about:blank')
      await p.goto(`${s.base}arrivee.html#muet&tenue=${tenue}`)
      await p.waitForFunction(() => window.arrivee, null, { timeout: 120000 })
      const r = await p.evaluate(() => window.arrivee.lettreDePres('Viens à Mirabou. On a besoin de toi.'))
      const mm = Math.round(r.de * 1000)
      const gene = mm > 0 || r.cache > 0.005            // une pièce devant la face, ou une manche (la main) sur l'écrit
      if (gene) genes++
      console.log(`${gene ? 'GÊNE' : 'ok  '}  ${tenue || '(rien)'}  ${mm} mm ${r.piece}  ${JSON.stringify(r)}`)
      await p.addStyleTag({ content: 'body > :not(canvas) { display: none !important }' })
      await p.screenshot({ path: `${sortie}/${(tenue || 'rien').replace(/[:,]/g, '-')}.jpg`, type: 'jpeg', quality: 80 })
    }
  }
  await Promise.all([essai(), essai(), essai()])
  await b.close()
  s.fermer()
  console.log(genes ? `${genes} tenue(s) devant la lettre` : 'rien devant la lettre')
  process.exit(genes ? 1 : 0)
})()
