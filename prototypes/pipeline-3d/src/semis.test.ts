import { describe, expect, it } from 'vitest'
import { BoxGeometry, Frustum, Group, InstancedMesh, Matrix4, MeshStandardMaterial, PerspectiveCamera, Scene, Vector3 } from 'three'
import { semisDansLaVue } from './semis'

function champ(): { monde: Scene; groupe: Group; o: InstancedMesh } {
  const monde = new Scene(), groupe = new Group(), o = new InstancedMesh(new BoxGeometry(0.2, 0.2, 0.2), new MeshStandardMaterial(), 900)
  const m = new Matrix4()
  for (let i = 0; i < 900; i++) o.setMatrixAt(i, m.makeTranslation((i % 30) * 2 - 30, 0, Math.floor(i / 30) * 2 - 30))
  monde.add(o)
  monde.updateMatrixWorld(true)
  return { monde, groupe, o }
}
const places = (o: InstancedMesh) => new Set(Array.from({ length: o.count }, (_, i) => `${o.instanceMatrix.array[16 * i + 12]},${o.instanceMatrix.array[16 * i + 14]}`))

describe('les semis dans la vue', () => {
  it('gardent tout ce que la caméra voit, pendant qu\'elle tourne et avance', () => {
    const { monde, groupe, o } = champ(), S = semisDansLaVue(monde, groupe, () => true), c = new PerspectiveCamera(40, 2, 0.1, 200), v = new Vector3(), cone = new Frustum()
    let moins = 0
    for (let k = 0; k < 400; k++) {
      c.position.set(k * 0.03, 2, 8 - k * 0.05)
      c.rotation.set(-0.1, k * 0.017, 0)
      c.updateMatrixWorld()
      S.choisir(c, 4 + (k ? 1 : 0))
      const double = groupe.children[0] as InstancedMesh, dedans = places(double)
      cone.setFromProjectionMatrix(new Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse))
      for (let i = 0; i < 900; i++) { v.set((i % 30) * 2 - 30, 0, Math.floor(i / 30) * 2 - 30); if (cone.containsPoint(v)) expect(double.visible && dedans.has(`${v.x},${v.z}`)).toBe(true) }
      if (double.count < 450) moins++
    }
    expect(moins).toBeGreaterThan(200)
    expect(o.count).toBe(900)
  })
  it('laissent celui qui bouge, et lui rendent son dessin', () => {
    const { monde, groupe, o } = champ(), S = semisDansLaVue(monde, groupe, () => true), c = new PerspectiveCamera()
    S.choisir(c, 4)
    expect(o.layers.test(c.layers)).toBe(false)
    for (let k = 0; k < 6; k++) { o.instanceMatrix.needsUpdate = true; S.choisir(c, 5) }
    expect(o.layers.test(c.layers)).toBe(true)
    expect(groupe.children.length).toBe(0)
  })
})
