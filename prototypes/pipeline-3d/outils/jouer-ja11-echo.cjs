// L'écho farceur, joué par outils/jouer-ja10.cjs : à la première phrase il touche le mot de l'écho, puis l'autre, puis le vrai.
module.exports = async ({ p, etat, photo, jusqua, toucher, fini }) => {
  const { phrases } = await etat()
  await p.waitForTimeout(500); await photo('accueil')
  const combien = (e) => e.journal.filter((j) => j.startsWith('touché')).length
  let n = 0
  for (const [k, f] of phrases.entries()) {
    for (const mot of k ? [f.vrai] : [f.echo, f.autre, f.vrai]) {
      const e = await jusqua(`la phrase ${k + 1}`, (x) => x.plaques.includes(f.vrai) && x.ouverts.length > 0 && combien(x) === n)
      if (e.bulle?.includes(f.echo)) throw new Error('la bulle montre le mot de l’écho')
      await toucher(`plaque.${e.plaques.indexOf(mot)}`); n++
      await jusqua('touché', (x) => combien(x) === n && x.journal.includes(`touché : ${mot}`))
      if (!k) await photo(mot)
      if (!k && mot === f.autre) { await jusqua('mise de côté', (x) => x.ouverts.length === 2); await p.waitForTimeout(300); await photo('de-cote') }
    }
  }
  await jusqua('son nom', (e) => e.journal.some((j) => /^echo : .*… /.test(j))); await photo('son-nom')
  await fini()
}
