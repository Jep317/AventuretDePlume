import { shuffle } from '../noyau/hasard'
import { single, type DicteeDuJeu, type Surete } from './dictables'
import { plain, type Decoupage } from './ecritures'
import { readability, type Socle } from './socle'

/**
 * Le courrier du jour : les lettres écrites à la main pour chaque dictée, et
 * celles qui mêlent les mots de deux ou trois dictées.
 *
 * Ce fichier ne sait rien de ce que l'enfant fait d'une lettre (la porter,
 * faire ce qu'elle demande…). Il répond à trois questions seulement :
 * - quelles lettres sont ouvertes, d'après les étoiles ;
 * - lesquelles arrivent aujourd'hui (les mots les moins sûrs d'abord, jamais
 *   deux fois la même) ;
 * - une lettre est-elle bien faite (ses dictées, ses mots, son texte) et que
 *   peut y lire seul un enfant, d'après le socle.
 * Tout est lu dans le jeu habituel (étoiles, sûreté des mots), rien n'y est écrit.
 */
export interface LettreDuJour {
  id: string
  /** Les dictées (identifiants du jeu) dont la lettre fait relire les mots. Une lettre mêlée en a deux ou trois. */
  dictees: string[]
  /** Les mots de ces dictées que la lettre fait lire, tels qu'ils sont écrits dans la dictée. */
  mots: { dictee: string; mot: string }[]
  /** Le texte, écrit à la main et relu par le parent avant d'entrer dans le jeu. */
  texte: string
}

/**
 * Un colis : rien à lire, une étiquette à écrire. Le personnage du bureau dicte
 * un des mots du colis (un seul mot, sans espace), le moins sûr d'abord.
 */
export interface ColisDuJour {
  id: string
  dictees: string[]
  /** Les mots qui peuvent être dictés pour ce colis. */
  mots: { dictee: string; mot: string }[]
}

/** Tout ce qui arrive au courrier : une lettre (un texte à lire) ou un colis (un mot à écrire). */
export type EnvoiDuJour = LettreDuJour | ColisDuJour

/** Une lettre a un texte ; un colis n'en a pas. */
export const isParcel = (e: EnvoiDuJour): boolean => !('texte' in e)

/** Le colis d'une dictée : tous ses mots d'un seul tenant peuvent être dictés. */
export const parcelOf = (id: string, d: DicteeDuJeu): ColisDuJour => ({ id, dictees: [d.id], mots: d.words.filter((w) => single(w.text)).map((w) => ({ dictee: d.id, mot: w.id })) })

/** Étoiles demandées à chaque dictée : une pour lire une lettre, deux pour écrire un mot sous la dictée. */
export const starsToOpen = (e: EnvoiDuJour) => (isParcel(e) ? 2 : 1)

/** Une lettre s'ouvre quand toutes ses dictées ont au moins une étoile ; un colis, quand elles en ont deux. */
export const isOpen = (l: EnvoiDuJour, etoiles: Record<string, number>) => l.dictees.length > 0 && l.dictees.every((d) => (etoiles[d] ?? 0) >= starsToOpen(l))

/** La sûreté du mot le moins sûr de la lettre (0 : jamais réussi, 5 : très sûr), puis la moyenne pour départager. */
export function sureness(l: EnvoiDuJour, surete: Surete): { min: number; moyenne: number } {
  const notes = l.mots.map((m) => surete[m.dictee]?.[m.mot] ?? 0)
  if (!notes.length) return { min: 0, moyenne: 0 }
  return { min: Math.min(...notes), moyenne: notes.reduce((a, b) => a + b, 0) / notes.length }
}

export interface Tournee {
  /** Étoiles des dictées du jeu. */
  etoiles: Record<string, number>
  /** Sûreté de chaque mot dans le jeu, par dictée puis par mot. */
  surete?: Surete
  /** Les lettres déjà reçues dans cette partie : elles ne reviennent pas. */
  recues?: readonly string[]
  /** La graine de la partie : à sûreté égale, l'ordre est tiré une fois pour toutes. */
  graine?: number
}

