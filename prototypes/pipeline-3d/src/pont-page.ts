// Ce que les morceaux de la page du pont partagent. pont.ts monte la rive et garde son état ; chaque voie ou rencontre a son fichier
// (pont-planches.ts, pont-radeau.ts…), qui reçoit cette page et rend ce que les autres appellent.
import { Group, Mesh, Quaternion, Vector3, type Object3D } from 'three'
import type { Contexte, Etat } from '../../../src/adventure/noyau/types'
import { Camera } from './camera'
import { params } from './page'
import { monterGrenierJeu } from './grenier'
import { ChantierDuBarrage } from './barrage-plan'
import { ChoixDePres } from './choix-de-pres'
import type { Style } from './lire'
import { Maintenir } from './maintenir'
import { Masque } from './masque'
import { Corde, Nouer } from './corde'
import { Radeau, type EtatRadeau } from './radeau'
import { Navigation, type ObjetLieu, type Touchable } from './navigation'
import { ARelire } from './a-relire'
import type { Aides } from './aides'
import type { Relance } from './relance'
import { Personnage } from './personnage'
import { PorterPoser } from './porter'
import { Emplacements } from './poser'
import { monterRiviere } from './riviere-monde'
import type { Coin } from './passage-coin'
import { Tableau, type Objet } from './tableau'
import type { Trajet } from './envolee'
import { Vivant } from './vie'
import { Voix } from './voix'
import type { Rendu } from './rendu'
import type { Dire } from './parole'
import type { Histoire } from '../../../src/adventure/noyau/types'
import type { Index } from '../../../src/adventure/noyau/etat'
import type { MondeHutte } from './hutte-monde'
import type { Rocher } from './cascade'

export const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1

export type Cle = 'riviere.rive-ouest' | 'riviere.cascade' | 'riviere.hutte' | 'village.boulangerie' | 'riviere.grenier'
/** `fond` : la couleur du ciel (ou de la pénombre) ; `penombre` : les lumières communes baissées (le grenier). */
export interface Lieu { groupe: Group; ciel: [number, number, number]; soleil: [number, number, number]; ombre: number; sol(x: number, z: number): number; masque: Masque; objet(nom: string): ObjetLieu | undefined; fond?: string; penombre?: boolean }
export type Anim = { jouer(t: number): unknown; duree: number }
export interface AChoisir { vers: string; objet: string; plaque: Mesh }
/** `rappel` : ce que Plume dit de temps en temps, pendant qu'on choisit, à qui ne pense pas à relire. */
export interface Ecrit { objet: Objet; nom: string; texte: string; style: Style; titre: string; rappel?: { qui: string; texte: string }; /** Lu sur le papier lui-même : sans la fiche qui le recopie (elle cacherait une ligne). */ surLePapier?: boolean }

// Un point est gardé chaque fois que l'enfant a la main : sur la rive, et entre deux poses dans chaque voie (planches,
// fagots, couches du barrage, troncs, morceaux du plan). Le moteur dit presque tout ; `plus` garde ce qu'il ne distingue
// pas : où l'on en est dans la page, quelle planche et quel fagot sont partis, ce qui a déjà été dit.
export type Endroit = 'rive' | 'A' | 'B' | 'C' | 'grenier'

/** La page du pont, vue par un de ses morceaux : la partie, les lieux, les gens, la caméra, la voix. L'état se lit à chaque fois (`page.etat`), sans le garder. */
export interface PagePont {
  // ── La partie
  readonly H: Histoire
  readonly ix: Index
  readonly ctx: Contexte
  etat: Etat
  readonly jouer: (moment: string) => void
  derouler(): Promise<void>
  readonly arriver: (vers: string) => Promise<void>
  readonly joue: (m: string) => boolean
  readonly propose: (m: string) => boolean
  readonly voie: () => string
  readonly noter: (s: string) => void
  garderIci(ou: Endroit): void

  // ── Où l'on est, et ce qui s'y touche
  readonly ici: Cle
  readonly ICI: (b: Personnage) => boolean
  readonly LIEUX: Record<Cle, Lieu>
  /** Où chacun se tient : sur le passage (y 0,35), sur la poutre (Augustin), dans l'eau (Firmin), au bord (les enfants). */
  readonly PLACES: { plumeAttente: Vector3; augustinT1: Vector3; augustinPoutre: Vector3; firmin: Vector3; enfants: [number, number][]; plan: [number, number]; passe: [number, number]; deuxMots: [number, number]; devantDessins: [number, number]; }
  readonly ouest: Group
  /** Fait venir quelqu'un dans un lieu (Plume, Augustin, Firmin, les castors passent d'un lieu à l'autre). */
  amener(id: string, cle: Cle, p: Vector3, lacet: number, nage?: boolean): void
  ambiance(cle: Cle): void
  /** Changer de lieu dans le noir : les groupes, la lumière, qui vient avec Plume, la vue. */
  changerDeLieu(cle: Cle, vue: string, plumeEn: [number, number, number], titres?: string[], avec?: [string, number, number, number][]): Promise<void>
  /** Revenir sur la rive ouest, au bord, d'où l'on voit tout ; le moteur y arrive aussi (la roue lente s'y voit). */
  revenirAuPont(titres?: string[]): Promise<void>
  readonly fondu: (vers: number) => Promise<void>
  intertitre(texte: string): Promise<void>
  readonly nav: Navigation
  pret: boolean
  touche: ((t: Touchable) => void) | null
  attendreToucher(touchables: Touchable[]): Promise<Touchable>

