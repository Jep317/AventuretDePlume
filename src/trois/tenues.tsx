import { CanvasTexture, DoubleSide, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type Matrix4 } from 'three'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type { Personnage } from '../../prototypes/pipeline-3d/src/personnage'
import type { CompanionId } from '../data/companions'
import { renderLayer } from '../data/wardrobe'

/**
 * Les objets du vestiaire sur une mascotte en 3D : les dessins du jeu, découpés et cintrés sur le corps comme des
 * habits de papier. Les 50 objets marchent ainsi d'un coup, sans les modeler (de profil, ils restent minces).
 */
type Couche = Parameters<typeof renderLayer>[0]
interface Place {
  couche: Couche
  os: string
  /** Le point du dessin (x, y) posé sur le point du corps (X, Y), et l'échelle dans chaque sens. */
  de: [number, number]
  a: [number, number]
  ech: [number, number]
  /** Écart à la peau ; `plat` : une planche droite à cette profondeur. */
  marge: number
  plat?: boolean
  /** Ne garder qu'un côté du dessin (un pied). */
  cote?: 1 | -1
}
/** Le devant du corps, mesuré sur les modèles : [hauteur, profondeur, demi-largeur]. */
const PROFIL = [
  [0.1, 0.08, 0.1], [0.15, 0.125, 0.14], [0.2, 0.167, 0.19], [0.25, 0.203, 0.225], [0.3, 0.216, 0.24], [0.35, 0.219, 0.245], [0.4, 0.212, 0.24],
  [0.45, 0.195, 0.225], [0.5, 0.194, 0.215], [0.55, 0.2, 0.215], [0.6, 0.235, 0.235], [0.65, 0.25, 0.25], [0.7, 0.25, 0.252], [0.75, 0.24, 0.245], [0.8, 0.212, 0.222],
  [0.85, 0.168, 0.183], [0.9, 0.09, 0.105], [0.93, 0.02, 0.05],
]
function devant(x: number, y: number): number {
  let i = 0
  while (i < PROFIL.length - 2 && PROFIL[i + 1][0] < y) i++
  const A = PROFIL[i], B = PROFIL[i + 1]
  const u = Math.min(1, Math.max(0, (y - A[0]) / (B[0] - A[0])))
  const z = A[1] + (B[1] - A[1]) * u, l = A[2] + (B[2] - A[2]) * u
  return z * Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(x) / l) ** 2.3))
}
const PLACES: Place[] = [
  { couche: 'back', os: 'chest', de: [100, 132], a: [0, 0.44], ech: [0.0036, 0.0036], marge: -0.21, plat: true },
  { couche: 'body', os: 'chest', de: [100, 130], a: [0, 0.535], ech: [0.0038, 0.0044], marge: 0.016 },
  { couche: 'neck', os: 'chest', de: [100, 132], a: [0, 0.535], ech: [0.0036, 0.0036], marge: 0.034 },
  { couche: 'eyes', os: 'head', de: [100, 96], a: [0, 0.706], ech: [0.0034, 0.0034], marge: 0.026 },
  { couche: 'head', os: 'head', de: [100, 54], a: [0, 0.88], ech: [0.0037, 0.0037], marge: 0.026 },
  { couche: 'feet', os: 'footL', de: [126, 218], a: [0.092, 0.0], ech: [0.0036, 0.0036], marge: 0.13, plat: true, cote: 1 },
  { couche: 'feet', os: 'footR', de: [74, 218], a: [-0.092, 0.0], ech: [0.0036, 0.0036], marge: 0.13, plat: true, cote: -1 },
]
/** La barbe tient au menton : elle suit la tête, et laisse le visage à découvert. */
const BARBE: Place = { couche: 'body', os: 'head', de: [100, 124], a: [0, 0.6], ech: [0.0037, 0.0037], marge: 0.03 }
const estBarbe = (c: string) => c.startsWith('beard:')
const VISAGE = 'M100 70 Q84 56 68 60 Q40 66 40 96 Q42 124 70 130 Q88 132 100 124 Q112 132 130 130 Q158 124 160 96 Q160 66 132 60 Q116 56 100 70 Z'
const VUE = { x: -30, y: -50, l: 260, h: 300 }
const images = new Map<string, Promise<CanvasTexture | null>>()

