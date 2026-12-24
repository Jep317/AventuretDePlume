// La gare et la tour de l'horloge (lot HD1, chapitre de l'horloge détraquée), page d'essai du décor : Plume s'y promène
// pour de vrai (la rue ↔ la place de la gare ↔ la tour), en touchant les chemins comme dans le jeu. On touche aussi ce qui
// servira aux défis (la table d'Hector, le catalogue, les colis, la notice, le mécanisme) pour le voir de près. Rien n'est
// joué ni jugé : l'histoire vient avec les lots HM et JH1 à JH3, qui reprennent src/gare-monde.ts et les fichiers de lieu.
// La barre du bas est pour l'adulte : les trois états de l'horloge, la roue, la porte du mécanisme, les poids, les colis.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Color, Fog, Group, Vector3, type DirectionalLight } from 'three'
import { separerArbres } from './arbres'
import { Camera } from './camera'
import { ajouter, lire, placer } from './decor'
import { ecrire } from './ecriteaux'
import { hauteurTour, monterGare, monterTour, CATALOGUE, NOTICE, type EtatHorloge } from './gare-monde'
import { LieuPilote, type Chose } from './lieu-pilote'
import { lireLieu, type DeclLieu } from './navigation'
import { octets, rendu } from './rendu'
import { detailsDuSol } from './sol-village'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import D_GARE from '../scene/gare.decor.json'
import L_GARE from '../scene/gare.lieu.json'
import D_RUE from '../scene/rue.decor.json'
import L_RUE from '../scene/rue.lieu.json'
import D_TOUR from '../scene/tour.decor.json'
import L_TOUR from '../scene/tour.lieu.json'
import './page.css'
import './halte.css'
import './gestes-pont.css'
import './gare.css'

const GLB = import.meta.glob(['../modele/{plume,hector}/{plume,hector}.glb', '../modele/objets/{rue,village,gare}_*.glb', '../modele/objets/{place_maison,ile_reliefs,place_papillon,place_banc,place_moineau,place_moineau_aile,quai_reverbere,quai_pot_fleurs,lettre,train_gare,train_quai,petit_train,voie_ferree,ponton_aiguille_heures,ponton_aiguille_minutes,horloge_roue_neuve,horloge_manivelle}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,hector}/{plume,hector}.png', '../modele/objets/{rue,village,gare}_*.png', '../modele/objets/{place_maison,ile_reliefs,place_papillon,place_banc,place_moineau,place_moineau_aile,quai_reverbere,quai_pot_fleurs,lettre,train_gare,train_quai,petit_train,voie_ferree,ponton_aiguille_heures,ponton_aiguille_minutes,horloge_roue_neuve,horloge_manivelle}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,hector}/{plume,hector}.json', '../modele/objets/{rue,village,gare}_*.json', '../modele/objets/{place_maison,ile_reliefs,place_papillon,place_banc,place_moineau,place_moineau_aile,quai_reverbere,quai_pot_fleurs,lettre,train_gare,train_quai,petit_train,voie_ferree,ponton_aiguille_heures,ponton_aiguille_minutes,horloge_roue_neuve,horloge_manivelle}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!

const tous = (s: string, f: (b: HTMLButtonElement) => void) => document.querySelectorAll<HTMLButtonElement>(s).forEach(f)

const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)

const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 32, 75)
R.camera.far = 110
R.orbit.maxDistance = 22
let soleil!: DirectionalLight
R.monde.traverse((o) => { const l = o as DirectionalLight; if (l.isDirectionalLight && l.castShadow) soleil = l })
Object.assign(soleil.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 34 })
soleil.shadow.camera.updateProjectionMatrix()
R.monde.add(soleil.target)
const cam = new Camera(R)

