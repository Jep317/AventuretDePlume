// Le sommet, le jour de la fête, JOUABLE (lot JF3 du chapitre « La fête de la Grande Lanterne », 24/12) : la page tient le moteur
// (src/adventure/histoire/fete.ts) et le décor (src/sommet-monde.ts), de l'arrivée dans le brouillard à la règle gravée :
//   - tableau 5 : le brouillard se lève, les invités arrivent par petits groupes ; l'enfant accroche ses décorations où il
//     veut (src/plateau.ts : rien n'est faux, donc les endroits se montrent) et dresse la table, puis dit « C'est prêt ! » ;
//   - tableau 6 : le soir tombe, Mamie Bérénice dit son secret (deviné ou surprise), l'enfant lit la règle gravée au pied de
//     la Lanterne, et reçoit la clochette et la flamme des gardiens.
// Qui est là, ce qu'il y a sur la table, la voiture de Barnabé : `composerFete` (ce que l'enfant a vécu). La foule suit la règle
// commune (src/foule.ts) : tout le monde en léger, sauf Plume, Barnabé, et Mamie Bérénice quand on la voit de près.
// Les tableaux 7 à 9 (l'heure et la première étoile, la Lanterne, la fête, la carte postale) : src/fete-soir.ts, joué ici même.
// Dans l'adresse : src/sommet-partie.ts (#voie, #devine, #barnabe, #tarte, #pepin, #eclats), #muet, #vite (robot), #secret (commencer au
// tableau 6), #etoile (au tableau 7), #danse (à la Lanterne rallumée), #lumiere=miroir,lucioles, #horloge=juste|lente, #fps (la cadence).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Group, PointLight, Vector3 } from 'three'
import { composerFete, PARCE_QUE_DES_JEUX, type Groupe } from '../../../src/adventure/histoire/fete'
import { begin, listActions, step, waiting } from '../../../src/adventure/noyau/actions'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { avancerLaFete } from '../../../src/adventure/histoire/fete-partie'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import MINIATURES from '../modele/ile/miniatures.glb?inline'
import LIEU from '../scene/sommet.lieu.json'
import { SonDesLieux } from './ambiance-lieux'
import { annexes } from './annexes'
import { boucheEnCours } from './bouche'
import { Camera } from './camera'
import { mainAuCote } from './deux-mains'
import { clochette } from './echo'
import { depart as departDonne, ENCHAINE, garder, mots, relireEtat, signalerFin } from './enchaine'
import type { Trajet } from './envolee'
import { jouerSon } from './farces'
import { A_SUIVRE, COMMENT_DECORER, LA_TABLE_ATTEND, PARTIR, RECIT, TITRE } from './fete-sommet.textes'
import { monterLaSoiree, type Convive, type PageDuSommet } from './fete-soir'
import { souvenirsDeLaFete } from './fete-souvenirs'
import { GEMMES_POUR_TOI } from './fin-journee.textes'
import { Foule } from './foule'
import { lueur } from './grande-lanterne'
import { apprendreFete, regardATous } from './gestes-fete'
import { mainApres } from './la-main'
import { LieuPilote, VITE, type Place } from './lieu-pilote'
import { ecrire } from './lire'
import { aPied, Marche, sautille } from './marche'
import type { DeclLieu } from './navigation'
import { ctx, H } from './nuit-partie'
import type { Personnage } from './personnage'
import { Plateau, vignettes, type Jeton } from './plateau'
import { DELAIS, relancer } from './relance'
import { octets, rendu } from './rendu'
import type { Point } from './reprise'
import { jetons, monterFete, NOMS, platsDe, type Genre, type Plat } from './sommet-fete'
import { monterSommet } from './sommet-monde'
import { partieAuSommet, SOMMET } from './sommet-partie'
import { souvenirs } from './souvenirs'
import type { Ressources } from './tableau'
import { Vivant } from './vie'
import { Voix } from './voix'
import './page.css'
import './jouer.css'
import './nuit.css'
import './gestes-pont.css'
import './fete-sommet.css'

