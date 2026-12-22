// Jeu annexe 2, le petit théâtre (place du village, lot JA3). La troupe (Hector, Lucien, Margot) a une scène et un rideau,
// mais pas d'histoire : l'enfant choisit quatre cartes en les lisant (qui, où, quel problème, quelle fin), écrit les quatre
// mots qui manquent (des mots des dictées), relit son texte ; puis la troupe joue exactement ce qui est écrit.
// Aucune histoire n'est fausse. La trace (Cahier) : les pièces jouées, à revoir ; la préférée, pour le soir de la fête ;
// la pièce commencée, si l'enfant est parti (il la reprend où il en était).
// Comme le mot doux : textes à part, règles ici, gestes prêtés par la page (Hote).
import { annexes } from './annexes'
import { gagnerTimbre } from './album'
import { montrerBoutons } from './boutons'
import { choisirCarte } from './cartes'
import { ecrireMot } from './ecrire'
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'
import { proposer } from './proposer'
import * as T from './theatre.textes'
import type { Cahier, Carte, Piece } from './theatre.textes'

export const JEU = 'theatre'
export const cahier = (): Cahier => annexes.trace(JEU, T.estCahier) ?? T.CAHIER_VIDE
const noter = (c: Cahier) => annexes.noter(JEU, c)

export interface Hote {
  dire: Dire
  taire(): void
  /** Plume rejoint Hector devant la porte du théâtre, l'image les montre. */
  approcher(): Promise<void>
  /** On entre dans la salle : le rideau est fermé. */
  entrer(): Promise<void>
  lireEnsemble(texte: string): void
  /** La troupe joue la pièce, du lever de rideau au salut. */
  jouer(p: Piece): Promise<void>
}

/** Une phrase à trous, en nœuds : ce qui est écrit par l'enfant est en vert. */
function ligne(p: Piece, fois: number, ecrits: number, phrase: number): (string | Node)[] {
  return T.morceaux(p, fois, ecrits, phrase).map((m) => {
    if (m.etat === 'texte') return m.texte
    if (m.etat === 'fait') return element('span', 'mot-ecrit', m.texte)
    const t = element('span', m.etat === 'ici' ? 'trou' : 'trou plus-tard', '\u00A0')
    t.setAttribute('aria-label', 'mot à écrire')
    return t
  })
}

/** L'enfant relit son texte ; vrai : on joue. */
function relire(h: Hote, p: Piece, fois: number): Promise<boolean> {
  return new Promise((rendre) => {
    const finir = (r: boolean) => { pan.fermer(); rendre(r) }
    const pan = ouvrirPanneau({ titre: T.titre(p), classe: 'relire', dire: h.dire, arreter: () => finir(false) })
    const texte = element('div', 'texte-piece'), boutons = element('div', 'annexe-boutons')
    T.phrases(p).forEach((_, i) => { const l = element('p'); l.append(...ligne(p, fois, 9, i)); texte.append(l) })
    boutons.append(bouton('Lire avec Plume', () => h.lireEnsemble(T.phrases(p).map(T.nue).join(' '))), bouton('🎭 On la joue !', () => finir(true), 'vert'))
    pan.corps.append(texte, boutons)
    void pan.dire([T.RELIRE.qui, T.RELIRE.texte])
  })
}

/** Les quatre cartes ; null si l'enfant s'en va. */
async function inventer(h: Hote): Promise<Piece | null> {
  const prendre = async <I extends string>(q: { qui: string; texte: string }, titre: string, cartes: Carte<I>[]): Promise<I | null> => {
    h.taire()
    void h.dire(q.qui, q.texte)
    const c = await choisirCarte({ titre, cartes, prendre: '🎭 Je prends celle-là', classe: 'theatre', classeCarte: 'carte-theatre', lireEnsemble: h.lireEnsemble })
    h.taire()
    return c?.id ?? null
  }
  const hero = await prendre(T.QUESTIONS.hero, 'Qui est le héros ?', T.HEROS)
  const ou = hero && (await prendre(T.QUESTIONS.ou, 'Où est-on ?', T.LIEUX))
  const probleme = ou && (await prendre(T.QUESTIONS.probleme, 'Quel est le problème ?', T.PROBLEMES))
  const fin = probleme && (await prendre(T.QUESTIONS.fin, 'Comment ça finit ?', T.FINS))
  return hero && ou && probleme && fin ? { hero, ou, probleme, fin } : null
}

