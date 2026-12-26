import { AVENTURE } from '../histoire'
import { play } from '../noyau/actions'
import { dayName, pendingArrivals } from '../noyau/etat'
import { upToTranche } from '../noyau/tranche'
import type { Contexte, Etat, Histoire } from '../noyau/types'
import { parcelOf } from '../socle/courrier'
import { dictableWords, type DicteeDuJeu, type Surete } from '../socle/dictables'
import { DICTEES_DU_PARENT } from '../socle/dictees-du-parent'
import { DISTRIBUE, FAIT as FAIT_ID, mailId, mailKey, mailStatus, waitingIds, withMail, type Bureau, type Courrier } from './fiches'
import { BILAN, COLIS, COLIS_RESTE, MOT_SECRET, DU_JOUR_APRES, DU_JOUR_AVANT, FAIT, LIRE, MERCI, MOT_RESTE, PLUS_RIEN, PORTER, REFUS, RENTRER, RIEN_ICI, SUIVRE, HEURE, LETTRES_DABORD, LE_SOIR, MOT_RESTE_JOUR, NOUVEAU_JOUR, JOUR_PASSE, TROP_TOT, TROP_TOT_ICI } from './jeu.textes'
import { LETTRES_DU_JOUR } from './lettres'

/**
 * Le courrier du jour tel que l'enfant le joue : des journées à part dans le village, sans les moments de l'histoire.
 * L'histoire n'est donc jamais bloquée ni avancée par le courrier, et sa partie n'est pas touchée.
 *
 * Lot 1 : les lettres à porter dont le destinataire se trouve dans les lieux de la tournée ; puis celles de Perle (au ponton)
 * et de Margot (au quai) ; puis les colis : un par dictée, ouvert à deux étoiles, dont l'enfant écrit l'étiquette à la poste.
 */
const BUREAU_LIEU = 'village.poste'
const POUR: Record<string, string> = {
  'd1-2': 'barnabe', 'd2-2': 'capitaine', 'd3-2': 'milo', 'd4-2': 'hector', 'd5-2': 'mila', 'd6-2': 'barnabe', 'd7-2': 'capitaine', 'd7p-2': 'milo', 'd10-2': 'capitaine',
  'd8-2': 'perle', 'd9-2': 'margot',
}
/**
 * Lot 2a : les petits mots qui ne disent ni jour ni heure. Ils sont pour Plume : où aller, et ce qui s'y touche.
 * Tout le reste de ce qui se touche dans le village est un leurre : la bonne réponse ne se devine pas à ce qui s'allume.
 */
