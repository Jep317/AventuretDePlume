// Le bateau des loutres, JOUABLE, branché sur le moteur (src/adventure/histoire/pont.ts, solution E ; lot JE de la rive
// est, 21/12). Deux lieux du lot RP montés par littoral-monde.ts, un groupe chacun :
//   E1 le ponton du port (port.ponton), le matin, marée BASSE : le bateau posé sur le sable, l'échelle découverte. La
//      scène commence d'elle-même : Ondine veut partir tout de suite, Perle dit pourquoi on ne peut pas (pas assez
//      d'eau) et quoi faire : lire le panneau. L'enfant touche le panneau (une relance s'il ne fait rien) ;
//   E2 le panneau des marées, lu de près (défi panneau-des-marees, P1/P3/P5), puis la PANCARTE « Prochain départ », un
//      cadran en carton (Jérémie, 23/12 : « en quoi bouger les aiguilles change le temps ? ») : l'enfant y met l'heure du
//      départ (geste commun aiguilles.ts), il ne change pas le temps ; le MOTEUR juge l'heure (issueForValue). Une autre
//      heure : Perle montre l'eau trop basse et renvoie au panneau, on reste au même geste ; 4 heures : on s'assoit et on
//      attend, le soleil avance, la mer monte (la marée de eau.ts), le bateau se met à flot ; la pancarte, elle, ne bouge pas ;
//   E3 qui conduit : Ondine ou Perle (les boutons des fiches, ou toucher l'une des deux ; survoler un bouton éclaire la
//      loutre, au téléphone elles s'éclairent l'une après l'autre) ; la conductrice monte à la barre (geste commun
//      tenir), Plume à l'avant ; l'autre reste sur le ponton ;
//   E4 la traversée : l'autre détache la corde et le bateau part tout seul (Jérémie, 23/12 : « pourquoi cliquer pour
//      partir ? ») ; Ondine file vite et penche, Perle va doucement ;
//   E5 la crique de la plage est : le bateau accoste au débarcadère (la courbe d'accostage du lot RP), Plume saute sur
//      les planches et les suit jusqu'au sable, à pied sec ; la première fois, le sentier monte vers la lisière et la halte (moteur RM) : la page s'arrête là (la halte
//      est la page du lot JR).
// La page ne décide rien : ce qui se touche est ce que le moteur propose ; rien ne désigne la réponse (au doigt rien ne
// brille ; à la souris, ce qu'on survole s'éclaire un peu ; le cadran de l'horloge à peine).
import { designer, relier } from './liens-boutons'
import { mainApres } from './la-main'
import { SonDesLieux } from './ambiance-lieux'
import { Color, Fog, Group, Raycaster, Vector2, Vector3, type DirectionalLight, type Object3D, type PerspectiveCamera } from 'three'
import { begin, listActions, play, start, step, waiting } from '../../../src/adventure/noyau/actions'
import { indexOf, newGame } from '../../../src/adventure/noyau/etat'
import { search } from '../../../src/adventure/noyau/explorer'
import { issueForValue, type Geste } from '../../../src/adventure/noyau/gestes'
import { textToShow } from '../../../src/adventure/noyau/textes'
import { upToTranche } from '../../../src/adventure/noyau/tranche'
import type { Contexte, Etat, Moment } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { AVENTURE } from '../../../src/adventure/histoire'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { depart as departDonne, ENCHAINE, signalerFin } from './enchaine'
import { souvenirs } from './souvenirs'
import { lisse } from './gestes'
import { Lecture, ecrire, vueDePres, type Style } from './lire'
import { farcesOuvertes, jouerSon, pourLeRobot, type Son } from './farces'
import { PROPOSER as BAIN } from './heure-du-bain.textes'
import { jeuDemande, jouerAPart } from './jeux-a-part'
import { peutProposer, proposer } from './proposer'
import { maree, monterPlage, monterPonton } from './littoral-monde'
import { hauteurPlage } from './littoral-relief'
import { Navigation, auDoigt, jalonner, lireLieu, type DeclLieu, type ObjetLieu, type Touchable } from './navigation'
import { Personnage } from './personnage'
import { octets, rendu } from './rendu'
import { Tenir } from './tenir'
import type { Ressources, Tableau } from './tableau'
import { avance, enRoute, type Trajet } from './envolee'
import { Vivant, vivre } from './vie'
import { Voix } from './voix'
import LIEU_PONTON from '../scene/ponton.lieu.json'
import LIEU_PLAGE from '../scene/plage.lieu.json'
import { Passage } from './bateau-papier'
import { Sauts } from './dauphin'
import { AIDE_HEURE, COMMENT_REGLER, ON_ATTEND, PANCARTE, QUI_CONDUIT } from './bateau.textes'
import { Corde, poteauDe } from './corde'
import { EAU_HAUTE } from './littoral-relief'
import { DELAIS, relancer } from './relance'
import './page.css'
import './tri.css'
import './arrivee.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{plume,ondine,perle}/{plume,ondine,perle}.glb', '../modele/objets/{bateau_loutres,village_arbre,hutte_sapin,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_fleurs}.glb', '../modele/objets/{ponton,plage,port}_*.glb', '../modele/objets/quai_{bitte,reverbere,casier_homard,tonneau,filet,bouee,seau_canne,banc,pot_fleurs,corde,barque,bouee_eau,voilier,phare,ilot,nuage,mouette_loin,bout,banc_capitaine}.glb', '../modele/objets/nature_{crabe,algues,coquillage,coquillage_valve}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,ondine,perle}/{plume,ondine,perle}.png', '../modele/objets/{bateau_loutres,village_arbre,hutte_sapin,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_fleurs}.png', '../modele/objets/{ponton,plage,port}_*.png', '../modele/objets/quai_{bitte,reverbere,casier_homard,tonneau,filet,bouee,seau_canne,banc,pot_fleurs,corde,barque,bouee_eau,voilier,phare,ilot,nuage,mouette_loin,bout,banc_capitaine}.png', '../modele/objets/nature_{crabe,algues,coquillage,coquillage_valve}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,ondine,perle}/{plume,ondine,perle}.json', '../modele/objets/{bateau_loutres,village_arbre,hutte_sapin,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_fleurs}.json', '../modele/objets/{ponton,plage,port}_*.json', '../modele/objets/quai_{bitte,reverbere,casier_homard,tonneau,filet,bouee,seau_canne,banc,pot_fleurs,corde,barque,bouee_eau,voilier,phare,ilot,nuage,mouette_loin,bout,banc_capitaine}.json', '../modele/objets/nature_{crabe,algues,coquillage,coquillage_valve}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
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