/**
 * Les lettres et les colis qui restent à recevoir, dans l'ordre où ils arriveront :
 * ouverts par les étoiles, pas encore reçus, les mots les moins sûrs d'abord.
 */
export function waitingMail<T extends EnvoiDuJour>(lettres: readonly T[], t: Tournee): T[] {
  const recues = new Set(t.recues ?? [])
  const pretes = lettres.filter((l) => isOpen(l, t.etoiles) && !recues.has(l.id))
  const rang = new Map(shuffle(pretes.map((l) => l.id), t.graine ?? 0, 'courrier-du-jour').map((id, i) => [id, i]))
  const note = new Map(pretes.map((l) => [l.id, sureness(l, t.surete ?? {})]))
  const de = (l: T) => note.get(l.id) as { min: number; moyenne: number }
  return pretes.sort((a, b) => de(a).min - de(b).min || de(a).moyenne - de(b).moyenne || (rang.get(a.id) ?? 0) - (rang.get(b.id) ?? 0))
}

/** Le courrier d'aujourd'hui : les `combien` premières lettres qui attendent. Moins s'il en reste moins, aucune s'il n'en reste pas. */
export const mailOfTheDay = <T extends EnvoiDuJour>(lettres: readonly T[], t: Tournee, combien = 3): T[] => waitingMail(lettres, t).slice(0, Math.max(0, combien))

// ─── Une lettre est-elle bien faite ? ───────────────────────────────
export interface ProblemeLettre {
  ou: string
  quoi: string
}

/** Le texte en mots comparables : minuscules, apostrophes droites, ponctuation retirée. */
const words = (texte: string) => texte.toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}']+(?:-[\p{L}']+)*/gu) ?? []

/** Le texte porte-t-il ce mot (ou ces mots qui se suivent, « il y a »), tel qu'il s'écrit dans la dictée ? */
export function carries(texte: string, mot: string): boolean {
  const [dans, cherche] = [words(texte), words(mot)]
  if (!cherche.length) return false
  // Une élision colle le mot à celui d'avant (« l'âne ») : on compare aussi ce qui suit l'apostrophe.
  const pareil = (a: string, b: string) => a === b || a.slice(a.indexOf("'") + 1) === b
  return dans.some((_, i) => cherche.every((c, j) => dans[i + j] !== undefined && (j === 0 ? pareil(dans[i], c) : dans[i + j] === c)))
}

/**
 * Contrôle des lettres avec les dictées du jeu : identifiants uniques, une à
 * trois dictées qui existent, des mots qui sont bien dans ces dictées, au moins
 * un mot par dictée, et chaque mot annoncé réellement écrit dans le texte.
 */
