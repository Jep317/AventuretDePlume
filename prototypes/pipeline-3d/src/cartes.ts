// Choisir une carte en la lisant (commun aux jeux annexes) : quelques cartes écrites ; en toucher une, c'est la prendre (rien à
// valider ensuite : Jérémie, 26/12), et le 🔊 de chacune la lit avec Plume. Aucune n'est désignée. Né au mot doux (jeu 27),
// rendu commun au deuxième usage (le théâtre, jeu 2).
// Avec `plus` (le cahier du théâtre) : plusieurs choses à faire d'une carte ; là, on la touche, puis on prend un bouton.
// Avec `image` : une image à regarder à côté des cartes (la gazette et l'album du Capitaine, jeux 5 et 17). Là, un texte peut
// être faux : `ecartees` met de côté ceux déjà essayés, `note` écrit l'aide de Plume. Le jeu juge, pas ce panneau.
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'

interface OptionsCartes<T extends { id: string; texte: string }> {
  titre: string
  cartes: readonly T[]
  /** La classe du panneau et celle d'une carte (panneau.css). */
  classe: string
  classeCarte: string
  /** Plusieurs choses à faire de la carte touchée : le bouton vert qui la prend, et les autres (« Ma préférée »). */
  plus?: { prendre: string; autres: { texte: string; faire: (c: T) => void }[] }
  /** Ce qui s'ajoute dans une carte (un sous-titre, un dessin). */
  orner?: (c: T, b: HTMLButtonElement) => void
  /** Lire en voix lente avec Plume : chaque carte a son 🔊. */
  lireEnsemble?: (texte: string) => void
  dire?: Dire
  /** Une image à regarder, à côté des cartes. */
  image?: { url: string; nom: string }
  /** Les cartes déjà essayées, qui ne se prennent plus. */
  ecartees?: readonly string[]
  /** Une aide écrite sous les cartes. */
  note?: string
}
/** Le temps de voir la carte s'allumer sous le doigt (et un double toucher ne tombe pas sur la suite). */
const VUE = 300
/** Une carte et son 🔊 : la toucher la choisit, le 🔊 la fait lire avec Plume. */
export function carteALire(carte: HTMLButtonElement, lire?: () => void): HTMLElement {
  const e = element('div', 'carte-et-son')
  e.append(carte)
  if (lire) {
    const son = bouton('🔊', lire, 'carte-son')
    son.setAttribute('aria-label', 'Lire avec Plume')
    e.append(son)
  }
  return e
}
/** Rend la carte prise, ou null si l'enfant a arrêté. */
export function choisirCarte<T extends { id: string; texte: string }>(o: OptionsCartes<T>): Promise<T | null> {
  let choisie: T | null = null
  return new Promise((rendre) => {
    const finir = (c: T | null) => { p.fermer(); rendre(c) }
    const p = ouvrirPanneau({ titre: o.titre, classe: o.classe, dire: o.dire, arreter: () => finir(null) })
    const tas = element('div', 'cartes'), boutons = element('div', 'annexe-boutons')
    const actions = o.plus ? [...o.plus.autres.map((x) => bouton(x.texte, () => { if (choisie) { x.faire(choisie); peindre() } })), bouton(o.plus.prendre, () => finir(choisie), 'vert')] : []
    for (const a of actions) a.disabled = true
    const cartes = o.cartes.map((c) => {
      const b = bouton('', () => {
        if (choisie && !o.plus) return
        choisie = c
        cartes.forEach((x) => x.b.classList.toggle('choisi', x.b === b))
        for (const a of actions) a.disabled = false
        if (!o.plus) setTimeout(() => { if (p.boite.isConnected) finir(c) }, VUE)
      }, o.classeCarte)
      b.disabled = !!o.ecartees?.includes(c.id)
      b.dataset.mot = c.id
      return { c, b }
    })
    function peindre(): void { for (const { c, b } of cartes) { b.textContent = c.texte; o.orner?.(c, b) } }
    peindre()
    const lire = o.lireEnsemble
    tas.append(...cartes.map(({ c, b }) => carteALire(b, lire && (() => lire(c.texte)))))
    boutons.append(...actions)
    boutons.hidden = !actions.length
    if (o.image) {
      const vue = element('div', 'image-a-lire'), droite = element('div', 'a-cote')
      vue.style.backgroundImage = `url("${o.image.url}")`
      vue.setAttribute('role', 'img')
      vue.setAttribute('aria-label', o.image.nom)
      p.boite.classList.add('avec-image')
      droite.append(tas, boutons)
      p.corps.append(vue, droite)
    } else p.corps.append(tas, boutons)
    if (o.note) p.note(o.note)
  })
}