// ─── Le moteur : une partie menée jusqu'au lendemain matin de la fin du prologue, sur le quai du port ───────────
const H = upToTranche(AVENTURE, 3)
const ix = indexOf(H)
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
function partieAuPort(): Etat {
  let e = start(H, newGame(H, 'owl', 7), ctx)
  for (const a of search(H, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 3 }) ?? []) e = play(H, e, ctx, a)
  // Le prologue finit le soir : le lendemain matin, la marée est basse au ponton.
  if (e.moment !== 'matin') e = play(H, e, ctx, { type: 'dormir' })
  for (const v of ['village.place', 'port.quai']) if (e.lieu !== v) e = play(H, e, ctx, { type: 'aller', vers: v })
  return e
}
let etat: Etat = partieAuPort()
/** La partie telle que la page la fabrique : ce qui change ensuite, c'est l'enfant (src/souvenirs.ts). */
const DEPART = etat
const journal: string[] = []
function noter(s: string): void { journal.push(s); $('#journal').textContent = journal.slice(-18).join('\n') }
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? (id === 'plume' ? 'Plume' : id)
const propose = (m: string) => listActions(H, etat, ctx).some((a) => a.type === 'jouer' && a.moment === m)

// ─── Les deux lieux du lot RP ; Ondine et Perle sur le ponton ────────────────────────────────────────────
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 30, 190)
R.camera.far = 320
R.camera.fov = 45
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 30
const soleil = R.monde.children.find((o) => (o as DirectionalLight).isDirectionalLight && o.castShadow) as DirectionalLight
const PLACES_LOUTRES = { ondine: [1.9, 0.4, 2.6], perle: [3.05, 0.4, -2.6] } as const
const ponton = await monterPonton(R, res, png, {
  pancarte: true,
  personnages: Object.entries(PLACES_LOUTRES).map(([id, [x, z, l]]) => ({ id, modele: id, en: [x, z] as [number, number], lacet: l })),
})
const plage = await monterPlage(R, res, png)
const cam = new Camera(R)
cam.ouvrir(null)
type Cle = 'port.ponton' | 'foret.plage-est'
const MONDES = { 'port.ponton': ponton, 'foret.plage-est': plage } as const
const PM = (id: string) => ponton.T.meubles.get(id)!
const bateau = PM('bateau')
// Le bateau de la crique (celui du lot RP) ne se montre pas : il calcule l'accostage, le bateau du ponton (avec ceux qui
// sont à bord) le suit (un seul bateau à l'écran, d'un lieu à l'autre).
const bateauCrique = plage.T.meubles.get('bateau')!
bateauCrique.racine.traverse((o) => o.layers.set(1))
plage.T.persos.get('plume')!.racine.visible = false

// ─── Les gens ────────────────────────────────────────────────────────────────────────────────────────────
const gens = new Map<string, { b: Personnage; vie: Vivant }>()
let graine = 41
for (const [id, b] of ponton.T.persos) gens.set(id, { b, vie: new Vivant(b, { graine: graine++, calme: 7 }) })
const B = (id: string) => gens.get(id)!.b
const plume = B('plume')
plume.racine.visible = false
const lacets = new Map<Personnage, number>()
const humeurs = new Map<string, Record<string, number>>([['ondine', { content: 0.8 }], ['perle', { content: 0.4 }]])
/** Qui est à bord : sa place dans le repère du bateau et son lacet par rapport à lui. */
const aBord = new Map<Personnage, { local: Vector3; lacet: number }>()
function monterABord(b: Personnage, enBateau: [number, number], lacet: number): void {
  bateau.racine.updateMatrixWorld(true)
  const haut = bateau.appui().hauteur
  const w = new Vector3(enBateau[0], 0, enBateau[1]).applyQuaternion(bateau.tour).add(bateau.position)
  w.y = bateau.position.y + haut
  b.racine.position.copy(w)
  aBord.set(b, { local: bateau.racine.worldToLocal(w.clone()), lacet })
  lacets.delete(b)
}
function suivreLeBateau(): void {
  bateau.racine.updateMatrixWorld(true)
  for (const [b, p] of aBord) {
    b.racine.position.copy(p.local).applyMatrix4(bateau.racine.matrixWorld)
    lacets.set(b, bateau.racine.rotation.y + p.lacet)
  }
}
/** La barre : la main gauche de la conductrice y reste (geste commun tenir), réglé une fois à sa place de barreuse. */
let barre: Tenir | null = null
function prendreLaBarre(id: string): void {
  const pl = bateau.fiche.places!.barreur
  monterABord(B(id), pl.en, pl.lacet)
  suivreLeBateau()
  B(id).racine.rotation.y = lacets.get(B(id))!
  B(id).racine.updateMatrixWorld(true)
  const T = ponton.T
  barre = new Tenir({ ...T, def: { ...T.def, geste: { qui: id, fait: 'tenir', objet: 'bateau', main: 'L' } }, persos: T.persos, meubles: T.meubles } as unknown as Tableau)
}

// ─── Les lieux : un groupe, ce qui se touche, le sol ──────────────────────────────────────────────────────
const LIEUX: Record<Cle, { groupe: Group; decl: DeclLieu; sol(x: number, z: number): number; objet(nom: string): ObjetLieu | undefined }> = {
  // Le quai et le ponton sont à y = 0 (le dessus des planches) là où l'on marche.
  'port.ponton': { groupe: ponton.groupe, decl: lireLieu(LIEU_PONTON), sol: () => 0, objet: (nom) => objetDe(ponton.T, nom) },
  'foret.plage-est': { groupe: plage.groupe, decl: lireLieu(LIEU_PLAGE), sol: solPlage, objet: (nom) => objetDe(plage.T, nom) },
}
/** Le sol de la crique : les planches du débarcadère, puis le sable. */
function solPlage(x: number, z: number): number {
  const d = plage.T.meubles.get('debarcadere')!, p = d.racine.worldToLocal(new Vector3(x, 0, z)), a = d.fiche.appuis![0]
  const dessus = Math.abs(p.x - a.centre![0]) < a.largeur / 2 + 0.05 && Math.abs(p.z - a.centre![1]) < a.profondeur / 2 + 0.05
  return dessus ? d.position.y + a.hauteur : hauteurPlage(x, z)
}
function objetDe(T: Tableau, nom: string): ObjetLieu | undefined {
  if (nom.startsWith('perso:')) { const p = gens.get(nom.slice(6)); return p && { racine: p.b.racine } }
  if (nom === 'bateau') return { racine: bateau.racine }
  const o = T.meubles.get(nom) ?? T.objets.get(nom)
  return o && { racine: o.racine, zones: o.fiche.zones }
}
let ici: Cle = 'port.ponton'
function ambiance(cle: Cle): void {
  for (const [k, l] of Object.entries(LIEUX)) l.groupe.visible = k === cle
  soleil.position.set(-5, 10, 7)
  Object.assign(soleil.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 })
  soleil.shadow.camera.updateProjectionMatrix()
  ici = cle
}
/** Fait venir quelqu'un (ou le bateau) dans le groupe d'un lieu. */
function amener(o: Object3D, cle: Cle): void { LIEUX[cle].groupe.add(o) }

