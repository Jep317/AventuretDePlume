// La page du premier tableau réel : la poste du village (scene/poste.json). Elle ne décide de rien :
// les modèles viennent de l'atelier (modele/), le geste de src/donner.ts, le compte rendu du
// contrôle de scene/poste.controle.json. Seuls les fichiers de ce tableau sont rangés dans la page.
import {
  AmbientLight, BoxGeometry, CapsuleGeometry, CircleGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFSoftShadowMap, PerspectiveCamera, Scene as Scene3, SphereGeometry, SRGBColorSpace, Texture, Vector3, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { DonnerGlisser } from './donner'
import { Releve, Tableau, type DefTableau, type Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/barnabe/barnabe.glb', '../modele/plume/plume.glb', '../modele/objets/{lettre,boite_lettres,poste}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/barnabe/barnabe.png', '../modele/plume/plume.png', '../modele/objets/{lettre,boite_lettres,poste}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/barnabe/barnabe.json', '../modele/plume/plume.json', '../modele/objets/{lettre,boite_lettres,poste}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const DEF = (await import('../scene/poste.json')).default as unknown as DefTableau
const CONTROLE = import.meta.glob('../scene/poste.controle.json', { import: 'default', eager: true }) as Record<string, ControleRendu>
interface ControleRendu { images: number; points: number; traversees: number; endroits: { quoi: string; max: number }[]; prise: number; poignet: number; secondes: number; propre: boolean; volumes: { figes: number; stricts: number } }
const octets = (url: string): ArrayBuffer => {
  const b = atob(url.slice(url.indexOf(',') + 1))
  const out = new Uint8Array(b.length)
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i)
  return out.buffer
}
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

// ─── Le rendu (la lumière et la caméra sont au jeu ; tout ce qui a une forme vient de l'atelier) ───
const canvas = $<HTMLCanvasElement>('#vue')
const renderer = new WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap
const monde = new Scene3()
monde.background = new Color('#E9D9BE')
const camera = new PerspectiveCamera(32, 2, 0.1, 40)
const orbit = new OrbitControls(camera, canvas)
orbit.enablePan = false
orbit.maxPolarAngle = 1.5
orbit.minDistance = 0.4
orbit.maxDistance = 7
monde.add(new HemisphereLight('#FFF6E5', '#B89F7E', 1.0), new AmbientLight('#FFFFFF', 0.22))
const soleil = new DirectionalLight('#FFEBD0', 2.0)          // la lumière de la fenêtre, à gauche
soleil.position.set(-2.6, 3.2, 1.8)
soleil.castShadow = true
soleil.shadow.mapSize.set(2048, 2048)
Object.assign(soleil.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -1.2, near: 0.5, far: 10 })
soleil.shadow.bias = -0.0006
soleil.shadow.normalBias = 0.02
monde.add(soleil)
const lampe = new DirectionalLight('#FFF7EA', 0.55)
lampe.position.set(2, 2.5, 3)
monde.add(lampe)
const sol = new Mesh(new CircleGeometry(4, 48), new MeshStandardMaterial({ color: '#C9A274', roughness: 0.95 }))
sol.rotation.x = -Math.PI / 2
sol.position.y = -0.001
sol.receiveShadow = true
monde.add(sol)

async function image(chemin: string): Promise<Texture> {
  const img = new Image()
  img.src = PNG['../modele/' + chemin]
  await img.decode()
  const t = new Texture(img)
  t.colorSpace = SRGBColorSpace
  t.flipY = false
  t.anisotropy = renderer.capabilities.getMaxAnisotropy()
  t.needsUpdate = true
  return t
}

// ─── Le tableau ──────────────────────────────────────────────────────────────
const T = await Tableau.monter(DEF, res)
for (const [id, p] of T.persos) {
  p.peau.material = new MeshStandardMaterial({ map: await image(`${id}/${p.fiche.images['']}`), roughness: 0.82 })
  p.peau.castShadow = p.peau.receiveShadow = true
  monde.add(p.racine)
}
for (const o of T.peaux) {
  o.mesh.material = new MeshStandardMaterial({ map: await image(`objets/${o.fiche.images['']}`), roughness: 0.78 })
  o.mesh.castShadow = o.fiche.id !== 'poste'
  o.mesh.receiveShadow = true
}
for (const o of [...T.meubles.values(), ...T.objets.values()]) monde.add(o.racine)
const geste = new DonnerGlisser(T)
const releve = new Releve(T)

