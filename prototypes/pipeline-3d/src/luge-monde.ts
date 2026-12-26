// Le monde de la descente en luge (22/12) : ciel, neige, forêt, ruisseau, prés, village et mer, la luge et ses traces.
// Le relief : src/luge-relief.ts ; la course (couloirs, bosses, sauts) : src/luge-course.ts. Rien ici ne connaît l'histoire.
// Deux ciels (`ciel`) : le jour, et le soir (la nuit tombe : le couchant sur la mer, les premières étoiles, les fenêtres du
// village allumées, la lanterne de la luge qui éclaire la piste). Le violet reste à l'histoire : bleu nuit, rose, orange.
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, Fog, Group, IcosahedronGeometry,
  InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Points, PointsMaterial, Quaternion, SphereGeometry, Vector3,
  type AmbientLight, type DirectionalLight, type HemisphereLight, type Sprite,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { foret, separerArbres, STYLE, ventArbres } from './arbres'
import { nature } from './details'
import { Eau, coulerTout } from './eau'
import { HaloLanterne, lueur } from './grande-lanterne'
import { COULOIR, LONGUEUR, RANGEES, RUISSEAU } from './luge-course'
import { ecartDe, hauteur, MER_Y, milieu, neige, NEIGE, piste, ruisseauX, SOMMET, teinte, VILLAGE } from './luge-relief'
import { hexton, ton } from './matieres'
import { bosquet, bruit, rochers, semer, surMaillage, terrain, touffes } from './relief'
import type { Rendu } from './rendu'
import type { Habitant } from './facades.textes'
import { Facades } from './peindre'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import { hasardEn } from './courbes'

/** Les maisons du village, autour de sa place : [modèle, x, z (depuis la place), tournée de]. */
/** Celles qu'on reconnaît d'en haut : repeintes par l'enfant (jeu annexe 4), elles le sont ici aussi (src/peindre.ts). */
const CHEZ: Record<string, Habitant> = { 'maison.0': 'mila', 'maison.1': 'lucien', 'maison.2': 'hector', 'maison.4': 'milo', 'maison.8': 'lucie' }
const MAISONS: [string, number, number, number][] = [
  ['rue_maison_a', -15, 5, 0.35], ['rue_maison_b', -8.5, -3, 0.12], ['rue_maison_c', -1, -6, 0], ['place_poste', 7, -4, -0.15], ['rue_maison_a', 14.5, 2, -0.4],
  ['rue_maison_c', -22, -5, 0.5], ['rue_maison_b', 21, -5, -0.3], ['rue_maison_a', 4, -15, 0.1], ['rue_maison_b', -12, -14, 0.2],
]
export type Ciel = 'jour' | 'soir'
interface Teintes { haut: string; milieu: string; bas: string; soleil: string; force: number; dessus: string; dessous: string; hemi: number; ambiante: number; brume: [number, number]; mer: string }
const CIELS: Record<Ciel, Teintes> = {
  jour: { haut: '#5E9FCF', milieu: '#A8D2EA', bas: '#E4F0F2', soleil: '#FFF0D4', force: 2.3, dessus: '#E8F4FF', dessous: '#B8B59E', hemi: 1.0, ambiante: 0.2, brume: [90, 620], mer: '#4F8FB2' },
  soir: { haut: '#1D2F5C', milieu: '#C9808E', bas: '#FFB673', soleil: '#FFA66B', force: 1.7, dessus: '#7F9BD6', dessous: '#8A6A62', hemi: 1.05, ambiante: 0.25, brume: [80, 640], mer: '#6A93B5' },
}
/** D'où vient la lumière : du large, un peu à gauche ; basse le soir. */
const SOLEIL: Record<Ciel, Vector3> = { jour: new Vector3(-14, 24, 6), soir: new Vector3(-17, 11, -13) }

interface MondeLuge {
  T: Tableau
  luge: Objet
  ciel(c: Ciel): void
  /** La neige (ou l'herbe) qui jaillit de la luge. */
  gerbe(p: Vector3, n: number, force: number): void
  /** La trace des patins, jusqu'ici. */
  tracer(p: Vector3, droite: Vector3, pose: boolean): void
  effacer(): void
  image(t: number, dt: number, ou: Vector3): void
}

