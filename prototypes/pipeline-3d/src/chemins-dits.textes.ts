// Les choix de chemins que Plume (ou la mascotte) se dit à voix haute (Jérémie, 23/12 : « Oh, je pourrais prendre cette rue
// pour aller là-bas […] il faut qu'elle puisse à chaque fois dire un peu les choix qu'elle a »). Par lieu, puis par
// chemin : une phrase courte. PROPOSÉS, à relire en jeu.
// Jamais où est une lettre, ni ce que l'enfant doit lire : à la halte, aucun mot des bras du poteau.
// (Pendant le prologue, le but est dit autrement : src/adventure/histoire/prologue.ts.)
const plume = (texte: string) => ({ qui: 'plume', texte })
const PLACE = plume('Par là, je retourne sur la place.'), QUAI = plume('Par là, je reviens au quai.'), GROTTE = plume('Je pourrais entrer dans la grotte.')

/** Un chemin encore fermé, quand on touche son panneau (Jérémie, 23/12 : « Comment justifier la fermeture temporaire ? ») :
 *  `tournee`, il reste des lettres (Plume redit ensuite le but du moment) ; `barnabe`, il ne manque que d'aller voir Barnabé
 *  (Jérémie, 26/12). Le soir, c'est TROP_TARD (prologue.ts) : l'auberge. PROPOSÉS, à relire en jeu. */
export const FERMES: Record<string, Record<string, { tournee: { qui: string; texte: string }; barnabe: { qui: string; texte: string } }>> = {
  'village.place': { 'riviere.rive-ouest': { tournee: plume('Le moulin, c’est loin. Je finis d’abord ma tournée !'), barnabe: plume('Le moulin, c’est loin. D’abord, je vais voir Barnabé à la poste, pour finir ma tournée !') } },
}
/** En promenade au pont après la fin de la partie ouverte en ligne, le chemin de l'autre rive (Jérémie, 26/12 : « une réplique
 *  quand il essaye d'aller à la suite pour lui dire c'est bloqué »). PROPOSÉE. */
export const SUITE_FERMEE = plume('Par là, c’est la suite de l’histoire. Elle est encore fermée ! En attendant, on peut se promener au village.')

/** La halte de l'autre rive, où le petit train dépose Plume en promenade (Jérémie, 26/12) : en arrivant ; puis ce qui y est
 *  encore la suite de l'histoire (la longue-vue, le poteau, la station, la forêt). PROPOSÉES. */
export const A_LA_HALTE = plume('Me voilà à la halte, de l’autre côté de la rivière !')
export const HALTE_FERMEE = plume('Ça, c’est pour la suite de l’histoire. Elle est encore fermée ! En attendant, je peux reprendre le petit train.')

export const PAR_OU = plume('Voyons, par où je pourrais aller ?')
export const CHEMINS: Record<string, Record<string, { qui: string; texte: string }>> = {
  'village.place': {
    'village.rue-de-mirabou': plume('Je pourrais prendre cette rue : c’est la rue de Mirabou.'),
    'village.poste': plume('Je pourrais entrer à la poste, voir Barnabé.'),
    'village.boulangerie': plume('Je pourrais passer à la boulangerie. Ça sent bon !'),
    'port.quai': plume('Par ici, je descends au port.'),
    'riviere.rive-ouest': plume('Par là, je vais au moulin.'),
  },
  'village.poste': {
    'village.place': plume('Par la porte, je sors sur la place.'),
    'village.sous-la-poste': plume('Par ce trou, je descends sous la poste.'),
  },
  // Le passage de Mamie (chapitre « Qui écrit en violet ? », lot JE4) : où mène la corde, on le découvre.
  'village.sous-la-poste': {
    'grottes.terrier': plume('La corde continue par là.'),
    'village.poste': plume('Par ces marches, je remonte à la poste.'),
  },
  'grottes.terrier': {
    'village.sous-la-poste': plume('Par le tunnel, je remonte à la poste.'),
    'grottes.galerie': plume('Derrière la vieille porte, ce sont les grottes.'),
  },
  'grottes.galerie': { 'grottes.terrier': plume('Par la vieille porte, je retourne au terrier.') },
  'village.rue-de-mirabou': { 'village.place': PLACE, 'village.gare': plume('Au bout de la rue, il y a la gare et la grande horloge.') },
  'village.gare': { 'village.rue-de-mirabou': plume('Par là, je retourne dans la rue de Mirabou.'), 'village.tour-de-l-horloge': plume('Je pourrais monter dans la tour de l’horloge.') },
  'village.tour-de-l-horloge': { 'village.gare': plume('Par l’escalier, je redescends sur la place de la gare.') },
  'village.boulangerie': { 'village.place': PLACE },
  'port.quai': {
    'village.place': plume('Par cette rue, je remonte au village.'),
    'port.bout-du-quai': plume('Par ici, je vais au bout du quai.'),
    'port.ponton': plume('Je pourrais aller voir le bateau d’Ondine.'),
  },
  'port.bout-du-quai': { 'port.quai': QUAI },
  'port.ponton': { 'port.quai': QUAI },
  'riviere.rive-ouest': {
    'chemin:est': plume('De l’autre côté du pont, un chemin va vers la forêt.'),
    'riviere.grenier': plume('Je pourrais monter au grenier du moulin.'),
    'riviere.berge-aux-saules': plume('Ce sentier descend à la berge aux saules.'),
    'grottes.entree': plume('Ce sentier monte aux grottes.'),
    'village.place': plume('Par ce chemin, je rentre au village.'),
  },
  'riviere.rive-est': {
    'foret.lisiere': plume('Ce chemin va sous les arbres.'),
    'riviere.rive-ouest': plume('Par là, je redescends vers le pont.'),
    'riviere.berge-aux-saules': plume('Ce chemin descend au débarcadère.'),
    'riviere.hutte': plume('Par ici, je vais au barrage des castors.'),
    train: plume('Je pourrais prendre le petit train.'),
  },
  'foret.lisiere': {
    'riviere.rive-est': plume('Par là, je monte à la halte du petit train.'),
    'foret.plage-est': plume('Par ici, je descends à la crique.'),
    'grottes.galerie': plume('Je pourrais retourner dans les grottes.'),
    'foret.murmures': plume('Ce sentier monte dans la grande forêt.'),
  },
  'grottes.entree': {
    'jouer:entree-des-grottes': GROTTE,
    'grottes.galerie': GROTTE,
    'riviere.rive-ouest': plume('Par là, je redescends à la rivière.'),
  },
  'foret.murmures': {
    'montagne.alpage': plume('En haut, le sentier monte à l’alpage.'),
    'foret.lisiere': plume('En bas, le sentier retourne vers la halte.'),
  },
  'montagne.alpage': {
    'foret.murmures': plume('Par là, je redescends dans la forêt.'),
    'montagne.observatoire': plume('Par ici, je vais à l’observatoire.'),
    'montagne.sentier': plume('Et là, le sentier monte vers le sommet.'),
  },
  'montagne.observatoire': {
    'riviere.rive-est': plume('L’escalier redescend vers la halte.'),
    'montagne.alpage': plume('Ce sentier va à l’alpage.'),
  },
}
