// Le banc d'essai de la poste de l'enquête (lot ED1), sans moteur : on touche le vieux meuble (trois fois), un portrait (il
// va dans les écartés, il en revient) ; la nuit, la lampe et les trois cachettes. Les boutons règlent la planche. Tout ce qui
// servira aux pages jouables est dans src/poste-enquete.ts.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Raycaster, Vector2, Vector3 } from 'three'
import { Camera } from './camera'
import { ajouter, animer, lire, placer } from './decor'
import { octets, rendu } from './rendu'
import { aLEcran } from './pilote'
import { CACHETTES, DECOR_ENQUETE, PosteEnquete, POUSSEES, SUSPECTS, type Cachette, type EtatPlanche, type Suspect } from './poste-enquete'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Vivant, vivre } from './vie'
import TRI from '../scene/tri.json'
import POSTE from '../scene/poste.decor.json'
import QG from '../scene/qg.decor.json'
import ENQUETE from '../scene/enquete.decor.json'
import './page.css'

const GLB = import.meta.glob(['../modele/{barnabe,plume}/{barnabe,plume}.glb', '../modele/barnabe/platre.glb', '../modele/objets/{casier_tri,poste,qg_plan,qg_enquete,qg_vieux_meuble,qg_suspects,qg_pion,qg_loupe,qg_trou,qg_terre_fraiche,qg_empreinte_violette,qg_grand_sac,qg_battant,qg_dehors_guet,qg_dehors_guet_porte,lettre_violette}.glb', '../modele/objets/poste_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{barnabe,plume}/{barnabe,plume}.png', '../modele/barnabe/platre.png', '../modele/objets/{casier_tri,poste,qg_plan,qg_enquete,qg_vieux_meuble,qg_suspects,qg_pion,qg_loupe,qg_trou,qg_terre_fraiche,qg_empreinte_violette,qg_grand_sac,qg_battant,qg_dehors_guet,qg_dehors_guet_porte,lettre_violette}.png', '../modele/objets/poste_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{barnabe,plume}/{barnabe,plume}.json', '../modele/barnabe/platre.json', '../modele/objets/{casier_tri,poste,qg_plan,qg_enquete,qg_vieux_meuble,qg_suspects,qg_pion,qg_loupe,qg_trou,qg_terre_fraiche,qg_empreinte_violette,qg_grand_sac,qg_battant,qg_dehors_guet,qg_dehors_guet_porte,lettre_violette}.json', '../modele/objets/poste_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const PORTRAITS = import.meta.glob('../modele/portraits/{gisele,flute,berenice,rosalie}.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)

// La poste du tri, le grand plan (sans les portraits des aides), le tableau d'enquête (sans ses papiers), et ce chapitre.
const DECOR = [...lire(POSTE), ...lire(QG).filter((d) => d.id === 'plan').map((d) => ({ ...d, etats: undefined })), ...lire(ENQUETE).filter((d) => d.id === 'enquete'), ...DECOR_ENQUETE]
const base = { ...(TRI as unknown as DefTableau), objets: [] }
delete (base as { geste?: unknown }).geste
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas)
const T = await Tableau.monter(ajouter(base, DECOR), res)
const poses = placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
const cam = new Camera(R)
const poste = new PosteEnquete(R, T, poses)
for (const s of SUSPECTS) poste.visage(s, await R.image(PORTRAITS[`../modele/portraits/${s}.png`]))
const plume = T.persos.get('plume')!, barnabe = T.persos.get('barnabe')!

