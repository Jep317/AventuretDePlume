import {
  CanvasTexture, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, Plane, PlaneGeometry, RingGeometry, Scene, ShadowMaterial,
  SRGBColorSpace, Vector3, type Material,
} from 'three'
import { chargeur } from '../../prototypes/pipeline-3d/src/chargeur'
import { Tenir } from '../../prototypes/pipeline-3d/src/tenir'
import type { DockState } from '../map/AdventureDock'
import { chargerCompagnon, image, lire } from './chargement'
import { F, Modele } from './modeler'
import { absence, CADENCE, COUPURE, FINESSE, TACTILE } from './moteur'
import { dessinerScene } from './portraits'

/**
 * Le ponton de l'île de Plume en 3D : la jetée, le panneau « Aventure », le bateau des loutres et Ondine à la barre
 * (les modèles de l'aventure, allégés). Même vue oblique que les îles (trois/ile.ts), mais redessiné en direct.
 * Repère : x et y à l'écran en px du dessin 2D (AdventureDock), h la hauteur au-dessus de l'eau.
 */
const S = Math.SQRT1_2
/** Le cadre dessiné, dans le repère du dessin 2D. */
export const CADRE_PONTON = { x: -20, y: -10, l: 460, h: 340 }
/** Pixels par mètre pour le bateau et Ondine. */
const PX = 100
/** Le dessus des planches, et la terre au pied du panneau (comme le plateau des îles). */
const PONT = 27
const TERRE = 30

/** Le point du monde qui se dessine en (x, y) à la hauteur h. */
const a = (x: number, y: number, h = 0): [number, number, number] => [x, h, (y + h * S) / S]

const BOIS = ['#c99a68', '#b98a5e', '#d4a877', '#c08f5f']

function jetee(): Group {
  const m = new Modele()
  const z0 = a(0, 62, PONT)[2], z1 = a(0, 238, PONT)[2]
  const n = 15, pas = (z1 - z0) / n
  for (const x of [98, 138]) m.dans([x, PONT - 7, (z0 + z1) / 2]).add(F.boite(6, 7, z1 - z0 - 4, 2), '#7d5a44')
  for (let i = 0; i < n; i++)
    m.dans([118 + ((i * 7) % 3) - 1, PONT - 2.5, z0 + (i + 0.5) * pas], [0, (((i * 5) % 3) - 1) * 0.012, 0]).add(F.boite(62, 5, pas - 2, 1.6), BOIS[(i * 3) % 4], { pied: 0.15 })
  for (const [i, z] of [z0 + 95, z0 + 170, z1 - 7].entries()) for (const x of [90, 146]) {
    m.dans([x, 0, z]).add(F.cylindre(4.6, 60, 4.2, 14), '#7d5a44', { p: [0, i === 0 ? 2 : 10, 0], haut: '#9a7358' })
    m.add(F.cylindre(5, 3, 4, 14), '#b98a5e', { p: [0, i === 0 ? 33 : 41, 0] })
  }
  // l'amarre, enroulée au dernier poteau
  for (const h of [30, 33, 36]) m.dans([146, h, z1 - 7]).add(F.anneau(5.2, 1.5), '#ecd9ab', { r: [Math.PI / 2, 0, 0] })
  // une caisse et une lanterne
  const cz = z0 + 80
  m.dans([101, PONT, cz], [0, 0.2, 0]).add(F.boite(21, 18, 21, 2), '#c98f55', { p: [0, 9, 0], haut: '#dba76c' })
  for (const s of [-1, 1]) m.add(F.boite(22.5, 3.4, 22.5, 1), '#a9733f', { p: [0, 9 + s * 7.4, 0] })
  m.dans([136, PONT, z0 + 30]).add(F.cylindre(5.6, 3, 5, 16), '#6b4b30', { p: [0, 1.5, 0] }).add(F.cylindre(4.4, 11, 4.4, 16), '#ffd873', { p: [0, 8, 0], m: 'lumiere' }).add(F.cone(6.4, 6, 16), '#6b4b30', { p: [0, 16.5, 0] })
  m.add(F.anneau(3.2, 0.7), '#6b4b30', { p: [0, 21, 0] })
  return m.fini()
}

