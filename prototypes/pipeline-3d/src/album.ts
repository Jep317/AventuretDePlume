// L'album de timbres de Barnabé (lot JA0) : le fil commun des jeux annexes. Une page par lieu, 28 places ; un timbre
// gagné s'y voit en couleurs, les autres places montrent l'ombre du dessin, et disent où chercher quand on les touche
// (écrit : l'enfant le lit). L'album montre ce qui reste à découvrir, sans rien demander.
//   - `gagnerTimbre` : la fin d'un jeu réussi (registre, puis le timbre en grand la première fois) ;
//   - `ouvrirAlbum` : l'album, à la page voulue ;
//   - `PRESENTATION` (annexes.textes.ts) : ce que dit Barnabé la première fois (une fois pour toutes : annexes.vu('album')).
import { annexes, disponible, jeuDe, JEUX, PAGES, type JeuAnnexe } from './annexes'
import { AUTRE_TIMBRE, TIMBRE_GAGNE } from './annexes.textes'
import { bouton, element, ouvrirPanneau, type Dire } from './panneau'
import { aLeSouvenir, dessinSouvenir, monPassage } from './passages'
import { timbre } from './timbres'

export const VU_ALBUM = 'album'
/** Fin d'un jeu réussi : le registre le retient ; la première fois, le timbre se montre en grand. Rend vrai s'il est neuf. */
export async function gagnerTimbre(id: string, dire: Dire): Promise<boolean> {
  const deja = annexes.vu(VU_ALBUM)
  if (!annexes.reussir(id)) return false
  await new Promise<void>((fini) => {
    const fermer = () => { p.fermer(); fini() }
    const p = ouvrirPanneau({ titre: 'Tu gagnes un timbre !', classe: 'gagne', dire })
    const img = element('div')
    img.innerHTML = timbre(id)
    p.corps.append(img, element('p', 'annexe-titre', jeuDe(id).titre), bouton('Continuer ▶', fermer, 'vert'))
    const r = deja ? AUTRE_TIMBRE : TIMBRE_GAGNE
    p.note(r.texte)
    void p.dire([r.qui, r.texte])
  })
  return true
}

/** Ouvre l'album (à la page du dernier timbre gagné, ou à celle demandée) ; rendu quand l'enfant le ferme. */
export function ouvrirAlbum(o: { page?: string } = {}): Promise<void> {
  const gagnes = annexes.timbres()
  const voulue = o.page ?? (gagnes.length ? jeuDe(gagnes.at(-1)!).page : PAGES[0].id)
  let k = Math.max(0, PAGES.findIndex((x) => x.id === voulue))
  return new Promise((rendre) => {
    const fermer = () => { p.fermer(); rendre() }
    const p = ouvrirPanneau({ titre: 'L’album de Barnabé', classe: 'album', sortie: '◀ Fermer', arreter: fermer })
    const page = element('div', 'album-page'), pied = element('div', 'album-pages'), nom = element('p')
    const avant = bouton('◀', () => { k--; peindre() }), apres = bouton('▶', () => { k++; peindre() })
    avant.setAttribute('aria-label', 'Page d’avant')
    apres.setAttribute('aria-label', 'Page d’après')
    pied.append(avant, nom, apres)
    const lieu = element('p', 'annexe-titre')
    p.corps.append(lieu, page, pied)
    function place(j: JeuAnnexe): HTMLButtonElement {
      const a = gagnes.includes(j.id)
      const b = bouton('', () => p.note(a ? j.titre : disponible(j.id) ? j.ou : 'Ce timbre arrivera bientôt.'), 'place-timbre')
      b.dataset.timbre = j.id
      b.innerHTML = timbre(j.id, a)
      b.append(element('span', '', a ? j.titre : '?'))
      if (!a) b.setAttribute('aria-label', 'Place vide')
      return b
    }
    /** Le souvenir du passage de la mascotte qui joue (src/passages.ts), à la page de son lieu. */
    function placeSouvenir(): HTMLButtonElement[] {
      const s = monPassage()?.souvenir, a = aLeSouvenir()
      if (s?.page !== PAGES[k].id) return []
      const b = bouton('', () => p.note(a ? s.titre : s.ou), 'place-timbre')
      b.dataset.souvenir = a ? 'oui' : 'non'
      b.innerHTML = dessinSouvenir(s, a)
      b.append(element('span', '', a ? s.titre : '?'))
      if (!a) b.setAttribute('aria-label', 'Souvenir à trouver')
      return [b]
    }
    function peindre(): void {
      const x = PAGES[k]
      p.boite.dataset.page = x.id
      lieu.textContent = x.titre
      const jeux = JEUX.filter((j) => j.page === x.id)
      const places = [...jeux.map(place), ...placeSouvenir()]
      page.classList.toggle('quatre', places.length === 4)
      page.replaceChildren(...places)
      nom.textContent = `Page ${k + 1} sur ${PAGES.length}`
      avant.disabled = k === 0
      apres.disabled = k === PAGES.length - 1
      p.note('')
    }
    peindre()
  })
}
