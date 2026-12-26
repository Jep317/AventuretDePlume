// La rive est, la première fois, JOUABLE (lot JR, 21/12), branchée sur le moteur (src/adventure/histoire/rive-est.ts) :
// la halte du petit train (riviere.rive-est) et la lisière de la forêt (foret.lisiere), un seul monde (halte-monde.ts).
//   L'arrivée : par chacun des cinq chemins (`#arrivee=pont|passerelle|radeau|grottes|crique`, rive-est-depart.ts) ;
//        le moteur fait toujours arriver Plume à la halte (Jérémie, 21/12 21 h 53) ; de la lisière, le sentier descend.
//   E1 : la halte, le train au butoir (voie A), le panneau du terminus lu de près, les deux lettres de la sacoche ;
//   puis la halte est un CARREFOUR LIBRE : ce qui se touche est ce que le moteur propose, rien ne le désigne (au doigt
//        rien ne brille ; à la souris, ce qu'on survole s'éclaire un peu) :
//   E2 : la longue-vue (geste commun regarder.ts) : la Grande Lanterne au cristal fendu, l'alpage, l'observatoire ;
//   E3 : le poteau à quatre bras : on choisit une lettre dans la sacoche (son adresse, en attachée), on touche le bras ;
//   le banc : attendre le soir (le ciel se couche, l'aiguille du baromètre tourne) ;
//   E4 : le soir, la station du professeur : son mot lu de près, le mot que montre l'aiguille touché ; l'hirondelle
//        de l'abri porte un mot : sa fin écrite au clavier, puis à qui (boutons écrits) ; Margot arrive de loin ;
//   les chemins : la lisière (dans cette page), le pont, le débarcadère, la passerelle (ils quittent la page).
// La page ne décide rien et n'écrit aucun texte de l'histoire : étiquettes, adresses, mot du professeur et répliques
// viennent des fiches (tous PROPOSÉS par le lot RM, à relire en jeu). Les intertitres des arrivées sont proposés ici.
import { direLesChemins } from './chemins-dits'
import { A_LA_HALTE, HALTE_FERMEE, HALTE_FERMEE_A_PIED } from './chemins-dits.textes'
import { mainApres } from './la-main'
import { Aides } from './aides'
import { SonDesLieux } from './ambiance-lieux'
import { cacherBoutons, montrerBoutons } from './boutons'
import { ecrireMot } from './ecrire'
import { $, params, signaler, surErreur, tenirJournal, VERSION, viserDuDoigt } from './page'
import { panneauOuvert } from './panneau'
import { preparerDire } from './parole'
import { chargerPolices } from './polices'
import { BOUTON_TRAIN, prendreLeTrain } from './prendre-train'
import { boutonCarnet, JEU as SIESTES, LeChat, LIRE_LE_CARNET, ouvrirLeCarnet, TOUCHER as CHAT_QUI_DORT, trouverLeChat } from './siestes'
import { boutonDuJeu, jeuDemande, jouerAPart, type JeuAPart } from './jeux-a-part'
import { annexes, SANS_ANNEXES } from './annexes'
import { SIFFLE } from './chef-de-halte.textes'
import { garesOuvertes, type Gare } from '../../../src/adventure/histoire/train'
import { DELAIS, relancer as relancerEnfant } from './relance'
import { AUTRE_LETTRE, CHERCHER, CHOISIR, CHOIX, ET_MAINTENANT, PAS_CE_SOIR, PAS_PAR_LA, TROUVE, type LettreDuPoteau } from './poteau.textes'
import { Box3, Quaternion, Raycaster, Vector3, type Object3D } from 'three'
import { begin, listActions, play, step, waiting } from '../../../src/adventure/noyau/actions'
import { evalCondition, indexOf } from '../../../src/adventure/noyau/etat'
import { casesOf, issueAt, type Geste } from '../../../src/adventure/noyau/gestes'
import { textToShow } from '../../../src/adventure/noyau/textes'
import { upToTranche } from '../../../src/adventure/noyau/tranche'
import type { Contexte, Etat, Moment } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { AVENTURE } from '../../../src/adventure/histoire'
import { RIVE_EST } from '../../../src/adventure/histoire/rive-est'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { attendreAuBanc, Crepuscule } from './attendre'
import { Camera } from './camera'
import { ChoixDePres } from './choix-de-pres'
import { depart as departDonne, ENCHAINE, garder, mots, relireEtat, signalerFin } from './enchaine'
import { finDeJournee } from './fin-journee'
import { AUTRE_RIVE_OUVERTE } from './parties'
import { souvenirs } from './souvenirs'
import type { Point } from './reprise'
import { farcesOuvertes, jouerSon, pourLeRobot } from './farces'
import { hauteur, QUAI, solDeLaHalte as sol } from './halte-relief'
import { monterHalte, type EtatBarometre } from './halte-monde'
import { Lecture, ecrire, type Style } from './lire'
import { Navigation, jalonner, type DeclLieu, type ObjetLieu, type Touchable } from './navigation'
import { Personnage } from './personnage'
import { LongueVue, viser } from './regarder'
import { octets, rendu } from './rendu'
import { arrivee, ARRIVEES, depart, type Arrivee } from './rive-est-depart'
import { remplirSacoche } from './sacoche'
import { Tableau, type Ressources } from './tableau'
import { avance, enRoute, type Trajet } from './envolee'
import { Attentes } from './temps-page'
import { Vivant, vivre } from './vie'
import { EnVol, Voler } from './voler'
import { Voix } from './voix'
import LIEU_HALTE from '../scene/halte.lieu.json'
import LIEU_LISIERE from '../scene/lisiere.lieu.json'
import './page.css'
import './tri.css'
import './arrivee.css'
import './gestes-pont.css'
import './halte.css'

