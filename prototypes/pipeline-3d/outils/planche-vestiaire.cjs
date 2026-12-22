// Une planche d'images du vestiaire en 3D : chaque objet porté, de face ou d'un autre côté, sur vestiaire.html.
// Usage : [CHROMIUM=…] [COLS=4] [L=420] [H=440] [FACTEUR=1] [HEROS=pistache] node outils/planche-vestiaire.cjs <dossier des pages> <image.jpg> <cases.json>
//   cases : [{ "titre": "…", "tenue": ["beanie:rouge"], "vue": "face" | "dos" | "cote" | "tete" | "pieds" | "trois", "mouvement": "joie", "u": 0.5 }]
const { chromium } = require('playwright')
const http = require('http'), fs = require('fs'), path = require('path')
const VUES = { face: [0.5, 0.72, 2.55, 0, 0.47, 0], dos: [-0.9, 0.85, -2.35, 0, 0.47, 0], cote: [2.5, 0.65, 0.2, 0, 0.47, 0], tete: [0.3, 1.0, 1.75, 0, 0.8, 0], pieds: [0.4, 0.3, 1.0, 0, 0.12, 0], trois: [1.5, 0.8, 2.05, 0, 0.47, 0], cou: [0.25, 0.6, 1.2, 0, 0.42, 0] }
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' }
;(async () => {
  const [dossier, sortie, cases_] = process.argv.slice(2)
  const cases = JSON.parse(fs.readFileSync(cases_, 'utf8'))
  const srv = http.createServer((q, r) => {
    const f = path.join(dossier, decodeURIComponent(q.url.split('?')[0]))
    if (!fs.existsSync(f)) { r.statusCode = 404; return r.end() }
    r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream')
    fs.createReadStream(f).pipe(r)
  }).listen(0)
  const L = Number(process.env.L || 420), H = Number(process.env.H || 440), COLS = Number(process.env.COLS || 4)
  const nav = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const F = Number(process.env.FACTEUR || 1)
  const p = await nav.newPage({ viewport: { width: L, height: H }, deviceScaleFactor: F })
  p.on('pageerror', (e) => console.log('ERR', e.message))
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall|WebGL/.test(m.text()) && console.log('console', m.text()))
  await p.goto(`http://localhost:${srv.address().port}/vestiaire.html#qualite=max&heros=${process.env.HEROS || 'plume'}`)
  await p.waitForFunction(() => window.essai, null, { timeout: 90000 })
  await p.addStyleTag({ content: '#rayon,#bas{display:none!important}' })
  const images = []
  for (const c of cases) {
    const cam = Array.isArray(c.vue) ? c.vue : VUES[c.vue || 'face']
    images.push(await p.evaluate(async (o) => { await window.essai.voir(o); return document.querySelector('#vue').toDataURL('image/jpeg', 0.92) }, { ...c, cam }))
  }
  const q = await nav.newPage({ viewport: { width: COLS * L + (COLS + 1) * 8, height: 100 }, deviceScaleFactor: F })
  await q.setContent(`<style>body{margin:8px;background:#fff8ea;font:600 19px system-ui;color:#3a2a1a;display:grid;grid-template-columns:repeat(${COLS},${L}px);gap:8px}figure{margin:0;position:relative}img{width:100%;display:block;border-radius:10px}figcaption{position:absolute;left:10px;top:8px;background:#fff8eadd;padding:2px 9px;border-radius:8px}</style>` + cases.map((c, i) => `<figure><img src="${images[i]}">${c.titre ? `<figcaption>${c.titre}</figcaption>` : ''}</figure>`).join(''))
  await q.screenshot({ path: sortie, fullPage: true, type: 'jpeg', quality: 88 })
  await nav.close()
  srv.close()
})()