type Fichiers = Record<string, string>
const GLB = import.meta.glob(['../modele/{plume,barnabe,berenice}/{plume,barnabe,berenice}.glb', '../modele/barnabe/platre.glb', '../modele/objets/{sommet_*,place_banc,hutte_buisson,hutte_fleurs,boulangerie_tarte_mures,gourmandise_*}.glb', '../modele/objets/{fete_guirlande_*,fete_lampe,fete_flamme,fete_bouquet,fete_banderole,fete_couvert,fete_gateau,fete_corbeille,fete_charrette,fete_roue,fete_caisse_*,fete_chaise_porteurs,fete_carton,fete_cadre_*,fete_gobelet,fete_lentille,fete_miroir,fete_lucioles,gare_tour,horloge_montre_hector,ponton_aiguille_*}.glb'], { query: '?inline', import: 'default', eager: true }) as Fichiers
const PNG = import.meta.glob(['../modele/{plume,barnabe,berenice}/{plume,barnabe,berenice}.png', '../modele/barnabe/platre.png', '../modele/objets/{sommet_*,place_banc,hutte_buisson,hutte_fleurs,boulangerie_tarte_mures,gourmandise_*}.png', '../modele/objets/{fete_guirlande_*,fete_lampe,fete_flamme,fete_bouquet,fete_banderole,fete_couvert,fete_gateau,fete_corbeille,fete_charrette,fete_roue,fete_caisse_*,fete_chaise_porteurs,fete_carton,fete_cadre_*,fete_gobelet,fete_lentille,fete_miroir,fete_lucioles,gare_tour,horloge_montre_hector,ponton_aiguille_*}.png'], { query: '?inline', import: 'default', eager: true }) as Fichiers
const FOULE_GLB = import.meta.glob('../modele/{berenice,rosalie,suzette,hector,mila,milo,lucie,lucien,capitaine,ondine,perle,margot,augustin,leo,lola,lili,lino,lulu,firmin,brindille,copeau,noisette,moka,gisele,chevrette,anatole,pepin}/{berenice,rosalie,suzette,hector,mila,milo,lucie,lucien,capitaine,ondine,perle,margot,augustin,leo,lola,lili,lino,lulu,firmin,brindille,copeau,noisette,moka,gisele,chevrette,anatole,pepin}.glb', { query: '?leger', import: 'default', eager: true }) as Fichiers
const FOULE_PNG = import.meta.glob('../modele/{berenice,rosalie,suzette,hector,mila,milo,lucie,lucien,capitaine,ondine,perle,margot,augustin,leo,lola,lili,lino,lulu,firmin,brindille,copeau,noisette,moka,gisele,chevrette,anatole,pepin}/{berenice,rosalie,suzette,hector,mila,milo,lucie,lucien,capitaine,ondine,perle,margot,augustin,leo,lola,lili,lino,lulu,firmin,brindille,copeau,noisette,moka,gisele,chevrette,anatole,pepin}.png', { query: '?leger', import: 'default', eager: true }) as Fichiers
const FICHES = import.meta.glob(['../modele/{plume,barnabe,berenice,rosalie,suzette,hector,mila,milo,lucie,lucien,capitaine,ondine,perle,margot,augustin,leo,lola,lili,lino,lulu,firmin,brindille,copeau,noisette,moka,gisele,chevrette,anatole,pepin}/*.json', '!../modele/**/*.essai.json', '../modele/objets/{sommet_*,place_banc,hutte_buisson,hutte_fleurs,boulangerie_tarte_mures,gourmandise_*}.json', '../modele/objets/{fete_guirlande_*,fete_lampe,fete_flamme,fete_bouquet,fete_banderole,fete_couvert,fete_gateau,fete_corbeille,fete_charrette,fete_roue,fete_caisse_*,fete_chaise_porteurs,fete_carton,fete_cadre_*,fete_gobelet,fete_lentille,fete_miroir,fete_lucioles,gare_tour,horloge_montre_hector,ponton_aiguille_*}.json'], { import: 'default', eager: true }) as Record<string, unknown>
/** Le modèle entier ; pour la foule, le léger d'abord (Mamie Bérénice a les deux : sa doublure légère est dans la foule). */
const lecture = (legers: boolean): { res: Ressources; png: (c: string) => string } => {
  const lire = (entiers: Fichiers, foule: Fichiers) => (c: string) => { const k = '../modele/' + c; return (legers ? foule[k] ?? entiers[k] : entiers[k]) as string }
  const glb = lire(GLB, FOULE_GLB)
  return { res: { glb: async (c) => octets(glb(c)), fiche: async (c) => FICHES['../modele/' + c] }, png: lire(PNG, FOULE_PNG) }
}
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
const RAPIDE = params.has('vite')
const MAISON = params.get('maison') ?? 'index.html'
{
  const ff = new FontFace('Andika', octets(andika))
  await ff.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(ff)
}

// ─── Le moteur : juste avant « au-sommet » ────────────────────────────────────────────────────────────
const ix = indexOf(H)
const DEPART = partieAuSommet(params)
let etat: Etat = DEPART
const journal: string[] = []
const noter = (s: string) => { journal.push(s); $('#journal').textContent = journal.slice(-14).join('\n') }
addEventListener('error', (e) => noter('Erreur : ' + e.message))
addEventListener('unhandledrejection', (e) => noter('Erreur : ' + String((e.reason as Error)?.message ?? e.reason)))
const propose = (m: string) => listActions(H, etat, ctx).some((a) => a.type === 'jouer' && a.moment === m)
const joue = (m: string) => (etat.joues[m] ?? 0) > 0
function jouer(m: string): void {
  const a = listActions(H, etat, ctx).find((x) => x.type === 'jouer' && x.moment === m)
  if (!a) throw new Error(`Le moteur ne propose pas « ${m} »`)
  etat = begin(H, etat, ctx, a)
}
/** La fête, d'après ce que l'enfant a vécu (le souvenir de la partie, et ce que l'adresse d'un essai y ajoute). */
const F = composerFete({ ...souvenirsDeLaFete(), faits: etat.faits })
noter(`La fête : ${F.invites.length} invités, Barnabé en ${F.decor.barnabe}, gâteau ${F.menu.gateau}, ${F.revelation.version}`)

// ─── Qui est où. La caméra regarde vers -z : les petits devant et à gauche, les grands à droite ─────────────────────
/** L'embouchure du sentier, et par où l'on va de là à gauche, ou à droite. */
const BOUCHE = [-8.2, -4.4], A_GAUCHE = [[-6.8, -3.2], [-4.6, -2.2]], A_DROITE = [[-6.8, -3.2], [-4.7, -2.2], [-3.2, -1.1], [-1.3, 0.75], [0.6, 1.0]]
const PLACES: Record<string, [number, number]> = {
  // À gauche, derrière la table : les petits, et Rosalie qui a fait le gâteau.
  rosalie: [-4.1, 0.15], mila: [-3.35, 0.05], milo: [-2.7, -0.15], lucie: [-4.85, 0.35], lucien: [-2.05, 0.05], leo: [-1.55, 0.6], lola: [-2.0, 0.75], lili: [-5.45, 0.65],
  lino: [-1.45, 1.15], lulu: [-5.95, 0.85], augustin: [-3.7, -0.75], moka: [-2.3, -0.85], noisette: [-1.6, -0.6], suzette: [-4.6, -0.6], margot: [-3.0, -0.9],
  // À droite, devant l'estrade.
  gisele: [2.75, 1.2], chevrette: [2.25, 1.55], anatole: [3.4, 1.05], capitaine: [4.05, 1.3], ondine: [4.7, 1.5], perle: [5.3, 1.75], firmin: [2.9, 0.35], brindille: [3.55, 0.3],
  copeau: [4.2, 0.55], hector: [2.55, -0.45], 'mamie-berenice': [1.55, 1.7],
}
const A_L_ESTRADE: [number, number] = [4.65, -0.55]
/** L'ordre des groupes : ceux qui vont le plus loin d'abord ; la montagne ferme la marche, avec Chevrette et Gisèle. */
const GROUPES: Groupe[] = ['port', 'riviere', 'village', 'foret', 'montagne']
/** Là où l'on parle à tout le monde, au pied des marches ; là où l'on lit la règle. */
const DEVANT_TOUS: [number, number] = [-0.05, 0.3], LIRE: Place = [2.05, -0.45, Math.PI + 0.62], REMISE: [number, number] = [1.25, 0.2], ECOUTE: Place = [1.2, 0.6, -1.15]
const VUES: Record<string, number[]> = {
  large: LIEU.vue, decor: [0.35, 3.3, 9.7, 0.05, 2.0, -3.0], arrivee: [1.8, 1.7, 1.9, -6, 0.3, -3], ile: [4.5, 5.5, -8.5, 14, -50, -80], table: [-1.7, 2.3, 5.4, -4.1, 0.5, 1.3],
  barnabe: [-5.75, 1.6, 0.55, -6.5, 1.1, -0.95], mamie: [-0.75, 1.2, 3.2, 0.4, 0.7, 0.3], tous: [0.6, 2.6, 7.4, 0, 1.0, -0.6], regle: [1.3, 1.4, 2.75, 1.5, 0.72, -0.6],
}

