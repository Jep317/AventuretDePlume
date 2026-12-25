// La poste de l'enquête, JOUABLE (chapitre « Qui écrit en violet ? », tableaux 1, 2, 3, 7 et 9 ; lots JE1, JE4, RE) : les trois
// questions du matin, le vieux meuble, les écritures comparées, « Guetter ce soir », puis deviner, sauter dans le trou, et, au
// retour, le secret dit à Barnabé et gardé devant Margot. C'est LA poste du chapitre : une seule page pour tous ses matins. Le vrai moteur (src/adventure) dit ce qui
// se passe et juge ; la page le montre et lui rend ce que l'enfant a touché. Les visites (tournee.html), la nuit de guet
// (guet.html), le tunnel et le terrier (descente.html), la forêt de Pépin (montagne.html#pepin) sont d'autres pages : ici,
// enchaînée, elle finit par son signal de fin (`vers`) et leur passe la partie ; seule (l'essai), un carton les raconte et le
// moteur les joue en coulisse. L'enquête finie, la journée se récompense (src/fin-journee.ts) et la page finit (`vers: 'fete'`).
//   - TROIS VUES fixes : `large` (tout le mur), `tableau` (épingler), `suspects` (deviner) ; on y va en touchant, on en revient
//     par un bouton écrit. Dans les deux vues proches, les mots à lire sont écrits par-dessus l'image, à 28 points.
//   - ce qui se fait partout ailleurs est commun : papiers-enquete.ts, comparer.ts, pousser.ts, poste-enquete.ts.
//   - après chaque moment, `accorderLImage` met l'image d'accord avec l'état du moteur (reprise comprise).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { BoxGeometry, DodecahedronGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Raycaster, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { begin, listActions, step, waiting, type Attente } from '../../../src/adventure/noyau/actions'
import { evalCondition, indexOf } from '../../../src/adventure/noyau/etat'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Action, Condition, Etat, Pas } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { ECRITURE_DE_BERENICE, ENCRE_DE_BERENICE } from '../../../src/adventure/histoire/gardiens'
import { BUTS_MYSTERE, COMPARER, TABLEAU_MYSTERE } from '../../../src/adventure/histoire/mystere'
import { QUESTIONS, TABLEAU } from '../../../src/adventure/histoire/montagne'
import { SonDesLieux } from './ambiance-lieux'
import { boutonsVisibles, cacherBoutons, montrerBoutons, type Option } from './boutons'
import { Camera } from './camera'
import { Comparer, emplacementsDe } from './comparer'
import { ajouter, animer, lire, placer } from './decor'
import { depart, ENCHAINE, garder, relireEtat, signalerFin } from './enchaine'
import { ecritAComparer } from './feuille'
import { finDeJournee } from './fin-journee'
import { entre } from './gestes'
import { ecrire, Lecture, type Style } from './lire'
import { mainApres } from './la-main'
import { hexton } from './matieres'
import { accorder, aller, chezPepin, laDescente, laNuitDeGuet, lesVisites, matinALaPoste, partieDuMystere, type Enquete } from './mystere-partie'
import { ctx, H, VOIES, type VoieNuit } from './nuit-partie'
import { $, ecrireBulle, params, surErreur, tenirJournal, VERSION, viserDuDoigt } from './page'
import { CASES, Papiers, type Papier } from './papiers-enquete'
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'
import type { Personnage } from './personnage'
import { aLEcran } from './pilote'
import { chargerPolices } from './polices'
import { DECOR_ENQUETE, place, PosteEnquete, POUSSEES, SUSPECTS, type Suspect } from './poste-enquete'
import { caleQuiPousse, petitsPas, pousser, pousserDeLaBequille, reculPourPousser } from './pousser'
import { DELAIS, relancer } from './relance'
import { octets, rendu } from './rendu'
import { souvenirs } from './souvenirs'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Attentes } from './temps-page'
import { GRAND, PETIT, Sautiller, tourner, Vivant, vivre, type FormeSaut } from './vie'
import { Voix } from './voix'
import { EnVol } from './voler'
import TRI from '../scene/tri.json'
import POSTE from '../scene/poste.decor.json'
import QG from '../scene/qg.decor.json'
import ENQUETE from '../scene/enquete.decor.json'
import { annexes } from './annexes'
import TEXTES from '../scene/poste-mystere.textes.json'
import NOMS from '../scene/poste-enquete.textes.json'
import './page.css'
import './tri.css'
import './arrivee.css'
import './gestes-pont.css'
import './poste-mystere.css'

const GLB = import.meta.glob(['../modele/{barnabe,plume,gisele,rosalie,margot}/{barnabe,plume,gisele,rosalie,margot}.glb', '../modele/barnabe/platre.glb', '../modele/objets/{casier_tri,poste,qg_plan,qg_enquete,qg_vieux_meuble,qg_suspects,qg_pion,qg_loupe,qg_trou,qg_terre_fraiche,qg_empreinte_violette,qg_grand_sac,qg_battant,qg_dehors_guet,qg_dehors_guet_porte,lettre_violette,qg_poeme_bleu,qg_mot_attache,qg_carte_indice,boulangerie_tarte_mures,nature_herisson}.glb', '../modele/objets/poste_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{barnabe,plume,gisele,margot}/{barnabe,plume,gisele,margot}.png', '../modele/rosalie/rosalie_mures.png', '../modele/barnabe/platre.png', '../modele/objets/{casier_tri,poste,qg_plan,qg_enquete,qg_vieux_meuble,qg_suspects,qg_pion,qg_loupe,qg_trou,qg_terre_fraiche,qg_empreinte_violette,qg_grand_sac,qg_battant,qg_dehors_guet,qg_dehors_guet_porte,lettre_violette,qg_poeme_bleu,qg_mot_attache,qg_carte_indice,boulangerie_tarte_mures,nature_herisson}.png', '../modele/objets/poste_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{barnabe,plume,gisele,rosalie,margot}/{barnabe,plume,gisele,rosalie,margot}.json', '../modele/barnabe/platre.json', '../modele/objets/{casier_tri,poste,qg_plan,qg_enquete,qg_vieux_meuble,qg_suspects,qg_pion,qg_loupe,qg_trou,qg_terre_fraiche,qg_empreinte_violette,qg_grand_sac,qg_battant,qg_dehors_guet,qg_dehors_guet_porte,lettre_violette,qg_poeme_bleu,qg_mot_attache,qg_carte_indice,boulangerie_tarte_mures,nature_herisson}.json', '../modele/objets/poste_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const PORTRAITS = import.meta.glob('../modele/portraits/{gisele,flute,berenice,rosalie}.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const signaler = (m: string) => { $('#bulle').hidden = false; $('#qui').textContent = 'Erreur : '; $('#dit').textContent = m }
surErreur(signaler)
const VITE = params.has('vite') ? Number(params.get('vite')) || 8 : 1
const nomDe = (id: string) => indexOf(H).personnages.get(id)?.nom ?? id
await chargerPolices({ Andika: andika, 'Playwrite FR Trad': attachee })

// ─── Le lieu ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const INDICES = { ...TABLEAU, ...TABLEAU_MYSTERE }
type Carte = keyof typeof TEXTES.cartes
/** Les papiers écrits par quelqu'un : leur défi, leur main (la taille des lettres, src/comparer.ts). Les autres indices sont
 *  des cartes où Plume note deux ou trois mots. */
const ECRITS: Record<string, { objet: string; defi: string; style: Style }> = {
  'encre-violette': { objet: 'lettre_violette', defi: 'lettre-violette-1', style: { matiere: 'papier', ecriture: ECRITURE_DE_BERENICE, encre: ENCRE_DE_BERENICE, haut: 0.016 } },
  'porte-fermee': { objet: 'lettre_violette', defi: 'lettre-violette-2', style: { matiere: 'papier', ecriture: ECRITURE_DE_BERENICE, encre: ENCRE_DE_BERENICE, haut: 0.016 } },
  'poeme-bleu': { objet: 'qg_poeme_bleu', defi: 'poeme-bleu', style: { matiere: 'papier', ecriture: 'imprimerie', haut: 0.0075 } },
  'lettres-attachees': { objet: 'qg_mot_attache', defi: 'mot-de-gisele', style: { matiere: 'papier', ecriture: 'attachee', haut: 0.02 } },
}
const CARTON: Style = { matiere: 'papier', ecriture: 'imprimerie' }
const cle = (indice: string) => indice.slice(7)
const DECOR = [
  ...lire(POSTE), ...lire(QG).filter((d) => d.id === 'plan').map((d) => ({ ...d, etats: undefined })), ...lire(ENQUETE).filter((d) => d.id === 'enquete'), ...DECOR_ENQUETE,
  ...Object.keys(INDICES).map((i) => ({ id: `papier.${cle(i)}`, objet: ECRITS[cle(i)]?.objet ?? 'qg_carte_indice', en: [0, 0] as [number, number], sur: 'enquete', accroche: 'tablette.1' })),
  { id: 'tarte', objet: 'boulangerie_tarte_mures', en: [0, 0] as [number, number] }, { id: 'herisson', objet: 'nature_herisson', en: [0, 0] as [number, number] },
]
const base = { ...(TRI as unknown as DefTableau), objets: [] }
delete (base as { geste?: unknown }).geste
const CHEZ = { pos: new Vector3(-1.0, 0, 1.45), lacet: -0.86 }                // Plume, devant le tableau
base.personnages = [...base.personnages.filter((p) => p.id !== 'plume'), { id: 'plume', modele: 'plume', en: [CHEZ.pos.x, CHEZ.pos.z], lacet: CHEZ.lacet },
  { id: 'gisele', modele: 'gisele', en: [0, -3] }, { id: 'rosalie', modele: 'rosalie', en: [0, -3] }, { id: 'margot', modele: 'margot', en: [-3, -0.35], lacet: 1.57 }]
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas)
const T = await Tableau.monter(ajouter(base, DECOR), res)
const poses = placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + (c === 'rosalie/rosalie.png' ? 'rosalie/rosalie_mures.png' : c)])
const M = (id: string) => T.meubles.get(id)!
const cam = new Camera(R)
R.orbit.minDistance = 0.12
const poste = new PosteEnquete(R, T, poses)
for (const s of SUSPECTS) poste.visage(s, await R.image(PORTRAITS[`../modele/portraits/${s}.png`]))
const plume = T.persos.get('plume')!, barnabe = T.persos.get('barnabe')!, gisele = T.persos.get('gisele')!, rosalie = T.persos.get('rosalie')!, margot = T.persos.get('margot')!
const bequille = M('bequille'), meuble = M('vieux_meuble')
const tableau = M('enquete'), panneau = M('suspects')
for (const m of [gisele.racine, rosalie.racine, margot.racine, M('tarte').racine, M('herisson').racine]) m.visible = false
// La loupe et les deux feuilles à côté : on les touche pour comparer.
const zoneLoupe = new Mesh(new BoxGeometry(0.86, 0.26, 0.06), new MeshBasicMaterial({ visible: false }))
zoneLoupe.position.set(0, 1.09, 0.03)
panneau.racine.add(zoneLoupe)

