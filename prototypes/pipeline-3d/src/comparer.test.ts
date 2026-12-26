import { Group, Mesh, BoxGeometry, PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { aComparer, facteurCommun, vueEnFace, type Rectangle } from './comparer'
import type { Objet } from './tableau'

const place = (x: number): Rectangle => ({ centre: new Vector3(x, 1, 0), normale: new Vector3(0, 0, 1), haut: new Vector3(0, 1, 0), largeur: 0.24, hauteur: 0.2 })
const PLACES: [Rectangle, Rectangle] = [place(-0.14), place(0.14)]

describe('comparer deux choses', () => {
  it('agrandit les deux du même facteur, celui de la plus gênée', () => {
    expect(facteurCommun([[0.16, 0.11], [0.1, 0.12]], [0.24, 0.2])).toBeCloseTo(1.5)
    expect(facteurCommun([[0.1, 0.12]], [0.24, 0.2])).toBeCloseTo(0.2 / 0.12)
  })

  it('compte l’épaisseur : le devant d’un réveil, plus près de l’œil, tient aussi dans sa place', () => {
    const d = 0.3, k = facteurCommun([[0.16, 0.2, 0.07]], [0.24, 0.2], d)
    expect((0.2 * k * d) / (d - 0.07 * k)).toBeCloseTo(0.2)
  })

  it('met les deux emplacements dans la partie libre de l’écran, au téléphone comme sur ordinateur', () => {
    for (const [l, h, bords] of [[915, 412, { gauche: 136, droite: 24, haut: 56, bas: 56 }], [1280, 720, { gauche: 24, droite: 24, haut: 56, bas: 124 }]] as const) {
      const c = new PerspectiveCamera(50, l / h, 0.1, 40)
      const { vue } = vueEnFace(PLACES, c.fov, { l, h }, bords)
      c.position.fromArray(vue)
      c.lookAt(new Vector3().fromArray(vue, 3))
      c.updateMatrixWorld()
      const coins = PLACES.flatMap((p) => [-1, 1].flatMap((a) => [-1, 1].map((b) => p.centre.clone().add(new Vector3((a * p.largeur) / 2, (b * p.hauteur) / 2, 0)).project(c))))
      const xs = coins.map((p) => ((p.x + 1) / 2) * l), ys = coins.map((p) => ((1 - p.y) / 2) * h)
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(bords.gauche - 0.5)
      expect(Math.max(...xs)).toBeLessThanOrEqual(l - bords.droite + 0.5)
      expect(Math.min(...ys)).toBeGreaterThanOrEqual(bords.haut - 0.5)
      expect(Math.max(...ys)).toBeLessThanOrEqual(h - bords.bas + 0.5)
    }
  })

  it('mesure la face d’un papier couché (dessus vers +y, haut du texte vers -z), où qu’il soit', () => {
    const racine = new Group()
    const feuille = new Mesh(new BoxGeometry(0.16, 0.004, 0.11))
    feuille.position.y = 0.002
    racine.add(feuille)
    racine.position.set(3, 1, -2)
    racine.rotation.set(0.4, 1.1, 0)
    const f = aComparer({ id: 'papier', racine, fiche: { etiquettes: [{ nom: 'texte', centre: [0, 0.004, 0], largeur: 0.1, hauteur: 0.09, normale: [0, 1, 0], haut: [0, 0, -1] }] } } as unknown as Objet, 'texte').face
    expect(f.largeur).toBeCloseTo(0.16)
    expect(f.hauteur).toBeCloseTo(0.11)
    expect(f.centre.length()).toBeCloseTo(0)          // posé sur son dos
  })
})
