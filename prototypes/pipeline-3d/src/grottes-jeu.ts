// Les grottes, JOUABLES (lot JD, solution D du pont), branchées sur le moteur (src/adventure/histoire/pont.ts :
// entree-des-grottes, la-galerie ; rive-est.ts : RD1). Le décor est celui du lot RG (grottes-monde.ts), inchangé.
//   D1 l'entrée : Plume monte le chemin ; on touche la bouche noire : elle s'approche, recule, n'ose pas (RD1) ;
//      Plume dit de lire la pierre, l'inscription gravée se lit de près ; on touche la corde, ou on la tire vers le bas :
//      un geste = un coup de cloche (23/12 ; avant : rester appuyé, que rien n'expliquait) ;
//      quand l'enfant s'arrête, le moteur reçoit le nombre de coups (trois / trop / trop-peu) ;
//      trop peu : seul l'écho répond ; trop : Mamie rit de loin ; on relit et on recommence ; trois : Mamie Bérénice sort de
//      l'ombre, prend le rouleau de la corde-guide ; la bouche se touche de nouveau : on entre avec elle ;
//   D2 la galerie : dans le noir, à l'écho (22/12) : Mamie passe devant, déroule la corde et sonne sa clochette ; l'onde
//      de lumière dessine un instant la grotte ; l'enfant touche du côté où elle a sonné et Plume, qui tremble, y va à
//      petits pas ; de l'autre côté, une flaque (elle se mouille les pattes et revient) ; jamais perdu, jamais pressé ;
//   D3 le carrefour : « Lis-moi les plaques » ; Mamie dit où elle veut aller (« Je veux revoir le jour, moi ! » ;
//      longue : « là où il y a des arbres ») ; on touche une plaque : le moteur juge ; la salle des cristaux : Mamie dit
//      non (réplique PROPOSÉE) et on relit ; la sortie : on monte la galerie de gauche ;
//   D4 la sortie du haut : l'odeur de mûre, la tache violette sur la corde nouée au crochet, le jour ; Mamie dit au
//      revoir (PROPOSÉ) et retourne dans le noir ; Plume sort à la lisière. La suite (le sentier jusqu'à la halte) est
//      celle de la page de la rive est (lot JR) : cette page s'arrête au seuil de la lisière.
//   D2 bis le brasero froid, juste avant le carrefour : le passage que seul Pistache ouvre (src/passages.ts,
//      salle-peinte.ts). Les autres le voient, en parlent, et continuent. Hors du moteur, jamais obligatoire ;
//   D3 bis la salle des cristaux, une fois la plaque de la sortie lue : le passage de Paillette (salle-cristaux.ts), pareil.
// La page ne décide rien : ce qui se touche est ce que le moteur propose ; rien ne désigne la réponse (au doigt rien ne
// brille ; à la souris, ce qu'on survole s'éclaire un peu). Sans Mamie, Plume n'entre pas (le moteur ne propose pas la
// galerie) : la bouche ne mène qu'à la cloche.
import { direLesChemins } from './chemins-dits'
import { annexes, SANS_ANNEXES } from './annexes'
import { SonDesLieux } from './ambiance-lieux'
import { Box3, BoxGeometry, CircleGeometry, Color, DirectionalLight, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, Raycaster, SphereGeometry, TorusGeometry, Vector3, type Object3D } from 'three'
import { begin, leave, listActions, play, start, step, waiting } from '../../../src/adventure/noyau/actions'
import { indexOf, newGame } from '../../../src/adventure/noyau/etat'
import { search } from '../../../src/adventure/noyau/explorer'
import { issueAt, type Geste } from '../../../src/adventure/noyau/gestes'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Contexte, Etat } from '../../../src/adventure/noyau/types'
import { $, params, signaler, surErreur, tenirJournal, VERSION, viserDuDoigt } from './page'
import { preparerDire } from './parole'
import { peutSeDire } from './permis'
import { AVENTURE } from '../../../src/adventure/histoire'
import { PAROLES_CLOCHE, PAROLES_ECHO } from '../../../src/adventure/histoire/pont'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { ajouter, lire as lireDecor, placer } from './decor'
import { depart as departDonne, ENCHAINE, signalerFin } from './enchaine'
import { chargerPolices } from './polices'
import { souvenirs } from './souvenirs'
import { Echo, clochette, tinter } from './echo'
import { monterEntree, monterGalerie } from './grottes-monde'
import { CHEMINS, cheminCorde, hauteur, le_long, surParoi } from './grottes-relief'
import { ChoixDePres } from './choix-de-pres'
import { Lecture, ecrire, type Style } from './lire'
import { farcesOuvertes, jouerSon, pourLeRobot } from './farces'
import { Navigation, jalonner, type DeclLieu, type ObjetLieu, type Touchable } from './navigation'
import { Personnage } from './personnage'
import { ECHO_NOM, PROPOSER as SON_ECHO } from './echo-farceur.textes'
import { jeuDemande, jouerAPart } from './jeux-a-part'
import { peutProposer, proposer } from './proposer'
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'
import { PAS_LA_SALLE, PLAQUE } from './guide.textes'
import { DELAIS, relancer } from './relance'
import { choisirEnLisant, veutOuvrir, type PageJeu } from './passage-jeu'
import { panneauOuvert, type Dire } from './panneau'
import { gagnerSouvenir, saitOuvrir } from './passages'
import { BRASERO, CRISTAUX, MOTS_CRISTAUX, PEINT } from './passages.textes'
import { octets, rendu } from './rendu'
import { BON_CRISTAL } from './salle-cristaux'
import { BONNE_PIERRE } from './salle-peinte'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import { Attentes } from './temps-page'
import { VIF, Vivant, vivre, type FormeSaut } from './vie'
import { aPied } from './marche'
import type { Trajet } from './envolee'
import { Voix } from './voix'
import { Droles } from './drole'
import FICHIER_ENTREE from '../scene/grottes-entree.decor.json'
import FICHIER_GALERIE from '../scene/galerie.decor.json'
import LIEU_ENTREE from '../scene/grottes-entree.lieu.json'
import './page.css'
import './tri.css'
import './arrivee.css'
import './gestes-pont.css'
import './a-relire.css'

const GLB = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.glb', '../modele/objets/{arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,hutte_roseaux,place_papillon}.glb', '../modele/objets/grottes_*.glb', '../modele/objets/nature_{stalagmites,flaque,goutte,champignon_luisant}.glb', '../modele/objets/grenier_chauve_souris*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.png', '../modele/objets/{arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,hutte_roseaux,place_papillon}.png', '../modele/objets/grottes_*.png', '../modele/objets/nature_{stalagmites,flaque,goutte,champignon_luisant}.png', '../modele/objets/grenier_chauve_souris*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.json', '../modele/objets/{arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,hutte_roseaux,place_papillon}.json', '../modele/objets/grottes_*.json', '../modele/objets/nature_{stalagmites,flaque,goutte,champignon_luisant}.json', '../modele/objets/grenier_chauve_souris*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
surErreur(signaler)
const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1
{
  await chargerPolices({ Andika: andika })
}

/** Répliques de la page, PROPOSÉES (à relire en jeu, puis à passer dans les fiches si elles restent). */
const PROPOSE = {
  salleLongue: 'Hum… par là, ça descend vers l’eau. Moi, je veux voir des arbres ! Relis bien.',
  // Les relances de l'entrée (lot CR7).
  ouverture: 'Il y a une grande ouverture toute noire, dans la colline…',
  mamieAttend: 'Mamie Bérénice m’attend devant l’ouverture.',
  revoir: 'Voilà le jour ! Moi, je retourne dans mon noir. À bientôt, Plume !',
}

