// La nuit de guet, JOUABLE (chapitre « Qui écrit en violet ? », tableau 6 ; lot JE3, 24/12), branchée sur le moteur
// (src/adventure/histoire/mystere.ts). Un seul lieu, la poste le soir :
//   G1 se cacher : Barnabé ferme les yeux ; l'enfant prend la cachette qu'il veut (trois boutons écrits, trois ronds
//      dorés, ou la chose elle-même) : le gros sac, le comptoir, la porte ;
//   G2 la lampe : on la touche, il ne reste que la lune ;
//   G3 la patte : Barnabé ronfle pour de bon, ça gratte, la planche se soulève, une patte violette pose une lettre
//      (src/patte.ts) ; une clochette s'éloigne sous la terre ;
//   G4 la troisième lettre : la toucher, la lire de près (jamais lue d'avance par la voix), Plume la range ;
//   G5 Barnabé se réveille, Plume ouvre la planche : un tunnel ; on dort.
// La page commence au soir, « Guetter ce soir » choisi (la page de la poste, JE1), et s'arrête au lendemain matin, quand le
// moteur commence « le-matin-du-nom » (JE1 encore). Elle ne décide rien : ce qui se touche est ce que le moteur propose.
// Dans l'adresse : #version=P1|P3|P5, #clochette=0|1 (Mamie a guidé Plume dans les grottes, ou non), #muet, #vite=3.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Box3, CanvasTexture, Raycaster, PointLight, SpotLight, Sprite, SpriteMaterial, Vector2, Vector3 } from 'three'
import { begin, listActions, step, waiting } from '../../../src/adventure/noyau/actions'
import { evalCondition, indexOf } from '../../../src/adventure/noyau/etat'

import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { ECRITURE_DE_BERENICE } from '../../../src/adventure/histoire/gardiens'
import { BUTS_MYSTERE } from '../../../src/adventure/histoire/mystere'
import { SonDesLieux } from './ambiance-lieux'
import { cacherBoutons, montrerBoutons } from './boutons'
import { Camera } from './camera'
import { ajouter, animer, lire, placer } from './decor'
import { depart as departDonne, ENCHAINE, garder, relireEtat, signalerFin } from './enchaine'
import { avance, enRoute, type Trajet } from './envolee'
import { jouerSon, type Son } from './farces'
import { entre } from './gestes'
import { BOUTONS_CACHETTES } from './guet.textes'
import { mainApres } from './la-main'
import { ecrire, Lecture, type Style } from './lire'
import { partieDuMystere } from './mystere-partie'
import { Navigation, jalonner, type DeclLieu, type Touchable } from './navigation'
import { ctx, H, voieDeLaNuit } from './nuit-partie'
import { DUREE as DUREE_PATTE, MOMENTS as MOMENTS_PATTE, PatteQuiSort } from './patte'
import type { Personnage } from './personnage'
import { CACHETTES, DECOR_ENQUETE, place, PosteEnquete, POUSSEES, SUSPECTS, type Cachette } from './poste-enquete'
import { DELAIS, relancer } from './relance'
import { octets, rendu } from './rendu'
import { SeCacher } from './se-cacher'
import { souvenirs } from './souvenirs'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Vivant, vivre } from './vie'
import { Voix } from './voix'
import TRI from '../scene/tri.json'
import POSTE from '../scene/poste.decor.json'
import QG from '../scene/qg.decor.json'
import ENQUETE from '../scene/enquete.decor.json'
import './page.css'
import './tri.css'
import './arrivee.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{barnabe,plume,berenice}/{barnabe,plume,berenice}.glb', '../modele/barnabe/platre.glb', '../modele/objets/{casier_tri,poste,qg_plan,qg_enquete,qg_vieux_meuble,qg_suspects,qg_pion,qg_loupe,qg_trou,qg_terre_fraiche,qg_empreinte_violette,qg_grand_sac,qg_battant,qg_dehors_guet,qg_dehors_guet_porte,lettre_violette}.glb', '../modele/objets/poste_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{barnabe,plume}/{barnabe,plume}.png', '../modele/berenice/berenice_patte.png', '../modele/barnabe/platre.png', '../modele/objets/{casier_tri,poste,qg_plan,qg_enquete,qg_vieux_meuble,qg_suspects,qg_pion,qg_loupe,qg_trou,qg_terre_fraiche,qg_empreinte_violette,qg_grand_sac,qg_battant,qg_dehors_guet,qg_dehors_guet_porte,lettre_violette}.png', '../modele/objets/poste_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{barnabe,plume,berenice}/{barnabe,plume,berenice}.json', '../modele/barnabe/platre.json', '../modele/objets/{casier_tri,poste,qg_plan,qg_enquete,qg_vieux_meuble,qg_suspects,qg_pion,qg_loupe,qg_trou,qg_terre_fraiche,qg_empreinte_violette,qg_grand_sac,qg_battant,qg_dehors_guet,qg_dehors_guet_porte,lettre_violette}.json', '../modele/objets/poste_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const PORTRAITS = import.meta.glob('../modele/portraits/{gisele,flute,berenice,rosalie}.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const signaler = (m: string) => { const q = $('#vois'); q.hidden = false; q.textContent = 'Erreur : ' + m }
addEventListener('error', (e) => signaler(e.message))
addEventListener('unhandledrejection', (e) => signaler(String((e.reason as Error)?.message ?? e.reason)))
const params = new URLSearchParams(location.hash.slice(1))
const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1
const MUET = params.has('muet')
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
{
  const ff = new FontFace('Andika', octets(andika))
  await ff.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(ff)
}

