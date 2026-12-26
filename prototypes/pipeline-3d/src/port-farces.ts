// Les farces propres au port (lot F1 du chantier des farces, 22/12) : celles qui n'existent qu'une fois, donc pas
// encore communes (src/farces.ts, ANIMS : la deuxième fois, elles y iront). Les pages qui montent le décor du quai
// (tournee.ts, arrivee.ts) les passent à monterFarces(…, { anims: ANIMS_PORT }).
//   - peche   : la canne du bout du quai plie deux fois, se relève d'un coup, et remonte… une vieille botte, qui
//               pend un instant au bout du fil puis retombe dans l'eau (parties « fil » et « botte ») ;
//   - piquer  : la mouette qui plane au-dessus de l'eau pique, plouf, flotte un instant et remonte à sa place.
import { Vector3 } from 'three'
import { jaillir, jet, lisse, q, X, Y, Z, type Anim, type Jet } from './farces'

/** La hauteur de l'eau du port dans le repère du lieu (atelier/objets/quai.py, EAU ; le dessus de quai_mer). */
const EAU = -0.32

export const ANIMS_PORT: Record<string, Anim> = {
  /** La pêche à la botte. r : eau (-0,32), court (0,45 m : le fil quand la botte pend). */
  peche: {
    duree: 4.6, son: 'fiou',
    monter(f) {
      f.etat.jet = jet(f, 10, '#E6F4FA', 0.012, true)
      f.etat.jet2 = jet(f, 10, '#E6F4FA', 0.012, true)
      const b = f.partie('botte')
      if (b) b.racine.visible = false
    },
    image(f, u) {
      const canne = f.o, fil = f.partie('fil'), botte = f.partie('botte')
      if (!canne || !fil || !botte) return
      const fini = u >= 4.6
      // La canne : deux petites touches (elle plie vers l'eau), puis elle se relève d'un coup, et se repose.
      let a = 0
      if (!fini) {
        if (u < 0.9) a = 0.1 * Math.max(0, Math.sin(u * Math.PI * 2 / 0.45))
        else if (u < 1.2) a = -0.4 * lisse((u - 0.9) / 0.3)
        else if (u < 3.3) a = -0.4 + 0.03 * Math.sin((u - 1.2) * 9) * Math.exp(-(u - 1.2) * 2)
        else a = -0.4 * (1 - lisse((u - 3.3) / 0.8))
      }
      f.poser(canne, undefined, q(X, a))
      // Le fil reste droit (on défait le tour de la canne) et va jusqu'à l'eau ; la botte au bout, quand elle est sortie.
      canne.racine.updateMatrixWorld(true)
      const bout = f.ou.worldToLocal(fil.racine.getWorldPosition(new Vector3()))
      const eau = f.r('eau', EAU)
      const plonge = bout.y - eau + 0.08
      const sortie = !fini && u > 0.95 && u < 3.6 ? (u < 1.2 ? lisse((u - 0.95) / 0.25) : u < 3.3 ? 1 : 1 - lisse((u - 3.3) / 0.3)) : 0
      const long = plonge + (f.r('court', 0.45) - plonge) * sortie
      const droit = q(X, -a)
      f.poser(fil, undefined, droit)
      fil.racine.scale.set(1, Math.max(0.05, long), 1)
      const balance = sortie > 0.5 ? 0.25 * Math.sin((u - 1.2) * 5) * Math.exp(-(u - 1.2) * 0.8) : 0
      f.poser(botte, new Vector3(0, -long, 0).applyQuaternion(droit), droit.clone().multiply(q(Z, balance)).multiply(q(Y, 0.6 * Math.sin(u * 2))))
      // Sous l'eau, on ne la voit pas (la botte mesure 24 cm).
      botte.racine.visible = !fini && bout.y - long > eau - 0.05
      const ici = new Vector3(bout.x, eau, bout.z)
      jaillir(f.etat.jet as Jet, ici, u - 1.0, 0.8)
      jaillir(f.etat.jet2 as Jet, ici, u - 3.45, 0.8)
    },
  },
  /** La mouette qui pêche. Au repos, elle plane doucement sur place ; touchée, elle pique (vers +x, `loin` m),
   *  plonge, flotte un instant, et remonte. r : loin (0,8 m), eau (-0,32). */
  piquer: {
    duree: 4.2, son: 'plouf',
    toujours: () => true,
    monter(f) { f.etat.jet = jet(f, 12, '#E6F4FA', 0.014, true) },
    image(f, u, t) {
      const o = f.o
      if (!o) return
      const b = f.base(o), eau = f.r('eau', EAU)
      const plane = new Vector3(0.18 * Math.sin(t * 0.6), 0.06 * Math.sin(t * 1.3), 0.12 * Math.cos(t * 0.6))
      const devant = new Vector3(f.r('loin', 0.8), 0, 0).applyQuaternion(b.q)
      const bas = new Vector3(devant.x, eau + 0.03 - b.p.y, devant.z)
      let d = plane, r = q(Z, 0.12 * Math.sin(t * 0.6))
      if (u < 0.9) { const v = lisse(u / 0.9); d = plane.clone().multiplyScalar(1 - v).add(bas.clone().multiplyScalar(v)); d.y += 0.25 * Math.sin(v * Math.PI) * (1 - v); r = q(Z, -1.1 * Math.sin(v * Math.PI * 0.85)) }
      else if (u < 2.2) { d = bas.clone(); d.y += 0.015 * Math.sin((u - 0.9) * 7); r = q(Y, 0.4 * Math.sin((u - 0.9) * 3)) }
      else if (u < 3.6) { const v = lisse((u - 2.2) / 1.4); d = bas.clone().multiplyScalar(1 - v).add(plane.clone().multiplyScalar(v)); d.y += 0.3 * Math.sin(v * Math.PI); r = q(Z, 0.5 * Math.sin(v * Math.PI)) }
      else if (u < 4.2) { const v = lisse((u - 3.6) / 0.6); r = q(Z, 0.12 * Math.sin(t * 0.6) * v) }
      f.poser(o, d, r)
      jaillir(f.etat.jet as Jet, b.p.clone().add(bas).setY(eau), u - 0.9, 1)
    },
  },
}