function panneau(): { groupe: Group; planche: MeshStandardMaterial } {
  const G = new Group()
  const m = new Modele()
  // les pieds sont plantés dans l'herbe, la planche penche vers nous pour se lire
  for (const x of [26, 70]) m.dans(a(x, 96, TERRE)).add(F.cylindre(4, 72, 3.6, 14), '#7d5a44', { p: [0, 34, 0], haut: '#94694c' })
  G.add(m.fini())
  const P = new Group()
  P.position.set(...a(48, 96, TERRE))
  P.position.y += 72
  P.position.z += 5
  P.rotation.x = -0.42
  const p = new Modele()
  p.add(F.boite(114, 48, 7, 3.4), '#8d6e63', { haut: '#a07c6a' }).add(F.boite(105, 39, 9, 3), '#d4a877', { haut: '#e6bf8e' })
  p.add(F.cylindre(11, 5, 11, 28), '#8d6e63', { p: [0, 30, 1], r: [Math.PI / 2, 0, 0] }).add(F.cylindre(8.6, 6, 8.6, 28), '#fffdf8', { p: [0, 30, 1.6], r: [Math.PI / 2, 0, 0] })
  p.add(F.cone(3, 7.5, 4), '#e04b4b', { p: [0, 33.6, 5], s: [1, 1, 0.3] }).add(F.cone(3, 7.5, 4), '#4a5170', { p: [0, 26.4, 5], r: [Math.PI, 0, 0], s: [1, 1, 0.3] })
  P.add(p.fini())
  const c = document.createElement('canvas')
  c.width = 630
  c.height = 234
  const g = c.getContext('2d')!
  g.fillStyle = '#dfb682'
  g.fillRect(0, 0, 630, 234)
  g.strokeStyle = 'rgba(141,100,70,.28)'
  g.lineWidth = 4
  for (const y of [62, 124, 186]) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(200, y - 9, 420, y + 9, 630, y - 3); g.stroke() }
  g.fillStyle = '#4f311c'
  g.font = '700 122px Andika, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('Aventure', 315, 124)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  const planche = new MeshStandardMaterial({ map: t, roughness: 0.85, emissive: '#ffcf70', emissiveMap: t, emissiveIntensity: 0 })
  const face = new Mesh(new PlaneGeometry(99, 35), planche)
  face.position.z = 4.7
  face.receiveShadow = true
  P.add(face)
  G.add(P)
  return { groupe: G, planche }
}

function lettre(): Group {
  const m = new Modele()
  m.add(F.boite(36, 25, 4, 2), '#9b6fe0', { haut: '#b48df0' })
  for (const s of [-1, 1]) m.add(F.boite(21.5, 2, 1.6, 0.8), '#6d42b8', { p: [s * 8.4, 5, 2.4], r: [0, 0, s * 0.58] })
  m.add(F.cylindre(4.4, 2.4, 4.4, 20), '#f7c948', { p: [0, 0, 2.8], r: [Math.PI / 2, 0, 0] })
  return m.fini(false)
}

const doux = (x: number) => { const t = Math.min(1, Math.max(0, x)); return 1 - (1 - t) ** 3 }

export interface Ponton { regler(e: DockState): void; detruire(): void }

