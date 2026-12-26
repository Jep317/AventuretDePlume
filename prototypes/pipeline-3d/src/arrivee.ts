// Tableau jouable du prologue : l'ouverture en mer, puis l'arrivée au quai (moment « arrivee », le tout premier
// de la partie). Mis en scène « vivant » (lot C du 21/12, plan : mémoire plume-prologue-3d-vivant-plan) :
//   0. EN MER (séquence de la page, avant le moteur) : plan large ; Ondine la loutre mène le bateau, Plume est à
//      l'avant ; leur dialogue (M1 à M8) dit où l'on va et pourquoi Plume vient ; l'île grossit, fondu.
//   1. QUAI : plan large du port, Margot sur une caisse voit le bateau, Plume salue, saute, regarde autour ;
//      Margot s'approche en sautillant. Le moteur (src/adventure) dit ce qui se passe, pas à pas :
//      « temps » joué en image (jamais montré à l'enfant : il est au journal), « dit » en voix et bulle,
//      « defi » la lettre violette lue ensemble ; ce que l'enfant doit FAIRE est dit par Plume (R7), réentendu au
//      bouton haut-parleur, et le bouton vert s'anime s'il n'a rien fait.
// Les répliques M1 à M10 et R5 à R8 (validées par Jérémie le 21/12) sont dans les fiches (src/adventure, moment
// « arrivee ») : la page les prend au moteur, dans son ordre, par leur repère (`cle`) ; elle n'écrit aucun texte.
// Modules communs : src/voix.ts (file de paroles), src/camera.ts (travellings), src/vie.ts (repos vivant, sauts).
import {
  Color, Fog, Mesh, Quaternion, Raycaster, Vector2, Vector3,
  type Object3D,
} from 'three'
import { listActions, step, waiting, type Attente } from '../../../src/adventure/noyau/actions'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { HISTOIRE as H, openSession, type Seance } from '../../../src/adventure/ecran/partie'
import { PREMIERE_FLECHE } from '../../../src/adventure/histoire/prologue'
import { ECRITURE_DE_BERENICE, ENCRE_DE_BERENICE } from '../../../src/adventure/histoire/gardiens'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Camera, type Vue } from './camera'
import { depart, ENCHAINE, signalerFin } from './enchaine'
import { $, ecrireBulle, params, signaler, surErreur, VERSION, viserDuDoigt } from './page'
import { chargerPolices } from './polices'
import { souvenirs } from './souvenirs'
import { plaque, poser } from './etiquette'
import { POLICES } from './lire'
import { lisse } from './gestes'
import { depart as cheminDe, lireLieu, Navigation, type ObjetLieu, type Touchable } from './navigation'
import { Personnage, type Couche } from './personnage'
import { monterIle, refletIle } from './ile-monde'
import { monterMer, Sillage } from './mer'
import { octets, rendu } from './rendu'
import { Attentes } from './temps-page'
import { avantLaCasquette } from './vestiaire'
import { SortirMontrer, T as SORTIR } from './sortir'
import { separerArbres } from './arbres'
import { ajouter as ajouterDecor, animer as animerDecor, lire as lireDecor, placer as placerDecor } from './decor'
import { farcesOuvertes, lireFarces, monterFarces, UTILES } from './farces'
import { ANIMS_PORT } from './port-farces'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Tenir } from './tenir'
import { avance, enRoute, type Trajet } from './envolee'
import { GRAND, PETIT, Sautiller, Vivant, dureeSaut, sauter, vivre, type FormeSaut } from './vie'
import { Voix } from './voix'
import { Ambiance } from './ambiance'
import { DELAIS, relancer } from './relance'
import { Droles } from './drole'
import { EnVol, PapiersAuVent } from './voler'
import './page.css'
import './tri.css'
import './arrivee.css'