// ─── Monter ────────────────────────────────────────────────────────────────────────────────────
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
R.camera.fov = LIEU.fov
const cam = new Camera(R)
cam.figee = true
const modele = (qui: string) => (qui === 'mamie-berenice' ? 'berenice' : qui)
const invites = F.invites.filter((i) => i.qui !== 'barnabe' && (i.qui !== 'pepin' || i.place === 'estrade'))
const legers = lecture(true), entiers = lecture(false)
const W = await monterSommet(R, legers.res, legers.png, await octets(MINIATURES), invites.map((i) => ({ id: modele(i.qui), modele: modele(i.qui), en: [0, 0], lacet: 0 })))
const gourmandise = F.menu.gourmandise && `../modele/objets/gourmandise_${F.menu.gourmandise}.json` in FICHES ? `gourmandise_${F.menu.gourmandise}` : null
const D = await monterFete(R, W, entiers.res, entiers.png, F, gourmandise)
const plume = W.T.persos.get('plume')!
const REGLE = textToShow(H, etat, 'regle-gravee', 'P3')?.texte ?? ''
ecrire(R.renderer, W.M('lanterne'), 'regle', REGLE, { matiere: 'pierre', ecriture: 'gravee' }, 3)
const images = vignettes(R, D.modeles)

const convive = (qui: string, b: Personnage, premier: boolean, graine: number): Convive => ({ qui, b, premier, lacet: 0, regard: new Vector3(0, 1, 9), humeur: { content: 0.8 }, vie: new Vivant(b, { graine, calme: 7, repertoire: [{ nom: 'oui' }, { nom: 'joie', poids: 0.5 }] }) })
const gens: Convive[] = invites.map((i, k) => convive(i.qui, W.T.persos.get(modele(i.qui))!, false, 3 + 7 * k))
const barnabe = convive('barnabe', D.T.persos.get('barnabe')!, true, 5)
const mamieEntiere = convive('mamie-berenice', D.T.persos.get('berenice')!, true, 9), mamieLegere = gens.find((m) => m.qui === 'mamie-berenice')!
const membres = [barnabe, mamieEntiere, ...gens]
barnabe.lacet = barnabe.b.racine.rotation.y
mamieEntiere.b.racine.visible = false
const foule = new Foule(R.monde, membres, W.sol, [plume])
for (const m of gens) apprendreFete(m.b, m.qui === 'pepin' ? undefined : ['applaudir', 'danser', 'chanter', 'verre', ...(m === mamieLegere ? ['parler-a-tous' as const] : [])])
apprendreFete(mamieEntiere.b, ['applaudir', 'parler-a-tous'])
apprendreFete(barnabe.b, ['applaudir'])
const de = (qui: string) => (qui === 'mamie-berenice' ? (mamieEntiere.b.racine.visible ? mamieEntiere : mamieLegere) : membres.find((m) => m.qui === qui))
const teteDe = (b: Personnage) => b.versMonde(new Vector3(0, b.fiche.taille * 0.85, 0))

// ─── La lampe et la clochette des gardiens : un seul paquet, qui passe de Mamie à Plume ─────────────────────────────
const don = new Group(), cloche = clochette()
R.monde.add(don)
don.visible = false
{
  const lampe = D.M('don').racine
  lampe.visible = true
  lampe.position.set(0, -0.2, 0)
  don.add(lampe)
  cloche.scale.setScalar(1.15)
  cloche.position.set(0.15, 0.1, 0.05)
  cloche.traverse((o) => { o.castShadow = true })
  don.add(cloche)
}
/** 0 : dans les mains de Mamie ; 1 : dans les ailes de Plume. `k` : les mains sont dessus (0 à 1). */
const passage = { u: 0, uVoulu: 0, k: 0, kVoulu: 0 }
const devantLui = (b: Personnage) => b.versMonde(new Vector3(0, 0.5 * b.fiche.taille, 0.3 * b.fiche.taille))
const glisser = (x: number, vers: number, pas: number) => x + Math.sign(vers - x) * Math.min(Math.abs(vers - x), pas)
const lisse = (u: number) => u * u * (3 - 2 * u)

