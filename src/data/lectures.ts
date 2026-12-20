/**
 * Exercices de lecture à voix haute (île de la lecture), recopiés du cahier.
 * Pour en ajouter : voir la skill « ajouter un exo de lecture ».
 *
 * - `page` et `exo` : repères du cahier, affichés pour les parents (jamais lus à l'enfant).
 * - `level` : nombre d'étoiles du tableau dans le cahier (★, ★★, ★★★), s'il y en a.
 * - `kind` :
 *   - 'mots'    : tableau de mots, lus ligne par ligne ;
 *   - 'paires'  : paires de mots proches (poule / boule), lues dans l'ordre haut puis bas ;
 *   - 'familles': une ligne par préfixe ou suffixe (`label`), la partie commune est colorée ;
 *   - 'phrases' : une phrase par ligne.
 * - `rows` : les lignes du tableau, dans l'ordre de lecture.
 * Les identifiants ne changent jamais (la progression y est rattachée).
 */
export type LectureKind = 'mots' | 'paires' | 'familles' | 'phrases'

export interface LectureRow {
  /** Préfixe ou suffixe de la ligne (« im- », « -eux »), pour 'familles'. */
  label?: string
  items: string[]
}

export interface Lecture {
  id: string
  /** Rang sur l'île (ordre du cahier). */
  order: number
  page: number
  exo: number
  level?: 1 | 2 | 3
  kind: LectureKind
  /** Consigne du cahier (affichée en petit, pour l'adulte). */
  title: string
  rows: LectureRow[]
}

const r = (...items: string[]): LectureRow => ({ items })
const f = (label: string, ...items: string[]): LectureRow => ({ label, items })

export const LECTURES: Lecture[] = [
  // ─── Page 26 ───
  {
    id: 'l26-1a',
    order: 1,
    page: 26,
    exo: 1,
    level: 1,
    kind: 'mots',
    title: 'Lis les tableaux de mots.',
    rows: [
      r('cri', 'trop', 'bras', 'près', 'gris'),
      r('être', 'arbre', 'avril', 'livre', 'frite'),
      r('sucre', 'tigre', 'frère', 'vivre', 'crabe'),
    ],
  },
  {
    id: 'l26-1b',
    order: 2,
    page: 26,
    exo: 1,
    level: 2,
    kind: 'mots',
    title: 'Lis les tableaux de mots.',
    rows: [
      r('loup', 'avoir', 'ballon', 'seize', 'bateau'),
      r('encore', 'bonnet', 'tempête', 'gauche', 'couleur'),
      r('tomber', 'chanter', 'aider', 'enfin', 'important'),
    ],
  },
  {
    id: 'l26-1c',
    order: 3,
    page: 26,
    exo: 1,
    level: 3,
    kind: 'mots',
    title: 'Lis les tableaux de mots.',
    rows: [
      r('trou', 'trois', 'froid', 'grand', 'fruit'),
      r('dragon', 'frapper', 'gronder', 'ouvrir', 'nombre'),
      r('trouver', 'prénom', 'gratter', 'travaux', 'chambre'),
      r('drapeau', 'troupeau', 'apprendre', 'préparer', 'vraiment'),
    ],
  },
  {
    id: 'l26-2',
    order: 4,
    page: 26,
    exo: 2,
    kind: 'mots',
    title: 'Entraîne-toi à lire de nouveaux mots.',
    rows: [
      r('gros', 'bravo', 'ogre', 'abricot', 'fenêtre'),
      r('nez', 'lait', 'poule', 'noir', 'jardin'),
      r('manteau', 'vrai', 'pauvre', 'droite', 'novembre'),
    ],
  },
  // ─── Page 27 ───
  {
    id: 'l27-3',
    order: 5,
    page: 27,
    exo: 3,
    kind: 'paires',
    title: 'Lis ces paires de mots proches. Attention aux confusions !',
    rows: [
      r('poule', 'boule'),
      r('poire', 'boire'),
      r('boisson', 'poisson'),
      r('poulet', 'boulet'),
      r('beurre', 'peur'),
      r('touche', 'douche'),
      r('radeau', 'râteau'),
      r('cadeau', 'gâteau'),
      r('cri', 'gris'),
      r('gant', 'camp'),
      r('vendre', 'fendre'),
      r('frais', 'vrai'),
      r('chaud', 'seau'),
      r('mouche', 'mousse'),
      r('joue', 'chou'),
    ],
  },
  {
    id: 'l27-4',
    order: 6,
    page: 27,
    exo: 4,
    kind: 'familles',
    title: 'Lis ces listes de mots.',
    rows: [
      f('im-', 'impoli', 'impuni', 'imprudent', 'imparfait'),
      f('anti-', 'antivol', 'antibruit', 'antichoc', 'antivirus'),
      f('-et', 'livret', 'poulet', 'muret', 'jardinet'),
      f('-on', 'chaton', 'ourson', 'caneton', 'ânon'),
      f('-eux', 'heureux', 'peureux', 'nombreux', 'lumineux'),
      f('-eau', 'renardeau', 'louveteau', 'baleineau', 'chevreau'),
      f('-ment', 'lentement', 'fortement', 'rapidement', 'calmement'),
    ],
  },
  // ─── Page 28 ───
  {
    id: 'l28-1a',
    order: 7,
    page: 28,
    exo: 1,
    level: 1,
    kind: 'phrases',
    title: 'Lis les tableaux de phrases.',
    rows: [
      r('Le frère de Tara adore les fruits.'),
      r('Le livre d’Idrissa est près de la fenêtre.'),
      r('L’animal préféré de Briac est le tigre.'),
    ],
  },
  {
    id: 'l28-1b',
    order: 8,
    page: 28,
    exo: 1,
    level: 2,
    kind: 'phrases',
    title: 'Lis les tableaux de phrases.',
    rows: [
      r('Le soir, maman me lit une histoire sous les étoiles.'),
      r('Au zoo, j’ai vu beaucoup de beaux animaux.'),
      r('Dimanche, ils ont campé dans un joli champ.'),
      r('Mon ballon est dans le jardin de Colin, à côté du sapin.'),
    ],
  },
  {
    id: 'l28-1c',
    order: 9,
    page: 28,
    exo: 1,
    level: 3,
    kind: 'phrases',
    title: 'Lis les tableaux de phrases.',
    rows: [
      r('Dans le troupeau, il y a trente moutons.'),
      r('L’acrobate grimpe aux branches de l’arbre.'),
      r('Je vais rentrer chez moi en passant par le parc.'),
      r('J’ai dégusté une gaufre au sucre et trois gros bonbons.'),
      r('Papa a mis trop de crème fraiche dans sa tarte.'),
    ],
  },
]

