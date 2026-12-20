import { sayAs, stopSpeaking } from '../../audio/voice'
import { mayBeSpoken } from '../noyau/voix'
import { HISTOIRE } from './partie'

/**
 * Les voix des personnages : la même voix de synthèse que le jeu, avec une
 * hauteur et une vitesse par personnage. Ces réglages sont un essai : c'est à
 * l'oreille qu'ils se jugent.
 */
export interface Voix {
  /** Hauteur, de 0 (très grave) à 2 (très aiguë). */
  pitch: number
  /** Vitesse, par rapport à celle réglée dans le jeu. */
  rate: number
}

/** Plume garde la voix qu'elle a dans le jeu. Les autres : proposition à juger. */
export const VOIX_DEPART: Record<string, Voix> = {
  plume: { pitch: 1.1, rate: 1 },
  barnabe: { pitch: 0.6, rate: 0.9 },
  margot: { pitch: 1.5, rate: 1.15 },
  milo: { pitch: 1.8, rate: 1.05 },
}

const NEUTRE: Voix = { pitch: 1, rate: 1 }

const reglages: Record<string, Voix> = structuredClone(VOIX_DEPART)

export const voiceOf = (qui: string): Voix => reglages[qui] ?? NEUTRE

export function setVoice(qui: string, v: Voix) {
  reglages[qui] = v
}

/**
 * Fait dire un texte par un personnage. La voix ne lit jamais un texte à lire :
 * la règle est vérifiée ici aussi, au dernier moment. Rend `false` si rien n'a été dit.
 * `lireEnsemble` : la dernière aide, la seule fois où la voix lit avec l'enfant.
 */
export function speak(qui: string, texte: string, lireEnsemble = false): boolean {
  if (!mayBeSpoken(HISTOIRE, texte, lireEnsemble)) return false
  const v = voiceOf(qui)
  sayAs(texte, lireEnsemble ? { pitch: v.pitch, rate: v.rate * 0.75 } : v)
  return true
}

export const hush = stopSpeaking
