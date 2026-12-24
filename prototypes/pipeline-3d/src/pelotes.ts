// Jeu annexe 25, la commande de Gisèle (la halte, le lendemain de la tempête ; lot JA2). Une caisse de laine attend sur le
// quai avec sa commande : trois nombres écrits en lettres, un par couleur. L'enfant les lit et prend le bon nombre de
// pelotes de la bonne couleur, par paniers de dix et une par une (src/payer.ts, avec d'autres paquets et des variétés). Puis il choisit la couleur d'une
// écharpe et pour qui : Gisèle la tricote quand Plume arrive à l'alpage, et l'habitant la porte ensuite partout
// (src/echarpe.ts). Les textes : pelotes.textes.ts ; les gestes : la page (Hote).
import { annexes } from './annexes'
import { gagnerTimbre } from './album'
import { echarpe, TRACE_ECHARPE, type Echarpe } from './echarpe'
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'
import { composerSomme, type Unites } from './payer'
import { AU_FEMININ, BOUTONS, CHOISIR, COMMANDES, COULEURS, indice, NOTES, NOTES_COULEUR, PARTIE, PLUS_TARD, POUR, PRETE, PROPOSER, REGLE, REPROPOSER, type Couleur } from './pelotes.textes'
import { proposer } from './proposer'

export const JEU = 'pelotes'
export interface Hote {
  dire: Dire
  taire(): void
  /** Plume va à la caisse, sur le quai. */
  approcher(): Promise<void>
  /** Les couleurs déjà prêtes dans le panier de la commande (le décor le montre). */
  remplir(couleurs: readonly Couleur[]): void
  revenir(): Promise<void>
}

const PELOTE = '<circle cx="24" cy="26" r="17" fill="currentColor"/><path d="M10 20c9-7 20-7 28 0M8 28c10-8 23-8 32 0M13 37c7-6 15-6 22 0M17 12c-6 9-6 19 0 28M31 12c6 9 6 19 0 28" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>'
const petite = (x: number, y: number) => `<g transform="translate(${x} ${y}) scale(.3)">${PELOTE}</g>`
const PANIER = `${[[6, 3], [17, 0], [28, 3], [2, 11], [12, 9], [22, 9], [32, 11]].map(([x, y]) => petite(x, y)).join('')}<path d="M3 22h42l-5 26H8z" fill="#B98552" stroke="#7A5533" stroke-width="2"/><path d="M5 31h38M7 40h34" stroke="#7A5533" stroke-width="1.5"/>`
const LAINE: Unites = {
  sortes: [10, 1],
  dessin: (v) => `<svg viewBox="0 0 48 52" aria-hidden="true">${v === 1 ? PELOTE : PANIER}</svg><b>${v === 1 ? '' : v}</b>`,
  nom: (v, id) => { const c = COULEURS.find((x) => x.id === id)!; return v === 1 ? `une pelote ${AU_FEMININ[c.id]}` : `panier de ${v} pelotes ${c.des}` },
  varietes: { liste: COULEURS, ...NOTES_COULEUR },
  total: (n) => `Total : ${n} pelotes`,
  notes: NOTES,
}

/** Une commande : les trois lignes, l'une après l'autre ; faux si l'enfant a arrêté. */
async function preparer(commande: (typeof COMMANDES)[number], h: Hote): Promise<boolean> {
  for (const [k, c] of commande.entries()) {
    // La couleur se LIT : rien sur le mot ne la montre.
    const mot = element('span', 'commande', `${c.lettres} pelotes ${COULEURS.find((x) => x.id === c.couleur)!.des}`)
    if (!k && !annexes.vu('pelotes.regle')) { void h.dire(REGLE.qui, REGLE.texte); annexes.voir('pelotes.regle') }
    if (!(await composerSomme({ titre: 'Lis la commande de Gisèle.', cible: c.n, comptoir: [mot], unites: LAINE, variete: c.couleur, indice: indice(c), classe: 'laine', dire: h.dire }))) return false
    h.remplir(commande.slice(0, k + 1).map((x) => x.couleur))
  }
  return true
}

