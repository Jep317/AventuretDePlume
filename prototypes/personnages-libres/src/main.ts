// Le lecteur : il joue la scène, la met en pause, avance dans le temps et laisse tourner la caméra.
import {
  Color, DirectionalLight, HemisphereLight, NeutralToneMapping, PCFSoftShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { makeBarnabe, makePlume } from './characters'
import { shadows } from './kit'
import { clamp } from './mathx'
import { makeRoom } from './room'
import { makeFilm } from './sequence'
import './ui.css'

const canvas = document.getElementById('vue') as HTMLCanvasElement
const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap
renderer.outputColorSpace = SRGBColorSpace
renderer.toneMapping = NeutralToneMapping
renderer.toneMappingExposure = 1.02

const scene = new Scene()
scene.background = new Color('#E9D3B0')
const camera = new PerspectiveCamera(30, 16 / 9, 0.1, 60)

scene.add(new HemisphereLight('#FFF7EA', '#E2C29C', 1.7))
const sun = new DirectionalLight('#FFE7BF', 1.95)
sun.position.set(-2.3, 6, 4.9)
sun.target.position.set(0, 0, -0.6)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
const sc = sun.shadow.camera
sc.left = -4.2
sc.right = 4.2
sc.top = 4.2
sc.bottom = -4.2
sc.near = 1
sc.far = 16
sun.shadow.bias = -0.0005
sun.shadow.normalBias = 0.025
sun.shadow.radius = 5
scene.add(sun, sun.target)
const fill = new DirectionalLight('#E6EEFF', 0.85)
fill.position.set(4.6, 2.4, 3.4)
scene.add(fill)

const room = makeRoom()
const barnabe = makeBarnabe()
const plume = makePlume()
scene.add(room.group, barnabe.root, plume.root)
shadows(room.group, true, true)
shadows(barnabe.root)
shadows(plume.root)
room.bubbleB.sprite.castShadow = false

const film = makeFilm(room, barnabe, plume)

// ─── L'interface ─────────────────────────────────────────────────────────────
const ui = document.getElementById('ui') as HTMLDivElement
ui.innerHTML = `
  <div class="chapitres"></div>
  <div class="barre">
    <button class="jouer" aria-label="Lecture ou pause"></button>
    <input class="temps" type="range" min="0" max="1000" value="0" aria-label="Avancer dans la scène" />
    <button class="vitesse" aria-label="Vitesse">×1</button>
    <button class="camera" aria-label="Caméra">Caméra libre</button>
    <button class="plein" aria-label="Plein écran">⛶</button>
  </div>
  <div class="aide"></div>`
const playBtn = ui.querySelector('.jouer') as HTMLButtonElement
const range = ui.querySelector('.temps') as HTMLInputElement
const speedBtn = ui.querySelector('.vitesse') as HTMLButtonElement
const camBtn = ui.querySelector('.camera') as HTMLButtonElement
const fullBtn = ui.querySelector('.plein') as HTMLButtonElement
const chapters = ui.querySelector('.chapitres') as HTMLDivElement
const help = ui.querySelector('.aide') as HTMLDivElement

let time = 0
let playing = true
let speed = 1
let free = false
let needReset = true
let scrubbing = false

film.chapters.forEach((c, i) => {
  const b = document.createElement('button')
  b.textContent = `${i + 1}. ${c.name}`
  b.addEventListener('click', () => seek(c.t))
  chapters.appendChild(b)
})

function seek(t: number) {
  time = clamp(t, 0, film.duration)
  needReset = true
}
function setPlaying(p: boolean) {
  playing = p
  playBtn.textContent = p ? '❚❚' : '▶'
}
setPlaying(true)
playBtn.addEventListener('click', () => {
  if (!playing && time >= film.duration - 0.05) seek(0)
  setPlaying(!playing)
})
range.addEventListener('input', () => {
  scrubbing = true
  seek((Number(range.value) / 1000) * film.duration)
})
range.addEventListener('change', () => (scrubbing = false))
const speeds = [1, 0.5, 0.25]
speedBtn.addEventListener('click', () => {
  speed = speeds[(speeds.indexOf(speed) + 1) % speeds.length]
  speedBtn.textContent = speed === 1 ? '×1' : speed === 0.5 ? '×½' : '×¼'
})
const controls = new OrbitControls(camera, canvas)
controls.enabled = false
controls.enableDamping = true
controls.minDistance = 0.8
controls.maxDistance = 9
controls.maxPolarAngle = Math.PI / 2 - 0.03
controls.enablePan = false
function setFree(f: boolean) {
  free = f
  controls.enabled = f
  camBtn.textContent = f ? 'Caméra du film' : 'Caméra libre'
  camBtn.classList.toggle('actif', f)
  help.textContent = f ? 'Glisse pour tourner autour des personnages, pince pour t’approcher.' : ''
}
camBtn.addEventListener('click', () => setFree(!free))
fullBtn.addEventListener('click', () => {
  const el = document.documentElement
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
  else void el.requestFullscreen?.().catch(() => {})
})

function resize() {
  const w = window.innerWidth
  const h = window.innerHeight
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  document.body.classList.toggle('portrait', h > w)
}
window.addEventListener('resize', resize)
resize()

const target = new Vector3()
/** Garde le même champ horizontal qu'en 16/9, pour que rien ne sorte de l'image sur un écran étroit. */
function setFov(v: number) {
  const half = Math.tan((v * Math.PI) / 360) * (16 / 9)
  const fov = (Math.atan(half / Math.max(camera.aspect, 0.4)) * 360) / Math.PI
  camera.fov = clamp(Math.max(v, fov), 10, 80)
  camera.updateProjectionMatrix()
}

function step(dt: number) {
  if (needReset) {
    // Après un saut dans le temps, on laisse les choses souples retomber en place.
    const back = Math.min(time, 0.7)
    film.update(time - back, 0, true)
    for (let i = 1; i <= 14; i++) film.update(time - back + (back * i) / 14, back / 14 || 0.016, false)
    needReset = false
  }
  const shot = film.update(time, dt, false)
  if (free) {
    controls.target.lerp(shot.target, 0.08)
    controls.update()
  } else {
    camera.position.copy(shot.pos)
    target.copy(shot.target)
    camera.lookAt(target)
    controls.target.copy(target)
  }
  setFov(free ? 32 : shot.fov)
  // Relecture : une caméra posée à la main, pour regarder un contact de près.
  const spy = (window as unknown as { spy?: number[] }).spy
  if (spy) {
    camera.position.set(spy[0], spy[1], spy[2])
    camera.lookAt(spy[3], spy[4], spy[5])
    setFov(spy[6] ?? 30)
  }
}

let last = performance.now()
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  if (playing && !scrubbing) {
    time += dt * speed
    if (time >= film.duration) {
      time = film.duration
      setPlaying(false)
    }
  }
  step(playing ? dt * speed : 0.016)
  if (!scrubbing) range.value = String(Math.round((time / film.duration) * 1000))
  renderer.render(scene, camera)
  requestAnimationFrame(frame)
}

// Pour relire la scène image par image : #t=12.5 ouvre en pause à cet instant.
const m = /t=([\d.]+)/.exec(location.hash)
if (m) {
  seek(Number(m[1]))
  setPlaying(false)
}
if (location.hash.includes('libre')) setFree(true)
if (location.hash.includes('nu')) ui.style.display = 'none'
const dbg = window as unknown as { film: unknown; seek: (t: number) => void; camera: PerspectiveCamera; barnabe: unknown; plume: unknown; room: unknown }
dbg.film = film
dbg.barnabe = barnabe
dbg.plume = plume
dbg.room = room
dbg.seek = (t: number) => {
  seek(t)
  setPlaying(false)
}
dbg.camera = camera
requestAnimationFrame(frame)
