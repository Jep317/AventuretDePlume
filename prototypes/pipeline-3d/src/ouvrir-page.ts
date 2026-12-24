// Ouvrir une autre page de l'aventure par-dessus celle-ci, puis revenir (né avec le petit train, src/prendre-train.ts ; rendu
// commun au deuxième usage, les jeux annexes du lot JA10). La page qui appelle s'endort (rendu.ts : elle ne dessine plus) et
// garde son moteur ; la page ouverte dit qu'elle a fini par un message, que `lire` reconnaît.

/** Endort cette page et celles qu'elle montre dans un cadre (montagne.html) ; rend ce qu'il faudra réveiller. */
function endormir(): HTMLElement[] {
  const h = [document.documentElement]
  for (const c of Array.from(document.querySelectorAll('iframe'))) try { if (c.contentDocument) h.push(c.contentDocument.documentElement) } catch { /* une page d'ailleurs */ }
  const eveillees = h.filter((x) => !x.dataset.dort)
  for (const x of eveillees) x.dataset.dort = '1'
  return eveillees
}

export function ouvrirPage<T>(o: { id: string; titre: string; adresse: string; lire: (message: unknown) => T | undefined }): Promise<T> {
  const c = document.createElement('iframe')
  c.id = o.id
  c.allow = 'autoplay; fullscreen'
  c.title = o.titre
  Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', border: '0', zIndex: '50', background: '#cfe7f3' })
  c.src = o.adresse
  const endormies = endormir()
  document.body.append(c)
  return new Promise((ok) => {
    addEventListener('message', function ecoute(e) {
      const r = e.source === c.contentWindow ? o.lire(e.data) : undefined
      if (r === undefined) return
      removeEventListener('message', ecoute)
      for (const h of endormies) delete h.dataset.dort
      c.remove()
      ok(r)
    })
  })
}

/** Un jeu annexe qui a sa page à lui (`<page>.html`, src/annexe-page.ts) ; rend vrai s'il est réussi, faux si l'enfant a arrêté. */
export function ouvrirJeu(id: string, titre: string, page = id): Promise<boolean> {
  const p = new URLSearchParams(location.hash.slice(1))
  return ouvrirPage({
    id: 'cadre-jeu', titre, adresse: `${page}.html#cadre${p.has('vite') ? '&vite' : ''}${p.has('muet') ? '&muet' : ''}`,
    lire: (m) => { const x = m as { annexe?: string; reussi?: boolean } | null; return x?.annexe === id ? !!x.reussi : undefined },
  })
}
