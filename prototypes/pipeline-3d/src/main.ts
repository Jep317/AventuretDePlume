// La page d'aperçu de la chaîne de production. Elle ne décide de rien : les modèles viennent de
// l'atelier (modele/), les gestes et leurs plans du contrôle (scene/*.plan.json). Deux modes :
//   - Scène : le personnage prend la pomme sur la table (le geste contrôlé) ;
//   - Atelier : le personnage seul, pour voir ses mouvements, ses expressions, ses tenues, ses pièces.
// De quoi juger : ralenti, caméras, fil de fer, squelette, volumes de contrôle, mesures.
import {
  AmbientLight, BoxGeometry, CapsuleGeometry, CircleGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFSoftShadowMap, PerspectiveCamera, Scene as Scene3, SkeletonHelper, SkinnedMesh, SphereGeometry, SRGBColorSpace, Texture, Vector3, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Piece, type Fiche, type FichePiece, Personnage } from './personnage'
import { PLAN, PrendreMontrer, type Plan } from './prise'
import { Releve, Tableau, type DefTableau, type Ressources } from './tableau'
import './page.css'

// ─── Les fichiers de l'atelier, rangés dans la page ──────────────────────────────────────────────
const GLB = import.meta.glob('../modele/**/*.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob('../modele/**/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob('../modele/**/*.json', { import: 'default', eager: true }) as Record<string, unknown>
const SCENES = import.meta.glob('../scene/*.json', { import: 'default', eager: true }) as Record<string, unknown>
const octets = (url: string): ArrayBuffer => {
  const b = atob(url.slice(url.indexOf(',') + 1))
  const out = new Uint8Array(b.length)
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i)
  return out.buffer
}
const res: Ressources = {
  glb: async (c) => octets(GLB['../modele/' + c]),
  fiche: async (c) => FICHES['../modele/' + c],
}
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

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
orbit.minDistance = 0.4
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
const sol = new Mesh(new CircleGeometry(4.5, 48), new MeshStandardMaterial({ color: '#D9B98C', roughness: 0.9 }))
sol.rotation.x = -Math.PI / 2
sol.receiveShadow = true
monde.add(sol)

const images = new Map<string, Texture>()
async function image(chemin: string): Promise<Texture> {
  let t = images.get(chemin)
  if (!t) {
    const img = new Image()
    img.src = PNG['../modele/' + chemin]
    await img.decode()
    t = new Texture(img)
    t.colorSpace = SRGBColorSpace
    t.flipY = false
    t.anisotropy = renderer.capabilities.getMaxAnisotropy()
    t.needsUpdate = true
    images.set(chemin, t)
  }
  return t
}
const poidsDe = (url: string) => Math.floor((url.length - url.indexOf(',') - 1) * 0.75)
const filDeFer = new MeshBasicMaterial({ color: '#3A2A1A', wireframe: true })

// ─── Un plateau par personnage : son tableau, son geste, ses pièces ─────────────────────────────
interface Controle { images: number; points: number; traversees: number; prise: number; secondes: number; propre: boolean; volumes: { figes: number; stricts: number }; recherche: { essayes: number; secondes: number } | null }
interface Variante { nom: string; propre: boolean; strictes: number; endroitsPeau: number; pire: { cm: number; quoi: string } | null; essais: number }
interface Plateau {
  id: string
  T: Tableau
  b: Personnage
  geste: PrendreMontrer
  releve: Releve
  racine: Group
  decor: Group
  matieres: Map<SkinnedMesh, MeshStandardMaterial>
  pieces: Map<string, FichePiece>
  tenue: string
  squelette: SkeletonHelper
  controle?: Controle
  variantes?: Variante[]
}
const PERSOS = Object.keys(FICHES).filter((k) => (FICHES[k] as { genre?: string }).genre === 'personnage').map((k) => (FICHES[k] as Fiche).id).sort()
const plateaux = new Map<string, Plateau>()
const sceneDe = (id: string) => (id === 'barnabe' ? 'pomme' : `pomme-${id}`)