const GLB = import.meta.glob(['../modele/{plume/plume,margot/margot,ondine/ondine}.glb', '../modele/objets/{quai,caisses,bateau_loutres,lettre_violette}.glb', '../modele/objets/{quai,ile}_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume/plume,margot/margot,ondine/ondine}.png', '../modele/objets/{quai,caisses,bateau_loutres,lettre_violette}.png', '../modele/objets/{quai,ile}_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume/plume,margot/margot,ondine/ondine}.json', '../modele/objets/{quai,caisses,bateau_loutres,lettre_violette}.json', '../modele/objets/{quai,ile}_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
import MINIATURES from '../modele/ile/miniatures.glb?inline'
// Le décor du quai et de la mer (lot A) : autour de la zone de jeu, jamais jugé ; « scene: mer » pour l'ouverture.
const DECOR_JSON = (await import('../scene/quai.decor.json')).default
const DECOR = lireDecor(DECOR_JSON)
const DEF0 = (await import('../scene/arrivee.json')).default as unknown as DefTableau
// Le quai tel que la navigation commune le connaît (src/navigation.ts) : à la fin, l'enfant y touche le chemin de la poste.
const LIEU_QUAI = lireLieu((await import('../scene/quai.lieu.json')).default)
// Le tableau contrôlé (scene/arrivee.json) reste tel quel ; le décor s'ajoute à ses meubles.
const DEF = ajouterDecor(DEF0, DECOR)
// Ondine (lot E) à sa place de barreuse sur le bateau ; seulement dans cette page (arrivee.json reste tel quel).
DEF.personnages = [...DEF.personnages, { id: 'ondine', modele: 'ondine', sur: 'bateau', place: 'barreur' }]
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
// Une erreur s'écrit sur la page : sur un téléphone, on n'a pas de console pour la lire.
surErreur(signaler)
const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1
const ix = indexOf(H)
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? id.charAt(0).toUpperCase() + id.slice(1)
// Le tableau suivant (la sacoche et le tri, à la poste) : son aperçu publié.
const POSTE = params.get('poste') ?? 'https://claude.ai/artifact/Kj8NM2o32je6xMmBuTvQxq'

await chargerPolices({ [POLICES[ECRITURE_DE_BERENICE]]: andika })

// ─── Le décor, les personnages, le geste ─────────────────────────────────────
const CIEL = '#CFE7F3'
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
avantLaCasquette()                               // Plume ne la reçoit qu'au soir de la tournée
R.monde.background = new Color(CIEL)
R.monde.fog = new Fog(CIEL, 20, 70)
R.camera.far = 150
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 12
const T = await Tableau.monter(DEF, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const plume = T.persos.get('plume')!
const margot = T.persos.get('margot')!
const bateau = T.meubles.get('bateau')!
const caisses = T.meubles.get('caisses')!
const lettre = T.objets.get('lettre')!
const sortir = new SortirMontrer(T)
const cam = new Camera(R)
const EAU = -0.32

// Le décor : au quai, ou en mer (le quai disparaît, le bateau est au large, l'île au loin).
const decors = placerDecor(T, DECOR)
separerArbres(R.monde)          // aucun arbre dans un autre
const decorQuai: Object3D[] = [T.meubles.get('decor')!.racine, caisses.racine, ...decors.filter((x) => x.d.scene !== 'mer').map((x) => x.o.racine)]
const decorMer: Object3D[] = decors.filter((x) => x.d.scene === 'mer' && x.d.objet !== 'quai_mer').map((x) => x.o.racine)
for (const x of decors) if (x.d.scene === 'mer') x.o.racine.visible = false
// Les farces du quai (lot F1, src/farces.ts et port-farces.ts) : le crabe, le poisson, la canne… pour le plaisir, quand
// rien d'autre ne se passe : jamais en mer, pendant une réplique, la lecture de la lettre, un geste, ni dans le noir.
const farces = monterFarces((id) => T.meubles.get(id) ?? T.objets.get(id), R.monde, lireFarces(DECOR_JSON), { anims: ANIMS_PORT })
// L'île entière (22/12, src/ile-monde.ts, plan : src/ile-plan.ts) : les vrais lieux du jeu en petit, à leur place. Le bateau
// met le cap sur le port ; l'origine de l'île est le pont du moulin, à droite du port.
const ileMonde = await monterIle(await octets(MINIATURES))
const ILE = new Vector3(7, EAU, -54)
/** Le cap du bateau : droit vers la côte, devant le port. */
const CAP = new Vector3(0, 0, -1)
R.monde.add(ileMonde.groupe)
// La mer jusqu'à l'horizon (la mer du décor du quai s'arrête à 60 m, avec un bord qui se voyait : cachée ici).
const large = monterMer(refletIle(ileMonde.groupe))
large.groupe.position.y = EAU - 0.03
const sillage = new Sillage({ proue: 1.2, poupe: -1.2, demi: 0.45 })
sillage.groupe.position.y = EAU - 0.01
sillage.groupe.rotation.y = Math.PI / 2          // la proue vers la côte, comme le bateau
R.monde.add(large.groupe, sillage.groupe)
/** Le port, là où l'île est maintenant : ce que Plume et Ondine regardent. */
const ile = (): Vector3 => ileMonde.groupe.position.clone().add(new Vector3(-6, 0, 6))

function montrerScene(s: 'mer' | 'quai'): void {
  for (const o of decorQuai) o.visible = s === 'quai'
  for (const o of decorMer) o.visible = s === 'mer'
  ileMonde.groupe.visible = sillage.groupe.visible = s === 'mer'
  // la même mer vivante au quai, un rien au-dessus de l'eau peinte du décor (elle, immobile)
  large.groupe.position.y = s === 'mer' ? EAU - 0.03 : EAU + 0.012
  // En mer, l'air est clair : on voit jusqu'à la montagne ; au quai, la brume ferme le fond comme avant.
  Object.assign(R.monde.fog as Fog, s === 'mer' ? { near: 45, far: 190 } : { near: 20, far: 70 })
  R.camera.far = s === 'mer' ? 400 : 150
  R.camera.updateProjectionMatrix()
  margot.racine.visible = s === 'quai'
}

// Où est Plume sur le quai (le tableau la place, contrôlé), où est le pont du bateau amarré.
const quai = plume.racine.position.clone()
const lacetQuai = plume.racine.rotation.y
const placeMargot = margot.racine.position.clone()
const lacetMargot = margot.racine.rotation.y
const amarre = bateau.position.clone()
const surCaisse = (() => {
  const a = caisses.appui('dessus')
  // 11 cm vers le bord libre : au milieu, l'aile de Margot qui gesticule entrait de 5 cm dans la haute caisse voisine
  // (sonde des traversées, 22/12). Ses pattes restent sur la caisse (17 cm de dessus de chaque côté du milieu).
  return new Vector3(a.centre[0] + 0.11, a.hauteur, a.centre[1]).applyQuaternion(caisses.tour).add(caisses.position)
})()
// Sur le pont (repère du bateau, x vers la proue) : Plume à l'avant ; Ondine à sa place de barreuse (fiche du bateau).
const A_L_AVANT = new Vector3(0.62, -0.1, 0.02)      // la place de Plume du tableau contrôlé d'Ondine (ondine-barre.json)

// ─── Ondine à la barre (lot E) ───────────────────────────────────────────────
// Le personnage de l'atelier (modele/ondine), à sa place de barreuse déclarée par le bateau. Sa main gauche reste
// sur la barre (le geste commun `tenir`, src/tenir.ts, réglé une fois : la barre ne bouge pas par rapport à elle) ;
// le reste est son repos vivant (src/vie.ts) : elle respire, regarde qui parle, montre l'île, salue.
class OndineALaBarre {
  readonly b = T.persos.get('ondine')!
  readonly racine = this.b.racine
  private readonly vie = new Vivant(this.b, { graine: 23, repertoire: [{ nom: 'oui', poids: 0.4 }], calme: 8 })
  private readonly tenir = new Tenir({ ...T, def: { ...T.def, geste: { qui: 'ondine', fait: 'tenir', objet: 'bateau', main: 'L' } }, persos: T.persos, meubles: T.meubles } as unknown as Tableau)
  /** Où elle se tient, dans le repère du bateau, et son lacet par rapport à lui (lus une fois, au montage). */
  private readonly place: Vector3
  private readonly lacet: number
  regard: () => Vector3 = () => tete(plume)
  constructor() {
    bateau.racine.updateMatrixWorld(true)
    this.place = bateau.racine.worldToLocal(this.racine.position.clone())
    this.lacet = this.racine.rotation.y - bateau.racine.rotation.y
  }
  tete(): Vector3 { return tete(this.b) }
  montrer(k: number): void { this.vie.tenir('montrerR', k) }
  saluer(): void { void this.vie.jouer('saluer') }
  /** Suit le bateau (appelé par placerBateau). */
  suivre(): void {
    this.racine.position.copy(this.place).applyMatrix4(bateau.racine.matrixWorld)
    this.racine.rotation.set(0, bateau.racine.rotation.y + this.lacet, 0)
    this.racine.updateMatrixWorld(true)
  }
  image(dt: number): void {
    this.vie.image(dt)
    this.vie.libre = !voix.parle
    vivre(this.b, this.vie, { t: horloge, regard: this.regard(), ecoute: !!voix.parle && voix.parle.qui !== 'ondine', humeur: { content: 0.6 }, bouche: voix.bouche('ondine') })
    this.tenir.poserMain()
  }
}
const ondine = new OndineALaBarre()

// ─── Les caméras ─────────────────────────────────────────────────────────────
const VUES: Record<string, Vue> = {
  quai: [0.45, 1.35, 3.1, 0.25, 0.35, -0.45],
  ouvre: [0.2, 2.9, 6.2, 0.0, 0.0, -1.2],             // le port en entier : le décor, la mer, le lointain
  bateau: [-0.25, 1.05, 0.9, -0.2, 0.35, -1.55],       // le bateau accosté : Ondine et Plume se disent au revoir
  large: [0.6, 2.4, 5.4, -0.1, 0.1, -1.0],
  // Le bateau qui accoste, vu de la droite par-dessus l'épaule de Margot : il sort de derrière la cabane (de face,
  // vue « large », la cabane cachait Plume tout le temps de l'approche ; contrôle des cadrages, 22/12).
  accoste: [3.6, 2.4, 0.4, -1.4, 0.4, -1.5],
  port: [-1.2, 2.0, 4.6, 0.2, 0.2, -1.2],
  details: [-0.5, 1.3, 3.0, -2.0, 0.35, 0.4],          // le coin du pêcheur, à gauche
  details2: [1.0, 1.3, 3.0, 2.3, 0.45, -0.2],          // le côté de la poste, à droite
  depart: [0.2, 1.4, 3.6, 0.9, 0.3, 0.0],
  chemin: [-0.3, 1.9, 4.4, 1.9, 0.35, -0.1],           // Plume, le poteau indicateur et la route qui tourne et monte au village
  vent: [0.4, 1.7, 5.4, 0.6, 1.0, -1.0],               // le coup de vent : le quai et le ciel au-dessus
}
/** Une vue donnée dans le repère du bateau (x vers la proue), là où il est maintenant. */
function vueBateau(v: number[]): Vue {
  bateau.racine.updateMatrixWorld(true)
  const p = new Vector3(v[0], v[1], v[2]).applyMatrix4(bateau.racine.matrixWorld)
  const c = new Vector3(v[3], v[4], v[5]).applyMatrix4(bateau.racine.matrixWorld)
  return [p.x, p.y, p.z, c.x, c.y, c.z]
}
const MER: Record<string, number[]> = {
  // Réglées pour le bateau agrandi du lot E (2,4 m) : Ondine à la barre en x -0,82, Plume à l'avant en x 0,62.
  large: [-5.2, 2.6, 4.6, 3, 0.2, -0.6],
  ile: [-7.2, 1.4, 2.0, 0, 1.87, 1.75],                 // l'île en entier, derrière les deux de dos : le phare, le port, le village, la rivière, la montagne
  ondine: [-1.05, 0.95, 2.15, -0.35, 0.5, 0.1],       // Ondine à la barre, Plume à droite
  epaule: [-1.0, 0.42, 0.6, 4, 0.78, 0.85],             // par-dessus l'épaule de Plume : l'île
  deux: [-0.1, 1.05, 3.0, -0.1, 0.5, 0.1],            // les deux, de côté
  enfant: [1.75, 0.95, 1.6, 0.62, 0.6, 0],            // Plume tournée vers l'enfant
}
// La lettre de face, là où Plume la montre (sa face +y, vers le spectateur), un peu de haut.
function vueLettre(): Vue {
  const vue = lettre.racine.visible
  sortir.jouer(SORTIR.montre)
  lettre.racine.visible = vue
  const c = lettre.racine.getWorldPosition(new Vector3())
  const face = new Vector3(0, 1, 0).applyQuaternion(lettre.racine.getWorldQuaternion(new Quaternion()))
  const loin = 0.5 * Math.max(1, 0.9 / (innerWidth / innerHeight))
  const oeil = c.clone().addScaledVector(face, loin).add(new Vector3(0, 0.06, 0))
  return [oeil.x, oeil.y, oeil.z, c.x, c.y, c.z]
}
function boutonsVue(nom: string): void {
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => {
  cam.libre = false
  cam.poser(b.dataset.vue === 'lettre' ? vueLettre() : VUES[b.dataset.vue!] ?? VUES.quai, b.dataset.vue === 'lettre')
  cam.libre = true                 // l'adulte a choisi : la caméra ne bouge plus d'elle-même (jusqu'à Recommencer)
  boutonsVue(b.dataset.vue!)
}))

// ─── Le temps de la page ─────────────────────────────────────────────────────
let horloge = 0
const attentes = new Attentes(() => horloge)
/** Attend `s` secondes de l'horloge de la page (accélérée par #vite). */
const { attendre } = attentes
let partie = 0                      // une partie neuve oublie tout ce que la précédente attendait
class Abandon extends Error {}
const encore = (n: number) => { if (n !== partie) throw new Abandon() }

// ─── La voix ─────────────────────────────────────────────────────────────────
const voix = new Voix({
  reglages: { plume: { pitch: 1.1, rate: 1 }, margot: { pitch: 1.5, rate: 1.15 }, ondine: { pitch: 0.85, rate: 0.95 } },
  muet: params.has('muet'),
  permis: (texte, ensemble) => mayBeSpoken(H, texte, ensemble),
  rythme: (qui) => T.persos.get(qui)?.fiche.parole?.rythme ?? 1,
})
// ─── L'ambiance et la musique (src/ambiance.ts) : la mer, le port, les bruits de ce que l'on voit ─────────────
const son = new Ambiance({ muet: params.has('muet'), parle: () => !!voix.parle })
son.charger(['mer', 'port', 'musique-traversee', 'musique-arrivee', 'mouette-1', 'mouette-2', 'mouette-3', 'accoste', 'saut', 'ailes', 'rafale'])
const MOUETTES = ['mouette-1', 'mouette-2', 'mouette-3']
/** Une réplique : la bulle, la voix, et la bouche de celui qui parle ; tenue quand elle est dite. */
async function dire(qui: string, texte: string, o: { consigne?: boolean } = {}): Promise<void> {
  const n = partie
  bulle(qui, texte)
  noter(`${nomDe(qui)} : ${texte}`)
  if (o.consigne) $('#reentendre').hidden = false      // même coupée, elle se réentend
  if (voix.saute(qui, texte, o.consigne)) return bulle(null)          // l'enfant est passé à la suite
  await voix.dire(qui, texte, o)
  encore(n)
  bulle(null)
}
/**
 * La réplique `cle` des fiches : le moteur avance jusqu'à elle (les « temps » passés vont au journal : ils sont
 * joués en image), la dit, et passe au pas suivant. La page ne connaît que le repère, jamais le texte.
 */
function replique(cle: string): Promise<void> {
  for (;;) {
    const a = waiting(H, etat, seance.ctx)
    const p = a?.pas
    if (p?.t === 'dit' && p.cle === cle) {
      etat = step(H, etat, seance.ctx)
      return dire(p.qui, p.texte, { consigne: p.consigne })
    }
    if (p?.t !== 'temps') throw new Error(`réplique ${cle} : le moteur attend ${p ? (p.t === 'dit' ? `la réplique ${p.cle ?? p.qui}` : `un pas ${p.t}`) : 'rien'}`)
    noter(`${a!.moment.id}, pas ${a!.rang + 1} : temps (${p.montre})`)
    etat = step(H, etat, seance.ctx)
  }
}
$('#reentendre').onclick = () => { const c = voix.consigne; if (c) { bulle(c.qui, c.texte); void voix.reentendre() } }

// ─── Ce que l'on voit bouger ─────────────────────────────────────────────────
const viePlume = new Vivant(plume, { graine: 3 })
const vieMargot = new Vivant(margot, { graine: 11, repertoire: [{ nom: 'battre', poids: 0.35 }, { nom: 'oui', poids: 0.5 }], calme: 7 })
const tete = (b: Personnage) => b.versMonde(b.position('head'))
// Le coup de vent du quai : les lettres de Barnabé passent au-dessus du quai, Margot part derrière elles (src/voler.ts).
const volMargot = new EnVol(margot, vieMargot)
const papiers = new PapiersAuVent(5)
R.monde.add(papiers.groupe)

interface EtatPerso {
  /** un déplacement en cours (sauts) et son instant */
  trajet: { s: Trajet | null; saut?: { de: Vector3; a: Vector3; f: FormeSaut }; t: number; tenir?: () => void; /** jusqu'à cet instant, il ne se tourne pas vers où il va */ droit?: number } | null
  lacet: number
  lacetVise: number
  regard: () => Vector3
  humeur: Record<string, number>
}
const P: EtatPerso = { trajet: null, lacet: lacetQuai, lacetVise: lacetQuai, regard: () => tete(margot), humeur: { content: 0.5 } }
const M: EtatPerso = { trajet: null, lacet: lacetMargot, lacetVise: lacetMargot, regard: () => tete(plume), humeur: { content: 0.8 } }
let scene: 'mer' | 'quai' = 'mer'
let surBateau = true             // Plume est sur le pont (elle suit le bateau)
let sortirT = -1                 // l'instant du geste « sortir la lettre » (-1 : pas de geste) ; il peut reculer (ranger)
let sortirVers = 0
let avanceBateau = 0             // en mer : le chemin fait vers l'île (c'est l'île qui vient, le bateau reste au centre)
let accoste = 0                  // au quai : 0 au large à gauche, 1 amarré

/** Un saut, ou une suite de petits sauts ; tenu à l'arrivée. */
function deplacer(e: EtatPerso, t: EtatPerso['trajet']): Promise<void> {
  return new Promise((tenir) => { e.trajet = { ...t!, t: 0, tenir } })
}
/** Tourne doucement vers un lacet (en radians, 0 : vers le spectateur). */
const tourner = (e: EtatPerso, l: number) => { e.lacetVise = l }
const lacetVers = (de: Vector3, vers: Vector3) => Math.atan2(vers.x - de.x, vers.z - de.z)

function placerBateau(): void {
  if (scene === 'mer') {
    bateau.position.set(0, Math.sin(horloge * 1.1) * 0.02, 0)
    bateau.racine.rotation.set(Math.sin(horloge * 0.8) * 0.025, Math.PI / 2, Math.sin(horloge * 0.6) * 0.012)
    // C'est la mer qui vient : tout ce qui est en mer recule vers le bateau (l'île grossit, l'eau défile).
    animerDecor(decors, horloge, (p) => (p.d.scene === 'mer' ? [-CAP.x * avanceBateau, -CAP.z * avanceBateau] : [0, 0]))
    ileMonde.groupe.position.copy(ILE).addScaledVector(CAP, -avanceBateau)
    ileMonde.image(horloge)
    large.image(horloge, avanceBateau)
    sillage.image(horloge, Math.min(1, vite))
  } else {
    const k = lisse(accoste)
    // Il glisse en biais, un peu au large : le long du quai, les mains passaient dans les pieux (jusqu'à 6 cm).
    bateau.position.set(amarre.x - 2.6 * (1 - k), amarre.y + Math.sin(horloge * 1.3) * 0.008, amarre.z - 0.45 * (1 - k))
    bateau.racine.rotation.set(Math.sin(horloge * 0.9) * 0.012, 0, 0)
    animerDecor(decors, horloge)
    large.image(horloge)
  }
  bateau.racine.updateMatrixWorld(true)
  ondine.suivre()
}

function jouerPlume(dt: number): void {
  // Où elle est : sur le pont (elle suit le bateau), en l'air, ou sur le quai.
  let accroupi = 0
  const tr = P.trajet
  if (tr) {
    tr.t += tr.s ? avance(tr.s, dt) : dt
    if (tr.s) {
      const a = tr.s.a(tr.t)
      plume.racine.position.copy(a.pos)
      accroupi = a.accroupi
      P.lacetVise = a.lacet
      if (a.fini) { P.trajet = null; tr.tenir?.() }
    } else if (tr.saut) {
      const a = sauter(tr.t, tr.saut.de, tr.saut.a, tr.saut.f)
      plume.racine.position.copy(a.pos)
      accroupi = a.accroupi
      if (tr.t >= dureeSaut(tr.saut.f)) { P.trajet = null; tr.tenir?.() }
    }
  } else if (surBateau) {
    plume.racine.position.copy(A_L_AVANT).applyMatrix4(bateau.racine.matrixWorld)
  }
  P.lacet += (P.lacetVise - P.lacet) * Math.min(1, dt * 5)
  plume.racine.rotation.set(0, P.lacet, 0)
  plume.racine.updateMatrixWorld(true)
  // Le geste de la lettre commande tout le corps : il va vers sortirVers (et revient pour ranger la lettre).
  if (sortirT >= 0) {
    sortirT += Math.sign(sortirVers - sortirT) * Math.min(Math.abs(sortirVers - sortirT), dt)
    sortir.jouer(Math.min(sortirT, SORTIR.montre))
    if (sortirT <= 0.001 && sortirVers <= 0) { sortirT = -1; lettre.racine.visible = false }
    plume.machoire(voix.bouche('plume'))
    plume.racine.updateMatrixWorld(true)
    return
  }
  const ecoute = voix.depuis('plume') >= 0 || voix.parle !== null
  vivre(plume, viePlume, {
    t: horloge, plus: accroupi > 0.001 ? [{ nom: 'accroupir', u: accroupi }] : [], regard: P.regard(), ecoute,
    humeur: P.humeur, bouche: voix.bouche('plume'),
  })
}

function jouerMargot(dt: number): void {
  if (!margot.racine.visible) return
  if (volMargot.enLair) {
    // En vol : le chemin dans l'air la porte, les ailes battent en boucle (src/voler.ts).
    vieMargot.libre = false
    volMargot.image(dt)
    margot.racine.updateMatrixWorld(true)
    vivre(margot, vieMargot, { t: horloge, regard: M.regard(), humeur: M.humeur, bouche: voix.bouche('margot') })
    return
  }
  let accroupi = 0
  const tr = M.trajet
  if (tr?.s) {
    tr.t += dt
    const a = tr.s.a(tr.t)
    margot.racine.position.copy(a.pos)
    accroupi = a.accroupi
    if (tr.t >= (tr.droit ?? 0)) M.lacetVise = a.lacet
    if (a.fini) { M.trajet = null; tr.tenir?.() }
  }
  M.lacet += (M.lacetVise - M.lacet) * Math.min(1, dt * 5)
  margot.racine.rotation.set(0, M.lacet, 0)
  margot.racine.updateMatrixWorld(true)
  // Elle bat des ailes au début de chaque réplique (une fois, ou deux pour une longue).
  const tp = voix.depuis('margot')
  const battre = margot.duree('battre')
  const plus: Couche[] = tp >= 0 && tp % (battre + 0.6) < battre ? [{ nom: 'battre', t: tp % (battre + 0.6) }] : []
  if (accroupi > 0.001) plus.push({ nom: 'accroupir', u: accroupi })
  vieMargot.libre = tp < 0 && !tr
  vivre(margot, vieMargot, { t: horloge, plus, regard: M.regard(), ecoute: !!voix.parle, humeur: M.humeur, bouche: voix.bouche('margot') })
}

// Le texte de la lettre, écrit par le jeu sur l'étiquette « texte » de la lettre violette.
let ecrit: Mesh | null = null
function ecrireLettre(texte: string): void {
  if (ecrit) lettre.racine.remove(ecrit)
  const e = lettre.fiche.etiquettes!.find((x) => x.nom === 'texte')!
  ecrit = poser(plaque(R.renderer, texte, POLICES[ECRITURE_DE_BERENICE], e.largeur, e.hauteur, ENCRE_DE_BERENICE, null, 6), e)
  lettre.racine.add(ecrit)
}

// ─── Le fondu au noir ────────────────────────────────────────────────────────
let noir = 0, noirVise = 0, noirTenir: (() => void) | null = null
function fondu(vers: number): Promise<void> {
  noirVise = vers
  return new Promise((r) => (noirTenir = r))
}

// ─── 0. En mer ───────────────────────────────────────────────────────────────
const regardEnfant = () => R.camera.position.clone()
const versIle = () => ile().add(new Vector3(0, 1.5, 0))

async function ouverture(n: number): Promise<void> {
  scene = 'mer'
  montrerScene('mer')
  surBateau = true
  const proue = Math.PI         // le lacet « face à la proue »
  P.lacet = P.lacetVise = proue
  P.regard = versIle
  P.humeur = { content: 0.5 }
  ondine.regard = versIle
  avanceBateau = 0
  vite = 0.15
  placerBateau()
  const versOndine = () => lacetVers(plume.racine.position, ondine.racine.position)
  // Plan large : la mer, le bateau, l'île au loin ; la caméra glisse doucement le long du bateau.
  cam.poser(vueBateau(MER.large))
  noir = 1
  son.fond({ mer: 0.5 })
  void son.musique('musique-traversee', 0.5)
  await fondu(0)
  await cam.aller(vueBateau(MER.ile), 3.5)
  await attendre(1.6)                                  // le temps de regarder l'île
  encore(n)
  // Ondine, à la barre, montre l'île (M1) ; Plume se retourne vers elle.
  await cam.aller(vueBateau(MER.ondine), 1.4)
  encore(n)
  ondine.montrer(1)
  const m1 = replique('M1')
  await attendre(0.6)
  tourner(P, versOndine())
  P.regard = () => ondine.tete()
  await m1
  encore(n)
  ondine.montrer(0)
  // Plume regarde l'île, par-dessus son épaule : la joie (M2).
  tourner(P, proue)
  P.regard = versIle
  void cam.aller(vueBateau(MER.epaule), 1.4)
  P.humeur = { content: 1 }
  void viePlume.jouer('sursauter', 0.8)
  await attendre(0.5)
  await replique('M2')
  encore(n)
  void viePlume.jouer('joie')
  await attendre(0.8)
  // Champ-contrechamp : Ondine demande (M3), Plume répond en tapotant sa poche (M4).
  ondine.regard = () => tete(plume)
  await cam.aller(vueBateau(MER.deux), 1.4)
  encore(n)
  tourner(P, versOndine())
  P.regard = () => ondine.tete()
  P.humeur = { content: 0.6 }
  await replique('M3')
  encore(n)
  const m4 = replique('M4')
  sortirT = 0
  sortirVers = SORTIR.poche - 0.1                      // le début du geste de la lettre, sans la sortir
  await attendre(SORTIR.poche + 0.4)
  encore(n)
  sortirVers = 0
  await m4
  encore(n)
  // Le mystère (M5, M6), puis Plume se tourne vers l'enfant (M7).
  await cam.aller(vueBateau(MER.deux), 1.0)
  encore(n)
  await replique('M5')
  encore(n)
  P.humeur = { content: 0.3 }
  void viePlume.jouer('hausser')
  await replique('M6')
  encore(n)
  P.regard = regardEnfant
  tourner(P, proue - 0.9)
  await cam.aller(vueBateau(MER.enfant), 1.2)
  encore(n)
  P.humeur = { content: 0.9 }
  void viePlume.jouer('oui', 0.7)
  await replique('M7')
  encore(n)
  await attendre(0.6)
  // Ondine répond (M7a), puis rêve de partir loin et met le cap sur le port (M8).
  ondine.regard = versIle
  tourner(P, versOndine())
  P.regard = () => ondine.tete()
  await cam.aller(vueBateau(MER.deux), 1.0)
  encore(n)
  await replique('M7a')
  encore(n)
  await replique('M8')
  encore(n)
  // L'île grossit : le bateau file vers elle, la caméra recule et la montre, puis le noir.
  tourner(P, proue)
  P.regard = versIle
  void cam.aller(vueBateau(MER.ile), 3.5)
  vite = 4
  // Le grand moment : la musique s'ouvre avec l'île, et porte l'image jusqu'au quai ; les premières mouettes.
  son.fond({ mer: 0.7 })
  void son.musique('musique-arrivee', 0.6)
  son.semer([{ noms: MOUETTES, chaque: [5, 10], volume: 0.3, dans: 1.5 }])
  await attendre(3.6)
  encore(n)
  await fondu(1)
  encore(n)
  vite = 0.15
}
let vite = 0.15                  // la vitesse du bateau en mer (m/s) : la côte est à 42 m, on en fait une quinzaine

// ─── 1. Le quai ──────────────────────────────────────────────────────────────
async function arriveeAuPort(n: number): Promise<void> {
  scene = 'quai'
  montrerScene('quai')
  accoste = 0
  placerBateau()
  surBateau = true
  P.lacet = P.lacetVise = Math.PI / 2          // à l'avant, face à la proue (vers la droite)
  P.regard = () => tete(margot)
  ondine.regard = () => tete(margot)
  // Margot est sur la caisse, elle guette la mer.
  margot.racine.position.copy(surCaisse)
  M.lacet = M.lacetVise = -1.5
  margot.racine.rotation.y = M.lacet          // tout de suite : tournée comme au quai, sa main est dans la haute caisse voisine
  M.regard = () => tete(plume)
  M.humeur = { content: 0.6 }
  cam.poser(VUES.ouvre)
  son.fond({ port: 0.6 })
  son.semer([{ noms: MOUETTES, chaque: [9, 20], volume: 0.35, dans: 3 }])
  await fondu(0)
  await cam.aller(VUES.port, 2.5)
  encore(n)
  // Le bateau glisse vers le quai ; Margot le voit, sursaute et bat des ailes ; Plume salue.
  const glisse = (async () => { for (let t = 0; t < 2.6; t += 1 / 30) { accoste = t / 2.6; await attendre(1 / 30); encore(n) } accoste = 1; void son.bruit('accoste', { volume: 0.5, cote: -0.3 }) })()
  void cam.aller(VUES.accoste, 2)
  await attendre(0.6)
  encore(n)
  M.humeur = { content: 1 }
  await vieMargot.jouer('sursauter')
  void vieMargot.jouer('battre')
  void son.bruit('ailes', { volume: 0.35, cote: 0.2 })
  P.humeur = { content: 0.8 }
  await viePlume.jouer('saluer')
  await glisse
  encore(n)
  // Ondine dit au revoir (M9), Plume la remercie (M10) ; Ondine salue.
  await cam.aller(VUES.bateau, 1.6)
  encore(n)
  P.regard = () => ondine.tete()
  ondine.regard = () => tete(plume)
  tourner(P, lacetVers(plume.racine.position, ondine.racine.position) + 0.5)     // vers Ondine, un peu vers nous
  await replique('M9')
  encore(n)
  void viePlume.jouer('incliner', 0.8)
  await replique('M10')
  encore(n)
  ondine.saluer()
  P.regard = () => tete(margot)
  // Elle saute sur le quai (le grand saut), en se tournant vers lui ; on revoit le port.
  void cam.aller(VUES.large, 1.4)
  const de = plume.racine.position.clone()
  surBateau = false
  tourner(P, lacetQuai)
  await deplacer(P, { s: null, saut: { de, a: quai.clone(), f: GRAND }, t: 0 })
  void son.bruit('saut', { volume: 0.5 })
  encore(n)
  // Elle regarde autour d'elle : la caméra fait le tour des détails du port.
  P.regard = () => quai.clone().add(new Vector3(Math.sin(horloge * 0.9) * 1.6, 0.4, -0.6))
  await cam.aller(VUES.details, 2.2)
  encore(n)
  P.regard = () => quai.clone().add(new Vector3(2.2, 0.4, -0.2))
  await cam.aller(VUES.details2, 2.6)
  encore(n)
  await cam.aller(VUES.quai, 1.8)
  encore(n)
  P.regard = () => tete(margot)
  // Margot descend de sa caisse en sautillant vers Plume.
  const mi = surCaisse.clone().lerp(placeMargot, 0.85)
  mi.y = 0
  // Un grand bond loin des caisses, et elle ne se tourne qu'à mi-chemin : pivoter encore sur la caisse passait son aile dans
  // la haute caisse voisine (Jérémie, 24/12).
  await deplacer(M, { s: new Sautiller([surCaisse.clone(), mi, placeMargot.clone()], { ...PETIT, hauteur: 0.16, vol: 0.4 }, 0.08, vieMargot), t: 0, droit: PETIT.elan + 0.2 })
  encore(n)
  tourner(M, lacetMargot)
  await attendre(0.3)
  void son.musique(null, 0, 4)          // l'histoire reprend : la musique s'en va si elle joue encore
}

// ─── Le moteur ───────────────────────────────────────────────────────────────
const memoire = new Map<string, string>()
const stock = { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => void memoire.set(k, v), removeItem: (k: string) => void memoire.delete(k) }
let seance: Seance
let etat: Etat
let attente: Attente | null = null
let lecture = false            // le texte de la lettre est à l'écran, l'enfant le lit
let etape = 'mer'              // pour le robot et le journal
const journal: string[] = []
function noter(s: string): void {
  journal.push(s)
  $('#journal').textContent = journal.slice(-16).join('\n')
}

/** Une partie neuve : l'ouverture en mer, puis le moteur ouvre la séance et l'arrivée commence d'elle-même. */
async function commencer(): Promise<void> {
  const n = ++partie
  voix.couper()
  son.couper()
  attentes.liberer()
  memoire.clear()
  const s0 = openSession(stock, { compagnon: 'owl', etoiles: {} }, 7)
  seance = { ...s0, ctx: { ...s0.ctx, version: VERSION } }
  etat = seance.etat
  journal.length = 0
  noter(`partie neuve, version ${VERSION}`)
  P.trajet = M.trajet = null
  volMargot.poser()
  touche = null
  nav.cacher()
  sortirT = -1
  lettre.racine.visible = false
  lecture = false
  lue = false
  cam.libre = false
  boutonsVue('')
  $('#lecture').hidden = true
  $('#lecture').classList.remove('attend')
  $('#fin').hidden = true
  $('#reentendre').hidden = true
  bulle(null)
  vois(null)
  try {
    etape = 'mer'
    if (!params.has('sansmer')) await ouverture(n)
    else {
      // Sans la mer : le moteur passe le dialogue en mer sans le dire (jusqu'à l'accostage).
      for (let a = waiting(H, etat, seance.ctx); a && !(a.pas.t === 'temps' && a.rang > 0); a = waiting(H, etat, seance.ctx)) etat = step(H, etat, seance.ctx)
    }
    etape = 'port'
    noter('au port')
    await arriveeAuPort(n)
    etape = 'moteur'
    await avancer(n)
  } catch (e) {
    if (!(e instanceof Abandon)) throw e
  }
}

const bulle = (qui: string | null, texte = '') => ecrireBulle(qui && nomDe(qui), texte)
function vois(texte: string | null): void {
  $('#vois').hidden = !texte
  $('#vois').textContent = texte ?? ''
}

/** Le moteur, pas à pas (après le port) ; les répliques à repère ont leur mise en scène. */
let lue = false                 // la lettre a été lue (Margot répond alors « Mirabou ? »)
async function avancer(n: number): Promise<void> {
  for (;;) {
    encore(n)
    attente = waiting(H, etat, seance.ctx)
    if (!attente || attente.moment.id !== 'arrivee') return finir(n)
    const { moment, pas } = attente
    noter(`${moment.id}, pas ${attente.rang + 1} : ${pas.t}${pas.t === 'temps' ? ` (${pas.montre})` : pas.t === 'dit' && pas.cle ? ` ${pas.cle}` : ''}`)
    if (pas.t === 'dit' && pas.cle) {
      await jouerReplique(n, pas.cle, moment.pas.slice(attente.rang + 1))
      continue                   // replique() a fait avancer le moteur
    }
    if (pas.t === 'temps') {
      // Joué en image, jamais écrit pour l'enfant (le texte reste au journal).
    } else if (pas.t === 'dit' && !lue) {
      // Margot annonce la nouvelle ; Plume va se présenter (R5).
      await dire(pas.qui, pas.texte)
      encore(n)
      void vieMargot.jouer('oui')
      void viePlume.jouer('incliner')
      await attendre(0.4)
    } else if (pas.t === 'dit') {
      // Margot envoie Plume à la poste : elle se tourne et montre le chemin de l'aile (vers la droite).
      tourner(M, 1.2)
      await attendre(0.4)
      vieMargot.tenir('montrerR', 1)
      await dire(pas.qui, pas.texte)
      encore(n)
      vieMargot.tenir('montrerR', 0)
      tourner(M, lacetMargot)
    } else if (pas.t === 'defi') {
      await attendreLecture(n)
      lue = true
    } else if (pas.t !== 'effets') {
      noter(`pas non montré en 3D (${pas.t}) : fin du tableau`)
      return finir(n)
    }
    etat = step(H, etat, seance.ctx)
  }
}

/** Ce qui se joue autour d'une réplique du quai (R5 à R8) ; `ensuite` : les pas qui la suivent. */
async function jouerReplique(n: number, cle: string, ensuite: readonly { t: string; defi?: string }[]): Promise<void> {
  if (cle === 'R5') {
    await replique('R5')
    encore(n)
    void vieMargot.jouer('battre', 0.7)
  } else if (cle === 'R6') {
    // Plume montre la lettre : elle la sort de sa poche (le geste contrôlé), la caméra vient la voir.
    tourner(P, lacetQuai)
    P.regard = () => tete(margot)
    await replique('R6')
    encore(n)
    void cam.aller(vueLettre(), 2.6, { brute: true })
    sortirT = 0
    sortirVers = SORTIR.montre
    await attendre(SORTIR.montre + 0.4)
  } else if (cle === 'R7') {
    // Le texte à lire est posé (sur la lettre et en grand), puis Plume dit quoi faire.
    const defi = ensuite.find((p) => p.t === 'defi')?.defi ?? ''
    const texte = textToShow(H, etat, defi, VERSION)?.texte ?? ''
    ecrireLettre(texte)
    $('#texte-lettre').textContent = texte
    $('#lecture').hidden = false
    lecture = true
    son.calme(true)
    await replique('R7')
  } else if (cle === 'R8') {
    P.humeur = { content: 1 }
    void viePlume.jouer('joie')
    await replique('R8')
  } else if (cle === 'R8a') {
    await coupDeVent(n)
  } else if (cle === 'R8b') {
    // Plume la rappelle, trop tard ; c'est l'enfant qui l'emmène à la poste, en touchant le chemin (le panneau, la rue).
    P.regard = () => tete(margot)
    await replique('R8b')
    encore(n)
    await versLaPoste(n)
  } else {
    await replique(cle)
  }
  encore(n)
}

/** L'enfant lit : on attend qu'il touche le bouton vert (qui s'anime s'il n'a rien fait). */
let aLu: (() => void) | null = null
async function attendreLecture(n: number): Promise<void> {
  const fait = new Promise<void>((r) => (aLu = r))
  if (!lecture) aLu?.()
  const signe = setTimeout(() => $('#lecture').classList.add('attend'), (6000 + 4000) / VITE)
  await fait
  clearTimeout(signe)
  encore(n)
  $('#reentendre').hidden = true
  son.calme(false)
  // Plume range la lettre ; la caméra revient au quai.
  sortirVers = 0
  void cam.aller(VUES.quai, 1.6)
  await attendre(1.2)
}
$('#lire-ensemble').onclick = () => { voix.couper(); void voix.dire('plume', $('#texte-lettre').textContent ?? '', { lireEnsemble: true }) }
$('#continuer').onclick = () => {
  if (!lecture) return
  lecture = false
  voix.couper()
  bulle(null)
  $('#lecture').hidden = true
  $('#lecture').classList.remove('attend')
  noter("l'enfant a lu la lettre")
  aLu?.()
}

/**
 * Le coup de vent (R8a) : des lettres passent au-dessus du quai, venues du village (à droite) ; Margot sursaute, crie,
 * et s'envole derrière elles, vers le village, par-dessus les toits. Plume la suit des yeux.
 */
async function coupDeVent(n: number): Promise<void> {
  void cam.aller(VUES.vent, 1.6)
  void son.bruit('rafale', { volume: 0.7, cote: 0.3 })
  const pm = margot.racine.position.clone()
  const vent = papiers.lancer([new Vector3(3.0, 1.3, 0.6), new Vector3(1.5, 1.7, 1.0), new Vector3(0.0, 1.4, 0.6), new Vector3(-0.8, 1.9, -0.4), new Vector3(0.6, 2.3, -1.6), new Vector3(3.2, 2.6, -3.2)], 2.2, 0.3, R.camera)
  P.regard = () => papiers.groupe.children.find((m) => m.visible)?.getWorldPosition(new Vector3()) ?? tete(margot)
  M.regard = P.regard
  await attendre(1.1)
  encore(n)
  void vieMargot.jouer('sursauter')
  void viePlume.jouer('sursauter')
  await replique('R8a')
  encore(n)
  // Elle s'envole : un bond, puis au-dessus du quai, puis vers le village derrière les lettres.
  M.regard = () => margot.racine.position.clone().add(new Vector3(1, 0.3, -1))
  P.regard = () => tete(margot)
  void son.bruit('ailes', { volume: 0.55, cote: 0.3 })
  // Elle file jusqu'à sortir de l'image (Jérémie, 26/12 : elle disparaissait d'un coup), pendant que Plume la rappelle.
  await volMargot.partir([pm, pm.clone().add(new Vector3(0.15, 0.5, -0.1)), new Vector3(1.4, 1.4, -0.8), new Vector3(2.6, 1.9, -2.0), new Vector3(4.2, 2.4, -3.5)], 1.6, R.camera).passe
  encore(n)
  await vent
  encore(n)
}

// ─── Aller à la poste en touchant l'image (navigation commune, src/navigation.ts) ────────────────────
// Jérémie (21/12 23 h 30) : pas de bouton « Aller à la poste » ; on touche le décor, le panneau ou la rue en direction
// de la poste. Rien ne désigne la réponse : à la souris, ce qui se touche s'éclaire au survol ; Plume regarde le panneau.
const nav = new Navigation()
R.monde.add(nav.groupe)
const decorDe = (nom: string): ObjetLieu | undefined => {
  const o = T.meubles.get(nom) ?? decors.find((x) => x.d.objet === nom)?.o
  return o && { racine: o.racine, zones: o.fiche.zones }
}
const VERS_POSTE = 'village.place'          // le chemin du quai qui monte au village, où est la poste
let touche: ((t: Touchable) => void) | null = null

/** L'enfant touche le panneau ou la rue ; Plume y va en voletant ; fondu. */
async function versLaPoste(n: number): Promise<void> {
  etape = 'chemin'
  P.humeur = { content: 1 }
  void cam.aller(VUES.chemin, 2.2)
  const poteau = decorDe('quai_poteau')!.racine
  P.regard = () => poteau.getWorldPosition(new Vector3()).add(new Vector3(0, 0.8, 0))
  tourner(P, lacetVers(plume.racine.position, poteau.position))
  nav.montrer(LIEU_QUAI, new Set([VERS_POSTE]), decorDe)
  noter('le chemin de la poste se touche (le panneau, la rue)')
  const choisi = new Promise<Touchable>((r) => (touche = r))
  // Le tout premier déplacement du jeu : Plume explique le rond à flèche, qui sautille jusqu'au toucher ; redit une fois si l'enfant hésite.
  const expliquer = () => dire(PREMIERE_FLECHE.qui, PREMIERE_FLECHE.texte, { consigne: true }).catch(() => {})   // une partie recommencée l'abandonne
  nav.parler(VERS_POSTE)
  relancer(choisi, [{ apres: DELAIS[0], dire: expliquer }], () => !!voix.parle)
  void expliquer()             // l'enfant peut toucher pendant ce temps
  const t = await choisi
  encore(n)
  voix.couper()
  bulle(null)
  $('#reentendre').hidden = true
  nav.parler(null)
  nav.cacher()
  canvas.style.cursor = ''
  etape = 'depart'
  noter("l'enfant a touché le chemin de la poste")
  P.regard = () => plume.racine.position.clone().add(new Vector3(2, 0.6, 0))
  // Elle passe entre le poteau et les paniers en voletant, pour aller vite (Jérémie, 22/12) ; sans ailes, des sauts vifs.
  await deplacer(P, { s: enRoute(cheminDe(t, plume.racine.position, 0.45), plume, viePlume, { vole: true, maniere: 'voleter', bas: 0.45 }), t: 0 })
  encore(n)
  await fondu(1)
  encore(n)
}
// Le verrou commun des farces : au quai seulement, ni réplique, ni lettre à lire, ni geste, ni départ, ni noir.
const farcesLibres = () => farcesOuvertes({ parle: !!voix.parle, defi: lecture, geste: sortirT >= 0 || etape === 'depart' || etape === 'fin', noir, ailleurs: scene !== 'quai' })
// Toucher (le doigt ou la souris) ; à la souris seulement, le survol éclaire un peu et met la main.
const rayon = new Raycaster()
let appui: { x: number; y: number } | null = null
const versRayon = (e: PointerEvent) => {
  viserDuDoigt(rayon, canvas, R.camera, e.clientX, e.clientY)
}
/** Margot, à toucher pour rire quand elle est posée (src/drole.ts). */
const droles = new Droles(() => (vieMargot.libre ? [['margot', { b: margot, vie: vieMargot }]] : []))
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  versRayon(e)
  const n = nav.survoler(touche ? rayon : null)
  const fa = farces.survoler(!n && farcesLibres() ? rayon : null)
  const d = !n && !fa && farcesLibres() && droles.survoler(rayon)
  canvas.style.cursor = n || fa || d ? 'pointer' : ''
})
canvas.addEventListener('pointerleave', () => { nav.survoler(null); farces.survoler(null); canvas.style.cursor = '' })
nav.prendre = (t) => { if (touche) touche(t) }      // touchée pendant qu'on parlait encore (src/passer.ts)
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
  versRayon(e)
  // L'utile d'abord (le chemin de la poste) ; la farce seulement si le doigt n'a rien trouvé.
  let t = touche ? nav.toucher(rayon) : null
  if (!t) {
    const fa = farcesLibres() ? farces.toucher(rayon) : null
    if (fa) return noter(`farce : ${fa}`)
    t = touche ? nav.aCote(rayon) : null           // le doigt juste à côté de ce que l'histoire attend
    if (!t) {
      // Margot touchée pour rire (src/drole.ts), quand elle est posée.
      const r = farcesLibres() ? droles.toucher(rayon) : null
      if (r) void dire(r.qui, r.texte)
      return
    }
  }
  const f = touche!
  touche = null
  f(t)
})

