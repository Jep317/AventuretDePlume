// Jeu annexe 27, le mot doux (rue de Mirabou, lot JA0 : la preuve du socle). Mila a écrit des mots doux et n'ose pas les
// donner : l'enfant en lit trois, en choisit un, et le donne à qui il veut, en main ou dans sa boîte. Aucun
// choix n'est faux ; un mot qui va très bien à la personne a une réplique à lui. Elle est de bonne humeur toute la
// journée, et un petit cœur reste collé sur sa boîte (la trace : { a, mot, jour }).
// Le jeu ne connaît pas la page : elle lui prête ses gestes (Hote). C'est le modèle des autres jeux : textes à part,
// règles ici, gestes prêtés par la page.
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { proposer } from './proposer'
import { choisirCarte } from './cartes'
import { bouton, element, type Dire } from './panneau'
import { A_QUI, CHEZ_MILA, LIRE, MERCI, MOTS, PLUS_TARD, PROPOSER, REACTIONS, REPROPOSER } from './mot-doux.textes'

export const JEU = 'mot-doux'
type MotDoux = { a: string; mot: string; jour: number }
const estMotDoux = (t: Trace): t is MotDoux => {
  const x = t as Partial<MotDoux> | null
  return !!x && typeof x === 'object' && typeof x.a === 'string' && x.a in REACTIONS && typeof x.mot === 'string' && typeof x.jour === 'number'
}
/** Le dernier mot donné, s'il y en a un. */
export const dernierMot = (): MotDoux | null => annexes.trace(JEU, estMotDoux)

interface Hote {
  dire: Dire
  taire(): void
  /** Plume rejoint Mila, l'image les montre toutes les deux. */
  approcher(): Promise<void>
  jour: number
  /** Lire en voix lente avec Plume un mot choisi (aide demandée). */
  lireEnsemble(texte: string): void
  /** L'enfant touche une boîte ou un habitant : à qui il donne le mot ; null s'il veut arrêter ; 'changer' s'il
   *  veut relire les mots. */
  choisirBoite(mot: string): Promise<string | null>
  /** Le mot tombe dans la boîte, ou passe de main en main ; la personne se réjouit. */
  remettre(a: string): Promise<void>
  /** Retour au plan large de la rue. */
  revenir(): Promise<void>
}

/** Trois mots parmi quatre ; la fois d'après, on tourne. */
const troisMots = (fois: number) => [0, 1, 2].map((i) => MOTS[(fois + i) % MOTS.length])

const choisirMot = (h: Hote, mots: typeof MOTS) => choisirCarte({
  titre: 'Lis les mots doux, et choisis-en un.', cartes: mots, prendre: '💌 Je prends celui-là', classe: 'mots', classeCarte: 'mot-doux', lireEnsemble: h.lireEnsemble,
})

/** Le mot tenu, écrit en haut à droite sous la consigne pendant qu'on choisit la boîte : on peut le relire, en changer, ou arrêter. */
export function tenirMot(texte: string, changer: () => void, arreter: () => void): { lacher(): void } {
  const e = element('div', 'mot-tenu')
  e.append(element('p', 'mot-consigne', A_QUI.texte), element('p', '', texte), bouton('◀ Changer', changer), bouton('Arrêter', arreter))
  document.body.append(e)
  return { lacher: () => e.remove() }
}

/** Joue le jeu ; vrai s'il a été réussi. */
export async function jouerMotDoux(h: Hote): Promise<boolean> {
  const dire = (r: { qui: string; texte: string }) => h.dire(r.qui, r.texte)
  const fois = annexes.lire().reussis[JEU] ?? 0
  if (!(await proposer({ jeu: JEU, qui: 'mila', repliques: (fois ? REPROPOSER : PROPOSER).map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher() }))) {
    await dire(PLUS_TARD)
    return false
  }
  const mots = troisMots(fois)
  for (;;) {
    void dire(LIRE)
    const mot = await choisirMot(h, mots)
    h.taire()
    if (!mot) { await dire(PLUS_TARD); return false }
    await dire(A_QUI)
    for (;;) {
      const a = await h.choisirBoite(mot.texte)
      if (a === null) { await dire(PLUS_TARD); return false }
      if (a === 'changer') break
      if (a === 'mila') { await dire(CHEZ_MILA); continue }
      const r = REACTIONS[a]
      if (!r) continue
      annexes.noter(JEU, { a, mot: mot.id, jour: h.jour })
      await h.remettre(a)
      await dire(mot.pour === a ? r.bien : r.gentil)
      await h.revenir()
      await dire(MERCI)
      await gagnerTimbre(JEU, h.dire)
      return true
    }
  }
}
