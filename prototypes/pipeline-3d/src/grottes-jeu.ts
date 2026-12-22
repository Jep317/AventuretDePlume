// Les grottes, JOUABLES (lot JD, solution D du pont), branchées sur le moteur (src/adventure/histoire/pont.ts :
// entree-des-grottes, la-galerie ; rive-est.ts : RD1). Le décor est celui du lot RG (grottes-monde.ts), inchangé.
//   D1 l'entrée : Plume monte le chemin ; on touche la bouche noire : elle s'approche, recule, n'ose pas (RD1) ;
//      l'inscription gravée se lit de près ; on MAINTIENT la corde de la cloche (geste commun maintenir.ts) : un appui
//      tenu = un coup de cloche ; quand l'enfant s'arrête, le moteur reçoit le nombre de coups (trois / trop / trop-peu) ;
//      trop peu : seul l'écho répond, on recommence ; trois (ou trop : « Trois, pas quatre ! ») : Mamie Bérénice sort de
//      l'ombre, prend le rouleau de la corde-guide ; la bouche se touche de nouveau : on entre avec elle ;
//   D2 la galerie : dans le noir (Penombre), la lumière accompagne Plume ; Mamie, devant, tâte la paroi gauche et
//      déroule la corde (elle sort au fur et à mesure de ses pas) ; on passe la porte de bois fermée ;
//   D3 le carrefour : « Lis-moi les plaques » ; Mamie dit où elle veut aller (version courte : « Il faut sortir. »,
//      longue : « là où il y a des arbres ») ; on touche une plaque : le moteur juge ; la salle des cristaux : Mamie dit
//      non (réplique PROPOSÉE) et on relit ; la sortie : on monte la galerie de gauche ;
//   D4 la sortie du haut : l'odeur de mûre, la tache violette sur la corde nouée au crochet, le jour ; Mamie dit au
//      revoir (PROPOSÉ) et retourne dans le noir ; Plume sort à la lisière. La suite (le sentier jusqu'à la halte) est
//      celle de la page de la rive est (lot JR) : cette page s'arrête au seuil de la lisière.
// La page ne décide rien : ce qui se touche est ce que le moteur propose ; rien ne désigne la réponse (au doigt rien ne
// brille ; à la souris, ce qu'on survole s'éclaire un peu). Sans Mamie, Plume n'entre pas (le moteur ne propose pas la
// galerie) : la bouche ne mène qu'à la cloche.
import { Box3, BoxGeometry, DirectionalLight, Mesh, MeshBasicMaterial, Raycaster, Vector2, Vector3, type Object3D } from 'three'
import { begin, leave, listActions, play, start, step, waiting } from '../../../src/adventure/noyau/actions'
import { indexOf, newGame } from '../../../src/adventure/noyau/etat'
import { search } from '../../../src/adventure/noyau/explorer'
import { issueAt, type Geste } from '../../../src/adventure/noyau/gestes'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Contexte, Etat, Moment } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { AVENTURE } from '../../../src/adventure/histoire'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { ajouter, lire as lireDecor, placer } from './decor'
import { depart as departDonne, ENCHAINE, signalerFin } from './enchaine'
import { monterEntree, monterGalerie } from './grottes-monde'
import { CHEMINS, cheminCorde, hauteur, le_long } from './grottes-relief'
import { Lecture, ecrire, type Style } from './lire'
import { farcesOuvertes, pourLeRobot } from './farces'
import { Maintenir } from './maintenir'
import { Navigation, jalonner, type DeclLieu, type ObjetLieu, type Touchable } from './navigation'
import { Personnage } from './personnage'
import { DELAIS, relancer } from './relance'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import { Sautiller, VIF, Vivant, vivre } from './vie'
import { Voix } from './voix'
import FICHIER_ENTREE from '../scene/grottes-entree.decor.json'
import FICHIER_GALERIE from '../scene/galerie.decor.json'
import LIEU_ENTREE from '../scene/grottes-entree.lieu.json'
import './page.css'
import './tri.css'
import './arrivee.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.glb', '../modele/objets/{arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,hutte_roseaux,place_papillon}.glb', '../modele/objets/grottes_*.glb', '../modele/objets/nature_{stalagmites,flaque,goutte,champignon_luisant}.glb', '../modele/objets/grenier_chauve_souris*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.png', '../modele/objets/{arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,hutte_roseaux,place_papillon}.png', '../modele/objets/grottes_*.png', '../modele/objets/nature_{stalagmites,flaque,goutte,champignon_luisant}.png', '../modele/objets/grenier_chauve_souris*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.json', '../modele/objets/{arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,hutte_roseaux,place_papillon}.json', '../modele/objets/grottes_*.json', '../modele/objets/nature_{stalagmites,flaque,goutte,champignon_luisant}.json', '../modele/objets/grenier_chauve_souris*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const signaler = (m: string) => { const q = $('#vois'); q.hidden = false; q.textContent = 'Erreur : ' + m }
addEventListener('error', (e) => signaler(e.message))
addEventListener('unhandledrejection', (e) => signaler(String((e.reason as Error)?.message ?? e.reason)))
const params = new URLSearchParams(location.hash.slice(1))
const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
{
  const ff = new FontFace('Andika', octets(andika))
  await ff.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(ff)
}