// ─── La marche des invités, et où chacun regarde ──────────────────────────────────────────────────────────
interface Marcheur { m: Convive; dans: number; pts: Vector3[]; trajet: Trajet | null; t: number; tenir: () => void }
let marcheurs: Marcheur[] = []
const au = ([x, z]: number[]) => new Vector3(x, W.sol(x, z), z)
const vers = (de: { x: number; z: number }, a: { x: number; z: number }) => Math.atan2(a.x - de.x, a.z - de.z)
/** Vers qui tout le monde est tourné (le devant du plateau, puis Mamie), et ce que tous regardent. */
let foyer = new Vector3(0.4, 0, 4.2)
const ecoute = new Vector3(0, 1, 9)
const placeDe = (m: Convive): [number, number] => (m.qui === 'pepin' ? A_L_ESTRADE : PLACES[m.qui] ?? [3.2, 2.0])
function aSaPlace(m: Convive): void {
  const p = au(placeDe(m))
  m.b.racine.visible = true
  m.b.racine.position.copy(p)
  m.lacet = m.b.racine.rotation.y = vers(p, foyer)
}
function marcher(m: Convive, pts: number[][], dans = 0): Promise<void> {
  return new Promise((tenir) => marcheurs.push({ m, dans, pts: pts.map(au), trajet: null, t: 0, tenir }))
}
function avancerLesMarcheurs(dt: number): void {
  for (const x of marcheurs) {
    if ((x.dans -= dt) > 0) continue
    const r = x.m.b.racine
    if (!x.trajet) {
      if (!r.visible) { r.visible = true; r.position.copy(x.pts[0]); r.rotation.y = vers(x.pts[0], x.pts[1]) } else x.pts.unshift(r.position.clone())
      // Pressés d'arriver : d'un bon pas (chacun selon ses pattes).
      x.trajet = sautille(x.m.b) ? aPied(jalons(x.pts, 0.5), x.m.b, x.m.vie) : new Marche(x.pts, x.m.b, x.m.vie, { vitesse: 1.9 })
    }
    x.t += dt
    const a = x.trajet.a(x.t)
    r.position.copy(a.pos)
    if (!a.enLair) r.position.y = W.sol(a.pos.x, a.pos.z)
    x.m.lacet = r.rotation.y = a.lacet
    if (a.fini) { x.m.lacet = vers(r.position, foyer); x.tenir() }
  }
  marcheurs = marcheurs.filter((x) => !(x.trajet && x.t >= x.trajet.duree))
}
function jalons(pts: Vector3[], pas: number): Vector3[] {
  return pts.flatMap((p, i) => { if (!i) return [p]; const a = pts[i - 1], n = Math.max(1, Math.round(a.distanceTo(p) / pas)); return [...Array(n).keys()].map((k) => { const q = a.clone().lerp(p, (k + 1) / n); return au([q.x, q.z]) }) })
}
/** Tout le monde se tourne vers `p` et le regarde (null : vers nous). */
function tousVers(p: Vector3 | null): void {
  foyer = p ? p.clone() : new Vector3(0.4, 0, 4.2)
  for (const m of gens) if (!marcheurs.some((x) => x.m === m)) m.lacet = vers(m.b.racine.position, foyer)
}
const occupes = new Set<Convive>()          // la page leur dit elle-même où regarder

// ─── L'image ──────────────────────────────────────────────────────────────────────────────────
let parle: string | null = null, vueDuMoment = 'large'
const vues: string[] = []
const eclatDeLaRegle = lueur('#FFE2A0')
{
  const l = W.M('lanterne'), e = l.fiche.etiquettes!.find((x) => x.nom === 'regle')!
  eclatDeLaRegle.position.copy(l.racine.localToWorld(new Vector3(...e.centre).addScaledVector(new Vector3(...e.normale), 0.12)))
  eclatDeLaRegle.material.fog = false
  eclatDeLaRegle.visible = false
  R.monde.add(eclatDeLaRegle)
}
let brille = 0, brilleVoulu = 0
/** Le soir, la lumière chaude de la fête sur les visages (une seule lampe, sans ombre). */
const chaude = new PointLight('#FFC48A', 0, 11, 1.2)
chaude.position.set(0.3, 2.3, 3.2)
R.monde.add(chaude)
const L = new LieuPilote({
  R, cam, plume, lieu: LIEU as unknown as DeclLieu, sol: W.sol, M: (id) => W.T.meubles.get(id), vues: VUES,
  choses: { 'regle-gravee': { objets: ['lanterne#regle'], place: LIRE, repere: true } },
  regard: () => { const p = parle && parle !== 'plume' ? de(parle) : null; return p?.b.racine.visible ? teteDe(p.b) : passage.kVoulu ? teteDe(mamieEntiere.b) : null },
  image(t, dt) {
    W.image(t, dt)
    D.image(t, dt)
    chaude.intensity = 9 * Math.min(1, W.ciel.u)
    avancerLesMarcheurs(dt)
    const parleur = parle === 'plume' ? plume : parle ? de(parle)?.b : null
    if (parleur?.racine.visible) ecoute.lerp(teteDe(parleur), Math.min(1, dt * 5))
    else ecoute.lerp(teteDe(plume), Math.min(1, dt * 2))
    for (const m of membres) {
      if (!m.b.racine.visible) continue
      const e = Math.atan2(Math.sin(m.lacet - m.b.racine.rotation.y), Math.cos(m.lacet - m.b.racine.rotation.y))
      if (m !== barnabe && !marcheurs.some((x) => x.m === m)) m.b.racine.rotation.y += e * Math.min(1, dt * 5)
      m.b.racine.updateWorldMatrix(true, false)          // le reste du corps : vivre() le pose juste après
      if (!occupes.has(m)) m.regard = parle === m.qui || marcheurs.some((x) => x.m === m) ? m.b.versMonde(new Vector3(0, m.b.fiche.taille * 0.8, 5)) : ecoute.clone()
      m.bouche = parle === m.qui ? boucheEnCours() : 0
    }
    if (aTous) for (const m of [mamieEntiere, mamieLegere]) m.regard = regardATous(m.b, t, new Vector3(0, 0.9, 6))
    SOIR.image(t, dt)
    if (!SOIR.fige) foule.image(t, dt)
    SOIR.apres()
    brille = glisser(brille, brilleVoulu, dt / 0.8)
    eclatDeLaRegle.visible = brille > 0.01
    eclatDeLaRegle.material.opacity = 0.45 * brille * (0.85 + 0.15 * Math.sin(t * 4))
    eclatDeLaRegle.scale.setScalar(1.9)
    plateau?.image()
  },
  apres(_t, dt) {
    if (!don.visible) return
    passage.u = glisser(passage.u, passage.uVoulu, dt / 1.5)
    passage.k = glisser(passage.k, passage.kVoulu, dt / 0.7)
    const a = devantLui(mamieEntiere.b), b = devantLui(plume), u = lisse(passage.u)
    don.position.copy(a).lerp(b, u)
    don.position.y += 0.1 * Math.sin(Math.PI * u)
    don.rotation.y = plume.racine.rotation.y
    don.updateMatrixWorld(true)
    for (const c of ['L', 'R'] as const) {
      mainAuCote(mamieEntiere.b, c, don.position, 0.1, passage.k * lisse(Math.max(0, Math.min(1, 1 - (passage.u - 0.55) / 0.35))))
      mainAuCote(plume, c, don.position, 0.1, passage.k * lisse(Math.max(0, Math.min(1, (passage.u - 0.25) / 0.4))))
    }
  },
})
let aTous = false
/** Change de plan. De loin, tout le monde est léger et les ombres sont figées ; de près, Mamie est entière. */
const DE_LOIN = new Set(['large', 'decor', 'arrivee', 'ile', 'table', 'tous'])
async function plan(vue: string, duree = 1.6, net = false): Promise<void> {
  const loin = DE_LOIN.has(vue)
  const la = mamieLegere.b.racine.visible || mamieEntiere.b.racine.visible
  if (loin) { mamieEntiere.b.racine.visible = false; mamieLegere.b.racine.visible = la } else if (vue !== 'barnabe') { mamieEntiere.b.racine.visible = la; mamieLegere.b.racine.visible = false }
  foule.figerOmbres(R.renderer, loin)
  vueDuMoment = vue
  vues.push(vue)
  if (net) cam.poser(vue === 'large' && innerWidth < innerHeight ? LIEU.vueEtroite : VUES[vue])
  else await L.voir(vue, duree)
}
/** Où est Mamie (ses deux modèles). */
function poserMamie([x, z]: [number, number], lacet?: number): void {
  for (const m of [mamieEntiere, mamieLegere]) { m.b.racine.position.copy(au([x, z])); if (lacet !== undefined) m.lacet = m.b.racine.rotation.y = lacet }
}
async function menerMamie(ou: [number, number], lacet: number): Promise<void> {
  const m = de('mamie-berenice')!
  await marcher(m, [ou])
  poserMamie(ou)
  for (const x of [mamieEntiere, mamieLegere]) { x.b.racine.rotation.y = m.b.racine.rotation.y; x.lacet = lacet }
}
const mamieTient = (nom: string, u: number, montee = 0.5) => { for (const m of [mamieEntiere, mamieLegere]) if (m.b.sait(nom)) m.vie.tenir(nom, u, montee) }
const applaudir = () => { foule.ensemble('applaudir', { retard: 0.4 }); jouerSon('bravos') }
const recit = (t: string | null): void => { $('#recit').textContent = t ?? ''; $('#recit').hidden = !t }
const joie = (b: Personnage) => void L.vies.get(b)?.jouer('joie')

