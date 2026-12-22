// La sacoche à l'écran (commune) : les lettres qu'on peut donner ou montrer ici, chacune une enveloppe (un bouton) ;
// on en choisit une, puis on touche dans l'image à qui la donner (la tournée : les boîtes de la rue) ou où elle va
// (la rive est : le bras du poteau). Ce qui est écrit sur l'enveloppe (un nom, une adresse) vient des fiches, en
// lettres attachées ; sans écrit, un ✉️. Née dans la tournée (lot J), commune au deuxième usage (la rive est, lot JR).
// La page garde la lettre choisie et ce qui se touche ; ici, seulement les boutons.

/** Remplit `el` (caché s'il n'y a rien) ; `choisir(l)` est appelé au toucher d'une enveloppe. */
export function remplirSacoche(el: HTMLElement, lettres: string[], choisie: string | null, ecrit: (l: string) => string | undefined, choisir: (l: string) => void): void {
  el.hidden = !lettres.length
  el.replaceChildren(...lettres.map((l) => {
    const b = document.createElement('button')
    b.className = 'enveloppe' + (l === choisie ? ' choisie' : '')
    b.dataset.lettre = l
    const t = ecrit(l)
    b.innerHTML = t ? `<span class="attachee">${t.replace(/</g, '&lt;')}</span>` : '<span>✉️</span>'
    b.onclick = () => choisir(l)
    return b
  }))
}