// ─── Le moteur : le soir du guet, avec les vrais choix de l'enfant ─────────────────────────────────────────────────────
const MIENS = ['se-cacher', 'eteindre-la-lampe', 'la-patte-violette', 'lire-la-troisieme-lettre', 'apres-le-guet']
const laNuit = (l: 'alpage' | 'observatoire') => (ENCHAINE && souvenirs.bilan(l) === 'abime' ? 'abime' : 'protege')
function partieDuGuet(): Etat {
  const indices = ENCHAINE ? souvenirs.indices().sus : []
  let e = partieDuMystere({ voie: voieDeLaNuit(params.get('voie'), ENCHAINE ? souvenirs.voie() : null), alpage: laNuit('alpage'), observatoire: laNuit('observatoire'), pomme: false, poeme: !ENCHAINE || indices.includes('indice.poeme-bleu') }, 'guet')
  if (ENCHAINE) e = souvenirs.reposer(H, e)
  if (params.has('clochette')) e = { ...e, faits: { ...e.faits, 'mamie.a-guide-plume': params.get('clochette') === '1' } }
  return e
}
let etat: Etat = partieDuGuet()
/** La partie telle que la page la fabrique : ce qui change ensuite, c'est l'enfant (src/souvenirs.ts). */
const DEPART = etat
const ix = indexOf(H)
const journal: string[] = []
function noter(s: string): void { journal.push(s); $('#journal').textContent = journal.slice(-18).join('\n') }
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? (id === 'plume' ? 'Plume' : id)
const joue = (m: string) => (etat.joues[m] ?? 0) > 0

// ─── La poste de l'enquête, le meuble poussé, la nuit ; la patte sous la planche ───────────────────────────────────────
const DECOR = [...lire(POSTE), ...lire(QG).filter((d) => d.id === 'plan').map((d) => ({ ...d, etats: undefined })), ...lire(ENQUETE).filter((d) => d.id === 'enquete'), ...DECOR_ENQUETE]
const base = { ...(TRI as unknown as DefTableau), objets: [] }
delete (base as { geste?: unknown }).geste
base.personnages = [...base.personnages, { id: 'patte', modele: 'berenice', en: [0, 0] }]
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas)
const T = await Tableau.monter(ajouter(base, DECOR), res)
const poses = placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + (c === 'patte/berenice.png' ? 'berenice/berenice_patte.png' : c)])
const cam = new Camera(R)
const poste = new PosteEnquete(R, T, poses)
for (const s of SUSPECTS) poste.visage(s, await R.image(PORTRAITS[`../modele/portraits/${s}.png`]))
for (const [s, i] of [['gisele', 'gisele-ecartee'], ['flute', 'poeme-ecarte'], ['rosalie', 'rosalie-ecartee']] as const) if (etat.sait.includes(`indice.${i}`)) poste.ecarter(s, true, true)
poste.pousser(POUSSEES, true)
poste.guet(true)
// La lune tombe sur la planche : sans elle, une fois la lampe éteinte, la patte ne se verrait pas.
const rayonDeLune = new SpotLight('#A9BEFF', 0, 6, 0.42, 0.7, 1)
rayonDeLune.position.set(0.5, 2.6, 1.6)
rayonDeLune.target.position.set(-1.0, 0, 2.7)
// Et un peu de clair de lune sur les visages : sans lui, Barnabé qui ronfle et Plume surprise se perdent dans le noir.
const clairDeLune = new PointLight('#A9BEFF', 0, 4.5, 1)
clairDeLune.position.set(0.7, 1.75, 1.7)
R.monde.add(rayonDeLune, rayonDeLune.target, clairDeLune)

