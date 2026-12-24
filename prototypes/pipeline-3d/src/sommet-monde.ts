// Le sommet de la fête (lot FD1, 24/12) : ce que la page d'essai (sommet.ts) et plus tard la page jouable (lots JF) posent autour
// des meubles du décor (scene/sommet.decor.json). Le plateau à l'échelle 1 (sommet-relief.ts) ; en dessous, l'île ENTIÈRE, celle de
// la traversée (monterIle, à l'échelle 1), la mer et une mer de nuages. Ce que le moteur commande :
//   brouillard(k)          le brouillard qui cache tout (arrivée), et se lève ;
//   ciel                   le jour, le soir, la nuit (src/attendre.ts) ;
//   fenetres(k)            les fenêtres de l'île s'allument une à une, de la plus lointaine à la plus proche ;
//   cristal(oui), allumer(k, couleurs)   la lumière choisie dans la Lanterne ; deux couleurs : le cœur et la couronne ;
//   porte(k)               la porte de la Lanterne ;
//   emplacements()         où accrocher les décorations (accroches « deco.* » des objets).
// Rien ici ne connaît l'histoire ni les boutons d'une page.
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, Fog, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, NormalBlending, PlaneGeometry, PointLight, Points, PointsMaterial, Quaternion, Vector3, type DirectionalLight } from 'three'
import { Crepuscule } from './attendre'
import { ajouter, lire, placer, type Pose } from './decor'
import { nature } from './details'
import { HaloLanterne, lueur } from './grande-lanterne'
import { monterIle } from './ile-monde'
import { BATIMENTS } from './ile-plan'
import { hauteur as hauteurIle } from './ile-relief'
import { hexton, ton } from './matieres'
import { rochers, semer, terrain, touffes } from './relief'
import type { Rendu } from './rendu'
import { PLATEAU } from './sommet-place'
import { auBord, BORD, hauteur, ILE, LANTERNE, LARGEUR_MARCHES, MARCHES, PAS, PALIER, pres, teinte, trouDansLIle } from './sommet-relief'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import FICHIER from '../scene/sommet.decor.json'

export const DECOR = lire(FICHIER)
/** Un endroit où accrocher une décoration : le meuble qui la porte, l'accroche, et où elle est dans le monde. */
export interface Emplacement { sur: string; accroche: string; p: Vector3 }
export interface MondeSommet {
  T: Tableau
  poses: Pose[]
  M: (id: string) => Objet
  ciel: Crepuscule
  /** k : 0 rien, 1 on ne voit qu'autour de soi ; `duree` en secondes (0 : tout de suite). */
  brouillard(k: number, duree?: number): void
  fenetres(k: number): void
  cristal(oui: boolean): void
  allumer(k: number, couleurs?: string[]): void
  porte(k: number): void
  emplacements(): Emplacement[]
  /** Le sol où l'on pose les pieds (les marches comprises). */
  sol(x: number, z: number): number
  image(t: number, dt: number): void
}

const h2 = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }
const Y = new Vector3(0, 1, 0)

/** Le sol du sommet, les marches de la butte comprises. */
export function solDuSommet(x: number, z: number): number {
  let y = hauteur(x, z)
  if (Math.abs(x - LANTERNE.x) < LARGEUR_MARCHES / 2) for (const [nez, h] of MARCHES) if (z < nez && z > LANTERNE.z) y = Math.max(y, h)
  return y
}

