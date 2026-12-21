// Le grenier du moulin, pour le plaisir (demande de Jérémie, 21/12 : « dans un grenier normalement, il y a plein de
// choses […] n'oublie pas les animations cliquables juste pour le plaisir ») : ce qu'on touche fait une petite farce,
// puis revient à sa place. Rien ici ne touche au puzzle : la page n'appelle `toucher` que si le doigt n'a rien trouvé
// du puzzle (morceaux, cases, trappe), et rien ne brille au repos (à la souris, ce qu'on survole s'éclaire un peu,
// comme le reste : règle de Jérémie du 21/12, 13 h 55). Les objets sont ceux de l'atelier (atelier/objets/
// _grenier_bazar.py), posés par scene/grenier.decor.json ; leurs ids :
//   araignee (son fil est tiré ici), chauve-souris (+ aile.g, aile.d), cheval, coffre (+ couvercle, diable), sac,
//   toupie, lanterne, cube.1 à cube.4 (une tour : on en touche un, toute la tour tombe et se remonte).
// Et, sans toucher : la poussière qui danse dans le rayon de jour de la lucarne.
// Même façon de faire que l'aire de jeux de la rue (village.ts) : « depuis quand on l'a touché » → une pose.
import { AdditiveBlending, Box3, BufferAttribute, BufferGeometry, CylinderGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Points, PointsMaterial, Quaternion, SphereGeometry, Vector3, type Object3D, type Raycaster } from 'three'
import type { Objet } from './tableau'

export interface Farces {
  /** Ce que le doigt touche (la plus petite chose gagne) : la farce part, et on rend son nom ; sinon null. */
  toucher(rayon: Raycaster): string | null
  /** À la souris : ce qu'on survole s'éclaire légèrement (rend vrai si quelque chose est sous le curseur). */
  survoler(rayon: Raycaster | null): boolean
  /** Fait partir une farce par son nom (pour le robot et la page d'essai). */
  jouer(nom: string): void
  /** Les noms des farces, et le milieu de chacune dans le monde (pour le robot). */
  noms: string[]
  milieu(nom: string): Vector3
  /** Depuis quand chaque farce a été jouée (pour le robot) ; vide au départ. */
  jouees(): string[]
  image(t: number, dt: number): void
}

const lisse = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }
const Y = new Vector3(0, 1, 0), X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1)
const q = (axe: Vector3, a: number) => new Quaternion().setFromAxisAngle(axe, a)

/** Monte les farces du grenier. `M` : un meuble du décor par son id ; `ou` : le groupe du lieu (le fil de l'araignée,
 *  la farine, la poussière y vont). */