// ─── La voix, les bulles ───────────────────────────────────────────────────────────────────────────
const REGLAGES: Record<string, { pitch: number; rate: number }> = {
  plume: { pitch: 1.1, rate: 1 }, barnabe: { pitch: 0.6, rate: 0.9 }, rosalie: { pitch: 0.85, rate: 1 }, 'mamie-berenice': { pitch: 0.9, rate: 0.85 },
}
const DE_LA_PAGE = new Set([COMMENT_DECORER, LA_TABLE_ATTEND, GEMMES_POUR_TOI, ...PARCE_QUE_DES_JEUX].map((r) => r.texte))
const voix = new Voix({ reglages: REGLAGES, muet: params.has('muet'), permis: (t, ens) => DE_LA_PAGE.has(t) || mayBeSpoken(H, t, ens) })
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? (id === 'plume' ? 'Plume' : id)
let bulles = 0
async function dire(qui: string, texte: string, consigne = false): Promise<void> {
  if (voix.occupee && !(await voix.place())) return
  const moi = ++bulles
  $('#bulle').hidden = false
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
  noter(`${nomDe(qui)} : ${texte}`)
  if (voix.saute(qui, texte, consigne)) { $('#bulle').hidden = true; return }
  parle = L.parle = qui
  if (qui === 'plume') void L.vies.get(plume)!.jouer('oui', 0.7)
  await voix.dire(qui, texte, { consigne })
  await L.attendre(0.3)
  if (moi !== bulles) return
  parle = L.parle = null
  $('#bulle').hidden = true
}
const redire = async (): Promise<void> => { const c = voix.consigne; if (c) await dire(c.qui, c.texte, true) }
L.lireAvec = (t) => void voix.dire('plume', t, { lireEnsemble: true })

