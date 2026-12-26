// Les collisions de la page de relecture : la sonde au pas fin (src/sonde.ts) dans chaque page qu'ouvre un robot, sans rien
// changer au robot. Chargé avant lui (NODE_OPTIONS="--require …/collisions.cjs", COLLISIONS=<dossier>,
// RELECTURE_VOIE=<voie>). Relevés : <dossier>/<voie>/<page>-<n>.json ; images des films : <dossier>/<voie>/films/<nom>/.
//
// Le pas fin : l'horloge des pages (performance.now et les images) avance de 0,1 s de jeu par image, quel que soit le
// temps que l'image a pris. Une page jouée en accéléré (`#vite`) multiplie elle-même son temps : on le divise d'autant.
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
/** Combien de fois plus patients que d'habitude sont les robots : le pas fin et les films prennent leur temps. */
const PATIENCE = Number(process.env.COLLISIONS_PATIENCE) || 10
const dossier = process.env.COLLISIONS, voie = process.env.RELECTURE_VOIE || 'essai'

function pasFin(pas) {
  if (window.__SONDE_FIN) return
  const h = new URLSearchParams(location.hash.slice(1)), vite = h.has('vite') ? Number(h.get('vite')) || 8 : 1
  window.__SONDE = true
  window.__SONDE_FIN = { vite }
  let t = performance.now(), derniere = -1
  performance.now = () => t
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) => raf((x) => { if (x !== derniere) { derniere = x; t += pas * 1000 / vite } f(t) })
}

/** Ce que les autres voies ont déjà filmé : une même traversée (la rue, jouée par huit robots) n'est filmée qu'une fois. */
function filmees() {
  const l = []
  for (const v of fs.existsSync(dossier) ? fs.readdirSync(dossier) : []) for (const f of fs.existsSync(path.join(dossier, v, 'films')) ? fs.readdirSync(path.join(dossier, v)).filter((x) => x.endsWith('.json')) : []) {
    try {
      const film = (n) => n && ['', '-v.webp'].some((x) => fs.existsSync(path.join(dossier, v, 'films', n + x)))
      const r = JSON.parse(fs.readFileSync(path.join(dossier, v, f), 'utf8'))
      for (const t of r.traversees) if (film(t.photo)) l.push({ cle: `${t.qui}|${t.dans}|${t.etat.lieu}`, ou: t.ou, max: t.maxEcran })
      for (const t of r.proximites) if (film(t.photo)) l.push({ cle: `${t.a}|${t.b}|${t.etat.lieu}`, ou: t.ou, max: t.maxEcran })
    } catch { /* un relevé en train de s'écrire */ }
  }
  return l
}

async function brancher(page) {
  const la = path.join(dossier, voie)
  // Un film arrête la page une dizaine de secondes : les délais des robots sont allongés d'autant.
  const delai = page.setDefaultTimeout.bind(page)
  page.setDefaultTimeout = (ms) => delai(Math.max(ms, 400000))
  page.setDefaultTimeout(0)
  for (const m of ['waitForFunction', 'waitForSelector', 'click', 'goto']) {
    const f = page[m].bind(page)
    page[m] = (...a) => f(...a.map((x) => (x && typeof x === 'object' && x.timeout ? { ...x, timeout: x.timeout * PATIENCE } : x)))
  }
  await page.exposeFunction('__sondeEcrire', (json) => { const r = JSON.parse(json); fs.mkdirSync(la, { recursive: true }); fs.writeFileSync(path.join(la, `${r.page.replace(/\.html$/, '')}-${r.id}.json`), JSON.stringify({ voie, ...r })) })
  await page.exposeFunction('__sondeVoir', (nom, image) => {
    const f = path.join(la, 'films', nom + '.webp')
    fs.mkdirSync(path.dirname(f), { recursive: true })
    // Un film repris (la traversée s'est aggravée) remplace le premier.
    if (/\/v00c?@/.test(nom)) for (const x of fs.readdirSync(path.dirname(f))) fs.rmSync(path.join(path.dirname(f), x))
    fs.writeFileSync(f, Buffer.from(image.slice(image.indexOf(',') + 1), 'base64'))
  })
  await page.addInitScript((l) => { window.__SONDE_DEJA = l }, filmees())
  await page.addInitScript(pasFin, Number(process.env.COLLISIONS_PAS) || 0.1)
}

if (dossier) {
  // Les robots qui comptent eux-mêmes leur patience (Date.now) : leur montre va PATIENCE fois moins vite.
  const vraie = Date.now, depart = vraie()
  Date.now = () => Math.round(depart + (vraie() - depart) / PATIENCE)
  const charger = Module._load, faits = new WeakSet()
  const autour = (o) => {
    const neuve = o.newPage.bind(o)
    o.newPage = async (...a) => { const p = await neuve(...a); if (!faits.has(p)) { faits.add(p); await brancher(p) } return p }
    return o
  }
  Module._load = function (nom, ...reste) {
    const m = charger.call(this, nom, ...reste)
    if (nom === 'playwright' && !faits.has(m)) {
      faits.add(m)
      const lancer = m.chromium.launch.bind(m.chromium)
      m.chromium.launch = async (o = {}, ...a) => {
        const b = autour(await lancer({ ...o, args: [...(o.args ?? []), '--allow-file-access-from-files', ...(process.env.COLLISIONS_PORT ? ['--remote-debugging-port=' + process.env.COLLISIONS_PORT] : [])] }, ...a)), contexte = b.newContext.bind(b)
        b.newContext = async (...c) => autour(await contexte(...c))
        return b
      }
    }
    return m
  }
}
