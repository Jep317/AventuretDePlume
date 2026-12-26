// Les rêves de Lucien (jeu annexe 19) : tout ce qui se dit et ce qui s'écrit. PROPOSÉ, à relire en jeu par Jérémie. Lucien
// raconte son rêve DE TRAVERS : il ne dit jamais le mot que l'enfant vient d'écrire. Enregistré par outils/voix/repliques.ts.
import { type Replique } from './jardin.textes'
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import type { MotObjet } from './mots-objets'

const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })
const r = (texte: string, nom: Emotion['nom'] = 'surprise') => d('lucien', texte, nom, 1, 'ensommeillé, très sérieux')

export const PROPOSER = [
  d('lucie', 'Chut… Lucien s’est encore endormi debout.', 'tendresse', 1, 'chuchoté'),
  d('lucie', 'Si on écrit un mot dans sa bulle, il en rêve. On essaie ?', 'curiosite', 1, 'chuchoté'),
]
export const REPROPOSER = [d('lucie', 'Il dort toujours… On lui souffle un autre rêve ?', 'joie', 1, 'chuchoté')]
export const PLUS_TARD = d('lucie', 'D’accord. Laissons-le ronfler un peu.', 'tendresse', 1, 'chuchoté')
export const CHOISIR = d('lucie', 'De quoi va-t-il rêver ?', 'curiosite', 1, 'chuchoté')
export const IL_REVE = d('plume', 'Oh ! Il en rêve !', 'joie', 1, 'chuchoté')
export const REVEIL = d('lucie', 'Debout, Lucien ! Alors, de quoi as-tu rêvé ?', 'joie')
export const DE_TRAVERS = d('lucie', 'Ha ha ! Il raconte toujours tout de travers.', 'joie', 2)
export const RENDORT = r('Bon. J’y retourne…', 'calme')

/** Ce que Lucien raconte au réveil. */
export const RACONTE: Record<MotObjet, Replique> = {
  bateau: r('J’étais dans ma baignoire. Elle avait une voile, et des vagues partout !'),
  âne: r('J’ai vu un très grand lapin gris. Il criait : hi-han !'),
  vacances: r('J’étais au soleil, et je dormais. Même en rêve, je dormais.', 'joie'),
  cheval: r('Un énorme chien m’a emporté au galop. Il mangeait du foin.'),
  ballon: r('Trois grosses cerises me tenaient la main. Et on s’est envolés.'),
  lit: r('J’ai rêvé que je dormais. J’ai donc dormi deux fois !', 'fierte'),
  auto: r('Ma maison avait des roues. À chaque virage, je renversais ma soupe.'),
  cadeau: r('Il y avait une grosse boîte, avec un nœud. Dedans… il y avait une sieste !', 'joie'),
  chien: r('Un mouton m’a rapporté un bâton. Quel drôle de mouton.'),
  téléphone: r('Une banane a sonné. J’ai répondu. C’était pour toi.'),
  eau: r('Il pleuvait vers le haut. J’ai mis mon parapluie à mes pieds.'),
  lunettes: r('J’avais deux petites fenêtres sur le nez. Mais pas de rideaux !'),
  fleur: r('J’étais une abeille. J’avais le nez tout jaune.', 'joie'),
}
/** Les rêves des premières images d'abord (les idées acceptées : bateau, âne, vacances). */
export const REVES: readonly MotObjet[] = ['bateau', 'âne', 'vacances', 'téléphone', 'cheval', 'cadeau', 'lunettes', 'ballon', 'auto', 'chien', 'lit', 'eau', 'fleur']
export const ECRIT = { choisir: 'Choisis son rêve.', ecrire: 'Écris le mot dans sa bulle.' }
