// La CARTE de l'île : l'île 3D vue d'en haut (la même que celle vue du bateau), avec les noms, les passages et l'échelle
// posés par la page elle-même aux places du plan (src/ile-plan.ts). Rien n'est dessiné à la main : on change le plan, on
// relance, la carte et l'île vue de loin restent d'accord. Le texte de la page est dans outils/carte-ile.modele.html.
// Usage : PAGE=ile npx vite build && [CHROMIUM=/opt/pw-browsers/chromium] node outils/carte-ile.cjs <dossier>   (écrit index.html et ile.jpg)
const { chromium } = require('playwright')
const fs = require('node:fs'), path = require('node:path')

const dossier = process.argv[2] || 'dist-carte'
const L = 1400, H = 930, VUE = [2.5, 56, 59, 1.5, 0, -10]
/** Les passages de l'histoire qui ne sont pas des chemins au sol : [points, couleur, tirets, nom, où écrire le nom (0 à 1), décalage]. */
const EAU = '#FFFFFF', SOUS = '#C9A6F2', DOUTE = '#D8402F'
const PASSAGES = [
  [[[-96, 112], [-78, 92], [-62, 66], [-57, 58]], EAU, '3 9', 'arrivée en mer', 0.25, [70, 4]],
  [[[-37, 62], [-20, 76], [10, 82], [34, 74], [45, 60]], EAU, '3 9', 'bateau des loutres (marée haute)', 0.5, [0, 24]],
  [[[-8, 15], [2, 13], [12, 12]], EAU, '7 6'],
  [[[-3, -17], [6, -17]], EAU, '7 6'],
  [[[-47, 27], [-40, 10], [-28, -10], [-21, -23]], SOUS, '2 8', 'tunnel des lettres', 0.88, [-84, -8]],
  [[[-19, -26], [6, -30], [30, -18], [42, -6]], SOUS, '2 8', 'grande galerie', 0.45, [44, -14]],
  [[[35, -0.5], [60, 10], [92, 26], [112, 28]], DOUTE, '10 8', 'suite de la ligne ?', 0.75, [0, -14]],
]
const TEXTES = [['petit train', [-78, -8], [0, -14]], ['digue (marée basse)', [-101, 64], [66, 26]], ['embouchure', [2, 58], [0, 6]]]
const ech = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;')