/** Les mots qui manquent, un par un ; faux si l'enfant s'en va (sa pièce est gardée en brouillon). */
async function ecrire(h: Hote, p: Piece, deja: number): Promise<boolean> {
  const fois = annexes.lire().reussis[JEU] ?? 0, L = T.trous(p, fois)
  for (let k = Math.min(deja, L.length); k < L.length; k++) {
    noter({ ...cahier(), brouillon: [{ piece: p, ecrits: k }] })
    if (!(await ecrireMot({ mot: L[k].mot, qui: 'hector', dire: h.dire, titre: ligne(p, fois, k, L[k].phrase), avant: k === deja ? T.A_ECRIRE.texte : undefined }))) return false
  }
  noter({ ...cahier(), brouillon: [{ piece: p, ecrits: L.length }] })
  return relire(h, p, fois)
}

/** Le cahier : choisir une pièce à revoir ; dire laquelle est la préférée. */
async function choisirPiece(h: Hote): Promise<Piece | null> {
  const c = cahier()
  void h.dire(T.CHOISIR_PIECE.qui, T.CHOISIR_PIECE.texte)
  const cartes = c.pieces.map((piece, i) => ({ id: String(i), texte: T.titre(piece), piece })).reverse()
  const r = await choisirCarte({
    titre: 'Le cahier du théâtre', cartes, prendre: '🎭 On la rejoue !', classe: 'cahier', classeCarte: 'page-cahier',
    plus: [{ texte: '💛 Ma préférée', faire: (x) => { noter({ ...cahier(), preferee: Number(x.id) }); h.taire(); void h.dire(T.PREFEREE.qui, T.PREFEREE.texte) } }],
    orner: (x, b) => { b.prepend(cahier().preferee === Number(x.id) ? '💛 ' : ''); b.append(element('small', '', T.sousTitre(x.piece))) },
  })
  h.taire()
  return r?.piece ?? null
}

/** Joue le jeu ; vrai si une pièce a été jouée. */
export async function jouerTheatre(h: Hote): Promise<boolean> {
  const dire = (r: { qui: string; texte: string }) => h.dire(r.qui, r.texte)
  const partir = async () => { await dire(T.PLUS_TARD); return false }
  const c = cahier(), brouillon = c.brouillon[0]
  const repliques = brouillon ? T.REPRENDRE : c.pieces.length ? T.REPROPOSER : T.PROPOSER
  if (!(await proposer({ jeu: JEU, qui: 'hector', repliques: repliques.map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher() }))) return partir()
  await h.entrer()
  let piece: Piece | null = null, revoir = false
  if (brouillon) piece = brouillon.piece
  else {
    revoir = c.pieces.length > 0 && (await montrerBoutons([{ id: 'theatre-ecrire', texte: '✏️ Une nouvelle histoire' }, { id: 'theatre-revoir', texte: '📖 Revoir une histoire' }])) === 'theatre-revoir'
    piece = revoir ? await choisirPiece(h) : await inventer(h)
  }
  if (!piece) return partir()
  if (!revoir && !(await ecrire(h, piece, brouillon?.ecrits ?? 0))) { h.taire(); return partir() }
  h.taire()
  await dire(T.EN_PLACE)
  await h.jouer(piece)
  noter({ ...T.ranger(cahier(), piece), ...(revoir ? {} : { brouillon: [] }) })
  // Revoir une pièce ne compte pas comme une nouvelle : le petit mot à écrire (« tout à coup », « alors ») n'a pas tourné.
  if (!revoir) await gagnerTimbre(JEU, h.dire)
  return true
}
