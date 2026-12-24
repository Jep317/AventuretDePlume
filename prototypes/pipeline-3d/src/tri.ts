// Le premier tableau JOUABLE de la poste : l'entrée de Plume, la sacoche, puis le tri au casier (moments
// la-sacoche, trier.l1 à trier.l3, fin-du-tri). Mis en scène « vivant » (lot D du 21/12, plan : mémoire
// plume-prologue-3d-vivant-plan) : Plume appelle depuis le seuil, Barnabé répond, elle le rejoint en sautillant ;
// personne n'est immobile (src/vie.ts) ; la caméra va d'une vue à l'autre (src/camera.ts) ; chacun parle
// (src/voix.ts : on attend la fin de la voix) ; ce que l'enfant doit FAIRE est dit par Plume (R10, R11), se
// réentend au bouton haut-parleur, la cible brille (plus de doigt : il jouait à la place de l'enfant).
// La page ne décide de rien sur l'histoire : le vrai moteur de l'aventure (src/adventure) dit ce qui se
// passe, pas à pas ; la page le montre en 3D et lui renvoie ce que l'enfant a touché.
//   - « dit » : la bulle et la voix (sauf un texte à lire) ; les répliques à repère (R9 à R12) ont leur mise en scène ;
//   - « temps » : joué en image, écrit seulement au journal (l'enfant ne lit pas encore) ;
//   - « geste » toucher la sacoche (la-sacoche) : Barnabé la tend (src/donner.ts, sans fente), l'enfant la touche,
//     Plume la prend ; puis elle passe portée en bandoulière (la pièce `sacoche` du vestiaire de Plume) ;
//   - « geste » (glisser une lettre sur le casier) : Barnabé tend la lettre, Plume la prend (src/donner.ts),
//     puis l'enfant touche une case ; le moteur dit si c'est la bonne (noyau/gestes.ts, issueAt). Bonne case :
//     Plume y glisse la lettre (R12). Mauvaise : la réplique du moteur et l'aide suivante (situer, comparer,
//     découper, lire ensemble), comme sur l'écran d'essai.
// Les noms des cases, de l'enveloppe et toutes les répliques viennent des fiches de l'histoire (aucun texte écrit ici).
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'
import { SonDesLieux } from './ambiance-lieux'
import { Box3, BoxGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Raycaster, Vector2, Vector3, type Object3D } from 'three'
import { begin, listActions, step, waiting, type Attente } from '../../../src/adventure/noyau/actions'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { casesOf, expectedCase, issueAt, type Geste } from '../../../src/adventure/noyau/gestes'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Case, Etat, Pas } from '../../../src/adventure/noyau/types'
import { aidAfter, mayBeSpoken, type Aide } from '../../../src/adventure/noyau/voix'
import { compareLetters, cutText, isWord } from '../../../src/adventure/socle/aides'
import { HISTOIRE as H, jumpToMoment, openSession, type Seance } from '../../../src/adventure/ecran/partie'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Camera, type Vue } from './camera'
import { ajouter as ajouterDecor, animer as animerDecor, lire as lireDecor, placer as placerDecor } from './decor'
import { farcesOuvertes, lireFarces, monterFarces, UTILES } from './farces'
import { ChoixDePres } from './choix-de-pres'
import { DonnerGlisser, T as TEMPS } from './donner'
import { plaque, poser } from './etiquette'
import { vueDePres } from './lire'
import { octets, rendu } from './rendu'
import { avantLaCasquette } from './vestiaire'
import { Tiroir } from './tiroir'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Personnage, Piece, type FichePiece } from './personnage'
import { montrerVers, PETIT, Sautiller, tourner, Vivant, vivre } from './vie'
import { Voix } from './voix'
import './page.css'
import { depart, ENCHAINE, garder, relireEtat, signalerFin } from './enchaine'
import { souvenirs } from './souvenirs'
import type { Point } from './reprise'
import './tri.css'
import './arrivee.css'

const GLB = import.meta.glob(['../modele/barnabe/barnabe.glb', '../modele/plume/plume.glb', '../modele/objets/{lettre,casier_tri,poste,sacoche_main}.glb', '../modele/objets/poste_*.glb', '../modele/objets/qg_vieux_meuble.glb', '../modele/plume/sacoche.glb', '../modele/barnabe/platre.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/barnabe/barnabe.png', '../modele/plume/plume.png', '../modele/objets/{lettre,casier_tri,poste,sacoche_main}.png', '../modele/objets/poste_*.png', '../modele/objets/qg_vieux_meuble.png', '../modele/plume/sacoche.png', '../modele/barnabe/platre.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/barnabe/barnabe.json', '../modele/plume/plume.json', '../modele/objets/{lettre,casier_tri,poste,sacoche_main}.json', '../modele/objets/poste_*.json', '../modele/objets/qg_vieux_meuble.json', '../modele/plume/sacoche.json', '../modele/barnabe/platre.json'], { import: 'default', eager: true }) as Record<string, unknown>
// Le casier (scene/tri.json) et la sacoche tendue (scene/sacoche.json, même placement, contrôlé à part) ; le décor
// de la poste (lot B, scene/poste.decor.json) s'ajoute aux meubles, loin des gestes (src/decor.ts).
const DEF0 = structuredClone((await import('../scene/tri.json')).default) as unknown as DefTableau
const DEF_SACOCHE = (await import('../scene/sacoche.json')).default as unknown as DefTableau
DEF0.objets.push(DEF_SACOCHE.objets.find((o) => o.id === DEF_SACOCHE.geste!.objet)!)
const DECOR_JSON = (await import('../scene/poste.decor.json')).default
const DECOR = lireDecor(DECOR_JSON)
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
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? id

// ─── Les écritures (celles de l'écran d'essai : imprimerie Andika, attachée Playwrite France Traditionnelle) ───
for (const [nom, url] of [['Andika', andika], ['Playwrite FR Trad', attachee]]) {
  const f = new FontFace(nom, octets(url))
  await f.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(f)
}

