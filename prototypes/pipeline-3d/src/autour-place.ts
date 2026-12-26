// La place du village autour de la boulangerie, la nuit de la tempête et le matin d'après (Jérémie, 24/12 : « C'est bien
// remplacé par le nouveau visuel de la boulangerie ? ») : le même village que la tournée (scene/place.decor.json,
// VOISINS dans tournee.ts), remis dans le repère de la façade de la boulangerie. Rien n'est recopié :
// une chose déplacée sur la place l'est aussi ici.
// La rue de Mirabou, cachée d'ici par l'auberge et le théâtre, n'est pas montée : la page reste légère.
// Restent dehors ce que la page a déjà (la façade, sa lettre) et les bêtes, à l'abri par ce temps.
import { Group, Matrix4, type Object3D } from 'three'
import { lire, type Decor } from './decor'
import { detailsDuSol } from './sol-village'
import { lointainDuVillage } from './village-lointain'
import PLACE from '../scene/place.decor.json'

const BETES = /^place_(chat|moineau|papillon|abeille)/
type Repere = { en: number[]; lacet: number }

/** Les choses de `decor` vues depuis le repère `ici` (celui de l'une d'elles). */
function vuDe(ici: Repere, decor: Decor[]): Decor[] {
  const c = Math.cos(ici.lacet), s = Math.sin(ici.lacet)
  return decor.map((d) => {
    const nom = { ...(d.id ? { id: `place.${d.id}` } : {}), ...(d.sur ? { sur: `place.${d.sur}` } : {}) }
    if (d.sur) return { ...d, ...nom }
    const x = d.en[0] - ici.en[0], z = d.en[1] - ici.en[1]
    return { ...d, ...nom, en: [x * c - z * s, x * s + z * c] as [number, number], lacet: (d.lacet ?? 0) - ici.lacet }
  })
}

/** La place autour, dans le repère de la façade `facade.boulangerie` de la place. */
export function autourDeLaBoulangerie(): Decor[] {
  const place = lire(PLACE), facade = place.find((d) => d.id === 'facade.boulangerie')!
  const ici = { en: facade.en, lacet: facade.lacet ?? 0 }
  const dehors = new Set(['facade.boulangerie', 'lettre'])
  return vuDe(ici, place.filter((d) => !dehors.has(d.id ?? '') && !BETES.test(d.objet)))
}

/** Les touffes et cailloux du sol de la place, et l'île au loin, dans le même repère. */
export function solDeLaPlace(): Object3D | null {
  const sol = detailsDuSol('place'), facade = lire(PLACE).find((d) => d.id === 'facade.boulangerie')!
  if (!sol) return null
  const g = new Group()
  g.add(sol, lointainDuVillage('place'))
  g.applyMatrix4(new Matrix4().makeRotationY(facade.lacet ?? 0).setPosition(facade.en[0], 0, facade.en[1]).invert())
  return g
}
