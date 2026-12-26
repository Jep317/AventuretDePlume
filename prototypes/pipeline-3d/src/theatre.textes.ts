// Le petit théâtre (jeu annexe 2) : les cartes, le texte des pièces, tout ce qui se dit. PROPOSÉ, à relire en jeu par
// Jérémie. Sans écran ni style : outils/voix/repliques.ts le lit pour enregistrer les voix (d'où un nombre FINI de
// phrases : 3 héros × 2 lieux × 3 problèmes × 3 fins = 54 pièces, mais 18 phrases à raconter).
// Dans une phrase, [mot] est un mot des dictées que l'enfant peut écrire. Une carte ne montre jamais un de ces mots.
import { DEFAULT_DICTEES } from '../../../src/data/dictees'
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import type { Trace } from './annexes'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })

// ─── Les cartes ──────────────────────────────────────────────────────────────────────────────────────────────────
export type Hero = 'hector' | 'lucien' | 'margot'
export type Ou = 'mer' | 'foret'
export type Probleme = 'cheval' | 'soleil' | 'boite'
export type Fin = 'musique' | 'dodo' | 'voyage'
export type Piece = { hero: Hero; ou: Ou; probleme: Probleme; fin: Fin }
export interface Carte<T extends string = string> { id: T; texte: string }
export const HEROS: Carte<Hero>[] = [
  { id: 'hector', texte: 'Hector, très sérieux.' },
  { id: 'lucien', texte: 'Lucien, qui a sommeil.' },
  { id: 'margot', texte: 'Margot, qui parle fort.' },
]
export const LIEUX: Carte<Ou>[] = [
  { id: 'mer', texte: 'Au bord de la mer.' },
  { id: 'foret', texte: 'Dans la forêt.' },
]
export const PROBLEMES: Carte<Probleme>[] = [
  { id: 'cheval', texte: 'Un ami n’est plus là.' },
  { id: 'soleil', texte: 'Le soleil tape trop fort.' },
  { id: 'boite', texte: 'Il y a une drôle de boîte.' },
]
export const FINS: Carte<Fin>[] = [
  { id: 'musique', texte: 'Une fin en musique.' },
  { id: 'dodo', texte: 'Une fin pour dormir.' },
  { id: 'voyage', texte: 'Une fin en voyage.' },
]

// ─── Le texte de la pièce ────────────────────────────────────────────────────────────────────────────────────────
const NOMS: Record<Hero, string> = { hector: 'Hector', lucien: 'Lucien', margot: 'Margot' }
const PLACE: Record<Ou, string> = { mer: 'au bord de la mer', foret: 'dans la forêt' }
const DEBUTS: Record<Probleme, (il: string) => string> = {
  cheval: (il) => `${il} cherche son [cheval].`,
  soleil: (il) => `${il} a très [chaud].`,
  boite: (il) => `${il} trouve un [cadeau].`,
}
const SURPRISES: Record<Probleme, string> = {
  cheval: '[Tout à coup], le cheval arrive avec un [anorak] !',
  soleil: '[Tout à coup], il tombe beaucoup d’[eau] !',
  boite: '[Tout à coup], un gros [ballon] sort de la boîte !',
}
const FINALES: Record<Fin, string> = {
  musique: '[Alors], ils vont [chanter].',
  dodo: '[Alors], tout le monde va au [lit].',
  voyage: '[Alors], ils partent en [bateau].',
}
/** Les quatre phrases, avec leurs [mots]. */
export const phrases = (p: Piece): string[] => [
  `${NOMS[p.hero]} est ${PLACE[p.ou]}.`,
  DEBUTS[p.probleme](p.hero === 'margot' ? 'Elle' : 'Il'),
  SURPRISES[p.probleme],
  FINALES[p.fin],
]
/** La phrase telle qu'elle se lit et se dit. */
export const nue = (phrase: string) => phrase.replace(/[[\]]/g, '')
/** L'affiche, le cahier. */
const TITRES: Record<Probleme, string> = { cheval: 'et le cheval en anorak', soleil: 'sous la pluie', boite: 'et le gros ballon' }
export const titre = (p: Piece) => `${NOMS[p.hero]} ${TITRES[p.probleme]}`
const COURT = { mer: 'à la mer', foret: 'en forêt', musique: 'en musique', dodo: 'au dodo', voyage: 'en voyage' } as const
export const sousTitre = (p: Piece) => `${COURT[p.ou]}, ${COURT[p.fin]}`

/** Un mot à écrire : sa phrase (rang), son rang parmi les [mots] de la phrase, et le mot tel qu'il est dans les dictées. */
export interface Trou { phrase: number; rang: number; mot: string }
const MOTS = /\[([^\]]+)\]/g
/**
 * Quatre mots par pièce, pas plus (un jeu court) : le nom du problème, celui de la surprise, celui de la fin, et un petit
 * mot qui lie : « tout à coup », puis « alors » la fois d'après ; l'autre est déjà écrit.
 */
