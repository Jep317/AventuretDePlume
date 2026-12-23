// Les ronds du bas à gauche (la maison, la musique, le plein écran) sont à la page qui enchaîne (jouer.html, #outils) ; les
// boutons d'un tableau se rangent à leur droite. Sur un téléphone à encoche, le bord sûr (safe-area-inset) n'est connu que
// de cette page, pas du cadre du tableau : le bouton du mot de Margot montait sur le plein écran (Jérémie, 23/12). On
// MESURE donc les ronds, et on donne la place libre à la page : `--coin` (tri.css, nuit.css, boutons.ts), et `--coin-haut`,
// leur hauteur depuis le bas.
export function suivreLeCoin(): void {
  let ronds: HTMLElement | null = null
  try { ronds = parent !== window ? parent.document.querySelector<HTMLElement>('#outils') : null } catch { /* une autre adresse (file://) */ }
  if (!ronds) return
  const el = ronds
  // offsetLeft, pas getBoundingClientRect : un téléphone tenu debout voit la page couchée d'un quart de tour (#tout).
  const mesurer = () => {
    if (!el.offsetWidth) return
    const place = el.offsetLeft + el.offsetWidth + 8
    document.documentElement.style.setProperty('--coin', `${place}px`)
    document.documentElement.style.setProperty('--coin-haut', `${innerHeight - el.offsetTop + 8}px`)
  }
  new ResizeObserver(mesurer).observe(el)
  addEventListener('resize', mesurer)
  mesurer()
}