// ─── L'heure et la marée (eau.ts) ──────────────────────────────────────────────────────────────────────
let heure = 10.5
function mettreHeure(h: number): void {
  heure = h
  ponton.niveau = plage.niveau = maree.niveau(h)
}
mettreHeure(10.5)

// ─── Le panneau des marées (texte des fiches) ; la pancarte « Prochain départ » ────────────────────────────────────
const IMPRIMERIE: Style = { matiere: 'papier', ecriture: 'imprimerie' }
const textePanneau = () => (textToShow(H, etat, 'panneau-des-marees', VERSION) ?? textToShow(H, etat, 'panneau-des-marees', 'P1'))?.texte ?? ''
ecrire(R.renderer, ponton.panneau, 'tableau', textePanneau(), IMPRIMERIE, 4)
const A = ponton.aiguilles
ecrire(R.renderer, ponton.horloge, 'titre', PANCARTE.titre, IMPRIMERIE, 1)
A.regler(0)          // les deux aiguilles en haut : rien n'est encore annoncé

// ─── L'amarre : du bateau à la bitte ; celle qui reste au ponton la détache ───────────────────────────────
const PIED_CORDE = new Vector3(3.62, 0.03, 0.42)
let detachee = 0
const amarre = new Corde(() => bateau.priseMonde('amarre').centre.clone().lerp(PIED_CORDE, detachee), poteauDe(PM('bitte')), { sol: 0, rouleau: [3.55, 0.2], eau: EAU_HAUTE, bord: 0.7 })
amarre.noeud = { tours: 2, croise: 1, serre: 0.4 }
ponton.groupe.add(amarre.mesh)

// ─── La voix, les bulles ────────────────────────────────────────────────────────────────────────────────
const voix = new Voix({
  reglages: { plume: { pitch: 1.1, rate: 1 }, ondine: { pitch: 0.85, rate: 0.95 }, perle: { pitch: 1.0, rate: 0.88 } },
  muet: params.has('muet'), permis: (t, ens) => mayBeSpoken(H, t, ens), rythme: (qui) => gens.get(qui)?.b.fiche.parole?.rythme ?? 1,
})
function bulle(qui: string | null, texte = ''): void {
  $('#bulle').hidden = !qui
  if (!qui) return
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
}
let bulles = 0
async function dire(qui: string, texte: string, consigne = false, geste?: string): Promise<void> {
  if (voix.occupee && !(await voix.place())) return
  const moi = ++bulles
  bulle(qui, texte)
  noter(`${nomDe(qui)} : ${texte}`)
  if (voix.saute(qui, texte, consigne)) return bulle(null)          // l'enfant est passé à la suite
  const g = gens.get(qui)
  if (g && !g.vie.occupe()) void g.vie.jouer(geste ?? 'saluer', 0.7)
  await voix.dire(qui, texte, { consigne })
  await attendre(0.25)
  if (moi === bulles) bulle(null)      // coupée par une réplique suivante : la bulle est à elle
}

// ─── Le temps de la page, les sauts, le fondu ────────────────────────────────────────────────────────────
let horloge = 0
let attentes: { fin: number; tenir: () => void }[] = []
const attendre = (s: number) => new Promise<void>((tenir) => attentes.push({ fin: horloge + s, tenir }))
const trajets = new Map<Personnage, { s: Trajet; t: number; tenir: () => void }>()
function sautiller(b: Personnage, pts: Vector3[], pas = 0.4): Promise<void> {
  aBord.delete(b)
  const j = jalonner([b.racine.position.clone(), ...pts], pas)
  return new Promise((tenir) => trajets.set(b, { s: enRoute(j, b, [...gens.values()].find((g) => g.b === b)!.vie, { vole: b === plume }), t: 0, tenir }))
}
const auSol = (x: number, z: number) => new Vector3(x, LIEUX[ici].sol(x, z), z)
const tourner = (b: Personnage, vers: Vector3) => lacets.set(b, Math.atan2(vers.x - b.racine.position.x, vers.z - b.racine.position.z))
let noir = 1, noirVise = 1, noirTenir: (() => void) | null = null
const fondu = (vers: number) => new Promise<void>((r) => { noirVise = vers; noirTenir = r })
const inter = document.createElement('p')
inter.hidden = true
Object.assign(inter.style, { position: 'fixed', left: '0', right: '0', top: '42%', margin: '0', textAlign: 'center', color: '#FFF6E5', fontSize: 'clamp(24px, 5vh, 40px)', fontFamily: 'Andika, sans-serif', zIndex: '6', pointerEvents: 'none' })
document.body.append(inter)
async function intertitre(texte: string): Promise<void> {
  inter.textContent = texte
  inter.hidden = false
  noter(`(${texte})`)
  await attendre(2.2)
  inter.hidden = true
}
/** Une tâche menée image par image (la mer qui monte, le bateau qui part), u de 0 à 1. */
let taches: { t: number; d: number; f: (u: number) => void; tenir: () => void }[] = []
const pendant = (d: number, f: (u: number) => void) => new Promise<void>((tenir) => taches.push({ t: 0, d, f, tenir }))

// ─── Les vues ──────────────────────────────────────────────────────────────────────────────────────────
const VUES: Record<string, number[]> = {
  // Le ponton (lot RP) : on arrive par le quai de bois, à gauche (`venue` le montre avec Plume qui en vient).
  // On attend au bord du ponton : Plume assise, le bateau, la mer et la pancarte.
  attente: [4.6, 2.0, 7.2, 0.9, -0.3, 0.2],
  large: [6.3, 2.7, 7.6, -0.1, -0.38, -0.1],
  venue: [4.6, 2.0, 6.8, -1.6, 0, 2.0],
  arrivee: [3.6, 1.9, 5.6, -0.4, 0.1, 0.4],
  // Plus de côté (contrôle des cadrages, 22/12) : de face, Ondine et Perle cachaient Plume venue près d'elles.
  loutres: [4.0, 1.6, 2.6, 2.0, 0.35, 0.5],
  // Perle qui parle, et le bateau posé sur le sable à ses pieds.
  eau: [5.6, 1.55, 5.0, 2.3, 0.0, 0.2],
  echelle: [4.3, 0.55, 3.1, 2.7, -0.75, 0.4],
  // Le bateau qui part, la marée haute (le large à droite).
  depart: [-0.6, 2.4, 6.2, 4.0, -0.2, 0.4],
  // … puis on se tourne avec lui vers le large : le phare sur son îlot, à droite.
  large_phare: [6.0, 1.7, 8.3, 13.6, 0.75, 7.9],
  // Perle, restée au bout du ponton, regarde le bateau filer.
  perle: [5.3, 1.15, 2.3, 3.45, 0.45, 0.0],
  // La crique (lot RP).
  'c-mer': [1.2, 2.6, 9.5, -0.6, -0.2, -3.2],
  'c-debarcadere': [1.0, 1.15, 2.2, -1.9, -0.05, -0.9],
  'c-chemin': [-1.0, 1.3, 0.6, 1.7, 0.3, -5.6],
}
const voir = (v: string | number[], duree = 1.4) => cam.aller(typeof v === 'string' ? VUES[v] : v, duree / VITE, { brute: true })
const vueHorloge = () => vueDePres(ponton.horloge, 'pancarte', R.camera as PerspectiveCamera, 1.25)

