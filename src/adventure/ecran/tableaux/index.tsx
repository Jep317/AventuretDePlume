import { countEvents, indexOf } from '../../noyau/etat'
import type { Scene } from '../../noyau/scene'
import type { Etat } from '../../noyau/types'
import { HISTOIRE as H } from '../partie'
import { Poste } from './Poste'

/** Les lieux qui ont leur tableau dessiné. Les autres restent en formes neutres. */
const DESSINES = new Set(['village.poste'])

export const hasTableau = (lieu: string) => DESSINES.has(lieu)

/** Les cases du casier où une lettre a été rangée, d'après ce que la partie a vécu. */
function sorted(etat: Etat): string[] {
  const attendu = indexOf(H).defis.get('nom-sur-enveloppe')?.attendu
  if (attendu?.type !== 'par-objet') return []
  return Object.entries(attendu.reponses).flatMap(([lettre, c]) => (countEvents(etat, 'lettre.triee', { lettre }) > 0 ? [c] : []))
}

/**
 * Le tableau du lieu, s'il est dessiné. `actifs` : ce que l'enfant peut toucher
 * (un élément, un personnage, ou « vers:lieu » pour une sortie) ; vide pendant un moment.
 */
export interface Rendu {
  riche: boolean
  volume: boolean
  /** Une tenue à essayer sur le compagnon ; absente : celle du jeu. */
  tenue?: string[]
}

export function Tableau({ scene, etat, actifs, onTouch, rendu }: { scene: Scene; etat: Etat; actifs: Set<string>; onTouch?: (id: string) => void; rendu: Rendu }) {
  if (scene.lieu !== 'village.poste') return null
  const etatDe = (id: string) => scene.elements.find((e) => e.id === id)
  return <Poste actifs={actifs} onTouch={onTouch} cases={etatDe('casier-de-tri')?.cases ?? []} rangees={sorted(etat)} enVrac={etatDe('bureau')?.etat === 'lettres-en-vrac'} riche={rendu.riche} volume={rendu.volume} compagnon={etat.compagnon} tenue={rendu.tenue} />
}