// ─── Le décor, les personnages, les gestes ───────────────────────────────────
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas)
avantLaCasquette()                               // Plume ne la reçoit qu'au soir de la tournée
const T = await Tableau.monter(DEF, res)
const decors = placerDecor(T, DECOR)
// Les farces de la poste (lot F1, src/farces.ts) : le coucou, le globe, les bottes… pour le plaisir, seulement quand rien
// d'autre ne se passe (le tri est un défi : ni pendant la sacoche ni pendant les cases, ni pendant une réplique ou un geste).
const farces = monterFarces((id) => T.meubles.get(id) ?? T.objets.get(id), R.monde, lireFarces(DECOR_JSON))
await R.habiller(T, (c) => PNG['../modele/' + c])
const casier = T.meubles.get(DEF.geste!.dans!)!
const lettre = T.objets.get(DEF.geste!.objet)!
const fentes = casier.fiche.prises.filter((p) => p.genre === 'fente').map((p) => p.nom)
// Un geste par case : le même début (tendre, prendre, regarder), une fin par case.
const premier = new DonnerGlisser(T, { fente: fentes[0] }, { toutes: fentes })
const gestes = fentes.map((f, i) => (i ? new DonnerGlisser(T, { fente: f }, { comme: premier }) : premier))
// La sacoche : Barnabé la tend, Plume la prend et la garde devant elle (pas de meuble à fente).
const sacoche = T.objets.get(DEF_SACOCHE.geste!.objet)!
const donnerSacoche = new DonnerGlisser(T, { ...DEF_SACOCHE.geste!, dans: undefined, fente: undefined })
// Puis elle la porte en bandoulière : la pièce du vestiaire, chargée d'avance et rangée.
const plume = T.persos.get(DEF_SACOCHE.geste!.a!)!
const barnabe = T.persos.get(DEF_SACOCHE.geste!.qui)!
const portee = plume.porter(await Piece.lire(await res.glb('plume/sacoche.glb'), (await res.fiche('plume/sacoche.json')) as FichePiece))
portee.material = new MeshStandardMaterial({ map: await R.image(PNG['../modele/plume/sacoche.png']), roughness: 0.82 })
portee.castShadow = portee.receiveShadow = true
// Ce qu'on touche : toute la sacoche, sangle comprise (une boîte invisible un peu plus grande qu'elle).
const toucherSacoche = (() => {
  const b = new Box3().setFromObject(sacoche.racine)
  sacoche.racine.updateMatrixWorld(true)
  b.applyMatrix4(sacoche.racine.matrixWorld.clone().invert())
  const t = b.getSize(new Vector3()).addScalar(0.05)
  const m = new Mesh(new BoxGeometry(t.x, t.y, t.z), new MeshBasicMaterial({ visible: false }))
  b.getCenter(m.position)
  sacoche.racine.add(m)
  return m
})()
function porterSacoche(oui: boolean): void {
  if (oui) plume.remettre('sacoche')
  else plume.retirer('sacoche')
  sacoche.racine.visible = !oui
}
// Les lettres en vrac qui attendent (B4, « le pire, c'est ça » : Barnabé les montre). Posées à l'arrière du dessus
// du casier, loin des gestes (les mains passent devant les cases) ; une de moins à chaque lettre qu'il tend.
const tas = (() => {
  const b = new Box3().setFromObject(casier.racine)
  casier.racine.updateMatrixWorld(true)
  b.applyMatrix4(casier.racine.matrixWorld.clone().invert())
  const l: Object3D[] = []
  for (const [i, [x, z, r]] of ([[-0.05, -0.035, 0.25], [0.0, -0.045, -0.35], [-0.03, -0.03, 0.9]] as const).entries()) {
    const c = lettre.racine.clone(true)
    c.visible = true
    c.position.set(b.min.x + (b.max.x - b.min.x) * 0.5 + x, b.max.y + 0.0045 * i, b.min.z + (b.max.z - b.min.z) * 0.5 + z)
    c.rotation.set(0, r, 0)
    casier.racine.add(c)
    l.push(c)
  }
  return l
})()
const montrerTas = (n: number) => tas.forEach((c, i) => (c.visible = i < n))
const milieuTas = () => tas[0].getWorldPosition(new Vector3())
// Leur place du tableau contrôlé (scene/tri.json) : Plume y revient toujours avant un geste.
const placePlume = plume.racine.position.clone()
const lacetPlume = plume.racine.rotation.y
const lacetBarnabe = barnabe.racine.rotation.y

// ─── Les cases : leur nom (lu dans les fiches) et ce qu'on touche ────────────────
interface CaseVue { id: string; fente: string; etiquette: Mesh; cible: Mesh }
let casesVues: CaseVue[] = []
function poserCases(cases: Case[]): void {
  if (casesVues.length) return
  casesVues = cases.map((c, i) => {
    const e = casier.fiche.etiquettes!.find((x) => x.nom === fentes[i])!
    const f = casier.fiche.prises.find((x) => x.nom === fentes[i])!
    // Pas de nom inventé : une case sans étiquette dans les fiches reste vierge (« à écrire »).
    const m = plaque(R.renderer, c.etiquette ?? '', 'Andika', e.largeur, e.hauteur, '#2A1E14', '#F3E6C8', 1, undefined, cases.map((x) => x.etiquette ?? ''))
    m.position.set(e.centre[0], e.centre[1], e.centre[2] + 0.0006)
    casier.racine.add(m)
    // La zone qu'on touche : l'ouverture et son étiquette.
    const bas = e.centre[1] - e.hauteur / 2, haut = f.centre[1] + (f.hauteur ?? 0.08) * 0.8
    const cible = new Mesh(new BoxGeometry(f.largeur ?? 0.13, haut - bas, 0.03), new MeshBasicMaterial({ visible: false }))
    cible.position.set(f.centre[0], (bas + haut) / 2, f.centre[2])
    casier.racine.add(cible)
    return { id: c.id, fente: fentes[i], etiquette: m, cible }
  })
}
function teinter(c: CaseVue, couleur: string): void {
  ;(c.etiquette.material as MeshStandardMaterial).color.set(couleur)
}

// Le nom sur l'enveloppe, peint sur la lettre (et laissé sur chaque lettre rangée).
let nomSurLettre: Mesh | null = null
function ecrireLettre(texte: string): void {
  if (nomSurLettre) lettre.racine.remove(nomSurLettre)
  const e = lettre.fiche.etiquettes!.find((x) => x.nom === 'nom')!
  // Un nom sur une ligne ; une adresse, ou un nom long, passe à la ligne au lieu de devenir minuscule.
  nomSurLettre = poser(plaque(R.renderer, texte, 'Playwrite FR Trad', e.largeur, e.hauteur, '#2B3A8C', null, texte.length > 12 ? 2 : 1), e)
  lettre.racine.add(nomSurLettre)
}
const rangees: Object3D[] = []