/** Le bon de l'écharpe : une couleur, une personne ; aucun choix n'est faux. Null si l'enfant a arrêté (la laine est prête quand même). */
function commanderEcharpe(h: Hote): Promise<Omit<Echarpe, 'tricotee'> | null> {
  let couleur: Couleur | null = null, pour: string | null = null
  return new Promise((rendre) => {
    const finir = (x: Omit<Echarpe, 'tricotee'> | null) => { p.fermer(); rendre(x) }
    const p = ouvrirPanneau({ titre: 'Choisis l’écharpe à tricoter.', classe: 'bon-echarpe', dire: h.dire, sortie: 'Pas d’écharpe', arreter: () => finir(null) })
    const phrase = element('p', 'bon-phrase'), couleurs = element('div', 'annexe-boutons'), gens = element('div', 'annexe-boutons')
    const valider = bouton('C’est choisi !', () => { if (couleur && pour) finir({ couleur, pour }) }, 'vert')
    const choix = <T extends string>(ou: HTMLElement, liste: { id: T; texte: string; teinte?: string }[], prendre: (id: T) => void) => {
      for (const x of liste) {
        const b = bouton(x.texte, () => { prendre(x.id); ou.querySelectorAll('button').forEach((y) => y.classList.toggle('choisi', y === b)); peindre() }, 'choix-laine')
        b.dataset.id = x.id
        if (x.teinte) { const r = element('span', 'pastille'); r.style.background = x.teinte; b.prepend(r) }
        ou.append(b)
      }
    }
    choix(couleurs, COULEURS.map((c) => ({ id: c.id, texte: AU_FEMININ[c.id], teinte: c.teinte })), (id) => { couleur = id })
    choix(gens, POUR.map((x) => ({ id: x.id, texte: x.nom })), (id) => { pour = id })
    const bas = element('div', 'annexe-boutons')
    bas.append(valider)
    p.corps.append(phrase, couleurs, gens, bas)
    function peindre(): void {
      phrase.textContent = `Une écharpe ${couleur ? AU_FEMININ[couleur] : '…'} pour ${pour ? POUR.find((x) => x.id === pour)!.nom : '…'}`
      valider.disabled = !couleur || !pour
    }
    peindre()
    void p.dire([CHOISIR.qui, CHOISIR.texte])
  })
}

/** Joue le jeu ; vrai si la commande est prête. */
export async function jouerPelotes(h: Hote): Promise<boolean> {
  const dire = (r: { qui: string; texte: string }) => h.dire(r.qui, r.texte)
  const fois = annexes.lire().reussis[JEU] ?? 0
  const deja = annexes.vu(`propose.${JEU}`)
  if (!(await proposer({ jeu: JEU, qui: 'plume', repliques: (deja ? REPROPOSER : PROPOSER).map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher(), oui: BOUTONS.oui, non: BOUTONS.non }))
    || !(await preparer(COMMANDES[fois % COMMANDES.length], h))) {
    h.remplir([])
    await dire(PLUS_TARD)
    await h.revenir()
    return false
  }
  await dire(PRETE)
  const choix = await commanderEcharpe(h)
  if (choix) annexes.noter(TRACE_ECHARPE, { ...choix, tricotee: false })
  annexes.noter('laine', 'en-route')
  await dire(PARTIE)
  await gagnerTimbre(JEU, h.dire)
  await h.revenir()
  return true
}

/** La laine est-elle en route vers l'alpage ? */
export const laineEnRoute = () => annexes.trace('laine', (t): t is string => t === 'en-route') !== null
/** Gisèle reçoit la laine : elle tricote, l'écharpe se voit désormais. */
export function livrer(): void {
  annexes.effacer('laine')
  const e = echarpe()
  if (e && !e.tricotee) annexes.noter(TRACE_ECHARPE, { ...e, tricotee: true })
}