// ─── Le moteur : une partie menée jusqu'au lendemain du prologue, puis à l'entrée des grottes ─────────
const H = AVENTURE
const ix = indexOf(H)
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [], version: VERSION }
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
/** La partie telle que la page la fabrique : ce qui change ensuite, c'est l'enfant (src/souvenirs.ts). */
const DEPART = etat
const { journal, noter } = tenirJournal(18)
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? (id === 'plume' ? 'Plume' : id === 'echo' ? 'L’écho' : id)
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
/** Le sol où l'on marche à l'entrée ; les pierres plates du seuil dépassent de 3,5 cm : on pose la patte dessus. */
const solEntree = (x: number, z: number) => Math.max(z > -2.15 && z < -1.75 && Math.abs(x) < 0.9 ? 0.035 : 0, hauteur(x, z))
const auSol = (x: number, z: number) => new Vector3(x, solEntree(x, z), z)

/** L'ombre de la gorge (la bouche est un vrai creux) : plus on est au fond, plus on est noir ; au seuil, en plein jour. */
const couleurs = new WeakMap<MeshStandardMaterial, Color>()
function ombrer(b: Personnage): void {
  const jour = ici === 'grottes.entree' ? Math.min(1, Math.max(0, (b.racine.position.z + 2.95) / 0.75)) : 1
  b.racine.traverse((o) => {
    for (const m of [(o as Mesh).material ?? []].flat() as MeshStandardMaterial[]) {
      if (!m.color) continue
      if (!couleurs.has(m)) couleurs.set(m, m.color.clone())
      m.color.copy(couleurs.get(m)!).multiplyScalar(jour * jour)
    }
  })
}

// ─── Le temps de la page, les trajets, les voix ───────────────────────────────────────────────────
let horloge = 0
const attentes = new Attentes(() => horloge)
const { attendre } = attentes
const trajets = new Map<Personnage, { s: Trajet; t: number; tenir: () => void }>()
const lacets = new Map<Personnage, number>()
function sautiller(b: Personnage, pts: Vector3[], pas = 0.4, forme: FormeSaut = VIF): Promise<void> {
  const j = jalonner([b.racine.position.clone(), ...pts], pas)
  return new Promise((tenir) => trajets.set(b, { s: aPied(j, b, [...gens.values()].find((g) => g.b === b)!.vie, forme), t: 0, tenir }))
}
const tourner = (b: Personnage, vers: Vector3) => lacets.set(b, Math.atan2(vers.x - b.racine.position.x, vers.z - b.racine.position.z))
/** Des points le long d'une galerie, de u0 à u1, décalés vers la droite de `d` (le sol du milieu suit la pente). */
function leLong(ch: keyof typeof CHEMINS, u0: number, u1: number, d = 0, n = 24): Vector3[] {
  return Array.from({ length: n + 1 }, (_, k) => { const a = le_long(CHEMINS[ch], u0 + ((u1 - u0) * k) / n); return a.p.clone().addScaledVector(a.droite, d) })
}