// ─── Les caméras ─────────────────────────────────────────────────────────────
// Dans la pièce : sur un écran étroit, on ouvre l'angle au lieu de reculer (Camera.ouvrir). Le 7e nombre : l'angle.
const VUES: Record<string, Vue> = {
  large: [0.1, 1.2, 2.75, 0.1, 0.85, -0.6, 58],       // toute la pièce, comme l'image 2D (lot B)
  seuil: [0.75, 0.95, 1.8, 1.62, 0.54, -0.1, 45],     // la porte seule : Plume appelle du seuil, Barnabé n'est pas dans l'image
  jeu: [0.3, 1.1, 2.6, -0.05, 0.55, -0.15, 32],       // Barnabé, Plume et le casier
  montrer: [0.55, 1.5, 1.5, -0.32, 0.5, -0.25, 38],  // B4 : de côté, le bras de Barnabé tendu vers les lettres en vrac
  sacoche: [0.9, 0.95, 1.4, -0.25, 0.6, 0.05, 32],    // la sacoche tendue, devant le bureau (pas devant le casier)
  // Le casier de face, entre Barnabé et Plume (l'ancienne vue passait derrière la tête de Plume, qui le cachait).
  tri: [-0.05, 1.25, 0.9, -0.19, 0.48, -0.29, 32],
}
const cam = new Camera(R)
cam.ouvrir(32)
/** Au moment de choisir : le casier de face, tout près, personne devant (src/choix-de-pres.ts). */
const pres = new ChoixDePres(cam)
function boutonsVue(nom: string): void {
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => {
  cam.libre = false
  pres.fermer()
  cam.poser(VUES[b.dataset.vue!] ?? VUES.tri)
  cam.libre = true                 // l'adulte a choisi : la caméra ne bouge plus d'elle-même (jusqu'à Recommencer)
  boutonsVue(b.dataset.vue!)
}))
/** Les six noms, à côté des panneaux de la page (l'enveloppe et les aides, à droite). */
const lireLeCasier = () => pres.ouvrir(casesVues.map((c) => ({ id: c.id, plaque: c.etiquette })), {
  cacher: [plume.racine, barnabe.racine, lettre.racine],
  avec: casesVues.map((c) => c.cible),
  marges: { droite: innerWidth - $('#tri-bas').getBoundingClientRect().left + 16, gauche: 72 },
})

// ─── Le temps de la page ─────────────────────────────────────────────────────
let horloge = 0
let attentes: { fin: number; tenir: () => void }[] = []
/** Attend `s` secondes de l'horloge de la page (accélérée par #vite). */
const attendre = (s: number) => new Promise<void>((tenir) => attentes.push({ fin: horloge + s, tenir }))
let partie = 0                      // une partie neuve oublie tout ce que la précédente attendait
class Abandon extends Error {}
const encore = (n: number) => { if (n !== partie) throw new Abandon() }

// ─── La voix (src/voix.ts : on attend la fin de la voix ; mêmes réglages que l'écran d'essai) ───
const voix = new Voix({
  reglages: { plume: { pitch: 1.1, rate: 1 }, barnabe: { pitch: 0.6, rate: 0.9 } },
  muet: params.has('muet'),
  permis: (texte, ensemble) => mayBeSpoken(H, texte, ensemble),
  rythme: (qui) => T.persos.get(qui)?.fiche.parole?.rythme ?? 1,
})
let bulles = 0
async function dire(qui: string, texte: string, o: { consigne?: boolean } = {}): Promise<void> {
  const n = partie
  if (voix.occupee && !(await voix.place())) return encore(n)
  const moi = ++bulles
  bulle(qui, texte)
  noter(`${nomDe(qui)} : ${texte}`)
  if (o.consigne) $('#reentendre').hidden = false      // même coupée, elle se réentend
  if (voix.saute(qui, texte, o.consigne)) return bulle(null)          // l'enfant est passé à la suite
  await voix.dire(qui, texte, o)
  encore(n)
  if (moi === bulles) bulle(null)      // coupée par une réplique suivante : la bulle est à elle
}
$('#reentendre').onclick = () => { const c = voix.consigne; if (c) { bulle(c.qui, c.texte); void voix.reentendre().then(() => bulle(null)) } }

// ─── La vie : personne n'est immobile ────────────────────────────────────────
const viePlume = new Vivant(plume, { graine: 5 })
const vieBarnabe = new Vivant(barnabe, { graine: 17, repertoire: [{ nom: 'hausser', poids: 0.4 }, { nom: 'etirer', poids: 0.35 }], calme: 9 })
const tete = (b: Personnage) => b.versMonde(b.position('head'))
const humeur = { plume: { content: 0.6 } as Record<string, number>, barnabe: { triste: 0.15 } as Record<string, number> }   // bourru et blessé, pas fâché (Jérémie, 21/12 : trop sévère)
const regard = { plume: () => tete(barnabe), barnabe: () => tete(plume) }
/** Combien Barnabé, assis, tend le bras vers le tas (pose « montrerR » dosée ; contrôlée par outils/montrer-tas.ts). */
const MONTRER_TAS = 0.75
let trajet: { s: Sautiller; t: number; tenir: () => void } | null = null
let lacet = lacetPlume
/** Plume salue et se réjouit tournée vers nous : de profil vers Barnabé, son aile droite entrait de 11 cm dans le casier
 *  de tri (outils/trajets.ts, 21/12). `versLacet` : où elle se tourne, doucement (vie.ts, tourner) ; null : elle reste. */
let versLacet: number | null = null
const FACE = -0.1          // vers nous, un peu vers Barnabé : ni le casier (à sa droite) ni le plâtre (devant elle)
let fete: Promise<void> = Promise.resolve()
/** Le geste suivant (tendre une lettre, la sacoche) part de sa place de profil : on attend `fete` avant de le lancer. */
function feter(nom: string, poids = 1): Promise<void> {
  fete = (async () => {
    versLacet = FACE
    await attendre(0.3)
    await viePlume.jouer(nom, poids)
    versLacet = lacetPlume
    while (Math.abs(lacet - lacetPlume) > 0.01) await attendre(0.05)
    lacet = lacetPlume
    versLacet = null
  })()
  return fete
}