/** Répliques de la page, PROPOSÉES (à relire en jeu, puis à passer dans les fiches si elles restent). */
const PROPOSE = {
  salle: 'Hum… par là, ça descend. Moi, je veux sortir ! Relis bien.',
  salleLongue: 'Hum… par là, ça descend vers l’eau. Moi, je veux voir des arbres ! Relis bien.',
  // Les relances de l'entrée (lot CR7).
  ouverture: 'Il y a une grande ouverture toute noire, dans la colline…',
  mamieAttend: 'Mamie Bérénice m’attend devant l’ouverture.',
  revoir: 'Voilà le jour ! Moi, je retourne dans mon noir. À bientôt, Plume !',
}

// ─── Le moteur : une partie menée jusqu'au lendemain du prologue, puis à l'entrée des grottes ─────────
const H = AVENTURE
const ix = indexOf(H)
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const MOMENTS = new Set(['entree-des-grottes', 'la-galerie'])
/** Fait avancer le moteur sans rien montrer (le chemin du village à la colline : une autre page le joue). */
function sansMontrer(e: Etat): Etat {
  while (waiting(H, e, ctx) && !['geste', 'choix'].includes(waiting(H, e, ctx)!.pas.t)) e = step(H, e, ctx)
  return e.enCours ? leave(H, e, ctx) : e
}
function partieAuxGrottes(): Etat {
  let e = start(H, newGame(H, 'owl', 7), ctx)
  // Pas de recherche d'une fin « le matin » : le prologue finit l'après-midi ou le soir, elle parcourait 50 000 parties
  // avant d'échouer (4 à 6 min sous robot : toute la lenteur du chargement, 22/12).
  const chemin = search(H, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 3 })
  for (const a of chemin ?? []) e = play(H, e, ctx, a)
  if (e.lieu !== 'village.place') e = play(H, e, ctx, { type: 'aller', vers: 'village.place' })
  e = sansMontrer(begin(H, e, ctx, { type: 'aller', vers: 'riviere.rive-ouest' }))
  return e
}
let etat: Etat = partieAuxGrottes()
const journal: string[] = []
function noter(s: string): void { journal.push(s); $('#journal').textContent = journal.slice(-18).join('\n') }
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? (id === 'plume' ? 'Plume' : id)
const propose = (m: string) => listActions(H, etat, ctx).some((a) => a.type === 'jouer' && a.moment === m)
const peutAller = (v: string) => listActions(H, etat, ctx).some((a) => a.type === 'aller' && a.vers === v)

