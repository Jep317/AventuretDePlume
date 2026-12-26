// Le souvenir de la partie (lot S0, 24/12) : ce que l'enfant a choisi et vécu depuis le début, gardé d'un tableau à
// l'autre jusqu'à la fête de la Grande Lanterne, qui le relira.
//
// Chaque page 3D FABRIQUE sa partie (le moteur joue tout seul ce qui précède) : son état mêle ce que l'enfant a fait ici et
// ce que la page a supposé. On ne garde donc que la DIFFÉRENCE entre la partie fabriquée et la partie finie :
//   const DEPART = etat                              // juste après l'avoir fabriquée, avant toute reprise
//   souvenirs.retenir(H, DEPART, etat)               // à la fin, juste avant `signalerFin`
//   souvenirs.retenir(H, DEPART, etat, 'radeau')     // en plus : par où Plume vient de passer la rivière
//   etat = souvenirs.reposer(H, etat)                // au début d'une page : les vrais choix sur la partie fabriquée
// Sont gardés : les faits nommés (`libelle`) et ceux marqués `pourLaFete` dans les fiches (src/adventure/histoire), les
// indices appris, les traversées. Un fait nouveau pour la fête se marque dans sa fiche ; rien n'est à changer ici.
//
// Une page le relit par les questions du bas (`souvenirs.voie()`, `bilan('port')`, `invites()`…) : elles rendent null, ou une
// liste vide, quand on ne sait pas. L'adresse passe toujours devant (`#voie=B` : robots, essais, et ce que donne jouer.ts).
//
// Une clé À PART, une par mascotte (comme src/reprise.ts) : ni `plume.save` ni les jeux annexes ne sont touchés. Une partie
// qui commence l'efface (jouer.ts). Un essai (`#tableau=…`, `#depart=…`) a un registre à lui, qui vit le temps de la page
// ouverte ; de même si le navigateur refuse de garder.
import type { Etat, FaitDef, Histoire, Valeur } from '../../../src/adventure/noyau/types'
import type { Stock } from './annexes'
import { HEROS, ROLE } from './heros'

export const CLE_SOUVENIRS = 'plume.aventure.souvenirs.essai' + (HEROS === ROLE ? '' : '.' + HEROS)
const VERSION_SOUVENIRS = 1

/** Par où Plume passe la rivière : les arrivées de la rive est (src/rive-est-depart.ts). */
export const TRAVERSEES = ['pont', 'passerelle', 'radeau', 'grottes', 'crique'] as const
type Traversee = (typeof TRAVERSEES)[number]
const VOIES_DE_LA_RIVIERE = ['aucune', 'augustin', 'firmin', 'partagee'] as const
type VoieDeLaRiviere = (typeof VOIES_DE_LA_RIVIERE)[number]
type LieuDeLaNuit = 'port' | 'boulangerie' | 'riviere' | 'alpage' | 'observatoire'

interface Souvenir {
  version: number
  /** Fait du moteur → sa valeur à la fin du dernier tableau qui l'a changé. */
  faits: Record<string, Valeur>
  /** Les indices appris (`indice.…`), dans l'ordre. */
  indices: string[]
  /** Les passages de la rivière, dans l'ordre, chacun une fois. */
  traversees: Traversee[]
}
const neuf = (): Souvenir => ({ version: VERSION_SOUVENIRS, faits: {}, indices: [], traversees: [] })

const parmi = <T extends string>(l: readonly T[], v: unknown): T | null => l.find((x) => x === v) ?? null
const fiche = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const estValeur = (x: unknown): x is Valeur => typeof x === 'string' || typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x))
const estIndice = (x: unknown): x is string => typeof x === 'string' && x.startsWith('indice.')
const POSE = 'enquete.pose.', INVITE = 'fete.invite.'

/** Ce fait se garde-t-il jusqu'à la fête ? */
export const pourLaFete = (f: FaitDef): boolean => !!f.libelle || !!f.pourLaFete

/** Ce qui se lit devient un souvenir sain ; ce qui est illisible est laissé de côté, morceau par morceau. */
export function assainir(brut: unknown): Souvenir {
  const s = neuf()
  if (!fiche(brut) || brut.version !== VERSION_SOUVENIRS) return s
  if (fiche(brut.faits)) s.faits = Object.fromEntries(Object.entries(brut.faits).filter((x): x is [string, Valeur] => estValeur(x[1])))
  if (Array.isArray(brut.indices)) s.indices = [...new Set(brut.indices.filter(estIndice))]
  if (Array.isArray(brut.traversees)) s.traversees = [...new Set(brut.traversees.flatMap((t) => parmi(TRAVERSEES, t) ?? []))]
  return s
}