type NomVue = 'large' | 'tableau' | 'suspects' | 'comparer' | 'barnabe' | 'meuble' | 'planche' | 'reve' | 'trou' | 'oreille' | 'fenetre' | 'poeme'
const ANGLE = 50
const VUES: Record<NomVue, number[]> = {
  large: [0.9, 1.25, 2.55, -1.6, 0.68, 2.48],
  tableau: [-0.77, 1.075, 1.97, -1.6, 1.075, 1.97],
  suspects: [-0.98, 1.46, 2.93, -1.6, 1.46, 2.93],
  comparer: [-0.62, 1.05, 2.36, -1.6, 0.97, 2.36],
  barnabe: [1.35, 1.45, 3.0, -1.0, 0.85, 1.15],
  meuble: [0.35, 1.2, 2.75, -1.45, 0.45, 2.55],
  planche: [0.55, 1.35, 3.05, -1.35, 0.5, 2.4],
  reve: [-0.05, 0.95, 2.6, -1.35, 0.38, 2.655],
  trou: [0.95, 1.3, 2.55, -1.1, 0.32, 1.95],
  oreille: [1.3, 1.05, 1.2, -0.45, 0.55, 0.55, 44],
  fenetre: [0.1, 1.24, -0.2, -1.75, 1.02, -0.35, 44],
  poeme: [-0.3, 1.2, 2.3, -1.6, 1.0, 1.75, 54],
}
let vue: NomVue = 'large'
function voir(nom: NomVue, duree = 1.1): Promise<void> {
  vue = nom
  $('#titres').hidden = $('#noms').hidden = true
  rangerLaBulle()
  const v = VUES[nom].length > 6 ? VUES[nom] : [...VUES[nom], ANGLE]
  return (duree ? cam.aller(v, duree, { brute: true }) : (cam.poser(v, true), Promise.resolve())).then(() => { if (vue === nom) ecriteaux() })
}
cam.ouvrir(ANGLE)

// ─── Les écrits ──────────────────────────────────────────────────────────────────────────────────────────────────────
const texteDe = (defi: string) => textToShow(H, etat, defi, VERSION)?.texte ?? textToShow(H, etat, defi, 'P1')?.texte ?? ''
const lecture = new Lecture(cam, { boite: $('#lecture-pres'), texte: $('#ecrit') })
const P = new Papiers(R.renderer, tableau)
const cmp = new Comparer(cam, emplacementsDe(panneau))
/** Les mots à lire dans les deux vues proches : les titres des cases, les noms des suspects. */
for (const c of CASES) {
  ecrire(R.renderer, tableau, `enquete.${c}`, QUESTIONS[c], CARTON, 1)
  const b = document.createElement('button')
  b.type = 'button'
  b.dataset.touche = `piste.${c}`
  b.textContent = QUESTIONS[c]
  b.onclick = () => { signalerAgi(); choisir(`piste.${c}`) }
  $('#titres').append(b)
}
for (const s of SUSPECTS) {
  const e = document.createElement('span')
  e.dataset.nom = s
  $('#noms').append(e)
}
function ecriteaux(): void {
  $('#titres').hidden = vue !== 'tableau' || !$('#lecture-pres').hidden
  $('#noms').hidden = vue !== 'suspects' || !$('#cartes-indices').hidden
  R.camera.updateMatrixWorld()
  const poserA = (e: HTMLElement, o: typeof tableau, nom: string) => {
    const [x, y] = aLEcran(o.racine.localToWorld(new Vector3(...o.fiche.etiquettes!.find((t) => t.nom === nom)!.centre)), R.camera, canvas)
    e.style.left = `${x}px`
    e.style.top = `${y}px`
  }
  if (!$('#titres').hidden) document.querySelectorAll<HTMLElement>('#titres button').forEach((e) => poserA(e, tableau, `enquete.${e.dataset.touche!.slice(6)}`))
  if (!$('#titres').hidden) ecarterLesTitres()
  rangerLaBulle()
  if (!$('#noms').hidden) document.querySelectorAll<HTMLElement>('#noms span').forEach((e) => { e.textContent = nomDuSuspect(e.dataset.nom as Suspect); e.hidden = poste.estEcarte(e.dataset.nom as Suspect); poserA(e, panneau, `suspect.${e.dataset.nom}`) })
}
/** Sur un petit écran, « Comment ? » et « Pourquoi ? » se chevauchaient : le premier recule vers « Qui ? », l'autre fait le reste. */
function ecarterLesTitres(): void {
  const ENTRE = 8
  const [qui, comment, pourquoi] = CASES.map((c) => $(`#titres [data-touche="piste.${c}"]`))
  const boite = (e: HTMLElement) => e.getBoundingClientRect()
  const decaler = (e: HTMLElement, dx: number) => { e.style.left = `${parseFloat(e.style.left) + dx}px` }
  const manque = Math.max(0, boite(comment).right + ENTRE - boite(pourquoi).left)
  const recul = Math.min(manque, Math.max(0, boite(comment).left - ENTRE - boite(qui).right))
  decaler(comment, -recul)
  decaler(pourquoi, manque - recul)
}
/** Tant que les trois questions sont à l'écran, la bulle tient à leur gauche : large, elle les couvrait (Jérémie, 25/12). */
function rangerLaBulle(): void {
  const place = Math.min(...Array.from(document.querySelectorAll('#titres button'), (e) => e.getBoundingClientRect().left)) - $('#tri-haut').getBoundingClientRect().left - 10
  if ($('#titres').hidden) $('#tri-haut').style.removeProperty('--place-bulle')
  else $('#tri-haut').style.setProperty('--place-bulle', `${Math.floor(place)}px`)
}
addEventListener('resize', () => { cam.ouverture(); ecriteaux() })
const nomDuSuspect = (s: Suspect) => (s === 'flute' && etat.faits['pepin.rencontre'] ? NOMS.pepin : NOMS.suspects[s])

// ─── Le temps, la voix ───────────────────────────────────────────────────────────────────────────────────────────────
let horloge = 0
const attentes = new Attentes(() => horloge)
const { attendre } = attentes
let partie = 0
class Abandon extends Error {}
const encore = (n: number) => { if (n !== partie) throw new Abandon() }
const voix = new Voix({
  reglages: { plume: { pitch: 1.1, rate: 1 }, barnabe: { pitch: 0.6, rate: 0.9 }, margot: { pitch: 1.35, rate: 1.15 } },
  muet: params.has('muet'),
  permis: (texte, ensemble) => mayBeSpoken(H, texte, ensemble),
  rythme: (qui) => T.persos.get(qui)?.fiche.parole?.rythme ?? 1,
})
const { journal, noter } = tenirJournal(14)
const bulle = (qui: string | null, texte = '') => ecrireBulle(qui && nomDe(qui), texte)
let bulles = 0
async function dire(qui: string, texte: string, o: { consigne?: boolean } = {}): Promise<void> {
  const n = partie
  if (voix.occupee && !(await voix.place())) return encore(n)
  const moi = ++bulles
  bulle(qui, texte)
  noter(`${nomDe(qui)} : ${texte}`)
  if (o.consigne) $('#reentendre').hidden = false
  if (voix.saute(qui, texte, o.consigne)) return bulle(null)
  await voix.dire(qui, texte, o)
  encore(n)
  if (moi === bulles) bulle(null)
}
/** Une consigne dite pendant que l'enfant a déjà la main. */
const consigne = (texte: string, qui = 'plume') => voix.libre(dire(qui, texte, { consigne: true }))
$('#reentendre').onclick = () => { const c = voix.consigne; if (c) { bulle(c.qui, c.texte); void voix.reentendre().then(() => bulle(null)) } }
let noir = 1, noirVise = 1, noirTenir: (() => void) | null = null
const fondu = (vers: number) => new Promise<void>((r) => { noirVise = vers; if (noir === vers) r(); else noirTenir = r })
/** Un battement de noir : ce qui change dessous ne se voit pas bouger (Barnabé se lève, se rassoit). */
async function couper(f: () => void): Promise<void> { await fondu(1); f(); await fondu(0) }

