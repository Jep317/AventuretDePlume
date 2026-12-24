// Le lien ★ après le pont (lot TR) : vérifie l'enchaînement de jouer.html sans rejouer chaque tableau. Chaque tableau
// est chargé, puis on fait comme s'il finissait (le message de fin qu'il enverrait) et on regarde le tableau suivant :
// pont → rive-est (arrivée, voie) → nuit (voie de la rivière) → matin à la rivière (si voisins ensemble et voie aucune) ;
// pont → grottes → pont (ou rive est) et pont → bateau (lot CR7) ; grottes-jeu → rive-est#arrivee=grottes ; bateau → rive-est#arrivee=crique ;
// montagne → l'enquête (poste, village, guet, tunnel, forêt, horloge) → la fête (lot RE). Les tableaux doivent charger sans erreur.
// Usage : [CHROMIUM=/opt/pw-browsers/chromium] node outils/jouer-suite.cjs [dossier, défaut apercus/prologue] [--fete : la fin de l'histoire seulement]
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const http = require('node:http')
const racine = path.resolve(process.argv[2] ?? path.join(__dirname, '../apercus/prologue'))
;(async () => {
  const serveur = require('./serveur.cjs').servir(racine).serveur   // comme un hébergeur : bons types, textes compressés
  const base = `http://127.0.0.1:${serveur.address().port}/`
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const fautes = []
  const essai = async (depart, etapes) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
    p.on('pageerror', (e) => fautes.push(`${depart} : ${e}`))
    await require('./heros.cjs').choisir(p)
    require('./serveur.cjs').surveiller(p, fautes)
    await p.goto(base + 'jouer.html#muet&' + depart, { timeout: 300000 })
    const attendrePret = (page) => p.waitForFunction((pg) => { const e = window.prologue?.etat(); return e?.page === pg && e.pret }, page, { timeout: 400000 })
    for (const [page, suite] of etapes) {
      if (page) await attendrePret(page)
      if (suite === 'fin') { await p.waitForFunction(() => window.prologue.etat().fin, null, { timeout: 60000 }); break }
      const cadre = p.frames().find((f) => f !== p.mainFrame() && f.parentFrame() === p.mainFrame())
      await cadre.evaluate((s) => parent.postMessage({ plume: true, fin: true, suite: s }, '*'), suite)
    }
    console.log(`${depart} : ${etapes.map(([pg]) => pg ?? '').filter(Boolean).join(' → ')} : OK`)
    await p.close()
  }
  if (!process.argv.includes('--fete')) {
  await essai('tableau=pont', [['pont.html', { vers: 'rive-est', arrivee: 'radeau', voie: 'aucune', plan: '1' }], ['rive-est.html#arrivee=radeau', { vers: 'nuit' }], ['nuit.html#voie=aucune', { ensemble: '1', alpage: 'abime', observatoire: 'protege', pomme: '0' }], ['pont.html#apres-tempete=plan', { vers: 'rive-est', arrivee: 'pont', voie: 'partagee' }], ['montagne.html#voie=passe&alpage=abime&observatoire=protege&pomme=0', undefined], ['poste-mystere.html', { vers: 'village' }], ['tournee.html#enquete', { vers: 'poste' }], ['poste-mystere.html', { vers: 'guet' }], ['guet.html', { vers: 'poste' }], ['poste-mystere.html', { vers: 'tunnel' }], ['descente.html', { vers: 'foret' }], ['montagne.html#pepin', { vers: 'village' }], ['tournee.html#enquete', { vers: 'fete' }], ['preparatifs.html', undefined]])
  await essai('tableau=pont', [['pont.html', { vers: 'rive-est', arrivee: 'pont', voie: 'augustin', plan: '' }], ['rive-est.html#arrivee=pont', { vers: 'nuit' }], ['nuit.html#voie=A', { ensemble: '1' }], ['montagne.html#voie=A', undefined], ['poste-mystere.html', { vers: 'horloge' }], ['horloge.html', { horloge: 'juste' }], ['poste-mystere.html', { vers: 'fete' }], ['preparatifs.html', undefined]])
  await essai('tableau=grottes-jeu', [['grottes-jeu.html', undefined], ['rive-est.html#arrivee=grottes', undefined], [null, 'fin']])
  await essai('tableau=bateau', [['bateau.html', undefined], ['rive-est.html#arrivee=crique', undefined], [null, 'fin']])
  // Lot CR7 : le pont mène aux grottes et au port ; des grottes on revient au pont, ou Bérénice est connue pour la nuit.
  await essai('tableau=pont', [['pont.html', { vers: 'grottes', voie: 'aucune', plan: '1' }], ['grottes-jeu.html', { vers: 'riviere' }], ['pont.html', { vers: 'bateau', voie: 'aucune', plan: '1' }], ['bateau.html', { conduit: 'perle' }], ['rive-est.html#arrivee=crique', { vers: 'nuit' }], ['nuit.html#voie=aucune&conduit=perle', { ensemble: '1' }], ['pont.html#apres-tempete=plan', undefined]])
  await essai('tableau=pont', [['pont.html', { vers: 'grottes', voie: 'firmin', plan: '' }], ['grottes-jeu.html', { berenice: '1' }], ['rive-est.html#arrivee=grottes', { vers: 'nuit' }], ['nuit.html#voie=B&berenice=1', undefined]])
  }
  // Lot JF4 : la fin de la fête mène au lendemain, à la poste ; après lui, l'écran de fin (l'île est à l'enfant).
  await essai('tableau=fete-sommet', [['fete-sommet.html', { vers: 'lendemain' }], ['preparatifs.html#lendemain', { vers: 'fin' }], [null, 'fin']])
  await b.close(); serveur.close()
  if (fautes.length) { console.error(fautes.join('\n')); process.exit(1) }
  console.log('OK, aucune erreur')
})().catch((e) => { console.error(e); process.exit(1) })