const plume = T.persos.get('plume')!, barnabe = T.persos.get('barnabe')!
const gens = new Map<string, { b: Personnage; vie: Vivant }>([
  ['plume', { b: plume, vie: new Vivant(plume, { graine: 3, repertoire: [] }) }],
  ['barnabe', { b: barnabe, vie: new Vivant(barnabe, { graine: 5, repertoire: [], calme: 99 }) }],
])
const humeurs = new Map<string, Record<string, number>>([['plume', { content: 0.5 }], ['barnabe', {}]])

const lettre = T.meubles.get('lettre_violette_3')!
const lettreAuSol = lettre.position.clone()
const [xb, zb] = place('patte').en
const patte = new PatteQuiSort(T.persos.get('patte')!, lettre, { bord: new Vector3(xb, 0, zb), vers: new Vector3(1, 0, 0), pose: new Vector3(lettreAuSol.x, 0.002, zb) })
const BERENICE: Style = { matiere: 'papier', ecriture: ECRITURE_DE_BERENICE, encre: '#4A1C78', surLaFeuille: true }
const texteLettre = (textToShow(H, etat, 'lettre-violette-3', VERSION) ?? textToShow(H, etat, 'lettre-violette-3', 'P1'))?.texte ?? ''
ecrire(R.renderer, lettre, 'texte', texteLettre, BERENICE, 6)

// ─── Le temps de la page ───────────────────────────────────────────────────────────────────────────────────────────────
let horloge = 0
let attentes: { fin: number; tenir: () => void }[] = []
const attendre = (s: number) => new Promise<void>((tenir) => attentes.push({ fin: horloge + s, tenir }))
let taches: { t: number; d: number; f: (u: number) => void; tenir: () => void }[] = []
/** Une chose menée image par image, `u` de 0 à 1. */
const pendant = (d: number, f: (u: number) => void) => new Promise<void>((tenir) => taches.push({ t: 0, d, f, tenir }))
let noir = 1, noirVise = 1, noirTenir: (() => void) | null = null
const fondu = (vers: number) => new Promise<void>((r) => { noirVise = vers; noirTenir = r })
const bruit = (s: Son) => { if (!MUET) jouerSon(s) }

// ─── La voix, les bulles ───────────────────────────────────────────────────────────────────────────────────────────────
const voix = new Voix({
  reglages: { plume: { pitch: 1.1, rate: 1 }, barnabe: { pitch: 0.6, rate: 0.9 } },
  muet: MUET, permis: (t, ens) => mayBeSpoken(H, t, ens), rythme: (qui) => gens.get(qui)?.b.fiche.parole?.rythme ?? 1,
})
let bulles = 0
async function dire(qui: string, texte: string, consigne = false): Promise<void> {
  if (voix.occupee && !(await voix.place())) return
  const moi = ++bulles
  $('#bulle').hidden = false
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
  noter(`${nomDe(qui)} : ${texte}`)
  if (voix.saute(qui, texte, consigne)) { $('#bulle').hidden = true; return }          // l'enfant est passé à la suite
  await voix.dire(qui, texte, { consigne })
  await attendre(0.25)
  if (moi === bulles) $('#bulle').hidden = true
}
/** L'enfant ne fait rien : la consigne, puis le but du moment (BUTS_MYSTERE). */
function guider(attente: Promise<unknown>): void {
  const consigne = voix.consigne
  const but = BUTS_MYSTERE.find((b) => b.lieu === etat.lieu && evalCondition(H, etat, ctx, b.si))
  const dits = [consigne ?? but?.dit, but?.dit ?? consigne].filter((x) => !!x)
  relancer(attente, dits.map((d, i) => ({ apres: DELAIS[i], dire: () => dire(d!.qui, d!.texte, true) })), () => !!voix.parle || !$('#lecture-pres').hidden)
}

// ─── Les vues ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], number]> = {
  soir: [[-1.1, 1.5, 3.3, 0.9, 0.55, 0.4], 62],
  barnabe: [[1.3, 1.1, 1.05, -0.5, 0.62, 0.35], 46],
  // De l'avant de la pièce : la planche se lit de profil, la patte sort vers la droite, et Barnabé ronfle au fond.
  planche: [[-0.35, 0.72, 4.0, -0.9, 0.2, 2.3], 46],
  sac: [[-0.15, 0.85, 2.35, 0.85, 0.6, 1.75], 40],
  comptoir: [[0.35, 1.05, 0.55, 1.2, 0.8, -0.95], 42],
  porte: [[0.0, 0.95, 1.35, 1.45, 0.65, 0.35], 44],
  lettre: [[-0.25, 1.05, 4.15, -0.78, 0.35, 2.3], 48],
  trou: [[-0.3, 1.35, 4.1, -0.9, 0.3, 2.35], 50],
}
let vue = 'soir'
/** Une coupe : la caméra est déjà là (dans le noir, un travelling d'un mur à l'autre ne montrerait rien). */
function couper(v: string): void { vue = v; cam.ouvrir(VUES[v][1]); cam.poser(VUES[v][0], true) }

