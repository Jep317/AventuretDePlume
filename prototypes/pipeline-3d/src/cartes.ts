// Choisir une carte en la lisant (commun aux jeux annexes) : quelques cartes écrites, on en touche une, on peut la faire
// lire avec Plume, puis on la prend. Aucune n'est fausse, aucune n'est désignée. Né au mot doux (jeu 27), rendu commun au
// deuxième usage (le théâtre, jeu 2).
// Avec `image` : une image à regarder à côté des cartes (la gazette et l'album du Capitaine, jeux 5 et 17). Là, un texte peut
// être faux : `ecartees` met de côté ceux déjà essayés, `note` écrit l'aide de Plume. Le jeu juge, pas ce panneau.
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'

export interface OptionsCartes<T extends { id: string; texte: string }> {
  titre: string
  cartes: readonly T[]
  /** Le bouton vert. */
  prendre: string
  /** La classe du panneau et celle d'une carte (panneau.css). */
  classe: string
  classeCarte: string
  /** D'autres boutons pour la carte choisie (« Ma préférée »), à côté du vert. */
  plus?: { texte: string; faire: (c: T) => void }[]
  /** Ce qui s'ajoute dans une carte (un sous-titre, un dessin). */
  orner?: (c: T, b: HTMLButtonElement) => void
  /** Lire en voix lente avec Plume la carte choisie. */
  lireEnsemble?: (texte: string) => void
  dire?: Dire
  /** Une image à regarder, à côté des cartes. */
  image?: { url: string; nom: string }
  /** Les cartes déjà essayées, qui ne se prennent plus. */
  ecartees?: readonly string[]
  /** Une aide écrite sous les cartes. */
  note?: string
}
/** Rend la carte prise, ou null si l'enfant a arrêté. */
export function choisirCarte<T extends { id: string; texte: string }>(o: OptionsCartes<T>): Promise<T | null> {
  let choisie: T | null = null
  return new Promise((rendre) => {
    const finir = (c: T | null) => { p.fermer(); rendre(c) }
    const p = ouvrirPanneau({ titre: o.titre, classe: o.classe, dire: o.dire, arreter: () => finir(null) })
    const tas = element('div', 'cartes'), boutons = element('div', 'annexe-boutons')
    const actions = [
      ...(o.lireEnsemble ? [bouton('Lire avec Plume', () => { if (choisie) o.lireEnsemble!(choisie.texte) })] : []),
      ...(o.plus ?? []).map((x) => bouton(x.texte, () => { if (choisie) { x.faire(choisie); peindre() } })),
      bouton(o.prendre, () => finir(choisie), 'vert'),
    ]
    for (const a of actions) a.disabled = true
    const cartes = o.cartes.map((c) => {
      const b = bouton('', () => {
        choisie = c
        cartes.forEach((x) => x.b.classList.toggle('choisi', x.b === b))
        for (const a of actions) a.disabled = false
      }, o.classeCarte)
      b.disabled = !!o.ecartees?.includes(c.id)
      b.dataset.mot = c.id
      return { c, b }
    })
    function peindre(): void { for (const { c, b } of cartes) { b.textContent = c.texte; o.orner?.(c, b) } }
    peindre()
    tas.append(...cartes.map((x) => x.b))
    boutons.append(...actions)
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