const GLB = import.meta.glob(['../modele/{plume,margot}/{plume,margot}.glb', '../modele/objets/{halte_*,murmures_rondins,lisiere_*,voie_*,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.glb', '../modele/objets/nature_{nid,hirondelle,hirondelle_aile,coccinelle,coccinelle_elytre_g,coccinelle_elytre_d,herisson,glands,gland,champignons}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,margot}/{plume,margot}.png', '../modele/objets/{halte_*,murmures_rondins,lisiere_*,voie_*,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.png', '../modele/objets/nature_{nid,hirondelle,hirondelle_aile,coccinelle,coccinelle_elytre_g,coccinelle_elytre_d,herisson,glands,gland,champignons}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,margot}/{plume,margot}.json', '../modele/objets/{halte_*,murmures_rondins,lisiere_*,voie_*,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.json', '../modele/objets/nature_{nid,hirondelle,hirondelle_aile,coccinelle,coccinelle_elytre_g,coccinelle_elytre_d,herisson,glands,gland,champignons}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
surErreur(signaler)
const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1
const ARRIVEE: Arrivee = ARRIVEES.find((a) => a === params.get('arrivee')) ?? 'pont'
/** `#promenade` : la partie ouverte en ligne est finie, Plume vient à la halte pour le plaisir (`promenade`), en train ou à pied ;
 *  `voie` : celle de l'enfant, le petit train ne passe la rivière que sur le pont d'Augustin. */
const PROMENADE = params.has('promenade')
const TRAIN_EN_PROMENADE = params.has('train') || params.get('voie') === 'augustin'
await chargerPolices({ Andika: andika, 'Playwrite FR Trad': attachee })

// ─── Le moteur : la tranche 3 (radeau, grottes, bateau), une partie menée jusqu'à l'arrivée choisie ─────────────
const H = upToTranche(AVENTURE, 3)
const ix = indexOf(H)
const ctx: Contexte = { compagnon: 'owl', portes: [], outils: [], version: VERSION }
const D = depart(H, ctx, ARRIVEE)
let etat: Etat = D.etat
/** La partie telle que la page la fabrique, dernier pas compris (qui a conduit le bateau y est supposé) : src/souvenirs.ts. */
const DEPART = arrivee(H, ctx, D)
const { journal, noter } = tenirJournal(18)
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? (id === 'plume' ? 'Plume' : id)
const joue = (m: string) => (etat.joues[m] ?? 0) > 0
const actions = () => listActions(H, etat, ctx)
const propose = (m: string) => actions().some((a) => a.type === 'jouer' && a.moment === m)
const allers = () => actions().flatMap((a) => (a.type === 'aller' ? [a.vers] : []))
$('#arrivees').innerHTML = ARRIVEES.map((a) => `<button data-arrivee="${a}" class="${a === ARRIVEE ? 'actif' : ''}">${{ pont: 'Par le pont', passerelle: 'Par le barrage', radeau: 'En radeau', grottes: 'Par les grottes', crique: 'En bateau' }[a]}</button>`).join('')
document.querySelectorAll<HTMLButtonElement>('[data-arrivee]').forEach((b) => (b.onclick = () => { params.set('arrivee', b.dataset.arrivee!); location.hash = params.toString(); location.reload() }))

// ─── Le monde : la halte et la lisière (halte-monde.ts), Margot à part ─────────────────────────────────────
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
const cam = new Camera(R)
const W = await monterHalte(R, res, png)
const { M } = W
const TM = await Tableau.monter({ nom: 'Margot', meubles: [], objets: [], personnages: [{ id: 'margot', modele: 'margot', en: [0, 0] }], jeu: 0.002 }, res)
await R.habiller(TM, png)
const plume = W.T.persos.get('plume')!
const margotB = TM.persos.get('margot')!
R.monde.add(margotB.racine)
margotB.racine.visible = false
const vies = new Map<Personnage, Vivant>([[plume, new Vivant(plume, { graine: 5, calme: 6 })], [margotB, new Vivant(margotB, { graine: 11, repertoire: [], calme: 99 })]])
const margot = new EnVol(margotB, vies.get(margotB)!)
const train = M('train').racine
train.visible = false

// Le ciel, du plein jour au soir (le banc : attendre le soir) : geste commun « attendre » (src/attendre.ts).
const ciel = new Crepuscule(R, { cap: Math.atan2(7.6, -18.2) })

// ─── Les écrits : ce que les fiches disent (cases des éléments, mot du professeur) ────────────────────────────
const IMPRIME_BOIS: Style = { matiere: 'bois', ecriture: 'imprimerie' }
const casesDe = (el: string) => ix.elements.get(el)?.cases ?? []
/** Les mots à toucher, à lire de près (chaque bras du poteau est écrit sur ses deux faces). */
const motsDe = (el: string) => casesDe(el).map((c) => c.etiquette ?? c.id)
const bras = casesDe('poteau').map((c) => ({ id: c.id, faces: ['avant', 'arriere'].map((face) => ecrire(R.renderer, M('poteau'), `${c.id}.${face}`, c.etiquette ?? c.id, IMPRIME_BOIS, 1, motsDe('poteau'))) }))
const motsStation = casesDe('station').map((c) => ({ id: c.id, plaque: ecrire(R.renderer, M('station'), `mot.${c.id}`, c.etiquette ?? c.id, { matiere: 'pierre', ecriture: 'imprimerie' }, 1, motsDe('station')) }))
const PANNEAU = casesDe('butoir').find((c) => c.id === 'panneau')?.etiquette ?? ''
ecrire(R.renderer, M('butoir'), 'panneau', PANNEAU, IMPRIME_BOIS, 2)
const texteDe = (defi: string, objet?: string) => (textToShow(H, etat, defi, VERSION, objet) ?? textToShow(H, etat, defi, 'P3', objet))?.texte ?? ''
const MOT: Style = { matiere: 'papier', ecriture: 'attachee' }
ecrire(R.renderer, M('station'), 'mot', texteDe('barometre'), MOT, 4)

// ─── Les lieux : la halte et la lisière, un même repère ; ce qui s'y touche ──────────────────────────────────
/** Les zones au sol des fichiers de lieu sont posées sur le terrain (le relief change d'un chemin à l'autre). */
function surLeSol(L: DeclLieu): DeclLieu {
  return { ...L, touchables: L.touchables.map((t) => ({ ...t, zones: t.zones?.map((z) => (z.taille[1] < 0.1 ? { ...z, centre: [z.centre[0], hauteur(z.centre[0], z.centre[2]) + 0.01, z.centre[2]] as [number, number, number] } : z)) })) }
}
const LIEUX: Record<string, DeclLieu> = { 'riviere.rive-est': surLeSol(LIEU_HALTE as unknown as DeclLieu), 'foret.lisiere': surLeSol(LIEU_LISIERE as unknown as DeclLieu) }
/** Une étiquette de la station devient une zone de l'objet (on touche le mot que montre l'aiguille). */
const zonesStation = Object.fromEntries((M('station').fiche.etiquettes ?? []).filter((e) => e.nom.startsWith('mot.')).map((e) => [e.nom, { centre: e.centre as [number, number, number], demi: [e.largeur / 2 + 0.012, e.hauteur / 2 + 0.012, 0.03] as [number, number, number] }]))
function objet(nom: string): ObjetLieu | undefined {
  if (nom === 'chat.sieste') return leChat.objet(nom)
  if (nom === 'perso:margot') return { racine: margotB.racine }
  const o = W.T.meubles.get(nom) ?? W.T.objets.get(nom)
  if (!o) return undefined
  return { racine: o.racine, zones: nom === 'station' ? { ...o.fiche.zones, ...zonesStation } : o.fiche.zones }
}
const auSol = (x: number, z: number) => new Vector3(x, sol(x, z), z)
/** Où Plume se tient pour chaque chose (repère de la halte), tournée de lacet (0 : vers +z). */
const PLACES = {
  halte: [LIEU_HALTE.plume[0], LIEU_HALTE.plume[1], 0] as [number, number, number],
  lisiere: [LIEU_LISIERE.plume[0], LIEU_LISIERE.plume[1], 0.4] as [number, number, number],
  longueVue: [0.35, -1.5, Math.PI] as [number, number, number],
  station: [-1.95, -1.8, 2.3] as [number, number, number],
  banc: [-3.7, -1.45, 0.3] as [number, number, number],
  poteau: [2.85, -0.85, 2.6] as [number, number, number],
  butoir: [2.6, 0.55, -0.6] as [number, number, number],
}
const ACCES = (LIEU_HALTE as unknown as DeclLieu).acces ?? {}
/** Les points de passage pour monter sur le quai (la rampe) ou en descendre. */
const surQuai = (p: Vector3) => p.x >= QUAI.x0 && p.x <= QUAI.x1 + 0.1 && p.z >= QUAI.z0 && p.z <= QUAI.z1
/** Sous l'abri, elle entre et sort par le côté ouvert (vers la station), entre ses deux poteaux. */
const sousLAbri = (p: Vector3) => p.x > -4.8 && p.x < -2.6 && p.z > -2.4 && p.z < -1.15
const COTE_ABRI: [number, number] = [-2.6, -1.78]
const VUES: Record<string, number[]> = {
  large: (LIEU_HALTE as unknown as DeclLieu).vue,
  // Le carrefour : toute la clairière, du chemin de la passerelle (ouest) au sentier de la lisière (est), le débarcadère en bas.
  carrefour: [-2.5, 6.2, 13.5, -2.5, 0.2, -1.6],
  arrivee: [-7.5, 3.0, 9.5, 0.5, 1.2, -4.0],
  butoir: [3.6, 1.2, 3.4, 1.7, 0.6, -0.2],
  train: [0.4, 1.4, 3.6, -2.4, 0.6, -0.5],
  quai: [2.2, 1.3, 2.6, -1.8, 0.7, -2.0],
  poteau: [5.6, 1.5, 1.6, 2.6, 1.3, -2.6],
  station: [-0.75, 1.02, -1.2, -1.3, 0.92, -2.3],
  // Le nid sur le toit de l'abri, avec Plume ; puis le ciel du côté du village (d'où vient Margot).
  nid: [-1.5, 1.7, 1.9, -2.35, 1.65, -1.2],
  loin: [1.2, 1.7, 2.6, -12, 4.6, 1.2],
  banc: [-1.4, 1.5, 2.6, -3.6, 0.7, -2.0],
  lisiere: [10.2, 4.4, 3.6, 15.8, 3.0, -6.0],
  sortie: [15.0, 3.6, -3.4, 15.3, 3.0, -6.6],
  sentier: [6.0, 3.6, 3.6, 8.0, 1.0, -3.0],
}
const voir = (nom: string, duree = 1.4) => cam.aller(VUES[nom], duree / VITE, { brute: true })
R.camera.fov = 55
R.camera.updateProjectionMatrix()

// ─── Le temps de la page ─────────────────────────────────────────────────────────────────────────
let horloge = 0
const attentes = new Attentes(() => horloge)
const { attendre } = attentes

// ─── Les voix, les bulles ────────────────────────────────────────────────────────────────────────
const REGLAGES = { plume: { pitch: 1.1, rate: 1 }, margot: { pitch: 1.35, rate: 1.15 } }
const voix = new Voix({ reglages: REGLAGES, muet: params.has('muet'), permis: (t, ens) => mayBeSpoken(H, t, ens), rythme: (qui) => (qui === 'margot' ? margotB : plume).fiche.parole?.rythme ?? 1 })
const dire = preparerDire({
  voix, nomDe, noter, attendre, silence: 0.25,
  commence: (qui, geste) => { const v = vies.get(plume)!; if (qui === 'plume' && !v.occupe()) void v.jouer(geste ?? 'oui', 0.7) },
})
/** Plusieurs phrases pendant que l'enfant a la main : son toucher les coupe (`seTaire`). */
let suite = 0
async function direEnsuite(lignes: { texte: string }[]): Promise<void> {
  const n = ++suite
  for (const l of lignes) { if (n !== suite) return; await dire('plume', l.texte, true) }
}
function seTaire(): void { suite++; if (voix.parle) voix.couper() }

// ─── Se déplacer en petits sauts ─────────────────────────────────────────────────────────────────
let trajet: { s: Trajet; t: number; tenir: () => void } | null = null
let lacet = 0
function sautiller(pts: Vector3[], pas = 0.4): Promise<void> {
  const j = jalonner([plume.racine.position.clone(), ...pts], pas).map((p) => p.setY(sol(p.x, p.z)))
  return new Promise((tenir) => (trajet = { s: enRoute(j, plume, vies.get(plume)!, { vole: true }), t: 0, tenir }))
}
const tourner = (vers: Vector3) => (lacet = Math.atan2(vers.x - plume.racine.position.x, vers.z - plume.racine.position.z))
const COIN_NORD: [number, number] = [2.8, -2.7]
/** Aller à une place : par la rampe si l'on monte sur le quai ou si l'on en descend. */
async function allerA([x, z, l]: [number, number, number], par: [number, number][] = []): Promise<void> {
  const ici = plume.racine.position, la = auSol(x, z)
  const rampe = surQuai(ici) !== surQuai(la) ? (surQuai(la) ? ACCES['station'] : [...ACCES['station']].reverse()) : []
  const abri = sousLAbri(ici) !== sousLAbri(la) ? [COTE_ABRI] : []
  const pas = sousLAbri(ici) ? [...abri, ...rampe] : [...rampe, ...abri]
  // Du sentier de l'observatoire, au nord : par le bout de la rampe, sans couper son coin.
  const nord = ici.z < COIN_NORD[1] && z > COIN_NORD[1] && !surQuai(ici) ? [COIN_NORD] : []
  await sautiller([...par, ...nord, ...pas].map(([a, b]) => auSol(a, b)).concat(la))
  lacet = l
}
function poserPlume([x, z, l]: [number, number, number]): void {
  trajet = null
  plume.racine.position.copy(auSol(x, z))
  lacet = l
}

// ─── Le fondu, les intertitres ───────────────────────────────────────────────────────────────────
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

// ─── Lire de près (le panneau du butoir, le mot du professeur) ──────────────────────────────────────────
const lecture = new Lecture(cam, { boite: $('#lecture-pres'), texte: $('#ecrit') })
let aLu: (() => void) | null = null
let enLecture = ''
async function lireDePres(o: string, nom: string, texte: string, style: Style, titre: string): Promise<void> {
  enLecture = texte
  await lecture.approcher(M(o), nom, texte, style, 1.4 / VITE)
  await new Promise<void>((r) => (aLu = r))
  noter(`l'enfant a lu : ${titre}`)
  await lecture.revenir(1.1 / VITE)
}
$('#j-ai-lu').onclick = () => { voix.couper(); const f = aLu; aLu = null; f?.() }
$('#lire-ensemble').onclick = () => { voix.couper(); void voix.dire('plume', enLecture, { lireEnsemble: true }) }

// ─── La longue-vue (geste commun regarder.ts) ────────────────────────────────────────────────────
const lv = new LongueVue(cam, $('#voile'))
let auLoin = false
async function regarder(cible: 'lanterne' | 'alpage' | 'observatoire'): Promise<void> {
  const c = W.cible(cible)
  viser(W.tube, c.p)
  if (!auLoin) { auLoin = true; await lv.regarder(W.oculaire(), c.p, c.champ, { duree: 1.3 / VITE }) }
  else await lv.balayer(c.p, c.champ, 1.8 / VITE)
}
async function quitterLaLongueVue(): Promise<void> {
  if (!auLoin) return
  await lv.revenir(1.2 / VITE)
  auLoin = false
  viser(W.tube, W.cible('lanterne').p)
}
viser(W.tube, W.cible('lanterne').p)

// ─── Margot ──────────────────────────────────────────────────────────────────────────────────────
/** Elle arrive du village (l'ouest, en descendant la vallée), passe devant l'abri et plane de l'autre côté de Plume, à l'air
 *  libre (à gauche de Plume, elle avait la tête dans le nid et dans le toit de l'abri : sonde, 22/12) ; elle y repart. */
const CIEL_OUEST = new Vector3(-30, 9, 6)
/** Le ciel du côté du village, au loin : on la voit d'abord toute petite. */
const AU_VILLAGE = new Vector3(-46, 13, 8)
/** Son vol d'arrivée dure plusieurs pas du moment (on la voit venir de loin, Plume le dit, elle est là). */
let margotVient: Promise<void> | null = null
async function margotArrive(): Promise<void> {
  margotB.racine.visible = true
  margotB.racine.position.copy(AU_VILLAGE)
  const p = plume.racine.position
  await margot.vers([AU_VILLAGE, CIEL_OUEST, new Vector3(-12, 5, 3), new Vector3(p.x - 0.8, p.y + 2.7, p.z + 2.8), new Vector3(p.x + 2.5, p.y + 1.8, p.z + 1.2), new Vector3(p.x + 1.45, p.y + 1.2, p.z + 0.8)], 6.5 * VITE)
}
async function margotRepart(): Promise<void> {
  margotVient = null
  const p = margotB.racine.position.clone()
  await margot.partir([p, p.clone().add(new Vector3(-0.6, 0.9, 1.4)), p.clone().add(new Vector3(-3, 1.9, 2.4)), new Vector3(-14, 6, 4), CIEL_OUEST], 3.8 * VITE, R.camera).passe
}

// ─── L'hirondelle de l'abri : elle porte le mot de l'enfant au village ; elle revient avec Margot ─────────────────────────
const hirondelle = M('hirondelle')
const AILES = [[M('hirondelle.g'), 1], [M('hirondelle.d'), -1]] as const
const AU_NID = { p: hirondelle.position.clone(), q: hirondelle.tour.clone(), ailes: AILES.map(([a]) => a.tour.clone()) }
let volHirondelle: { v: Voler; t: number; tenir: () => void } | null = null
/** Du nid (sur le toit de l'abri) au ciel du village : elle monte d'abord, puis file. */
const versLeVillage = () => [AU_NID.p, AU_NID.p.clone().add(new Vector3(0.2, 0.5, 0.6)), AU_NID.p.clone().add(new Vector3(-1.2, 1.3, 2.2)), new Vector3(-12, 5.5, 4), CIEL_OUEST]
function volerHirondelle(points: Vector3[], vitesse: number): Promise<void> {
  hirondelle.racine.visible = true
  return new Promise((tenir) => (volHirondelle = { v: new Voler(points, vitesse), t: 0, tenir }))
}
function imageHirondelle(dt: number): void {
  const h = volHirondelle
  if (!h) return
  h.t += dt
  const a = h.v.a(h.t)
  hirondelle.position.copy(a.pos)
  hirondelle.tour.setFromAxisAngle(new Vector3(0, 1, 0), a.lacet)
  AILES.forEach(([aile, s], i) => aile.tour.copy(AU_NID.ailes[i]).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -s * (0.4 + 0.8 * Math.sin(horloge * 26)))))
  if (a.fini) { volHirondelle = null; h.tenir() }
}
async function hirondellePart(): Promise<void> {
  jouerSon('cui')
  void voir('nid', 0.6)
  const parti = volerHirondelle(versLeVillage(), 4)
  await attendre(1.5)
  void voir('loin', 1.6)
  await parti
  hirondelle.racine.visible = false
}
async function hirondelleRentre(): Promise<void> {
  await volerHirondelle(versLeVillage().reverse(), 6)
  hirondelle.position.copy(AU_NID.p)
  hirondelle.tour.copy(AU_NID.q)
  AILES.forEach(([aile], i) => aile.tour.copy(AU_NID.ailes[i]))
}

