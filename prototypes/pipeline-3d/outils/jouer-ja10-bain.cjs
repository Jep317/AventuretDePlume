// Le bain de Perle, joué par outils/jouer-ja10.cjs.
module.exports = async ({ etat, photo, jusqua, toucher, annoncer, fini }) => {
  const { reponses: m } = await etat()
  await photo('accueil')
  await annoncer(m.haute.heure, true)
  await jusqua('la planche', (e) => e.journal.some((j) => /Je fais la planche/.test(j))); await photo('planche')
  await annoncer(m.basse.heure, false)
  let e = await jusqua('les coquillages', (x) => x.ouverts.length === 5); await photo('coquillages')
  if (!(e.niveau < -1.3)) throw new Error('la mer n’est pas basse')
  while (e.ouverts.length) { const n = e.ouverts.length; await toucher(e.ouverts[0]); e = await jusqua('un de moins', (x) => (n > 1 ? x.ouverts.length === n - 1 : x.journal.filter((j) => j.startsWith('ramassé')).length === 5)) }
  await photo('ramasse')
  await fini()
}
