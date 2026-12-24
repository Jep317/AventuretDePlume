// Le PLAN DE L'ÎLE (22/12, Jérémie : « attention particulière à la cohérence, même dessin et bonne position ; mets à
// jour la carte de l'île et respecte un peu plus les échelles »). La seule source des positions : l'île vue de loin
// (ile-monde.ts) et la carte (ile.html) la lisent toutes les deux.
// Repère : celui de la rive ouest (riviere-relief.ts), en vrais mètres : le pont du moulin en (0, 0), la rivière le long
// de z, x vers l'est, -z vers la montagne, la mer au sud (+z). Les lieux déjà bâtis y gardent leur place de la 3D :
// moulin, gare, halte, observatoire, alpage, montagne du Grand Sapin (halte-relief.ts : la halte est à x + 28).
// Seule différence : y = 0 est ici le niveau de la MER (le pont du moulin est à PONT_Y).
import { SOMMET } from './riviere-relief'
import { TRACE } from './ruisseau'
import { ALPAGE } from './alpage-place'
import { MONTEE, SOURCE } from './sentier-place'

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
  [22, -46, 5, 21], [80, -49, 8, ALPAGE.y], [42.5, -4, 4, 9.2], [-100, 4, 14, 6], [33, -1, 6, PONT_Y + 0.6],
]
/** La voie du petit train : village de la côte → gare de Mirabou → pont → halte ; [x, z, hauteur]. */
export const VOIE: [number, number, number][] = [
  [-106, -5, 6], [-92, -4, 6], [-76, -6, 6.6], [-63, -1.8, 7], [-54, -0.45, 7], [-35, -0.45, 7], [-24, -0.45, 6.4], [-12, -0.45, PONT_Y], [0, -0.45, PONT_Y], [12, -0.45, PONT_Y], [24, -0.45, PONT_Y + 0.6], [29.5, -0.45, PONT_Y + 0.6],
]
/** Les chemins (polylignes), aux places que montrent les décors du jeu : chacun part d'un autre chemin ou d'un lieu, et
 *  arrive à un lieu ; jamais un bout dans l'herbe (src/survol.test.ts). Là où l'un passe la voie ou un ruisseau, des
 *  planches se posent seules (ile-monde.ts). */