// ─── Les moments des fiches, pas à pas ───────────────────────────────────────────────────────────
/** Le lieu montré (la page suit le moteur : la lisière et la halte sont ici ; le reste est hors de la page). */
let montre = ''
/** Ce que montre un pas « temps » : la mise en scène connue de chaque moment de la rive est, sinon un court temps. */
async function temps(m: Moment, quoi: string): Promise<void> {
  noter(`(temps) ${quoi}`)
  if (quoi.startsWith('Plume sent une odeur de mûre')) {
    // D : la sortie du haut des grottes, à la lisière (la corde nouée au crochet).
    await montrerLisiere('sortie')
    await attendre(1.4)
  } else if (quoi.startsWith('traversée') || quoi.startsWith('le bateau accoste')) {
    if (quoi.startsWith('le bateau accoste')) await intertitre('Le bateau accoste à la crique de la plage est.')
  } else if (quoi.startsWith('sous les grands arbres, un sentier descend')) {
    // De la lisière, le sentier descend vers la halte (première fois).
    void voir('sentier', 3.0)
    await sautiller(cheminVers('foret.lisiere', 'riviere.rive-est'))
  } else if (quoi.startsWith('de la crique, un sentier monte')) {
    // E : du bas de la plage est, le sentier monte vers la lisière, puis descend vers la halte.
    await montrerLisiere('plage')
    void voir('sentier', 4.0)
    await sautiller([...cheminVers('foret.lisiere', 'foret.plage-est').reverse().slice(1), auSol(...PLACES.lisiere.slice(0, 2) as [number, number]), ...cheminVers('foret.lisiere', 'riviere.rive-est')])
  } else if (m.id === 'a-la-halte' && quoi.startsWith('une petite halte en hauteur')) {
    montre = 'riviere.rive-est'
    await voir('large', 2.6)
    await attendre(1.0)
  } else if (quoi.startsWith('le petit train attend au butoir')) {
    await voir('train', 2.0)
    await attendre(1.4)
  } else if (quoi.startsWith('au bout des rails, le butoir et son panneau')) {
    // Le terminus des promeneurs : Plume va voir le panneau ; l'enfant le lit (jamais la voix, sauf « Lire avec Plume »).
    await allerA(PLACES.butoir)
    await lireDePres('butoir', 'panneau', PANNEAU, IMPRIME_BOIS, 'le panneau du butoir')
    await voir('quai', 1.6)
  } else if (quoi.startsWith('Plume sort de la sacoche')) {
    // Les deux lettres de Barnabé : on les voit, avec leur adresse, pendant que Plume demande où habitent leurs gens.
    void vies.get(plume)!.jouer('pencher')
    remplirSacoche($('#sacoche'), Object.keys(RIVE_EST.ADRESSES), null, (l) => texteDe('poteau-de-l-est', l), () => {})
    await attendre(1.4)
  } else if (m.id === 'regarder-au-loin') {
    if (quoi.startsWith('tout là-haut')) await regarder('lanterne')
    else if (quoi.startsWith('plus bas')) { await regarder('alpage'); await attendre(1.8); await regarder('observatoire') }
    // Voie B : l'île du lac et son fanal ne sont pas dans ce décor (lot à venir) : un temps seulement.
    await attendre(1.8)
  } else if (quoi.startsWith('un poteau à quatre bras')) {
    await allerA(PLACES.poteau)
    void voir('poteau', 1.6)
    void vies.get(plume)!.jouer('pencher')
    await attendre(1.0)
  } else if (quoi.startsWith('le soir tombe')) {
    await allerA(PLACES.station)
    void voir('station', 1.6)
    W.barometre(barometreVu())
    await attendre(1.8)
  } else if (quoi.startsWith('sous le cadran, un mot')) {
    await attendre(0.8)
  } else if (quoi.startsWith('l’hirondelle prend le mot')) {
    lacet = 0
    void vies.get(plume)!.jouer('montrerR')
    await hirondellePart()
  } else if (quoi.startsWith('le temps passe ; le ciel reste vide')) {
    void voir('loin', 1.2)
    await attendre(3)
  } else if (quoi.startsWith('le vent souffle ; au loin')) {
    // Un temps d'attente, le ciel vide, puis Margot toute petite du côté du village.
    void voir('loin', 1.2)
    await attendre(1.6)
    margotVient = margotArrive()
    await attendre(3.2)
  } else if (quoi.startsWith('Margot arrive à tire-d’aile')) {
    void hirondelleRentre()
    void cam.aller([-1.6, 1.6, 2.4, -1.6, 1.3, -1.6], 1.4 / VITE, { brute: true })
    lacet = 0
    await margotVient
  } else if (quoi.startsWith('Margot file vers le village')) {
    await margotRepart()
  } else await attendre(1.0)
}
/** L'aiguille : ce que dit l'élément « station » du moteur (tempête le soir après la halte, sinon variable). */
function barometreVu(): EtatBarometre {
  const el = ix.elements.get('station')!
  for (const s of el.etats) if (!s.si || evalSi(s.si)) return s.id as EtatBarometre
  return 'variable'
}
/** La tempête est annoncée : par Plume et Margot, ou par Margot seule si Plume n'est pas à la halte le soir. */
const annoncee = () => evalSi({ evenement: 'tempete.annoncee' })
const evalSi = (c: Parameters<typeof evalCondition>[3]) => evalCondition(H, etat, ctx, c)

