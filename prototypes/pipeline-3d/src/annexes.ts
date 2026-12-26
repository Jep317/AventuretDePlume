// Les jeux annexes (facultatifs) de l'aventure : leur catalogue et leur REGISTRE, commun à toutes les pages (lot JA0,
// 22/12 ; les 28 jeux et leurs règles : /aventure/jeux-annexes/lots.md du projet).
//
// Chaque page 3D fabrique sa partie et n'en garde rien : ce qu'un jeu annexe laisse (un timbre, une couleur de façade,
// un cadeau, des gemmes) est gardé ici, dans une clé à part du navigateur, lue par toutes les pages de l'enchaînement
// (même origine). C'est HORS de l'état du moteur (src/adventure/noyau) : l'histoire ne peut pas dépendre d'un jeu
// annexe, et le robot-joueur ne grossit pas. De la sauvegarde du vrai jeu, une seule
// chose est touchée : ses GEMMES (Jérémie, 26/12 : « que les gemmes gagnées s'additionnent au jeu et qu'il puisse les
// utiliser »). Une seule bourse, donc, quelle que soit la mascotte ; sans partie du jeu sur l'appareil, ou pour un essai
// (`#tableau=`, `#jeu`…), la bourse d'essai du registre la remplace.
//
//   - un jeu réussi : `annexes.reussir('mot-doux')` (vrai la première fois : montrer le timbre, src/album.ts) ;
//   - une trace : `annexes.noter('facades', {...})`, relue par `annexes.trace('facades', estFacades)` : le lecteur
//     dit lui-même si ce qu'il lit a la bonne forme (une vieille trace illisible vaut « pas de trace ») ;
//   - les gemmes : `annexes.gemmes()`, `annexes.gagner(n)`, `annexes.depenser(n)` (faux s'il n'y en a pas assez) ;
//   - ce qui ne se fait qu'une fois (l'album présenté, un jeu déjà proposé) : `annexes.vu('album')`, `annexes.voir(…)`.
// On relit toujours la clé avant d'écrire : deux pages ouvertes ne s'effacent pas l'une l'autre.
//
// Dans l'adresse : `#annexes=neuf` vide le registre une fois (et s'enlève de l'adresse, pour que la page suivante de
// l'enchaînement ne le vide pas aussi) ; `#sans-annexes` : aucun habitant ne propose de lui-même (robots de l'histoire).

import { HEROS, ROLE } from './heros'

/** Les pages de l'album de Barnabé : une par lieu, dans l'ordre où l'histoire y passe. */
export const PAGES = [
  { id: 'rue', titre: 'La rue de Mirabou' },
  { id: 'place', titre: 'La place du village' },
  { id: 'poste', titre: 'La poste' },
  { id: 'port', titre: 'Le port' },
  { id: 'riviere', titre: 'Le moulin et la rivière' },
  { id: 'rive-est', titre: 'La rive est' },
  { id: 'montagne', titre: 'La forêt et la montagne' },
] as const
export type PageAlbum = (typeof PAGES)[number]['id']