function peindre(couche: Couche, cles: string[], qui: CompanionId): Promise<CanvasTexture | null> {
  const cle = `${couche}|${cles.join(',')}|${qui}`
  let p = images.get(cle)
  if (!p) {
    p = (async () => {
      const ici = document.createElement('div')
      const racine = createRoot(ici)
      flushSync(() => racine.render(
        <svg xmlns="http://www.w3.org/2000/svg" viewBox={`${VUE.x} ${VUE.y} ${VUE.l} ${VUE.h}`} width={VUE.l * 2} height={VUE.h * 2}>
          <defs><clipPath id="corps3d"><ellipse cx="100" cy="132" rx="64" ry="78" /></clipPath>
            <mask id="visage3d"><rect x="-50" y="-60" width="300" height="320" fill="#fff" /><path d={VISAGE} fill="#000" /></mask></defs>
          <g id="dessin" mask={cles.some(estBarbe) ? 'url(#visage3d)' : undefined}>{renderLayer(couche, cles, 'url(#corps3d)', qui)}</g>
        </svg>,
      ))
      const vide = !ici.querySelector('#dessin')?.childElementCount || !ici.querySelector('#dessin path, #dessin ellipse, #dessin circle, #dessin rect, #dessin line, #dessin polygon')
      const xml = vide ? '' : new XMLSerializer().serializeToString(ici.firstElementChild!)
      racine.unmount()
      if (!xml) return null
      const img = new Image()
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml)
      await img.decode()
      const c = document.createElement('canvas')
      c.width = VUE.l * 2
      c.height = VUE.h * 2
      c.getContext('2d')!.drawImage(img, 0, 0)
      const t = new CanvasTexture(c)
      t.colorSpace = SRGBColorSpace
      t.anisotropy = 4
      return t
    })()
    images.set(cle, p)
    p.catch(() => images.delete(cle))
  }
  return p
}

function piece(p: Place, t: CanvasTexture): Mesh {
  const g = new PlaneGeometry(1, 1, 28, 28)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5, v = 0.5 - pos.getY(i)
    let sx = VUE.x + u * VUE.l
    if (p.cote) sx = p.cote > 0 ? Math.max(100, sx) : Math.min(100, sx)
    g.attributes.uv.setX(i, (sx - VUE.x) / VUE.l)
    const x = p.a[0] + (sx - p.de[0]) * p.ech[0]
    const y = p.a[1] - (VUE.y + v * VUE.h - p.de[1]) * p.ech[1]
    pos.setXYZ(i, x, y, (p.plat ? 0 : devant(x, y)) + p.marge)
  }
  g.computeVertexNormals()
  const m = new Mesh(g, new MeshStandardMaterial({ map: t, alphaTest: 0.3, alphaToCoverage: true, side: DoubleSide, roughness: 0.85 }))
  m.castShadow = true
  return m
}

/** Habille la mascotte avec ces objets (clés « id:couleur ») ; retire les précédents. */
export async function habiller(b: Personnage, qui: CompanionId, cles: string[]): Promise<void> {
  const D = b.racine.userData as { tenue?: string; pieces?: Mesh[] }
  const voulu = cles.join(',')
  if ((D.tenue ?? '') === voulu) return
  D.tenue = voulu
  const neuves = cles.length === 0 ? [] : await Promise.all([...PLACES, BARBE].map(async (p) => {
    const t = await peindre(p.couche, cles.filter((c) => estBarbe(c) === (p === BARBE)), qui)
    return t && ([p, piece(p, t)] as const)
  }))
  if (D.tenue !== voulu) return
  for (const m of D.pieces ?? []) {
    m.removeFromParent()
    m.geometry.dispose()
  }
  D.pieces = []
  for (const n of neuves) {
    if (!n) continue
    const [p, m] = n
    const os = b.os[p.os]
    m.matrixAutoUpdate = false
    m.matrix.copy(os.userData.repos as Matrix4)
    os.add(m)
    D.pieces.push(m)
  }
}