/** Entre deux gestes : chacun vit (src/vie.ts) ; Plume peut se déplacer en sautillant. */
const repos = {
  jouer(_t: number) {
    let accroupi = 0
    if (trajet) {
      const a = trajet.s.a(trajet.t)
      plume.racine.position.copy(a.pos)
      accroupi = a.accroupi
      lacet = a.lacet
      if (a.fini) { const f = trajet.tenir; trajet = null; f() }
    }
    plume.racine.rotation.y = lacet
    plume.racine.updateMatrixWorld(true)
    const parle = !!voix.parle
    vivre(plume, viePlume, { t: horloge, plus: accroupi > 0.001 ? [{ nom: 'accroupir', u: accroupi }] : [], regard: regard.plume(), ecoute: parle, humeur: humeur.plume, bouche: voix.bouche('plume') })
    vieBarnabe.libre = !parle
    vivre(barnabe, vieBarnabe, { t: horloge, regard: regard.barnabe(), ecoute: parle, humeur: humeur.barnabe, bouche: voix.bouche('barnabe') })
    montrerVers(barnabe, 'R', milieuTas(), vieBarnabe.dose('montrerR') / MONTRER_TAS)
  },
}
/** Plume sautille par ces points ; tenu à l'arrivée. */
const sautiller = (points: Vector3[]) => new Promise<void>((tenir) => { trajet = { s: new Sautiller(points, PETIT, 0.08, viePlume), t: 0, tenir } })

// ─── Ce qui brille (la cible d'une consigne) ; plus de doigt qui la tapote (Jérémie, 21/12 : trop gros indice) ───
let brillent: MeshStandardMaterial[] = []
function briller(objs: Object3D[]): void {
  for (const m of brillent) m.emissive.set('#000000')
  brillent = []
  for (const o of objs) o.traverse((x) => {
    const m = (x as Mesh).material as MeshStandardMaterial | undefined
    if ((x as Mesh).isMesh && m?.isMeshStandardMaterial && m.visible !== false) brillent.push(m)
  })
}
// ─── Le moteur ───────────────────────────────────────────────────────────────
const memoire = new Map<string, string>()
const stock = { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => void memoire.set(k, v), removeItem: (k: string) => void memoire.delete(k) }
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
let seance: Seance
let etat: Etat
const journal: string[] = []
function noter(s: string): void {
  journal.push(s)
  $('#journal').textContent = journal.slice(-14).join('\n')
}

let attente: Attente | null = null
let anim = { g: repos as { jouer(t: number): unknown }, t: 0, jusqua: 0, puis: undefined as (() => void) | undefined }
/** Joue un geste de `de` à `jusqua` ; tenu à l'arrivée. */
const jouerGeste = (g: { jouer(t: number): unknown }, de: number, jusqua: number) => new Promise<void>((r) => { anim = { g, t: de, jusqua, puis: r } })
const auRepos = () => { anim = { g: repos, t: 0, jusqua: 1e9, puis: undefined } }
let pret = false            // l'enfant peut toucher
preterOuverture(() => pret)
let fausse: string | null = null
let touche: ((id: string) => void) | null = null
let etape = 'entree'

/** Une partie neuve menée par le moteur jusqu'à la sacoche (l'arrivée jouée en coulisse). `#tri` : directement au premier tri. */
const DEPART = params.has('tri') ? 'trier.l1' : 'la-sacoche'
async function commencer(reprise: Point | null = null): Promise<void> {
  const n = ++partie
  voix.couper()
  for (const a of attentes) a.tenir()
  attentes = []
  memoire.clear()
  const s0 = openSession(stock, { compagnon: 'owl', etoiles: {} }, 7)
  seance = jumpToMoment(stock, { ...s0, ctx: { ...s0.ctx, version: VERSION } }, 7, DEPART)
  // Reprise (src/reprise.ts) : la sacoche est portée, des lettres sont déjà dans le casier.
  const repris = relireEtat(H, reprise)
  etat = repris ?? seance.etat
  journal.length = 0
  noter(`partie neuve, version ${VERSION} ; le moteur a joué ce qui précède, puis commencé « ${DEPART} »`)
  for (const r of rangees.splice(0)) R.monde.remove(r)
  pres.fermer()
  casesVues.forEach((c) => teinter(c, '#FFFFFF'))
  $('#fin').hidden = true
  $('#reentendre').hidden = true
  $('#enveloppe').hidden = true
  bulle(null)
  vois(null)
  briller([])
  pret = false
  touche = null
  trajet = null
  cam.libre = false
  boutonsVue('')
  const auTri = !!repris || DEPART !== 'la-sacoche'
  porterSacoche(auTri)
  lettre.racine.visible = auTri
  if (repris) {
    noter('partie reprise')
    for (const m of ix.moments.values()) if (m.id.startsWith('trier.') && etat.joues[m.id]) {
      const g = m.pas.find((p): p is Geste => p.t === 'geste')!
      poserCases(casesOf(H, g))
      ecrireLettre(textToShow(H, etat, g.defi!, VERSION, g.objet)?.texte ?? '')
      const fente = casesVues.find((c) => c.id === expectedCase(H, g))!.fente
      gestes[fentes.indexOf(fente)].jouer(TEMPS.fin - 0.02)      // la lettre au bout du geste, sans le montrer
      ranger(fente)
    }
  }
  montrerTas(auTri ? tas.length - 1 - rangees.length : tas.length)
  vieBarnabe.tenir('montrerR', 0)
  plume.racine.position.copy(placePlume)
  lacet = lacetPlume
  versLacet = null
  humeur.plume = { content: 0.6 }
  regard.plume = () => tete(barnabe)
  regard.barnabe = () => tete(plume)
  auRepos()
  $('#fondu').style.opacity = '1'
  noir = 1
  try {
    if (!auTri && !params.has('sansentree')) await entrer(n)
    else { cam.poser(VUES.jeu); await fondu(0) }
    etape = 'moteur'
    await avancer(n)
  } catch (e) {
    if (!(e instanceof Abandon)) throw e
  }
}

/** Une copie de la lettre reste dans sa case ; elle dépasse un peu, pour qu'on la voie rangée (le geste la pousse au fond). */
function ranger(fente: string): void {
  const copie = lettre.racine.clone(true)
  copie.position.addScaledVector(casier.priseMonde(fente).entree, -0.045)
  R.monde.add(copie)
  rangees.push(copie)
}

