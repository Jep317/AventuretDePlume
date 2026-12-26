// Les répliques du socle des jeux annexes (lot JA0) : les aides de Plume pour écrire, composer et payer, l'album de
// Barnabé. PROPOSÉES, à relire en jeu par Jérémie (celles pour écrire viennent du jeu, src/data/dialogues.ts). Sans
// style ni écran : outils/voix/repliques.ts lit ce fichier (et le <jeu>.textes.ts de chaque jeu) pour les enregistrer.
import { DIALOGUES, type LineId } from '../../../src/data/dialogues'
import type { Emotion } from '../../../src/adventure/noyau/emotions'

// ─── Écrire un mot (src/ecrire.ts) ───────────────────────────────────────────────────────────────────────────────
export const NOTES_ECRIRE: Partial<Record<LineId, string>> = Object.fromEntries(
  (['emptyAnswer', 'success', 'successAfterHelp', 'successRevealed', 'error1', 'errorAt', 'errorFirst', 'errorMissing', 'errorExtra', 'hintIntro', 'slowListen', 'reveal', 'revealAll'] as const)
    .map((id) => [id, DIALOGUES[id][0]]))
/** Tout ce que Plume peut dire ici (outils/voix/repliques.ts les enregistre). */
export const PHRASES_ECRIRE = Object.values(NOTES_ECRIRE).map((texte) => ({ qui: 'plume', texte: texte! }))

// ─── Composer une phrase (src/etiquettes-phrase.ts) ──────────────────────────────────────────────────────────────
export const NOTES_ETIQUETTES = {
  incomplete: 'Il reste des places vides.',
  relire: 'Relis ta phrase. Quelque chose n’est pas à sa place.',
  debut: 'Le début est juste ! Continue à partir de là.',
  'une-de-plus': 'Je te pose une étiquette. À toi pour la suite !',
  juste: 'Oui ! C’est une belle phrase.',
} as const
export const PHRASES_ETIQUETTES = Object.values(NOTES_ETIQUETTES).map((texte) => ({ qui: 'plume', texte }))

// ─── Payer (src/payer.ts) ────────────────────────────────────────────────────────────────────────────────────────
export const NOTES_PAYER = {
  vide: 'Pose des petits sacs de gemmes sur le comptoir.',
  trop: 'C’est un peu trop. Tu peux reprendre un sac.',
  'pas-assez': 'Il manque encore des gemmes.',
  arrange: 'Comptons ensemble. Regarde le total, et finis !',
  juste: 'Le compte est bon !',
  pauvre: 'Je n’ai pas assez de gemmes. Ce sera pour une autre fois !',
} as const
export const PHRASES_PAYER = Object.values(NOTES_PAYER).map((texte) => ({ qui: 'plume', texte }))

// ─── L'album (src/album.ts) ──────────────────────────────────────────────────────────────────────────────────────
/** Répliques proposées, à relire en jeu par Jérémie. */
export const PRESENTATION: { qui: string; texte: string; emotion: Emotion }[] = [
  { qui: 'barnabe', texte: 'Hmpf. C’est quoi, sous ton aile ? Un timbre ?', emotion: { nom: 'curiosite', force: 2 } },
  { qui: 'barnabe', texte: 'Quarante ans que je les garde. Regarde mon album. Il a des trous.', emotion: { nom: 'fierte', force: 1, nuance: 'bougon qui cache sa joie' } },
  { qui: 'barnabe', texte: 'Tu aides quelqu’un, tu gagnes un timbre. Quand tu veux. Rien ne presse.', emotion: { nom: 'tendresse', force: 1, nuance: 'bougon' } },
]
export const TIMBRE_GAGNE = { qui: 'plume', texte: 'Un timbre ! C’est pour l’album de Barnabé, à la poste.', emotion: { nom: 'joie', force: 2 } as Emotion }
export const AUTRE_TIMBRE = { qui: 'plume', texte: 'Encore un timbre pour l’album de Barnabé !', emotion: { nom: 'joie', force: 2 } as Emotion }
/** Après un timbre ou un souvenir (src/gain.ts). Proposée le 26/12 : à relire par Jérémie, voix à enregistrer. */
export const CONTINUER = { qui: 'plume', texte: 'Touche le bouton vert pour continuer.', emotion: { nom: 'calme', force: 1 } as Emotion }

