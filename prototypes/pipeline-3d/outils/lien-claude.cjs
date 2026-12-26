// L'aventure ENTIÈRE en une page privée claude.ai (24/12 : le lien githack ne s'ouvrait plus chez Jérémie. GitHub, d'où il lit
// tout, limite les demandes et répondait 429 ; le lien en fait plus de mille). Part du lien ★ déjà construit (apercus/prologue,
// outils/lien.cjs), n'y change rien, et range ses 6 600 fichiers dans dist-claude/ : une page par tableau et quelques dizaines
// de paquets (src/paquets.ts les lit). `index.html` y est jouer.html (le début de l'aventure), `ile.html` le jeu.
// Usage : node outils/lien-claude.cjs [--de dossier] [--vers dossier]
//   → dist-claude/ et envois-claude.json à côté : les fichiers à publier, par envois de 60 Mo au plus (voir README).
// Un paquet porte l'empreinte de son contenu : d'une version à l'autre, seuls ceux qui ont changé sont à renvoyer.
//   --en-ligne liste.json : la liste écrite à la publication d'avant (/mnt/project-files/plume/lien-claude/en-ligne.json) ; ne reste à
//     envoyer que ce qui a changé, et l'outil dit quoi retirer. L'outil écrit la nouvelle (liste-claude.json), à y copier APRÈS l'envoi.
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const { gzipSync, gunzipSync } = require('node:zlib')
const { transformSync } = require('esbuild')

const args = process.argv.slice(2)
const val = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d)
const ici = path.resolve(__dirname, '..')
const de = path.resolve(val('--de', path.join(ici, 'apercus/prologue'))), vers = path.resolve(val('--vers', path.join(ici, 'dist-claude')))
if (vers === de || de.startsWith(vers + path.sep)) throw new Error('--vers effacerait le lien')
const lire = (f) => fs.readFileSync(path.join(de, f))
const liste = (d) => fs.readdirSync(path.join(de, d), { recursive: true }).map((f) => path.posix.join(d, f.split(path.sep).join('/'))).filter((f) => fs.statSync(path.join(de, f)).isFile() && !f.endsWith('.md')).sort()
fs.rmSync(vers, { recursive: true, force: true })
fs.mkdirSync(path.join(vers, 'paquets'), { recursive: true })

const table = { paquets: [], fichiers: {}, pages: {}, suites: {}, voix: {}, programmes: {} }
/** Écrit un paquet. Le suffixe .wasm : du binaire, que claude.ai sert tel quel à une page (.bin et .glb y sont refusés). */
function ecrire(genre, fichiers, contenu = lire) {
  const corps = []
  let debut = 0
  const n = table.paquets.length
  for (const f of fichiers) {
    const b = Buffer.from(contenu(f))
    if (table.fichiers[f]) throw new Error(`${f} rangé deux fois`)
    table.fichiers[f] = [n, debut, b.length]
    debut += b.length
    corps.push(b)
  }
  let tout = Buffer.concat(corps)
  if (genre.startsWith('textes')) tout = gzipSync(tout, { level: 9 })
  const nom = `paquets/${genre}-${createHash('sha1').update(tout).digest('hex').slice(0, 10)}.wasm`
  fs.writeFileSync(path.join(vers, nom), tout)
  table.paquets.push([nom, tout.length])
  return n
}
/** Coupe une suite de fichiers en tranches de `max` octets. */
function tranches(fichiers, max) {
  const l = []
  let poids = Infinity
  for (const f of fichiers) {
    const t = fs.statSync(path.join(de, f)).size
    if (poids + t > max) { l.push([]); poids = 0 }
    l.at(-1).push(f)
    poids += t
  }
  return l
}

