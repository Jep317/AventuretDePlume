// Écrit les scènes de la preuve C : la scène de base avec d'autres noms, rien de plus.
// Usage : node outils/variantes-c.cjs <dossier de sortie>   (une scène .json par combinaison)
const fs = require('fs')
const path = require('path')
const lire = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '../commun', f), 'utf8'))
const mat = lire('matrice-c.json')
const base = JSON.stringify(lire(mat.base))
const dir = process.argv[2]
fs.mkdirSync(dir, { recursive: true })
for (const acteur of mat.variantes['acteur-a']) for (const objet of mat.variantes['objet-pris']) for (const siege of mat.variantes.siege) for (const lieu of mat.variantes.destination) {
  const sc = JSON.parse(base.replaceAll('"lettre"', `"${objet}"`).replaceAll('"chaise"', `"${siege}"`))
  sc.nom = `${acteur} · ${objet} · ${siege} · ${lieu}`
  sc.acteurs = { a: acteur, b: acteur === 'plume' ? 'barnabe' : 'plume' }
  sc.places = { ...sc.places, b: lieu }
  fs.writeFileSync(path.join(dir, `${acteur}-${objet}-${siege}-${lieu}.json`), JSON.stringify(sc))
}
