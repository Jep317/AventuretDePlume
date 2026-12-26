import type { Caractere, Emotion } from './emotions'
/**
 * Format des fiches de l'aventure et de l'état d'une partie.
 *
 * Le noyau ne connaît rien de l'histoire : il lit des fiches (une `Histoire`).
 * Les mots des fiches sont ceux du document de conception : si, effets, temps,
 * geste, fait, vue, événement.
 *
 * Trois règles tenues par ce format :
 * - un FAIT est écrit par un effet et gardé dans la partie ; une VUE est
 *   calculée à partir des faits et n'est jamais enregistrée ;
 * - le temps n'avance que par un choix (dormir, attendre) ;
 * - les identifiants sont stables et sans accent (ils vont dans la sauvegarde).
 */

export type Valeur = string | number | boolean

// ─── Conditions ─────────────────────────────────────────────────────
export type Condition =
  | { tous: Condition[] }
  | { un: Condition[] }
  | { non: Condition }
  /** Valeur actuelle d'un fait. Sans `vaut` ni `parmi` : le fait vaut `true`. `depuisNuits` : sans changer depuis au moins N nuits. */
  | { fait: string; vaut?: Valeur; parmi?: Valeur[]; min?: number; max?: number; depuisNuits?: number }
  /** Le fait a gardé cette valeur pendant au moins N nuits, maintenant ou dans le passé. */
  | { aDure: string; vaut: Valeur; nuits: number }
  /** Deux faits ont la même valeur (deux personnages au même poste). */
  | { egaux: [string, string] }
  | { vue: string; vaut?: Valeur; parmi?: Valeur[] }
  /** Nombre d'événements de ce nom (par défaut : au moins 1). `aujourdhui` : seulement ceux du jour en cours. */
  | { evenement: string; avec?: Record<string, string>; min?: number; max?: number; egal?: number; aujourdhui?: boolean }
  /** Ce moment a déjà été joué jusqu'au bout. */
  | { joue: string }
  | { sait: string }
  | { possede: string }
  /** L'objet est porté dans les ailes (objet encombrant). */
  | { porte: string }
  /** Il reste de la place dans les ailes. */
  | { mainsLibres: true }
  | { capacite: string }
  /** Ce personnage accompagne l'héroïne. */
  | { avec: string }
  /** Ce personnage est dans le lieu de l'héroïne à ce moment de la journée (d'après sa fiche). */
  | { present: string }
  | { lieu: string }
  | { moment: string[] }
  /** Un repère du temps est en cours. */
  | { repere: string }
  | { jourMin: number }
  /** Le jour en cours porte un de ces noms (« mardi »), parmi les noms de jours du temps. */
  | { jour: string[] }
  /** Il reste un arrivage à recevoir maintenant (voir `Arrivage`). */
  | { arrivage: true }

// ─── Effets ─────────────────────────────────────────────────────────
export type Effet =
  | { mettre: string; a: Valeur }
  | { ajouter: string; de: number }
  | { evenement: string; avec?: Record<string, string>; public?: boolean }
  | { apprendre: string }
  /** Dans la sacoche. */
  | { donner: string }
  | { retirer: string }
  /** Dans les ailes. */
  | { prendre: string }
  | { poser: string }
  | { recompense: string }
  | { aller: string }
  | { accompagne: string | null }
  | { dormir: true }
  /** Jusqu'à un repère ou un moment de la journée. */
  | { attendre: string }
  /**
   * Fait arriver les N premiers arrivages qui attendent : pour chacun, ses effets,
   * et un événement `arrivage` qui porte son nom (`quoi`). Ce qui est arrivé ne revient pas.
   */
  | { distribuer: number }
  /** Garde dans la partie le texte de ce défi, en toutes lettres : il ne changera plus, même si la fiche est réécrite. */
  | { figer: string }
  | { si: Condition; alors: Effet[]; sinon?: Effet[] }