export function trous(p: Piece, fois: number): Trou[] {
  const laisse = fois % 2 ? 'tout à coup' : 'alors'
  return phrases(p).flatMap((t, phrase) => [...t.matchAll(MOTS)].map((m, rang) => ({ phrase, rang, mot: m[1].toLowerCase() }))).filter((t) => t.mot !== laisse)
}
/** Une phrase en morceaux : les mots déjà écrits (`fait`), celui qu'on écrit (`ici`), ceux qui viendront (`vide`). */
export function morceaux(p: Piece, fois: number, ecrits: number, phrase: number): { texte: string; etat: 'texte' | 'fait' | 'ici' | 'vide' }[] {
  const T = trous(p, fois)
  let rang = 0
  return phrases(p)[phrase].split(/(\[[^\]]+\])/).filter(Boolean).map((x) => {
    if (!x.startsWith('[')) return { texte: x, etat: 'texte' as const }
    const r = rang++, k = T.findIndex((t) => t.phrase === phrase && t.rang === r)
    return { texte: nue(x), etat: k < 0 ? ('texte' as const) : k < ecrits ? ('fait' as const) : k === ecrits ? ('ici' as const) : ('vide' as const) }
  })
}

// ─── La trace ────────────────────────────────────────────────────────────────────────────────────────────────────
/** Le cahier du théâtre : les pièces jouées (la dernière en dernier), le rang de la préférée (pour le soir de la fête ;
 *  -1 : aucune), et la pièce commencée si l'enfant est parti avant la fin (une au plus). Pas de `null` : une trace n'en a pas. */
export type Cahier = { pieces: Piece[]; preferee: number; brouillon: { piece: Piece; ecrits: number }[] }
export const CAHIER_VIDE: Cahier = { pieces: [], preferee: -1, brouillon: [] }
/** Le cahier garde les neuf dernières (et toujours la préférée) : elles tiennent à l'écran d'un téléphone. */
export const PAGES_DU_CAHIER = 9
const parmi = (cartes: Carte[], x: unknown) => cartes.some((c) => c.id === x)
const estPiece = (x: unknown): x is Piece => {
  const p = x as Partial<Piece> | null
  return !!p && typeof p === 'object' && parmi(HEROS, p.hero) && parmi(LIEUX, p.ou) && parmi(PROBLEMES, p.probleme) && parmi(FINS, p.fin)
}
export const estCahier = (t: Trace): t is Cahier => {
  const c = t as Partial<Cahier> | null
  if (!c || typeof c !== 'object' || !Array.isArray(c.pieces) || !c.pieces.every(estPiece)) return false
  if (c.preferee !== -1 && !(Number.isInteger(c.preferee) && c.pieces[c.preferee!])) return false
  return Array.isArray(c.brouillon) && c.brouillon.every((b) => !!b && estPiece(b.piece) && Number.isInteger(b.ecrits) && b.ecrits >= 0)
}
export const memePiece = (a: Piece, b: Piece) => a.hero === b.hero && a.ou === b.ou && a.probleme === b.probleme && a.fin === b.fin
/** Range une pièce jouée à la fin du cahier (une seule fois chacune). */
export function ranger(c: Cahier, p: Piece): Cahier {
  const aimee = c.pieces[c.preferee]
  let pieces = [...c.pieces.filter((x) => !memePiece(x, p)), { ...p }]
  while (pieces.length > PAGES_DU_CAHIER) { const k = pieces.findIndex((x) => !aimee || !memePiece(x, aimee)); pieces = pieces.filter((_, i) => i !== k) }
  return { ...c, pieces, preferee: aimee ? pieces.findIndex((x) => memePiece(x, aimee)) : -1 }
}

