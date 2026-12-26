/**
 * Sur un téléphone, le jeu se joue en paysage (demande de Jérémie, 22/12).
 * Le navigateur ne laisse verrouiller le sens de l'écran qu'en plein écran et après un toucher : le bouton « Jouer » de
 * l'accueil fait les deux. Là où il ne sait pas (iPhone), ou si l'on quitte le plein écran, un écran demande de tourner.
 */
import { JEU_3D } from '../enLigne'

const TELEPHONE = '(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 600px)'
export const DEBOUT = '(pointer: coarse) and (max-width: 600px) and (orientation: portrait)'

type Verrou = { lock?: (o: string) => Promise<void> }
const verrou = (): Verrou | undefined => screen.orientation as unknown as Verrou | undefined

export const surTelephone = () => JEU_3D && matchMedia(TELEPHONE).matches

/** Plein écran, et couché sur un téléphone. À appeler dans un toucher. */
export async function pleinEcran(): Promise<void> {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })
    if (surTelephone()) await verrou()?.lock?.('landscape')
  } catch {
    /* refusé par le navigateur : l'écran « tourne ton téléphone » prend le relais */
  }
}

/** Le navigateur sait-il coucher l'écran lui-même ? */
export const saitTourner = () => document.fullscreenEnabled && !!verrou()?.lock