;(async () => {
  fs.mkdirSync(dossier, { recursive: true })
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const p = await b.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: 1.5 })
  await p.goto('file://' + path.resolve(__dirname, '../dist-ile/ile.html') + '#qualite=max')
  await p.waitForFunction(() => window.ile, null, { timeout: 60000 })
  await p.addStyleTag({ content: '#barre{display:none!important}' })
  await p.evaluate((v) => { window.ile.figer(); window.ile.brume(500, 900); window.ile.camera(v); window.ile.rendre() }, VUE)
  await p.screenshot({ path: path.join(dossier, 'ile.jpg'), type: 'jpeg', quality: 84 })
  const plan = await p.evaluate(() => { const { LIEUX, COTE, VOIE } = window.ile.plan; return { LIEUX, COTE, VOIE } })
  const ou = (pts) => p.evaluate((q) => q.map(([x, z]) => window.ile.ecran(x, z, 0)), pts)

  const s = []
  const texte = (t, x, y, taille, couleur, plus = '') => s.push(`<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" text-anchor="middle" font-size="${taille}" font-weight="700" fill="${couleur}" stroke="#fffdf4" stroke-width="4" stroke-linejoin="round" paint-order="stroke"${plus}>${ech(t)}</text>`)
  for (const [pts, couleur, tirets, nom, f, [dx, dy] = [0, 0]] of PASSAGES) {
    // (points serrés : le trait suit le relief)
    const serre = pts.slice(1).flatMap((q, i) => Array.from({ length: 8 }, (_, k) => [0, 1].map((a) => pts[i][a] + ((q[a] - pts[i][a]) * k) / 8))).concat([pts[pts.length - 1]])
    const e = await ou(serre)
    s.push(`<polyline points="${e.map((q) => q.map((v) => v.toFixed(0)).join(',')).join(' ')}" fill="none" stroke="${couleur}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${tirets}"/>`)
    if (nom) { const q = e[Math.round(f * (e.length - 1))]; texte(nom, q[0] + dx, q[1] + dy, 15, couleur === DOUTE ? '#B5291B' : couleur === SOUS ? '#5B3A8C' : '#1D4E68', ' font-style="italic"') }
  }
  for (const [t, en, [dx, dy]] of TEXTES) { const [q] = await ou([en]); texte(t, q[0] + dx, q[1] + dy, 15, '#3A3A3A', ' font-style="italic"') }
  const lieux = Object.values(plan.LIEUX), places = await ou(lieux.map((l) => l.en))
  lieux.forEach((l, i) => {
    const [x, y] = places[i], [dx, dy] = l.nomEn ?? [0, 28]
    s.push(`<path d="M${x.toFixed(0)} ${y.toFixed(0)}L${(x + dx).toFixed(0)} ${(y + dy - 5).toFixed(0)}" stroke="#fffdf4" stroke-width="2.5"/>`)
  })
  lieux.forEach((l, i) => {
    const [x, y] = places[i], [dx, dy] = l.nomEn ?? [0, 28], tard = l.genre === 'plus-tard'
    s.push(`<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="6.5" fill="${tard ? '#fff' : '#ffd166'}" stroke="#10303f" stroke-width="2.2"${tard ? ' stroke-dasharray="3 2.4"' : ''}/>`)
    texte(l.nom, x + dx, y + dy, 18, '#10303f', tard ? ' font-style="italic"' : '')
  })
  // l'échelle, au premier plan (la vue est de biais : plus loin, 50 m sont un peu plus courts à l'image)
  const [g, d] = await ou([[72, 92], [122, 92]])
  s.push(`<path d="M${g[0]} ${g[1] - 8}V${g[1]}H${d[0]}V${d[1] - 8}" fill="none" stroke="#fff" stroke-width="3.5"/>`)
  texte('50 mètres', (g[0] + d[0]) / 2, g[1] + 24, 16, '#10303f')

  const dist = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1]), K = plan.LIEUX, tour = (v) => Math.round(v / 5) * 5
  const xs = plan.COTE.map((q) => q[0]), zs = plan.COTE.map((q) => q[1])
  const lignes = [
    ["L'île, d'ouest en est", Math.max(...xs) - Math.min(...xs)], ["L'île, du port au nord", Math.max(...zs) - Math.min(...zs)],
    ['Du quai à la poste', dist(K.quai.en, K.poste.en)], ['De la poste à la gare', dist(K.poste.en, K.gare.en)],
    ['De la gare au pont du moulin', dist(K.gare.en, [0, 0])], ['Du pont à la halte', dist([0, 0], K.halte.en)],
    ["De la halte à l'alpage", dist(K.halte.en, K.alpage.en)], ['Du quai au phare, par la mer', dist(K.quai.en, K.phare.en)],
  ]
  const max = Math.max(...lignes.map((l) => l[1]))
  const echelles = `<div class="ech">${lignes.map(([n, v]) => `<div><span>${ech(n)}</span><i style="width:${((v / max) * 100).toFixed(1)}%"></i><b>${tour(v)} m</b></div>`).join('')}</div>\n<p class="ok">Distances à vol d'oiseau. La rive ouest, le pont, la halte et la montagne sont aux distances exactes des décors du jeu ; le village et le port, qui sont des décors séparés, sont posés d'après le plan. Seuls les bâtiments et les arbres sont grossis, d'une fois et demie environ, pour qu'on les reconnaisse de loin ; quelques-uns (le phare, la hutte, les grottes) un peu plus.</p>`
  const svg = `<svg viewBox="0 0 ${L} ${H}" role="img" aria-label="Carte de l'île vue de biais, avec les noms des lieux"><image href="ile.jpg" width="${L}" height="${H}"/>${s.join('\n')}</svg>`
  fs.writeFileSync(path.join(dossier, 'index.html'), fs.readFileSync(path.join(__dirname, 'carte-ile.modele.html'), 'utf8').replace('<!--CARTE-->', () => svg).replace('<!--ECHELLES-->', () => echelles))
  // une image de contrôle de la page, comme on la verra
  if (process.argv.includes('--controle')) {
    for (const [nom, w] of [['pc', 1280], ['tel', 400]]) { const q = await b.newPage({ viewport: { width: w, height: 900 } }); await q.goto('file://' + path.resolve(dossier, 'index.html')); await q.waitForTimeout(500); await q.screenshot({ path: `/tmp/carte-${nom}.jpg`, type: 'jpeg', quality: 88, fullPage: true }) }
  }
  await b.close()
  console.log(lignes.map(([n, v]) => `${n} : ${tour(v)} m`).join('\n'))
})()