// ─── La vie ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const viePlume = new Vivant(plume, { graine: 5 })
const vieBarnabe = new Vivant(barnabe, { graine: 17, repertoire: [{ nom: 'hausser', poids: 0.4 }], calme: 9 })
const vieReve = { gisele: new Vivant(gisele, { graine: 7, repertoire: [] }), rosalie: new Vivant(rosalie, { graine: 9, repertoire: [] }) }
const humeur = { plume: { content: 0.6 } as Record<string, number>, barnabe: { triste: 0.1 } as Record<string, number> }
const tete = (b: Personnage) => b.versMonde(b.position('head'))
let regardPlume: () => Vector3 = () => milieu(tableau)
const milieu = (o: typeof tableau) => o.racine.localToWorld(new Vector3(0, 1.1, 0.05))
let trajet: { s: Sautiller; t: number; tenir: () => void } | null = null
let lacet = CHEZ.lacet, versLacet = CHEZ.lacet
const sauterPar = (points: Vector3[], f: FormeSaut, pause: number) => new Promise<void>((tenir) => { trajet = { s: new Sautiller([plume.racine.position.clone(), ...points], f, pause, viePlume), t: 0, tenir } })
const sautiller = (...points: Vector3[]) => sauterPar(points, PETIT, 0.08)
/** Barnabé debout (il aide à pousser), ou assis dans son fauteuil. */
const FAUTEUIL = { assise: barnabe.assise, pos: barnabe.racine.position.clone(), lacet: barnabe.racine.rotation.y }
const BEQUILLE = { pos: bequille.racine.position.clone(), q: bequille.racine.quaternion.clone() }
let debout = false
function lever(oui: boolean, ou: { en: number[]; lacet: number } = place('pousser.barnabe')): void {
  debout = oui
  barnabe.assise = oui ? null : FAUTEUIL.assise
  barnabe.racine.position.copy(oui ? new Vector3(ou.en[0], 0, ou.en[1]) : FAUTEUIL.pos)
  barnabe.racine.rotation.y = oui ? ou.lacet : FAUTEUIL.lacet
  barnabe.poserPieds({})
  poussee = null
  rangerLaBequille()
}
function rangerLaBequille(): void { bequille.racine.position.copy(BEQUILLE.pos); bequille.racine.quaternion.copy(BEQUILLE.q) }

// ─── Pousser (src/pousser.ts) : chaque toucher fait glisser le meuble d'un tiers ───
const DEMI = 0.252, MEUBLE0 = meuble.position.z
let poussee: { k: number; vise: number; aide: number; barnabe: number } | null = null
let tireSurLaPlanche = 0
function posePousser(dt: number): void {
  if (!poussee) return
  poussee.k += Math.sign(poussee.vise - poussee.k) * Math.min(Math.abs(poussee.vise - poussee.k), dt / 0.4)
  const face = meuble.position.z - DEMI, fait = meuble.position.z - MEUBLE0, k = entre(poussee.k, 0, 1)
  const z = face - reculPourPousser(plume)
  plume.racine.position.set(place('pousser.plume').en[0], 0.05 * entre(0.17 - Math.abs(z - 2.31), 0, 0.07), z)      // elle enjambe le bord de terre
  plume.racine.rotation.y = lacet = versLacet = 0
  pousser(plume, { face: new Vector3(plume.racine.position.x, 0.44, face), vers: new Vector3(0, 0, 1), ecart: 0.24, fait, k })
  if (!poussee.aide) return
  poussee.aide = Math.min(1, poussee.aide + dt / 0.6)
  barnabe.racine.position.z = poussee.barnabe + fait
  petitsPas(barnabe, fait, k)
  pousserDeLaBequille(barnabe, bequille, { cible: new Vector3(meuble.position.x + 0.18, 0.09, face), k: poussee.aide * k, elan: poste.immobile ? 1 : 0.2, repos: BEQUILLE })
}

// ─── « Plume imagine » : quelqu'un d'autre dans le trou ───
type Reve = 'gisele' | 'rosalie' | 'flute'
let reve: { qui: Reve; t: number } | null = null
const TROU = new Vector3(-1.35, 0, 2.655)
const LAINE = (() => {
  const g = new Mesh(new SphereGeometry(0.05, 18, 14), new MeshStandardMaterial({ color: '#7E57A8', roughness: 0.95 }))
  for (const [a, b] of [[0, 0], [1.1, 0.4], [0.5, 1.4], [-0.9, 0.9]]) {
    const f = new Mesh(new TorusGeometry(0.0505, 0.004, 6, 28), new MeshStandardMaterial({ color: '#9A78C2', roughness: 0.95 }))
    f.rotation.set(a, b, 0)
    g.add(f)
  }
  g.visible = false
  R.monde.add(g)
  return g
})()
function poseReve(dt: number): void {
  if (!reve) return
  reve.t += dt
  const t = reve.t, tire = Math.sin(t * 9) * Math.max(0, Math.sin(t * 1.6))         // elle se débat, par à-coups
  if (reve.qui === 'flute') {
    // La boule à piquants roule vers le trou, s'y coince, gigote.
    const h = M('herisson').racine, u = Math.min(1, t / 1.6)
    h.position.set(TROU.x + 0.05 + 0.75 * (1 - u), -0.06 * u + 0.02 * Math.abs(tire) * u, TROU.z)
    h.rotation.set(tire * 0.12 * u, Math.PI / 2 + tire * 0.1, 6 * (1 - u) + tire * 0.1 * u)
    h.scale.setScalar(2.2)
    return
  }
  const b = reve.qui === 'gisele' ? gisele : rosalie, v = vieReve[reve.qui]
  v.image(dt)
  b.racine.position.copy(TROU).setY(-b.fiche.taille * (reve.qui === 'gisele' ? 0.36 : 0.42) + 0.02 * Math.abs(tire))
  b.racine.rotation.set(0, Math.PI / 2 + tire * 0.08, tire * 0.05)
  vivre(b, v, { t: horloge, regard: new Vector3(0.6, 0.9, 2.7), humeur: { surpris: 0.7 } })
  b.racine.updateMatrixWorld(true)
  const haut = b.versMonde(b.position('head')).add(new Vector3(0, b.fiche.taille * (reve.qui === 'gisele' ? 0.31 : 0.22), 0))
  if (reve.qui === 'gisele') { LAINE.position.copy(haut); LAINE.rotation.x = tire * 0.3 } else { M('tarte').racine.position.copy(haut); M('tarte').racine.rotation.z = 0.12 + tire * 0.08 }
}
async function imaginer(qui: Reve, dit: () => Promise<void>): Promise<void> {
  const avant = vue
  await couper(() => {
    void voir('reve', 0)
    $('#nuage').hidden = false
    plume.racine.visible = false
    reve = { qui, t: 0 }
    gisele.racine.visible = LAINE.visible = qui === 'gisele'
    rosalie.racine.visible = M('tarte').racine.visible = qui === 'rosalie'
    M('herisson').racine.visible = qui === 'flute'
  })
  await attendre(0.8)
  await dit()
  await attendre(0.6)
  await couper(() => {
    reve = null
    for (const m of [gisele.racine, rosalie.racine, LAINE, M('tarte').racine, M('herisson').racine]) m.visible = false
    $('#nuage').hidden = true
    plume.racine.visible = true
    void voir(avant, 0)
  })
}