/** Le seuil : Plume y appelle (R9) avant d'avoir vu Barnabé ; elle ne le rejoint que lorsqu'il répond (B1). */
const SEUIL = new Vector3(1.6, 0, 0.05)
/** L'entrée : la porte seule à l'image, Plume entre et s'arrête sur le seuil, sans voir personne (Jérémie, 23/12 : elle
 *  demandait « il y a quelqu'un ? » en face de Barnabé). */
async function entrer(n: number): Promise<void> {
  etape = 'entree'
  const dehors = new Vector3(2.25, 0, 0.02)
  plume.racine.position.copy(dehors)
  lacet = -Math.PI / 2
  regard.plume = () => new Vector3(0.6, 0.75, 0.9)         // devant elle, dans la pièce : pas vers Barnabé
  regard.barnabe = () => new Vector3(1.8, 0.8, 0)          // Barnabé regarde la porte
  cam.poser(VUES.seuil)
  await fondu(0)
  encore(n)
  await attendre(0.4)
  encore(n)
  await sautiller([dehors, new Vector3(1.85, 0, 0.04), SEUIL.clone()])
  encore(n)
}
/** Du seuil à sa place, devant Barnabé (rien à faire si elle y est déjà). */
async function rejoindre(n: number): Promise<void> {
  if (plume.racine.position.distanceTo(placePlume) < 0.05) return
  await sautiller([plume.racine.position.clone(), new Vector3(1.05, 0, 0.05), new Vector3(0.7, 0, 0.03), placePlume.clone()])
  encore(n)
  lacet = lacetPlume
  regard.barnabe = () => tete(plume)
}

/** Le moteur, pas à pas. */
async function avancer(n: number): Promise<void> {
  for (;;) {
    encore(n)
    attente = waiting(H, etat, seance.ctx)
    if (!attente) {
      // Le moment est fini : le suivant du tri, ou la fin du tri.
      const a = listActions(H, etat, seance.ctx).find((x) => x.type === 'jouer' && (x.moment.startsWith('trier.') || x.moment === 'fin-du-tri'))
      if (!a || a.type !== 'jouer') return finir(n)
      // Enchaîné : la fin du tri se joue dans la tournée (T1), qui la reprend du début.
      if (ENCHAINE && a.moment === 'fin-du-tri') return finir(n)
      if (a.moment.startsWith('trier.')) garder(etat)
      noter(`le moteur propose « ${a.moment} » : commencé`)
      etat = begin(H, etat, seance.ctx, a)
      continue
    }
    const { moment, pas } = attente
    noter(`${moment.id}, pas ${attente.rang + 1} : ${pas.t}${pas.t === 'temps' ? ` (${pas.montre})` : pas.t === 'dit' && pas.cle ? ` ${pas.cle}` : ''}${attente.aides ? ` (aides : ${attente.aides})` : ''}`)
    if (moment.id === 'fin-du-tri' && pas.t !== 'dit') return finir(n)
    const ensuite = moment.pas.slice(attente.rang + 1)
    if (pas.t === 'temps') {
      // Joué en image, jamais écrit pour l'enfant (le texte reste au journal).
      // Barnabé tend la sacoche au moment où la fiche le dit : le temps qui précède la consigne et le geste.
      if (moment.id === 'la-sacoche' && ensuite.findIndex((p) => p.t === 'geste') <= 1 && ensuite.some((p) => p.t === 'geste')) lancerSacoche()
      await attendre(0.5)
    } else if (pas.t === 'dit') {
      await jouerDit(n, moment.id, pas, ensuite)
    } else if (pas.t === 'geste' && pas.sur === 'casier-de-tri') {
      const issue = await attendreCase(n, attente, pas)
      etat = step(H, etat, seance.ctx, issue)
      continue
    } else if (pas.t === 'geste' && moment.id === 'la-sacoche') {
      const issue = await attendreSacoche(n, pas)
      etat = step(H, etat, seance.ctx, issue)
      continue
    } else if (pas.t !== 'effets') {
      noter(`pas non montré en 3D (${pas.t}) : fin du tableau`)
      return finir(n)
    }
    encore(n)
    etat = step(H, etat, seance.ctx)
  }
}

/** Une réplique et ce qui se joue autour. */
async function jouerDit(n: number, moment: string, pas: Extract<Pas, { t: 'dit' }>, ensuite: Pas[]): Promise<void> {
  if (pas.cle === 'R9') {
    // Plume appelle depuis le seuil et cherche des yeux : elle n'a encore vu personne.
    humeur.plume = { surpris: 0.25 }
    const d = dire(pas.qui, pas.texte)
    await attendre(1.7)
    encore(n)
    regard.plume = () => new Vector3(0.5, 1.1, -1.1)         // les étagères du fond
    await d
    return
  }
  if (pas.cle === 'R10') {
    // La consigne de la sacoche : quand elle est tendue, Plume se tourne vers l'enfant et dit quoi faire.
    while (anim.g === donnerSacoche && anim.t < TEMPS.part - 0.01) { await attendre(0.05); encore(n) }
    briller([sacoche.racine])
    voix.libre(dire(pas.qui, pas.texte, { consigne: true }))      // l'enfant peut déjà toucher
    return
  }
  if (pas.cle === 'R11') {
    // La consigne du tri, à la première lettre : quand Plume regarde la lettre, les six cases brillent.
    while (anim.t < TEMPS.vu - 0.01) { await attendre(0.05); encore(n) }
    briller(casesVues.map((c) => c.etiquette))
    voix.libre(dire(pas.qui, pas.texte, { consigne: true }))      // l'enfant peut déjà toucher
    return
  }
  if (moment.startsWith('trier.')) {
    // Barnabé dit à qui est la lettre et la tend en même temps.
    lancerTendre(ensuite)
    const d = dire(pas.qui, pas.texte)
    if (ensuite[0]?.t === 'geste') voix.libre(d); else await d
    return
  }
  if (moment === 'la-sacoche' && pas.cle === 'B1') {
    // Barnabé se présente blessé : la caméra s'approche ; ceux qui écoutent regardent celui qui parle.
    // « Par ici » : Plume le découvre et le rejoint pendant qu'il parle.
    regard.plume = () => tete(barnabe)
    humeur.plume = { content: 0.6 }
    void cam.aller(VUES.jeu, 2.6)
    const chemin = rejoindre(n)
    chemin.catch(() => {})             // partie recommencée en route : l'abandon est relu plus bas
    await dire(pas.qui, pas.texte)
    return chemin
  }
  if (moment === 'la-sacoche' && pas.cle === 'B4') {
    // « Mais le pire, c'est ça. » : il montre de la main les lettres en vrac sur le casier, les regarde, et Plume aussi.
    // La main reste tendue pendant B5 (« tout le monde attend ses lettres… ») et retombe quand il pense à sa sœur.
    vieBarnabe.tenir('montrerR', MONTRER_TAS)
    void cam.aller(VUES.montrer, 1.2)
    regard.barnabe = milieuTas
    regard.plume = milieuTas
  }
  if (moment === 'la-sacoche' && pas.cle === 'B6') {
    vieBarnabe.tenir('montrerR', 0)
    void cam.aller(VUES.jeu, 1.6)
    regard.barnabe = () => tete(plume)
    regard.plume = () => tete(barnabe)
  }
  if (moment === 'la-sacoche' && pas.cle === 'B7') {
    // Barnabé grogne (« Une chouette facteur ? ») : il hausse les épaules.
    void vieBarnabe.jouer('hausser', 0.8)
  }
  if (moment === 'la-sacoche' && (pas.cle === 'B5' || pas.cle === 'B6')) { humeur.barnabe = { triste: 0.6 }; if (pas.cle === 'B6') void vieBarnabe.jouer('triste', 0.8) }
  if (moment === 'la-sacoche' && pas.cle === 'B9') { humeur.barnabe = { content: 0.3 }; void vieBarnabe.jouer('oui', 0.7) }
  if (moment === 'la-sacoche' && pas.cle?.startsWith('PB')) humeur.plume = pas.cle === 'PB3' ? { content: 0.8 } : pas.cle === 'PB2' ? { triste: 0.5 } : { surpris: 0.4 }
  if (moment === 'la-sacoche' && pas.cle === 'B7') humeur.barnabe = { fache: 0.1 }
  if (moment === 'fin-du-tri') {
    void cam.aller(VUES.large, 2.6)
    humeur.barnabe = { content: 0.3 }
    void vieBarnabe.jouer('oui', 0.7)
  }
  await dire(pas.qui, pas.texte)
}

