// La page de l'essai : Barnabé en un seul maillage à squelette, fabriqué par blender/barnabe.py,
// joue la scène « prendre la pomme ». La page ne décide d'aucun geste (voir scene.ts) : elle
// affiche, et donne de quoi juger : ralenti, caméras, fil de fer, squelette, volumes de contrôle,
// l'ancien Barnabé à côté, et les mesures.
import {
  AmbientLight, BoxGeometry, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFSoftShadowMap, PerspectiveCamera, Quaternion, Scene as Scene3, SkeletonHelper, SphereGeometry, SRGBColorSpace, Texture, Vector3, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { makeBarnabe } from '../../personnages-libres/src/characters'
import { FACES } from '../../personnages-libres/src/faces'
import { newPose } from '../../personnages-libres/src/rig'
import ficheJson from '../modele/barnabe.json'
import glbUrl from '../modele/barnabe.glb?inline'
import pngUrl from '../modele/barnabe.png?inline'
import essaiJson from '../scene/essai.json'
import controle from '../scene/controle.json'
import variantesJson from '../scene/variantes.json'
import { Barnabe, type Fiche } from './barnabe'
import { Releve } from './releve'
import { Scene, type Essai } from './scene'
import './page.css'

const octets = (url: string): ArrayBuffer => {
  const b = atob(url.slice(url.indexOf(',') + 1))
  const out = new Uint8Array(b.length)
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i)
  return out.buffer
}
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
const fiche = ficheJson as unknown as Fiche
const essai = essaiJson as unknown as Essai

// ─── Le rendu ────────────────────────────────────────────────────────────────
const canvas = $<HTMLCanvasElement>('#vue')
const renderer = new WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap
const monde = new Scene3()
monde.background = new Color('#F3E7D3')
const camera = new PerspectiveCamera(30, 2, 0.1, 60)
const orbit = new OrbitControls(camera, canvas)
orbit.enablePan = false
orbit.maxPolarAngle = 1.55
orbit.minDistance = 0.5
orbit.maxDistance = 9
monde.add(new HemisphereLight('#FFF6E5', '#C9B79C', 1.05), new AmbientLight('#FFFFFF', 0.25))
const sun = new DirectionalLight('#FFF1DC', 2.1)
sun.position.set(2.2, 5, 3.5)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -1, near: 1, far: 12 })
sun.shadow.bias = -0.0006
sun.shadow.normalBias = 0.02
monde.add(sun)

// ─── Le décor : le sol, la table déclarée par la scène, la pomme ─────────────────
const decor = new Group()
monde.add(decor)
const sol = new Mesh(new CircleGeometry(4.5, 48), new MeshStandardMaterial({ color: '#D9B98C', roughness: 0.9 }))
sol.rotation.x = -Math.PI / 2
sol.receiveShadow = true
decor.add(sol)
const bois = new MeshStandardMaterial({ color: '#B9825A', roughness: 0.75 })
for (const v of essai.table.volumes) {
  const m = new Mesh(new BoxGeometry(...v.boite), bois)
  m.position.set(essai.table.en[0] + v.centre[0], v.centre[1], essai.table.en[1] + v.centre[2])
  m.castShadow = m.receiveShadow = true
  decor.add(m)
}
const pomme = new Group()
const chair = new Mesh(new SphereGeometry(essai.pomme.rayon, 28, 18), new MeshStandardMaterial({ color: '#D9483B', roughness: 0.45 }))
const queue = new Mesh(new CylinderGeometry(0.003, 0.004, 0.02, 6), new MeshStandardMaterial({ color: '#5B3A1E', roughness: 0.9 }))
queue.position.y = essai.pomme.rayon * 0.92
queue.rotation.z = 0.25
const feuille = new Mesh(new SphereGeometry(1, 10, 6), new MeshStandardMaterial({ color: '#5E9C4B', roughness: 0.7 }))
feuille.scale.set(0.012, 0.003, 0.007)
feuille.position.set(0.012, essai.pomme.rayon * 0.98, 0)
feuille.rotation.z = 0.4
pomme.add(chair, queue, feuille)
pomme.traverse((o) => (o.castShadow = true))
monde.add(pomme)

