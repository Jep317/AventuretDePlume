// Le chat roux de la place (atelier/objets/place_chat*.py) : comment ses morceaux bougent. Commun à la place (place-vie.ts,
// village.ts) et à ses siestes dans toute l'île (siestes.ts).
import type { Object3D } from 'three'
import { lisse } from './courbes'

/** Combien de temps dure sa toilette (s) : se redresser, se lécher, se recoucher. */
export const TOILETTE = 7
/** Les morceaux accrochés les uns aux autres : le nom du morceau, et sur lequel il tient (« » : le corps). */
export const MORCEAUX = { tete: '', pattes: '', queue: '', paupieres: 'tete' } as const
/** De combien le corps se relève quand il s'assoit, et de combien les pattes sortent alors du poitrail pour toucher l'assise. */
const ASSIS = 0.55, SORTIE = 0.069, RECUL = 0.022
/** De combien tournent les paupières, de fermées à grandes ouvertes. */
const OUVERTES = 2.65

/** 1 pendant `de`..`a`, avec une montée et une descente douces. */
const plateau = (x: number, de: number, a: number, doux: number) => lisse((x - de) / doux) * lisse((a - x) / doux)

/** Pose un morceau du chat à l'instant `t`. `touche` : depuis combien de temps on l'a touché (s ; très grand : il dort).
 *  `somnole` : en dormant, il ouvre un peu les yeux de temps en temps, pour voir qui est là. Le vrai si `morceau` est à lui. */
export function bougerChat(morceau: string, racine: Object3D, t: number, touche = 99, somnole = false): boolean {
  const assis = plateau(touche, 0, TOILETTE, 1.1), dort = 1 - assis
  const leche = plateau(touche, 2, TOILETTE - 1.6, 0.35), respire = Math.sin(t * 1.6)
  if (morceau === '') {
    racine.rotation.z = ASSIS * assis
    racine.scale.y = racine.scale.x * (1 + 0.025 * respire * dort)
  } else if (morceau === 'pattes') {
    // Assis, les pattes avant descendent tout droit jusqu'à l'assise : elles sortent du poitrail, elles ne s'étirent pas.
    const base = (racine.userData.base ??= racine.position.clone())
    racine.rotation.set(0, 0, (-Math.PI / 2 - ASSIS + 0.08) * assis)
    const c = Math.cos(ASSIS), s = Math.sin(ASSIS)
    racine.position.set(base.x - (RECUL * c + SORTIE * s) * assis, base.y + (RECUL * s - SORTIE * c) * assis, base.z)
  } else if (morceau === 'tete') {
    // La tête reste droite quand il s'assoit ; elle dort penchée, ou lèche le poitrail à petits coups.
    const coup = Math.max(0, Math.sin((touche - 2) * 9))
    racine.rotation.set(0.25 * leche * Math.sin((touche - 2) * 1.3), 0, -ASSIS * assis - (0.18 - 0.03 * respire) * dort - leche * (0.55 + 0.25 * coup))
  } else if (morceau === 'queue') {
    // Elle bat vers l'extérieur (jamais dans le flanc) et reste posée sur l'assise quand il s'assoit.
    racine.rotation.set(0, -0.17 - 0.12 * Math.sin(t * 1.3) - 0.05 * Math.sin(t * 3.1), -ASSIS * assis, 'ZYX')
  } else if (morceau === 'paupieres') {
    const clin = 1 - plateau(t % 3.7, 0, 0.22, 0.09)
    const eveil = Math.max(plateau(touche, 0.15, TOILETTE - 0.2, 0.5) * (1 - 0.75 * leche) * clin, somnole ? 0.85 * plateau(t % 11, 6, 8.4, 0.5) : 0)
    racine.rotation.z = OUVERTES * eveil
  } else return false
  return true
}
