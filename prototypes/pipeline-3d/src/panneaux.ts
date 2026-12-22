// Jeu annexe 24, les panneaux de Chevrette (alpage, puis une seule fois l'observatoire ; lot JA2). Elle a échangé les
// pancartes : l'enfant les lit et les remet au bon endroit (deux pancartes touchées changent de place). On se trompe
// sans rien perdre. Aides : combien sont mal placées ; puis celles qui sont justes se figent en vert, et une question
// met sur la voie ; puis Plume en replace une ; le dernier échange reste à l'enfant.
// La trace : la liste des lieux rangés (les vraies pancartes du décor, src/pancartes.ts, la suivent).
// Les textes : panneaux.textes.ts ; les gestes et la vue : la page (Hote).
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { bouton, element, ouvrirPanneau, trembler, type Dire } from './panneau'
import { BOUTONS, ENCORE_ELLE, FINI_ICI, LIEUX, MERCI, NOTES, PLUS_TARD, PROPOSER, QUESTION_ICI, REGLE, REPROPOSER, RIRE, TANT_PIS, type Pancarte } from './panneaux.textes'
import { proposer } from './proposer'

export const JEU = 'panneaux'
export const ALPAGE = 'montagne.alpage', OBSERVATOIRE = 'montagne.observatoire'
const estLieux = (t: Trace): t is string[] => Array.isArray(t) && t.every((x) => typeof x === 'string' && x in LIEUX)
export const ranges = (): string[] => annexes.trace(JEU, estLieux) ?? []
/** Les pancartes de ce lieu sont-elles mélangées ? À l'observatoire, seulement après l'alpage. */
export const melange = (lieu: string): boolean => lieu in LIEUX && !ranges().includes(lieu) && (lieu === ALPAGE || ranges().includes(ALPAGE))

/** Quelle pancarte est à quelle place : `ordre[i]` est la pancarte posée à la place i (essayé dans panneaux.test.ts). */
export class Rangement {
  erreurs = 0
  readonly sures = new Set<number>()
  ordre: number[]
  constructor(readonly n: number, bien = false) { this.ordre = Array.from({ length: n }, (_, i) => (bien ? i : (i + 1) % n)) }
  echanger(a: number, b: number): boolean {
    if (a === b || this.sures.has(a) || this.sures.has(b)) return false
    ;[this.ordre[a], this.ordre[b]] = [this.ordre[b], this.ordre[a]]
    return true
  }
  get fausses(): number[] { return this.ordre.flatMap((p, i) => (p === i ? [] : [i])) }
  /** Ce que Plume répond ; `place` : l'endroit dont parle la question. */
  valider(): { type: 'juste' | 'echange' | 'posee' } | { type: 'reste' | 'question'; combien: number; place: number } {
    const f = this.fausses
    if (!f.length) return { type: 'juste' }
    this.erreurs++
    if (this.erreurs >= 2) this.figer()
    if (this.erreurs === 1) return { type: 'reste', combien: f.length, place: f[0] }
    if (this.erreurs === 2) return { type: 'question', combien: f.length, place: f[0] }
    if (f.length === 2) return { type: 'echange' }
    // Une bonne pancarte posée ; il en reste au moins deux à échanger.
    this.echanger(f[0], this.ordre.indexOf(f[0]))
    this.figer()
    return this.fausses.length ? { type: 'posee' } : { type: 'juste' }
  }
  private figer(): void { this.ordre.forEach((p, i) => { if (p === i) this.sures.add(i) }) }
}

/** Où sont les pancartes du décor à l'écran (pixels de la page), par endroit. */
export type Ancres = Record<string, [number, number]>
export interface Hote {
  dire: Dire
  taire(): void
  /** Plume rejoint l'habitante (alpage) ou reste où elle est. */
  approcher(): Promise<void>
  /** L'image montre toutes les pancartes. */
  montrer(): Promise<void>
  ancres(): Promise<Ancres>
  /** Les vraies pancartes : le texte de chaque endroit. */
  ecrire(textes: Record<string, string>): void
  /** Chevrette rit (si elle est là). */
  rire(): Promise<void>
  revenir(): Promise<void>
}

export const textesDe = (lieu: string, ordre: number[]): Record<string, string> => Object.fromEntries(LIEUX[lieu].map((p, i) => [p.id, LIEUX[lieu][ordre[i]].texte]))