export const CHEMINS: Record<string, P2[]> = {
  port: [[-56, 49], [-62.4, 48.4], [-65, 45.8], [-64.6, 42.8], [-61.4, 39.5], [-56.8, 37.1], [-49, 34.4]],
  // la rue de Mirabou, entre ses deux rangées de maisons (scene/rue.decor.json), de la place à la place de la gare
  rue: [[-43.9, 31], [-43.9, 24], [-43.9, 17], [-43.5, 9.6]],
  // du village au pont (cheminOuest, riviere-relief.ts) : il longe le quai du petit train, côté rivière
  pont: [[-36, 33], [-28.8, 34.2], [-24.5, 30], [-22.5, 19], [-21, 10.5], [-18, 5.6], [-14.5, 3.6], [-10.5, 3.05], [-7.6, 2.3], [-5.6, 0.95], [5.6, 0.95]],
  // le sentier de la grève aux saules (surSentierBerge, berge-relief.ts)
  saules: [[-9.6, 2.95], [-7.4, 4.4], [-5.9, 6.2], [-5.5, 8.5], [-5, 10.4], [-3.9, 11.6]],
  // du quai, par-dessus la voie, à la bouche des grottes (SENTIER_GROTTES, puis scene/grottes-entree.lieu.json)
  grottes: [[-12.6, 3.2], [-12.5, -1.8], [-11.6, -5], [-11.2, -9], [-12.4, -13], [-15.4, -16.4], [-16.6, -19.6], [-18.4, -22.4], [-19.6, -24.4], [-20, -26.4]],
  // derrière le moulin, puis le long de l'eau jusqu'aux castors (scene/hutte.lieu.json)
  hutte: [[-12.1, -3.2], [-9.6, -4.3], [-7.6, -6], [-7.1, -8.4], [-6.9, -11], [-7, -13.8], [-7.5, -16.2], [-6.4, -18.7]],
  // la rive est : les chemins de la halte (CHEMINS, halte-relief.ts), à x + 28
  halte: [[5.6, 0.95], [11, 1], [18, 1], [24, 0.95], [29.8, 0.9], [31.6, -0.3], [34.5, -1.6], [37.5, -2.6], [42.2, -3.2]],
  debarcadere: [[21, 1], [18.5, 3.2], [15.4, 6.4], [12.2, 9.6], [10.6, 11.8], [8.4, 12.8], [5.9, 12.9]],
  berge: [[12.5, 1], [12.2, -1.5], [10.4, -3.8], [7.5, -6.5], [5, -10.5], [3.2, -15], [2.4, -18.8]],
  plage: [[41.4, -3.1], [43.5, -2], [45, 2], [46.5, 7], [48, 13], [49.6, 22], [48.6, 34], [47, 44], [47, 52]],
  foret: [[37.5, -2.6], [38.3, -4.2], [38, -6.2], [37.5, -8.24], [37, -10.3], [37.9, -12.8], [41, -15.4], [45, -17.4], [49.4, -18.9], [43.4, -24.8], [57.2, -30.3], [47.3, -40.9], [62.5, -47.4], [69.6, -50.3], [74, -51], [80, -47]],
  // au bord des parcelles (jardin-monde.ts)
  jardin: [[-22.6, 20.6], [-19.5, 21.4], [-16, 21.4], [-11.3, 21.2]],
  // de la halte à la terrasse (scene/halte.lieu.json, puis CHEMIN d'observatoire-relief.ts)
  observatoire: [[30.3, 0.8], [30.7, -1.8], [31.1, -3.6], [30.7, -5.2], [30.5, -7.17], [30.2, -9.2], [29.2, -11.6], [27.8, -14.4], [27.4, -18], [26.4, -22], [26.6, -25.6], [25, -28.6], [25.2, -31.6], [23.9, -34.4], [25, -37], [23.8, -39.4], [23.4, -41.4]],
  // le sentier de l'alpage (SENTIER, alpage-relief.ts), puis la montée de la fête (sentier-place.ts), jusqu'au plateau de la Lanterne (sommet-place.ts)
  sommet: [[80, -49], [82.2, -51.5], [81.6, -55.8], [79, -61], [75.7, -66.9], [72, -73.8], ...MONTEE.map(([x, z]): P2 => [x, z]), [48.6, -116.6]],
}
/** Les petits sentiers, plus étroits que les chemins : leur demi-largeur (m). */
export const SENTIERS: Record<string, number> = { saules: 0.6, grottes: 0.6, hutte: 0.6, berge: 0.6, debarcadere: 0.65, observatoire: 0.65, jardin: 0.42 }

/** Le port : un seul front de mer, à une seule hauteur, d'ouest en est : la rive et ses maisons, le quai de bois, le quai de pierre
 *  d'où part le ponton. Le terrain y est plat ; [x0, x1, z0, z1]. */
export const PORT: { h: number; plats: [number, number, number, number][] } = { h: 1.0, plats: [[-62.4, -31.6, 45.8, 52.8], [-62.4, -55.8, 45.8, 54.8]] }
/** Les chemins pavés (les autres sont en terre). */
export const PAVES_CHEMINS = new Set(['port', 'rue'])
/** Les ruisseaux des décors, de la source au bout : celui du jardin des mots, qui vient
 *  des grottes (src/ruisseau.ts) ; celui de la forêt des
 *  Murmures (src/murmures-relief.ts), qui sort des rochers sous l'alpage et devient celui de la halte (src/halte-relief.ts) et passe sous le pont de la halte. */
export const RUISSEAUX: Record<string, P2[]> = {
  jardin: TRACE.map(([x, z]): P2 => [x, z]),
  foret: [[67.8, -52.4], [66.2, -48.9], [64.8, -43.5], [63.4, -37.7], [61.8, -31.9], [60.4, -26.0], [58.8, -20.2], [57.0, -14.5], [47.5, -11.5], [44, -9.6], [39, -8.6], [34, -7.4], [28, -7.0], [22, -6.4], [17.5, -4.8], [16, -2.4], [16, -0.45], [15.8, 1.6], [14, 4.4], [10.5, 7.5], [6, 10.5], [3.2, 13]],
  // celui de l'alpage (RUISSEAU_HAUT, RUISSEAU_BAS, alpage-relief.ts) : du flanc de la montagne à la mer, à l'est ; plus haut, le torrent du sentier du sommet (sentier-place.ts)
  alpage: [...SOURCE, [68.1, -91.9], [72.7, -87.9], [71.8, -81.5], [76.4, -78.1], [77.7, -73.7], [76.7, -69.4], [79.5, -66.2], [82.5, -64], [82, -60.7], [82.4, -58.3], [84.3, -55.3], [85.3, -52], [87, -48.8], [90.2, -46.5], [94.7, -43], [101.6, -37.9], [111.1, -29.5], [119, -25.5], [128, -26], [136, -23.5], [148, -21]],
}
/** Les sols pavés : la place, la place de la gare, le port ; [x, z, rayon]. */
export const PAVES: [number, number, number][] = [[-42.5, 33, 6], [-39.5, 9.6, 5], [-101, 7.5, 4]]

