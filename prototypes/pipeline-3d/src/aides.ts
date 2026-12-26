// Les aides en trois temps après une erreur, communes à tous les défis de l'histoire (Jérémie, 26/12 : la même phrase revenait
// à chaque erreur) :
//   1. la réplique des fiches : relire ;
//   2. un ou deux indices dits à voix haute, qui ne désignent rien (src/aides.textes.ts) ;
//   3. « On relit ensemble ! » : la page rouvre l'écrit, avec son bouton « Lire avec Plume » (`relire`).
// Ensuite on reprend à 2 : jamais deux fois de suite la même phrase, et l'enfant fait toujours le dernier geste.
// Le compte est tenu ici, pas dans le moteur : les pages quittent le moment après une erreur (`leave`), ce qui remet le sien à
// zéro. Il repart de zéro dès que l'enfant réussit.
import * as T from './aides.textes'
import type { Aide } from './aides.textes'

/** Par défi des fiches. Un défi absent garde toujours sa réplique. */
export const AIDES: Record<string, readonly Aide[]> = {
  'notice-du-pont': [...T.PLANCHES, T.ENSEMBLE],
  'liste-des-fagots': [...T.FAGOTS, T.ENSEMBLE],
  'plan-du-barrage': [...T.PLAN_DU_BARRAGE, T.ENSEMBLE],
  'petit-barrage': [...T.PLAN_DE_FIRMIN, T.ENSEMBLE],
  'pont-des-pietons': [...T.PLAN_D_AUGUSTIN, T.ENSEMBLE],
  'mot-de-la-porte': [...T.REVEIL, T.ENSEMBLE],
  'mot-d-hector': [...T.MONTRE, T.ENSEMBLE],
  'mise-a-l-heure': [...T.MONTRE, T.ENSEMBLE],
  'roues-en-bois': [...T.ROUES, T.ENSEMBLE],
  'colis-de-la-gare': [...T.COLIS, T.ENSEMBLE],
  'catalogue-de-la-gare': [...T.PRIX, T.ENSEMBLE],
  'notice-de-l-horloge': [...T.REMONTAGE, T.ENSEMBLE],
  // L'écrit est déjà sous les yeux (l'enveloppe de la sacoche, le message de Margot) : pas de relecture à rouvrir.
  'poteau-de-l-est': T.POTEAU,
  'nouvelle.port': T.MESSAGE, 'nouvelle.boulangerie': T.MESSAGE, 'nouvelle.riviere': T.MESSAGE,
}

/** Ce qu'on dit à la énième erreur (1 : la première) ; `base` : la réplique des fiches. */
export function aideDe(suite: readonly Aide[] | undefined, n: number, base: Aide): Aide {
  if (n <= 1 || !suite?.length) return base
  // Sans relecture ensemble, la réplique des fiches revient dans le tour.
  const tour = suite.includes(T.ENSEMBLE) ? suite : [...suite, base]
  return tour[(n - 2) % tour.length]
}

export class Aides {
  private readonly erreurs = new Map<string, number>()
  constructor(private readonly table: Record<string, readonly Aide[]> = AIDES) {}

  /** L'enfant s'est trompé à ce défi : ce qu'on dit cette fois, et s'il faut ensuite rouvrir l'écrit. */
  erreur(defi: string, base: Aide): { qui: string; texte: string; relire: boolean } {
    const n = (this.erreurs.get(defi) ?? 0) + 1
    this.erreurs.set(defi, n)
    const a = aideDe(this.table[defi], n, base)
    return { qui: a.qui, texte: a.texte, relire: a === T.ENSEMBLE }
  }
  reussi(defi: string): void { this.erreurs.delete(defi) }
}
