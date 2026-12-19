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
  /** Couleurs du compagnon : la première est celle d'origine (gratuite), les autres coûtent COMPANION_COLOR_PRICE. */
  colors: CompanionColor[]
}

export interface CompanionColor {
  /** Identifiant stable (dans la sauvegarde : « dragon:bleu »). Ne jamais le changer. */
  id: string
  /** Prononcé : « Pistache en bleu ». */
  word: string
  /** Pastille du sélecteur (couleur du corps). */
  hex: string
}

/** Prix d'une couleur de compagnon en plus (choix de Jérémie). */
export const COMPANION_COLOR_PRICE = 15

export const COMPANIONS: Companion[] = [
  { id: 'owl', name: 'Plume', kind: 'la chouette', g: 'f', price: 0, colors: [{ id: 'turquoise', word: 'turquoise', hex: '#2FB3C2' }, { id: 'rose', word: 'rose', hex: '#F28AB2' }, { id: 'violet', word: 'violet', hex: '#9C86E0' }, { id: 'orange', word: 'orange', hex: '#F5A45A' }] },
  { id: 'dragon', name: 'Pistache', kind: 'le petit dragon', g: 'm', price: 50, colors: [{ id: 'vert', word: 'vert', hex: '#7CC35A' }, { id: 'bleu', word: 'bleu', hex: '#6FA8E8' }, { id: 'rouge', word: 'rouge', hex: '#EE6B6B' }, { id: 'violet', word: 'violet', hex: '#A88BE0' }] },
  { id: 'robot', name: 'Boulon', kind: 'le petit robot', g: 'm', price: 50, colors: [{ id: 'gris', word: 'gris', hex: '#9FB8CF' }, { id: 'dore', word: 'doré', hex: '#E3B95A' }, { id: 'rose', word: 'rose', hex: '#F0A3BE' }, { id: 'vert', word: 'vert', hex: '#8CCB9B' }] },
  { id: 'dino', name: 'Gribouille', kind: 'le petit tricératops', g: 'm', price: 50, colors: [{ id: 'violet', word: 'violet', hex: '#9C8BE0' }, { id: 'vert', word: 'vert', hex: '#8CCB6E' }, { id: 'bleu', word: 'bleu', hex: '#7FB2E8' }, { id: 'rose', word: 'rose', hex: '#F2A0B8' }] },
  { id: 'fox', name: 'Roussette', kind: 'la petite renarde', g: 'f', price: 50, colors: [{ id: 'roux', word: 'roux', hex: '#EE8A3E' }, { id: 'blanc', word: 'blanc', hex: '#F4F1EC' }, { id: 'gris', word: 'gris', hex: '#9AA0B0' }, { id: 'rouge', word: 'rouge', hex: '#D9603A' }] },
]

export const DEFAULT_COMPANION: CompanionId = 'owl'
export const COMPANION_BY_ID = Object.fromEntries(COMPANIONS.map((c) => [c.id, c])) as Record<CompanionId, Companion>
export const isCompanion = (v: unknown): v is CompanionId => typeof v === 'string' && v in COMPANION_BY_ID

/** Clé d'une couleur de compagnon dans la sauvegarde : « dragon:bleu ». */
export const colorKey = (who: CompanionId, color: string) => `${who}:${color}`
export const isCompanionColor = (who: CompanionId, color: unknown) => COMPANION_BY_ID[who].colors.some((c) => c.id === color)
export const baseColor = (who: CompanionId) => COMPANION_BY_ID[who].colors[0].id