/** Le souterrain de Mamie Bérénice (chapitre du mystère), de sous le vieux meuble de la poste jusqu'à son terrier, puis la
 *  vieille porte en bois de la galerie des grottes. Il passe sous la rue, la voie du train et le ruisseau du jardin, et
 *  arrive par l'EST du terrier (la porte des grottes est à l'ouest) : c'est ce que montrent les décors (src/souterrain-relief.ts,
 *  src/grottes-relief.ts, `NICHE`) ; src/survol.test.ts le vérifie. En vrai il fait 80 m ; dans le jeu, un bout de 15 m. */
export const TERRIER: P2 = [-14.4, -35.1]
export const PORTE_GROTTES: P2 = [-18, -35.1]
export const TUNNEL: P2[] = [[-48, 27.2], [-45.6, 20], [-37.5, 9], [-30, -4], [-22, -14], [-14.6, -22], [-10.6, -29], [-10.4, -33.4], [-12.2, -35.6], TERRIER, PORTE_GROTTES]

/** La tour de l'horloge, à côté de la gare (chapitre de l'horloge détraquée) : la changer de place, c'est ici, dans
 *  scene/rue.decor.json et dans scene/train.decor.json (src/survol.test.ts vérifie qu'ils sont d'accord). */
export const TOUR_HORLOGE: P2 = [-37.95, 3.9]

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
  rue: { nom: 'Rue de la Gare', en: [-43.9, 16], genre: 'jeu', nomEn: [-128, -8] },
  gare: { nom: 'Gare', en: [-42, 4], genre: 'jeu', nomEn: [-64, -20] },
  tour: { nom: "Tour de l'horloge", en: TOUR_HORLOGE, genre: 'plus-tard', nomEn: [44, -34] },
  cote: { nom: 'Village de la côte', en: [-102, 6], genre: 'plus-tard', nomEn: [0, 50] },
  jardin: { nom: 'Jardin des mots', en: [-14, 20], genre: 'jeu', nomEn: [96, 34] },
  moulin: { nom: 'Moulin et pont', en: [-7, -3], genre: 'jeu', nomEn: [96, 24] },
  saules: { nom: 'Berge aux saules', en: [-5, 12.5], genre: 'jeu', nomEn: [44, 32] },
  hutte: { nom: 'Hutte des castors, passerelle', en: [0.7, -21.5], genre: 'jeu', nomEn: [136, -6] },
  grottes: { nom: 'Entrée des grottes', en: [-20, -26], genre: 'jeu', nomEn: [-60, -44] },
  terrier: { nom: 'Terrier de Mamie Bérénice', en: TERRIER, genre: 'plus-tard', nomEn: [40, -58] },
  debarcadere: { nom: 'Débarcadère', en: [7.9, 12.9], genre: 'jeu', nomEn: [86, 40] },
  halte: { nom: 'Halte', en: [31, -1], genre: 'jeu', nomEn: [16, -26] },
  lisiere: { nom: 'Lisière', en: [43, -5], genre: 'jeu', nomEn: [54, 10] },
  plage: { nom: 'Plage est, crique', en: [47, 54], genre: 'jeu', nomEn: [6, 50] },
  foret: { nom: 'Forêt des Murmures, cabane', en: [46.3, -26.7], genre: 'jeu', nomEn: [140, 14] },
  observatoire: { nom: 'Observatoire', en: [22, -46], genre: 'jeu', nomEn: [84, -30] },
  alpage: { nom: 'Alpage de Gisèle', en: [80, -49], genre: 'jeu', nomEn: [96, -34] },
  sentier: { nom: 'Sentier du sommet', en: [62, -100.5], genre: 'jeu', nomEn: [118, -14] },
  lanterne: { nom: 'Sommet, Grande Lanterne', en: [SOMMET.x, SOMMET.z], genre: 'jeu', nomEn: [126, 4] },
}

/** Les passages de l'histoire qui ne sont pas des chemins au sol. `genre` : par la mer, sur l'eau de la rivière, sous
 *  terre, ou pas encore décidé ; `nomA`, `nomEn` : où la carte écrit le nom (de 0 à 1 le long, puis décalage en pixels). */