function teinter(g: BufferGeometry, c: Color): BufferGeometry {
  const p = g.index ? g.toNonIndexed() : g, n = p.attributes.position.count, col = new Float32Array(n * 3)
  p.deleteAttribute('uv')
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3)
  p.setAttribute('color', new BufferAttribute(col, 3))
  return p
}
/** Un sapin chargé de neige, à facettes : un tronc, quatre étages, une épaisseur de neige sur chacun. */
function sapinNeige(k: number): BufferGeometry {
  const p: BufferGeometry[] = [teinter(new CylinderGeometry(0.07, 0.1, 0.5, 5).translate(0, 0.25, 0), ton('bois', 1))]
  for (let i = 0; i < 4; i++) {
    const r = 0.85 - i * 0.18, y = 0.35 + i * 0.52, dx = (hasardEn(i, k) - 0.5) * 0.08, tour = hasardEn(i, k + 3) * 6
    p.push(teinter(new ConeGeometry(r, 0.85, 8).rotateY(tour).translate(dx, y + 0.42, 0), ton('sapin', 0.8 + i * 0.4)))
    // la neige couvre l'étage presque jusqu'au bord, plus bas d'un côté que de l'autre
    p.push(teinter(new ConeGeometry(r * 0.93, 0.8, 7).rotateX((hasardEn(i, k + 11) - 0.5) * 0.22).rotateZ((hasardEn(i, k + 13) - 0.5) * 0.22).rotateY(tour + 0.4).translate(dx, y + 0.53, 0), ton('neige', 2.1 + i * 0.3)))
  }
  const g = mergeGeometries(p)
  g.computeVertexNormals()
  return g
}