export function verifyMail(lettres: readonly EnvoiDuJour[], dictees: readonly DicteeDuJeu[]): ProblemeLettre[] {
  const out: ProblemeLettre[] = []
  const parId = new Map(dictees.map((d) => [d.id, d]))
  const vus = new Set<string>()
  for (const l of lettres) {
    const texte = 'texte' in l ? l.texte : null
    const colis = texte === null
    const ou = `${colis ? 'colis' : 'lettre'} ${l.id}`
    if (vus.has(l.id)) out.push({ ou, quoi: 'identifiant déjà pris par une autre lettre' })
    vus.add(l.id)
    if (texte !== null && !texte.trim()) out.push({ ou, quoi: 'texte vide' })
    if (l.dictees.length < 1 || l.dictees.length > 3) out.push({ ou, quoi: `une lettre porte les mots d\u2019une à trois dictées (ici ${l.dictees.length})` })
    if (new Set(l.dictees).size !== l.dictees.length) out.push({ ou, quoi: 'la même dictée est citée deux fois' })
    for (const d of l.dictees) {
      if (!parId.has(d)) out.push({ ou, quoi: `dictée inconnue : ${d}` })
      else if (!l.mots.some((m) => m.dictee === d)) out.push({ ou, quoi: `aucun mot de la dictée ${d}` })
    }
    for (const m of l.mots) {
      const mot = parId.get(m.dictee)?.words.find((w) => w.id === m.mot)
      if (!l.dictees.includes(m.dictee)) out.push({ ou, quoi: `le mot ${m.mot} vient de ${m.dictee}, qui n\u2019est pas une dictée de la lettre` })
      else if (!mot) out.push({ ou, quoi: `mot inconnu dans la dictée ${m.dictee} : ${m.mot}` })
      else if (colis && !single(mot.text)) out.push({ ou, quoi: `« ${mot.text} » ne tient pas en un seul mot : il ne peut pas être dicté pour une étiquette` })
      else if (texte !== null && !carries(texte, mot.text)) out.push({ ou, quoi: `« ${mot.text} » n\u2019est pas écrit dans le texte` })
    }
  }
  return out
}

// ─── Ce que l'enfant peut y lire seul ───────────────────────────────
export type Lecture = 'seul' | 'avec-aide' | 'petit-mot' | 'sans-decoupage'

export interface MotLu {
  mot: string
  /**
   * seul : toutes ses écritures sont acquises ; avec-aide : il manque des écritures (Plume le lit avec l'enfant) ;
   * petit-mot : un mot appris en entier (les, est, un…) ; sans-decoupage : mot absent du lexique, à découper à la main.
   */
  lecture: Lecture
  /** Les écritures qui manquent, pour un mot à lire avec aide. */
  manquent: string[]
}

/**
 * Chaque mot du texte, avec ce que le socle en dit. `lexique` : mot → découpage
 * (les mots des dictées, ceux des fiches, ceux qu'on ajoute en écrivant la
 * lettre). `petitsMots` : les mots appris en entier, qu'on ne découpe pas.
 */
export function readingOf(texte: string, lexique: Record<string, Decoupage>, socle: Socle, petitsMots: readonly string[] = []): MotLu[] {
  const parMot = new Map(Object.entries(lexique).map(([mot, d]) => [plain(mot), d]))
  // Les mots appris à plusieurs (« il y a », « tout à coup ») se lisent d'un bloc : les plus longs d'abord.
  const groupes = Object.keys(lexique)
    .map(words)
    .filter((g) => g.length > 1)
    .sort((a, b) => b.length - a.length)
  const entiers = new Set(petitsMots.map(plain))
  const vus = new Set<string>()
  const out: MotLu[] = []
  const lire = (brut: string) => {
    const cle = plain(brut) || brut
    if (vus.has(brut)) return
    vus.add(brut)
    const d = parMot.get(cle)
    if (entiers.has(cle) || (brut.endsWith("'") && entiers.has(plain(brut.slice(0, -1) + 'e')))) out.push({ mot: brut, lecture: 'petit-mot', manquent: [] })
    else if (!d) out.push({ mot: brut, lecture: 'sans-decoupage', manquent: [] })
    else {
      const r = readability(d, socle)
      out.push({ mot: brut, lecture: r.seul ? 'seul' : 'avec-aide', manquent: r.manquent })
    }
  }
  const mots = words(texte)
  for (let i = 0; i < mots.length; ) {
    const groupe = groupes.find((g) => g.every((m, j) => mots[i + j] === m))
    if (groupe) {
      lire(groupe.join(' '))
      i += groupe.length
      continue
    }
    // Une élision se lit en deux temps : « l'âne » donne « l' » puis « âne ».
    const w = mots[i++]
    for (const brut of w.includes("'") ? [w.slice(0, w.indexOf("'") + 1), w.slice(w.indexOf("'") + 1)] : [w]) if (brut) lire(brut)
  }
  return out
}
