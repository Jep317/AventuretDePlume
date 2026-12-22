// Le grenier du moulin, pour le plaisir (demande de Jérémie, 21/12 : « dans un grenier normalement, il y a plein de
// choses […] n'oublie pas les animations cliquables juste pour le plaisir ») : ce qu'on touche fait une petite farce,
// puis revient à sa place. Depuis le lot F0 (22/12), les farces sont déclarées dans scene/grenier.decor.json
// (« farces ») et montées par le module commun src/farces.ts (règles, verrou, survol, petits bruits) ; le cheval
// (basculer), le coffre (diable), le sac (nuage) et la lanterne (balancer) y sont devenus des animations communes.
// Restent ici les animations propres au grenier : l'araignée au bout de son fil, la chauve-souris, la toupie, la tour
// de cubes ; et, sans toucher, la poussière qui danse dans le rayon de jour de la lucarne.
// Rien ici ne touche au puzzle : la page n'appelle `toucher` que si le doigt n'a rien trouvé du puzzle.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CylinderGeometry, Mesh, MeshBasicMaterial, Points, PointsMaterial, Vector3, type Object3D } from 'three'
import decorGrenier from '../scene/grenier.decor.json'
import { lireFarces, lisse, monterFarces, q, X, Y, Z, type Anim, type Farces } from './farces'
import type { Objet } from './tableau'

export type { Farces } from './farces'

const toujours = () => true

/** Les animations propres au grenier. */
const ANIMS_GRENIER: Record<string, Anim> = {
  // L'araignée : se balance au bout de son fil ; touchée, elle descend d'un coup, gigote, puis remonte doucement.
  araignee: {
    duree: 4.6, toujours,
    monter(f) {
      const ar = f.o
      const ancre = ar ? f.base(ar).p.clone().add(new Vector3(0, 0.085, 0)) : new Vector3()
      const fil = new Mesh(new CylinderGeometry(0.0012, 0.0012, 1, 4), new MeshBasicMaterial({ color: '#E8E6E0' }))
      if (ar) f.ou.add(fil)
      Object.assign(f.etat, { ancre, fil })
    },
    image(f, u, t) {
      const ar = f.o
      if (!ar) return
      const { ancre, fil } = f.etat as { ancre: Vector3; fil: Mesh }
      let bas = 0
      if (u < 0.8) bas = 0.55 * lisse(u / 0.8) + 0.04 * Math.sin(u * 18) * Math.exp(-u * 3)
      else if (u < 2.2) bas = 0.55 + 0.03 * Math.sin((u - 0.8) * 6)
      else if (u < 4.6) bas = 0.55 * (1 - lisse((u - 2.2) / 2.4))
      const s = 0.04 * Math.sin(t * 0.9)
      f.poser(ar, new Vector3(Math.sin(s) * (0.085 + bas), -bas, 0), q(Y, u < 2.2 ? u * 3 : 0.3 * Math.sin(t * 0.7)))
      ar.racine.scale.set(1, 1, 1 + (u > 0.8 && u < 2.2 ? 0.12 * Math.sin(u * 30) : 0))
      const p = ar.position.clone()
      fil.position.copy(ancre).add(p).multiplyScalar(0.5)
      fil.scale.set(1, Math.max(0.001, ancre.distanceTo(p)), 1)
      fil.quaternion.setFromUnitVectors(Y, ancre.clone().sub(p).normalize())
    },
  },
  // La chauve-souris : dort et respire ; touchée, elle déplie ses ailes, bat, fait un tour sur elle-même, se rendort.
  'chauve-souris': {
    duree: 3, toujours,
    image(f, u, t) {
      const reveil = u < 3 ? Math.min(1, u / 0.25, (3 - u) / 0.5) : 0
      const bat = reveil * (0.9 + 0.5 * Math.sin(u * 22))
      f.poser(f.o, undefined, q(Y, u < 3 ? lisse(u / 2.6) * Math.PI * 2 : 0).multiply(q(Z, 0.04 * Math.sin(t * 0.8) + 0.15 * reveil * Math.sin(u * 5))))
      f.o?.racine.scale.set(1, 1 + 0.03 * Math.sin(t * 1.6), 1)
      f.poser(f.partie('aile.g'), undefined, q(Z, -bat * 1.3).multiply(q(Y, bat * 0.4)))
      f.poser(f.partie('aile.d'), undefined, q(Z, bat * 1.3).multiply(q(Y, -bat * 0.4)))
    },
  },
  // La toupie : couchée ; touchée, elle se redresse, tourne en faisant un petit rond, vacille, retombe sur le côté.
  toupie: {
    duree: 4.7, toujours,
    image(f, u) {
      const o = f.o
      if (!o) return
      const couche = 1.25
      let tilt = couche, spin = 0, rond = new Vector3()
      if (u < 0.3) tilt = couche * (1 - lisse(u / 0.3))
      else if (u < 4.2) {
        const w = u - 0.3
        tilt = 0.05 + 0.3 * lisse((w - 2.6) / 1.3)
        spin = w * 28 - w * w * 2.5
        const a = (w / 3.9) * Math.PI * 2
        rond = new Vector3(Math.sin(a) * 0.1, 0, (1 - Math.cos(a)) * 0.07)
      } else if (u < 4.7) tilt = 0.35 + (couche - 0.35) * lisse((u - 4.2) / 0.5)
      const prec = u < 4.2 ? u * 9 : 0.4
      f.poser(o, rond.applyQuaternion(f.base(o).q), q(Y, prec).multiply(q(Z, tilt)).multiply(q(Y, spin - prec)))
      // couchée, elle repose sur son flanc (le bas du cône touche le sol) : on la remonte un peu
      o.position.y += 0.03 * Math.min(1, tilt / couche)
    },
  },
  // Les cubes : touchés, la tour s'écroule (chaque cube part en roulant), puis ils remontent un à un.
  cubes: {
    duree: 3.8,
    image(f, u) {
      const ECARTS = [[0.05, -0.12], [0.16, 0.06], [-0.05, 0.14], [0.12, -0.2]]
      const bas = f.partie('cube.1')
      if (!bas) return
      for (let i = 0; i < 4; i++) {
        const o = f.partie(`cube.${i + 1}`)
        if (!o) continue
        const [ex, ez] = ECARTS[i]
        const hb = f.base(o).p.y - f.base(bas).p.y
        let v = 0
        if (u < 0.7) v = lisse((u - i * 0.05) / 0.6)
        else if (u < 2.0) v = 1
        else { const deb = 2.0 + i * 0.45; v = 1 - lisse((u - deb) / 0.4) }
        const saut = u >= 2.0 && v > 0 && v < 1 ? Math.sin(v * Math.PI) * 0.12 : u < 0.7 ? Math.sin(v * Math.PI) * 0.05 * (i + 1) : 0
        f.poser(o, new Vector3(ex * v, -hb * v + saut, ez * v), q(X, v * (1.5 + i) * Math.PI / 2).multiply(q(Z, v * i * 0.7)))
        o.position.y = Math.max(o.position.y, 0)
      }
    },
  },
}

