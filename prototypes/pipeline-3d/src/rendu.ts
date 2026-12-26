// Ce que toutes les pages d'un tableau partagent : le rendu, la lumière d'intérieur, le sol, la caméra
// qu'on tourne au doigt, et la façon de poser les images peintes par l'atelier sur les peaux.
// Né au deuxième tableau (le tri au casier) : la poste et le tri l'avaient chacun en double.
// La lumière et la caméra restent au jeu ; tout ce qui a une forme vient de l'atelier.
import { preterCamera } from './rayon-garde'
import {
  AmbientLight, CircleGeometry, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial,
  PCFShadowMap, PCFSoftShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, Texture, WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Tableau } from './tableau'
import { mesurerRepos, voirPlume, type Repos, type VuePlume } from './cadrage'
import { ecrits, type EcritVu } from './lisible'
import { mettreTenue, tenueDeLHistoire } from './vestiaire'
import { sonder } from './sonde'
import { imageDuHeros } from './heros'
import { installerMatrices } from './matrices'
import { garderOmbres } from './ombres'
import { regrouper } from './regrouper'
import { allegerLumiere } from './lumiere-legere'
import { poserCiel } from './ciel'
import { noterLesVies, poserPetitesVies } from './petites-vies'

installerMatrices()

/** Les fichiers d'une page (import.meta.glob ?inline) : un .glb ou un .png en data URL, rangé dans la page (aperçu en
 *  un seul fichier : rendu tout de suite) ; ou, dans le lien ★ aux fichiers partagés (vite.config.ts, PAGES=…),
 *  l'adresse d'un fichier à côté de la page : il est lu une seule fois, tous en même temps, et un .glbz (gzip) est
 *  décompressé ici. Un appelant qui n'a que des data URL (les polices) reçoit toujours les octets tout de suite. */
