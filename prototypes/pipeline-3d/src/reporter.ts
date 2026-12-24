// Jeu annexe 5, la gazette de Margot (la place, lot JA9). L'enfant regarde une image du village et choisit le titre à
// imprimer : le vrai, celui de Margot, qui exagère, ou un faux tout proche. Les trois s'impriment, et le village y croit :
// le lendemain, on félicite Plume, ou tout le monde arrive une casserole sur la tête, et l'on imprime un rectificatif.
// Rien n'est perdu : la bêtise est la plus drôle des suites, et le vrai titre finit toujours au panneau.
// Trace (`gazette`) : les numéros imprimés, avec leur premier titre ; on peut les relire. (src/gazette.ts : lire un journal
// de l'histoire et répondre en images ; ici, c'est l'enfant qui le fait.)
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { montrerBoutons } from './boutons'
import { choisirCarte } from './cartes'
import { insecable } from './etiquette'
import type { Replique } from './gouter.textes'
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'
import { NON, proposer } from './proposer'
import { DELAIS, relancer } from './relance'
import * as T from './reporter.textes'
import { CHOIX, NUMEROS, TITRES, type Choix, type Numero } from './reporter.textes'

export const JEU = 'gazette'
// ─── La trace ────────────────────────────────────────────────────────────────────────────────────────────────────
export type Journal = { id: Numero; premier: Choix }
export const estJournaux = (t: Trace): t is Journal[] => Array.isArray(t) && t.every((x) => !!x && typeof x === 'object' && !Array.isArray(x) && (NUMEROS as readonly Trace[]).includes(x.id) && (CHOIX as readonly Trace[]).includes(x.premier))
export const journaux = (): Journal[] => annexes.trace(JEU, estJournaux) ?? []
/** Le numéro à faire : le premier qui manque ; quand tous sont faits, le plus ancien se refait. */
export const prochain = (faits: readonly Journal[]): Numero => NUMEROS.find((n) => !faits.some((j) => j.id === n)) ?? faits[0].id
/** Un numéro de plus ; refait, il passe à la fin. */
export const ajouter = (faits: readonly Journal[], j: Journal): Journal[] => [...faits.filter((x) => x.id !== j.id), j]
/** Les titres mêlés : le vrai n'est jamais deux fois de suite à la même place. */
export const ordre = (id: Numero, fois: number): Choix[] => { const k = NUMEROS.indexOf(id) + 1 + fois; return [0, 1, 2].map((i) => CHOIX[(i + k) % 3]) }

// ─── Ce que la page prête ────────────────────────────────────────────────────────────────────────────────────────
export interface HoteReporter {
  dire: Dire
  taire(): void
  lireEnsemble(texte: string): void
  /** Plume rejoint Margot sur la place. */
  approcher(): Promise<void>
  images: Record<Numero, string>
  /** Le noir, puis le lendemain : Lucie, Rosalie et Hector sont venus (`casseroles` : une sur chaque tête). */
  lendemain(casseroles: boolean): Promise<void>
  /** Ils ôtent leurs casseroles. */
  rassurer(): void
  /** Le journal, au panneau de la place ; on le voit de près. */
  afficher(): Promise<void>
}

/** La une d'un journal : l'image et son titre (et le rectificatif) ; `boutons` : ce qu'on peut faire ensuite. */
function montrerUne(j: Journal, numero: number, image: string, suite: string, pages?: { n: number; aller: (k: number) => void }): Promise<void> {
  return new Promise((ok) => {
    const p = ouvrirPanneau({ titre: 'La gazette de Margot', classe: 'gazette une' })
    const vue = element('div', 'image-a-lire'), droite = element('div', 'a-cote'), b = element('div', 'annexe-boutons')
    vue.style.backgroundImage = `url("${image}")`
    vue.setAttribute('role', 'img')
    vue.setAttribute('aria-label', T.NOM[j.id])
    droite.append(element('p', 'une-numero', `Numéro ${numero}`), element('p', 'une-titre', insecable(TITRES[j.id][j.premier])))
    if (pages && j.premier !== 'vrai') droite.append(element('p', 'une-rectificatif', insecable(`Rectificatif : ${TITRES[j.id].vrai}.`)))
    if (pages && pages.n > 1) for (const [t, nom, k] of [['◀', 'Journal d’avant', -1], ['▶', 'Journal d’après', 1]] as const) {
      const x = bouton(t, () => { p.fermer(); pages.aller(numero - 1 + k); ok() })
      x.setAttribute('aria-label', nom)
      x.disabled = numero - 1 + k < 0 || numero - 1 + k >= pages.n
      b.append(x)
    }
    b.append(bouton(suite, () => { p.fermer(); ok() }, 'vert'))
    droite.append(b)
    p.corps.append(vue, droite)
  })
}
async function relireLesJournaux(h: HoteReporter): Promise<void> {
  const l = journaux()
  for (let k: number | null = l.length - 1; k !== null;) {
    const ici: number = k
    k = null
    await montrerUne(l[ici], ici + 1, h.images[l[ici].id], 'Fermer', { n: l.length, aller: (x) => (k = x) })
  }
}