/** Monte la descente : Plume est dans `T.persos`, la luge et le décor dans le monde. */
export async function monterLuge(R: Rendu, res: Ressources, png: (c: string) => string): Promise<MondeLuge> {
  R.camera.far = 1500
  R.camera.updateProjectionMatrix()
  const def = {
    nom: 'luge', objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [0, 0], lacet: Math.PI }], jeu: 0.002,
    meubles: [
      { id: 'luge', objet: 'luge', en: [0, 0] }, { id: 'lanterne', objet: 'halte_lanterne', en: [0, 0] },
      ...MAISONS.map(([objet, x, z, lacet], i) => ({ id: `maison.${i}`, objet, en: [VILLAGE.x + x, VILLAGE.z + z], lacet })),
    ],
  } as unknown as DefTableau
  const T = await Tableau.monter(def, res)
  const M = (id: string) => { const o = T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
  await R.habiller(T, png)
  await new Facades().monter(T, CHEZ, (f) => R.image(png(`objets/${f}`)))
  const groupe = new Group()
  groupe.name = 'luge.monde'
  R.monde.add(groupe)

  // ─── Le terrain : fin le long de la piste, moyen autour, large jusqu'aux montagnes et à la mer ─────────────
  const FIN = { x0: -22, x1: 22, z0: -(LONGUEUR + 24), z1: 24, pas: 0.5 }
  const MOYEN = { x0: -100, x1: 110, z0: -480, z1: 60, pas: 2.5, trou: [-20, 20, -(LONGUEUR + 22), 22] as [number, number, number, number] }
  const LARGE = { x0: -460, x1: 460, z0: -640, z1: 340, pas: 10, trou: [-94, 104, -474, 54] as [number, number, number, number] }
  for (const z of [FIN, MOYEN, LARGE]) groupe.add(terrain(hauteur, teinte, z))
  const hFin = surMaillage(hauteur, FIN), hMoyen = surMaillage(hauteur, MOYEN), hLarge = surMaillage(hauteur, LARGE)
  const dans = (x: number, z: number, b: { x0: number; x1: number; z0: number; z1: number }, m: number) => x > b.x0 + m && x < b.x1 - m && z > b.z0 + m && z < b.z1 - m
  const dessine = (x: number, z: number) => (dans(x, z, FIN, 2) ? hFin(x, z) : dans(x, z, MOYEN, 6) ? hMoyen(x, z) : hLarge(x, z))
  const mer = new Mesh(new PlaneGeometry(3200, 3200), new MeshStandardMaterial({ color: '#4F8FB2', roughness: 0.4, fog: false }))
  mer.rotation.x = -Math.PI / 2
  mer.position.set(0, MER_Y, -300)
  groupe.add(mer)

  // ─── Le ruisseau qui traverse, et ses pierres ─────────────────────────────────────────────────────────────
  const eaux: Eau[] = []
  {
    const pts: Vector3[] = []
    for (let x = milieu(RUISSEAU) - 21; x <= milieu(RUISSEAU) + 21; x += 0.7) { const z = -(RUISSEAU + ruisseauX(x)); if (Math.abs(x) < 21) pts.push(new Vector3(x, hauteur(x, z) + 0.5, z)) }
    eaux.push(new Eau(pts, { largeur: 3.4, vitesse: 1.1, motif: 0.9, couleur: hexton('eau', 2) }))
  }
  for (const e of eaux) groupe.add(e.mesh)

  // ─── Les bosses : de neige en haut, des buttes d'herbe fleuries en bas ────────────────────────────────────
  {
    const boule = new IcosahedronGeometry(1, 2), pos = boule.attributes.position
    for (let i = 0; i < pos.count; i++) { const k = 0.93 + 0.12 * bruit(pos.getX(i) * 3 + 7, pos.getZ(i) * 3 + pos.getY(i) * 2, 1.5); pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k) }
    boule.computeVertexNormals()
    const toutes = RANGEES.flatMap(([u, pris]) => pris.map((c) => ({ u, c })))
    const m = new InstancedMesh(boule, new MeshStandardMaterial({ color: '#FFFFFF', flatShading: true, roughness: 0.85 }), toutes.length * 3)
    const X = new Matrix4(), q = new Quaternion(), Y = new Vector3(0, 1, 0)
    toutes.forEach(({ u, c }, i) => {
      const p = piste(u + 0.3, c * COULOIR), deNeige = u < NEIGE
      for (let j = 0; j < 3; j++) {
        const [dx, dz, r] = [[0, 0, 0.62], [0.34, 0.14, 0.34], [-0.36, 0.05, 0.3]][j]
        q.setFromAxisAngle(Y, hasardEn(i, j) * 6.28)
        X.compose(new Vector3(p.x + dx, p.y - 0.04, p.z + dz), q, new Vector3(r, r * 0.78, r * 0.9))
        m.setMatrixAt(i * 3 + j, X)
        m.setColorAt(i * 3 + j, deNeige ? ton('neige', 3 - j * 0.4) : ton('herbe', 0.5 + j * 0.5))
      }
    })
    m.castShadow = m.receiveShadow = true
    groupe.add(m)
    // de petites fleurs sur les buttes d'herbe
    const fleur = new DodecahedronGeometry(0.055, 0), vertes = toutes.filter((b) => b.u > NEIGE)
    const f = new InstancedMesh(fleur, new MeshStandardMaterial({ color: '#FFFFFF', flatShading: true }), vertes.length * 9)
    vertes.forEach(({ u, c }, i) => {
      const p = piste(u + 0.3, c * COULOIR)
      for (let j = 0; j < 9; j++) {
        const a = hasardEn(i, j + 20) * 6.28, r = 0.15 + hasardEn(i, j + 40) * 0.36
        X.compose(new Vector3(p.x + Math.cos(a) * r, p.y - 0.04 + 0.49 * Math.sqrt(1 - (r / 0.64) ** 2), p.z + Math.sin(a) * r), q.identity(), new Vector3(1, 0.7, 1))
        f.setMatrixAt(i * 9 + j, X)
        f.setColorAt(i * 9 + j, ton('fleur', j % 4))
      }
    })
    groupe.add(f)
  }

  // ─── La forêt : des sapins chargés de neige, puis les arbres des prés ─────────────────────────────────────
  const surRuisseau = (x: number, z: number, m: number) => Math.abs(-z - RUISSEAU - ruisseauX(x)) < 2 + m
  const village = (x: number, z: number) => Math.hypot((x - VILLAGE.x) / 34, (z - VILLAGE.z) / 24) < 1
  /** Libre pour ce qui est haut : hors de la piste ; à droite on garde des trouées sur la vallée. */
  const libre = (x: number, z: number, m: number) => { const e = ecartDe(x, z); return Math.abs(e) > m && !surRuisseau(x, z, 1) && !village(x, z) && !(e > 0 && bruit(4, z, 26) > 0.52 && e < 30) }
  {
    const liste = [
      ...semer(230, -40, 42, -NEIGE - 14, 30, (x, z) => neige(x, z) > 0.5 && libre(x, z, 5.4), 3),
      ...semer(260, -98, 60, -NEIGE - 14, 50, (x, z) => neige(x, z) > 0.5 && libre(x, z, 16), 5),
    ]
    const X = new Matrix4(), q = new Quaternion(), Y = new Vector3(0, 1, 0)
    for (let k = 0; k < 3; k++) {
      const l = liste.filter((_, i) => i % 3 === k), m = new InstancedMesh(sapinNeige(k), new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }), l.length)
      l.forEach(([x, z], i) => {
        const e = 1.1 + hasardEn(i, k + 9) * 1.2
        q.setFromAxisAngle(Y, hasardEn(i, k) * 6.28)
        m.setMatrixAt(i, X.compose(new Vector3(x, dessine(x, z) - 0.12, z), q, new Vector3(e, e * (0.95 + hasardEn(i, k + 5) * 0.35), e)))
      })
      m.userData.arbre = 'neige'
      m.castShadow = true
      m.receiveShadow = true
      groupe.add(m)
    }
  }
  const pre = (x: number, z: number) => neige(x, z) < 0.5 && -z < LONGUEUR + 56
  groupe.add(foret(STYLE, [
    ...semer(46, -40, 42, -LONGUEUR - 30, -NEIGE, (x, z) => pre(x, z) && libre(x, z, 6 + 16 * (-z > LONGUEUR - 14 ? 1 : 0)), 7).map(([x, z], i) => [i % 3 ? 'sapin' : 'feuillu', x, z, 2.4 + hasardEn(i, 1) * 1.6] as ['sapin' | 'feuillu', number, number, number]),
    ...([[-13, 9], [11, 8], [19, 11], [-25, 6]] as const).map(([x, z], i) => ['feuillu', VILLAGE.x + x, VILLAGE.z + z, 2.6 + i * 0.2] as ['feuillu', number, number, number]),
  ], dessine))
  const boisee = (x: number, z: number) => { const y = hauteur(x, z); return y > MER_Y + 3 && y < 74 && Math.abs(ecartDe(x, z)) > 24 && !village(x, z) && bruit(x, z, 34) > 0.42 }
  groupe.add(bosquet(semer(1500, -330, 300, -460, 200, (x, z) => boisee(x, z) && neige(x, z) < 0.5, 13).map(([x, z], i) => [x, z, 2.2 + (i % 7) * 0.35]), dessine, hexton('sapin', 1.6)))
  groupe.add(bosquet(semer(900, -330, 300, -NEIGE, 200, (x, z) => boisee(x, z) && neige(x, z) > 0.5 && Math.abs(x) > 40, 14).map(([x, z], i) => [x, z, 2.2 + (i % 7) * 0.35]), dessine, '#A9BDC4'))
  groupe.add(rochers(semer(70, -40, 40, -LONGUEUR, 20, (x, z) => libre(x, z, 5), 8).map(([x, z], i) => [x, z, 0.35 + (i % 5) * 0.22]), dessine, hexton('pierre', 2)))
  groupe.add(rochers(semer(34, -20, 20, -RUISSEAU - 6, -RUISSEAU + 6, (x, z) => surRuisseau(x, z, 0.2) && Math.abs(ecartDe(x, z)) > 3.6, 9).map(([x, z], i) => [x, z, 0.2 + (i % 4) * 0.12]), dessine, hexton('pierre', 2.2)))
  const bord = (x: number, z: number, m: number) => pre(x, z) && Math.abs(ecartDe(x, z)) > m && !surRuisseau(x, z, 0) && !village(x, z)
  groupe.add(touffes(semer(900, -18, 18, -LONGUEUR - 20, -NEIGE, (x, z) => bord(x, z, 2.9), 33).map(([x, z], i) => [x, z, 1 + (i % 5) * 0.2]), dessine, [1.4, 2, 1.1, 2.6].map((k) => hexton('herbe', k))))
  const T3 = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
  groupe.add(nature({
    arbustes: T3(semer(110, -20, 20, -LONGUEUR - 20, -NEIGE - 4, (x, z) => bord(x, z, 4.4), 41), (i) => 0.6 + (i % 6) * 0.14),
    fleurettes: T3(semer(420, -18, 18, -LONGUEUR - 20, -NEIGE - 4, (x, z) => bord(x, z, 2.7), 45), (i) => 1.1 + (i % 4) * 0.25),
  }, dessine))

  // ─── Le village, ses fenêtres, la Grande Lanterne au-dessus ───────────────────────────────────────────────
  const fenetres: Sprite[] = []
  MAISONS.forEach(([, x, z, lacet], i) => {
    const o = M(`maison.${i}`), X = VILLAGE.x + x, Z = VILLAGE.z + z, GRAND = 1.5
    o.position.set(X, Math.min(...[-2, 2].flatMap((a) => [-2, 2].map((b) => dessine(X + a, Z + b)))) - 0.05, Z)
    o.racine.scale.setScalar(GRAND)
    for (const [dx, dy] of [[-1, 1.1], [0.9, 1.1], [0.1, 2.5]]) {
      const l = lueur('#FFC267')
      l.position.set(X + GRAND * (dx * Math.cos(lacet) + 1.9 * Math.sin(lacet)), o.position.y + GRAND * dy, Z + GRAND * (1.9 * Math.cos(lacet) - dx * Math.sin(lacet)))
      l.scale.setScalar(1.3)
      l.material.opacity = 0.85
      groupe.add(l)
      fenetres.push(l)
    }
  })
  const lanterne = M('lanterne')
  lanterne.position.set(SOMMET.x, dessine(SOMMET.x, SOMMET.z) - 0.8, SOMMET.z)
  lanterne.racine.scale.setScalar(2.4)
  const grande = new HaloLanterne(lanterne, 14)
  groupe.add(grande.halo, grande.feu)

  // ─── Le ciel : un dégradé, les étoiles, le soleil couchant et son chemin sur la mer ───────────────────────
  const dome = new Mesh(new SphereGeometry(1200, 24, 24), new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false }))
  dome.renderOrder = -10
  const pos = dome.geometry.attributes.position
  dome.geometry.setAttribute('color', new BufferAttribute(new Float32Array(pos.count * 3), 3))
  const etoiles = (() => {
    const n = 420, p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { const a = hasardEn(i, 1) * 6.283, y = 0.22 + 0.76 * hasardEn(i, 2), r = Math.sqrt(1 - y * y); p.set([Math.cos(a) * r * 1100, y * 1100, Math.sin(a) * r * 1100], i * 3) }
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(p, 3))
    return new Points(g, new PointsMaterial({ color: '#FFF6DC', size: 2.6, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false }))
  })()
  etoiles.renderOrder = -9
  const astre = lueur('#FFE0A0')
  astre.material.fog = false
  astre.position.set(-330, 40, -1080)
  astre.scale.setScalar(290)
  // son chemin de lumière sur l'eau
  const chemin = lueur('#FFD08A')
  const reflet = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: chemin.material.map, color: '#FF9E5E', transparent: true, opacity: 0.75, blending: AdditiveBlending, depthWrite: false, fog: false }))
  reflet.rotation.set(-Math.PI / 2, 0, Math.atan2(330, 1080))
  reflet.scale.set(170, 2000, 1)
  reflet.position.set(-330, MER_Y + 2.5, -1080)
  const voute = new Group()
  voute.add(dome, etoiles, astre, reflet)
  groupe.add(voute)

  // ─── Les lumières ──────────────────────────────────────────────────────────────────────────────────────
  let soleil!: DirectionalLight, hemi!: HemisphereLight, ambiante!: AmbientLight, appoint!: DirectionalLight
  R.monde.traverse((o) => {
    const l = o as DirectionalLight
    if (l.isDirectionalLight) { if (l.castShadow) soleil = l; else appoint = l } else if ((o as HemisphereLight).isHemisphereLight) hemi = o as HemisphereLight
    else if ((o as AmbientLight).isAmbientLight) ambiante = o as AmbientLight
  })
  Object.assign(soleil.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 90 })
  soleil.shadow.camera.updateProjectionMatrix()
  soleil.shadow.normalBias = 0.05
  R.monde.add(soleil.target)
  const luge = M('luge')
  const flamme = new PointLight('#FFC271', 0, 9, 1.4), halo = lueur('#FFC871')
  const acc = luge.fiche.accroches!.find((a) => a.nom === 'flamme')!.centre
  flamme.position.set(acc[0], acc[1] + 0.25, acc[2] + 0.35)
  halo.position.set(acc[0], acc[1], acc[2])
  halo.scale.setScalar(0.6)
  luge.racine.add(flamme, halo)
  let quel: Ciel = 'jour'
  function ciel(c: Ciel): void {
    quel = c
    const k = CIELS[c], haut = new Color(k.haut), mil = new Color(k.milieu), bas = new Color(k.bas), col = dome.geometry.attributes.color, x = new Color()
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 1200
      if (y < 0.16) x.copy(bas).lerp(mil, Math.max(0, y) / 0.16)
      else x.copy(mil).lerp(haut, Math.min(1, (y - 0.16) / 0.38))
      col.setXYZ(i, x.r, x.g, x.b)
    }
    col.needsUpdate = true
    R.monde.background = bas.clone()
    R.monde.fog = new Fog(bas.clone(), ...k.brume)
    soleil.color.set(k.soleil); soleil.intensity = k.force
    hemi.color.set(k.dessus); hemi.groundColor.set(k.dessous); hemi.intensity = k.hemi
    ambiante.intensity = k.ambiante
    appoint.intensity = c === 'soir' ? 0.35 : 0.5
    appoint.color.set(c === 'soir' ? '#8FA8E0' : '#FFF7EA')
    ;(mer.material as MeshStandardMaterial).color.set(k.mer)
    const nuit = c === 'soir'
    etoiles.visible = nuit
    for (const f of fenetres) f.visible = nuit
    astre.material.opacity = nuit ? 0.85 : 0.35
    reflet.material.opacity = nuit ? 0.8 : 0.25
    flamme.intensity = nuit ? 3 : 0
    halo.material.opacity = nuit ? 0.95 : 0.25
    grande.force = nuit ? 1.6 : 1
  }

  // ─── Les traces des patins : deux rubans qui s'allongent ─────────────────────────────────────────────────
  const N = 900, traces = new Float32Array(N * 12), gTraces = new BufferGeometry(), idx: number[] = []
  for (let i = 0; i < N - 1; i++) for (const s of [0, 2]) { const a = i * 4 + s, b = a + 4; idx.push(a, b, a + 1, a + 1, b, b + 1) }
  gTraces.setAttribute('position', new BufferAttribute(traces, 3))
  gTraces.setIndex(idx)
  const ruban = new Mesh(gTraces, new MeshBasicMaterial({ color: '#3D5570', transparent: true, opacity: 0.3, side: DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  ruban.frustumCulled = false
  groupe.add(ruban)
  let nTrace = 0
  const dernier = new Vector3(1e9, 0, 0)
  const effacer = () => { nTrace = 0; dernier.set(1e9, 0, 0); gTraces.setDrawRange(0, 0) }
  effacer()

  // ─── La poudre qui jaillit, les flocons qui flottent ─────────────────────────────────────────────────────
  const P = 260, grains = new InstancedMesh(new IcosahedronGeometry(1, 0), new MeshStandardMaterial({ color: '#FFFFFF', flatShading: true, roughness: 0.9 }), P)
  grains.frustumCulled = false
  const g = Array.from({ length: P }, () => ({ p: new Vector3(), v: new Vector3(), vie: 0, r: 0 }))
  for (let i = 0; i < P; i++) grains.setColorAt(i, new Color('#FFFFFF'))
  let suivant = 0
  groupe.add(grains)
  const F = 340, coin = new Float32Array(F * 3), gFlocons = new BufferGeometry()
  gFlocons.setAttribute('position', new BufferAttribute(coin, 3))
  const flocons = new Points(gFlocons, new PointsMaterial({ color: '#FFFFFF', map: (halo.material.map), size: 0.13, transparent: true, opacity: 0.9, depthWrite: false }))
  flocons.frustumCulled = false
  groupe.add(flocons)
  const boucle = (x: number, l: number) => ((x % l) + l) % l
  const X = new Matrix4(), q0 = new Quaternion(), e = new Vector3()
  separerArbres(groupe)          // tout est planté : aucun arbre dans un autre

  ciel('jour')
  return {
    T, luge, ciel, effacer,
    gerbe(p, n, force) {
      const blanc = neige(p.x, p.z) > 0.5
      for (let i = 0; i < n; i++) {
        const k = g[suivant]
        k.p.copy(p).add(e.set((Math.random() - 0.5) * 0.5, 0.05, (Math.random() - 0.5) * 0.5))
        k.v.set((Math.random() - 0.5) * 2.2 * force, (0.7 + Math.random() * 1.7) * force, (Math.random() - 0.7) * 1.6 * force)
        k.vie = 0.5 + Math.random() * 0.4
        k.r = 0.02 + Math.random() * 0.045
        grains.setColorAt(suivant, blanc ? ton('neige', 3) : ton('herbe', 1 + Math.random() * 2))
        suivant = (suivant + 1) % P
      }
      grains.instanceColor!.needsUpdate = true
    },
    tracer(p, droite, pose) {
      if (nTrace >= N || p.distanceTo(dernier) < 0.4) return
      dernier.copy(p)
      ;[-0.215, -0.165, 0.165, 0.215].forEach((d, j) => {
        const x = p.x + droite.x * d, z = p.z + droite.z * d
        traces.set([x, pose ? dessine(x, z) + 0.015 : -50, z], nTrace * 12 + j * 3)          // en l'air : pas de trace
      })
      nTrace++
      gTraces.attributes.position.needsUpdate = true
      gTraces.setDrawRange(0, Math.max(0, nTrace - 1) * 12)
    },
    image(t, dt, ou) {
      coulerTout(eaux, t)
      ventArbres(t)
      grande.image(t)
      voute.position.set(ou.x, 0, ou.z)
      soleil.position.copy(ou).add(e.copy(SOLEIL[quel]).multiplyScalar(1.6))
      soleil.target.position.copy(ou)
      soleil.target.updateMatrixWorld()
      etoiles.material.opacity = 0.75 + 0.2 * Math.sin(t * 2.1)
      if (quel === 'soir') { const k = 1 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23); flamme.intensity = 3 * k; halo.scale.setScalar(0.6 * k) }
      g.forEach((k, i) => {
        if (k.vie > 0) { k.vie -= dt; k.v.y -= 4.5 * dt; k.p.addScaledVector(k.v, dt) }
        const r = k.vie > 0 ? k.r * Math.min(1, k.vie * 4) : 0
        grains.setMatrixAt(i, X.compose(k.p, q0, e.set(r, r, r)))
      })
      grains.instanceMatrix.needsUpdate = true
      flocons.visible = -ou.z < NEIGE + 4
      if (flocons.visible) {
        for (let i = 0; i < F; i++) {
          coin[i * 3] = ou.x - 11 + boucle(hasardEn(i, 1) * 22 + Math.sin(t * 0.6 + i) * 0.5 - ou.x, 22)
          coin[i * 3 + 1] = ou.y - 2 + boucle(hasardEn(i, 2) * 10 - t * (0.35 + hasardEn(i, 4) * 0.3) - ou.y, 10)
          coin[i * 3 + 2] = ou.z - 17 + boucle(hasardEn(i, 3) * 24 - ou.z, 24)
        }
        gFlocons.attributes.position.needsUpdate = true
      }
    },
  }
}
