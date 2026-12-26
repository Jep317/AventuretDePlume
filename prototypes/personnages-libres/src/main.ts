// Le lecteur : il joue la scène, la met en pause, avance dans le temps et laisse tourner la caméra.
import {
  Color, DirectionalLight, HemisphereLight, type Mesh, NeutralToneMapping, PCFSoftShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { makeBarnabe, makePlume, type Character } from './characters'
import { setDetail, shadows } from './kit'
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

let room = makeRoom()
let barnabe = makeBarnabe()
let plume = makePlume()
let film = makeFilm(room, barnabe, plume)
const extras: Character[] = []
let detailNow = 1

function mount() {
  scene.add(room.group, barnabe.root, plume.root)
  shadows(room.group, true, true)
  shadows(barnabe.root)
  shadows(plume.root)
  room.bubbleB.sprite.castShadow = false
}
mount()

/** Reconstruit toute la scène avec des formes plus ou moins fines (pour la mesure). */
function build(detail: number) {
  if (detail === detailNow) return
  detailNow = detail
  for (const o of [room.group, barnabe.root, plume.root, ...extras.map((e) => e.root)]) {
    scene.remove(o)
    o.traverse((c) => {
      const m = c as Mesh
      if (!m.isMesh) return
      m.geometry.dispose()
      for (const mm of Array.isArray(m.material) ? m.material : [m.material]) {
        ;(mm as { map?: { dispose(): void } | null }).map?.dispose()
        mm.dispose()
      }
    })
  }
  extras.length = 0
  setDetail(detail)
  room = makeRoom()
  barnabe = makeBarnabe()
  plume = makePlume()
  film = makeFilm(room, barnabe, plume)
  mount()
  needReset = true
  Object.assign(window, { film, barnabe, plume, room })
}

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
    <button class="mesure" aria-label="Mesurer la fluidité">Mesure</button>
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

// ─── La mesure : fluidité, chargement et mémoire sur l'appareil qui regarde ──
//
// Elle rejoue six secondes de la rencontre dans cinq réglages (2, 4 puis 6 personnages, avec et
// sans ombres) et note la durée de chaque image. Le résultat s'affiche en clair et se copie.
type Shade = 'tout' | 'persos' | 'aucune'
interface Phase { name: string; chars: number; shade: Shade; ratio: number; detail: number }
const FULL: Phase = { name: 'Le film tel quel', chars: 2, shade: 'tout', ratio: 2, detail: 1 }
const LIGHT: Phase = { name: 'Tout allégé', chars: 2, shade: 'persos', ratio: 1.5, detail: 0.5 }
const PHASES: Phase[] = [
  FULL,
  { ...FULL, name: 'Écran moins fin', ratio: 1.5 },
  { ...FULL, name: 'Ombres des personnages seules', shade: 'persos' },
  { ...FULL, name: 'Formes simplifiées', detail: 0.5 },
  LIGHT,
  { ...LIGHT, name: 'Tout allégé, sans ombre portée', shade: 'aucune' },
  { ...LIGHT, name: 'Tout allégé, 6 personnages', chars: 6 },
]
const PHASE_TIME = 5.5
const WARM = 1.5
const LOOP = [70.4, 76.0]
const OFFSETS = [[-0.95, -0.95], [-0.95, -0.95], [0.9, -1.0], [0.9, -1.0]]
let firstFrame = -1
let calcMs = 0
let measure: null | { phase: number; start: number; frames: number[]; calc: number[]; rows: string[][] } = null
const panel = document.createElement('div')
panel.className = 'mesure-panneau'
panel.hidden = true
document.body.appendChild(panel)
const mesBtn = ui.querySelector('.mesure') as HTMLButtonElement

function setScene(ph: Phase) {
  build(ph.detail)
  while (extras.length < ph.chars - 2) {
    const c = extras.length % 2 === 0 ? makeBarnabe() : makePlume()
    shadows(c.root)
    c.root.position.set(OFFSETS[extras.length][0], 0, OFFSETS[extras.length][1])
    scene.add(c.root)
    extras.push(c)
  }
  extras.forEach((c, i) => (c.root.visible = i < ph.chars - 2))
  // Les ombres : tout le décor en projette, ou seulement les personnages, ou rien (il reste
  // les ombres douces posées au sol).
  sun.castShadow = ph.shade !== 'aucune'
  shadows(room.group, ph.shade === 'tout', true)
  room.bubbleB.sprite.castShadow = false
  const size = ph.shade === 'tout' ? 2048 : 1024
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.mapSize.set(size, size)
    sun.shadow.map?.dispose()
    sun.shadow.map = null
  }
  renderer.setPixelRatio(Math.min(ph.ratio, window.devicePixelRatio))
  resize()
}
function percentile(sorted: number[], q: number) {
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))]
}
function closePhase() {
  if (!measure) return
  const f = measure.frames.slice().sort((a, b) => a - b)
  const mean = f.reduce((a, b) => a + b, 0) / Math.max(1, f.length)
  const worst = percentile(f, 0.99)
  const long = f.filter((x) => x > 50).length
  const calc = measure.calc.reduce((a, b) => a + b, 0) / Math.max(1, measure.calc.length)
  measure.rows.push([PHASES[measure.phase].name, (1000 / mean).toFixed(0), (1000 / worst).toFixed(0), String(long), calc.toFixed(1), String(Math.round(renderer.info.render.triangles / 1000)), String(renderer.info.render.calls)])
}
function deviceLines(): string[] {
  const gl = renderer.getContext()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'inconnue'
  const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const info = renderer.info
  return [
    `Première image : ${(firstFrame / 1000).toFixed(2)} s après l'ouverture`,
    nav && nav.decodedBodySize ? `Poids de la page : ${(nav.decodedBodySize / 1024).toFixed(0)} ko (${(nav.transferSize / 1024).toFixed(0)} ko transférés)` : 'Poids de la page : non donné par ce navigateur',
    mem ? `Mémoire du programme : ${(mem.usedJSHeapSize / 1048576).toFixed(0)} Mo` : 'Mémoire du programme : non donnée par ce navigateur',
    `Formes en mémoire : ${info.memory.geometries}, images : ${info.memory.textures}`,
    `Écran : ${window.innerWidth} × ${window.innerHeight}, densité ${window.devicePixelRatio} (utilisée : ${renderer.getPixelRatio()})`,
    `Carte graphique : ${gpu}`,
    `Navigateur : ${navigator.userAgent}`,
  ]
}
function showResult() {
  if (!measure) return
  const head = ['Réglage', 'Images/s', 'Pire centième', 'Images > 50 ms', 'Calcul (ms)', 'Triangles (milliers)', 'Tracés']
  const text = [head.join(' | '), ...measure.rows.map((r) => r.join(' | ')), '', ...deviceLines()].join('\n')
  panel.innerHTML = `<h2>Mesure terminée</h2>
    <table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${measure.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>
    <p>« Pire centième » : la cadence pendant le pire centième du temps. « Calcul » : le temps passé à poser les personnages, par image. « Tracés » : le nombre d'objets envoyés à la carte graphique par image.</p>
    <div class="actions"><button class="copier">Copier le résultat</button><button class="fermer">Fermer</button></div>
    <textarea readonly rows="7"></textarea>`
  const area = panel.querySelector('textarea') as HTMLTextAreaElement
  area.value = text
  ;(panel.querySelector('.copier') as HTMLButtonElement).addEventListener('click', (e) => {
    area.select()
    const done = () => ((e.target as HTMLButtonElement).textContent = 'Copié')
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => document.execCommand('copy') && done())
    else if (document.execCommand('copy')) done()
  })
  ;(panel.querySelector('.fermer') as HTMLButtonElement).addEventListener('click', () => (panel.hidden = true))
  measure = null
  setScene(FULL)
  ui.style.visibility = ''
  setPlaying(false)
}
/** Le bandeau n'est réécrit qu'au changement de réglage, pour ne pas fausser la mesure. */
function announce(phase: number) {
  panel.innerHTML = `<p class="cours">Mesure ${phase + 1} sur ${PHASES.length} : ${PHASES[phase].name}<br>Ne touche pas l'écran, cela dure ${PHASES.length * PHASE_TIME} secondes en tout.</p>`
}
function startMeasure() {
  measure = { phase: 0, start: performance.now(), frames: [], calc: [], rows: [] }
  setFree(false)
  setScene(PHASES[0])
  ui.style.visibility = 'hidden'
  panel.hidden = false
  announce(0)
  seek(LOOP[0])
  setPlaying(true)
}
mesBtn.addEventListener('click', startMeasure)

let last = performance.now()
function frame(now: number) {
  const raw = now - last
  const dt = Math.min(0.05, raw / 1000)
  last = now
  if (firstFrame < 0) firstFrame = performance.now()
  if (measure) {
    const el = (now - measure.start) / 1000
    if (el > WARM) {
      measure.frames.push(raw)
      measure.calc.push(calcMs)
    }
    if (el > PHASE_TIME) {
      closePhase()
      measure.phase++
      if (measure.phase >= PHASES.length) showResult()
      else {
        measure.start = now
        measure.frames = []
        measure.calc = []
        setScene(PHASES[measure.phase])
        announce(measure.phase)
      }
    }
    if (time >= LOOP[1]) seek(LOOP[0])
  }
  if (playing && !scrubbing) {
    time += dt * speed
    if (time >= film.duration) {
      time = film.duration
      setPlaying(false)
    }
  }
  const c0 = performance.now()
  step(playing ? dt * speed : 0.016)
  extras.forEach((c, i) => c.root.visible && c.apply(i % 2 === 0 ? film.poses.barnabe : film.poses.plume, dt, false))
  calcMs = performance.now() - c0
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
if (location.hash.includes('mesure')) startMeasure()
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
