// Le lien ★ après le pont (lot TR) : vérifie l'enchaînement de jouer.html sans rejouer chaque tableau. Chaque tableau
// est chargé, puis on fait comme s'il finissait (le message de fin qu'il enverrait) et on regarde le tableau suivant :
// pont → rive-est (arrivée, voie) → nuit (voie de la rivière) → matin à la rivière (si voisins ensemble et voie aucune) ;
// grottes-jeu → rive-est#arrivee=grottes ; bateau → rive-est#arrivee=crique. Les tableaux doivent charger sans erreur.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-suite.cjs [dossier, défaut apercus/prologue]
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const http = require('node:http')
const racine = path.resolve(process.argv[2] ?? path.join(__dirname, '../apercus/prologue'))
;(async () => {
  const serveur = http.createServer((q, r) => {
    const f = path.join(racine, decodeURIComponent(new URL(q.url, 'http://x').pathname))
    if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end() }
    r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream' })
    fs.createReadStream(f).pipe(r)
  }).listen(0)
  const base = `http://127.0.0.1:${serveur.address().port}/`
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const fautes = []
  const essai = async (depart, etapes) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
    p.on('pageerror', (e) => fautes.push(`${depart} : ${e}`))
    await p.goto(base + 'jouer.html#muet&' + depart, { timeout: 300000 })
    const attendrePret = (page) => p.waitForFunction((pg) => { const e = window.prologue.etat(); return e.page === pg && e.pret }, page, { timeout: 400000 })
    for (const [page, suite] of etapes) {
      if (page) await attendrePret(page)
      if (suite === 'fin') { await p.waitForFunction(() => window.prologue.etat().fin, null, { timeout: 60000 }); break }
      const cadre = p.frames().find((f) => f !== p.mainFrame() && f.parentFrame() === p.mainFrame())
      await cadre.evaluate((s) => parent.postMessage({ plume: true, fin: true, suite: s }, '*'), suite)
    }
    console.log(`${depart} : ${etapes.map(([pg]) => pg ?? '').filter(Boolean).join(' → ')} : OK`)
    await p.close()
  }
  await essai('tableau=pont', [['pont.html', { vers: 'rive-est', arrivee: 'radeau', voie: 'aucune', plan: '1' }], ['rive-est.html#arrivee=radeau', { vers: 'nuit' }], ['nuit.html#voie=aucune', { ensemble: '1', alpage: 'abime', observatoire: 'protege', pomme: '0' }], ['pont.html#apres-tempete=plan', { vers: 'rive-est', arrivee: 'pont', voie: 'partagee' }], ['montagne.html#voie=passe&alpage=abime&observatoire=protege&pomme=0', undefined], [null, 'fin']])
  await essai('tableau=pont', [['pont.html', { vers: 'rive-est', arrivee: 'pont', voie: 'augustin', plan: '' }], ['rive-est.html#arrivee=pont', { vers: 'nuit' }], ['nuit.html#voie=A', { ensemble: '1' }], ['montagne.html#voie=A', undefined], [null, 'fin']])
  await essai('tableau=grottes-jeu', [['grottes-jeu.html', undefined], ['rive-est.html#arrivee=grottes', undefined], [null, 'fin']])
  await essai('tableau=bateau', [['bateau.html', undefined], ['rive-est.html#arrivee=crique', undefined], [null, 'fin']])
  await b.close(); serveur.close()
  if (fautes.length) { console.error(fautes.join('\n')); process.exit(1) }
  console.log('OK, aucune erreur')
})().catch((e) => { console.error(e); process.exit(1) })