// ─── Ce qui se touche ──────────────────────────────────────────────────────────────────────────────────
const nav = new Navigation()
R.monde.add(nav.groupe)
let touche: ((t: Touchable) => void) | null = null
let pret = false
function attendreToucher(touchables: Touchable[]): Promise<Touchable> {
  const d = LIEUX[ici].decl
  nav.montrer({ ...d, touchables }, new Set(touchables.map((t) => t.vers)), LIEUX[ici].objet)
  pret = true
  return new Promise((r) => (touche = (t) => { nav.cacher(); pret = false; touche = null; $('#choix').hidden = true; designer([]); r(t) }))
}

// ─── Lire de près (le panneau des marées) ───────────────────────────────────────────────────────────────
const lecture = new Lecture(cam, { boite: $('#lecture-pres'), texte: $('#ecrit') })
let aLu: (() => void) | null = null
$('#j-ai-lu').onclick = () => { voix.couper(); const f = aLu; aLu = null; f?.() }
$('#lire-ensemble').onclick = () => { voix.couper(); void voix.dire('plume', textePanneau(), { lireEnsemble: true }) }
async function lirePanneau(): Promise<void> {
  await lecture.approcher(ponton.panneau, 'tableau', textePanneau(), IMPRIMERIE, 1.4 / VITE)
  await new Promise<void>((r) => (aLu = r))
  noter('l\'enfant a lu : le panneau des marées')
  await lecture.revenir(1.1 / VITE)
}
// Relire le panneau quand on veut, pendant qu'on règle l'horloge.
const relire = document.createElement('button')
relire.id = 'relire'
relire.hidden = true
relire.textContent = '📜 Le panneau'
Object.assign(relire.style, { position: 'fixed', left: 'max(12px, env(safe-area-inset-left))', top: '64px', zIndex: '6', fontSize: '17px' })
document.body.append(relire)

// ─── E2 : tourner les aiguilles ; le moteur juge l'heure ────────────────────────────────────────────────
let lacher: (() => void) | null = null
/** L'heure de la pancarte quand le geste s'est ouvert : dès que l'enfant l'a changée (juste ou non), le bouton bat. */
let heureDeDepart = ''
let voila: (() => void) | null = null
$('#voila').onclick = () => { const f = voila; voila = null; f?.() }
async function mettreLHeure(w: { moment: Moment; pas: Geste }): Promise<void> {
  const regler = voix.consigne ?? COMMENT_REGLER          // « Règle la pancarte… » (les fiches), redite s'il ne fait rien
  for (let essai = 1; ; essai++) {
    await voir(vueHorloge(), 1.4)
    lacher = A.saisir(canvas, R.camera as PerspectiveCamera, R.orbit)
    heureDeDepart = A.valeur(true)
    $('#voila').hidden = false
    relire.hidden = false
    relire.onclick = () => { if (!aLu && voila) { const v = voila; voila = null; lacher?.(); $('#voila').hidden = true; void lirePanneau().then(() => { void voir(vueHorloge(), 1.0); lacher = A.saisir(canvas, R.camera as PerspectiveCamera, R.orbit); $('#voila').hidden = false; voila = v }) } }
    const regle = new Promise<void>((r) => (voila = r))
    relancer(regle, [
      { apres: DELAIS[0], dire: () => dire(COMMENT_REGLER.qui, COMMENT_REGLER.texte, true) },
      { apres: DELAIS[1], dire: () => dire(regler.qui, regler.texte, true) },
    ], () => !!voix.parle || !$('#lecture-pres').hidden)
    await regle
    voix.couper()
    lacher?.(); lacher = null
    $('#voila').hidden = true
    relire.hidden = true
    const valeur = A.valeur(true)
    const issue = issueForValue(H, w.pas, valeur)
    noter(`la pancarte annonce ${valeur} → le moteur répond « ${issue} »`)
    etat = step(H, etat, ctx, issue)
    const o = w.pas.issues.find((x) => x.id === issue)!
    if (!o.aide) return
    // Une autre heure : Perle montre l'eau trop basse et renvoie au panneau ; on reste au même geste.
    void voir('eau', 1.6)
    tourner(B('perle'), new Vector3(2.7, -0.8, 1.2))
    void gens.get('perle')!.vie.jouer('montrerR')
    humeurs.set('perle', { content: 0.3 })
    await attendre(0.8)
    if (o.dit) await dire(o.dit.qui, o.dit.texte, true, 'non')
    // Il se trompe encore : comment se lit l'heure (la méthode, jamais l'heure à mettre).
    if (essai > 1) await dire(AIDE_HEURE.qui, AIDE_HEURE.texte, true)
  }
}