// ─── Le décor (lot RG), Plume et Mamie Bérénice ──────────────────────────────────────────────────
const DECOR = [...lireDecor(FICHIER_ENTREE), ...lireDecor(FICHIER_GALERIE)]
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
R.orbit.maxDistance = 30
R.monde.traverse((o) => {
  const l = o as DirectionalLight
  if (l.isDirectionalLight && l.castShadow) {
    l.position.set(6, 11, 7)
    Object.assign(l.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 })
    l.shadow.camera.updateProjectionMatrix()
  }
})
const MAMIE = 'mamie-berenice'
const def = ajouter({ nom: 'grottes', meubles: [], objets: [], jeu: 0.002, personnages: [
  { id: 'plume', modele: 'plume', en: [4.6, 8.4], lacet: Math.PI },
  { id: 'berenice', modele: 'berenice', en: [-0.1, -3.2], lacet: 0 },
] } as unknown as DefTableau, DECOR)
const T = await Tableau.monter(def, res)
placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
const M = (id: string): Objet => { const o = T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
const gens = new Map<string, { b: Personnage; vie: Vivant }>()
// Le tableau range Mamie sous le nom de son dossier (berenice) ; le moteur la nomme mamie-berenice.
for (const [id, b] of T.persos) gens.set(id === 'berenice' ? MAMIE : id, { b, vie: new Vivant(b, { graine: id === 'plume' ? 3 : 11, calme: 8 }) })
const B = (id: string) => gens.get(id)!.b
const plume = B('plume'), mamie = B(MAMIE)
const entree = monterEntree(R, M)
const galerie = monterGalerie(R, M, plume.racine)
R.monde.add(entree.groupe, galerie.groupe)
// Les deux crochets de la corde-guide, au bout de la corde (comme la page du décor).
const CORDE = cheminCorde()
for (const [id, a, b] of [['crochet.entree', CORDE[0], CORDE[1]], ['crochet.sortie', CORDE[CORDE.length - 1], CORDE[CORDE.length - 2]]] as const) {
  const o = M(id).racine
  const d = b.clone().sub(a).setY(0).normalize()
  o.rotation.y = Math.atan2(d.x, d.z)
  o.position.set(a.x - d.x * 0.15, a.y - 0.83, a.z - d.z * 0.15)
}
galerie.derouler(0)
galerie.tache(false)
mamie.racine.visible = false
// La lumière qui accompagne, un peu plus douce que sur la page du décor : ici la caméra suit Plume de près.
;(galerie.lumiere.o as { force?: number }).force = 10

// ─── Les lieux ───────────────────────────────────────────────────────────────────────────────────
type Cle = 'grottes.entree' | 'grottes.galerie'
let ici: Cle = 'grottes.entree'
const LIEUX: Record<Cle, { groupe: Object3D; entrer(o: boolean): void }> = { 'grottes.entree': entree, 'grottes.galerie': galerie }
function ambiance(cle: Cle): void {
  entree.entrer(false); galerie.entrer(false)
  LIEUX[cle].entrer(true)
  LIEUX[cle].groupe.add(plume.racine, mamie.racine)
  ici = cle
}
/** Une place déclarée par un meuble (repère du meuble) : où se tenir, et le lacet dans le monde. */
function place(meuble: string, nom: string): { p: Vector3; lacet: number } {
  const o = M(meuble)
  const pl = (o.fiche as unknown as { places: Record<string, { en: [number, number]; lacet: number }> }).places[nom]
  o.racine.updateMatrixWorld(true)
  const p = o.racine.localToWorld(new Vector3(pl.en[0], 0, pl.en[1]))
  return { p, lacet: o.racine.rotation.y + pl.lacet }
}
const solEntree = (x: number, z: number) => Math.max(0, hauteur(x, z))
const auSol = (x: number, z: number) => new Vector3(x, solEntree(x, z), z)

// ─── Le temps de la page, les trajets, les voix ───────────────────────────────────────────────────
let horloge = 0
let attentes: { fin: number; tenir: () => void }[] = []
const attendre = (s: number) => new Promise<void>((tenir) => attentes.push({ fin: horloge + s, tenir }))
const trajets = new Map<Personnage, { s: Sautiller; t: number; tenir: () => void }>()
const lacets = new Map<Personnage, number>()
function sautiller(b: Personnage, pts: Vector3[], pas = 0.4): Promise<void> {
  const j = jalonner([b.racine.position.clone(), ...pts], pas)
  return new Promise((tenir) => trajets.set(b, { s: new Sautiller(j, VIF, 0.03), t: 0, tenir }))
}
const tourner = (b: Personnage, vers: Vector3) => lacets.set(b, Math.atan2(vers.x - b.racine.position.x, vers.z - b.racine.position.z))
/** Des points le long d'une galerie, de u0 à u1, décalés vers la droite de `d` (le sol du milieu suit la pente). */
function leLong(ch: keyof typeof CHEMINS, u0: number, u1: number, d = 0, n = 24): Vector3[] {
  return Array.from({ length: n + 1 }, (_, k) => { const a = le_long(CHEMINS[ch], u0 + ((u1 - u0) * k) / n); return a.p.clone().addScaledVector(a.droite, d) })
}

const REGLAGES: Record<string, { pitch: number; rate: number }> = { plume: { pitch: 1.1, rate: 1 }, [MAMIE]: { pitch: 0.8, rate: 0.85 } }
const voix = new Voix({ reglages: REGLAGES, muet: params.has('muet'), permis: (t, ens) => mayBeSpoken(H, t, ens), rythme: (qui) => gens.get(qui)?.b.fiche.parole?.rythme ?? 1 })
function bulle(qui: string | null, texte = ''): void {
  $('#bulle').hidden = !qui
  if (!qui) return
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
}
async function dire(qui: string, texte: string, geste?: string): Promise<void> {
  bulle(qui, texte)
  noter(`${nomDe(qui)} : ${texte}`)
  const g = gens.get(qui)
  if (g && !g.vie.occupe()) void g.vie.jouer(geste ?? (qui === 'plume' ? 'oui' : 'saluer'), 0.7)
  await voix.dire(qui, texte, {})
  await attendre(0.25)
  bulle(null)
}

// ─── Le fondu, la caméra ────────────────────────────────────────────────────────────────────────
let noir = 1, noirVise = 1, noirTenir: (() => void) | null = null
const fondu = (vers: number) => new Promise<void>((r) => { noirVise = vers; noirTenir = r })
const cam = new Camera(R)
R.camera.fov = 50
R.camera.updateProjectionMatrix()
const VUES: Record<string, number[]> = {
  arrivee: [3.6, 2.6, 11.5, 0.6, 0.7, -1.2],
  large: [0.9, 1.9, 7.4, 0.1, 0.75, -1.8],
  bouche: [0.9, 1.25, 2.4, -0.1, 0.8, -2.2],
  cloche: [-0.6, 1.25, 1.6, -2.35, 0.75, -1.15],
  rouleau: [2.1, 1.3, 1.1, 0.6, 0.7, -1.8],
  // La galerie : le carrefour, les plaques de près (les deux ensemble), la sortie du haut.
  // (assez haut pour voir les plaques par-dessus la tête de Plume)
  carrefour: [0.6, 1.95, -8.4, 0.3, 0.95, -11.3],
  plaques: [0.35, 1.75, -9.3, 0.3, 1.0, -11.25],
  tache: [-0.2, 3.9, -20.0, 0.75, 3.2, -22.2],
}
const voir = (nom: string, duree = 1.4) => cam.aller(VUES[nom], duree / VITE, { brute: true })
/** Dans la galerie, la caméra suit Plume par derrière (elle n'est pas en travelling). */
let suivre = false

// ─── Ce qui se touche ────────────────────────────────────────────────────────────────────────────
const nav = new Navigation()
R.monde.add(nav.groupe)
let touche: ((t: Touchable) => void) | null = null
let pret = false
const objetLieu = (nom: string): ObjetLieu | undefined => { const o = T.meubles.get(nom); return o && { racine: o.racine, zones: o.fiche.zones } }
function attendreToucher(touchables: Touchable[]): Promise<Touchable> {
  const decl: DeclLieu = { lieu: ici, titre: 'Les grottes', vue: VUES.large, plume: [0, 0, 0], touchables }
  nav.montrer(decl, new Set(touchables.map((t) => t.vers)), objetLieu)
  pret = true
  return new Promise((r) => (touche = (t) => { nav.cacher(); pret = false; touche = null; r(t) }))
}

// ─── Lire de près l'inscription gravée ────────────────────────────────────────────────────────────
const lecture = new Lecture(cam, { boite: $('#lecture-pres'), texte: $('#ecrit') })
let aLu: (() => void) | null = null
const PIERRE: Style = { matiere: 'pierre', ecriture: 'gravee' }
const BOIS: Style = { matiere: 'bois', ecriture: 'gravee' }
const texteDe = (defi: string) => (textToShow(H, etat, defi, VERSION) ?? textToShow(H, etat, defi, 'P3'))?.texte ?? ''
const INSCRIPTION = texteDe('inscription-de-la-cloche')
ecrire(R.renderer, M('cloche-des-grottes'), 'inscription', INSCRIPTION, PIERRE, 4)
const PLAQUES = ix.defis.get('plaques-du-carrefour')!.versions[VERSION]!.parObjet!
for (const nom of ['sortie', 'salle']) ecrire(R.renderer, M('carrefour'), nom, PLAQUES[nom], BOIS, 2)
$('#j-ai-lu').onclick = () => { voix.couper(); const f = aLu; aLu = null; f?.() }
$('#lire-ensemble').onclick = () => { voix.couper(); void voix.dire('plume', INSCRIPTION, { lireEnsemble: true }) }
async function lireInscription(): Promise<void> {
  await lecture.approcher(M('cloche-des-grottes'), 'inscription', INSCRIPTION, PIERRE, 1.4 / VITE)
  await new Promise<void>((r) => (aLu = r))
  noter('l\'enfant a lu l\'inscription')
  await lecture.revenir(1.1 / VITE)
}
// Relire l'inscription pendant qu'on sonne : un petit bouton sur l'image.
const relire = $<HTMLButtonElement>('#relire')
relire.onclick = () => { if (!aLu && sonnerie) { sonnerie.relire() } }

// ─── La cloche : maintenir la corde, un appui tenu = un coup ─────────────────────────────────────
const zoneCorde = (() => {
  const z = M('cloche-des-grottes').fiche.zones!.corde
  const m = new Mesh(new BoxGeometry(z.demi[0] * 2 + 0.16, z.demi[1] * 2 + 0.1, z.demi[2] * 2 + 0.16), new MeshBasicMaterial({ visible: false }))
  m.position.set(...z.centre)
  M('cloche-des-grottes').racine.add(m)
  return m
})()
const rayon = new Raycaster()
const viser = (x: number, y: number) => { rayon.setFromCamera(new Vector2((x / canvas.clientWidth) * 2 - 1, -(y / canvas.clientHeight) * 2 + 1), R.camera); return rayon }
let coups = 0, dernierCoup = 0
const corde = new Maintenir(canvas, {
  duree: 0.55, retour: 0.5, orbite: R.orbit,
  touche: (x, y) => viser(x, y).intersectObject(zoneCorde, false).length > 0,
  fini: () => {
    coups++
    dernierCoup = performance.now()
    entree.sonner()
    noter(`la cloche : ${coups} coup${coups > 1 ? 's' : ''}`)
    void gens.get('plume')!.vie.jouer('pencher', 0.6)
    setTimeout(() => sonnerie && corde.armer(true), 250)
  },
})
/** Le geste en cours à la cloche : il attend que l'enfant s'arrête de sonner, puis rend le nombre de coups. */
let sonnerie: { relire(): void } | null = null
function sonner(): Promise<number> {
  coups = 0
  corde.armer(true)
  relire.hidden = false
  return new Promise((rendre) => {
    sonnerie = {
      relire: () => void (async () => { corde.armer(false); await lireInscription(); corde.armer(true) })(),
    }
    const guetter = () => {
      // le temps de l'enfant (le geste se tient en temps réel, même quand la page va plus vite)
      if (coups > 0 && performance.now() - dernierCoup > 2200 && corde.p === 0) { corde.armer(false); sonnerie = null; relire.hidden = true; rendre(coups) }
      else void attendre(0.2).then(guetter)
    }
    guetter()
  })
}

// ─── Les moments des fiches, pas à pas ───────────────────────────────────────────────────────────
/** La part de corde déroulée suit Mamie : le point de la corde le plus près d'elle (sans jamais revenir en arrière). */
let deroule = 0, derouleSuit = false
async function temps(m: Moment, montre: string): Promise<void> {
  noter(`(temps) ${montre}`)
  if (montre.startsWith('Plume s’approche de l’ouverture noire')) {
    const pl = place('bouche', 'plume')
    void voir('bouche', 2.0)
    await sautiller(plume, [pl.p.clone().setZ(pl.p.z - 0.25)], 0.3)
    lacets.set(plume, Math.PI)
    await attendre(0.5)
    void gens.get('plume')!.vie.jouer('sursauter')
    await sautiller(plume, [pl.p.clone().setZ(pl.p.z + 0.25)], 0.25)
    void gens.get('plume')!.vie.jouer('hausser')
    await attendre(0.8)
  } else if (montre.startsWith('une inscription gravée')) {
    // À côté de la pierre (pas devant : elle cacherait l'inscription quand on la lit de près), face à la corde.
    const o = M('cloche-des-grottes').racine
    o.updateMatrixWorld(true)
    const cote = o.localToWorld(new Vector3(0.62, 0, 0.42))
    void voir('cloche', 1.8)
    await sautiller(plume, [auSol(cote.x, cote.z)], 0.35)
    tourner(plume, o.position)
    await attendre(0.6)
  } else if (montre.startsWith('à l’entrée, un rouleau de corde')) {
    void voir('rouleau', 1.6)
    const devant = auSol(1.0, -1.2)
    await sautiller(mamie, [devant], 0.3)
    tourner(mamie, M('crochet').position.clone())
    void gens.get(MAMIE)!.vie.jouer('pencher')
    await attendre(0.7)
    entree.rouleau(false)
    noter('Mamie prend le rouleau de la corde-guide')
    await attendre(0.5)
    await sautiller(mamie, [auSol(-0.45, -1.15)], 0.3)
    tourner(mamie, plume.racine.position)
    void voir('large', 1.6)
  } else if (montre.startsWith('il fait tout noir')) {
    // La galerie : Mamie devant, contre la paroi gauche, qui déroule ; Plume la suit ; la lumière sur Plume.
    derouleSuit = true
    suivre = true
    const fin = aZ(-10.2)
    const a = sautiller(mamie, leLong('entree', 0.07, fin + 0.02, -0.38), 0.3)
    await attendre(0.6)
    const b = sautiller(plume, leLong('entree', 0.03, fin - 0.04, 0.05), 0.3)
    await Promise.all([a, b])
    suivre = false
  } else if (montre.startsWith('à un carrefour, deux plaques')) {
    const pp = place('carrefour', 'plume'), pm = place('carrefour', 'mamie')
    void voir('carrefour', 1.4)
    await Promise.all([sautiller(plume, [pp.p], 0.25), sautiller(mamie, [pm.p], 0.25)])
    lacets.set(plume, pp.lacet)
    lacets.set(mamie, pm.lacet)
    await attendre(0.4)
  } else if (montre.startsWith('Mamie dit où elle veut aller')) {
    // Les deux paroles sont dans la fiche (le texte entre guillemets) : courte et moyenne, ou longue.
    const q = [...montre.matchAll(/«\s*([^»]+?)\s*»/g)].map((x) => x[1])
    tourner(mamie, plume.racine.position)
    await dire(MAMIE, (VERSION === 'P5' ? q[1] : q[0]) ?? q[0], 'ecouter')
  } else if (montre.startsWith('Plume sent une odeur de mûre')) {
    // D4 : la galerie de gauche, qui monte ; la corde jusqu'au crochet ; la tache violette ; le jour.
    suivre = true
    const a = sautiller(mamie, leLong('sortie', 0.02, 0.9, -0.35, 30), 0.3)
    await attendre(0.6)
    const b = sautiller(plume, leLong('sortie', 0.0, 0.84, 0.05, 30), 0.3)
    await attendre(3.2 / VITE)
    void gens.get('plume')!.vie.jouer('incliner')
    noter('Plume sent une odeur de mûre')
    await Promise.all([a, b])
    suivre = false
    galerie.derouler(1)
    deroule = 1
    galerie.tache(true)
    derouleSuit = false
    await voir('tache', 1.8)
    void gens.get('plume')!.vie.jouer('pencher')
    noter('la tache violette sur la corde, nouée au crochet de sortie')
    await attendre(2.4)
  } else await attendre(1.2)
}
const aZ = (z: number) => { let best = 0, d = Infinity; for (let i = 0; i <= 200; i++) { const e = Math.abs(le_long(CHEMINS.entree, i / 200).p.z - z); if (e < d) { d = e; best = i / 200 } } return best }
async function derouler(): Promise<void> {
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t === 'choix' || w.pas.t === 'geste' || !MOMENTS.has(w.moment.id)) return
    const p = w.pas
    if (p.t === 'dit') await dire(p.qui, p.texte, p.qui === 'plume' ? 'triste' : undefined)
    else if (p.t === 'temps') await temps(w.moment, p.montre)
    else if (p.t === 'defi' && p.defi === 'inscription-de-la-cloche') await lireInscription()
    else if (p.t === 'defi') { await voir('plaques', 1.4); await attendre(0.4) }
    else if (p.t === 'effets') noter(`(effets) ${w.moment.id}`)
    else if (p.t === 'a-ecrire') noter(`(à écrire) ${(p as { quoi?: string }).quoi ?? ''}`)
    etat = step(H, etat, ctx)
  }
}
const jouer = (moment: string) => {
  const a = listActions(H, etat, ctx).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`Le moteur ne propose pas « ${moment} »`)
  etat = begin(H, etat, ctx, a)
  noter(`▶ ${moment}`)
}
const arriver = (vers: string) => { etat = begin(H, etat, ctx, { type: 'aller', vers }); noter(`→ ${etat.lieu} (jour ${etat.jour}, ${etat.moment}) : ${etat.enCours?.moment ?? 'rien en cours'}`) }