/** Monte les farces du grenier. `M` : un meuble du décor par son id ; `ou` : le groupe du lieu. */
export function monterFarcesGrenier(M: (id: string) => Objet | undefined, ou: Object3D): Farces {
  // La poussière dans le rayon de jour (de la lucarne vers la table) : des grains qui flottent, sans fin.
  const GRAINS = 70
  const pos = new Float32Array(GRAINS * 3)
  const graine = Array.from({ length: GRAINS }, (_, i) => [((i * 37) % 97) / 97, ((i * 53) % 89) / 89, ((i * 71) % 83) / 83, i * 1.7])
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  const poussiere = new Points(geo, new PointsMaterial({ color: '#FFE9B8', size: 0.008, transparent: true, opacity: 0.6, depthWrite: false, blending: AdditiveBlending }))
  poussiere.frustumCulled = false
  ou.add(poussiere)
  return monterFarces(M, ou, lireFarces(decorGrenier), {
    anims: ANIMS_GRENIER,
    ambiance(t) {
      for (let i = 0; i < GRAINS; i++) {
        const [a, b, c, ph] = graine[i]
        const s = (a + t * 0.015 + 0.02 * Math.sin(t * 0.3 + ph)) % 1
        pos[i * 3] = -1.25 + s * 1.15 + 0.03 * Math.sin(t * 0.5 + ph)
        pos[i * 3 + 1] = 0.95 - s * 0.55 + (b - 0.5) * 0.32 + 0.03 * Math.sin(t * 0.4 + ph * 2)
        pos[i * 3 + 2] = -0.88 + c * 0.6 + s * 0.12 + 0.02 * Math.cos(t * 0.45 + ph)
      }
      geo.attributes.position.needsUpdate = true
    },
  })
}
