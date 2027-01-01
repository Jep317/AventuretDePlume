// Ce que les morceaux de la tournée partagent. tournee.ts monte la page et garde son état ; chaque jeu ou moment du village a son fichier
// (tournee-theatre.ts, tournee-jardin.ts…), qui reçoit cette page et rend ce que les autres appellent.
// On y lit aussi ce qui a lancé la page : l'histoire, le courrier du jour, l'enquête, le village après la tempête.
import { murDeCartes } from './cartes-murales'
import { params } from './page'
import type { Etagere } from './trouves-objets'
import { Volants } from './objets-volants'
import { ButDit } from './but-dit'
import type { JardinMonde } from './jardin-monde'
import type { PageJeu } from './passage-jeu'
import type { ChambreHorloge } from './horloge-chambre'
import { JEU as FACADES } from './facades'
import { Facades } from './peindre'
import * as COIN from './souhaits-place'
import { JEU as BLAGUES } from './blagues'
import { JEU as MARELLE } from './marelle'
import * as MARELLE_PLACE from './marelle-place'
import { LesBouteilles } from './bouteilles'
import { AlbumDuCapitaine } from './album-du-capitaine'
import { Theatre } from './theatre-scene'
import type { Machine } from './atelier-phare'
import type { Coin } from './passage-coin'
import { Group, Mesh, Quaternion, Vector3, type Object3D } from 'three'
import type { Action, Etat } from '../../../src/adventure/noyau/types'
import type { But } from '../../../src/adventure/histoire/prologue'
import type { Seance } from '../../../src/adventure/ecran/partie'
import type { PontonDuCourrier } from './courrier-ponton'
import { ColisDuCourrier } from './colis'
import { Camera } from './camera'
import { Lecture } from './lire'
import type { Pose } from './decor'
import { Navigation, type DeclLieu, type ObjetLieu, type Touchable } from './navigation'
import { Tiroir } from './tiroir'
import { Tableau, type Ressources } from './tableau'
import { Personnage } from './personnage'
import type { Trajet } from './envolee'
import { Vivant } from './vie'
import type { VieDuVillage } from './place-vie'
import type { Farces } from './farces'
import { Voix } from './voix'
import { PassageMargot } from './passage-margot'
import type { Histoire as Recit } from '../../../src/adventure/noyau/types'
import type { Rendu } from './rendu'

export const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1
export const PONTON = 'port.ponton', PLACE = 'village.place', BOULANGERIE = 'village.boulangerie'
/** Le courrier du jour (voir en tête) : une autre histoire, dans les mêmes lieux. */
export const COURRIER = params.has('courrier')
/** `#courrier&mots=d2-3,d3-3` : une partie d'essai avec ces courriers-là seulement ; rien n'en est relu ni gardé. */
export const MOTS_CHOISIS = COURRIER && params.get('mots') ? params.get('mots')!.split(',') : null
/** Le village APRÈS LA TEMPÊTE (`#apres-tempete`, lancé par jouer.html ; ouvert aussi par `#annexe=facades`, `blagues`, `marelle`) : une promenade
 *  libre, la tournée faite, tous les jeux annexes ouverts ; Lili est dans la rue, les façades sont délavées. L'histoire n'y
 *  avance pas et rien n'en est gardé (sauf le registre des jeux annexes). */
export const APRES = !COURRIER && (params.has('promenade') || params.has('apres-tempete') || [FACADES, BLAGUES, MARELLE].includes(params.get('annexe') ?? ''))
/** La même promenade AVANT la tempête (`#promenade`) : à la fin de la partie ouverte en ligne, l'enfant continue à explorer
 *  s'il veut (Jérémie, 26/12). Rien de la tempête : ni Lili et ses pots, ni murs gris, ni horloge arrêtée. La nuit passée,
 *  `#promenade&apres-tempete` : les mêmes chemins (le pont, le train), dans le village d'après la tempête. */