type Quand = 'matin' | 'soir' | 'apres-le-repas' | 'quinze-heures'
const HEURES: Record<Quand, string[]> = { matin: ['matin'], soir: ['soir'], 'apres-le-repas': ['apres-midi', 'soir'], 'quinze-heures': ['apres-midi'] }
const PONTON = 'port.ponton', LOUTRES = ['ondine', 'perle']
const OU: Record<string, { ou: string; sur: string; sauf?: string[]; quand?: Quand; jour?: string }> = {
  'd2-1': { ou: 'village.rue-de-mirabou', sur: 'moineaux' },
  'd3-1': { ou: 'village.place', sur: 'fontaine' },
  'd7-3': { ou: 'village.poste', sur: 'sac-de-lettres' },
  // La dent est PRÈS de la fontaine : toucher la fontaine n'est pas une erreur, l'eau gicle et c'est tout.
  'd8-3': { ou: 'village.place', sur: 'dent', sauf: ['fontaine'] },
  // Lot 2b : ceux qui disent le matin ou le soir. L'enfant fait venir le soir d'un bouton écrit (tournee.ts, passerLHeure).
  'd3-3': { ou: 'port.quai', sur: 'voilier', quand: 'matin' },
  'd5-1': { ou: 'village.boulangerie', sur: 'rosalie', quand: 'matin' },
  'd7p-1': { ou: 'village.rue-de-mirabou', sur: 'cadeau', quand: 'matin' },
  'd8-1': { ou: 'port.bout-du-quai', sur: 'lunettes', quand: 'matin' },
  'd2-3': { ou: 'village.rue-de-mirabou', sur: 'lucien', quand: 'soir' },
  'd4-3': { ou: 'port.bout-du-quai', sur: 'capitaine', quand: 'soir' },
  'd5-3': { ou: 'village.place', sur: 'milo', quand: 'soir' },
  'd6-3': { ou: 'village.place', sur: 'rosalie', quand: 'soir' },
  // Lot 2c : les derniers du matin et du soir. « Après le repas » : l'après-midi ou le soir (l'enfant n'a que « Attendre le soir »).
  'd9-1': { ou: 'village.rue-de-mirabou', sur: 'branche', quand: 'soir' },
  'd9-3': { ou: BUREAU_LIEU, sur: 'gros-colis', quand: 'apres-le-repas' },
  // Le téléphone est SUR les caisses : les toucher, c'est le toucher (tournee.ts, CIBLES_COURRIER).
  'd10-1': { ou: 'port.quai', sur: 'telephone', sauf: ['caisses'], quand: 'matin' },
  'd10-3': { ou: 'village.place', sur: 'rosalie', sauf: ['milo'], quand: 'soir' },
  'm-456-1': { ou: BUREAU_LIEU, sur: 'barnabe', quand: 'apres-le-repas' },
  'm-8910-1': { ou: 'village.rue-de-mirabou', sur: 'hector', quand: 'soir' },
  'm-3610-1': { ou: 'village.place', sur: 'rosalie', sauf: ['milo'], quand: 'soir' },
  // Ceux d'un jour : ils arrivent la veille, le lundi ; le jour se lit à l'écran (tournee.ts, la feuille du calendrier).
  'd1-1': { ou: 'village.place', sur: 'fontaine', sauf: ['rosalie', 'milo'], quand: 'soir', jour: 'mardi' },
  'm-123-1': { ou: BUREAU_LIEU, sur: 'barnabe', sauf: ['sac-de-lettres'], quand: 'matin', jour: 'mardi' },
  // Lot des animaux : des visiteurs au port, là seulement ces jours-là (tournee.ts, VISITEURS). Toucher le chien vaut le cheval.
  'd1-3': { ou: 'port.quai', sur: 'ane', jour: 'mardi' },
  'd6-1': { ou: 'port.quai', sur: 'cheval' },
  // Lot du ponton : le bateau et l'horloge. Ondine et Perle sont à côté du bateau : les toucher n'est pas une erreur.
  'd4-1': { ou: PONTON, sur: 'bateau-des-loutres', sauf: LOUTRES, quand: 'matin' },
  // L'enfant met l'horloge du ponton à quinze heures : c'est ce qui fait venir l'après-midi (tournee.ts, mettreLHorloge).
  'd7-1': { ou: PONTON, sur: 'horloge-du-ponton', quand: 'quinze-heures' },
  'd7p-3': { ou: PONTON, sur: 'bateau-des-loutres', sauf: LOUTRES },
  'm-7-1': { ou: PONTON, sur: 'bateau-des-loutres', sauf: LOUTRES, quand: 'matin' },
}
/** Dans les journées de courrier : le soir, Milo rejoint Rosalie sur la place (elle y est déjà dans les fiches) et les loutres
 *  sont rentrées chez elles ; Margot guette les nouvelles au quai toute la journée. */