const REGLAGES: Record<string, { pitch: number; rate: number }> = { plume: { pitch: 1.1, rate: 1 }, [MAMIE]: { pitch: 0.8, rate: 0.85 }, echo: { pitch: 1.25, rate: 0.8 } }
const voix = new Voix({ reglages: REGLAGES, muet: params.has('muet'), permis: (t, ens) => peutSeDire(H, t, ens), rythme: (qui) => gens.get(qui)?.b.fiche.parole?.rythme ?? 1 })
const parole = preparerDire({
  voix, nomDe, noter, attendre, silence: 0.25,
  commence: (qui, geste) => { const g = gens.get(qui); if (g && !g.vie.occupe()) void g.vie.jouer(geste ?? (qui === 'plume' ? 'oui' : 'saluer'), 0.7) },
})
const dire = (qui: string, texte: string, geste?: string, consigne = false) => parole(qui, texte, consigne, geste)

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
const CRISTAUX_DIRECT = params.has('cristaux')
R.monde.add(nav.groupe)
let touche: ((t: Touchable) => void) | null = null
let pret = false
const objetLieu = (nom: string): ObjetLieu | undefined => { const c = galerie.salle.objets[nom] ?? galerie.cristaux.objets[nom]; if (c) return c; const o = T.meubles.get(nom); return o && { racine: o.racine, zones: o.fiche.zones } }
function attendreToucher(touchables: Touchable[]): Promise<Touchable> {
  const decl: DeclLieu = { lieu: ici, titre: 'Les grottes', vue: VUES.large, /* d'où partent les flèches : devant la bouche, elle entre */ plume: ici === 'grottes.entree' ? [0, 1, 0] : [0, 0, 0], touchables }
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
ecrire(R.renderer, M('cloche-des-grottes'), 'inscription', INSCRIPTION, PIERRE, INSCRIPTION.length <= 18 ? 1 : 4)   // « Tire vite 3 fois. » sur une seule ligne
const PLAQUES = ix.defis.get('plaques-du-carrefour')!.versions[VERSION]!.parObjet!
/** Des lignes courtes : le bout des plaques est caché par le pilier. */
const enLignes = (t: string) => t.replace(/ (du haut|des cristaux|par la)/g, '\n$1')
const motsDuCarrefour = ['sortie', 'salle'].map((nom) => ({ id: `case:${nom}`, plaque: ecrire(R.renderer, M('carrefour'), nom, enLignes(PLAQUES[nom]), BOIS, 3) }))
// Les deux plaques se lisent de près pour choisir : dans la vue du carrefour, elles sont trop petites au téléphone.
const pres = new ChoixDePres(cam)
nav.reperes.caches = () => pres.ouvert
$('#j-ai-lu').onclick = () => { voix.couper(); const f = aLu; aLu = null; f?.() }
let aLire = INSCRIPTION
$('#lire-ensemble').onclick = () => { voix.couper(); void voix.dire('plume', aLire, { lireEnsemble: true }) }
async function lirePres(o: Objet, nom: string, texte: string, style: Style, quoi: string): Promise<void> {
  aLire = texte
  await lecture.approcher(o, nom, texte, style, 1.4 / VITE)
  await new Promise<void>((r) => (aLu = r))
  noter(`l'enfant a lu ${quoi}`)
  await lecture.revenir(1.1 / VITE)
}
const lireInscription = () => lirePres(M('cloche-des-grottes'), 'inscription', INSCRIPTION, PIERRE, 'l\'inscription')
// Relire l'inscription pendant qu'on sonne : un petit bouton sur l'image.
const relire = $<HTMLButtonElement>('#relire')
relire.onclick = () => { if (!aLu) sonnerie?.relire() }

// ─── La cloche : toucher la corde ou la tirer vers le bas, un geste = un coup ─────────────────────
const zoneDe = (nom: 'corde' | 'inscription', marge: number) => {
  const z = M('cloche-des-grottes').fiche.zones![nom]
  const m = new Mesh(new BoxGeometry(z.demi[0] * 2 + marge, z.demi[1] * 2 + 0.1, z.demi[2] * 2 + marge), new MeshBasicMaterial({ visible: false }))
  m.position.set(...z.centre)
  M('cloche-des-grottes').racine.add(m)
  return m
}
const zoneCorde = zoneDe('corde', 0.16), zonePierre = zoneDe('inscription', 0)
/** La pierre s'éclaire pendant qu'on en parle (elle dit de lire, jamais combien de coups). */
// (une vraie lumière, sans halo : il cachait les mots)
const lueurPierre = { o: new PointLight('#FFD27A', 0, 1.8, 1.5), allumee: false, force: 0 }
{
  const e = M('cloche-des-grottes').fiche.etiquettes!.find((x) => x.nom === 'inscription')!
  lueurPierre.o.position.set(...e.centre).addScaledVector(new Vector3(...e.normale), 0.4).add(new Vector3(0, 0.22, 0))
  M('cloche-des-grottes').racine.add(lueurPierre.o)
}
async function enParlantDeLaPierre(dit: Promise<void>): Promise<void> {
  lueurPierre.allumee = true
  relire.classList.add('a-relire')
  await dit
  await attendre(0.6)
  lueurPierre.allumee = false
  relire.classList.remove('a-relire')
}
const rayon = new Raycaster()
const surCorde = (r: Raycaster) => r.intersectObject(zoneCorde, false).length > 0
const surPierre = (r: Raycaster) => !surCorde(r) && r.intersectObject(zonePierre, false).length > 0
/** `silence` : le temps depuis le dernier coup, compté image par image (0,1 s au plus) : une machine lente laisse plus de temps. */
let coups = 0, dernierCoup = 0, silence = 0
/** Le geste en cours à la cloche : il attend que l'enfant s'arrête de sonner, puis rend le nombre de coups. */
let sonnerie: { relire(): void } | null = null
/** Le doigt sur la corde : un coup dès qu'il l'a tirée de TIRE points, qu'il la lâche, ou qu'il la tient un instant. */
let prise: { id: number; y: number; sonne: boolean; tenue: ReturnType<typeof setTimeout> } | null = null
const TIRE = 26, TENUE_CORDE = 450, REBOND = 220, SILENCE_CLOCHE = 2.4     // points ; millisecondes ; millisecondes ; secondes
function coupDeCloche(): void {
  if (!sonnerie || !$('#lecture-pres').hidden) return
  if (performance.now() - dernierCoup < REBOND) return         // le rebond d'un doigt n'est pas un deuxième coup (il ne sonne pas)
  signalerAgi()
  coups++
  dernierCoup = performance.now()
  silence = 0
  entree.tirer(1)
  if (!prise) setTimeout(() => prise || entree.tirer(0), 160)
  entree.sonner()
  if (!params.has('muet')) tinter(330, -0.3, 1, 3)
  noter(`la cloche : ${coups} coup${coups > 1 ? 's' : ''}`)
  void gens.get('plume')!.vie.jouer('pencher', 0.6)
}
function lacherCorde(sonner: boolean): void {
  const p = prise
  if (!p) return
  clearTimeout(p.tenue)
  R.orbit.enabled = orbiteAvant
  prise = null
  if (sonner && !p.sonne) coupDeCloche()
  else entree.tirer(0)
}
let orbiteAvant = R.orbit.enabled
canvas.addEventListener('pointerdown', (e) => {
  if (!sonnerie || prise || !$('#lecture-pres').hidden) return
  versRayon(e)
  if (!surCorde(rayon)) return
  orbiteAvant = R.orbit.enabled
  R.orbit.enabled = false
  const p = { id: e.pointerId, y: e.clientY, sonne: false, tenue: setTimeout(() => { if (prise === p && !p.sonne) { p.sonne = true; coupDeCloche() } }, TENUE_CORDE) }
  prise = p
  entree.tirer(0.3)
})
addEventListener('pointermove', (e) => {
  if (!prise || e.pointerId !== prise.id || prise.sonne) return
  const k = (e.clientY - prise.y) / TIRE
  entree.tirer(Math.min(1, Math.max(0.3, k)))
  if (k >= 1) { prise.sonne = true; coupDeCloche() }
})
addEventListener('pointerup', (e) => { if (e.pointerId === prise?.id) lacherCorde(true) })
addEventListener('pointercancel', (e) => { if (e.pointerId === prise?.id) lacherCorde(false) })
preterOuverture(() => !!sonnerie)
let gesteDit = false
function sonner(): Promise<number> {
  coups = 0
  let lit = false
  relire.hidden = false
  const compte = new Promise<number>((rendre) => {
    sonnerie = {
      // Relu en cours de route : on recompte depuis le début, comme la pierre le demande.
      relire: () => { if (!lit) { lit = true; signalerAgi(); void lireInscription().then(() => { lit = false; coups = 0 }) } },
    }
    const guetter = () => {
      // le temps de l'enfant (temps réel, même quand la page va plus vite)
      if (!lit && !prise && coups > 0 && silence > SILENCE_CLOCHE) { sonnerie = null; relire.hidden = true; rendre(coups) }
      else void attendre(0.2).then(guetter)
    }
    guetter()
  })
  const { geste, relance } = PAROLES_CLOCHE
  relancer(compte, [
    { apres: DELAIS[0], dire: () => enParlantDeLaPierre(dire(relance.qui, relance.texte, undefined, true)) },
    { apres: DELAIS[1], dire: () => dire(geste.qui, geste.texte, undefined, true) },
  ], () => lit || coups > 0 || !$('#bulle').hidden)
  donnerLaMain((r) => (surCorde(r as Raycaster) ? coupDeCloche : surPierre(r as Raycaster) ? () => sonnerie?.relire() : null))
  // Le geste s'explique une fois, l'inscription lue ; l'enfant peut déjà sonner.
  if (!gesteDit) { gesteDit = true; voix.libre(dire(geste.qui, geste.texte, undefined, true)) }
  return compte
}

// ─── Les moments des fiches, pas à pas ───────────────────────────────────────────────────────────
/** La part de corde déroulée suit Mamie : le point de la corde le plus près d'elle (sans jamais revenir en arrière). */
let deroule = 0, derouleSuit = false
async function temps(montre: string): Promise<void> {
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
    const devant = auSol(0.55, -1.1)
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
    await aLEcho()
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
    envieDeMamie = { qui: MAMIE, texte: (VERSION === 'P5' ? q[1] : q[0]) ?? q[0] }
    await dire(MAMIE, envieDeMamie.texte, 'ecouter', true)
  } else if (montre.startsWith('Plume sent une odeur de mûre')) {
    // D4 : la galerie de gauche, qui monte ; la corde jusqu'au crochet ; la tache violette ; le jour.
    suivre = true
    const a = sautiller(mamie, leLong('sortie', 0.02, 0.9, -0.35, 30), 0.3)
    await attendre(0.6)
    const b = sautiller(plume, [new Vector3(-0.75, 0.35, -10.6), ...leLong('sortie', 0.03, 0.84, -0.1, 30)], 0.3)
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

// ─── D2 : avancer à l'écho ──────────────────────────────────────────────────────────────────────
/** Les haltes de Mamie le long de la galerie : `u` le long, `cote` où elle sonne (-1 gauche, 1 droite) ; en face, une flaque. */
const HALTES = [{ u: 0.21, cote: 1 }, { u: 0.33, cote: -1 }, { u: 0.45, cote: 1 }, { u: 0.57, cote: -1 }, { u: 0.69, cote: -1 }, { u: 0.81, cote: 1 }]
/** De tout petits pas, ramassés : elle n'ose pas décoller les pattes. */
const TIMIDE: FormeSaut = { hauteur: 0.03, elan: 0.08, vol: 0.15, recue: 0.08, accroupi: 0.35 }
const ECART = 0.42
const surCote = (u: number, d: number) => { const a = le_long(CHEMINS.entree, u); return a.p.clone().addScaledVector(a.droite, d) }
const echo = new Echo(plume.racine)
const FOND = le_long(CHEMINS.entree, 0.97).p.setY(1.2)
/** De 1 (elle tremble) à 0 : la peur de Plume ; elle passe un peu à chaque halte. */
let peur = 0
let enEcho = false, sensCam: Vector3 | null = null
let halte = -1, ecouter: ((cote: number) => void) | null = null, flaques = 0, tintements = 0
const cloche2 = clochette()
cloche2.scale.setScalar(1.6)
let penche = 0                                                 // la caméra se décale du côté de la clochette (Plume ne la cache pas)
cloche2.visible = false
const eaux = HALTES.map((h) => {
  const g = new Group()
  g.position.copy(surCote(h.u, -h.cote * ECART)).y += 0.014
  const f = new Mesh(new CircleGeometry(0.27, 18), new MeshStandardMaterial({ color: '#35586B', roughness: 0.08, metalness: 0.3 }))
  f.rotation.x = -Math.PI / 2
  f.scale.set(1, 0.75, 1)
  const ronds = [0, 1].map(() => { const r = new Mesh(new TorusGeometry(0.1, 0.006, 4, 20), new MeshBasicMaterial({ color: '#CFEFFF', transparent: true })); r.rotation.x = Math.PI / 2; r.visible = false; return r })
  g.add(f, ...ronds)
  return { g, ronds, t: 9 }
})
galerie.groupe.add(cloche2, ...eaux.map((e) => e.g))
for (const r of [galerie.groupe, plume.racine, mamie.racine]) echo.brancher(r)
// Des yeux dans le noir : ils s'ouvrent quand l'onde les réveille (les chauves-souris, voisines de Mamie). Pas branchés à
// l'écho : ils luisent d'eux-mêmes, mais fermés ils n'existent pas (rien ne luit au repos).
const noirYeux = new MeshBasicMaterial({ color: '#1A1208', fog: false })
const jauneYeux = new MeshBasicMaterial({ color: '#FFE27A', fog: false })
const yeux = [[0.5, 1.15], [0.53, 2.1], [0.56, 0.95], [0.6, 1.9], [0.63, 1.3], [0.67, 2.3], [0.72, 1.0], [0.76, 1.8], [0.86, 1.25], [0.9, 2.05]].map(([u, a], i) => {
  const g = new Group()
  const { droite, t } = le_long(CHEMINS.entree, u)
  g.position.copy(surParoi(CHEMINS.entree, 1.0, u, a, 0.74))
  for (const k of [-1, 1]) { const o = new Mesh(new SphereGeometry(0.018, 10, 8), jauneYeux); o.position.copy(droite).multiplyScalar(k * 0.03); const n = new Mesh(new SphereGeometry(0.008, 6, 5), noirYeux); n.position.copy(o.position).addScaledVector(t, -0.014); g.add(o, n) }
  g.visible = false
  galerie.groupe.add(g)
  return { g, i, ouvert: 0 }
})

/** Mamie agite sa clochette : le son vient de son côté, l'onde part de là, la grotte répond. */
function carillon(): void {
  if (halte < 0) return
  const p = cloche2.position.clone()
  if (!gens.get(MAMIE)!.vie.occupe()) void gens.get(MAMIE)!.vie.jouer('saluer', 0.8)
  echo.sonner(p, FOND)
  tintements++
  if (!params.has('muet')) tinter(1250, HALTES[halte].cote * 0.9, 0.8 + 0.04 * halte, 3)
}
/** Où aller la rejoindre : Mamie elle-même, à mi-hauteur (sa clochette, dans la main droite, penche vers le milieu). */
const ouMamie = () => mamie.racine.position.clone().setY(mamie.racine.position.y + 0.4)
/** Le côté touché : le plus proche, à l'écran, de Mamie ou de la flaque (n'importe où : pas besoin de viser ; le doute lui profite). */
function coteTouche(e: { clientX: number }): number {
  const r = canvas.getBoundingClientRect(), h = HALTES[halte]
  const x = (p: Vector3) => r.left + ((p.clone().project(R.camera).x + 1) / 2) * r.width
  const bon = x(ouMamie()), non = x(eaux[halte].g.position)
  return Math.abs(e.clientX - bon) <= Math.abs(e.clientX - non) * 1.25 ? h.cote : -h.cote
}
/** On attend que l'enfant touche un côté ; la clochette retinte d'elle-même, et Mamie appelle s'il ne fait rien. */
function choisirCote(): Promise<number> {
  const a = new Promise<number>((r) => (ecouter = (c) => { ecouter = null; r(c) }))
  relancer(a, [PAROLES_ECHO.parIci, PAROLES_ECHO.brille].map((p, i) => ({ apres: DELAIS[i], dire: async () => { if (ecouter) { carillon(); await dire(p.qui, p.texte, 'saluer', true) } } })), () => !!voix.parle)
  let ouvert = true
  void a.then(() => (ouvert = false))
  void (async () => { while (ouvert) { await attendre(4.8); if (ouvert && !voix.parle) carillon() } })()
  return a
}
async function parler(p: { qui: string; texte: string }, geste?: string, consigne = false): Promise<void> { await dire(p.qui, p.texte, geste, consigne) }
/** Plume à petits pas ; chaque pas s'entend à peine. */
async function petitsPas(pts: Vector3[]): Promise<void> {
  let marche = true
  void (async () => { while (marche) { if (!params.has('muet')) jouerSon('tic'); await attendre(0.34) } })()
  await sautiller(plume, pts, 0.2, TIMIDE)
  marche = false
}
const devantElle = (u: number) => { const t = le_long(CHEMINS.entree, Math.min(1, u)).t; return Math.atan2(t.x, t.z) }

async function aLEcho(): Promise<void> {
  // `#brasero`, `#cristaux` : tout de suite au passage ; `#carrefour` : tout de suite aux deux plaques (essais).
  if (params.has('brasero') || params.has('carrefour') || CRISTAUX_DIRECT) {
    derouleSuit = true
    plume.racine.position.copy(le_long(CHEMINS.entree, 0.75).p)
    mamie.racine.position.copy(surCote(0.79, -0.2))
    return finDeLEcho()
  }
  derouleSuit = true
  enEcho = true
  peur = 1
  echo.halo = 1.35
  let u = 0.05
  sensCam = le_long(CHEMINS.entree, u + 0.05).t
  suivre = true
  echo.noir(true)
  void gens.get('plume')!.vie.jouer('sursauter')
  await parler(PAROLES_ECHO.noir, 'sursauter')
  await parler(PAROLES_ECHO.devant)
  cloche2.visible = true
  for (const [i, h] of HALTES.entries()) {
    // Mamie file dans le noir jusqu'à sa halte (on l'entend trottiner), se retourne et sonne.
    await sautiller(mamie, [surCote(h.u - 0.05, 0.1 * h.cote), surCote(h.u, h.cote * (ECART + 0.06))], 0.34)
    tourner(mamie, plume.racine.position)
    halte = i
    await attendre(0.25)
    carillon()
    await attendre(0.7)
    if (i === 0) await parler(PAROLES_ECHO.consigne, undefined, true)
    if (i === 2) { await parler(PAROLES_ECHO.yeux, 'sursauter'); await parler(PAROLES_ECHO.voisines) }
    for (let rates = 0; ; rates++) {
      let c = await choisirCote()
      if (rates >= 2) c = h.cote                               // deux flaques de suite : la prochaine fois, elle y va
      noter(`l'écho, halte ${i + 1} : ${c === h.cote ? 'vers la clochette' : 'dans la flaque'}`)
      if (c === h.cote) break
      flaques++
      const ici = plume.racine.position.clone()
      await petitsPas([surCote(h.u - 0.035, -h.cote * (ECART - 0.06)), surCote(h.u, -h.cote * ECART)])
      eaux[i].t = 0
      if (!params.has('muet')) jouerSon('plouf')
      void gens.get('plume')!.vie.jouer('trepigner', 0.8)
      await parler(flaques === 1 ? PAROLES_ECHO.flaque : PAROLES_ECHO.encore, 'sursauter')
      await petitsPas([ici])
      lacets.set(plume, devantElle(u + 0.05))
      carillon()
    }
    peur = Math.max(0.12, 1 - (i + 1) * 0.17)
    echo.halo = 1.35 + (i + 1) * 0.2
    u = h.u - 0.06
    await petitsPas([surCote(u, h.cote * 0.16)])
    lacets.set(plume, devantElle(u + 0.05))
    sensCam = le_long(CHEMINS.entree, u + 0.06).t
    if (i === 3) await parler(PAROLES_ECHO.moins, 'oui')
  }
  // Le noir se lève : la lumière revient autour d'elles, jusqu'au carrefour.
  halte = -1
  peur = 0
  echo.noir(false)
  await parler(PAROLES_ECHO.fin, 'joie')
  cloche2.visible = false
  enEcho = false
  await finDeLEcho()
}
async function finDeLEcho(): Promise<void> {
  if (!CRISTAUX_DIRECT) await leBrasero()
  sensCam = null
  const fin = aZ(-10.2)
  await Promise.all([sautiller(mamie, leLong('entree', 0.83, fin + 0.01, -0.4, 6), 0.3), sautiller(plume, leLong('entree', 0.77, fin - 0.05, 0.2, 6), 0.3)])
  suivre = false
}
// ─── D2 bis : le brasero froid et la salle peinte (le passage de Pistache) ───────────────────────────────────────
const SALLE = galerie.salle
const MOTS = VERSION === 'P5' ? PEINT.long : PEINT.court
const PEINTURE: Style = { matiere: 'pierre', ecriture: 'imprimerie' }
ecrire(R.renderer, SALLE.stele, 'mots', MOTS, PEINTURE, 3)
ecrire(R.renderer, galerie.cristaux.stele, 'mots', VERSION === 'P5' ? MOTS_CRISTAUX.long : MOTS_CRISTAUX.court, PEINTURE, 3)
const VUES_SALLE = {
  brasero: [0.1, 1.45, 1.0, -0.1, 0.72, -1.2],
  entree: [0.15, 1.5, -1.45, 0, 1.05, -4.2],
  dessins: [0, 1.5, -2.15, 0, 1.42, -4.7],
  pierres: [0, 1.15, -1.7, 0, 0.66, -3.7],
}
const voirSalle = (v: keyof typeof VUES_SALLE, duree = 1.4) => cam.aller(SALLE.vue(VUES_SALLE[v]), duree / VITE, { brute: true })
const direPanneau: Dire = Object.assign((qui: string, texte: string) => voix.dire(qui, texte, {}), { couper: () => voix.couper() })
async function leBrasero(): Promise<void> {
  suivre = false
  halte = -1
  void voirSalle('brasero', 1.8)
  await Promise.all([sautiller(plume, [SALLE.point(0.55, -0.15)], 0.3), sautiller(mamie, [SALLE.point(-1.0, -0.1)], 0.3)])
  tourner(plume, SALLE.point(-0.42, -1.22))
  tourner(mamie, plume.racine.position)
  await dire(BRASERO.vu.qui, BRASERO.vu.texte, 'pencher')
  if (!saitOuvrir('brasero')) {
    await dire(BRASERO.attend.qui, BRASERO.attend.texte)
    noter('le brasero reste froid')
  } else {
    await dire(BRASERO.demande.qui, BRASERO.demande.texte)
    if (await veutOuvrir(pageJeu, { objets: ['brasero#tout'], faire: 'Souffler une flamme', continuer: 'Continuer le chemin', relance: BRASERO.relance })) await laSallePeinte()
    else noter('le brasero : on continue')
  }
  await dire(BRASERO.suite.qui, BRASERO.suite.texte)
  suivre = true
}
const pageJeu: PageJeu = {
  dire: (r, geste) => dire(r.qui, r.texte, geste),
  toucher: attendreToucher,
  fermer: () => { nav.cacher(); pret = false; touche = null },
  occupee: () => !$('#bulle').hidden,
  lireAvec: (t) => { voix.couper(); if (t) void voix.dire('plume', t, { lireEnsemble: true }) },
  noter,
}
async function laSallePeinte(): Promise<void> {
  const g = gens.get('plume')!
  void dire(BRASERO.pret.qui, BRASERO.pret.texte, 'pencher')
  await sautiller(plume, [SALLE.point(0.4, -0.6)], 0.25)
  lacets.set(plume, Math.atan2(SALLE.point(-0.42, -1.22).x - plume.racine.position.x, SALLE.point(-0.42, -1.22).z - plume.racine.position.z))
  while (!$('#bulle').hidden) await attendre(0.1)
  g.vie.tenir('accroupir', 0.35, 0.3)
  await attendre(0.5)
  g.vie.tenir('accroupir', 0, 0.12)
  if (!params.has('muet')) jouerSon('pschit')
  plume.racine.updateMatrixWorld(true)
  SALLE.souffler(tete(plume).add(new Vector3(Math.sin(plume.racine.rotation.y), 0, Math.cos(plume.racine.rotation.y)).multiplyScalar(0.27)))
  noter('la flamme allume le brasero : la salle peinte apparaît')
  await attendre(1.6)
  void g.vie.jouer('joie')
  await attendre(0.8)
  void voirSalle('entree', 2.2)
  await dire(BRASERO.dessins.qui, BRASERO.dessins.texte, 'sursauter')
  await Promise.all([sautiller(plume, [SALLE.point(0.4, -1.15), SALLE.point(0.55, -1.9), SALLE.point(1.05, -3.0)], 0.3), (async () => { await attendre(0.9); await sautiller(mamie, [SALLE.point(0.1, -0.5), SALLE.point(0.32, -1.2), SALLE.point(-0.2, -2.0), SALLE.point(-1.05, -2.95)], 0.3) })()])
  tourner(plume, SALLE.point(0, -4)); tourner(mamie, SALLE.point(0, -4))
  await dire(BRASERO.salle.qui, BRASERO.salle.texte, 'ecouter')
  await voirSalle('dessins', 1.6)
  await dire(BRASERO.dragon.qui, BRASERO.dragon.texte, 'montrerR')
  await dire(BRASERO.mots.qui, BRASERO.mots.texte, 'pencher')
  await voirSalle('pierres', 1.2)
  await choisirEnLisant(pageJeu, {
    objets: SALLE.pierres.map((id) => ({ id, objet: `pierre.${id}#tout` })), bon: BONNE_PIERRE,
    texte: MOTS, consigne: () => dire(BRASERO.consigne.qui, BRASERO.consigne.texte, undefined, true), relis: BRASERO.relis, relance: BRASERO.relancePierres,
  })
  if (!params.has('muet')) jouerSon('scintille')
  SALLE.donner(BONNE_PIERRE, plume.racine.position.clone().setY(plume.racine.position.y + 0.5))
  void g.vie.jouer('joie')
  await attendre(1.4)
  await dire(BRASERO.trouve.qui, BRASERO.trouve.texte, 'saluer')
  await gagnerSouvenir(direPanneau)
  noter('le souvenir est rapporté')
  void voirSalle('entree', 1.0)
  void attendre(1.9).then(() => voirSalle('brasero', 1.2))
  await Promise.all([sautiller(mamie, [SALLE.point(-0.2, -2.0), SALLE.point(0.32, -1.2), SALLE.point(-0.3, 0.0), SALLE.point(-1.0, -0.1)], 0.3), (async () => { await attendre(0.8); await sautiller(plume, [SALLE.point(0.55, -1.9), SALLE.point(0.4, -1.15), SALLE.point(0.55, -0.15)], 0.3) })()])
  tourner(mamie, plume.racine.position)
}
// ─── D3 bis : la salle des cristaux (le passage de Paillette) ─────────────────────────────────────────────────────
const CRIST = galerie.cristaux
const MOTS_C = VERSION === 'P5' ? MOTS_CRISTAUX.long : MOTS_CRISTAUX.court
const VUES_CRISTAUX = {
  entree: [0.15, 1.55, 1.15, 0, 0.95, -3.4],
  corne: [0.4, 1.1, -3.2, -0.72, 0.68, -1.95],
  dessin: [0, 1.5, -1.95, 0, 1.45, -4.7],
  petits: [0, 1.15, -1.7, 0, 0.66, -3.7],
}
const voirCristaux = (v: keyof typeof VUES_CRISTAUX, duree = 1.4) => cam.aller(CRIST.vue(VUES_CRISTAUX[v]), duree / VITE, { brute: true })
/** La sortie est trouvée (la plaque est lue) : avant d'y aller, Mamie montre la salle, au bout de l'autre galerie. */
async function lesCristaux(): Promise<void> {
  const T = CRISTAUX, dis = (r: { qui: string; texte: string }, geste?: string) => dire(r.qui, r.texte, geste)
  const avant = [plume, mamie].map((b) => ({ b, p: b.racine.position.clone(), l: lacets.get(b) }))
  const poser = (b: Personnage, p: Vector3, l?: number) => { b.racine.position.copy(p); if (l !== undefined) lacets.set(b, l) }
  await dis(T.viens, 'saluer')
  await fondu(1)
  CRIST.entrer(true)
  poser(plume, CRIST.point(0.35, 0.3), Math.PI); poser(mamie, CRIST.point(-0.4, 0.1), Math.PI)
  cam.poser(CRIST.vue(VUES_CRISTAUX.entree))
  void fondu(0)
  await Promise.all([sautiller(plume, [CRIST.point(0.5, -0.9)], 0.3), sautiller(mamie, [CRIST.point(-0.35, -0.85)], 0.3)])
  tourner(plume, CRIST.point(-0.3, -3)); tourner(mamie, plume.racine.position)
  await dis(T.vu, 'pencher')
  if (!saitOuvrir('cristaux')) {
    await dis(T.attend)
    noter('les cristaux dorment')
  } else {
    await dis(T.demande)
    if (await veutOuvrir(pageJeu, { objets: ['cristal#tout'], faire: 'Toucher un cristal', continuer: 'Aller vers la sortie', relance: T.relance })) await lesCristauxChantent()
    else noter('les cristaux : on continue')
  }
  await fondu(1)
  CRIST.entrer(false)
  for (const { b, p, l } of avant) poser(b, p, l)
  cam.poser(VUES.carrefour)
  await fondu(0)
  await dis(T.suite)
}
async function lesCristauxChantent(): Promise<void> {
  const T = CRISTAUX, g = gens.get('plume')!, dis = (r: { qui: string; texte: string }, geste?: string) => dire(r.qui, r.texte, geste)
  void voirCristaux('corne', 1.6)
  const vers = CRIST.cristal()
  await sautiller(plume, [CRIST.point(0.1, -1.5), CRIST.devant()], 0.25)
  tourner(plume, vers)
  await dis(T.pret)
  g.vie.tenir('pencher', 0.8, 0.5)
  await attendre(0.6)
  noter('la corne touche le cristal : ils chantent')
  CRIST.chanter((note, cote) => { if (!params.has('muet')) tinter(note, cote, 0.8, 2) })
  await attendre(0.5)
  g.vie.tenir('pencher', 0, 0.5)
  void voirCristaux('entree', 2.0)
  await dis(T.chantent, 'ecouter')
  await Promise.all([sautiller(plume, [CRIST.point(0.35, -1.7), CRIST.point(1.05, -2.6)], 0.3), sautiller(mamie, [CRIST.point(-0.62, -1.55)], 0.3)])
  tourner(plume, CRIST.point(0, -4)); tourner(mamie, CRIST.point(0, -4))
  while (CRIST.chant < 1) await attendre(0.1)
  CRIST.arcEnCiel()
  if (!params.has('muet')) jouerSon('scintille')
  void g.vie.jouer('joie')
  await attendre(1.2)
  await dis(T.arc)
  await voirCristaux('dessin', 1.6)
  await dis(T.dessin, 'montrerR')
  await dis(T.mots, 'pencher')
  await voirCristaux('petits', 1.2)
  await choisirEnLisant(pageJeu, {
    objets: CRIST.petits.map((id) => ({ id, objet: `petit.${id}#tout` })), bon: BON_CRISTAL,
    texte: MOTS_C, consigne: () => dis(T.consigne), relis: T.relis, relance: T.relanceCristaux,
  })
  if (!params.has('muet')) tinter(1046, 0, 0.9, 3)
  CRIST.donner(BON_CRISTAL, plume.racine.position.clone().setY(plume.racine.position.y + 0.5))
  void g.vie.jouer('joie')
  await attendre(1.4)
  await dis(T.trouve, 'saluer')
  await gagnerSouvenir(direPanneau)
  noter('le souvenir est rapporté')
}
const aZ = (z: number) => { let best = 0, d = Infinity; for (let i = 0; i <= 200; i++) { const e = Math.abs(le_long(CHEMINS.entree, i / 200).p.z - z); if (e < d) { d = e; best = i / 200 } } return best }
async function derouler(): Promise<void> {
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t === 'choix' || w.pas.t === 'geste' || !MOMENTS.has(w.moment.id)) return
    const p = w.pas
    if (p.t === 'dit' && w.moment.id === 'entree-des-grottes' && p.texte.includes('sur la pierre')) await enParlantDeLaPierre(dire(p.qui, p.texte, 'pencher'))
    else if (p.t === 'dit') await dire(p.qui, p.texte, p.qui === 'plume' ? 'triste' : undefined, !!p.consigne)
    else if (p.t === 'temps') await temps(p.montre)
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
      // Pas le bon compte : l'écho seul (trop peu), ou Mamie qui rit de loin dans le noir (trop) ; on relit, on recommence.
      noter(`(issue) ${o.montre ?? ''}`)
      await attendre(1)
      const loin = o.dit?.qui === MAMIE
      if (loin) { void voir('bouche', 1.2); tourner(plume, new Vector3(-0.1, 0, -3)); await attendre(0.8) }
      if (o.dit) await enParlantDeLaPierre(dire(o.dit.qui, o.dit.texte, loin ? undefined : 'hausser'))
      if (loin) { tourner(plume, M('cloche-des-grottes').racine.position); await voir('cloche', 1.2) }
      continue
    }
    // Un écho, puis des petits pas : Mamie sort de l'ombre de la bouche.
    noter(`(issue) ${o.montre ?? ''}`)
    await attendre(1.4)
    void voir('bouche', 1.4)
    mamie.racine.position.copy(auSol(-0.1, -3.1))
    ombrer(mamie)
    mamie.racine.visible = true
    lacets.set(mamie, 0)
    await sautiller(mamie, [auSol(-0.12, -2.4), auSol(-0.2, -2.1), auSol(-0.25, -1.8), auSol(-0.45, -1.15)], 0.3)
    tourner(mamie, plume.racine.position)
    tourner(plume, mamie.racine.position)
    void gens.get(MAMIE)!.vie.jouer('saluer')
    if (o.dit) await dire(o.dit.qui, o.dit.texte, 'joie')
    else await attendre(1.0)
    break
  }
  await derouler()
}

