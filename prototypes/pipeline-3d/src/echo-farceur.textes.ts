// L'écho farceur (jeu annexe 9, les grottes, Mamie Bérénice) : tout ce qui se dit et s'écrit. PROPOSÉ, à relire en jeu par Jérémie.
// Enregistré par outils/voix/repliques.ts. L'écho rend la phrase avec UN mot changé, d'un seul son au début (p et b, t et d, ch et j,
// c et g, f et v). La bulle ne montre pas ce mot : il s'écoute. Les trois plaques, elles, se lisent, et la voix ne les lit jamais.
import type { Emotion } from '../../../src/adventure/noyau/emotions'

interface Replique { qui: string; texte: string; emotion: Emotion }
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })

/** Avant de sortir des grottes : ce que dit Mamie Bérénice, et les deux boutons. */
export const PROPOSER = [
  d('mamie-berenice', 'Avant de partir… Tu veux entendre mon écho ? Il fait des farces.', 'joie'),
]
export const BOUTON = '🔔 L’écho farceur de Mamie Bérénice'
export const REVENUE = d('plume', 'L’écho connaît mon nom, maintenant !', 'joie')

export const ACCUEIL = [
  d('mamie-berenice', 'Hier, j’ai crié trois phrases dans ma grotte. L’écho me les renvoie de travers !', 'joie'),
  d('mamie-berenice', 'Il change un mot, le coquin. Retrouve mon vrai mot sur les plaques.', 'curiosite'),
]
export const CONSIGNE = d('plume', 'Écoute bien l’écho, puis touche le vrai mot.', 'curiosite')
export const REDIT = d('plume', 'Je demande à l’écho de répéter. Écoute !', 'curiosite')
/** L'enfant a touché le mot de l'écho. */
export const MOT_DE_L_ECHO = d('mamie-berenice', 'Ah, ça, c’est ce que l’écho a dit ! Moi, j’avais dit autre chose.', 'joie')
/** L'enfant a touché le troisième mot. */
export const AUTRE_MOT = d('mamie-berenice', 'Hum… Mets ce mot dans la phrase. Ça ne va pas, hein ?', 'calme')
export const INDICE = d('mamie-berenice', 'L’écho change seulement le début du mot. La fin, elle est juste.', 'calme')
export const BIEN = ['Oui ! Voilà ma phrase.', 'C’est bien mon mot !', 'Tu as l’oreille fine.'].map((t) => d('mamie-berenice', t, 'joie'))
export const FIN = [
  d('mamie-berenice', 'Il ne peut plus te tromper. Crie-lui ton nom, pour voir !', 'joie'),
]
export const JE_CRIE = d('plume', 'Ohé, l’écho ! Je m’appelle Plume !', 'joie', 2)
export const ECHO_NOM = d('echo', 'Plume… Plume… Plume…', 'joie')
export const APPRIVOISE = d('mamie-berenice', 'Il l’a dit sans se tromper ! Il est apprivoisé. Il s’en souviendra.', 'tendresse')

/** Une phrase de Mamie : le vrai mot, celui de l'écho, un troisième qui leur ressemble. `°` : la place du mot. */
export interface PhraseEcho { phrase: string; vrai: string; echo: string; autre: string }
/** Une partie après l'autre. */
export const PARTIES: readonly (readonly PhraseEcho[])[] = [
  [
    { phrase: 'Rosalie met du beurre sur le °.', vrai: 'pain', echo: 'bain', autre: 'main' },
    { phrase: 'Le chat dort sur le ° de la maison.', vrai: 'toit', echo: 'doigt', autre: 'trois' },
    { phrase: 'Le lapin mange des °.', vrai: 'choux', echo: 'joues', autre: 'clous' },
  ],
  [
    { phrase: 'La ° a pondu un œuf.', vrai: 'poule', echo: 'boule', autre: 'foule' },
    { phrase: 'Je lèche une ° à la fraise.', vrai: 'glace', echo: 'classe', autre: 'place' },
    { phrase: 'Je bois un ° d’eau fraîche.', vrai: 'verre', echo: 'fer', autre: 'mer' },
  ],
  [
    { phrase: 'Firmin coupe du ° avec ses dents.', vrai: 'bois', echo: 'pois', autre: 'mois' },
    { phrase: 'Je me brosse les ° avant de dormir.', vrai: 'dents', echo: 'temps', autre: 'gens' },
    { phrase: 'Lucie croque une ° bien mûre.', vrai: 'poire', echo: 'boire', autre: 'foire' },
  ],
]
export const phraseDe = (p: PhraseEcho, mot: string): string => p.phrase.replace('°', mot)
/** Ce que l'écho et Mamie disent des phrases (la voix les enregistre). */
export const PHRASES: Replique[] = PARTIES.flat().flatMap((p) => [d('echo', phraseDe(p, p.echo), 'joie'), d('mamie-berenice', phraseDe(p, p.vrai), 'joie')])
