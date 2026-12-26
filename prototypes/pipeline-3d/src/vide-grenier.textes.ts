// Le vide-grenier d'Augustin (jeu annexe 16) : tout ce qui se dit et s'écrit. PROPOSÉ, à relire en jeu par Jérémie.
// Enregistré par outils/voix/repliques.ts. Les mots des étiquettes sont ceux des dictées (src/mots-objets.ts).
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import type { MotObjet } from './mots-objets'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

/** Au moulin : le bouton, et ce que dit Plume quand elle revient. */
export const BOUTON = '🏷️ Le vide-grenier d’Augustin'
export const REVENUE = d('plume', 'Le grenier est vide, et Augustin est content !', 'joie')

export const ACCUEIL = [
  d('augustin', 'Mon grenier déborde ! Alors, je vends tout.', 'joie'),
  d('augustin', 'Mais j’ai trop de farine sur les pattes pour écrire. Tu m’aides ?', 'inquietude'),
]
export const ETIQUETTE = d('augustin', 'Il manque une étiquette. Je te dis le mot.', 'calme')
export const ECRIS = 'Écris l’étiquette.'
export const MONNAIE = d('augustin', 'Oh ! C’est trop. Il faut rendre la monnaie.', 'surprise')

export type Client = 'mila' | 'hector' | 'capitaine'
export interface Vente { client: Client; mot: MotObjet; demande: Replique; prix: number; donne: number }
/** Une partie après l'autre : trois ventes, de plus en plus grosses. */
export const JOURS: readonly (readonly Vente[])[] = [
  [
    { client: 'mila', mot: 'ballon', demande: d('mila', 'Oh, un ballon ! Je le prends, je le prends !', 'joie', 2), prix: 3, donne: 5 },
    { client: 'hector', mot: 'auto', demande: d('hector', 'Une petite auto… Comme quand j’étais poussin. Je la prends !', 'tendresse'), prix: 6, donne: 10 },
    { client: 'capitaine', mot: 'bateau', demande: d('capitaine', 'Ce bateau… Il a fière allure. Je le prends.', 'joie'), prix: 12, donne: 20 },
  ],
  [
    { client: 'capitaine', mot: 'lunettes', demande: d('capitaine', 'Des lunettes ! Je vois déjà mieux. Je les prends.', 'joie'), prix: 4, donne: 10 },
    { client: 'mila', mot: 'cheval', demande: d('mila', 'Un cheval ! Il me regarde. Je le prends !', 'joie', 2), prix: 11, donne: 15 },
    { client: 'hector', mot: 'fleur', demande: d('hector', 'Une fleur qui ne fane pas. Je la prends !', 'joie'), prix: 13, donne: 20 },
  ],
  [
    { client: 'hector', mot: 'cadeau', demande: d('hector', 'Un cadeau, et on ne sait pas ce qu’il y a dedans ? Je le prends !', 'curiosite'), prix: 7, donne: 10 },
    { client: 'capitaine', mot: 'chien', demande: d('capitaine', 'Ce chien ne mange rien et n’aboie pas. Je le prends.', 'joie'), prix: 14, donne: 20 },
    { client: 'mila', mot: 'lit', demande: d('mila', 'Un petit lit ! Pile à ma taille. Je le prends !', 'joie', 2), prix: 16, donne: 20 },
  ],
]
/** Ce qui reste sur la table : l'enfant garde ce qu'il veut (aucun choix n'est faux). */
export const RESTES: readonly (readonly MotObjet[])[] = [['fleur', 'chien', 'cadeau'], ['ballon', 'auto', 'âne'], ['bateau', 'cheval', 'lunettes']]

export const MERCI: Record<Client, Replique> = {
  mila: d('mila', 'Merci ! Le compte est bon !', 'joie'),
  hector: d('hector', 'Merci bien ! Le compte est juste.', 'joie'),
  capitaine: d('capitaine', 'Merci… Le compte est bon, matelot.', 'calme'),
}
export const GARDER = d('augustin', 'Tu as bien travaillé. Choisis ce que tu veux sur la table : je te le donne !', 'joie')
export const RELANCE_GARDER = d('plume', 'Je touche ce que je veux garder.', 'curiosite')
export const FIN = [
  d('plume', 'Oh, merci ! Je le mets à ma fenêtre, à l’auberge.', 'joie', 2),
  d('augustin', 'Et moi, je vais enfin pouvoir danser dans mon grenier !', 'joie'),
]
