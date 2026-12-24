// La carte à survoler (22/12, Jérémie : « branchée sur les vrais emplacements de chaque chose dans le monde ») : où chaque
// DÉCOR du jeu se pose sur le plan de l'île (src/ile-plan.ts). Rien n'est recopié : les objets viennent des fichiers de
// décor (scene/*.decor.json, scene/*.json), les reliefs et les repères lointains viennent du code de chaque lieu. Ici,
// seulement le passage du repère d'un lieu à celui de l'île, et D'OÙ il vient (`sur`) : c'est ce qui dit si l'on peut y croire.
// Lu aussi par outils/miniatures.ts (dans Node) : pas de three ici.
import { ALPAGE } from './alpage-place'
import { SENTIER } from './sentier-place'
import { PLATEAU } from './sommet-place'

export type P2 = [number, number]
export interface EntreeDecor { objet: string; en?: P2; y?: number; lacet?: number; echelle?: number; scene?: string; id?: string; sur?: string; accroche?: string; etats?: string[] }

export interface DecorPose {
  id: string
  nom: string
  /** Les fichiers de scene/ (sans .json), dans le même repère. */
  fichiers: string[]
  /** L'origine du décor sur l'île [x, z] (m), et son lacet. */
  en: P2
  lacet: number
  /** D'où vient cette place. `exact` : le code du jeu la donne ; `cale` : posé d'après un objet que le plan a aussi ;
   *  `suite` : posé au bout du chemin du lieu voisin (le plan ne dit rien de plus sûr). */
  sur: 'exact' | 'cale' | 'suite'
  pourquoi: string
  /** L'état du lieu qu'on montre (les objets des autres états sont laissés). */
  etat?: string
  /** Le sol du décor est plat : sur l'île, on lui fait un replat de ce rayon autour de ce point (repère du décor), à la hauteur `h` ou à celle du sol. */
  plat?: { en: P2; r: number; h?: number }
  /** Le décor est au bord de l'eau : ses planches à cette hauteur au-dessus de la mer (m). */
  quai?: number
  /** Seuls ces objets sont à la hauteur du quai (le reste est sur le sol). */
  auQuai?: RegExp
  /** Ce que ce décor pose et qu'un autre pose déjà, ou qui n'a pas de place fixe (le train qui roule). */
  sauf?: (e: EntreeDecor) => boolean
  /** Ses « y » sont comptés depuis le tablier du pont, pas depuis le sol. */
  duPont?: boolean
  /** Le décor pas encore dans la branche ★ (il s'affichera seul quand ses fichiers y seront). */
  attendu?: string
}

const S = 0, Q = Math.PI / 2, N = Math.PI
export const PLACE: P2 = [-42.8, 32.6]
/** scene/village.json : la rue dans le repère de la place (vérifié par src/survol.test.ts). */
export const RUE_DANS_PLACE = { en: [-1.1, -14.4] as P2, lacet: Q }

