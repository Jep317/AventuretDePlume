// Piste « 3D légère » du banc d'essai.
//
// Cette page ne décide d'aucun geste : elle lit le banc et la scène écrits en intentions, demande
// à la couche d'actions où vont les bassins, les mains et les pieds, et l'affiche avec les
// personnages en volume du prototype. Trois niveaux de qualité, pour qu'un téléphone modeste
// ne limite pas ce que montre un ordinateur.
import {
  AmbientLight, CircleGeometry, Color, DirectionalLight, Group, HemisphereLight, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D,
  PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Quaternion, Scene as Scene3, Vector3, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { makeBarnabe, makePlume, type Character } from '../../../personnages-libres/src/characters'
import { blink } from '../../../personnages-libres/src/faces'
import { ball, box, group, limb, mat, setDetail, shadows, tube } from '../../../personnages-libres/src/kit'
import bancJson from '../../commun/banc.json'
import sceneJson from '../../commun/scene-a.json'
import type { BancDef } from '../actions/monde'
import { Refus } from '../actions/monde'
import { planifier, type Scene, type SceneDef } from '../actions/plan'
import { TROUPE } from '../actions/troupe'
import { Releve } from './volumes'
import './banc.css'

type Niveau = 'haut' | 'moyen' | 'leger'
const NIVEAUX: Record<Niveau, { nom: string; detail: number; densite: number; ombres: 'toutes' | 'persos' | 'douces' }> = {
  haut: { nom: 'Ordinateur', detail: 1, densite: 2, ombres: 'toutes' },
  moyen: { nom: 'Téléphone', detail: 0.5, densite: 1.5, ombres: 'persos' },
  leger: { nom: 'Téléphone modeste', detail: 0.5, densite: 1.5, ombres: 'douces' },
}

const params = new URLSearchParams(location.hash.slice(1))
const niveau = (params.get('q') as Niveau) in NIVEAUX ? (params.get('q') as Niveau) : 'moyen'
const Q = NIVEAUX[niveau]
const banc = bancJson as unknown as BancDef
const sceneDef = ((window as unknown as { SCENE?: SceneDef }).SCENE ?? sceneJson) as unknown as SceneDef

const FAIRE: Record<string, () => Character> = { barnabe: makeBarnabe, plume: makePlume }

// ─── Le rendu ────────────────────────────────────────────────────────────────
const canvas = document.querySelector<HTMLCanvasElement>('#vue')!
const renderer = new WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, Q.densite))
renderer.shadowMap.enabled = Q.ombres !== 'douces'
renderer.shadowMap.type = PCFSoftShadowMap
const world = new Scene3()
world.background = new Color('#F3E7D3')
const camera = new PerspectiveCamera(30, 2, 0.1, 60)
const orbit = new OrbitControls(camera, canvas)
orbit.enablePan = false
orbit.maxPolarAngle = 1.5
orbit.minDistance = 1.6
orbit.maxDistance = 12

world.add(new HemisphereLight('#FFF6E5', '#C9B79C', 1.05), new AmbientLight('#FFFFFF', 0.25))
const sun = new DirectionalLight('#FFF1DC', 2.1)
sun.position.set(-2.5, 6, 4.5)
if (Q.ombres !== 'douces') {
  sun.castShadow = true
  sun.shadow.mapSize.set(Q.ombres === 'toutes' ? 2048 : 1024, Q.ombres === 'toutes' ? 2048 : 1024)
  const c = sun.shadow.camera
  c.left = -4.2
  c.right = 4.2
  c.top = 4
  c.bottom = -4
  c.near = 1
  c.far = 14
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.02
}
world.add(sun)

// ─── Le décor : exactement les volumes déclarés par le banc ────────────────────
setDetail(Q.detail)
const releve = new Releve()
const P = banc.piece
const sol = new Mesh(new PlaneGeometry(P.x1 - P.x0 + 3, P.z1 - P.z0 + 3), new MeshStandardMaterial({ color: '#D9B98C', roughness: 0.9 }))
sol.rotation.x = -Math.PI / 2
sol.position.set((P.x0 + P.x1) / 2, 0, (P.z0 + P.z1) / 2)
sol.receiveShadow = true
world.add(sol)
const mur = new Mesh(new PlaneGeometry(P.x1 - P.x0 + 3, 2.6), new MeshStandardMaterial({ color: '#EAD9BD', roughness: 1 }))
mur.position.set((P.x0 + P.x1) / 2, 1.3, P.z0 - 0.4)
mur.receiveShadow = true
world.add(mur)
const plinthe = box(mat('#B98D5E'), P.x1 - P.x0 + 3, 0.09, 0.03, (P.x0 + P.x1) / 2, 0.045, P.z0 - 0.38)
world.add(plinthe)

