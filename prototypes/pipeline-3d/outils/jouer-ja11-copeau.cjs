// « Que dit Copeau ? », joué par outils/jouer-ja10.cjs : il se trompe à la première scène (elle se rejoue), puis choisit juste.
module.exports = async ({ p, etat, photo, jusqua, vu, bouton, fini }) => {
  const { scenes } = await etat()
  await p.waitForTimeout(500); await photo('accueil')
  const carte = async (id) => {
    await jusqua('les cartes', () => vu('.annexe [data-mot="juste"]'))
    const pb = await p.$$eval('.annexe button', (l) => l.filter((x) => { const r = x.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || r.height < 40 }).map((x) => x.textContent))
    if (pb.length) throw new Error('hors de l’écran ou trop petit : ' + pb.join(' ; '))
    await photo('cartes-' + id)
    await p.locator(`.annexe [data-mot="${id}"]`).tap(); await bouton('C’est ça')
  }
  for (const [k, s] of scenes.entries()) {
    const n = () => etat().then((e) => e.journal.filter((j) => j === `scène : ${s.id}`).length)
    await jusqua('la scène ' + s.id, async () => (await n()) === 1); await p.waitForTimeout(500); await photo(s.id)
    if (!k) { await carte('a'); await jusqua('la scène rejouée', async () => (await n()) === 2); await jusqua('où regarder', (e) => e.journal.some((j) => j === `plume : ${s.regarde.texte}`)); await jusqua('de côté', () => p.evaluate(() => !!document.querySelector('[data-mot="a"][disabled]'))) }
    await carte('juste')
    await jusqua('la suite', (e) => e.journal.some((j) => j === `${s.apres.qui} : ${s.apres.texte}`)); await photo('apres')
  }
  await jusqua('il parle', (e) => e.journal.some((j) => /^copeau : Merci/.test(j))); await photo('il-parle')
  await fini()
}
