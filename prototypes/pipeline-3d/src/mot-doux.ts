// Jeu annexe 27, le mot doux (rue de Mirabou, lot JA0 : la preuve du socle). Mila a écrit des mots doux et n'ose pas les
// donner : l'enfant en lit trois, en choisit un, lit les noms des boîtes et le glisse dans celle de quelqu'un. Aucun
// choix n'est faux ; un mot qui va très bien à la personne a une réplique à lui. Elle est de bonne humeur toute la
// journée, et un petit cœur reste collé sur sa boîte (la trace : { a, mot, jour }).
// Le jeu ne connaît pas la page : elle lui prête ses gestes (Hote). C'est le modèle des autres jeux : textes à part,
// règles ici, gestes prêtés par la page.
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { proposer } from './proposer'
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'
import { A_QUI, CHEZ_MILA, LIRE, MERCI, MOTS, PLUS_TARD, PROPOSER, REACTIONS, REPROPOSER } from './mot-doux.textes'

export const JEU = 'mot-doux'
export type MotDoux = { a: string; mot: string; jour: number }
export const estMotDoux = (t: Trace): t is MotDoux => {
  const x = t as Partial<MotDoux> | null
  return !!x && typeof x === 'object' && typeof x.a === 'string' && x.a in REACTIONS && typeof x.mot === 'string' && typeof x.jour === 'number'
}
/** Le dernier mot donné, s'il y en a un. */
export const dernierMot = (): MotDoux | null => annexes.trace(JEU, estMotDoux)

export interface Hote {
  dire: Dire
  taire(): void
  /** Plume rejoint Mila, l'image les montre toutes les deux. */
  approcher(): Promise<void>
  jour: number
  /** Lire en voix lente avec Plume un mot choisi (aide demandée). */
  lireEnsemble(texte: string): void
  /** L'enfant touche une boîte, la lit de près, y glisse le mot : la case ; null s'il veut arrêter ; 'changer' s'il
   *  veut relire les mots. */
  choisirBoite(mot: string): Promise<string | null>
  /** Plume va à la boîte, le mot y tombe ; la personne se réjouit. */
  remettre(a: string): Promise<void>
  /** Retour au plan large de la rue. */
  revenir(): Promise<void>
}

/** Trois mots parmi quatre ; la fois d'après, on tourne. */
export const troisMots = (fois: number) => [0, 1, 2].map((i) => MOTS[(fois + i) % MOTS.length])

function choisirMot(h: Hote, mots: typeof MOTS): Promise<(typeof MOTS)[number] | null> {
  let choisi: (typeof MOTS)[number] | null = null
  return new Promise((rendre) => {
    const finir = (m: typeof choisi) => { p.fermer(); rendre(m) }
    const p = ouvrirPanneau({ titre: 'Lis les mots doux, et choisis-en un.', classe: 'mots', arreter: () => finir(null) })
    const tas = element('div', 'mots-doux'), boutons = element('div', 'annexe-boutons')
    const lire = bouton('Lire avec Plume', () => { if (choisi) h.lireEnsemble(choisi.texte) })
    const prendre = bouton('💌 Je prends celui-là', () => finir(choisi), 'vert')
    lire.disabled = prendre.disabled = true
    for (const m of mots) {
      const b = bouton(m.texte, () => {
        choisi = m
        tas.querySelectorAll('button').forEach((x) => x.classList.toggle('choisi', x === b))
        lire.disabled = prendre.disabled = false
      }, 'mot-doux')
      b.dataset.mot = m.id
      tas.append(b)
    }
    boutons.append(lire, prendre)
    p.corps.append(tas, boutons)
  })
}

/** Le mot tenu, écrit en haut à droite pendant qu'on cherche la boîte : on peut le relire, en changer, ou arrêter. */
export function tenirMot(texte: string, changer: () => void, arreter: () => void): { lacher(): void; libre(oui: boolean): void } {
  const e = element('div', 'mot-tenu')
  const boutons = [bouton('◀ Changer', changer), bouton('Arrêter', arreter)]
  e.append(element('p', '', texte), ...boutons)
  document.body.append(e)
  // Pendant qu'on lit une boîte de près, le bouton « Revenir » de la lecture suffit.
  return { lacher: () => e.remove(), libre: (oui) => boutons.forEach((b) => { b.hidden = !oui }) }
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