/** Le matin d'après la tempête est passé : ce qui s'y dit ne se redit pas. La partie fabriquée a pu y vivre une autre nuit que
 *  l'enfant ; avec ses vrais choix, le moteur proposait alors ces scènes une deuxième fois, des jours plus tard (Barnabé, en
 *  préparant la fête : « Et ces deux lettres-là attendent là-haut »). */
const duMatinPasse = (h: Histoire, etat: Etat): Record<string, number> =>
  etat.joues['le-matin-d-apres'] ? Object.fromEntries(h.moments.filter((m) => m.auto && (m.id.startsWith('matin.') || m.id === 'en-route-pour-la-haut') && !etat.joues[m.id]).map((m) => [m.id, 1])) : {}

export class Souvenirs {
  /** `stock` : le navigateur (null pour un essai). `secours` : la mémoire de la page ouverte, partagée par ses cadres. */
  constructor(private readonly stock: Stock | null, private readonly secours: Stock) {}

  lire(): Souvenir {
    try {
      const t = this.secours.getItem(CLE_SOUVENIRS) ?? this.stock?.getItem(CLE_SOUVENIRS)
      return t ? assainir(JSON.parse(t)) : neuf()
    } catch { return neuf() }
  }
  private ecrire(s: Souvenir): void {
    const t = JSON.stringify(s)
    try {
      if (!this.stock) throw new Error('pas de mémoire')
      this.stock.setItem(CLE_SOUVENIRS, t)
      this.secours.removeItem(CLE_SOUVENIRS)
    } catch { this.secours.setItem(CLE_SOUVENIRS, t) }
  }
  /** Une partie neuve : on oublie tout. */
  effacer(): void {
    this.secours.removeItem(CLE_SOUVENIRS)
    try { this.stock?.removeItem(CLE_SOUVENIRS) } catch { /* rien à effacer */ }
  }

  /** La fin d'un tableau : ce qui a changé entre la partie fabriquée par la page (`depart`) et la partie finie. */
  retenir(h: Histoire, depart: Etat, fin: Etat, traversee?: Traversee): void {
    const s = this.lire()
    for (const f of h.faits) {
      const v = fin.faits[f.id] ?? f.depart
      // Une valeur de départ (« aucune », faux) ne dit rien : elle ne remplace jamais ce qu'un autre tableau a laissé.
      if (pourLaFete(f) && v !== f.depart && v !== depart.faits[f.id]) s.faits[f.id] = v
    }
    for (const i of fin.sait) if (estIndice(i) && !depart.sait.includes(i) && !s.indices.includes(i)) s.indices.push(i)
    if (traversee && !s.traversees.includes(traversee)) s.traversees.push(traversee)
    this.ecrire(s)
  }
  /** Repose le souvenir sur une partie fabriquée par la page : la suite de l'histoire se joue avec les vrais choix de l'enfant.
   *  Un fait inconnu, ou d'une valeur que sa fiche ne connaît plus, est laissé de côté. Le journal n'est pas touché. */
  reposer(h: Histoire, etat: Etat): Etat {
    const s = this.lire(), faits = { ...etat.faits }
    const permise = (f: FaitDef, v: Valeur) => (f.valeurs === 'nombre' ? typeof v === 'number' : f.valeurs === 'oui-non' ? typeof v === 'boolean' : f.valeurs.includes(String(v)))
    for (const f of h.faits) { const v = s.faits[f.id]; if (v !== undefined && pourLaFete(f) && permise(f, v)) faits[f.id] = v }
    return { ...etat, faits, joues: { ...etat.joues, ...duMatinPasse(h, etat) }, sait: [...new Set([...etat.sait, ...s.indices])] }
  }
  /** Une partie gardée AVANT ce registre : ce que jouer.ts se transmettait suffit à commencer. Sans effet s'il y a déjà un souvenir. */
  completer(transmis: Record<string, string>): void {
    const s = this.lire()
    if (Object.keys(s.faits).length || s.indices.length || s.traversees.length) return
    const nuit = new URLSearchParams(transmis.laHaut)
    const voie = parmi(VOIES_DE_LA_RIVIERE, transmis.voie), conduit = parmi(['ondine', 'perle'], transmis.conduit)
    if (voie && voie !== 'aucune') s.faits['riviere.voie'] = voie
    if (conduit) { s.faits['bateau.conductrice'] = conduit; s.traversees.push('crique') }
    if (transmis.berenice === '1') { s.faits['mamie.a-guide-plume'] = true; s.traversees.push('grottes') }
    for (const lieu of ['alpage', 'observatoire']) { const b = parmi(['protege', 'abime'], nuit.get(lieu)); if (b) s.faits[`tempete.bilan.${lieu}`] = b }
    if (Object.keys(s.faits).length) this.ecrire(s)
  }

