// Jeu annexe 6, le jardin des mots (sur le chemin du moulin, lot JA5). Le Capitaine Écaille a retrouvé des graines qui poussent
// selon le mot qu'on leur écrit : l'enfant choisit une image, écrit le mot, et la plante sort de terre (src/mots-objets.ts,
// genre « plante »). Elle est petite, déjà reconnaissable ; elle grandit quand on l'arrose (une fois par jour) et à chaque
// nuit de l'histoire. Six places ; une plante peut laisser la sienne à une autre. Aucun choix n'est faux.
// La trace : `jardin` = [{ place, mot, jour, eau, dernier }] (relue à chaque visite, et plus tard par la fête finale).
// Les graines ne manquent pas pendant l'essai ; quand l'aventure sera dans le vrai jeu, une dictée gagnée sur les îles en
// offrira (`graines()`, un seul endroit à changer).
// Le jeu ne connaît pas la page : elle lui prête ses gestes (Hote, Lieu).
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import type { Option } from './boutons'
import { choisirPuisEcrire, neufsDabord } from './image-mot'
import * as T from './jardin.textes'
import { estMot, MOTS, type MotObjet } from './mots-objets'
import type { Dire } from './panneau'
import { proposer } from './proposer'

export const JEU = 'jardin', COMBIEN = 6
/** Une plante : sa place, son mot, le jour où elle est semée, combien de fois elle a bu, le dernier jour où elle a bu. */
export type Plante = { place: number; mot: MotObjet; jour: number; eau: number; dernier: number }
const nombre = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0
const estPlante = (t: unknown): t is Plante => { const p = t as Partial<Plante> | null; return !!p && typeof p === 'object' && nombre(p.place) && p.place < COMBIEN && estMot(p.mot) && nombre(p.jour) && nombre(p.eau) && nombre(p.dernier) }
export const estJardin = (t: Trace): t is Plante[] => Array.isArray(t) && t.every(estPlante)
/** Les plantes du jardin (une par place). */
export const lesPlantes = (): Plante[] => annexes.trace(JEU, estJardin) ?? []

/** La taille d'une plante, ce jour-là : 0,55 en sortant de terre, 1 quand elle est grande. Une partie recommencée remonte
 *  le temps : une plante ne rapetisse jamais. */
export const taille = (p: Plante, jour: number): number => Math.min(1, 0.55 + 0.16 * (p.eau + Math.max(0, jour - p.jour)))
export const aSoif = (p: Plante, jour: number): boolean => p.dernier !== jour && taille(p, jour) < 1
/** Combien de graines il reste. */
export const graines = (): number => Infinity

export interface Lieu {
  /** Attend un bouton écrit ou un toucher dans l'image ; `relance` : dite si l'enfant ne sait plus quoi faire. */
  choisir(boutons: Option[], touches: string[], relance: T.Replique): Promise<string>
  /** Plume va à la place, sème, l'étiquette se dresse, la plante sort de terre. */
  semer(p: Plante, taille: number): Promise<void>
  /** Plume l'arrose ; elle grandit de `de` à `a`. */
  arroser(p: Plante, de: number, a: number): Promise<void>
  /** L'image se rapproche d'une plante ; sans place, elle revient au jardin entier. */
  regarder(place: number | null): Promise<void>
  /** Le petit bateau de papier (jeu 23), au ruisseau. */
  bateau(): Promise<void>
}
export interface Hote {
  dire: Dire
  taire(): void
  jour: number
  approcher(): Promise<void>
  /** On entre dans le jardin, tel qu'il est : ses plantes, à leur taille du jour. */
  entrer(plantes: Plante[], jour: number): Promise<Lieu>
}

/** Joue au jardin. `invite` : le Capitaine propose (au bout du quai) ; `seul` : l'enfant y vient de lui-même (le panneau de la
 *  place) ; `bateau` : tout droit au ruisseau. Rend faux s'il a dit « une autre fois ». */
