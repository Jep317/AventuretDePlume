// La sacoche à l'écran (commune) : les lettres qu'on peut donner ou montrer ici, chacune une enveloppe (un bouton) ;
// on en choisit une, puis on touche dans l'image à qui la donner (la tournée : les boîtes de la rue) ou où elle va
// (la rive est : le bras du poteau). Ce qui est écrit sur l'enveloppe (un nom, une adresse) vient des fiches, en
// lettres attachées ; sans écrit, un ✉️. Née dans la tournée (lot J), commune au deuxième usage (la rive est, lot JR).
// La page garde la lettre choisie et ce qui se touche ; ici, les boutons et leur forme (sacoche.css, la même partout).
// La largeur prise à l'écran est donnée au reste de la page (--sacoche, 0 si elle est cachée) : la flèche de la rue et la
// bulle s'écartent d'elle, quels que soient le nombre et la longueur des lettres.
import './sacoche.css'

/** Ce qui n'est pas une lettre : son image dans un rond, son nom dessous ; jamais une enveloppe (Jérémie, 24/12 : la
 *  pomme de Lucie, sur un papier crème, passait pour une lettre). */
/** Le poème bleu de Pépin : une feuille bleue pliée (et sa note de musique une fois signé). */
const papierBleu = (note: string) => `<svg viewBox="0 0 24 24" width="1em" height="1em"><path d="M5 3h10l4 4v14H5z" fill="#A9CBEA" stroke="#4C7FB0"/><path d="M15 3v4h4" fill="#D6E7F6" stroke="#4C7FB0"/><path d="M8 11h8M8 14h6" stroke="#2F5FA8" stroke-width="1.3"/>${note && `<text x="13" y="20" font-size="7" fill="#2F5FA8">${note}</text>`}</svg>`
const OBJETS: Record<string, { image: string; nom: string }> = {
  pomme: { image: '🍎', nom: 'la pomme' }, 'poeme-bleu': { image: papierBleu(''), nom: 'le poème' }, 'poeme-signe': { image: papierBleu('♪'), nom: 'le poème' },
}

const suivies = new WeakSet<HTMLElement>()
function suivre(el: HTMLElement): void {
  if (suivies.has(el)) return
  suivies.add(el)
  // 16 px de plus : l'enveloppe choisie sort de 8 px, et il reste un peu d'air.
  new ResizeObserver(() => document.documentElement.style.setProperty('--sacoche', el.offsetWidth ? `${el.offsetWidth + 16}px` : '0px')).observe(el)
}

/** Une longue adresse (textes moyens et longs) cacherait le décor : l'enveloppe montre qui, et tout le reste quand on la prend. */
const abreger = (t: string | undefined) => (t && t.length > 25 && t.includes(', ') ? `${t.split(', ')[0]}…` : t)

/** Remplit `el` (caché s'il n'y a rien) ; `adresse(l)` : une petite ligne d'imprimerie sous le nom (où l'apporter) ; `choisir(l)` est appelé au toucher d'une enveloppe. */
export function remplirSacoche(el: HTMLElement, lettres: string[], choisie: string | null, ecrit: (l: string) => string | undefined, choisir: (l: string) => void, adresse?: (l: string) => string | undefined): void {
  suivre(el)
  el.hidden = !lettres.length
  el.replaceChildren(...lettres.map((l) => {
    const b = document.createElement('button')
    b.className = 'enveloppe' + (l === choisie ? ' choisie' : '')
    b.dataset.lettre = l
    const objet = OBJETS[l]
    if (objet) {
      b.classList.add('objet')
      b.innerHTML = `<span class="image">${objet.image}</span><small class="nom">${objet.nom}</small>`
      b.onclick = () => choisir(l)
      return b
    }
    const t = l === choisie ? ecrit(l) : abreger(ecrit(l)), ou = t && adresse?.(l)
    b.innerHTML = t ? `<span class="attachee">${t.replace(/</g, '&lt;')}</span>` : '<span>✉️</span>'
    // Une lettre qui descend (p, g) ou un accent sur une capitale : plus de place, pour ne pas toucher l'adresse.
    if (ou && /[gjpqyÀÉÈ]/.test(t)) b.firstElementChild!.classList.add('haute')
    if (ou && /[gjpqy]/.test(t) && !/[ÀÉÈ]/.test(t)) b.firstElementChild!.classList.add('basse')
    if (ou) { const a = document.createElement('small'); a.className = 'adresse'; a.textContent = ou; b.append(a) }
    b.onclick = () => choisir(l)
    return b
  }))
}