/**
 * Quelque chose qui arrive de l'extérieur, quand le jeu le décide. L'histoire
 * dit tout ce qui peut arriver ; ce qui attend, et dans quel ordre, vient de
 * l'enfant (`Contexte.arrivages`). Un moment le fait arriver (`distribuer`).
 */
export interface Arrivage {
  id: string
  /** N'arrive que dans ce cas (un jour de la semaine, par exemple) : sinon il attend son tour. */
  si?: Condition
  /** Ce que l'arrivée change : un objet dans la sacoche, un texte gardé… */
  effets: Effet[]
}

// ─── Le monde ───────────────────────────────────────────────────────
export interface FaitDef {
  id: string
  /** Valeurs permises, ou 'nombre', ou 'oui-non' (fait nommé). */
  valeurs: Valeur[] | 'nombre' | 'oui-non'
  depart: Valeur
  /** Une fois dans une de ces valeurs, le fait n'en sort plus (un passage ouvert ne se referme pas). */
  definitif?: Valeur[]
  /** Fait nommé : la phrase qu'un personnage peut dire. */
  libelle?: string
  /** Gardé jusqu'à la fête par les pages 3D (prototypes/pipeline-3d/src/souvenirs.ts) ; un fait nommé l'est toujours. */
  pourLaFete?: true
  /** Déclaré en attendant le chapitre qui l'écrira : le vérificateur ne demande pas encore qui l'écrit. Sa vraie fiche le remplace. */
  provisoire?: true
}

export interface VueDef {
  id: string
  valeurs: Valeur[] | 'oui-non'
  /** La première règle vraie donne la valeur ; sinon `defaut`. */
  regles: { si: Condition; vaut: Valeur }[]
  defaut: Valeur
}

export interface Sortie {
  vers: string
  si?: Condition
  /** Comment on passe, pour l'écran. */
  par?: string
  /** Sortie sans retour par le même chemin (à justifier : l'enfant ne doit jamais être coincé). */
  sensUnique?: boolean
}

export interface Lieu {
  id: string
  region: string
  sorties: Sortie[]
  tranche: number
}

/** Un endroit précis d'un élément où l'enfant peut poser quelque chose : une case, une boîte. */
export interface Case {
  id: string
  /** Ce qui est écrit dessus, que l'enfant lit. Absent : à écrire (jamais inventé pendant le développement). */
  etiquette?: string
}

export interface Element {
  id: string
  lieu: string
  /** États visibles, chacun relié à un dessin. Le premier dont la condition est vraie est montré ; le dernier n'a pas de condition. */
  etats: { id: string; si?: Condition }[]
  emplacements?: string
  gestes?: string
  /** Les cases de l'élément, dans l'ordre où elles sont dessinées. */
  cases?: Case[]
  /** Comment les étiquettes des cases sont écrites. */
  ecriture?: Ecriture
}

export interface Personnage {
  id: string
  nom: string
  espece: string
  /** Où il se trouve à chaque moment de la journée (absent = pas dans un lieu fixe). */
  ou?: Record<string, string | null>
  veut?: string
  parle?: string
}

export interface Objet {
  id: string
  nom: string
  encombrant: boolean
  usage?: string
  /** Ce qui est écrit dessus : le défi qui porte son texte. L'enfant peut le relire tant qu'il a l'objet. */
  defi?: string
}

/** Ce qui donne une capacité. `achat` : vient d'un objet acheté, donc jamais nécessaire. */
export type SourceCapacite =
  | { toujours: true }
  | { compagnon: string }
  | { porte: string; achat: true }
  | { outil: string }
  | { avec: string }

export interface Capacite {
  id: string
  libelle: string
  donnePar: SourceCapacite[]
}

export interface Recompense {
  id: string
  gemmes?: number
  coffres?: number
  objets?: string[]
  /** Donnée une seule fois, toutes parties confondues. Sinon : plafond par jour réel. */
  uneFois: boolean
  parJourReel?: number
}

export interface Repere {
  id: string
  /** Moment de la journée pendant lequel le repère est en cours. */
  moment: string
  /** Libellé du bouton d'attente, qui nomme le repère visé. */
  bouton: string
}

