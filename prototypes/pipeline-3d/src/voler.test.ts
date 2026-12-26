import { PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { horsDuCadre, Sortir } from './voler'

const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
function camera(aspect: number): PerspectiveCamera {
  const c = new PerspectiveCamera(35, aspect, 0.05, 200)
  c.position.set(0.4, 1.7, 5.4)
  c.lookAt(0.6, 1.0, -1.0)
  return c
}

describe("un oiseau qui s'en va sort de l'image avant de disparaître", () => {
  // Le quai (Margot derrière les lettres), un vol droit vers le fond, et un départ vers la gauche.
  const chemins = [
    [v(0.8, 0, 0), v(0.95, 0.5, -0.1), v(1.4, 1.4, -0.8), v(2.6, 1.9, -2.0), v(4.2, 2.4, -3.5)],
    [v(0.3, 0.5, 0), v(0.3, 1, -4)],
    [v(0, 0.5, 0), v(-1, 1, -0.5)],
  ]
  for (const aspect of [16 / 9, 915 / 412, 412 / 800])
    chemins.forEach((points, i) => it(`chemin ${i + 1}, image ${aspect.toFixed(2)}`, () => {
      const c = camera(aspect), s = new Sortir(points, 1.6, c, 0.65), dt = 1 / 60
      let t = 0, avant = s.a(0).pos
      for (; !s.a(t).sorti; t += dt) {
        const p = s.a(t).pos
        expect(p.distanceTo(avant)).toBeLessThan(1.6 * 1.2 * dt * 1.1)          // jamais de saut
        avant = p
      }
      expect(horsDuCadre(s.a(t).pos, 0.65, c)).toBe(true)
      expect(t - s.duree).toBeLessThan(8)
    }))
})
