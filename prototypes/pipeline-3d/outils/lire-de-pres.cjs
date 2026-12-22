// Pour les robots (lot CR1, 22/12) : au moment de choisir un mot écrit dans le décor, tous les mots se lisent-ils ?
// La page ouvre `src/choix-de-pres.ts` ; on attend que la caméra soit arrivée, puis chaque mot doit être entier dans l'image et
// faire au moins 28 points de haut (src/lisible.ts). Tombe sinon.
// Dans un robot : `bilan.push(await lisible(p, 'pont', 5))` ('pont' : le nom de la page dans window ; 5 : combien de mots).
const SEUIL = 28
module.exports.lisible = async function lisible(p, page, combien, quoi = 'mots') {
  await p.waitForFunction((x) => window[x].pres()?.pret, page, { timeout: 60000 })
  let avant = '', e = null
  for (let k = 0; k < 80; k++) {
    e = await p.evaluate((x) => window[x].pres(), page)
    const s = JSON.stringify(e)
    if (s === avant) break
    avant = s
    await p.waitForTimeout(250)
  }
  if (!e) throw new Error(`${quoi} : la lecture de près s'est refermée`)
  if (combien && e.mots.length !== combien) throw new Error(`${quoi} : ${e.mots.length} mots de près, attendu ${combien}`)
  const petits = e.mots.filter((m) => m.px < SEUIL)
  if (petits.length) throw new Error(`${quoi} : trop petits pour être lus (moins de ${SEUIL} points) : ${petits.map((m) => `${m.id} ${m.px}`).join(', ')}`)
  const coupes = e.mots.filter((m) => !m.entier)
  if (coupes.length) throw new Error(`${quoi} : coupés par le bord de l'image ou par un bouton : ${coupes.map((m) => m.id).join(', ')}`)
  return `${quoi} de près : ${e.mots.map((m) => `${m.id} ${Math.round(m.px)}`).join(', ')} points${e.k > 1.01 ? ` (écriteaux × ${e.k.toFixed(2)})` : ''}`
}