// ─── D1 : l'entrée, la cloche, Mamie ─────────────────────────────────────────────────────────────
async function laCloche(): Promise<void> {
  jouer('entree-des-grottes')
  await derouler()
  for (;;) {
    const w = waiting(H, etat, ctx)!
    const pas = w.pas as Geste
    const n = await sonner()
    const attendu = ix.defis.get('inscription-de-la-cloche')!.attendu as { valeur: number }
    const issue = n === attendu.valeur ? 'trois' : n > attendu.valeur ? 'trop' : 'trop-peu'
    if (!pas.issues.some((o) => o.id === issue)) throw new Error(`pas d'issue « ${issue} »`)
    noter(`la cloche a sonné ${n} fois → le moteur répond « ${issue} »`)
    etat = step(H, etat, ctx, issue)
    const o = pas.issues.find((x) => x.id === issue)!
    if (o.aide) {
      // Seul l'écho répond : on attend un peu (la cloche se tait), Plume hausse les épaules ; on recommence.
      noter(`(issue) ${o.montre ?? ''}`)
      await attendre(1.6)
      void gens.get('plume')!.vie.jouer('hausser')
      await attendre(0.8)
      continue
    }
    // Un écho, puis des petits pas : Mamie sort de l'ombre de la bouche.
    noter(`(issue) ${o.montre ?? ''}`)
    await attendre(1.4)
    void voir('bouche', 1.4)
    mamie.racine.position.copy(new Vector3(-0.1, 0, -3.2))
    mamie.racine.visible = true
    lacets.set(mamie, 0)
    await sautiller(mamie, [auSol(-0.2, -2.0), auSol(-0.45, -1.15)], 0.3)
    tourner(mamie, plume.racine.position)
    tourner(plume, mamie.racine.position)
    void gens.get(MAMIE)!.vie.jouer('saluer')
    if (o.dit) await dire(o.dit.qui, o.dit.texte, 'joie')
    else await attendre(1.0)
    break
  }
  await derouler()
}

