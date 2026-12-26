// L'espion de la lecture (lot CR1, 22/12) : se glisse devant N'IMPORTE QUEL robot, sans le changer, et relève pendant
// qu'il joue la hauteur à l'écran de chaque écrit du décor (src/lisible.ts, rendu.ecrits). À la fin, pour chaque écrit :
// la plus grande hauteur atteinte dans toute la partie, et la plus grande au moment où la page laisse toucher. Ce qui
// n'atteint jamais 28 points n'a jamais pu se lire. À juger ensuite : un décor (enseigne au loin) ou un mot à lire.
// Usage : node -r ./outils/espion-lecture.cjs outils/jouer-tri.cjs --taille 915x412   (JSON dans LECTURE, défaut /tmp/lecture.json)
const fs = require('node:fs')
const pw = require('playwright')
const sortie = process.env.LECTURE || '/tmp/lecture.json'
const SEUIL = 28
const vus = new Map()
const pages = new Set()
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
  if (!R?.ecrits) return null
  let pret = false
  for (const v of Object.values(window)) { try { if (typeof v?.etat === 'function' && v.etat().pret) pret = true } catch { /* page pas prête */ } }
  return { pret, page: location.pathname.split('/').pop(), l: R.ecrits() }
}
async function tour() {
  for (const p of [...pages]) for (const f of p.frames()) {
    let v = null
    try { v = await f.evaluate(mesure) } catch { continue }
    for (const e of v?.l ?? []) {
      const cle = `${v.page} | ${e.de} | ${e.texte}`
      const a = vus.get(cle) ?? { page: v.page, de: e.de, texte: e.texte, max: 0, maxPret: 0 }
      a.max = Math.max(a.max, e.px)
      if (v.pret) a.maxPret = Math.max(a.maxPret, e.px)
      vus.set(cle, a)
    }
  }
}
let enCours = false
setInterval(() => { if (enCours) return; enCours = true; tour().finally(() => { enCours = false }) }, 300).unref()
process.on('exit', () => {
  const l = [...vus.values()].sort((x, y) => x.max - y.max)
  fs.writeFileSync(sortie, JSON.stringify(l, null, 1))
  console.log(`LECTURE : ${l.length} écrits vus, ${l.filter((x) => x.max < SEUIL).length} jamais à ${SEUIL} points → ${sortie}`)
  for (const x of l) console.log(`  ${x.max < SEUIL ? 'PETIT' : 'ok   '} ${String(x.max).padStart(6)} (à toucher ${x.maxPret})  ${x.de} : ${x.texte.slice(0, 50).replace(/\n/g, ' ')}`)
})
