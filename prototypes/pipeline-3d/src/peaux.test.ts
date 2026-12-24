import { describe, expect, it } from 'vitest'
import { Bone, BufferGeometry, Float32BufferAttribute, Frustum, Matrix4, PerspectiveCamera, Skeleton, SkinnedMesh, Uint16BufferAttribute, Vector3 } from 'three'
import { horsDeVue, porteeDe } from './peaux'

// Un bras de deux os : un point au bout de chacun, et un point partagé.
function bras(): SkinnedMesh {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute([0, 0.5, 0, 0, 2, 0, 0, 1, 0.2], 3))
  g.setAttribute('skinIndex', new Uint16BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0], 4))
  g.setAttribute('skinWeight', new Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0], 4))
  const a = new Bone(), b = new Bone(), o = new SkinnedMesh(g)
  b.position.y = 1
  a.add(b); o.add(a)
  o.updateMatrixWorld(true)
  o.bind(new Skeleton([a, b]))
  return o
}
const plans = () => { const c = new PerspectiveCamera(40, 1, 0.1, 50); c.position.z = 10; c.updateMatrixWorld(); return new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)).planes }

describe('les personnages hors de l\'image', () => {
  it('ne sont écartés que si aucun point de leur peau n\'est dans l\'image, dans toutes les poses', () => {
    const o = bras(), p = porteeDe(o)!, P = plans(), v = new Vector3()
    let hors = 0
    for (let x = -12; x <= 12; x += 0.25) for (let t = 0; t < 6.3; t += 0.4) {
      o.position.x = x; o.skeleton.bones[1].rotation.z = t; o.updateMatrixWorld(true)
      if (!horsDeVue(o, p, P)) continue
      hors++
      for (let i = 0; i < 3; i++) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); expect(P.every((q) => q.distanceToPoint(v) >= 0)).toBe(false) }
    }
    expect(hors).toBeGreaterThan(200)
  })
  it('restent dessinés quand les poids de la peau ne font pas 1', () => {
    const o = bras()
    o.geometry.attributes.skinWeight.setX(0, 0.5)
    expect(porteeDe(o)).toBeNull()
  })
})