// ─── Le trou, le secret, Margot à la fenêtre (tableau 9, lot JE4) ───
const FOND = TROU.clone().setY(-1.0), BORD = new Vector3(place('descendre').en[0], 0, place('descendre').en[1]), OREILLE = new Vector3(-0.22, 0, 0.86), CONTOUR = new Vector3(-0.45, 0, 2.2)
const versTrou = Math.atan2(TROU.x - BORD.x, TROU.z - BORD.z)
/** Le trou est juste à sa taille : elle y tombe tout droit. */
const DANS_LE_TROU: FormeSaut = { ...GRAND, vol: 0.75, aplomb: true }
/** Plume s'approche du trou et saute dedans ; l'écran finit noir. */
async function descendre(): Promise<void> {
  void voir('trou', 1.2)
  await sautiller(...(plume.racine.position.distanceTo(OREILLE) < 0.3 ? [CONTOUR] : []), BORD)
  versLacet = versTrou
  await attendre(0.3)
  await sauterPar([FOND], DANS_LE_TROU, 0.06)
}
/** Margot : les battants s'ouvrent, elle passe la tête (posée sur l'appui, dehors) et y reste. */
const DEHORS = new Vector3(-2.5, 0.8, -0.35), A_LA_FENETRE = new Vector3(-1.86, 0.56, -0.35)
const battants = ['fenetre.g', 'fenetre.d'].map((id) => poses.find((p) => p.d.id === id)!)
const ECHELLE = plume.racine.scale.x
const vieMargot = new Vivant(margot, { graine: 11, repertoire: [] })
const vol = new EnVol(margot, vieMargot)
vol.passages = [{ centre: new Vector3(-1.9, 0.8, -0.35), rayon: 0.7 }]
let ouverture = 0, ouvrirVers = 0
async function margotArrive(): Promise<void> {
  ouvrirVers = 1.62                                                            // grands ouverts : le bec se voit entre les deux
  void voir('fenetre', 1.6)
  regardPlume = () => tete(margot)
  versLacet = Math.atan2(A_LA_FENETRE.x - plume.racine.position.x, A_LA_FENETRE.z - plume.racine.position.z)
  margot.racine.visible = true
  margot.racine.position.copy(DEHORS)
  vol.lacet = Math.PI / 2
  await vol.vers([DEHORS, A_LA_FENETRE], 0.8)
  vol.poser()
  margot.racine.position.copy(A_LA_FENETRE)
  margot.racine.rotation.set(0.42, Math.PI / 2 - 0.1, 0)                        // penchée : la tête dedans, les pattes dehors
  await attendre(0.4)
}
async function margotSEnVa(): Promise<void> {
  if (!margot.racine.visible) return
  await vol.vers([A_LA_FENETRE, DEHORS], 1.4)
  vol.poser()
  margot.racine.visible = false
  ouvrirVers = 0
}
/** « De la terre plein les plumes » : elle se secoue, des miettes tombent autour d'elle. */
const TERRE = new MeshStandardMaterial({ color: hexton('terre', 1.2), roughness: 1, flatShading: true })
const miettes = Array.from({ length: 14 }, (_, i) => { const o = new Mesh(new DodecahedronGeometry(0.009 + (i % 3) * 0.004, 0), TERRE); o.visible = false; R.monde.add(o); return { o, v: new Vector3() } })
let chuchote = false
async function remonter(): Promise<void> {
  plume.racine.position.copy(FOND)
  lacet = versLacet = Math.PI / 2
  await voir('trou', 0)
  await fondu(0)
  await sauterPar([BORD], DANS_LE_TROU, 0.06)
  miettes.forEach((m, i) => { const a = i * 2.4; m.o.visible = true; m.o.position.set(BORD.x + Math.cos(a) * 0.1, 0.25 + (i % 5) * 0.06, BORD.z + Math.sin(a) * 0.1); m.v.set(Math.cos(a) * 0.5, 0.5 + (i % 4) * 0.2, Math.sin(a) * 0.5) })
  void viePlume.jouer('sursauter')
  await attendre(1.1)
  void voir('oreille', 2.0)
  await sautiller(CONTOUR, OREILLE)
  regardPlume = () => tete(barnabe)
  versLacet = -2.35
  chuchote = true                                                              // on voit son bec bouger, on n'entend rien
  await attendre(2.4)
  chuchote = false
}
function image9(dt: number): void {
  ouverture += (ouvrirVers - ouverture) * Math.min(1, dt * 5)
  battants.forEach((b, i) => { b.o.racine.rotation.y = (b.d.lacet ?? 0) + (i ? -ouverture : ouverture) })
  for (const m of miettes) { if (!m.o.visible) continue; m.v.y -= 6 * dt; m.o.position.addScaledVector(m.v, dt); if (m.o.position.y < 0.012) { m.o.position.y = 0.012; m.v.set(0, 0, 0) } }
  if (!margot.racine.visible) return
  vol.image(dt)
  vieMargot.image(dt)
  vivre(margot, vieMargot, { t: horloge, regard: tete(plume), ecoute: !!voix.parle && voix.parle.qui !== 'margot', humeur: { content: 0.8 }, bouche: voix.bouche('margot') })
}

// ─── Ce qu'on touche ─────────────────────────────────────────────────────────────────────────────────────────────────
const rayon = new Raycaster()
let main: { ouvert: (nom: string) => boolean; tenir: (nom: string) => void } | null = null
preterOuverture(() => !!main)
/** Attend que l'enfant touche une chose permise (ou un bouton écrit de `boutons`) ; rend son nom. */
function toucher(permis: (nom: string) => boolean, boutons: Option[] = [], relances: string[] = []): Promise<string> {
  return new Promise<string>((ok) => {
    const p = new Promise<string>((tenir) => {
      main = { ouvert: permis, tenir: (nom) => { main = null; $('#reculer').hidden = true; cacherBoutons(); tenir(nom) } }
      // « Reculer » se range en haut à droite : en bas, il couvrirait la tablette du tableau.
      const bas = boutons.filter((b) => b.id !== 'reculer')
      $('#reculer').hidden = bas.length === boutons.length
      if (bas.length) void montrerBoutons(bas).then((id) => { if (id) { main = null; $('#reculer').hidden = true; tenir(id) } })
      donnerLaMain((r) => { const nom = sous(r as Raycaster); return nom && permis(nom) ? () => choisir(nom) : null })
    })
    relancer(p, relances.map((texte, i) => ({ apres: (VITE > 1 ? 0.4 : 1) * DELAIS[i], dire: () => dire('plume', texte) })), () => !!voix.parle || !$('#lecture-pres').hidden || !!trajet)
    void p.then(ok)
  })
}
function choisir(nom: string): void {
  if (!main?.ouvert(nom)) return
  signalerAgi()
  noter(`l'enfant touche : ${nom}`)
  main.tenir(nom)
}
/** Ce qui est sous le rayon. De loin, un papier épinglé est sa case ; les papiers se touchent un à un de près. */
function sous(r: Raycaster): string | null {
  if (r.intersectObject(zoneLoupe).length && vue !== 'comparer') return 'loupe'
  const p = P.sous(r)
  if (p && vue !== 'large') return `papier.${p.id}`
  const z = P.zone(r)
  if (z) return z.nom
  return poste.toucher(r)
}
const versRayon = (x: number, y: number) => {
  viserDuDoigt(rayon, canvas, R.camera, x, y)
}
let appui: { x: number; y: number } | null = null
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { versRayon(e.clientX, e.clientY); const nom = main && sous(rayon); canvas.style.cursor = nom && main!.ouvert(nom) ? 'pointer' : '' } })
canvas.addEventListener('pointerup', (e) => {
  const a = appui
  appui = null
  if (!a || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 12 || !$('#lecture-pres').hidden) return
  versRayon(e.clientX, e.clientY)
  if (cmp.toucher(rayon)) return
  const nom = sous(rayon)
  if (nom) choisir(nom)
})

// ─── Le moteur ───────────────────────────────────────────────────────────────────────────────────────────────────────
const NUIT: Enquete = {
  voie: (Object.keys(VOIES) as VoieNuit[]).find((v) => VOIES[v] === (params.get('voie') ?? souvenirs.voie())) ?? 'A',
  alpage: souvenirs.bilan('alpage') ?? 'protege', observatoire: souvenirs.bilan('observatoire') ?? 'protege',
  pomme: params.get('pomme') !== '0', poeme: ENCHAINE ? souvenirs.lire().indices.includes('indice.poeme-bleu') : params.get('poeme') !== '0',
}
/** `#etape=ranger` (essai, 25/12) : tous les indices de l'enquête à ranger dans les trois cases, dans l'ordre de l'histoire, quelques-uns
 *  à la fois sur la tablette. Ce que l'enfant n'a jamais tout ensemble : pour juger le classement (page des indices). */
