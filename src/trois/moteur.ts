import { PCFSoftShadowMap, WebGLRenderer } from 'three'

/**
 * LE moteur 3D des écrans du jeu : un seul pour les mascottes, le ponton et les îles de la carte (la maison a le sien).
 * Un téléphone n'a que peu de mémoire graphique : quand elle déborde, il reprend tout, y compris les canvas ordinaires.
 */

/** Téléphone ou tablette : on dessine un peu moins fin. */
export const TACTILE = matchMedia('(pointer: coarse)').matches
export const FINESSE = TACTILE ? 1.5 : 2

/** Temps entre deux images des mascottes (s) : une trentaine par seconde, une vingtaine au téléphone. */
export const CADENCE = TACTILE ? 0.045 : 0.03

let moteur: WebGLRenderer | null = null
let perduA = 0
let essais = 0

/** Le moteur, ou null si la carte graphique vient de le reprendre (il est refait s'il ne revient pas). */
export function prendre(): WebGLRenderer | null {
  if (moteur && !moteur.getContext().isContextLost()) {
    perduA = 0
    return moteur
  }
  const t = performance.now()
  if (moteur || essais) {
    perduA ||= t
    // le navigateur le rend souvent de lui-même ; sinon on en refait un, de moins en moins souvent
    if (t - perduA < 2000 * 2 ** Math.min(essais, 5)) return null
  }
  essais++
  perduA = t
  moteur?.dispose()
  moteur = null
  try {
    moteur = new WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true })
  } catch {
    return null
  }
  moteur.setPixelRatio(1)
  moteur.setClearColor(0, 0)
  moteur.shadowMap.enabled = true
  moteur.shadowMap.type = PCFSoftShadowMap
  moteur.localClippingEnabled = true
  return moteur
}

/** Depuis combien de temps (ms) le moteur manque : au-delà d'un instant, on montre le dessin 2D. */
export const absence = () => (perduA ? performance.now() - perduA : 0)
/** Une coupure plus courte ne se voit pas : la dernière image reste. */
export const COUPURE = 800

let gl: boolean | null = null
/** Le navigateur sait-il dessiner en 3D ? */
export const webgl = (): boolean => (gl ??= !!prendre())

/** Prépare le coin du moteur où l'on dessine. */
export function cadrer(r: WebGLRenderer, l: number, h: number): void {
  const T = r.domElement
  if (T.width < l || T.height < h) r.setSize(Math.max(T.width, l), Math.max(T.height, h), false)
  r.setViewport(0, 0, l, h)
  r.setScissor(0, 0, l, h)
  r.setScissorTest(true)
}

/** Recopie ce coin dans un canvas, en un seul geste (jamais vide entre deux). Faux si le moteur vient d'être perdu. */
export function recopier(r: WebGLRenderer, canvas: HTMLCanvasElement, l: number, h: number): boolean {
  if (r.getContext().isContextLost()) return false
  if (canvas.width !== l || canvas.height !== h) {
    canvas.width = l
    canvas.height = h
  }
  const T = r.domElement
  const g = canvas.getContext('2d')!
  g.globalCompositeOperation = 'copy'
  g.drawImage(T, 0, T.height - h, l, h, 0, 0, l, h)
  return true
}