// ─── La sacoche ──────────────────────────────────────────────────────────────
// Barnabé la tend et la garde tendue (le geste s'arrête avant que Plume avance la main).
function lancerSacoche(): void {
  void cam.aller(VUES.sacoche, 1.8)
  anim = { g: donnerSacoche, t: 0, jusqua: TEMPS.part, puis: undefined }
}
/** L'enfant doit toucher la sacoche : rend l'issue du moteur une fois que Plume la porte. */
async function attendreSacoche(n: number, pas: Geste): Promise<string> {
  if (anim.g !== donnerSacoche) lancerSacoche()
  while (anim.t < TEMPS.part - 0.01) { await attendre(0.05); encore(n) }
  briller([sacoche.racine])
  pret = true
  etape = 'sacoche'
  const sac = new Promise<string>((r) => (touche = r))
  donnerLaMain(refaire)
  await sac
  encore(n)
  const issue = pas.issues.find((o) => o.id === issueAt(H, pas, pas.issues.find((x) => !x.aide)!.id))!
  noter(`l'enfant touche la sacoche : le moteur répond « ${issue.id} »`)
  briller([])
  voix.couper()
  bulle(null)
  $('#reentendre').hidden = true
  humeur.plume = { content: 1 }
  await jouerGeste(donnerSacoche, anim.t, donnerSacoche.duree - 0.02)
  encore(n)
  porterSacoche(true)
  auRepos()
  void cam.aller(VUES.jeu, 1.6)
  void feter('joie')
  await attendre(1.2)
  encore(n)
  await fete
  encore(n)
  return issue.id
}

function lancerTendre(ensuite: Pas[]): void {
  lettre.racine.visible = true
  montrerTas(Math.min(tas.filter((c) => c.visible).length, tas.length - 1 - rangees.length))
  const g = ensuite.find((p) => p.t === 'geste') as Geste | undefined
  const texte = g?.objet ? textToShow(H, etat, g.defi ?? '', VERSION, g.objet)?.texte ?? '' : ''
  ecrireLettre(texte)
  void cam.aller(VUES.tri, 1.4)
  anim = { g: gestes[0], t: 0, jusqua: TEMPS.vu, puis: undefined }
}

/** L'enfant touche une case : rend l'issue du moteur (la bonne case une fois la lettre rangée). */
async function attendreCase(n: number, a: Attente, pas: Geste): Promise<string> {
  const cases = casesOf(H, pas)
  poserCases(cases)
  const texte = textToShow(H, etat, pas.defi ?? '', VERSION, pas.objet)?.texte ?? ''
  if (anim.g !== gestes[0] || anim.jusqua < TEMPS.vu) anim = { g: gestes[0], t: anim.g === gestes[0] ? anim.t : 0, jusqua: TEMPS.vu, puis: undefined }
  $('#enveloppe').hidden = false
  // Les aides s'ajoutent, dans l'ordre du moteur (noyau/voix.ts).
  const aide = aidAfter(a.aides)
  montrerAide(aide, a.aides, texte, cases, expectedCase(H, pas))
  while (anim.t < TEMPS.vu - 0.01) { await attendre(0.05); encore(n) }
  if (!a.aides) briller(casesVues.map((c) => c.etiquette))
  void lireLeCasier()
  pret = true
  etape = 'case'
  const choix = new Promise<string>((r) => (touche = r))
  donnerLaMain(refaire)
  const id = await choix
  encore(n)
  const c = casesVues.find((x) => x.id === id)!
  const issue = pas.issues.find((o) => o.id === issueAt(H, pas, id))!
  noter(`l'enfant touche la case « ${id} » : le moteur répond « ${issue.id} »`)
  briller([])
  if (issue.aide) {
    fausse = id
    teinter(c, '#E8A79A')
    humeur.plume = { triste: 0.4, content: 0.2 }
    if (issue.dit) await dire(issue.dit.qui, issue.dit.texte)
    else await attendre(0.9)
    encore(n)
    humeur.plume = { content: 0.5 }
    return issue.id
  }
  // La bonne case : Plume se réjouit (R12) et y glisse la lettre ; quand elle est rangée, le moteur avance.
  pres.fermer()
  void cam.aller(VUES.tri, 0.8)
  fausse = null
  $('#enveloppe').hidden = true
  $('#reentendre').hidden = true
  humeur.plume = { content: 1 }
  const bravo = issue.dit ? dire(issue.dit.qui, issue.dit.texte) : Promise.resolve()
  await jouerGeste(gestes[fentes.indexOf(c.fente)], TEMPS.vu, TEMPS.fin - 0.02)
  encore(n)
  // La lettre reste dans sa case ; la suivante repartira de la main de Barnabé.
  ranger(c.fente)
  lettre.racine.visible = false
  auRepos()
  void feter('joie', 0.8)
  void cam.aller(VUES.jeu, 1.4)
  await bravo
  encore(n)
  await attendre(0.6)
  encore(n)
  await fete
  encore(n)
  return issue.id
}