// ─── Barnabé ─────────────────────────────────────────────────────────────────
const b = await Barnabe.lire(octets(glbUrl), fiche)
const image = new Image()
image.src = pngUrl
await image.decode()
const couleurs = new Texture(image)
couleurs.colorSpace = SRGBColorSpace
couleurs.flipY = false
couleurs.anisotropy = renderer.capabilities.getMaxAnisotropy()
couleurs.needsUpdate = true
const matiere = new MeshStandardMaterial({ map: couleurs, roughness: 0.82 })
const filDeFer = new MeshBasicMaterial({ color: '#3A2A1A', wireframe: true })
b.peau.material = matiere
b.peau.castShadow = true
b.peau.receiveShadow = true
monde.add(b.racine)
const scene = new Scene(b, essai)
const releve = new Releve(b, scene)

// L'ancien Barnabé (formes assemblées, prototypes/personnages-libres), posé à côté pour comparer.
const ancien = makeBarnabe()
{
  const p = newPose()
  const X = b.racine.position.x - 0.95
  const Z = b.racine.position.z + 0.15
  const s = ancien.shape
  p.yaw = Math.PI
  p.footYawL = p.footYawR = Math.PI
  p.hip.set(X, s.stand, Z)
  p.footL.set(X - s.hipX, 0, Z)
  p.footR.set(X + s.hipX, 0, Z)
  const y = s.stand + s.waist + s.shoulderY - 0.4
  p.handL.set(X - s.shoulderX - 0.13, y, Z - 0.03)
  p.handR.set(X + s.shoulderX + 0.13, y, Z - 0.03)
  p.look.set(X, 1, Z - 5)
  p.face = { ...FACES.calme }
  ancien.apply(p, 0, true)
  ancien.root.traverse((o) => {
    o.castShadow = true
    o.receiveShadow = true
  })
}
ancien.root.visible = false
monde.add(ancien.root)

// Le squelette et les volumes de contrôle, pour qui veut voir dessous.
const squelette = new SkeletonHelper(b.racine)
squelette.visible = false
monde.add(squelette)
const volumes = new Group()
volumes.visible = false
monde.add(volumes)
const verre = (c: string) => new MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, depthWrite: false })
const formes = releve.desc.map((d) => {
  const m = d.k === 'e' ? new Mesh(new SphereGeometry(1, 16, 10), verre(d.qui === 'barnabe' ? '#2F6FD0' : '#D0462F')) : d.k === 'c' ? new Mesh(new CapsuleGeometry(1, 1, 4, 10), verre('#2FA36B')) : new Mesh(new BoxGeometry(2, 2, 2), verre('#8A6A3A'))
  volumes.add(m)
  return m
})
const tampon = new Float32Array(releve.taille)
const _a = new Vector3()
const _b = new Vector3()
const _y = new Vector3(0, 1, 0)
function montrerVolumes(): void {
  releve.ecrire(tampon)
  releve.desc.forEach((d, i) => {
    const o = i * 10
    const m = formes[i]
    if (d.k === 'c') {
      _a.set(tampon[o], tampon[o + 1], tampon[o + 2])
      _b.set(tampon[o + 3], tampon[o + 4], tampon[o + 5])
      const r = tampon[o + 6]
      const len = _a.distanceTo(_b)
      m.geometry.dispose()
      m.geometry = new CapsuleGeometry(r, len, 4, 10)
      m.position.copy(_a).add(_b).multiplyScalar(0.5)
      m.quaternion.setFromUnitVectors(_y, _b.sub(_a).normalize())
    } else {
      m.position.set(tampon[o], tampon[o + 1], tampon[o + 2])
      m.quaternion.set(tampon[o + 3], tampon[o + 4], tampon[o + 5], tampon[o + 6])
      m.scale.set(tampon[o + 7], tampon[o + 8], tampon[o + 9])
    }
  })
}

