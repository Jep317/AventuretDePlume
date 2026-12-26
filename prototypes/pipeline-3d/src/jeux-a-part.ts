// Les jeux annexes qui ont leur page à eux (lot JA10 : src/annexe-page.ts) : ce que la page d'un lieu doit savoir pour y mener. Elle
// montre un bouton écrit (`boutonDuJeu`), ouvre le jeu (`jouerAPart`), et Plume en dit un mot au retour.
// Dans l'adresse d'une page de lieu, `#annexe=<id>` ouvre le jeu dès le début (la page de relecture).
import { SANS_ANNEXES } from './annexes'
import { BOUTON as COPEAU, REVENUE as DE_COPEAU } from './copeau.textes'
import { BOUTON as ECHO, REVENUE as DE_L_ECHO } from './echo-farceur.textes'
import { BOUTON as HALTE, REVENUE as DE_LA_HALTE } from './chef-de-halte.textes'
import { BOUTON as BAIN, REVENUE as DU_BAIN } from './heure-du-bain.textes'
import { ouvrirJeu } from './ouvrir-page'
import { respirer } from './proposer'
import { BOUTON as GRENIER, REVENUE as DU_GRENIER } from './vide-grenier.textes'

const JEUX = {
  'chef-de-halte': { titre: 'Le chef de halte', bouton: HALTE, revenue: DE_LA_HALTE },
  'vide-grenier': { titre: 'Le vide-grenier d’Augustin', bouton: GRENIER, revenue: DU_GRENIER },
  'heure-du-bain': { titre: 'L’heure du bain de Perle', bouton: BAIN, revenue: DU_BAIN },
  copeau: { titre: 'Que dit Copeau ?', bouton: COPEAU, revenue: DE_COPEAU },
  echo: { titre: 'L’écho farceur', bouton: ECHO, revenue: DE_L_ECHO, page: 'echo-farceur' },
} as const
export type JeuAPart = keyof typeof JEUX

/** Le bouton du jeu, parmi ceux du carrefour (rien pour les robots de l'histoire : `#sans-annexes`). */
export const boutonDuJeu = (id: JeuAPart, ouvert: boolean): { id: string; texte: string }[] => (ouvert && !SANS_ANNEXES ? [{ id: `annexe:${id}`, texte: JEUX[id].bouton }] : [])
export async function jouerAPart(id: JeuAPart, dire: (qui: string, texte: string) => Promise<unknown>): Promise<boolean> {
  const reussi = await ouvrirJeu(id, JEUX[id].titre, 'page' in JEUX[id] ? (JEUX[id] as { page: string }).page : id)
  respirer()
  if (reussi) await dire(JEUX[id].revenue.qui, JEUX[id].revenue.texte)
  return reussi
}
/** Le jeu demandé par l'adresse, s'il est de ceux-ci (une seule fois par page). */
let demande = new URLSearchParams(typeof location === 'undefined' ? '' : location.hash.slice(1)).get('annexe')
export function jeuDemande(id: JeuAPart): boolean {
  if (demande !== id) return false
  demande = null
  return true
}
