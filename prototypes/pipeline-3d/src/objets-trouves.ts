// Jeu annexe 12, les objets trouvés (la poste, lot JA4). Milo garde l'étagère des objets perdus et ne sait plus rien :
// l'enfant LIT une petite annonce, déduit de quel objet elle parle et le touche sur l'étagère ; le propriétaire entre, le
// reprend, et le porte désormais partout (src/trouves-objets.ts, `habillerTrouvailles`). Aides : relire ; tout doit être
// vrai ; ce qui a été essayé est mis de côté. On finit toujours, rien n'est désigné.
// Trace (`objets-trouves`) : qui a retrouvé son objet, et le tour d'annonces. Comme le mot doux, le jeu ne connaît pas la
// page : elle lui prête ses gestes (HoteTrouves).
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import * as T from './objets-trouves.textes'
import { PERDUS, SUR_L_ETAGERE, TOURS, type Replique, type Trouve } from './objets-trouves.textes'
import { bouton, element, trembler, type Dire } from './panneau'
import { proposer } from './proposer'
import { DELAIS, relancer } from './relance'

export const JEU = 'objets-trouves'
// ─── La trace ────────────────────────────────────────────────────────────────────────────────────────────────────
export type TraceTrouves = { rendus: string[]; tour: number }
export const estTrouves = (t: Trace): t is TraceTrouves => {
  const x = t as Partial<TraceTrouves> | null
  return !!x && typeof x === 'object' && !Array.isArray(x) && Array.isArray(x.rendus) && x.rendus.every((q) => typeof q === 'string' && q in PERDUS) && typeof x.tour === 'number'
}
export const traceTrouves = (): TraceTrouves => annexes.trace(JEU, estTrouves) ?? { rendus: [], tour: 0 }
/** Ce que `qui` a retrouvé et porte, ou null. */
export const porteDe = (qui: string): Trouve | null => (traceTrouves().rendus.includes(qui) ? PERDUS[qui].objet : null)
/** Ce qui est encore sur l'étagère. */
export const surLEtagere = (): Trouve[] => { const r = traceTrouves().rendus.map((q) => PERDUS[q].objet); return SUR_L_ETAGERE.filter((o) => !r.includes(o)) }
/** Ceux qui cherchent encore, dans le premier tour qui n'est pas fini (vide : tout est rendu). */
export const aRendre = (rendus: readonly string[]): string[] => TOURS.map((t) => t.filter((q) => !rendus.includes(q))).find((t) => t.length) ?? []

// ─── Une annonce (sans écran : essayée dans annexes-ja4.test.ts) ─────────────────────────────────────────────────
export type Verdict = 'juste' | 'relire' | 'tout' | 'ecarte'
export class Recherche {
  readonly essayes: Trouve[] = []
  constructor(readonly bon: Trouve) {}
  essayer(o: Trouve): Verdict {
    if (o === this.bon) return 'juste'
    if (!this.essayes.includes(o)) this.essayes.push(o)
    return this.essayes.length === 1 ? 'relire' : this.essayes.length === 2 ? 'tout' : 'ecarte'
  }
  /** Mis de côté : à partir de la troisième erreur, tout ce qui a été essayé. */
  get ecartes(): Trouve[] { return this.essayes.length > 2 ? [...this.essayes] : [] }
}

// ─── Ce que la page prête ────────────────────────────────────────────────────────────────────────────────────────
export interface HoteTrouves {
  dire: Dire
  taire(): void
  lireEnsemble(texte: string): void
  /** Plume rejoint Milo près de l'étagère. */
  approcher(): Promise<void>
  /** Ce qui est posé sur l'étagère en ce moment. */
  ranger(objets: readonly Trouve[]): void
  /** L'étagère de près. */
  voirEtagere(): Promise<void>
  /** L'enfant touche un objet de l'étagère. `annuler` : on n'attend plus. */
  toucher(objets: readonly Trouve[]): { choix: Promise<string | null>; annuler(): void }
  /** Ce n'est pas lui : l'objet se secoue. */
  secouer(o: Trouve): void
  /** L'objet vient à Plume, le propriétaire entre. */
  appeler(qui: string, o: Trouve): Promise<void>
  /** L'objet passe à son propriétaire, qui le porte. */
  remettre(qui: string, o: Trouve): Promise<void>
  /** Il s'en va. */
  raccompagner(qui: string): Promise<void>
}