  // ── Le rendu, la caméra, les objets
  readonly R: Rendu
  readonly canvas: HTMLCanvasElement
  readonly cam: Camera
  readonly VUES: Record<string, number[]>
  readonly voir: (nom: string, duree?: number) => Promise<void>
  readonly M: (id: string) => Objet
  readonly T: Tableau
  readonly monde: ReturnType<typeof monterRiviere>

  // ── Le temps, les paroles
  readonly attendre: (s: number) => Promise<void>
  readonly pendant: (d: number, f: (u: number) => void) => Promise<void>
  readonly lisse: (u: number) => number
  readonly voix: Voix
  readonly dire: Dire
  readonly parole: (d: { qui: string; texte: string; }) => () => Promise<void>
  readonly aLu: (() => void) | null
  lireDePres(e: Ecrit): Promise<void>
  montrerRelire(e: Ecrit | null): void

  // ── Les gens
  readonly gens: Map<string, { b: Personnage; vie: Vivant; }>
  readonly B: (id: string) => Personnage
  readonly plume: Personnage
  readonly augustin: Personnage
  readonly firmin: Personnage
  /** Qui nage (la surface de l'eau à y = 0 du personnage : le tableau le pose à la hauteur de l'eau). */
  readonly nageurs: Set<string>
  readonly ENFANTS: string[]
  readonly NOMS: Record<string, string>
  readonly humeurs: Map<string, Record<string, number>>
  readonly jouerTous: (ids: string[], g: string) => void
  readonly trajets: Map<Personnage, { s: Trajet; t: number; tenir: () => void; }>
  readonly lacets: Map<Personnage, number>
  sautiller(b: Personnage, pts: Vector3[], pas?: number): Promise<void>
  /** Un nageur glisse à la surface jusqu'à `a` (la nage n'avance pas d'elle-même : la page le déplace). */
  nager(b: Personnage, a: Vector3, d?: number): Promise<void>
  readonly tourner: (b: Personnage, vers: Vector3) => Map<Personnage, number>
  readonly auSol: (x: number, z: number) => Vector3