// ─── Ce qui se dit : la proposition, l'écriture (Hector, chef de troupe) ─────────────────────────────────────────
export const PROPOSER = [
  d('hector', 'Petite chouette ! Nous avons une scène et un rideau rouge. Mais nous n’avons pas d’histoire !', 'inquietude', 2, 'solennel'),
  d('hector', 'Tu veux bien nous en écrire une ?', 'curiosite', 1, 'digne'),
]
export const REPROPOSER = [d('hector', 'Le rideau est prêt, petite chouette. On joue encore ?', 'joie')]
export const REPRENDRE = [d('hector', 'Ton histoire n’est pas finie, petite chouette. On continue ?', 'curiosite')]
export const PLUS_TARD = d('hector', 'Très bien. Le rideau t’attendra.', 'calme', 1, 'digne')
export const QUESTIONS = {
  hero: d('hector', 'D’abord, il faut un héros. Lis les cartes, et choisis.', 'determination'),
  ou: d('hector', 'Et où est-on ?', 'curiosite'),
  probleme: d('hector', 'Il faut un problème. Sans problème, pas d’histoire !', 'determination', 1, 'solennel'),
  fin: d('hector', 'Et comment ça finit ?', 'curiosite'),
}
export const A_ECRIRE = d('hector', 'Il manque des mots dans le texte. C’est toi l’auteur !', 'fierte')
export const RELIRE = d('hector', 'Voilà ton histoire. Relis-la, puis nous la jouerons.', 'fierte', 2)
export const EN_PLACE = d('hector', 'En place ! Le rideau va s’ouvrir.', 'enthousiasme', 1, 'il se retient')
export const CHOISIR_PIECE = d('hector', 'Voici le cahier de tes pièces. Laquelle jouons-nous ?', 'fierte')
export const PREFEREE = d('hector', 'Ta préférée ! Nous la garderons pour un grand soir.', 'fierte', 2)
/** La dictée des mots, par Hector (la même forme que src/ecrire.ts). */
const dit = (mot: string) => { const w = DEFAULT_DICTEES.flatMap((x) => x.words).find((x) => x.text === mot); return w?.say ?? mot }
export const MOTS_A_ECRIRE = ['cheval', 'chaud', 'cadeau', 'tout à coup', 'anorak', 'eau', 'ballon', 'alors', 'chanter', 'lit', 'bateau']
export const DICTEES = MOTS_A_ECRIRE.flatMap((m) => [d('hector', `Écris : ${dit(m)}.`, 'calme'), d('hector', `${dit(m)}.`, 'calme', 1, 'lentement')])

// ─── Le spectacle ────────────────────────────────────────────────────────────────────────────────────────────────
/** Plume raconte (l'enfant a déjà lu et écrit le texte : ce n'est plus un défi). */
const TOUTES: Piece[] = HEROS.flatMap((h) => LIEUX.flatMap((o) => PROBLEMES.flatMap((p) => FINS.map((f) => ({ hero: h.id, ou: o.id, probleme: p.id, fin: f.id })))))
export const NARRATION = [...new Set(TOUTES.flatMap((p) => phrases(p).map(nue)))].map((t) => d('plume', t, t.startsWith('Tout à coup') ? 'surprise' : 'calme', t.startsWith('Tout à coup') ? 3 : 2, 'conteuse'))
/** Ce que dit le héros quand le problème arrive : absurde, et dit très sérieusement. Dit une seule fois (Jérémie, 22/12). */
export const PLAINTES: Record<Hero, Record<Probleme, Replique>> = {
  hector: {
    cheval: d('hector', 'Mon cheval ! Il devait être là à trois heures !', 'inquietude', 2, 'tragédien'),
    soleil: d('hector', 'Quelle chaleur ! Mon nœud papillon va fondre.', 'inquietude', 2, 'tragédien'),
    boite: d('hector', 'Un cadeau ? Il est posé de travers.', 'surprise', 2, 'tragédien'),
  },
  lucien: {
    cheval: d('lucien', 'Hmm… Mon cheval… Il dort peut-être.', 'calme', 1, 'ensommeillé'),
    soleil: d('lucien', 'Hmm… Il fait chaud… C’est bien pour la sieste.', 'calme', 1, 'ensommeillé'),
    boite: d('lucien', 'Hmm… Un cadeau… J’espère que c’est un oreiller.', 'calme', 1, 'ensommeillé'),
  },
  margot: {
    cheval: d('margot', 'Plus de cheval ! C’est une catastrophe !', 'peur', 3, 'elle exagère'),
    soleil: d('margot', 'J’ai chaud ! Je vais cuire comme un œuf !', 'peur', 3, 'elle exagère'),
    boite: d('margot', 'Un cadeau ! C’est pour moi ! C’est pour moi !', 'enthousiasme', 3),
  },
}
/** Le tonnerre réveille Lucien, qui dormait. */
export const REVEIL = d('lucien', 'Hein ? Quoi ? C’est déjà le matin ?', 'surprise', 3, 'réveillé en sursaut')
export const ETONNES: Partial<Record<Hero, Replique>> = {
  hector: d('hector', 'Voilà qui est très étonnant.', 'surprise', 1, 'il reste digne'),
  margot: d('margot', 'Incroyable ! Vous avez vu ça ?', 'enthousiasme', 3),
}
export const FINALE: Record<Fin, Replique[]> = {
  musique: [d('hector', 'La, la, la !', 'joie', 1, 'il chante, solennel'), d('lucien', 'La… la… la…', 'joie', 1, 'il chante en bâillant'), d('margot', 'La, la, la, la, la !', 'joie', 3, 'elle chante trop fort')],
  dodo: [d('lucien', 'Moi, je n’ai plus du tout sommeil !', 'surprise', 2, 'bien réveillé')],
  voyage: [d('margot', 'En avant ! En avant !', 'enthousiasme', 3)],
}
export const TROP_SALUER = d('milo', 'Hector ! C’est fini ! Tu peux te relever !', 'malice', 2)
export const BRAVO = [d('mila', 'Bravo ! C’est Plume qui a tout écrit !', 'enthousiasme', 3), d('hector', 'Merci, l’auteur. C’était parfaitement droit.', 'fierte', 2)]