const RANGER = params.get('etape') === 'ranger', PAR_FOIS = 3
const DANS_L_ORDRE = ['encre-violette', 'grosses-lettres', 'odeur-de-mure', 'tache-violette', 'porte-fermee', 'poeme-bleu', 'laine-violette', 'lettres-attachees', 'berenice-etoiles', 'merci-pour-la-nuit', 'terre-fraiche', 'regle-des-gardiens', 'derniere-gardienne', 'patte-violette', 'clochette']
const encoreARanger = [...DANS_L_ORDRE]
const quelquesUns = (e: Etat): Etat => ({ ...e, sait: [...e.sait, ...encoreARanger.splice(0, PAR_FOIS).map((i) => `indice.${i}`)] })
const aRanger = (e: Etat): Etat => quelquesUns({
  ...e,
  faits: { ...e.faits, ...Object.fromEntries(DANS_L_ORDRE.map((i) => [`enquete.pose.${i}`, false])) },
  joues: Object.fromEntries(Object.entries(e.joues).filter(([m]) => !m.startsWith('au-tableau.'))),
  sait: e.sait.filter((i) => !DANS_L_ORDRE.includes(i.slice(7))),
})
/** Où l'enfant en est : le début du matin, le milieu de l'enquête (il revient d'une visite), ou le matin du nom. */
function partieDeDepart(): Etat {
  const s = souvenirs.lire(), etape = params.get('etape')
  if (RANGER) return aRanger(partieDuMystere(NUIT, 'indices'))
  if (etape === 'nom' || (ENCHAINE && s.faits['guet.fait'])) return matinALaPoste(NUIT, 'le-matin-du-nom')
  if (ENCHAINE && s.indices.includes('indice.merci-pour-la-nuit')) return partieDuMystere(NUIT, 'matin')
  return matinALaPoste(NUIT, 'trois-pistes')
}
let DEPART = partieDeDepart()
let etat: Etat = accorder(souvenirs.reposer(H, DEPART))
let attente: Attente | null = null
const vrai = (c: Condition) => evalCondition(H, etat, ctx, c)
const proposes = () => listActions(H, etat, ctx)
const moment = (id: string): Action | undefined => proposes().find((a) => a.type === 'jouer' && a.moment === id)
const sait = (i: string) => etat.sait.includes(`indice.${i}`)
const ecarte: Record<Suspect, () => boolean> = { gisele: () => sait('gisele-ecartee'), flute: () => sait('poeme-ecarte'), rosalie: () => sait('rosalie-ecartee'), berenice: () => false }

/** Met l'image d'accord avec le moteur : meuble, planche, papiers, portraits. Rend vrai si un papier neuf attend. */
function accorderLImage(vite = false): boolean {
  poste.pousser(etat.faits['meuble.pousse'] ? POUSSEES : 0, vite)
  poste.planche(etat.faits['trappe.ouverte'] ? 'ouverte' : 'fermee', vite)
  let neuf = false
  for (const [indice, { question }] of Object.entries(INDICES)) {
    const id = cle(indice), o = M(`papier.${id}`), e = ECRITS[id]
    o.racine.visible = etat.sait.includes(indice)
    if (!o.racine.visible) continue
    let p = P.de(id)
    if (!p) p = P.ajouter(id, o, e ? texteDe(e.defi) : TEXTES.cartes[id as Carte], e?.style ?? CARTON, 'cache', e ? 5 : 3)
    if (p.ou.startsWith('indice.')) continue                                         // déjà sous un portrait
    if (etat.faits[`enquete.pose.${id}`] === true) { if (!p.ou.startsWith(question)) P.envoyer(p, P.libre(question)!, vite) }
    else if (!p.ou.startsWith('tablette')) { P.envoyer(p, P.libre('tablette')!, vite); neuf = true }
  }
  for (const s of SUSPECTS) poste.ecarter(s, ecarte[s](), vite)
  if (vite) for (const p of P.liste) p.t = 1
  return neuf
}
const quiAttend = () => P.liste.filter((p) => p.o.racine.visible && p.ou.startsWith('tablette'))

/** Déroule ce qui est en cours. `reponses` : ce que l'enfant a déjà touché, pour les gestes et les choix qui viennent. */
async function derouler(n: number, reponses: string[] = []): Promise<void> {
  while ((attente = waiting(H, etat, ctx))) {
    const pas = attente.pas, id = attente.moment.id
    if (pas.t === 'dit' && reponses.length && attente.moment.pas[attente.rang + 1]?.t === 'choix') {
      // L'enfant a déjà répondu, au bouton écrit : on ne pose plus la question.
    } else if (pas.t === 'dit') {
      // Bien deviné : Barnabé le dit chez lui, puis le trou est là, à toucher.
      if (id === 'bien-devine') await voir(pas.qui === 'barnabe' ? 'barnabe' : 'large', pas.qui === 'barnabe' ? 0 : 1.1)
      // Margot à la fenêtre : on voit celle qui parle.
      if (margot.racine.visible) { void voir(pas.qui === 'plume' ? 'oreille' : 'fenetre', 1.0); if (pas.qui === 'plume') void viePlume.jouer('oui', 0.7) }
      const dit = dire(pas.qui, pas.texte, { consigne: pas.consigne })
      // Margot demande : le bouton est déjà là, l'enfant n'attend pas la fin de sa phrase.
      if ((mainApres(H, etat, ctx) || id === 'margot-veut-savoir') && !reponses.length) voix.libre(dit)
      else await dit
    } else if (pas.t === 'temps') await jouerTemps(id, pas.montre)
    else if (pas.t === 'geste') {
      const r = reponses.shift() ?? (await jouerGeste(n, attente, pas))
      encore(n)
      const issue = pas.issues.find((x) => x.id === r)
      noter(`${id} : « ${r} »${issue?.aide ? ' (aide)' : ''}`)
      const rang = attente.aides
      etat = step(H, etat, ctx, r)
      // L'aide de la loupe change à chaque fois (COMPARER) ; les autres viennent de l'issue.
      if (issue?.dit) await dire(issue.dit.qui, issue.aide && id.startsWith('comparer.') ? COMPARER.aides[Math.min(rang, COMPARER.aides.length - 1)] : issue.dit.texte)
      encore(n)
      continue
    } else if (pas.t === 'choix') {
      const permis = pas.options.filter((o) => attente!.reponses.includes(o.id))
      const r = reponses.shift() ?? (await toucher(() => false, permis.map((o) => ({ id: o.id, texte: o.bouton! })), permis.length > 1 ? [permis.map((o) => o.bouton).join(' ? Ou : ') + ' ?'] : [but(), but()]))
      encore(n)
      etat = step(H, etat, ctx, r)
      continue
    }
    encore(n)
    etat = step(H, etat, ctx)
  }
}

/** Les temps joués en image. */
async function jouerTemps(id: string, montre: string): Promise<void> {
  noter(`(${montre})`)
  if (id === 'trois-pistes') { await voir('barnabe', 0); await fondu(0); await attendre(0.6) }
  else if (id === 'le-dire-a-barnabe') await remonter()
  else if (id === 'margot-veut-savoir') await margotArrive()
  else if (id === 'et-celui-la') {
    void margotSEnVa()
    regardPlume = () => milieu(tableau)
    await voir('poeme', 1.8)
    await attendre(1.6)
    await voir('oreille', 1.8)
  } else if (montre.startsWith('Barnabé glisse sa béquille')) { if (poussee) poussee.aide = 0.01; await attendre(0.9) }
  else if (montre.startsWith('Barnabé tire sur la planche')) {
    tireSurLaPlanche = 2.2
    await attendre(2.3)
  } else if (id.startsWith('deviner.') && id !== 'deviner.berenice') {
    // La scène et la réplique de Plume vont ensemble : on la joue ici, dans son nuage.
    const suivant = attente!.moment.pas[attente!.rang + 1] as Extract<Pas, { t: 'dit' }>
    await imaginer(id.slice(8) as Reve, () => dire(suivant.qui, suivant.texte))
    etat = step(H, etat, ctx)
  } else if (id === 'deviner.berenice') { await voir('suspects', 0.7); await attendre(0.4) }
}

/** Les gestes qui attendent l'enfant ; rend l'issue. */
async function jouerGeste(n: number, a: Attente, pas: Extract<Pas, { t: 'geste' }>): Promise<string> {
  if (pas.sur === 'vieux-meuble') {
    await toucher((x) => x === 'meuble', [], Array(2).fill(poste.etat.pousse ? 'Touche encore le meuble : je pousse !' : 'Touche le vieux meuble : je le pousse !'))
    encore(n)
    poussee ??= { k: 0, vise: 1, aide: 0, barnabe: barnabe.racine.position.z }
    poussee.vise = 1
    await attendre(0.45)
    poste.pousser(poste.etat.pousse + 1)
    while (!poste.immobile) { await attendre(0.05); encore(n) }
    await attendre(0.25)
    if (poste.etat.pousse >= POUSSEES) await decouvrir()
    return 'pousse'
  }
  if (pas.sur === 'loupe') {
    let r = ''
    // Le moteur juge, aide par aide : on rend la main au moteur à chaque réponse.
    await cmp.demander({
      boutons: (Object.entries(COMPARER.boutons) as [string, string][]).map(([id, texte]) => ({ id, texte })) as [Option, Option],
      juger: (id) => { r = id; return true }, aides: [],
      relances: DELAIS.map((apres) => ({ apres, dire: () => dire('plume', COMPARER.relance) })), occupe: () => !!voix.parle,
    })
    cmp.regarder(null)
    return r
  }
  if (pas.sur === 'panneau-des-suspects') return choisirUnIndice(n, a)
  // Une case qui n'était pas la bonne : le papier est toujours tenu.
  const x = await toucher((z) => /^(case\.|piste\.|papier\.)/.test(z), [], [TEXTES.papierTenu, TEXTES.papierTenu])
  return caseDe(x)
}
/** La case d'une chose touchée au tableau (un titre, un papier qui la couvre). */
const caseDe = (x: string) => (x.startsWith('papier.') ? P.de(x.slice(7))!.ou : x.slice(x.indexOf('.') + 1)).split('.')[0]

