// La partie des préparatifs de la fête (lot JF1, 24/12) : la page commence le lendemain de la nuit de guet, un matin, à la
// poste. Même recette que les tests du moteur (src/adventure/histoire/fete.test.ts) : une vraie partie, la journée
// « Là-haut » finie, sur laquelle on pose ce que la fête lit : le souvenir de la partie (src/souvenirs.ts) quand la page est
// enchaînée, sinon ce que dit l'adresse (pour essayer chaque fête). Sans écran.
import { open } from '../../../src/adventure/noyau/actions'
import { repairGame } from '../../../src/adventure/noyau/etat'
import type { Contexte, Etat, Valeur } from '../../../src/adventure/noyau/types'
import { avancerLaFete } from '../../../src/adventure/histoire/fete-partie'
import { sanitizeAdventure } from '../../../src/adventure/sauvegarde'
import laHaut from '../../../src/adventure/histoire/parties-types/la-haut/la-haut-2026-12-22.json?raw'
import { ctx as CTX, H, VOIES, type VoieNuit } from './nuit-partie'

/** Ce que la fête lit d'avant, remis à son départ : la partie type a fait ses propres choix. */
const REMISE: Record<string, Valeur> = {
  'riviere.voie': 'aucune', 'tempete.bilan.observatoire': 'aucun', 'fete.lumiere': 'aucune', 'tempete.bilan.remise': 'aucun', 'tempete.bilan.alpage': 'aucun',
  chevrette: 'aucune', 'gisele.promet-le-lait': false, 'rosalie.a-retrouve-sa-recette': false, 'mystere.devine': false, 'mystere.resolu': false,
  'secret.barnabe': false, 'rosalie.tarte-offerte': false, 'pepin.rencontre': false, 'pepin.poeme': 'aucun', 'horloge.etat': 'arretee', 'fete.heure': false,
}
/** Le matin des préparatifs : le guet est fait (même si son tableau n'a pas été joué : la fête n'est jamais empêchée). */
export function partieDesPreparatifs(poser: (e: Etat) => Etat, ctx: Contexte): Etat {
  const base = repairGame(H, sanitizeAdventure(JSON.parse(laHaut)).parties.robot).etat
  const e = poser({ ...base, faits: { ...base.faits, ...REMISE } })
  return open(H, { ...e, faits: { ...e.faits, 'guet.fait': true } }, ctx)
}

export interface Essai { voie: VoieNuit; miroir: 'rose' | 'eclats'; pepin: boolean; mystere: boolean; horloge: 'arretee' | 'juste' | 'lente'; lentille: boolean }
export const depuisLAdresse = (p: URLSearchParams): Essai => ({
  voie: (Object.keys(VOIES) as VoieNuit[]).find((v) => v === p.get('voie')) ?? 'A',
  miroir: p.get('miroir') === 'eclats' ? 'eclats' : 'rose',
  pepin: p.get('pepin') !== '0',
  mystere: p.has('mystere'),
  horloge: (['juste', 'lente'] as const).find((h) => h === p.get('horloge')) ?? 'arretee',
  lentille: p.has('lentille'),
})
export const poserLEssai = (o: Essai) => (e: Etat): Etat => ({
  ...e, faits: {
    ...e.faits, 'riviere.voie': VOIES[o.voie], 'rosalie.a-retrouve-sa-recette': true, 'gisele.promet-le-lait': true,
    'fete.lumiere': o.miroir === 'rose' ? 'rose' : 'guirlande', 'tempete.bilan.observatoire': o.miroir === 'rose' ? 'protege' : 'abime',
    'pepin.rencontre': o.pepin, 'mystere.resolu': o.mystere, 'horloge.etat': o.horloge, 'tempete.bilan.remise': o.lentille ? 'abime' : 'protege',
  },
})
/** `#etape=place` : la partie à l'arrivée sur la place, les invitations parties. */
export const aLaPlace = (e: Etat, ctx: Contexte) => avancerLaFete(H, e, ctx, (x) => x.lieu === 'village.place')

/** Le matin d'après la fête, à la poste, juste avant ce que dit Barnabé ; `cadre` : celui que l'enfant a choisi. */
export const leLendemain = (e: Etat, ctx: Contexte, cadre: string) => avancerLaFete(H, e, ctx, (x) => x.enCours?.moment === 'le-lendemain-de-la-fete', { 'la-carte-postale': cadre })

/** Les mots de l'enfant : pendant l'essai, toutes les dictées comptent (src/ecrire.ts). */
export const contexte = (dictables: string[]): Contexte => ({ ...CTX, dictables })
export { H }
