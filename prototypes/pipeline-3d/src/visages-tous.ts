// Les visages refaits (22/12) : un personnage à la fois, son visage du jeu à gauche, le nouveau à droite, vivants, la même
// émotion des deux côtés. Les modèles (outils/mascottes.ts) sont à côté de la page, lus seulement quand on les demande.
// Fabriquer la page : voir le carnet (README), « Les visages des mascottes et des oiseaux ».
import { Box3, Color, PerspectiveCamera, Vector3 } from 'three'
import { octets, rendu } from './rendu'
import { Tableau, type Ressources } from './tableau'
import { Personnage } from './personnage'
import { Vivant, vivre } from './vie'
import './page.css'

const nomDe = (c: string): string => c.split('/').pop()!.split('.')[0]
const res: Ressources = { glb: async (c) => octets(`mascottes/${nomDe(c)}.glb`), fiche: async (c) => (await fetch(`mascottes/${nomDe(c)}.json`)).json() }

const QUI = { pistache: 'Pistache', boulon: 'Boulon', gribouille: 'Gribouille', roussette: 'Roussette', rubis: 'Rubis', caramel: 'Caramel', paillette: 'Paillette', margot: 'Margot', hector: 'Hector', capitaine: 'Capitaine Écaille' }
/** m : le mélange du nouveau visage ; auj : celui du jeu, quand il n'a pas cette expression. */
const EMOTIONS: Record<string, { nom: string; m: Record<string, number>; auj?: Record<string, number>; pose?: string; u?: number; tete?: [number, number] }> = {
  calme: { nom: 'calme', m: { neutre: 1 } },
  joie: { nom: 'joie', m: { content: 1 }, tete: [-0.05, 0.08] },
  ravi: { nom: 'grande joie', m: { ravi: 1 }, auj: { content: 1 }, pose: 'joie', u: 0.45 },
  tristesse: { nom: 'tristesse', m: { triste: 1 }, pose: 'triste', u: 1, tete: [0.14, 0.12] },
  surprise: { nom: 'surprise', m: { surpris: 1 }, pose: 'sursauter', u: 0.3, tete: [-0.12, 0] },
  colere: { nom: 'colère', m: { fache: 1 }, tete: [0.1, 0] },
  peur: { nom: 'peur', m: { peur: 1 }, auj: { surpris: 0.8, triste: 0.5 }, pose: 'hausser', u: 0.45, tete: [0.06, 0.16] },
}
type Cote = { p: Personnage; vie: Vivant; tete: Vector3; rt: number; humeur: Record<string, number> }

const $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.orbit.enabled = false
R.monde.background = new Color('#F3E6C8')
const cam = new PerspectiveCamera(24, 1, 0.1, 40)
const etat = { qui: 'pistache', emotion: 'ravi', parle: false, corps: false, entier: false }
try { Object.assign(etat, JSON.parse(localStorage.getItem('visages-tous') ?? '{}')) } catch { /* rien */ }

const montes = new Map<string, Promise<[Cote, Cote]>>()
function monter(qui: string): Promise<[Cote, Cote]> {
  let m = montes.get(qui)
  if (!m) montes.set(qui, (m = (async () => {
    const T = await Tableau.monter({ nom: qui, meubles: [], objets: [], personnages: [{ id: 'avant', modele: qui, en: [0, 0], lacet: 0 }, { id: 'apres', modele: qui + 'vrai', en: [0, 0], lacet: 0 }], jeu: 0.002 }, res)
    await R.habiller(T, (c) => `mascottes/${nomDe(c)}.webp`)
    return ['avant', 'apres'].map((id) => {
      const p = T.persos.get(id)!
      p.mouvoir(0); p.poserPieds(); p.racine.updateMatrixWorld(true); p.racine.visible = false
      const tete = p.versMonde(p.position('head'))
      return { p, vie: new Vivant(p, { graine: 3, calme: 9 }), tete, rt: new Box3().setFromObject(p.racine).max.y - tete.y, humeur: {} }
    }) as [Cote, Cote]
  })()))
  return m
}