/** Le meuble est contre l'autre mur : la planche et la terre se voient ; Barnabé, sans sa béquille, vient tirer dessus. */
async function decouvrir(): Promise<void> {
  await couper(() => {
    lever(true, { en: [-1.12, 2.0], lacet: 0.1 })
    plume.racine.position.copy(CHEZ.pos).setX(-0.62)
    lacet = versLacet = 0
    regardPlume = () => poste.ou('planche')!
    void voir('planche', 0)
  })
}

// ─── Comparer deux papiers (src/comparer.ts) ───
/** `avec` : un papier déjà posé (Barnabé vient de dire « Relis son mot »). */
async function comparerDesPapiers(n: number, avec?: string): Promise<void> {
  // Les papiers écrits descendent sur la tablette, à leur taille ; les autres s'effacent.
  const ecrits = P.liste.filter((p) => ECRITS[p.id] && p.o.racine.visible), avant = new Map(P.liste.map((p) => [p, p.ou]))
  for (const p of P.liste) if (!ecrits.includes(p)) { p.ou = 'cache'; p.o.racine.visible = false }
  for (const p of ecrits) p.ou = 'cache'
  ecrits.forEach((p, i) => P.envoyer(p, `tablette.${i + 1}`))
  await voir('comparer')
  encore(n)
  const pris: Papier[] = []
  const prendre = async (p: Papier) => {
    pris.push(p)
    const e = ECRITS[p.id], place = p.ou
    P.liste.forEach((x) => (x.t = 1))
    p.ou = `pris.${place}`
    await cmp.poser(ecritAComparer(R.renderer, p.o, 'texte', texteDe(e.defi), e.style))
  }
  const rendre = async (p: Papier) => { pris.splice(pris.indexOf(p), 1); await cmp.reprendre(p.o.id, VUES.comparer); p.ou = p.ou.replace('pris.', '') }
  try {
    if (avec && ecrits.some((p) => p.id === avec)) await prendre(P.de(avec)!)
    let dit: string = pris.length ? COMPARER.encore : COMPARER.choisir
    for (;;) {
      consigne(dit)
      const x = await toucher((z) => z.startsWith('papier.') && !pris.some((p) => 'papier.' + p.id === z), [{ id: 'reculer', texte: TEXTES.boutons.reculer }], [dit, dit])
      encore(n)
      if (x === 'reculer') break
      await prendre(P.de(x.slice(7))!)
      encore(n)
      if (pris.length < 2) { dit = COMPARER.encore; continue }
      const violettes = pris.filter((p) => ECRITS[p.id].defi.startsWith('lettre-violette')).length
      const quoi = violettes === 2 ? 'lettres-violettes' : violettes ? (pris.some((p) => p.id === 'poeme-bleu') ? 'poeme' : 'gisele') : null
      if (!quoi) { await rendre(pris[1]); dit = TEXTES.prendreLaLettre; continue }
      const a = moment(`comparer.${quoi}`), relire = moment(quoi === 'poeme' ? 'relire.flute' : 'relire.gisele')
      if (a) { etat = begin(H, etat, ctx, a); await derouler(n) }
      else if (quoi !== 'lettres-violettes' && relire) { etat = begin(H, etat, ctx, relire); await derouler(n) }
      else await dire('plume', COMPARER.fin[quoi === 'lettres-violettes' ? 'la-meme' : 'pas-la-meme'])
      break
    }
  } finally {
    if (n === partie) {
      while (pris.length) await rendre(pris[0])
      for (const p of P.liste) { p.o.racine.visible = true; p.t = 1; const ou = avant.get(p)!; if (ecrits.includes(p)) P.envoyer(p, ou); else p.ou = ou }
    }
  }
}

// ─── Deviner : choisir un indice qui parle de Bérénice ───
async function choisirUnIndice(n: number, a: Attente): Promise<string> {
  await voir('suspects', 0.6)
  encore(n)
  // Les papiers des suspects déjà écartés ne sont plus en jeu.
  const hors = [...(sait('gisele-ecartee') ? ['laine-violette', 'lettres-attachees'] : []), ...(sait('poeme-ecarte') ? ['poeme-bleu'] : [])]
  const ids = a.reponses.filter((i) => !hors.includes(i)), boite = $('#cartes-indices')
  const colonnes = ids.length > 12 ? 5 : 4, table = document.createElement('div')
  table.className = 'ci-table'
  table.style.gridTemplateColumns = `repeat(${colonnes}, 1fr)`
  table.style.gridTemplateRows = `repeat(${Math.ceil(ids.length / colonnes)}, 1fr)`
  boite.replaceChildren(table)
  boite.hidden = false
  ecriteaux()
  const caler = () => { table.style.transform = `translateX(-50%) scale(${Math.min(innerWidth / 915, innerHeight / 412)})` }
  caler()
  addEventListener('resize', caler)
  for (const i of ids.sort((x, y) => x.localeCompare(y))) {
    const b = document.createElement('button')
    b.type = 'button'
    b.dataset.indice = i
    b.textContent = TEXTES.cartes[i as Carte]
    b.onclick = () => choisir(`indice.${i}`)
    table.append(b)
  }
  const but = BUTS_MYSTERE.find((b) => b.dit.cle.startsWith('MB12'))!.dit.texte
  const x = (await toucher((z) => z.startsWith('indice.'), [], [but, but])).slice(7)
  removeEventListener('resize', caler)
  boite.hidden = true
  ecriteaux()
  encore(n)
  if (!a.moment.pas.some((p) => p.t === 'geste' && p.issues.find((o) => o.id === x)?.aide)) await sousLePortrait(x)
  return x
}
const glisse: { p: Papier; de: Vector3; vers: Vector3; s: number; t: number }[] = []
/** L'indice choisi va sous le portrait de Bérénice. */
async function sousLePortrait(id: string, vite = false): Promise<void> {
  const p = P.de(id), k = 1 + P.liste.filter((x) => x.ou.startsWith('indice.')).length
  if (!p || k > 2) return
  p.o.racine.visible = true
  panneau.racine.attach(p.o.racine)
  p.ou = `indice.${k}`
  p.t = 1
  const c = new Vector3(...panneau.fiche.accroches!.find((x) => x.nom === `indice.berenice.${k}`)!.centre)
  glisse.push({ p, de: p.o.position.clone(), vers: c, s: 0.09 / (2 * p.large), t: vite ? 1 : 0 })
  if (!vite) await attendre(0.9)
}

// ─── L'enfant a la main ──────────────────────────────────────────────────────────────────────────────────────────────
const but = () => BUTS_MYSTERE.find((b) => (Array.isArray(b.lieu) ? b.lieu : [b.lieu]).includes(etat.lieu) && vrai(b.si))?.dit.texte ?? TEXTES.papierAttend
/** « On guette ce soir, ou on cherche encore ? » : dite AVEC les deux boutons, avant que l'enfant choisisse. */
const GUETTER_OU_CHERCHER = H.moments.find((m) => m.id === 'guetter-ce-soir')!.pas.find((p) => p.t === 'dit')!.texte
/** Une consigne du moteur vient d'être dite : on ne redit pas le but. */
let guide = false
async function jouer(n: number, a: Action, reponses: string[] = []): Promise<void> {
  etat = begin(H, etat, ctx, a)
  await derouler(n, reponses)
}
/** Une piste, un mot de Barnabé : le moment `id`, s'il se propose. */
const jouerMoment = async (n: number, id: string, reponses: string[] = []) => { const a = moment(id); if (a) { guide = true; await jouer(n, a, reponses) } return !!a }

