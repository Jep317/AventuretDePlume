// Les nouveaux visages, avant et après côte à côte (22/12) : le personnage du jeu à gauche, son modèle d'essai à
// vraie bouche (<id>vrai) à droite, avec la même émotion. Pour montrer à Jérémie avant de rien changer dans le jeu.
// Autre groupe de personnages : changer les trois globs et QUI. PAGE=visages-avant-apres npx vite build
import { Box3, Color, Vector3 } from 'three'
import { octets, rendu } from './rendu'
import { Tableau, type Ressources } from './tableau'
import { Personnage } from './personnage'
import { Vivant, vivre } from './vie'
import './page.css'

const GLB = import.meta.glob('../modele/{firmin,firminvrai,brindille,brindillevrai,copeau,copeauvrai,ondine,ondinevrai,perle,perlevrai,rosalie,rosalievrai}/*.glb', { query: '?inline', import: 'default' }) as Record<string, () => Promise<string>>
const PNG = import.meta.glob('../modele/{firmin,firminvrai,brindille,brindillevrai,copeau,copeauvrai,ondine,ondinevrai,perle,perlevrai,rosalie,rosalievrai}/*.png', { query: '?inline', import: 'default' }) as Record<string, () => Promise<string>>
const FICHES = import.meta.glob(['../modele/{firmin,firminvrai,brindille,brindillevrai,copeau,copeauvrai,ondine,ondinevrai,perle,perlevrai,rosalie,rosalievrai}/*.json', '!../modele/**/*.essai.json'], { import: 'default' }) as Record<string, () => Promise<unknown>>
const res: Ressources = { glb: async (c) => octets(await GLB['../modele/' + c]()), fiche: async (c) => structuredClone(await FICHES['../modele/' + c]()) }

const QUI = [['firmin', 'Firmin'], ['brindille', 'Brindille'], ['copeau', 'Copeau'], ['ondine', 'Ondine'], ['perle', 'Perle'], ['rosalie', 'Rosalie']]
const EMOTIONS: Record<string, { nom: string; m: Record<string, number>; avant?: Record<string, number> }> = {
  calme: { nom: 'calme', m: { neutre: 1 }, avant: {} }, joie: { nom: 'joie', m: { content: 1 } }, ravi: { nom: 'grande joie', m: { ravi: 1 }, avant: { content: 1 } },
  tristesse: { nom: 'tristesse', m: { triste: 1 } }, surprise: { nom: 'surprise', m: { surpris: 1 } }, colere: { nom: 'colère', m: { fache: 1 } },
  peur: { nom: 'peur', m: { peur: 1 }, avant: { surpris: 0.8, triste: 0.5 } },
}
const POSE: Record<string, { pose?: string; u?: number; tete?: [number, number] }> = {
  calme: {}, joie: { tete: [-0.05, 0.08] }, ravi: { pose: 'joie', u: 0.45 }, tristesse: { pose: 'triste', u: 1, tete: [0.14, 0.12] },
  surprise: { pose: 'sursauter', u: 0.3, tete: [-0.12, 0] }, colere: { tete: [0.1, 0] }, peur: { pose: 'hausser', u: 0.45, tete: [0.06, 0.16] },
}

const canvas = document.querySelector<HTMLCanvasElement>('#vue')!, cadre = document.querySelector<HTMLElement>('#scene')!
const R = rendu(canvas, true)
R.monde.background = new Color('#F3E6C8')
R.orbit.enabled = false
const etat = { qui: 'firmin', emotion: 'ravi', parle: false, corps: false }
interface Monte { T: Tableau; deux: Personnage[]; vies: Vivant[]; rt: number; tete: number; ecart: number }
const cache = new Map<string, Promise<Monte>>()
let actuel: Monte | null = null, jeton = 0, humeurs: Record<string, number>[] = [{}, {}], poseNom = '', poseU = 0, tour = 0.25

