// Ce que toute page recopiait en tête de son programme : trouver un élément, lire l'adresse, montrer une erreur, écrire la bulle,
// tenir le journal du robot, viser du doigt, passer en plein écran. Rien d'un lieu ni de l'histoire ici.
// Le reste de ce qui est commun : temps-page.ts (attendre), parole.ts (dire), polices.ts, chapitre.ts (les pages qui enchaînent des lieux).
import { Vector2, type Camera, type Raycaster } from 'three'
import { insecable } from './etiquette'
import { longueurDesTextes } from './reglages-parent'

export const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
/** Ce que dit l'adresse après le `#` (vide hors d'un navigateur : les tests lisent aussi ces modules). */
export const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.hash.slice(1))
/** Les textes des fiches ont trois longueurs : celle de l'enfant (src/reglages-parent.ts), ou `#version=P1|P3|P5` pour un essai. */
export const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? longueurDesTextes()

/** Donne à `dire` toute erreur de la page, même celle d'une promesse. */
export function surErreur(dire: (message: string) => void): void {
  addEventListener('error', (e) => dire(e.message))
  addEventListener('unhandledrejection', (e) => dire(String((e.reason as Error)?.message ?? e.reason)))
}
/** Une erreur s'écrit à l'écran, dans `#vois`. */
export function signaler(message: string): void {
  const q = $('#vois')
  if (!q) return
  q.hidden = false
  q.textContent = 'Erreur : ' + message
}

/** Le journal de la page : tout pour le robot, les `montrees` dernières lignes dans `#journal`. */
export function tenirJournal(montrees: number): { journal: string[]; noter(s: string): void } {
  const journal: string[] = []
  return { journal, noter: (s) => { journal.push(s); $('#journal').textContent = journal.slice(-montrees).join('\n') } }
}

/** La bulle : le nom de celui qui parle et ce qu'il dit ; sans nom, elle se ferme. */
export function ecrireBulle(nom: string | null, texte = ''): void {
  $('#bulle').hidden = nom === null
  if (nom === null) return
  $('#qui').textContent = nom + ' : '
  $('#dit').textContent = insecable(texte)      // jamais un « ? » seul à la ligne
}

/** Le rayon qui part de l'œil et passe sous le doigt (x, y : points de la fenêtre). */
export function viserDuDoigt(rayon: Raycaster, canvas: HTMLElement, camera: Camera, x: number, y: number): void {
  const r = canvas.getBoundingClientRect()
  rayon.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera)
}

/** Plein écran, couché ; là où le navigateur ne sait pas ou ne veut pas, on joue sans. Une page enchaînée (`partie`) ne le
 *  demande jamais : c'est à jouer.html, sinon le cadre passe seul devant et cache ses boutons (maison, plein écran, son). */
export function pleinEcran(): void {
  if (params.has('partie')) return
  if (!document.documentElement.requestFullscreen || document.fullscreenElement) return
  document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    .then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
    .catch(() => {})
}
/** Le bouton `#plein` : entrer, sortir ; caché là où il ne servirait à rien. */
export function brancherPleinEcran(): void {
  $('#plein').hidden = !document.documentElement.requestFullscreen
  $('#plein').onclick = () => (document.fullscreenElement ? void document.exitFullscreen() : pleinEcran())
}
