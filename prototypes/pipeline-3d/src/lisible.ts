// Ce qu'il faut lire est-il assez grand à l'écran ? (critique du 22/12, lot CR1 : au téléphone, les noms du casier
// faisaient 10 points.) Règle : sur un téléphone couché (915 × 412), un mot que l'enfant doit lire fait au moins SEUIL
// points de haut, du haut d'un « l » au bas d'un « p » ; sinon il se lit de près (src/choix-de-pres.ts, src/lire.ts).
// `plaque` (etiquette.ts) range sur chaque écrit la hauteur de ses mots en mètres ; on la projette ici.
// Relevé pendant n'importe quel robot : outils/espion-lecture.cjs.
import { Vector3, type Camera, type Mesh, type Object3D, type Scene } from 'three'

export const SEUIL = 28

export interface EcritVu { texte: string; px: number; x: number; y: number; de: string }

const visible = (o: Object3D | null): boolean => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true }
const porteur = (o: Object3D | null): string => { for (let p = o; p; p = p.parent) if (p.name && !/^(Scene|Armature|Mesh|Object)/.test(p.name)) return p.name; return '?' }

const a = new Vector3(), b = new Vector3(), n = new Vector3(), oeil = new Vector3()
/** La hauteur des mots d'une plaque, en points d'écran (0 : hors de l'image, ou vue de dos). */
export function hauteurEcran(m: Mesh, camera: Camera): number {
  const e = m.userData.ecrit as { haut: number } | undefined
  if (!e) return 0
  m.updateWorldMatrix(true, false)
  a.set(0, 0, 0).applyMatrix4(m.matrixWorld)
  n.set(0, 0, 1).transformDirection(m.matrixWorld)
  oeil.setFromMatrixPosition(camera.matrixWorld)
  if (oeil.sub(a).dot(n) <= 0) return 0
  a.project(camera)
  if (Math.abs(a.x) > 1 || Math.abs(a.y) > 1 || a.z > 1) return 0
  a.set(0, e.haut / 2, 0).applyMatrix4(m.matrixWorld).project(camera)
  b.set(0, -e.haut / 2, 0).applyMatrix4(m.matrixWorld).project(camera)
  return Math.hypot(((a.x - b.x) * innerWidth) / 2, ((a.y - b.y) * innerHeight) / 2)
}

/** Tous les écrits du décor dans l'image. */
export function ecrits(monde: Scene, camera: Camera): EcritVu[] {
  camera.updateMatrixWorld()
  const out: EcritVu[] = []
  monde.traverse((o) => {
    const e = o.userData.ecrit as { texte: string } | undefined
    if (!e?.texte || !visible(o)) return
    const px = hauteurEcran(o as Mesh, camera)
    if (!px) return
    const c = o.getWorldPosition(new Vector3()).project(camera)
    out.push({ texte: e.texte, px: Math.round(px * 10) / 10, x: Math.round(((c.x + 1) / 2) * innerWidth), y: Math.round(((1 - c.y) / 2) * innerHeight), de: porteur(o) })
  })
  return out
}