const lus = new Map<string, Promise<ArrayBuffer>>()
export function octets(url: string): ArrayBuffer {
  if (!url.startsWith('data:')) {
    // Une adresse : la lecture est une promesse. Les pages demandent toujours un modèle par `async (c) => octets(…)`
    // (Ressources.glb), qui attend la promesse d'elle-même ; le type reste celui des octets rendus tout de suite pour
    // ne pas avoir à changer chaque page. Règle : un modèle ou une image de modele/ se lit toujours avec `await`.
    let p = lus.get(url)
    if (!p) lus.set(url, (p = lire(url)))
    return p as unknown as ArrayBuffer
  }
  const b = atob(url.slice(url.indexOf(',') + 1))
  const out = new Uint8Array(b.length)
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i)
  // Compressé dans la page (outils/lien-prive.cjs) : une promesse, comme pour une adresse.
  return out[0] === 0x1f && out[1] === 0x8b ? decompresser(out.buffer) as unknown as ArrayBuffer : out.buffer
}
async function lire(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`Fichier introuvable : ${url}`)
  return decompresser(await r.arrayBuffer())
}
async function decompresser(brut: ArrayBuffer): Promise<ArrayBuffer> {
  const tete = new Uint8Array(brut, 0, 2)
  if (tete[0] !== 0x1f || tete[1] !== 0x8b) return brut      // déjà décompressé (par l'hébergeur) ou jamais compressé
  if (typeof DecompressionStream !== 'undefined')
    return new Response(new Blob([brut]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const { gunzipSync } = await import('three/examples/jsm/libs/fflate.module.js')   // vieux navigateur
  return (gunzipSync(new Uint8Array(brut)) as Uint8Array<ArrayBuffer>).buffer
}

export interface Rendu {
  renderer: WebGLRenderer
  monde: Scene
  camera: PerspectiveCamera
  orbit: OrbitControls
  /** Une image de l'atelier (data URL) prête à poser sur une peau. */
  image(url: string): Promise<Texture>
  /** Pose les images sur les personnages et les objets du tableau, et les met dans la scène. */
  habiller(T: Tableau, png: (chemin: string) => string): Promise<void>
  /** Cadre la caméra : position puis point visé. */
  cadrer(v: number[]): void
  /** Plume se voit-elle depuis la caméra (contrôle des cadrages, src/cadrage.ts) ? */
  voirPlume(qui?: string): VuePlume | null
  /** Les écrits du décor dans l'image, et la hauteur de leurs mots en points d'écran (src/lisible.ts). */
  ecrits(): EcritVu[]
  mesurerRepos(): Repos | null
  /** La caméra est en route, ou va se rapprocher (src/camera.ts) : le contrôle des cadrages attend. */
  bouge?: boolean
}

/**
 * La caméra que l'enfant déplaçait au doigt, à la souris ou à la molette : FERMÉE pour l'instant (Jérémie, 23/12 :
 * « trop compliqué pour un enfant […] verrouiller la caméra pour l'instant et que les tableaux soient fixes »). Le jeu,
 * lui, la déplace toujours (src/camera.ts). Pour la rendre partout : CAMERA_FIXE = false. Pour un seul essai :
 * `#camera=libre` dans l'adresse. Une page d'atelier ou de décor, et le vestiaire (on y fait tourner la mascotte pour
 * voir son dos), l'écrit dans sa page : <html data-camera="libre">.
 */
const CAMERA_FIXE = true
const cameraLibre = (): boolean => !CAMERA_FIXE || document.documentElement.dataset.camera === 'libre' || new URLSearchParams(location.hash.slice(1)).get('camera') === 'libre'

/** Une pièce de la poste : lumière de la fenêtre à gauche, sol de bois (`sansSol` : le décor apporte le sien). */
export function rendu(canvas: HTMLCanvasElement, sansSol = false): Rendu {
  allegerLumiere()
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  // Une page endormie par la page qui l'enchaîne (nuit.html : `data-dort` sur <html>) ne dessine plus (lot TJ).
  const boucle = renderer.setAnimationLoop.bind(renderer)
  renderer.setAnimationLoop = (f) => boucle(f ? (t, x) => { if (!document.documentElement.dataset.dort) f(t, x) } : null)
  // La finesse de l'image : au plus 1,5 pixel de rendu par point d'écran (au-delà, sur un écran Windows à 200 %
  // ou un téléphone, on paie le double de pixels pour une différence invisible), puis la cadence mesurée la fait baisser si la
  // machine n'arrive pas à suivre (voir plus bas).
  const params = new URLSearchParams(location.hash.slice(1))
  let finesse = Math.min(devicePixelRatio, 1.5)
  renderer.setPixelRatio(finesse)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  const monde = new Scene()
  monde.background = new Color('#E9D9BE')
  garderOmbres(renderer, regrouper(monde).ombre)
  const camera = new PerspectiveCamera(32, 2, 0.1, 40)
  preterCamera(camera, canvas)
  const orbit = new OrbitControls(camera, canvas)
  orbit.enablePan = false
  orbit.maxPolarAngle = 1.5
  orbit.minDistance = 0.4
  orbit.maxDistance = 7
  // Pas `enabled` : les gestes tenus (maintenir.ts, corde.ts…) l'éteignent et le rallument à leur gré.
  orbit.enableRotate = orbit.enableZoom = cameraLibre()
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
  if (!sansSol) monde.add(sol)          // un décor qui a son propre sol (le quai) s'en passe

  async function image(url: string): Promise<Texture> {
    const img = new Image()
    // L'hébergeur du lien ★ (githack) renvoie les images vers une autre adresse : sans cette demande, le navigateur
    // les lit mais refuse de les donner à la carte graphique, et la peau reste NOIRE (22/12, traversée en bateau).
    if (!url.startsWith('data:')) img.crossOrigin = 'anonymous'
    img.src = url
    await img.decode()
    const t = new Texture(img)
    t.colorSpace = SRGBColorSpace
    t.flipY = false
    t.anisotropy = renderer.capabilities.getMaxAnisotropy()
    t.needsUpdate = true
    renderer.initTexture(t)          // envoyée à la carte graphique tout de suite, pas au premier regard (à-coup)
    return t
  }

  // Une image par FICHIER, pas par objet : dix sapins ou trente planches du même modèle partagent la même image,
  // décodée et envoyée à la carte graphique une seule fois (chacun garde sa matière à lui).
  const peaux = new Map<string, Promise<Texture>>()
  const peau = (url: string): Promise<Texture> => {
    let t = peaux.get(url)
    if (!t) peaux.set(url, (t = image(url)))
    return t
  }

  async function habiller(T: Tableau, png: (chemin: string) => string): Promise<void> {
    for (const [id, p] of T.persos) {
      p.peau.material = new MeshStandardMaterial({ map: await peau(imageDuHeros(p.fiche.id) ?? png(`${id}/${p.fiche.images['']}`)), roughness: 0.82 })
      p.peau.castShadow = p.peau.receiveShadow = true
      monde.add(p.racine)
      await mettreTenue(p, await tenueDeLHistoire(p.fiche.id), image)   // le vestiaire de l'enfant, la casquette de l'histoire (src/vestiaire.ts)
    }
    for (const o of T.peaux) {
      o.mesh.material = new MeshStandardMaterial({ map: await peau(png(`objets/${o.fiche.images['']}`)), roughness: o.fiche.luisant ?? 0.78 })
      o.mesh.castShadow = !o.fiche.decor
      o.mesh.receiveShadow = true
    }
    // Ce qui est déjà accroché à un autre meuble (decor.placer : une lettre dans un arbre, un drapeau) y reste.
    for (const o of [...T.meubles.values(), ...T.objets.values()]) if (!o.racine.parent) monde.add(o.racine)
    noterLesVies(T)
  }

  function cadrer(v: number[]): void {
    camera.position.set(v[0], v[1], v[2])
    orbit.target.set(v[3], v[4], v[5])
    orbit.update()
  }

  function taille(): void {
    const w = innerWidth, h = innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', taille)
  taille()

  // ─── La cadence (né le 21/12 : « l'image est saccadée ou lente » sur un PC Windows) ──────────────
  // Une chaîne d'images à part, qui ne touche à aucune page : elle mesure l'écart entre deux images ; si, sur une
  // seconde, la médiane dépasse 22 ms (moins de 45 images par seconde), on baisse la finesse d'un cran (1,5 → 1,25
  // → 1 → 0,75), puis, en dernier, on adoucit moins les ombres et on réduit leur carte. On ne remonte jamais : mieux
  // vaut une image un peu moins fine que des à-coups qui reviennent. `#qualite=max` coupe ce réglage ; `#fps`, ou la
  // touche F du clavier (l'aperçu dans Claude ne transmet pas le #), affiche la cadence et la finesse en haut à gauche.
  const auto = params.get('qualite') !== 'max'
  const compteur = document.body.appendChild(document.createElement('div'))
  compteur.style.cssText = 'position:fixed;left:6px;top:6px;z-index:99;font:12px monospace;background:#0008;color:#fff;padding:2px 6px;border-radius:4px;pointer-events:none'
  compteur.hidden = !params.has('fps')
  addEventListener('keydown', (e) => { if (e.key === 'f' || e.key === 'F') compteur.hidden = !compteur.hidden })
  const debut = performance.now()
  let ecarts: number[] = [], avant = 0, depuis = 0, ombresDouces = true
  // Sur un écran très dense (téléphone), 0,75 pixel par point rend tout flou, et l'image est déjà petite (à 1, bien
  // moins de pixels qu'une page de PC à 0,75) : la finesse s'arrête à 1, les ombres s'allègent ensuite (Jérémie, 23/12).
  const plancher = (): number => (devicePixelRatio >= 2 && innerWidth * innerHeight < 500_000 ? 1 : 0.75)
  const cran = (): boolean => {
    if (finesse > plancher() + 0.01) { finesse = Math.max(plancher(), Math.round((finesse - 0.25) * 4) / 4); renderer.setPixelRatio(finesse); taille(); return true }
    if (ombresDouces) {
      ombresDouces = false
      renderer.shadowMap.type = PCFShadowMap
      soleil.shadow.mapSize.set(1024, 1024)
      soleil.shadow.map?.dispose()
      soleil.shadow.map = null
      renderer.shadowMap.needsUpdate = true          // la refaire même si la page a figé ses ombres (src/foule.ts)
      monde.traverse((o) => { const m = (o as Mesh).material; if (m) for (const x of [m].flat()) x.needsUpdate = true })
      return true
    }
    return false
  }
  // Le ciel du jour (src/ciel.ts) : il suit la caméra et le fond de la scène, sans rien demander aux pages.
  const ciel = poserCiel(monde, camera)
  // Les oiseaux au loin, la fumée des cheminées, les papillons, la poussière de la poste (src/petites-vies.ts) : de même.
  const vies = poserPetitesVies(monde, camera, renderer)
  const veille = (now: number): void => {
    requestAnimationFrame(veille)
    ciel(now)
    vies(now)
    const e = now - avant
    avant = now
    if (e <= 0 || e > 1000) return         // onglet caché, chargement : rien à apprendre
    ecarts.push(e)
    if (now - depuis < 1000) return
    depuis = now
    const tri = ecarts.sort((a, b) => a - b), med = tri[tri.length >> 1]
    ecarts = []
    compteur.textContent = `${Math.round(1000 / med)} i/s · finesse ${finesse}${ombresDouces ? '' : ' · ombres simples'}`
    if (auto && tri.length >= 4 && med > 22 && now - debut > 3000) cran()
  }
  requestAnimationFrame(veille)
  // La sonde des traversées en jeu (src/sonde.ts) : `#sonde`, ou un robot qui l'a demandée (outils/sonde.cjs).
  if (params.has('sonde') || (window as unknown as { __SONDE?: boolean }).__SONDE) sonder(monde, { renderer, camera })
  // voirPlume : pour le contrôle des cadrages (outils/espion-cadrages.cjs), Plume se voit-elle d'ici ?
  const R: Rendu = { renderer, monde, camera, orbit, image, habiller, cadrer, voirPlume: (qui?: string) => voirPlume(monde, camera, qui), ecrits: () => ecrits(monde, camera), mesurerRepos: () => mesurerRepos(monde, camera) }
  ;(window as unknown as { rendu: Rendu }).rendu = R          // pour le banc de fluidité (outils/fluidite.cjs)
  return R
}
