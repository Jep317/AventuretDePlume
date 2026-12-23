// L'espion des cadrages (21/12) : se glisse devant N'IMPORTE QUEL robot, sans le changer, et regarde pendant qu'il
// joue si Plume se voit depuis la caméra (src/cadrage.ts, rendu.voirPlume). Toutes les 0,4 s, dans chaque page et
// chaque cadre : neuf points sur Plume, combien se voient, ce qui bouche les autres, si elle sort de l'image.
// À la fin : les cadrages où Plume est bouchée (moins de 6 points sur 9 visibles) ou sort de l'image, par page, lieu et
// position de caméra, avec ce qui bouche. Fichier JSON dans ESPION (défaut /tmp/cadrages.json).
// Et au REPOS (ce qui se touche est ouvert), si l'écran est un téléphone couché (moins de 480 points de haut) : Plume fait
// au moins un sixième de la hauteur, chaque chose qui se touche au moins 48 points dans sa plus grande dimension
// (src/cadrage.ts, mesurerRepos) ; chaque cadrage au repos est rendu avec son image (« repos » dans le JSON).
// Hors de l'image, ou caché sous un bouton ou une bulle (caméra fixe, 23/12 : l'enfant ne peut plus tourner la vue pour
// l'atteindre) : se mesure à TOUTES les tailles d'écran, l'ordinateur aussi.
// Usage : CHROMIUM=/opt/pw-browsers/chromium node -r ./outils/espion-cadrages.cjs outils/jouer-tournee.cjs
const fs = require('node:fs')
const pw = require('playwright')
const sortie = process.env.ESPION || '/tmp/cadrages.json'
const vus = new Map()
const pages = new Set()
const repos = new Map()
const PLUME_MIN = 1 / 6, CIBLE_MIN = 48   // comme src/cadrage.ts

function suivre(p) { pages.add(p); p.on('close', () => pages.delete(p)) }
function brancher(ctx) { ctx.pages().forEach(suivre); ctx.on('page', suivre); return ctx }
const lancer = pw.chromium.launch.bind(pw.chromium)
pw.chromium.launch = async (...a) => {
  const b = await lancer(...a)
  const nc = b.newContext.bind(b)
  b.newContext = async (...o) => brancher(await nc(...o))
  const np = b.newPage.bind(b)
  b.newPage = async (...o) => { const p = await np(...o); brancher(p.context()); suivre(p); return p }
  return b
}

