// Jeu annexe 20, la marelle (la place, lot JA7). Lulu a écrit une phrase dans sa marelle, un mot par case, mélangés :
// l'enfant touche les cases dans l'ordre de la phrase, Plume y saute, puis « Ciel ». Aides : la majuscule, relire le début,
// le point, ce qui a été essayé est effacé jusqu'au saut suivant. On finit toujours, rien n'est désigné ; la phrase n'est
// dite qu'une fois finie. Trace (`marelle`) : combien de marelles finies. Le dessin à la craie : marelle-place.ts.
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import * as T from './marelle.textes'
import { MARELLES, type Replique } from './marelle.textes'
import { bouton, element, trembler, type Dire } from './panneau'
import { proposer } from './proposer'
import { DELAIS, relancer } from './relance'

export const JEU = 'marelle'
export type TraceMarelle = { finies: number }
export const estMarelle = (t: Trace): t is TraceMarelle => { const x = t as Partial<TraceMarelle> | null; return !!x && typeof x === 'object' && !Array.isArray(x) && Number.isInteger(x.finies) && x.finies! >= 0 }
export const marellesFinies = (): number => annexes.trace(JEU, estMarelle)?.finies ?? 0

// ─── Une phrase à sauter (sans écran : essayée dans annexes-ja7.test.ts) ───────────────────────────────────────
export type Verdict = 'juste' | 'debut' | 'suite' | 'fin' | 'ecarte'
export class Saut {
  readonly mots: string[]
  /** Combien de mots sont sautés. */
  fait = 0
  private essayes: number[] = []
  constructor(phrase: string) { this.mots = phrase.split(' ') }
  get fini(): boolean { return this.fait === this.mots.length }
  get debut(): string { return this.mots.slice(0, this.fait).join(' ') }
  /** `i` : le rang du mot touché, dans la phrase. */
  essayer(i: number): Verdict {
    if (i === this.fait) { this.fait++; this.essayes = []; return 'juste' }
    if (!this.essayes.includes(i)) this.essayes.push(i)
    if (this.essayes.length > 2) return 'ecarte'
    if (i === this.mots.length - 1) return 'fin'
    return this.fait ? 'suite' : 'debut'
  }
  /** Mis de côté jusqu'au saut suivant. */
  get ecartes(): number[] { return this.essayes.length > 2 ? [...this.essayes] : [] }
}

export interface HoteMarelle {
  dire: Dire
  taire(): void
  /** Plume rejoint Lulu. */
  approcher(): Promise<void>
  /** Une phrase à la craie : les mots, dans l'ordre des cases. L'image va au-dessus, Plume est sur « Terre ». */
  tracer(mots: string[]): Promise<void>
  /** L'enfant touche une case parmi celles-ci (rang de la case ; -1 : « Ciel »). */
  toucher(cases: number[]): { choix: Promise<number | null>; annuler(): void }
  sauter(k: number): Promise<void>
  /** Pas encore celui-là : la craie tremble. */
  trembler(k: number): void
  /** Les cases à moitié effacées (déjà essayées). */
  ecarter(cases: number[]): void
  fete(): void
}

/** Le début de la phrase, écrit au bord de l'image à mesure qu'on saute. */
function ouvrirLaPhrase(arreter: () => void) {
  const e = element('div', 'billet marelle-phrase'), texte = element('p', 'billet-texte'), note = element('p', 'billet-note'), lignes = element('div', 'billet-boutons')
  note.hidden = true
  lignes.append(bouton('◀ Arrêter', arreter))
  e.append(texte, note, lignes)
  document.body.append(e)
  const ecrire = (debut: string, fini = false) => { texte.textContent = fini ? debut : debut ? `${debut} …` : 'Ma phrase : …' }
  ecrire('')
  return { ecrire, note: (t: string) => { note.textContent = t; note.hidden = !t }, trembler: () => trembler(e), fermer: () => e.remove() }
}
async function sauterLaPhrase(h: HoteMarelle, m: { phrase: string; cases: number[] }): Promise<boolean> {
  const s = new Saut(m.phrase), ou = (mot: number) => m.cases.indexOf(mot)
  let arreter = () => {}
  const arret = new Promise<'arreter'>((f) => (arreter = () => f('arreter')))
  const b = ouvrirLaPhrase(arreter)
  try {
    for (;;) {
      const reste = s.fini ? [-1] : m.cases.map((_, k) => k).filter((k) => m.cases[k] >= s.fait && !s.ecartes.includes(m.cases[k]))
      h.ecarter(s.ecartes.map(ou))
      const t = h.toucher(reste), fait = Promise.race([t.choix, arret])
      const r = s.fini ? T.AU_CIEL : s.fait ? T.RELANCE_SUITE : T.RELANCE
      relancer(fait, [{ apres: DELAIS[0], dire: async () => { await h.dire(r.qui, r.texte) } }])
      const x = await fait
      t.annuler()
      if (x === 'arreter' || x === null) return false
      if (x === -1) { h.taire(); await h.sauter(-1); return true }
      const v = s.essayer(m.cases[x])
      h.taire()
      if (v === 'juste') {
        b.note('')
        b.ecrire(s.debut, s.fini)
        await h.sauter(x)
        if (s.fini) void h.dire(T.AU_CIEL.qui, T.AU_CIEL.texte)
        continue
      }
      h.trembler(x)
      b.trembler()
      b.note(T.NOTES[v].texte)
      void h.dire(T.NOTES[v].qui, T.NOTES[v].texte)
    }
  } finally { b.fermer() }
}

/** Joue le jeu (trois phrases) ; vrai si la marelle est finie. */
export async function jouerMarelle(h: HoteMarelle): Promise<boolean> {
  const dit = async (x: Replique) => { await h.dire(x.qui, x.texte) }
  const finies = marellesFinies(), marelle = MARELLES[finies % MARELLES.length]
  if (!(await proposer({ jeu: JEU, qui: 'lulu', repliques: (finies ? T.REPROPOSER : T.PROPOSER).map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher() }))) { await dit(T.PLUS_TARD); return false }
  for (const [i, m] of marelle.entries()) {
    const mots = m.phrase.split(' ')
    await h.tracer(m.cases.map((k) => mots[k]))
    void dit(i ? T.SUIVANTE : T.CONSIGNE)
    if (!(await sauterLaPhrase(h, m))) { h.taire(); await dit(T.PLUS_TARD); return false }
    h.fete()
    await h.dire('lulu', m.phrase)
    await dit(T.BRAVOS[i])
  }
  annexes.noter(JEU, { finies: finies + 1 })
  await gagnerTimbre(JEU, h.dire)
  return true
}
