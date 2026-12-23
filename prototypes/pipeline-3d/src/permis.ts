// Ce que la voix d'une page a le droit de dire : la règle du moteur (mayBeSpoken : jamais un texte à lire), sauf pour les
// répliques ci-dessous. Elles reprennent les mots d'un texte que l'enfant a DÉJÀ lu : se taire ne protège plus rien, et
// une réplique refusée reste écrite dans la bulle, sans voix (Jérémie, 23/12 : « Je n'ai pas entendu cette voix »).
// src/permis.test.ts cherche dans toutes les pages les répliques que la règle rendrait muettes.
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'

export const DEJA_LUES = new Set([
  // Grottes : dite une fois la bonne plaque touchée (l'autre plaque : « Salle des cristaux »).
  'Oui, la sortie est par là ! Mais viens d’abord voir la salle des cristaux.',
  // Nuit de tempête : « On a besoin de toi » est la lettre du tout début.
  'L’équipe est prête ! À toi de partir, Plume. Margot te dira où on a besoin de toi.',
])

export const peutSeDire = (h: Parameters<typeof mayBeSpoken>[0], texte: string, lireEnsemble = false): boolean =>
  DEJA_LUES.has(texte) || mayBeSpoken(h, texte, lireEnsemble)