// ─── Ce que montrent les fiches (« temps »), dans l'ordre de l'histoire ──────────────────────────────────────────────
/** Un groupe part du sentier, chacun quelques pas derrière l'autre. */
let arrives: Promise<unknown> = Promise.resolve()
function faireVenir(): void {
  let dans = 0
  const tous: Promise<void>[] = []
  for (const g of GROUPES) {
    // Chevrette et Gisèle ferment la marche, côte à côte.
    const l = gens.filter((m) => invites.find((i) => i.qui === m.qui)!.groupe === g).sort((a, b) => Number(/chevrette|gisele/.test(a.qui)) - Number(/chevrette|gisele/.test(b.qui)) || placeDe(b)[0] - placeDe(a)[0])
    for (const m of l) {
      const p = placeDe(m)
      tous.push(marcher(m, [BOUCHE, ...(p[0] > 0 ? A_DROITE : A_GAUCHE), p], dans))
      dans += 0.42
    }
    dans += 0.5
  }
  arrives = Promise.all(tous)
}
type Scene = () => Promise<void> | void
const TEMPS: [string, Scene][] = [
  ['un grand plateau', async () => {
    void L.arriver('montagne.sentier').then(() => (L.lacet = 0.15))
    faireVenir()
    await L.attendre(0.8)
    W.brouillard(0, 4 / VITE)
    await L.attendre(1.2)
    await plan('large', 3)
    await L.attendre(1.2)
    await plan('ile', 3)
    await L.attendre(1.4)
  }],
  ['les invités arrivent', async () => { await plan('large', 2.6); await Promise.race([arrives, L.attendre(5)]) }],
  ['Chevrette trotte', async () => { await Promise.race([arrives, L.attendre(4)]) }],
  ['à côté du gâteau, la tarte', async () => { D.servir('tarte'); jouerSon('scintille'); await L.attendre(1.2) }],
  ['le soir tombe', async () => {
    void plan('large', 1.6)
    void W.ciel.vers(1, 5 / VITE)
    W.fenetres(0.35)
    void L.attendre(1.5).then(() => D.soir(1))
    void son.musique('musique-soir', 0.35)
    L.poser(ECOUTE)
    await L.attendre(2.4)
    tousVers(au(DEVANT_TOUS))
    void plan('mamie', 3)
    await menerMamie(DEVANT_TOUS, 0.12)
    await L.attendre(0.6)
  }],
  ['les lettres gravées brillent', async () => { brilleVoulu = 1; jouerSon('scintille'); await L.attendre(1.8) }],
  ['Mamie Bérénice met dans les ailes', async () => {
    don.visible = true
    passage.kVoulu = 1
    await L.attendre(1.1)
    passage.uVoulu = 1
    await L.attendre(1.9)
    jouerSon('ding')
    brilleVoulu = 0
    await L.attendre(0.7)
    applaudir()
    await plan('tous', 2.2)
    await L.attendre(2.2)
  }],
]
async function temps(montre: string): Promise<void> {
  noter(`(${montre})`)
  await (TEMPS.find(([debut]) => montre.startsWith(debut))?.[1]() ?? L.attendre(1.2))
}
/** La mise en scène d'une réplique, avant qu'elle se dise. */
const REPLIQUES: Record<string, Scene> = {
  FE29: () => plan('barnabe', 1.8),
  FE30: async () => { void plan('decor', 2); await L.attendre(0.6); joie(plume) },
  FE31: () => plan('table', 1.2),
  FE32: () => { aTous = true; mamieTient('parler-a-tous', 1) },
  FE33: async () => { finDesGestes(); mamieVers(plume.racine.position); void mamieEntiere.vie.jouer('oui') },
  FE34: async () => { finDesGestes(); mamieVers(plume.racine.position); foule.ensemble('sursauter', { retard: 0.5, sauf: [mamieEntiere, mamieLegere] }); await L.vies.get(plume)!.jouer('sursauter') },
  FE35: async () => { finDesGestes(); await plan('barnabe', 0, true); void barnabe.vie.jouer('oui') },
  FE36: async () => { finDesGestes(); await plan('barnabe', 0, true); void barnabe.vie.jouer('hausser') },
  FE37: async () => { await plan('mamie', 0, true); mamieVers(null); aTous = true; mamieTient('parler-a-tous', 1) },
  FE38: async () => { finDesGestes(); mamieVers(new Vector3(1.46, 0, -1.35)); mamieTient('montrerR', 1); await plan('tous', 1.8) },
  FE39: async () => { mamieTient('montrerR', 0); await plan('regle', 1.4); void menerMamie(REMISE, vers({ x: REMISE[0], z: REMISE[1] }, { x: LIRE[0], z: LIRE[1] })); L.lacet = vers({ x: LIRE[0], z: LIRE[1] }, { x: REMISE[0], z: REMISE[1] }); await L.attendre(1.5) },
}
function finDesGestes(): void { aTous = false; mamieTient('parler-a-tous', 0) }
function mamieVers(p: Vector3 | null): void { for (const m of [mamieEntiere, mamieLegere]) m.lacet = p ? vers(m.b.racine.position, p) * 0.7 : 0.12 }

// ─── Le moteur pas à pas ───────────────────────────────────────────────────────────────────────────
/** Joue ce que le moteur déroule, jusqu'à ce qu'il attende l'enfant, ou quitte le sommet (la carte postale finie). */
async function derouler(): Promise<void> {
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || etat.lieu !== SOMMET || w.pas.t === 'choix' || w.pas.t === 'geste') return
    const p = w.pas
    if (p.t === 'dit') {
      if (p.cle) await REPLIQUES[p.cle]?.()
      const d = dire(p.qui, p.texte, !!p.consigne)
      // (un ami qu'on vient de toucher : on l'écoute jusqu'au bout avant que l'image change)
      if (!p.parceQue && (mainApres(H, etat, ctx) || p.consigne)) voix.libre(d); else await d
    } else if (p.t === 'temps') await temps(p.montre)
    etat = step(H, etat, ctx)
  }
}
async function geste(issue: string): Promise<void> {
  const w = waiting(H, etat, ctx)
  if (w?.pas.t !== 'geste') throw new Error(`Un geste était attendu (${w?.pas.t})`)
  const o = w.pas.issues.find((x) => x.id === issue)!
  noter(`${w.moment.id} → ${issue}`)
  etat = step(H, etat, ctx, issue)
  if (o.dit) { const d = dire(o.dit.qui, o.dit.texte, !!o.aide); voix.libre(d) }
  if (o.montre && w.moment.id !== 'decorer' && issue !== 'dressee') await temps(o.montre)
}

// ─── Tableau 5 : décorer, dresser la table ─────────────────────────────────────────────────────────────
type Attente = 'depart' | 'plateau' | 'toucher' | 'lire' | 'fin' | Parameters<PageDuSommet['attente']>[0]
let attente: Attente = 'depart'
const DECOS = jetons(F), PLATS: Plat[] = platsDe(F).filter((p) => p !== 'gourmandise' || gourmandise)
/** Ce qui est accroché (`jeton@place`) et servi : gardé pour une partie reprise. */
let accroches: string[] = [], servis: Plat[] = []
const estPlat = (id: string): id is Plat => (PLATS as string[]).includes(id)
const plateau: Plateau | undefined = new Plateau(R,
  (j) => SOIR.endroits(j) ?? (estPlat(j) ? [{ id: 'table', p: D.table, rayon: 46 }] : D.places(j.split('.')[0] as Genre)),
  (j) => { if (j && !j.startsWith('lumiere.') && attente === 'plateau') void plan(estPlat(j) ? 'table' : 'decor', 1.1) })
