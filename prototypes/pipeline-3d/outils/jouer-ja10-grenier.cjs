// Le vide-grenier d'Augustin, joué par outils/jouer-ja10.cjs : il se trompe une fois en rendant la monnaie.
module.exports = async ({ p, etat, photo, jusqua, vu, bouton, toucher, fini }) => {
  const e = await etat()
  await p.waitForTimeout(400); await photo('accueil')
  for (const [i, v] of e.ventes.entries()) {
    await jusqua('écrire', () => vu('.annexe.ecrire'))
    await p.keyboard.type(v.mot, { delay: 15 }); await photo('ecrire'); await bouton('Valider'); await bouton('Continuer')
    if (!i) { await jusqua('le client', (x) => x.bulle && x.journal.some((j) => j === `${v.client} : ${v.demande.texte}`)); await photo('client') }
    await jusqua('la monnaie', () => vu('.annexe.payer'))
    if (!i) { await p.locator('.reserve .sac-10').tap(); await bouton('Valider'); await photo('trop'); await p.locator('.comptoir .sac').tap() }
    for (let r = v.donne - v.prix; r > 0;) { const s = [10, 5, 2, 1].find((x) => x <= r); await p.locator(`.reserve .sac-${s}`).tap(); r -= s }
    await photo('monnaie'); await bouton('Valider'); await bouton('Continuer')
    await jusqua('vendu', (x) => x.journal.some((j) => j.startsWith(`vendu : ${v.mot}`)))
  }
  await jusqua('choisir', (x) => x.ouverts.length === 3); await photo('choisir')
  await toucher(e.reste[1])
  await jusqua('gardé', (x) => x.journal.includes(`gardé : ${e.reste[1]}`))
  await fini()
}
