// Reprendre l'aventure où l'enfant l'a laissée (critique du jeu, lot CR2, 22/12) : ce que le lien « depuis le début »
// (jouer.html) garde dans le navigateur. Une clé À PART : ni la sauvegarde du vrai jeu (`plume.save`), ni celle de
// l'essai du moteur, ni le registre des jeux annexes ne sont lus ou touchés ici.
//
// Seul jouer.ts écrit. Chaque tableau (dans son cadre) lui envoie un POINT DE REPRISE quand le moteur est au repos et que
// l'enfant a la main (`garder`, src/enchaine.ts) : l'état du moteur, avec son journal, et un petit reste propre à la page
// (`plus`). En reprenant, le tableau reçoit ce point avec le départ (`depart()`) et se remonte d'après le moteur.
//
// Le format est relu avec méfiance (une vieille version, une main curieuse) : ce qui ne se lit pas vaut « pas de partie »,
// ou « le tableau depuis son début ». Un tableau d'après un lien plus récent garde sa place par sa PAGE, pas son rang.

import { HEROS, ROLE } from './heros'

// Une partie PAR MASCOTTE (choix de Jérémie, 22/12) : la clé de Plume est celle d'avant, chaque mascotte a la sienne.
export const CLE_REPRISE = 'plume.aventure.reprise.essai' + (HEROS === ROLE ? '' : '.' + HEROS)
/** Le courrier du jour a sa partie à lui : il ne touche jamais à celle de l'histoire. */
export const CLE_COURRIER = CLE_REPRISE.replace('.reprise.', '.courrier.')
export const VERSION_REPRISE = 1

/** Un tableau tel que jouer.ts l'enchaîne. */
export interface TableauGarde { page: string; bouton: string; titre?: string; enchaine?: boolean }
/** Le moteur au repos, tel que la page l'a envoyé (relu par `relireEtat`, src/enchaine.ts), et le reste de la page. */
export interface Point { etat: unknown; plus: Record<string, unknown> }
export interface Reprise {
  version: number
  tableau: TableauGarde
  /** Ce que les tableaux se transmettent (jouer.ts : voie de la rivière, vieux plan, ce que la nuit a laissé là-haut). */
  transmis: Record<string, string>
  /** Sans point : le tableau reprend à son début. */
  point: Point | null
}

type Stockage = Pick<Storage, 'getItem' | 'setItem'>
const estFiche = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

export const estPoint = (v: unknown): v is Point => estFiche(v) && estFiche(v.etat) && estFiche(v.plus)

/** Ce qui est gardé, ou null (rien, illisible, un tableau que ce lien ne connaît pas). `pages` : celles que jouer.ts sait charger. */
export function lireReprise(stockage: Stockage, pages: readonly string[], cle = CLE_REPRISE): Reprise | null {
  try {
    const r: unknown = JSON.parse(stockage.getItem(cle) ?? 'null')
    if (!estFiche(r) || r.version !== VERSION_REPRISE || !estFiche(r.tableau)) return null
    const t = r.tableau
    if (typeof t.page !== 'string' || typeof t.bouton !== 'string' || !pages.includes(t.page.split('#')[0])) return null
    return {
      version: VERSION_REPRISE,
      tableau: { page: t.page, bouton: t.bouton, ...(typeof t.titre === 'string' ? { titre: t.titre } : {}), ...(t.enchaine === true ? { enchaine: true } : {}) },
      transmis: estFiche(r.transmis) ? (Object.fromEntries(Object.entries(r.transmis).filter(([, v]) => typeof v === 'string')) as Record<string, string>) : {},
      point: estPoint(r.point) ? r.point : null,
    }
  } catch {
    return null
  }
}

/** Garde la partie. Faux si le navigateur refuse (plein, navigation privée) : on joue quand même, sans reprise. */
export function ecrireReprise(stockage: Stockage, r: Omit<Reprise, 'version'>, cle = CLE_REPRISE): boolean {
  try {
    stockage.setItem(cle, JSON.stringify({ version: VERSION_REPRISE, ...r }))
    return true
  } catch {
    return false
  }
}
