// Le PLAN DE L'ÎLE (22/12, Jérémie : « attention particulière à la cohérence, même dessin et bonne position ; mets à
// jour la carte de l'île et respecte un peu plus les échelles »). La seule source des positions : l'île vue de loin
// (ile-monde.ts) et la carte (ile.html) la lisent toutes les deux.
// Repère : celui de la rive ouest (riviere-relief.ts), en vrais mètres : le pont du moulin en (0, 0), la rivière le long
// de z, x vers l'est, -z vers la montagne, la mer au sud (+z). Les lieux déjà bâtis y gardent leur place de la 3D :
// moulin, gare, halte, observatoire, alpage, montagne du Grand Sapin (halte-relief.ts : la halte est à x + 28).
// Seule différence : y = 0 est ici le niveau de la MER (le pont du moulin est à PONT_Y).
import { SOMMET } from './riviere-relief'

export type P2 = [number, number]
export const PONT_Y = 5

/** La côte, point par point, dans le sens des aiguilles d'une montre vue d'en haut (depuis l'embouchure vers l'ouest). */
export const COTE: P2[] = [
  [-9, 61], [-20, 64], [-32, 60], [-42, 54.5], [-47, 52.4], [-54, 52.4], [-56.5, 55], [-62, 56], [-67, 55.5], [-75, 57.5], [-84, 60], [-93, 53], [-99, 40], [-109, 31], [-122, 24],
  [-133, 8], [-137, -14], [-146, -40], [-150, -72], [-141, -104], [-120, -128], [-92, -150], [-58, -168], [-18, -176], [26, -182], [70, -186],
  [112, -178], [144, -156], [160, -124], [158, -90], [148, -62], [150, -36], [141, -12], [126, 8], [118, 30], [104, 46], [88, 52], [74, 62], [63, 66],
  [56, 58], [47, 54], [38, 57], [31, 66], [21, 67], [12, 61],
]
/** L'îlot du phare : au large, devant le port (on le voit du quai et du ponton, à droite en regardant la mer) ; une digue de
 *  pierre le relie à la pointe à marée basse. */
export const PHARE = { x: -86, z: 108, r: 7 }
/** La digue du phare, de l'îlot à la pointe à l'ouest du port. */
export const DIGUE: [P2, P2] = [[PHARE.x + 0.5, PHARE.z - 6], [-85, 61]]

/** Les collines : [x, z, hauteur, rayon] (au-dessus du sol autour). */
export const COLLINES: [number, number, number, number][] = [
  [-22, -40, 15, 24], [-62, -44, 19, 30], [-100, -52, 17, 30], [-126, -20, 10, 20], [-80, -88, 22, 34], [-84, 42, 6, 13], [-20, 44, 3.5, 12],
  [50, 14, 8, 18], [84, 20, 11, 22], [112, -14, 15, 26], [68, -14, 9, 22], [128, -60, 16, 30], [28, 46, 4, 14],
]
/** Les replats où un lieu est posé : [x, z, rayon, hauteur]. */
export const REPLATS: [number, number, number, number][] = [
  [22, -46, 5, 21], [80, -49, 8, 27], [42.5, -4, 4, 9.2], [-100, 4, 14, 6], [33, -1, 6, PONT_Y + 0.6],
]
/** La voie du petit train : village de la côte → gare de Mirabou → pont → halte ; [x, z, hauteur]. */
export const VOIE: [number, number, number][] = [
  [-106, -5, 6], [-92, -4, 6], [-76, -6, 6.6], [-63, -1.8, 7], [-54, -0.45, 7], [-35, -0.45, 7], [-24, -0.45, 6.4], [-12, -0.45, PONT_Y], [0, -0.45, PONT_Y], [12, -0.45, PONT_Y], [24, -0.45, PONT_Y + 0.6], [29.5, -0.45, PONT_Y + 0.6],
]
/** Les chemins (polylignes). */
export const CHEMINS: Record<string, P2[]> = {
  port: [[-56, 49], [-62.4, 48.4], [-65, 45.8], [-64.6, 42.8], [-61.4, 39.5], [-56.8, 37.1], [-49, 34.4]],
  rue: [[-40, 29], [-39, 22], [-38, 14], [-39, 9.5]],
  pont: [[-36, 33], [-28.8, 34.2], [-24.5, 30], [-22.5, 19], [-20.5, 10.5], [-14, 5], [-6, 1.2], [6, 1.2]],
  saules: [[-8, 2], [-10, 8], [-9, 15]],
  grottes: [[-13, 2], [-15, -8], [-19, -18], [-20, -26.5]],
  hutte: [[-6, 0], [-8, -9], [-9, -17], [-5.8, -19]],
  halte: [[6, 1.2], [16, 1.6], [28, 1.4], [36, 0], [42.5, -4]],
  debarcadere: [[27, 2], [20, 7], [13, 12], [8.5, 13]],
  berge: [[27, -2], [18, -8], [10, -16], [5, -19.4], [1.8, -19]],
  plage: [[43, -2], [46, 10], [48, 26], [47, 42], [47, 52]],
  foret: [[43, -5], [48.9, -9.0], [49.4, -18.9], [43.4, -24.8], [57.2, -30.3], [47.3, -40.9], [62.5, -47.4], [69.6, -50.3], [74, -51], [80, -47]],
  jardin: [[-22.6, 20.4], [-18, 21]],
  observatoire: [[34, -4], [32, -14], [28, -24], [27, -34], [24, -42]],
  sommet: [[80, -52], [74, -62], [66, -70], [70, -80], [58, -86], [62, -95], [51, -102], [47, -111]],
}

