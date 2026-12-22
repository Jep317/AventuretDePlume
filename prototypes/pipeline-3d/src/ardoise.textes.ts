// L'ardoise du jour (jeu annexe 28, lot JA1) : tout ce qui se lit et tout ce qui se dit. PROPOSÉ, à relire en jeu par
// Jérémie. L'enfant compose le menu avec des étiquettes ; tout menu est bon, même très bizarre : on mange ce qui est écrit.
import type { Emotion } from '../../../src/adventure/noyau/emotions'
import type { Replique } from './gouter.textes'
const d = (qui: string, texte: string, nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Replique => ({ qui, texte, emotion: { nom, force, ...(nuance ? { nuance } : {}) } })

export const BASES = { soupe: 'Une soupe', tarte: 'Une tarte', salade: 'Une salade', gateau: 'Un gâteau' } as const
export const GARNIS = { cailloux: 'de cailloux', nuages: 'de nuages', chaussettes: 'de chaussettes', carottes: 'de carottes' } as const
export const SAUCES = { chocolat: 'au chocolat', moutarde: 'à la moutarde', miel: 'au miel' } as const
export type Base = keyof typeof BASES
export type Garni = keyof typeof GARNIS
export type Sauce = keyof typeof SAUCES

export const PROPOSER = [
  d('hector', 'Hum. L’ardoise de l’auberge est vide. Et moi, j’ai faim.', 'colere'),
  d('milo', 'Ici, on mange ce qui est écrit ! Tu inventes le menu ?', 'enthousiasme', 2),
]
export const REPROPOSER = [d('milo', 'On a encore faim ! Tu inventes un autre menu ?', 'joie', 2)]
export const PLUS_TARD = d('milo', 'D’accord ! On attend. Mon ventre chante déjà !', 'joie')
export const INVENTER = d('milo', 'Tu peux écrire un plat très, très bizarre !', 'joie', 2)
export const A_TABLE = d('hector', 'À table ! Ce qui est écrit est écrit.', 'fierte')
/** Hector parle de ce qu'il y a dedans, Milo de la sauce. */
export const HECTOR: Record<Garni, Replique> = {
  cailloux: d('hector', 'Des cailloux… Croc. Aïe ! Mon bec !', 'surprise', 2),
  nuages: d('hector', 'Des nuages. C’est léger. Hé ! Mon repas s’envole !', 'surprise', 2),
  chaussettes: d('hector', 'Des chaussettes ! J’espère qu’elles sont propres.', 'inquietude'),
  carottes: d('hector', 'Des carottes, bien droites. Enfin un plat sérieux.', 'fierte'),
}
export const MILO: Record<Sauce, Replique> = {
  miel: d('milo', 'Miam, du miel ! J’ai les moustaches qui collent !', 'joie', 2),
  chocolat: d('milo', 'Du chocolat ! C’est le meilleur plat du monde !', 'enthousiasme', 2),
  moutarde: d('milo', 'Ouh ! Ça pique ! J’ai les oreilles toutes chaudes !', 'surprise', 2),
}
export const MERCI = d('hector', 'Le menu reste écrit pour la journée. C’est la règle.', 'fierte')