export function monterFarces(M: (id: string) => Objet | undefined, ou: Object3D): Farces {
  const depuis = new Map<string, number>()
  let horloge = 0
  /** Les farces : leur objet de prise (pour le doigt) et ce qui s'éclaire au survol. */
  const prises = new Map<string, Objet[]>()
  const ajouter = (nom: string, ids: string[]) => { const os = ids.map((i) => M(i)).filter((o): o is Objet => !!o); if (os.length) prises.set(nom, os) }
  ajouter('araignee', ['araignee'])
  ajouter('chauve-souris', ['chauve-souris'])
  ajouter('cheval', ['cheval'])
  ajouter('coffre', ['coffre', 'coffre.couvercle'])
  ajouter('sac', ['sac'])
  ajouter('toupie', ['toupie'])
  ajouter('lanterne', ['lanterne'])
  ajouter('cubes', ['cube.1', 'cube.2', 'cube.3', 'cube.4'])

  // Les poses de repos (position et tour), prises une fois le décor placé.
  const repos = new Map<Objet, { p: Vector3; q: Quaternion }>()
  const base = (o: Objet) => { let r = repos.get(o); if (!r) { r = { p: o.position.clone(), q: o.tour.clone() }; repos.set(o, r) } return r }
  for (const os of prises.values()) for (const o of os) base(o)
  for (const id of ['chauve-souris.aile.g', 'chauve-souris.aile.d', 'coffre.diable']) { const o = M(id); if (o) base(o) }

  // Les boîtes de prise, au repos (dans le monde) : la plus petite touchée gagne (le diable est rentré dans son coffre).
  M('coffre.diable')?.racine.scale.set(1, 0.08, 1)
  ou.updateMatrixWorld(true)
  const boites = new Map<string, Box3>()
  for (const [nom, os] of prises) {
    const b = new Box3()
    for (const o of os) b.union(new Box3().setFromObject(o.racine))
    b.expandByScalar(0.02)
    boites.set(nom, b)
  }
  const mats = new Map<string, MeshStandardMaterial[]>()
  for (const [nom, os] of prises) {
    const l: MeshStandardMaterial[] = []
    for (const o of os) o.racine.traverse((m) => { const x = (m as Mesh).material as MeshStandardMaterial | undefined; if (x && 'emissive' in x) l.push(x) })
    mats.set(nom, l)
  }
  let survolee: string | null = null

  // Le fil de l'araignée : un cylindre très fin, de l'entrait jusqu'à elle.
  const ar = M('araignee')
  const ancre = ar ? base(ar).p.clone().add(new Vector3(0, 0.085, 0)) : new Vector3()
  const fil = new Mesh(new CylinderGeometry(0.0012, 0.0012, 1, 4), new MeshBasicMaterial({ color: '#E8E6E0' }))
  if (ar) ou.add(fil)

  // Le nuage de farine : de petites boules blanches qui montent, gonflent et s'effacent.
  const FARINE = 16
  const farineMat = new MeshBasicMaterial({ color: '#FFFDF6', transparent: true, depthWrite: false, opacity: 0 })
  const flocons = Array.from({ length: FARINE }, (_, i) => {
    const m = new Mesh(new SphereGeometry(1, 8, 6), farineMat)
    m.visible = false
    ou.add(m)
    const a = (i / FARINE) * Math.PI * 2 * 2.618
    return { m, dir: new Vector3(Math.cos(a) * (0.3 + (i % 3) * 0.2), 1, Math.sin(a) * (0.3 + (i % 4) * 0.15)).normalize(), v: 0.25 + (i % 5) * 0.06, r: 0.018 + (i % 3) * 0.008 }
  })
  const sac = M('sac')
  const bouche = sac ? base(sac).p.clone().add(new Vector3(0, 0.3, 0)) : new Vector3()

  // La poussière dans le rayon de jour (de la lucarne vers la table) : des grains qui flottent, sans fin.
  const GRAINS = 70
  const pos = new Float32Array(GRAINS * 3)
  const graine = Array.from({ length: GRAINS }, (_, i) => [((i * 37) % 97) / 97, ((i * 53) % 89) / 89, ((i * 71) % 83) / 83, i * 1.7])
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  const poussiere = new Points(geo, new PointsMaterial({ color: '#FFE9B8', size: 0.008, transparent: true, opacity: 0.6, depthWrite: false, blending: AdditiveBlending }))
  poussiere.frustumCulled = false
  ou.add(poussiere)

  /** Pose un objet : son repos, déplacé de `d` (repère du lieu) et tourné de `r` (dans son propre repère). */
  const poser = (o: Objet | undefined, d?: Vector3, r?: Quaternion) => {
    if (!o) return
    const b = base(o)
    o.position.copy(b.p)
    if (d) o.position.add(d)
    o.tour.copy(b.q)
    if (r) o.tour.multiply(r)
  }
  const k = (nom: string) => { const d = depuis.get(nom); return d === undefined ? 99 : horloge - d }

  function image(t: number, dt: number): void {
    horloge += dt
    // L'araignée : se balance au bout de son fil ; touchée, elle descend d'un coup, gigote, puis remonte doucement.
    if (ar) {
      const u = k('araignee')
      let bas = 0
      if (u < 0.8) bas = 0.55 * lisse(u / 0.8) + 0.04 * Math.sin(u * 18) * Math.exp(-u * 3)
      else if (u < 2.2) bas = 0.55 + 0.03 * Math.sin((u - 0.8) * 6)
      else if (u < 4.6) bas = 0.55 * (1 - lisse((u - 2.2) / 2.4))
      const s = 0.04 * Math.sin(t * 0.9)
      poser(ar, new Vector3(Math.sin(s) * (0.085 + bas), -bas, 0), q(Y, u < 2.2 ? u * 3 : 0.3 * Math.sin(t * 0.7)))
      ar.racine.scale.set(1, 1, 1 + (u > 0.8 && u < 2.2 ? 0.12 * Math.sin(u * 30) : 0))
      const p = ar.position.clone().add(new Vector3(0, 0, 0))
      fil.position.copy(ancre).add(p).multiplyScalar(0.5)
      fil.scale.set(1, Math.max(0.001, ancre.distanceTo(p)), 1)
      fil.quaternion.setFromUnitVectors(Y, ancre.clone().sub(p).normalize())
    }
    // La chauve-souris : dort et respire ; touchée, elle déplie ses ailes, bat, fait un tour sur elle-même, se rendort.
    {
      const u = k('chauve-souris')
      const reveil = u < 3 ? Math.min(1, u / 0.25, (3 - u) / 0.5) : 0
      const bat = reveil * (0.9 + 0.5 * Math.sin(u * 22))
      poser(M('chauve-souris'), undefined, q(Y, u < 3 ? lisse(u / 2.6) * Math.PI * 2 : 0).multiply(q(Z, 0.04 * Math.sin(t * 0.8) + 0.15 * reveil * Math.sin(u * 5))))
      const cs = M('chauve-souris')
      if (cs) cs.racine.scale.set(1, 1 + 0.03 * Math.sin(t * 1.6), 1)
      poser(M('chauve-souris.aile.g'), undefined, q(Z, -bat * 1.3).multiply(q(Y, bat * 0.4)))
      poser(M('chauve-souris.aile.d'), undefined, q(Z, bat * 1.3).multiply(q(Y, -bat * 0.4)))
    }
    // Le cheval à bascule : immobile ; touché, il se balance sur ses patins et s'arrête peu à peu (il roule sur l'arc).
    {
      const o = M('cheval')
      if (o) {
        const u = k('cheval')
        const a = u < 7 ? 0.32 * Math.exp(-u * 0.55) * Math.sin(u * 4.2) : 0
        const R = (o.fiche as unknown as { rayon?: number }).rayon ?? 0.35
        // Rouler sans glisser : le centre de l'arc avance de R·a ; l'origine tourne autour de ce centre.
        const c = new Vector3(0, R, 0)
        const d = c.clone().add(new Vector3(0, 0, R * a)).sub(c.clone().applyQuaternion(q(X, a)))
        poser(o, d.applyQuaternion(base(o).q), q(X, a))
      }
    }
    // Le coffre : touché, le couvercle s'ouvre, le diable jaillit sur son ressort, rebondit, rentre ; le couvercle retombe.
    {
      const u = k('coffre')
      const ouvert = u < 0.25 ? lisse(u / 0.25) : u < 3.1 ? 1 : u < 3.5 ? 1 - lisse((u - 3.1) / 0.4) : 0
      poser(M('coffre.couvercle'), undefined, q(X, -1.9 * ouvert))
      const di = M('coffre.diable')
      if (di) {
        let s = 0.08
        if (u >= 0.15 && u < 2.6) s = 1 + 0.35 * Math.exp(-(u - 0.15) * 2.2) * Math.sin((u - 0.15) * 14) - 0.92 * Math.max(0, 1 - (u - 0.15) / 0.12)
        else if (u >= 2.6 && u < 3.0) s = 1 - 0.92 * lisse((u - 2.6) / 0.4)
        poser(di, undefined, q(Z, u > 0.15 && u < 2.6 ? 0.25 * Math.sin(u * 6) * Math.exp(-(u - 0.15)) : 0))
        di.racine.scale.set(1, Math.max(0.08, s), 1)
        di.racine.visible = ouvert > 0.05 || u < 0.15
        if (u >= 3.4) di.racine.visible = false
      }
    }
    // Le sac de farine : touché, il s'affaisse, et un nuage de farine sort par le haut.
    if (sac) {
      const u = k('sac')
      const pf = u < 0.6 ? Math.sin((u / 0.6) * Math.PI) : 0
      poser(sac)
      sac.racine.scale.set(1 + 0.08 * pf, 1 - 0.12 * pf, 1 + 0.08 * pf)
      farineMat.opacity = u < 2 ? 0.85 * Math.min(1, u / 0.1) * (1 - lisse((u - 0.4) / 1.6)) : 0
      for (const f of flocons) {
        f.m.visible = u < 2
        if (!f.m.visible) continue
        const w = Math.min(u, 2)
        f.m.position.copy(bouche).addScaledVector(f.dir, f.v * (1 - Math.exp(-w * 2.2)) / 0.9)
        f.m.position.y += 0.03 * w
        f.m.scale.setScalar(f.r * (1 + w * 1.6))
      }
    }
    // La toupie : couchée ; touchée, elle se redresse, tourne en faisant un petit rond, vacille, retombe sur le côté.
    {
      const o = M('toupie')
      if (o) {
        const u = k('toupie')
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
        poser(o, rond.applyQuaternion(base(o).q), q(Y, prec).multiply(q(Z, tilt)).multiply(q(Y, spin - prec)))
        // couchée, elle repose sur son flanc (le bas du cône touche le sol) : on la remonte un peu
        o.position.y += 0.03 * Math.min(1, tilt / couche)
      }
    }
    // La lanterne : à peine un balancement ; poussée, elle part en grands allers-retours qui s'amortissent.
    {
      const u = k('lanterne')
      const a = 0.03 * Math.sin(t * 0.7 + 1) + (u < 9 ? 0.45 * Math.exp(-u * 0.38) * Math.sin(u * 3.1) : 0)
      poser(M('lanterne'), undefined, q(X, a).multiply(q(Z, 0.4 * a * Math.sin(u * 1.3))))
    }
    // Les cubes : touchés, la tour s'écroule (chaque cube part en roulant), puis ils remontent un à un.
    {
      const u = k('cubes')
      const ECARTS = [[0.05, -0.12], [0.16, 0.06], [-0.05, 0.14], [0.12, -0.2]]
      for (let i = 0; i < 4; i++) {
        const o = M(`cube.${i + 1}`)
        if (!o) continue
        const [ex, ez] = ECARTS[i]
        const hb = base(o).p.y - (base(M('cube.1')!).p.y)
        let v = 0
        if (u < 0.7) v = lisse((u - i * 0.05) / 0.6)
        else if (u < 2.0) v = 1
        else { const deb = 2.0 + i * 0.45; v = 1 - lisse((u - deb) / 0.4) }
        const saut = u >= 2.0 && v > 0 && v < 1 ? Math.sin(v * Math.PI) * 0.12 : u < 0.7 ? Math.sin(v * Math.PI) * 0.05 * (i + 1) : 0
        const d = new Vector3(ex * v, -hb * v + saut, ez * v)
        poser(o, d, q(X, v * (1.5 + i) * Math.PI / 2).multiply(q(Z, v * i * 0.7)))
        o.position.y = Math.max(o.position.y, 0)
      }
    }
    // La poussière : des grains lents dans le rayon de jour (de la lucarne vers la table).
    for (let i = 0; i < GRAINS; i++) {
      const [a, b, c, ph] = graine[i]
      const s = (a + t * 0.015 + 0.02 * Math.sin(t * 0.3 + ph)) % 1
      pos[i * 3] = -1.25 + s * 1.15 + 0.03 * Math.sin(t * 0.5 + ph)
      pos[i * 3 + 1] = 0.95 - s * 0.55 + (b - 0.5) * 0.32 + 0.03 * Math.sin(t * 0.4 + ph * 2)
      pos[i * 3 + 2] = -0.88 + c * 0.6 + s * 0.12 + 0.02 * Math.cos(t * 0.45 + ph)
    }
    geo.attributes.position.needsUpdate = true
    // Le survol : un léger éclairage, sans pulser.
    for (const [nom, l] of mats) { const on = nom === survolee ? 0.16 : 0; for (const m of l) m.emissive.setRGB(on, on * 0.8, on * 0.2) }
  }

  const sous = (rayon: Raycaster): string | null => {
    let mieux: { v: number; nom: string } | null = null
    for (const [nom, b] of boites) {
      if (!rayon.ray.intersectsBox(b)) continue
      const s = b.getSize(new Vector3())
      const v = s.x * s.y * s.z
      if (!mieux || v < mieux.v) mieux = { v, nom }
    }
    return mieux?.nom ?? null
  }
  const jouer = (nom: string) => { if (k(nom) > 1.2 || !depuis.has(nom)) depuis.set(nom, horloge) }
  return {
    noms: [...prises.keys()],
    milieu: (nom) => boites.get(nom)!.getCenter(new Vector3()),
    jouees: () => [...depuis.keys()],
    toucher(rayon) { const n = sous(rayon); if (n) jouer(n); return n },
    survoler(rayon) { survolee = rayon ? sous(rayon) : null; return !!survolee },
    jouer,
    image,
  }
}
