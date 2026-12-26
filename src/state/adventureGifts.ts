import { receiveGift } from './store'

/**
 * Les cadeaux de l'aventure en 3D (prototypes/pipeline-3d), servie à côté du jeu : dans la sauvegarde
 * du jeu, elle ne change que les gemmes ; elle note ce que l'enfant a reçu dans son propre registre (src/annexes.ts de la chaîne 3D, liste
 * `vus`). Le vestiaire le lit en s'ouvrant et y range les cadeaux.
 */
const REGISTRY_KEY = 'plume.aventure.annexes.essai'
const GIFTS: Record<string, string> = { 'recu:casquette': 'casquette:marine' }

export function receiveAdventureGifts() {
  try {
    const seen = (JSON.parse(localStorage.getItem(REGISTRY_KEY) ?? '{}') as { vus?: unknown }).vus
    if (Array.isArray(seen)) for (const [mark, key] of Object.entries(GIFTS)) if (seen.includes(mark)) receiveGift(key)
  } catch {
    /* pas de registre lisible : pas de cadeau, le vestiaire s'ouvre quand même */
  }
}