/** Où Mamie veut aller, telle qu'elle vient de le dire. */
let envieDeMamie = { qui: MAMIE, texte: '' }
/** Les deux plaques se touchent ; à qui attend, le geste, puis ce que Mamie veut (jamais le mot de la plaque). */
function plaqueTouchee(): Promise<Touchable> {
  const attente = attendreToucher([{ vers: 'case:sortie', objets: ['carrefour#sortie'] }, { vers: 'case:salle', objets: ['carrefour#salle'] }])
  const redire = (r: { qui: string; texte: string }) => { const d = dire(r.qui, r.texte, undefined, true); voix.libre(d); return d }
  relancer(attente, [{ apres: DELAIS[0], dire: () => redire(PLAQUE) }, { apres: DELAIS[1], dire: () => redire(envieDeMamie) }], () => !!voix.parle || !$('#bulle').hidden)
  return attente
}
// ─── D2, D3, D4 : la galerie, le carrefour, la sortie du haut ─────────────────────────────────────
async function laGalerie(): Promise<void> {
  // On entre ensemble dans la bouche, puis le noir.
  const pl = place('bouche', 'plume')
  void voir('bouche', 1.4)
  await Promise.all([sautiller(plume, [pl.p, auSol(0.12, -1.8), auSol(0.1, -2.1), auSol(0.15, -2.6)], 0.3), sautiller(mamie, [auSol(-0.25, -1.8), auSol(-0.2, -2.1), auSol(-0.2, -3.25)], 0.3)])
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
  // L'écho apprivoisé (jeu annexe 9) dit le nom de Plume à chaque passage.
  if (annexes.trace('echo', (t): t is true => t === true) && !SANS_ANNEXES) await dire('echo', ECHO_NOM.texte)
  if (propose('la-galerie')) jouer('la-galerie')
  await derouler()
  // Le carrefour : on touche une plaque ; le moteur juge.
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t !== 'geste') break
    const pas = w.pas as Geste
    noter('le carrefour : sortie, salle')
    if (!CRISTAUX_DIRECT) await pres.ouvrir(motsDuCarrefour, { cacher: [plume.racine, mamie.racine], duree: 1.2 / VITE })
    const t = CRISTAUX_DIRECT ? { vers: 'case:sortie' } : await plaqueTouchee()
    if (pres.ouvert) {
      pres.fermer()
      void voir('carrefour', 1.2)
    }
    const cas = t.vers.slice(5)
    const issue = issueAt(H, pas, cas)
    noter(`touché : la plaque « ${cas} » → le moteur répond « ${issue} »`)
    etat = step(H, etat, ctx, issue)
    if (pas.issues.find((o) => o.id === issue)?.aide) {
      void gens.get(MAMIE)!.vie.jouer('non')
      await dire(MAMIE, VERSION === 'P5' ? PROPOSE.salleLongue : PAS_LA_SALLE.texte, 'non', true)
      continue
    }
    await lesCristaux()
    await derouler()
    break
  }
  // Mamie dit au revoir et retourne dans le noir ; Plume sort à la lisière.
  tourner(mamie, plume.racine.position)
  tourner(plume, mamie.racine.position)
  // Avant de se quitter, l'écho farceur (jeu annexe 9) : si l'on veut.
  if (peutProposer('echo') && await proposer({ jeu: 'echo', qui: MAMIE, repliques: SON_ECHO.map((r) => r.texte), dire: (qui, texte) => dire(qui, texte), taire: () => voix.couper() })) await jouerAPart('echo', dire)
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
  if (ENCHAINE) {
    souvenirs.retenir(H, DEPART, etat, etat.lieu === 'foret.lisiere' ? 'grottes' : undefined)
    return signalerFin(etat.lieu === 'foret.lisiere' ? { berenice: '1' } : { vers: 'riviere' })
  }
  $('#fin p').textContent = etat.lieu === 'foret.lisiere' ? 'Plume est sortie des grottes, à la lisière de la forêt !' : 'Plume redescend vers la rivière.'
  $('#fin').hidden = false
}