export const lectureOf = (id: string) => LECTURES.find((l) => l.id === id)

/** Repère du cahier pour l'adulte : « p. 26 · exo 1 ★★ ». */
export const lectureRef = (l: Lecture) => `p. ${l.page} · exo ${l.exo}${l.level ? ' ' + '★'.repeat(l.level) : ''}`

/** Tous les éléments à lire, dans l'ordre (ligne par ligne). */
export const itemsOf = (l: Lecture) =>
  l.rows.flatMap((row, ri) => row.items.map((text, ci) => ({ text, row: ri, col: ci, label: row.label })))

/**
 * Mots pièges (moteur Pronunciada) : mots proches qu'un lecteur débutant peut dire à la place.
 * Le mot lu est refusé si un piège obtient une meilleure note. Les deux mots d'une paire
 * (exo « paires ») sont déjà pièges l'un de l'autre : inutile de les remettre ici.
 * Après tout ajout, relancer scripts/pronunciada-targets.py (les pièges ont besoin d'une cible).
 * Les lettres muettes prononcées et les confusions b/v/p/d, d/t, f/v sont ajoutées seules.
 */
export const PIEGES: Record<string, string[]> = {
  trou: ['trois'],
  trois: ['trou'],
  seize: ['treize'],
  fruit: ['frite'],
  livre: ['vivre'],
  vivre: ['livre'],
}

/** Pièges d'un mot : ceux de PIEGES, plus l'autre mot de sa paire. */
export function piegesOf(word: string): string[] {
  const out = new Set(PIEGES[word] ?? [])
  for (const l of LECTURES)
    if (l.kind === 'paires') for (const row of l.rows) if (row.items.includes(word)) row.items.forEach((x) => x !== word && out.add(x))
  return [...out]
}