// ─── Plume : aller, se cacher, sortir de sa cachette ───────────────────────────────────────────────────────────────────
let trajet: { s: Trajet; t: number; tenir: () => void } | null = null
let lacet: number | null = null
const auSol = ([x, z]: readonly [number, number]) => new Vector3(x, 0, z)
function aller(points: (readonly [number, number])[]): Promise<void> {
  const j = jalonner([plume.racine.position.clone().setY(0), ...points.map(auSol)], 0.4)
  return new Promise((tenir) => (trajet = { s: enRoute(j, plume, gens.get('plume')!.vie, { vole: false }), t: 0, tenir }))
}
/** Devant chaque cachette, d'où l'on y saute ; et par où passer pour revenir vers la planche. */
const DEVANT: Record<Cachette, { par: [number, number][]; saut: number }> = {
  sac: { par: [[0.35, 1.45]], saut: 0.5 },
  comptoir: { par: [[0.8, 0.28]], saut: 0 },
  porte: { par: [[0.85, 0.6]], saut: 0 },
}
const ATTEND: [number, number] = [-0.3, 1.4]
let cachette: Cachette | null = null
/** Où elle est cachée, une fois posée par PosteEnquete ; `guette` : la tête sort pour regarder. */
let base0 = new Vector3(), guette = 0, guetteVers = 0
/** De combien elle s'enfonce sous la place où ses yeux dépassent (Jérémie, 24/12 : « bien cachée, sans rien qui dépasse ») :
 *  casquette, cornes ou oreilles, toute la mascotte passe sous le bord. Ce qui se touche au fond du sac ne se voit pas. */
let enfonce = 0
const SOUS_LE_BORD = 0.12, OEIL = 0.06
/** La part du chemin entre « tout au fond » (0) et « elle guette » (1) où les yeux sont juste au bord. */
const auBord = () => enfonce / (enfonce + OEIL)
const bras = (k: number) => { for (const c of ['L', 'R'] as const) plume.os[plume.fiche.bras[c].os[0]].scale.setScalar(k) }
/** Les pattes au plus haut du bond par-dessus le comptoir (son plateau est à 0,765 m, et la casquette frôle les poutres). */
const PAR_DESSUS = 0.78
/** Le bond entre le sol (0) et la cachette (1) : par-dessus le bord, puis dedans. */
function bondir(c: Cachette, depuis: Vector3, l0: number, u: number): void {
  poste.cacher(plume, c)
  const but = plume.racine.position.clone(), l1 = plume.racine.rotation.y
  if (c === 'comptoir') {
    // Il y a un meuble à franchir : elle monte, passe au-dessus du plateau, puis descend tout droit derrière.
    plume.racine.position.lerpVectors(depuis, but, entre(u, 0.25, 0.65))
    plume.racine.position.y = u < 0.65 ? PAR_DESSUS * entre(u, 0, 0.35) : PAR_DESSUS + (but.y - PAR_DESSUS) * entre(u, 0.65, 1)
  } else {
    plume.racine.position.lerpVectors(depuis, but, u)
    plume.racine.position.y += DEVANT[c].saut * Math.sin(Math.PI * u)
  }
  lacet = l0 + Math.atan2(Math.sin(l1 - l0), Math.cos(l1 - l0)) * u
  // Au comptoir, ailes repliées avant de passer près des casiers.
  if (c !== 'porte') bras(Math.max(0.001, 1 - (c === 'comptoir' ? entre(u, 0.25, 0.45) : entre(u, 0.55, 0.9))))
}
function dejaCachee(c: Cachette): void {
  cachette = c
  poste.cacher(plume, c)
  base0 = plume.racine.position.clone()
  lacet = plume.racine.rotation.y
  const { yeux } = place(`cachette.${c}`)
  enfonce = yeux === undefined ? 0 : Math.max(0, new Box3().setFromObject(plume.racine).max.y - yeux + SOUS_LE_BORD)
}
async function seCacher(c: Cachette): Promise<void> {
  await aller(DEVANT[c].par)
  if (c === 'porte') { const { en } = place('cachette.porte'); await aller([[en[0], en[1]]]) }
  else {
    const d = plume.racine.position.clone(), l0 = plume.racine.rotation.y
    bruit('fiou')
    await pendant(c === 'comptoir' ? 1.1 : 0.75, (u) => bondir(c, d, l0, u))
    bruit('pouf')
  }
  dejaCachee(c)
  if (c !== 'porte') { guette = auBord(); await pendant(0.8, () => {}) }          // puis elle se tasse au fond
}
async function sortir(): Promise<void> {
  const c = cachette!
  if (c !== 'porte' && guette < auBord()) { guetteVers = auBord(); await pendant((auBord() - guette) * 0.8, () => {}) }
  cachette = null
  guette = guetteVers = 0
  if (c !== 'porte') {
    const d = auSol(DEVANT[c].par[0]), l0 = Math.atan2(-1, 0.4)
    await pendant(c === 'comptoir' ? 1 : 0.65, (u) => bondir(c, d, l0, 1 - u))
  }
  bras(1)
  lacet = null
  await aller([DEVANT[c].par[0], ...(c === 'sac' ? [] : [[0.3, 1.3] as [number, number]]), [...PRES_DE_LA_LETTRE]])
  lacet = VERS_LA_LETTRE
}
/** De l'autre côté de la lettre, face à la caméra. */
const PRES_DE_LA_LETTRE: [number, number] = [-0.5, 1.98], VERS_LA_LETTRE = -0.55

