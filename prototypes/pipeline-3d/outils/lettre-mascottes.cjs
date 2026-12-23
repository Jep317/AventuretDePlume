// La main cache-t-elle ce qu'on lit ? Pour Plume et chaque mascotte : la lettre violette au quai et une enveloppe au tri,
// vues de près, avec la part de l'écrit que la main couvre (src/cache-ecrit.ts) et une image. À rejouer quand une main, une
// lettre ou un geste qui montre change ; `--noms` : tous les noms écrits sur l'enveloppe, tenue par Plume, pour l'écriture.
// Usage : [CHROMIUM=…] node outils/lettre-mascottes.cjs <dossier avec arrivee.html et tri.html> <dossier d'images> [--noms "Mila;Lucien Loir, 4 rue de Mirabou"]
const { chromium } = require('playwright')
const fs = require('node:fs')
const { servir } = require('./serveur.cjs')
const { COMPAGNONS } = require('./heros.cjs')
const args = process.argv.slice(2)
const n = args.indexOf('--noms')
const noms = n >= 0 ? args.splice(n, 2)[1].split(';') : null
const [dossier, sortie] = args
const TEXTE = 'Viens à Mirabou. On a besoin de toi.'
;(async () => {
  fs.mkdirSync(sortie, { recursive: true })
  const s = await servir(dossier)
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const cas = noms ? [{ page: 'tri', h: 'plume', textes: noms }] : Object.keys(COMPAGNONS).flatMap((h) => [{ page: 'arrivee', h, textes: [TEXTE] }, { page: 'tri', h, textes: ['Mila'] }])
  let genes = 0
  const essai = async () => {
    for (let c; (c = cas.shift());) {
      const x = await b.newContext({ viewport: { width: 915, height: 412 } }), p = await x.newPage()
      const compagnon = COMPAGNONS[c.h]
      await p.addInitScript((k) => { try { localStorage.setItem('plume.save', JSON.stringify({ companion: k, companions: ['owl', k], owned: [], equipped: [] })) } catch { /* page vide */ } }, compagnon)
      await p.goto(`${s.base}${c.page}.html#muet`)
      await p.waitForFunction((q) => window[q], c.page, { timeout: 120000 })
      for (const [i, texte] of c.textes.entries()) {
        // L'image est prise dans le même élan que le rendu : la boucle arrêtée, la toile se vide ensuite.
        const { cache, image } = await p.evaluate(([q, t]) => ({ cache: window[q].lettreDePres(t).cache, image: document.querySelector('#vue').toDataURL('image/jpeg', 0.88) }), [c.page, texte])
        if (cache > 0.005) genes++
        console.log(`${cache > 0.005 ? 'CACHÉ' : 'ok   '}  ${c.page}  ${c.h}  « ${texte} »  ${(cache * 100).toFixed(1)} %`)
        fs.writeFileSync(`${sortie}/${c.page}-${c.h}${noms ? '-' + i : ''}.jpg`, Buffer.from(image.split(',')[1], 'base64'))
      }
      await x.close()
    }
  }
  await Promise.all([essai(), essai(), essai()])
  await b.close()
  s.fermer()
  console.log(genes ? `${genes} écrit(s) caché(s) par une main` : 'aucune main ne cache un écrit')
  process.exit(genes ? 1 : 0)
})()