  // ── Ce qu'un morceau prête à un autre
  readonly PASSE_Y: number
  lucarneVise: number
  readonly places: Emplacements
  readonly pont: Objet
  readonly jouerAnim: (g: Anim) => Promise<void>
  /** Où chaque planche attend dans le râtelier (pour qu'elle y revienne après une mauvaise place). */
  readonly auRatelier: Map<string, { pos: Vector3; q: Quaternion; }>
  readonly posees: string[]
  /** Firmin, s'il est sur la berge, retourne à l'eau (avant de nager ailleurs). */
  firminALEau(): Promise<void>
  readonly NOTICE: Ecrit
  readonly ORDRE: string[]
  /**
   * L'enfant lit des mots de près et en touche un. On s'approche tout de suite (il ne cherche pas quoi faire) ;
   * « ◀ Revenir » montre le lieu (la vue `large`, où les farces se touchent aussi) ; toucher l'un des écrits rapproche.
   */
  choisirDePres(l: AChoisir[], large: string, avec?: Object3D[]): Promise<string>
  /** Les prénoms écrits sur les planches, à lire de près. */
  readonly prenoms: Map<string, Mesh>
  /** Un grand saut droit jusqu'à un point (monter sur la balançoire). */
  readonly bondir: (b: Personnage, a: Vector3) => Promise<void>
  readonly horloge: number
  readonly HM: (id: string) => Objet
  readonly sol: (x: number, z: number) => number
  /** Le fagot poussé : il suit le chemin, toujours à `avance` devant Plume (le geste de pousser, propre à la scène). */
  pousse: { o: Objet; chemin: Vector3[]; long: number[]; avance: number } | null
  /** Le tas du chantier, sur la berge près de Firmin : les fagots de saule apportés y attendent. */
  readonly TAS_CHANTIER: [number, number, number][]
  readonly saulesApportes: Objet[]
  readonly chantier: ChantierDuBarrage
  /** L'écrit que porte un objet du lieu. */
  readonly ecritDe: (o: Object3D, texte?: string) => Mesh
  readonly HU: MondeHutte
  /** Les déplacements du moteur que l'écran ne montre pas (le chemin d'un lieu à l'autre) : d'un trait. */
  readonly passer: (...vers: string[]) => void
  readonly LISTE: Ecrit
  /** Du côté de l'eau à la liste clouée, on passe devant le tas de fagots, pas au travers (22/12). */
  readonly DEVANT_LE_TAS: () => Vector3[]
  readonly PLAN_BARRAGE: Ecrit
  /** Voie B : où Plume s'arrête après avoir traversé (rive est, chez les castors), et le départ du chemin de berge. */
  readonly HUTTE_EST: [number, number]
  /** La partie telle que la page la fabrique : ce qui change ensuite, c'est l'enfant (src/souvenirs.ts). */
  readonly DEPART: Etat
  /** Les trois étiquettes de la réconciliation (T5) et le chemin de l'est : ce que la page ajoute aux lieux. */
  readonly ajouts: Record<string, Object3D>
  readonly occupe: () => boolean
  readonly GR: Awaited<ReturnType<typeof monterGrenierJeu>>
  /** Le morceau que Plume tient dans ses ailes (il la suit). */
  tenu: Objet | null
  /** Fin → début de mot : la k-ième paire va au morceau k et à la case k du cadre (le dessin du morceau y tombe juste). */
  readonly PAIRES: [string, string][]
  readonly pres: ChoixDePres
  readonly DEBUTS: Map<string, Mesh>
  /** Une place de la fiche du moulin (« lola » à la lucarne, « seuil » devant la porte), dans le monde. */
  placeMoulin(nom: "lola" | "seuil"): { p: Vector3; lacet: number; }
  /** Lola à la lucarne (la lueur violette derrière elle) tant que le vieux plan n'est pas recollé ; sinon avec les autres. */
  lolaALaLucarne(oui: boolean): void
  readonly CARREFOUR: [number, number]
  planterEtiquettes(ou?: { groupe: Group; sol: (x: number, z: number) => number; en: [number, number]; pas: [number, number]; regard: number[]; }): void
  readonly PLAN: (o: Objet) => Ecrit
  /** Les trois étiquettes de la réconciliation : de petits écriteaux de bois, plantés devant la souche, en attachée.
   *  Deuxième usage au lot J1 (la passe, devant le tas de poutres) : le lieu, le premier écriteau, le pas, le regard. */
  readonly ETIQUETTES: string[]
  chantierATrois(): Promise<void>
  /** Le mouvement de fond d'un nageur quand il n'est pas « nager » (pousser une chose devant lui). */
  readonly fonds: Map<string, string>
  readonly FIRMIN_H: Vector3
  readonly AIDES: { brindille: Vector3; copeau: Vector3; }
  readonly planHutte: Objet
  /** L'état du monde vu (pont, roue, barrage, passerelle), d'après le moteur. */
  etatDuPont(): void
  readonly PLAN_DU_CHANTIER: (defi: string) => Ecrit
  readonly papierARelire: ARelire
  /** Ce qu'on dit après une erreur : trois temps, jamais deux fois de suite la même phrase. */
  readonly aides: Aides
  /** Le barrage d'après le moteur : la passe (voie partagée), le chantier de la voie B (un cran par bonne pose, les crans
   *  du défi des fagots ne se montrent plus : les fagots vont au tas du chantier), ou crevé (ouvert). */
  voirBarrage(): void
  /** Le passage a un garde-corps de chaque côté (z 0,40 et 1,31) : Plume, ailes ouvertes à chaque saut, tient juste entre les
   *  deux (sonde, 22/12 : une aile dedans dès z 0,72 ou 0,98). */
  readonly MILIEU_DU_PASSAGE: () => Vector3[]
  readonly DEUX_MOTS: Ecrit
  readonly texteDe: (defi: string) => string
  readonly radeau: Radeau
  /** Le geste « maintenir » en cours (pousser) : le doigt sur le radeau. */
  maintenu: Maintenir | null
  /** Le doigt posé sur l'image, tant qu'il y est. */
  readonly doigtPose: PointerEvent | null
  noeud: { corde: Corde; nouer: Nouer } | null
  /** La caméra suit la glissade. */
  suivreLiane: boolean
  /** Pendant le radeau, le plan s'ouvre même quand Plume porte un tronc ou la corde : tout s'arrête le temps de lire. */
  surLeChantier: boolean
  readonly TRONCS: number[]
  /** Attendre un toucher dans l'image, avec des relances et, s'il y en a, des boutons écrits (qui valent un toucher). */
  attendreGuide(t: Touchable[], relances?: Relance[], boutons?: { id: string; texte: string; }[]): Promise<string>
  /** Relire le papier : par son bouton, ou en touchant le papier lui-même dans l'image. */
  relirePapier(): Promise<void>
  /** La corde que Plume a prise : elle la suit, dans ses ailes. */
  cordeTenue: boolean
  readonly relances: (...l: (() => Promise<void>)[]) => Relance[]
  passagers: boolean
  /** La caméra suit la traversée ; `depuis` : la vue d'où elle part, rejointe en douceur. */
  suivi: { depuis: number[]; t: number } | null
  traverseesFirmin: number
  /** Une voie vient de finir (pont réparé, passe, passerelle) : Plume est de l'autre côté. Elle dit le but ; deux
   *  boutons : prendre le chemin de la forêt (le chemin au bout du pont se touche aussi), ou revenir au moulin. */
  aLEst: boolean
  readonly estOuvert: () => boolean
  /** Le pont rouvert pour le plaisir (src/pont-promenade.ts). */
  readonly PROMENADE: boolean
  readonly rocher: Rocher
  /** Le gros rocher se montre une fois, le pont fini, avant que Plume passe de l'autre côté. */
  rocherAvantDeTraverser(): Promise<void>
  /** La petite cascade derrière le gros rocher (passage de Gribouille) : montée la première fois qu'on y entre. */
  coin: Coin | null
  readonly ouvreAller: (vers: string) => boolean
  tirage: boolean
  bout(id: "augustin" | "firmin", nom: "bout.haut" | "bout.bas"): Vector3
  solutionA(reprise?: boolean): Promise<void>
  passerEnTrain(): Promise<boolean>
  solutionB(): Promise<void>
  /** La passe : Plume déroule le vieux plan entre les deux voisins et propose (trois étiquettes) ; le moteur juge. */
  proposerLaPasse(): Promise<void>
  readonly GUIDE: { versLEst: { qui: string; texte: string; }; versLEst2: { qui: string; texte: string; }; versLEst3: { qui: string; texte: string; }; attendDeLautreCote: { qui: string; texte: string; }; crient: { qui: string; texte: string; }; lequel: { qui: string; texte: string; }; grenier: { qui: string; texte: string; }; passe: { qui: string; texte: string; }; firmin: { qui: string; texte: string; }; berge: { qui: string; texte: string; }; village: { qui: string; texte: string; }; villageOuPort: { qui: string; texte: string; }; allerAuxGrottes: { qui: string; texte: string; }; grottes: { qui: string; texte: string; }; bateau: { qui: string; texte: string; }; autreIdee: { qui: string; texte: string; }; }
  readonly fagotsPartis: Set<string>
  butDit: boolean
  firminInvite: boolean
  /** Le geste qui porte une planche du râtelier à une place du pont (Plume est posée devant elle). */
  porterPlanche(id: string, fente: string): PorterPoser
  readonly FAGOTS: string[]
  readonly tas: string[]
  /** Le tas : six places (trois en bas, deux au-dessus, une en haut), remplies dans l'ordre ; ce qui part fait tomber le reste. */
  readonly TAS: Vector3[]
  voirPasserelle(oui?: boolean): void
  /** Le radeau d'après le moteur. */
  etatDuRadeau(): EtatRadeau
  readonly recolles: Set<string>
  readonly AU_BOUT_DU_CHEMIN: [number, number]
  auxPoutres(): void
  readonly fachesTousDeux: () => void
  readonly firminPorte: () => boolean
  /** Voie A : les trois castors boudent dans l'eau, en aval du pont (bras croisés, dos tourné à Plume). */
  readonly BOUDENT: { firmin: Vector3; brindille: Vector3; copeau: Vector3; }
  castorsDos(): void
  /** `reprise` : le radeau est commencé (partie reprise) ; les écureuils sont au chantier, Plume descend, sans la liane. */
  solutionC(reprise?: boolean): Promise<void>
  finir(enTrain?: boolean): Promise<void>
  /** Le grenier : Plume entre par la porte du moulin et monte ; Lola la rejoint ; la première fois, l'enveloppe ; puis
   *  les morceaux, jusqu'au plan entier ou jusqu'à ce qu'on redescende par la trappe (rien n'est perdu). */
  auGrenier(): Promise<void>
  /** Le pont se marche : réparé, ou doublé du pont des piétons (la passe). Cassé, personne ne passe au-dessus du trou. */
  readonly pontPraticable: () => boolean
  /** La rive en carrefour libre, jusqu'au chemin de l'est (ou au radeau). Le même pour la découverte et le matin d'après. */
  rive(): Promise<void>
}
