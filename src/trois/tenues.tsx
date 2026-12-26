import { CanvasTexture, DoubleSide, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type Matrix4 } from 'three'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { Piece, type FichePiece, type Personnage, type V3 } from '../../prototypes/pipeline-3d/src/personnage'
import type { CompanionId } from '../data/companions'
import { renderLayer } from '../data/wardrobe'
import { image } from './chargement'

/**
 * Les objets du vestiaire sur une mascotte en 3D. Ceux qui sont modelés (public/vestiaire, les mêmes que dans
 * l'aventure : prototypes/pipeline-3d, « Le vrai vestiaire du jeu, en 3D ») se portent en volume. Les autres (les
 * objets propres à une mascotte) restent les dessins du jeu, découpés et cintrés sur le corps comme du papier.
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
  { couche: 'eyes', os: 'head', de: [100, 96], a: [0, 0.706], ech: [0.0034, 0.0034], marge: 0.036 },
  { couche: 'head', os: 'head', de: [100, 54], a: [0, 0.88], ech: [0.0037, 0.0037], marge: 0.026 },
  { couche: 'feet', os: 'footL', de: [126, 218], a: [0.092, 0.0], ech: [0.0036, 0.0036], marge: 0.13, plat: true, cote: 1 },
  { couche: 'feet', os: 'footR', de: [74, 218], a: [-0.092, 0.0], ech: [0.0036, 0.0036], marge: 0.13, plat: true, cote: -1 },
]
/** La barbe tient au menton : elle suit la tête, et laisse le visage à découvert. */
const BARBE: Place = { couche: 'body', os: 'head', de: [100, 124], a: [0, 0.6], ech: [0.0037, 0.0037], marge: 0.03 }
const estBarbe = (c: string) => c.startsWith('beard:')
const VISAGE = 'M100 70 Q84 56 68 60 Q40 66 40 96 Q42 124 70 130 Q88 132 100 124 Q112 132 130 130 Q158 124 160 96 Q160 66 132 60 Q116 56 100 70 Z'
/** Le cou, sur le dessin : un habit s'arrête là (les coques de Boulon montent jusqu'au front, sous le visage du dessin). */
const COU = 118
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
            <mask id="visage3d"><rect x="-50" y="-60" width="300" height="320" fill="#fff" /><path d={VISAGE} fill="#000" /></mask>
            <clipPath id="sousCou3d"><rect x="-50" y={COU} width="300" height="300" /></clipPath></defs>
          <g id="dessin" mask={cles.some(estBarbe) ? 'url(#visage3d)' : undefined} clipPath={couche === 'body' && !cles.some(estBarbe) ? 'url(#sousCou3d)' : undefined}>{renderLayer(couche, cles, 'url(#corps3d)', qui)}</g>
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

type Rayon = Record<string, { couleurs: string[]; de: string }>
/**
 * Les objets retaillés pour une mascotte passent devant ceux de Plume (même gabarit) : la barbe de celles à museau, qui
 * suit leur menton quand elles parlent, et les chaussures de Caramel. La même liste que prototypes/pipeline-3d/src/vestiaire.ts.
 */
const RETAILLES: Partial<Record<CompanionId, string>> = { dragon: 'pistache', robot: 'boulon', dino: 'gribouille', fox: 'roussette', rabbit: 'caramel', unicorn: 'paillette' }
const rayons = new Map<string, Promise<Rayon>>()
function rayon(de: string): Promise<Rayon> {
  let r = rayons.get(de)
  if (!r) {
    r = fetch(`vestiaire/${de}/index.json`)
      .then(async (x) => (x.ok ? ((await x.json()) as Rayon) : {}))
      .then((x) => Object.fromEntries(Object.entries(x).map(([id, o]) => [id, { ...o, de }])))
      .catch(() => ({}))
    rayons.set(de, r)
  }
  return r
}
async function modeles(qui: CompanionId): Promise<Rayon> {
  const [p, a] = await Promise.all([rayon('plume'), RETAILLES[qui] ? rayon(RETAILLES[qui]) : {}])
  return { ...p, ...a }
}
const fichiers = new Map<string, Promise<[ArrayBuffer, FichePiece]>>()
function fichier(base: string): Promise<[ArrayBuffer, FichePiece]> {
  let f = fichiers.get(base)
  if (!f) {
    const lire = async (x: string) => {
      const r = await fetch(x)
      if (!r.ok) throw new Error(`${x} : ${r.status}`)
      return r
    }
    f = Promise.all([lire(`${base}.glb`).then((r) => r.arrayBuffer()), lire(`${base}.json`).then((r) => r.json() as Promise<FichePiece>)])
    fichiers.set(base, f)
    f.catch(() => fichiers.delete(base))
  }
  return f
}

/**
 * La fiche d'une pièce, pour celui qui la porte. Les chaussures sont taillées sur les pieds de Plume : ceux d'une autre
 * mascotte sont plus gros. On prend ses pieds à elle (griffes comprises) dans ce que la chaussure doit cacher.
 */
function chausser(fiche: FichePiece, b: Personnage): FichePiece {
  const tasse = fiche.tasse?.map((t) => {
    const os = t.prend.find((v) => v.os.startsWith('foot'))?.os
    if (!os) return t
    const pieds = b.fiche.volumes.filter((v) => v.os === os && v.k === 'e')
    return { ...t, prend: [...t.prend, ...pieds.map((v) => ({ ...v, r: (v.r as V3).map((x) => x + 0.03) as V3 }))] }
  })
  return { ...fiche, pour: b.id, ...(tasse && { tasse }) }
}

/** Met les objets modelés ; rend ceux qui n'existent pas en volume (ou n'ont pas pu se charger). */
async function enVolume(b: Personnage, qui: CompanionId, cles: string[], encore: () => boolean): Promise<string[]> {
  if (!cles.length && !b.pieces.size) return []
  const tout = await modeles(qui)
  const reste: string[] = []
  const neuves = await Promise.all(cles.map(async (cle) => {
    const [id, couleur] = cle.split(':')
    const o = tout[id]
    if (!o) return void reste.push(cle)
    try {
      const base = `vestiaire/${o.de}/${id}`
      const [map, f] = await Promise.all([image(`${base}.${o.couleurs.includes(couleur) ? couleur : o.couleurs[0]}.webp`, ''), fichier(base)])
      const p = b.pieces.has(id) || b.rangees.has(id) ? null : await Piece.lire(f[0].slice(0), chausser(f[1], b))
      return { id, map, p }
    } catch {
      reste.push(cle)
    }
  }))
  if (!encore()) return reste
  const voulus = new Set(neuves.map((n) => n?.id))
  for (const id of [...b.pieces.keys()]) if (!voulus.has(id)) b.retirer(id)
  for (const n of neuves) {
    if (!n) continue
    if (n.p) b.porter(n.p)
    else if (!b.pieces.has(n.id)) b.remettre(n.id)
    const peau = b.pieces.get(n.id)!.peau
    peau.material = new MeshStandardMaterial({ map: n.map, roughness: 0.8 })
    peau.castShadow = peau.receiveShadow = true
    peau.frustumCulled = false
  }
  return reste
}

/** Habille la mascotte avec ces objets (clés « id:couleur ») ; retire les précédents. */
export async function habiller(b: Personnage, qui: CompanionId, cles: string[]): Promise<void> {
  const D = b.racine.userData as { tenue?: string; pieces?: Mesh[] }
  const voulu = cles.join(',')
  if ((D.tenue ?? '') === voulu) return
  D.tenue = voulu
  cles = await enVolume(b, qui, cles, () => D.tenue === voulu)
  if (D.tenue !== voulu) return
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