async function monter(id: string): Promise<Monte> {
  const images: Record<string, string> = {}
  for (const c of Object.keys(PNG)) if (c.includes(`/${id}/`) || c.includes(`/${id}vrai/`)) images[c] = await PNG[c]()
  const T = await Tableau.monter({ nom: id, meubles: [], objets: [], jeu: 0.002, personnages: [{ id: 'avant', modele: id, en: [-0.5, 0], lacet: 0 }, { id: 'apres', modele: id + 'vrai', en: [0.5, 0], lacet: 0 }] }, res)
  await R.habiller(T, (c) => images['../modele/' + c] ?? images[`../modele/${c.split('/')[1].split('.')[0]}/${c.split('/')[1]}`])
  const deux = [T.persos.get('avant')!, T.persos.get('apres')!]
  for (const b of deux) { b.mouvoir(0); b.poserPieds(); b.racine.updateMatrixWorld(true) }
  const y = deux[0].versMonde(deux[0].position('head')).y
  const rt = new Box3().setFromObject(deux[0].racine).max.y - y
  const ecart = rt * 1.05
  deux.forEach((b, i) => { b.racine.position.x = (i ? 1 : -1) * ecart })
  return { T, deux, vies: deux.map(() => new Vivant(deux[0], { graine: 3, calme: 9 })), rt, tete: y, ecart }
}
async function choisir(): Promise<void> {
  const j = ++jeton
  for (const el of Array.from(document.querySelectorAll<HTMLButtonElement>('#barre button'))) {
    const [k, v] = [el.dataset.k as keyof typeof etat, el.dataset.v]
    el.setAttribute('aria-pressed', String(v === undefined ? etat[k] : etat[k] === v))
  }
  const attente = document.querySelector('#attente')!
  if (!cache.has(etat.qui)) cache.set(etat.qui, monter(etat.qui))
  attente.removeAttribute('hidden')
  const m = await cache.get(etat.qui)!
  if (j !== jeton) return
  attente.setAttribute('hidden', '')
  if (m === actuel) return
  if (actuel) for (const b of actuel.deux) R.monde.remove(b.racine)
  for (const b of m.deux) R.monde.add(b.racine)
  actuel = m
}
const ligne = (k: string, l: string[][]) => `<div class="l">${l.map(([v, n]) => `<button data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div>`
const barre = document.querySelector('#barre')!
barre.innerHTML = ligne('qui', QUI) + ligne('emotion', Object.entries(EMOTIONS).map(([v, e]) => [v, e.nom])) + '<div class="l"><button data-k="parle">Il parle</button><button data-k="corps">Avec le corps</button></div>'
barre.addEventListener('click', (ev) => {
  const t = (ev.target as HTMLElement).closest('button')
  if (!t) return
  const e = etat as unknown as Record<string, unknown>
  e[t.dataset.k!] = t.dataset.v ?? !e[t.dataset.k!]
  void choisir()
})
// Glisser le doigt : tourner les deux personnages ensemble.
let prise: number | null = null
canvas.addEventListener('pointerdown', (e) => { prise = e.clientX; canvas.setPointerCapture(e.pointerId) })
canvas.addEventListener('pointermove', (e) => { if (prise !== null) { tour = Math.max(-1.6, Math.min(1.6, tour + (e.clientX - prise) * 0.008)); prise = e.clientX } })
canvas.addEventListener('pointerup', () => { prise = null })

const lisse = (a: number, b: number, dt: number) => a + (b - a) * Math.min(1, dt * 6)
let avant = performance.now() / 1000, horloge = 0, tete: [number, number] = [0, 0]
R.renderer.setAnimationLoop(() => {
  const now = performance.now() / 1000, dt = Math.min(0.1, now - avant)
  avant = now; horloge += dt
  if (!actuel) return
  const m = actuel, L = cadre.clientWidth, H = cadre.clientHeight, cam = R.camera
  R.renderer.setSize(L, H, false)
  // Deux vues, une par visage : côte à côte, ou l'une sous l'autre sur un téléphone tenu droit.
  const debout = H > L, w = debout ? L : L / 2, h = debout ? H / 2 : H
  const large = m.rt * 2.7, haut = m.rt * (etat.corps ? 3.2 : 2.1), y = m.tete + m.rt * (etat.corps ? 0.05 : 0.34)
  cam.aspect = w / h; cam.fov = 24
  const dist = Math.max(haut, large / cam.aspect) / 2 / Math.tan((cam.fov * Math.PI) / 360)
  const E = EMOTIONS[etat.emotion], P = etat.corps ? POSE[etat.emotion] : {}
  if ((P.pose ?? '') !== poseNom) { poseU = lisse(poseU, 0, dt * 1.5); if (poseU < 0.02) { poseNom = P.pose ?? ''; poseU = 0 } } else poseU = lisse(poseU, P.u ?? 0, dt * 1.2)
  tete = [lisse(tete[0], P.tete?.[0] ?? 0, dt), lisse(tete[1], P.tete?.[1] ?? 0, dt)]
  m.deux.forEach((b, i) => {
    const c = i ? E.m : E.avant ?? E.m, hu = humeurs[i]
    for (const n of new Set([...Object.keys(hu), ...Object.keys(c)])) hu[n] = lisse(hu[n] ?? 0, c[n] ?? 0, dt)
    b.racine.rotation.y = tour
    b.racine.updateMatrixWorld(true)
    const oeil = new Vector3(b.racine.position.x, y, dist)
    vivre(b, m.vies[i], { t: horloge, plus: poseNom ? [{ nom: poseNom, u: poseU }] : [], regard: oeil, humeur: hu, bouche: etat.parle ? Personnage.parole(horloge, b.fiche.parole?.rythme) : 0 })
    b.os.head.rotateX(tete[0]); b.os.head.rotateZ(tete[1])
    b.racine.updateMatrixWorld(true)
  })
  R.renderer.setScissorTest(true)
  m.deux.forEach((b, i) => {
    const x = b.racine.position.x, vx = debout ? 0 : i * w, vy = debout ? (1 - i) * h : 0
    cam.position.set(x, y + dist * 0.06, dist); cam.lookAt(x, y, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true)
    R.renderer.setViewport(vx, vy, w, h); R.renderer.setScissor(vx, vy, w, h)
    m.deux.forEach((c, j) => { c.racine.visible = j === i })
    R.renderer.render(R.monde, cam)
  })
})
void choisir()
Object.assign(window, { visages: { etat, choisir, tourner: (a: number) => { tour = a }, pret: () => actuel !== null } })
