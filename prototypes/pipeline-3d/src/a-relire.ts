// Rappeler qu'un texte se relit (Jérémie, 23/12 : « il regarde les planches, mais il ne sait pas forcément qu'il y a un
// bouton pour revenir à la notice »). Commun au mot de Margot (la tournée), à la notice du pont et aux papiers du barrage.
//   - De temps en temps, tant que l'enfant cherche, Plume dit qu'on peut relire, et le bouton du texte s'allume. On désigne
//     le bouton, jamais la réponse.
//   - Le temps compté est celui où l'enfant a la main et où personne ne parle ; ses touchers ne le remettent pas à zéro
//     (celui qui se trompe sans relire est justement celui qu'on aide). Mais le rappel attend un vrai silence : il ne coupe
//     ni une consigne ni un geste. Relire remet tout à zéro.
//   - Le temps est réel, comme dans relance.ts. `#sans-relance` et `#calme` (robots) le coupent ; `#rappel=3` : le premier
//     au bout de 3 s (essais).
import './a-relire.css'

const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.hash.slice(1))
const COUPE = params.has('sans-relance') || params.has('calme')
/** Secondes à chercher avant le premier rappel, puis entre deux ; silence qu'il faut avant de parler ; halo après la parole. */
export const PREMIER = Number(params.get('rappel')) || 25, ENSUITE = 70
const SILENCE = Math.min(6, PREMIER), HALO = 6

export class ARelire {
  private cherche = 0
  private silence = 0
  private attente = PREMIER
  private avant = performance.now()
  private enCours = false
  private fin: ReturnType<typeof setTimeout> | undefined

  constructor(readonly bouton: HTMLElement) {
    addEventListener('pointerdown', () => { this.silence = 0 }, true)
  }

  get allume(): boolean { return this.bouton.classList.contains('a-relire') }
  allumer(): void { clearTimeout(this.fin); this.bouton.classList.add('a-relire') }
  eteindre(): void { clearTimeout(this.fin); this.bouton.classList.remove('a-relire') }

  /** Le texte est ouvert (ou un autre prend sa place) : on repart de zéro. */
  lu(): void { this.eteindre(); this.cherche = this.silence = 0; this.attente = PREMIER }

  /** À chaque image. `cherche` : l'enfant a la main et ce texte l'aide ; `calme` : personne ne parle, rien n'est ouvert. */
  image(cherche: boolean, calme: boolean, dire: () => Promise<unknown>): void {
    const t = performance.now(), dt = Math.min(1, (t - this.avant) / 1000)
    this.avant = t
    if (COUPE || this.enCours || this.bouton.hidden) return
    if (!cherche || !calme) { this.silence = 0; return }
    this.cherche += dt
    this.silence += dt
    if (this.cherche < this.attente || this.silence < SILENCE) return
    this.cherche = 0
    this.attente = ENSUITE
    this.enCours = true
    this.allumer()
    void dire().finally(() => { this.enCours = false; if (this.allume) this.fin = setTimeout(() => this.eteindre(), HALO * 1000) })
  }
}
