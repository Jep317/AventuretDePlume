// Le pont du moulin, JOUABLE (lot PF1, 21/12) : T1 la découverte et T2 le pont réparé avec Augustin (solution A),
// branchés sur le moteur (src/adventure/histoire/pont.ts). La passerelle des castors (B) viendra au lot PF2.
//   T1 : Plume arrive par le chemin de Mirabou ; le pont pend ; Augustin se tient la tête, Firmin sort de l'eau, ils se
//        disputent ; « Qui est-ce que j'aide ? » : l'enfant touche Augustin (Firmin : au lot PF2) ;
//   T2 : Augustin montre le poteau ; Plume lit la notice de près (lire.ts) ; puis elle prend une planche au râtelier
//        (le prénom écrit à la craie, en attachée), la porte à deux ailes jusqu'au trou et la pose (porter.ts, contrôlé) ;
//        le MOTEUR juge l'ordre (noyau/gestes.ts, issueInOrder) : la bonne, Augustin la cloue depuis la poutre et dit un
//        mot de l'enfant (E1-E5) ; la mauvaise glisse à l'eau et revient (poser.ts), Firmin plonge, Augustin : « Relis
//        bien la notice. » ; cinq planches : le pont réparé, les enfants l'acclament (E6), Plume traverse, le train passe.
// La page ne décide rien : ce qui se touche est ce que le moteur propose ; rien ne le désigne (au doigt rien ne
// brille ; à la souris, ce qu'on survole s'éclaire un peu). Le monde est celui de la maquette (riviere-monde.ts).
import { Box3, Color, DirectionalLight, Fog, Raycaster, Vector2, Vector3, type Object3D } from 'three'
import { begin, leave, listActions, play, start, step, waiting } from '../../../src/adventure/noyau/actions'
import { indexOf, newGame } from '../../../src/adventure/noyau/etat'
import { search } from '../../../src/adventure/noyau/explorer'
import { issueInOrder, type Geste } from '../../../src/adventure/noyau/gestes'
import { textToShow } from '../../../src/adventure/noyau/textes'
import { upToTranche } from '../../../src/adventure/noyau/tranche'
import type { Contexte, Etat, Moment } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { AVENTURE } from '../../../src/adventure/histoire'
import { PAROLES_PONT } from '../../../src/adventure/histoire/pont'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { ajouter, animer, lire as lireDecor, placer, type Pose } from './decor'
import { depart as departDonne, ENCHAINE, signalerFin } from './enchaine'
import { Lecture, ecrire, type Style } from './lire'
import { Masque } from './masque'
import { Navigation, jalonner, type DeclLieu, type Touchable } from './navigation'
import { Personnage } from './personnage'
import { PorterPoser } from './porter'
import { Emplacements, IssueDouce } from './poser'
import { octets, rendu } from './rendu'
import { monterRiviere } from './riviere-monde'
import { EAU, hauteur } from './riviere-relief'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Sautiller, VIF, Vivant, vivre } from './vie'
import { Voix } from './voix'
import './page.css'
import './tri.css'
import './arrivee.css'
import './gestes-pont.css'

const ENFANTS = ['leo', 'lola', 'lili', 'lino', 'lulu']
const PERSOS = ['plume', 'augustin', 'firmin', ...ENFANTS]
const OBJETS = '{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre}'
const GLB = import.meta.glob(['../modele/{plume,augustin,firmin,leo,lola,lili,lino,lulu}/{plume,augustin,firmin,leo,lola,lili,lino,lulu}.glb', '../modele/plume/sacoche.glb', `../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre}.glb`], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,augustin,firmin,leo,lola,lili,lino,lulu}/{plume,augustin,firmin,leo,lola,lili,lino,lulu}.png', '../modele/plume/sacoche.png', `../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre}.png`], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,augustin,firmin,leo,lola,lili,lino,lulu}/{plume,augustin,firmin,leo,lola,lili,lino,lulu}.json', '../modele/plume/sacoche.json', `../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre}.json`], { import: 'default', eager: true }) as Record<string, unknown>
void OBJETS
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const signaler = (m: string) => { const q = $('#vois'); q.hidden = false; q.textContent = 'Erreur : ' + m }
addEventListener('error', (e) => signaler(e.message))
addEventListener('unhandledrejection', (e) => signaler(String((e.reason as Error)?.message ?? e.reason)))
const params = new URLSearchParams(location.hash.slice(1))
const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
for (const [nom, f] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const ff = new FontFace(nom, octets(f))
  await ff.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(ff)
}