let actuel: [Cote, Cote] | null = null, jeton = 0
async function choisir(): Promise<void> {
  const j = ++jeton
  try { localStorage.setItem('visages-tous', JSON.stringify(etat)) } catch { /* rien */ }
  for (const el of Array.from(document.querySelectorAll<HTMLButtonElement>('button[data-k]'))) el.setAttribute('aria-pressed', String((etat as Record<string, unknown>)[el.dataset.k!] === el.dataset.v))
  for (const k of ['parle', 'corps', 'entier'] as const) $('#' + k).setAttribute('aria-pressed', String(etat[k]))
  const attente = $('#attente')
  attente.textContent = 'Chargement du personnage…'
  attente.hidden = false
  try {
    const m = await monter(etat.qui)
    if (j !== jeton) return
    actuel = m
    attente.hidden = true
  } catch {
    montes.delete(etat.qui)
    if (j === jeton) attente.textContent = 'Le personnage ne s’est pas chargé. Touche son nom pour réessayer.'
  }
}
const ligne = (k: string, l: [string, string][]): string => `<div class="l">${l.map(([v, n]) => `<button data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div>`
$('#barre').innerHTML = ligne('qui', Object.entries(QUI)) + ligne('emotion', Object.entries(EMOTIONS).map(([v, e]) => [v, e.nom]))
  + '<div class="l"><button id="parle">Il parle</button><button id="corps">Avec le corps</button><button id="entier">En entier</button></div>'
$('#barre').addEventListener('click', (ev) => {
  const t = (ev.target as HTMLElement).closest('button')
  if (!t) return
  if (t.id === 'parle' || t.id === 'corps' || t.id === 'entier') etat[t.id] = !etat[t.id]
  else if (t.dataset.k === 'qui') etat.qui = t.dataset.v!
  else etat.emotion = t.dataset.v!
  void choisir()
})

// Tourner autour, des deux côtés à la fois.
let biais = 0
const vue = $('#vue')
vue.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') biais = Math.max(-1.6, Math.min(1.6, biais - e.movementX * 0.01)) })

const lisse = (a: number, b: number, k: number): number => a + (b - a) * Math.min(1, k)
let avant = performance.now() / 1000, t = 0, u = 0, pose = '', tete: [number, number] = [0, 0]
let montre: [Cote, Cote] | null = null
export function dessiner(dt: number): void {
  t += dt
  if (!actuel) return
  if (montre !== actuel) { for (const c of montre ?? []) c.p.racine.visible = false; montre = actuel }
  const E = EMOTIONS[etat.emotion], but = etat.corps ? E.pose ?? '' : ''
  if (but !== pose) { u = lisse(u, 0, dt * 9); if (u < 0.02) { pose = but; u = 0 } } else u = lisse(u, etat.corps ? E.u ?? 0 : 0, dt * 7)
  for (const i of [0, 1] as const) tete[i] = lisse(tete[i], etat.corps ? E.tete?.[i] ?? 0 : 0, dt * 6)
  const W = innerWidth, haut = $('#barre').offsetHeight, H = innerHeight - haut - 44     // 44 : les deux titres
  R.renderer.setScissorTest(false)
  R.renderer.setClearColor('#F3E6C8')
  R.renderer.clear()
  R.renderer.setScissorTest(true)
  montre.forEach((c, i) => {
    const vise = c.tete.clone().add(new Vector3(0, etat.entier ? (c.rt - c.tete.y) / 2 : c.rt * 0.22, 0))
    const demi = etat.entier ? (c.tete.y + c.rt) * 0.58 : c.rt * 0.95
    cam.aspect = W / 2 / H
    // Le visage tient en hauteur et en largeur, dans une moitié d'écran étroite aussi.
    const d = Math.max(demi, demi * (etat.entier ? 0.75 : 0.6) / cam.aspect) / Math.tan((cam.fov * Math.PI) / 360)
    cam.position.set(vise.x + Math.sin(biais) * d, vise.y + d * 0.06, vise.z + Math.cos(biais) * d)
    cam.lookAt(vise); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true)
    const m = i ? E.m : E.auj ?? E.m
    for (const n of new Set([...Object.keys(c.humeur), ...Object.keys(m)])) c.humeur[n] = lisse(c.humeur[n] ?? 0, m[n] ?? 0, dt * 6)
    vivre(c.p, c.vie, { t, plus: pose ? [{ nom: pose, u }] : [], regard: cam.position.clone(), humeur: c.humeur, bouche: etat.parle ? Personnage.parole(t, c.p.fiche.parole?.rythme) : 0 })
    if (tete[0] || tete[1]) { c.p.os.head.rotateX(tete[0]); c.p.os.head.rotateZ(tete[1]) }
    c.p.racine.updateMatrixWorld(true)
    montre![0].p.racine.visible = i === 0
    montre![1].p.racine.visible = i === 1
    R.renderer.setViewport((i * W) / 2, haut, W / 2, H)
    R.renderer.setScissor((i * W) / 2, haut, W / 2, H)
    R.renderer.render(R.monde, cam)
  })
}
R.renderer.setAnimationLoop(() => {
  const n = performance.now() / 1000
  dessiner(Math.min(0.1, n - avant))
  avant = n
})
void choisir()
Object.assign(window, { dessiner, etat, choisir, stop: () => R.renderer.setAnimationLoop(null) })