export async function jouerJardin(h: Hote, venue: 'invite' | 'seul' | 'bateau'): Promise<boolean> {
  const dire = (r: T.Replique) => h.dire(r.qui, r.texte)
  const connu = lesPlantes().length > 0
  if (venue === 'invite' && !(await proposer({ jeu: JEU, qui: 'capitaine', repliques: (connu ? T.REPROPOSER : T.PROPOSER).map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher(), oui: connu ? 'On y va !' : undefined }))) {
    await dire(T.PLUS_TARD)
    return false
  }
  annexes.voir(`propose.${JEU}`)
  const l = await h.entrer(lesPlantes(), h.jour)
  if (venue === 'seul' && !connu) await dire(T.PROPOSER[1])
  if (venue === 'bateau') await l.bateau()
  else await dire(connu ? T.REVENIR : T.ARRIVER)
  let place: number | null = null                      // la place choisie (« une autre graine ici »)
  let semer = !connu && venue !== 'bateau'                                   // la première fois, on sème tout de suite
  for (;;) {
    const plantes = lesPlantes(), libre = Array.from({ length: COMBIEN }, (_, i) => i).find((i) => !plantes.some((p) => p.place === i))
    if (semer && (place ?? libre) !== undefined) {
      semer = false
      await semerUneGraine(h, l, (place ?? libre)!)
      place = null
      continue
    }
    semer = false
    const r = await l.choisir([
      ...(libre !== undefined && graines() > 0 ? [{ id: 'planter', texte: T.ECRIT.planter }] : []),
      { id: 'bateau', texte: T.ECRIT.bateau }, { id: 'revenir', texte: T.ECRIT.revenir },
    ], [...Array.from({ length: COMBIEN }, (_, i) => `place:${i}`), 'ruisseau', 'perso:capitaine'], libre === undefined ? T.RELANCE_PLEIN : T.RELANCE)
    h.taire()
    if (r === 'revenir') { await dire(T.AU_REVOIR); return true }
    if (r === 'planter') { semer = true; continue }
    if (r === 'bateau' || r === 'ruisseau') { await l.bateau(); continue }
    if (r === 'perso:capitaine') { await dire(libre === undefined ? T.RELANCE_PLEIN : T.RELANCE); continue }
    // Une place touchée : la terre nue, on y sème ; une plante, on l'arrose ou on la change.
    const i = Number(r.slice(6)), p = plantes.find((x) => x.place === i)
    if (!p) { place = i; semer = true; continue }
    await l.regarder(i)
    if (aSoif(p, h.jour)) { await arroser(h, l, p); await l.regarder(null); continue }
    void dire(taille(p, h.jour) >= 1 ? T.GRANDE : T.A_BU)
    const q = await l.choisir([{ id: 'changer', texte: T.ECRIT.changer }, { id: 'laisser', texte: T.ECRIT.laisser }], [], taille(p, h.jour) >= 1 ? T.GRANDE : T.A_BU)
    h.taire()
    if (q === 'changer') { place = i; semer = true }
    await l.regarder(null)
  }
}
async function semerUneGraine(h: Hote, l: Lieu, place: number): Promise<void> {
  const dire = (r: T.Replique) => h.dire(r.qui, r.texte), avant = lesPlantes()
  const redire = () => void h.dire(T.CHOISIR.qui, T.CHOISIR.texte)
  redire()
  const x = await choisirPuisEcrire({ titre: T.ECRIT.choisir, ecrire: T.ECRIT.ecrire, qui: 'capitaine', mots: neufsDabord(MOTS, avant.map((p) => p.mot)), dire: h.dire, reentendre: redire })
  h.taire()
  if (!x) return
  const p: Plante = { place, mot: x.mot, jour: h.jour, eau: 0, dernier: 0 }
  const plantes = [...avant.filter((q) => q.place !== place), p]
  annexes.noter(JEU, plantes)
  await l.semer(p, taille(p, h.jour))
  await dire(T.POUSSE[p.mot])
  await l.regarder(null)
  await gagnerTimbre(JEU, h.dire)
  if (!avant.length) await dire(T.ARROSER)
  else if (plantes.length === COMBIEN && avant.length < COMBIEN) await dire(T.PLEIN)
}
async function arroser(h: Hote, l: Lieu, p: Plante): Promise<void> {
  const de = taille(p, h.jour), q: Plante = { ...p, eau: p.eau + 1, dernier: h.jour }, a = taille(q, h.jour)
  annexes.noter(JEU, lesPlantes().map((x) => (x.place === p.place ? q : x)))
  await l.arroser(q, de, a)
  await h.dire(T.A_BU.qui, a >= 1 ? T.GRANDE.texte : T.A_BU.texte)
}
