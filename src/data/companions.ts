/**
 * Compagnons : la chouette Plume (de départ) et ceux qu'on achète au vestiaire.
 * Le compagnon choisi remplace Plume partout (dessin, voix, présentation).
 * Tous partagent le même repère 200 × 230 et les mêmes points d'ancrage :
 * les objets du vestiaire vont donc à tous. Un objet peut être réservé à un
 * compagnon (`only` dans wardrobe.tsx).
 *
 * Sauvegarde : `companion` (porté), `companions` (achetés), `outfits` (tenue
 * gardée de chaque compagnon quand il n'est pas choisi). Ne jamais changer un `id`.
 */
export type CompanionId = 'owl' | 'dragon' | 'robot' | 'dino' | 'fox'

export interface Companion {
  id: CompanionId
  /** Prénom, prononcé : « Je suis Pistache ». */
  name: string
  /** Avec l'article : « le petit dragon ». */
  kind: string
  /** Masculin ou féminin, pour accorder les répliques (« toute belle » / « tout beau »). */
  g: 'm' | 'f'
  /** Prix en gemmes (0 = de départ). */
  price: number
}

export const COMPANIONS: Companion[] = [
  { id: 'owl', name: 'Plume', kind: 'la chouette', g: 'f', price: 0 },
  { id: 'dragon', name: 'Pistache', kind: 'le petit dragon', g: 'm', price: 50 },
  { id: 'robot', name: 'Boulon', kind: 'le petit robot', g: 'm', price: 50 },
  { id: 'dino', name: 'Gribouille', kind: 'le petit tricératops', g: 'm', price: 50 },
  { id: 'fox', name: 'Roussette', kind: 'la petite renarde', g: 'f', price: 50 },
]

export const DEFAULT_COMPANION: CompanionId = 'owl'
export const COMPANION_BY_ID = Object.fromEntries(COMPANIONS.map((c) => [c.id, c])) as Record<CompanionId, Companion>
export const isCompanion = (v: unknown): v is CompanionId => typeof v === 'string' && v in COMPANION_BY_ID
