// Jouer un robot avec une mascotte, comme si l'enfant l'avait choisie au vestiaire du jeu : HEROS=pistache [TENUE=beanie:rouge,boots:jaune]
// devant n'importe quel robot. Sans HEROS, rien ne change.
// LONGUEUR=P3 (ou P5) devant n'importe quel robot : les textes à lire moyens (ou longs), comme si le parent l'avait réglé.
//   await choisir(page ou contexte)   écrit la sauvegarde du jeu (compagnon, tenue) avant que la page s'ouvre
//   adresse('pont', fichier)          la page construite, servie ; avec HEROS, celle du lien ★, à côté des modèles des mascottes
const path = require('node:path')
const COMPAGNONS = { plume: 'owl', pistache: 'dragon', boulon: 'robot', gribouille: 'dino', roussette: 'fox', rubis: 'robin', caramel: 'rabbit', paillette: 'unicorn' }
const heros = process.env.HEROS, longueur = process.env.LONGUEUR
if (heros && !COMPAGNONS[heros]) throw new Error(`HEROS=${heros} : ${Object.keys(COMPAGNONS).join(', ')}`)

async function choisir(p) {
  await p.route('**/favicon.svg', (r) => r.fulfill({ status: 204 }))   // l'icône du jeu, hors du dossier
  if (longueur) await p.addInitScript((textes) => { try { const s = JSON.parse(localStorage.getItem('plume.save') ?? '{}'); localStorage.setItem('plume.save', JSON.stringify({ ...s, settings: { ...s.settings, textes } })) } catch { /* file:// ou page vide */ } }, longueur)
  if (!heros) return
  p.on('console', (m) => { if (m.type() === 'error' && /SecurityError/.test(m.text())) throw new Error('image refusée (noire) : ' + m.text().split('\n')[0]) })
  p.on('response', (r) => { if (r.status() >= 400) console.log('MANQUE', r.url()) })
  const tenue = (process.env.TENUE ?? '').split(',').filter(Boolean), c = COMPAGNONS[heros]
  await p.addInitScript((s) => { try { const deja = JSON.parse(localStorage.getItem('plume.save') ?? '{}'); if (!deja.companion) localStorage.setItem('plume.save', JSON.stringify({ ...deja, ...s })) } catch { /* file:// ou page vide */ } },
    { companion: c, companions: ['owl', c], owned: tenue, equipped: tenue })
}
/** La clé d'une partie ou d'un registre gardé : une par mascotte (src/reprise.ts, src/annexes.ts). */
const cle = (base) => base + (heros && heros !== 'plume' ? '.' + heros : '')
let serveur = null
function adresse(page, fichier) {
  if (process.env.SERVEUR) return process.env.SERVEUR + page + '.html'      // un serveur déjà là (vite, pendant qu'on construit un tableau)
  // Servie comme sur le lien : depuis un fichier (file://), la page ne peut pas lire le vestiaire (la casquette).
  serveur ??= require('./serveur.cjs').servir(heros ? path.resolve(__dirname, '../apercus/prologue') : path.dirname(path.resolve(fichier)))
  return serveur.base + (heros ? page + '.html' : path.basename(fichier))
}
module.exports = { choisir, adresse, cle, heros, COMPAGNONS }