export interface JeuAnnexe {
  /** Son nom dans le registre et dans le code. */
  id: string
  /** Son numéro dans le document des idées (1 à 28). */
  numero: number
  /** Le nom écrit sous le timbre. */
  titre: string
  page: PageAlbum
  /** Où le trouver, écrit dans l'album quand on touche sa place vide (l'enfant le lit). */
  ou: string
  /** Vrai quand le jeu se joue vraiment : le lot qui le fait le met à vrai. Sinon l'album dit qu'il arrive bientôt. */
  pret?: boolean
  /** Ce que l'histoire doit avoir montré avant (une clé d'`annexes.voir`) ; sans elle, le jeu n'est pas encore là. */
  apres?: string
}
/** L'album du Capitaine s'ouvre après la page des gardiens (chapitre du mystère, lot JE2 : `annexes.voir(PAGE_DES_GARDIENS_LUE)`). */
export const PAGE_DES_GARDIENS_LUE = 'mystere.page-des-gardiens'
export const JEUX: readonly JeuAnnexe[] = [
  { id: 'boulangerie', numero: 1, titre: 'Le goûter', page: 'rue', ou: 'Va voir Rosalie, à la boulangerie.', pret: true },
  { id: 'facades', numero: 4, titre: 'Les couleurs', page: 'rue', ou: 'Cherche Lili et ses pinceaux.', pret: true },
  { id: 'reves', numero: 19, titre: 'Le rêve', page: 'rue', ou: 'Lucien dort. À quoi rêve-t-il ?', pret: true },
  { id: 'mot-doux', numero: 27, titre: 'Le mot doux', page: 'rue', ou: 'Va parler à Mila, dans la rue.', pret: true },
  { id: 'theatre', numero: 2, titre: 'Le théâtre', page: 'place', ou: 'Pousse la porte du théâtre, sur la place.', pret: true },
  { id: 'gazette', numero: 5, titre: 'La gazette', page: 'place', ou: 'Margot cherche un reporter.', pret: true },
  { id: 'souhaits', numero: 13, titre: 'Les souhaits', page: 'place', ou: 'Il y a une boîte sur la place.', pret: true },
  { id: 'marelle', numero: 20, titre: 'La marelle', page: 'place', ou: 'Les petits mulots sautent sur la place.', pret: true },
  { id: 'siestes', numero: 21, titre: 'Les siestes', page: 'place', ou: 'Où dort le chat ?', pret: true },
  { id: 'ardoise', numero: 28, titre: 'L’ardoise', page: 'place', ou: 'Lis l’ardoise de l’auberge.', pret: true },
  { id: 'jardin', numero: 6, titre: 'Le jardin', page: 'poste', ou: 'Va au jardin, sur le chemin du moulin.', pret: true },
  { id: 'blagues', numero: 11, titre: 'La blague', page: 'poste', ou: 'Lino veut me faire rire. Hmpf.', pret: true },
  { id: 'objets-trouves', numero: 12, titre: 'Les objets', page: 'poste', ou: 'Milo range les objets perdus.', pret: true },
  { id: 'carte-postale', numero: 18, titre: 'La carte', page: 'poste', ou: 'Écris à tes amis, ici.', pret: true },
  { id: 'bouteilles', numero: 10, titre: 'La bouteille', page: 'port', ou: 'Va au bout du quai.', pret: true },
  { id: 'album-capitaine', numero: 17, titre: 'Les photos', page: 'port', ou: 'Assieds-toi près du Capitaine.', pret: true, apres: PAGE_DES_GARDIENS_LUE },
  { id: 'heure-du-bain', numero: 26, titre: 'Le bain', page: 'port', ou: 'Perle attend la mer, à la crique.', pret: true },
  { id: 'lino-lit', numero: 8, titre: 'Lino lit', page: 'riviere', ou: 'Écoute Lino, au moulin.', pret: true },
  { id: 'vide-grenier', numero: 16, titre: 'Le grenier', page: 'riviere', ou: 'Augustin vide son grenier.', pret: true },
  { id: 'copeau', numero: 22, titre: 'Copeau', page: 'riviere', ou: 'Que dit Copeau, à la hutte ?', pret: true },
  { id: 'bateau-papier', numero: 23, titre: 'Le bateau', page: 'riviere', ou: 'Cherche le petit ruisseau, au jardin.', pret: true },
  { id: 'echo', numero: 9, titre: 'L’écho', page: 'rive-est', ou: 'Parle à l’écho des grottes.', pret: true },
  { id: 'chef-de-halte', numero: 14, titre: 'Le train', page: 'rive-est', ou: 'Attends le petit train, à la halte.', pret: true },
  { id: 'pelotes', numero: 25, titre: 'Les pelotes', page: 'rive-est', ou: 'Gisèle a une commande à la halte.', pret: true },
  { id: 'machine', numero: 3, titre: 'La machine', page: 'montagne', ou: 'Va chez Noisette et Moka.', pret: true },
  { id: 'etoiles', numero: 7, titre: 'Les étoiles', page: 'montagne', ou: 'Monte voir Anatole, le soir.', pret: true },
  { id: 'chanson', numero: 15, titre: 'La chanson', page: 'montagne', ou: 'Écoute la flûte, dans la forêt.', pret: true },
  { id: 'panneaux', numero: 24, titre: 'Les panneaux', page: 'montagne', ou: 'Chevrette a fait une farce, chez Gisèle.', pret: true },
]
export const jeuDe = (id: string): JeuAnnexe => {
  const j = JEUX.find((x) => x.id === id)
  if (!j) throw new Error(`Pas de jeu annexe « ${id} » (src/annexes.ts, JEUX)`)
  return j
}