const pleins = (): Jeton[] => [
  ...(propose('decorer') ? DECOS.filter((d) => !accroches.some((a) => a.startsWith(d.id + '@'))).map((d) => ({ id: d.id, nom: NOMS[d.genre], image: images[d.genre], groupe: 'deco' })) : []),
  ...PLATS.filter((p) => !servis.includes(p)).map((p) => ({ id: p, nom: NOMS[p], image: images[p], groupe: 'table' })),
]
async function preparer(): Promise<void> {
  for (;;) {
    garder(etat, { accroches, servis })
    attente = 'plateau'
    const pret = propose('tout-est-pret')
    const reponse = plateau!.montrer(pleins(), pret ? boutonPret() : undefined)
    const aide = () => (!accroches.length && !servis.length ? COMMENT_DECORER : !joue('dresser-la-table') && accroches.length ? LA_TABLE_ATTEND : null)
    const relance = (): Promise<void> => { const a = aide(), d = a ? dire(a.qui, a.texte) : redire(); voix.libre(d); return d }
    relancer(reponse, [relance, () => { const d = redire(); voix.libre(d); return d }].map((dire, i) => ({ apres: RAPIDE ? 4 : DELAIS[i], dire })), () => !!voix.parle || !$('#bulle').hidden || !!plateau!.choisi)
    const r = await reponse
    attente = 'occupe'
    if ('pret' in r) {
      noter('Plume dit que c’est prêt')
      jouer('tout-est-pret')
      etat = step(H, etat, ctx, 'pret')
      break
    }
    if (estPlat(r.pose)) {
      servis = [...servis, r.pose]
      D.servir(r.pose)
      jouerSon('toc')
      if (servis.length === PLATS.length && !joue('dresser-la-table')) {
        plateau!.cacher()
        jouer('dresser-la-table')
        await geste('dressee')
        await L.attendre(0.7)
        applaudir()
        await derouler()
      }
    } else {
      jouer('decorer')
      D.accrocher(r.pose, r.en)
      accroches = [...accroches, `${r.pose}@${r.en}`]
      jouerSon(r.pose.startsWith('eclats') ? 'scintille' : 'pouf')
      joie(plume)
      await geste('posee')
      await derouler()
    }
  }
  plateau!.cacher()
}
/** Le bouton de la fiche. */
function boutonPret(): string {
  const p = ix.moments.get('tout-est-pret')!.pas[0]
  return (p.t === 'choix' && p.options.find((o) => o.id === 'pret')?.bouton) || 'C’est prêt !'
}

// ─── Tableau 6 : la règle gravée ────────────────────────────────────────────────────────────────────
async function lireLaRegle(): Promise<void> {
  garder(etat, { accroches, servis })
  attente = 'toucher'
  await arrives
  const touche = L.toucher(['regle-gravee'])
  const relance = (): Promise<void> => { const d = redire(); voix.libre(d); return d }
  relancer(touche, [relance, relance].map((dire, i) => ({ apres: RAPIDE ? 4 : DELAIS[i], dire })), () => !!voix.parle || !$('#bulle').hidden || !L.pret)
  await touche
  jouer('la-regle-des-gardiens')
  await plan('regle', 1.2)
  attente = 'lire'
  await L.lire(W.M('lanterne'), 'regle', REGLE, { matiere: 'pierre', ecriture: 'gravee' })
  attente = 'occupe'
  await plan('regle', 0.8)
  etat = step(H, etat, ctx)
  await geste('lue')
  await derouler()
}

// ─── Tableaux 7 à 9 (src/fete-soir.ts), puis la fin du sommet ─────────────────────────────────────────────────────────────
async function laSuite(): Promise<void> {
  await SOIR.jouer()
  attente = 'fin'
  noter('Fin de la fête : ' + JSON.stringify({ lieu: etat.lieu, faite: etat.faits['fete.faite'], cadre: etat.faits['fete.cadre'] }))
  void son.musique(null, 0, 3)
  if (ENCHAINE) {
    souvenirs.retenir(H, DEPART, etat)
    return signalerFin({ vers: 'lendemain' })
  }
  await L.attendre(1.5)
  $('#carte').hidden = false
  $('.titre').textContent = A_SUIVRE
  $('#recit-noir').textContent = ''
  $('#aller').hidden = true
  $('#fin').hidden = false
}

const SOIR = await monterLaSoiree({
  R, L, W, D, F, foule, plume, res: entiers.res, png: entiers.png, gens, barnabe, de, places: PLACES, aSaPlace, marcher, tousVers, poserMamie, lacetDe: (m) => vers(m.b.racine.position, foyer), vues: VUES, deLoin: DE_LOIN,
  plan, dire, redire, derouler, geste, jouer, propose, joue, choisir: (o) => { etat = step(H, etat, ctx, o) },
  relancerIci: (attendu, l = [redire, redire]) => void relancer(attendu, l.map((dire, i) => ({ apres: RAPIDE ? 4 : DELAIS[i], dire: () => { const d = dire(); voix.libre(d); return d } })), () => !!voix.parle || !$('#bulle').hidden),
  garder: () => garder(etat, { accroches, servis }), fait: (id) => etat.faits[id], texte: (defi) => textToShow(H, etat, defi, 'P3')?.texte ?? '',
  attente: (a) => { attente = a }, jetons: (l) => plateau!.montrer(l), cacherJetons: () => plateau!.cacher(), applaudir,
  finDeConsigne: () => { voix.couper(); voix.consigne = null; $('#bulle').hidden = true },
  don, musique: (n, v, f) => void son.musique(n, v, f), chaude, recit, noter, muet: params.has('muet'),
})
TEMPS.push(...SOIR.temps)
Object.assign(REPLIQUES, SOIR.repliques)