// ─── Le moteur : la tranche du pont ; une partie menée jusqu'au lendemain de la fin du prologue, sur la place ─────
const H = upToTranche(AVENTURE, 2)
const ix = indexOf(H)
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [] }
const ORDRE = (() => { const a = ix.defis.get('notice-du-pont')!.attendu; return a.type === 'ordre' ? a.elements : ENFANTS })()
function partieAuPont(): Etat {
  let e = start(H, newGame(H, 'owl', 7), ctx)
  const chemin = search(H, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini' && x.moment === 'matin', jourMax: 3 })
    ?? search(H, ctx, { depuis: e, but: (x) => x.faits.prologue === 'fini', jourMax: 3 })
  for (const a of chemin ?? []) e = play(H, e, ctx, a)
  if (e.lieu !== 'village.place') e = play(H, e, ctx, { type: 'aller', vers: 'village.place' })
  return e
}
let etat: Etat = partieAuPont()
const journal: string[] = []
function noter(s: string): void { journal.push(s); $('#journal').textContent = journal.slice(-18).join('\n') }
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? { plume: 'Plume', leo: 'Léo', lola: 'Lola', lili: 'Lili', lino: 'Lino', lulu: 'Lulu' }[id] ?? id

// ─── Le décor, les personnages, les planches dans le râtelier ────────────────────────────────────
const DECOR = lireDecor((await import('../scene/riviere-ouest.decor.json')).default).filter((d) => !d.id?.startsWith('planche.') && d.id !== 'ratelier')
const RAT = lireDecor((await import('../scene/riviere-ouest.decor.json')).default).find((d) => d.id === 'ratelier')!
/** Le râtelier, du bas vers le haut : les prénoms dans un ordre mêlé (il faut les lire). */
const MELE = [2, 0, 4, 1, 3]
const PASSE_Y = 0.35, PASSE_Z = 0.86
/** Où chacun se tient : sur le passage (y 0,35), sur la poutre (Augustin), dans l'eau (Firmin), au bord (les enfants). */
const PLACES = {
  plumeAttente: new Vector3(-2.2, PASSE_Y, 0.75),
  augustinT1: new Vector3(-6.95, 0, 2.35),
  augustinPoutre: new Vector3(-0.75, 0.07, 0.12),
  firmin: new Vector3(-1.4, EAU, 2.7),
  enfants: [[-4.9, 1.17], [-4.4, 1.2], [-3.9, 1.16], [-3.4, 1.2], [-2.95, 1.17]] as [number, number][],
}
const def: DefTableau = ajouter({
  nom: 'pont', jeu: 0.002,
  meubles: [{ id: 'ratelier', objet: 'pont_ratelier', en: RAT.en, lacet: RAT.lacet, y: RAT.y }],
  objets: MELE.map((k, etage) => ({ id: `planche.${ORDRE[k]}`, objet: 'pont_planche', sur: 'ratelier', appui: `etage.${etage}`, en: [0, 0] as [number, number] })),
  personnages: [
    { id: 'plume', modele: 'plume', en: [-12, 0.86], lacet: Math.PI / 2 },
    { id: 'augustin', modele: 'augustin', en: [PLACES.augustinT1.x, PLACES.augustinT1.z], lacet: 1.3 },
    { id: 'firmin', modele: 'firmin', en: [PLACES.firmin.x, PLACES.firmin.z], lacet: -2.6 },
    ...ENFANTS.map((id, i) => ({ id, modele: id, en: PLACES.enfants[i], lacet: 0.9 - i * 0.08 })),
  ],
} as unknown as DefTableau, DECOR)

const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 30, 330)
R.camera.far = 700
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 160
const soleil = R.monde.children.find((o) => (o as DirectionalLight).isDirectionalLight && o.castShadow) as DirectionalLight
soleil.position.set(-5, 10, 7)
Object.assign(soleil.shadow.camera, { left: -12, right: 12, top: 9, bottom: -9, near: 1, far: 35 })
soleil.shadow.camera.updateProjectionMatrix()
const cam = new Camera(R)
cam.ouvrir(null)