const VUES: Record<string, [number[], string, number]> = {
  large: [[1.35, 1.45, 3.3, -1.0, 0.7, 1.3], 'La poste, le jour de l\'enquête', 58],
  meuble: [[0.35, 1.2, 2.75, -1.45, 0.45, 2.62], 'Le vieux meuble : on le pousse en trois fois', 52],
  trappe: [[-0.25, 1.05, 2.45, -1.35, 0.02, 2.68], 'La planche et la terre fraîche', 46],
  suspects: [[-0.45, 1.3, 2.93, -1.6, 1.28, 2.93], 'Les suspects, les écartés, et deux feuilles pour comparer', 44],
  guet: [[-1.1, 1.5, 3.3, 0.9, 0.55, 0.4], 'La nuit de guet : on éteint la lampe, puis on choisit une cachette', 62],
  sac: [[-0.15, 0.85, 2.35, 0.85, 0.6, 1.75], 'Caché dans le grand sac postal', 40],
  comptoir: [[0.35, 1.05, 0.55, 1.2, 0.8, -0.95], 'Caché derrière le comptoir', 42],
  porte: [[0.0, 0.95, 1.35, 1.45, 0.65, 0.35], 'Caché derrière la porte', 44],
}
let vue = 'large'
function cadrer(nom: string): void {
  const [v, quoi, angle] = VUES[nom] ?? VUES.large
  vue = nom
  cam.ouvrir(angle)
  cam.poser(v, true)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => b.classList.toggle('actif', b.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
document.querySelectorAll<HTMLButtonElement>('[data-planche]').forEach((b) => (b.onclick = () => {
  if (!poste.planche(b.dataset.planche as EtatPlanche)) { cadrer('meuble'); $('#quoi').textContent = 'Le vieux meuble est encore dessus.' } else cadrer('trappe')
}))
let nuit = false
/** Plume près du meuble : du côté où l'on pousse, puis en face pour regarder la planche. */
const ranger = () => poste.placer(plume, poste.etat.pousse < POUSSEES ? 'pousser.plume' : 'regarder.plume')
let cachette: Cachette | null = null
function guetter(oui: boolean): void {
  nuit = oui
  cachette = null
  poste.guet(oui)
  ranger()
  if (oui) { plume.racine.position.set(0.15, 0, 0.85); plume.racine.rotation.y = 0.3 }
  $('#guet').classList.toggle('actif', oui)
  cadrer(oui ? 'guet' : 'large')
}
$('#guet').onclick = () => guetter(!nuit)
$('#patte').onclick = () => { poste.pousser(POUSSEES, true); if (!nuit) ranger(); poste.planche('fermee'); poste.montrer({ empreinte: true, lettre: true }); cadrer('trappe') }
function recommencer(): void {
  poste.planche('fermee', true)
  poste.pousser(0, true)
  poste.montrer({ empreinte: false, lettre: false })
  for (const s of SUSPECTS) poste.ecarter(s, false, true)
  guetter(false)
}
$('#recommencer').onclick = recommencer

const rayon = new Raycaster()
const journal: string[] = []
function viser(e: PointerEvent): void {
  const r = canvas.getBoundingClientRect()
  rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera)
}
function agir(n: string): void {
  if (n === 'meuble' && !nuit) { poste.pousser(poste.etat.pousse + 1); ranger() }
  else if (n === 'lampe') poste.lampe(!poste.etat.lampe)
  else if (n.startsWith('cachette.')) { cachette = n.slice(9) as Cachette; poste.cacher(plume, cachette); cadrer(cachette) }
  else if (n.startsWith('suspect.') || n.startsWith('ecarte.')) { const s = n.split('.')[1] as Suspect; poste.ecarter(s, !poste.estEcarte(s)) }
}
let appui: [number, number] | null = null
canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { viser(e); canvas.style.cursor = poste.toucher(rayon) ? 'pointer' : '' } })
canvas.addEventListener('pointerdown', (e) => { appui = [e.clientX, e.clientY] })
canvas.addEventListener('pointerup', (e) => {
  const a = appui
  appui = null
  if (!a || Math.hypot(e.clientX - a[0], e.clientY - a[1]) > 12) return
  viser(e)
  const n = poste.toucher(rayon)
  journal.push(n ?? 'rien')
  if (n) agir(n)
})

const viePlume = new Vivant(plume, { graine: 3 }), vieBarnabe = new Vivant(barnabe, { graine: 5, repertoire: [], calme: 99 })
function poser(t: number, dt: number): void {
  const planche = poste.ou('planche')!
  viePlume.image(dt)
  vivre(plume, viePlume, { t, regard: cachette ? planche.setY(0.3) : poste.ou('meuble')!, humeur: {} })
  vieBarnabe.image(dt)
  vivre(barnabe, vieBarnabe, { t, regard: nuit ? new Vector3(0, 0, 1) : poste.ou('meuble')!, humeur: nuit ? { endormi: 1 } : {} })
  animer(poses, t)
  poste.image(dt)
  cam.image(dt)
}
recommencer()
if (params.has('pousse')) poste.pousser(Number(params.get('pousse')), true), ranger()
if (params.has('planche')) poste.planche(params.get('planche') as EtatPlanche, true)
if (params.has('patte')) poste.montrer({ empreinte: true, lettre: true })
if (params.has('nuit')) guetter(true)
if (params.get('lampe') === '0') poste.lampe(false, true)
const c0 = CACHETTES.find((c) => c === params.get('cachette'))
if (c0) agir(`cachette.${c0}`)
if (params.has('vue')) cadrer(params.get('vue')!)

let avant = performance.now()
const debut = avant
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(0.2, Math.max(0, (now - avant) / 1000))
  avant = now
  poser((now - debut) / 1000, dt)
  R.renderer.render(R.monde, R.camera)
})

// Pour le robot (outils/jouer-poste-enquete.cjs) et les captures (outils/vues.cjs).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, v: string) { R.renderer.setAnimationLoop(null); if (v) cadrer(v); for (let i = 0; i < 30; i++) poser(x + i / 30, 1 / 30); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option() {},
  regler(o: { pousse?: number; planche?: EtatPlanche; patte?: boolean; nuit?: boolean; lampe?: boolean; cachette?: Cachette }) {
    if (o.nuit !== undefined) guetter(o.nuit)
    if (o.pousse !== undefined) { poste.pousser(o.pousse, true); ranger() }
    if (o.planche) poste.planche(o.planche, true)
    if (o.patte !== undefined) poste.montrer({ empreinte: o.patte, lettre: o.patte })
    if (o.lampe !== undefined) poste.lampe(o.lampe, true)
    if (o.cachette) agir(`cachette.${o.cachette}`)
  },
  cadrer,
  ecran: (nom: string) => { const p = poste.ou(nom); return p && aLEcran(p, R.camera, canvas) },
  etat: () => ({ ...poste.etat, nuit, vue, cachette, immobile: poste.immobile, ecartes: SUSPECTS.filter(poste.estEcarte), journal }),
  visible: (id: string) => T.meubles.get(id)!.racine.visible,
}