export interface Passage { points: P2[]; genre: 'mer' | 'riviere' | 'dessous' | 'a-decider'; nom?: string; nomA?: number; nomEn?: P2 }
export const PASSAGES: Passage[] = [
  { points: [[-38, 120], [-41, 98], [-50, 74], [-56, 58]], genre: 'mer', nom: 'arrivée en mer', nomA: 0.25, nomEn: [70, 4] },
  { points: [[-40, 62], [-20, 76], [10, 82], [34, 74], [45, 60]], genre: 'mer', nom: 'bateau des loutres (marée haute)', nomA: 0.5, nomEn: [0, 24] },
  { points: [[-3.6, 11.8], [1, 12.4], [5.4, 12.9]], genre: 'riviere' },
  { points: [[-3, -17], [6, -17]], genre: 'riviere' },
  { points: TUNNEL, genre: 'dessous', nom: 'tunnel des lettres', nomA: 0.5, nomEn: [-84, -8] },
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
  // la rue de la Gare, en montant : deux rangées qui se regardent, comme dans le jeu, puis la place de la gare et les maisons de derrière
  { o: 'rue_maison_a', en: [-47.4, 21.4], lacet: E }, { o: 'rue_maison_b', en: [-47.4, 17.9], lacet: E }, { o: 'rue_maison_c', en: [-47.4, 14.4], lacet: E }, { o: 'rue_maison_a', en: [-47.4, 10.9], lacet: E },
  { o: 'rue_maison_b', en: [-40.4, 20.8], lacet: O }, { o: 'rue_maison_c', en: [-40.4, 17.3], lacet: O }, { o: 'place_maison', en: [-36.4, 16.2] },
  { o: 'rue_maison_a', en: [-32.4, 12.4], lacet: O }, { o: 'rue_maison_b', en: [-32.4, 8.6], lacet: O },
  { o: 'rue_maison_c', en: [-52.4, 18.6], lacet: 0.1 }, { o: 'rue_maison_a', en: [-52.2, 12.2], lacet: 0.2 }, { o: 'rue_maison_b', en: [-29, 19.6], lacet: -0.3 },
  { o: 'train_gare', en: [-42, 5.2] }, { o: 'gare_tour', en: TOUR_HORLOGE },
  // le village de la côte (plus tard)
  { o: 'rue_maison_c', en: [-108, 3], lacet: 0.3 }, { o: 'rue_maison_a', en: [-102, 5.4], lacet: 0.1 }, { o: 'place_maison', en: [-96, 3.4], lacet: -0.1 }, { o: 'rue_maison_b', en: [-104.6, 11.4], lacet: 0.2 }, { o: 'rue_maison_c', en: [-97.6, 11], lacet: -0.15 },
  // la rivière : le moulin, le pont (emporté au milieu, comme au chapitre du pont), la hutte et le barrage
  { o: 'moulin', en: [-8, -3.6], k: 1.2 }, { o: 'pont', en: [0, 0], k: 1, y: PONT_Y }, { o: 'pont_casse', en: [0, 0], k: 1, y: PONT_Y },
  // les petits ponts de pierre de la voie, sur le ruisseau du jardin et sur celui de la halte (x + 28)
  { o: 'voie_pont', en: [-19.47, 0], y: 5.82 }, { o: 'halte_pont', en: [16, 0], y: PONT_Y + 0.15 },
  { o: 'hutte', en: [0.7, -22.1], k: 1.7 }, { o: 'grottes_bouche', en: [-20, -27], k: 1.5 },
  // la rive est
  { o: 'halte_quai', en: [33, 0] }, { o: 'halte_abri', en: [29, -2] }, { o: 'plage_debarcadere', en: [43, 57], lacet: O },
  { o: 'murmures_cabane', en: [33.6, -46.8], k: 0.8 }, { o: 'halte_observatoire', en: [22, -46], k: 1.25 }, { o: 'alpage_ferme', en: [80, -50], k: 1.15, lacet: ALPAGE.lacet },
  { o: 'halte_lanterne', en: [SOMMET.x, SOMMET.z], k: 1.15, lacet: N },
]
/** Les barques du port. */
export const BARQUES: Pose3[] = [{ o: 'quai_barque', en: [-51, 58], lacet: 0.4, k: 2 }, { o: 'quai_barque', en: [-68, 60], lacet: 2.6, k: 2 }, { o: 'quai_barque', en: [-34, 61], lacet: 1.2, k: 2 }]
