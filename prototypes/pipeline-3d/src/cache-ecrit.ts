// Ce que la main cache d'un écrit tenu : l'étiquette est découpée en petites cases, vue de face depuis l'œil, et l'on
// compte celles qu'un triangle de la peau (ou d'une pièce portée, une manche) recouvre. Calculé sur la vraie peau posée.
import { Vector3, type SkinnedMesh } from 'three'
import type { Cote, Personnage } from './personnage'
import type { FichePrise, Objet } from './tableau'

const LARGE = 32, HAUT = 24

/** La part de l'étiquette `nom` (la première sans nom) que `b` cache, de 0 à 1. `loin` : la distance de l'œil, en face (m). */
export function partCachee(b: Personnage, objet: Objet, nom?: string, loin = 0.5): number {
  const e = nom ? objet.fiche.etiquettes?.find((x) => x.nom === nom) : objet.fiche.etiquettes?.[0]
  if (!e) return 0
  objet.racine.updateMatrixWorld(true)
  b.racine.updateMatrixWorld(true)
  const face = new Vector3(...e.normale), haut = new Vector3(...(e.haut ?? [0, 0, -1])), cote = new Vector3().crossVectors(haut, face)
  const milieu = new Vector3(...e.centre), inv = objet.racine.matrixWorld.clone().invert(), p = new Vector3()
  const cases = new Uint8Array(LARGE * HAUT)
  const marquer = (peau: SkinnedMesh): void => {
    peau.updateMatrixWorld(true)
    const n = peau.geometry.attributes.position.count, vus = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      peau.getVertexPosition(i, p).applyMatrix4(peau.matrixWorld).applyMatrix4(inv).sub(milieu)
      const de = p.dot(face), k = loin / Math.max(0.05, loin - de)
      vus[i * 3] = (p.dot(cote) * k / e.largeur + 0.5) * LARGE
      vus[i * 3 + 1] = (0.5 - p.dot(haut) * k / e.hauteur) * HAUT
      vus[i * 3 + 2] = de
    }
    const ix = peau.geometry.index, m = ix ? ix.count : n
    for (let t = 0; t < m; t += 3) {
      const [a, c, d] = [0, 1, 2].map((j) => 3 * (ix ? ix.getX(t + j) : t + j))
      // Derrière la feuille, rien n'est caché (le pouce ou les doigts qui la soutiennent).
      if (vus[a + 2] <= 0 && vus[c + 2] <= 0 && vus[d + 2] <= 0) continue
      const ax = vus[a], ay = vus[a + 1], bx = vus[c], by = vus[c + 1], cx = vus[d], cy = vus[d + 1]
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(LARGE - 1, Math.floor(Math.max(ax, bx, cx)))
      const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(HAUT - 1, Math.floor(Math.max(ay, by, cy)))
      const aire = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
      if (!aire) continue
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = x + 0.5, Y = y + 0.5
        const u = ((X - ax) * (cy - ay) - (Y - ay) * (cx - ax)) / aire, v = ((bx - ax) * (Y - ay) - (by - ay) * (X - ax)) / aire
        if (u >= 0 && v >= 0 && u + v <= 1 && vus[a + 2] * (1 - u - v) + vus[c + 2] * u + vus[d + 2] * v > 0) cases[y * LARGE + x] = 1
      }
    }
  }
  marquer(b.peau)
  for (const { peau } of b.pieces.values()) if (peau.visible) marquer(peau)
  return cases.reduce((a, x) => a + x, 0) / cases.length
}

/** De combien l'avant-bras ou la paume entre dans le ventre, le buste ou la tête (m ; négatif : le jour qui reste, 2 cm au plus), aux formes d'origine : assez
 *  pour comparer des façons de tenir ; c'est outils/controle.ts, sur la peau, qui juge le geste. */
export function brasDansLeCorps(b: Personnage, cote: Cote): number {
  b.racine.updateMatrixWorld(true)
  const bras = b.volumes.filter((x) => !x.piece && (x.v.os === b.fiche.bras[cote].os[1] || x.v.os === b.fiche.bras[cote].os[2]))
  const corps = b.volumes.filter((x) => !x.piece && x.v.k === 'e' && ['hips', 'chest', 'head'].includes(x.v.os))
  const points: { p: Vector3; gros: number }[] = bras.flatMap(({ v, os, local, a, b: bout }) =>
    v.k === 'c' ? [0.35, 0.6, 0.85, 1].map((t) => ({ p: a.clone().lerp(bout, t).applyMatrix4(os.matrixWorld), gros: v.plein ?? (v.r as number) }))
      : v.k === 'e' ? [{ p: new Vector3().applyMatrix4(local).applyMatrix4(os.matrixWorld), gros: Math.min(...(v.r as number[])) }] : [])
  let pire = -0.02
  for (const { v, os, local } of corps) {
    const inv = os.matrixWorld.clone().multiply(local).invert(), r = (v.r as number[])
    for (const { p, gros } of points) {
      const q = p.clone().applyMatrix4(inv)
      const n = Math.hypot(q.x / (r[0] + gros), q.y / (r[1] + gros), q.z / (r[2] + gros))
      pire = Math.max(pire, (1 - n) * (Math.min(...r) + gros))
    }
  }
  return pire
}

export interface EssaiTenue { poignet: number; cache: number; fond: number; corps: number; manque: number }
/** Ce que coûte une façon de tenir un écrit : le poignet plié (radians), et bien plus si la main cache l'écrit, entre dans
 *  le corps ou le frôle (la peau est plus grosse que les formes), n'atteint pas ou pince trop peu. Une main qui laisse tout lire passe donc avant un poignet plus droit. */
export const coutTenue = (e: EssaiTenue): number =>
  e.poignet + (e.cache > 0.002 ? 2 + 10 * e.cache : 0) + 25 * Math.max(0, e.corps + 0.01) + 10 * e.manque + 150 * Math.max(0, 0.005 - e.fond)
/** Les façons de tenir un écrit : le tour de la chose dans la main (autour de la mâchoire, radians), et de combien la main
 *  descend le long du bord, vers le bas du texte (m) : tenue par le coin du bas, la chose laisse voir ses lignes. D'abord ce qui
 *  gagne d'habitude : les autres sont alors écartées sans être jouées (la page se charge plus vite). */
export const TOURS_ECRIT = [1.2, 0.9, 0.6, 0.3, 0, -0.3, -0.6, -0.9]
export const GLISSES = [0, 0.015, 0.03]
/** La prise glissée de `glisse` vers le bas du texte. */
export function glisser(prise: FichePrise, objet: Objet, glisse: number): FichePrise {
  const e = objet.fiche.etiquettes?.[0]
  if (!e || !glisse) return prise
  const c = new Vector3(...prise.centre).addScaledVector(new Vector3(...(e.haut ?? [0, 0, -1])), -glisse)
  return { ...prise, centre: [c.x, c.y, c.z] }
}