async function plateau(id: string): Promise<Plateau> {
  const deja = plateaux.get(id)
  if (deja) return deja
  const def = SCENES[`../scene/${sceneDe(id)}.json`] as DefTableau
  const plan = { ...PLAN, ...((SCENES[`../scene/${sceneDe(id)}.plan.json`] as { plan?: Partial<Plan> } | undefined)?.plan ?? {}) }
  const T = await Tableau.monter(def, res)
  const b = T.persos.get(def.geste!.qui)!
  const d = def.personnages.find((p) => p.id === def.geste!.qui)!
  const racine = new Group()
  const decor = new Group()
  const matieres = new Map<SkinnedMesh, MeshStandardMaterial>()
  const habiller = async (peau: SkinnedMesh, chemin: string) => {
    const m = new MeshStandardMaterial({ map: await image(chemin), roughness: 0.82 })
    peau.material = m
    peau.castShadow = peau.receiveShadow = true
    matieres.set(peau, m)
  }
  const tenue = d.tenue ?? ''
  await habiller(b.peau, `${id}/${b.fiche.images[tenue]}`)
  // Toutes les pièces taillées pour lui sont chargées ; celles que le tableau ne lui met pas sont rangées.
  const pieces = new Map<string, FichePiece>()
  for (const k of Object.keys(FICHES)) {
    const f = FICHES[k] as FichePiece
    if (f.genre !== 'piece' || f.pour !== id) continue
    const portee = b.pieces.has(f.id)
    const peau = b.pieces.get(f.id)?.peau ?? b.porter(await Piece.lire(await res.glb(`${id}/${f.id}.glb`), f))
    await habiller(peau, `${id}/${f.images['']}`)
    pieces.set(f.id, f)
    if (!portee) b.retirer(f.id)
  }
  for (const o of T.peaux) {
    o.mesh.material = new MeshStandardMaterial({ map: await image(`objets/${o.fiche.images['']}`), roughness: o.fiche.id === 'pomme' ? 0.45 : 0.75 })
    o.mesh.castShadow = o.mesh.receiveShadow = true
  }
  for (const o of [...T.meubles.values(), ...T.objets.values()]) decor.add(o.racine)
  racine.add(b.racine, decor)
  const squelette = new SkeletonHelper(b.racine)
  squelette.visible = false
  racine.add(squelette)
  const P: Plateau = { id, T, b, geste: new PrendreMontrer(T, plan), releve: new Releve(T), racine, decor, matieres, pieces, tenue, squelette,
    controle: SCENES[`../scene/${sceneDe(id)}.controle.json`] as Controle | undefined, variantes: SCENES[`../scene/${sceneDe(id)}.variantes.json`] as Variante[] | undefined }
  plateaux.set(id, P)
  return P
}

// ─── L'état de la page ───────────────────────────────────────────────────────────────────────
let P!: Plateau
let mode: 'scene' | 'seul' = params.get('mode') === 'seul' ? 'seul' : 'scene'
const atelier = { mouvement: 'repos', expression: 'neutre', parle: false, regard: true }
let t = 0
let vitesse = 1
let joue = !params.has('pause')
let fil = false