/** La fin : la suite est à la poste. */
async function finir(n: number): Promise<void> {
  const ensuite = listActions(H, etat, seance.ctx).map((x) => (x.type === 'jouer' ? x.moment : x.type === 'aller' ? `aller à ${x.vers}` : x.type))
  noter(`fin du tableau ; moteur : ${Object.keys(etat.joues).join(', ')} ; ensuite : ${ensuite.join(', ')}`)
  son.semer([])
  son.fond({}, 1.5)
  if (noir < 1) { await fondu(1); encore(n) }
  etape = 'fin'
  if (ENCHAINE) { souvenirs.retenir(H, seance.etat, etat); return signalerFin() }
  $('#fin-texte').textContent = "L'arrivée est jouée. La suite est à la poste."
  $<HTMLAnchorElement>('#vers-poste').href = POSTE
  $('#fin').hidden = false
  await fondu(0.55)
}

$('#recommencer').onclick = () => void commencer()
$('#encore').onclick = () => void commencer()
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── L'image ─────────────────────────────────────────────────────────────────
// Les panneaux du bas restent au-dessus de la barre, même quand elle passe sur deux lignes (téléphone debout).
const caler = () => { $('#tri-bas').style.bottom = `${$('#barre').offsetHeight + 8}px`; $('#journal').style.bottom = $('#tri-bas').style.bottom }
addEventListener('resize', caler)
caler()
let avant = performance.now()
function image(dt: number): void {
  horloge += dt
  attentes.image()
  voix.image(dt)
  son.image(dt)
  cam.image(dt)
  viePlume.image(dt)
  vieMargot.image(dt)
  papiers.image(dt)
  if (scene === 'mer') avanceBateau += vite * dt
  placerBateau()
  ondine.image(dt)
  jouerPlume(dt)
  jouerMargot(dt)
  nav.image(horloge, R.camera)
  farces.image(horloge, dt)
  noir += Math.sign(noirVise - noir) * Math.min(Math.abs(noirVise - noir), dt / 0.7)
  $('#fondu').style.opacity = String(noir)
  if (noirTenir && noir === noirVise) { const t = noirTenir; noirTenir = null; t() }
}
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(Math.max((now - avant) / 1000, 0), 0.2)     // jamais négatif (Android) ; plafond 0,2 s : une machine lente saute des images sans ralentir l'histoire
  avant = now
  image(dt * VITE)
  R.renderer.render(R.monde, R.camera)
})
await depart()
void commencer()

