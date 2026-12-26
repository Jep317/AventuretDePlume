// Toucher un MOT d'une page écrite sur un objet (chapitre du mystère, lot JE2) : le carnet de Rosalie, la page des gardiens.
// Tous les mots se touchent de la même façon ; celui qu'on a touché se souligne un instant, bon ou pas : l'enfant voit ce que
// le jeu a compris, rien ne lui montre quoi toucher. La page dit ce que vaut le mot.
import { DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, type Raycaster } from 'three'

/** Un mot sur sa plaque (m, le milieu de la plaque à [0, 0]) : `plaque` les note dans `userData.mots` (src/etiquette.ts). */
export interface MotEcrit { mot: string; x: number; y: number; l: number; h: number }

/** Un mot sans sa ponctuation ni ses majuscules : « Bérénice. » et « bérénice » sont le même. */
export const nu = (mot: string): string => mot.toLowerCase().replace(/[^\p{L}'’-]/gu, '')

/** Le mot le plus proche du point, s'il est assez près (`marge` : en part de la hauteur d'un mot). */
export function motPresDe(mots: MotEcrit[], x: number, y: number, marge = 0.6): MotEcrit | null {
  let pres: MotEcrit | null = null, d = Infinity
  for (const m of mots) {
    if (!nu(m.mot)) continue                                     // « ! » tout seul
    const dx = Math.max(0, Math.abs(x - m.x) - m.l / 2), dy = Math.max(0, Math.abs(y - m.y) - m.h / 2), e = Math.hypot(dx, dy)
    if (e <= m.h * marge && e < d) { d = e; pres = m }
  }
  return pres
}

/** Le mot sous le doigt, sur une page écrite. */
export function motSous(rayon: Raycaster, page: Mesh): MotEcrit | null {
  page.updateWorldMatrix(true, false)
  const t = rayon.intersectObject(page, false)[0]
  if (!t) return null
  const p = page.worldToLocal(t.point.clone())
  return motPresDe((page.userData.mots as MotEcrit[] | undefined) ?? [], p.x, p.y)
}

/** Souligne un mot touché ; rend de quoi l'effacer. */
export function souligner(page: Mesh, m: MotEcrit): () => void {
  const trait = new Mesh(new PlaneGeometry(m.l, m.h * 0.09), new MeshBasicMaterial({ color: '#8A5A2B', side: DoubleSide, transparent: true, opacity: 0.8 }))
  trait.position.set(m.x, m.y - m.h * 0.6, 0.0004)
  page.add(trait)
  return () => { trait.removeFromParent(); trait.geometry.dispose(); trait.material.dispose() }
}