/** Le port : un seul front de mer, à une seule hauteur, d'ouest en est : la rive et ses maisons, le quai de bois, le quai de pierre
 *  d'où part le ponton. Le terrain y est plat ; [x0, x1, z0, z1]. */
export const PORT: { h: number; plats: [number, number, number, number][] } = { h: 1.0, plats: [[-62.4, -31.6, 45.8, 52.8], [-62.4, -55.8, 45.8, 54.8]] }
/** Les chemins pavés (les autres sont en terre). */
export const PAVES_CHEMINS = new Set(['port'])
/** Les ruisseaux des décors, de la source au bout : celui du jardin des mots (src/jardin-monde.ts) ; celui de la forêt des
 *  Murmures (src/murmures-relief.ts), qui devient celui de la halte (src/halte-relief.ts) et passe la voie au ponceau. */
export const RUISSEAUX: Record<string, P2[]> = {
  jardin: [[-16.2, 8.5], [-14.8, 11.4], [-13.1, 13.6], [-11.5, 15.3], [-10.6, 17.1], [-10.2, 19.0], [-10.3, 20.8], [-10, 22.6], [-9, 24.6], [-7.2, 26.8], [-4.5, 29.5], [-1.5, 31]],
  foret: [[75.0, -70.0], [71.9, -62.5], [68.7, -54.9], [66.2, -48.9], [64.8, -43.5], [63.4, -37.7], [61.8, -31.9], [60.4, -26.0], [58.8, -20.2], [57.0, -14.5], [47.5, -11.5], [44, -9.6], [39, -8.6], [34, -7.4], [28, -7.0], [22, -6.4], [17.5, -4.8], [16, -2.4], [16, -0.45], [15.8, 1.6], [14, 4.4], [10.5, 7.5], [6, 10.5], [3.2, 13]],
}
/** Les sols pavés : la place, la place de la gare, le port ; [x, z, rayon]. */
export const PAVES: [number, number, number][] = [[-42.5, 33, 6], [-39.5, 9.6, 5], [-101, 7.5, 4]]

/** Un lieu de l'histoire : son nom sur la carte (outils/carte-ile.cjs). `genre` : déjà joué dans le jeu, ou prévu plus
 *  tard. `nomEn` : où écrire le nom, en pixels de la carte depuis le lieu (un trait les relie s'il est loin). */
