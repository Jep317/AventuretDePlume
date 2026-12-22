import { MeshStandardMaterial, SRGBColorSpace, Texture, type SkinnedMesh } from 'three'
import { Personnage, type Fiche } from '../../prototypes/pipeline-3d/src/personnage'
import type { CompanionId } from '../data/companions'

/**
 * Les modèles des compagnons (public/trois/, rangés par prototypes/pipeline-3d/outils/compagnons.ts) : à part du
 * jeu, chargés un par un quand on en a besoin. Si l'un manque (hors ligne, fichier ouvert seul), le jeu garde le dessin 2D.
 */
const BASE = 'trois/'
const glbs = new Map<string, Promise<ArrayBuffer>>()
const fiches = new Map<string, Promise<Fiche>>()
const images = new Map<string, Promise<Texture>>()

export const lire = async (f: string, base = BASE): Promise<Response> => {
  const r = await fetch(base + f)
  if (!r.ok) throw new Error(`${f} : ${r.status}`)
  return r
}
function garde<T>(m: Map<string, Promise<T>>, cle: string, faire: () => Promise<T>): Promise<T> {
  let p = m.get(cle)
  if (!p) {
    p = faire()
    m.set(cle, p)
    p.catch(() => m.delete(cle)) // un raté de réseau n'est pas définitif
  }
  return p
}

export const image = (nom: string, base = BASE): Promise<Texture> =>
  garde(images, base + nom, async () => {
    const img = new Image()
    img.src = URL.createObjectURL(await (await lire(nom, base)).blob())
    await img.decode()
    URL.revokeObjectURL(img.src)
    const t = new Texture(img)
    t.colorSpace = SRGBColorSpace
    t.flipY = false
    t.anisotropy = 4
    t.needsUpdate = true
    return t
  })

/** Un compagnon dans sa couleur. Chaque appel rend un personnage neuf (deux Plume peuvent être à l'écran). */
export async function chargerCompagnon(id: CompanionId | 'ondine', couleur: string): Promise<Personnage> {
  const [glb, fiche, tex] = await Promise.all([
    garde(glbs, id, async () => (await lire(`${id}.glb`)).arrayBuffer()),
    garde(fiches, id, async () => (await (await lire(`${id}.json`)).json()) as Fiche),
    image(`${id}.${couleur}.webp`),
  ])
  const b = await Personnage.lire(glb.slice(0), fiche)
  b.peau.material = new MeshStandardMaterial({ map: tex, roughness: id === 'robot' ? 0.42 : 0.8, metalness: id === 'robot' ? 0.12 : 0 })
  // la place de chaque os au repos, pour y accrocher un vêtement (tenues.tsx)
  b.racine.updateMatrixWorld(true)
  for (const o of Object.values(b.os)) o.userData.repos = o.matrixWorld.clone().invert()
  b.peau.castShadow = b.peau.receiveShadow = true
  return b
}

export async function teindre(b: Personnage, id: CompanionId, couleur: string): Promise<void> {
  const m = (b.peau as SkinnedMesh).material as MeshStandardMaterial
  m.map = await image(`${id}.${couleur}.webp`)
}

/** Le dessin 2D n'est montré que si la 3D échoue, ou n'est toujours pas là après ce délai (ms) : jamais avant elle. */
export const PATIENCE = 10_000

/** Téléphone ou tablette : moins de mémoire pour la carte graphique, on dessine un peu moins fin. */
export const FINESSE = matchMedia('(pointer: coarse)').matches ? 1.5 : 2

let gl: boolean | null = null
/** Le navigateur sait-il dessiner en 3D ? Un seul essai, rendu aussitôt : un téléphone n'accepte que peu de moteurs 3D. */
export function webgl(): boolean {
  if (gl === null) {
    try {
      const c = document.createElement('canvas').getContext('webgl2')
      gl = !!c
      c?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      gl = false
    }
  }
  return gl
}

let oui: boolean | null = null
/** La 3D est-elle possible ici ? (`#2d` dans l'adresse la coupe, pour comparer.) */
export function troisPossible(): boolean {
  if (oui === null) {
    oui = location.protocol !== 'file:' && !/(^|[#&])2d\b/.test(location.hash) && webgl()
  }
  return oui
}
