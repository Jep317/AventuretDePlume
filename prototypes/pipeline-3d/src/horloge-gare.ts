// La rue de Mirabou, la place de la gare et l'intérieur de la tour, PILOTÉS par la page du chapitre (horloge.html, socle du lot
// JH1). Le décor : gare-monde.ts (lot HD1), monté comme dans gare.ts. Les tableaux : horloge-heure.ts (JH1), horloge-roue.ts
// (JH2), horloge-sonne.ts (JH3) ; ici, seulement le monde, les trois lieux, et de quoi trouver qui joue quoi.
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
import { heureDuMoment } from './horloge-partout'
import { OBJETS_DE_LA_ROUE, tableauxDeLaRoue } from './horloge-roue'
import { DECOR_DU_REMONTAGE, OBJETS_DU_REMONTAGE, tableauxDuRemontage } from './horloge-sonne'
import { LieuPilote, VITE, type Chose } from './lieu-pilote'
import { Montre, pieces } from './montres'
import { lireLieu, type DeclLieu } from './navigation'
import { chargerPolices } from './polices'
import { octets, rendu } from './rendu'
import { detailsDuSol } from './sol-village'
import { lointainDuVillage, PORTEE } from './village-lointain'
import { obstaclesDes, Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import D_GARE from '../scene/gare.decor.json'
import L_GARE from '../scene/gare.lieu.json'
import HECTOR from '../scene/hector-montre.json'
import D_HEURE from '../scene/horloge-heure.decor.json'
import D_SONNE from '../scene/horloge-sonne.decor.json'
import D_RUE from '../scene/rue.decor.json'
import L_RUE from '../scene/rue.lieu.json'
import D_TOUR from '../scene/tour.decor.json'
import L_TOUR from '../scene/tour.lieu.json'
import './page.css'
import './halte.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{plume,hector,rosalie,margot}/{plume,hector,rosalie,margot}.glb', '../modele/objets/{rue,village,gare,horloge}_*.glb', '../modele/objets/{place_maison,place_papillon,place_banc,place_moineau,place_moineau_aile,quai_reverbere,quai_pot_fleurs,lettre,train_gare,train_quai,petit_train,voie_ferree,ponton_aiguille_heures,ponton_aiguille_minutes}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,hector,rosalie,margot}/{plume,hector,rosalie,margot}.png', '../modele/objets/{rue,village,gare,horloge}_*.png', '../modele/objets/{place_maison,place_papillon,place_banc,place_moineau,place_moineau_aile,quai_reverbere,quai_pot_fleurs,lettre,train_gare,train_quai,petit_train,voie_ferree,ponton_aiguille_heures,ponton_aiguille_minutes}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,hector,rosalie,margot}/{plume,hector,rosalie,margot}.json', '../modele/objets/{rue,village,gare,horloge}_*.json', '../modele/objets/{place_maison,place_papillon,place_banc,place_moineau,place_moineau_aile,quai_reverbere,quai_pot_fleurs,lettre,train_gare,train_quai,petit_train,voie_ferree,ponton_aiguille_heures,ponton_aiguille_minutes}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
await chargerPolices({ Andika: andika, 'Playwrite FR Trad': attachee })

const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 32, 75)
R.camera.far = PORTEE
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
const dehors = await monter('gare', [...lire(D_RUE), ...lire(D_GARE), ...lire(D_HEURE), ...lire(D_SONNE)], { personnages: ['plume', 'rosalie', 'margot'].map((id) => ({ id, modele: id, en: [0, 0], lacet: 0 })) } as unknown as DefTableau)
const agite = await monter('hector', pieces('montre', false), HECTOR as unknown as DefTableau)
new Montre(agite.T, 'montre', 600)
const plume = dehors.T.persos.get('plume')!, village = new Group()
for (const o of dehors.T.meubles.values()) if (o.racine.parent === R.monde) village.add(o.racine)
village.add(dehors.T.persos.get('rosalie')!.racine, dehors.T.persos.get('margot')!.racine, agite.T.persos.get('hector')!.racine, agite.T.objets.get('montre')!.racine)
const details = detailsDuSol('rue')
if (details) village.add(details)
village.add(lointainDuVillage('rue'))
separerArbres(village)
R.monde.add(village)
ecrire(R.renderer, (id) => dehors.T.meubles.get(id))
const gare = monterGare(R, dehors.M)
const DECOR_TOUR = lire(D_TOUR), dedans = await monter('tour', [...DECOR_TOUR, ...DECOR_DU_REMONTAGE]), tour = monterTour(R, dedans.M, DECOR_TOUR)
R.monde.add(tour.groupe)
const seule = async (objet: string) => { const o = (await monter(objet, [{ objet, en: [0, 0], id: objet }])).M(objet); o.racine.removeFromParent(); return o }
const manivelle = await seule('horloge_manivelle')
tour.manivelle(manivelle.racine)

