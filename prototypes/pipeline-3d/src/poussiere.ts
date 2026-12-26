// La poussière qui danse dans un rayon de jour. Née au grenier du moulin (grenier-farces.ts), commune depuis la poste (26/12).
// Des grains qui descendent sans fin le long du rayon, chacun à son pas ; un seul objet dessiné.
// Pas de mélange additif : dans le jeu, c'est la marque d'une chose désignée (les robots comptent ces lueurs), et rien n'est désigné ici.
import { BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, Points, PointsMaterial, type Vector3Tuple } from 'three'

/** Un rayon : d'où il entre et où il tombe (repère du lieu), et de combien les grains s'en écartent de part et d'autre, en hauteur et en profondeur (m). */
export interface RayonDeJour { de: Vector3Tuple; a: Vector3Tuple; haut: number; profond: number }

export interface Poussiere { objet: Points<BufferGeometry, PointsMaterial>; image(t: number): void }

export function monterPoussiere(r: RayonDeJour, grains = 70): Poussiere {
  const pos = new Float32Array(grains * 3)
  const graine = Array.from({ length: grains }, (_, i) => [((i * 37) % 97) / 97, ((i * 53) % 89) / 89, ((i * 71) % 83) / 83, i * 1.7])
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  const objet = new Points(geo, new PointsMaterial({ color: '#FFE9B8', size: 0.008, transparent: true, opacity: 0.6, depthWrite: false }))
  objet.frustumCulled = false
  objet.raycast = () => {}          // le doigt passe à travers
  const [x, y, z] = r.de, [dx, dy, dz] = [r.a[0] - x, r.a[1] - y, r.a[2] - z]
  return {
    objet,
    image(t) {
      for (let i = 0; i < grains; i++) {
        const [a, b, c, ph] = graine[i]
        const s = (a + t * 0.015 + 0.02 * Math.sin(t * 0.3 + ph)) % 1
        pos[i * 3] = x + s * dx + 0.03 * Math.sin(t * 0.5 + ph)
        pos[i * 3 + 1] = y + s * dy + (b * 2 - 1) * r.haut + 0.03 * Math.sin(t * 0.4 + ph * 2)
        pos[i * 3 + 2] = z + s * dz + (c * 2 - 1) * r.profond + 0.02 * Math.cos(t * 0.45 + ph)
      }
      geo.attributes.position.needsUpdate = true
    },
  }
}

/** La lumière du rayon elle-même : trois voiles très légers, de la fenêtre au sol, qui s'effacent sur les bords et en descendant. */
export function monterVoile(r: RayonDeJour, force: number): { objet: Group; matiere: MeshBasicMaterial } {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!, img = g.createImageData(64, 64)
  for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
    const u = i / 63, v = j / 63, bord = Math.sin(Math.PI * v), long = Math.min(1, u / 0.3) * (1 - u) ** 0.8          // u : le long du rayon ; v : en travers
    img.data.set([255, 233, 184, 255 * bord * long], (j * 64 + i) * 4)
  }
  g.putImageData(img, 0, 0)
  const matiere = new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, opacity: force, depthWrite: false, side: DoubleSide, fog: false })
  const objet = new Group()
  for (const k of [-0.6, 0, 0.6]) {
    const z = k * r.profond, h = r.haut, geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(new Float32Array([
      r.de[0], r.de[1] - h, r.de[2] + z, r.de[0], r.de[1] + h, r.de[2] + z, r.a[0], r.a[1] + h, r.a[2] + z, r.a[0], r.a[1] - h, r.a[2] + z]), 3))
    geo.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 0, 1, 1, 1, 1, 0]), 2))
    geo.setIndex([0, 1, 2, 0, 2, 3])
    const m = new Mesh(geo, matiere)
    m.raycast = () => {}
    objet.add(m)
  }
  return { objet, matiere }
}
