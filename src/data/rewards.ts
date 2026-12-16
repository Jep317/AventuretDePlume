/** Accessoires de Plume : tous gratuits, débloqués avec les gemmes gagnées en jouant ou trouvés dans les coffres. */
export interface Accessory {
  id: AccessoryId
  name: string // affiché et prononcé : « le chapeau »
  price: number
  slot: 'head' | 'neck' | 'eyes' | 'back'
}
export type AccessoryId = 'hat' | 'scarf' | 'glasses' | 'bag'

export const ACCESSORIES: Accessory[] = [
  { id: 'hat', name: 'le chapeau', price: 15, slot: 'head' },
  { id: 'scarf', name: 'l’écharpe', price: 20, slot: 'neck' },
  { id: 'glasses', name: 'les lunettes', price: 25, slot: 'eyes' },
  { id: 'bag', name: 'le sac à dos', price: 30, slot: 'back' },
]

export interface Badge {
  id: string
  name: string
  icon: string
  description: string // pour l'espace parent et la synthèse vocale
}

export const BADGES: Badge[] = [
  { id: 'first-word', name: 'Premier mot', icon: '✏️', description: 'Écrire son premier mot.' },
  { id: 'perfect-5', name: 'Œil de chouette', icon: '🦉', description: 'Écrire cinq mots sans aucune erreur.' },
  { id: 'persevere', name: 'Persévérant', icon: '💪', description: 'Réussir un mot après trois essais ou plus.' },
  { id: 'gauge-full', name: 'Prêt pour le défi', icon: '🔋', description: 'Remplir une jauge d’entraînement.' },
  { id: 'challenge', name: 'Défi relevé', icon: '🏆', description: 'Terminer un défi final.' },
  { id: 'three-stars', name: 'Trois étoiles', icon: '🌟', description: 'Gagner trois étoiles à un défi.' },
  { id: 'words-30', name: 'Grand écrivain', icon: '📜', description: 'Réussir trente mots.' },
  { id: 'collector', name: 'Collectionneur', icon: '🎒', description: 'Débloquer tous les accessoires de Plume.' },
]

export const CHEST_GEMS = { min: 5, max: 10 }
/** Gemmes gagnées au défi, par étoile. */
export const GEMS_PER_STAR = 5
