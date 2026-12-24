// La carte à survoler (src/survol.ts) : ce que le jeu construit dans son CODE et que les fichiers de décor ne disent pas (la
// remise et les parcelles du jardin, les endroits où une mascotte ouvre un passage). Les mêmes fonctions que dans le jeu, sur
// le sol de l'île ; rien n'est redessiné ici. Un lieu nouveau fait dans le code : une ligne dans FAITS.
import { Group, Vector3 } from 'three'
import { monterMachine } from './atelier-phare'
import { monterRocher } from './cascade'
import { monterJardin as monterVieuxJardin } from './jardin-cache'
import { BalancoireMonte } from './balancoire-monte'
import { Atelier, monterPanneau } from './machine-monde'
import { batiDuJardin } from './jardin-monde'
import { ATELIER, BALANCOIRE, JARDIN, PANNEAU_ATELIER, PISTE } from './murmures-relief'
import type { Hauteur } from './relief'
import { ROCHER } from './riviere-relief'
import { parId, surIle, type P2 } from './survol-lieux'
import { monterPiste } from './terrier'

interface Fait { decor: string; nom: string; en: P2; r: number; monter(g: Group, sol: Hauteur): void }
export const FAITS: Fait[] = [
  { decor: 'jardin', nom: 'la remise et les parcelles', en: [-0.6, -0.9], r: 5, monter: (g, sol) => { g.add(batiDuJardin(sol)) } },
  // (mêmes nombres que src/tournee.ts et src/montagne-foret.ts)
  { decor: 'quai', nom: 'la vieille machine', en: [-3.12, -0.02], r: 1, monter: (g) => { monterMachine(g, { en: [-3.12, -0.02], lacet: 0.2, trappe: [-3.31, 0.5] }); g.position.y = parId('quai').quai! } },
  { decor: 'rive-ouest', nom: 'le gros rocher', en: [ROCHER.x, ROCHER.z], r: 2.6, monter: (g, sol) => { monterRocher(g, sol) } },
  { decor: 'murmures', nom: 'la piste et le terrier', en: [PISTE.x, PISTE.z], r: 2, monter: (g, sol) => { monterPiste(g, sol) } },
  { decor: 'murmures', nom: 'la balançoire des écureuils', en: [(BALANCOIRE.bas[0] + BALANCOIRE.haut[0]) / 2, (BALANCOIRE.bas[1] + BALANCOIRE.haut[1]) / 2], r: 4, monter: (g, sol) => { g.add(new BalancoireMonte(sol).groupe) } },
  { decor: 'murmures', nom: 'l’atelier de Noisette et Moka', en: [ATELIER.x, ATELIER.z], r: 4, monter: (g, sol) => { g.add(new Atelier(sol).groupe) } },
  { decor: 'murmures', nom: 'le panneau de l’atelier', en: [PANNEAU_ATELIER[0], PANNEAU_ATELIER[1]], r: 1, monter: (g, sol) => { g.add(monterPanneau(sol)) } },
  { decor: 'murmures', nom: 'le vieux jardin', en: [JARDIN.x, JARDIN.z], r: 5, monter: (g, sol) => { monterVieuxJardin(g, sol, new Vector3(-10.75, 0, -4.5)) } },
]
/** Rien ne pousse là où l'un d'eux est posé (repère de l'île). */
export const surUnFait = (x: number, z: number): boolean => FAITS.some((f) => { const [a, b] = surIle(parId(f.decor), f.en); return Math.hypot(a - x, b - z) < f.r })
export function monterFaits(sol: Hauteur): Group {
  const tous = new Group()
  for (const f of FAITS) {
    const d = parId(f.decor), g = new Group()
    f.monter(g, (x, z) => sol(...surIle(d, [x, z])))
    g.position.x = d.en[0]
    g.position.z = d.en[1]
    g.rotation.y = d.lacet
    tous.add(g)
  }
  return tous
}