// ─── Les trois lieux ───
const LIEUX: Record<string, DeclLieu> = Object.fromEntries([L_RUE, L_GARE, L_TOUR].map((l) => [l.lieu, lireLieu(l)]))
const TOUR = L_TOUR.lieu
let ici = L_GARE.lieu, etat: EtatDuMoteur | null = null, voix: Dire = () => Promise.resolve()
// Dans la tour, ses ailes et sa queue évitent la tour (la trappe de l'escalier est juste à sa taille), pas la rue.
const dansLaRue = plume.obstacles!, dansLaTour = obstaclesDes(() => [...dedans.T.meubles.values()].map((o) => o.racine))
plume.obstacles = () => (ici === TOUR ? dansLaTour(plume) : dansLaRue())
const L: LieuPilote = new LieuPilote({
  R, cam, plume, lieu: LIEUX[ici], choses: {}, vues: {},
  autres: { hector: agite.T.persos.get('hector')!, rosalie: dehors.T.persos.get('rosalie')!, margot: dehors.T.persos.get('margot')! },
  sol: (x, z) => (ici === TOUR ? hauteurTour(x, z) : 0),
  M: (id) => (ici === TOUR ? dedans : dehors).T.meubles.get(id),
  image(t, dt) {
    tour.image(t, dt)
    gare.image(t, dt)
    hector.image(dt)
    rosalie.image(dt)
    for (const x of TABLEAUX) x.image?.(t, dt)
  },
  apres(t, dt) { for (const x of TABLEAUX) x.apres?.(t, dt) },
})
const habitant = (id: string) => { const b = L.o.autres![id]; return new Habitant(b, () => L.vies.get(b)!, (x, z) => (ici === TOUR ? hauteurTour(x, z) : 0)) }
const hector = habitant('hector'), rosalie = habitant('rosalie')
const vueLarge = () => { const l = LIEUX[ici]; return innerWidth < innerHeight && l.vueEtroite ? l.vueEtroite : l.vue }
const seuls = new Map<string, Object3D>()
for (const nom of new Set([...OBJETS_DE_LA_ROUE, ...OBJETS_DU_REMONTAGE])) seuls.set(nom, (await seule(nom)).racine)
const monde: MondeHorloge = {
  R, cam, L, dehors: dehors.M, dedans: dedans.M, T: dehors.T, T_tour: dedans.T, margot: dehors.T.persos.get('margot')!, gare, tour, hector, rosalie, brandir: new Brandir(agite.T),
  objet: (nom) => { const o = seuls.get(nom); if (!o) throw new Error(`« ${nom} » manque à OBJETS_DE_LA_ROUE`); return o },
  manivelle, montrerDecor,
  dire: (...a) => voix(...a),
  pres(oui) { plume.racine.visible = !oui },
  async large(duree = 1.2) { cam.ouvrir(LIEUX[ici].fov ?? 50); await L.voir(vueLarge(), duree) },
  etat: () => etat,
}
const TABLEAUX: Tableaux[] = [tableauxDeLHeure(monde), tableauxDeLaRoue(monde), tableauxDuRemontage(monde)]
const CHOSES = (lieu: string): Record<string, Chose> => Object.assign({}, ...TABLEAUX.map((t) => t.choses?.[lieu]))

/** Le décor d'un lieu, sans y aller : le village ou la tour, et le soleil. */
function montrerDecor(lieu: string): void {
  village.visible = lieu !== TOUR
  tour.entrer(lieu === TOUR)
  const c = lieu === L_RUE.lieu ? new Vector3(0, 0, -1.5) : lieu === L_GARE.lieu ? new Vector3(11, 0, 4) : new Vector3()
  soleil.target.position.copy(c)
  soleil.position.copy(c).add(new Vector3(-6, 9, 5))
}
function monterLieu(lieu: string): void {
  ici = lieu
  L.cesser()
  Object.assign(L.o, { lieu: LIEUX[lieu], choses: CHOSES(lieu) })
  montrerDecor(lieu)
  gare.porte(0, true)
  plume.racine.visible = true
  cam.ouvrir(LIEUX[lieu].fov ?? 50)
  cam.poser(vueLarge(), true)
}
let horloge = ''
function regler(e: EtatDuMoteur): void {
  const net = !etat || etat.lieu !== e.lieu
  if (net) monterLieu(e.lieu)
  etat = e
  const marche = String(e.faits['horloge.etat'] ?? 'arretee') as EtatHorloge
  if (horloge !== marche + e.moment) { gare.horloge.regler(marche, heureDuMoment(e.moment)); tour.regler(marche, heureDuMoment(e.moment)); horloge = marche + e.moment }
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
  async arriver(depuis) { await L.arriver(depuis); for (const x of TABLEAUX) await x.arrive?.() },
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