const AILLEURS: Record<string, Record<string, string | null>> = { milo: { soir: 'village.place' }, ondine: { soir: null }, perle: { soir: null }, margot: { 'apres-midi': 'port.quai' } }
/** Ce que les petits mots ajoutent au village. */
const EN_PLUS = [
  { id: 'moineaux', lieu: 'village.rue-de-mirabou', etats: [{ id: 'en-choeur' }] },
  { id: 'dent', lieu: 'village.place', etats: [{ id: 'par-terre' }] },
  { id: 'sac-de-lettres', lieu: BUREAU_LIEU, etats: [{ id: 'plein' }] },
  { id: 'voilier', lieu: 'port.quai', etats: [{ id: 'au-large' }] },
  { id: 'cadeau', lieu: 'village.rue-de-mirabou', etats: [{ id: 'devant-la-porte' }] },
  { id: 'lunettes', lieu: 'port.bout-du-quai', etats: [{ id: 'par-terre' }] },
  { id: 'branche', lieu: 'village.rue-de-mirabou', etats: [{ id: 'devant-la-porte' }] },
  { id: 'gros-colis', lieu: BUREAU_LIEU, etats: [{ id: 'par-terre' }] },
  { id: 'telephone', lieu: 'port.quai', etats: [{ id: 'sur-les-caisses' }] },
  { id: 'ane', lieu: 'port.quai', etats: [{ id: 'arrive' }] },
  { id: 'cheval', lieu: 'port.quai', etats: [{ id: 'arrive-avec-le-chien' }] },
]
const CHOSES = ['fontaine', 'banc', 'panneau-d-affichage', 'tilleul', 'caisses', 'filet-de-peche', 'sac-de-lettres', 'fenetre', 'bateau-des-loutres', 'horloge-du-ponton']

const DICTEES: readonly DicteeDuJeu[] = DICTEES_DU_PARENT
const LETTRES: Courrier[] = LETTRES_DU_JOUR.flatMap((lettre): Courrier[] => {
  if (POUR[lettre.id]) return [{ sorte: 'a-porter', pour: POUR[lettre.id], lettre }]
  const mot = OU[lettre.id]
  if (!mot) return []
  const leurres = [...CHOSES, ...Object.keys(REFUS)].filter((x) => x !== mot.sur && !mot.sauf?.includes(x))
  return [{ sorte: 'petit-mot', ou: mot.ou, sur: mot.sur, ...(mot.quand ? { quand: HEURES[mot.quand] } : {}), ...(mot.jour ? { jour: mot.jour } : {}), leurres, lettre }]
})
/** (Une dictée du parent sans un seul mot d'un seul tenant n'a pas de colis : il n'aurait rien à dicter.) */
const COLIS_DU_JEU: Courrier[] = DICTEES.map((d) => parcelOf(`colis-${d.id}`, d)).filter((c) => c.mots.length).map((colis) => ({ sorte: 'colis', colis }))
export const COURRIER_DU_JEU: Courrier[] = [...LETTRES, ...COLIS_DU_JEU]
export const BUREAU: Bureau = { lieu: BUREAU_LIEU, ancre: 'barnabe', parJour: 3, tranche: 1, motsDatesDes: 2 }

const village = upToTranche(AVENTURE, 1)
export const HISTOIRE_DU_COURRIER: Histoire = withMail(
  { ...village, depart: { ...village.depart, lieu: BUREAU.lieu }, elements: [...village.elements, ...EN_PLUS],
    personnages: village.personnages.map((p) => (p.id in AILLEURS && p.ou ? { ...p, ou: { ...p.ou, ...AILLEURS[p.id] } } : p)), moments: [], garanties: [] },
  COURRIER_DU_JEU, BUREAU, DICTEES,
  { duJour: { avant: DU_JOUR_AVANT, apres: DU_JOUR_APRES }, colis: COLIS, merci: MERCI, refus: REFUS, fait: FAIT, rienIci: RIEN_ICI, tropTot: { mots: TROP_TOT, sinon: TROP_TOT_ICI } },
)
export const PAROLES_DU_COURRIER = { LIRE, PORTER, SUIVRE, RENTRER, BILAN, MOT_RESTE, MOT_RESTE_JOUR, PLUS_RIEN, HEURE, LETTRES_DABORD, LE_SOIR, NOUVEAU_JOUR, JOUR_PASSE, MOT_SECRET, COLIS_RESTE }

