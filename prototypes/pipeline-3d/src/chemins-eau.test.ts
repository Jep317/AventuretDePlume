// Jérémie, 24/12 : « il traverse le bloc de rocher et traverse le ruisseau comme ça ? ». Aucun chemin des lieux de la
// montée ne passe les pieds dans l'eau : là où il croise un ruisseau, il y a de quoi marcher au-dessus.
import { describe, expect, it } from 'vitest'
import * as A from './alpage-relief'
import * as H from './halte-relief'
import * as M from './murmures-relief'
import ALPAGE from '../scene/alpage.lieu.json'
import HALTE from '../scene/halte.lieu.json'
import LISIERE from '../scene/lisiere.lieu.json'
import MURMURES from '../scene/murmures.lieu.json'

type P2 = [number, number]
const ruisseauHalte = { l: H.RUISSEAU, demi: H.LARGEUR_RUISSEAU / 2, niveau: H.niveauRuisseau }
// (le ponceau de la voie, à l'ouest de la halte, a son propre ouvrage : x < -6 n'est pas regardé ici)
const LIEUX = [
  { nom: 'halte', lieu: HALTE, sol: H.solDeLaHalte, eau: ruisseauHalte },
  { nom: 'lisière', lieu: LISIERE, sol: H.solDeLaHalte, eau: ruisseauHalte },
  { nom: 'forêt', lieu: MURMURES, sol: M.solDesMurmures, eau: { l: M.RUISSEAU, demi: M.LARGEUR_RUISSEAU / 2, niveau: M.niveauRuisseau } },
  { nom: 'alpage', lieu: ALPAGE, sol: A.solDeLAlpage, eau: { l: A.RUISSEAU_BAS, demi: 0.27, niveau: () => A.GUE.y - 0.08 } },
]
describe('les chemins de la montée', () => {
  for (const { nom, lieu, sol, eau } of LIEUX) it(`${nom} : jamais les pieds dans le ruisseau`, () => {
    let passages = 0
    for (const t of lieu.touchables as { vers?: string; chemin?: number[][] }[]) {
      const c = (t.chemin ?? []) as P2[]
      for (let i = 0; i + 1 < c.length; i++) for (let k = 0; k <= 1; k += 0.02) {
        const x = c[i][0] + (c[i + 1][0] - c[i][0]) * k, z = c[i][1] + (c[i + 1][1] - c[i][1]) * k
        const [d, s] = H.distLigne(x, z, eau.l)
        if (d > eau.demi || (nom === 'halte' && x < -6)) continue
        passages++
        expect(sol(x, z), `${nom} → ${t.vers} en ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeGreaterThan(eau.niveau(s) + 0.05)
      }
    }
    expect(passages).toBeGreaterThan(0)
  })
  it('le sentier de la forêt passe loin du grand chêne et des rochers des grottes', () => {
    const c = LISIERE.touchables.find((t) => t.vers === 'foret.murmures')!.chemin as P2[]
    expect(H.distLigne(12.2, -6.8, c)[0]).toBeGreaterThan(1.5)
    expect(H.distLigne(15.3, -6.6, c)[0]).toBeGreaterThan(3.5)
  })
})