/** Plus que des paroles avant que le moteur attende l'enfant ? Elles se disent pendant qu'il a la main (src/la-main.ts). */
const laMain = () => mainApres(H, etat, ctx)
async function derouler(): Promise<void> {
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (!w || w.pas.t === 'choix' || w.pas.t === 'geste') break
    // La tempête annoncée, le moteur enchaîne de lui-même le retour à la poste et le quartier général : ils se jouent
    // dans nuit.html, à la poste. Ici, Barnabé parlait sur l'image de la halte (Jérémie, 22/12).
    if (w.moment.id === 'retour-a-la-poste') break
    const p = w.pas
    if (p.t === 'dit') { const d = dire(p.qui, p.texte, !!p.consigne); if (laMain()) voix.libre(d); else await d }
    else if (p.t === 'temps') await temps(w.moment, p.montre)
    else if (p.t === 'defi' && p.defi === 'barometre') await lireDePres('station', 'mot', texteDe('barometre'), MOT, 'le mot du professeur')
    else if (p.t === 'defi' && p.defi === 'mot-de-l-hirondelle') await ecrireLeMot()
    else if (p.t === 'a-ecrire') noter(`(à écrire) ${p.quoi}`)
    else if (p.t === 'effets') noter(`(effets) ${w.moment.id}`)
    etat = step(H, etat, ctx)
    if (etat.lieu !== montre) noter(`→ ${etat.lieu}`)
  }
  sacoche()
}
const jouer = (moment: string) => {
  const a = actions().find((x) => x.type === 'jouer' && x.moment === moment)
  if (!a) throw new Error(`Le moteur ne propose pas « ${moment} »`)
  etat = begin(H, etat, ctx, a)
}
/** Le chemin d'un lieu (sa sortie vers `vers`), du point d'attente au bout : des points au sol. */
const cheminVers = (lieu: string, vers: string) => (LIEUX[lieu].touchables.find((t) => t.vers === vers)?.chemin ?? []).map(([x, z]) => auSol(x, z))

// ─── La sacoche : les lettres de la rive est, quand le poteau les demande ──────────────────────────────────
let choisie: string | null = null
const premierGeste = (m: Moment) => (m.pas[0]?.t === 'geste' ? (m.pas[0] as Geste) : null)
/** Les lettres qu'on peut montrer au poteau maintenant (un moment proposé, ou un geste en cours, les demande). */
function lettresIci(): string[] {
  const w = waiting(H, etat, ctx)
  if (w?.pas.t === 'geste' && w.pas.objet) return [w.pas.objet]
  return [...new Set(actions().flatMap((a) => { if (a.type !== 'jouer') return []; const g = premierGeste(ix.moments.get(a.moment)!); return g?.objet && etat.sacoche.includes(g.objet) ? [g.objet] : [] }))]
}
function sacoche(): void {
  const lettres = montre === 'riviere.rive-est' ? lettresIci() : []
  if (choisie && !lettres.includes(choisie)) choisie = null
  // L'adresse sur l'enveloppe, en lettres attachées (le défi du poteau, par lettre, dans les fiches).
  remplirSacoche($('#sacoche'), lettres, choisie, (l) => texteDe('poteau-de-l-est', l), (l) => {
    if (waiting(H, etat, ctx)?.pas.t === 'geste' && choisie === l) return
    choisie = choisie === l ? null : l
    noter(choisie ? `lettre choisie : ${choisie}` : 'lettre remise dans la sacoche')
    sacoche()
    if (pret && touche) {
      vueDuCarrefour(); relancer?.(); montrerChoix?.()
      const c = choisie && CHERCHER[choisie as LettreDuPoteau]
      if (c && !dits.has(c.texte)) { seTaire(); dits.add(c.texte); void direEnsuite([c]) }
    }
  })
}

