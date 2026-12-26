// Le bateau de papier déjà lancé au ruisseau (jeu annexe 23), pour les robots des pages où on le recroise.
//   await lancer(page, 'cheval')   avant d'ouvrir la page ; await revu(page, 'pont' | 'port' | 'mer') : Plume l'a vu là
const CLE = require('./heros.cjs').cle('plume.aventure.annexes.essai')
async function lancer(p, nom = 'cheval') {
  await p.addInitScript(([k, nom]) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ version: 1, reussis: { 'bateau-papier': 1 }, timbres: ['bateau-papier'], traces: { 'bateau-papier': { nom, jour: 1, vus: [] } }, gemmes: 30, vus: ['album'] })) } catch { /* page vide */ } }, [CLE, nom])
}
const revu = (p, ou) => p.waitForFunction(([k, ou]) => JSON.parse(localStorage.getItem(k) ?? '{}').traces?.['bateau-papier']?.vus.includes(ou), [CLE, ou], { timeout: 120000 })
module.exports = { lancer, revu }