// ─── Dehors (la rue et la place de la gare, un seul décor), puis l'intérieur de la tour ─────────────
async function monter(nom: string, decor: ReturnType<typeof lire>, personnages: DefTableau['personnages'] = []) {
  const T = await Tableau.monter(ajouter({ nom, meubles: [], objets: [], personnages, jeu: 0.002 } as unknown as DefTableau, decor), res)
  await R.habiller(T, png)
  placer(T, decor)
  const M = (id: string): Objet => { const o = T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
  return { T, M }
}
const table = lire(D_GARE).find((d) => d.id === 'gare.table')!
const dehors = await monter('gare', [...lire(D_RUE), ...lire(D_GARE)], [{ id: 'plume', modele: 'plume', en: [0, 0], lacet: 0 }, { id: 'hector', modele: 'hector', en: [table.en[0] - 0.68 * Math.sin(table.lacet!), table.en[1] - 0.68 * Math.cos(table.lacet!)], lacet: table.lacet }] as unknown as DefTableau['personnages'])
const plume = dehors.T.persos.get('plume')!, hector = dehors.T.persos.get('hector')!
const village = new Group()
for (const o of dehors.T.meubles.values()) if (o.racine.parent === R.monde) village.add(o.racine)
village.add(hector.racine)
const sol = detailsDuSol('rue')
if (sol) village.add(sol)
separerArbres(village)
R.monde.add(village)
ecrire(R.renderer, (id) => dehors.T.meubles.get(id))
const gare = monterGare(R, dehors.M)
const DECOR_TOUR = lire(D_TOUR), dedans = await monter('tour', DECOR_TOUR), tour = monterTour(R, dedans.M, DECOR_TOUR)
R.monde.add(tour.groupe)
gare.essai.saisir(R.renderer.domElement, R.camera, R.orbit)

// La roue neuve et la manivelle (lot HD2), si elles sont dans la branche.
const deHD2 = async (objet: string) => {
  if (!GLB[`../modele/objets/${objet}.glb`]) return null
  const { M } = await monter(objet, [{ objet, en: [0, 0], id: objet }]), o = M(objet).racine
  o.removeFromParent()
  return o
}
const roue = await deHD2('horloge_roue_neuve'), manivelle = await deHD2('horloge_manivelle')
tour.manivelle(manivelle)

// ─── Les trois lieux : ce qui se touche ──────────────────────────────────────────────────────────
type Nom = 'rue' | 'gare' | 'tour'
const LIEUX: Record<Nom, DeclLieu> = { rue: lireLieu(L_RUE), gare: lireLieu(L_GARE), tour: lireLieu(L_TOUR) }
const NOM = (id: string) => (Object.keys(LIEUX) as Nom[]).find((n) => LIEUX[n].lieu === id)
const CHOSES: Record<Nom, Record<string, Chose>> = {
  rue: {},
  gare: {
    'voir:table': { objets: ['gare.table'], place: [10.0, 0.6, 1.4] },
    'voir:guichet': { objets: ['gare.guichet', 'gare.catalogue'], place: [12.1, 3.8, Math.PI / 2] },
    'voir:colis': { objets: ['gare.quai-colis'], place: [12.7, 8.1, Math.PI / 2] },
  },
  tour: {
    'voir:notice': { objets: ['notice'], place: [-0.62, -0.45, -2.6] },
    'voir:mecanisme': { objets: ['mecanisme'], place: [0.35, 0.05, Math.PI] },
  },
}
/** Un plan de près : devant la face d'un objet, à `d` mètres et `h` mètres de haut (repère de l'objet). */
function devant(o: Objet, d: number, h: number, vise: number, dx = 0): number[] {
  o.racine.updateWorldMatrix(true, false)
  const a = new Vector3(dx, h, d).applyMatrix4(o.racine.matrixWorld), b = new Vector3(dx, vise, 0).applyMatrix4(o.racine.matrixWorld)
  return [a.x, a.y, a.z, b.x, b.y, b.z]
}
const G = dehors.M, I = dedans.M
const PRES: Record<string, () => number[]> = {
  'voir:table': () => devant(G('gare.table'), 1.15, 1.35, 0.62, 0),
  'voir:colis': () => devant(G('gare.quai-colis'), 2.3, 0.95, 0.72),
  'voir:mecanisme': () => devant(I('mecanisme'), 2.0, 0.95, 0.82, 0.1),
}
const QUOI: Record<string, string> = {
  'voir:table': "La table d'Hector : deux places côte à côte pour les montres, et le cadran d'essai (tourne la grande aiguille)",
  'voir:colis': 'Le quai des colis : on lit les étiquettes',
  'voir:mecanisme': 'Le mécanisme : la roue qui manque, la porte, la manivelle à droite, les poids',
}

let ici: Nom = 'gare', etat: EtatHorloge = 'arretee', tour_ = 0
const L = new LieuPilote({
  R, cam, plume, lieu: LIEUX.gare, choses: CHOSES.gare, vues: {}, autres: { hector },
  sol: (x, z) => (ici === 'tour' ? hauteurTour(x, z) : 0),
  M: (id) => (ici === 'tour' ? dedans : dehors).T.meubles.get(id),
  image: (t, dt) => { if (ici === 'tour') tour.image(t, dt); else gare.image(t, dt) },
})
const HEURE = 16 * 60          // quatre heures de l'après-midi : la bonne heure de l'histoire (chapitre 2)
const debout = () => innerWidth < innerHeight
function plan(): number[] { const l = LIEUX[ici]; return debout() && l.vueEtroite ? l.vueEtroite : l.vue }
function cadrer(): void { cam.ouvrir(LIEUX[ici].fov ?? 50); cam.poser(plan()) }
const fondu = async (noir: boolean) => { $('#fondu').classList.toggle('noir', noir); await new Promise((r) => setTimeout(r, 260)) }

function monterLieu(n: Nom): void {
  ici = n
  L.cesser()
  village.visible = n !== 'tour'
  tour.entrer(n === 'tour')
  Object.assign(L.o, { lieu: LIEUX[n], choses: CHOSES[n] })
  const c = n === 'rue' ? new Vector3(0, 0, -1.5) : n === 'gare' ? new Vector3(11, 0, 4) : new Vector3()
  soleil.target.position.copy(c)
  soleil.position.copy(c).add(new Vector3(-6, 9, 5))
  gare.porte(0, true)
  tous('[data-lieu]', (b) => { b.classList.toggle('actif', b.dataset.lieu === n) })
  $('#gestes').innerHTML = n === 'tour' ? `${roue ? '<button data-geste="roue">La roue</button>' : ''}<button data-geste="porte">La porte</button><button data-geste="vieille">La vieille roue droite</button><button data-geste="poids">Les poids</button>` : '<button data-geste="colis">Les colis</button>'
  tous('[data-geste]', (b) => { b.onclick = () => geste(b.dataset.geste!); b.classList.toggle('actif', mis[b.dataset.geste!]) })
  $('#quoi').textContent = LIEUX[n].titre
  cadrer()
}
const mis: Record<string, boolean> = { roue: false, porte: true, poids: false, colis: true, vieille: false }
function geste(g: string, oui = !mis[g]): void {
  mis[g] = oui
  if (g === 'roue') tour.roue(oui ? roue : null)
  if (g === 'porte') tour.porte(oui ? 1 : 0)
  if (g === 'poids') tour.remonter(oui ? 1 : 0)
  if (g === 'vieille') tour.vieilleRoue(oui ? 'redressee' : 'tordue')
  if (g === 'colis') gare.colis(oui)
  document.querySelector(`[data-geste="${g}"]`)?.classList.toggle('actif', oui)
}
function regler(e: EtatHorloge, duree = 1.6): void {
  etat = e
  if (e !== 'arretee' && !mis.roue && roue) geste('roue', true)
  gare.horloge.regler(e, HEURE, duree)
  tour.regler(e, HEURE, duree)
  tous('[data-etat]', (b) => { b.classList.toggle('actif', b.dataset.etat === e) })
}

/** De lieu en lieu, tant que la page vit : Plume arrive, l'enfant touche, elle y va. */
async function vivreIci(n: Nom, depuis: string | null): Promise<void> {
  const moi = ++tour_, encore = () => moi === tour_
  monterLieu(n)
  void fondu(false)
  await L.arriver(depuis)
  while (encore()) {
    const sorties = LIEUX[n].touchables.map((t) => t.vers).filter(NOM)
    const id = await L.toucher([...sorties, ...Object.keys(CHOSES[n])], (x) => { if (x === 'village.tour-de-l-horloge') gare.porte(1); return true })
    if (!encore()) return
    const vers = NOM(id)
    if (vers) { await fondu(true); if (encore()) void vivreIci(vers, LIEUX[n].lieu); return }
    if (id === 'voir:guichet') await L.lire(G('gare.catalogue'), 'page', CATALOGUE, { matiere: 'papier', ecriture: 'imprimerie' })
    else if (id === 'voir:notice') await L.lire(I('notice'), 'notice', NOTICE, { matiere: 'papier', ecriture: 'imprimerie' })
    else {
      $('#quoi').textContent = QUOI[id]
      plume.racine.visible = false          // de près, elle est derrière la caméra
      cam.ouvrir(46)
      await L.voir(PRES[id](), 1.1)
      const b = $<HTMLButtonElement>('#retour-vue')
      b.hidden = false
      await new Promise<void>((ok) => { b.onclick = () => ok() })
      b.hidden = true
      if (!encore()) return
      plume.racine.visible = true
      $('#quoi').textContent = LIEUX[n].titre
      cam.ouvrir(LIEUX[n].fov ?? 50)
      await L.voir(plan(), 0.9)
    }
  }
}
function aller(n: Nom): void { plume.racine.visible = true; $('#retour-vue').hidden = true; void vivreIci(n, null) }

tous('[data-lieu]', (b) => { b.onclick = () => aller(b.dataset.lieu as Nom) })
tous('[data-etat]', (b) => { b.onclick = () => regler(b.dataset.etat as EtatHorloge) })
addEventListener('resize', () => { if ($('#retour-vue').hidden) cadrer() })
regler('arretee', 0)
gare.essai.regler(12 * 60)
const params = new URLSearchParams(location.hash.slice(1))
aller((params.get('lieu') as Nom | null) ?? 'gare')

declare global { interface Window { essai: unknown } }
window.essai = {
  aller, regler, geste,
  etat: () => ({ ici, etat, pret: L.pret, ouverts: L.ouverts, lit: L.enTrainDeLire, plume: plume.racine.position.toArray(), essai: gare.essai.minutes }),
  ou: (id: string) => L.ou(id),
  /** Le robot mène l'horloge de la page (`#pause`) ; `image` : dessiner aussi. */
  avancer(dt: number, image = false) { L.image(dt); if (image) R.renderer.render(R.monde, R.camera) },
  /** Le cadran d'essai à l'écran : son milieu, son rayon (pixels). */
  cadran() {
    const e = G('gare.table').fiche.etiquettes!.find((x) => x.nom === 'cadran')!, m = G('gare.table').racine.matrixWorld
    const [a, b] = [0, e.largeur / 2].map((dx) => new Vector3(...e.centre).add(new Vector3(dx, 0, 0)).applyMatrix4(m).project(R.camera))
    return [((a.x + 1) / 2) * innerWidth, ((1 - a.y) / 2) * innerHeight, ((b.x - a.x) / 2) * innerWidth]
  },
  voir(t: number, vue: string) { R.renderer.setAnimationLoop(null); const [n, p] = vue.split('/'); if (n) aller(n as Nom); for (let i = 0; i < 30; i++) L.image(t / 30); if (p) { plume.racine.visible = false; cam.ouvrir(46); cam.poser(PRES['voir:' + p]()) } R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  compter: () => ({ ...R.renderer.info.render }),
}
if (!location.hash.includes('pause')) L.demarrer()