// ─── La partie ─────────────────────────────────────────────────────────────────────────────────────
const VERS_RIVIERE = LIEU_ENTREE.touchables.find((t) => t.vers === 'riviere.rive-ouest')!
/** `#echo` : commencer devant la bouche, la cloche déjà sonnée, pour essayer tout de suite l'avancée dans le noir. */
async function directALEcho(): Promise<void> {
  arriver('grottes.entree')
  jouer('entree-des-grottes')
  for (let w = waiting(H, etat, ctx); w && MOMENTS.has(w.moment.id); w = waiting(H, etat, ctx)) etat = w.pas.t === 'geste' ? step(H, etat, ctx, 'trois') : step(H, etat, ctx)
  entree.rouleau(false)
  plume.racine.position.copy(auSol(0.6, 0.2))
  mamie.racine.position.copy(auSol(-0.45, -1.15))
  mamie.racine.visible = true
  lacets.set(plume, Math.PI)
  cam.poser(VUES.large)
  await fondu(0)
  return laGalerie()
}
/** Plume dit les chemins ouverts ici, chacun son rond qui sautille (src/chemins-dits.ts). */
const chemins = (relance = false) => direLesChemins({ lieu: ici, ouverts: () => (pret ? nav.ouverts.map((t) => t.vers) : []), parler: (v) => nav.parler(v), dire: (qui, texte) => dire(qui, texte) }, relance)
async function partie(): Promise<void> {
  ambiance('grottes.entree')
  if (jeuDemande('echo')) await jouerAPart('echo', dire)
  if (params.has('echo') || params.has('brasero') || params.has('carrefour') || CRISTAUX_DIRECT) return directALEcho()
  plume.racine.position.copy(auSol(4.6, 8.4))
  cam.poser(VUES.arrivee)
  await fondu(0)
  arriver('grottes.entree')
  void voir('large', 3.0)
  await sautiller(plume, [auSol(3.4, 5.2), auSol(1.6, 2.4), auSol(0.6, 0.2)], 0.4)
  lacets.set(plume, Math.PI)
  for (;;) {
    const t: Touchable[] = []
    if (propose('entree-des-grottes')) t.push({ vers: 'jouer:entree-des-grottes', objets: ['bouche#entree'], repere: true })
    else if (peutAller('grottes.galerie')) t.push({ vers: 'aller:grottes.galerie', objets: ['bouche#entree'] })
    t.push({ vers: 'aller:riviere.rive-ouest', zones: VERS_RIVIERE.zones as Touchable['zones'] })
    void voir('large', 1.4)
    noter(`l'entrée : ${t.map((x) => x.vers).join(', ')}`)
    const attente = attendreToucher(t)
    relancer(attente, [{ apres: DELAIS[0], dire: () => dire('plume', t[0].vers.startsWith('jouer:') ? PROPOSE.ouverture : PROPOSE.mamieAttend, undefined, true) }, { apres: DELAIS[1], dire: () => chemins(true) }], () => !$('#bulle').hidden || trajets.size > 0 || noir > 0.05)
    void chemins()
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
/** Les personnages à toucher pour rire (src/drole.ts) : le verrou des farces, dans tous les lieux des grottes. */
const droles = new Droles(() => gens)
const drolesOuverts = () => farcesOuvertes({ parle: !!voix.parle, defi: !$('#lecture-pres').hidden || !$('#fin').hidden, geste: trajets.size > 0 || !!sonnerie, noir })
let appui: { x: number; y: number } | null = null
const versRayon = (e: PointerEvent) => viserDuDoigt(rayon, canvas, R.camera, e.clientX, e.clientY)
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  versRayon(e)
  const n = !!nav.survoler(pret && touche ? rayon : null)
  const c = !!sonnerie && surCorde(rayon), ins = !!sonnerie && surPierre(rayon)
  const f = entree.farces.survoler(!n && !c && farcesLibres() ? rayon : null)
  const d = !n && !c && !f && drolesOuverts() && droles.survoler(rayon)
  canvas.style.cursor = n || f || d || ins || ecouter ? 'pointer' : c ? 'grab' : ''
})
canvas.addEventListener('pointerleave', () => { nav.survoler(null); entree.farces.survoler(null); canvas.style.cursor = '' })
nav.prendre = (t) => { if (pret && touche) touche(t) }      // touchée pendant qu'on parlait encore (src/passer.ts)
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
  versRayon(e)
  // L'utile d'abord (ce que l'histoire attend) ; la farce seulement si le doigt n'a rien trouvé.
  if (ecouter) return ecouter(coteTouche(e))
  if (sonnerie) { if (surPierre(rayon) && $('#lecture-pres').hidden) sonnerie.relire(); return }
  const lu = pret && touche ? pres.touche(rayon) : null
  const t = (lu && nav.ouverts.find((x) => x.vers === lu)) || (pret && touche ? nav.toucher(rayon) : null)
  if (t) return touche!(t)
  const fa = farcesLibres() ? entree.farces.toucher(rayon) : null
  if (fa) return noter(`farce : ${fa}`)
  // Le doigt juste à côté de ce que l'histoire attend.
  const u = pret && touche ? nav.aCote(rayon) : null
  if (u) return touche!(u)
  // Un personnage touché pour rire (src/drole.ts), en dernier.
  const r = drolesOuverts() ? droles.toucher(rayon) : null
  if (r) void dire(r.qui, r.texte)
})
$('#rejouer').onclick = () => location.reload()
$('#recommencer').onclick = () => location.reload()
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── L'image ─────────────────────────────────────────────────────────────────────────────────────
const tete = (b: Personnage) => b.versMonde(b.position('head'))
const versCamera = new Raycaster()
const PAROIS = galerie.groupe.children.filter((o) => ((o as Mesh).material as MeshStandardMaterial | undefined)?.vertexColors)
/** La paroi n'est jamais entre Plume (en `p`) et la caméra : `o` se rapproche d'elle s'il le faut. */
function devantLaParoi(o: Vector3, p: Vector3): void {
  const de = p.clone().setY(p.y + 1.05), vers = o.clone().sub(de), l = vers.length()
  versCamera.set(de, vers.normalize())
  versCamera.far = l + 0.3
  const h = versCamera.intersectObjects(PAROIS, false)[0]
  if (h) o.copy(de).addScaledVector(vers, Math.min(l, Math.max(0.9, h.distance - 0.3)))
}
/** La caméra de la galerie : derrière Plume, un peu au-dessus, le regard devant elle. */
function cadrerSuivi(k: number): void {
  const p = plume.racine.position, l = plume.racine.rotation.y
  // (à l'écho, la caméra regarde le long de la galerie, pas où Plume se tourne ; plus haute, pour voir la clochette)
  const d = sensCam ? sensCam.clone().setY(0).normalize() : new Vector3(Math.sin(l), 0, Math.cos(l))
  penche += ((sensCam && halte >= 0 ? HALTES[halte].cote * 0.38 : 0) - penche) * k
  const o = p.clone().addScaledVector(d, -2.1).add(new Vector3(-d.z, 0, d.x).multiplyScalar(penche)).setY(p.y + (sensCam ? 1.6 : 1.45))
  devantLaParoi(o, p)
  const c = p.clone().addScaledVector(d, 2.2).setY(p.y + (sensCam ? 0.55 : 0.6))
  const v = cam.vue()
  const a = new Vector3().fromArray(v).lerp(o, k), b = new Vector3().fromArray(v, 3).lerp(c, k)
  // la galerie de la sortie tourne : en retard sur Plume, la caméra couperait le virage à travers la roche
  if (!sensCam) devantLaParoi(a, p)
  R.cadrer([a.x, a.y, a.z, b.x, b.y, b.z])
}
// Ce qu'on entend ici (src/ambiance-lieux.ts).
const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!voix.parle, lieu: () => ici, defi: () => !$('#lecture-pres').hidden || !!sonnerie || !!ecouter })
function image(dt: number): void {
  son.image(dt)
  horloge += dt
  attentes.image()
  lueurPierre.force += ((lueurPierre.allumee ? 1 : 0) - lueurPierre.force) * Math.min(1, dt * 4)
  lueurPierre.o.intensity = lueurPierre.force * (1.5 + 0.5 * Math.sin(horloge * 4))
  voix.image(dt)
  cam.image(dt)
  pres.image(dt)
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
    ombrer(g.b)
    const l = lacets.get(g.b)
    if (l !== undefined) g.b.racine.rotation.y = l
    g.b.racine.updateMatrixWorld(true)
    const autre = parle && parle !== id && gens.get(parle)?.b.racine.visible ? tete(gens.get(parle)!.b) : null
    const regard = id === 'plume' ? autre ?? (mamie.racine.visible ? tete(mamie) : R.camera.position) : autre ?? tete(plume)
    const tr = trajets.get(g.b)
    // La peur dans le noir : elle tremble, se ramasse, les yeux ronds.
    const peureuse = id === 'plume' ? peur : 0
    g.b.racine.rotation.z = peureuse * 0.014 * Math.sin(horloge * 41)
    if (id === 'plume' && (enEcho || g.vie.dose('accroupir') > 0)) g.vie.tenir('accroupir', enEcho ? 0.22 * peur : 0)
    vivre(g.b, g.vie, { t: horloge, regard, ecoute: !!parle, humeur: peureuse ? { surpris: 0.7 * peureuse, triste: 0.35 * peureuse, content: 0.5 * (1 - peureuse) } : { content: id === MAMIE ? 0.8 : 0.5 }, bouche: voix.bouche(id), plus: tr ? [{ nom: 'accroupir', u: tr.s.a(tr.t).accroupi }] : [] })
  }
  if (cloche2.visible) {
    // dans sa main droite, la jupe en bas ; elle balance avec le geste
    cloche2.position.copy(mamie.versMonde(mamie.mainLibre('R').centre.clone()))
    cloche2.rotation.set(0, mamie.racine.rotation.y, gens.get(MAMIE)!.vie.occupe() ? Math.sin(horloge * 17) * 0.45 : 0)
  }
  echo.image(dt)
  for (const e of eaux) {
    e.t += dt
    e.ronds.forEach((r, k) => { const x = (e.t - k * 0.22) / 1.1; r.visible = x > 0 && x < 1; r.scale.setScalar(0.5 + x * 2); (r.material as MeshBasicMaterial).opacity = 0.8 * (1 - x) })
  }
  for (const y of yeux) {
    const a = enEcho && halte >= 2 ? echo.passee(y.g.position) : -1
    const vise = R.camera.position.distanceTo(y.g.position) > 2 && a > 0.15 && a < 3.4 + (y.i % 3) * 0.5 && !(Math.abs(a - 1.2 - (y.i % 4) * 0.3) < 0.08) ? 1 : 0   // un clin d'œil au milieu
    y.ouvert += (vise - y.ouvert) * Math.min(1, dt * 16)
    y.g.visible = y.ouvert > 0.04
    y.g.scale.set(1, y.ouvert, 1)
  }
  if (suivre) cadrerSuivi(Math.min(1, dt * 2.5))
  if (ici === 'grottes.entree') entree.image(horloge, dt)
  else galerie.image(horloge, dt)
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
  silence += Math.min(dt, 0.1)
  image(dt * VITE)
  R.renderer.render(R.monde, R.camera)
})
await departDonne()
void partie()