const NOM_AIDE: Record<Aide, string> = { situer: 'situer', comparer: 'comparer', decouper: 'découper en syllabes', 'lire-ensemble': 'lire ensemble' }
function montrerAide(aide: Aide | null, rang: number, texte: string, cases: Case[], bonne: string | null): void {
  const boite = $('#aide')
  boite.hidden = !aide
  boite.replaceChildren()
  casesVues.forEach((c) => teinter(c, '#FFFFFF'))
  $('#nom-lettre').replaceChildren(document.createTextNode(texte))
  if (!aide) return
  const titre = document.createElement('b')
  titre.textContent = `Aide ${rang} : ${NOM_AIDE[aide]}`
  boite.append(titre)
  // Situer : la moitié des cases où ne se trouve pas la bonne s'estompe.
  const moitie = Math.ceil(cases.length / 2)
  const rangBonne = cases.findIndex((c) => c.id === bonne)
  casesVues.forEach((c, i) => { if (i < moitie !== rangBonne < moitie) teinter(c, '#8C8478') })
  const visee = cases.find((c) => c.id === fausse)?.etiquette
  if ((aide === 'comparer' || aide === 'decouper' || aide === 'lire-ensemble') && visee) boite.append(comparer(texte, visee))
  if (aide === 'decouper' || aide === 'lire-ensemble') $('#nom-lettre').replaceChildren(syllabes(texte))
  if (aide === 'lire-ensemble') {
    const b = document.createElement('button')
    b.textContent = 'Lire avec Plume'
    b.onclick = () => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) }
    boite.append(b)
    const c = casesVues.find((x) => x.id === bonne)
    if (c) teinter(c, '#FFE58A')
  }
}

/** Aide « comparer » : le texte tenu et la case visée à tort, lettre sous lettre (socle/aides.ts). */
function comparer(tenu: string, vise: string): HTMLElement {
  const lettres = isWord(tenu) && isWord(vise) ? compareLetters(tenu, vise) : null
  const proches = !!lettres && lettres.a.some((x) => !x.autre)
  const out = document.createElement('div')
  out.className = 'comparer imprimerie'
  for (const [qui, mot, l] of [['Tu tiens', tenu, lettres?.a], ['Tu as visé', vise, lettres?.b]] as const) {
    const ligne = document.createElement('div')
    const s = document.createElement('small')
    s.textContent = qui
    ligne.append(s)
    for (const x of l ?? [{ c: mot, autre: false }]) {
      const e = document.createElement('span')
      e.textContent = x.c
      if (x.autre && proches) e.className = 'autre'
      ligne.append(e)
    }
    out.append(ligne)
  }
  return out
}
/** Aide « découper » : les syllabes en deux couleurs qui alternent. */
function syllabes(texte: string): DocumentFragment {
  const f = document.createDocumentFragment()
  let n = 0
  for (const m of cutText(texte)) {
    for (const t of m.syllabes ?? [m.autre ?? '']) {
      const e = document.createElement('span')
      e.textContent = t
      if (m.syllabes) e.className = n++ % 2 ? 'syl-b' : 'syl-a'
      f.append(e)
    }
  }
  return f
}


function finir(n: number): void {
  if (n !== partie) return
  etape = 'fin'
  bulle(null)
  vois(null)
  briller([])
  $('#enveloppe').hidden = true
  $('#reentendre').hidden = true
  const fini = Object.keys(etat.joues).filter((m) => m.startsWith('trier.')).length
  if (ENCHAINE) { void attendre(1.2).then(() => fondu(1)).then(() => { if (n === partie) { souvenirs.retenir(H, seance.etat, etat); signalerFin() } }); return }
  $('#fin-texte').textContent = `Les ${fini} lettres sont triées. La suite (Margot qui passe avec son mot, les lettres envolées) n'est pas encore en 3D.`
  $('#fin').hidden = false
  noter(`fin du tableau ; moteur : ${Object.keys(etat.joues).join(', ')}`)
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

// ─── Le fondu au noir ────────────────────────────────────────────────────────
let noir = 1, noirVise = 1, noirTenir: (() => void) | null = null
function fondu(vers: number): Promise<void> {
  noirVise = vers
  return new Promise((r) => (noirTenir = r))
}

// ─── Toucher ─────────────────────────────────────────────────────────────────
const rayon = new Raycaster()
let appui: { x: number; y: number } | null = null
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
const farcesLibres = () => farcesOuvertes({ parle: !!voix.parle, defi: etape === 'sacoche' || etape === 'case' || etape === 'fin', geste: !!trajet || anim.t < anim.jusqua, noir })
const versRayon = (e: PointerEvent) => {
  const r = canvas.getBoundingClientRect()
  rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera)
}
// À la souris, une farce s'éclaire un peu au survol (jamais pendant le tri : le verrou est fermé).
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  versRayon(e)
  canvas.style.cursor = farces.survoler(farcesLibres() ? rayon : null) ? 'pointer' : ''
})
canvas.addEventListener('pointerleave', () => { farces.survoler(null); canvas.style.cursor = '' })
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
  versRayon(e)
  if (!pret || !touche) { if (farcesLibres()) farces.toucher(rayon); return }
  const id = visee(rayon)
  if (id) prendre(id)
})
/** Ce que vise un rayon : la sacoche, ou une case. */
function visee(r: Raycaster): string | null {
  if (etape === 'sacoche') return r.intersectObject(toucherSacoche).length ? 'sacoche' : null
  const t = r.intersectObjects(casesVues.map((c) => c.cible))[0]
  return pres.touche(r) ?? (t && casesVues.find((x) => x.cible === t.object)?.id) ?? null
}
function prendre(id: string): void {
  if (!pret || !touche) return
  pret = false
  signalerAgi()
  const f = touche
  touche = null
  f(id)
}
/** Touchée pendant qu'on parlait encore (src/passer.ts) : le toucher vaut maintenant. */
function refaire(r: unknown): (() => void) | null { const id = visee(r as Raycaster); return id ? () => prendre(id) : null }

