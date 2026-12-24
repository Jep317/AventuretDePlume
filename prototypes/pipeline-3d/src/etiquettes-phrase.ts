// Composer une phrase avec des étiquettes (commun aux jeux annexes, lot JA0) : toucher une étiquette la pose à la
// première place libre ; toucher une étiquette posée la rend (sa place reste libre : la suivante s'y mettra, on remet
// ainsi dans l'ordre sans tout défaire). Des étiquettes en trop sont permises. Deux façons :
//   - `bonnes` : les phrases justes (plusieurs ordres peuvent l'être). Aides : relire ; puis ce qui est juste au début
//     reste et le reste revient ; puis une étiquette de plus est posée. L'enfant finit toujours.
//   - sans `bonnes` : phrase libre (le théâtre, l'ardoise du jour) ; toute phrase complète est acceptée.
// Deux étiquettes au même texte se valent. La voix ne lit pas les étiquettes d'avance.
import { NOTES_ETIQUETTES as NOTES } from './annexes.textes'
import { bouton, element, ouvrirPanneau, trembler, type Dire } from './panneau'

/** Les étiquettes posées et ce qu'elles valent (sans écran : essayé dans etiquettes-phrase.test.ts). */
export class Phrase {
  /** Pour chaque place, le rang de l'étiquette posée (null : libre). */
  readonly places: (number | null)[]
  /** Les premières places, posées pour de bon (une aide). */
  tenues = 0
  erreurs = 0
  constructor(readonly etiquettes: readonly string[], readonly bonnes: readonly (readonly string[])[] = [], places?: number) {
    const n = places ?? bonnes[0]?.length ?? etiquettes.length
    if (n < 1 || n > etiquettes.length) throw new Error(`${n} places pour ${etiquettes.length} étiquettes`)
    for (const b of bonnes) {
      if (b.length !== n) throw new Error('Toutes les phrases justes ont le même nombre d’étiquettes')
      const reste = [...etiquettes]
      for (const t of b) { const i = reste.indexOf(t); if (i < 0) throw new Error(`« ${t} » manque parmi les étiquettes`); reste.splice(i, 1) }
    }
    this.places = Array<number | null>(n).fill(null)
  }
  posee(i: number): boolean { return this.places.includes(i) }
  get pleine(): boolean { return !this.places.includes(null) }
  /** Pose l'étiquette à la première place libre (faux : déjà posée, ou plus de place). */
  poser(i: number): boolean {
    const k = this.places.indexOf(null)
    if (k < 0 || this.posee(i) || !(i in this.etiquettes)) return false
    this.places[k] = i
    return true
  }
  /** Rend l'étiquette de la place `k` (faux : libre, ou tenue par une aide). */
  retirer(k: number): boolean {
    if (k < this.tenues || this.places[k] == null) return false
    this.places[k] = null
    return true
  }
  textes(): string[] { return this.places.map((i) => (i === null ? '' : this.etiquettes[i])) }

  /** Valide la phrase. `relire` : première erreur, rien ne bouge ; `debut` : le début juste reste, le reste revient ;
   *  `une-de-plus` : en plus, l'étiquette suivante est posée. */
  valider(): 'incomplete' | 'juste' | 'relire' | 'debut' | 'une-de-plus' {
    if (!this.pleine) return 'incomplete'
    const t = this.textes()
    if (!this.bonnes.length || this.bonnes.some((b) => b.every((x, k) => x === t[k]))) return 'juste'
    if (++this.erreurs === 1) return 'relire'
    const justes = (b: readonly string[]) => { let k = 0; while (k < b.length && b[k] === t[k]) k++; return k }
    const modele = [...this.bonnes].sort((a, b) => justes(b) - justes(a))[0]
    const garde = justes(modele)
    for (let k = garde; k < t.length; k++) this.places[k] = null
    this.tenues = garde
    if (this.erreurs === 2) return 'debut'
    this.places[garde] = this.etiquettes.findIndex((x, i) => x === modele[garde] && !this.posee(i))
    this.tenues = garde + 1
    return 'une-de-plus'
  }
}

export interface OptionsPhrase {
  titre: string
  /** Les étiquettes, dans l'ordre où elles sont montrées (le jeu les mélange lui-même). */
  etiquettes: string[]
  bonnes?: string[][]
  /** Le nombre de places d'une phrase libre (défaut : toutes les étiquettes). */
  places?: number
  /** Peu d'étiquettes : écrites en grand. */
  grand?: boolean
  dire: Dire
}
/** Fait composer la phrase ; rend les textes dans l'ordre, ou null si l'enfant a arrêté. */
export function composerPhrase(o: OptionsPhrase): Promise<string[] | null> {
  const f = new Phrase(o.etiquettes, o.bonnes, o.places)
  let fini = false
  return new Promise((rendre) => {
    const finir = (r: string[] | null) => { p.fermer(); rendre(r) }
    const p = ouvrirPanneau({ titre: o.titre, classe: o.grand ? 'phrase grande' : 'phrase', dire: o.dire, arreter: () => finir(null) })
    const ligne = element('div', 'phrase-ligne'), tas = element('div', 'phrase-tas'), boutons = element('div', 'annexe-boutons')
    const valider = bouton('Valider', () => {
      if (fini) return finir(f.textes())
      const r = f.valider()
      if (r === 'juste') fini = true
      else trembler(ligne)
      p.note(NOTES[r])
      void p.dire(['plume', NOTES[r]])
      peindre()
    }, 'vert')
    boutons.append(valider)
    p.corps.append(ligne, tas, boutons)
    function peindre(): void {
      ligne.replaceChildren(...f.places.map((i, k) => {
        const b = bouton(i === null ? '' : f.etiquettes[i], () => { if (!fini && f.retirer(k)) { p.note(''); peindre() } }, `etiquette ${i === null ? 'libre' : k < f.tenues || fini ? 'tenue' : ''}`)
        b.dataset.place = String(k)
        if (i === null) b.setAttribute('aria-label', 'place vide')
        return b
      }))
      tas.replaceChildren(...f.etiquettes.map((t, i) => {
        const b = bouton(t, () => { if (!fini && f.poser(i)) { p.note(''); peindre() } }, 'etiquette')
        b.dataset.etiquette = String(i)
        b.classList.toggle('prise', f.posee(i))       // sa place reste vide dans le tas : rien ne saute
        b.disabled = f.posee(i) || fini
        return b
      }))
      if (fini) { valider.textContent = 'Continuer ▶'; tas.hidden = true }
    }
    peindre()
  })
}