/** Range les pancartes ; vrai quand tout est à sa place, faux si l'enfant a arrêté. */
export function ranger(pancartes: Pancarte[], h: Pick<Hote, 'dire' | 'ancres'>): Promise<boolean> {
  const r = new Rangement(pancartes.length)
  let tenue: number | null = null, fini = false
  return new Promise((rendre) => {
    const finir = (ok: boolean) => { clearInterval(suivre); p.fermer(); rendre(ok) }
    const p = ouvrirPanneau({ titre: 'Lis, et remets chaque pancarte à sa place.', classe: 'panneaux', dire: h.dire, arreter: () => finir(false) })
    const champ = element('div', 'pancartes'), boutons = element('div', 'annexe-boutons')
    const planches = pancartes.map((x, i) => {
      const b = bouton('', () => toucher(i), 'pancarte')
      b.dataset.place = x.id
      champ.append(b)
      return b
    })
    const lire = bouton(BOUTONS.lire, () => { if (tenue !== null) void p.dire(['plume', pancartes[r.ordre[tenue]].texte]) })
    const valider = bouton(BOUTONS.valider, () => { if (fini) return finir(true); repondre() }, 'vert')
    boutons.append(lire, valider)
    p.corps.append(champ, boutons)

    function toucher(i: number): void {
      if (fini || r.sures.has(i)) return
      p.note('')
      if (tenue === null) tenue = i
      else { r.echanger(tenue, i); tenue = null }
      peindre()
    }
    function peindre(): void {
      planches.forEach((b, i) => {
        b.textContent = pancartes[r.ordre[i]].texte.replace(/ ([!?])/g, '\u00a0$1')
        b.classList.toggle('tenue', tenue === i)
        b.classList.toggle('sure', fini || r.sures.has(i))
      })
      lire.disabled = tenue === null
      lire.hidden = fini
      if (fini) valider.textContent = 'Continuer ▶'
      poser()
    }
    function repondre(): void {
      tenue = null
      const v = r.valider()
      fini = v.type === 'juste'
      if (!fini) trembler(champ)
      const suite = v.type === 'juste' ? [NOTES.juste] : v.type === 'reste' ? [NOTES.reste[v.combien]] : v.type === 'question' ? [NOTES.sures, pancartes[v.place].question]
        : [v.type === 'posee' ? NOTES.posee : NOTES.echange]
      // Au premier essai, si rien n'est encore juste, il n'y a pas de vert à annoncer.
      if (v.type === 'question' && !r.sures.size) suite.shift()
      p.note(suite.join(' '))
      peindre()
      void p.dire(...suite.map((t) => ['plume', t] as [string, string]))
    }
    // Chaque planche se tient sur sa pancarte du décor ; si deux se touchent, la seconde s'écarte (sur
    // le côté s'il suffit de peu, sinon vers le bas).
    let ancres: Ancres = {}
    function poser(): void {
      const cadre = champ.getBoundingClientRect(), faites: DOMRect[] = []
      const ordre = planches.map((b, i) => ({ b, en: ancres[pancartes[i].id] ?? [cadre.left + ((i + 0.5) * cadre.width) / planches.length, cadre.top + cadre.height / 3] })).sort((x, y) => x.en[1] - y.en[1])
      for (const { b, en } of ordre) {
        const l = b.offsetWidth, ht = b.offsetHeight
        let x = Math.max(cadre.left, Math.min(cadre.right - l, en[0] - l / 2))
        let y = Math.max(cadre.top, Math.min(cadre.bottom - ht, en[1]))
        for (const f of faites) if (x < f.right + 6 && x + l > f.left - 6 && y < f.bottom + 6 && y + ht > f.top - 6) {
          const cote = en[0] >= f.left + f.width / 2 ? f.right + 8 : f.left - 8 - l
          if (Math.abs(cote - x) < l * 0.45 && cote >= cadre.left && cote + l <= cadre.right) x = cote
          else y = f.bottom + 8
        }
        b.style.left = `${x - cadre.left}px`
        b.style.top = `${y - cadre.top}px`
        faites.push(new DOMRect(x, y, l, ht))
      }
    }
    const relever = async () => { ancres = await h.ancres(); poser() }
    const suivre = setInterval(() => void relever(), 400)
    peindre()
    void relever()
    if (!annexes.vu('panneaux.regle')) void p.dire([REGLE.qui, REGLE.texte])
    annexes.voir('panneaux.regle')
  })
}

/** Ce que Plume remarque en arrivant dans un lieu où Chevrette a recommencé (dit une seule fois). */
export const remarque = (lieu: string) => (lieu === OBSERVATOIRE && melange(lieu) && !annexes.vu('panneaux.encore') ? ENCORE_ELLE : null)
export const remarquer = () => annexes.voir('panneaux.encore')

/** Joue le jeu dans ce lieu ; vrai si tout est rangé. */
export async function jouerPanneaux(lieu: string, h: Hote): Promise<boolean> {
  const dire = (r: { qui: string; texte: string }) => h.dire(r.qui, r.texte)
  const chezGisele = lieu === ALPAGE
  const deja = annexes.vu(`propose.${JEU}`)
  const repliques = chezGisele ? (deja ? REPROPOSER : PROPOSER) : [QUESTION_ICI]
  const oui = await proposer({
    jeu: JEU, qui: chezGisele ? 'gisele' : 'plume', repliques: repliques.map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher(),
    ...(chezGisele ? {} : { oui: BOUTONS.oui, non: BOUTONS.non }),
  })
  if (!oui) { await dire(chezGisele ? PLUS_TARD : TANT_PIS); return false }
  h.ecrire(textesDe(lieu, new Rangement(LIEUX[lieu].length).ordre))
  await h.montrer()
  if (!(await ranger(LIEUX[lieu], h))) { await dire(chezGisele ? PLUS_TARD : TANT_PIS); await h.revenir(); return false }
  annexes.noter(JEU, [...new Set([...ranges(), lieu])])
  h.ecrire(textesDe(lieu, LIEUX[lieu].map((_, i) => i)))
  if (chezGisele) { await h.rire(); await dire(RIRE) }
  await h.revenir()
  await dire(chezGisele ? MERCI : FINI_ICI)
  if (chezGisele) await gagnerTimbre(JEU, h.dire)
  else annexes.reussir(JEU)
  return true
}
