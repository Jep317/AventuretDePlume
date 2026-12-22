// Relancer l'enfant qui tourne en rond (règle de Jérémie, 22/12 : la direction et les choix sont toujours guidés).
//
// Pendant qu'une page attend un toucher, `relancer` compte le temps sans toucher. Passé le délai de la première relance,
// elle la fait dire ; puis la suivante, plus précise. Deux relances au plus par attente. Le compte repart à zéro à
// chaque toucher de l'enfant (même un toucher qui ne mène nulle part), et il ne court pas quand la page est occupée
// (une parole, une lecture de près, une marche). Rien ne brille et rien ne désigne : une relance est une parole.
//
// Le temps est réel (pas l'horloge de la page) : la page peut être lente sans que l'enfant attende plus.
// `#sans-relance` dans l'adresse les coupe toutes (robots qui veulent un déroulé sans paroles en plus).

export interface Relance {
  /** Secondes sans toucher depuis le début de l'attente, ou depuis la relance d'avant. */
  apres: number
  dire: () => Promise<void>
}

const COUPEES = /(^|[#&])sans-relance(&|$)/.test(typeof location === 'undefined' ? '' : location.hash)

/** Relancer pendant `attente` ; s'arrête dès qu'elle se résout. `occupe` : la page parle, lit ou marche. Rend de quoi
 *  remettre le compte à zéro à la main (un toucher que la page reçoit d'ailleurs, d'un cadre par exemple). */
export function relancer(attente: Promise<unknown>, relances: Relance[], occupe: () => boolean = () => false): () => void {
  if (COUPEES || !relances.length) return () => {}
  let depuis = performance.now()
  let rang = 0
  let enCours = false
  let fini = false
  const toucher = () => { depuis = performance.now() }
  addEventListener('pointerdown', toucher, true)
  const tic = setInterval(() => {
    if (fini || enCours) return
    if (rang >= relances.length) return arreter()
    if (occupe() || document.hidden) { depuis = performance.now(); return }
    if (performance.now() - depuis < relances[rang].apres * 1000) return
    enCours = true
    void relances[rang++].dire().finally(() => { enCours = false; depuis = performance.now() })
  }, 250)
  function arreter(): void {
    fini = true
    clearInterval(tic)
    removeEventListener('pointerdown', toucher, true)
  }
  void attente.finally(arreter)
  return toucher
}

/** Les délais proposés par défaut : 20 s, puis 25 s de plus. */
export const DELAIS = [20, 25] as const