// ─── Barnabé : il fait semblant, puis il ronfle pour de bon ────────────────────────────────────────────────────────────
type Sommeil = 'eveille' | 'semblant' | 'ronfle'
let sommeil: Sommeil = 'eveille'
/** Des « Z » qui montent : le ronflement se voit aussi, son coupé. */
const zzz = [0, 1, 2].map((i) => {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  g.font = '700 52px Andika, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineWidth = 8
  g.strokeStyle = '#26304F'
  g.fillStyle = '#F4F1FF'
  g.strokeText('Z', 32, 34)
  g.fillText('Z', 32, 34)
  const s = new Sprite(new SpriteMaterial({ map: new CanvasTexture(c), transparent: true, depthTest: false, fog: false }))
  s.visible = false
  R.monde.add(s)
  return { s, decale: i / 3 }
})
const SOUFFLE = 2.6                       // un ronflement, en secondes
let ronfleDepuis = 0
function dormir(s: Sommeil): void {
  sommeil = s
  ronfleDepuis = horloge
  humeurs.set('barnabe', s === 'eveille' ? {} : { endormi: 1 })
  gens.get('barnabe')!.vie.tenir('pencher', s === 'ronfle' ? 0.55 : 0, s === 'ronfle' ? 1.2 : 0.2)
}
let dernierRonflement = -1
function ronfler(): void {
  const oui = sommeil === 'ronfle', t = horloge - ronfleDepuis, n = Math.floor(t / SOUFFLE)
  if (oui && n !== dernierRonflement) { dernierRonflement = n; if (vue !== 'trou') bruit('ronfle') }
  const tete = barnabe.versMonde(barnabe.position('head'))
  for (const { s, decale } of zzz) {
    s.visible = oui
    const u = (t / SOUFFLE + decale) % 1
    s.position.copy(tete).add(new Vector3(0.12 + 0.16 * u + 0.03 * Math.sin(u * 9), 0.32 + 0.42 * u, 0.1))
    s.scale.setScalar(0.07 + 0.09 * u)
    s.material.opacity = Math.min(1, u * 5) * (1 - u)
  }
}

// ─── Ce qui se touche ──────────────────────────────────────────────────────────────────────────────────────────────────
const nav = new Navigation()
R.monde.add(nav.groupe)
let touche: ((t: Touchable) => void) | null = null
nav.prendre = (t) => touche?.(t)                      // touchée pendant qu'on parlait encore (src/passer.ts)
const boite = (nom: string, taille: [number, number, number]) => ({ centre: poste.ou(nom)!.toArray() as [number, number, number], taille })
const CHOSES: Record<string, () => Touchable> = {
  ...Object.fromEntries(CACHETTES.map((c) => [c, (): Touchable => {
    const { en } = place(`cachette.${c}`)
    const haut = c === 'comptoir' ? 0.62 : c === 'sac' ? 0.4 : 0.65
    return { vers: c, repere: true, nom: BOUTONS_CACHETTES[c], zones: [{ centre: [c === 'porte' ? 1.62 : en[0], haut, c === 'comptoir' ? en[1] + 0.3 : c === 'porte' ? 0.45 : en[1]], taille: c === 'porte' ? [0.4, 1.3, 0.6] : [0.76, 0.75, 0.7] }] }
  }])),
  lampe: () => ({ vers: 'lampe', zones: [boite('lampe', [0.5, 0.45, 0.5])] }),
  lettre: () => ({ vers: 'lettre', objets: ['lettre'] }),
}
const LIEU = { lieu: 'village.poste', titre: 'La nuit de guet', vue: VUES.soir[0], plume: [ATTEND[0], ATTEND[1], 0] } satisfies Omit<DeclLieu, 'touchables'>
function attendreToucher(ids: string[]): Promise<string> {
  const touchables = ids.map((i) => CHOSES[i]())
  const p = new Promise<string>((ok) => {
    touche = (t) => { touche = null; nav.cacher(); cacherBoutons(); ok(t.vers) }
  })
  nav.montrer({ ...LIEU, touchables }, new Set(ids), () => ({ racine: lettre.racine }))
  guider(p)
  return p
}
/** Les trois cachettes : dans l'image, ou par leur bouton écrit. */
async function choisirLaCachette(): Promise<Cachette> {
  const image = attendreToucher(CACHETTES)
  const bouton = montrerBoutons(CACHETTES.map((c) => ({ id: c, texte: BOUTONS_CACHETTES[c] }))).then((id) => { if (id) touche?.({ vers: id }) })
  const c = (await image) as Cachette
  await bouton
  return c
}