const T = await Tableau.monter(def, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const poses: Pose[] = placer(T, DECOR)
const M = (id: string) => T.meubles.get(id)!
const monde = monterRiviere(R, M)
// Le poteau de la notice, posé sur le terrain.
M('poteau').position.y = hauteur(M('poteau').position.x, M('poteau').position.z)
const pont = M('pont')
const places = new Emplacements(pont, 0.96)
const gens = new Map<string, { b: Personnage; vie: Vivant }>()
let graine = 21
for (const [id, b] of T.persos) gens.set(id, { b, vie: new Vivant(b, { graine: graine++, calme: id === 'lino' || id === 'lola' ? 4 : 8, repertoire: id === 'firmin' ? [] : undefined }) })
const plume = gens.get('plume')!.b
const augustin = gens.get('augustin')!.b
const firmin = gens.get('firmin')!.b
/** Ce qui se voit à chaque image : la position de chacun (le pas des sauts la change). */
for (const [i, id] of ENFANTS.entries()) gens.get(id)!.b.racine.position.y = PASSE_Y + 0 * i
augustin.racine.position.y = hauteur(PLACES.augustinT1.x, PLACES.augustinT1.z)
firmin.racine.position.copy(PLACES.firmin).setY(EAU - 0.9)   // sous l'eau : il sortira la tête
firmin.racine.visible = false
// Les prénoms à la craie, en attachée (les constantes de la notice, dans les fiches).
const CRAIE: Style = { matiere: 'craie', ecriture: 'attachee' }
const NOMS: Record<string, string> = Object.fromEntries(ORDRE.map((id, k) => [id, ix.defis.get('notice-du-pont')!.constantes?.[k] ?? id]))
for (const id of ORDRE) ecrire(R.renderer, T.objets.get(`planche.${id}`)!, 'nom', NOMS[id], CRAIE, 1)
/** Où chaque planche attend dans le râtelier (pour qu'elle y revienne après une mauvaise place). */
const auRatelier = new Map(ORDRE.map((id) => { const o = T.objets.get(`planche.${id}`)!; return [id, { pos: o.position.clone(), q: o.tour.clone() }] }))
const posees: string[] = []

function etatDuPont(): void {
  const repare = etat.faits['pont.etat'] === 'repare'
  M('casse').racine.visible = !repare
  M('repare').racine.visible = repare
  monde.repare = repare
}
etatDuPont()

// ─── Le temps de la page ─────────────────────────────────────────────────────────────────────────
let horloge = 0
let attentes: { fin: number; tenir: () => void }[] = []
const attendre = (s: number) => new Promise<void>((tenir) => attentes.push({ fin: horloge + s, tenir }))
type Anim = { jouer(t: number): unknown; duree: number }
let anim: { g: Anim; t: number; jusqua: number; puis: () => void } | null = null
const jouerAnim = (g: Anim, de = 0, jusqua = g.duree) => new Promise<void>((puis) => { anim = { g, t: de, jusqua, puis } })

// ─── Les voix ────────────────────────────────────────────────────────────────────────────────────
const REGLAGES: Record<string, { pitch: number; rate: number }> = {
  plume: { pitch: 1.1, rate: 1 }, augustin: { pitch: 0.9, rate: 1.05 }, firmin: { pitch: 0.75, rate: 1.15 },
  leo: { pitch: 1.25, rate: 1 }, lola: { pitch: 1.5, rate: 1.2 }, lili: { pitch: 1.55, rate: 0.9 }, lino: { pitch: 1.6, rate: 1.1 }, lulu: { pitch: 1.8, rate: 1 },
}
const voix = new Voix({ reglages: REGLAGES, muet: params.has('muet'), permis: (t, ens) => mayBeSpoken(H, t, ens), rythme: (qui) => gens.get(qui)?.b.fiche.parole?.rythme ?? 1 })
function bulle(qui: string | null, texte = ''): void {
  $('#bulle').hidden = !qui
  if (!qui) return
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
}
async function dire(qui: string, texte: string, consigne = false, geste?: string): Promise<void> {
  bulle(qui, texte)
  noter(`${nomDe(qui)} : ${texte}`)
  const g = gens.get(qui)
  if (g && !g.vie.occupe() && qui !== 'firmin') void g.vie.jouer(geste ?? (qui === 'plume' ? 'oui' : 'saluer'), 0.7)
  await voix.dire(qui, texte, { consigne })
  await attendre(0.25)
  bulle(null)
}

// ─── Se déplacer en petits sauts (le sol : le terrain, ou le passage du pont) ─────────────────────────
const sol = (x: number, z: number) => (Math.abs(x) < 5.6 && z > 0.36 && z < 1.36 ? PASSE_Y : Math.max(0, hauteur(x, z)))
const trajets = new Map<Personnage, { s: Sautiller; t: number; tenir: () => void }>()
const lacets = new Map<Personnage, number>()
function sautiller(b: Personnage, pts: Vector3[], pas = 0.4): Promise<void> {
  const j = jalonner([b.racine.position.clone(), ...pts], pas)
  return new Promise((tenir) => trajets.set(b, { s: new Sautiller(j, VIF, 0.03), t: 0, tenir }))
}
const auSol = (x: number, z: number) => new Vector3(x, sol(x, z), z)
const tourner = (b: Personnage, vers: Vector3) => lacets.set(b, Math.atan2(vers.x - b.racine.position.x, vers.z - b.racine.position.z))

// ─── Le fondu, la caméra ─────────────────────────────────────────────────────────────────────────
let noir = 1, noirVise = 1, noirTenir: (() => void) | null = null
const fondu = (vers: number) => new Promise<void>((r) => { noirVise = vers; noirTenir = r })
const VUES: Record<string, number[]> = {
  large: [-13.5, 5.2, 12.5, 0.5, -0.6, -2.0],
  arrivee: [-11.5, 2.6, 7.0, -4.5, 0.2, 0.5],
  dispute: [-9.2, 1.9, 5.8, -4.0, -0.2, 1.5],
  pont: [-3.6, 1.9, 4.3, -1.0, 0.2, 0.7],
  // Choisir une planche : le râtelier vu d'en haut, du côté de la voie (les prénoms au bord avant de chaque planche).
  ratelier: [-1.05, 1.35, 0.25, -1.22, 0.42, 1.25],
  traverse: [-1.5, 2.6, 6.8, 2.5, 0.2, 0.2],
}
const voir = (nom: string, duree = 1.4) => cam.aller(VUES[nom], duree / VITE, { brute: true })
R.camera.fov = 45
R.camera.updateProjectionMatrix()
cam.poser(VUES.arrivee)

// ─── Ce qui se touche ────────────────────────────────────────────────────────────────────────────
const nav = new Navigation()
R.monde.add(nav.groupe)
const objetLieu = (nom: string) => {
  if (nom.startsWith('perso:')) { const p = T.persos.get(nom.slice(6)); return p && { racine: p.racine } }
  const o = T.meubles.get(nom) ?? T.objets.get(nom)
  return o && { racine: o.racine, zones: o.fiche.zones }
}
let touche: ((t: Touchable) => void) | null = null
let pret = false
function attendreToucher(touchables: Touchable[]): Promise<Touchable> {
  const decl: DeclLieu = { lieu: 'riviere.rive-ouest', titre: 'Le pont du moulin', vue: VUES.large, plume: [0, 0, 0], touchables }
  nav.montrer(decl, new Set(touchables.map((t) => t.vers)), objetLieu)
  pret = true
  return new Promise((r) => (touche = (t) => { nav.cacher(); pret = false; touche = null; r(t) }))
}

// ─── Lire de près (la notice sur son poteau) ─────────────────────────────────────────────────────
const lecture = new Lecture(cam, { boite: $('#lecture-pres'), texte: $('#ecrit') })
let aLu: (() => void) | null = null
const NOTICE = textToShow(H, etat, 'notice-du-pont', VERSION)?.texte ?? ''
ecrire(R.renderer, M('poteau'), 'notice', NOTICE, { matiere: 'papier', ecriture: 'imprimerie' }, 7)
$('#j-ai-lu').onclick = () => { voix.couper(); const f = aLu; aLu = null; f?.() }
$('#lire-ensemble').onclick = () => { voix.couper(); void voix.dire('plume', NOTICE, { lireEnsemble: true }) }
async function lireNotice(): Promise<void> {
  await lecture.approcher(M('poteau'), 'notice', NOTICE, { matiere: 'papier', ecriture: 'imprimerie' }, 1.4 / VITE)
  await new Promise<void>((r) => (aLu = r))
  noter("l'enfant a lu la notice")
  await lecture.revenir(1.1 / VITE)
}
// Relire la notice quand on veut, pendant les planches : un petit bouton sur l'image.
const relire = document.createElement('button')
relire.id = 'relire'
relire.textContent = '📜 La notice'
relire.hidden = true
Object.assign(relire.style, { position: 'fixed', left: 'max(12px, env(safe-area-inset-left))', top: '64px', zIndex: '6', fontSize: '17px' })
document.body.append(relire)
relire.onclick = () => { if (!aLu && pret) void (async () => { const t = touche; touche = null; pret = false; await lireNotice(); pret = true; touche = t })() }

// ─── Les moments des fiches, pas à pas ───────────────────────────────────────────────────────────
/** Ce que montre un pas « temps » : la mise en scène connue de chaque moment du pont, sinon un court temps. */
async function temps(m: Moment, montre: string): Promise<void> {
  noter(`(temps) ${montre}`)
  if (montre.startsWith('Plume arrive en courant')) {
    void voir('dispute', 2.2)
    await sautiller(plume, [auSol(-7.4, 0.86), auSol(-6.4, 1.05)])
    lacets.set(plume, 1.9)
    void gens.get('plume')!.vie.jouer('sursauter')
    await attendre(1.4)
  } else if (montre.startsWith('Augustin, assis')) {
    void gens.get('augustin')!.vie.jouer('triste')
    await attendre(1.6)
  } else if (montre.startsWith('Firmin sort la tête')) {
    firmin.racine.visible = true
    sortir = { t: 0 }
    await attendre(1.2)
  } else if (montre.startsWith('Plume regarde l’un')) {
    regardPlume = augustin
    await attendre(1.1)
    regardPlume = firmin
    await attendre(1.1)
    regardPlume = null
  } else if (montre.startsWith('Plume s’approche du poteau')) {
    await sautiller(plume, [auSol(-6.1, 1.5)])
    tourner(plume, M('poteau').racine.position)
    await attendre(0.3)
  } else if (m.id === 'pont-repare' && montre.startsWith('Augustin saute')) {
    await sautiller(augustin, [new Vector3(-0.6, 0.07, 0.2), new Vector3(-0.3, PASSE_Y, 0.8), new Vector3(0.2, PASSE_Y, 0.85)], 0.3)
    tourner(augustin, plume.racine.position)
    void gens.get('augustin')!.vie.jouer('joie')
    humeurs.set('augustin', { content: 1 })
    await attendre(1.4)
  } else await attendre(1.2)
}
async function derouler(): Promise<void> {
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t === 'choix' || w.pas.t === 'geste') return
    const p = w.pas
    if (p.t === 'dit') await dire(p.qui, p.texte, !!p.consigne)
    else if (p.t === 'temps') await temps(w.moment, p.montre)
    else if (p.t === 'defi') await lireNotice()
    else if (p.t === 'effets') noter(`(effets) ${w.moment.id}`)
    etat = step(H, etat, ctx)
    etatDuPont()
  }
}
const jouer = (moment: string) => {
  const a = listActions(H, etat, ctx).find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`Le moteur ne propose pas « ${moment} »`)
  etat = begin(H, etat, ctx, a)
}

