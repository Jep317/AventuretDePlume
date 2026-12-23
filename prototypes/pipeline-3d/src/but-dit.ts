// Quand redire à l'enfant où aller (Jérémie, 23/12 : « c'est dit très souvent à la suite, attends pour voir si l'enfant
// connaît la direction et n'a pas besoin d'aide »). La page sait QUEL est le but (BUTS_PROLOGUE) ; ici, seulement QUAND
// le dire :
//   - une étape nouvelle (`etape` : la même d'un lieu à l'autre) se dit tout de suite, une fois ;
//   - ensuite, silence tant qu'il avance, dans tous les lieux ; il s'arrête : elle se redit (DELAIS de relance.ts) ;
//   - il a pris un autre chemin que celui du but : elle se redit plus tôt (DETOUR) ; au troisième détour, dès l'arrivée ;
//   - ce qui a été redit dans un lieu ne recommence pas au toucher suivant : la relance continue où elle en était, puis
//     s'espace (ENCORE). Elle repart de zéro dans un autre lieu, ou à une autre étape.

import { DELAIS, type Relance } from './relance'

/** Secondes sans toucher après un détour ; puis quand tout a déjà été redit dans ce lieu. */
export const DETOUR = 10, ENCORE = 60
const DETOURS = 3

export class ButDit {
  private dites = new Set<string>()
  private etape: string | null = null
  private detours = 0
  private detour = false
  private rang = 0

  vider(): void { this.dites.clear(); this.etape = null; this.detours = 0; this.detour = false; this.rang = 0 }

  /** L'enfant change de lieu ; `attendu` : le lieu où menait le but (absent ou vide : le but n'en montrait aucun). */
  deplacer(lieu: string, attendu?: string): void {
    this.rang = 0
    this.detour = !!attendu && attendu !== lieu
    if (attendu !== lieu) this.detours++
  }

  /** Le but de ce lieu est-il à dire maintenant ? `geste` : l'enfant vient de faire quelque chose (sinon, il arrive). */
  aDire(etape: string, geste = false): boolean {
    const change = etape !== this.etape
    this.etape = etape
    if (change) this.rang = 0
    return !this.dites.has(etape) || (geste && change) || this.detours >= DETOURS
  }

  /** Le but vient d'être dit. */
  dit(etape: string): void {
    this.dites.add(etape)
    this.etape = etape
    this.detours = 0
    this.detour = false
  }

  /** Les relances d'une attente : le but, puis les aides (sans aide : le but encore) ; celles déjà dites ici sont passées. */
  relances(but: () => Promise<void>, aides: (() => Promise<void>)[] = []): Relance[] {
    const suite = [but, ...(aides.length ? aides : [but])]
    const compter = (dire: () => Promise<void>) => () => { this.rang++; return dire() }
    if (this.rang >= suite.length) return [{ apres: ENCORE, dire: but }]
    return suite.map((dire, i) => ({ apres: i ? DELAIS[1] : this.detour ? DETOUR : DELAIS[0], dire: compter(dire) })).slice(this.rang)
  }
}
