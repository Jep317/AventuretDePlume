// Comparer deux ÉCRITURES sans que le papier réponde à la place de l'enfant (Jérémie, 24/12 : bords et couleurs, « pas un trop
// gros indice j'espère »). La lettre violette a un bord violet, le poème un papier bleu : on répondait à la couleur.
// Pendant la comparaison, chaque écrit passe donc sur la même feuille : même taille, sans bord ni dessin, même encre. Il ne
// reste que la main : la taille des lettres (`Style.haut`), attachées ou détachées, et les mots. Au retour, le papier d'avant.
import { Vector3, type WebGLRenderer } from 'three'
import type { AComparer } from './comparer'
import { plaque, poser } from './etiquette'
import { POLICES, type Style } from './lire'
import type { Objet } from './tableau'

/** La feuille commune (m) : les proportions d'un emplacement, et la place de trois lignes de grosses lettres. */
export const FEUILLE = { largeur: 0.13, hauteur: 0.108, encre: '#2A1E14', fond: '#F6EFDC' }

/** Un écrit à comparer (src/comparer.ts) : l'étiquette `nom` dit de quel côté du papier on lit. L'encre du `Style` est ignorée. */
export function ecritAComparer(renderer: WebGLRenderer, o: Objet, nom: string, texte: string, s: Style, lignes = 5): AComparer {
  const e = o.fiche.etiquettes?.find((x) => x.nom === nom)
  if (!e) throw new Error(`« ${o.id} » n'a pas d'étiquette « ${nom} ».`)
  const F = FEUILLE
  const feuille = poser(plaque(renderer, texte, POLICES[s.ecriture], F.largeur, F.hauteur, F.encre, F.fond, lignes, undefined, [], false, s.haut), { ...e, largeur: F.largeur, hauteur: F.hauteur })
  let caches: typeof o.racine.children = []
  return {
    id: o.id, racine: o.racine, profondeur: 0,
    face: { centre: feuille.position.clone(), normale: new Vector3(...e.normale).normalize(), haut: new Vector3(...(e.haut ?? [0, 1, 0])).normalize(), largeur: F.largeur, hauteur: F.hauteur },
    changer(compare) {
      if (compare) {
        caches = o.racine.children.filter((x) => x.visible)
        for (const x of caches) x.visible = false
        o.racine.add(feuille)
      } else {
        o.racine.remove(feuille)
        for (const x of caches) x.visible = true
        caches = []
      }
    },
  }
}