export const DECORS: DecorPose[] = [
  { id: 'place', nom: 'Place de Mirabou', fichiers: ['place.decor'], en: PLACE, lacet: S, sur: 'cale', pourquoi: 'poste, auberge, boulangerie et fontaine du plan (moyenne des quatre)', plat: { en: [0, -1.5], r: 9 } },
  { id: 'rue', nom: 'Rue de la Gare', fichiers: ['rue.decor', 'gare.decor'], en: [PLACE[0] + RUE_DANS_PLACE.en[0], PLACE[1] + RUE_DANS_PLACE.en[1]], lacet: RUE_DANS_PLACE.lacet, sur: 'exact', pourquoi: 'scene/village.json la place par rapport à la place du village', plat: { en: [4.5, 3], r: 14 }, sauf: (e) => /^(train_|gare_tour|voie_ferree|petit_train)/.test(e.objet) },
  { id: 'quai', nom: 'Quai', fichiers: ['quai', 'quai.decor'], en: [-52, 52], lacet: N, sur: 'cale', pourquoi: 'le quai du plan ; dans le jeu la mer est du côté -z', quai: 1.1 },
  { id: 'ponton', nom: 'Ponton', fichiers: ['ponton', 'ponton.decor'], en: [-41, 54.2], lacet: -Q, sur: 'cale', pourquoi: 'la jetée du plan ; son quai de pierre commence au bout du quai de bois, au même bord', quai: 1.1 },
  { id: 'jardin', nom: 'Jardin des mots', fichiers: ['jardin.decor'], en: [-14, 20], lacet: S, sur: 'cale', pourquoi: 'le jardin du plan, au bord du chemin du moulin ; son ruisseau rejoint la rivière', plat: { en: [0, 0], r: 4 } },
  { id: 'rive-ouest', nom: 'Moulin et pont', fichiers: ['riviere-ouest.decor'], en: [0, 0], lacet: S, sur: 'exact', pourquoi: "c'est le repère de l'île", duPont: true, sauf: (e) => e.objet === 'petit_train' },
  { id: 'train', nom: 'Gare et voie du petit train', fichiers: ['train.decor'], en: [0, 0], lacet: S, sur: 'exact', pourquoi: 'même repère que le pont (src/train.ts)', duPont: true, sauf: (e) => /^train_(loco|wagon)$/.test(e.objet) || (e.en?.[0] ?? 0) > 20 },
  { id: 'berge', nom: 'Berge aux saules et débarcadère', fichiers: ['berge.decor'], en: [0, 0], lacet: S, sur: 'exact', pourquoi: 'même repère que le pont (src/berge-relief.ts)', duPont: true },
  { id: 'hutte', nom: 'Hutte des castors', fichiers: ['hutte', 'hutte.decor'], en: [-2.2, -16.4], lacet: S, sur: 'cale', pourquoi: 'le barrage du plan, en travers de la rivière' },
  { id: 'grottes', nom: 'Entrée des grottes', fichiers: ['grottes-entree.decor'], en: [-20, -24.8], lacet: S, sur: 'cale', pourquoi: 'la bouche du plan ; son chemin retombe bien sur celui du moulin', plat: { en: [0, 0], r: 3 } },
  { id: 'halte', nom: 'Halte et lisière', fichiers: ['halte.decor'], en: [28, 0], lacet: S, sur: 'exact', pourquoi: 'src/halte-relief.ts : la halte est à 28 m du pont' },
  { id: 'plage', nom: 'Crique de la plage est', fichiers: ['plage', 'plage.decor'], en: [44.4, 57.1], lacet: S, sur: 'cale', pourquoi: 'le débarcadère du plan', quai: 1.1, auQuai: /^(plage_debarcadere|bateau_loutres)$/ },
  { id: 'murmures', nom: 'Forêt des Murmures', fichiers: ['murmures.decor'], en: [50, -22], lacet: -0.2, sur: 'cale', pourquoi: 'la cabane et les lacets du plan', etat: 'habitee' },
  { id: 'observatoire', nom: 'Observatoire', fichiers: ['observatoire.decor'], en: [22, -46], lacet: S, sur: 'exact', pourquoi: "src/observatoire-relief.ts : posé où la halte le voit" },
  { id: 'alpage', nom: 'Alpage de Gisèle', fichiers: ['alpage.decor'], en: ALPAGE.en, lacet: ALPAGE.lacet, sur: 'exact', pourquoi: "src/alpage-relief.ts : son lointain est le relief de l'île, vu de cette place", etat: 'matin-protege' },
  { id: 'sentier', nom: 'Sentier du sommet', fichiers: ['sentier.decor'], en: SENTIER.en, lacet: SENTIER.lacet, sur: 'exact', pourquoi: "src/sentier-place.ts : la montée est taillée dans le relief de l'île" },
  { id: 'sommet', nom: 'Sommet de la fête', fichiers: ['sommet.decor'], en: PLATEAU.en, lacet: PLATEAU.lacet, sur: 'exact', pourquoi: "src/sommet-relief.ts : son lointain est le relief de l'île, vu de cette place" },
]
export const parId = (id: string): DecorPose => DECORS.find((d) => d.id === id)!

/** Ce que le jeu pose dans son code, pas dans un fichier de décor, et qui vient de l'atelier : la boîte à souhaits (src/souhaits-place.ts). */
export const EN_PLUS: Record<string, EntreeDecor[]> = { place: [{ objet: 'place_souhaits', en: [-1.75, -2.35], lacet: 0.3 }] }

/** Un point du décor → sur l'île (la rotation de three autour de y). */
export function surIle(d: Pick<DecorPose, 'en' | 'lacet'>, [x, z]: P2): P2 {
  const c = Math.cos(d.lacet), s = Math.sin(d.lacet)
  return [d.en[0] + x * c + z * s, d.en[1] - x * s + z * c]
}

/** Ce qu'un décor peint au fond (ciel, lointain, morceaux de terrain que l'île a déjà) ou qui ne se voit pas d'en haut. */
const TOILE = /^(quai_nuage|quai_mer|quai_mouette_loin|quai_voilier|quai_route|ile_reliefs|village_fond|rue_gare_pre|riviere_village|train_village|hutte_lointain|hutte_rive|place_papillon|hutte_libellule|nature_goutte|berge_poisson|berge_grenouille|.*_aile.*|.*_elytre.*|train_(mouton|journaux|mirabelles|miroirs|reves|rivets|volet))$/
/** Ce que le décor montre au loin et qui est, sur l'île, un autre lieu : la carte compare (src/survol-raccords.ts), elle ne le pose pas. */
export const AU_LOIN = /^(halte_lanterne|quai_phare|quai_ilot|halte_observatoire|halte_alpage|murmures_ile)$/
/** Un objet du décor que la carte pose pour de vrai : ni la toile de fond, ni un modèle garé hors du lieu pour être copié. */
export function montreEnVrai(e: EntreeDecor): boolean {
  if (TOILE.test(e.objet) || AU_LOIN.test(e.objet) || e.scene === 'mer') return false
  return !!e.sur || !e.en || Math.hypot(e.en[0], e.en[1]) < 59
}