// ─── Les moments des fiches, pas à pas ───────────────────────────────────────────────────────────────────
async function temps(m: Moment, montre: string): Promise<void> {
  noter(`(temps) ${montre}`)
  if (montre.startsWith('Ondine veut partir')) {
    // Ondine court au bord du ponton, devant le bateau posé sur le sable, et trépigne ; Perle la retient.
    void voir('loutres', 1.6)
    await sautiller(B('ondine'), [auSol(2.3, 0.5)], 0.35)
    tourner(B('ondine'), bateau.racine.position)
    void gens.get('ondine')!.vie.jouer('trepigner')
    await attendre(1.4)
    tourner(B('ondine'), B('perle').racine.position)
  } else if (montre.startsWith('traversée')) {
    traversee(montre.includes('rapide'))
    await attendre(1.6)
  } else if (montre.startsWith('du ponton, Perle regarde')) {
    await perleRegarde()
  } else if (montre.startsWith('un dauphin saute')) {
    await unDauphin()
  } else if (montre.startsWith('le bateau accoste')) {
    await accostage()
  } else if (montre.startsWith('de la crique, un sentier monte')) {
    // Le sentier de la crique (plage.lieu.json), jusqu'à la lisière : la suite est la halte (page du lot JR).
    void voir('c-chemin', 2.0)
    const ch = LIEUX['foret.plage-est'].decl.touchables.find((t) => t.vers === 'foret.lisiere')!.chemin!
    await sautiller(plume, ch.map(([x, z]) => auSol(x, z)), 0.4)
  } else await attendre(1.2)
}
/** L'enfant touche le panneau que Perle lui dit de lire ; toucher une loutre, ou ne rien faire : la consigne est redite. */
async function toucherLePanneau(): Promise<void> {
  const redire = async () => { const c = voix.consigne; if (c) await dire(c.qui, c.texte, true) }
  for (;;) {
    const t = attendreToucher([{ vers: 'lire:panneau', objets: ['panneau'] }, { vers: 'parler:loutres', objets: ['perso:perle', 'perso:ondine'] }])
    relancer(t, DELAIS.map((apres) => ({ apres, dire: redire })), () => !!voix.parle)
    const vers = (await t).vers
    voix.couper()
    if (vers === 'lire:panneau') return
    voix.libre(redire())
  }
}
/** Plus que des paroles avant que le moteur attende l'enfant ? Elles se disent pendant qu'il a la main (src/la-main.ts). */
const laMain = () => mainApres(H, etat, ctx)
async function derouler(): Promise<void> {
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t === 'choix' || w.pas.t === 'geste') return
    // La halte (rive est) est la page du lot JR : on s'arrête à son seuil.
    if (w.moment.lieu === 'riviere.rive-est') return
    const p = w.pas
    if (p.t === 'dit') {
      const refus = p.qui === 'perle' && !p.consigne
      if (refus) { void voir('eau', 1.6); tourner(B('perle'), new Vector3(2.7, -0.8, 1.2)) }
      else if (p.consigne) { void voir('arrivee', 1.6); tourner(B('perle'), plume.racine.position) }
      const d = dire(p.qui, p.texte, !!p.consigne, refus ? 'non' : p.consigne ? 'montrerR' : undefined)
      // « Lis le panneau » : l'enfant a déjà la main, comme avant un geste.
      if (laMain() || waiting(H, step(H, etat, ctx), ctx)?.pas.t === 'defi') voix.libre(d)
      else await d
    }
    else if (p.t === 'temps') await temps(w.moment, p.montre)
    else if (p.t === 'defi') { await toucherLePanneau(); await lirePanneau() }
    else if (p.t === 'effets') noter(`(effets) ${w.moment.id}`)
    etat = step(H, etat, ctx)
  }
}
const jouer = (moment: string) => {
  const a = listActions(H, etat, ctx).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`Le moteur ne propose pas « ${moment} »`)
  etat = begin(H, etat, ctx, a)
  noter(`▶ ${moment}`)
}
const arriver = async (vers: string) => { etat = begin(H, etat, ctx, { type: 'aller', vers }); noter(`→ ${etat.lieu} (jour ${etat.jour}, ${etat.moment}) : ${etat.enCours?.moment ?? 'rien en cours'}`); await derouler() }

// ─── E1-E2 : le ponton à marée basse ; le panneau, l'horloge ; la mer monte ──────────────────────────────
async function auPonton(): Promise<void> {
  ambiance('port.ponton')
  mettreSoleil(0)
  // Plume arrive par le quai (le chemin de la déclaration du ponton, à l'envers).
  const ch = LIEUX['port.ponton'].decl.touchables.find((t) => t.vers === 'port.quai')!.chemin!
  plume.racine.position.copy(auSol(...ch[ch.length - 1]))
  plume.racine.visible = true
  cam.poser(VUES.venue, true)
  await fondu(0)
  void voir('arrivee', 3.2)
  await sautiller(plume, [...ch].reverse().slice(1).map(([x, z]) => auSol(x, z)).concat([auSol(0.4, 0.15), auSol(...DEVANT)]), 0.4)
  lacets.set(plume, 0.9)
  await arriver('port.ponton')
  // La scène commence d'elle-même : les loutres disent ce qui se passe et quoi faire.
  tourner(plume, B('perle').racine.position)
  jouer('au-ponton')
  await derouler()
  const w = waiting(H, etat, ctx)!
  if (w.pas.t !== 'geste') throw new Error('le ponton : on attendait la pancarte')
  // Plume est à côté de la pancarte (devant, elle la cachait à l'image).
  await sautiller(plume, [auSol(...DEVANT)], 0.3)
  tourner(plume, ponton.horloge.racine.position)
  await mettreLHeure({ moment: w.moment, pas: w.pas as Geste })
  noter(`(le temps passe) jour ${etat.jour}, ${etat.moment}`)
  await laMerMonte()
  await derouler()
}
/** Le soleil, du matin (u = 0) à quatre heures (u = 1) : il tourne au-dessus du port et la lumière se dore un peu. */
const MATIN = new Vector3(8, 8, 4), QUATRE_HEURES = new Vector3(-5, 10, 7), BLANC = soleil.color.clone(), DORE = BLANC.clone().lerp(new Color('#FFD9A0'), 0.45)
function mettreSoleil(u: number): void {
  soleil.position.lerpVectors(MATIN, QUATRE_HEURES, u)
  soleil.color.lerpColors(BLANC, DORE, u)
}
/** `#abord` (essai) : tout de suite à la marée haute, l'heure déjà trouvée ; il reste à choisir qui conduit. */
async function aLaMareeHaute(): Promise<void> {
  ambiance('port.ponton')
  etat = play(H, etat, ctx, { type: 'aller', vers: 'port.ponton' })
  jouer('au-ponton')
  while (etat.enCours && waiting(H, etat, ctx)!.pas.t !== 'geste') etat = step(H, etat, ctx)
  etat = step(H, etat, ctx, 'quatre-heures')
  while (etat.enCours) etat = step(H, etat, ctx)
  mettreHeure(16)
  mettreSoleil(1)
  A.regler(16 * 60)
  plume.racine.position.copy(auSol(0.2, 0.15))
  plume.racine.visible = true
  cam.poser(VUES.loutres, true)
  await fondu(0)
}
/** On s'assoit au bord du ponton et on attend : le soleil avance, la mer monte, le bateau se met à flot. La pancarte ne
 *  bouge pas : elle annonce le départ, elle ne fait pas passer le temps. */
async function laMerMonte(): Promise<void> {
  void voir('attente', 2.0)
  humeurs.set('perle', { content: 0.8 })
  tourner(B('perle'), plume.racine.position)
  const dit = dire(ON_ATTEND.qui, ON_ATTEND.texte, false, 'oui')
  await sautiller(plume, [auSol(...ASSISE)], 0.35)
  lacets.set(plume, 0)
  await attendre(0.3)
  plume.asseoir({ hauteur: 0, dos: 0.08 })
  await dit
  tourner(B('perle'), new Vector3(3.4, 0, 6))
  tourner(B('ondine'), new Vector3(2.2, 0, 6))
  const de = heure
  await pendant(9 / VITE, (u) => { const k = lisse(u); mettreHeure(de + (16 - de) * k); mettreSoleil(k) })
  plume.asseoir(null)
  void gens.get('ondine')!.vie.jouer('joie')
  await attendre(1.0)
}
/** Où Plume attend : à droite de la pancarte, qui reste visible de près comme de loin. */
const DEVANT: [number, number] = [1.2, -0.2]
/** Où Plume s'assoit : au bord des planches, entre le panneau et la corde enroulée. */
const ASSISE: [number, number] = [-0.1, 0.42]