  // ─── Les questions ───
  fait(id: string): Valeur | null { return this.lire().faits[id] ?? null }
  /** La voie de la rivière ; « aucune » : passée sans prendre parti ; null : la rivière n'est pas encore passée. */
  voie(): VoieDeLaRiviere | null { return parmi(VOIES_DE_LA_RIVIERE, this.fait('riviere.voie')) ?? (this.traversees().length ? 'aucune' : null) }
  traversees(): Traversee[] { return this.lire().traversees }
  /** Comment un lieu a passé la nuit de tempête. */
  bilan(lieu: LieuDeLaNuit): 'protege' | 'abime' | null { return parmi(['protege', 'abime'], this.fait(`tempete.bilan.${lieu}`)) }
  chevrette(): 'clochette' | 'au-sommet' | null { return parmi(['clochette', 'au-sommet'], this.fait('chevrette')) }
  lumiere(): 'rose' | 'guirlande' | null { return parmi(['rose', 'guirlande'], this.fait('fete.lumiere')) }
  conductrice(): 'ondine' | 'perle' | null { return parmi(['ondine', 'perle'], this.fait('bateau.conductrice')) }
  mamieAGuide(): boolean { return this.fait('mamie.a-guide-plume') === true }
  /** Les indices que Plume connaît, et ceux que l'enfant a mis au tableau d'enquête. */
  indices(): { sus: string[]; poses: string[] } { return { sus: this.lire().indices, poses: this.apres(POSE).map((i) => 'indice.' + i) } }
  /** Ceux qui ont dit qu'ils viendraient à la fête (`fete.invite.<qui>`). */
  invites(): string[] { return this.apres(INVITE) }
  private apres(debut: string): string[] { return Object.entries(this.lire().faits).flatMap(([k, v]) => (v === true && k.startsWith(debut) ? [k.slice(debut.length)] : [])) }
}

// ─── Celui des pages ─────────────────────────────────────────────────────────────────────────────────────────────
/** La page ouverte, tout en haut des cadres (jouer.html) : ses cadres partagent sa mémoire, et son adresse dit si c'est un essai. */
function pageOuverte(): Window | null {
  if (typeof window === 'undefined') return null
  let w: Window = window
  try { while (w !== w.parent && typeof w.parent.location.hash === 'string') w = w.parent } catch { /* au-dessus, un autre site */ }
  return w
}
/** Une mémoire simple (Map), posée sur la page ouverte. */
export function memoire(m = new Map<string, string>()): Stock {
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }
}
const ESSAIS = ['tableau', 'depart', 'jeu', 'livrer']
/** Où se range ce qui appartient à la partie : le navigateur (null pour un essai), et la mémoire de la page ouverte. */
export function rangement(): { stock: Stock | null; secours: Stock } {
  const page = pageOuverte() as (Window & { souvenirsDEssai?: Stock }) | null
  if (!page) return { stock: null, secours: memoire() }
  const adresse = new URLSearchParams(page.location.hash.slice(1))
  let stock: Stock | null = null
  try { stock = ESSAIS.some((x) => adresse.has(x)) ? null : localStorage } catch { /* le navigateur refuse */ }
  // En promenade (`#promenade` : une page rouverte pour le plaisir), les souvenirs se lisent, mais rien ne s'y ajoute.
  const s = stock
  if (s && new URLSearchParams(location.hash.slice(1)).has('promenade')) stock = { getItem: (k) => s.getItem(k), setItem: () => {}, removeItem: () => {} }
  return { stock, secours: (page.souvenirsDEssai ??= memoire()) }
}
const ici = rangement()
export const souvenirs = new Souvenirs(ici.stock, ici.secours)