const BOIS: Record<string, string> = { chaise: '#B9764A', tabouret: '#C98F52', banc: '#A8683F', table: '#C08A55', coffre: '#8E5F3C' }
for (const m of banc.meubles) {
  const g = new Group()
  g.position.set(m.en[0], 0, m.en[1])
  g.rotation.y = m.tourne
  const bois = mat(BOIS[m.id] ?? '#B9764A', 0.75)
  m.volumes.forEach((v, i) => {
    const piece = v.boite ? box(bois, v.boite[0], v.boite[1], v.boite[2]) : tube(bois, v.cylindre![0], v.cylindre![0], v.cylindre![1], 28)
    piece.position.set(v.centre[0], v.centre[1] - (v.boite ? 0 : v.cylindre![1] / 2), v.centre[2])
    g.add(piece)
    const mw = new Matrix4().makeRotationY(m.tourne).setPosition(m.en[0], 0, m.en[1]).multiply(new Matrix4().makeTranslation(v.centre[0], v.centre[1], v.centre[2]))
    releve.meuble(m.id, i, mw, v.boite ?? null, v.cylindre ?? null)
  })
  if (m.id === 'coffre') g.add(box(mat('#D9A441', 0.5), 0.57, 0.035, 0.42, 0, 0.3, 0), box(mat('#D9A441', 0.5), 0.07, 0.09, 0.03, 0, 0.27, 0.2))
  shadows(g, Q.ombres !== 'douces', true)
  world.add(g)
}

// ─── Les objets ───────────────────────────────────────────────────────────────
function faireObjet(id: string, t: [number, number, number]): Object3D {
  if (id === 'pomme') {
    const g = group(ball(mat('#D9483B', 0.45), t[0] / 2, t[1] / 2 * 0.94, t[2] / 2), limb(mat('#6B4A2B'), 0.004, 0.02), ball(mat('#6FB04A'), 0.014, 0.004, 0.008, 0.012, t[1] / 2 + 0.008, 0))
    g.children[1].position.y = t[1] / 2 - 0.008
    return g
  }
  if (id === 'lettre') {
    const g = group(box(mat('#FBF3DF', 0.8), t[0], t[1], t[2]))
    for (let i = 0; i < 3; i++) g.add(box(mat('#B9A98C'), t[0] * 0.5, 0.0012, 0.006, -t[0] * 0.12, t[1] / 2, -0.02 + i * 0.022))
    g.add(box(mat('#D9483B'), 0.026, 0.0014, 0.03, t[0] / 2 - 0.028, t[1] / 2, -t[2] / 2 + 0.03))
    return g
  }
  return group(box(mat('#C79A63', 0.85), t[0], t[1], t[2]), box(mat('#E9D9B8'), t[0] + 0.002, t[1] + 0.002, 0.03), box(mat('#E9D9B8'), 0.03, t[1] + 0.002, t[2] + 0.002))
}
const objets: Record<string, Object3D> = {}
for (const o of banc.objets) {
  const g = faireObjet(o.id, o.taille)
  for (const c of g.children) delete c.userData.vol
  g.traverse((c) => delete c.userData.vol)
  shadows(g, Q.ombres !== 'douces', true)
  objets[o.id] = g
  world.add(g)
  releve.objet(o.id, g, o.taille, o.forme === 'ronde')
}