export const PROMENADE = APRES && params.has('promenade')
/** Le chemin du moulin, sur la place. */
export const MOULIN = 'riviere.rive-ouest'
/** La gare, au bout de la rue de Mirabou : en promenade, on y prend le petit train, sans se promener sur sa place. */
export const GARE = 'village.gare'
/** Ce que la tempête a laissé au village se voit. */
export const TEMPETE_PASSEE = APRES && (!PROMENADE || params.has('apres-tempete'))
/** L'ENQUÊTE (`#enquete`, lot JE2) : le village le jour où l'on cherche qui écrit en violet. On va voir Rosalie et le Capitaine
 *  (src/visites-enquete.ts) ; la poste, elle, a sa page (JE1) : y entrer finit celle-ci. */
export const ENQUETE = !COURRIER && !APRES && params.has('enquete')

export interface Gens { b: Personnage; vie: Vivant }
export interface Decor { groupe: Group; interieur: boolean; objet(nom: string): ObjetLieu | undefined; poses: Pose[]; gens: Map<string, Gens>; T: Tableau; vie: VieDuVillage
  /** Les farces du lieu, déclarées dans son fichier de décor (« farces » : src/farces.ts) ; vide s'il n'en a pas. */
  farces: Farces }

export interface Invite { g: Gens; de: Decor; a: Decor; ou: Vector3; lacet: number; obstacles: Personnage['obstacles'] }
export class Abandon extends Error {}

/**
 * Une chose à toucher pour un moment des fiches : le moment, l'issue visée (« dessous », « ailleurs ») ou la case
 * (une boîte), et la lettre qu'il faut avoir choisie dans la sacoche (un geste « glisser »).
 */
export interface Faire { moment: string; issue?: string; case?: string; lettre?: string }

/** La page de la tournée, vue par un de ses morceaux : où l'on est, les gens, la caméra, la voix. L'état se lit à chaque fois (`page.etat`), sans le garder. */
export interface PageTournee {
  // ── La partie
  readonly H: Recit
  readonly seance: Seance
  etat: Etat
  /** Une action libre jouée par le moteur ; ce qui se joue de soi-même en route est noté. */
  aller(e: Etat, a: Action): Etat
  readonly partie: number
  noter(s: string): void
  readonly horloge: number
  /** Hector et Milo sont à la table de l'auberge quand ils ont leur lettre (pas le matin où l'on part au moulin). */
  auMatin: boolean
  /** Le soir du prologue : plus qu'une chose à faire, aller dormir à l'auberge (les jeux et les autres chemins attendent demain). */
  readonly auDodo: () => boolean
  /** Pas dans un moment de l'histoire (la question de Barnabé, « Ta tournée est finie ? », peut attendre). */
  readonly jeuxDeLaPoste: () => boolean
  readonly lettresDeLaRue: () => boolean
  /** De la place : la lettre posée à la fenêtre de la boulangerie est là, et le moteur veut bien qu'on la prenne. */
  lettreAuRebord(): boolean
  /** Plume va la chercher : la boulangerie, la fenêtre, la lettre dans la sacoche. */
  prendreAuRebord(n: number): Promise<void>
  readonly attendentLeMenu: () => boolean
  /** Les lettres de la sacoche qu'on peut donner ICI (un moment proposé les demande). */
  aDonnerIci(): string[]
  /** Le poème de Pépin, quand Rosalie est là pour le recevoir : le moment qui le lui donne. */
  poemeADonner(): string | null

  // ── Où l'on est, et ce qui s'y touche
  ici: DeclLieu
  decor: Decor | null
  readonly decors: Map<string, Decor>
  decorDe(lieu: string): Promise<Decor>
  /** Arriver dans un lieu : le plan large, Plume entre par le côté d'où elle vient. */
  arriver(n: number, lieu: string, depuis: string | null): Promise<void>
  fondu(vers: number): Promise<void>
  majDecor(): void
  ambiance(d: Decor, decl: DeclLieu): void
  readonly nav: Navigation
  pret: boolean
  touche: ((t: Touchable) => void) | null
  ouvertsVus: string[]
  /** Un objet ou une personne du lieu, invités compris. */
  readonly objetIci: (nom: string) => ObjetLieu | undefined
  /** Des zones de l'image parmi lesquelles l'enfant choisit (navigation.ts) ; rend celle qui est touchée (`objet#zone`). */
  toucherZones(zones: string[]): { choix: Promise<string | null>; annuler(): void; }
  presX: number | null
  longer(x: number): void

