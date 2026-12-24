// La carte postale de la fête (lot JF4, 24/12) : la photo prise au sommet, dans le cadre choisi, gardée pour la poste (elle est au
// mur) et pour plus tard. Une clé à part, une par mascotte, rangée comme les souvenirs de la partie (un essai vit le temps de la page).
import { HEROS, ROLE } from './heros'
import { rangement } from './souvenirs'

export const CLE_CARTE = 'plume.aventure.carte-postale.essai' + (HEROS === ROLE ? '' : '.' + HEROS)
export const CADRES = ['bois', 'fleurs', 'etoiles'] as const
export type Cadre = (typeof CADRES)[number]
export interface CartePostale { cadre: Cadre; /** Une petite image JPEG (adresse `data:`). */ image: string }
/** Les proportions de l'image d'un cadre (fete_cadre_* : 0,25 x 0,175 m). */
export const PHOTO = { l: 640, h: 448 }

export function lireCarte(texte: string | null): CartePostale | null {
  try {
    const c = JSON.parse(texte ?? 'null') as Partial<CartePostale> | null
    const cadre = CADRES.find((x) => x === c?.cadre)
    return cadre && typeof c!.image === 'string' && c!.image.startsWith('data:image/jpeg;base64,') ? { cadre, image: c!.image } : null
  } catch { return null }
}
export function garderCarte(c: CartePostale): void {
  const { stock, secours } = rangement(), t = JSON.stringify(c)
  secours.setItem(CLE_CARTE, t)
  try { stock?.setItem(CLE_CARTE, t) } catch { /* plus de place : la carte vit le temps de la page ouverte */ }
}
export function carteGardee(): CartePostale | null {
  const { stock, secours } = rangement()
  try { return lireCarte(secours.getItem(CLE_CARTE) ?? stock?.getItem(CLE_CARTE) ?? null) } catch { return null }
}
/** Ce que montre l'image dessinée maintenant (à appeler juste après le rendu), rognée aux proportions du cadre. */
export function photographier(canvas: HTMLCanvasElement): string {
  const c = document.createElement('canvas'), k = Math.min(canvas.width / PHOTO.l, canvas.height / PHOTO.h), l = PHOTO.l * k, h = PHOTO.h * k
  c.width = PHOTO.l
  c.height = PHOTO.h
  c.getContext('2d')!.drawImage(canvas, (canvas.width - l) / 2, (canvas.height - h) / 2, l, h, 0, 0, PHOTO.l, PHOTO.h)
  return c.toDataURL('image/jpeg', 0.84)
}