export interface Temps {
  /** Les moments de la journée, dans l'ordre. */
  moments: string[]
  /** Libellé du bouton d'attente de chaque moment : « Attendre le soir ». */
  boutons: Record<string, string>
  boutonDormir: string
  reperes: Repere[]
  /** Noms des jours, le jour 1 est le premier. */
  jours: string[]
}

// ─── Moments ────────────────────────────────────────────────────────
/** Dans la réplique d'une issue : c'est le personnage de la case visée qui parle (l'écran sait laquelle). */
export const QUI_CASE = 'case'
export type TypeGeste = 'toucher' | 'glisser' | 'maintenir' | 'tourner'

export interface Issue {
  id: string
  /** Sans condition : toujours possible. */
  si?: Condition
  /** Ce qu'on voit (description pour l'écran). */
  montre?: string
  /** `qui` : un personnage, ou QUI_CASE (celui à qui appartient la case visée : l'habitant de la boîte touchée). */
  dit?: { qui: string; texte: string; cle?: string; emotion?: Emotion }
  /** Une réplique qui reste à écrire pour cette issue : le vérificateur la liste, personne ne l'invente. */
  aEcrire?: string
  effets?: Effet[]
  /** L'issue mène à l'aide suivante du défi. Jamais une punition : elle ne change rien au monde. */
  aide?: boolean
}

export type Pas =
  /** Une action visible : ce que l'écran montre. `si` : montrée seulement dans ce cas. */
  | { t: 'temps'; montre: string; si?: Condition }
  /**
   * Une réplique dite à voix haute. `parceQue` : elle explique une conséquence. `si` : dite seulement dans ce cas.
   * `consigne` : elle dit à l'enfant ce qu'il doit faire (l'écran la laisse réentendre).
   * `cle` : son repère dans la mise en scène (les pages 3D y accrochent gestes et caméra : « M1 », « R7 »).
   * `emotion` : ce que ressent celui qui parle (visage, geste, voix) ; absent : calme.
   */
  | { t: 'dit'; qui: string; texte: string; parceQue?: boolean; si?: Condition; consigne?: boolean; cle?: string; emotion?: Emotion }
  /** Un texte à lire. `si` : montré seulement dans ce cas (une nouvelle parmi plusieurs, selon ce qui se passe). */
  | { t: 'defi'; defi: string; si?: Condition }
  /**
   * Un geste de l'enfant. Chaque geste glissé a un équivalent en deux touchers.
   * `sur` : un élément du décor, ou un personnage (remettre en main propre, là où il se trouve).
   * `si` : demandé seulement dans ce cas (attacher le volet, si quelqu'un le tient).
   */
  /**
   * `rang` (défi « ordre ») : le fait qui compte ce qui est déjà posé ; la chose apportée est juste si c'est
   * l'élément de l'ordre à ce rang (voir noyau/gestes.ts, `issueInOrder`).
   */
  | { t: 'geste'; geste: TypeGeste; sur: string; objet?: string; defi?: string; rang?: string; issues: Issue[]; si?: Condition }
  | { t: 'choix'; options: { id: string; bouton: string; si?: Condition; effets?: Effet[] }[] }
  | { t: 'effets'; effets: Effet[] }
  /** Une réplique ou un texte qui reste à écrire : le vérificateur le liste, personne ne l'invente. */
  | { t: 'a-ecrire'; quoi: string }

export interface Moment {
  id: string
  /** Tranche de livraison (1 = la première livrée). */
  tranche: number
  /** Séquence à laquelle le moment appartient. */
  groupe?: string
  /** Absent : partout. */
  lieu?: string | string[]
  si?: Condition
  /** Le moment devient possible à ce repère ou à ce moment de la journée : le jeu propose d'attendre, il ne refuse pas. */
  quand?: { repere: string } | { moment: string[] }
  fois: 'une' | 'repetable'
  /** Joué tout seul dès que ses conditions sont vraies (une arrivée, une scène qui montre une conséquence). */
  auto?: boolean
  /** Scène qui montre une conséquence : elle ne change rien au monde et porte une phrase « parce que ». */
  scene?: boolean
  /**
   * Ce que l'enfant touche pour commencer le moment : un élément du décor ou un
   * personnage. Absent : la cible du premier geste, sinon celui qui parle le premier.
   */
  ancre?: string
  pas: Pas[]
}