  // ── Le rendu, la caméra, les fichiers
  readonly R: Rendu
  readonly cam: Camera
  /** Le plan large du lieu, son grand angle compris (une vue sans 7e nombre garderait l'angle serré du plan d'avant). */
  readonly planLarge: () => number[]
  /** Plume revient à sa place dans le lieu (celle de l'arrivée, dans le plan large) ; la caméra reprend le plan large ; `par` : un point de passage. */
  revenirEnVue(n: number, ...par: [number, number][]): Promise<void>
  readonly res: Ressources
  readonly PNG: Record<string, string>

  // ── Le temps, les paroles
  readonly attendre: (s: number) => Promise<void>
  readonly encore: (n: number) => void
  /** Si la page recommence, un jeu annexe reste en suspens (il ne rend pas d'erreur). */
  readonly suspendre: <X>(p: Promise<X>) => Promise<X>
  readonly voix: Voix
  readonly bulle: (qui: string | null, texte?: string) => void
  /** Une réplique : la bulle, la voix, la bouche de celui qui parle ; il fait un petit geste. */
  dire(n: number, qui: string, texte: string, consigne?: boolean): Promise<void>
  readonly direAnnexe: (n: number, qui: string, texte: string) => Promise<void>
  readonly parole: (n: number) => ((qui: string, texte: string) => Promise<void>) & { couper: () => void; }
  readonly lecture: Lecture
  readonly aLu: (() => void) | null
  readonly ditsArrivee: Set<string>

  // ── Plume
  readonly plume: Personnage
  readonly viePlume: Vivant
  lacet: number
  trajet: { s: Trajet; t: number; tenir: () => void } | null
  readonly sautiller: (points: Vector3[]) => Promise<void>
  /** Plume va devant une chose touchée (le premier objet d'une chose touchable), en petits sauts. */
  allerVers(n: number, t: Touchable, recul?: number): Promise<void>
  poserPlume(p: Vector3, l: number): void
  feter(nom: string, poids?: number): Promise<void>
  readonly volants: Volants

  // ── Les gens
  readonly tete: (b: Personnage) => Vector3
  readonly corpsDe: (id: string) => Personnage | undefined
  /** Devant quelqu'un, à hauteur de bec. */
  devantDe(id: string): Vector3
  /** Ceux qui sont là, sauf Plume : aucun trajet ne finit contre eux (src/ecart.ts), sauf dans la scène de la casquette,
   *  de la main à la main, où ses places sont réglées tout près de Barnabé. */
  readonly autour: () => Personnage[]
  /** Plume rejoint quelqu'un de la rue, sur le trottoir devant sa porte ; l'image les montre tous les deux. `haut` : ce que
   *  vise la caméra (un plus grand). */
  approcherDe(n: number, qui: string, haut?: number): Promise<void>
  readonly seRejouir: (id: string) => undefined
  readonly humeurs: Map<string, Record<string, number>>
  readonly invites: Map<string, Invite>
  /** `id`, qui habite le lieu `de`, vient dans ce décor-ci (repère du décor). */
  inviter(id: string, de: Decor, a: Decor, ou: Vector3, l: number): Gens | undefined
  /** Chacun rentre chez soi, comme il était (`seul` : celui-là seulement). */
  rentrer(seul?: string): void
  readonly faireMarcher: (id: string, points: Vector3[], l: number) => Promise<void>
  /** Qui marche (en petits sauts), et où il se tourne à la fin. */
  readonly marches: Map<string, { s: Trajet; t: number; lacet: number; tenir: () => void; }>
  readonly margot: PassageMargot
  rejoindreMargot(): Promise<void>