// Pour le robot (outils/jouer-arrivee.cjs) et les captures.
declare global { interface Window { arrivee: unknown } }
window.arrivee = {
  son: () => son.etat(),
  etat: () => ({ etape, scene, moment: attente?.moment.id ?? null, rang: attente?.rang ?? null, pas: attente?.pas.t ?? null, lecture, joues: { ...(etat?.joues ?? {}) }, fin: !$('#fin').hidden, lettreVisible: lettre.racine.visible, texte: $('#texte-lettre').textContent, parle: voix.parle?.qui ?? null, bulle: $('#bulle').hidden ? null : $('#dit').textContent, temps: horloge }),
  camera: (v: number[]) => R.cadrer(v),
  /** La lettre montrée tout de suite, vue de près (outils/lettre-tenues.cjs) : ce qui dépasse devant, le geste choisi. */
  lettreDePres: (texte: string) => { R.renderer.setAnimationLoop(null); scene = 'quai'; montrerScene('quai'); accoste = 1; placerBateau(); plume.racine.position.copy(quai); plume.racine.rotation.set(0, lacetQuai, 0); margot.racine.position.copy(placeMargot); margot.racine.rotation.set(0, lacetMargot, 0); ecrireLettre(texte); const v = vueLettre(); lettre.racine.visible = true; R.cadrer(v); R.renderer.render(R.monde, R.camera); return { ...sortir.devant(), ...sortir.choix, cache: sortir.cache(), manque: plume.manque.R } },
  // Ce qui se touche maintenant, et où le toucher à l'écran (le robot touche le chemin de la poste comme l'enfant).
  ouverts: () => (touche ? nav.ouverts.map((t) => t.vers) : []),
  ecran: (vers: string) => nav.ecran(vers, R.camera, canvas),
  vues: { quai: VUES, mer: () => Object.fromEntries(Object.entries(MER).map(([k, v]) => [k, vueBateau(v)])) },
  // Arrêter l'horloge (captures sans attendre) ; avancer de dt pas à pas.
  /** Les farces du quai (lot F1) : leurs noms, celles jouées, où toucher chacune (null hors de l'écran ou sous l'utile). */
  farces: () => ({ noms: [...farces.noms], jouees: farces.jouees(), ouvertes: farcesLibres() }),
  ouFarce: (nom: string) => { const m = farces.milieu(nom); const p = m.project(R.camera); if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1) return null; rayon.setFromCamera(new Vector2(p.x, p.y), R.camera); if (touche && nav.toucher(rayon)) return null; const r = canvas.getBoundingClientRect(); return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height } },
  poses: () => Object.fromEntries([...T.meubles, ...T.objets].filter(([id]) => UTILES.test(id)).map(([id, o]) => { const p = o.racine.getWorldPosition(new Vector3()); return [id, [p.x, p.y, p.z].map((v) => Math.round(v * 1000) / 1000).join(',')] })),
  figer: () => R.renderer.setAnimationLoop(null),
  avancer: (s: number, pas = 1 / 30) => { for (let t = 0; t < s; t += pas) image(pas); R.renderer.render(R.monde, R.camera) },
  rendre: () => R.renderer.render(R.monde, R.camera),
}