// ─── Ce qui se touche ────────────────────────────────────────────────────────────────────────────
const nav = new Navigation()
R.monde.add(nav.groupe)
let touche: ((t: Touchable) => void) | null = null
let relancer: (() => void) | null = null
/** Les boutons du carrefour, remis ou retirés (une lettre en main : on lit le poteau, rien ne le couvre). */
let montrerChoix: (() => void) | null = null
let pret = false
/** Les touchables d'un geste : les cases (bras du poteau, mots du baromètre) de l'élément, chacune sa zone. */
function casesTouchables(m: string, g: Geste): Touchable[] {
  const objetDe: Record<string, (c: string) => string> = { poteau: (c) => `poteau#bras.${c}`, station: (c) => `station#mot.${c}` }
  if (g.sur === 'hirondelle') return [{ vers: `case:${m}:envoyee`, objets: ['hirondelle', 'nid'] }]
  return casesOf(H, g).map((c) => ({ vers: `case:${m}:${c.id}`, objets: [objetDe[g.sur](c.id)] }))
}
// ─── Le chat qui dort (jeu annexe 21, src/siestes.ts) ───
const leChat = new LeChat(R)
const hoteSiestes = {
  dire: Object.assign((qui: string, texte: string) => dire(qui, texte), { couper: () => voix.couper() }),
  taire: () => voix.couper(),
  lireEnsemble: (texte: string) => { voix.couper(); void voix.dire('plume', texte, { lireEnsemble: true }) },
  noter,
  approcher: () => cam.aller(leChat.vue(R.camera.position), 1.1, { brute: true }),
}
boutonCarnet(() => touche?.({ vers: LIRE_LE_CARNET }))
/** Ce que le moteur ouvre maintenant, dans le lieu montré. */
function ouverts(): Touchable[] {
  if (PROMENADE) return ouvertsEnPromenade()
  const w = waiting(H, etat, ctx)
  if (w?.pas.t === 'geste') return casesTouchables(w.moment.id, w.pas)
  const t: Touchable[] = []
  const L = LIEUX[montre]
  for (const v of allers()) { const x = L.touchables.find((y) => y.vers === v); if (x) t.push(x) }
  if (montre !== 'riviere.rive-est') return t
  if (propose('regarder-au-loin')) t.push({ vers: 'jouer:regarder-au-loin', objets: ['longue-vue#oculaire', 'tube'] })
  if (propose('poteau-de-l-est')) t.push({ vers: 'jouer:poteau-de-l-est', objets: ['poteau'] })
  // Une lettre choisie : les bras du poteau (le moment de cette lettre).
  for (const a of actions()) if (a.type === 'jouer') { const g = premierGeste(ix.moments.get(a.moment)!); if (g?.objet && g.objet === choisie) t.push(...casesTouchables(a.moment, g)) }
  // Pas de lettre en main : les bras répondent quand même (Plume dit quoi faire, ou pourquoi elle ne part pas).
  if (joue('poteau-de-l-est') && !choisie) for (const b of bras) t.push({ vers: `bras:${b.id}`, objets: [`poteau#bras.${b.id}`] })
  if (propose('le-barometre')) t.push({ vers: 'jouer:le-barometre', objets: ['station#cadran', 'station#mot'] })
  if (joue('a-la-halte') && etat.moment !== 'soir' && actions().some((a) => a.type === 'attendre' && a.jusqua === 'soir')) t.push({ vers: 'attendre:soir', objets: ['banc'] })
  if (joue('a-la-halte') && leChat.la) t.push(CHAT_QUI_DORT)
  // Le petit train au butoir (22/12) : on peut le prendre quand on veut (src/prendre-train.ts).
  if (joue('a-la-halte') && train.visible && garesOuvertes(H, etat, ctx).includes('rive-est')) t.push({ vers: 'train', objets: ['train'] })
  return t
}
/** En promenade : le train, s'il passe, et le chemin du pont ; le reste de la halte est la suite de l'histoire, il répond mais rien n'y invite. */
const OUEST = 'riviere.rive-ouest'
function ouvertsEnPromenade(): Touchable[] {
  const chemins = LIEUX['riviere.rive-est'].touchables
  return [
    ...(TRAIN_EN_PROMENADE ? [{ vers: 'train', objets: ['train'] }] : []),
    ...chemins.flatMap((t) => (t.vers === OUEST ? [t] : t.vers.startsWith('riviere.') ? [{ ...t, vers: `pont:${t.vers}`, repere: false }] : t.vers.includes('.') ? [{ ...t, vers: `ferme:${t.vers}`, repere: false }] : [])),
    ...[['longue-vue#oculaire', 'tube'], ['poteau'], ['station#cadran', 'station#mot']].map((objets) => ({ vers: `ferme:${objets[0]}`, objets, repere: false })),
    ...(leChat.la ? [CHAT_QUI_DORT] : []),
  ]
}
/** L'enfant touche ce qui est ouvert ; tenu quand il a touché. Rien n'est désigné. */
function attendreToucher(): Promise<Touchable> {
  return new Promise((r) => {
    const montrer = () => {
      const t = ouverts()
      const decl: DeclLieu = { ...LIEUX[montre], touchables: t }
      nav.montrer(decl, new Set(t.map((x) => x.vers)), objet)
      noter(`ouvert : ${t.map((x) => x.vers).join(', ')}`)
      pret = true
    }
    relancer = montrer
    touche = (t) => { nav.cacher(); pret = false; touche = null; relancer = null; r(t) }
    montrer()
  })
}

// ─── Les lieux montrés ───────────────────────────────────────────────────────────────────────────
async function montrerLisiere(par: 'sortie' | 'plage' | 'halte'): Promise<void> {
  if (noir < 1) await fondu(1)
  montre = 'foret.lisiere'
  if (par === 'sortie') { poserPlume([15.25, -5.6, 0.2]); cam.poser(VUES.sortie) }
  else if (par === 'plage') { const c = cheminVers('foret.lisiere', 'foret.plage-est').at(-1)!; poserPlume([c.x, c.z, Math.PI]); cam.poser(VUES.lisiere) }
  else cam.poser(VUES.lisiere)
  await fondu(0)
}
/** Lire de près pour choisir (lot CR1, 22/12) : les bras du poteau, ou les mots du baromètre et son aiguille, de face. */
const pres = new ChoixDePres(cam)
nav.reperes.caches = () => pres.ouvert
function lireLesMots(sur: 'poteau' | 'station', enCours: string | null): Promise<void> {
  // Le poteau est écrit sur ses deux côtés : on lit celui qui regarde vers nous (le même pour tous les bras).
  const oeil = new Vector3().fromArray(VUES.poteau)
  const versNous = (k: number) => bras.reduce((n, b) => { const m = b.faces[k]; m.updateWorldMatrix(true, false); return n + new Vector3(0, 0, 1).transformDirection(m.matrixWorld).dot(oeil.clone().sub(m.getWorldPosition(new Vector3())).normalize()) }, 0)
  const cote = versNous(0) >= versNous(1) ? 0 : 1
  const mots = sur === 'poteau' ? bras.map((b) => ({ id: b.id, plaque: b.faces[cote] })) : motsStation
  return pres.ouvrir(mots, {
    cacher: [plume.racine], avec: sur === 'station' ? [M('aiguille').racine] : [], duree: 1.2 / VITE,
    marges: { droite: $('#sacoche').hidden ? 24 : $('#sacoche').offsetWidth + 28, gauche: 24, haut: 8, bas: 8 },
    // Une lettre choisie mais pas encore montrée : on peut la remettre dans la sacoche et revoir la clairière.
    revenir: enCours ? undefined : () => { choisie = null; sacoche(); vueDuCarrefour(); relancer?.(); montrerChoix?.() },
  })
}
/** La vue qui montre ce qui se touche : le poteau de près quand une lettre est en main (lire les bras), la station
 *  pendant son geste, sinon toute la clairière (ou la lisière). */
