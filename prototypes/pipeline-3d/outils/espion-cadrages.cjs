// L'espion des cadrages (21/12) : se glisse devant N'IMPORTE QUEL robot, sans le changer, et regarde pendant qu'il
// joue si Plume se voit depuis la caméra (src/cadrage.ts, rendu.voirPlume). Toutes les 0,4 s, dans chaque page et
// chaque cadre : neuf points sur Plume, combien se voient, ce qui bouche les autres, si elle sort de l'image.
// À la fin : les cadrages où Plume est bouchée (moins de 6 points sur 9 visibles) ou sort de l'image, par page, lieu et
// position de caméra, avec ce qui bouche. Fichier JSON dans ESPION (défaut /tmp/cadrages.json).
// Usage : CHROMIUM=/opt/pw-browsers/chromium node -r ./outils/espion-cadrages.cjs outils/jouer-tournee.cjs
const fs = require('node:fs')
const pw = require('playwright')
const sortie = process.env.ESPION || '/tmp/cadrages.json'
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
async function tour() {
  for (const p of [...pages]) for (const f of p.frames()) {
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
  fs.writeFileSync(sortie, JSON.stringify({ mesures: tout.length, mal }, null, 1))
  console.log(`ESPION : ${tout.length} cadrages vus, ${mal.length} où Plume est bouchée ou hors de l'image → ${sortie}`)
  for (const v of mal) console.log(`  ${v.page} ${v.lieu} cam ${v.camera} : ${v.pire}/9 vus, ${v.hors} hors ; bouche ${JSON.stringify(v.bouche)} (mal ${v.nmal}/${v.fois} mesures) ${v.image ?? ''}`)
})
