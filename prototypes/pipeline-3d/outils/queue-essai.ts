// Essai de la queue qui se range (Personnage.rangerQueue), sans navigateur : Barnabé assis dans son fauteuil (scene/tri.json).
import { readFileSync } from 'node:fs'
import { Tableau, type DefTableau } from '../src/tableau'
import { disque } from './ressources'
const def = JSON.parse(readFileSync(new URL('../scene/tri.json', import.meta.url), 'utf8')) as DefTableau
const T = await Tableau.monter({ ...def, objets: [] , geste: undefined } as DefTableau, disque, false)
const b = T.persos.get('barnabe')!
console.log('obstacles', b.obstacles?.().length)
import { Matrix4, Vector3 } from 'three'
import { profondeur } from '../src/solides'
const peau = b.peau
const si = peau.geometry.attributes.skinIndex, sw = peau.geometry.attributes.skinWeight
const tail = peau.skeleton.bones.indexOf(b.os.tail)
const inv = new Matrix4()
const mesurer = () => {
let pireTout = 0, osPire = ''
for (const s of b.obstacles!()) {
  inv.copy(s.mesh.matrixWorld).invert()
  for (let i = 0; i < peau.geometry.attributes.position.count; i++) {
    const p = peau.getVertexPosition(i, new Vector3()).applyMatrix4(peau.matrixWorld).applyMatrix4(inv)
    let d = 0
    for (const m of s.morceaux) d = Math.max(d, profondeur(p, m))
    if (d > pireTout) { pireTout = d; let k = 0; for (let j = 1; j < 4; j++) if (sw.getComponent(i, j) > sw.getComponent(i, k)) k = j; osPire = `${peau.skeleton.bones[si.getComponent(i, k)].name} ${s.mesh.name}` }
  }
}
return [pireTout, osPire] as const
}
for (const [nom, u] of [['repos', 0], ['hausser', 0.5], ['etirer', 0.5], ['etirer', 0.9], ['oui', 0.5]] as const) {
  for (const ranger of [false, true]) {
    b.mouvoir(0, nom === 'repos' ? [] : [{ nom, u }])
    b.poserPieds()
    if (ranger) b.pendre()
    b.racine.updateMatrixWorld(true)
    const [d, o] = mesurer()
    console.log(nom, u, ranger ? 'rangée ' : 'brute  ', (d * 100).toFixed(1), 'cm', o, (b as unknown as { queueTour: number[] }).queueTour)
  }
}
