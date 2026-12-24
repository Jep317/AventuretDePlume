// Un petit jeu annexe se propose en chemin (la sieste du chat, la table de Milo, Lino) : le robot répond « Une autre fois »,
// sauf pour ceux qu'il est venu jouer. À appeler avant goto : await require('./autres-jeux.cjs').refuser(p, ['ardoise'])
// Sans liste, tous sont refusés. Le nom d'un jeu : la ligne « jeu annexe : … » du journal de la page.
module.exports = {
  refuser: (p, sauf = []) => p.addInitScript((sauf) => setInterval(() => {
    const e = document.querySelector('[data-choix="annexe-non"]')
    if (!e?.getClientRects().length) return
    const journal = (window.tournee ?? window.pont)?.etat().journal ?? []
    const jeu = [...journal].reverse().find((l) => l.startsWith('jeu annexe : '))?.slice(13)
    if (!sauf.includes(jeu)) e.click()
  }, 400), sauf),
}