/** Joue le jeu ; vrai si un numéro est sorti. */
export async function jouerReporter(h: HoteReporter): Promise<boolean> {
  const dit = async (...l: Replique[]) => { for (const r of l) await h.dire(r.qui, r.texte) }
  const faits = journaux()
  if (faits.length) {
    await h.approcher()
    const q = montrerBoutons([{ id: 'nouveau', texte: T.ENCORE }, { id: 'relire', texte: T.RELIRE_JOURNAUX }, { id: 'annexe-non', texte: NON }])
    void dit(...T.REPROPOSER)
    relancer(q, [{ apres: DELAIS[0], dire: () => dit(...T.REPROPOSER) }])
    const x = await q
    h.taire()
    if (x === 'relire') { await relireLesJournaux(h); return false }
    if (x !== 'nouveau') { await dit(T.PLUS_TARD); return false }
  } else if (!(await proposer({ jeu: JEU, qui: 'margot', repliques: T.PROPOSER.map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher() }))) { await dit(T.PLUS_TARD); return false }

  const id = prochain(faits), image = { url: h.images[id], nom: T.NOM[id] }
  /** Choisir un titre devant l'image ; null si l'enfant a arrêté. */
  const choisir = async (titre: string, ecartees: Choix[], note: Replique | null): Promise<Choix | null> => {
    const c = choisirCarte({ titre, image, ecartees, note: note?.texte, prendre: 'Imprimer !', classe: 'titres', classeCarte: 'titre-journal', lireEnsemble: h.lireEnsemble, cartes: ordre(id, faits.length).map((x) => ({ id: x, texte: insecable(TITRES[id][x]) })) })
    relancer(c, [{ apres: DELAIS[0], dire: () => dit(T.RELANCE) }])
    const x = await c
    h.taire()
    return x?.id ?? null
  }
  void dit(T.CONSIGNE)
  const premier = await choisir('Quel titre veux-tu imprimer ?', [], null)
  if (!premier) { await dit(T.PLUS_TARD); return false }
  const j: Journal = { id, premier }, suite = ajouter(faits, j)
  void dit(T.IMPRIMER)
  await montrerUne(j, suite.length, image.url, 'Le lendemain ▶')
  h.taire()
  await h.lendemain(premier === 'margot')
  if (premier === 'vrai') await dit(...T.VRAI)
  else {
    await dit(...(premier === 'margot' ? [T.AFFOLES[id], T.CASSEROLE, T.OUPS] : [T.PERPLEXES[id], T.VERIFIER]))
    void dit(T.RECTIFICATIF)
    // Le vrai titre, cette fois ; un titre qui ne va pas est mis de côté. Partir ici ne perd rien : Margot l'imprime.
    const mis: Choix[] = [premier]
    for (let x = await choisir('Quel est le vrai titre ?', mis, null); x && x !== 'vrai'; x = await choisir('Quel est le vrai titre ?', mis, T.RELIRE)) { mis.push(x); void dit(T.RELIRE) }
    h.rassurer()
  }
  annexes.noter(JEU, suite)
  if (premier !== 'vrai') await dit(T.SOULAGES)
  await h.afficher()
  await dit(T.FIERE)
  await gagnerTimbre(JEU, h.dire)
  return true
}
