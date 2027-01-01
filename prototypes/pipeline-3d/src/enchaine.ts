// L'histoire jouée d'un bout à l'autre (jouer.html) : chaque tableau jouable (arrivee, tri, tournee, pont…) est chargé
// dans un cadre par la page qui les enchaîne. `#partie` dans l'adresse d'un tableau : pas de barre ni de bouton
// d'essai ni de journal, rien que l'image ; à la fin, le tableau prévient la page qui l'enchaîne au lieu d'afficher
// sa fenêtre de fin. `#attendre` : la scène se pose, puis le tableau attend « go » (le toucher de l'enfant dans la
// page qui l'enchaîne : la voix est alors permise dans le cadre).
import { repairGame } from '../../../src/adventure/noyau/etat'
import type { Etat, Histoire } from '../../../src/adventure/noyau/types'
import { sanitizeGame } from '../../../src/adventure/sauvegarde'
import { eteindreIci } from './ambiance'
import { suivreLeCoin } from './coin'
import { params } from './page'
import { estPoint, type Point } from './reprise'

export const ENCHAINE = params.has('partie')
if (ENCHAINE) { document.documentElement.classList.add('enchaine'); suivreLeCoin() }

const vers = (m: Record<string, unknown>) => { if (parent !== window) parent.postMessage({ plume: true, ...m }, '*') }

/** Le tableau est fini : la page qui l'enchaîne passe au suivant. `suite` dit comment il a fini (la page qui enchaîne
 *  choisit le tableau d'après : par exemple le pont dit par où Plume a traversé et la voie de la rivière). `etat` : la partie
 *  elle-même, quand le tableau d'après continue la même journée (l'enquête : poste, village, guet, tunnel) ; il la reçoit de
 *  `depart()`, comme une partie reprise, même au bord d'un moment qui commence. */
export function signalerFin(suite?: Record<string, string>, etat?: Etat): void { eteindreIci(() => vers({ fin: true, suite, etat })) }

/** Il y a quelque chose à voir (seulement après `depart(true)`). */
export function signalerVu(): void { vers({ vu: true }) }

/** Attendre le départ donné par la page qui enchaîne (tout de suite sans `#attendre`). Rend le point où l'enfant s'était
 *  arrêté dans ce tableau, s'il le reprend (à relire avec `relireEtat`) ; null : le tableau commence à son début.
 *  `attendVu` : le décor se prépare encore après le départ ; l'image d'attente reste jusqu'à `signalerVu()`. */
export function depart(attendVu = false): Promise<Point | null> {
  if (!ENCHAINE || !params.has('attendre')) return Promise.resolve(null)
  return new Promise((ok) => {
    addEventListener('message', function go(e) {
      const m = e.data as { go?: boolean; point?: unknown }
      if (m?.go) { removeEventListener('message', go); ok(estPoint(m.point) ? m.point : null) }
    })
    vers({ pret: true, attendVu })
  })
}

/** Un point de reprise (src/reprise.ts) : à appeler quand l'enfant a la main et que le moteur est au repos (au milieu
 *  d'un moment, rien n'est gardé : le point d'avant reste). `plus` : ce que la page sait et que le moteur ne sait pas. */
export function garder(etat: Etat, plus: Record<string, unknown> = {}): void {
  if (!etat.enCours) vers({ point: { etat, plus } satisfies Point })
}
/** Le point au bord d'une partie qui n'est pas encore en ligne (src/parties.ts). Le moteur a pu ouvrir de lui-même le premier moment
 *  de la suite, sans en jouer un pas : il est gardé avec, et se jouera en entier quand la suite s'ouvrira. */
export function garderAuBord(etat: Etat): void { vers({ point: { etat, plus: { reveil: true } } satisfies Point }) }
/** L'état du moteur d'un point de reprise, vérifié et remis d'aplomb avec les fiches d'aujourd'hui (comme une partie
 *  rechargée) ; null s'il ne se lit pas : le tableau commence alors à son début. */
export function relireEtat(h: Histoire, point: Point | null): Etat | null {
  const e = point && sanitizeGame(point.etat)
  return e ? repairGame(h, e).etat : null
}
/** Une liste de mots du reste de la page. */
export const mots = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
