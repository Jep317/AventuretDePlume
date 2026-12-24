// L'essai de charge de la fête (lot FT, 24/12) : jusqu'à vingt-neuf habitants animés sur la terrasse de l'observatoire,
// le décor ouvert le plus proche du futur sommet (montagne, forêt, toute l'île au loin). Hors de l'histoire.
// Au téléphone, un bouton lance quatre mesures de quelques secondes et montre un tableau (à construire avec PAGES=foule : en un seul fichier, la page
// pèse 33 Mo). Pour le banc (outils/foule.cjs),
// `#foule=` choisit comment la foule est faite : `regle` (src/foule.ts), `legers` (modèles légers, mais ombres et poses
// du premier rang pour tous), `brute` (tout le monde en modèle entier) ou `tout-leger` (la règle, premier rang léger
// aussi) ; les deux dernières seulement si la page est construite avec FOULE_BRUTE=1 : leurs modèles pèsent.
import { Vector3, type PerspectiveCamera, type Sprite } from 'three'
import { Foule, PREMIERS, type Membre } from './foule'
import { monterObservatoire } from './observatoire-monde'
import { hauteur } from './observatoire-relief'
import { octets, rendu } from './rendu'
import { Tableau, type Ressources } from './tableau'
import { Vivant } from './vie'

type Fichiers = Record<string, string>
const GLB = import.meta.glob(['../modele/{plume,barnabe,berenice,pepin}/{plume,barnabe,berenice,pepin}.glb', '../modele/barnabe/{pyjama_relief,bonnet_nuit}.glb', '../modele/objets/{observatoire_*,ponton_aiguille_*,place_banc,place_papillon,quai_reverbere,halte_lanterne,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche}.glb'], { query: '?inline', import: 'default', eager: true }) as Fichiers
const PNG = import.meta.glob(['../modele/{plume,barnabe,berenice,pepin}/{plume,barnabe,berenice,pepin}.png', '../modele/objets/{observatoire_*,ponton_aiguille_*,place_banc,place_papillon,quai_reverbere,halte_lanterne,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche}.png'], { query: '?inline', import: 'default', eager: true }) as Fichiers
// La foule : les mêmes chemins, avec `?leger`.
const FOULE_GLB = import.meta.glob('../modele/{anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,moka,chevrette,perle,brindille,copeau,leo,lola,lili,lino,lulu}/{anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,moka,chevrette,perle,brindille,copeau,leo,lola,lili,lino,lulu}.glb', { query: '?leger', import: 'default', eager: true }) as Fichiers
const FOULE_PNG = import.meta.glob('../modele/{anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,moka,chevrette,perle,brindille,copeau,leo,lola,lili,lino,lulu}/{anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,moka,chevrette,perle,brindille,copeau,leo,lola,lili,lino,lulu}.png', { query: '?leger', import: 'default', eager: true }) as Fichiers
const FICHES = import.meta.glob(['../modele/{plume,barnabe,berenice,pepin,anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,moka,chevrette,perle,brindille,copeau,leo,lola,lili,lino,lulu}/*.json', '!../modele/**/*.essai.json', '../modele/objets/{observatoire_*,ponton_aiguille_*,place_banc,place_papillon,quai_reverbere,halte_lanterne,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche}.json'], { import: 'default', eager: true }) as Record<string, unknown>

