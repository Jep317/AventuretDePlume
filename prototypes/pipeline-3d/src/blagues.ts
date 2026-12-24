// Jeu annexe 11, Barnabé doit rire (la poste, lot JA7). Lino a perdu la fin de ses blagues : l'enfant lit trois fins et
// choisit la drôle. Chaque blague retrouvée est racontée à quelqu'un qui entre (chacun rit à sa façon), pendant que
// Barnabé tient de moins en moins bien ; la dernière est pour lui. Aides : pourquoi cette fin-là ne va pas ; ce qu'est un
// jeu de mots ; la fin essayée est mise de côté. On finit toujours, rien n'est désigné.
// Trace (`blagues`) : combien de tournées de blagues ont été finies.
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import * as T from './blagues.textes'
import { PUBLIC, SERIES, type Blague, type Replique } from './blagues.textes'
import { bouton, element, ouvrirPanneau, trembler, type Dire } from './panneau'
import { proposer } from './proposer'
import { DELAIS, relancer } from './relance'

export const JEU = 'blagues'
export type TraceBlagues = { series: number }
export const estBlagues = (t: Trace): t is TraceBlagues => { const x = t as Partial<TraceBlagues> | null; return !!x && typeof x === 'object' && !Array.isArray(x) && Number.isInteger(x.series) && x.series! >= 0 }
export const seriesFinies = (): number => annexes.trace(JEU, estBlagues)?.series ?? 0

export type Fin = 'drole' | 'serieuse' | 'rien'
/** L'ordre des trois fins à l'écran : il change d'une blague à l'autre, la drôle n'est pas toujours à la même place. */
export const ordreDesFins = (serie: number, i: number): Fin[] => { const l: Fin[] = ['serieuse', 'drole', 'rien'], k = (i * 2 + serie) % 3; return [...l.slice(k), ...l.slice(0, k)] }

export interface HoteBlagues {
  dire: Dire
  taire(): void
  lireEnsemble(texte: string): void
  /** Plume rejoint Lino. */
  approcher(): Promise<void>
  /** Quelqu'un entre pour écouter. */
  entrer(qui: string): Promise<void>
  /** Il rit, à sa façon (pendant qu'il parle). */
  rire(qui: string): void
  /** Il s'en va. */
  sortir(qui: string): Promise<void>
  /** L'image va vers Barnabé ; `force` : 0 à 2, il se retient de moins en moins bien ; 3, il éclate de rire. */
  barnabe(force: number): Promise<void>
}

/** Fait choisir la fin ; faux si l'enfant a arrêté. */
function trouverLaFin(h: HoteBlagues, b: Blague, ordre: Fin[], annonce: Replique): Promise<boolean> {
  return new Promise((rendre) => {
    let choisie: Fin | null = null, essais = 0, fini = () => {}
    const attente = new Promise<void>((r) => (fini = r))
    const finir = (oui: boolean) => { fini(); p.fermer(); rendre(oui) }
    const p = ouvrirPanneau({ titre: T.TITRE, classe: 'blagues', dire: h.dire, arreter: () => finir(false), reentendre: () => void p.dire([T.CONSIGNE.qui, T.CONSIGNE.texte]) })
    const question = element('p', 'blague-question', b.question), tas = element('div', 'cartes'), boutons = element('div', 'annexe-boutons')
    const lire = bouton('Lire avec Plume', () => h.lireEnsemble(choisie ? b[choisie] : b.question))
    const prendre = bouton(T.PRENDRE, () => {
      if (!choisie) return
      if (choisie === 'drole') return finir(true)
      const n = T.NOTES[essais++ ? 'mots' : choisie], carte = cartes.get(choisie)!
      trembler(carte)
      carte.disabled = true
      carte.classList.remove('choisi')
      choisie = null
      prendre.disabled = true
      p.note(n.texte)
      void p.dire([n.qui, n.texte])
    }, 'vert')
    prendre.disabled = true
    const cartes = new Map(ordre.map((f) => {
      const c = bouton(b[f], () => { choisie = f; for (const x of cartes.values()) x.classList.toggle('choisi', x === c); prendre.disabled = false }, 'blague-carte')
      c.dataset.mot = f
      return [f, c] as const
    }))
    tas.append(...cartes.values())
    boutons.append(lire, prendre)
    p.corps.append(question, tas, boutons)
    void p.dire([annonce.qui, annonce.texte])
    relancer(attente, [{ apres: DELAIS[0], dire: () => p.dire([T.RELANCE.qui, T.RELANCE.texte]) }])
  })
}

/** Joue le jeu (quatre blagues) ; vrai si Barnabé a ri. */
export async function jouerBlagues(h: HoteBlagues): Promise<boolean> {
  const dit = async (x: Replique) => { await h.dire(x.qui, x.texte) }
  const faites = seriesFinies(), serie = SERIES[faites % SERIES.length]
  if (!(await proposer({ jeu: JEU, qui: 'lino', repliques: (faites ? T.REPROPOSER : T.PROPOSER).map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher() }))) { await dit(T.PLUS_TARD); return false }
  for (const [i, b] of serie.entries()) {
    const qui = PUBLIC[i] as string | undefined
    if (!(await trouverLaFin(h, b, ordreDesFins(faites, i), !i ? T.CONSIGNE : qui ? T.SUIVANTE : T.POUR_BARNABE))) { await dit(T.PLUS_TARD); return false }
    const venue = qui && h.entrer(qui)
    await dit(T.TROUVE)
    await venue
    if (!qui) await h.barnabe(2)
    await h.dire('lino', b.question)
    await h.dire('lino', b.drole)
    if (qui) {
      h.rire(qui)
      await dit(T.RIRES[qui])
      const sortie = h.sortir(qui)
      await h.barnabe(i)
      await dit(T.HMPF[i])
      await sortie
    } else {
      void h.barnabe(3)
      await dit(T.ECLAT)
      await dit(T.MERCI)
    }
  }
  annexes.noter(JEU, { series: faites + 1 })
  await dit(T.FINI)
  await gagnerTimbre(JEU, h.dire)
  return true
}