/** Les trois premières dictées donnent toujours leur courrier : la première journée est pleine pour tout le monde. */
const TOUJOURS = ['d1', 'd2', 'd3']

/** Les étoiles et la sûreté des mots, d'après la sauvegarde du jeu (lue, jamais écrite, et relue avec méfiance). */
function progres(sauvegarde: unknown): { etoiles: Record<string, number>; surete: Surete } {
  const etoiles: Record<string, number> = {}, surete: Surete = {}
  const progress = (sauvegarde as { progress?: unknown } | null)?.progress
  for (const [id, p] of Object.entries((progress ?? {}) as Record<string, { bestStars?: unknown; words?: Record<string, { mastery?: unknown }> } | null>)) {
    if (typeof p?.bestStars === 'number') etoiles[id] = p.bestStars
    surete[id] = Object.fromEntries(Object.entries(p?.words ?? {}).flatMap(([w, x]) => (typeof x?.mastery === 'number' ? [[w, x.mastery]] : [])))
  }
  return { etoiles, surete }
}
/** Le courrier qui attend cet enfant ; `recues` : ce qu'il a déjà reçu. Un colis vient après deux lettres : jamais une
 *  journée toute en colis tant qu'il reste des lettres (les mots d'un jour passent devant, d'eux-mêmes). */
export function courrierPour(sauvegarde: unknown, graine: number, recues: readonly string[] = []): string[] {
  const { etoiles, surete } = progres(sauvegarde)
  for (const d of TOUJOURS) etoiles[d] = Math.max(1, etoiles[d] ?? 0)
  const ids = waitingIds(COURRIER_DU_JEU, { etoiles, surete, graine, recues })
  const colis = ids.filter(estColis), dates = ids.filter((id) => JOUR_DU_MOT.has(mailKey(id)))
  const lettres = ids.filter((id) => !estColis(id) && !dates.includes(id))
  return [...dates, ...lettres.flatMap((id, i) => (i % 2 && colis.length ? [id, colis.shift()!] : [id])), ...colis]
}
/** Les mots que Barnabé peut dicter à cet enfant (deux étoiles), les moins sûrs d'abord. `toutes` : comme si toutes les dictées étaient réussies (essai). */
export function dictablesPour(sauvegarde: unknown, graine: number, toutes = false): string[] {
  const { etoiles, surete } = progres(sauvegarde)
  return dictableWords([...DICTEES], toutes ? Object.fromEntries(DICTEES.map((d) => [d.id, 3])) : etoiles, surete, graine)
}
/** Tout ce que cette partie a déjà reçu. */
export const courrierRecu = (e: Etat): string[] => mailStatus(COURRIER_DU_JEU, e.journal).arrives

// ─── Les colis à étiqueter ───────────────────────────────────────────
const COLIS_IDS = new Set(COLIS_DU_JEU.map(mailId))
export const estColis = (id: string): boolean => COLIS_IDS.has(id)
/** Les colis arrivés dont l'étiquette n'est pas encore écrite (ils attendent à la poste, même le lendemain). */
export function colisSansEtiquette(e: Etat): string[] {
  const { arrives, faits } = mailStatus(COURRIER_DU_JEU, [...e.journal, ...(e.enCours ? [e.enCours.entree] : [])])
  return arrives.filter((id) => estColis(id) && !faits.includes(id))
}
/** Les colis étiquetés aujourd'hui, avec le mot que l'enfant y a écrit. */
export const colisDuJour = (e: Etat): { id: string; mot: string }[] =>
  faitsAujourdhui(e).filter(estColis).map((id) => ({ id, mot: e.textes[mailKey(id)] ?? '' }))