// ─── E3-E4 : qui conduit, larguer l'amarre, la traversée ─────────────────────────────────────────────────
async function quiConduit(): Promise<string> {
  void voir('loutres', 1.4)
  jouer('choisir-qui-conduit')
  const w = waiting(H, etat, ctx)!
  if (w.pas.t !== 'choix') throw new Error('qui conduit : on attendait le choix')
  // Les boutons des fiches (« Ondine conduit », « Perle conduit ») ; toucher l'une des deux revient au même.
  $('#choix').innerHTML = ''
  for (const o of w.pas.options) {
    const b = document.createElement('button')
    b.textContent = o.bouton
    b.dataset.option = o.id
    b.onclick = () => touche?.({ vers: `choix:${o.id}` })
    // La loutre du bouton survolé s'éclaire (Jérémie, 23/12).
    b.onpointerenter = () => nav.eclairer(b.dataset.vers!)
    b.onpointerleave = () => nav.eclairer(null)
    b.dataset.vers = `choix:${o.id}`
    $('#choix').append(b)
    relier(b, [`choix:${o.id}`])
  }
  const t = attendreToucher(w.pas.options.map((o) => ({ vers: `choix:${o.id}`, objets: [`perso:${o.id}`] })))
  $('#choix').hidden = false
  voix.libre(dire(QUI_CONDUIT.qui, QUI_CONDUIT.texte, true))
  relancer(t, DELAIS.map((apres) => ({ apres, dire: () => dire(QUI_CONDUIT.qui, QUI_CONDUIT.texte, true) })), () => !!voix.parle)
  if (auDoigt()) void montrerQuiEstQui()
  const choisi = (await t).vers.slice(6)
  voix.couper()
  etat = step(H, etat, ctx, choisi)
  noter(`qui conduit : ${choisi}`)
  return choisi
}
/** Au doigt, rien ne se survole : chaque bouton et sa loutre s'éclairent un instant, l'un après l'autre. */
async function montrerQuiEstQui(): Promise<void> {
  await attendre(1.2)
  for (const b of Array.from($('#choix').querySelectorAll<HTMLButtonElement>('button'))) {
    if ($('#choix').hidden) return
    b.classList.add('montre')
    nav.eclairer(b.dataset.vers!)
    await attendre(1.1)
    b.classList.remove('montre')
    nav.eclairer(null)
    await attendre(0.25)
  }
}
async function embarquer(conductrice: string): Promise<void> {
  const autre = conductrice === 'ondine' ? 'perle' : 'ondine'
  void voir('loutres', 1.2)
  // L'autre loutre fait d'abord de la place (Ondine vers le quai, Perle vers le large) : on montait à travers elle
  // (sonde, 23/12 : 14 cm). Par le milieu des planches : ni le poteau, ni le rouleau de corde.
  const ranger = sautiller(B(autre), autre === 'perle' ? [auSol(3.45, 0.0)] : [auSol(1.9, 0.0), auSol(1.45, -0.32)], 0.35)
  if (autre === 'ondine') await ranger
  // La conductrice saute à bord et prend la barre ; Plume la suit à l'avant.
  // Loin du grand poteau du ponton (x 1,85 ; z 0,71) : elle le traversait en montant.
  await sautiller(B(conductrice), [auSol(2.35, 0.42)], 0.35)
  prendreLaBarre(conductrice)
  void gens.get(conductrice)!.vie.jouer('joie')
  await ranger
  await sautiller(plume, [auSol(1.45, 0.36), auSol(2.6, 0.3)], 0.35)
  // À l'avant et du côté du large : ses mains restent hors des planches du quai et de la cabine.
  monterABord(plume, [0.74, 0.15], -1.0)
  tourner(B(autre), bateau.racine.position)
  humeurs.set(conductrice, { content: 1 })
  await attendre(0.6)
}
/** Tout le monde est à bord : celle qui reste au ponton détache la corde, et le bateau part tout seul. */
async function larguer(conductrice: string): Promise<void> {
  void voir('depart', 1.4)
  const g = gens.get(conductrice === 'ondine' ? 'perle' : 'ondine')!
  await sautiller(g.b, conductrice === 'ondine' ? [auSol(3.6, 0.02)] : [auSol(2.5, -0.3), auSol(3.6, 0.02)], 0.35)
  tourner(g.b, PM('bitte').racine.position)
  await attendre(0.3)
  void g.vie.jouer('pencher')
  await pendant(1.8 / VITE, (u) => { amarre.noeud = { tours: 2 * (1 - lisse(Math.max(0, u * 1.6 - 0.6))), croise: Math.max(0, 1 - u * 3), serre: 0.4 * Math.max(0, 1 - u * 3) } })
  await pendant(0.7 / VITE, (u) => (detachee = lisse(u)))
  tourner(g.b, bateau.racine.position)
  jouer('larguer-l-amarre')
  const w = waiting(H, etat, ctx)!
  etat = step(H, etat, ctx, (w.pas as Geste).issues[0].id)
  noter(`l'amarre est larguée → ${etat.lieu}`)
  await derouler()
}
/** Le bateau de papier lancé au ruisseau (jeu annexe 23) : on le recroise au port, puis en mer. */
const auPort = new Passage({
  renderer: R.renderer, parent: ponton.groupe, ou: 'port', duree: 8, taille: 0.75,
  // La mer est basse quand Plume arrive : il est là, posé sur le sable ; il flotte quand la marée monte.
  chemin: [[0.22, 2.0], [0.4, 1.95]].map(([x, z]) => new Vector3(x, 0, z)), niveau: () => ponton.niveau, fond: (x, z) => ponton.hauteur(x, z),
  libre: () => ici === 'port.ponton' && pret && !voix.parle && noir < 0.1,
  dire: (qui, texte) => dire(qui, texte),
})
let auLarge = false
const enMer = new Passage({
  renderer: R.renderer, parent: ponton.groupe, ou: 'mer', duree: 12, taille: 0.9,
  chemin: [[4.6, 4.3], [6.0, 4.6], [8.5, 4.4]].map(([x, z]) => new Vector3(x, 0, z)), niveau: () => ponton.niveau,
  libre: () => auLarge && !voix.parle && noir < 0.1,
  dire: (qui, texte) => dire(qui, texte),
})
const bruit = (s: Son) => { if (!params.has('muet')) jouerSon(s) }
/** Le bateau quitte le port : il recule du ponton, vire vers le large et s'éloigne ; Ondine vite, Perle doucement, plus près
 *  de la côte. On se parle pendant qu'il avance : `accostage` attend qu'il soit au bout (`auBout`). */