const boite = document.querySelector<HTMLElement>('#boite')!
const params = new URLSearchParams(location.hash.slice(1))
const facon = (params.get('foule') ?? 'regle') as 'regle' | 'legers' | 'brute' | 'tout-leger'
let glb: Fichiers = { ...FOULE_GLB, ...GLB }, png: Fichiers = { ...FOULE_PNG, ...PNG }
if (facon === 'brute' || facon === 'tout-leger') {
  const F = await import('./foule-brute'), b = facon === 'brute' ? F : F.LEGERS
  glb = { ...glb, ...b.GLB }
  png = { ...png, ...b.PNG }
}
const res: Ressources = { glb: async (c) => octets(glb['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }

// Dans l'ordre où ils arrivent : les quatre du premier rang, puis la foule (les dix, les vingt, tout le monde).
const QUI = ['plume', 'barnabe', 'berenice', 'pepin', 'anatole', 'gisele', 'suzette', 'rosalie', 'hector', 'capitaine', 'margot', 'mila', 'milo', 'lucie', 'lucien', 'augustin', 'firmin', 'ondine', 'noisette', 'moka',
  'chevrette', 'perle', 'brindille', 'copeau', 'leo', 'lola', 'lili', 'lino', 'lulu']
/** Quatre devant ; la foule sur trois rangs derrière, sans qu'un rang cache l'autre. */
function place(i: number): [number, number] {
  if (i < PREMIERS) return [-1.95 + i * 1.3, 3.9]
  const j = i - PREMIERS, rang = Math.floor(j / 9), k = j % 9
  return [-5.0 + k * 1.2 + (rang % 2) * 0.62, 2.35 - rang * 1.15 + 0.1 * Math.sin(i * 7)]
}

const canvas = document.querySelector<HTMLCanvasElement>('#vue')!
let perdue = false
canvas.addEventListener('webglcontextlost', () => { perdue = true })
const R = rendu(canvas, true)
const cam = R.camera as PerspectiveCamera
const W = await monterObservatoire(R, res, (c) => png['../modele/' + c], { anatole: false })
// Le décor sans les meubles de la terrasse : la fête a besoin de la place. La Plume du décor laisse la sienne à celle de l'essai.
W.T.persos.get('plume')!.racine.visible = false
for (const o of W.poses) if (/^(lunette|tube|miroir|banc|lit|edredon|reveil|reverbere)/.test(o.d.id ?? '')) o.o.racine.visible = false
W.ciel.mettre(0.75)
{ const p = W.M('reverbere').position; R.monde.traverse((o) => { if ((o as Sprite).isSprite && Math.hypot(o.position.x - p.x, o.position.z - p.z) < 0.3) o.visible = false }) }          // et sa lueur

const T = await Tableau.monter({ nom: 'foule', meubles: [], objets: [], jeu: 0.002, personnages: QUI.map((id, i) => ({ id, modele: id, en: place(i), lacet: 0 })) }, res)
await R.habiller(T, (c) => png['../modele/' + c])
const vise = new Vector3(0, 1.1, 9)
const membres: Membre[] = QUI.map((id, i) => {
  const b = T.persos.get(id)!, p = b.racine.position
  p.y = hauteur(p.x, p.z)
  b.racine.rotation.y = Math.atan2(vise.x - p.x, vise.z - p.z) * 0.6
  return { b, vie: new Vivant(b, { graine: 3 + 7 * i, calme: 5, repertoire: [{ nom: 'joie' }, { nom: 'balancer', poids: 1 }, { nom: 'saluer' }, { nom: 'oui' }] }), premier: facon === 'legers' || facon === 'brute' || i < PREMIERS, regard: vise, humeur: { content: 0.9 } }
})
const foule = new Foule(R.monde, membres, hauteur)

function combien(n: number): void { membres.forEach((m, i) => { m.b.racine.visible = i < n }) }
function cadrer(): void {
  const large = Math.max(1, 1.9 / cam.aspect)
  cam.fov = 34
  cam.updateProjectionMatrix()
  R.cadrer([0, 2.7 * large, 11.2 * large, 0, 1.0, 0.6])
}
addEventListener('resize', cadrer)
cadrer()

let t = 0, js: number[] = []
function image(dt: number): void {
  t += dt
  W.image(t, dt)
  foule.image(t, dt)
}
let avant = performance.now(), applaudir = 4
function boucle(): void {
  const n = performance.now(), dt = Math.min(0.2, (n - avant) / 1000)
  avant = n
  if ((applaudir -= dt) <= 0) { applaudir = 6; foule.ensemble('joie') }        // le pire moment : tout le monde bouge à la fois
  image(dt)
  R.renderer.render(R.monde, cam)
  js.push(performance.now() - n)
}
combien(QUI.length)
R.renderer.setAnimationLoop(boucle)

// ─── Les mesures, au téléphone ─────────────────────────────────────────────────────────────────────
interface Mesure { quoi: string; ips: number; pire: number; calcul: number; finesse: number }
const attendre = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000))
const median = (l: number[], q = 0.5) => [...l].sort((a, b) => a - b)[Math.floor((l.length - 1) * q)] ?? 0
async function mesurer(quoi: string, n: number, secondes = 5): Promise<Mesure> {
  combien(n)
  await attendre(1.2)
  const ecarts: number[] = []
  js = []
  await new Promise<void>((fin) => {
    let a = performance.now()
    const stop = a + secondes * 1000
    const f = (): void => { const x = performance.now(); ecarts.push(x - a); a = x; if (x < stop) requestAnimationFrame(f); else fin() }
    requestAnimationFrame(f)
  })
  return { quoi, ips: Math.round(1000 / median(ecarts)), pire: Math.round(1000 / median(ecarts, 0.95)), calcul: Math.round(median(js)), finesse: R.renderer.getPixelRatio() }
}
async function essai(): Promise<Mesure[]> {
  const l: Mesure[] = []
  // D'abord tout le monde, sans mesurer : la page règle sa finesse (rendu.ts) avant les quatre mesures.
  boite.innerHTML = '<p>Mise en route… Garde l\'écran allumé et couché.</p>'
  combien(QUI.length)
  await attendre(7)
  for (const [quoi, n] of [['Tout le monde (29)', 29], ['Vingt habitants', 20], ['Dix habitants', 10], ['Le décor seul', 0]] as const) {
    boite.innerHTML = `<p>Mesure ${l.length + 1} sur 4 : ${quoi.toLowerCase()}…</p>`
    l.push(await mesurer(quoi, n))
    if (perdue) break
  }
  combien(20)
  return l
}
function accueil(): void {
  boite.innerHTML = '<p id="tourner">Tourne d\'abord le téléphone en largeur.</p><p>Essai de la foule de la fête : une demi-minute, rien à toucher.</p><button>Lancer l\'essai</button>'
  boite.querySelector('button')!.onclick = async () => {
    const l = await essai()
    boite.innerHTML = `${perdue ? '<p><b>La carte graphique a lâché pendant l\'essai.</b></p>' : ''}<table><tr><th></th><th>Images par seconde</th><th>Au pire</th><th>Calcul</th></tr>${l.map((m) => `<tr><td>${m.quoi}</td><td>${m.ips}</td><td>${m.pire}</td><td>${m.calcul} ms</td></tr>`).join('')}</table><p>Finesse ${l.map((m) => m.finesse).join(' / ')} · écran ${innerWidth} × ${innerHeight}. Fais une capture de cet écran.</p><button>Recommencer</button>`
    boite.querySelector('button')!.onclick = accueil
  }
}
accueil()

declare global { interface Window { foule: unknown } }
window.foule = {
  figer: () => R.renderer.setAnimationLoop(null),
  image, combien, essai, membres, large: cadrer,
  cadrer: (v: number[], fov = 34) => { cam.fov = fov; cam.updateProjectionMatrix(); R.cadrer(v) },
  boite: (oui: boolean) => { boite.hidden = !oui },
  ensemble: (g: string) => foule.ensemble(g),
}