// ─── Le registre ─────────────────────────────────────────────────────────────────────────────────────────────────
/** Un registre par mascotte, comme sa partie (src/reprise.ts). */
export const CLE_ANNEXES = 'plume.aventure.annexes.essai' + (HEROS === ROLE ? '' : '.' + HEROS)
const VERSION_ANNEXES = 1
/** Les gemmes de la bourse d'essai au départ (assez pour essayer la boulangerie sans avoir rien gagné). */
export const GEMMES_DE_DEPART = 30
/** Une trace : une valeur simple, une liste ou une fiche, toujours du JSON. */
export type Trace = string | number | boolean | Trace[] | { [cle: string]: Trace }
interface Registre {
  version: number
  /** Combien de fois chaque jeu a été réussi (la première fois donne le timbre). */
  reussis: Record<string, number>
  /** Les timbres, dans l'ordre où ils ont été gagnés. */
  timbres: string[]
  traces: Record<string, Trace>
  gemmes: number
  vus: string[]
}
const neuf = (): Registre => ({ version: VERSION_ANNEXES, reussis: {}, timbres: [], traces: {}, gemmes: GEMMES_DE_DEPART, vus: [] })
export interface Stock { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

const fiche = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const entier = (x: unknown): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0
const estTrace = (x: unknown): x is Trace =>
  typeof x === 'string' || typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x)) ||
  (Array.isArray(x) ? x.every(estTrace) : fiche(x) && Object.values(x).every(estTrace))

/** Ce qui se lit devient un registre sain ; ce qui est illisible est laissé de côté, morceau par morceau. */
export function assainir(brut: unknown): Registre {
  const r = neuf()
  if (!fiche(brut)) return r
  const connus = new Set(JEUX.map((j) => j.id))
  if (fiche(brut.reussis)) for (const [k, n] of Object.entries(brut.reussis)) if (connus.has(k) && entier(n) && n > 0) r.reussis[k] = n
  if (Array.isArray(brut.timbres)) r.timbres = [...new Set(brut.timbres.filter((t): t is string => typeof t === 'string' && connus.has(t)))]
  if (fiche(brut.traces)) for (const [k, t] of Object.entries(brut.traces)) if (estTrace(t)) r.traces[k] = t
  if (entier(brut.gemmes)) r.gemmes = brut.gemmes
  if (Array.isArray(brut.vus)) r.vus = [...new Set(brut.vus.filter((v): v is string => typeof v === 'string'))]
  return r
}

// ─── La bourse du jeu ───────────────────────────────────────────────────────────────────────────────────────────
const CLE_DU_JEU = 'plume.save'
/** Les gemmes de la sauvegarde du jeu (`gems`, src/state/store.ts). Tout le reste y est rendu tel quel. */
export class BourseDuJeu {
  constructor(private readonly stock: Stock) {}
  private lire(): (Record<string, unknown> & { gems: number }) | null {
    try {
      const s: unknown = JSON.parse(this.stock.getItem(CLE_DU_JEU) ?? 'null')
      return fiche(s) && entier(s.gems) ? { ...s, gems: s.gems } : null
    } catch { return null }
  }
  /** null : pas de partie du jeu ici, ou illisible (le jeu s'en occupe) : on n'y touche pas. */
  gemmes(): number | null { return this.lire()?.gems ?? null }
  /** Faux si rien n'a pu être écrit. */
  changer(de: number): boolean {
    const s = this.lire()
    if (!s || s.gems + de < 0) return false
    try { this.stock.setItem(CLE_DU_JEU, JSON.stringify({ ...s, gems: s.gems + de })); return true } catch { return false }
  }
}

export class Annexes {
  /** Si le navigateur refuse de garder (navigation privée, mémoire pleine), le registre vit au moins le temps de la page. */
  private secours: Registre | null = null
  constructor(readonly stock: Stock | null, private readonly jeu: BourseDuJeu | null = null) {}

  lire(): Registre {
    if (this.secours) return this.secours
    try {
      const t = this.stock?.getItem(CLE_ANNEXES)
      return t ? assainir(JSON.parse(t)) : neuf()
    } catch { return neuf() }
  }
  private changer<T>(f: (r: Registre) => T): T {
    const r = this.lire()
    const rendu = f(r)
    try {
      if (!this.stock) throw new Error('pas de mémoire')
      this.stock.setItem(CLE_ANNEXES, JSON.stringify(r))
      this.secours = null
    } catch { this.secours = r }
    return rendu
  }
  vider(): void {
    this.secours = null
    try { this.stock?.removeItem(CLE_ANNEXES) } catch { /* rien à vider */ }
  }

  /** Un jeu est réussi ; rend vrai si son timbre vient d'être gagné (la première fois). */
  reussir(id: string): boolean {
    jeuDe(id)
    return this.changer((r) => {
      r.reussis[id] = (r.reussis[id] ?? 0) + 1
      if (r.timbres.includes(id)) return false
      r.timbres.push(id)
      return true
    })
  }
  aReussi(id: string): boolean { return (this.lire().reussis[id] ?? 0) > 0 }
  timbres(): string[] { return [...this.lire().timbres] }