// ─── La scène et les personnages ──────────────────────────────────────────────
let sc: Scene
const persos: Record<string, Character> = {}
const taches: Record<string, Mesh> = {}
let refus = ''
try {
  sc = planifier(banc, sceneDef, TROUPE)
  for (const a of sc.acteurs) {
    const c = FAIRE[sceneDef.acteurs[a.id]]()
    shadows(c.root, Q.ombres !== 'douces', false)
    persos[a.id] = c
    world.add(c.root)
    if (Q.ombres === 'douces') {
      // Une ombre douce dessinée sous le personnage : presque gratuite pour un petit appareil.
      const t = new Mesh(new CircleGeometry(1, 24), new MeshBasicMaterial({ color: '#5A3E22', transparent: true, opacity: 0.28, depthWrite: false }))
      t.rotation.x = -Math.PI / 2
      taches[a.id] = t
      world.add(t)
    }
  }
} catch (e) {
  if (!(e instanceof Refus)) throw e
  refus = e.message
  sc = planifier(banc, { ...sceneDef, actions: [] }, TROUPE)
}

// ─── Poser la scène à un instant ───────────────────────────────────────────────
let dernier = -1
function poser(t: number, dt: number): void {
  const m = sc.at(t)
  const saut = dt <= 0 || dt > 0.2
  for (const a of sc.acteurs) {
    const c = persos[a.id]
    if (!c) continue
    const p = m.poses[a.id]
    const b = blink(t, a.id.charCodeAt(0))
    p.face.lidL = p.face.lidR = b
    p.face.smile = 0.35
    c.apply(p, saut ? 1 / 60 : dt, saut)
    const tache = taches[a.id]
    if (tache) {
      tache.position.set(p.hip.x, 0.004, p.hip.z)
      const r = a.corps.rayon * 0.95
      tache.scale.set(r, r, 1)
    }
  }
  for (const [id, o] of Object.entries(objets)) {
    const at = m.objets[id]
    o.position.copy(at.pos)
    o.quaternion.copy(at.quat)
  }
  dernier = t
}

for (const a of sc.acteurs) if (persos[a.id]) releve.personnage(a.id, persos[a.id])

// ─── La caméra ────────────────────────────────────────────────────────────────
let vue: 'suivie' | 'large' | 'libre' = (params.get('vue') as 'suivie' | 'large') ?? 'suivie'
const cible = new Vector3(0, 0.5, 0)
const _f = new Vector3()
function foyer(t: number, out: Vector3): Vector3 {
  const ev = sc.evenements.filter((e) => e.t0 - 0.4 <= t && t <= e.t1 + 0.6)
  const m = sc.at(t)
  let n = 0
  out.set(0, 0, 0)
  for (const a of sc.acteurs) {
    const actif = ev.some((e) => e.texte.includes(a.corps.id))
    if (ev.length && !actif) continue
    out.add(m.poses[a.id].hip)
    n++
  }
  return n ? out.multiplyScalar(1 / n) : out.set(0, 0.5, 0)
}
function cadrer(t: number, dt: number): void {
  const large = vue === 'large'
  if (vue === 'libre') {
    orbit.update()
    return
  }
  if (large) _f.set((P.x0 + P.x1) / 2, 0.45, 0.1)
  else foyer(t, _f).setY(0.5)
  const k = dt <= 0 || dt > 0.2 ? 1 : 1 - Math.exp(-dt * 2.2)
  cible.lerp(_f, k)
  const etroit = innerWidth / innerHeight
  const dist = large ? Math.max(7.4, 9.6 / Math.max(0.9, etroit) + 2.2) : 4.3
  camera.position.set(cible.x + (large ? 0 : 0.5), cible.y + (large ? 2.1 : 1.05), cible.z + dist)
  camera.lookAt(cible.x, cible.y + (large ? 0 : 0.12), cible.z)
  orbit.target.copy(cible)
}
orbit.addEventListener('start', () => {
  vue = 'libre'
  majBoutons()
})

