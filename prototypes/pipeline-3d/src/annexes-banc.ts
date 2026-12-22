// Le banc des outils communs des jeux annexes (annexes.html, lot JA0), sans 3D : chaque outil s'essaie seul, avec le vrai
// registre. C'est aussi là que le robot les joue (outils/jouer-annexes.cjs), et là qu'un nouvel outil se règle avant
// d'entrer dans une page 3D.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { octets } from './rendu'
import { ouvrirAlbum, gagnerTimbre } from './album'
import { annexes, JEUX } from './annexes'
import { ecrireMot, motsPossibles } from './ecrire'
import { FIGURES } from './etoiles.figures'
import { relier } from './etoiles'
import { composerPhrase } from './etiquettes-phrase'
import { bouton, type Dire } from './panneau'
import { acheter, composerSomme, gemmes, rendreMonnaie } from './payer'
import { proposer } from './proposer'
import { Voix } from './voix'

const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const voix = new Voix({ reglages: { plume: { pitch: 1.1, rate: 1 }, mila: { pitch: 1.45, rate: 1.1 }, rosalie: { pitch: 0.85, rate: 0.95 } }, muet: location.hash.includes('muet'), permis: () => true })
let avant = performance.now()
setInterval(() => { const t = performance.now(); voix.image((t - avant) / 1000); avant = t }, 50)
const dites: string[] = []
const dire: Dire = Object.assign(async (qui: string, texte: string) => {
  dites.push(`${qui} : ${texte}`)
  $('#bulle').hidden = false
  $('#bulle').textContent = texte
  await voix.dire(qui, texte)
  $('#bulle').hidden = true
}, { couper: () => voix.couper() })
const mots = motsPossibles()
let rang = 0, figure = 0
const ESSAIS: Record<string, [string, () => Promise<unknown>]> = {
  ecrire: ['✏️ Écrire un mot', () => ecrireMot({ mot: mots[rang++ % mots.length], qui: 'plume', dire })],
  'tout-a-coup': ['✏️ « tout à coup »', () => ecrireMot({ mot: 'tout à coup', qui: 'plume', dire })],
  phrase: ['🏷️ Composer une phrase', () => composerPhrase({ titre: 'Remets la phrase dans l’ordre.', etiquettes: ['dort', 'le bateau.', 'Le chat', 'sur', 'dans'], bonnes: [['Le chat', 'dort', 'sur', 'le bateau.'], ['Le chat', 'dort', 'dans', 'le bateau.']].slice(0, 2), dire })],
  libre: ['🏷️ Phrase libre', () => composerPhrase({ titre: 'Invente le menu du jour.', etiquettes: ['Soupe', 'de nuages', 'Tarte', 'de cailloux', 'au miel'], places: 3, dire })],
  acheter: ['💎 Acheter une brioche', () => acheter({ quoi: 'la brioche', prix: 7, dire })],
  encaisser: ['💎 Encaisser un client', () => composerSomme({ titre: 'Compte ce qu’Hector doit payer.', cible: 13, comptoir: ['Deux tartes et un pain : ', gemmes(13)], dire })],
  rendre: ['💎 Rendre la monnaie', () => rendreMonnaie({ prix: 6, donne: 10, dire })],
  etoiles: ['✨ Relier des étoiles', () => relier(FIGURES[figure++ % FIGURES.length], { dire })],
  proposer: ['💬 Un habitant propose', () => proposer({ jeu: 'mot-doux', qui: 'mila', repliques: ['J’ai besoin d’aide !', 'Tu viens ?'], dire, taire: () => voix.couper() })],
  timbre: ['📮 Gagner un timbre', () => { const j = JEUX.find((x) => !annexes.timbres().includes(x.id)); return j ? gagnerTimbre(j.id, dire) : Promise.resolve(false) }],
  album: ['📖 L’album', () => ouvrirAlbum()],
  vider: ['↺ Tout remettre à zéro', async () => annexes.vider()],
}
let occupe = false
const resultats: Record<string, unknown> = {}
const maj = () => { $('#bourse').replaceChildren('Bourse d’essai : ', gemmes(annexes.gemmes()), ` · timbres : ${annexes.timbres().length} sur ${JEUX.length}`) }
for (const [id, [texte, faire]] of Object.entries(ESSAIS)) {
  const b = bouton(texte, () => {
    if (occupe) return
    occupe = true
    void faire().then((r) => { resultats[id] = r; $('#resultat').textContent = r === undefined ? '' : `Résultat : ${JSON.stringify(r)}` }).finally(() => { occupe = false; maj() })
  })
  b.dataset.essai = id
  $('#essais').append(b)
}
maj()

declare global { interface Window { banc: unknown } }
window.banc = { etat: () => ({ occupe, resultats: { ...resultats }, dites: [...dites], annexes: annexes.lire(), mots: [...mots], rang }) }