// ─── D2, D3, D4 : la galerie, le carrefour, la sortie du haut ─────────────────────────────────────
async function laGalerie(): Promise<void> {
  // On entre ensemble dans la bouche, puis le noir.
  const pl = place('bouche', 'plume')
  void voir('bouche', 1.4)
  await Promise.all([sautiller(plume, [pl.p, auSol(0, -2.4)], 0.3), sautiller(mamie, [auSol(-0.2, -2.0), auSol(-0.2, -2.8)], 0.3)])
  await fondu(1)
  arriver('grottes.galerie')
  ambiance('grottes.galerie')
  const a0 = le_long(CHEMINS.entree, 0.03), m0 = le_long(CHEMINS.entree, 0.07)
  plume.racine.position.copy(a0.p); lacets.set(plume, Math.atan2(a0.t.x, a0.t.z))
  mamie.racine.position.copy(m0.p.clone().addScaledVector(m0.droite, -0.38)); lacets.set(mamie, Math.atan2(m0.t.x, m0.t.z))
  galerie.lumiere.cible = plume.racine
  galerie.derouler(0)
  galerie.tache(false)
  suivre = true
  cadrerSuivi(1)
  await fondu(0)
  if (propose('la-galerie')) jouer('la-galerie')
  await derouler()
  // Le carrefour : on touche une plaque ; le moteur juge.
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t !== 'geste') break
    const pas = w.pas as Geste
    noter('le carrefour : sortie, salle')
    const t = await attendreToucher([{ vers: 'case:sortie', objets: ['carrefour#sortie'] }, { vers: 'case:salle', objets: ['carrefour#salle'] }])
    const cas = t.vers.slice(5)
    const issue = issueAt(H, pas, cas)
    noter(`touché : la plaque « ${cas} » → le moteur répond « ${issue} »`)
    etat = step(H, etat, ctx, issue)
    if (pas.issues.find((o) => o.id === issue)?.aide) {
      void gens.get(MAMIE)!.vie.jouer('non')
      await dire(MAMIE, VERSION === 'P5' ? PROPOSE.salleLongue : PROPOSE.salle, 'non')
      continue
    }
    await derouler()
    break
  }
  // Mamie dit au revoir et retourne dans le noir ; Plume sort à la lisière.
  tourner(mamie, plume.racine.position)
  tourner(plume, mamie.racine.position)
  await dire(MAMIE, PROPOSE.revoir, 'saluer')
  const retour = sautiller(mamie, leLong('sortie', 0.88, 0.7, -0.2, 6), 0.3)
  await sautiller(plume, leLong('sortie', 0.86, 1, 0, 6), 0.3)
  await retour
  mamie.racine.visible = false
  await finir()
}
async function finir(): Promise<void> {
  await fondu(1)
  noter(`fin : ${etat.lieu}, corde ${etat.faits['galerie.corde-guide']}, avec ${etat.avec ?? 'personne'}`)
  // Par la lisière, la rive est ; par le sentier, retour au pont (jouer.html garde où l'on en était là-bas).
  if (ENCHAINE) return signalerFin(etat.lieu === 'foret.lisiere' ? { berenice: '1' } : { vers: 'riviere' })
  $('#fin p').textContent = etat.lieu === 'foret.lisiere' ? 'Plume est sortie des grottes, à la lisière de la forêt !' : 'Plume redescend vers la rivière.'
  $('#fin').hidden = false
}