// ─── Porter et poser une planche ─────────────────────────────────────────────────────────────────
let tocs = 0
async function planche(id: string): Promise<void> {
  // Prendre : le moteur le propose si Plume a les ailes libres (après une mauvaise place, elle « tient » encore la planche
  // que le moteur ne distingue pas des autres : elle en reprend une au râtelier, sans rien lui demander).
  if (!etat.mains.includes('planche')) { jouer('prendre-une-planche'); etat = step(H, etat, ctx, 'prise') }
  const o = T.objets.get(`planche.${id}`)!
  const fente = places.suivant()!
  // Devant la planche, face au râtelier (vers l'aval).
  const devant = new Vector3(o.position.x, PASSE_Y, 0.98)
  await sautiller(plume, [devant], 0.3)
  trajets.delete(plume)
  plume.racine.position.copy(devant)
  plume.racine.rotation.y = 0
  lacets.set(plume, 0)
  T.def.geste = { qui: 'plume', fait: 'porter-poser', objet: `planche.${id}`, main: 'L', dans: 'pont', fente }
  const g = new PorterPoser(T)
  noter(`Plume porte la planche de ${NOMS[id]} (${g.choix.sauts} sauts, chute ${g.choix.chute} m)`)
  await jouerAnim(g)
  // Le moteur juge : la planche apportée, au rang suivant (l'ordre de la notice).
  jouer('poser-une-planche')
  const w = waiting(H, etat, ctx)!
  const issue = issueInOrder(H, etat, w.pas as Geste, id)
  etat = step(H, etat, ctx, issue)
  const o2 = (w.pas as Geste).issues.find((x) => x.id === issue)!
  noter(`touché : la planche de ${NOMS[id]} → le moteur répond « ${issue} »`)
  lacets.set(plume, plume.racine.rotation.y)
  if (o2.aide) {
    // Elle glisse à l'eau, Firmin plonge et la renvoie ; elle revient au râtelier.
    const dans = new Vector3(0, 0, 1)
    const issueDouce = new IssueDouce(o, dans, auRatelier.get(id)!, 0.5)
    void gens.get('firmin')!.vie.jouer('plonger')
    await jouerAnim({ duree: issueDouce.duree, jouer: (t) => issueDouce.jouer(t) })
    if (o2.dit) await dire(o2.dit.qui, o2.dit.texte)
    if (etat.enCours) etat = leave(H, etat, ctx)
  } else {
    places.occupes.add(fente)
    posees.push(id)
    // Augustin, sur la poutre, cloue (toc toc), puis un mot de l'enfant ; l'enfant fait son geste.
    const x = (pont.emplacement(fente).pos.x)
    await sautiller(augustin, [new Vector3(x - 0.05, 0.07, 0.12)], 0.25)
    tourner(augustin, new Vector3(x, 0, 2))
    void gens.get('augustin')!.vie.jouer('pencher')
    await attendre(0.5)
    void gens.get('augustin')!.vie.jouer('pencher')
    tocs++
    const reste = 5 - posees.length
    if (reste > 0) await dire('augustin', reste === 2 ? PAROLES_PONT.plusQueDeux : PAROLES_PONT.toc[(tocs - 1) % PAROLES_PONT.toc.length])
    const gesteEnfant = { leo: 'expliquer', lola: 'hourra', lili: 'timide', lino: 'rire', lulu: 'applaudir' }[id]
    void gens.get(id)?.vie.jouer(gesteEnfant ?? 'joie')
    if (reste > 0) await dire('augustin', PAROLES_PONT.enfants[id])
  }
  await sautiller(plume, [PLACES.plumeAttente], 0.3)
  lacets.set(plume, Math.PI / 2)
  await derouler()
}

