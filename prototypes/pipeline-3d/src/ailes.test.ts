import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { disque } from '../outils/ressources'
import { solidesSous } from './solides'
import { Tableau, type DefTableau } from './tableau'
import { Vivant, vivre } from './vie'

// Là où c'est étroit, Plume serre ses ailes contre elle (Personnage.rangerBras) ; au large, elles restent comme elles sont.
it('l’aile se serre contre un mur tout proche, et se rouvre après', async () => {
  const T = await Tableau.monter({ nom: 'ailes', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [0, 0] }], jeu: 0.002 } as unknown as DefTableau, disque, false)
  const plume = T.persos.get('plume')!, vie = new Vivant(plume, { repertoire: [] })
  const mur = new Mesh(new BoxGeometry(0.2, 1, 1), new MeshStandardMaterial()), lieu = new Group().add(mur), solides = solidesSous([lieu])
  plume.obstacles = () => solides
  const p = new Vector3()
  let t = 0
  /** Le mur à `x` à sa gauche : jusqu'où va son aile après une seconde. */
  const bout = (x: number): number => {
    mur.position.set(x + 0.1, 0.5, 0)
    lieu.updateMatrixWorld(true)
    for (let i = 0; i < 60; i++) { t += 1 / 60; vie.image(1 / 60); vivre(plume, vie, { t, regard: new Vector3(0, 0.7, 3) }) }
    let m = 0
    for (let k = 0; k < plume.peau.geometry.attributes.position.count; k++) m = Math.max(m, plume.peau.getVertexPosition(k, p).applyMatrix4(plume.peau.matrixWorld).x)
    return m
  }
  const large = bout(1)
  for (const x of [0.42, 0.38, 0.34]) expect(bout(x)).toBeLessThan(x + 0.01)
  expect(bout(1)).toBeCloseTo(large, 2)
})
