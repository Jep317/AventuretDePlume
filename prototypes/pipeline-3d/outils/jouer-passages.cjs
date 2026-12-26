// Le robot des passages secrets (src/passages.ts) : Rubis (l'horloge de la poste), Caramel (le ravin), Paillette (les
// cristaux), par le lien d'essai lui-même (jouer.html, `#horloge`, `#ravin`, `#cristaux`). Avec la bonne mascotte : ouvrir,
// les mots à l'écran sans « J'ai lu », se tromper une fois, trouver, gagner le souvenir. Avec une autre : on en parle, rien ne s'ouvre, le jeu continue.
// (Pistache : jouer-grottes.cjs.) Boulon (la machine), Gribouille (le rocher), Roussette (la piste) aussi ; `jouer-coins.cjs`
// joue les deux premiers plus à fond (deux erreurs, relire, refuser). `SERVEUR=…` : un serveur déjà là. En temps réel, dans une petite fenêtre : une à deux minutes.
// Usage : [SONDE=dossier [ECARTS=1]] HEROS=rubis|caramel|paillette|boulon|gribouille|roussette|plume… [SERVEUR=…] CHROMIUM=… node outils/jouer-passages.cjs horloge|ravin|cristaux|machine|rocher|piste [--captures dossier] [--taille 640x360] [--version P5] [--passage non (ravin, piste)] [--pendant : le bon objet touché PENDANT qu'on dit « relis bien » : ce seul toucher coupe la réplique et vaut réponse (src/passer.ts)]
const { args, val, lancerNavigateur } = require('./robot.cjs')
const path = require('node:path')
const fs = require('node:fs')
const PASSAGES = {
  horloge: { tableau: 'tournee', qui: 'rubis', objet: 'tournee', choix: ['choix:grande', 'choix:petite'], non: 'pas cette clé', sans: 'Il attend celle d’un rouge-gorge.' },
  ravin: { tableau: 'montagne', qui: 'caramel', objet: 'scene', choix: ['choix:panier', 'choix:seau'], non: 'pas celle-là', sans: 'un grand saut de lapin' },
  cristaux: { tableau: 'grottes-jeu', qui: 'paillette', objet: 'grottes', choix: ['choix:coeur', 'choix:lune'], non: 'pas celui-là', sans: 'les fait chanter.' },
  machine: { tableau: 'tournee', qui: 'boulon', objet: 'tournee', choix: ['choix:grande-roue', 'choix:petite-roue'], non: 'pas celui-là', sans: 'Un jour, peut-être' },
  rocher: { tableau: 'pont', qui: 'gribouille', objet: 'pont', choix: ['choix:feuille', 'choix:fleur'], non: 'pas ça', sans: 'Un jour, peut-être' },
  piste: { tableau: 'montagne', qui: 'roussette', objet: 'scene', choix: ['choix:bille', 'choix:bouton'], non: 'pas celui-là', sans: 'un nez de renard' },
}
const id = args[0], P = PASSAGES[id], heros = process.env.HEROS ?? 'plume'
if (!P) throw new Error(`Quel passage ? ${Object.keys(PASSAGES).join(', ')}`)
const [width, height] = val('--taille', '640x360').split('x').map(Number), dossier = val('--captures', null)
;(async () => {
  const s = process.env.SERVEUR ? { base: process.env.SERVEUR, fermer() {} } : require('./serveur.cjs').servir(path.join(__dirname, '../apercus/prologue'))
  const b = await lancerNavigateur({ plus: ['--mute-audio'] })
  const p = await b.newPage({ viewport: { width, height } })                     // --taille 839x412 : un téléphone couché
  await require('./sonde.cjs')(p, `passage-${id}-${heros}`)
  const fautes = [], lus = new Set()
  p.on('pageerror', (e) => fautes.push(String(e.stack ?? e).slice(0, 400)))
  await p.route('**/favicon.svg', (r) => r.fulfill({ status: 204 }))
  await p.goto(`${s.base}jouer.html#tableau=${P.tableau}&seulement&${id}&heros=${heros}&muet${args.includes('--pendant') ? '' : '&vite'}${args.includes('--version') ? '&version=' + val('--version') : ''}`)
  /** La première page (cadre) où `f(arg)` rend quelque chose de vrai, et ce qu'elle rend. */
  const attendre = async (quoi, f, arg, max = 100) => {
    for (const t0 = Date.now(); Date.now() - t0 < max * 1000; await p.waitForTimeout(120)) {
      if (fautes.length) throw new Error(fautes.join('\n'))
      // Un petit jeu se propose en chemin (l'écho de Mamie, les souris du pont) : « Une autre fois ».
      for (const c of p.frames()) await c.evaluate(() => { const e = document.querySelector('[data-choix="annexe-non"]'); if (e?.getClientRects().length) e.click() }).catch(() => {})
      for (const c of p.frames()) { const r = await c.evaluate(f, arg).catch(() => null); if (r) return { c, r } }
    }
    if (dossier) await photo('bloque')
    throw new Error(`jamais : ${quoi}\n${[...lus].slice(-12).join('\n')}`)
  }
  const photo = async (nom) => { if (dossier) { fs.mkdirSync(dossier, { recursive: true }); await p.screenshot({ path: `${dossier}/${id}-${heros}-${nom}.jpg`, type: 'jpeg', quality: 80 }) } }
  const presser = (sel) => attendre(sel, (x) => { const e = [...document.querySelectorAll(x)].find((y) => y.offsetParent !== null || y.getClientRects().length); if (!e) return false; e.click(); return true }, sel)
  /** Ce qui s'est dit : le journal de la page qui tient la voix. */
  const dit = (t) => attendre(`« ${t} »`, (x) => { const e = (window.tournee ?? window.montagne ?? window.grottes ?? window.pont)?.etat?.(); return !!e?.journal?.some((l) => l.includes(x)) }, t)
  const ou = async (v) => {
    await attendre(v, ([o, w]) => !!window[o]?.ou?.(w), [P.objet, v])
    await p.waitForTimeout(1500)                               // la caméra finit d'arriver
    const { c, r } = await attendre(v, ([o, w]) => { const q = window[o]?.ou?.(w); return q ? (Array.isArray(q) ? q : [q.x, q.y]) : null }, [P.objet, v])
    let [x, y] = r
    for (let f = c; f.parentFrame(); f = f.parentFrame()) { const q = await (await f.frameElement()).evaluate((e) => { const d = e.getBoundingClientRect(); return [d.left, d.top] }); x += q[0]; y += q[1] }
    return [x, y]
  }
  const toucher = async (v) => {
    const [x, y] = await ou(v)
    for (const c of p.frames()) if (await c.evaluate(([x, y]) => { const b = document.querySelector('#mots-passage:not([hidden])')?.getBoundingClientRect(); return !!b && x > b.left && x < b.right && y > b.top && y < b.bottom }, [x, y]).catch(() => false)) throw new Error(`${v} est caché par les mots`)
    await p.mouse.click(x, y)
  }
  await presser('#aller')
  if (heros !== P.qui) {
    if (dossier) { await attendre('la bulle', (x) => document.querySelector('#bulle')?.textContent.includes(x), P.sans); await photo('ferme') }
    await dit(P.sans)
    if (await p.frames().reduce(async (a, c) => (await a) || c.evaluate(() => !!document.querySelector('[data-choix=ouvrir]')).catch(() => false), false)) throw new Error('le passage s’ouvre à une autre mascotte')
  } else {
    await attendre('la demande', () => !!document.querySelector('[data-choix=ouvrir]'))
    await photo('demande')
    if (args.includes('non')) {                                 // --passage non : elle refuse, rien n'est gardé, le jeu continue
      await presser('[data-choix=continuer]')
      await attendre('la suite', () => { const e = window.montagne?.etat?.(); return !!e && e.attente === 'toucher' })
      if (await p.evaluate((h) => !!localStorage.getItem('plume.aventure.annexes.essai.' + h)?.includes('"souvenir"'), heros)) throw new Error('refusé, et pourtant un souvenir')
      console.log(`OK ${id} refusé par ${heros}`); process.exit(0)
    }
    await presser('[data-choix=ouvrir]')
    if (dossier && ['machine', 'rocher', 'piste'].includes(id)) { await attendre('le coin', () => document.body.classList.contains('en-boutique')); await p.waitForTimeout(1200); await photo('coin') }
    await attendre('les mots', () => !!document.querySelector('#mots-passage:not([hidden])'))
    if (await p.frames().reduce(async (a, c) => (await a) || c.evaluate(() => [...document.querySelectorAll('#j-ai-lu, [data-choix=lu]')].some((e) => e.getClientRects().length)).catch(() => false), false)) throw new Error('« J’ai lu » ne doit plus se demander ici')
    await ou(P.choix[0])
    await photo('mots')
    const bon = args.includes('--pendant') ? await ou(P.choix[1]) : null
    await toucher(P.choix[0])
    await dit(P.non)
    await photo('choix')
    if (bon) {
      await p.waitForTimeout(900)
      const parle = () => p.frames().reduce(async (a, c) => (await a) || c.evaluate((x) => { const b = document.querySelector('#bulle'); return !!b && !b.hidden && b.textContent.includes(x) }, P.non).catch(() => false), false)
      if (!(await parle())) throw new Error('la réplique était déjà finie : rien à couper')
      const t0 = Date.now()
      await p.mouse.click(...bon)
      await attendre('la réponse, du premier toucher', () => { const b = document.querySelector('#bulle'); return !!window.tournee || !!window.montagne || !!window.grottes || !!window.pont ? !b || b.hidden : false }, undefined, 4)
      console.log(`touché pendant la réplique : elle se tait en ${Date.now() - t0} ms`)
    } else await toucher(P.choix[1])
    await attendre('le souvenir', () => !!document.querySelector('.annexe .vert'))
    await photo('souvenir')
    await presser('.annexe .vert')
    const garde = await p.evaluate((h) => localStorage.getItem('plume.aventure.annexes.essai.' + h), heros)
    if (!garde?.includes(`"souvenir":"${id}"`)) throw new Error('le souvenir n’est pas gardé : ' + garde)
  }
  // Puis le jeu continue : quelque chose se touche de nouveau, ou le tableau finit.
  await attendre('la suite', () => { if (document.querySelector('.titre')?.textContent === 'À suivre !') return true; const e = (window.tournee ?? window.montagne ?? window.grottes ?? window.pont)?.etat?.(); return !!e && (e.fin || (!!window.pont && e.pret) || (e.attente === 'toucher') || (!!window.tournee && e.pret) || (!!window.grottes && e.journal.some((l) => l.startsWith('fin :')))) })
  await photo('suite')
  if (fautes.length) throw new Error(fautes.join('\n'))
  console.log(`OK ${id} avec ${heros}`)
  await b.close()
  s.fermer()
})().catch((e) => { console.error(e); process.exit(1) })