// ─── La partie ─────────────────────────────────────────────────────────────────────────────────────
const VERS_RIVIERE = LIEU_ENTREE.touchables.find((t) => t.vers === 'riviere.rive-ouest')!
async function partie(): Promise<void> {
  ambiance('grottes.entree')
  plume.racine.position.copy(auSol(4.6, 8.4))
  cam.poser(VUES.arrivee)
  await fondu(0)
  arriver('grottes.entree')
  void voir('large', 3.0)
  await sautiller(plume, [auSol(3.4, 5.2), auSol(1.6, 2.4), auSol(0.6, 0.2)], 0.4)
  lacets.set(plume, Math.PI)
  for (;;) {
    const t: Touchable[] = []
    if (propose('entree-des-grottes')) t.push({ vers: 'jouer:entree-des-grottes', objets: ['bouche#entree'] })
    else if (peutAller('grottes.galerie')) t.push({ vers: 'aller:grottes.galerie', objets: ['bouche#entree'] })
    t.push({ vers: 'aller:riviere.rive-ouest', zones: VERS_RIVIERE.zones as Touchable['zones'] })
    void voir('large', 1.4)
    noter(`l'entrée : ${t.map((x) => x.vers).join(', ')}`)
    const attente = attendreToucher(t)
    relancer(attente, [{ apres: DELAIS[0], dire: () => dire('plume', t[0].vers.startsWith('jouer:') ? PROPOSE.ouverture : PROPOSE.mamieAttend) }], () => !$('#bulle').hidden || trajets.size > 0 || noir > 0.05)
    const v = (await attente).vers
    if (v === 'jouer:entree-des-grottes') await laCloche()
    else if (v === 'aller:grottes.galerie') return laGalerie()
    else {
      await sautiller(plume, VERS_RIVIERE.chemin!.map(([x, z]) => auSol(x, z)), 0.4)
      arriver('riviere.rive-ouest')
      etat = sansMontrer(etat)
      return finir()
    }
  }
}

