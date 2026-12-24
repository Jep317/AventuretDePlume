// La partie que la page du sommet fabrique pour commencer là (lot JF3 de la fête, 24/12) : le lendemain de la nuit de guet, puis
// le moteur avance tout seul (fete-partie.ts) jusqu'à l'arrivée au sommet. Les vrais choix de l'enfant (src/souvenirs.ts) se
// reposent avant d'avancer. Dans l'adresse, pour les essais :
//   #voie=A|B|passe|aucune   la rivière (la charrette, ou les castors et leur chaise)
//   #devine, #barnabe        l'enfant a deviné ; Barnabé le savait aussi
//   #tarte                   Rosalie a donné sa tarte violette
//   #pepin                   le poème signé : Pépin est de la fête
//   #eclats                  la guirlande d'éclats de l'observatoire
import { open } from '../../../src/adventure/noyau/actions'
import { repairGame } from '../../../src/adventure/noyau/etat'
import type { Etat, Valeur } from '../../../src/adventure/noyau/types'
import { avancerLaFete } from '../../../src/adventure/histoire/fete-partie'
import laHaut from '../../../src/adventure/histoire/parties-types/la-haut/la-haut-2026-12-22.json'
import { sanitizeAdventure } from '../../../src/adventure/sauvegarde'
import { ctx, H, voieDeLaNuit, VOIES } from './nuit-partie'
import { souvenirs } from './souvenirs'

export const SOMMET = 'montagne.sommet'

function essais(p: URLSearchParams): Record<string, Valeur> {
  return {
    ...(p.has('voie') && { 'riviere.voie': VOIES[voieDeLaNuit(p.get('voie'), null)] }),
    ...(p.has('devine') && { 'mystere.devine': true, 'mystere.resolu': true }),
    ...(p.has('barnabe') && { 'secret.barnabe': true }),
    ...(p.has('tarte') && { 'rosalie.tarte-offerte': true }),
    ...(p.has('pepin') && { 'pepin.rencontre': true, 'pepin.poeme': 'signe' }),
    ...(p.has('eclats') && { 'fete.lumiere': 'guirlande' }),
  }
}

/** La partie juste avant le premier pas de « au-sommet » : la journée « Là-haut » finie (la partie type des tests), un matin. */
export function partieAuSommet(p: URLSearchParams): Etat {
  const e = souvenirs.reposer(H, repairGame(H, sanitizeAdventure(laHaut).parties.robot).etat)
  const matin = open(H, { ...e, faits: { ...e.faits, 'guet.fait': true, ...essais(p) } }, ctx)
  return avancerLaFete(H, matin, ctx, (x) => x.lieu === SOMMET)
}
