// Ce que Plume dit pendant que le tableau suivant se charge (jouer.ts) : textes 68 à 77 validés par Jérémie (22/12).
// Sans DOM ni CSS : outils/voix/repliques.ts les lit hors d'une page.
const plume = (texte: string) => ({ qui: 'plume', texte })
/** La page où l'on va (le matin d'après la tempête est à la rivière, dans la page du pont). */
export const PHRASES_ATTENTE: Record<string, { qui: string; texte: string }> = {
  'tri.html': plume('La poste n’est pas loin. On y va !'),
  'tournee.html': plume('Ma sacoche est prête. Et toi ?'),
  'pont.html': plume('J’entends la rivière. On arrive bientôt !'),
  'rive-est.html': plume('L’autre rive ! Je n’y suis jamais allée.'),
  'nuit.html': plume('Ça souffle ! Vite, à l’abri !'),
  'pont.html#apres-tempete': plume('Le vent est parti. On va voir la rivière ?'),
  'montagne.html': plume('On monte, on monte… Ouf, ça grimpe !'),
  'grottes-jeu.html': plume('Un pas, puis un autre… Reste près de moi.'),
  // Lot RH, acceptée par Jérémie le 24/12 ; pas encore de voix.
  'horloge.html': plume('La grande horloge ne sonne plus… On va voir à la gare ?'),
  'bateau.html': plume('Ça balance un peu… J’aime bien !'),
}
/** Si l'attente dure. */
export const PHRASE_LONGUE = plume('Encore un tout petit instant…')
/** La fin de la partie ouverte en ligne (src/parties.ts) : la suite viendra ; une autre mascotte a sa propre partie, du début. */
export const PHRASE_A_SUIVRE = plume('Pour la suite, il faut attendre un peu ! Tu peux aussi jouer l’histoire depuis le début avec une autre mascotte.')
/** La même, le pont passé : le village reste ouvert (Jérémie, 26/12 : « continuer à explorer si il veut ou revenir à la carte »). */
export const PHRASE_A_SUIVRE_AU_VILLAGE = plume('La suite de l’histoire est encore fermée ! Tu peux continuer à explorer le village, ou revenir à la carte. Une autre mascotte peut aussi jouer depuis le début.')
/** La phrase de la page `page` (son adresse, avec ce qui suit le dièse). */
export function phraseVers(page: string): { qui: string; texte: string } | null {
  const [fichier, reste = ''] = page.split('#')
  if (reste === 'enquete' || reste === 'pepin' || page.startsWith('tournee.html#promenade') || page.startsWith('rive-est.html#promenade')) return null   // l'enquête va et vient entre ses pages : rien à redire à chaque fois
  return (reste.split('&')[0].split('=')[0] === 'apres-tempete' ? PHRASES_ATTENTE[`${fichier}#apres-tempete`] : null) ?? PHRASES_ATTENTE[fichier] ?? null
}