  noter(cle: string, valeur: Trace): void { this.changer((r) => { r.traces[cle] = valeur }) }
  effacer(cle: string): void { this.changer((r) => { delete r.traces[cle] }) }
  /** La trace, si elle existe et que `bonne` reconnaît sa forme ; sinon null. */
  trace<T extends Trace>(cle: string, bonne: (t: Trace) => t is T): T | null {
    const t = this.lire().traces[cle]
    return t !== undefined && bonne(t) ? t : null
  }

  gemmes(): number { return this.jeu?.gemmes() ?? this.lire().gemmes }
  gagner(n: number): number {
    verifier(n)
    if (this.jeu?.changer(n)) return this.gemmes()
    return this.changer((r) => (r.gemmes += n))
  }
  /** Paie ; faux (et rien ne change) s'il n'y a pas assez de gemmes. */
  depenser(n: number): boolean {
    verifier(n)
    if (this.jeu && this.jeu.gemmes() !== null) return this.jeu.changer(-n)
    return this.changer((r) => { if (r.gemmes < n) return false; r.gemmes -= n; return true })
  }

  vu(quoi: string): boolean { return this.lire().vus.includes(quoi) }
  voir(quoi: string): void { this.changer((r) => { if (!r.vus.includes(quoi)) r.vus.push(quoi) }) }
  /** Oublie tout ce qui a été vu et commence par `debut` (une nouvelle partie : src/fin-journee.ts). */
  oublier(debut: string): void { this.changer((r) => { r.vus = r.vus.filter((v) => !v.startsWith(debut)) }) }
}
function verifier(n: number): number {
  if (!entier(n)) throw new Error(`Un nombre de gemmes est un entier positif (${n})`)
  return n
}

// ─── Celui des pages ─────────────────────────────────────────────────────────────────────────────────────────────
function stockDuNavigateur(): Stock | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null }
}
const adresse = typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.hash.slice(1))
/** `#jeu` (la liste « Jeux et défis » de la page de relecture) : ce jeu se joue à part, sur un registre à lui. Lu aussi dans
 *  l'adresse des pages qui enchaînent celle-ci, comme la mascotte (src/heros.ts) : les cadres partagent le même registre. */
const aPart = () => dansLAdresse('jeu')
function dansLAdresse(...mots: string[]): boolean {
  if (typeof window === 'undefined') return false
  try { for (let w: Window = window; ; w = w.parent) { const p = new URLSearchParams(w.location.hash.slice(1)); if (mots.some((m) => p.has(m))) return true; if (w === w.parent) return false } } catch { return false }
}
const range = stockDuNavigateur(), aLui = (k: string) => k + '.jeu'
const stock: Stock | null = range && aPart() ? { getItem: (k) => range.getItem(aLui(k)), setItem: (k, v) => range.setItem(aLui(k), v), removeItem: (k) => range.removeItem(aLui(k)) } : range
/** `#livrer` est un essai (src/tournee.ts) : son registre vit le temps de la page, celui de l'enfant ne bouge pas. */
export const annexes = new Annexes(adresse.has('livrer') ? null : stock, range && !dansLAdresse('jeu', 'livrer', 'tableau', 'depart') ? new BourseDuJeu(range) : null)
/** Aucun habitant ne propose un jeu de lui-même (les robots qui jouent l'histoire) ; on peut toujours aller le voir. */
export const SANS_ANNEXES = adresse.has('sans-annexes')
/** Entre deux jeux proposés, l'histoire respire (secondes) ; `#repit=0` : un robot qui veut les voir tous à la suite. */
export const REPIT = Number(adresse.get('repit') ?? 180)
if (adresse.get('annexes') === 'neuf') {
  annexes.vider()
  // On enlève seulement ce mot : le reste de l'adresse (des clés sans valeur) doit rester écrit pareil.
  const reste = location.hash.slice(1).split('&').filter((x) => x !== 'annexes=neuf').join('&')
  try { history.replaceState(history.state, '', location.pathname + location.search + (reste ? '#' + reste : '')) } catch { /* une page ouverte en fichier peut le refuser */ }
}
/** Le jeu est-il là, dans cette partie ? (`#annexe=<id>` : on vient l'essayer.) */
export const disponible = (id: string): boolean => { const j = jeuDe(id); return !!j.pret && (!j.apres || annexes.vu(j.apres) || adresse.get('annexe') === id) }