// ─── Défis de lecture ───────────────────────────────────────────────
export type Ecriture = 'attachee' | 'imprimerie' | 'dite' | 'gravee'
export type Reponse = 'geste' | 'image' | 'aiguilles' | 'etiquette-imprimerie' | 'etiquette-attachee' | 'ecrite' | 'aucune'

export type Attendu =
  | { type: 'ordre'; elements: string[] }
  | { type: 'choisir'; parmi: string[]; bons: string[]; combien: number }
  | { type: 'un'; parmi: string[]; bon: string }
  | { type: 'nombre'; valeur: number }
  | { type: 'heure'; valeur: string }
  | { type: 'lieu'; valeur: string[] }
  /** Lu avec l'héroïne, sans piège. */
  | { type: 'accompagne' }
  /** La réponse se donne en remettant l'objet tenu à ce personnage, là où il se trouve. */
  | { type: 'personnage'; valeur: string }
  /** Un mot dicté, pris dans les dictées réussies à deux étoiles. `parmi` : seulement un de ces mots. `impose` :
   *  l'histoire a besoin de ce mot-là (`parmi[0]`), que sa dictée soit déjà réussie ou non ; le moment reste jouable.
   *  `secours` : le mot dicté tant qu'aucun de `parmi` n'est réussi ; le moment reste jouable là aussi. */
  | { type: 'ecrire-mot-dicte'; parmi?: string[]; impose?: true; secours?: string }
  /** Ce qu'on demande à l'enfant n'est pas encore écrit (jamais inventé pendant le développement). */
  | { type: 'a-ecrire'; quoi: string }
  /** La réponse dépend de l'objet tenu. */
  | { type: 'par-objet'; reponses: Record<string, string> }

export interface VersionTexte {
  /** Texte montré. Absent : à écrire (jamais inventé pendant le développement). */
  texte?: string
  /** Un texte par objet. */
  parObjet?: Record<string, string>
  /** Ce qui manque encore, en clair. */
  aEcrire?: string
}

export interface Defi {
  id: string
  tranche: number
  /** Ce que l'enfant doit faire. */
  but: string
  attendu: Attendu
  consigne: Ecriture
  reponse: Reponse
  /** Trois versions qui disent les mêmes faits. */
  versions: { P1?: VersionTexte; P3?: VersionTexte; P5?: VersionTexte }
  /** Mots qui portent l'attendu : présents dans chaque version (les mêmes faits partout). */
  constantes?: string[]
  /** Mots qui servent à agir : chacun est contrôlé avec le socle d'écritures. */
  mots?: string[]
  /** Mots hors du socle, dits ou lus avec l'héroïne. */
  horsSocle?: string[]
  erreurs?: string[]
  facultatif?: boolean
}

// ─── L'histoire ─────────────────────────────────────────────────────
/** Promesse vérifiée à chaque modification des fiches. */
export type Garantie =
  /** Après ce moment (joué depuis le départ), la condition est vraie. */
  | { type: 'ouvre'; moment: string; alors: Condition; libelle: string }
  /** Seul ce moment écrit cet événement. */
  | { type: 'seul-auteur'; evenement: string; moment: string; libelle: string }

export interface Melange {
  id: string
  /** Éléments mélangés une fois par partie ; l'ordre est gardé dans la sauvegarde. */
  elements: string[]
}

