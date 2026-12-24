// L'album du Capitaine (jeu annexe 17, lot JA9) : tout ce qui se lit et tout ce qui se dit. PROPOSÉ, à relire en jeu par
// Jérémie. Les noms des gardiens viennent de l'histoire (gardiens.ts), jamais écrits ici. Ce que l'album peut laisser deviner
// est fixé avec le mystère (fin/lots-mystere.md, « Pour JA9 ») : ni encre violette, ni tunnel, et rien sur qui écrit.
import { GARDIENS } from '../../../src/adventure/histoire/gardiens'
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import type { Replique } from './gouter.textes'
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1): Replique => ({ qui, texte, emotion: { nom, force } })
const [VICTOR, OLGA, BERENICE] = GARDIENS.map((g) => g.nom)          // du plus ancien à celle d'aujourd'hui

export const PHOTOS = ['victor', 'olga', 'fanal', 'berenice', 'capitaine', 'fete'] as const
export type PhotoId = (typeof PHOTOS)[number]
/** Deux tours de trois photos. */
export const TOURS: readonly (readonly PhotoId[])[] = [['victor', 'olga', 'fanal'], ['berenice', 'capitaine', 'fete']]
/** La légende de chaque photo, puis deux qui lui ressemblent : il faut lire jusqu'au bout. */
export const LEGENDES: Record<PhotoId, readonly [bonne: string, ...autres: string[]]> = {
  victor: [`${VICTOR} allume la Lanterne à la première étoile`, `${VICTOR} éteint la Lanterne au lever du soleil`, `${VICTOR} allume un feu dans la forêt`],
  olga: [`${OLGA} sonne la clochette des gardiens dans le brouillard`, `${OLGA} cache la clochette des gardiens dans son chapeau`, `${OLGA} sonne à la porte de la poste`],
  fanal: ['Le vieux fanal brille sur l’île du lac', 'Le vieux fanal dort au fond du lac', 'Le vieux bateau glisse sur l’eau du lac'],
  berenice: [`${OLGA} donne la lanterne à la jeune ${BERENICE}`, `La jeune ${BERENICE} donne la lanterne à ${OLGA}`, `${OLGA} donne un gâteau à la jeune ${BERENICE}`],
  capitaine: ['Le Capitaine rame, le phare est loin derrière', 'Le Capitaine nage, le phare est loin derrière', 'Le Capitaine rame, la pluie tombe sur lui'],
  fete: ['Tout le monde danse devant la Grande Lanterne', 'Tout le monde dort devant la Grande Lanterne', 'Tout le monde danse sur le pont du moulin'],
}
/** Ce que le Capitaine se rappelle, la légende recollée. */
export const SOUVENIRS: Record<PhotoId, Replique> = {
  victor: d('capitaine', `Tous les soirs, ${VICTOR} attendait la première étoile. Moi, j’attendais ${VICTOR}.`, 'tendresse'),
  olga: d('capitaine', 'Ding, ding ! Dans le brouillard, je rentrais au port en écoutant sa clochette.', 'joie'),
  fanal: d('capitaine', 'Ce fanal est encore plus vieux que moi. Et je suis très vieux !', 'malice'),
  berenice: d('capitaine', 'Regarde comme elle était petite ! Le gardien choisit toujours le suivant.', 'tendresse'),
  capitaine: d('capitaine', 'C’est moi ! J’avais déjà ma casquette. Mais beaucoup moins de rides.', 'fierte'),
  fete: d('capitaine', 'Quelle fête ! J’ai dansé lentement. Mais j’ai dansé longtemps !', 'joie', 2),
}

export const PROPOSER = [
  d('capitaine', 'Mes vieilles photos ont perdu leurs légendes. L’air de la mer a tout décollé.', 'tristesse'),
  d('capitaine', 'Mes yeux sont fatigués. Tu m’aides à les recoller ?', 'calme'),
]
export const REPROPOSER = [d('capitaine', 'Il reste des photos sans légende. On continue ?', 'calme')]
export const TOUT_DECOLLE = [d('capitaine', 'Mille algues ! Le vent a encore tout décollé. On recommence ?', 'malice')]
export const PLUS_TARD = d('capitaine', 'Bien sûr. Ces photos ont attendu longtemps, elles attendront encore.', 'calme')
export const CONSIGNE = d('plume', 'Je regarde la photo, et je cherche sa légende.', 'curiosite')
export const RELANCE = d('plume', 'Je lis chaque légende jusqu’au bout, puis j’en touche une.', 'calme')
export const RELIRE = d('plume', 'Non, pas celle-là. Je regarde bien la photo, et je relis.', 'calme')
export const ECARTER = d('plume', 'Je mets de côté celles que j’ai déjà essayées.', 'calme')
export const FINI = d('capitaine', 'Voilà une page bien rangée. Merci, matelot.', 'joie', 2)