// ─── Toucher ─────────────────────────────────────────────────────────────────────────────────────
// Les farces (lot F4, src/farces.ts) : seulement à l'entrée, au jour (aucune dans la galerie : le noir) ; le verrou
// commun : jamais pendant une réplique, un défi (l'inscription), la cloche tenue, quand on marche, ni dans le noir.
const farcesLibres = () => farcesOuvertes({ parle: !!voix.parle, defi: !$('#lecture-pres').hidden || !$('#fin').hidden, geste: trajets.size > 0 || !!sonnerie, noir, ailleurs: ici !== 'grottes.entree' })
let appui: { x: number; y: number } | null = null
const versRayon = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera) }
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  versRayon(e)
  const n = !!nav.survoler(pret && touche ? rayon : null)
  const c = !!sonnerie && rayon.intersectObject(zoneCorde, false).length > 0
  const f = entree.farces.survoler(!n && !c && farcesLibres() ? rayon : null)
  canvas.style.cursor = n || f ? 'pointer' : c ? 'grab' : ''
})
canvas.addEventListener('pointerleave', () => { nav.survoler(null); entree.farces.survoler(null); canvas.style.cursor = '' })
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
  versRayon(e)
  // L'utile d'abord (ce que l'histoire attend) ; la farce seulement si le doigt n'a rien trouvé.
  const t = pret && touche ? nav.toucher(rayon) : null
  if (t) return touche!(t)
  const fa = farcesLibres() ? entree.farces.toucher(rayon) : null
  if (fa) noter(`farce : ${fa}`)
})
$('#rejouer').onclick = () => location.reload()
$('#recommencer').onclick = () => location.reload()
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── L'image ─────────────────────────────────────────────────────────────────────────────────────
const tete = (b: Personnage) => b.versMonde(b.position('head'))
/** La caméra de la galerie : derrière Plume, un peu au-dessus, le regard devant elle. */
function cadrerSuivi(k: number): void {
  const p = plume.racine.position, l = plume.racine.rotation.y
  const d = new Vector3(Math.sin(l), 0, Math.cos(l))
  const o = p.clone().addScaledVector(d, -2.1).setY(p.y + 1.45)
  const c = p.clone().addScaledVector(d, 2.2).setY(p.y + 0.6)
  const v = cam.vue()
  const a = new Vector3().fromArray(v).lerp(o, k), b = new Vector3().fromArray(v, 3).lerp(c, k)
  R.cadrer([a.x, a.y, a.z, b.x, b.y, b.z])
}
function image(dt: number): void {
  horloge += dt
  const prets = attentes.filter((a) => horloge >= a.fin)
  attentes = attentes.filter((a) => horloge < a.fin)
  for (const a of prets) a.tenir()
  voix.image(dt)
  cam.image(dt)
  for (const [b, tr] of trajets) {
    tr.t += dt
    const a = tr.s.a(tr.t)
    b.racine.position.copy(a.pos)
    lacets.set(b, a.lacet)
    if (a.fini) { trajets.delete(b); tr.tenir() }
  }
  if (derouleSuit) {
    const m = mamie.racine.position
    let best = 0, d = Infinity
    CORDE.forEach((c, k) => { const e = c.distanceToSquared(m); if (e < d) { d = e; best = k } })
    const k = best / (CORDE.length - 1)
    if (k > deroule) { deroule = k; galerie.derouler(k) }
  }
  const parle = voix.parle?.qui
  for (const [id, g] of gens) {
    if (!g.b.racine.visible) continue
    g.vie.image(dt)
    const l = lacets.get(g.b)
    if (l !== undefined) g.b.racine.rotation.y = l
    g.b.racine.updateMatrixWorld(true)
    const autre = parle && parle !== id && gens.get(parle)?.b.racine.visible ? tete(gens.get(parle)!.b) : null
    const regard = id === 'plume' ? autre ?? (mamie.racine.visible ? tete(mamie) : R.camera.position) : autre ?? tete(plume)
    const tr = trajets.get(g.b)
    vivre(g.b, g.vie, { t: horloge, regard, ecoute: !!parle, humeur: { content: id === MAMIE ? 0.8 : 0.5 }, bouche: voix.bouche(id, g.b.fiche.parole?.rythme, Personnage.parole), plus: tr ? [{ nom: 'accroupir', u: tr.s.a(tr.t).accroupi }] : [] })
  }
  if (suivre) cadrerSuivi(Math.min(1, dt * 2.5))
  if (ici === 'grottes.entree') entree.image(horloge, dt)
  else galerie.image(horloge, dt)
  nav.image(horloge)
  noir += Math.sign(noirVise - noir) * Math.min(Math.abs(noirVise - noir), dt / 0.7)
  $('#fondu').style.opacity = String(noir)
  if (noirTenir && noir === noirVise) { const t = noirTenir; noirTenir = null; t() }
}
let avant = performance.now()
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(Math.max((now - avant) / 1000, 0), 0.2)
  avant = now
  image(dt * VITE)
  R.renderer.render(R.monde, R.camera)
})
await departDonne()
void partie()