$('#recommencer').onclick = () => void commencer()
$('#encore').onclick = () => void commencer()
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── L'image ─────────────────────────────────────────────────────────────────
// Les panneaux du bas restent au-dessus de la barre, même quand elle passe sur deux lignes (téléphone debout).
const caler = () => { $('#tri-bas').style.bottom = `${$('#barre').offsetHeight + 8}px`; $('#journal').style.bottom = $('#tri-bas').style.bottom }
addEventListener('resize', caler)
caler()
// Ce qu'on entend ici (src/ambiance-lieux.ts).
const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!voix.parle, lieu: () => 'village.poste', defi: () => etape === 'sacoche' || etape === 'case' })
function image(dt: number): void {
  son.image(dt)
  horloge += dt
  const prets = attentes.filter((a) => horloge >= a.fin)
  attentes = attentes.filter((a) => horloge < a.fin)
  for (const a of prets) a.tenir()
  voix.image(dt)
  cam.image(dt)
  pres.image(dt)
  viePlume.image(dt)
  vieBarnabe.image(dt)
  if (trajet) trajet.t += dt
  else if (versLacet !== null) lacet = tourner(lacet, versLacet, dt)
  animerDecor(decors, horloge)
  farces.image(horloge, dt)
  if (anim.t < anim.jusqua) {
    anim.t = Math.min(anim.jusqua, anim.t + dt)
    if (anim.t >= anim.jusqua && anim.puis) {
      const f = anim.puis
      anim.puis = undefined
      anim.g.jouer(anim.t)
      f()
    }
  }
  anim.g.jouer(anim.t)
  if (anim.g !== repos) {
    // Pendant un geste, le geste mène le corps ; la bouche suit la voix.
    plume.machoire(voix.bouche('plume'))
    barnabe.machoire(voix.bouche('barnabe'))
  }
  // Ce qui brille pulse doucement.
  const k = 0.18 + 0.16 * Math.sin(horloge * 4)
  for (const m of brillent) m.emissive.setRGB(k, k * 0.8, k * 0.2)
  noir += Math.sign(noirVise - noir) * Math.min(Math.abs(noirVise - noir), dt / 0.7)
  $('#fondu').style.opacity = String(noir)
  if (noirTenir && noir === noirVise) { const t = noirTenir; noirTenir = null; t() }
}
let avant = performance.now()
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(Math.max((now - avant) / 1000, 0), 0.2)     // jamais négatif (Android) ; plafond 0,2 s : une machine lente saute des images sans ralentir l'histoire
  avant = now
  image(dt * VITE)
  R.renderer.render(R.monde, R.camera)
})
void commencer(await depart())

// Pour le robot (outils/jouer-tri.cjs) : ce que la page montre, et où toucher une case à l'écran.
declare global { interface Window { tri: unknown } }
// Le tiroir du socle, fermé : celui que Plume ouvrira le soir (src/tournee.ts) est déjà là.
casier.racine.add(new Tiroir().groupe)

window.tri = {
  etat: () => ({ etape, moment: attente?.moment.id ?? null, pas: attente?.pas.t ?? null, aides: attente?.aides ?? 0, pret, joues: { ...etat.joues }, fin: !$('#fin').hidden, lettres: rangees.length, sacochePortee: plume.pieces.has('sacoche'), parle: voix.parle?.qui ?? null, bulle: $('#bulle').hidden ? null : $('#dit').textContent, brille: brillent.length, temps: horloge }),
  cases: () => casesVues.map((c) => c.id),
  /** Lire de près pour choisir : la hauteur des mots à l'écran (null : pas ouvert). */
  pres: () => pres.etat(),
  ou: (id: string) => {
    // Toucher au vrai endroit de l'écran : on projette le milieu de la case (ou du sac, pour « sacoche »).
    const c = casesVues.find((x) => x.id === id)
    const cible = id === 'sacoche' ? toucherSacoche : c?.cible
    if (!cible) return false
    const p = cible.getWorldPosition(new Vector3()).project(R.camera)
    const r = canvas.getBoundingClientRect()
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height }
  },
  camera: (v: number[]) => R.cadrer(v),
  /** La lettre tenue tout de suite, avec ce nom, vue de près (outils/lettre-mascottes.cjs) : la part du nom que la main cache. */
  lettreDePres: (texte: string) => { R.renderer.setAnimationLoop(null); plume.racine.position.copy(placePlume); plume.racine.rotation.y = lacetPlume; ecrireLettre(texte); const cache = premier.cache(); lettre.racine.visible = true; R.cadrer(vueDePres(lettre, 'nom', R.camera, 1.9)); R.renderer.render(R.monde, R.camera); return { cache } },
  vue: () => [...cam.vue(), R.camera.fov],
  vues: VUES,
  bonne: () => (attente?.pas.t === 'geste' ? expectedCase(H, attente.pas) : null),
  // Arrêter l'horloge (captures sans attendre) ; avancer de s secondes pas à pas.
  /** Les farces de la poste (lot F1) : noms, jouées, où les toucher (null hors de l'écran). */
  farces: () => ({ noms: [...farces.noms], jouees: farces.jouees(), ouvertes: farcesLibres() }),
  ouFarce: (nom: string) => { const p = farces.milieu(nom).project(R.camera); if (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || p.z > 1) return null; const r = canvas.getBoundingClientRect(); return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height } },
  poses: () => Object.fromEntries([...T.meubles, ...T.objets].filter(([id]) => UTILES.test(id)).map(([id, o]) => { const p = o.racine.getWorldPosition(new Vector3()); return [id, [p.x, p.y, p.z].map((v) => Math.round(v * 1000) / 1000).join(',')] })),
  figer: () => R.renderer.setAnimationLoop(null),
  avancer: (s: number, pas = 1 / 30) => { for (let t = 0; t < s; t += pas) image(pas); R.renderer.render(R.monde, R.camera) },
  rendre: () => R.renderer.render(R.monde, R.camera),
}