  // ── Ce qu'un morceau prête à un autre
  readonly MUR_DROIT: number
  readonly etagere: Etagere | null
  readonly mur: ReturnType<typeof murDeCartes> | null
  /** La réponse d'un ami attend à la poste : elle était là quand Plume est arrivée. */
  reponseLa: boolean
  machinePresentee: boolean
  /** La vieille machine du bout du quai (le passage de Boulon). */
  readonly machine: Machine | null
  coin: Coin | null
  /** Ce que la page prête au passage d'une mascotte (src/passage-jeu.ts) : l'horloge de Rubis, la machine de Boulon. */
  readonly pagePassage: (n: number) => PageJeu
  readonly chambre: ChambreHorloge | null
  regardChant: Vector3 | null
  chante: number | null
  readonly MOTS_HORLOGE: string
  theatre: Theatre | null
  /** Le jardin, sur le chemin du moulin : un lieu que le moteur ne connaît pas (comme la boutique de Rosalie). */
  readonly JARDIN: string
  quitterBoutique(n: number): Promise<void>
  readonly jardin: JardinMonde | null
  flotte: { b: Group; u: number } | null
  lucienDort: boolean
  /** Lucie, venue près de Lucien, rentre chez elle (aussi si la page recommence au milieu). */
  retourLucie: (() => void) | null
  allerALaTable(n: number): Promise<void>
  /** De la table à sa place dans le plan large, au large de la fontaine. */
  quitterLaTable(n: number): Promise<void>
  /** Qui est assis à la table de l'auberge. */
  readonly aTable: Set<string>
  readonly lesPlats: () => Promise<(nom: string) => Group>
  readonly PRES_DE_L_ARDOISE: [number, number]
  readonly SEUIL_AUBERGE: [number, number]
  readonly facades: Facades
  majEnseignes(): void
  readonly PRES_ETAGERE: Vector3
  /** Plume tournée vers la porte et vers Milo, sans nous tourner le dos. */
  readonly VERS_PORTE: number
  readonly SEUIL: Vector3
  /** Ce que chacun a retrouvé, mis (ou ôté : tout est reperdu), où qu'il soit. */
  readonly rhabiller: () => void
  readonly DEVANT_PORTE: Vector3
  /** Où s'arrête celui qui vient chercher son objet : devant Milo, sans le toucher (Hector est grand). */
  readonly A_L_ACCUEIL: Vector3
  readonly LINO_ICI: [number, number]
  readonly craie: MARELLE_PLACE.MarelleCraie | null
  readonly coinSouhaits: COIN.CoinDesSouhaits | null
  /** Margot est posée sur la fontaine ; ailleurs, et pendant l'histoire, elle ne fait que passer (src/passage-margot.ts). */
  perchee: boolean
  readonly albumPhotos: AlbumDuCapitaine | null
  /** Où Margot se pose : la margelle de la fontaine (place_fontaine en 0,4 ; -1, sa margelle à 40 cm, côté Plume). */
  readonly MARGELLE: Vector3
  /** Quelqu'un de la troupe, prêté à la place (repère de la place). */
  preter(id: string, ou?: Vector3, l?: number, d?: Decor): void
  /** Au bout du quai, on se rapproche du banc : Plume est déjà à côté. */
  versLeCapitaine(): Promise<void>
  readonly bouteilles: LesBouteilles | null
  /** Le Capitaine a vu la bouteille de cette visite. */
  bouteilleVue: boolean
  lacherMot: (() => void) | null
  /** Un mot doux en main : toucher une boîte ou un habitant le lui donne. */
  motEnMain: boolean
  boitesALire(o: { vers: Set<string>; plus: Touchable[]; }): { vers: Set<string>; plus: Touchable[]; }
  /** Lit la boîte de près ; rend ce qu'il faut jouer ensuite (la lettre glissée dans cette case) ou null (revenir). */
  lireBoite(n: number, c: string): Promise<Touchable | null>
  /** L'enveloppe donnée en main propre : la mascotte rejoint l'habitant et la lui tend. */
  donnerEnMain(n: number, qui: string): Promise<void>
  glisserDansLaFente(n: number, c: string, sens: number): Promise<void>
  /** De quel côté de sa boîte Plume se tient : jamais entre deux boîtes voisines (elle cacherait un nom). */
  readonly COTE_BOITE: Record<string, 1 | -1>
  /** La casquette tant qu'elle n'est pas sur la tête de Plume : elle va d'un point à un autre, puis suit le point où elle est
   *  arrivée. `q` : comment elle est tournée, à chaque instant. */
  cq: { m: Mesh; de: Vector3; cible: () => Vector3; t: number; duree: number; arc: number; tenir?: () => void; qDe: Quaternion; q: () => Quaternion } | null
  readonly tiroir: Tiroir | null
  casquette: Object3D | null
  regardeCasquette: boolean
  /** Du tiroir à la tête de Plume : ni coup d'œil ailleurs ni petit gag, ils sont tout à la casquette. */
  sceneCasquette: boolean
  /** Dans la poste, Plume se réjouit tournée vers nous : de profil, son aile droite entre dans le casier de tri
   *  (outils/trajets.ts, 21/12 ; comme src/tri.ts, feter). Ailleurs, elle reste comme elle est. */
  versLacet: number | null
  porterCasquette(): Promise<void>
  direArrivee(n: number, revenir?: boolean): Promise<boolean>
  readonly garderPartie: () => true | void
  /** L'enfant peut toucher ce qui est ouvert (rien n'est désigné ; à la souris, le survol l'éclaire). Tenu quand il a touché. */
  attendreToucher(): Promise<Touchable>
  /** Le but suivant de la tournée, ici (BUTS_PROLOGUE) ; aucun pendant un moment en cours (un choix, un geste). */
  readonly butIci: () => But | null
  /** Quand le but se dit et se redit (src/but-dit.ts). */
  readonly butDit: ButDit
  /** Dire le but : le chemin dont Plume parle se montre pendant ce temps ; le bouton du mot de Margot, si c'est lui qu'il faut relire. */
  direBut(n: number, b: But): Promise<void>
  /** Plume dit les chemins qu'elle peut prendre ici (src/chemins-dits.ts). Pas pendant le prologue : là, elle dit son but. */
  readonly chemins: (n: number, relance?: boolean) => Promise<void>
  jouerAnnexe(n: number, quoi: string): Promise<void>
  /** Partir par une chose touchée : Plume y va en petits sauts, puis le noir. */
  partir(n: number, t: Touchable): Promise<void>
  /** La lettre choisie dans la sacoche (null : aucune). */
  choisie: string | null
  sacoche(): void
  arriveeCourrier: number
  motDemande: number
  finirLeCourrier(n: number): Promise<"fini">
  ditRentrer: number
  readonly estEtiquetage: (moment: string) => boolean
  /** Barnabé vient d'annoncer le colis en donnant le courrier, et il n'y avait pas de lettre : la question suit aussitôt. */
  colisAnnonce: boolean
  /** Le moment en cours, pas à pas, jusqu'à ce qu'il attende un geste ou un choix dans l'image (ou qu'il finisse). */
  derouler(n: number): Promise<void>
  readonly colis: ColisDuCourrier
  readonly lue: string | null
  /** Les lettres du courrier déjà ouvertes. */
  readonly lues: Set<string>
  readonly noir: number
  /** « Le lendemain matin… », sur le noir. */
  leLendemain(n: number, texte?: string): Promise<void>
  nezRouge: Mesh | null
  /** La caméra s'est approchée pour un petit mot : elle revient au plan large quand il est fini. */
  vuDePres: boolean
  readonly cleDe: (lieu: string) => string
  /** Ce que chacun fait de lui-même, de temps en temps (vie.ts) : Milo ne tient pas en place, Hector est posé. */
  readonly REPERTOIRES: Record<string, { nom: string; poids: number }[]>
  /** Le vrai ponton des loutres (journées de courrier). */
  readonly ponton: PontonDuCourrier | null
  readonly canvas: HTMLCanvasElement
  montrerLecture(defi: string, titre: string, enAttache?: boolean): Promise<void>
  /**
   * Tout ce qui se touche doit être dans l'écran, au-dessus de la barre : sur un écran étroit ou bas, la caméra recule
   * doucement sur sa ligne de visée (au plus 2,5 fois) jusqu'à tout voir. Rien ne change si tout est déjà visible.
   */
  voirTout(): void
  /** La gazette du matin, punaisée au milieu du panneau (la place « affiche » que l'atelier lui gardait). */
  journalAffiche: Mesh | null
  /** Les passages du lieu à reprendre à l'envers quand Plume part d'auprès d'un objet (`acces` du lieu), sauf vers lui-même. */
  quitter(nom?: string): Vector3[]
}
