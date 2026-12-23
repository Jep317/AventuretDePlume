// La caméra de la page, prêtée au toucher gardé (src/passer.ts) : le rayon d'un toucher se prend de là où est la caméra à ce
// moment-là ; quand la chose s'ouvre, la caméra a pu bouger. Posée par src/rendu.ts.
import { Raycaster, Vector2, type PerspectiveCamera } from 'three'
import { preterRayon } from './passer'

export function preterCamera(camera: PerspectiveCamera, canvas: HTMLCanvasElement): void {
  preterRayon((x, y) => {
    const r = canvas.getBoundingClientRect(), rayon = new Raycaster()
    camera.updateMatrixWorld()
    rayon.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera)
    return rayon
  })
}
