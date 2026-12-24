// Le banc des petits objets de l'horloge détraquée (lot HD2, 24/12) : les deux montres, les roues et leurs étiquettes, la
// bourse, les deux pains, posés sur une grande table ; la boulangerie qui fume ; à côté, les trois gestes, joués tels que le contrôle les a
// jugés (scene/hector-montre, manivelle, boulon-regle). Rien ici n'est encore dans l'histoire. Les textes sont ceux du
// chapitre (acceptés par Jérémie le 24/12, scene/horloge.textes.json).
import { BoxGeometry, CircleGeometry, Color, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Brandir } from './brandir'
import { ajouter, placer, type Decor } from './decor'
import { Fumee, FUMEE_NOIRE } from './fumee'
import type { Geste } from './gestes'
import { ecrire, vueDePres } from './lire'
import { Montre, pieces } from './montres'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Tourner } from './tourner'
import HECTOR from '../scene/hector-montre.json'
import MANIVELLE from '../scene/manivelle.json'
import REGLE from '../scene/boulon-regle.json'
import TEXTES from '../scene/horloge.textes.json'
import './page.css'

const GLB = import.meta.glob(['../modele/{hector,plume,boulon}/{hector,plume,boulon}.glb', '../modele/objets/{horloge,ponton_aiguille}_*.glb', '../modele/objets/boulangerie.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{hector,plume,boulon}/{hector,plume,boulon}.png', '../modele/objets/{horloge,ponton_aiguille}_*.png', '../modele/objets/boulangerie.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{hector,plume,boulon}/{hector,plume,boulon}.json', '../modele/objets/{horloge,ponton_aiguille}_*.json', '../modele/objets/boulangerie.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
for (const [nom, f] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const police = new FontFace(nom, octets(f))
  await police.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(police)
}

// ─── La table et ce qui est dessus ───
const H = 0.55                                  // la hauteur de la table d'Hector (lot HD1)
const DECOR: Decor[] = [
  { id: 'hector', objet: 'horloge_montre_hector', en: [-0.95, 0.05], y: H },
  ...pieces('hector', true),
  { id: 'capitaine', objet: 'horloge_montre_capitaine', en: [-0.65, 0.02], y: H },
  ...pieces('capitaine', false),
  { id: 'capitaine.mot', objet: 'horloge_etiquette', en: [0, 0], sur: 'capitaine', accroche: 'etiquette', echelle: 0.62 },
  ...(['huit', 'dix', 'douze'] as const).flatMap((n, i): Decor[] => [
    { id: n, objet: `horloge_roue_${n}`, en: [-0.32 + 0.34 * i, 0], y: H },
    { id: `${n}.mot`, objet: 'horloge_etiquette', en: [0, 0], sur: n, accroche: 'etiquette' },
  ]),
  { id: 'neuve', objet: 'horloge_roue_neuve', en: [0.7, 0], y: H },
  { id: 'rechange', objet: 'horloge_roue_de_rechange', en: [1.03, 0], y: H },
  { id: 'bourse', objet: 'horloge_bourse', en: [1.35, 0.02], y: H },
  { id: 'brule', objet: 'horloge_pain_brule', en: [1.62, 0], y: H },
  { id: 'dore', objet: 'horloge_pain_dore', en: [1.95, 0], y: H },
  { id: 'boulangerie', objet: 'boulangerie', en: [14, -6] },
]
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.orbit.minDistance = 0.1                      // de près : une montre fait 9 cm
R.monde.background = new Color('#EADBC2')
const sol = new Mesh(new CircleGeometry(30, 48), new MeshStandardMaterial({ color: '#C9A274', roughness: 0.95 }))
sol.rotation.x = -Math.PI / 2
sol.receiveShadow = true
R.monde.add(sol)
const T = await Tableau.monter(ajouter({ nom: 'table', meubles: [], objets: [], personnages: [], jeu: 0.002 } as DefTableau, DECOR), res)
await R.habiller(T, (c) => PNG['../modele/' + c])
placer(T, DECOR)
const table = new Mesh(new BoxGeometry(3.4, 0.05, 0.6), new MeshStandardMaterial({ color: '#8A5F3C', roughness: 0.8 }))
table.position.set(0.5, H - 0.0255, 0)
table.receiveShadow = true
R.monde.add(table)
const M = (id: string) => T.meubles.get(id)!
const hector = new Montre(T, 'hector', 600), capitaine = new Montre(T, 'capitaine', 180)
hector.mot(R.renderer, TEXTES.hector.P3, { matiere: 'papier', ecriture: 'imprimerie' })
ecrire(R.renderer, M('capitaine.mot'), 'mot', TEXTES.capitaine, { matiere: 'papier', ecriture: 'imprimerie' }, 3)
for (const n of ['huit', 'dix', 'douze'] as const) ecrire(R.renderer, M(`${n}.mot`), 'mot', TEXTES.roues[n], { matiere: 'papier', ecriture: 'imprimerie' }, 2, Object.values(TEXTES.roues))
const fumee = new Fumee(R.monde, 16, ...FUMEE_NOIRE)
const accroche = (id: string, nom: string) => M(id).racine.localToWorld(new Vector3(...M(id).fiche.accroches!.find((a) => a.nom === nom)!.centre))
R.monde.updateMatrixWorld(true)
const auPain = accroche('brule', 'fumee'), cheminee = accroche('boulangerie', 'cheminee')

// ─── Les trois gestes, chacun dans son coin ───
const COINS: Record<string, { x: number; geste: Geste }> = {}
for (const [nom, def, x] of [['agite', HECTOR, -4], ['manivelle', MANIVELLE, -6.5], ['regle', REGLE, -9]] as const) {
  const enPlus = nom === 'agite' ? pieces('montre', false) : []
  const d = def as unknown as DefTableau, ici = <O extends { en?: [number, number] }>(l: O[]): O[] => l.map((o) => ({ ...o, en: [o.en![0] + x, o.en![1]] }))
  const S = await Tableau.monter(ajouter({ ...d, meubles: ici(d.meubles), objets: ici(d.objets), personnages: ici(d.personnages) }, enPlus), res)
  await R.habiller(S, (c) => PNG['../modele/' + c])
  placer(S, enPlus)
  if (nom === 'agite') new Montre(S, 'montre', 600)
  COINS[nom] = { x, geste: nom === 'agite' ? new Brandir(S) : new Tourner(S) }
}

// ─── Les caméras ───
const depuis = (id: string, d: [number, number, number], v: [number, number, number] = [0, 0, 0]): number[] => { const p = M(id).position; return [p.x + v[0] + d[0], p.y + v[1] + d[1], p.z + v[2] + d[2], p.x + v[0], p.y + v[1], p.z + v[2]] }
const coin = (x: number, v: number[]): number[] => [v[0] + x, v[1], v[2], v[3] + x, v[4], v[5]]
const VUES: Record<string, [() => number[], string]> = {
  hector: [() => depuis('hector', [0, 0.27, 0.14], [-0.05, 0, 0]), "La montre d'Hector : dix heures, et un mot dans le couvercle"],
  mot: [() => (hector.ouvrir(1), vueDePres(M('hector.couvercle'), 'mot', R.camera)), "Le mot dans le couvercle, de près"],
  capitaine: [() => depuis('capitaine', [0, 0.36, 0.2], [0, 0, 0.055]), 'La montre du Capitaine : trois heures, arrêtée'],
  roues: [() => depuis('dix', [0, 0.72, 0.42]), 'Les roues des écureuils : huit, dix et douze dents'],
  neuve: [() => depuis('neuve', [0, 0.6, 0.4], [0.17, 0, 0.05]), 'La roue neuve commandée à la gare, et la roue de rechange du moulin'],
  pain: [() => depuis('brule', [0, 0.42, 0.72], [0, 0.06, 0]), 'La bourse, le pain brûlé, le pain doré'],
  boulangerie: [() => depuis('boulangerie', [1.5, 1.2, 13.5], [0.3, 3.1, 0]), 'La cheminée de la boulangerie, quand le pain brûle'],
  agite: [() => coin(COINS.agite.x, [0.1, 0.95, 1.9, -0.05, 0.66, 0]), 'Hector, hors de lui, agite sa montre'],
  manivelle: [() => coin(COINS.manivelle.x, [0.75, 0.85, -1.5, -0.1, 0.45, 0.2]), 'Plume tourne la manivelle'],
  regle: [() => coin(COINS.regle.x, [0.75, 0.85, -1.5, -0.1, 0.42, 0.2]), 'Boulon règle le mécanisme'],
}
let vue = params.get('vue') ?? 'hector'
function cadrer(nom: string): void {
  vue = VUES[nom] ? nom : 'hector'
  const v = VUES[vue][0](), k = vue === 'mot' ? 1 : Math.max(1, 1.5 / R.camera.aspect)      // téléphone tenu droit : on recule
  R.cadrer([0, 1, 2].map((i) => v[i + 3] + (v[i] - v[i + 3]) * k).concat(v.slice(3)))
  $('#quoi').textContent = VUES[vue][1]
  $('#couvercle').hidden = vue !== 'hector'
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === vue))
}