function vueDuCarrefour(): void {
  const w = waiting(H, etat, ctx)
  const g = w?.pas.t === 'geste' ? w.pas.sur : null
  const nom = montre === 'foret.lisiere' ? 'lisiere' : g === 'station' ? 'station' : g === 'hirondelle' ? 'nid' : g === 'poteau' || choisie ? 'poteau' : 'carrefour'
  if (nom === 'poteau' || nom === 'station') void lireLesMots(nom, w?.moment.id ?? null)
  else if (pres.ouvert) pres.fermer()
  if (nom !== 'poteau' && nom !== 'station' && cam.demandee().some((x, k) => Math.abs(x - VUES[nom][k]) > 0.05)) void voir(nom, 1.2)
  if (nom === 'poteau' && plume.racine.position.distanceTo(auSol(PLACES.poteau[0], PLACES.poteau[1])) > 0.3 && !trajet) void allerA(PLACES.poteau)
}
// ─── Guider l'enfant (règle de Jérémie, 22/12) : le but suivant dit une fois, des relances s'il tourne en rond, des
// boutons écrits avant de quitter la page. Répliques PROPOSÉES, à relire en jeu.
const GUIDE = {
  versLaHalte: 'Ce sentier monte vers la halte du petit train !',
  versLaHalte2: 'La halte du petit train, c’est en haut du sentier.',
  aVoir: 'Il y a une longue-vue, et un poteau plein de chemins…',
  banc2: 'Le banc, à côté de l’abri : je pourrais m’y reposer jusqu’au soir.',
  vent: 'Le vent se lève… L’aiguille du baromètre a bougé !',
  hirondelle: 'L’hirondelle est dans son nid, sur le toit de l’abri.',
  hirondelle2: 'Elle vole vite ! Elle peut porter mon mot au village.',
  aQui: 'Qui faut-il prévenir ? Je peux relire le mot du professeur.',
  vent2: 'Je vais voir le baromètre du professeur, sous l’abri.',
}
const QUITTER: Record<string, string> = {
  'riviere.rive-ouest': 'Je redescends vers le pont ?', 'riviere.berge-aux-saules': 'Je descends au débarcadère ?',
  'riviere.hutte': 'Je pars vers le barrage des castors ?', 'foret.plage-est': 'Je descends vers la crique ?', 'grottes.galerie': 'Je rentre dans les grottes ?',
}
const dits = new Set<string>()
const occupe = () => !$('#bulle').hidden || !!trajet || noir > 0.05 || !$('#lecture-pres').hidden
const plumeDit = (texte: string) => () => dire('plume', texte)
/** Le but suivant (dit une fois, en consigne) et les relances, d'après ce que le moteur ouvre ici. */
function guide(): { but?: string; relances: string[] } {
  const t = ouverts().map((x) => x.vers)
  if (montre === 'foret.lisiere') return joue('a-la-halte') ? { relances: [] } : { but: GUIDE.versLaHalte, relances: [GUIDE.versLaHalte2] }
  const w = waiting(H, etat, ctx)
  if (w?.pas.t === 'geste' && w.pas.sur === 'hirondelle') return { relances: [GUIDE.hirondelle, GUIDE.hirondelle2] }
  if (t.includes('jouer:le-barometre')) return { but: GUIDE.vent, relances: [GUIDE.vent2] }
  // Au poteau : une lettre à choisir, puis son adresse à chercher.
  if (joue('poteau-de-l-est') && lettresIci().length) return { but: joue('adresse.gisele') || joue('adresse.anatole') ? AUTRE_LETTRE.texte : CHOISIR.texte, relances: [CHOISIR.texte, CHOISIR.texte] }
  if (t.includes('jouer:regarder-au-loin') || t.includes('jouer:poteau-de-l-est')) return { relances: [GUIDE.aVoir] }
  return { relances: [] }
}
/** Les deux chemins trouvés : ce qu'on peut faire maintenant, d'après ce qui est ouvert (dit par Plume et en boutons). */
function choixIci(): typeof CHOIX {
  if (montre !== 'riviere.rive-est' || !joue('chemins-trouves') || waiting(H, etat, ctx)) return []
  const t = ouverts().map((x) => x.vers)
  return t.includes('jouer:le-barometre') ? [] : CHOIX.filter((c) => t.includes(c.vers))
}
/** Le bon bras : Plume fait quelques pas sur le chemin qu'il montre (le début de la sortie du lieu), et le regarde monter. */
const PAR_OU: Record<string, [number, number][]> = { alpage: [[3.6, -0.75], [4.7, -1.1]], observatoire: [[2.6, -2.8], [1.9, -3.9]] }
async function versLeChemin(c: string): Promise<void> {
  if (!PAR_OU[c]) return
  await sautiller(PAR_OU[c].map(([x, z]) => auSol(x, z)))
  void vies.get(plume)!.jouer('montrerR')
}
/** Un chemin qui quitte la page : Plume dit où il mène, deux boutons écrits. */
async function confirmerDepart(vers: string): Promise<boolean> {
  voix.libre(dire('plume', QUITTER[vers] ?? 'Je m’en vais d’ici ?', true))
  const id = await montrerBoutons([{ id: 'partir', texte: 'Y aller' }, { id: 'rester', texte: montre === 'foret.lisiere' ? 'Rester ici' : 'Rester à la halte' }])
  noter(`quitter vers ${vers} : ${id}`)
  return id === 'partir'
}
// ─── Le mot de l'hirondelle (Jérémie, 22/12) : la fin du mot à écrire, puis à qui l'envoyer ─────────────────
/** L'enfant écrit la fin du mot. « Arrêter » ferme le clavier ; un bouton le rouvre : l'hirondelle attend. */
async function ecrireLeMot(): Promise<void> {
  const { debut, mot } = RIVE_EST.MOT_HIRONDELLE
  for (;;) {
    const reussi = await ecrireMot({
      mot, qui: 'plume', titre: `« ${debut} … »`, avant: `${debut}…`,
      dire: Object.assign((qui: string, texte: string) => dire(qui, texte), { couper: () => voix.couper() }),
    })
    noter(`le mot de l'hirondelle : ${reussi ?? 'arrêté'}`)
    if (reussi) return
    await montrerBoutons([{ id: 'ecrire', texte: 'Écrire mon mot' }])
  }
}
/** À qui : trois boutons écrits. Rien ne dit la bonne réponse ; elle est dans le mot du professeur, qu'on peut relire. */
async function choisirAQui(): Promise<void> {
  const w = waiting(H, etat, ctx)!
  if (w.pas.t !== 'choix') throw new Error('le mot de l’hirondelle : un choix était attendu')
  for (;;) {
    void voir('nid', 1.0)
    const choix = montrerBoutons([...w.pas.options.map((o) => ({ id: o.id, texte: o.bouton })), { id: 'relire', texte: 'Relire le mot du professeur' }])
    relancerEnfant(choix, DELAIS.slice(0, 2).map((apres) => ({ apres, dire: () => dire('plume', GUIDE.aQui, true) })), occupe)
    const id = await choix
    seTaire()
    noter(`le mot, à qui : ${id}`)
    if (id === 'relire') { await lireDePres('station', 'mot', texteDe('barometre'), MOT, 'le mot du professeur'); continue }
    if (!id) continue
    etat = step(H, etat, ctx, id)
    return derouler()
  }
}
/** Plume dit les chemins ouverts ici, chacun son rond qui sautille (src/chemins-dits.ts). */
const chemins = (relance = false) => direLesChemins({ lieu: montre, ouverts: () => (pret && !pres.ouvert ? nav.ouverts.map((t) => t.vers) : []), parler: (v) => nav.parler(v), dire: (qui, texte) => dire(qui, texte) }, relance)
/** Plume a été chef de halte (jeu annexe 14) : le petit train siffle quand elle passe ; elle en parle la première fois. */
let saluee = false
async function trainSalue(): Promise<void> {
  if (saluee || SANS_ANNEXES || !train.visible || montre !== 'riviere.rive-est' || !annexes.aReussi('chef-de-halte')) return
  saluee = true
  if (!params.has('muet')) jouerSon('sifflet')
  if (annexes.vu('halte.siffle')) return
  annexes.voir('halte.siffle')
  await attendre(0.7)
  await dire(SIFFLE.qui, SIFFLE.texte)
}
const aides = new Aides()
/** Le carrefour de la halte (et de la lisière) : on touche, la page fait ce que le moteur dit. */
async function carrefour(): Promise<void> {
  if (ENCHAINE && !AUTRE_RIVE_OUVERTE) return finirLaTraversee()
  await trainSalue()
  for (;;) {
    garder(etat, { dits: [...dits] })
    if (waiting(H, etat, ctx)?.pas.t === 'choix') { await choisirAQui(); continue }
    vueDuCarrefour()
    // Margot prévenue : la tempête arrive (la nuit de tempête est le chapitre suivant).
    if (annoncee()) return finir('La nuit de tempête… à suivre !')
    const g = guide()
    if (g.but && !dits.has(g.but)) { dits.add(g.but); voix.libre(dire('plume', g.but, true)) }
    await leChat.installer(R.monde, montre)
    const attente = attendreToucher()
    const choix = choixIci()
    // Une lettre en main : la relance parle de son adresse, quoi que l'on ait dit avant.
    const relances = g.relances.map((x) => () => dire('plume', choisie ? CHERCHER[choisie as LettreDuPoteau].texte : x))
    if (choix.length) {
      const liste = [ET_MAINTENANT, ...choix.map((c) => c.dit)]
      if (!dits.has(ET_MAINTENANT.texte)) { dits.add(ET_MAINTENANT.texte); void direEnsuite(liste) }
      relances.splice(0, 9, () => direEnsuite(liste), ...(choix.some((c) => c.vers === 'attendre:soir') ? [plumeDit(GUIDE.banc2)] : []))
    }
    // Les chemins : quand rien d'autre ne presse (pas une lettre en main, ni les choix du poteau déjà dits).
    if (!choix.length && !choisie && !waiting(H, etat, ctx) && !lettresIci().length) { void chemins(); relances.push(() => chemins(true)) }
    relancerEnfant(attente, relances.map((dire, k) => ({ apres: DELAIS[Math.min(k, DELAIS.length - 1)], dire })), occupe)
    // Les jeux annexes d'ici : le chef de halte quand le train est à quai, le bain de Perle au chemin de la crique.
    // (L'écho farceur, une fois que Mamie Bérénice en a parlé.)
    const jeux = [...boutonDuJeu('echo', montre === 'foret.lisiere' && annexes.vu('propose.echo')), ...boutonDuJeu('chef-de-halte', ouverts().some((x) => x.vers === 'train')), ...boutonDuJeu('heure-du-bain', montre === 'foret.lisiere' && ouverts().some((x) => x.vers === 'foret.plage-est'))]
    const boutons = [...(choix.length ? choix.map((c) => ({ id: c.vers, texte: c.bouton ?? BOUTON_TRAIN })) : ouverts().some((x) => x.vers === 'train') ? [{ id: 'train', texte: BOUTON_TRAIN }] : []), ...jeux]
    if (boutons.length) {
      montrerChoix = () => { if (choisie || pres.ouvert) cacherBoutons(); else void montrerBoutons(boutons).then((id) => { if (id) touche?.({ vers: id }) }) }
      montrerChoix()
      void attente.finally(() => { montrerChoix = null; cacherBoutons() })
    }
    const t = (await attente).vers
    seTaire()
    noter(`touché : ${t}`)
    const w = waiting(H, etat, ctx)
    if (pres.ouvert) { pres.fermer(); if (t.startsWith('case:')) void voir(t.includes(':le-barometre:') ? 'station' : 'poteau', 0.9) }
    if (t.startsWith('case:')) {
      const [, m, c] = t.split(':')
      if (!w) jouer(m)
      const g = waiting(H, etat, ctx)!.pas as Geste
      if (g.sur === 'poteau') { tourner(M('poteau').racine.position); void vies.get(plume)!.jouer('montrerR') }
      const issue = issueAt(H, g, c)
      const aide = g.issues.find((o) => o.id === issue)?.aide
      etat = step(H, etat, ctx, issue)
      noter(`${m} : ${c} → ${issue}`)
      if (g.sur === 'hirondelle') { lacet = 0; void vies.get(plume)!.jouer('montrerR'); jouerSon('cui'); await attendre(0.8) }
      else if (aide) { void vies.get(plume)!.jouer('non'); await attendre(0.6); if (g.sur === 'poteau') await dire('plume', aides.erreur('poteau-de-l-est', PAS_PAR_LA[g.objet as LettreDuPoteau]).texte) }
      else { void vies.get(plume)!.jouer('joie'); await attendre(0.8) }
      if (!aide && g.sur === 'poteau') { aides.reussi('poteau-de-l-est'); await versLeChemin(c); await dire('plume', TROUVE.texte) }
      await derouler()
      if (!aide && g.sur === 'poteau') await allerA(PLACES.poteau)
      if (!waiting(H, etat, ctx)) { choisie = null; await quitterLaLongueVue() }
    } else if (t.startsWith('bras:')) {
      tourner(M('poteau').racine.position)
      void vies.get(plume)!.jouer('pencher')
      await dire('plume', (lettresIci().length ? CHOISIR : PAS_CE_SOIR).texte)
    } else if (t === LIRE_LE_CARNET) await ouvrirLeCarnet(hoteSiestes)
    else if (t === `annexe:${SIESTES}`) await trouverLeChat(montre, hoteSiestes)
    else if (t.startsWith('annexe:')) {
      if (await jouerAPart(t.slice(7) as JeuAPart, dire)) saluee = true
    } else if (t === 'train') {
      // Un tour en train : cette page n'a que la rive est à montrer ; aux autres gares, le train fait une escale.
      await fondu(1)
      const gare = await prendreLeTrain({ depuis: 'rive-est', ouvertes: garesOuvertes(H, etat, ctx), descendre: ['rive-est'], pont: 'repare', vite: VITE > 1, muet: params.has('muet') })
      noter(`Plume descend du train : ${gare}`)
      poserPlume(PLACES.halte)
      await fondu(0)
    } else if (t.startsWith('jouer:')) {
      const m = t.slice(6)
      if (m === 'regarder-au-loin') {
        await allerA(PLACES.longueVue)
        jouer(m)
        etat = step(H, etat, ctx, 'regarde')
        await derouler()
        await quitterLaLongueVue()
      } else { jouer(m); await derouler() }
      sacoche()
    } else if (t === 'attendre:soir') {
      await attendreAuBanc({ plume, ciel, assise: 0.316, pause: attendre, duree: 3.2, aller: async () => { await allerA(PLACES.banc); void voir('banc', 1.6); await attendre(0.8) } })
      etat = play(H, etat, ctx, { type: 'attendre', jusqua: 'soir' })
      W.barometre(barometreVu())
      noter(`(le soir) jour ${etat.jour}, ${etat.moment}`)
      await derouler()
    } else {
      // Un chemin : la lisière et la halte sont dans la page ; les autres quittent la page.
      const tch = LIEUX[montre].touchables.find((x) => x.vers === t)!
      if (t === 'foret.lisiere' || t === 'riviere.rive-est') {
        void voir(t === 'foret.lisiere' ? 'sentier' : 'carrefour', 2.6)
        await sautiller((tch.chemin ?? []).slice(1).map(([x, z]) => auSol(x, z)))
        etat = begin(H, etat, ctx, { type: 'aller', vers: t })
        montre = t
        if (t === 'foret.lisiere') { await sautiller([auSol(...PLACES.lisiere.slice(0, 2) as [number, number])]); void voir('lisiere', 1.6) }
        else await allerA(PLACES.halte)
        await derouler()
      } else {
        if (!(await confirmerDepart(t))) continue
        await sautiller((tch.chemin ?? []).slice(1).map(([x, z]) => auSol(x, z)))
        etat = begin(H, etat, ctx, { type: 'aller', vers: t })
        return finir({ 'riviere.rive-ouest': 'Plume redescend vers le pont.', 'riviere.berge-aux-saules': 'Plume descend au débarcadère.', 'riviere.hutte': 'Plume part vers le barrage des castors.', 'foret.plage-est': 'Plume descend vers la crique.', 'grottes.galerie': 'Plume rentre dans les grottes.' }[t] ?? 'Plume s’en va.')
      }
    }
  }
}
/** La halte en promenade (Jérémie, 26/12 : « il faut qu'ils puissent aller à la halte et qu'ils fassent rien de plus ») : le moteur n'y joue rien et rien n'est gardé. */
async function promenade(): Promise<void> {
  etat = { ...DEPART, enCours: null }
  montre = 'riviere.rive-est'
  train.visible = TRAIN_EN_PROMENADE
  // En train, elle descend sur le quai ; à pied, elle arrive par le chemin du pont.
  const ch = params.has('train') ? [auSol(0.2, 0.75), auSol(PLACES.halte[0], PLACES.halte[1])] : cheminVers('riviere.rive-est', OUEST).reverse()
  poserPlume([ch[0].x, ch[0].z, 0])
  cam.poser(VUES.arrivee)
  await fondu(0)
  void voir('carrefour', 2.6)
  await sautiller(ch.slice(1))
  voix.libre(dire(A_LA_HALTE.qui, A_LA_HALTE.texte))
  for (;;) {
    await leChat.installer(R.monde, montre)
    const attente = attendreToucher()
    void chemins()
    relancerEnfant(attente, [{ apres: DELAIS[0], dire: () => chemins(true) }], occupe)
    if (TRAIN_EN_PROMENADE) void montrerBoutons([{ id: 'train', texte: BOUTON_TRAIN }]).then((id) => { if (id) touche?.({ vers: id }) })
    void attente.finally(cacherBoutons)
    const t = (await attente).vers
    seTaire()
    noter(`touché : ${t}`)
    if (t === 'train') {
      await fondu(1)
      const ouvertes: Gare[] = ['mirabou', 'moulin', 'rive-est']
      const gare = await prendreLeTrain({ depuis: 'rive-est', ouvertes, descendre: ouvertes, pont: 'repare', visite: true, vite: VITE > 1, muet: params.has('muet') })
      noter(`Plume descend du train : ${gare}`)
      if (gare !== 'rive-est') return signalerFin({ vers: gare === 'moulin' ? 'pont' : 'village' })
      poserPlume(PLACES.halte)
      await fondu(0)
    } else if (t === LIRE_LE_CARNET) await ouvrirLeCarnet(hoteSiestes)
    else if (t === `annexe:${SIESTES}`) await trouverLeChat(montre, hoteSiestes)
    else if (t.startsWith('ferme:')) { const r = TRAIN_EN_PROMENADE ? HALTE_FERMEE : HALTE_FERMEE_A_PIED; await dire(r.qui, r.texte, true) }
    else if (await confirmerDepart(OUEST)) {
      await sautiller(cheminVers('riviere.rive-est', OUEST).slice(1))
      await fondu(1)
      return signalerFin({ vers: 'pont' })
    }
  }
}
/** La rivière passée, par n'importe quel chemin : la partie ouverte en ligne finit ici (src/parties.ts). Sa récompense, puis la
 *  partie gardée au bord de la suite : « Reprendre » la rendra à la halte. */
