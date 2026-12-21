/** Récompenses : badges et gemmes. Les objets du vestiaire sont dans wardrobe.tsx. */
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
  { id: 'blue-star', name: 'Étoile bleue', icon: '💙', description: 'Réussir une dictée complète sans faute.' },
  { id: 'reader', name: 'Petit lecteur', icon: '📖', description: 'Terminer une lecture à voix haute.' },
  { id: 'words-30', name: 'Grand écrivain', icon: '📜', description: 'Réussir trente mots.' },
  { id: 'rainbow', name: 'Arc-en-ciel', icon: '🌈', description: 'Gagner toutes les couleurs d’un objet du vestiaire.' },
  { id: 'collector', name: 'Collectionneur', icon: '🎒', description: 'Gagner tous les objets du vestiaire de Plume.' },
]

export const CHEST_GEMS = { min: 5, max: 10 }
/** Gemmes gagnées au défi, par étoile. */
export const GEMS_PER_STAR = 5
/** Lecture à voix haute : gemmes selon les étoiles (0 à 3). 25 au plus (Jérémie, 21/12 ; avant 5 par étoile). */
export const READING_GEMS = [0, 8, 16, 25] as const
/** Dictée complète : gemmes par morceau bien écrit, et bonus de l'étoile bleue. */
export const GEMS_PER_DICTATION_PART = 1
export const GEMS_BLUE_STAR = 10
/** Premier pas d'une dictée terminé (demande de Jérémie, 21/12) : à chaque fois, sans cœur. */
export const GEMS_FIRST_STEPS = 5

/**
 * Cœurs de la maison des compagnons (choix de Jérémie, 19/12) : 1 cœur = 1 action
 * (nourrir, balle, action spéciale ; le câlin est gratuit). Gagnés seulement en fin d'exercice.
 */
export const HEARTS_MAX = 20
export const HEARTS_TRAINING = 1 // jauge d'entraînement remplie (à chaque tour)
export const HEARTS_CHALLENGE = 2 // défi terminé
export const HEARTS_READING = 2 // lecture à voix haute terminée
export const HEARTS_BLUE_STAR = 5 // grande dictée entièrement réussie