// ─── Les caméras ─────────────────────────────────────────────────────────────
const C = b.racine.position
const VUES: Record<string, [number, number, number, number, number, number]> = {
  face: [C.x + 1.5, 1.25, C.z - 3.4, C.x - 0.05, 0.66, C.z - 0.15],
  cote: [C.x + 3.6, 1.0, C.z - 0.35, C.x, 0.66, C.z - 0.25],
  main: [C.x + 0.85, 1.05, C.z - 1.25, C.x - 0.13, 0.66, C.z - 0.38],
  visage: [C.x + 0.35, 1.15, C.z - 1.55, C.x, 1.02, C.z],
  ancien: [C.x - 0.2, 1.2, C.z - 4.6, C.x - 0.45, 0.66, C.z],
}
function cadrer(nom: string): void {
  const v = VUES[nom]
  camera.position.set(v[0], v[1], v[2])
  orbit.target.set(v[3], v[4], v[5])
  orbit.update()
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

// ─── Les mesures ─────────────────────────────────────────────────────────────
const ko = (n: number) => `${Math.round(n / 1000)} ko`
const poids = { glb: Math.floor((glbUrl.length - glbUrl.indexOf(',') - 1) * 0.75), png: Math.floor((pngUrl.length - pngUrl.indexOf(',') - 1) * 0.75) }
/** Ce que coûte un personnage à lui tout seul : tracés et triangles d'une image, sans ombres. */
function compter(qui: 'nouveau' | 'ancien'): { traces: number; triangles: number } {
  const vis = { n: b.racine.visible, a: ancien.root.visible, d: decor.visible, p: pomme.visible, s: squelette.visible, v: volumes.visible, o: renderer.shadowMap.enabled }
  b.racine.visible = qui === 'nouveau'
  ancien.root.visible = qui === 'ancien'
  decor.visible = pomme.visible = squelette.visible = volumes.visible = false
  sun.castShadow = false
  renderer.info.autoReset = false
  renderer.info.reset()
  renderer.render(monde, camera)
  const out = { traces: renderer.info.render.calls, triangles: renderer.info.render.triangles }
  renderer.info.autoReset = true
  sun.castShadow = true
  b.racine.visible = vis.n
  ancien.root.visible = vis.a
  decor.visible = vis.d
  pomme.visible = vis.p
  squelette.visible = vis.s
  volumes.visible = vis.v
  return out
}
let ips = 0
interface Variante { nom: string; figees: number; strictes: number; peau: number; endroitsPeau: number; pire: { cm: number; quoi: string } | null }
const variantes = variantesJson as Variante[]
const propre = (v: Variante) => v.figees + v.strictes + v.peau === 0
function ecrireMesures(): void {
  const n = compter('nouveau')
  const a = compter('ancien')
  const c = scene.choix
  const M = fiche.mesures
  $('#mesures').innerHTML = `
    <b>Barnabé seul, une image sans ombres</b>
    <table>
      <tr><th></th><th>Nouveau<br>un maillage</th><th>Ancien<br>formes assemblées</th></tr>
      <tr><td>Tracés</td><td>${n.traces}</td><td>${a.traces}</td></tr>
      <tr><td>Triangles</td><td>${n.triangles.toLocaleString('fr')}</td><td>${a.triangles.toLocaleString('fr')}</td></tr>
    </table>
    <p>Modèle : ${ko(poids.glb)} (peau, ${M.os} os, 2 mouvements) + image de couleurs ${ko(poids.png)} (${M.image[0]} × ${M.image[1]}). Fabriqué par script en ${Math.round(M.secondes)} s avec Blender ${M.blender}, à partir de ${M.formes} formes.</p>
    <p>Décidé par la scène, sans coordonnée écrite à la main : il se penche à ${Math.round(c.penche * 100)} %, bras déplié à ${Math.round(c.portee * 100)} % ; doigts fermés à ${c.fermeture.doigts.map((g) => Math.round(g * 100) + ' %').join(', ')}, pouce à ${Math.round(c.fermeture.pouce * 100)} %.</p>
    <b>Contrôle des traversées, sans navigateur</b>
    <p>${controle.images} images relues en ${String(controle.secondes).replace('.', ',')} s, ${controle.points.toLocaleString('fr')} points de peau. Cette scène : ${controle.volumes.figes} traversée aux seuils figés, ${controle.volumes.stricts} en lecture stricte, ${controle.traversees} sur la peau. Écart entre la paume et la prise : ${(controle.prise * 100).toFixed(1).replace('.', ',')} cm.</p>
    <p>La même scène changée sans toucher au code (${variantes.filter(propre).length} propres sur ${variantes.length}) :</p>
    <table class="variantes">
      ${variantes.map((v) => `<tr><td>${v.nom}</td><td>${propre(v) ? 'propre' : `${v.figees + v.strictes ? v.strictes + ' stricte' + (v.strictes > 1 ? 's' : '') + ', ' : ''}peau en ${v.endroitsPeau} endroit${v.endroitsPeau > 1 ? 's' : ''}${v.pire ? `, jusqu'à ${String(v.pire.cm).replace('.', ',')} cm` : ''}`}</td></tr>`).join('')}
    </table>
    <p>Le contrôle ne voit pas : les jointures (aisselle, coude, taille), les doigts d'une même main, la paupière contre l'œil.</p>
    <p>Sur cet appareil : ${ips ? Math.round(ips) + ' images par seconde' : 'mesure en cours'}.</p>`
}

// ─── Le lecteur ──────────────────────────────────────────────────────────────
let t = 0
let vitesse = 1
let joue = !params.has('pause')
const temps = $<HTMLInputElement>('#temps')
temps.max = String(scene.duree)
const ETAPES: [number, string][] = [[0, 'Il regarde la pomme'], [1, 'Il se penche et avance la main'], [2.9, 'Il la prend'], [3.4, 'Il la lève'], [4.9, 'Il la regarde'], [6.9, 'Il la repose'], [8.75, 'Il lâche et se redresse'], [10.6, '']]
function image_(): void {
  const e = scene.poser(t)
  pomme.position.copy(scene.pomme.position)
  pomme.quaternion.copy(scene.pomme.tour)
  if (volumes.visible) montrerVolumes()
  temps.value = String(t)
  $('#horloge').textContent = `${t.toFixed(2)} s`
  let texte = ''
  for (const [t0, x] of ETAPES) if (t >= t0) texte = x
  $('#quoi').textContent = texte
  void e
  renderer.render(monde, camera)
}
function taille(): void {
  const w = innerWidth
  const h = innerHeight
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.fov = w < h ? 46 : 30
  camera.updateProjectionMatrix()
}
addEventListener('resize', taille)
taille()
cadrer(params.get('vue') ?? 'face')
let avant = performance.now()
let vues = 0
let depuis = avant
function boucle(now: number): void {
  const dt = Math.min((now - avant) / 1000, 0.1)
  avant = now
  if (joue) t = (t + dt * vitesse) % scene.duree
  orbit.update()
  image_()
  vues++
  if (now - depuis > 2000) {
    ips = (vues * 1000) / (now - depuis)
    vues = 0
    depuis = now
    if (!$('#mesures').hidden) ecrireMesures()
  }
  requestAnimationFrame(boucle)
}
$('#jouer').onclick = () => {
  joue = !joue
  $('#jouer').textContent = joue ? 'Pause' : 'Lecture'
}
$('#jouer').textContent = joue ? 'Pause' : 'Lecture'
temps.oninput = () => {
  t = Number(temps.value)
  joue = false
  $('#jouer').textContent = 'Lecture'
}
document.querySelectorAll<HTMLButtonElement>('[data-v]').forEach((x) => {
  x.classList.toggle('actif', x.dataset.v === '1')
  x.onclick = () => {
    vitesse = Number(x.dataset.v)
    document.querySelectorAll<HTMLButtonElement>('[data-v]').forEach((y) => y.classList.toggle('actif', y === x))
  }
})
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => (x.onclick = () => cadrer(x.dataset.vue!)))
const voir: Record<string, (on: boolean) => void> = {
  ancien: (on) => {
    ancien.root.visible = on
    if (on) cadrer('ancien')
    else cadrer('face')
  },
  fil: (on) => (b.peau.material = on ? filDeFer : matiere),
  os: (on) => (squelette.visible = on),
  volumes: (on) => (volumes.visible = on),
}
document.querySelectorAll<HTMLButtonElement>('[data-voir]').forEach((x) => {
  x.onclick = () => {
    const on = !x.classList.contains('actif')
    x.classList.toggle('actif', on)
    voir[x.dataset.voir!](on)
  }
})
$('#chiffres').onclick = () => {
  const m = $('#mesures')
  m.hidden = !m.hidden
  $('#chiffres').classList.toggle('actif', !m.hidden)
  if (!m.hidden) ecrireMesures()
}
requestAnimationFrame(boucle)

// Pour les outils (captures, relevé) : poser la scène à un instant, cadrer, compter.
Object.assign(window, {
  essai: {
    duree: scene.duree, choix: scene.choix, fiche,
    voir(tt: number, vue?: string) {
      joue = false
      t = tt
      if (vue) cadrer(vue)
      image_()
    },
    camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) {
      camera.position.set(px, py, pz)
      orbit.target.set(tx, ty, tz)
      orbit.update()
      image_()
    },
    option(nom: string, on: boolean) {
      voir[nom](on)
      image_()
    },
    compter,
    poids,
  },
})
void Quaternion