let auBout: Promise<void> = Promise.resolve()
function traversee(vite: boolean): void {
  const autre = barre?.b.racine === B('ondine').racine ? 'perle' : 'ondine'
  void gens.get(autre)!.vie.jouer('saluer')
  const p0 = bateau.position.clone(), l0 = bateau.racine.rotation.y
  const d = vite ? 14 : 16, loin = vite ? 24 : 9
  void voir('depart', 1.2)
  auPort.retirer()
  auLarge = true
  let tourne = false
  auBout = pendant(d / VITE, (u) => {
    const k = lisse(u)
    if (vite && u > 0.36 && !tourne) { tourne = true; void voir('large_phare', d * 0.2) }
    // s'écarte du ponton (z +), puis file vers le large (x +), en virant
    bateau.position.set(p0.x + loin * (vite ? k * k : k), p0.y, p0.z + 2.2 * Math.sin(Math.min(1, u * 2) * Math.PI / 2) + 1.5 * k)
    bateau.racine.rotation.y = l0 - 0.35 * Math.sin(Math.min(1, u * 1.5) * Math.PI / 2)
    roulis = vite ? 0.06 : 0.02
  })
}
/** Ondine conduit : du bout du ponton, Perle la voit filer. */
async function perleRegarde(): Promise<void> {
  tourner(B('perle'), bateau.position)
  humeurs.set('perle', { content: 1 })
  void voir('perle', 1.0)
  await attendre(1.0)
}
/** Perle conduit : sans bruit, un dauphin vient sauter à côté du bateau, trois fois ; la côte derrière. */
let sauts: Sauts | null = null
async function unDauphin(): Promise<void> {
  const b = bateau.position
  void voir([b.x + 3.4, 1.7, b.z + 6.2, b.x + 2.3, 0.1, b.z], 1.6)
  await attendre(0.8)
  sauts ??= new Sauts({
    chemins: [1.4, 3.0, 4.6].map((x, i) => [new Vector3(b.x + x, 0, b.z + 1.5 - 0.1 * i), new Vector3(b.x + x + 1.7, 0, b.z + 1.4 - 0.1 * i)]),
    niveau: () => ponton.niveau, haut: 1.05, duree: 1.25, pause: 0.7, eclabousse: () => bruit('plouf'),
  })
  ponton.groupe.add(sauts.groupe)
  void sauts.jouer()
  void gens.get('plume')!.vie.jouer('joie')
  await attendre(0.9)
}
let roulis = 0

// ─── E5 : la crique de la plage est ──────────────────────────────────────────────────────────────────────
async function accostage(): Promise<void> {
  await auBout
  await fondu(1)
  roulis = 0
  ambiance('foret.plage-est')
  amener(bateau.racine, 'foret.plage-est')
  for (const b of aBord.keys()) amener(b.racine, 'foret.plage-est')
  bateau.racine.rotation.order = 'YXZ'
  // Ici le débarcadère est de l'autre côté du bateau : Plume a changé de bord pendant la traversée.
  const place = aBord.get(plume)
  if (place) place.local.z = -0.15
  plage.bateau.etat = 'accoste'
  plage.bateau.depuis = horloge
  dansLaCrique = true
  cam.poser(VUES['c-mer'], true)
  await fondu(0)
  await attendre(9.5)
  void voir('c-debarcadere', 1.6)
  await attendre(1.2)
  // Plume saute à terre, sur le débarcadère.
  const deb = plage.T.meubles.get('debarcadere')!
  const pl = plage.places.plume
  const y = deb.position.y + (deb.fiche.appuis?.[0]?.hauteur ?? 0)
  await sautiller(plume, [new Vector3(pl.en[0], y, pl.en[1])], 0.35)
  lacets.set(plume, pl.lacet)
  void gens.get('plume')!.vie.jouer('joie')
  const conductrice = barre?.b
  if (conductrice) { const g = [...gens.values()].find((x) => x.b === conductrice)!; void g.vie.jouer('saluer') }
  await attendre(1.4)
}
let dansLaCrique = false

// ─── La partie ──────────────────────────────────────────────────────────────────────────────────────────
async function partie(): Promise<void> {
  if (jeuDemande('heure-du-bain')) await jouerAPart('heure-du-bain', dire)
  if (params.has('abord')) await aLaMareeHaute()
  else await auPonton()
  const conductrice = await quiConduit()
  await embarquer(conductrice)
  await larguer(conductrice)
  await finir()
}
async function finir(): Promise<void> {
  await attendre(0.8)
  // Perle a conduit : la voilà à la crique, elle voudrait se baigner (jeu annexe 26).
  if (etat.faits['bateau.conductrice'] === 'perle' && peutProposer('heure-du-bain')
    && await proposer({ jeu: 'heure-du-bain', qui: 'perle', repliques: BAIN.map((r) => r.texte), dire: (qui, texte) => dire(qui, texte), taire: () => voix.couper() })) await jouerAPart('heure-du-bain', dire)
  if (ENCHAINE) { await fondu(1); souvenirs.retenir(H, DEPART, etat, 'crique'); return signalerFin({ conduit: String(etat.faits['bateau.conductrice']) }) }
  $('#fin p').textContent = etat.faits['bateau.conductrice'] === 'perle' ? 'Perle a conduit Plume jusqu’à la crique !' : 'Ondine a conduit Plume jusqu’à la crique !'
  $('#fin').hidden = false
}
$('#rejouer').onclick = () => location.reload()
$('#recommencer').onclick = () => location.reload()
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── Toucher ────────────────────────────────────────────────────────────────────────────────────────────
const rayon = new Raycaster()
let appui: { x: number; y: number } | null = null
const versRayon = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera) }
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
// Les farces (lot F4, src/farces.ts) : celles du lieu où l'on est (ponton, crique) ; le verrou commun : jamais pendant
// une réplique, un choix ou une lecture, quand on marche, tient la barre ou que le temps passe, ni dans le noir.
const farcesIci = () => (ici === 'port.ponton' ? ponton.farces : plage.farces)
const farcesLibres = () => farcesOuvertes({ parle: !!voix.parle, defi: !$('#lecture-pres').hidden || !$('#choix').hidden || !$('#voila').hidden || !$('#fin').hidden, geste: trajets.size > 0 || !!barre || taches.length > 0, noir })
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  versRayon(e)
  const n = nav.survoler(pret && touche ? rayon : null)
  const f = farcesIci().survoler(!n && farcesLibres() ? rayon : null)
  canvas.style.cursor = n || f ? 'pointer' : ''
})
canvas.addEventListener('pointerleave', () => { nav.survoler(null); ponton.farces.survoler(null); plage.farces.survoler(null); canvas.style.cursor = '' })
nav.prendre = (t) => { if (pret && touche) touche(t) }      // touchée pendant qu'on parlait encore (src/passer.ts)
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
  versRayon(e)
  // L'utile d'abord (ce que l'histoire attend) ; la farce seulement si le doigt n'a rien trouvé.
  const t = pret && touche ? nav.toucher(rayon) : null
  if (t) return touche!(t)
  const fa = farcesLibres() ? farcesIci().toucher(rayon) : null
  if (fa) return noter(`farce : ${fa}`)
  // Le doigt juste à côté de ce que l'histoire attend.
  const u = pret && touche ? nav.aCote(rayon) : null
  if (u) touche!(u)
})

