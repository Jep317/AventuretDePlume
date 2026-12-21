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
  CapsuleGeometry, Color, CylinderGeometry, Fog, Group, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3,
  type Object3D,
} from 'three'
import { listActions, step, waiting, type Attente } from '../../../src/adventure/noyau/actions'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { HISTOIRE as H, openSession, type Seance } from '../../../src/adventure/ecran/partie'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Camera, type Vue } from './camera'
import { plaque, poser } from './etiquette'
import { entre, lisse } from './gestes'
import { Personnage, type Couche } from './personnage'
import { octets, rendu } from './rendu'
import { SortirMontrer, T as SORTIR } from './sortir'
import { ajouter as ajouterDecor, animer as animerDecor, lire as lireDecor, placer as placerDecor } from './decor'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { GRAND, PETIT, Sautiller, Vivant, dureeSaut, sauter, type FormeSaut } from './vie'
import { Voix } from './voix'
import './page.css'
import './tri.css'
import './arrivee.css'

const GLB = import.meta.glob(['../modele/{plume/plume,margot/margot}.glb', '../modele/objets/{quai,caisses,bateau_loutres,lettre_violette}.glb', '../modele/objets/quai_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume/plume,margot/margot}.png', '../modele/objets/{quai,caisses,bateau_loutres,lettre_violette}.png', '../modele/objets/quai_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume/plume,margot/margot}.json', '../modele/objets/{quai,caisses,bateau_loutres,lettre_violette}.json', '../modele/objets/quai_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
// Le décor du quai et de la mer (lot A) : autour de la zone de jeu, jamais jugé ; « scene: mer » pour l'ouverture.
const DECOR = lireDecor((await import('../scene/quai.decor.json')).default)
const DEF0 = (await import('../scene/arrivee.json')).default as unknown as DefTableau
// Le tableau contrôlé (scene/arrivee.json) reste tel quel ; le décor s'ajoute à ses meubles.
const DEF = ajouterDecor(DEF0, DECOR)
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
// Une erreur s'écrit sur la page : sur un téléphone, on n'a pas de console pour la lire.
const signaler = (m: string) => { const q = document.querySelector('#vois') as HTMLElement | null; if (q) { q.hidden = false; q.textContent = 'Erreur : ' + m } }
addEventListener('error', (e) => signaler(e.message))
addEventListener('unhandledrejection', (e) => signaler(String((e.reason as Error)?.message ?? e.reason)))
const params = new URLSearchParams(location.hash.slice(1))
const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1
const ix = indexOf(H)
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? id.charAt(0).toUpperCase() + id.slice(1)
// Le tableau suivant (la sacoche et le tri, à la poste) : son aperçu publié.
const POSTE = params.get('poste') ?? 'https://claude.ai/artifact/Kj8NM2o32je6xMmBuTvQxq'

const f = new FontFace('Playwrite FR Trad', octets(attachee))
await f.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(f)

// ─── Le décor, les personnages, le geste ─────────────────────────────────────
const CIEL = '#CFE7F3'
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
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
const decorQuai: Object3D[] = [T.meubles.get('decor')!.racine, caisses.racine, ...decors.filter((x) => x.d.scene !== 'mer').map((x) => x.o.racine)]
const decorMer: Object3D[] = decors.filter((x) => x.d.scene === 'mer').map((x) => x.o.racine)
const peint = (c: string) => new MeshStandardMaterial({ color: c, roughness: 0.9 })
const ileD = decors.find((x) => x.d.scene === 'mer' && x.d.objet === 'quai_ile')
const ileBase = ileD ? new Vector3(ileD.d.en[0], 0, ileD.d.en[1]) : new Vector3(0, 0, -28)
const ile = (): Vector3 => ileD ? ileD.o.position.clone() : ileBase.clone()

function montrerScene(s: 'mer' | 'quai'): void {
  for (const o of decorQuai) o.visible = s === 'quai'
  for (const o of decorMer) o.visible = s === 'mer'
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
  return new Vector3(a.centre[0], a.hauteur, a.centre[1]).applyQuaternion(caisses.tour).add(caisses.position)
})()
// Sur le pont (repère du bateau, x vers la proue) : Plume à l'avant, Ondine à l'arrière, contre la cabine.
const A_L_AVANT = new Vector3(0.4, -0.1, -0.02)
const A_LA_BARRE = new Vector3(0.0, -0.1, 0.13)

// ─── Ondine, FORME PROVISOIRE ────────────────────────────────────────────────
// La loutre qui mène le bateau (monde.ts : rêveuse, veut naviguer loin) est fabriquée par un autre fil (lot E,
// avec la barre). En attendant : une silhouette simple (corps, tête, oreilles, bonnet de marin), qui respire,
// tourne la tête vers qui parle, hoche en parlant, et peut lever la patte (montrer, saluer). À remplacer par le
// personnage de l'atelier (modele/ondine) quand il existe : la page ne lui demande que `tete()` et `image()`.
class OndineProvisoire {
  readonly racine = new Group()
  private corps = new Group()
  private teteM = new Group()
  private patte: Mesh
  montre = 0
  private montreVise = 0
  private salut = -1
  regard: () => Vector3 = () => tete(plume)
  constructor() {
    const poil = peint('#8A5A3B'), ventre = peint('#D9B48C'), blanc = peint('#F3EEDC'), bleu = peint('#3B6EA8'), noir = peint('#2A1E16')
    const tronc = new Mesh(new CapsuleGeometry(0.085, 0.16, 6, 16), poil)
    tronc.position.y = 0.17
    const devant = new Mesh(new SphereGeometry(0.075, 16, 10), ventre)
    devant.scale.set(0.9, 1.4, 0.5)
    devant.position.set(0, 0.17, 0.05)
    this.corps.add(tronc, devant)
    const t = new Mesh(new SphereGeometry(0.075, 18, 12), poil)
    const museau = new Mesh(new SphereGeometry(0.038, 12, 8), ventre)
    museau.position.set(0, -0.015, 0.06)
    const truffe = new Mesh(new SphereGeometry(0.012, 8, 6), noir)
    truffe.position.set(0, 0, 0.095)
    const yeux = [-1, 1].map((k) => { const o = new Mesh(new SphereGeometry(0.01, 8, 6), noir); o.position.set(k * 0.03, 0.02, 0.065); return o })
    const oreilles = [-1, 1].map((k) => { const o = new Mesh(new SphereGeometry(0.02, 8, 6), poil); o.position.set(k * 0.06, 0.05, -0.01); return o })
    const bonnet = new Mesh(new CylinderGeometry(0.07, 0.075, 0.035, 18), blanc)
    bonnet.position.y = 0.065
    const bande = new Mesh(new CylinderGeometry(0.076, 0.076, 0.012, 18), bleu)
    bande.position.y = 0.05
    this.teteM.add(t, museau, truffe, ...yeux, ...oreilles, bonnet, bande)
    this.teteM.position.y = 0.37
    this.corps.add(this.teteM)
    this.patte = new Mesh(new CapsuleGeometry(0.022, 0.11, 4, 8), poil)
    this.patte.geometry.translate(0, -0.06, 0)
    this.patte.position.set(-0.08, 0.26, 0.02)
    this.corps.add(this.patte)
    const autre = new Mesh(new CapsuleGeometry(0.022, 0.11, 4, 8), poil)
    autre.position.set(0.08, 0.2, 0.02)
    autre.rotation.z = 0.25
    const queue = new Mesh(new CapsuleGeometry(0.03, 0.18, 4, 8), poil)
    queue.position.set(0, 0.05, -0.1)
    queue.rotation.x = 1.2
    this.corps.add(autre, queue)
    this.corps.traverse((o) => { if ((o as Mesh).isMesh) o.castShadow = true })
    this.racine.add(this.corps)
  }
  tete(): Vector3 { return this.teteM.getWorldPosition(new Vector3()) }
  montrer(k: number): void { this.montreVise = k }
  saluer(): void { this.salut = 0 }
  image(dt: number): void {
    this.corps.scale.y = 1 + Math.sin(horloge * 2.2) * 0.015
    const bouche = voix.bouche('ondine', 1, Personnage.parole)
    this.teteM.position.y = 0.37 + bouche * 0.012
    // La tête se tourne vers ce qu'elle regarde (borné), un petit hochement quand elle parle.
    this.racine.updateMatrixWorld(true)
    const c = this.racine.worldToLocal(this.regard().clone())
    const l = Math.max(-1, Math.min(1, Math.atan2(c.x, c.z)))
    this.teteM.rotation.set(-0.15 + bouche * 0.12, l, 0)
    this.montre += Math.sign(this.montreVise - this.montre) * Math.min(Math.abs(this.montreVise - this.montre), dt / 0.35)
    let leve = this.montre * 1.9
    if (this.salut >= 0) {
      this.salut += dt
      leve = Math.max(leve, 2.6 * entre(this.salut, 0, 0.3) * (1 - entre(this.salut, 1.6, 1.9)))
      if (this.salut > 1.9) this.salut = -1
    }
    this.patte.rotation.set(-leve * 0.6, 0, -leve * 0.8 + (this.salut >= 0 ? Math.sin(this.salut * 12) * 0.3 : 0))
  }
}
const ondine = new OndineProvisoire()
R.monde.add(ondine.racine)

// ─── Les caméras ─────────────────────────────────────────────────────────────
const VUES: Record<string, Vue> = {
  quai: [0.45, 1.35, 3.1, 0.25, 0.35, -0.45],
  ouvre: [0.2, 2.9, 6.2, 0.0, 0.0, -1.2],             // le port en entier : le décor, la mer, le lointain
  bateau: [-0.25, 1.05, 0.75, -0.2, 0.35, -1.4],       // le bateau accosté : Ondine et Plume se disent au revoir
  large: [0.6, 2.4, 5.4, -0.1, 0.1, -1.0],
  port: [-1.2, 2.0, 4.6, 0.2, 0.2, -1.2],
  details: [-0.5, 1.3, 3.0, -2.0, 0.35, 0.4],          // le coin du pêcheur, à gauche
  details2: [1.0, 1.3, 3.0, 2.3, 0.45, -0.2],          // le côté de la poste, à droite
  depart: [0.2, 1.4, 3.6, 0.9, 0.3, 0.0],
}
/** Une vue donnée dans le repère du bateau (x vers la proue), là où il est maintenant. */
function vueBateau(v: number[]): Vue {
  bateau.racine.updateMatrixWorld(true)
  const p = new Vector3(v[0], v[1], v[2]).applyMatrix4(bateau.racine.matrixWorld)
  const c = new Vector3(v[3], v[4], v[5]).applyMatrix4(bateau.racine.matrixWorld)
  return [p.x, p.y, p.z, c.x, c.y, c.z]
}
const MER: Record<string, number[]> = {
  large: [-4.2, 2.2, 3.6, 3, 0.2, -0.6],
  ile: [-2.4, 1.4, 2.2, 10, 0.4, 0],
  ondine: [-0.75, 0.75, 1.45, 0.1, 0.32, 0.05],       // Ondine à la barre, Plume à droite
  epaule: [-0.5, 1.05, -0.55, 8, 0.4, 0.9],           // par-dessus l'épaule de Plume : l'île
  deux: [0.25, 0.9, 1.9, 0.2, 0.4, 0.05],             // les deux, de côté
  enfant: [1.1, 0.85, 1.4, 0.4, 0.6, 0],              // Plume tournée vers l'enfant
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
let attentes: { fin: number; tenir: () => void }[] = []
/** Attend `s` secondes de l'horloge de la page (accélérée par #vite). */
const attendre = (s: number) => new Promise<void>((tenir) => attentes.push({ fin: horloge + s, tenir }))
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
/** Une réplique : la bulle, la voix, et la bouche de celui qui parle ; tenue quand elle est dite. */
async function dire(qui: string, texte: string, o: { consigne?: boolean } = {}): Promise<void> {
  const n = partie
  bulle(qui, texte)
  noter(`${nomDe(qui)} : ${texte}`)
  if (o.consigne) $('#reentendre').hidden = false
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

interface EtatPerso {
  /** un déplacement en cours (sauts) et son instant */
  trajet: { s: Sautiller | null; saut?: { de: Vector3; a: Vector3; f: FormeSaut }; t: number; tenir?: () => void } | null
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
    bateau.racine.rotation.set(Math.sin(horloge * 0.8) * 0.025, Math.atan2(-(ileBase.z), ileBase.x), Math.sin(horloge * 0.6) * 0.012)
    // C'est la mer qui vient : tout ce qui est en mer recule vers le bateau (l'île grossit, l'eau défile).
    const dir = new Vector3(ileBase.x, 0, ileBase.z).normalize()
    animerDecor(decors, horloge, (p) => (p.d.scene === 'mer' ? [-dir.x * avanceBateau, -dir.z * avanceBateau] : [0, 0]))
  } else {
    const k = lisse(accoste)
    bateau.position.set(amarre.x - 2.6 * (1 - k), amarre.y + Math.sin(horloge * 1.3) * 0.008, amarre.z)
    bateau.racine.rotation.set(Math.sin(horloge * 0.9) * 0.012, 0, 0)
    animerDecor(decors, horloge)
  }
  bateau.racine.updateMatrixWorld(true)
  ondine.racine.position.copy(A_LA_BARRE).applyMatrix4(bateau.racine.matrixWorld)
  ondine.racine.rotation.set(0, bateau.racine.rotation.y + Math.PI / 2 - 0.5, 0)   // vers la proue, un peu tournée vers nous
}

function jouerPlume(dt: number): void {
  // Où elle est : sur le pont (elle suit le bateau), en l'air, ou sur le quai.
  let accroupi = 0
  const tr = P.trajet
  if (tr) {
    tr.t += dt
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
    plume.machoire(voix.bouche('plume', plume.fiche.parole?.rythme, Personnage.parole))
    plume.racine.updateMatrixWorld(true)
    return
  }
  const couches: Couche[] = viePlume.couches(accroupi > 0.001 ? [{ nom: 'accroupir', u: accroupi }] : [])
  plume.mouvoir(horloge, couches)
  plume.poserPieds()
  const ecoute = voix.depuis('plume') >= 0 || voix.parle !== null
  const c = viePlume.regard(P.regard(), ecoute ? 0.2 : 1)
  const cl = plume.duMonde(c.clone())
  const cou = plume.fiche.cou
  plume.regarder(cl, 0.8, cou.lacet, cou.haut, cou.bas)
  plume.exprimer(P.humeur, { paupieres: viePlume.clin(), machoire: voix.bouche('plume', plume.fiche.parole?.rythme, Personnage.parole) })
  plume.yeux(cl, 1)
  plume.pendre()
  plume.racine.updateMatrixWorld(true)
}

function jouerMargot(dt: number): void {
  if (!margot.racine.visible) return
  let accroupi = 0
  const tr = M.trajet
  if (tr?.s) {
    tr.t += dt
    const a = tr.s.a(tr.t)
    margot.racine.position.copy(a.pos)
    accroupi = a.accroupi
    M.lacetVise = a.lacet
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
  margot.mouvoir(horloge, vieMargot.couches(plus))
  margot.poserPieds()
  const c = vieMargot.regard(M.regard(), voix.parle ? 0.2 : 1)
  const cl = margot.duMonde(c.clone())
  const cou = margot.fiche.cou
  margot.regarder(cl, 0.8, cou.lacet, cou.haut, cou.bas)
  margot.exprimer(M.humeur, { paupieres: vieMargot.clin(), machoire: voix.bouche('margot', margot.fiche.parole?.rythme, Personnage.parole) })
  margot.yeux(cl, 1)
  margot.pendre()
  margot.racine.updateMatrixWorld(true)
}

// Le texte de la lettre, écrit par le jeu sur l'étiquette « texte » de la lettre violette.
let ecrit: Mesh | null = null
function ecrireLettre(texte: string): void {
  if (ecrit) lettre.racine.remove(ecrit)
  const e = lettre.fiche.etiquettes!.find((x) => x.nom === 'texte')!
  ecrit = poser(plaque(R.renderer, texte, 'Playwrite FR Trad', e.largeur, e.hauteur, '#4A2A7A', null, 6), e)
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
  const proue = Math.atan2(-ileBase.z, ileBase.x) + Math.PI / 2        // le lacet « face à la proue »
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
  await fondu(0)
  await cam.aller(vueBateau(MER.ile), 3.5)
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
  // Ondine rêve de partir loin, puis met le cap sur le port (M8).
  ondine.regard = versIle
  tourner(P, versOndine())
  P.regard = () => ondine.tete()
  await cam.aller(vueBateau(MER.deux), 1.0)
  encore(n)
  await replique('M8')
  encore(n)
  // L'île grossit : le bateau file vers elle, la caméra recule et la montre, puis le noir.
  tourner(P, proue)
  P.regard = versIle
  void cam.aller(vueBateau(MER.ile), 3.5)
  vite = 3
  await attendre(3.2)
  encore(n)
  await fondu(1)
  encore(n)
  vite = 0.15
}
let vite = 0.15                  // la vitesse du bateau en mer (m/s) : l'île est à 28 m, on en fait une vingtaine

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
  M.regard = () => tete(plume)
  M.humeur = { content: 0.6 }
  cam.poser(VUES.ouvre)
  await fondu(0)
  await cam.aller(VUES.port, 2.5)
  encore(n)
  // Le bateau glisse vers le quai ; Margot le voit, sursaute et bat des ailes ; Plume salue.
  const glisse = (async () => { for (let t = 0; t < 2.6; t += 1 / 30) { accoste = t / 2.6; await attendre(1 / 30); encore(n) } accoste = 1 })()
  void cam.aller(VUES.large, 3)
  await attendre(0.6)
  encore(n)
  M.humeur = { content: 1 }
  await vieMargot.jouer('sursauter')
  void vieMargot.jouer('battre')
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
  const mi = surCaisse.clone().lerp(placeMargot, 0.55)
  mi.y = 0
  await deplacer(M, { s: new Sautiller([surCaisse.clone(), mi, placeMargot.clone()], { ...PETIT, hauteur: 0.1 }), t: 0 })
  encore(n)
  tourner(M, lacetMargot)
  await attendre(0.3)
}

// ─── Le moteur ───────────────────────────────────────────────────────────────
const memoire = new Map<string, string>()
const stock = { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => void memoire.set(k, v), removeItem: (k: string) => void memoire.delete(k) }
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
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
  for (const a of attentes) a.tenir()
  attentes = []
  memoire.clear()
  const s0 = openSession(stock, { compagnon: 'owl', etoiles: {} }, 7)
  seance = { ...s0, ctx: { ...s0.ctx, version: VERSION } }
  etat = seance.etat
  journal.length = 0
  noter(`partie neuve, version ${VERSION}`)
  P.trajet = M.trajet = null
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

function bulle(qui: string | null, texte = ''): void {
  $('#bulle').hidden = !qui
  if (!qui) return
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
}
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
    await replique('R7')
  } else if (cle === 'R8') {
    await partir(n)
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

/** Plume remercie et part vers la poste en sautillant (R8) ; Margot bat des ailes ; fondu. */
async function partir(n: number): Promise<void> {
  etape = 'depart'
  P.humeur = { content: 1 }
  void viePlume.jouer('joie')
  await replique('R8')
  encore(n)
  void vieMargot.jouer('battre')
  void cam.aller(VUES.depart, 2.5)
  const chemin = [quai.clone(), new Vector3(0.3, 0, 0.55), new Vector3(0.65, 0, 0.65), new Vector3(1.0, 0, 0.7), new Vector3(1.3, 0, 0.72), new Vector3(1.6, 0, 0.72)]
  P.regard = () => plume.racine.position.clone().add(new Vector3(2, 0.6, 0))
  M.regard = () => tete(plume)
  await deplacer(P, { s: new Sautiller(chemin), t: 0 })
  encore(n)
  await fondu(1)
  encore(n)
}

/** La fin : la suite est à la poste. */
async function finir(n: number): Promise<void> {
  const ensuite = listActions(H, etat, seance.ctx).map((x) => (x.type === 'jouer' ? x.moment : x.type === 'aller' ? `aller à ${x.vers}` : x.type))
  noter(`fin du tableau ; moteur : ${Object.keys(etat.joues).join(', ')} ; ensuite : ${ensuite.join(', ')}`)
  if (noir < 1) { await fondu(1); encore(n) }
  etape = 'fin'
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
  const prets = attentes.filter((a) => horloge >= a.fin)
  attentes = attentes.filter((a) => horloge < a.fin)
  for (const a of prets) a.tenir()
  voix.image(dt)
  cam.image(dt)
  viePlume.image(dt)
  vieMargot.image(dt)
  if (scene === 'mer') avanceBateau += vite * dt
  placerBateau()
  jouerPlume(dt)
  jouerMargot(dt)
  noir += Math.sign(noirVise - noir) * Math.min(Math.abs(noirVise - noir), dt / 0.7)
  $('#fondu').style.opacity = String(noir)
  if (noirTenir && noir === noirVise) { const t = noirTenir; noirTenir = null; t() }
}
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(Math.max((now - avant) / 1000, 0), 0.1)     // jamais négatif (Android)
  avant = now
  image(dt * VITE)
  R.renderer.render(R.monde, R.camera)
})
void commencer()

// Pour le robot (outils/jouer-arrivee.cjs) et les captures.
declare global { interface Window { arrivee: unknown } }
window.arrivee = {
  etat: () => ({ etape, scene, moment: attente?.moment.id ?? null, rang: attente?.rang ?? null, pas: attente?.pas.t ?? null, lecture, joues: { ...(etat?.joues ?? {}) }, fin: !$('#fin').hidden, lettreVisible: lettre.racine.visible, texte: $('#texte-lettre').textContent, parle: voix.parle?.qui ?? null, bulle: $('#bulle').hidden ? null : $('#dit').textContent, temps: horloge }),
  camera: (v: number[]) => R.cadrer(v),
  vues: { quai: VUES, mer: () => Object.fromEntries(Object.entries(MER).map(([k, v]) => [k, vueBateau(v)])) },
  // Arrêter l'horloge (captures sans attendre) ; avancer de dt pas à pas.
  figer: () => R.renderer.setAnimationLoop(null),
  avancer: (s: number, pas = 1 / 30) => { for (let t = 0; t < s; t += pas) image(pas); R.renderer.render(R.monde, R.camera) },
  rendre: () => R.renderer.render(R.monde, R.camera),
}
