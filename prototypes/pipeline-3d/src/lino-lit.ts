// Jeu annexe 8, Lino lit (la rivière, lot JA7). Lino lit une petite histoire à voix haute, phrase par phrase ; elle est
// écrite devant l'enfant, qui suit des yeux et touche le mot que Lino a dit de travers, ou « Bien lu ! ». C'est l'enfant
// qui sait, et Lino qui apprend. Aides : il relit ; suivre du doigt ; ce qui a été essayé est mis de côté. On finit
// toujours, rien n'est désigné. Trace (`lino-lit`) : combien d'histoires il a lues (il fait des progrès ; à la fête, il
// lira). Le jeu ne connaît pas la page : elle lui prête ses gestes (HoteLino).
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import * as T from './lino-lit.textes'
import { HISTOIRES, lirePhrase, type Phrase, type Replique } from './lino-lit.textes'
import { bouton, element, ouvrirPanneau, trembler, type Dire, type Panneau } from './panneau'
import { proposer } from './proposer'
import { DELAIS, relancer } from './relance'

export const JEU = 'lino-lit'
export type TraceLino = { histoires: number }
export const estLino = (t: Trace): t is TraceLino => { const x = t as Partial<TraceLino> | null; return !!x && typeof x === 'object' && !Array.isArray(x) && Number.isInteger(x.histoires) && x.histoires! >= 0 }
export const histoiresLues = (): number => annexes.trace(JEU, estLino)?.histoires ?? 0

// ─── Une phrase à écouter (sans écran : essayée dans annexes-ja7.test.ts) ─────────────────────────────────────
export const BIEN = -1
export type Verdict = 'juste' | keyof typeof T.NOTES
export class Ecoute {
  readonly essayes: number[] = []
  constructor(readonly phrase: Phrase) {}
  /** `i` : le mot touché, ou BIEN (« Bien lu ! »). */
  essayer(i: number): Verdict {
    if (i === (this.phrase.faux ?? BIEN)) return 'juste'
    if (!this.essayes.includes(i)) this.essayes.push(i)
    return this.essayes.length > 2 ? 'ecarte' : this.essayes.length === 2 ? 'suivre' : i === BIEN ? 'bien' : 'mot'
  }
  get ecartes(): number[] { return this.essayes.length > 2 ? [...this.essayes] : [] }
}

export interface HoteLino {
  dire: Dire
  taire(): void
  /** Plume rejoint Lino. */
  approcher(): Promise<void>
  /** Lino saute de joie. */
  fete(): void
}

/** Lit une phrase et fait trouver ce qui cloche ; faux si l'enfant a arrêté. */
async function lireUne(p: Panneau, ph: Phrase, tour: number, arret: Promise<'arreter'>, premiere: boolean): Promise<boolean> {
  const e = new Ecoute(ph)
  const lire = (...avant: Replique[]) => void p.dire(...avant.map((r): [string, string] => [r.qui, r.texte]), ['lino', ph.lu])
  let choisir: (i: number) => void = () => {}
  const mots = ph.mots.map((m, i) => bouton(m, () => choisir(i), 'lino-mot'))
  const ligne = element('div', 'lino-phrase'), boutons = element('div', 'annexe-boutons')
  const bien = bouton(T.BIEN_LU, () => choisir(BIEN), 'vert')
  bien.dataset.mot = 'bien'
  ligne.append(...mots)
  boutons.append(bouton(T.REECOUTER, () => lire()), bien)
  p.corps.replaceChildren(ligne, boutons)
  p.note('')
  lire(...(premiere ? [T.CONSIGNE] : []))
  for (;;) {
    const x = await new Promise<number | 'arreter'>((r) => {
      choisir = r
      void arret.then(r)
      relancer(new Promise((f) => { const c = choisir; choisir = (i) => { f(0); c(i) }; void arret.then(f) }), [{ apres: DELAIS[0], dire: async () => { lire(T.RELANCE) } }])
    })
    choisir = () => {}
    if (x === 'arreter') return false
    const b = x === BIEN ? bien : mots[x], v = e.essayer(x)
    if (v === 'juste') {
      b.classList.add('trouve')
      for (const m of [...mots, bien]) m.disabled = true
      p.note('')
      const l: Replique[] = ph.faux === null ? T.TOUT_BON : T.TROUVE, r = l[tour % l.length]
      // (Même sans le son, le mot trouvé reste un instant sous les yeux.)
      const vu = new Promise<void>((f) => setTimeout(f, 1200))
      await Promise.race([Promise.all([p.dire([r.qui, r.texte], ...(ph.faux === null ? [] : [['lino', ph.juste] as [string, string]])), vu]), arret])
      return true
    }
    trembler(b)
    for (const i of e.ecartes) (i === BIEN ? bien : mots[i]).disabled = true
    p.note(T.NOTES[v].texte)
    lire(T.NOTES[v])
  }
}

/** Joue le jeu (une histoire) ; vrai si elle a été lue jusqu'au bout. */
export async function jouerLinoLit(h: HoteLino): Promise<boolean> {
  const lues = histoiresLues(), k = lues % HISTOIRES.length, histoire = HISTOIRES[k]
  const demande = !lues ? T.PROPOSER : lues < HISTOIRES.length ? T.REPROPOSER[lues - 1] : T.RELIRE
  if (!(await proposer({ jeu: JEU, qui: 'lino', repliques: demande.map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher() }))) { await h.dire(T.PLUS_TARD.qui, T.PLUS_TARD.texte); return false }
  let arreter = () => {}
  const arret = new Promise<'arreter'>((f) => (arreter = () => f('arreter')))
  const p = ouvrirPanneau({ titre: T.TITRE, classe: 'lino', dire: h.dire, arreter: () => arreter(), reentendre: () => void p.dire([T.CONSIGNE.qui, T.CONSIGNE.texte]) })
  const titre = element('p', 'lino-titre', `« ${histoire.titre} »`)
  p.boite.insertBefore(titre, p.corps)
  let tour = 0
  for (const t of histoire.phrases) {
    titre.textContent = `« ${histoire.titre} »  ${tour + 1} / ${histoire.phrases.length}`
    if (!(await lireUne(p, lirePhrase(t), tour, arret, !tour))) { p.fermer(); await h.dire(T.PLUS_TARD.qui, T.PLUS_TARD.texte); return false }
    tour++
  }
  p.fermer()
  annexes.noter(JEU, { histoires: lues + 1 })
  h.fete()
  await h.dire(T.FINS[k].qui, T.FINS[k].texte)
  await gagnerTimbre(JEU, h.dire)
  return true
}
