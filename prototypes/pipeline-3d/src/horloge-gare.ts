// La rue de Mirabou, la place de la gare et l'intérieur de la tour, PILOTÉS par la page du chapitre (horloge.html, socle du lot
// JH1). Le décor : gare-monde.ts (lot HD1), monté comme dans gare.ts. Les tableaux : horloge-heure.ts (JH1), horloge-roue.ts
// (JH2) ; ici, seulement le monde, les trois lieux, et de quoi trouver qui joue quoi.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Color, Fog, Group, Vector3, type DirectionalLight, type Object3D } from 'three'
import { separerArbres } from './arbres'
import { Brandir } from './brandir'
import { Camera } from './camera'
import { ajouter, lire, placer, type Decor } from './decor'
import { ecrire } from './ecriteaux'
import { hauteurTour, monterGare, monterTour, type EtatHorloge } from './gare-monde'
import { tableauxDeLHeure } from './horloge-heure'
import { Habitant, type Dire, type EtatDuMoteur, type MondeHorloge, type Tableaux } from './horloge-monde'
import { OBJETS_DE_LA_ROUE, tableauxDeLaRoue } from './horloge-roue'
import { LieuPilote, VITE, type Chose } from './lieu-pilote'
import { Montre, pieces } from './montres'
import { lireLieu, type DeclLieu } from './navigation'
import { octets, rendu } from './rendu'
import { detailsDuSol } from './sol-village'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import D_GARE from '../scene/gare.decor.json'
import L_GARE from '../scene/gare.lieu.json'
import HECTOR from '../scene/hector-montre.json'
import D_HEURE from '../scene/horloge-heure.decor.json'
import D_RUE from '../scene/rue.decor.json'
import L_RUE from '../scene/rue.lieu.json'
import D_TOUR from '../scene/tour.decor.json'
import L_TOUR from '../scene/tour.lieu.json'
import './page.css'
import './halte.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{plume,hector,rosalie}/{plume,hector,rosalie}.glb', '../modele/objets/{rue,village,gare,horloge}_*.glb', '../modele/objets/{place_maison,ile_reliefs,place_papillon,place_banc,place_moineau,place_moineau_aile,quai_reverbere,quai_pot_fleurs,lettre,train_gare,train_quai,petit_train,voie_ferree,ponton_aiguille_heures,ponton_aiguille_minutes}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,hector,rosalie}/{plume,hector,rosalie}.png', '../modele/objets/{rue,village,gare,horloge}_*.png', '../modele/objets/{place_maison,ile_reliefs,place_papillon,place_banc,place_moineau,place_moineau_aile,quai_reverbere,quai_pot_fleurs,lettre,train_gare,train_quai,petit_train,voie_ferree,ponton_aiguille_heures,ponton_aiguille_minutes}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,hector,rosalie}/{plume,hector,rosalie}.json', '../modele/objets/{rue,village,gare,horloge}_*.json', '../modele/objets/{place_maison,ile_reliefs,place_papillon,place_banc,place_moineau,place_moineau_aile,quai_reverbere,quai_pot_fleurs,lettre,train_gare,train_quai,petit_train,voie_ferree,ponton_aiguille_heures,ponton_aiguille_minutes}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
for (const [nom, url] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const f = new FontFace(nom, octets(url))
  await f.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(f)
}

const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 32, 75)
R.camera.far = 110
R.orbit.minDistance = 0.1                      // de près : une montre fait 9 cm
R.orbit.maxDistance = 22
let soleil!: DirectionalLight
R.monde.traverse((o) => { const l = o as DirectionalLight; if (l.isDirectionalLight && l.castShadow) soleil = l })
Object.assign(soleil.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 34 })
soleil.shadow.camera.updateProjectionMatrix()
R.monde.add(soleil.target)
const cam = new Camera(R)

