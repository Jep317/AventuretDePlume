// Le robot des passages secrets (src/passages.ts) : Rubis (l'horloge de la poste), Caramel (le ravin), Paillette (les
// cristaux), par le lien d'essai lui-même (jouer.html, `#horloge`, `#ravin`, `#cristaux`). Avec la bonne mascotte : ouvrir,
// lire, se tromper une fois, trouver, gagner le souvenir. Avec une autre : on en parle, rien ne s'ouvre, le jeu continue.
// (Pistache : jouer-grottes.cjs.) En temps réel, dans une petite fenêtre : une à deux minutes.
// Usage : HEROS=rubis|caramel|paillette|plume… CHROMIUM=… node outils/jouer-passages.cjs horloge|ravin|cristaux [--captures dossier] [--taille 640x360]
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')
const args = process.argv.slice(2), val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const PASSAGES = {
  horloge: { tableau: 'tournee', qui: 'rubis', objet: 'tournee', choix: ['choix:grande', 'choix:petite'], non: 'pas cette clé', sans: 'Il attend celle d’un rouge-gorge.' },
  ravin: { tableau: 'montagne', qui: 'caramel', objet: 'scene', choix: ['choix:panier', 'choix:seau'], non: 'pas celle-là', sans: 'un grand saut de lapin' },
  cristaux: { tableau: 'grottes-jeu', qui: 'paillette', objet: 'grottes', choix: ['choix:coeur', 'choix:lune'], non: 'pas celui-là', sans: 'les fait chanter.' },
}
const id = args[0], P = PASSAGES[id], heros = process.env.HEROS ?? 'plume'
if (!P) throw new Error(`Quel passage ? ${Object.keys(PASSAGES).join(', ')}`)
const [width, height] = val('--taille', '640x360').split('x').map(Number), dossier = val('--captures', null)
;(async () => {
  const s = require('./serveur.cjs').servir(path.join(__dirname, '../apercus/prologue'))
  const b = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] })
  const p = await b.newPage({ viewport: { width, height } })
  const fautes = [], lus = new Set()
  p.on('pageerror', (e) => fautes.push(String(e.stack ?? e).slice(0, 400)))
  await p.route('**/favicon.svg', (r) => r.fulfill({ status: 204 }))
  await p.goto(`${s.base}jouer.html#tableau=${P.tableau}&seulement&${id}&heros=${heros}&muet&vite`)
  /** La première page (cadre) où `f(arg)` rend quelque chose de vrai, et ce qu'elle rend. */
  const attendre = async (quoi, f, arg, max = 100) => {
    for (const t0 = Date.now(); Date.now() - t0 < max * 1000; await p.waitForTimeout(120)) {
      if (fautes.length) throw new Error(fautes.join('\n'))
      for (const c of p.frames()) { const r = await c.evaluate(f, arg).catch(() => null); if (r) return { c, r } }
    }
    if (dossier) await photo('bloque')
    throw new Error(`jamais : ${quoi}\n${[...lus].slice(-12).join('\n')}`)
  }
  const photo = async (nom) => { if (dossier) { fs.mkdirSync(dossier, { recursive: true }); await p.screenshot({ path: `${dossier}/${id}-${heros}-${nom}.jpg`, type: 'jpeg', quality: 80 }) } }
  const presser = (sel) => attendre(sel, (x) => { const e = [...document.querySelectorAll(x)].find((y) => y.offsetParent !== null || y.getClientRects().length); if (!e) return false; e.click(); return true }, sel)
  /** Ce qui s'est dit : le journal de la page qui tient la voix. */
  const dit = (t) => attendre(`« ${t} »`, (x) => { const e = (window.tournee ?? window.montagne ?? window.grottes)?.etat?.(); return !!e?.journal?.some((l) => l.includes(x)) }, t)
  const toucher = async (v) => {
    await attendre(v, ([o, w]) => !!window[o]?.ou?.(w), [P.objet, v])
    await p.waitForTimeout(1500)                               // la caméra finit d'arriver
    const { c, r } = await attendre(v, ([o, w]) => { const q = window[o]?.ou?.(w); return q ? (Array.isArray(q) ? q : [q.x, q.y]) : null }, [P.objet, v])
    let [x, y] = r
    for (let f = c; f.parentFrame(); f = f.parentFrame()) { const q = await (await f.frameElement()).evaluate((e) => { const d = e.getBoundingClientRect(); return [d.left, d.top] }); x += q[0]; y += q[1] }
    await p.mouse.click(x, y)
  }
  await presser('#aller')
  if (heros !== P.qui) {
    await dit(P.sans)
    await photo('ferme')
    if (await p.frames().reduce(async (a, c) => (await a) || c.evaluate(() => !!document.querySelector('[data-choix=ouvrir]')).catch(() => false), false)) throw new Error('le passage s’ouvre à une autre mascotte')
  } else {
    await presser('[data-choix=ouvrir]')
    await presser('#j-ai-lu, [data-choix=lu]')
    await toucher(P.choix[0])
    await dit(P.non)
    await photo('choix')
    await toucher(P.choix[1])
    await attendre('le souvenir', () => !!document.querySelector('.annexe .vert'))
    await photo('souvenir')
    await presser('.annexe .vert')
    const garde = await p.evaluate((h) => localStorage.getItem('plume.aventure.annexes.essai.' + h), heros)
    if (!garde?.includes(`"souvenir":"${id}"`)) throw new Error('le souvenir n’est pas gardé : ' + garde)
  }
  // Puis le jeu continue : quelque chose se touche de nouveau, ou le tableau finit.
  await attendre('la suite', () => { if (document.querySelector('.titre')?.textContent === 'À suivre !') return true; const e = (window.tournee ?? window.montagne ?? window.grottes)?.etat?.(); return !!e && (e.fin || (e.attente === 'toucher') || (!!window.tournee && e.pret) || (!!window.grottes && e.journal.some((l) => l.startsWith('fin :')))) })
  await photo('suite')
  if (fautes.length) throw new Error(fautes.join('\n'))
  console.log(`OK ${id} avec ${heros}`)
  await b.close()
  s.fermer()
})().catch((e) => { console.error(e); process.exit(1) })