// Pour le robot (outils/jouer-grottes.cjs) : ce que la page montre, et où toucher à l'écran.
declare global { interface Window { grottes: unknown } }
const ecranDe = (o: Object3D) => {
  const p = new Box3().setFromObject(o).getCenter(new Vector3()).project(R.camera), r = canvas.getBoundingClientRect()
  return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height, dedans: Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1 }
}
window.grottes = {
  etat: () => ({
    ici, lieu: etat.lieu, jour: etat.jour, moment: etat.moment, pret, ouverts: nav.ouverts.map((t) => t.vers), avec: etat.avec ?? null,
    corde: etat.faits['galerie.corde-guide'], deroule, coups, sonne: !!sonnerie, rouleau: M('rouleau').racine.visible, mamie: mamie.racine.visible,
    sait: [...etat.sait], joues: { ...etat.joues }, enCours: etat.enCours?.moment ?? null, lecture: !$('#lecture-pres').hidden,
    panneau: panneauOuvert(), feu: SALLE.feu, cristaux: CRIST.chant,
    echo: ecouter ? halte : null, peur, flaques, tintements, haltes: HALTES.length,
    bulle: $('#bulle').hidden ? null : $('#dit').textContent, fin: !$('#fin').hidden, noir, journal: [...journal],
    evenements: etat.journal.flatMap((j) => j.evenements.map((v) => v.id)),
  }),
  pres: () => pres.etat(),
  ou: (vers: string) => nav.ecran(vers, R.camera, canvas),
  /** Où sont la corde de la cloche et sa pierre à l'écran (pour le robot). */
  ouCorde: () => ecranDe(zoneCorde),
  ouPierre: () => ecranDe(zonePierre),
  /** À l'écho : où toucher pour aller vers la clochette, ou dans la flaque. */
  ouEcho: (bon: boolean) => {
    const p = (bon ? ouMamie() : eaux[halte].g.position.clone()).project(R.camera), r = canvas.getBoundingClientRect()
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height, dedans: Math.abs(p.x) < 1 && Math.abs(p.y) < 1 }
  },
  attendu: () => (ix.defis.get('inscription-de-la-cloche')!.attendu as { valeur: number }).valeur,
  bonne: () => (ix.defis.get('plaques-du-carrefour')!.attendu as { bon: string }).bon,
  /** Les farces de l'entrée (lot F4) : pour outils/farces-robot.cjs. */
  ...pourLeRobot(() => entree.farces, R.camera, canvas, () => T.meubles, farcesLibres),
  figer: () => R.renderer.setAnimationLoop(null),
  avancer: (dt: number) => image(dt),
  rendre: () => R.renderer.render(R.monde, R.camera),
}