// ─── La partie ───────────────────────────────────────────────────────────────────────────────────
let sortir: { t: number } | null = null
let regardPlume: Personnage | null = null
const humeurs = new Map<string, Record<string, number>>([['augustin', { triste: 0.6 }], ['firmin', { content: 0.7 }]])
async function partie(): Promise<void> {
  await fondu(0)
  // P1, en arrivant par le chemin de Mirabou.
  const p1 = dire(PAROLES_PONT.arrivee.qui, PAROLES_PONT.arrivee.texte)
  await sautiller(plume, [auSol(-10.5, 0.86), auSol(-8.6, 0.86)])
  await p1
  // T1 : la découverte (le moteur la joue en arrivant).
  etat = begin(H, etat, ctx, { type: 'aller', vers: 'riviere.rive-ouest' })
  noter(`→ ${etat.lieu} (jour ${etat.jour}, ${etat.moment}) : ${etat.enCours?.moment ?? 'rien en cours'}`)
  await derouler()
  // Le choix : toucher Augustin (la notice). Firmin et sa hutte : au lot PF2.
  const ouverts = listActions(H, etat, ctx)
  noter(`le moteur propose : ${ouverts.map((a) => (a.type === 'jouer' ? a.moment : a.type === 'aller' ? '→ ' + a.vers : a.type)).join(', ')}`)
  await attendreToucher([{ vers: 'jouer:lire-la-notice', objets: ['perso:augustin'] }])
  humeurs.set('augustin', { triste: 0.15 })
  jouer('lire-la-notice')
  await derouler()
  // Augustin va sur la poutre, près du trou ; Plume monte sur le passage, devant le râtelier.
  void voir('pont', 2.4)
  void sautiller(augustin, [new Vector3(-6.2, 0, 0.1), new Vector3(-5.4, 0.1, 0.1), new Vector3(-1.8, 0.1, 0.1), PLACES.augustinPoutre], 0.4)
  await sautiller(plume, [auSol(-6.0, 0.86), new Vector3(-5.3, PASSE_Y, 0.72), PLACES.plumeAttente], 0.4)
  lacets.set(plume, Math.PI / 2)
  relire.hidden = false
  await dire(PAROLES_PONT.prendre.qui, PAROLES_PONT.prendre.texte, true)
  // T2 : les planches, jusqu'à ce que le pont soit réparé (le moteur le dit).
  while (etat.faits['pont.etat'] !== 'repare') {
    const libres = ORDRE.filter((id) => !posees.includes(id))
    void voir('ratelier', 1.2)
    const t = await attendreToucher(libres.map((id) => ({ vers: `planche:${id}`, objets: [`planche.${id}#nom`] })))
    void voir('pont', 1.2)
    await planche(t.vers.slice(8))
  }
  relire.hidden = true
  // E6 : les enfants acclament le pont.
  for (const d of PAROLES_PONT.repare) {
    const g = ({ lola: 'hourra', lino: 'rire' } as Record<string, string>)[d.qui]
    if (g) void gens.get(d.qui)?.vie.jouer(g)
    await dire(d.qui, d.texte, false, d.qui === 'augustin' ? 'non' : undefined)
  }
  for (const id of ENFANTS) void gens.get(id)!.vie.jouer('applaudir')
  // Plume traverse ; le petit train passe derrière elle.
  void voir('traverse', 2.4)
  await sautiller(plume, [new Vector3(-0.3, PASSE_Y, 0.72), new Vector3(2.5, PASSE_Y, 0.8), new Vector3(5.2, PASSE_Y, 0.86), auSol(6.6, 0.95)], 0.4)
  monde.train.roule = true
  monde.train.depart = horloge
  void gens.get('plume')!.vie.jouer('joie')
  await attendre(4)
  if (ENCHAINE) { await fondu(1); return signalerFin() }
  $('#fin').hidden = false
}
$('#rejouer').onclick = () => location.reload()
$('#recommencer').onclick = () => location.reload()
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── Toucher ─────────────────────────────────────────────────────────────────────────────────────
const rayon = new Raycaster()
let appui: { x: number; y: number } | null = null
const versRayon = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera) }
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
canvas.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; versRayon(e); canvas.style.cursor = nav.survoler(pret && touche ? rayon : null) ? 'pointer' : '' })
canvas.addEventListener('pointerleave', () => { nav.survoler(null); canvas.style.cursor = '' })
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8 || !pret || !touche) return
  versRayon(e)
  const t = nav.toucher(rayon)
  if (t) touche(t)
})