type Vers = 'village' | 'guet' | 'horloge' | 'tunnel' | 'foret' | 'fete'
/** Le secret est gardé : l'enquête est finie. Il peut rester Pépin (par le passage de Mamie), ou son poème à porter. */
const enqueteFinie = () => (etat.joues['c-est-un-secret'] ?? 0) > 0
const pepinAttend = () => (etat.joues['et-celui-la'] ?? 0) > 0 && !etat.faits['pepin.rencontre']
const poemeAPorter = () => etat.faits['pepin.poeme'] !== 'aucun' && ['poeme-bleu', 'poeme-signe'].some((o) => etat.sacoche.includes(o))
/** « Va l'écouter, dans la forêt des Murmures » : le joueur de flûte proposé, sans avoir trouvé son poème. */
const fluteAEcouter = () => etat.faits['enquete.propose.flute'] === true && !sait('poeme-bleu') && !etat.faits['pepin.rencontre'] && !etat.faits['mystere.devine']
/** La fête : dès le lendemain du guet, même si l'on ne sait pas encore qui écrit (Barnabé le demande une fois, là-bas). */
const feteOuverte = () => etat.faits['guet.fait'] === true || enqueteFinie()
/** « Pas encore », a dit l'enfant à Barnabé devant le carnet de la fête (jouer.ts le note en revenant). */
const feteRemise = () => etat.faits['fete.etape'] === 'pas-encore'
const journeeFinie = () => enqueteFinie() && !pepinAttend() && !poemeAPorter()
const horlogeArretee = () => etat.faits['horloge.etat'] === 'arretee'
const consigneDuRetour = () => (horlogeArretee() ? TEXTES.horlogeOuFete : TEXTES.feteQuandTuVeux)
const journeeFetee = () => annexes.vu('fin:enquete')
async function libre(n: number): Promise<Vers> {
  const secret = moment('c-est-un-secret')
  if (secret) { await jouer(n, secret); void margotSEnVa() }
  if (journeeFinie() && !(feteRemise() && journeeFetee())) return 'fete'
  let neuf = accorderLImage() || quiAttend().length > 0, demande = false
  // Le matin du nom, on va droit aux portraits ; après, au trou ; sinon au tableau, s'il y a un papier à épingler.
  if (etat.faits['guet.fait'] && !etat.faits['mystere.devine']) await voir('suspects')
  else if (etat.faits['mystere.devine']) await voir('large')                     // le trou, bien en vue ; les papiers peuvent rester là
  else if (neuf || !['large', 'tableau', 'suspects'].includes(vue)) await voir(neuf ? 'tableau' : 'large')
  for (;;) {
    encore(n)
    garder(etat)
    const devine = etat.faits['mystere.devine'] === true, nom = etat.faits['guet.fait'] === true && !devine
    if (P.tenu) P.tenu = null
    const boutons: Option[] = vue !== 'large' ? [{ id: 'reculer', texte: TEXTES.boutons.reculer }] : [
      ...(moment('guetter-ce-soir') && !etat.faits['guet.fait'] ? [{ id: 'guetter', texte: 'Guetter ce soir' }] : []),
      ...((!devine && (!sait('rosalie-ecartee') || !sait('regle-des-gardiens'))) || poemeAPorter() ? [{ id: 'village', texte: TEXTES.boutons.village }] : []),
      ...(fluteAEcouter() ? [{ id: 'foret', texte: TEXTES.boutons.foret }] : []),
      ...(feteOuverte() ? [{ id: 'fete', texte: TEXTES.boutons.fete }] : []),
      ...(moment('enquete-ou-horloge') || (journeeFinie() && horlogeArretee()) ? [{ id: 'horloge', texte: 'Aller voir l’horloge' }] : []),
    ]
    // Les deux boutons viennent d'apparaître : la question se pose, même juste après une piste ou « Reculer ».
    const guetterOuChercher = ['guetter', 'village'].every((id) => boutons.some((b) => b.id === id))
    if (guetterOuChercher && !demande) { demande = true; consigne(GUETTER_OU_CHERCHER) }
    else if (!guide) consigne(vue === 'tableau' && quiAttend().length ? TEXTES.papierAttend : journeeFinie() ? consigneDuRetour() : but())
    guide = false
    const rappel = journeeFinie() ? consigneDuRetour() : pepinAttend() ? TEXTES.parLeTrou : !devine && quiAttend().length ? TEXTES.papierAttend : guetterOuChercher ? GUETTER_OU_CHERCHER : but()
    const x = await toucher(() => true, boutons, [journeeFinie() || (vue === 'tableau' && !devine) ? rappel : but(), rappel])
    encore(n)
    if (x === 'reculer') { await voir('large'); guide = true; continue }
    if (x === 'guetter') { await jouerMoment(n, 'guetter-ce-soir', ['guetter']); return 'guet' }
    if (x === 'horloge') { await jouerMoment(n, 'enquete-ou-horloge', ['horloge']); return 'horloge' }
    if (x === 'fete') return 'fete'
    if (x === 'foret') return 'foret'
    if (x === 'village') {
      if (!enqueteFinie()) await dire('plume', TEXTES.partirAuVillage)
      etat = begin(H, etat, ctx, proposes().find((a) => a.type === 'aller' && a.vers === 'village.place')!)
      return 'village'
    }
    if (devine) { if (x !== 'planche') continue; voix.couper(); await descendre(); return 'tunnel' }
    if (x.startsWith('papier.')) await prendreUnPapier(n, P.de(x.slice(7))!)
    else if (x === 'tablette' || (x.startsWith('case.') && vue === 'large' && quiAttend().length && !nom)) { if (vue !== 'tableau') await voir('tableau'); if (x !== 'tablette') await piste(n, caseDe(x)) }
    else if (x.startsWith('case.') || x.startsWith('piste.')) await piste(n, caseDe(x))
    else if (x === 'meuble') await leMeuble(n)
    else if (x === 'planche') { if (nom) await piste(n, 'comment'); else { await jouerMoment(n, 'guetter-ce-soir'); if (etat.faits['guet.prevu']) return 'guet' } }
    else if (x === 'loupe') { await comparerDesPapiers(n); await apresLaLoupe(n) }
    else if (x === 'ecartes' || /^(suspect|ecarte)\./.test(x)) await unPortrait(n, x)
    neuf = accorderLImage()
    if (neuf && !etat.faits['guet.fait']) await voir('tableau')
  }
}
async function piste(n: number, question: string): Promise<void> {
  await jouerMoment(n, `piste.${question}`)
  await voir('large')
}
async function apresLaLoupe(n: number): Promise<void> {
  encore(n)
  const nouveaux = SUSPECTS.filter((s) => ecarte[s]() && !poste.estEcarte(s))
  await voir(nouveaux.length ? 'suspects' : 'large')
  if (!nouveaux.length) return
  accorderLImage()
  await attendre(1.4)
  if (!etat.faits['guet.fait']) await voir('large')
}
/** Lire un papier ; un papier pas encore épinglé reste ensuite dans la main, et l'on touche sa case. */
async function prendreUnPapier(n: number, p: Papier): Promise<void> {
  await lire1(p)
  encore(n)
  guide = true
  if (!p.ou.startsWith('tablette')) return
  P.tenu = p
  consigne(TEXTES.papierTenu)
  const x = await toucher((z) => /^(case\.|piste\.|papier\.|tablette)/.test(z), [], [TEXTES.papierTenu, TEXTES.papierTenu])
  encore(n)
  if (x === 'tablette' || (x.startsWith('papier.') && P.de(x.slice(7))!.ou.startsWith('tablette'))) { P.tenu = null; guide = false; return }
  await jouer(n, moment(`au-tableau.${p.id}`)!, [caseDe(x)])
  P.tenu = null
  accorderLImage()
  await attendre(0.9)
  if (RANGER && !quiAttend().length && encoreARanger.length) { etat = quelquesUns(etat); accorderLImage() }
  if (!quiAttend().length) { guide = false; await voir('large') } else guide = false
}
let luTenir: (() => void) | null = null
$('#j-ai-lu').onclick = () => { signalerAgi(); luTenir?.() }
async function lire1(p: Papier): Promise<void> {
  $('#titres').hidden = true
  rangerLaBulle()
  await lecture.approcher(p.o, 'texte', p.texte, p.style)
  await new Promise<void>((ok) => { luTenir = ok; donnerLaMain() })
  luTenir = null
  await lecture.revenir()
  ecriteaux()
}
async function leMeuble(n: number): Promise<void> {
  if (!moment('pousser-le-meuble')) return
  await couper(() => { lever(true); void voir('meuble', 0) })
  const p = place('pousser.plume')
  regardPlume = () => tete(barnabe)
  versLacet = 0
  void sautiller(new Vector3(p.en[0], 0, MEUBLE0 - DEMI - reculPourPousser(plume)))
  await jouerMoment(n, 'pousser-le-meuble')
  await couper(() => { lever(false); plume.racine.position.copy(CHEZ.pos); lacet = versLacet = CHEZ.lacet; regardPlume = () => milieu(tableau); void voir('large', 0) })
  guide = false                                                                 // « Épingle ta trouvaille » : la page dit ensuite comment
}
async function unPortrait(n: number, x: string): Promise<void> {
  if (!etat.faits['guet.fait']) return void (await jouerMoment(n, 'pas-encore-de-nom'))
  // De loin, on s'approche d'abord : les noms se lisent.
  if (vue !== 'suspects') { await voir('suspects'); return }
  const s = x.split('.')[1] as Suspect | undefined
  if (!s) return
  if (s === 'berenice') {
    if (moment('deviner.berenice')) await jouerMoment(n, 'deviner.berenice')
    while (moment('un-indice-pour-berenice')) await jouerMoment(n, 'un-indice-pour-berenice')
    return
  }
  if (await jouerMoment(n, `relire.${s}`)) return
  await jouerMoment(n, `deviner.${s}`)
  const mot = { gisele: 'lettres-attachees', flute: 'poeme-bleu', rosalie: '' }[s]
  if (mot && sait(mot)) { await comparerDesPapiers(n, mot); await apresLaLoupe(n); await voir('suspects') }
  else await voir('large')                                                      // « Va relire son carnet » : le bouton du village
}