// Les volumes de contrôle, pour qui veut voir dessous.
const volumes = new Group()
volumes.visible = false
monde.add(volumes)
const verre = (c: string) => new MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, depthWrite: false })
let formes: Mesh[] = []
let tampon = new Float32Array(0)
function preparerVolumes(): void {
  volumes.clear()
  P.releve = new Releve(P.T)
  formes = P.releve.desc.map((d) => {
    const m = d.k === 'e' ? new Mesh(new SphereGeometry(1, 16, 10), verre(d.genre === 'objet' ? '#D0462F' : '#2F6FD0')) : d.k === 'c' ? new Mesh(new CapsuleGeometry(1, 1, 4, 10), verre('#2FA36B')) : new Mesh(new BoxGeometry(2, 2, 2), verre('#8A6A3A'))
    volumes.add(m)
    return m
  })
  tampon = new Float32Array(P.releve.taille)
}
const _a = new Vector3()
const _b = new Vector3()
const _y = new Vector3(0, 1, 0)
function montrerVolumes(): void {
  P.releve.ecrire(tampon)
  P.releve.desc.forEach((d, i) => {
    const o = i * 10
    const m = formes[i]
    m.visible = mode === 'scene' || d.qui === P.id
    if (d.k === 'c') {
      _a.set(tampon[o], tampon[o + 1], tampon[o + 2])
      _b.set(tampon[o + 3], tampon[o + 4], tampon[o + 5])
      const r = tampon[o + 6]
      m.geometry.dispose()
      m.geometry = new CapsuleGeometry(r, _a.distanceTo(_b), 4, 10)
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
let vueCourante = params.get('vue') ?? 'face'
function cadrer(nom: string): void {
  vueCourante = nom
  const C = P.b.racine.position
  const H = P.b.fiche.taille
  const k = H / 1.3
  const seul = mode === 'seul'
  const V: Record<string, number[]> = seul
    ? { face: [C.x + 0.5 * k, H * 0.75, C.z - 3.3 * k, C.x, H * 0.5, C.z], cote: [C.x + 3.3 * k, H * 0.7, C.z - 0.3, C.x, H * 0.5, C.z], main: [C.x + 0.9 * k, H * 0.75, C.z - 1.3 * k, C.x - 0.2 * k, H * 0.45, C.z - 0.1], visage: [C.x + 0.25 * Math.max(k, 0.8), H * 0.9, C.z - 1.5 * Math.max(k, 0.8), C.x, H * 0.8, C.z], profil: [C.x + 1.3 * Math.max(k, 0.8), H * 0.8, C.z - 0.3 * k, C.x, H * 0.8, C.z - 0.3 * k] }
    : { face: [C.x + 1.5, 1.25, C.z - 3.4, C.x - 0.05, 0.66 * Math.max(k, 0.85), C.z - 0.15], cote: [C.x + 3.6, 1.0, C.z - 0.35, C.x, 0.6, C.z - 0.25], main: [C.x + 0.85, 1.05, C.z - 1.25, C.x - 0.13, 0.62, C.z - 0.38], visage: [C.x + 0.35 * k, H * 0.92, C.z - 1.55 * k, C.x, H * 0.8, C.z] }
  const v = V[nom] ?? V.face
  camera.position.set(v[0], v[1], v[2])
  orbit.target.set(v[3], v[4], v[5])
  orbit.update()
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}

// ─── L'atelier : mouvements, expressions, tenues, pièces ─────────────────────────────────────────
const NOMS: Record<string, string> = { '': 'sans vêtement', neutre: 'neutre', content: 'content', surpris: 'surpris', triste: 'triste', fache: 'fâché', endormi: 'endormi' }
function panneau(): void {
  const f = P.b.fiche
  const bout = (attr: string, v: string, texte: string, on: boolean) => `<button data-${attr}="${v}" class="${on ? 'actif' : ''}">${texte}</button>`
  $('#atelier').innerHTML = `
    <h3>Mouvements (la même bibliothèque pour tous)</h3>
    <span class="groupe">${f.mouvements.map((m) => bout('mvt', m.nom, m.nom, atelier.mouvement === m.nom)).join('')}</span>
    <h3>Expressions</h3>
    <span class="groupe">${Object.keys(f.expressions).map((e) => bout('expr', e, NOMS[e] ?? e, atelier.expression === e)).join('')}</span>
    <span class="groupe" style="margin-top:4px">${bout('opt', 'parle', 'Il parle', atelier.parle)}${bout('opt', 'regard', 'Suit du regard', atelier.regard)}</span>
    <h3>Tenue peinte</h3>
    <span class="groupe">${Object.keys(f.images).map((n) => bout('tenue', n, NOMS[n] ?? n, P.tenue === n)).join('')}</span>
    <h3>Pièces portées</h3>
    <span class="groupe">${[...P.pieces.values()].map((p) => bout('piece', p.id, p.nom, P.b.pieces.has(p.id))).join('') || '<i>aucune</i>'}</span>
    <p>${f.mouvements.find((m) => m.nom === atelier.mouvement)?.quoi ?? ''}</p>`
  const sur = (attr: string, fn: (v: string) => void | Promise<void>) => $('#atelier').querySelectorAll<HTMLButtonElement>(`[data-${attr}]`).forEach((x) => (x.onclick = async () => { await fn(x.dataset[attr]!); panneau() }))
  sur('mvt', (v) => { atelier.mouvement = v; t = 0 })
  sur('expr', (v) => { atelier.expression = v })
  sur('opt', (v) => { atelier[v as 'parle' | 'regard'] = !atelier[v as 'parle' | 'regard'] })
  sur('tenue', (v) => mettreTenue(v))
  sur('piece', (v) => mettrePiece(v, !P.b.pieces.has(v)))
}
async function mettreTenue(nom: string): Promise<void> {
  P.tenue = nom
  P.matieres.get(P.b.peau)!.map = await image(`${P.id}/${P.b.fiche.images[nom]}`)
}
function mettrePiece(id: string, on: boolean): void {
  if (on) P.b.remettre(id)
  else P.b.retirer(id)
  preparerVolumes()
}

// ─── Les mesures ─────────────────────────────────────────────────────────────
const ko = (n: number) => `${Math.round(n / 1000)} ko`
/** Ce que coûte le personnage à lui tout seul : tracés et triangles d'une image, sans ombres. */
function compter(): { traces: number; triangles: number } {
  const vis = { d: P.decor.visible, s: P.squelette.visible, v: volumes.visible, sol: sol.visible }
  P.decor.visible = P.squelette.visible = volumes.visible = sol.visible = false
  sun.castShadow = false
  renderer.info.autoReset = false
  renderer.info.reset()
  renderer.render(monde, camera)
  const out = { traces: renderer.info.render.calls, triangles: renderer.info.render.triangles }
  renderer.info.autoReset = true
  sun.castShadow = true
  P.decor.visible = vis.d
  P.squelette.visible = vis.s
  volumes.visible = vis.v
  sol.visible = vis.sol
  return out
}
let ips = 0
function ecrireMesures(): void {
  const n = compter()
  const f = P.b.fiche
  const M = f.mesures
  const c = P.geste.choix
  const K = P.controle
  const portees = [...P.b.pieces.values()]
  const fr = (x: number) => String(x).replace('.', ',')
  $('#mesures').innerHTML = `
    <b>${f.nom}, tel qu'il est affiché</b>
    <p>${n.traces} tracés, ${n.triangles.toLocaleString('fr')} triangles (la peau${portees.length ? ` et ${portees.length} pièce${portees.length > 1 ? 's' : ''} portée${portees.length > 1 ? 's' : ''}` : ''}).</p>
    <p>Modèle : ${ko(poidsDe(GLB[`../modele/${P.id}/${P.id}.glb`]))} (peau, ${M.os} os, ${f.mouvements.length} mouvements, ${f.retouches.length} retouches de forme) + image de couleurs ${ko(poidsDe(PNG[`../modele/${P.id}/${f.images[P.tenue]}`]))} (${M.image[0]} × ${M.image[1]}). Fabriqué par script en ${Math.round(M.secondes)} s avec Blender ${M.blender}, à partir de ${M.formes} formes.</p>
    <p>Pièces : ${[...P.pieces.values()].map((p) => `${p.nom} (${ko(p.mesures.glb + p.mesures.png)}, ${p.mesures.triangles.toLocaleString('fr')} triangles)`).join(' ; ') || 'aucune'}.</p>
    <p>Contrôle de fabrication : ${f.controle.erreurs.length ? f.controle.erreurs.join(' ; ') : 'aucune erreur'}${f.controle.avis.length ? `. À voir : ${f.controle.avis.join(' ; ')}` : ''}.</p>
    ${K ? `<b>Le geste de la scène, contrôlé sans navigateur</b>
    <p>Plan choisi par le contrôle${K.recherche ? ` (${K.recherche.essayes} façons de faire essayées en ${fr(K.recherche.secondes)} s)` : ''} : il se penche à ${Math.round(c.penche * 100)} %, bras déplié à ${Math.round(c.portee * 100)} %${c.plan.avance ? `, déplacé de ${Math.round(c.plan.avance * 100)} cm` : ''} ; doigts fermés à ${c.fermeture.doigts.map((g) => Math.round(g * 100) + ' %').join(', ')}.</p>
    <p>${K.images} images relues, ${K.points.toLocaleString('fr')} points de peau (pièces comprises) : ${K.volumes.figes} traversée aux seuils figés, ${K.volumes.stricts} en lecture stricte, ${K.traversees} sur la peau. Écart entre la paume et la prise : ${fr(Math.round(K.prise * 1000) / 10)} cm. ${K.propre ? 'Tableau propre.' : 'Des défauts restent.'}</p>` : ''}
    ${P.variantes ? `<p>La même scène changée sans toucher au code (${P.variantes.filter((v) => v.propre).length} propres sur ${P.variantes.length}) :</p>
    <table>${P.variantes.map((v) => `<tr><td>${v.nom}</td><td>${v.propre ? 'propre' : `peau en ${v.endroitsPeau} endroit${v.endroitsPeau > 1 ? 's' : ''}${v.pire ? `, jusqu'à ${fr(v.pire.cm)} cm` : ''}`}</td></tr>`).join('')}</table>` : ''}
    <p>Sur cet appareil : ${ips ? Math.round(ips) + ' images par seconde' : 'mesure en cours'}.</p>`
}

// ─── Le lecteur ──────────────────────────────────────────────────────────────
const temps = $<HTMLInputElement>('#temps')
const ETAPES: [number, string][] = [[0, 'regarde la pomme'], [1, 'se penche et avance la main'], [2.9, 'la prend'], [3.4, 'la lève'], [4.9, 'la regarde'], [6.9, 'la repose'], [8.75, 'lâche et se redresse'], [10.6, '']]
function duree(): number {
  if (mode === 'scene') return P.geste.duree
  const m = P.b.fiche.mouvements.find((x) => x.nom === atelier.mouvement)!
  return m.genre === 'boucle' ? m.duree * 2 : m.genre === 'pose' ? m.duree * 2 + 2 : m.duree + 1
}
const lisse = (x: number) => { const k = Math.min(Math.max(x, 0), 1); return k * k * (3 - 2 * k) }
// « Suit du regard » : comme quelqu'un qui regarde autour de lui. Le regard saute d'un point à
// l'autre (en un quart de seconde), s'y pose un moment, et les points restent à distance de
// conversation (2 tailles devant), un peu à gauche, à droite, en haut, en bas.
const POINTS_REGARD: [number, number][] = [[0, 0], [0.5, 0.1], [0.5, -0.15], [0, 0], [-0.5, 0.05], [-0.3, 0.25], [0.2, -0.2], [0, 0]]
function regardAtelier(t: number, hauteurYeux: number, H: number): Vector3 {
  const tenue = 1.3
  const i = Math.floor(t / tenue)
  const a = POINTS_REGARD[((i - 1) % POINTS_REGARD.length + POINTS_REGARD.length) % POINTS_REGARD.length]
  const b = POINTS_REGARD[i % POINTS_REGARD.length]
  const k = lisse((t - i * tenue) / 0.25)
  const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k
  return new Vector3(x * H, hauteurYeux + y * H, 2 * H)
}
function poserSeul(): void {
  const b = P.b
  const m = b.fiche.mouvements.find((x) => x.nom === atelier.mouvement)!
  const couches = m.genre === 'boucle' ? [] : m.genre === 'pose' ? [{ nom: m.nom, u: lisse(t / m.duree) - lisse((t - m.duree - 1.2) / m.duree) }] : [{ nom: m.nom, t }]
  b.mouvoir(t, couches)
  b.poserPieds()
  const clin = Math.max(0, 1 - Math.abs((t % 3.1) - 0.4) / 0.09)
  b.exprimer({ [atelier.expression]: 1 }, { paupieres: clin * 0.92, machoire: atelier.parle ? Personnage.parole(t) : 0 })
  const H = b.fiche.taille
  b.yeux(atelier.regard ? regardAtelier(t, b.fiche.yeux.L.centre[1], H) : null)
  b.pendre()
  b.racine.updateMatrixWorld(true)
}
function image_(): void {
  let texte = ''
  if (mode === 'scene') {
    P.geste.poser(t)
    for (const [t0, x] of ETAPES) if (t >= t0) texte = x ? `${P.b.fiche.nom} ${x}` : ''
  } else poserSeul()
  if (volumes.visible) montrerVolumes()
  temps.value = String(t)
  $('#horloge').textContent = `${t.toFixed(2)} s`
  $('#quoi').textContent = texte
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

async function choisir(id: string, m = mode): Promise<void> {
  if (P) monde.remove(P.racine)
  P = await plateau(id)
  mode = m
  monde.add(P.racine)
  P.decor.visible = mode === 'scene'
  // En scène, le personnage porte ce que dit le tableau ; à l'atelier, on garde ce qu'on lui a mis.
  if (mode === 'scene') {
    const d = P.T.def.personnages.find((x) => x.id === P.T.def.geste!.qui)!
    for (const k of P.pieces.keys()) mettrePiece(k, (d.porte ?? []).includes(k))
    await mettreTenue(d.tenue ?? '')
    P.geste.regler(P.geste.choix.plan)
  } else {
    P.T.placer(P.T.def.geste!.qui, 0)
    for (const o of P.T.objets.values()) o.position.copy(P.T.pose(o.id))
  }
  preparerVolumes()
  t = 0
  temps.max = String(duree())
  $('#atelier').hidden = mode !== 'seul'
  if (mode === 'seul') panneau()
  document.querySelectorAll<HTMLButtonElement>('[data-perso]').forEach((x) => x.classList.toggle('actif', x.dataset.perso === id))
  document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((x) => x.classList.toggle('actif', x.dataset.mode === mode))
  for (const [peau, mat] of P.matieres) peau.material = fil ? filDeFer : mat
  cadrer(vueCourante)
  if (!$('#mesures').hidden) ecrireMesures()
}
$('#persos').innerHTML = PERSOS.map((id) => `<button data-perso="${id}">${(FICHES[`../modele/${id}/${id}.json`] as Fiche).nom}</button>`).join('')
document.querySelectorAll<HTMLButtonElement>('[data-perso]').forEach((x) => (x.onclick = () => choisir(x.dataset.perso!)))
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((x) => (x.onclick = () => choisir(P.id, x.dataset.mode as 'scene' | 'seul')))
await choisir(params.get('perso') ?? PERSOS[0])

let avant = performance.now()
let vues = 0
let depuis = avant
function boucle(now: number): void {
  const dt = Math.min((now - avant) / 1000, 0.1)
  avant = now
  temps.max = String(duree())
  if (joue) t = (t + dt * vitesse) % duree()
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
  fil: (on) => { fil = on; for (const [peau, mat] of P.matieres) peau.material = on ? filDeFer : mat },
  os: (on) => (P.squelette.visible = on),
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

// De quoi piloter la page depuis les outils de capture (outils/vues.cjs).
Object.assign(window, {
  essai: {
    voir(temps_: number, vue?: string) { t = temps_; joue = false; if (vue) cadrer(vue); image_() },
    option(nom: string, on: boolean) { voir[nom]?.(on) },
    camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { camera.position.set(px, py, pz); orbit.target.set(tx, ty, tz); orbit.update(); image_() },
    async regler(o: { perso?: string; mode?: 'scene' | 'seul'; mouvement?: string; expression?: string; parle?: boolean; regard?: boolean; tenue?: string; pieces?: Record<string, boolean> }) {
      if (o.perso || o.mode) await choisir(o.perso ?? P.id, o.mode ?? mode)
      if (o.mouvement) atelier.mouvement = o.mouvement
      if (o.expression) atelier.expression = o.expression
      if (o.parle !== undefined) atelier.parle = o.parle
      if (o.regard !== undefined) atelier.regard = o.regard
      if (o.tenue !== undefined) await mettreTenue(o.tenue)
      for (const [k, on] of Object.entries(o.pieces ?? {})) mettrePiece(k, on)
      if (mode === 'seul') panneau()
      image_()
    },
    compter,
    get choix() { return P.geste.choix },
  },
})
requestAnimationFrame(boucle)