// Les volumes de contrôle, pour qui veut voir dessous.
const volumes = new Group()
volumes.visible = false
monde.add(volumes)
const verre = (c: string) => new MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, depthWrite: false })
const formes = releve.desc.map((d) => {
  const m = d.k === 'e' ? new Mesh(new SphereGeometry(1, 16, 10), verre(d.genre === 'objet' ? '#D0462F' : '#2F6FD0')) : d.k === 'c' ? new Mesh(new CapsuleGeometry(1, 1, 4, 10), verre('#2FA36B')) : new Mesh(new BoxGeometry(2, 2, 2), verre('#8A6A3A'))
  m.visible = d.qui !== 'decor'
  volumes.add(m)
  return m
})
const tampon = new Float32Array(releve.taille)
const _a = new Vector3(), _b = new Vector3(), _y = new Vector3(0, 1, 0)
function montrerVolumes(): void {
  releve.ecrire(tampon)
  releve.desc.forEach((d, i) => {
    const o = i * 10, m = formes[i]
    if (d.k === 'c') {
      _a.set(tampon[o], tampon[o + 1], tampon[o + 2])
      _b.set(tampon[o + 3], tampon[o + 4], tampon[o + 5])
      m.geometry.dispose()
      m.geometry = new CapsuleGeometry(tampon[o + 6], _a.distanceTo(_b), 4, 10)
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
const VUES: Record<string, number[]> = {
  face: [0.3, 1.05, 2.5, -0.05, 0.52, -0.12],
  remise: [0.05, 0.85, 1.35, -0.12, 0.58, 0.0],
  fente: [-0.25, 1.0, 0.75, -0.06, 0.5, -0.2],
  haut: [0.1, 3.0, 1.4, -0.05, 0.3, -0.1],
}
function cadrer(nom: string): void {
  const v = VUES[nom] ?? VUES.face
  camera.position.set(v[0], v[1], v[2])
  orbit.target.set(v[3], v[4], v[5])
  orbit.update()
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

// ─── La lecture ──────────────────────────────────────────────────────────────
let t = 0, vitesse = 1, joue = !params.has('pause')
const temps = $<HTMLInputElement>('#temps')
temps.max = String(geste.duree)
const MOMENTS: [number, string][] = [[0, 'Barnabé tient la lettre'], [0.6, 'il la tend'], [1.3, 'Plume la prend du bout des doigts'], [3.25, 'Barnabé la lâche'], [3.6, 'Plume la regarde'], [5.2, 'elle la porte à la boîte'], [6.6, 'elle la glisse dans la fente'], [7.6, 'elle la lâche'], [8.2, 'Barnabé approuve']]
function poser(): void {
  geste.jouer(t)
  if (volumes.visible) montrerVolumes()
  temps.value = String(t)
  $('#horloge').textContent = `${t.toFixed(2)} s`
  $('#quoi').textContent = [...MOMENTS].reverse().find((m) => t >= m[0])![1]
}
$('#jouer').onclick = () => { joue = !joue; $('#jouer').textContent = joue ? 'Pause' : 'Jouer' }
temps.oninput = () => { t = Number(temps.value); joue = false; $('#jouer').textContent = 'Jouer'; poser() }
document.querySelectorAll<HTMLButtonElement>('[data-v]').forEach((b) => (b.onclick = () => {
  vitesse = Number(b.dataset.v)
  document.querySelectorAll('[data-v]').forEach((x) => x.classList.toggle('actif', x === b))
}))
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
$<HTMLButtonElement>('[data-voir="volumes"]').onclick = (e) => {
  volumes.visible = !volumes.visible
  ;(e.target as HTMLElement).classList.toggle('actif', volumes.visible)
  poser()
}
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
const C = Object.values(CONTROLE)[0]
const ch = geste.choix
$('#mesures').innerHTML = `
  <p><b>${DEF.nom}</b></p>
  <p>Gestes : tendre, prendre en pince, glisser dans une fente (src/donner.ts, src/gestes.ts). Barnabé se penche à ${Math.round(ch.pencheDonneur * 100)} %, Plume à ${Math.round(ch.pencheReceveur.prendre * 100)} % pour prendre et ${Math.round(ch.pencheReceveur.fente * 100)} % à la fente.</p>
  ${C ? `<p>Contrôle (${C.images} images, ${C.points} points de peau) : <b>${C.propre ? 'propre' : 'à reprendre'}</b>. Peau : ${C.traversees} traversées en ${C.endroits.length} endroits${C.endroits[0] ? ` (pire ${(C.endroits[0].max * 100).toFixed(1)} cm, ${C.endroits[0].quoi})` : ''}. Volumes : ${C.volumes.stricts} lectures strictes. Pince sur la prise : écart le plus grand ${(C.prise * 1000).toFixed(1)} mm. Poignet plié au plus de ${Math.round(C.poignet * 57.3)}°.</p>` : '<p>Pas encore contrôlé.</p>'}`

function taille(): void {
  const w = innerWidth, h = innerHeight
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.updateProjectionMatrix()
}
addEventListener('resize', taille)
taille()
cadrer(params.get('vue') ?? 'face')
let avant = performance.now()
renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min((now - avant) / 1000, 0.1)
  avant = now
  if (joue) { t = (t + dt * vitesse) % geste.duree; poser() }
  renderer.render(monde, camera)
})
poser()

// Pour les captures (outils/vues.cjs).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { t = x; joue = false; if (vue) cadrer(vue); poser(); renderer.render(monde, camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { camera.position.set(px, py, pz); orbit.target.set(tx, ty, tz); orbit.update(); renderer.render(monde, camera) },
  option(o: string, on: boolean) { if (o === 'volumes') { volumes.visible = on; poser() } },
  regler() {},
}
