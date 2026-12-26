// La liste des traversées relevées en jeu par la sonde (src/sonde.ts), robot par robot : node outils/sonde-bilan.cjs dossier [--md fichier]
// GROSSE (1,5 cm et plus, même une seule image) : à reprendre ; FRÔLEMENT (5 mm à 1,5 cm) : toléré, listé.
// Puis les PERSONNAGES entre eux (src/ecart.ts) : ceux qui se traversent, ceux qui s'arrêtent trop près l'un de l'autre.
// Sort avec le code 1 s'il reste une grosse traversée, ou deux personnages qui se traversent à l'écran.
const fs = require('node:fs')
const args = process.argv.slice(2)
const dossier = args.find((a) => !a.startsWith('--')) ?? '/tmp/sonde'
const md = args.includes('--md') ? args[args.indexOf('--md') + 1] : null
const GROSSE = 0.015
const fusion = new Map()
const pages = new Map()
const paires = new Map()
for (const f of fs.readdirSync(dossier).filter((x) => x.endsWith('.json')).sort()) {
  const r = JSON.parse(fs.readFileSync(`${dossier}/${f}`, 'utf8'))
  const cp = `${r.robot} · ${r.page}`
  const pg = pages.get(cp) ?? { images: 0, points: 0 }
  pg.images += r.images; pg.points += r.points
  pages.set(cp, pg)
  for (const t of r.proximites ?? []) {
    const k = `${r.page}|${t.a}|${t.b}|${t.moment}`, a = paires.get(k)
    if (!a) paires.set(k, { page: r.page, ...t })
    else {
      a.images += t.images; a.aLEcran += t.aLEcran
      if (t.vide !== null && (a.vide === null || t.vide < a.vide)) Object.assign(a, { vide: t.vide, centres: t.centres, ou: t.ou })
      if (t.dedans > a.dedans) Object.assign(a, { dedans: t.dedans, os: t.os, centres: t.centres, ou: t.ou })
    }
  }
  for (const t of r.traversees) {
    const k = `${cp}|${t.qui}|${t.dans}`
    const a = fusion.get(k)
    if (!a) fusion.set(k, { cp, ...t })
    else {
      a.images += t.images; a.aLEcran = (a.aLEcran ?? 0) + (t.aLEcran ?? 0); a.maxEcran = Math.max(a.maxEcran ?? 0, t.maxEcran ?? 0)
      if (t.max > a.max) Object.assign(a, { ...t, images: a.images, aLEcran: a.aLEcran, maxEcran: a.maxEcran, cp })
    }
  }
}
const cm = (x) => (x * 100).toFixed(1).replace('.', ',') + ' cm'
const l = [...fusion.values()].sort((a, b) => b.max - a.max)
// Vue : la grosse traversée a été dans le champ de la caméra (l'enfant l'a vue) ; hors champ : elle existe, mais pas à l'image
// pendant ce que le robot a joué (un lieu voisin, un coin hors cadre) : à reprendre aussi, après celles qui se voient.
const vue = (t) => (t.maxEcran ?? t.max) >= GROSSE
const grosses = l.filter((t) => t.max >= GROSSE).sort((a, b) => vue(b) - vue(a) || b.max - a.max), frolements = l.filter((t) => t.max < GROSSE)
const ligne = (t) => `| ${t.cp} | ${t.qui} (${t.os}) | ${t.dans} (${t.genre}) | ${cm(t.max)} | ${t.images} | ${t.aLEcran == null ? '?' : vue(t) ? `oui, ${cm(t.maxEcran)}` : 'hors champ'} | ${t.moment || ''} | ${t.ou.join(' ; ')} |`
const tete = '| robot · page | qui (os) | dans | profondeur | images | à l’écran | moment | où (x ; y ; z) |\n|---|---|---|---|---|---|---|---|'
const out = [
  `# Traversées relevées en jeu (sonde, ${new Date().toISOString().slice(0, 16)})`, '',
  `Pages jouées : ${[...pages].map(([k, v]) => `${k} (${v.images} images)`).join(' ; ')}.`, '',
  `## ${grosses.length} grosses traversées (1,5 cm et plus) : à reprendre (${grosses.filter(vue).length} vues à l'écran)`, '', tete, ...grosses.map(ligne), '',
  `## ${frolements.length} frôlements (5 mm à 1,5 cm) : tolérés`, '', tete, ...frolements.map(ligne), '',
]
const p = [...paires.values()].sort((a, b) => (b.aLEcran > 0) - (a.aLEcran > 0) || b.dedans - a.dedans || (a.vide ?? 1) - (b.vide ?? 1))
const traversent = p.filter((t) => t.dedans > 0), pres = p.filter((t) => !t.dedans)
const paire = (t) => `| ${t.page} | ${t.a} et ${t.b} | ${t.dedans ? `${cm(t.dedans)} (${t.os})` : ''} | ${t.vide === null ? 'en mouvement' : cm(t.vide)} | ${cm(t.centres)} | ${t.images} | ${t.aLEcran || 'hors champ'} | ${t.moment} | ${t.ou.join(' ; ')} |`
const teteP = '| page | qui | entré de (os) | vide entre les corps, arrêtés | centre à centre | relevés | à l’écran | moment | où (x ; y ; z) |\n|---|---|---|---|---|---|---|---|---|'
out.push(`## ${traversent.length} fois deux personnages qui se traversent (${traversent.filter((t) => t.aLEcran).length} à l'écran)`, '', teteP, ...traversent.map(paire), '',
  `## ${pres.length} fois deux personnages arrêtés trop près (moins de 12 cm entre les corps)`, '', teteP, ...pres.map(paire), '')
const texte = out.join('\n')
if (md) fs.writeFileSync(md, texte)
console.log(texte)
process.exit(grosses.length || traversent.some((t) => t.aLEcran) ? 1 : 0)
