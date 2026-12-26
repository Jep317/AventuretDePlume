// Ce qu'on dit après une DEUXIÈME erreur au même défi de l'histoire, puis après les suivantes (src/aides.ts). La première erreur
// garde la réplique des fiches (« relis »). Règle acceptée par Jérémie (26/12, revue « l'enfant sait-il quoi faire ? », fiches 8,
// 9, 12 et 14) : un indice dit à voix haute, qui ne désigne rien ; puis on relit ensemble. Pas encore de voix.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

export interface Aide { qui: string; texte: string; emotion?: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'] = 'curiosite'): Aide => ({ qui, texte, emotion: { nom, force: 1 } })

/** L'écrit se rouvre juste après, avec son bouton. */
export const ENSEMBLE = d('plume', 'On relit ensemble ! Touche « Lire avec Plume ».', 'tendresse')

// ─── Le pont ───
export const PLANCHES = [d('augustin', 'Regarde bien la fin des prénoms. Deux se ressemblent beaucoup.')]
export const FAGOTS = [d('firmin', 'Saule et sureau commencent pareil. Lis le mot jusqu’au bout.')]
export const PLAN_DU_BARRAGE = [d('firmin', 'Cherche dans le plan le mot écrit sur la pancarte.')]
/** Une erreur de taille ou d'ordre : jamais laquelle, ni une taille nommée. */
export const PLAN_DE_FIRMIN = [d('firmin', 'Chaque morceau a deux tailles. Regarde le numéro, puis lis la ligne jusqu’au bout.')]
export const PLAN_D_AUGUSTIN = [d('augustin', 'Chaque morceau a deux tailles. Regarde le numéro, puis lis la ligne jusqu’au bout.')]
// ─── La halte ───
export const POTEAU = [d('plume', 'Sur l’enveloppe, il y a un nom, puis un lieu. C’est le lieu que je cherche.')]
// ─── La nuit de tempête ───
export const MESSAGE = [d('plume', 'De quoi parle le message ? À quel endroit est-ce qu’on voit ça ?')]
// ─── L'observatoire ───
export const REVEIL = [d('plume', 'Il y a un nombre dans le mot de la porte. C’est l’heure à mettre.')]
// ─── L'horloge ───
/** La montre d'Hector : un exemple qui n'est pas la réponse, puis le sens de l'écart. */
export const MONTRE = [
  d('hector', 'Quand il est midi, ma montre dit déjà une heure.', 'gene'),
  d('hector', 'Ma montre est en avance. L’heure vraie est plus tôt. De combien ?', 'gene'),
]
export const ROUES = [d('noisette', 'Dix et douze commencent pareil. Lis le mot jusqu’au bout.', 'malice')]
export const COLIS = [d('hector', 'Les étiquettes commencent toutes pareil. Lis-les jusqu’au bout.')]
export const PRIX = [d('hector', 'Cherche le nombre dans le catalogue. Puis compte tes gemmes, une par une.')]
export const REMONTAGE = [d('plume', 'Regarde ce qui est déjà fait. Sur la notice, qu’est-ce qui vient juste après ?')]
