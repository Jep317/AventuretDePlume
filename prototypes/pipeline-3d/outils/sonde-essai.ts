// L'essai de la géométrie de la sonde des traversées (src/sonde.ts), sans navigateur : npx tsx outils/sonde-essai.ts
// Sort avec le code 1 si une réponse est fausse.
import { BoxGeometry, CylinderGeometry, PlaneGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { morceaux, profondeur } from '../src/sonde'

let fautes = 0
const vu = (quoi: string, obtenu: number, attendu: number, tol = 1e-3) => {
  const ok = Math.abs(obtenu - attendu) <= tol
  if (!ok) fautes++
  console.log(`${ok ? 'ok   ' : 'FAUX '} ${quoi} : ${obtenu.toFixed(4)} (attendu ${attendu})`)
}
const boite = morceaux(new BoxGeometry(1, 1, 1))
vu('une boîte est un morceau fermé', boite.length, 1)
vu('au cœur de la boîte, 50 cm de la surface', profondeur(new Vector3(0, 0, 0), boite[0]), 0.5)
vu('1 cm sous la face', profondeur(new Vector3(0.49, 0, 0), boite[0]), 0.01)
vu('dehors', profondeur(new Vector3(0.6, 0, 0), boite[0]), 0)
vu('sur un coin', profondeur(new Vector3(0.5, 0.5, 0.5), boite[0]), 0)
vu('un plan n\'a pas d\'intérieur', morceaux(new PlaneGeometry(1, 1)).length, 0)
const cyl = morceaux(new CylinderGeometry(0.3, 0.3, 1, 16))
vu('un cylindre est fermé', cyl.length, 1)
vu('dans le cylindre, près de l\'axe', profondeur(new Vector3(0.1, 0.2, 0), cyl[0]), 0.196, 0.01)
vu('hors du cylindre', profondeur(new Vector3(0.31, 0, 0), cyl[0]), 0)
const tas = morceaux(mergeGeometries([new BoxGeometry(1, 1, 1), new BoxGeometry(1, 1, 1).translate(0.5, 0.2, 0), new PlaneGeometry(2, 2).translate(0, 0, 3)]))
vu('deux boîtes qui se chevauchent et un plan, fondus : deux morceaux', tas.length, 2)
vu('dans le chevauchement, chaque boîte le voit', Math.min(...tas.map((m) => profondeur(new Vector3(0.25, 0.1, 0), m))), 0.25)
vu('une feuille fermée de 4 mm est trop mince pour cacher une peau', morceaux(new BoxGeometry(0.2, 0.004, 0.1)).length, 0)
console.log(fautes ? `${fautes} réponses fausses` : 'Sonde juste.')
process.exit(fautes ? 1 : 0)
