// Dire une réplique, de la même façon dans toutes les pages : la bulle et la voix ensemble, un court silence, puis la bulle se ferme.
// Deux règles y sont tenues une fois pour toutes : une réplique que l'enfant a passée ne se montre pas, et une réplique coupée par la
// suivante n'efface pas la bulle de l'autre.
import { ecrireBulle } from './page'
import type { Voix } from './voix'

export interface MiseEnBouche {
  voix: Voix
  nomDe(id: string): string
  noter(s: string): void
  attendre(s: number): Promise<void>
  /** Le silence après la réplique (secondes). */
  silence: number
  /** La réplique s'écrit, que l'enfant la passe ou non. */
  annonce?(qui: string, texte: string, consigne: boolean): void
  /** Celui qui parle s'anime. */
  commence?(qui: string, geste?: string): void
  /** Il a fini (sauf si une autre réplique a déjà pris sa place). */
  finit?(): void
}
export type Dire = (qui: string, texte: string, consigne?: boolean, geste?: string) => Promise<void>

export function preparerDire(m: MiseEnBouche): Dire {
  let bulles = 0
  return async (qui, texte, consigne = false, geste) => {
    if (m.voix.occupee && !(await m.voix.place())) return
    const moi = ++bulles
    ecrireBulle(m.nomDe(qui), texte)
    m.noter(`${m.nomDe(qui)} : ${texte}`)
    m.annonce?.(qui, texte, consigne)
    if (m.voix.saute(qui, texte, consigne)) return ecrireBulle(null)
    m.commence?.(qui, geste)
    await m.voix.dire(qui, texte, { consigne })
    await m.attendre(m.silence)
    if (moi !== bulles) return
    m.finit?.()
    ecrireBulle(null)
  }
}