export interface Lieu { nom: string; en: P2; genre: 'jeu' | 'plus-tard'; nomEn?: P2 }
export const LIEUX: Record<string, Lieu> = {
  phare: { nom: 'Phare', en: [PHARE.x, PHARE.z], genre: 'plus-tard', nomEn: [0, 44] },
  marche: { nom: 'Marché, plage aux épaves', en: [-84, 55], genre: 'plus-tard', nomEn: [-56, -30] },
  quai: { nom: 'Quai', en: [-52, 52], genre: 'jeu', nomEn: [-10, 52] },
  ponton: { nom: 'Ponton', en: [-41, 58], genre: 'jeu', nomEn: [0, 44] },
  place: { nom: 'Place de Mirabou', en: [-42.5, 34], genre: 'jeu', nomEn: [80, 46] },
  poste: { nom: 'Poste', en: [-47.5, 29], genre: 'jeu', nomEn: [-74, 4] },
  boulangerie: { nom: 'Boulangerie', en: [-34.5, 30], genre: 'jeu', nomEn: [92, 22] },
  auberge: { nom: 'Auberge', en: [-41.5, 25], genre: 'plus-tard', nomEn: [-104, -22] },
  rue: { nom: 'Rue de la Gare', en: [-38, 13], genre: 'jeu', nomEn: [-128, -8] },
  gare: { nom: 'Gare', en: [-42, 4], genre: 'jeu', nomEn: [-64, -20] },
  cote: { nom: 'Village de la côte', en: [-102, 6], genre: 'plus-tard', nomEn: [0, 50] },
  jardin: { nom: 'Jardin des mots', en: [-14, 20], genre: 'jeu', nomEn: [96, 34] },
  moulin: { nom: 'Moulin et pont', en: [-7, -3], genre: 'jeu', nomEn: [96, 24] },
  saules: { nom: 'Berge aux saules', en: [-9, 15], genre: 'jeu', nomEn: [44, 32] },
  hutte: { nom: 'Hutte des castors, passerelle', en: [0.7, -21.5], genre: 'jeu', nomEn: [136, -6] },
  grottes: { nom: 'Entrée des grottes', en: [-20, -26], genre: 'jeu', nomEn: [-60, -44] },
  debarcadere: { nom: 'Débarcadère', en: [13, 12], genre: 'jeu', nomEn: [86, 40] },
  halte: { nom: 'Halte', en: [31, -1], genre: 'jeu', nomEn: [16, -26] },
  lisiere: { nom: 'Lisière', en: [43, -5], genre: 'jeu', nomEn: [54, 10] },
  plage: { nom: 'Plage est, crique', en: [47, 54], genre: 'jeu', nomEn: [6, 50] },
  foret: { nom: 'Forêt des Murmures, cabane', en: [46.3, -26.7], genre: 'jeu', nomEn: [140, 14] },
  observatoire: { nom: 'Observatoire', en: [22, -46], genre: 'jeu', nomEn: [84, -30] },
  alpage: { nom: 'Alpage de Gisèle', en: [80, -49], genre: 'jeu', nomEn: [96, -34] },
  lanterne: { nom: 'Grande Lanterne', en: [SOMMET.x, SOMMET.z], genre: 'plus-tard', nomEn: [126, 4] },
}

/** Les passages de l'histoire qui ne sont pas des chemins au sol. `genre` : par la mer, sur l'eau de la rivière, sous
 *  terre, ou pas encore décidé ; `nomA`, `nomEn` : où la carte écrit le nom (de 0 à 1 le long, puis décalage en pixels). */
export interface Passage { points: P2[]; genre: 'mer' | 'riviere' | 'dessous' | 'a-decider'; nom?: string; nomA?: number; nomEn?: P2 }
export const PASSAGES: Passage[] = [
  { points: [[-38, 120], [-41, 98], [-50, 74], [-56, 58]], genre: 'mer', nom: 'arrivée en mer', nomA: 0.25, nomEn: [70, 4] },
  { points: [[-40, 62], [-20, 76], [10, 82], [34, 74], [45, 60]], genre: 'mer', nom: 'bateau des loutres (marée haute)', nomA: 0.5, nomEn: [0, 24] },
  { points: [[-8, 15], [2, 13], [12, 12]], genre: 'riviere' },
  { points: [[-3, -17], [6, -17]], genre: 'riviere' },
  { points: [[-47, 27], [-40, 10], [-28, -10], [-21, -23]], genre: 'dessous', nom: 'tunnel des lettres', nomA: 0.88, nomEn: [-84, -8] },
  { points: [[-19, -26], [6, -30], [30, -18], [42, -6]], genre: 'dessous', nom: 'grande galerie', nomA: 0.45, nomEn: [44, -14] },
  { points: [[35, -0.5], [60, 10], [92, 26], [112, 28]], genre: 'a-decider', nom: 'suite de la ligne ?', nomA: 0.75, nomEn: [0, -14] },
]

/** De combien les bâtiments sont grossis par rapport au terrain : 1 serait l'échelle exacte ; un peu plus, pour qu'on
 *  reconnaisse la poste à 50 m. Les arbres suivent la même règle : aucun n'est plus haut que la tour de la gare. */
export const GROS = 1.45

/** Les bâtiments : la miniature du VRAI objet (outils/miniatures.ts), sa place, son lacet, et s'il le faut son échelle ;
 *  `y` : posé à cette hauteur au lieu du sol. */
