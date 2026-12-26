// L'attente entre deux tableaux ou deux lieux (lot CR2) : au lieu d'un écran noir, une image du lieu où Plume va, son
// nom écrit, et trois petites plumes qui sautillent tant que ça charge. Les images (src/attente/*.webp, 1100 × 510, 16 à 52 ko)
// sont prises dans le jeu ; une page n'importe que les siennes. Sans image (le matin après la tempête : elle dirait
// d'avance ce que la nuit a cassé), un ciel de petit jour.
import './attente.css'
import { HEROS, ROLE } from './heros'

/** L'image avec Plume, ou la même recadrée sans elle quand une mascotte joue (outils/attente-mascottes.py). */
export const selonLeHeros = (avecPlume: string, sansPlume: string): string => (HEROS === ROLE ? avecPlume : sansPlume)

/** Habille l'écran `carte` pour attendre le lieu dont voici l'image ; `null` : le ciel du petit jour. */
export function attendreLieu(carte: HTMLElement, image: string | null): void {
  carte.classList.add('attente')
  carte.style.backgroundImage = image ? `url("${image}")` : ''
  if (!carte.querySelector('.patience')) {
    const p = document.createElement('div')
    p.className = 'patience'
    p.setAttribute('role', 'img')
    p.setAttribute('aria-label', 'Un instant…')
    p.innerHTML = '<i></i><i></i><i></i>'
    carte.append(p)
  }
  patienter(carte, true)
}
/** Le signe d'attente : là tant que ça charge, parti quand un bouton attend l'enfant. */
export function patienter(carte: HTMLElement, oui: boolean): void {
  const p = carte.querySelector<HTMLElement>('.patience')
  if (p) p.hidden = !oui
}
export function plusAttendre(carte: HTMLElement): void {
  carte.classList.remove('attente')
  carte.style.backgroundImage = ''
  patienter(carte, false)
}