const lecture = new Lecture(cam, { boite: $('#lecture-pres'), texte: $('#ecrit') })
let aLu: (() => void) | null = null
$('#j-ai-lu').onclick = () => { voix.couper(); const f = aLu; aLu = null; f?.() }
$('#lire-ensemble').onclick = () => { voix.couper(); void voix.dire('plume', texteLettre, { lireEnsemble: true }) }
async function lireLaLettre(): Promise<void> {
  await lecture.approcher(lettre, 'texte', texteLettre, BERENICE, 1.4, 1)
  await new Promise<void>((r) => (aLu = r))
  noter('l’enfant a lu : la troisième lettre violette')
  await lecture.revenir(1.0)
}
async function rangerLaLettre(): Promise<void> {
  const d = lettre.racine.position.clone(), e = lettre.racine.scale.x
  void gens.get('plume')!.vie.jouer('accroupir')
  await attendre(0.3)
  const poche = plume.versMonde(plume.position('chest'))
  await pendant(0.8, (u) => { lettre.racine.position.lerpVectors(d, poche, u); lettre.racine.position.y += 0.25 * Math.sin(Math.PI * u); lettre.racine.scale.setScalar(e * (1 - 0.7 * u)) })
  poste.montrer({ lettre: false })
  lettre.racine.scale.setScalar(e)
}

// ─── Les moments des fiches, pas à pas ─────────────────────────────────────────────────────────────────────────────────
let tPatte = -1
const PATTE_DE = { avant: 'grat, grat', pose: 'une patte aux doigts violets' }
async function temps(montre: string): Promise<void> {
  noter(`(temps) ${montre}`)
  if (montre.startsWith('le soir')) {
    couper('barnabe')
    await fondu(0)
    await attendre(0.8)
  } else if (montre.startsWith('Barnabé fait semblant')) {
    couper('barnabe')
    await attendre(1.4)
    // Un œil s'ouvre, vérifie, se referme.
    humeurs.set('barnabe', { endormi: 0.25 })
    await attendre(0.9)
    dormir('semblant')
    await attendre(1.0)
    dormir('ronfle')
    await attendre(2 * SOUFFLE)
  } else if (montre.startsWith(PATTE_DE.avant)) {
    couper('planche')
    guetteVers = 1
    for (let k = 0; k < 3; k++) { bruit('gratte'); await attendre(0.55) }
    await attendre(0.3)
    bruit('grince')
    poste.planche('soulevee')
    await attendre(1.2)
  } else if (montre.startsWith(PATTE_DE.pose)) {
    tPatte = 0
    const quand = (s: number, son: Son) => void attendre(s).then(() => bruit(son))
    quand(MOMENTS_PATTE.glisse, 'pouf')
    quand(MOMENTS_PATTE.tapote, 'toc')
    await attendre(DUREE_PATTE + 0.1)
    poste.montrer({ empreinte: true })
    couper(cachette ?? 'sac')
  } else if (montre.startsWith('sous la terre')) {
    // Le son s'éloigne ; Plume suit des yeux, sous le plancher.
    couper('planche')
    for (let k = 0; k < 4; k++) { tinter(1 - 0.24 * k); await attendre(0.75) }
    couper(cachette ?? 'sac')
  } else if (montre.startsWith('Barnabé se réveille')) {
    couper('barnabe')
    await attendre(0.9)
    dormir('eveille')
    humeurs.set('barnabe', { surpris: 1 })
    void gens.get('barnabe')!.vie.jouer('sursauter')
    bruit('boing')
    await attendre(0.7)
  } else if (montre.startsWith('la planche est restée ouverte')) {
    humeurs.set('barnabe', {})
    couper('trou')
    await attendre(0.5)
    bruit('grince')
    poste.planche('ouverte')
    await attendre(1.4)
  } else await attendre(1.2)
}
/** La clochette, sous le plancher : `k` de 1 (tout près) à 0 (loin). */
let sonnette: AudioContext | null = null
function tinter(k: number): void {
  if (MUET || !('AudioContext' in window)) return
  sonnette ??= new AudioContext()
  const c = sonnette, t = c.currentTime
  for (const [f, v] of [[1250, 0.1], [2510, 0.04]]) {
    const o = c.createOscillator(), g = c.createGain()
    o.frequency.value = f
    g.gain.setValueAtTime(v * Math.max(0.08, k), t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1)
    o.connect(g).connect(c.destination)
    o.start(t)
    o.stop(t + 1.2)
  }
}
/** Ce qui se dit s'accompagne : qui l'on voit, et ce que fait Plume. */
async function avantDeDire(cle: string | undefined): Promise<void> {
  if (cle === 'MY16a') { dormir('semblant'); couper('soir') }
  else if (cle === 'MY18') humeurs.set('plume', { surpris: 1 })
  else if (cle === 'MY20a') { humeurs.set('plume', { content: 0.8 }); couper('lettre'); await sortir() }
}
const laMain = () => mainApres(H, etat, ctx)
/** Le moteur déroule tout seul ce qui est à moi, jusqu'à ce qu'il attende l'enfant ; vrai si la nuit est finie. */
async function derouler(): Promise<boolean> {
  for (;;) {
    const w = waiting(H, etat, ctx)
    if (joue('apres-le-guet')) return true             // la suite (« le-matin-du-nom ») est à la page de la poste
    if (!w || w.pas.t === 'geste' || w.pas.t === 'choix') return false
    const p = w.pas
    if (p.t === 'dit') {
      await avantDeDire(p.cle)
      const d = dire(p.qui, p.texte, !!p.consigne)
      if (laMain()) voix.libre(d); else await d
    } else if (p.t === 'temps') await temps(p.montre)
    else if (p.t === 'defi') await lireLaLettre()
    etat = step(H, etat, ctx)
  }
}
const propose = (m: string) => listActions(H, etat, ctx).find((a) => a.type === 'jouer' && a.moment === m)
function lancer(m: string): void {
  const a = propose(m)
  if (!a) throw new Error(`Le moteur ne propose pas « ${m} »`)
  etat = begin(H, etat, ctx, a)
  noter(`▶ ${m}`)
}
const repondre = (issue: string) => { etat = step(H, etat, ctx, issue) }

