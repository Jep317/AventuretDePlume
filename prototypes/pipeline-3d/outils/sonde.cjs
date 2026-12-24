// Branche la sonde des traversées en jeu (src/sonde.ts) sur la page d'un robot, si SONDE=dossier est dans
// l'environnement : la page relit la peau des personnages contre tout ce qui est solide à chaque image, et envoie son
// relevé ici (un fichier par page chargée). `node outils/sonde-bilan.cjs dossier` en fait la liste.
// SONDE_PART=0.3 : la sonde ne prend que 30 % du temps (moins d'images relues) ; pour les longs robots, la nuit et la montagne.
// Dans un robot : `await require('./sonde.cjs')(p, 'tournee')`, juste après newPage, avant goto.
const fs = require('node:fs')
module.exports = async function sonde(page, robot) {
  // ENVOLEES=1 : à la fermeture, dit combien de trajets de chaque manière (src/envolee.ts).
  if (process.env.ENVOLEES) setInterval(() => page.evaluate(() => JSON.stringify({ ...window.envolees, genes: window.genes })).then((x) => { if (x !== page.__env) { page.__env = x; console.log('trajets', robot, x) } }, () => {}), 2000).unref()
  const dossier = process.env.SONDE
  const ecarts = !!process.env.ECARTS          // l'écart entre personnages seul (src/ecart.ts), sans les traversées
  if (!dossier) return
  if (!ecarts) page.setDefaultTimeout(240000)   // avec la sonde, plusieurs robots à la fois : un simple clic peut prendre plus de 30 s
  fs.mkdirSync(dossier, { recursive: true })
  await page.addInitScript(([x, part]) => { window.__SONDE = x; window.__SONDE_PART = part }, [ecarts ? 'ecarts' : true, Number(process.env.SONDE_PART) || 1])
  await page.exposeFunction('__sondeEcrire', (json) => {
    const r = JSON.parse(json)
    fs.writeFileSync(`${dossier}/${robot}--${r.page.replace(/\.html$/, '')}--${r.id}.json`, JSON.stringify({ robot, ...r }, null, 1))
  })
  // Le film d'une grosse traversée vue (src/sonde-film.ts) : ici, seulement l'image du contact, `photo` du relevé.
  fs.mkdirSync(`${dossier}/images`, { recursive: true })
  await page.exposeFunction('__sondeVoir', (cle, image) => {
    const m = /^(.+)\/([vd])\d+c@/.exec(cle)
    if (m) fs.writeFileSync(`${dossier}/images/${robot}--${m[1]}${m[2] === 'd' ? '-pres' : ''}.webp`, Buffer.from(image.slice(image.indexOf(',') + 1), 'base64'))
  })
}
