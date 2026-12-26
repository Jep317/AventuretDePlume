import type { Decoupage } from '../socle/ecritures'

/**
 * Les mots qui servent à agir dans le prologue et le pont, découpés à la main.
 * Source : tableau des seuils du « Socle d'écritures de l'aventure de Plume ».
 * Un mot ajouté dans un texte de défi doit être ajouté ici (le vérificateur le réclame).
 *
 * Une lettre entre parenthèses est affichée en gris (lettre muette inconnue du socle).
 * Rosalie, Lucie et Lucien portent une écriture (s = [z], c devant i) que seules les fiches sons
 * de l'école apportent (21/12) ; avant, ils étaient dits par un personnage ou lus avec Plume.
 */
export const MOTS_D_ACTION: Record<string, Decoupage> = {
  // Lettres simples, e + consonne
  Mila: 'm i l a',
  Lili: 'l i l i',
  lac: 'l a c-k',
  midi: 'm i d i',
  demie: 'd e m i muet-e',
  Mets: 'm e-ouvert muet-t muet-s',
  // u, ou, eau, é, b, t
  Lulu: 'l u l u',
  rue: 'r u muet-e',
  arbre: 'a r b r muet-e',
  Mirabou: 'm i r a b ou',
  bouleau: 'b ou l eau',
  radeau: 'r a d eau',
  trou: 't r ou',
  mur: 'm u r',
  Tire: 't i r muet-e',
  marée: 'm a r e-aigu muet-e',
  // o, f, g dur, eu
  Milo: 'm i l o',
  Lola: 'l o l a',
  Léo: 'l e-aigu o',
  Lino: 'l i n o',
  port: 'p o r muet-t',
  fagots: 'f a g-dur o muet-t muet-s',
  corde: 'c-k o r d muet-e',
  FEU: 'f eu',
  // on
  troncs: 't r on (c) muet-s',
  // c qui fait [s] devant e
  place: 'p l a c-s-e muet-e',
  // an
  banc: 'b an (c)',
  // ch
  planches: 'p l an ch muet-e muet-s',
  cloche: 'c-k l o ch muet-e',
  // d muet
  grand: 'g-dur r an muet-d',
  // s qui fait [s]
  saule: 's au l muet-e',
  sureau: 's u r eau',
  sacs: 's a c-k muet-s',
  sortie: 's o r t i muet-e',
  salle: 's a ll muet-e',
  sous: 's ou muet-s',
  // in
  matin: 'm a t in',
  Augustin: 'au g-dur u s t in',
  Firmin: 'f i r m in',
  // ss
  passe: 'p a ss muet-e',
  basse: 'b a ss muet-e',
  Pousse: 'p ou ss muet-e',
  // x muet
  cristaux: 'c-k r i s t au muet-x',
  // h
  haut: 'muet-h au muet-t',
  haute: 'muet-h au t muet-e',
  heures: 'muet-h eu r muet-e muet-s',
  Hector: 'muet-h e-ouvert c-k t o r',
  // tt
  Attache: 'a tt a ch muet-e',
  lettre: 'l e-ouvert tt r muet-e',
  // è, ê
  après: 'a p r e-grave muet-s',
  forêt: 'f o r e-circ muet-t',
  // Prénoms particuliers
  Rosalie: 'r o s-z a l i muet-e',
  Lucie: 'l u c-s-i i muet-e',
  Lucien: 'l u c-s-i ien',
  // Pont en trois voies (21/12) : les débuts de mots du plan déchiré, les mots de position du plan du barrage.
  mou: 'm ou',
  ri: 'r i',
  pas: 'p a muet-s',
  bar: 'b a r',
  grot: 'g-dur r o t',
  che: 'ch e',
  bas: 'b a muet-s',
  dessus: 'd e ss u muet-s',
  entre: 'en t r muet-e',
  devant: 'd e v an muet-t',
  // Rive est (lot RM, 21/12) : les bras du poteau, les mots du baromètre, le mot du professeur.
  alpage: 'a l p a g-doux muet-e',
  montagne: 'm on t a gn muet-e',
  observatoire: 'o b s e-ouvert r v a t oi r muet-e',
  tempête: 't em p e-circ t muet-e',
  pluie: 'p l ui muet-e',
  variable: 'v a r i a b l muet-e',
  beau: 'b eau',
  Margot: 'm a r g-dur o muet-t',
  // Nuit de tempête (lot TM, 21/12) : les deux mots d'Augustin et de Firmin.
  eau: 'eau',
  coule: 'c-k ou l muet-e',
  reste: 'r e-ouvert s t muet-e',
  // Chapitre « Là-haut » (lot MM, 22/12) : le mot de la porte d'Anatole.
  soir: 's oi r',
  // Le chantier à trois (23/12) : la taille se lit sur les deux plans.
  grosse: 'g-dur r o ss muet-e',
  petite: 'p e t i t muet-e',
  petits: 'p e t i muet-t muet-s',
  poutre: 'p ou t r muet-e',
  longue: 'l on g-dur (u) muet-e',
  rondins: 'r on d in muet-s',
  // « Qui écrit en violet ? » (lot EM, 24/12) : le carnet de Rosalie et les trois gardiens (gardiens.ts).
  tarte: 't a r t muet-e',
  mûres: 'm u-circ r muet-e muet-s',
  pattes: 'p a tt muet-e muet-s',
  Victor: 'v i c-k t o r',
  Olga: 'o l g-dur a',
  Bérénice: 'b e-aigu r e-aigu n i c-s-e muet-e',
  // L'horloge détraquée (lot HM, 24/12) : la notice, le mot d'Hector, le catalogue, les étiquettes (entières : on les vise).
  roue: 'r ou muet-e',
  douze: 'd ou z muet-e',
  dents: 'd en muet-t muet-s',
  Pose: 'p o s-z muet-e',
  Ferme: 'f e-ouvert r m muet-e',
  porte: 'p o r t muet-e',
  Tourne: 't ou r n muet-e',
  manivelle: 'm a n i v e-ouvert ll muet-e',
  avance: 'a v an c-s-e muet-e',
  montre: 'm on t r muet-e',
  heure: 'muet-h eu r muet-e',
  gemmes: 'g-doux e-ouvert mm muet-e muet-s',
  'huit dents': 'muet-h ui muet-t d en muet-t muet-s',
  'dix dents': 'd i muet-x d en muet-t muet-s',
  'douze dents': 'd ou z muet-e d en muet-t muet-s',
  'Roue d’horloge': 'r ou muet-e d muet-h o r l o g-doux muet-e',
  'Roue de vélo': 'r ou muet-e d e v e-aigu l o',
  'Roue de moulin': 'r ou muet-e d e m ou l in',
  // La fête (lot FM, 24/12) : les planches des trois carrefours.
  sapins: 's a p in muet-s',
  lapins: 'l a p in muet-s',
  savons: 's a v on muet-s',
  pont: 'p on muet-t',
  pot: 'p o muet-t',
  poche: 'p o ch muet-e',
  clé: 'c-k l e-aigu',
}
