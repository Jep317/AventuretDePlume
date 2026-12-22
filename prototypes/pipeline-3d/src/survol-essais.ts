// Un ESSAI d'aménagement montré sur la carte à survoler, sans rien changer aux décors du jeu : seulement les objets qui bougent.
// La place de la gare (Jérémie, 22/12 : « gare devant avec le train qui passe derrière. Comme ça on a une vraie place un peu
// plus grande avec la gare d'un côté »). Une fois un essai retenu et mis dans les décors, l'enlever d'ici.
import type { EntreeDecor, P2 } from './survol-lieux'

const O = -Math.PI / 2, N = Math.PI
/** Où va un objet dans l'essai : sa place sur l'île et son lacet, ou `null` s'il s'en va. */
export type Bouge = { en: P2; lacet?: number } | null
/** Par décor : l'id de l'objet, ou « objet@x,z » (sa place dans le fichier du décor). */
const PLACE_GARE: Record<string, Record<string, Bouge>> = {
  train: {
    gare: { en: [-42, 5.2] },                                  // au sud de la voie, sa façade vers la place
    'quai.mirabou': { en: [-42, 0] },
    'panneau.mirabou': { en: [-45.2, -1.75] },
  },
  rue: {
    // l'est : la maison qui fermait la rue ferme la place
    'maison.sixieme': { en: [-32.6, 10.2], lacet: O }, 'boite.sixieme': { en: [-33.3, 9.6], lacet: O },
    'place_maison@7.9,7.1': { en: [-32.6, 6.6], lacet: O }, 'rue_maison_a@10.3,3.6': { en: [-32.6, 13.9], lacet: O },
    // le sud
    'rue_maison_c@4.8,2.4': { en: [-38.4, 15.3], lacet: N }, 'rue_maison_a@7.2,2.4': { en: [-36.2, 15.3], lacet: N }, 'rue_maison_b@7.9,5.1': { en: [-34.1, 15.3], lacet: N },
    // le milieu
    'village_arbre@13.2,1.4': { en: [-37, 10.6] }, 'quai_reverbere@8.15,1.6': { en: [-40.2, 13.4] }, 'quai_pot_fleurs@9.75,-0.75': { en: [-43.4, 6.7] },
    // là où sont maintenant la gare et le quai
    'rue_maison_a@9.3,7.6': null, 'rue_maison_b@11.5,7': null, 'rue_maison_b@13.6,7.4': null, 'rue_maison_c@13.4,-1.2': null,
  },
}
/** Le pavé de la place : ses bords sur l'île [x0, x1, z0, z1]. */
export const PAVE: [number, number, number, number] = [-46, -33, 5.8, 14.7]
export const PLACE_DE_LA_GARE: P2 = [-39.5, 10]
export const GARE_ESSAI: P2 = [-42, 5.2]
export function bouge(decor: string, e: EntreeDecor): Bouge | undefined {
  const d = PLACE_GARE[decor]
  if (!d) return undefined
  return e.id && e.id in d ? d[e.id] : d[`${e.objet}@${e.en?.join(',')}`]
}
/** Les objets que l'essai déplace (src/survol.test.ts vérifie qu'ils existent toujours dans les décors). */
export const DEPLACES = Object.entries(PLACE_GARE).flatMap(([decor, o]) => Object.keys(o).map((cle) => ({ decor, cle })))
