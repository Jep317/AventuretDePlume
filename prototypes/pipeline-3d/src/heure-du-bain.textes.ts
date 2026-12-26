// L'heure du bain de Perle (jeu annexe 26) : tout ce qui se dit et s'écrit. PROPOSÉ, à relire en jeu par Jérémie.
// Enregistré par outils/voix/repliques.ts. L'heure de la mer n'est jamais dite avant que l'enfant l'ait lue et réglée.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

/** À la crique : ce que dit Perle, et les deux boutons. */
export const PROPOSER = [
  d('perle', 'Aujourd’hui, je me baigne. Mais la mer est loin…', 'calme'),
  d('perle', 'Tu lis l’heure de la mer avec moi ?', 'curiosite'),
]
export const BOUTON = '🌊 L’heure du bain de Perle'
export const REVENUE = d('plume', 'Mes plumes sentent le sel !', 'joie')

export const ACCUEIL = [
  d('perle', 'J’ai mon carnet de la mer, et ma pancarte.', 'calme'),
]
export const LE_BAIN = d('perle', 'Lis mon carnet, puis mets la pancarte à l’heure du bain.', 'calme')
export const AUTRE_HEURE = d('perle', 'À cette heure-là, la mer ne sera pas là. Relis mon carnet.', 'calme')
export const ATTENDRE = d('perle', 'Voilà. Maintenant, on attend. C’est bien aussi, d’attendre.', 'calme')
export const ELLE_VIENT = d('plume', 'Regarde ! La mer monte, la mer monte !', 'joie', 2)
export const DANS_L_EAU = d('perle', 'Aaah… Elle est parfaite. Je fais la planche.', 'tendresse')
export const LES_COQUILLAGES = d('perle', 'Quand la mer s’en va, elle laisse des coquillages. À quelle heure ? Lis, et compte.', 'curiosite')
export const PAS_ENCORE = d('perle', 'Hum… À cette heure-là, il n’y aura pas de coquillages. Compte encore.', 'calme')
export const ELLE_PART = d('perle', 'Elle redescend. Tout doux, tout doux…', 'calme')
export const RAMASSER = d('plume', 'Oh, des coquillages ! Touche-les, on les ramasse.', 'joie')
export const FIN = [
  d('perle', 'On les pose sur le débarcadère. Ils seront à tout le monde.', 'tendresse'),
  d('perle', 'Merci. C’était un bain à la bonne heure.', 'joie'),
]

/** Une partie après l'autre : le carnet de Perle et les deux heures à annoncer (h, min). */
export const MAREES: readonly { haute: { note: string; heure: readonly [number, number] }; basse: { note: string; heure: readonly [number, number] } }[] = [
  {
    haute: { note: 'La mer est haute\nà quatre heures.', heure: [4, 0] },
    basse: { note: 'La mer est haute à quatre heures.\nElle met deux heures à redescendre.', heure: [6, 0] },
  },
  {
    haute: { note: 'La mer est haute\nà deux heures et demie.', heure: [2, 30] },
    basse: { note: 'La mer est haute à deux heures et demie.\nElle met trois heures à redescendre.', heure: [5, 30] },
  },
  {
    haute: { note: 'La mer est haute\nune heure après midi.', heure: [1, 0] },
    basse: { note: 'La mer est haute à une heure.\nElle met deux heures et demie à redescendre.', heure: [3, 30] },
  },
]