export interface Pose3 { o: string; en: P2; lacet?: number; k?: number; y?: number }
const S = 0, E = Math.PI / 2, O = -Math.PI / 2, N = Math.PI
export const BATIMENTS: Pose3[] = [
  { o: 'quai_phare', en: [PHARE.x, PHARE.z], k: 1.9, lacet: 0.5, y: 2.2 },
  // le port (le quai regarde la mer), le ponton à l'est
  { o: 'quai', en: [-52, 52], lacet: N }, { o: 'quai_rive', en: [-55.8, 52], lacet: N }, { o: 'quai_cabane', en: [-47.6, 49.4], lacet: S, k: 1.5 },
  { o: 'rue_maison_b', en: [-69.4, 47.4], lacet: 0.5 }, { o: 'rue_maison_a', en: [-57.4, 44.2] }, { o: 'place_maison', en: [-52.6, 44.2] }, { o: 'rue_maison_c', en: [-47.8, 44.2] },
  { o: 'ponton_jetee', en: [-41, 53], lacet: O },
  // la place : la poste, l'auberge, la boulangerie, la fontaine
  { o: 'place_poste', en: [-47.5, 28] }, { o: 'place_auberge', en: [-41.5, 26.6] }, { o: 'boulangerie', en: [-34.5, 31], lacet: -0.7 },
  { o: 'place_maison', en: [-52.6, 30.5], lacet: 0.5 }, { o: 'place_fontaine', en: [-42.6, 33.6], k: 1.2 }, { o: 'rue_maison_c', en: [-31, 26.4], lacet: -0.3 },
  // la rue de la Gare, en montant
  { o: 'rue_maison_a', en: [-44, 20.6], lacet: 0.25 }, { o: 'rue_maison_b', en: [-34, 19.6], lacet: -0.25 }, { o: 'rue_maison_c', en: [-43, 14.4], lacet: 0.25 }, { o: 'rue_maison_a', en: [-32.6, 13], lacet: -0.2 },
  { o: 'rue_maison_b', en: [-50.4, 6], lacet: 0.3 }, { o: 'place_maison', en: [-31.6, 6.8], lacet: -0.25 }, { o: 'rue_maison_a', en: [-49.4, 11.6], lacet: 0.2 }, { o: 'rue_maison_c', en: [-50.6, 18.8], lacet: 0.1 }, { o: 'rue_maison_b', en: [-26.4, 16.2], lacet: -0.3 },
  { o: 'train_gare', en: [-42, 5.2] },
  // le village de la côte (plus tard)
  { o: 'rue_maison_c', en: [-108, 3], lacet: 0.3 }, { o: 'rue_maison_a', en: [-102, 5.4], lacet: 0.1 }, { o: 'place_maison', en: [-96, 3.4], lacet: -0.1 }, { o: 'rue_maison_b', en: [-104.6, 11.4], lacet: 0.2 }, { o: 'rue_maison_c', en: [-97.6, 11], lacet: -0.15 },
  // la rivière : le moulin, le pont (emporté au milieu, comme au chapitre du pont), la hutte et le barrage
  { o: 'moulin', en: [-8, -3.6], k: 1.2 }, { o: 'pont', en: [0, 0], k: 1, y: PONT_Y }, { o: 'pont_casse', en: [0, 0], k: 1, y: PONT_Y },
  { o: 'hutte', en: [0.7, -22.1], k: 1.7 }, { o: 'grottes_bouche', en: [-20, -27], k: 1.5 },
  // la rive est
  { o: 'halte_quai', en: [33, 0] }, { o: 'halte_abri', en: [29, -2] }, { o: 'plage_debarcadere', en: [43, 57], lacet: O },
  { o: 'murmures_cabane', en: [33.6, -46.8], k: 0.8 }, { o: 'halte_observatoire', en: [22, -46], k: 1.25 }, { o: 'alpage_ferme', en: [80, -50], k: 1.15, lacet: 0.26 },
  { o: 'halte_lanterne', en: [SOMMET.x, SOMMET.z], k: 1.15 },
]
/** Les barques du port. */
export const BARQUES: Pose3[] = [{ o: 'quai_barque', en: [-51, 58], lacet: 0.4, k: 2 }, { o: 'quai_barque', en: [-68, 60], lacet: 2.6, k: 2 }, { o: 'quai_barque', en: [-34, 61], lacet: 1.2, k: 2 }]