async function finirLaTraversee(): Promise<void> {
  while (voix.occupee) await voix.place()
  await fondu(1)
  const passage = ARRIVEE !== 'pont' ? ARRIVEE : params.has('train') ? 'train' : souvenirs.voie() === 'partagee' ? 'ensemble' : 'pont'
  await finDeJournee({ jour: 'traversee', passage, train: train.visible, etat, dire: (q, t) => voix.dire(q, t), vite: VITE > 1, muet: params.has('muet') })
  garder(etat, { dits: [...dits], reveil: true })
  souvenirs.retenir(H, DEPART, etat)
  signalerFin({ vers: 'a-suivre' })
}
async function finir(texte: string): Promise<void> {
  noter(`(fin) ${texte}`)
  await fondu(1)
  if (ENCHAINE) {
    souvenirs.retenir(H, DEPART, etat)
    return signalerFin(annoncee() ? { vers: 'nuit', mot: String(etat.faits['tempete.mot'] ?? 'aucun') } : undefined)
  }
  $('#fin p').textContent = texte
  $('#fin').hidden = false
}

// ─── La partie : l'arrivée par le chemin choisi, puis la halte en carrefour libre ────────────────────────────
const INTERTITRES: Record<Arrivee, string> = {
  pont: 'Plume traverse le pont réparé.',
  passerelle: 'Plume passe sur le barrage des castors.',
  radeau: 'Le radeau accoste au débarcadère.',
  grottes: 'Mamie Bérénice mène Plume dans le noir…',
  crique: 'Perle conduit le bateau le long de la côte.',
}
async function partie(reprise: Point | null): Promise<void> {
  for (const id of ['chef-de-halte', 'heure-du-bain', 'echo'] as const) if (jeuDemande(id)) await jouerAPart(id, dire)
  if (PROMENADE) return promenade()
  // Une partie reprise (src/reprise.ts) : Plume est déjà à la halte, ou à la lisière.
  const repris = relireEtat(H, reprise)
  if (repris && (repris.lieu === 'riviere.rive-est' || repris.lieu === 'foret.lisiere')) {
    etat = repris
    noter(`partie reprise (${etat.lieu}, ${etat.moment})`)
    for (const d of mots(reprise!.plus.dits)) dits.add(d)
    montre = etat.lieu
    train.visible = evalSi({ vue: 'train.roule', vaut: true })
    ciel.mettre(etat.moment === 'soir' ? 1 : 0)
    W.barometre(barometreVu())
    poserPlume(montre === 'foret.lisiere' ? PLACES.lisiere : PLACES.halte)
    cam.poser(VUES[montre === 'foret.lisiere' ? 'lisiere' : 'carrefour'])
    sacoche()
    await fondu(0)
    return carrefour()
  }
  noter(`départ : ${D.depuis} (jour ${etat.jour}, ${etat.moment}, voie ${String(etat.faits['riviere.voie'] ?? 'aucune')})`)
  const enTrain = ARRIVEE === 'pont' && params.has('train')
  await intertitre(enTrain ? 'Le petit train dépose Plume à la halte.' : INTERTITRES[ARRIVEE])
  if ('aller' in D.dernier) {
    // Pont, passerelle, radeau : Plume arrive à la halte par le chemin qui y mène (à l'envers).
    const depuis = { 'riviere.rive-ouest': 'riviere.rive-ouest', 'riviere.hutte': 'riviere.hutte', 'riviere.berge-aux-saules': 'riviere.berge-aux-saules' }[D.depuis]!
    const ch = cheminVers('riviere.rive-est', depuis).reverse()
    if (enTrain) ch.splice(0, ch.length, auSol(0.2, 0.75), auSol(PLACES.halte[0], PLACES.halte[1]))
    poserPlume([ch[0].x, ch[0].z, 0])
    montre = 'riviere.rive-est'
    train.visible = evalSi({ vue: 'train.roule', vaut: true })
    cam.poser(VUES.arrivee)
    await fondu(0)
    await sautiller(ch.slice(1))
    etat = begin(H, etat, ctx, { type: 'aller', vers: D.dernier.aller })
  } else {
    // Grottes, bateau : le geste en cours a son issue (la sortie de la galerie, l'amarre larguée).
    etat = step(H, etat, ctx, D.dernier.issue)
  }
  noter(`→ ${etat.lieu} : ${etat.enCours?.moment ?? 'rien en cours'}`)
  await derouler()
  return carrefour()
}

