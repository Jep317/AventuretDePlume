// Le robot du dialogue sauté (src/passer.ts), dans le lien construit, avec les voix enregistrées : UN toucher sur l'image
// à la première réplique ; il compte ce qui se dit encore avant que l'enfant ait la main. Il vérifie : aucune réplique
// d'avant ne se dit plus (sauf la dernière, ce qu'il faut faire) ; la main vient ; ce qu'il faut faire se dit alors (ou reste écrit), sans retenir l'enfant.
// `--viser sacoche` (page tri) : c'est la sacoche qui est touchée pendant qu'on en parle : elle est prise de ce seul toucher.
// Usage : [CHROMIUM=…] node outils/jouer-sauter.cjs <page> <objet du robot : tri, pont…> [--plus '&voie=A'] [--viser id --dit 'texte']
const { chromium } = require('playwright')
const args = process.argv.slice(2), val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const [page, objet] = args, viser = val('--viser', null)
;(async () => {
  const s = require('./serveur.cjs').servir(__dirname + '/../apercus/prologue')
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }), fautes = []
  p.on('pageerror', (e) => fautes.push(String(e)))
  await p.goto(`${s.base}${page}.html#sans-relance${val('--plus', '')}`)
  const aller = await p.waitForSelector('#aller:not([hidden]):not([disabled])', { timeout: 6000 }).catch(() => null)
  if (aller) await p.click('#aller', { force: true })
  const etat = () => p.evaluate((o) => { const e = window[o]?.etat?.(), B = document.querySelector('#bulle'); return { pret: !!e?.pret || !!document.querySelector('#choix-ecrit:not([hidden]) button'), etape: e?.etape, porte: e?.sacochePortee, dit: B && !B.hidden ? document.querySelector('#dit').textContent : null, rappel: document.querySelector('#rappel')?.textContent ?? null } }, objet)
  const suivre = async (cond, max) => { const dites = []; for (const t0 = Date.now(); Date.now() - t0 < max; await p.waitForTimeout(60)) { const e = await etat(); if (e.dit && dites.at(-1) !== e.dit) dites.push(e.dit); if (cond(e, dites)) return { dites, e, ms: Date.now() - t0 } } await p.screenshot({ path: '/tmp/sauter-bloque.jpg', type: 'jpeg' }); throw new Error('jamais : ' + JSON.stringify({ e: await etat(), dites, journal: await p.evaluate((o) => window[o]?.etat?.().journal?.slice(-8), objet), visibles: await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.id || b.textContent)) })) }
  const premiere = await suivre((e) => (val('--dit', null) ? e.dit?.includes(val('--dit')) : e.dit), 240000)
  await p.waitForTimeout(viser ? 1900 : 700)
  const avant = await etat()
  const q = viser ? await p.evaluate(([o, v]) => window[o].ou(v), [objet, viser]) : { x: 330, y: 70 }
  console.log(`pendant « ${avant.dit} » (main : ${avant.pret}), un toucher ${viser ? 'sur ' + viser : "sur l'image"}`)
  await p.mouse.click(q.x, q.y)
  const r = await suivre((e) => (viser ? e.porte : e.pret), 25000)
  console.log(`${viser ? 'pris' : 'la main'} en ${r.ms} ms ; dit entre-temps : ${JSON.stringify(r.dites.filter((x) => x !== avant.dit))}`)
  if (!viser) { await p.waitForTimeout(1500); const f = await etat(); console.log(`puis : bulle ${JSON.stringify(f.dit)}, gardé à l'écran ${JSON.stringify(f.rappel)}, main ${f.pret}`); if (!f.pret) fautes.push('la main est repartie') }
  if (r.dites.filter((x) => x !== avant.dit).length > 1) fautes.push('des répliques se disent encore')
  console.log(fautes.length ? 'ÉCHEC : ' + fautes.join(' ; ') : 'OK')
  await b.close(); s.fermer(); process.exit(fautes.length ? 1 : 0)
})().catch((e) => { console.error(String(e)); process.exit(1) })
