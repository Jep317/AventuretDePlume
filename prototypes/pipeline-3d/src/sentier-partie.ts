// La montée de la fête jouée seule (lot JF2, 24/12) : la partie que la page du sentier (sentier-jeu.html) fabrique pour
// commencer au pied du sentier du sommet. Même recette que les tests du moteur (fete.test.ts) : la vraie partie de robot du
// 22/12, la journée là-haut finie, à qui l'on donne les faits de l'essai (ou les vrais souvenirs de l'enfant), puis les
// préparatifs de la fête avancés sans être montrés (`avancerLaFete`), jusqu'au départ du cortège.
import { open } from '../../../src/adventure/noyau/actions'
import { repairGame } from '../../../src/adventure/noyau/etat'
import type { Etat, Valeur } from '../../../src/adventure/noyau/types'
import { avancerLaFete } from '../../../src/adventure/histoire/fete-partie'
import { sanitizeAdventure } from '../../../src/adventure/sauvegarde'
import laHaut from '../../../src/adventure/histoire/parties-types/la-haut/la-haut-2026-12-22.json?raw'
import { ctx, H, VOIES, type VoieNuit } from './nuit-partie'

export interface Montee {
  /** La voie du pont : elle dit qui porte les provisions et Barnabé. */
  voie: VoieNuit
  /** Chevrette s'est sauvée la nuit de la tempête : on la retrouve au deuxième carrefour. */
  chevrette: 'abri' | 'echappee'
  /** L'enfant avait deviné qui écrit en violet. */
  devine: boolean
}
export const SENTIER = 'montagne.sentier'

export const faitsDe = (m: Montee): Record<string, Valeur> => ({
  'riviere.voie': VOIES[m.voie],
  chevrette: m.chevrette === 'echappee' ? 'au-sommet' : 'clochette',
  'tempete.bilan.alpage': m.chevrette === 'echappee' ? 'abime' : 'protege',
  'mystere.devine': m.devine,
})

/** La partie au pied du sentier. `poser` : les vrais choix de l'enfant (souvenirs.reposer), par-dessus. */
export function partieDuSentier(m: Montee, poser: (e: Etat) => Etat = (e) => e): Etat {
  const base = repairGame(H, sanitizeAdventure(JSON.parse(laHaut)).parties.robot).etat
  const e = poser({ ...base, faits: { ...base.faits, ...faitsDe(m), 'guet.fait': true } })
  // Quoi qu'en dise le souvenir, la montée commence à son début : les préparatifs sont refaits sans être montrés.
  return avancerLaFete(H, open(H, { ...e, faits: { ...e.faits, 'guet.fait': true, 'fete.etape': 'a-venir', 'fete.cartons': 0, 'montee.carrefour': 0 } }, ctx), ctx, (x) => x.lieu === SENTIER)
}