// ─── L'animation ───
let couvercle = 1, voulu = 1, bouffee = 0
function image(t: number, dt: number): void {
  couvercle += Math.sign(voulu - couvercle) * Math.min(Math.abs(voulu - couvercle), dt / 0.7)
  hector.ouvrir(couvercle * couvercle * (3 - 2 * couvercle))
  capitaine.aiguilles.image(t)
  bouffee -= dt
  if (bouffee < 0) { bouffee = 0.5; if (vue === 'boulangerie') fumee.monter(cheminee, 1.1, 0.55); else fumee.monter(auPain, 0.22, 0.16) }
  fumee.image(dt)
  const c = COINS[vue]
  if (c) c.geste.jouer(t % c.geste.duree)
}
let pause = false, horloge = 0, avant = performance.now()
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
$('#pause').onclick = (e) => { pause = !pause; (e.target as HTMLElement).classList.toggle('actif', pause) }
$('#couvercle').onclick = () => { voulu = 1 - voulu }
addEventListener('resize', () => cadrer(vue))
cadrer(vue)
R.renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.max(0, Math.min(0.1, (now - avant) / 1000))
  avant = now
  if (!pause) { horloge += dt; image(horloge, dt) }
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures.
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(t: number, nom: string, ouvert = 1) { R.renderer.setAnimationLoop(null); cadrer(nom); couvercle = voulu = ouvert; for (let i = 0; i < 40; i++) image(t, 0.05); R.renderer.render(R.monde, R.camera) },
  camera(...v: number[]) { R.cadrer(v); R.renderer.render(R.monde, R.camera) },
}
