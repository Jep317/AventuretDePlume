// Relancer l'enfant qui ne touche rien devant la lettre par terre ou devant le tableau d'enquête (enquete.html dans le cadre
// d'une page du moteur : nuit.ts le matin, montagne.ts le soir). La phrase est écrite ici, et non reprise de la dernière
// consigne : une partie reprise ou un essai direct n'en a encore entendu aucune, et la page restait muette.
import { DELAIS, relancer } from './relance'
import { RELANCES_DU_TABLEAU } from './tableau.textes'

interface Page {
  dire: (qui: string, texte: string) => Promise<void>
  /** La page parle : le compte attend. */
  occupee: () => boolean
  vite: boolean
}

/** Attend le geste de l'enfant en le relançant (deux fois au plus) ; un toucher ou une lecture de près remet le compte à zéro. */
export async function avecRelanceDuTableau<T>(geste: Promise<T>, quoi: keyof typeof RELANCES_DU_TABLEAU, page: Page): Promise<T> {
  const { qui, texte } = RELANCES_DU_TABLEAU[quoi]
  // Les touchers tombent dans le cadre du lieu montré : la page du moteur ne les reçoit pas.
  const lieu = document.querySelector<HTMLIFrameElement>('#scene iframe:not(.dort)')?.contentWindow
  const lit = () => lieu?.document.querySelector<HTMLElement>('#lecture-pres')?.hidden === false
  const remettreAZero = relancer(geste, DELAIS.map((d) => ({ apres: page.vite ? 4 : d, dire: () => page.dire(qui, texte) })), () => page.occupee() || lit())
  lieu?.addEventListener('pointerdown', remettreAZero, true)
  try { return await geste } finally { lieu?.removeEventListener('pointerdown', remettreAZero, true) }
}