// ─── L'image ─────────────────────────────────────────────────────────────────────────────────────
const masque = new Masque()
// Seul le moulin peut gêner : le pont est le sujet du tableau, on ne le cache jamais (Jérémie, 21/12 : des morceaux
// disparaissaient quand la caméra bougeait, la ligne de visée passait dans les grandes boîtes des travées).
masque.preparer([M('moulin').racine], () => false)
const tete = (b: Personnage) => b.versMonde(b.position('head'))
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
  // Firmin sort la tête de l'eau (il remonte en une seconde), puis nage sur place.
  if (sortir) { sortir.t += dt; firmin.racine.position.y = EAU - 0.9 * Math.max(0, 1 - sortir.t); if (sortir.t > 1) sortir = null }
  const parle = voix.parle?.qui
  for (const [id, g] of gens) {
    g.vie.image(dt)
    if (id === 'plume' && anim) continue        // le geste porter-poser tient le corps de Plume
    const l = lacets.get(g.b)
    if (l !== undefined) g.b.racine.rotation.y = l
    g.b.racine.updateMatrixWorld(true)
    const regard = id === 'plume' ? (regardPlume ? tete(regardPlume) : parle && parle !== 'plume' && gens.get(parle) ? tete(gens.get(parle)!.b) : R.camera.position)
      : parle && parle !== id && gens.get(parle) ? tete(gens.get(parle)!.b) : tete(plume)
    const tr = trajets.get(g.b)
    vivre(g.b, g.vie, { t: horloge, regard, ecoute: !!parle, humeur: humeurs.get(id) ?? { content: 0.5 }, bouche: voix.bouche(id, g.b.fiche.parole?.rythme, Personnage.parole), fond: id === 'firmin' ? 'nager' : undefined, plus: tr ? [{ nom: 'accroupir', u: tr.s.a(tr.t).accroupi }] : [] })
  }
  if (anim) {
    anim.t = Math.min(anim.t + dt, anim.jusqua)
    anim.g.jouer(anim.t)
    if (anim.t >= anim.jusqua) { const p = anim.puis; anim = null; p() }
  }
  animer(poses, horloge)
  monde.image(horloge)
  nav.image(horloge)
  noir += Math.sign(noirVise - noir) * Math.min(Math.abs(noirVise - noir), dt / 0.7)
  $('#fondu').style.opacity = String(noir)
  if (noirTenir && noir === noirVise) { const t = noirTenir; noirTenir = null; t() }
  masque.image(R.camera.position, [plume.racine.position.clone().setY(plume.racine.position.y + 0.3)])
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

// Pour le robot (outils/jouer-pont.cjs) : ce que la page montre, et où toucher à l'écran.
declare global { interface Window { pont: unknown } }
window.pont = {
  etat: () => ({ lieu: etat.lieu, pret, ouverts: nav.ouverts.map((t) => t.vers), posees: [...posees], pont: etat.faits['pont.etat'], planches: etat.faits['pont.planches'], mains: [...etat.mains], lecture: !$('#lecture-pres').hidden, enCours: etat.enCours?.moment ?? null, bulle: $('#bulle').hidden ? null : $('#dit').textContent, fin: !$('#fin').hidden, noir, journal: [...journal] }),
  ou: (vers: string) => nav.ecran(vers, R.camera, canvas),
  ordre: () => [...ORDRE],
  figer: () => R.renderer.setAnimationLoop(null),
  avancer: (s: number, pas = 1 / 30) => { for (let t = 0; t < s; t += pas) image(pas); R.renderer.render(R.monde, R.camera) },
  rendre: () => R.renderer.render(R.monde, R.camera),
  boite: (nom: string) => { const o = objetLieu(nom)?.racine as Object3D | undefined; return o ? new Box3().setFromObject(o) : null },
}