/** `miniatures` : modele/ile/miniatures.glb (les bâtiments de l'île). `personnages` : ceux que la page ajoute à Plume. */
export async function monterSommet(R: Rendu, res: Ressources, png: (c: string) => string, miniatures: ArrayBuffer, personnages: unknown[] = []): Promise<MondeSommet> {
  // ─── L'air clair d'en haut ; le soleil vient du même côté que l'ombre peinte sur l'île ─────────────────────────
  R.monde.background = new Color('#BFDDF1')
  R.monde.fog = new Fog('#BFDDF1', 90, 900)
  R.camera.far = 1600
  R.camera.near = 0.15
  R.camera.updateProjectionMatrix()
  R.orbit.maxDistance = 80
  R.monde.traverse((o) => {
    const l = o as DirectionalLight
    if (l.isDirectionalLight && l.castShadow) {
      l.position.set(9, 12, 6)
      Object.assign(l.shadow.camera, { left: -12, right: 12, top: 11, bottom: -11, near: 1, far: 40 })
      l.shadow.camera.updateProjectionMatrix()
    }
  })
  const def = ajouter({ nom: 'sommet', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [0.9, 1.6], lacet: Math.PI }, ...personnages], jeu: 0.002 } as unknown as DefTableau, DECOR)
  const T = await Tableau.monter(def, res)
  const poses = placer(T, DECOR)
  for (const p of poses) if (!p.d.sur && p.d.terrain) { p.o.position.y += hauteur(...p.d.en); p.y = p.o.position.y }
  await R.habiller(T, png)
  const M = (id: string) => { const o = T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
  R.monde.updateMatrixWorld(true)
  const groupe = new Group()
  groupe.name = 'montagne.sommet'
  R.monde.add(groupe)

  // ─── Le plateau, les marches de la butte ───────────────────────────────────────────────────────────
  groupe.add(terrain(hauteur, teinte, { x0: -BORD, x1: BORD, z0: -BORD, z1: BORD, pas: 0.34 }))
  MARCHES.forEach(([nez, h], i) => {
    // trois dalles par marche, un peu inégales : la dernière va jusqu'au socle de la Lanterne
    for (let k = 0; k < 3; k++) {
      const l = LARGEUR_MARCHES / 3, m = new Mesh(new BoxGeometry(l - 0.03, 0.24, i === MARCHES.length - 1 ? 0.75 : 0.42), new MeshStandardMaterial({ color: ton('pierre', 2.1 + 0.4 * h2(i, k)), flatShading: true, roughness: 0.9 }))
      m.position.set(LANTERNE.x + (k - 1) * l, h - 0.12 + 0.012 * h2(k, i), nez - (i === MARCHES.length - 1 ? 0.375 : 0.21) + 0.05 * h2(i + 5, k))
      m.rotation.y = (h2(i, k + 9) - 0.5) * 0.05
      m.castShadow = m.receiveShadow = true
      groupe.add(m)
    }
  })

  // ─── Les rochers du bord, l'herbe rase, quelques buissons bas ─────────────────────────────────────────
  const meubles = DECOR.filter((d) => d.terrain).map((d) => [d.en[0], d.en[1], /table|estrade|lanterne/.test(d.objet) ? 2.4 : 0.9] as const)
  const vide = (x: number, z: number, m = 0) => pres(PAS, x, z) > 0.8 + m && Math.hypot(x - PALIER.x, z - PALIER.z) > 1.3 && meubles.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + m)
  const bord = (x: number, z: number) => auBord(x, z) > 0.95 && auBord(x, z) < 1.5
  // (devant, au nord, et derrière la Lanterne, rien de haut : la caméra et la vue sur l'île)
  const bas = (x: number, z: number) => (z > 2 && Math.abs(x) < 6) || (z < -4 && Math.abs(x) < 6)
  groupe.add(rochers([
    ...semer(46, -13, 13, -10, 10, (x, z) => bord(x, z) && vide(x, z, 0.5) && !bas(x, z), 5).map(([x, z], i) => [x, z, 0.35 + (i % 5) * 0.17] as [number, number, number]),
    ...semer(40, -9, 9, -7, 7, (x, z) => auBord(x, z) > 0.7 && vide(x, z, 0.1), 6).map(([x, z], i) => [x, z, 0.08 + (i % 4) * 0.045] as [number, number, number]),
  ], hauteur, hexton('pierre', 2.1)))
  groupe.add(touffes(semer(260, -9, 9, -7, 7, (x, z) => auBord(x, z) < 1.05 && vide(x, z, -0.2), 9).map(([x, z], i) => [x, z, 0.35 + (i % 4) * 0.1]), hauteur, [hexton('herbe', 1.7), hexton('herbe', 2.2), hexton('herbe', 1.4)]))
  const T3 = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
  groupe.add(nature({
    amas: T3(semer(26, -11, 11, -9, 9, (x, z) => auBord(x, z) > 0.8 && auBord(x, z) < 1.3 && vide(x, z, 0.2), 14), (i) => 0.3 + (i % 4) * 0.12),
    fleurettes: T3(semer(70, -8, 8, -6, 6, (x, z) => vide(x, z), 15), (i) => 0.7 + (i % 4) * 0.12),
  }, hauteur))
  const planter = (id: string, l: [number, number, number][]) => { for (const [x, z, e] of l) { const c = M(id).racine.clone(); c.position.set(x, hauteur(x, z) - 0.04, z); c.rotation.y = x * 3 + z; c.scale.setScalar(e); groupe.add(c) } M(id).racine.visible = false }
  planter('modele.buisson', [[7.6, 0.6, 0.5], [-7.4, 2.4, 0.55], [7.3, -2.9, 0.45]])
  planter('modele.fleurs', [[2.5, -1.0, 0.6], [-2.2, -3.4, 0.6], [6.6, 1.6, 0.6], [-6.2, 2.6, 0.55]])

  // ─── En dessous : l'île entière, la mer ────────────────────────────────────────────────────────────
  const ile = await monterIle(miniatures, undefined, trouDansLIle)
  ile.groupe.scale.setScalar(1)
  ile.groupe.rotation.y = -PLATEAU.lacet
  { const [x, z] = ILE.depuisIle(0, 0); ile.groupe.position.set(x, ILE.mer, z) }
  groupe.add(ile.groupe)
  const mer = new Mesh(new PlaneGeometry(4000, 4000), new MeshStandardMaterial({ color: hexton('eau', 1.9), roughness: 0.4 }))
  mer.rotation.x = -Math.PI / 2
  mer.position.y = ILE.mer - 0.05
  groupe.add(mer)

  // ─── La mer de nuages : serrée au nord et au large, trouée au-dessus du village ───────────────────────────
  const puffs: { x: number; y: number; z: number; r: number; ry: number; n: number }[] = []
  for (let n = 0, essai = 0; n < 78 && essai < 4000; essai++) {
    const a = h2(essai, 1) * Math.PI * 2, d = 34 + 520 * h2(essai, 2) ** 1.7, x = Math.sin(a) * d, z = Math.cos(a) * d
    const [X, Z] = ILE.versIle(x, z)
    if (X > -110 && X < 100 && Z > -100 && Z < 90) continue                         // le village, le moulin et la forêt se voient
    const y = -27 - 7 * h2(essai, 4) - 9 * Math.min(1, d / 300), e = 6 + 9 * h2(essai, 5) + d * 0.035
    if (hauteurIle(X, Z) - PLATEAU.y > y - 2) continue                                    // pas dans la montagne
    for (let k = 0, m = 4 + Math.floor(h2(essai, 6) * 3); k < m; k++) puffs.push({ x: x + (h2(essai, 10 + k) - 0.5) * e * 2.6, y: y + (h2(essai, 20 + k) - 0.6) * e * 0.18, z: z + (h2(essai, 30 + k) - 0.5) * e * 1.5, r: e * (0.55 + 0.5 * h2(essai, 40 + k)), ry: 0.36 + 0.14 * h2(essai, 50 + k), n })
    n++
  }
  const blanc = new MeshStandardMaterial({ color: hexton('neige', 3), emissive: '#FFFFFF', emissiveIntensity: 0.28, roughness: 1, flatShading: true })
  const nuages = new InstancedMesh(new IcosahedronGeometry(1, 1), blanc, puffs.length)
  nuages.frustumCulled = false
  const mm = new Matrix4(), q = new Quaternion(), ou = new Vector3(), k3 = new Vector3()
  function glisser(t: number): void {
    puffs.forEach((p, i) => nuages.setMatrixAt(i, mm.compose(ou.set(p.x + Math.sin(t * 0.03 + p.n) * 5, p.y + Math.sin(t * 0.11 + p.n * 2.1) * 0.5, p.z), q.setFromAxisAngle(Y, i * 1.7), k3.set(p.r, p.r * p.ry, p.r * 0.85))))
    nuages.instanceMatrix.needsUpdate = true
  }
  glisser(0)
  groupe.add(nuages)

  // ─── Les fenêtres de l'île : une lumière par maison ; elles s'allument de la plus lointaine à la plus proche ───────────
  const maisons = BATIMENTS.filter((b) => /maison|poste|auberge|boulangerie|gare|moulin$|ferme|cabane|observatoire|hutte|halte|phare|epicerie/.test(b.o) && b.o !== 'halte_lanterne')
    .map((b) => { const [x, z] = ILE.depuisIle(...b.en); return new Vector3(x, hauteurIle(...b.en) - PLATEAU.y + 4.5, z) }).sort((a, b) => b.length() - a.length())
  const lumieres = new Points(
    new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(maisons.flatMap((p) => p.toArray())), 3)).setAttribute('color', new BufferAttribute(new Float32Array(maisons.length * 3), 3)),
    new PointsMaterial({ map: lueur('#FFD27A').material.map, size: 14, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }),
  )
  lumieres.frustumCulled = false
  groupe.add(lumieres)
  let voulues = 0, allumees = 0
  function eclairer(t: number): void {
    const c = lumieres.geometry.attributes.color as BufferAttribute, clair = 1 - 0.95 * ciel.brume
    for (let i = 0; i < maisons.length; i++) { const v = Math.max(0, Math.min(1, allumees * (maisons.length + 1) - i)) * (0.9 + 0.1 * Math.sin(t * 2 + i * 1.9)) * clair; c.setXYZ(i, v, v, v) }
    c.needsUpdate = true
    lumieres.visible = allumees > 0
  }

  // ─── La Lanterne : le cristal fendu qui hésite, ou la lumière choisie ───────────────────────────────────
  const lanterne = M('lanterne')
  const grande = new HaloLanterne(lanterne, 3.2)
  const coeur = lanterne.racine.localToWorld(new Vector3(...lanterne.fiche.accroches!.find((a) => a.nom === 'lumiere')!.centre)).add(new Vector3(0, 0.75, 0))
  grande.feu.position.copy(coeur)
  grande.allumer(0)                               // ici, c'est la page qui la rallume, même dans une partie finie
  const couronne = lueur('#FFFFFF')
  couronne.position.copy(coeur)
  Object.assign(couronne.material, { fog: false, blending: NormalBlending })
  couronne.visible = false
  couronne.renderOrder = -1
  const vif = lueur('#FFFFFF')                    // le cœur, presque blanc : on voit d'où vient la lumière
  vif.position.copy(coeur)
  vif.material.fog = false
  vif.visible = false
  const feu = new PointLight('#FFE2A0', 0, 40, 1.3)
  feu.position.copy(coeur)
  groupe.add(grande.halo, grande.feu, couronne, vif, feu)
  let lum = 0

  const porte = M('porte').racine, ferme = porte.rotation.y
  const ciel = new Crepuscule(R, { cap: Math.PI, soir: '#E0A58C', nuit: '#1E2A5A', baisse: 0.58, brouillard: [1, 14], quand: () => peindre() })
  function peindre(): void {
    const soir = Math.min(1, ciel.u), nuit = Math.max(0, ciel.u - 1)
    // les nuages prennent la couleur du ciel, un peu plus clairs que lui
    blanc.emissive.set('#FFFFFF').lerp(new Color('#FFB48E'), soir).lerp(new Color('#5F82A6'), nuit)
    blanc.emissiveIntensity = 0.28 + 0.12 * soir - 0.12 * nuit
    grande.force = 1 + 0.5 * soir
  }
  peindre()
  eclairer(0)

  return {
    T, poses, M, ciel, sol: solDuSommet,
    brouillard: (k, duree) => ciel.brouiller(k, duree),
    fenetres(k) { voulues = Math.max(0, Math.min(1, k)) },
    cristal(oui) { M('cristal').racine.visible = oui; grande.halo.visible = oui },
    allumer(k, couleurs = ['#FFF3D0']) {
      lum = Math.max(0, Math.min(1, k))
      grande.allumer(lum, couleurs[0])
      couronne.visible = lum > 0 && couleurs.length > 1
      if (couleurs[1]) couronne.material.color.set(couleurs[1])
      vif.visible = lum > 0
      vif.material.color.set(couleurs[0]).lerp(new Color('#FFFFFF'), 0.5)
      feu.color.set(couleurs[0])
      if (couleurs[1]) feu.color.lerp(new Color(couleurs[1]), 0.5)
    },
    porte(k) { porte.rotation.y = ferme + 1.9 * Math.max(0, Math.min(1, k)) },
    emplacements() {
      const l: Emplacement[] = []
      for (const [id, o] of T.meubles) for (const a of o.fiche.accroches ?? []) if (a.nom.startsWith('deco.')) l.push({ sur: id, accroche: a.nom, p: o.racine.localToWorld(new Vector3(...a.centre)) })
      return l
    },
    image(t, dt) {
      ile.image(t)
      glisser(t)
      grande.image(t)
      couronne.scale.setScalar(13 * lum * (1 + 0.04 * Math.sin(t * 0.8)))
      couronne.material.opacity = 0.75 * lum
      vif.scale.setScalar(3 * lum)
      vif.material.opacity = lum
      grande.halo.material.opacity *= 1 - 0.92 * ciel.brume
      feu.intensity = lum * (14 + 26 * Math.min(1, ciel.u)) * (1 + 0.03 * Math.sin(t * 1.1))
      if (allumees !== voulues) allumees += Math.sign(voulues - allumees) * Math.min(Math.abs(voulues - allumees), dt ? dt / 6 : 1)
      eclairer(t)
      ciel.image(dt)
    },
  }
}