// 1. Les programmes : chacun est nommé « plume/… » (une carte des imports le trouve), et demande ses fichiers à src/paquets.ts.
const pages = JSON.parse(lire('lien.json')).pages
const js = liste('assets').filter((f) => f.endsWith('.js'))
const source = new Map(js.map((f) => {
  let s = lire(f).toString()
  if (f.includes('/preload-helper-')) {
    const sortie = /export\{(\w+) as (\w+)\}/.exec(s)
    if (!sortie) throw new Error('preload-helper : sa sortie a changé')
    return [f, `const ${sortie[1]}=(f)=>f();${sortie[0]};`]
  }
  s = s.replace(/new URL\("([^"]+)",\s*import\.meta\.url\)\.href/g, (_, x) => `plumeAdresse("assets/${x}")`)
    .replace(/\b(from|import)\s*"\.\/([^"]+\.js)"/g, '$1"plume/$2"')
    .replace(/\bimport\("\.\/([^"]+\.js)"\)/g, 'plumeImport("$1")')
    .replace(/,import\.meta\.url\)/g, ')')
    .replace(/(["'`])index\.html\1/g, '"ile.html"')
  if (/import\.meta|import\("\.\/|from"\.\//.test(s)) throw new Error(`${f} : une adresse que l'outil ne sait pas ranger : ${/.{60}(import\.meta|import\("\.\/|from"\.\/).{40}/.exec(s)?.[0]}`)
  return [f, s]
}))
if (![...source.values()].some((s) => s.includes('plumeFichier'))) throw new Error('lien construit avant src/paquets.ts : ses voix ne se liraient pas. Refaire node outils/lien.cjs')
const deJouer = new Set(pages[0].fichiers)
const P1 = ecrire('textes-jouer', js.filter((f) => deJouer.has(f)), (f) => source.get(f))
const P2 = ecrire('textes-programmes', js.filter((f) => !deJouer.has(f)), (f) => source.get(f))

// 2. Modèles et images : ceux que les mêmes pages lisent vont ensemble, puis deux groupes se joignent tant que cela économise
// plus de demandes (une demande vaut 250 ko) que cela ne fait lire de fichiers inutiles.
const usages = new Map()
pages.forEach((p, i) => p.fichiers.forEach((f) => { if (!f.endsWith('.js')) usages.set(f, [...(usages.get(f) ?? []), i]) }))
const groupes = new Map()
for (const [f, u] of [...usages].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const g = groupes.get(u.join()) ?? { u: new Set(u), f: [], t: 0 }
  g.f.push(f); g.t += fs.statSync(path.join(de, f)).size
  groupes.set(u.join(), g)
}
const G = [...groupes.values()], DEMANDE = 250_000, MAX = 5e6
for (;;) {
  let mieux = 0, qui
  for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) {
    const a = G[i], b = G[j]
    if (a.t + b.t > MAX) continue
    let gain = 0
    for (const p of a.u) gain += b.u.has(p) ? DEMANDE : -b.t
    for (const p of b.u) if (!a.u.has(p)) gain -= a.t
    if (gain > mieux) { mieux = gain; qui = [i, j] }
  }
  if (!qui) break
  const [i, j] = qui, [b] = G.splice(j, 1)
  G[i] = { u: new Set([...G[i].u, ...b.u]), f: [...G[i].f, ...b.f], t: G[i].t + b.t }
}
for (const g of G) for (const t of tranches(g.f.sort(), MAX)) ecrire('decor', t)
const paquetsDe = (fichiers) => [...new Set(fichiers.map((f) => { if (!table.fichiers[f]) throw new Error(`${f} n'est pas rangé`); return table.fichiers[f][0] }))].sort((a, b) => a - b)
for (const p of pages) table.pages[p.page] = [...new Set([P1, ...(p === pages[0] ? [] : [P2]), ...paquetsDe(p.fichiers)])]
// Un programme lu à la demande (le ponton du courrier) : ses fichiers à lui.
const suite = (f, vus = new Set()) => { if (!vus.has(f)) { vus.add(f); for (const m of source.get(f).matchAll(/(?:"plume\/|plumeImport\(")([^"]+\.js)"/g)) suite('assets/' + m[1], vus) } return vus }
for (const s of source.values()) for (const m of s.matchAll(/plumeImport\("([^"]+)"\)/g))
  table.suites[m[1]] ??= paquetsDe([...suite('assets/' + m[1])].flatMap((f) => [f, ...[...source.get(f).matchAll(/plumeAdresse\("([^"]+)"\)/g)].map((x) => x[1])]))

// 3. Les voix, dans l'ordre où leurs textes sont écrits dans les programmes : celles d'une scène sont voisines.
const net = (s) => s.replace(/\\xA0/g, '\u00a0').replace(/\\u([0-9a-fA-F]{4})/g, (_, x) => String.fromCharCode(parseInt(x, 16))).replace(/\\(["'`])/g, '$1')
const lecteurs = new Map(js.map((f) => [f, pages.flatMap((p, i) => (p.fichiers.includes(f) ? [i] : []))]))
const textes = js.map((f) => ({ f, s: net(lire(f).toString()), u: lecteurs.get(f) })).sort((a, b) => (a.u[0] ?? 99) - (b.u[0] ?? 99) || (a.f < b.f ? -1 : 1))
const dossiers = ['voix', ...fs.readdirSync(path.join(de, 'voix'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => 'voix/' + e.name)]
for (const d of dossiers) {
  ecrire('textes-voix', [`${d}/index.json`, `${d}/bouches.json`].filter((f) => fs.existsSync(path.join(de, f))))
  const index = JSON.parse(lire(`${d}/index.json`)), place = new Map()
  for (const e of Object.values(index)) {
    let r = [1e6, 0]
    if (e.texte?.length > 3) for (let i = 0; i < textes.length; i++) { const k = textes[i].s.indexOf(e.texte); if (k >= 0) { r = [i, k]; break } }
    place.set(`${d}/${e.fichier}`, r)
  }
  const sons = fs.readdirSync(path.join(de, d)).filter((f) => f.endsWith('.mp3')).map((f) => `${d}/${f}`)
  const perdues = [...place.keys()].filter((f) => !fs.existsSync(path.join(de, f)))
  if (perdues.length) console.warn(`${d} : ${perdues.length} voix annoncées sans fichier`)
  sons.sort((a, b) => { const x = place.get(a) ?? [2e6, 0], y = place.get(b) ?? [2e6, 0]; return x[0] - y[0] || x[1] - y[1] || (a < b ? -1 : 1) })
  for (const t of tranches(sons, 2.5e6)) {
    const n = ecrire('voix', t)
    if (d !== 'voix') continue
    // Lues d'avance par une page si le texte n'est écrit que pour elle (ou presque).
    for (const i of new Set(t.flatMap((f) => { const u = textes[place.get(f)?.[0]]?.u ?? []; return u.length <= 3 ? u : [] }))) (table.voix[pages[i].page] ??= []).push(n)
  }
}

// 4. Le reste : sons du décor, mascottes, personnages du jeu, vestiaire (fiches ensemble, objets par tranches).
for (const t of tranches(liste('sons'), 2.5e6)) ecrire('sons', t)
for (const t of tranches(liste('mascottes'), 1.5e6)) ecrire('mascottes', t)
for (const t of tranches(liste('trois'), 2.5e6)) ecrire('trois', t)
ecrire('textes-vestiaire', liste('vestiaire').filter((f) => f.endsWith('.json')))
for (const t of tranches(liste('vestiaire').filter((f) => !f.endsWith('.json')), 3e6)) ecrire('vestiaire', t)

// 5. Les pages : leurs styles écrits dedans, leur programme (nommé par la table) lancé par src/paquets.ts. Elles ne changent
// donc presque jamais d'une version à l'autre : seuls la table et quelques paquets sont à renvoyer.
const tete = transformSync(fs.readFileSync(path.join(ici, 'src/paquets.ts'), 'utf8'), { loader: 'ts', format: 'iife', minify: true, target: 'es2022' }).code.replace(/<\/script/g, '<\\/script')
for (const nom of fs.readdirSync(de).filter((f) => f.endsWith('.html'))) {
  let h = lire(nom).toString()
  const ile = nom === 'index.html', programmes = []
  if (!ile) {
    h = h.replace(/<script>\(function\(\)\{var c=[\s\S]*?<\/script>\s*/, '')
      .replace(/\s*<link rel="(?:modulepreload|preload)"[^>]*>/g, '')
      .replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, f) => `<style>${lire(f).toString()}</style>`)
      .replace(/<script type="module"[^>]* src="\.\/assets\/([^"]+)"[^>]*><\/script>/g, (_, f) => { programmes.push(f); return '' })
    if (!programmes.length || /["'(]\.\/assets\//.test(h)) throw new Error(`${nom} : page que l'outil ne sait pas ranger`)
  } else h = h.replace(/\s*<link rel="(?:icon|manifest)"[^>]*>/g, '')
  const avant = h
  h = h.replace(/<meta charset="[^"]*"\s*\/?>/i, (x) => `${x}\n<script>${tete}plumePartir(${JSON.stringify(nom)})</script>`)
  if (h === avant) throw new Error(`${nom} : pas d'annonce de l'alphabet (charset) où se brancher`)
  if (programmes.length) table.programmes[nom] = programmes
  fs.writeFileSync(path.join(vers, ile ? 'ile.html' : nom), h)
  if (nom === 'jouer.html') fs.writeFileSync(path.join(vers, 'index.html'), h)
}
fs.writeFileSync(path.join(vers, 'paquets/table.json'), JSON.stringify(table))

// Rien ne manque : chaque fichier du lien est dans un paquet, octet pour octet (les programmes, eux, sont réécrits).
const relus = table.paquets.map(([n]) => { const b = fs.readFileSync(path.join(vers, n)); return n.includes('/textes-') ? gunzipSync(b) : b })
for (const f of fs.readdirSync(de, { recursive: true }).map((f) => f.split(path.sep).join('/'))) {
  if (!f.includes('/') || !/\.(?!md$|js$|css$)\w+$/.test(f) || !fs.statSync(path.join(de, f)).isFile()) continue
  const la = table.fichiers[f]
  if (!la) throw new Error(`${f} n'est dans aucun paquet : ranger son dossier (étapes 2 à 4)`)
  if (!lire(f).equals(relus[la[0]].subarray(la[1], la[1] + la[2]))) throw new Error(`${f} est abîmé dans son paquet`)
}

// 6. Ce qu'il y a à envoyer. --en-ligne : les fichiers en ligne, avec leur empreinte.
const taille = (f) => fs.statSync(path.join(vers, f)).size
const TABLE = 'paquets/table.json'
const tous = [...fs.readdirSync(path.join(vers, 'paquets')).sort().map((f) => 'paquets/' + f).filter((f) => f !== TABLE), ...fs.readdirSync(vers).filter((f) => f.endsWith('.html')).sort(), TABLE]
const enLigne = val('--en-ligne') ? fs.readFileSync(val('--en-ligne'), 'utf8') : ''
const la = new Map([...enLigne.matchAll(/\{[^{}]*\}/g)].flatMap(([o]) => { const p = /"path":\s*"([^"]+)"/.exec(o), s = /"sha256":\s*"([0-9a-f]{64})"/.exec(o); return p ? [[p[1], s?.[1] ?? '']] : [] }))
if (enLigne && !la.size) throw new Error('--en-ligne : aucun fichier reconnu dans cette liste')
const empreintes = new Map(tous.map((f) => [f, createHash('sha256').update(fs.readFileSync(path.join(vers, f))).digest('hex')]))
const pareil = (f) => la.get(f) === empreintes.get(f)
// Les paquets d'abord, la table en dernier : pendant l'envoi, la version en ligne garde les paquets qu'elle demande (on ne retire qu'à la fin).
const envois = [[]]
let poids = 0
for (const f of tous.filter((f) => !pareil(f))) {
  const t = taille(f)
  if (envois.at(-1).length >= 250 || poids + t > 58e6) { envois.push([]); poids = 0 }
  envois.at(-1).push(f); poids += t
}
const retirer = [...la.keys()].filter((f) => !tous.includes(f))
fs.writeFileSync(path.join(vers, '../envois-claude.json'), JSON.stringify({ dossier: vers, envois: envois.map((l) => l.map((f) => ({ as: f, path: path.join(vers, f) }))), retirer }, null, 1))
fs.writeFileSync(path.join(vers, '../liste-claude.json'), JSON.stringify([...empreintes].map(([path, sha256]) => ({ path, sha256 })), null, 0))
const Mo = (n) => (n / 1e6).toFixed(1).replace('.', ',')
console.log(`${vers} : ${tous.length} fichiers (${table.paquets.length} paquets), ${Mo(tous.reduce((s, f) => s + taille(f), 0))} Mo ; à envoyer : ${envois.flat().length} en ${envois.length} fois ; à retirer : ${retirer.length}`)
const pese = (l) => l.reduce((s, i) => s + table.paquets[i][1], 0)
for (const p of pages) console.log(`  ${p.page.padEnd(28)} ${String(table.pages[p.page].length).padStart(2)} paquets, ${Mo(pese(table.pages[p.page])).padStart(5)} Mo (${Mo(p.fichiers.filter((f) => !f.endsWith('.js')).reduce((s, f) => s + fs.statSync(path.join(de, f)).size, 0))} utiles) ; voix ${table.voix[p.page]?.length ?? 0}`)