function taille(): void {
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
addEventListener('resize', taille)
taille()

// ─── Le lecteur ───────────────────────────────────────────────────────────────
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const curseur = $<HTMLInputElement>('#temps')
const etiquette = $('#quoi')
const horloge = $('#horloge')
const bJouer = $<HTMLButtonElement>('#jouer')
curseur.max = String(sc.duree)
let t = 0
let joue = !params.has('pause')
let vitesse = 1
function majBoutons(): void {
  bJouer.textContent = joue ? 'Pause' : 'Lecture'
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => b.classList.toggle('actif', b.dataset.vue === vue))
  document.querySelectorAll<HTMLButtonElement>('[data-q]').forEach((b) => b.classList.toggle('actif', b.dataset.q === niveau))
  document.querySelectorAll<HTMLButtonElement>('[data-v]').forEach((b) => b.classList.toggle('actif', Number(b.dataset.v) === vitesse))
}
bJouer.onclick = () => {
  joue = !joue
  if (joue && t >= sc.duree - 0.05) t = 0
  majBoutons()
}
curseur.oninput = () => {
  t = Number(curseur.value)
  joue = false
  majBoutons()
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => {
  vue = b.dataset.vue as typeof vue
  majBoutons()
}))
document.querySelectorAll<HTMLButtonElement>('[data-v]').forEach((b) => (b.onclick = () => {
  vitesse = Number(b.dataset.v)
  majBoutons()
}))
document.querySelectorAll<HTMLButtonElement>('[data-q]').forEach((b) => (b.onclick = () => {
  params.set('q', b.dataset.q!)
  location.hash = params.toString()
  location.reload()
}))
if (refus) {
  const r = $('#refus')
  r.textContent = 'Scène refusée. ' + refus
  r.hidden = false
}
majBoutons()

let avant = performance.now()
function image(now: number): void {
  const dt = Math.min(0.1, (now - avant) / 1000)
  avant = now
  if (joue) {
    t += dt * vitesse
    if (t >= sc.duree) {
      t = sc.duree
      joue = false
      majBoutons()
    }
  }
  if (t !== dernier) poser(t, t - dernier)
  cadrer(t, dt)
  renderer.render(world, camera)
  curseur.value = String(t)
  horloge.textContent = `${t.toFixed(1)} s / ${sc.duree.toFixed(1)} s`
  const ev = sc.evenements.find((e) => e.t0 <= t && t <= e.t1)
  etiquette.textContent = ev ? ev.texte : ''
  requestAnimationFrame(image)
}
requestAnimationFrame(image)

// ─── Pour le contrôle automatique ─────────────────────────────────────────────
const _h = new Vector3()
const _q = new Quaternion()
const tampon = new Float32Array(releve.taille)
;(window as unknown as Record<string, unknown>).banc = {
  piste: '3d',
  persos,
  objets,
  niveau,
  duree: sc.duree,
  refus,
  evenements: sc.evenements,
  entete: () => releve.desc,
  /** Pose la scène à l'instant t (en repartant de l'image précédente pour les choses souples) et rend le relevé. */
  releve(at: number, dt: number) {
    joue = false
    t = at
    poser(at, dt)
    world.updateMatrixWorld(true)
    releve.ecrire(tampon)
    const m = sc.at(at)
    const prises = m.prises.map((k) => {
      const c = persos[k.acteur]
      const h = k.main === 'L' ? c.parts.handL : c.parts.handR
      _h.set(0, c.shape.handOff ?? 0.05, 0).applyQuaternion(h.getWorldQuaternion(_q)).add(h.getWorldPosition(new Vector3()))
      return { acteur: k.acteur, main: k.main, objet: k.objet, tenu: k.tenu, point: k.point.toArray(), paume: _h.toArray() }
    })
    const pieds = sc.acteurs.flatMap((a) => {
      const c = persos[a.id]
      const p = m.poses[a.id]
      return (['L', 'R'] as const).map((s) => {
        const an = s === 'L' ? c.rig.ankleL : c.rig.ankleR
        const cibleP = s === 'L' ? p.footL : p.footR
        const pend = (s === 'L' ? p.hangL : p.hangR) > 0.5
        return { acteur: a.id, pied: s, pos: [an.x, an.y - c.shape.ankle, an.z], pose: !pend && cibleP.y < 1e-4, tendu: s === 'L' ? c.rig.strain.legL : c.rig.strain.legR }
      })
    })
    const bras = sc.acteurs.map((a) => ({ acteur: a.id, L: persos[a.id].rig.strain.armL, R: persos[a.id].rig.strain.armR }))
    return { v: Array.from(tampon), prises, pieds, bras, assis: { ...m.assis } }
  },
  voir(at: number, v: 'suivie' | 'large') {
    joue = false
    t = at
    vue = v
    poser(at, 0)
    cadrer(at, 0)
    renderer.render(world, camera)
  },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) {
    vue = 'libre'
    camera.position.set(px, py, pz)
    orbit.target.set(tx, ty, tz)
    camera.lookAt(tx, ty, tz)
    orbit.update()
    renderer.render(world, camera)
  },
  info: () => renderer.info.render,
}
