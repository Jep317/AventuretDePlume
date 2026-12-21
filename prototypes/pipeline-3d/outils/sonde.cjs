// Branche la sonde des traversées en jeu (src/sonde.ts) sur la page d'un robot, si SONDE=dossier est dans
// l'environnement : la page relit la peau des personnages contre tout ce qui est solide à chaque image, et envoie son
// relevé ici (un fichier par page chargée). `node outils/sonde-bilan.cjs dossier` en fait la liste.
// Dans un robot : `await require('./sonde.cjs')(p, 'tournee')`, juste après newPage, avant goto.
const fs = require('node:fs')
module.exports = async function sonde(page, robot) {
  const dossier = process.env.SONDE
  if (!dossier) return
  fs.mkdirSync(dossier, { recursive: true })
  await page.addInitScript(() => { window.__SONDE = true })
  await page.exposeFunction('__sondeEcrire', (json) => {
    const r = JSON.parse(json)
    fs.writeFileSync(`${dossier}/${robot}--${r.page.replace(/\.html$/, '')}--${r.id}.json`, JSON.stringify({ robot, ...r }, null, 1))
  })
}