export interface Histoire {
  id: string
  depart: { lieu: string; jour: number; moment: string }
  temps: Temps
  /** Objets encombrants portés à la fois : 1, ou plus avec une capacité. */
  portage: { max: number; avec?: { capacite: string; max: number } }
  faits: FaitDef[]
  vues: VueDef[]
  lieux: Lieu[]
  elements: Element[]
  personnages: Personnage[]
  objets: Objet[]
  connaissances: string[]
  capacites: Capacite[]
  recompenses: Recompense[]
  melanges: Melange[]
  moments: Moment[]
  defis: Defi[]
  garanties: Garantie[]
  /** Fiches de caractère des personnages qui parlent (indications pour l'écran et les voix, sans effet sur le jeu). */
  caracteres?: Caractere[]
  /** Tout ce qui peut arriver de l'extérieur (absent : rien). */
  arrivages?: Arrivage[]
}

// ─── L'état d'une partie ────────────────────────────────────────────
export type Changement =
  | { fait: string; de: Valeur; a: Valeur }
  | { sait: string }
  | { donne: string }
  | { retire: string }
  | { recompense: string }

/** Une ligne du journal : ce qui s'est passé et ce que cela a changé, figé pour toujours. */
export interface Entree {
  n: number
  jour: number
  moment: string
  /** Moment joué (ou 'temps' pour une attente). */
  source: string
  evenements: { id: string; avec?: Record<string, string>; public?: boolean }[]
  change: Changement[]
}

/** Action commencée : on reprend exactement là. */
export interface EnCours {
  moment: string
  /** Rang du pas en cours. */
  pas: number
  /** Aides déjà données pour le défi en cours. */
  aides: number
  /** Ce que le moment a déjà écrit : sa ligne entre au journal quand il finit (une seule ligne par moment). */
  entree: Entree
  /** Le moment a déjà changé quelque chose : il se joue jusqu'au bout, on ne le quitte plus. */
  engage: boolean
  /** Moment lancé tout seul : l'empreinte du monde avant lui, et les moments automatiques déjà joués sans effet. */
  auto?: { avant: string; sansEffet: string[] }
}

export interface Etat {
  /** Compagnon qui accompagne l'héroïne dans cette partie. */
  compagnon: string
  /** Graine du hasard de la partie : rien n'est tiré en cachette. */
  graine: number
  jour: number
  moment: string
  lieu: string
  faits: Record<string, Valeur>
  /** Jour du dernier changement de chaque fait modifié. */
  depuis: Record<string, number>
  sait: string[]
  sacoche: string[]
  mains: string[]
  avec: string | null
  /** Nombre de fois où chaque moment a été joué. */
  joues: Record<string, number>
  journal: Entree[]
  /** Ce qui a été montré la première fois et ne change plus : la version d'un texte, le mot dicté d'un défi d'écriture, ou un texte gardé en toutes lettres. */
  textes: Record<string, string>
  /** Ordre des éléments mélangés. */
  melanges: Record<string, string[]>
  enCours: EnCours | null
}

/** Ce qui appartient à l'enfant, pas au monde : lu, jamais modifié par le noyau. */
export interface Contexte {
  compagnon: string
  /** Objets du vestiaire portés en ce moment. */
  portes: string[]
  /** Outils possédés (ils comptent dès qu'on les a). */
  outils: string[]
  /** Version des textes qui va avec le palier de lecture de l'enfant (par défaut : la courte). */
  version?: 'P1' | 'P3' | 'P5'
  /**
   * Mots que l'enfant peut écrire sous la dictée, les moins sûrs d'abord.
   * Liste vide : aucun mot, un moment qui en dicte un n'est pas proposé.
   * Absent : on ne sait pas (robot-joueur, vérificateur), rien n'est retenu.
   */
  dictables?: string[]
  /**
   * Les arrivages qui attendent l'enfant, dans l'ordre où ils arriveront
   * (d'après ce qu'il sait faire). Ceux qui n'y sont pas n'arrivent pas.
   * Absent : on ne sait pas (robot-joueur, vérificateur), tous attendent, dans l'ordre des fiches.
   */
  arrivages?: string[]
}

export type Action =
  | { type: 'jouer'; moment: string; branches: string[] }
  | { type: 'aller'; vers: string }
  | { type: 'dormir' }
  | { type: 'attendre'; jusqua: string }