async function nuit(): Promise<void> {
  if (!joue('se-cacher')) {
    lancer('se-cacher')
    await derouler()
    const c = await choisirLaCachette()
    voix.couper()
    noter(`la cachette : ${c}`)
    await seCacher(c)
    repondre(c)
    await derouler()
    garder(etat)
  }
  if (!joue('eteindre-la-lampe')) {
    if (noirVise) { couper('soir'); await fondu(0) }
    await attendreToucher(['lampe'])
    voix.couper()
    lancer('eteindre-la-lampe')
    bruit('tic')
    poste.lampe(false)
    await attendre(0.9)
    repondre('eteinte')                                // la patte vient d'elle-même
    await derouler()
    garder(etat)
  }
  if (!joue('lire-la-troisieme-lettre')) {
    if (noirVise) { couper('lettre'); await fondu(0) }
    await attendreToucher(['lettre'])
    voix.couper()
    lancer('lire-la-troisieme-lettre')
    await derouler()
    await rangerLaLettre()
    repondre('lue')
  }
  await derouler()
  await attendre(0.4)
  await fondu(1)
  if (ENCHAINE) { souvenirs.retenir(H, DEPART, etat); return signalerFin({ vers: 'poste' }, etat) }
  $('#fin').hidden = false
}
/** Remonter la scène d'après le moteur (une partie reprise). */
function remonter(): void {
  if (joue('se-cacher')) { dejaCachee(etat.faits['guet.cachette'] as Cachette); dormir('semblant') }
  if (joue('eteindre-la-lampe')) { poste.lampe(false, true); dormir('ronfle') }
  if (joue('la-patte-violette')) {
    cachette = null
    bras(1)
    plume.racine.position.copy(auSol(PRES_DE_LA_LETTRE))
    lacet = VERS_LA_LETTRE
    poste.planche('soulevee', true)
    tPatte = DUREE_PATTE
    poste.montrer({ empreinte: true, lettre: true })
  }
}
$('#rejouer').onclick = $('#recommencer').onclick = () => location.reload()
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── Toucher ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const rayon = new Raycaster()
let appui: { x: number; y: number } | null = null
const versRayon = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera) }
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { versRayon(e); canvas.style.cursor = nav.survoler(touche ? rayon : null) ? 'pointer' : '' } })
canvas.addEventListener('pointerleave', () => { nav.survoler(null); canvas.style.cursor = '' })
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
  versRayon(e)
  const t = touche ? nav.toucher(rayon) ?? nav.aCote(rayon) : null
  if (t) touche!(t)
})