// ─── Le monde : dehors (la rue et la place, un seul décor), la tour, Hector et sa montre ───
async function monter(nom: string, decor: Decor[], def: Partial<DefTableau> = {}) {
  const T = await Tableau.monter(ajouter({ nom, meubles: [], objets: [], personnages: [], jeu: 0.002, ...def } as unknown as DefTableau, decor), res)
  await R.habiller(T, png)
  placer(T, decor)
  const M = (id: string): Objet => { const o = T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
  return { T, M }
}
const dehors = await monter('gare', [...lire(D_RUE), ...lire(D_GARE), ...lire(D_HEURE)], { personnages: ['plume', 'rosalie'].map((id) => ({ id, modele: id, en: [0, 0], lacet: 0 })) } as unknown as DefTableau)
const agite = await monter('hector', pieces('montre', false), HECTOR as unknown as DefTableau)
new Montre(agite.T, 'montre', 600)
const plume = dehors.T.persos.get('plume')!, village = new Group()
for (const o of dehors.T.meubles.values()) if (o.racine.parent === R.monde) village.add(o.racine)
village.add(dehors.T.persos.get('rosalie')!.racine, agite.T.persos.get('hector')!.racine, agite.T.objets.get('montre')!.racine)
const details = detailsDuSol('rue')
if (details) village.add(details)
separerArbres(village)
R.monde.add(village)
ecrire(R.renderer, (id) => dehors.T.meubles.get(id))
const gare = monterGare(R, dehors.M)
const DECOR_TOUR = lire(D_TOUR), dedans = await monter('tour', DECOR_TOUR), tour = monterTour(R, dedans.M, DECOR_TOUR)
R.monde.add(tour.groupe)
const seule = async (objet: string) => { const r = (await monter(objet, [{ objet, en: [0, 0], id: objet }])).M(objet).racine; r.removeFromParent(); return r }
tour.manivelle(await seule('horloge_manivelle'))

// ─── Les trois lieux ───
const LIEUX: Record<string, DeclLieu> = Object.fromEntries([L_RUE, L_GARE, L_TOUR].map((l) => [l.lieu, lireLieu(l)]))
const TOUR = L_TOUR.lieu
let ici = L_GARE.lieu, etat: EtatDuMoteur | null = null, voix: Dire = () => Promise.resolve()
const L: LieuPilote = new LieuPilote({
  R, cam, plume, lieu: LIEUX[ici], choses: {}, vues: {},
  autres: { hector: agite.T.persos.get('hector')!, rosalie: dehors.T.persos.get('rosalie')! },
  sol: (x, z) => (ici === TOUR ? hauteurTour(x, z) : 0),
  M: (id) => (ici === TOUR ? dedans : dehors).T.meubles.get(id),
  image(t, dt) {
    if (ici === TOUR) tour.image(t, dt)
    else { gare.image(t, dt); hector.image(dt); rosalie.image(dt) }
    for (const x of TABLEAUX) x.image?.(t, dt)
  },
  apres(t, dt) { for (const x of TABLEAUX) x.apres?.(t, dt) },
})
const habitant = (id: string) => { const b = L.o.autres![id]; return new Habitant(b, () => L.vies.get(b)!) }
const hector = habitant('hector'), rosalie = habitant('rosalie')
const vueLarge = () => { const l = LIEUX[ici]; return innerWidth < innerHeight && l.vueEtroite ? l.vueEtroite : l.vue }
const seuls = new Map<string, Object3D>()
for (const nom of OBJETS_DE_LA_ROUE) seuls.set(nom, await seule(nom))
const monde: MondeHorloge = {
  R, cam, L, dehors: dehors.M, dedans: dedans.M, T: dehors.T, gare, tour, hector, rosalie, brandir: new Brandir(agite.T),
  objet: (nom) => { const o = seuls.get(nom); if (!o) throw new Error(`« ${nom} » manque à OBJETS_DE_LA_ROUE`); return o },
  dire: (...a) => voix(...a),
  pres(oui) { plume.racine.visible = !oui },
  async large(duree = 1.2) { cam.ouvrir(LIEUX[ici].fov ?? 50); await L.voir(vueLarge(), duree) },
  etat: () => etat,
}
const TABLEAUX: Tableaux[] = [tableauxDeLHeure(monde), tableauxDeLaRoue(monde)]
const CHOSES = (lieu: string): Record<string, Chose> => Object.assign({}, ...TABLEAUX.map((t) => t.choses?.[lieu]))

function monterLieu(lieu: string): void {
  ici = lieu
  L.cesser()
  village.visible = lieu !== TOUR
  tour.entrer(lieu === TOUR)
  Object.assign(L.o, { lieu: LIEUX[lieu], choses: CHOSES(lieu) })
  const c = lieu === L_RUE.lieu ? new Vector3(0, 0, -1.5) : lieu === L_GARE.lieu ? new Vector3(11, 0, 4) : new Vector3()
  soleil.target.position.copy(c)
  soleil.position.copy(c).add(new Vector3(-6, 9, 5))
  gare.porte(0, true)
  plume.racine.visible = true
  cam.ouvrir(LIEUX[lieu].fov ?? 50)
  cam.poser(vueLarge(), true)
}
/** Il est à peu près cette heure-là, pour la grande horloge (minutes). */
const heure = (moment: string) => (moment === 'matin' ? 9 : moment === 'soir' ? 19 : 16) * 60
let horloge = ''
function regler(e: EtatDuMoteur): void {
  const net = !etat || etat.lieu !== e.lieu
  if (net) monterLieu(e.lieu)
  etat = e
  const marche = String(e.faits['horloge.etat'] ?? 'arretee') as EtatHorloge
  if (horloge !== marche + e.moment) { gare.horloge.regler(marche, heure(e.moment)); tour.regler(marche, heure(e.moment)); horloge = marche + e.moment }
  for (const x of TABLEAUX) x.regler?.(e, net)
}
/** Le tableau qui sait faire. */
const trouver = <T>(f: (t: Tableaux) => T | undefined): T | undefined => { for (const t of TABLEAUX) { const x = f(t); if (x) return x } }

addEventListener('resize', () => { if (plume.racine.visible && !cam.figee) cam.poser(vueLarge(), true) })
monterLieu(ici)
L.poser(LIEUX[ici].plume)
L.demarrer()
L.piloter({
  regler: (e) => regler(e as unknown as EtatDuMoteur),
  preterVoix(d) { voix = d },
  async arriver(depuis) { await L.arriver(depuis) },
  async temps(montre) {
    const f = trouver((t) => Object.entries(t.temps ?? {}).find(([debut]) => montre.startsWith(debut))?.[1])
    await (f ? f() : L.attendre(1.2))
  },
  async lire(defi, texte) {
    const f = trouver((t) => t.lire?.[defi])
    await (f ? f(texte) : L.lire(null, '', texte, { matiere: 'papier', ecriture: 'imprimerie' }))
  },
  geste(sur, texte = '', essai = 1) {
    const f = trouver((t) => t.gestes?.[sur])
    if (!f) throw new Error(`Aucun geste pour « ${sur} » dans la page de la gare`)
    return f(texte, essai)
  },
  async toucher(ids) {
    plume.racine.visible = true              // (de près, elle était derrière la caméra)
    void monde.large()
    const id = await L.toucher(ids, (x) => { if (x === TOUR) gare.porte(1); return true })
    await trouver((t) => t.touche?.[id])?.()
    return id
  },
  etat: () => ({ ici, pret: L.pret, ouverts: L.ouverts, lecture: L.enTrainDeLire, vite: VITE, ...Object.assign({}, ...TABLEAUX.map((t) => (t.robot?.etat as (() => object) | undefined)?.())) }),
  robot: Object.assign({}, ...TABLEAUX.map((t) => t.robot)),
  camera(...v: number[]) { cam.poser(v, true) },
})