// ─── Départ ─────────────────────────────────────────────────────────────────────────────────
W.brouillard(1)
W.ciel.sansEtoiles = true
for (const m of gens) m.b.racine.visible = false
void plan('arrivee', 0, true)
$('.titre').textContent = TITRE
$('#recit-noir').textContent = RECIT
$('#aller').textContent = PARTIR
$('#aller').hidden = false
/** Tout est déjà là (une partie reprise, ou l'essai du tableau 6). */
function toutEstLa(): void {
  W.brouillard(0)
  for (const m of gens) aSaPlace(m)
  L.poser([LIEU.plume[0], LIEU.plume[1], 0.15])
  for (const a of accroches) { const [j, p] = a.split('@'); if (DECOS.some((d) => d.id === j)) D.accrocher(j, p, true) }
  for (const s of servis) D.servir(s, true)
  if (joue('dresser-la-table') && F.menu.tarte) D.servir('tarte', true)
  void plan('decor', 0, true)
}
/** Le secret est dit : c'est le soir, Mamie est au milieu ; la règle lue, Plume tient la lampe et la clochette. */
function leSoirEstLa(): void {
  W.ciel.mettre(1)
  W.fenetres(0.35)
  D.soir(1)
  poserMamie(DEVANT_TOUS, 0.12)
  tousVers(au(DEVANT_TOUS))
  L.poser(ECOUTE)
  if (!joue('la-regle-des-gardiens')) return
  don.visible = true
  Object.assign(passage, { u: 1, uVoulu: 1, k: 1, kVoulu: 1 })
  poserMamie(REMISE)
}
async function commencer(reprise: Point | null = null): Promise<void> {
  pleinEcran()
  $('#aller').hidden = true
  attente = 'occupe'
  const repris = relireEtat(H, reprise)
  if (repris) {
    etat = repris
    accroches = mots(reprise!.plus.accroches)
    servis = mots(reprise!.plus.servis).filter(estPlat)
    noter('partie reprise au sommet')
    toutEstLa()
    if (joue('le-secret-de-mamie')) leSoirEstLa()
    $('#carte').hidden = true
    const c = joue('la-regle-des-gardiens') ? SOIR.reprendre() : joue('le-secret-de-mamie') ? 'FE38' : joue('dresser-la-table') ? 'FE31' : 'FE30'
    const p = H.moments.flatMap((m) => m.pas).find((x) => x.t === 'dit' && x.cle === c)
    if (p?.t === 'dit') voix.libre(dire(p.qui, p.texte, true))
  } else if (params.has('secret') || params.has('etoile') || params.has('danse')) {
    while (waiting(H, etat, ctx)?.pas.t && waiting(H, etat, ctx)!.moment.id === 'au-sommet') etat = step(H, etat, ctx)
    jouer('dresser-la-table'); etat = step(H, etat, ctx, 'dressee')
    while (waiting(H, etat, ctx)) etat = step(H, etat, ctx)
    accroches = ['fanions.1@mats.1-4', 'lampions.1@mats.2-3', 'bouquet@table.2', 'banderole@estrade']
    servis = PLATS
    toutEstLa()
    $('#carte').hidden = true
    jouer('tout-est-pret'); etat = step(H, etat, ctx, 'pret')
    if (!params.has('secret')) {
      etat = avancerLaFete(H, etat, ctx, (e) => e.enCours?.moment === (params.has('danse') ? 'la-lanterne-brille' : 'le-ciel-s-assombrit'))
      leSoirEstLa()
      SOIR.reprendre()
    }
  } else {
    $('#carte').hidden = true
    await derouler()
  }
  await arrives
  if (!joue('le-secret-de-mamie') && waiting(H, etat, ctx)?.moment.id !== 'le-secret-de-mamie') await preparer()
  await derouler()
  if (!joue('la-regle-des-gardiens')) await lireLaRegle()
  await laSuite()
}
$('#aller').onclick = () => void commencer()
if (ENCHAINE) { $('#aller').hidden = true; void departDonne().then(commencer) }
$('#rejouer').onclick = () => location.reload()
$('#ile').onclick = $('#maison').onclick = () => location.assign(MAISON)
const peutPlein = !!document.documentElement.requestFullscreen
function pleinEcran(): void {
  if (!peutPlein || document.fullscreenElement || ENCHAINE) return
  document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    .then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
    .catch(() => {})
}
$('#plein').hidden = !peutPlein
$('#plein').onclick = () => (document.fullscreenElement ? void document.exitFullscreen() : pleinEcran())
$('#rejoue-consigne').onclick = () => { const c = voix.consigne; if (c) void voix.dire(c.qui, c.texte) }
const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!voix.parle, defi: () => attente === 'lire' || attente === 'heure', lieu: () => 'montagne.sommet' + (W.ciel.u > 0.5 ? '@soir' : '') })
let avantT = performance.now()
const battre = () => { const n = performance.now(), dt = Math.min(0.2, (n - avantT) / 1000); avantT = n; son.image(dt); voix.image(dt * (RAPIDE ? 8 : 1)); requestAnimationFrame(battre) }
requestAnimationFrame(battre)
L.demarrer()

// ─── Pour le robot (outils/jouer-fete-sommet.cjs) ───────────────────────────────────────────────────────
declare global { interface Window { feteSommet: unknown } }
window.feteSommet = {
  etat: () => ({
    lieu: 'montagne.sommet', attente, moment: etat.moment, joues: { ...etat.joues }, faits: { ...etat.faits }, sacoche: [...etat.sacoche], attend: waiting(H, etat, ctx)?.moment.id ?? null,
    vue: vueDuMoment, vues, accroches, servis, jetons: Array.from(document.querySelectorAll<HTMLElement>('#plateau .jeton'), (b) => b.dataset.jeton), pret: !!document.querySelector('#plateau .pret'),
    ici: gens.filter((m) => m.b.racine.visible).length, marchent: marcheurs.length, entiers: [plume, barnabe.b, mamieEntiere.b].filter((b) => b.racine.visible).length,
    brume: W.ciel.brume, soir: W.ciel.u, don: don.visible ? passage.u : null, soiree: SOIR.etat(), gemmes: annexes.gemmes(), ouvert: L.ouverts, lit: L.enTrainDeLire, fin: !$('#fin').hidden, fete: F,
    triangles: R.renderer.info.render.triangles, appels: R.renderer.info.render.calls, erreurs: journal.filter((l) => l.startsWith('Erreur')), journal: journal.slice(-120),
  }),
  ou: (id: string) => SOIR.ou(id) ?? L.ou(id),
  // La boucle arrêtée, le robot avance le temps lui-même et ne dessine que ce qu'il regarde (la carte graphique lui manque).
  figer: () => R.renderer.setAnimationLoop(null),
  avancer(dt: number) { L.image(dt); voix.image(dt) },
  rendre: () => R.renderer.render(R.monde, R.camera),
  /** Une image fixe d'une autre vue. */
  camera(v: number[] | string) { cam.poser(typeof v === 'string' ? VUES[v] : v, true); R.renderer.render(R.monde, R.camera) },
}
