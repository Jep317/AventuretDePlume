// La liste des traversées relevées en jeu par la sonde (src/sonde.ts), robot par robot : node outils/sonde-bilan.cjs dossier [--md fichier]
// GROSSE (1,5 cm et plus, même une seule image) : à reprendre ; FRÔLEMENT (5 mm à 1,5 cm) : toléré, listé.
// Sort avec le code 1 s'il reste une grosse traversée.
const fs = require('node:fs')
const args = process.argv.slice(2)
const dossier = args.find((a) => !a.startsWith('--')) ?? '/tmp/sonde'
const md = args.includes('--md') ? args[args.indexOf('--md') + 1] : null
const GROSSE = 0.015
const fusion = new Map()
const pages = new Map()
for (const f of fs.readdirSync(dossier).filter((x) => x.endsWith('.json')).sort()) {
  const r = JSON.parse(fs.readFileSync(`${dossier}/${f}`, 'utf8'))
  const cp = `${r.robot} · ${r.page}`
  const pg = pages.get(cp) ?? { images: 0, points: 0 }
  pg.images += r.images; pg.points += r.points
  pages.set(cp, pg)
  for (const t of r.traversees) {
    const k = `${cp}|${t.qui}|${t.dans}`
    const a = fusion.get(k)
    if (!a) fusion.set(k, { cp, ...t })
    else { a.images += t.images; if (t.max > a.max) Object.assign(a, { ...t, images: a.images, cp }) }
  }
}
const cm = (x) => (x * 100).toFixed(1).replace('.', ',') + ' cm'
const l = [...fusion.values()].sort((a, b) => b.max - a.max)
const grosses = l.filter((t) => t.max >= GROSSE), frolements = l.filter((t) => t.max < GROSSE)
const ligne = (t) => `| ${t.cp} | ${t.qui} (${t.os}) | ${t.dans} (${t.genre}) | ${cm(t.max)} | ${t.images} | ${t.moment || ''} | ${t.ou.join(' ; ')} |`
const tete = '| robot · page | qui (os) | dans | profondeur | images | moment | où (x ; y ; z) |\n|---|---|---|---|---|---|---|'
const out = [
  `# Traversées relevées en jeu (sonde, ${new Date().toISOString().slice(0, 16)})`, '',
  `Pages jouées : ${[...pages].map(([k, v]) => `${k} (${v.images} images)`).join(' ; ')}.`, '',
  `## ${grosses.length} grosses traversées (1,5 cm et plus) : à reprendre`, '', tete, ...grosses.map(ligne), '',
  `## ${frolements.length} frôlements (5 mm à 1,5 cm) : tolérés`, '', tete, ...frolements.map(ligne), '',
]
const texte = out.join('\n')
if (md) fs.writeFileSync(md, texte)
console.log(texte)
process.exit(grosses.length ? 1 : 0)