/** La petite annonce, posée en haut de l'image pendant qu'on cherche. */
function ouvrirAnnonce(h: HoteTrouves, qui: string, texte: string, arreter: () => void) {
  const e = element('div', 'billet annonce'), note = element('p', 'billet-note'), lignes = element('div', 'billet-boutons')
  note.hidden = true
  lignes.append(bouton('◀ Arrêter', arreter), bouton('Lire avec Plume', () => h.lireEnsemble(texte.replace('\n', ' '))))
  e.append(element('p', 'annonce-titre', 'Petite annonce'), element('p', 'billet-texte', texte), element('p', 'annonce-nom', T.NOM[qui]), note, lignes)
  document.body.append(e)
  return { note: (t: string) => { note.textContent = t; note.hidden = !t }, trembler: () => trembler(e), fermer: () => e.remove() }
}
/** Fait trouver l'objet de `qui` ; faux si l'enfant a arrêté. */
async function chercher(h: HoteTrouves, qui: string, tour: number): Promise<boolean> {
  const { objet, annonces } = PERDUS[qui], r = new Recherche(objet)
  let arreter = () => {}
  const arret = new Promise<'arreter'>((f) => (arreter = () => f('arreter')))
  const annonce = ouvrirAnnonce(h, qui, annonces[tour % annonces.length], arreter)
  try {
    for (;;) {
      const la = surLEtagere().filter((o) => !r.ecartes.includes(o))
      h.ranger(la)
      const t = h.toucher(la), fait = Promise.race([t.choix, arret])
      relancer(fait, [{ apres: DELAIS[0], dire: async () => { await h.dire(T.RELANCE.qui, T.RELANCE.texte) } }])
      const x = await fait
      t.annuler()
      if (x === 'arreter' || x === null) return false
      const v = r.essayer(x as Trouve)
      h.taire()
      if (v === 'juste') return true
      h.secouer(x as Trouve)
      annonce.trembler()
      annonce.note(T.NOTES[v].texte)
      void h.dire(T.NOTES[v].qui, T.NOTES[v].texte)
    }
  } finally { annonce.fermer() }
}

/** Joue le jeu ; vrai si un tour d'annonces a été fini. */
export async function jouerObjetsTrouves(h: HoteTrouves): Promise<boolean> {
  const dit = async (x: Replique) => { await h.dire(x.qui, x.texte) }
  let t = traceTrouves()
  const tout = !aRendre(t.rendus).length
  const demande = tout ? T.TOUT_REPERDU : t.rendus.length || t.tour ? T.REPROPOSER : T.PROPOSER
  if (!(await proposer({ jeu: JEU, qui: 'milo', repliques: demande.map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher() }))) { await dit(T.PLUS_TARD); return false }
  if (tout) annexes.noter(JEU, (t = { rendus: [], tour: t.tour + 1 }))
  h.ranger(surLEtagere())
  let premiere = true
  for (const qui of aRendre(t.rendus)) {
    await h.voirEtagere()
    void dit(premiere ? T.CONSIGNE : T.SUIVANTE)
    premiere = false
    const ok = await chercher(h, qui, t.tour)
    h.taire()
    h.ranger(surLEtagere())
    if (!ok) { await dit(T.PLUS_TARD); return false }
    const objet = PERDUS[qui].objet
    // Milo est déjà là : c'est lui qui a perdu l'hélice, et il l'a oublié.
    if (qui !== 'milo') void dit(T.TROUVE)
    await h.appeler(qui, objet)
    t = { ...t, rendus: [...t.rendus, qui] }
    annexes.noter(JEU, t)
    await h.remettre(qui, objet)
    await dit(T.MERCIS[qui])
    await h.raccompagner(qui)
  }
  await dit(aRendre(t.rendus).length ? T.FINI : T.FINI_TOUT)
  await gagnerTimbre(JEU, h.dire)
  return true
}
