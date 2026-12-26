// Ce que la page du moulin et de la berge (horloge-riviere.ts) montre, d'après le moteur : la rivière telle que l'enfant l'a
// laissée au chapitre du pont, et les roues de l'horloge. À part de la page (aucun modèle ici) : la page qui tient le moteur
// (horloge.ts) l'appelle et passe le résultat à `scene.regler`.
import { evalCondition, visibleState } from '../../../src/adventure/noyau/etat'
import type { Contexte, Etat, Histoire } from '../../../src/adventure/noyau/types'
import type { Attache, EtatRadeau } from './radeau'

export const MOULIN = 'riviere.rive-ouest', BERGE = 'riviere.berge-aux-saules'

export interface EtatRiviere extends Record<string, unknown> {
  lieu: string
  /** Le pont : cassé, réparé (le train passe), ou le pont des piétons de la voie partagée. */
  pont: 'casse' | 'repare' | 'pietons'
  /** Les poutres de la dispute sont parties. */
  emportees: boolean
  roueLente: boolean
  radeau: EtatRadeau
  attache: Attache
  /** L'état de l'élément « roues-en-bois ». */
  roues: string
  /** Augustin a encore sa roue de rechange (elle lui est utile, ou il ne l'a pas donnée). */
  rechange: boolean
  /** Noisette et Moka sont à la berge (le soir, ils sont rentrés). */
  ecureuils: boolean
}

export function etatDeLaRiviere(H: Histoire, etat: Etat, ctx: Contexte): EtatRiviere {
  const f = etat.faits, repare = f['pont.etat'] === 'repare', partagee = f['riviere.voie'] === 'partagee'
  const troncs = Number(f['radeau.troncs'] ?? 0)
  return {
    lieu: etat.lieu,
    pont: !repare ? 'casse' : partagee ? 'pietons' : 'repare',
    emportees: f['riviere.voie'] === 'firmin' || (repare && !partagee),
    roueLente: evalCondition(H, etat, ctx, { vue: 'moulin.roue', vaut: 'lente' }),
    radeau: f.radeau === 'au-ponton' ? 'au-ponton' : f['radeau.attache'] ? 'attache' : troncs ? (`troncs-${Math.min(5, troncs)}` as EtatRadeau) : 'vide',
    attache: etat.sacoche.includes('corde') ? 'corde' : 'lianes',
    roues: visibleState(H, etat, ctx, 'roues-en-bois'),
    rechange: f['horloge.roue'] !== 'augustin',
    ecureuils: etat.moment === 'matin' || etat.moment === 'apres-midi',
  }
}