const mesure = () => {
  const R = window.rendu
  if (!R || !R.voirPlume) return null
  const v = R.voirPlume()
  if (!v) return null
  let lieu = '', noir = 0
  try {
    const e = (window.tournee ?? window.pont)?.etat?.()
    lieu = e?.ici ?? e?.lieu ?? ''
    noir = e?.noir ?? 0
  } catch { /* page pas prête */ }
  // Un fondu au noir (un calque sombre posé sur l'image, au milieu de l'écran) : on ne juge pas.
  for (const el of document.elementsFromPoint(innerWidth / 2, innerHeight / 2)) {
    if (el.tagName === 'CANVAS') break
    const st = getComputedStyle(el), c = st.backgroundColor.match(/\d+(\.\d+)?/g)?.map(Number) ?? [255, 255, 255, 0]
    if ((c[3] ?? 1) * Number(st.opacity) > 0.5 && c[0] + c[1] + c[2] < 90) noir = 1
  }
  if (noir > 0.3) return null
  return { ...v, page: location.pathname.split('/').pop() + location.hash.replace(/&?(vite=\d+|muet|partie|attendre)/g, ''), lieu, larg: innerWidth, haut: innerHeight }
}
/** Au repos : la caméra ne bouge plus (la même à deux mesures de suite), ce qui se touche est ouvert. */
const mesureRepos = () => {
  const R = window.rendu
  if (!R || !R.mesurerRepos || R.bouge || document.documentElement.dataset.dort) return null
  const r = R.mesurerRepos()
  if (!r) return null
  // Sous quoi est la chose ? Neuf points de son cadre, dans l'écran : si aucun n'est sur l'image, un bouton la cache.
  const toile = document.querySelector('canvas')
  for (const c of r.cibles) if (c.dedans && c.cadre) {
    const x0 = Math.max(1, c.cadre[0]), x1 = Math.min(innerWidth - 1, c.cadre[2]), y0 = Math.max(1, c.cadre[1]), y1 = Math.min(innerHeight - 1, c.cadre[3])
    let n = 0
    for (const a of [0.15, 0.5, 0.85]) for (const b of [0.15, 0.5, 0.85]) if (document.elementFromPoint(x0 + (x1 - x0) * a, y0 + (y1 - y0) * b)?.tagName === 'CANVAS') n++
    c.couverte = !!toile && n === 0
  }
  let lieu = ''
  try { const e = (window.tournee ?? window.pont ?? window.rive)?.etat?.(); lieu = e?.montre ?? e?.ici ?? e?.lieu ?? '' } catch { /* page pas prête */ }
  return { ...r, ecran: innerHeight, page: location.pathname.split('/').pop(), lieu, camera: [...R.camera.position.toArray(), ...R.orbit.target.toArray()].map((x) => +x.toFixed(2)) }
}
const derniere = new Map()
async function tourRepos(p, f) {
  let r = null
  try { r = await f.evaluate(mesureRepos) } catch { return }
  const cam = r && r.camera.join(',')
  const calme = r && derniere.get(f) === cam
  derniere.set(f, cam)
  if (!calme) return
  const cle = [r.page, r.lieu, r.camera.map((x) => x.toFixed(1)).join(','), r.cibles.map((c) => c.vers).sort().join(' ')].join(' | ')
  if (repos.has(cle)) return
  const tel = r.ecran < 480
  r.petites = r.cibles.filter((c) => tel && c.dedans && Math.max(c.large, c.haut) < CIBLE_MIN).map((c) => `${c.vers} ${c.large}×${c.haut}`)
  // Une chose qui se touche en deux endroits (un sentier, une balançoire) : un seul dans l'image suffit.
  r.dehors = [...new Set(r.cibles.filter((c) => !c.dedans && !r.cibles.some((d) => d.vers === c.vers && d.dedans)).map((c) => c.vers))]
  r.couvertes = r.cibles.filter((c) => c.couverte).map((c) => c.vers)
  r.mal = (tel && (!r.dedans || r.plume < PLUME_MIN)) || r.couvertes.length > 0 || r.petites.length > 0 || r.dehors.length > 0
  r.image = `${sortie.replace(/\.json$/, '')}-repos-${repos.size + 1}.jpg`
  repos.set(cle, r)
  await p.screenshot({ path: r.image, quality: 70 }).catch(() => {})
}
async function tour() {
  for (const p of [...pages]) for (const f of p.frames()) {
    await tourRepos(p, f)
    if (process.env.ESPION_REPOS) continue   // seulement les cadrages au repos (plus léger : pas de lignes de vue)
    let v = null
    try { v = await f.evaluate(mesure) } catch { continue }
    if (!v) continue
    const cle = [v.page, v.lieu, v.camera.map((x) => Math.round(x * 2) / 2).join(',')].join(' | ')
    const mal = v.vue < 6 || v.hors >= 5
    let a = vus.get(cle)
    if (!a) vus.set(cle, (a = { ...v, fois: 1, nmal: 0, pire: v.vue }))
    else { a.fois++; if (v.vue < a.pire) { Object.assign(a, v); a.pire = v.vue } }
    if (mal) {
      a.nmal++
      // Une image à la première mauvaise mesure de ce cadrage (pour juger à l'œil : la mesure peut se tromper).
      if (a.nmal === 1) { a.image = `${sortie.replace(/\.json$/, '')}-${vus.size}.jpg`; await p.screenshot({ path: a.image, quality: 55 }).catch(() => {}) }
    }
  }
}
let enCours = false
const minuterie = setInterval(() => { if (enCours) return; enCours = true; tour().finally(() => { enCours = false }) }, 400)
minuterie.unref()

process.on('exit', () => {
  const tout = [...vus.values()]
  const mal = tout.filter((v) => v.nmal > 0)
  fs.writeFileSync(sortie, JSON.stringify({ mesures: tout.length, mal, repos: [...repos.values()] }, null, 1))
  console.log(`ESPION : ${tout.length} cadrages vus, ${mal.length} où Plume est bouchée ou hors de l'image → ${sortie}`)
  for (const v of mal) console.log(`  ${v.page} ${v.lieu} cam ${v.camera} : ${v.pire}/9 vus, ${v.hors} hors ; bouche ${JSON.stringify(v.bouche)} (mal ${v.nmal}/${v.fois} mesures) ${v.image ?? ''}`)
  const petits = [...repos.values()].filter((r) => r.mal)
  if (repos.size) console.log(`AU REPOS : ${repos.size} cadrages, ${petits.length} à revoir`)
  for (const r of petits) console.log(`  ${r.page} ${r.lieu} cam ${r.camera} : Plume ${Math.round(r.plume * 100)} %${r.dedans ? '' : ' (hors de l’image)'}${r.petites.length ? ` ; petites : ${r.petites.join(', ')}` : ''}${r.dehors.length ? ` ; hors de l’image : ${r.dehors.join(', ')}` : ''}${r.couvertes.length ? ` ; sous un bouton : ${r.couvertes.join(', ')}` : ''} ${r.image}`)
})
