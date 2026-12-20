// Piste « pantin 2D » du banc d'essai.
//
// Cette page ne décide d'aucun geste : elle lit le même banc et la même scène que les autres
// pistes, demande à `plan2d.ts` où vont le corps, les paumes et les pieds des pantins, et les
// dessine en SVG.
import bancJson from '../../commun/banc.json'
import sceneJson from '../../commun/scene-a.json'
import type { BancDef } from '../actions/monde'
import { Refus } from '../actions/monde'
import type { SceneDef } from '../actions/plan'
import { TROUPE_2D } from './corps2d'
import { couches } from './couches'
import { Tableau, type Cadre } from './dessin'
import { planifier2, Scene2 } from './plan2d'
import boucleA from './boucle-scene-a.json'
import { appliquer, reparer, type Garde } from './reparer'
import { Monde } from '../actions/monde'
import '../piste-3d/banc.css'

const banc = bancJson as unknown as BancDef
const sceneDef = ((window as unknown as { SCENE?: SceneDef }).SCENE ?? sceneJson) as unknown as SceneDef
const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!

let refus = ''
let sc: Scene2
try {
  sc = planifier2(banc, sceneDef, TROUPE_2D)
} catch (e) {
  if (!(e instanceof Refus)) throw e
  refus = e.message
  sc = new Scene2(new Monde(banc))
}
// Essai « proposer puis contrôler » : le contrôle choisit le côté des coudes. Pour la scène du
// banc, ses choix sont calculés d'avance (outils/boucle2d.ts --json) ; pour une autre scène, la
// boucle tourne ici au premier appui sur le bouton (quelques dizaines de secondes de calcul).
let gardes: Garde[] | null = (window as unknown as { SCENE?: SceneDef }).SCENE ? null : (boucleA.gardes as Garde[])
let avecBoucle = false
function basculerBoucle(actif: boolean): void {
  if (refus) return
  if (actif && !gardes) gardes = reparer(sc).gardes
  avecBoucle = actif
  appliquer(sc, gardes ?? [], actif)
}
if (location.hash.includes('boucle')) basculerBoucle(true)
const svg = $<SVGSVGElement>('#vue')
const tableau = new Tableau(svg, sc)

let t = 0
let joue = !location.hash.includes('pause')
let vitesse = 1
let vue: 'suivie' | 'large' = 'suivie'
let cadre: Cadre = { x: 0, y: 0.75, l: 6.9 }
let libre: Cadre | null = null

const piece = banc.piece
const LARGE: Cadre = { x: (piece.x0 + piece.x1) / 2, y: 0.78, l: piece.x1 - piece.x0 + 0.3 }

/** Ce que la vue « suivie » doit montrer : ceux qui bougent, et celui à qui l'on donne. */
function cible(at: number): Cadre {
  if (vue === 'large') return LARGE
  let x0 = Infinity
  let x1 = -Infinity
  let y = 0
  let nb = 0
  const m = sc.at(at)
  const actifs = sc.acteurs.filter((a) => a.segs.some((s) => s.t0 - 0.8 <= at && at <= s.t1 + 0.8 && s.t1 > s.t0))
  const vus = actifs.length ? actifs : sc.acteurs
  for (const a of vus) {
    const p = m.poses[a.id]
    x0 = Math.min(x0, p.x - 1.25)
    x1 = Math.max(x1, p.x + 1.25)
    y += a.P.corps.cy + p.leve * 0.5 - 0.4 * p.z
    nb++
  }
  const r = svg.clientHeight / Math.max(1, svg.clientWidth) || 0.56
  const l = Math.max(x1 - x0, 1.75 / r)
  return { x: (x0 + x1) / 2, y: y / nb + 0.12, l: Math.min(l, LARGE.l) }
}

function image2(dt: number): void {
  const m = sc.at(t)
  tableau.poser(m)
  const c = libre ?? cible(t)
  const k = dt <= 0 ? 1 : 1 - Math.exp(-dt * 2.2)
  cadre = { x: cadre.x + (c.x - cadre.x) * k, y: cadre.y + (c.y - cadre.y) * k, l: cadre.l + (c.l - cadre.l) * k }
  tableau.voir(cadre)
}

const bJouer = $<HTMLButtonElement>('#jouer')
const curseur = $<HTMLInputElement>('#temps')
const horloge = $<HTMLSpanElement>('#horloge')
const etiquette = $<HTMLDivElement>('#quoi')
curseur.max = String(sc.duree)
function majBoutons(): void {
  bJouer.textContent = joue ? 'Pause' : 'Lecture'
  document.querySelectorAll<HTMLButtonElement>('[data-v]').forEach((b) => b.classList.toggle('actif', Number(b.dataset.v) === vitesse))
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => b.classList.toggle('actif', b.dataset.vue === vue))
  bBoucle.classList.toggle('actif', avecBoucle)
  bBoucle.setAttribute('aria-pressed', String(avecBoucle))
}
const bBoucle = $<HTMLButtonElement>('#boucle')
bBoucle.onclick = () => {
  basculerBoucle(!avecBoucle)
  majBoutons()
  image2(0)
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
  libre = null
  majBoutons()
}))
document.querySelectorAll<HTMLButtonElement>('[data-v]').forEach((b) => (b.onclick = () => {
  vitesse = Number(b.dataset.v)
  majBoutons()
}))
if (refus) {
  const r = $<HTMLDivElement>('#refus')
  r.textContent = 'Scène refusée. ' + refus
  r.hidden = false
}
majBoutons()

let avant = performance.now()
let images = 0
function boucle(now: number): void {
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
  image2(images++ === 0 ? 0 : dt)
  curseur.value = String(t)
  horloge.textContent = `${t.toFixed(1)} s / ${sc.duree.toFixed(1)} s`
  const ev = sc.evenements.find((e) => e.t0 <= t && t <= e.t1)
  etiquette.textContent = ev ? ev.texte : ''
  requestAnimationFrame(boucle)
}
requestAnimationFrame(boucle)

// ─── Pour les captures et le contrôle ─────────────────────────────────────────
;(window as unknown as Record<string, unknown>).banc = {
  piste: '2d',
  duree: sc.duree,
  refus,
  evenements: sc.evenements,
  scene: sc,
  couches: (at: number) => couches(sc, sc.at(at)).map((c) => c.id),
  voir(at: number, v: 'suivie' | 'large') {
    joue = false
    t = at
    vue = v
    libre = null
    image2(0)
  },
  /** Cadre choisi à la main : milieu (x, y) et largeur, en mètres dans l'image. */
  camera(x: number, y: number, l: number) {
    libre = { x, y, l }
    image2(0)
  },
}