// ─── Toucher ─────────────────────────────────────────────────────────────────────────────────────
const rayon = new Raycaster()
let appui: { x: number; y: number } | null = null
const versRayon = (e: PointerEvent) => viserDuDoigt(rayon, canvas, R.camera, e.clientX, e.clientY)
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
// Les farces (lot F4, src/farces.ts) : ce que la navigation ne prend pas peut faire une farce, pour le plaisir ; le
// verrou commun : jamais pendant une réplique, un défi (lecture, poteau), quand Plume marche ou regarde au loin, ni dans le noir.
const farcesLibres = () => farcesOuvertes({ parle: !!voix.parle, defi: !$('#lecture-pres').hidden || !$('#fin').hidden, geste: !!trajet || auLoin || panneauOuvert() || !!volHirondelle || !!margotVient, noir })
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  versRayon(e)
  const n = nav.survoler(pret && touche ? rayon : null)
  const f = W.farces.survoler(!n && farcesLibres() ? rayon : null)
  canvas.style.cursor = n || f ? 'pointer' : ''
})
canvas.addEventListener('pointerleave', () => { nav.survoler(null); W.farces.survoler(null); canvas.style.cursor = '' })
nav.prendre = (t) => { if (pret && touche) touche(t) }      // touchée pendant qu'on parlait encore (src/passer.ts)
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
  versRayon(e)
  // L'utile d'abord (ce que l'histoire attend) ; la farce seulement si le doigt n'a rien trouvé.
  const lu = pret && touche ? pres.touche(rayon) : null
  const t = (lu && nav.ouverts.find((x) => x.vers.startsWith('case:') && x.vers.endsWith(`:${lu}`))) || (pret && touche ? nav.toucher(rayon) : null)
  if (t) return touche!(t)
  const fa = farcesLibres() ? W.farces.toucher(rayon) : null
  if (fa) return noter(`farce : ${fa}`)
  // Le doigt juste à côté de ce que l'histoire attend.
  const u = pret && touche ? nav.aCote(rayon) : null
  if (u) touche!(u)
})
$('#rejouer').onclick = () => location.reload()
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── L'image ─────────────────────────────────────────────────────────────────────────────────────
const tete = (b: Personnage) => b.versMonde(b.position('head'))
// Ce qu'on entend ici (src/ambiance-lieux.ts).
const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!voix.parle, lieu: () => `${etat.lieu}${etat.moment === 'soir' ? '@soir' : ''}`, defi: () => !$('#lecture-pres').hidden || pres.ouvert })
function image(dt: number): void {
  son.image(dt)
  horloge += dt
  leChat.image(horloge)
  attentes.image()
  voix.image(dt)
  cam.suivre = !!trajet       // au téléphone, un long chemin se suit de plus près
  cam.image(dt)
  pres.image(dt)
  lv.image(dt)
  imageHirondelle(dt)
  W.image(horloge, dt)
  ciel.image(dt)
  if (trajet) {
    trajet.t += avance(trajet.s, dt)
    const a = trajet.s.a(trajet.t)
    plume.racine.position.copy(a.pos)
    lacet = a.lacet
    if (a.fini) { const t = trajet; trajet = null; t.tenir() }
  }
  plume.racine.rotation.y = lacet
  plume.racine.updateMatrixWorld(true)
  const parle = voix.parle?.qui
  const regardPlume = margotB.racine.visible ? tete(margotB) : R.camera.position
  vivre(plume, vies.get(plume)!, { t: horloge, regard: regardPlume, ecoute: parle === 'margot', humeur: { content: 0.7 }, bouche: voix.bouche('plume'), plus: trajet ? [{ nom: 'accroupir', u: trajet.s.a(trajet.t).accroupi }] : [] })
  if (margotB.racine.visible) {
    vies.get(margotB)!.image(dt)
    margot.image(dt)
    margotB.racine.updateMatrixWorld(true)
    vivre(margotB, vies.get(margotB)!, { t: horloge, regard: tete(plume), humeur: { content: 0.8 }, bouche: voix.bouche('margot') })
  }
  vies.get(plume)!.image(dt)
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

// Pour le robot (outils/jouer-rive-est.cjs) : ce que la page montre, et où toucher à l'écran.
declare global { interface Window { rive: unknown } }
window.rive = {
  chat: () => leChat.groupe.getWorldPosition(new Vector3()).toArray(),
  etat: () => ({
    arrivee: ARRIVEE, montre, lieu: etat.lieu, jour: etat.jour, moment: etat.moment, pret, ouverts: nav.ouverts.map((t) => t.vers), boutons: Array.from(document.querySelectorAll<HTMLButtonElement>('#choix-ecrit button')).map((b) => b.dataset.choix),
    joues: { ...etat.joues }, sait: [...etat.sait], sacoche: [...etat.sacoche], choisie, lettres: Array.from(document.querySelectorAll<HTMLElement>('#sacoche .enveloppe')).map((b) => b.dataset.lettre),
    voie: etat.faits['riviere.voie'] ?? 'aucune', train: train.visible, soir: ciel.u, longueVue: auLoin, margot: margotB.racine.visible, annoncee: annoncee(),
    enCours: etat.enCours?.moment ?? null, lecture: !$('#lecture-pres').hidden, bulle: $('#bulle').hidden ? null : $('#dit').textContent, fin: !$('#fin').hidden, finTexte: $('#fin p').textContent, noir, journal: [...journal],
  }),
  ou: (vers: string) => nav.ecran(vers, R.camera, canvas),
  ronds: () => nav.reperes.vus,
  /** Lire de près pour choisir : la hauteur des mots à l'écran (null : pas ouvert). */
  pres: () => pres.etat(),
  /** Les bonnes réponses, d'après les fiches (pour que le robot se trompe exprès une fois, puis réussisse). */
  adresses: () => Object.fromEntries((['lettre.gisele', 'lettre.anatole']).map((l) => [l, (ix.defis.get('poteau-de-l-est')!.attendu as { reponses: Record<string, string> }).reponses[l]])),
  boite: (nom: string) => { const o = objet(nom)?.racine as Object3D | undefined; return o ? new Box3().setFromObject(o) : null },
  figer: () => R.renderer.setAnimationLoop(null),
  /** Les farces (lot F4) : pour outils/farces-robot.cjs. */
  ...pourLeRobot(() => W.farces, R.camera, canvas, () => W.T.meubles, farcesLibres),
  avancer: (s: number, pas = 1 / 30) => { for (let t = 0; t < s; t += pas) image(pas); R.renderer.render(R.monde, R.camera) },
}

ciel.mettre(0)
cam.poser(VUES.arrivee)
void partie(await departDonne())