// ─── L'image ────────────────────────────────────────────────────────────────────────────────────────────
const tete = (b: Personnage) => b.versMonde(b.position('head'))
// Ce qu'on entend ici (src/ambiance-lieux.ts).
const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!voix.parle, lieu: () => `${ici}${etat.moment === 'soir' ? '@soir' : ''}`, defi: () => !$('#lecture-pres').hidden || !$('#choix').hidden })
function image(dt: number): void {
  $('#voila').classList.toggle('bat', !!voila && A.valeur(true) !== heureDeDepart)
  son.image(dt)
  horloge += dt
  const prets = attentes.filter((a) => horloge >= a.fin)
  attentes = attentes.filter((a) => horloge < a.fin)
  for (const a of prets) a.tenir()
  voix.image(dt)
  cam.image(dt)
  for (const k of taches) { k.t += dt; k.f(Math.min(1, k.t / k.d)) }
  const finies = taches.filter((k) => k.t >= k.d)
  taches = taches.filter((k) => k.t < k.d)
  for (const k of finies) k.tenir()
  // Le lieu (la mer, la marée, ce qui flotte) ; à la crique, le bateau suit la courbe d'accostage du lot RP.
  if (ici === 'port.ponton') { ponton.image(horloge); amarre.image(horloge); auPort.image(dt); if (auLarge) enMer.image(dt); sauts?.image(dt) }
  else {
    plage.image(horloge)
    if (dansLaCrique) { bateau.racine.position.copy(bateauCrique.racine.position); bateau.racine.rotation.set(bateauCrique.racine.rotation.x, bateauCrique.racine.rotation.y, bateauCrique.racine.rotation.z) }
  }
  if (roulis) bateau.racine.rotation.z = Math.sin(horloge * 2.2) * roulis
  suivreLeBateau()
  for (const [b, tr] of trajets) {
    tr.t += avance(tr.s, dt)
    const a = tr.s.a(tr.t)
    b.racine.position.copy(a.pos)
    lacets.set(b, a.lacet)
    if (a.fini) { trajets.delete(b); tr.tenir() }
  }
  const parle = voix.parle?.qui
  for (const [id, g] of gens) {
    if (!g.b.racine.visible || g.b.racine.parent !== LIEUX[ici].groupe) continue
    g.vie.image(dt)
    const l = lacets.get(g.b)
    if (l !== undefined) g.b.racine.rotation.y = l
    g.b.racine.updateMatrixWorld(true)
    const autre = parle && parle !== id && gens.get(parle) ? tete(gens.get(parle)!.b) : null
    const regard = id === 'plume' ? autre ?? R.camera.position : autre ?? tete(plume)
    const tr = trajets.get(g.b)
    vivre(g.b, g.vie, { t: horloge, regard, ecoute: !!parle, humeur: humeurs.get(id) ?? { content: 0.6 }, bouche: voix.bouche(id), plus: tr ? [{ nom: 'accroupir', u: tr.s.a(tr.t).accroupi }] : [] })
    if (barre && g.b === barre.b) barre.poserMain()
  }
  nav.image(horloge, R.camera)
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
ambiance('port.ponton')
await departDonne()
void partie()

// Pour le robot (outils/jouer-bateau.cjs) : ce que la page montre, et où toucher à l'écran.
declare global { interface Window { bateau: unknown } }
window.bateau = {
  etat: () => ({
    papier: auLarge ? enMer.visible : auPort.visible,
    assise: !!plume.assise, eclairee: nav.eclairee, detachee, dansLEau: ici === 'foret.plage-est' && !aBord.has(plume) ? Math.max(0, plage.niveau - plume.racine.position.y) : 0,
    ici, lieu: etat.lieu, jour: etat.jour, moment: etat.moment, pret, ouverts: nav.ouverts.map((t) => t.vers), heure, niveau: ponton.niveau,
    bateauPose: ponton.bateauPose, horloge: A.valeur(true), voila: !$('#voila').hidden, choix: !$('#choix').hidden, lecture: !$('#lecture-pres').hidden,
    conductrice: etat.faits['bateau.conductrice'] ?? null, navette: !!etat.faits['bateau.navette'], aides: etat.enCours?.aides ?? 0,
    enCours: etat.enCours?.moment ?? null, bulle: $('#bulle').hidden ? null : $('#dit').textContent, fin: !$('#fin').hidden, noir, journal: [...journal],
    plume: plume.racine.position.toArray(), debarcadere: plage.T.meubles.get('debarcadere')!.position.toArray(), placePlume: plage.places.plume, bateau: bateau.racine.position.toArray(), aBord: [...aBord.keys()].map((b) => [...gens.entries()].find(([, g]) => g.b === b)?.[0]),
  }),
  ou: (vers: string) => nav.ecran(vers, R.camera, canvas),
  /** Le centre et le rayon du cadran à l'écran (px), pour tourner les aiguilles comme un doigt. */
  ecranCadran() {
    const o = ponton.horloge.racine, e = ponton.horloge.fiche.etiquettes!.find((x) => x.nom === 'cadran')!
    o.updateMatrixWorld(true)
    const c = o.localToWorld(new Vector3(...e.centre)), b = o.localToWorld(new Vector3(e.centre[0], e.centre[1] + e.largeur / 2 / 0.78, e.centre[2]))
    const w = canvas.clientWidth, h = canvas.clientHeight
    const px = (v: Vector3) => { const q = v.clone().project(R.camera); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h] }
    const [x, y] = px(c), [, yb] = px(b)
    return { x, y, r: Math.abs(y - yb) }
  },
  figer: () => R.renderer.setAnimationLoop(null),
  avancer: (s: number, pas = 1 / 30) => { for (let t = 0; t < s; t += pas) image(pas); R.renderer.render(R.monde, R.camera) },
  /** Les farces du lieu où l'on est (lot F4) : pour outils/farces-robot.cjs. */
  ...pourLeRobot(farcesIci, R.camera, canvas, () => (ici === 'port.ponton' ? ponton.T : plage.T).meubles, farcesLibres),
  rendre: () => R.renderer.render(R.monde, R.camera),
}
