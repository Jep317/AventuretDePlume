// L'objet gardé au vide-grenier d'Augustin (jeu annexe 16) : Plume le pose à la fenêtre de sa chambre, à l'auberge ; on le voit
// de la place, d'un jour à l'autre.
import { Box3, Vector3, type Mesh, type Object3D } from 'three'
import { annexes } from './annexes'
import { estMot, objetDuMot } from './mots-objets'

export const TRACE_GARDE = 'objet-garde'
/** Le balcon de la fenêtre du milieu, à l'étage, dans le repère de la façade (place_auberge). */
const REBORD = new Vector3(0, 2.08, 0.26)

/** Pose l'objet gardé à la fenêtre de l'auberge ; ôte celui d'avant. */
export function poserObjetGarde(auberge: Object3D, avant: Mesh | null = null): Mesh | null {
  avant?.removeFromParent()
  const mot = annexes.trace(TRACE_GARDE, (t): t is string => typeof t === 'string' && estMot(t))
  if (!mot || !estMot(mot)) return null
  const m = objetDuMot(mot), b = new Box3().setFromObject(m), t = b.getSize(new Vector3()), c = b.getCenter(new Vector3())
  const e = 0.46 / Math.max(t.x, t.y, t.z)
  m.scale.multiplyScalar(e)
  m.position.set(-c.x * e, -b.min.y * e, -c.z * e).add(REBORD)
  auberge.add(m)
  return m
}