// Pour le robot (outils/jouer-grottes.cjs) : ce que la page montre, et où toucher à l'écran.
declare global { interface Window { grottes: unknown } }
window.grottes = {
  etat: () => ({
    ici, lieu: etat.lieu, jour: etat.jour, moment: etat.moment, pret, ouverts: nav.ouverts.map((t) => t.vers), avec: etat.avec ?? null,
    corde: etat.faits['galerie.corde-guide'], deroule, coups, sonne: !!sonnerie, rouleau: M('rouleau').racine.visible, mamie: mamie.racine.visible,
    sait: [...etat.sait], joues: { ...etat.joues }, enCours: etat.enCours?.moment ?? null, lecture: !$('#lecture-pres').hidden,
    bulle: $('#bulle').hidden ? null : $('#dit').textContent, fin: !$('#fin').hidden, noir, journal: [...journal],
    evenements: etat.journal.flatMap((j) => j.evenements.map((v) => v.id)),
  }),
  ou: (vers: string) => nav.ecran(vers, R.camera, canvas),
  /** Où est la corde de la cloche à l'écran (pour l'appui tenu du robot). */
  ouCorde: () => {
    const p = new Box3().setFromObject(zoneCorde).getCenter(new Vector3()).project(R.camera)
    const r = canvas.getBoundingClientRect()
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height, dedans: Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1 }
  },
  attendu: () => (ix.defis.get('inscription-de-la-cloche')!.attendu as { valeur: number }).valeur,
  bonne: () => (ix.defis.get('plaques-du-carrefour')!.attendu as { bon: string }).bon,
  /** Les farces de l'entrée (lot F4) : pour outils/farces-robot.cjs. */
  ...pourLeRobot(() => entree.farces, R.camera, canvas, () => T.meubles, farcesLibres),
  figer: () => R.renderer.setAnimationLoop(null),
}