// ─── Une partie ──────────────────────────────────────────────────────────────────────────────────────────────────────
async function carton(texte: string, fin = false): Promise<void> {
  $('#carton-texte').textContent = texte
  $('#encore').hidden = !fin
  $('#carton').hidden = false
  if (fin) return
  await attendre(4.5)
}
async function commencer(reprise: Awaited<ReturnType<typeof depart>> = null, depuis?: Etat): Promise<void> {
  const n = ++partie
  voix.couper()
  cacherBoutons()
  main = null
  $('#reculer').hidden = true
  attentes.liberer()
  $('#carton').hidden = $('#cartes-indices').hidden = $('#lecture-pres').hidden = $('#nuage').hidden = true
  if (depuis) { DEPART = depuis; etat = depuis }
  etat = relireEtat(H, reprise) ?? etat
  if (reprise) etat = lHorlogeAussi(etat)
  if (etat.lieu !== 'village.poste' && !etat.enCours) etat = begin(H, etat, ctx, { type: 'aller', vers: 'village.poste' })
  noter(`la partie commence : ${etat.enCours?.moment ?? 'l’enquête reprend'}`)
  try {
    for (;;) {
      if (debout) lever(false)
      accorderLImage(true)
      noir = noirVise = 1
      guide = false
      plume.racine.position.copy(CHEZ.pos)
      lacet = versLacet = CHEZ.lacet
      void voir('barnabe', 0)
      if (etat.enCours) guide = true
      if (!['trois-pistes', 'le-dire-a-barnabe'].includes(etat.enCours?.moment ?? '')) void fondu(0)
      await derouler(n)
      const vers = await libre(n)
      if (vers === 'fete' && journeeFinie() && !journeeFetee()) { voix.couper(); await finDeJournee({ jour: 'enquete', etat, dire: (q, t) => voix.dire(q, t), vite: VITE > 1, muet: params.has('muet') }); encore(n) }
      await fondu(1)
      if (ENCHAINE) {
        // Le premier pas du tableau d'après se fait ici : il commence au pied du trou, ou à l'entrée de la forêt.
        if (vers === 'tunnel') etat = begin(H, etat, ctx, { type: 'aller', vers: 'village.sous-la-poste' })
        else if (vers === 'foret') etat = begin(H, aller(etat, 'foret.lisiere'), ctx, { type: 'aller', vers: 'foret.murmures' })
        souvenirs.retenir(H, DEPART, etat)
        return signalerFin({ vers }, etat)
      }
      if (vers === 'fete') return void (await carton(TEXTES.cartons.fin, true))
      const EN_COULISSE: Record<Exclude<Vers, 'fete'>, (e: Etat) => Etat> = { guet: laNuitDeGuet, village: lesVisites, horloge: (e) => aller(e, 'village.poste'), tunnel: laDescente, foret: chezPepin }
      const [joue] = await Promise.all([new Promise<Etat>((ok) => setTimeout(() => ok(EN_COULISSE[vers](etat)), 50)), carton(TEXTES.cartons[vers === 'village' ? 'visites' : vers])])
      encore(n)
      etat = joue
      $('#carton').hidden = true
    }
  } catch (e) { if (!(e instanceof Abandon)) throw e }
}
/** L'horloge se fait dans ses pages : ce qu'elle est devenue pendant qu'on y était vient du souvenir. */
function lHorlogeAussi(e: Etat): Etat {
  const h = Object.entries(souvenirs.reposer(H, e).faits).filter(([k]) => k.startsWith('horloge.'))
  return { ...e, faits: { ...e.faits, ...Object.fromEntries(h) } }
}
const neuve = (lequel: 'trois-pistes' | 'le-matin-du-nom') => {
  // Tout recommence : les papiers reviennent au tableau.
  for (const p of P.liste) { tableau.racine.attach(p.o.racine); p.ou = 'cache' }
  glisse.length = 0
  void cmp.ranger()
  void commencer(null, accorder(matinALaPoste(NUIT, lequel)))
}
$('#recommencer').onclick = $('#encore').onclick = () => neuve('trois-pistes')
$('#matin-du-nom').onclick = () => neuve('le-matin-du-nom')
$('#reculer').onclick = () => { if (main) { signalerAgi(); main.tenir('reculer') } }
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── L'image ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const son = new SonDesLieux({ muet: params.has('muet'), parle: () => !!voix.parle, lieu: () => 'village.poste', defi: () => false })
function image(dt: number): void {
  son.image(dt)
  horloge += dt
  attentes.image()
  voix.image(dt)
  cmp.image(dt)
  cam.image(dt)
  poste.image(dt)
  image9(dt)
  viePlume.image(dt)
  vieBarnabe.image(dt)
  let accroupi = 0
  if (trajet) {
    trajet.t += dt
    const a = trajet.s.a(trajet.t)
    plume.racine.position.copy(a.pos)
    accroupi = a.accroupi
    lacet = a.lacet
    if (a.fini) { const f = trajet.tenir; trajet = null; f() }
  } else lacet = tourner(lacet, versLacet, dt)
  plume.racine.rotation.y = lacet
  plume.racine.scale.setScalar(ECHELLE * (1 - 0.32 * entre(-plume.racine.position.y, 0, 0.55)))      // le bord du trou est plus étroit que sa tête
  plume.racine.updateMatrixWorld(true)
  const parle = !!voix.parle, effort = poussee && !poste.immobile ? 1 : 0
  if (tireSurLaPlanche > 0) tireSurLaPlanche = Math.max(0, tireSurLaPlanche - dt)
  const tire = tireSurLaPlanche > 0 ? Math.abs(Math.sin(tireSurLaPlanche * 4.3)) : 0
  vivre(plume, viePlume, { t: horloge, plus: [...(accroupi > 0.001 ? [{ nom: 'accroupir', u: accroupi }] : []), ...caleQuiPousse(poussee ? entre(poussee.k, 0, 1) : 0, effort)], regard: poussee ? new Vector3(0.4, 0.75, meuble.position.z) : P.tenu ? P.tenu.o.racine.getWorldPosition(new Vector3()) : regardPlume(), ecoute: parle, humeur: humeur.plume, bouche: chuchote ? 0.35 + 0.35 * Math.sin(horloge * 13) : voix.bouche('plume') })
  vieBarnabe.libre = !parle && !debout
  vivre(barnabe, vieBarnabe, { t: horloge, plus: tire ? [{ nom: 'pencher', u: 0.5 + 0.5 * tire }] : [], regard: debout ? (tire ? TROU : poste.ou('meuble')!) : parle && voix.parle!.qui === 'plume' ? tete(plume) : milieu(tableau), ecoute: parle, humeur: humeur.barnabe, bouche: voix.bouche('barnabe') })
  posePousser(dt)
  poseReve(dt)
  for (const p of P.liste) if (p.o.racine.visible && !/^(cache|pris|indice)/.test(p.ou)) P.bouger(p, dt, horloge)
  for (const g of glisse) {
    g.t = Math.min(1, g.t + dt / 0.8)
    const u = g.t * g.t * (3 - 2 * g.t)
    g.p.o.position.lerpVectors(g.de, g.vers, u)
    g.p.o.position.z += Math.sin(Math.PI * u) * 0.08
    g.p.o.racine.scale.setScalar(1 + (g.s - 1) * u)
    if (g.t >= 1) glisse.splice(glisse.indexOf(g), 1)
  }
  animer(poses, horloge)
  noir += Math.sign(noirVise - noir) * Math.min(Math.abs(noirVise - noir), dt / 0.35)
  $('#fondu').style.opacity = String(noir)
  if (noirTenir && noir === noirVise) { const t = noirTenir; noirTenir = null; t() }
}
let avantImage = performance.now()
R.renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.min(Math.max((now - avantImage) / 1000, 0), 0.2)
  avantImage = now
  image(dt * VITE)
  R.renderer.render(R.monde, R.camera)
})

// Pour le robot (outils/jouer-poste-mystere.cjs) : ce que la page montre, où toucher.
declare global { interface Window { mystere: unknown } }
window.mystere = {
  etat: () => ({
    vue, margot: margot.racine.visible, fenetre: Math.round(ouverture * 100) / 100, sacoche: etat.sacoche, main: !!main, boutons: boutonsVisibles(), bulle: $('#bulle').hidden ? '' : $('#dit').textContent, parle: !!voix.parle, moment: attente?.moment.id ?? null, enCours: etat.enCours?.moment ?? null,
    faits: { ...etat.faits }, sait: etat.sait, lieu: etat.lieu, pousse: poste.etat.pousse, planche: poste.etat.planche, tenu: P.tenu?.id ?? null, papiers: Object.fromEntries(P.liste.map((p) => [p.id, p.ou])),
    ecartes: SUSPECTS.filter(poste.estEcarte), lecture: !$('#lecture-pres').hidden, comparer: cmp.etat(), cartes: !$('#cartes-indices').hidden, reve: reve?.qui ?? null, noir, carton: !$('#carton').hidden, fin: !$('#encore').hidden && !$('#carton').hidden, journal,
  }),
  /** Où toucher une chose (pixels de la page), ou null hors de l'écran. */
  ou: (nom: string) => {
    const p = nom === 'loupe' ? zoneLoupe.getWorldPosition(new Vector3()) : P.ou(nom) ?? poste.ou(nom)
    if (!p) return null
    const [x, y] = aLEcran(p, R.camera, canvas)
    return x < 0 || y < 0 || x > innerWidth || y > innerHeight ? null : { x, y }
  },
  ecrits: () => R.ecrits(),
  camera: (v: number[]) => R.cadrer(v),
}
void depart().then((point) => commencer(point))
