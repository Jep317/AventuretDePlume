// Banc d'essai des gestes de la fête (lot FP, 24/12), sans moteur : vingt habitants sur un pré, selon la règle de la foule
// (src/foule.ts) : dans la vue large tout le monde est léger et les ombres sont figées ; de près, les quatre de devant sont entiers. Un bouton par moment. Les gestes sont dans src/gestes-fete.ts ;
// le pré et l'estrade ne sont pas ceux du sommet (lot FD1).
import { BoxGeometry, Color, Fog, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { Camera } from './camera'
import { ajouter, type Decor } from './decor'
import { Foule, type Membre } from './foule'
import { apprendreFete, boucheChant, Gobelet, regardATous } from './gestes-fete'
import { pente } from './matieres'
import { bruit, doux, semer, terrain, touffes } from './relief'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Vivant } from './vie'
import './page.css'

type Fichiers = Record<string, string>
const GLB = import.meta.glob(['../modele/{plume,barnabe,berenice,pepin}/{plume,barnabe,berenice,pepin}.glb', '../modele/objets/fete_gobelet.glb'], { query: '?inline', import: 'default', eager: true }) as Fichiers
const PNG = import.meta.glob(['../modele/{plume,barnabe,berenice,pepin}/{plume,barnabe,berenice,pepin}.png', '../modele/objets/fete_gobelet.png'], { query: '?inline', import: 'default', eager: true }) as Fichiers
const FOULE_GLB = import.meta.glob('../modele/{plume,barnabe,berenice,pepin,anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,chevrette}/{plume,barnabe,berenice,pepin,anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,chevrette}.glb', { query: '?leger', import: 'default', eager: true }) as Fichiers
const FOULE_PNG = import.meta.glob('../modele/{plume,barnabe,berenice,pepin,anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,chevrette}/{plume,barnabe,berenice,pepin,anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,chevrette}.png', { query: '?leger', import: 'default', eager: true }) as Fichiers
const FICHES = import.meta.glob(['../modele/{plume,barnabe,berenice,pepin,anatole,gisele,suzette,rosalie,hector,capitaine,margot,mila,milo,lucie,lucien,augustin,firmin,ondine,noisette,chevrette}/*.json', '!../modele/**/*.essai.json', '../modele/objets/fete_gobelet.json'], { import: 'default', eager: true }) as Record<string, unknown>
const glb = { ...FOULE_GLB, ...GLB }, png = { ...FOULE_PNG, ...PNG }
const res: Ressources = { glb: async (c) => octets(glb['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }

// ─── Qui est là, et où : Mamie et les siens devant, Pépin sur l'estrade, les autres sur deux rangs ───
const ESTRADE = 0.42
const DEVANT: Record<string, [number, number]> = { berenice: [0, 2.1], plume: [-1.35, 1.75], barnabe: [1.45, 1.75], pepin: [0, -1.9] }
const FOULE = ['mila', 'milo', 'noisette', 'lucie', 'lucien', 'augustin', 'chevrette', 'margot', 'suzette', 'rosalie', 'hector', 'ondine', 'capitaine', 'firmin', 'gisele', 'anatole']
/** Les huit premiers (les petits) devant, les grands derrière ; le milieu reste vide, on y voit Pépin. */
function place(i: number): [number, number] {
  const rang = i < 8 ? 0 : 1, k = i % 8, s = k % 2 ? 1 : -1, n = Math.floor(k / 2)
  return [s * (0.95 + rang * 0.35 + n * 1.05), 0.55 - rang * 1.15 - 0.12 * n]
}
const QUI = [...Object.keys(DEVANT), ...FOULE]
const DEF = { nom: 'fete-gestes', meubles: [], objets: [], jeu: 0.002, personnages: QUI.map((id, i) => ({ id, modele: id, en: DEVANT[id] ?? place(i - 4), lacet: 0 })) } as unknown as DefTableau
/** Les quatre de devant ont une doublure légère, pour la vue large. */
const ENTIERS = 4, TOUS = [...QUI, ...QUI.slice(0, ENTIERS)]
const GOBELETS: Decor[] = TOUS.map((_, i) => ({ id: `gobelet.${i}`, objet: 'fete_gobelet', en: [0, 0] }))

const canvas = document.querySelector<HTMLCanvasElement>('#vue')!
const R = rendu(canvas, true)
R.monde.background = new Color('#F3C9A4')
R.monde.fog = new Fog('#F3C9A4', 12, 40)
const T = await Tableau.monter(ajouter(DEF, GOBELETS), res)
await R.habiller(T, (c) => png['../modele/' + c])
const L = await Tableau.monter({ ...DEF, nom: 'fete-gestes-legers', personnages: DEF.personnages.slice(0, ENTIERS) }, { ...res, glb: async (c) => octets(FOULE_GLB['../modele/' + c]) })
await R.habiller(L, (c) => FOULE_PNG['../modele/' + c])
const cam = new Camera(R)
const sol = (x: number, z: number) => doux(-3.4, -6, z) * 0.9 * bruit(x, z, 7)
R.monde.add(terrain(sol, (_x, _y, _z, p, n) => pente(n, p), { x0: -16, x1: 16, z0: -20, z1: 9, pas: 0.9 }))
R.monde.add(touffes(semer(260, -12, 12, -14, 5, (x, z) => z < -3.2 || bruit(x, z, 2) > 0.7, 4).map(([x, z], k): [number, number, number] => [x, z, 0.8 + 0.1 * (k % 6)]), sol))
for (let k = 0; k < 5; k++) {
  const o = new Mesh(new BoxGeometry(1.9, ESTRADE, 0.29), new MeshStandardMaterial({ color: k % 2 ? '#B98A57' : '#A97B4B', roughness: 0.9 }))
  o.position.set(0, ESTRADE / 2, -2.5 + k * 0.3)
  o.castShadow = o.receiveShadow = true
  R.monde.add(o)
}
for (const t of [T, L]) t.persos.get('pepin')!.racine.position.y = ESTRADE

// ─── Les gestes ───
const devantNous = new Vector3(0, 1.2, 9)
const gobelets: Gobelet[] = []
const membres: Membre[] = TOUS.map((id, i) => {
  const b = (i < QUI.length ? T : L).persos.get(id)!, vie = new Vivant(b, { graine: 3 + 7 * i, calme: 6, repertoire: [{ nom: 'oui' }, { nom: 'joie', poids: 0.6 }] })
  apprendreFete(b)
  // Un voisin sur deux danse à l'inverse de l'autre : les uns ont les bras en l'air, les autres en bas.
  vie.mesure.decalage = i % 2 && id !== 'pepin' ? 0.5 : 0
  gobelets.push(new Gobelet(b, T.meubles.get(`gobelet.${i}`)!))
  return { b, vie, premier: i < ENTIERS, regard: devantNous, humeur: { content: 0.9 } }
})
const estLa = (id: string) => (_: Membre, i: number) => TOUS[i] === id
const foule = new Foule(R.monde, membres, sol)
/** L'entière et sa doublure. */
const mamies = membres.filter(estLa('berenice')), pepins = membres.filter(estLa('pepin'))
const estMamie = (m: Membre) => mamies.includes(m), estPepin = (m: Membre) => pepins.includes(m)

type Scene = 'danser' | 'chanter' | 'applaudir' | 'verre' | 'mamie' | 'pepin'
let scene: Scene = 'danser', depuis = 0, encore = 0
function jouer(s: Scene): void {
  scene = s
  depuis = encore = 0
  for (const g of ['danser', 'chanter', 'verre', 'balancer'] as const) foule.tenir(g, 0, { retard: 0 })
  for (const m of mamies) m.vie.tenir('parler-a-tous', 0)
  for (const m of membres) m.vie.libre = s === 'mamie' && !estMamie(m)
  // Pépin joue quand on danse et quand on chante ; il écoute Mamie, et la fête l'applaudit.
  for (const m of pepins) m.vie.tenir('flute-scene', s === 'danser' || s === 'chanter' || s === 'pepin' ? 1 : 0, 0.5)
  if (s === 'danser' || s === 'chanter') foule.tenir(s, 1, { sauf: pepins })
  if (s === 'pepin') foule.tenir('balancer', 1, { sauf: pepins })
  if (s === 'mamie') for (const m of mamies) m.vie.tenir('parler-a-tous', 1, 0.5)
  if (s === 'verre') foule.tenir('verre', 0.5, { sauf: pepins, retard: 0 })
  gobelets.forEach((g, i) => g.montrer(s === 'verre' && TOUS[i] !== 'pepin'))
  document.querySelectorAll<HTMLButtonElement>('[data-scene]').forEach((b) => b.classList.toggle('actif', b.dataset.scene === s))
}
let heure = 0
function image(dt: number): void {
  const avant = depuis
  heure += dt
  depuis += dt
  if (scene === 'applaudir' && (encore -= dt) <= 0) { foule.ensemble('applaudir', { retard: 0.35 }); for (const m of pepins) void m.vie.jouer('incliner'); encore = 3 }
  // Mamie lève son verre la première, tous la suivent.
  if (scene === 'verre' && avant < 1.4 && depuis >= 1.4) { for (const m of mamies) m.vie.tenir('verre', 1, 0.6); foule.tenir('verre', 1, { sauf: [...mamies, ...pepins], retard: 0.6, montee: 0.6 }) }
  const tete = (m: Membre) => m.b.versMonde(new Vector3(0, m.b.fiche.taille * 0.85, 0))
  for (const m of membres) {
    m.regard = scene === 'pepin' && !estPepin(m) ? tete(pepins[0]) : devantNous
    m.bouche = scene === 'chanter' && !estPepin(m) ? boucheChant(heure, { allure: 1, decalage: m.vie.mesure.decalage }) * m.vie.dose('chanter') : 0
  }
  if (scene === 'mamie') for (const m of mamies) { m.regard = regardATous(m.b, heure, devantNous); m.bouche = 0.7 * Math.max(0, Math.sin(heure * 13)) * (heure % 3.5 < 2.8 ? 1 : 0) }
  foule.image(heure, dt)
  for (const g of gobelets) g.image()
}

// ─── Les vues ───
const VUES = { tous: [0, 1.75, 7.7, 0, 0.62, 0], devant: [0.2, 1.25, 5.6, 0.1, 0.65, 1.2], mamie: [0.45, 0.95, 4.4, 0, 0.5, 2.1], pepin: [0.5, 1.15, 0.55, 0, 0.74, -1.9] }
type Vue = keyof typeof VUES
function voir(v: Vue, net = false): void {
  const loin = v === 'tous'
  membres.forEach((m, i) => { m.b.racine.visible = i >= QUI.length ? loin : i >= ENTIERS || !loin })
  foule.figerOmbres(R.renderer, loin)
  const l = [...VUES[v]], large = loin ? Math.max(1, 1.7 / R.camera.aspect) : 1
  cam.poser([l[3] + (l[0] - l[3]) * large, l[4] + (l[1] - l[4]) * large, l[5] + (l[2] - l[5]) * large, l[3], l[4], l[5]], net)
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => b.classList.toggle('actif', b.dataset.vue === v))
}
document.querySelectorAll<HTMLButtonElement>('[data-scene]').forEach((b) => (b.onclick = () => jouer(b.dataset.scene as Scene)))
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => voir(b.dataset.vue as Vue)))
jouer('danser')
voir('tous', true)

let avant = performance.now(), arret = false
R.renderer.setAnimationLoop(() => {
  if (arret) return
  const n = performance.now(), dt = Math.min(0.1, (n - avant) / 1000)
  avant = n
  image(dt)
  cam.image(dt)
  R.renderer.render(R.monde, R.camera)
})

// ─── Pour le robot (outils/vues-gestes-fete.cjs) ───
declare global { interface Window { banc: unknown } }
window.banc = {
  /** Une image nette d'un moment, `s` secondes après son début, la boucle arrêtée. */
  photo(q: Scene, v: Vue, s: number, camera?: number[]) {
    arret = true
    jouer(q)
    voir(v, true)
    if (camera) R.cadrer(camera)
    for (let k = 0; k < s * 30; k++) image(1 / 30)
    R.renderer.render(R.monde, R.camera)
  },
}
