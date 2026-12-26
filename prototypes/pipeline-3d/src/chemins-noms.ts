// Où mène chaque rond doré, écrit à côté de lui (Jérémie, 24/12, à l'alpage : « Je ne sais pas où vont ces flèches »). Un mot
// court, toujours là quand le rond se voit. Le même lieu porte le même nom d'où qu'on vienne, sauf dans AUTREMENT.
const NOMS: Record<string, string> = {
  'village.place': 'La place',
  'village.poste': 'La poste',
  'village.boulangerie': 'La boulangerie',
  'village.rue-de-mirabou': 'La rue de Mirabou',
  'village.gare': 'La gare',
  'village.tour-de-l-horloge': 'L’horloge',
  'port.quai': 'Le quai',
  'port.bout-du-quai': 'Le bout du quai',
  'port.ponton': 'Le bateau',
  'riviere.rive-ouest': 'Le moulin',
  'riviere.grenier': 'Le grenier',
  'riviere.berge-aux-saules': 'La berge',
  'riviere.hutte': 'Le barrage',
  'riviere.rive-est': 'La halte',
  'chemin:est': 'La forêt',
  'chemin:halte': 'La halte',
  'grottes.entree': 'Les grottes',
  'grottes.galerie': 'Les grottes',
  'grottes.terrier': 'Le terrier',
  'village.sous-la-poste': 'Le tunnel',
  'jouer:entree-des-grottes': 'Les grottes',
  'foret.lisiere': 'La halte',
  'foret.plage-est': 'La crique',
  'foret.murmures': 'La forêt',
  'montagne.alpage': 'L’alpage',
  'montagne.observatoire': 'L’observatoire',
  'montagne.sommet': 'Le sommet',
  'montagne.sentier': 'Le sentier',
  train: 'Le petit train',
}
/** Dans ce lieu-ci, un autre nom ; null : rien d'écrit. */
const AUTREMENT: Record<string, Record<string, string | null>> = {
  'port.quai': { 'village.place': 'Le village' },
  'riviere.rive-ouest': { 'village.place': 'Le village' },
  'grottes.galerie': { 'grottes.entree': 'L’entrée', 'foret.lisiere': 'La sortie' },
  'foret.plage-est': { 'foret.lisiere': 'La lisière' },
  // À la halte, l'enfant lit une adresse et cherche le bon bras du poteau : aucun de ses mots n'est redit ici.
  'riviere.rive-est': { 'riviere.rive-ouest': 'Le pont', 'foret.lisiere': 'La lisière', 'foret.murmures': null, 'montagne.alpage': null, 'montagne.observatoire': null },
}

/** Sur la place, rien d'écrit : le poteau et les enseignes suffisent (choix de Jérémie, 24/12). */
const SANS_NOM = new Set(['village.place'])

/** Le nom d'un lieu, pour la flèche qui y ramène quand on est de près. */
export const nomDuLieu = (lieu: string): string | undefined => NOMS[lieu]

export function nomDuChemin(lieu: string, vers: string): string | null {
  if (SANS_NOM.has(lieu)) return null
  const cle = vers.replace(/^aller:/, ''), ici = AUTREMENT[lieu]
  return ici && cle in ici ? ici[cle] : NOMS[cle] ?? null
}