/** Les lettres du courrier encore dans la sacoche. */
export const lettresEnMain = (e: Etat): string[] => e.sacoche.filter((o) => o.startsWith('courrier.'))
const PETITS_MOTS = new Set(COURRIER_DU_JEU.flatMap((c) => (c.sorte === 'petit-mot' ? [mailKey(mailId(c))] : [])))
export const estPetitMot = (cle: string): boolean => PETITS_MOTS.has(cle)
/** Le courrier fait aujourd'hui. */
const faitsAujourdhui = (e: Etat): string[] =>
  // (Le moment en cours compte aussi : il n'entre au journal qu'après sa dernière réplique.)
  [...e.journal.filter((x) => x.jour === e.jour), ...(e.enCours ? [e.enCours.entree] : [])].flatMap((x) => x.evenements).flatMap((v) => (v.id === FAIT_ID && v.avec?.courrier ? [v.avec.courrier] : []))
/** Les petits mots déjà faits aujourd'hui (leur résultat se voit jusqu'au soir). */
export const motsFaitsAujourdhui = (e: Etat): string[] => faitsAujourdhui(e).map(mailKey).filter(estPetitMot)
/** Le courrier de ce jour a-t-il été donné ? */
export const donneAujourdhui = (e: Etat): boolean => e.journal.some((x) => x.jour === e.jour && x.evenements.some((v) => v.id === DISTRIBUE))
/** La journée est finie : le courrier a été donné, et tout est remis. */
export const journeeFinie = (e: Etat): boolean => donneAujourdhui(e) && !lettresEnMain(e).length && !colisSansEtiquette(e).length

// ─── Les jours de la semaine ─────────────────────────────────────────
const JOUR_DU_MOT = new Map(COURRIER_DU_JEU.flatMap((c) => (c.sorte === 'petit-mot' && c.jour ? [[mailKey(mailId(c)), c.jour] as const] : [])))
const dormir = (e: Etat, ctx: Contexte): Etat => play(HISTOIRE_DU_COURRIER, e, ctx, { type: 'dormir' })
export const jourDeLaSemaine = (e: Etat): string => dayName(HISTOIRE_DU_COURRIER, e.jour)
/** Il ne reste en main que des petits mots dont le jour est passé : ni aujourd'hui ni demain. */
export function jourPasse(e: Etat): boolean {
  const mots = lettresEnMain(e), demain = dayName(HISTOIRE_DU_COURRIER, e.jour + 1)
  return mots.length > 0 && mots.every((m) => JOUR_DU_MOT.has(m) && ![jourDeLaSemaine(e), demain].includes(JOUR_DU_MOT.get(m)!))
}
/** La nuit passe ; et les jours aussi, s'ils n'apporteraient rien : aucun courrier à recevoir, aucun mot en main à faire bientôt, aucun colis qui attend. */
export function jusquAuCourrier(e: Etat, ctx: Contexte): Etat {
  let x = dormir(e, ctx)
  for (let i = 0; i < 7 && !pendingArrivals(HISTOIRE_DU_COURRIER, x, ctx).length && !colisSansEtiquette(x).length && (!lettresEnMain(x).length || jourPasse(x)); i++) x = dormir(x, ctx)
  return x
}
/** Un mot daté manqué : les jours passent jusqu'à sa veille, comme au jour où il est arrivé (l'enfant le relit et choisit). */
export function semaineProchaine(e: Etat, ctx: Contexte): Etat {
  let x = dormir(e, ctx)
  for (let i = 0; i < 7 && jourPasse(x); i++) x = dormir(x, ctx)
  return x
}
/** Le premier jour d'une partie d'essai qui n'a que des mots d'un jour (`#mots=d1-1`) : celui où l'un arrive. */
export const premierCourrier = (e: Etat, ctx: Contexte): Etat => (pendingArrivals(HISTOIRE_DU_COURRIER, e, ctx).length ? e : jusquAuCourrier(e, ctx))