// ─── L'image ───────────────────────────────────────────────────────────────────────────────────────────────────────────
const son = new SonDesLieux({ muet: MUET, parle: () => !!voix.parle, lieu: () => 'village.poste@soir', defi: () => !$('#lecture-pres').hidden })
const LA_PLANCHE = poste.ou('planche')!.setY(0.15)
const tete = (b: Personnage) => b.versMonde(b.position('head'))
let caches: Partial<Record<Cachette, SeCacher>> = {}
function image(dt: number): void {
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
  let accroupi = 0
  if (trajet) {
    trajet.t += avance(trajet.s, dt)
    const a = trajet.s.a(trajet.t)
    plume.racine.position.copy(a.pos)
    lacet = a.lacet
    accroupi = a.accroupi
    if (a.fini) { const { tenir } = trajet; trajet = null; tenir() }
  }
  if (lacet !== null) plume.racine.rotation.y = lacet
  guette += Math.sign(guetteVers - guette) * Math.min(Math.abs(guetteVers - guette), dt / 0.8)
  // Dans le sac ou derrière le comptoir : elle disparaît tout entière ; les yeux ne sortent que quand ça gratte.
  if (cachette && cachette !== 'porte') plume.racine.position.y = base0.y - enfonce * (1 - guette) + OEIL * guette
  const parle = voix.parle?.qui
  for (const [id, { b, vie }] of gens) {
    vie.image(dt)
    const cacheIci = id === 'plume' && cachette === 'porte' ? (caches.porte ??= new SeCacher(plume, 'porte', -1)) : null
    const regard = id === 'plume' ? (guetteVers || joue('la-patte-violette') || etat.enCours?.moment === 'lire-la-troisieme-lettre' ? LA_PLANCHE : cachette ? R.camera.position : tete(barnabe)) : tete(plume)
    const plus = [...(accroupi ? [{ nom: 'accroupir', u: accroupi }] : []), ...(cacheIci?.couches(1, guette) ?? [])]
    b.racine.updateMatrixWorld(true)
    vivre(b, vie, { t: horloge, regard, ecoute: !!parle, humeur: id === 'barnabe' && parle === id && sommeil === 'semblant' ? {} : humeurs.get(id) ?? {}, bouche: voix.bouche(id), plus })
    cacheIci?.image(1, guette)
  }
  if (tPatte >= 0 && tPatte < DUREE_PATTE + 1) { tPatte += dt; patte.image(tPatte) }
  ronfler()
  animer(poses, horloge)
  poste.image(dt)
  rayonDeLune.intensity += ((poste.etat.lampe ? 0 : 9) - rayonDeLune.intensity) * Math.min(1, dt * 3)
  clairDeLune.intensity = rayonDeLune.intensity * 0.28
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
plume.racine.position.copy(auSol(ATTEND))
lacet = -2.4
couper('barnabe')
{
  const repris = relireEtat(H, await departDonne())
  if (repris) { etat = repris; remonter() }
}
void nuit()

// Pour le robot (outils/jouer-guet.cjs) : ce que la page montre, et où toucher à l'écran.
declare global { interface Window { guet: unknown } }
window.guet = {
  etat: () => ({
    vue, cachette, pret: !!touche, ouverts: nav.ouverts.map((t) => t.vers), enCours: etat.enCours?.moment ?? null, jour: etat.jour, moment: etat.moment,
    joues: MIENS.filter(joue), faits: Object.fromEntries(['guet.cachette', 'guet.lampe-eteinte', 'guet.fait', 'trappe.ouverte'].map((f) => [f, etat.faits[f]])), sait: etat.sait.filter((i) => /patte|clochette/.test(i)), sacoche: etat.sacoche,
    lampe: poste.etat.lampe, planche: poste.etat.planche, sommeil, lecture: !$('#lecture-pres').hidden, lettre: lettre.racine.visible, bulle: $('#bulle').hidden ? null : $('#dit').textContent,
    fin: !$('#fin').hidden, noir, journal: [...journal], ecrits: R.ecrits().map((e) => [e.texte, Math.round(e.px)]),
  }),
  ou: (vers: string) => nav.ecran(vers, R.camera, canvas),
  figer: () => R.renderer.setAnimationLoop(null),
  /** La boucle arrêtée (`figer`), avance de `s` secondes et ne dessine que la dernière image : bien plus vite qu'en vrai. */
  async avancer(s: number, pas = 1 / 20) { for (let t = 0; t < s; t += pas) { image(pas); await new Promise((r) => setTimeout(r)) } R.renderer.render(R.monde, R.camera) },
}
