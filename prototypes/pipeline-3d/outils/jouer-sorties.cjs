// Pendant qu'un habitant propose son jeu, la flèche qui sort du lieu reste là (Jérémie, 26/12, chez Rosalie et au théâtre) ; la
// toucher vaut « Une autre fois », et l'on y est. Dans la page de la tournée construite (dist-tournee/tournee.html).
// Usage : [CHROMIUM=…] node outils/jouer-sorties.cjs rosalie|rosalie-encore|theatre|mila|milo|jardin [--captures dossier] [--pixel7]
const { jouerAnnexe } = require('./robot-annexe.cjs')
/** Le jeu ; la flèche attendue ; où l'on est après ; le bouton qui dit que la question est posée. */
const CAS = {
  rosalie: ['boulangerie', 'village.place', 'village.place'],
  'rosalie-encore': ['boulangerie', 'village.place', 'village.place'],
  theatre: ['theatre', 'au-large', 'village.place'],
  mila: ['mot-doux', 'village.place', 'village.place'],
  milo: ['objets-trouves', 'village.place', 'village.place'],
  jardin: ['jardin', null, null],
}
jouerAnnexe({ nom: 'sorties', parties: Object.keys(CAS), siens: Object.values(CAS).map(([jeu]) => jeu), patience: 60000 }, async ({ p, partie, adresse, capture, etat, verif, pret, toucher }) => {
  const [jeu, fleche, la] = CAS[partie], encore = partie === 'rosalie-encore'
  if (encore) await p.addInitScript((k) => localStorage.setItem(k, JSON.stringify({ version: 1, vus: ['propose.boulangerie'], reussis: { boulangerie: 1 }, timbres: ['boulangerie'], traces: {} })), require('./heros.cjs').cle('plume.aventure.annexes.essai'))
  await p.goto(adresse(jeu, encore ? '' : '&annexes=neuf'))
  // Elle a déjà servi : elle demande d'elle-même, ou on la touche.
  if (encore && !(await p.waitForSelector('[data-choix="servir"]', { timeout: 30000 }).catch(() => null))) await toucher('annexe:boulangerie')
  await p.waitForSelector(encore ? '[data-choix="servir"]' : '[data-choix="annexe-non"]')
  await p.waitForTimeout(2500)
  const ronds = await p.evaluate(() => window.chemins().ronds)
  await capture('proposition')
  verif(ronds.length === 1 && (!fleche || ronds[0].vers === fleche), `les flèches : ${ronds.map((r) => r.vers).join(', ') || 'aucune'}`)
  const joues = (await etat()).joues.join()
  await p.mouse.click(ronds[0].x, ronds[0].y)
  if (la) await p.waitForFunction((x) => window.tournee.etat().lieu === x && window.tournee.etat().pret, la)
  const e = await pret()
  verif(!e.boutons.length, `des boutons restent : ${e.boutons.join(', ')}`)
  verif(e.joues.join() === joues, 'l’histoire a avancé')
  await p.waitForTimeout(800)
  await capture('sortie')
})