/** `voir` : la 3D est à l'écran (vrai), ou la carte graphique l'a reprise (faux). */
export async function monterPonton(canvas: HTMLCanvasElement, depart: DockState, voir: (oui: boolean) => void): Promise<Ponton> {
  const [ondine, coque, fiche, peau] = await Promise.all([
    chargerCompagnon('ondine', 'marine'),
    lire('bateau_loutres.glb').then((r) => r.arrayBuffer()).then((b) => chargeur().parseAsync(b, '')),
    lire('bateau_loutres.json').then((r) => r.json()) as Promise<{ prises: { nom: string; genre: string; rayon?: number; centre: [number, number, number] }[]; places: { barreur: { en: [number, number]; lacet: number } } }>,
    image('bateau_loutres.webp'),
    document.fonts?.load('700 40px Andika'),
  ])
  const scene = new Scene()
  scene.add(new HemisphereLight('#f4fbff', '#c7a97c', 1.7))
  const soleil = new DirectionalLight('#fff0d2', 2.5) // le même que sur les îles
  soleil.target.position.set(190, 0, 200)
  soleil.position.copy(soleil.target.position).add(new Vector3(-0.55, 1, 0.35).multiplyScalar(500))
  soleil.castShadow = true
  soleil.shadow.mapSize.setScalar(TACTILE ? 512 : 1024)
  Object.assign(soleil.shadow.camera, { left: -300, right: 300, top: 260, bottom: -260, near: 10, far: 1100 })
  soleil.shadow.radius = 4
  soleil.shadow.bias = -0.0006
  soleil.shadow.normalBias = 0.8
  scene.add(soleil, soleil.target)

  // Ce qui reçoit les ombres : l'eau, puis l'herbe au pied du panneau.
  const eau = new Mesh(new PlaneGeometry(700, 400).rotateX(-Math.PI / 2), new ShadowMaterial({ color: '#0d4a6b', opacity: 0.3 }))
  eau.position.set(190, 0, a(0, 128)[2] + 200)
  const herbe = new Mesh(new PlaneGeometry(700, 120).rotateX(-Math.PI / 2), new ShadowMaterial({ color: '#27401c', opacity: 0.3 }))
  herbe.position.set(190, TERRE, a(0, 98, TERRE)[2] - 60)
  eau.receiveShadow = herbe.receiveShadow = true
  scene.add(eau, herbe)

  const { groupe, planche } = panneau()
  const J = jetee()
  scene.add(J, groupe)
  const ras = [new Plane(new Vector3(0, 1, 0), 0)] // rien ne se voit sous l'eau
  const couper = (o: Group) => o.traverse((x) => {
    const M = x as Mesh
    if (M.isMesh) M.material = Object.assign((M.material as Material).clone(), { clippingPlanes: ras })
  })
  couper(J)

  // Le bateau : la scène du bateau est en mètres, à la taille PX.
  const bateau = new Group()
  bateau.scale.setScalar(PX)
  const matiere = new MeshStandardMaterial({ map: peau, roughness: 0.75, clippingPlanes: ras })
  coque.scene.traverse((x) => {
    const M = x as Mesh
    if (M.isMesh) { M.material = matiere; M.castShadow = M.receiveShadow = true }
  })
  bateau.add(coque.scene)
  scene.add(bateau)

  // Ondine à la barre : le geste commun `tenir` de l'aventure, réglé une fois sur le bateau au repos.
  const [ox, oz] = fiche.places.barreur.en
  const place = new Group()
  place.position.set(ox, -0.1, oz)
  place.rotation.y = fiche.places.barreur.lacet
  ondine.racine.position.copy(place.position)
  ondine.racine.rotation.y = place.rotation.y
  ondine.racine.updateMatrixWorld(true)
  const meuble = { id: 'bateau', echelle: 1, fiche, priseMonde: (nom: string) => ({ centre: new Vector3(...fiche.prises.find((p) => p.nom === nom)!.centre) }) }
  const tenir = new Tenir({ def: { jeu: 0.002, geste: { qui: 'ondine', fait: 'tenir', objet: 'bateau', main: 'L' } }, persos: new Map([['ondine', ondine]]), meubles: new Map([['bateau', meuble]]) } as unknown as ConstructorParameters<typeof Tenir>[0])
  ondine.racine.position.set(0, 0, 0)
  ondine.racine.rotation.set(0, 0, 0)
  bateau.add(place)

  // L'écume autour de la coque, et la lettre violette de la première fois.
  const ecume = [0, 1].map(() => {
    const e = new Mesh(new RingGeometry(0.95, 1, 64).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, toneMapped: false }))
    e.position.y = 0.4
    scene.add(e)
    return e
  })
  const pli = lettre()
  scene.add(pli)

  const C = CADRE_PONTON
  // en arrivant, il sort de la brume au bord du cadre au lieu d'y être coupé net
  canvas.style.maskImage = 'linear-gradient(to left, transparent, #000 34px)'
  const cam = new OrthographicCamera(-C.l / 2, C.l / 2, C.h / 2, -C.h / 2, 1, 3000)
  const vise = new Vector3(C.x + C.l / 2, 0, (C.y + C.h / 2) / S)
  cam.position.copy(vise).add(new Vector3(0, S, S).multiplyScalar(1500))
  cam.lookAt(vise)
  const versNous = new Vector3(0, S, S)

  let etat = depart
  let vu = false
  let t = 0, debut = 0, avant = 0, mort = false
  const image1 = (dt: number) => {
    t += dt
    const u = t - debut
    const la = etat !== 'avant'
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches
    bateau.visible = la
    // il arrive du large, ralentit et se range ; ensuite il se balance
    const k = etat === 'premiere' && !calme ? doux(u / 3) : 1
    const [bx, , bz] = a(273, 227)
    bateau.position.set(bx + (1 - k) * 260, (0.33 + 0.016 * Math.sin(t * 1.9)) * PX, bz + (1 - k) * 46)
    bateau.rotation.set(0.035 * Math.sin(t * 1.55), -0.5 + (1 - k) * 0.4, 0.022 * Math.sin(t * 1.9 + 1))
    ecume.forEach((e, i) => {
      const v = (t * 0.32 + i / 2) % 1
      e.visible = la
      e.position.set(bateau.position.x, 0.4, bateau.position.z)
      e.rotation.y = bateau.rotation.y
      e.scale.set(1.26 * PX * (1 + v * 0.1), 1, 0.5 * PX * (1 + v * 0.3))
      ;(e.material as MeshBasicMaterial).opacity = 0.65 * Math.sin(Math.PI * v)
    })
    pli.visible = etat === 'premiere'
    if (pli.visible) {
      pli.position.set(...a(207, 100 + 6 * Math.sin(t * 3.2), 40))
      pli.position.x += (1 - k) * 260
      pli.rotation.set(-0.6, 0.3 * Math.sin(t * 1.4), 0.08 * Math.sin(t * 2.1))
    }
    planche.emissiveIntensity = etat === 'premiere' ? 0.25 + 0.25 * Math.sin(t * 4.4) : 0

    if (la) {
      // elle salue toutes les six secondes, nous regarde, respire, cligne des yeux
      const salue = etat === 'ensuite' ? 11 : 5
      const ts = (u - 1.2) % salue
      ondine.racine.removeFromParent()
      ondine.racine.updateMatrixWorld(true)
      ondine.mouvoir(t, u > 1.2 && ts < ondine.duree('saluer') ? [{ nom: 'saluer', t: ts }] : [])
      ondine.poserPieds()
      tenir.poserMain()
      const cible = versNous.clone().applyAxisAngle(new Vector3(0, 1, 0), -(bateau.rotation.y + place.rotation.y)).multiplyScalar(5)
      const cou = ondine.fiche.cou
      ondine.regarder(cible, 1, cou.lacet, cou.haut, cou.bas)
      const c = t % 3.7
      ondine.exprimer({ ravi: etat === 'premiere' ? 0.9 : 0.3, content: etat === 'premiere' ? 0.1 : 0.7 }, { paupieres: c < 0.17 ? Math.sin((Math.PI * c) / 0.17) : 0 })
      ondine.yeux(cible, 1)
      ondine.pendre()
      place.add(ondine.racine)
    }
    const dpr = Math.min(FINESSE, devicePixelRatio || 1)
    const oui = dessinerScene(canvas, scene, cam, Math.round(C.l * dpr), Math.round(C.h * dpr))
    if (oui !== vu && (oui || absence() > COUPURE)) voir((vu = oui))
  }
  const boucle = (ms: number) => {
    if (mort) return
    requestAnimationFrame(boucle)
    const dt = (ms - avant) / 1000
    if (dt < CADENCE) return
    avant = ms
    const r = canvas.getBoundingClientRect()
    if (vu && (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth)) {
      if (etat === 'premiere' && t < 3) debut = t // il attend qu'on le voie pour arriver
      return
    }
    image1(Math.min(0.1, dt))
  }
  image1(0)
  requestAnimationFrame(boucle)
  return {
    regler(e) {
      if (e !== etat) debut = t
      etat = e
    },
    detruire() {
      mort = true
      scene.traverse((o) => (o as Mesh).geometry?.dispose())
    },
  }
}
