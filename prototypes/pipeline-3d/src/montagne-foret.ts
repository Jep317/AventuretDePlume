// La forêt des Murmures, PILOTÉE par la page de la montée (montagne.html, lot JLM, 22/12). Le monde : murmures-monde.ts
// (lot MF). Ce que le moteur y fait (montagne.ts, lot MM) : la montée en lacets, la flûte qui se tait, Pépin qui
// file dans le tronc creux, le papier bleu tombé sur le sentier (le poème, lu avec Plume), le tronc
// qu'on touche pour rien (une farce : Pépin refile). Sorties : la lisière en bas, l'alpage en haut.
// Pépin le hérisson (look validé par Jérémie le 22/12) : il joue de la flûte à côté du tronc, voit Plume, se met en
// boule, risque un œil, puis file se cacher dans le tronc creux (place « pepin.cache »).
import { boucheEnCours } from './bouche'
import { musiqueIci } from './ambiance'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { BoxGeometry, Mesh, MeshStandardMaterial, Quaternion, Raycaster, Vector3 } from 'three'
import { Camera } from './camera'
import { BONNE_CAROTTE, monterJardin } from './jardin-cache'
import { LieuPilote, placeDe, type Place } from './lieu-pilote'
import { ecrire } from './lire'
import { CHEMIN, distLigne, aLaPosition, ILE } from './murmures-relief'
import { monterMurmures, YEUX } from './murmures-monde'
import { jalonner, type DeclLieu } from './navigation'
import { params } from './page'
import { brancherPiste } from './passage-piste'
import { jouerSon } from './farces'
import { choisirEnLisant, veutOuvrir, type PageJeu } from './passage-jeu'
import { aLeSouvenir, saitOuvrir } from './passages'
import { PANCARTE_JARDIN, RAVIN } from './passages.textes'
import type { Paroles } from './pilote'
import { Atelier, monterPanneau, PLACES as DANS_L_ATELIER, TOIT } from './machine-monde'
import { ATELIER } from './murmures-relief'
import { ecrire as phrase, type Phrase } from './machine.textes'
import { MONTEE } from './balancoire-monte.textes'
import { asseoirSurSiege, tenirBrin } from './balancoire'
import { chargerPolices } from './polices'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'
import { dureeSaut, GRAND, Sautiller, sauter, VIF, Vivant, vivre, type FormeSaut } from './vie'
import type { Trajet } from './envolee'
import { aPied } from './marche'
import { devoiler, EcrireALaPlume, feuille } from './ecrire-plume'
import { entre } from './gestes'
import { Rougir } from './rougir'
import LIEU from '../scene/murmures.lieu.json'
import './page.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{plume,pepin,noisette,moka}/{plume,pepin,noisette,moka}.glb', '../modele/objets/{murmures_*,halte_lanterne,lisiere_chene,arbre_sapin,village_arbre,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_souche,place_papillon,qg_poeme_bleu,terrier_plume_oie}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,pepin,noisette,moka}/{plume,pepin,noisette,moka}.png', '../modele/objets/{murmures_*,halte_lanterne,lisiere_chene,arbre_sapin,village_arbre,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_souche,place_papillon,qg_poeme_bleu,terrier_plume_oie}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,pepin,noisette,moka}/{plume,pepin,noisette,moka}.json', '../modele/objets/{murmures_*,halte_lanterne,lisiere_chene,arbre_sapin,village_arbre,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_souche,place_papillon,qg_poeme_bleu,terrier_plume_oie}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
await chargerPolices({ Andika: andika })

const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
const cam = new Camera(R)
R.camera.fov = 55
R.camera.updateProjectionMatrix()
const W = await monterMurmures(R, res, (c) => PNG['../modele/' + c], [{ id: 'pepin', modele: 'pepin', en: [-0.25, -1.4], lacet: 0 }, { id: 'noisette', modele: 'noisette', en: [6.4, -29.2], lacet: 0 }, { id: 'moka', modele: 'moka', en: [7.2, -29.2], lacet: 0 }])
const { M } = W
const plume = W.T.persos.get('plume')!
const tronc = M('tronc'), poeme = M('poeme')

/** Sur le sentier, au plus près d'un point (Plume s'y arrête, tournée vers lui) ; `recul` en segments du sentier. */
function surLeSentier(p: Vector3, recul = 0): Place {
  const [, s] = distLigne(p.x, p.z, CHEMIN)
  const [x, z] = aLaPosition(CHEMIN, s + recul)
  return [x, z, Math.atan2(p.x - x, p.z - z)]
}
const PLACES = { poeme: surLeSentier(poeme.position, 0.12), tronc: surLeSentier(tronc.position, -0.04) }
const y = W.sol
const t0 = tronc.position, p0 = poeme.position
const SOL_SOUCHE = y(-1.56, -1.63)
const VUES: Record<string, number[]> = {
  large: (LIEU as unknown as DeclLieu).vue,
  // Quand l'enfant peut toucher (critique CR5) : le tronc, le papier, le sentier qui descend et celui qui monte.
  jeu: [2.2, 6.6, 9.5, -0.9, 3.2, -6],
  bas: [1.2, y(1.5, 13) + 1.7, 15.5, 0.5, y(0, 3) + 1.2, 2],
  tronc: [t0.x - 3.4, t0.y + 1.5, t0.z + 1.9, t0.x + 0.3, t0.y + 0.4, t0.z],
  pepin: [t0.x - 2.5, t0.y + 1.0, t0.z + 3.6, t0.x - 0.75, t0.y + 0.35, t0.z + 0.95],
  // Pépin devant son tronc à gauche, Plume à droite, la souche entre eux ; puis lui, qui signe.
  rencontre: [-2.95, y(-2.95, 0.45) + 1.3, 0.45, -1.85, y(-1.85, -2.1) + 0.3, -2.1],
  signature: [-2.35, SOL_SOUCHE + 0.95, -0.35, -1.35, SOL_SOUCHE + 0.42, -1.8],
  poeme: [p0.x - 1.6, p0.y + 1.3, p0.z + 1.8, p0.x, p0.y + 0.2, p0.z],
  lac: [YEUX.lacet.x, YEUX.lacet.y + 0.2, YEUX.lacet.z, ILE.x, -27, ILE.z],
  haut: [5.2, y(4.2, -24.8) + 1.9, -23.6, 15.5, y(10.5, -29.6) + 1.4, -36],
}

// ─── Pépin ───
const pepin = W.T.persos.get('pepin')!
pepin.racine.visible = false
const viePepin = new Vivant(pepin, { graine: 31, repertoire: [] })
const cache = placeDe(tronc, 'pepin.cache')
const dedans = new Vector3(tronc.position.x - cache[0], 0, tronc.position.z - cache[1]).normalize()
/** Devant la bouche du tronc, au sol ; et derrière elle, dans le noir, à la hauteur du bas de la bouche (0,14 m). */
const seuil = new Vector3(cache[0], 0, cache[1]).addScaledVector(dedans, -0.3)
seuil.y = y(seuil.x, seuil.z)
const fond = new Vector3(cache[0], (cache.y ?? tronc.position.y) + 0.14, cache[1]).addScaledVector(dedans, 0.75)
/** Où il joue de la flûte quand Plume le surprend. */
const JOUE = new Vector3(cache[0] + 2.2, y(cache[0] + 2.2, cache[1] + 1.4), cache[1] + 1.4)
const FOUGERES = new Vector3(cache[0] + 1.5, y(cache[0] + 1.5, cache[1] + 0.7), cache[1] + 0.7)
let lacetPepin = 0
const HAUTE = new Vector3(0, 1, 0)
/** Ce qu'il joue (un geste, de l'instant `de` à `a` en secondes) et où il va. */
let joue: { nom: string; de: number; a: number; t: number; fin: () => void } | null = null          // (`a` avant `de` : à l'envers, il se déroule)
let trajet: { s: Trajet; t: number; fin: () => void } | null = null
let glisse: { de: Vector3; a: Vector3; d: number; t: number; fin: () => void } | null = null
/** Le geste reste sur sa dernière image jusqu'au suivant (en boule, il y reste). */
const geste = (nom: string, de: number, a: number) => new Promise<void>((fin) => (joue = { nom, de, a, t: 0, fin }))
const courir = (vers: Vector3) => new Promise<void>((fin) => {
  joue = null
  const pts = jalonner([pepin.racine.position.clone(), vers.clone()], 0.3).map((p) => p.setY(y(p.x, p.z)))
  trajet = { s: aPied(pts, pepin, viePepin, VIF, 0), t: 0, fin }
})
/** Le bond, en boule, pour entrer dans le tronc ou en sortir. */
const bondir = (de: Vector3, a: Vector3, d: number) => new Promise<void>((fin) => (glisse = { de, a, d, t: 0, fin }))
/** Se mettre en boule : 0 à 0,5 s du geste « cacher » ; l'œil : 1,7 à 3,2 s (mouvements.py). */
const enBoule = () => geste('cacher', 0, 0.5)
async function rentrer(): Promise<void> {
  await courir(seuil)
  lacetPepin = Math.atan2(dedans.x, dedans.z)
  await enBoule()
  await bondir(seuil, fond, 0.5)
  pepin.racine.visible = false
  joue = null
}
/** Pépin file : surpris à la flûte, il se cache dans le tronc ; ou (la farce) il en sort et y revient. */
async function filer(depuisLeTronc = false): Promise<void> {
  const versPlume = (p: Vector3) => Math.atan2(plume.racine.position.x - p.x, plume.racine.position.z - p.z)
  pepin.racine.visible = true
  if (depuisLeTronc) {
    lacetPepin = Math.atan2(-dedans.x, -dedans.z)
    void geste('cacher', 0.5, 0.5)
    await bondir(fond, seuil, 0.6)
    await geste('cacher', 1.6, 2.6)
    await courir(FOUGERES)
    lacetPepin = versPlume(FOUGERES)
    await geste('cacher', 0, 2.6)
  } else {
    pepin.racine.position.copy(JOUE)
    lacetPepin = versPlume(JOUE)
    await geste('flute', 0.6, 3.0)
    musiqueIci(null, 0, 0.12)            // il a vu Plume : la flûte s'arrête net
    await geste('cacher', 0, 2.7)
  }
  await rentrer()
}

// ─── Pépin et son poème (chapitre du mystère, lot JE5) : le papier devant le tronc, il sort, il signe sur la souche ───
const souche = M('pepin.souche'), papier = M('pepin.papier'), plumeOie = M('pepin.plume')
const rouge = new Rougir(pepin)
let pepinRegarde: Vector3 | null = null
/** Ce chapitre est là : Plume regarde Pépin quand il est dehors. */
let avecPepin = false
// Le dessus de la souche, là où l'on pose (ses petits cailloux montent plus haut que lui).
souche.racine.updateMatrixWorld(true)
const SOUCHE = new Raycaster(souche.racine.position.clone().setY(souche.racine.position.y + 1), new Vector3(0, -1, 0)).intersectObject(souche.racine, true)[0].point
/** Où il se tient pour signer : derrière la souche, tourné vers elle et vers nous. */
const SIGNE = new Vector3(-1.25, 0, -1.95).setY(y(-1.25, -1.95))
const LACET_SIGNE = Math.atan2(SOUCHE.x - SIGNE.x, SOUCHE.z - SIGNE.z)
/** Le papier posé par terre, entre Plume et la bouche du tronc ; Plume le pose, puis recule. */
const DEVANT = seuil.clone().addScaledVector(dedans, -0.42)
const POSE = seuil.clone().addScaledVector(dedans, -0.85), RECUL: Place = [-0.54, -1.48, Math.atan2(seuil.x + 0.54, seuil.z + 1.48)]
const versLeTronc = Math.atan2(dedans.x, dedans.z)
function papierPar(ou: 'terre' | 'souche' | null): void {
  papier.racine.visible = !!ou
  if (!ou) return
  papier.racine.position.copy(ou === 'souche' ? SOUCHE : DEVANT.clone().setY(y(DEVANT.x, DEVANT.z) + 0.004))
  papier.racine.quaternion.setFromAxisAngle(HAUTE, ou === 'souche' ? LACET_SIGNE + Math.PI : versLeTronc + 0.5)
  // Par terre, la feuille suit la pente.
  const e = 0.12, pente = new Vector3(y(DEVANT.x - e, DEVANT.z) - y(DEVANT.x + e, DEVANT.z), 2 * e, y(DEVANT.x, DEVANT.z - e) - y(DEVANT.x, DEVANT.z + e)).normalize()
  if (ou === 'terre') papier.racine.quaternion.premultiply(new Quaternion().setFromUnitVectors(HAUTE, pente))
  papier.racine.updateMatrixWorld(true)
}
function plumeSurLaSouche(): void {
  plumeOie.racine.position.copy(SOUCHE).add(new Vector3(0.1, 0.006, 0.05))
  plumeOie.racine.rotation.set(Math.PI / 2, 0, 0.9)
}
// Les vers et le nom ont chacun leur place sur la feuille : le nom s'écrit sous le bec, le reste y est déjà.
papier.fiche.etiquettes!.push(
  { nom: 'vers', centre: [0, 0.0016, -0.013], largeur: 0.068, hauteur: 0.06, normale: [0, 1, 0], haut: [0, 0, -1] },
  { nom: 'nom', centre: [0, 0.0016, 0.033], largeur: 0.056, hauteur: 0.02, normale: [0, 1, 0], haut: [0, 0, -1] },
)
const NOM = 'Pépin ♪', STYLE_POEME = { matiere: 'pierre', ecriture: 'imprimerie' } as const
let nom: Mesh | null = null
/** Le poème sur la feuille : les mots de la fiche, sans le nom (il reste à écrire). */
function ecrirePoeme(texte: string): void {
  if (nom) return
  ecrire(R.renderer, papier, 'vers', texte.replace(NOM, '').trim(), STYLE_POEME, 4)
  nom = ecrire(R.renderer, papier, 'nom', NOM, STYLE_POEME, 1)
  devoiler(nom, 0)
}
const main = new EcrireALaPlume(pepin, plumeOie)
/** Il signe : la main vient (0,8 s), le nom s'écrit, elle s'en va. */
const ECRIRE = { de: 1.0, dure: 3.6, fin: 5.6 }
let ecrit: { t: number; fin: () => void } | null = null
function signer(t: number, dt: number, k: number): void {
  ecrit!.t += dt
  const u = (ecrit!.t - ECRIRE.de) / ECRIRE.dure
  main.ecrire(feuille(papier, 'nom', 1), u, t, k)
  if (k < 0.02) plumeSurLaSouche()
  if (nom) devoiler(nom, Math.min(1, Math.max(0, u / 0.85)))
  if (ecrit!.t >= ECRIRE.fin) { const f = ecrit!.fin; ecrit = null; plumeSurLaSouche(); f() }
}
/** Il rougit (ou non), en une demi-seconde. */
async function rougir(dose: number): Promise<void> {
  const de = rouge.dose
  for (let i = 1; i <= 10; i++) { await L.attendre(0.06); rouge.dose = de + ((dose - de) * i) / 10 }
}
const seDerouler = async () => { await geste('cacher', 0.5, 0); joue = null }
const pepinVersPlume = (de = pepin.racine.position) => Math.atan2(plume.racine.position.x - de.x, plume.racine.position.z - de.z)
/** La flûte joue dans le tronc : Plume s'approche et écoute. */
async function flutePres(): Promise<void> {
  void L.voir('tronc', 1.6)
  await L.allerA(PLACES.tronc)
  await L.attendre(1.2)
}
/** Plume pose le papier et recule ; la flûte se tait ; en boule, un œil, puis debout. */
async function sortirPepin(): Promise<void> {
  void L.voir('rencontre', 1.4)
  await L.allerA([POSE.x, POSE.z, versLeTronc])
  void L.vies.get(plume)!.jouer('pencher')
  await L.attendre(0.7)
  papierPar('terre')
  await L.attendre(0.5)
  await L.allerA(RECUL)
  musiqueIci(null, 0, 0.6)
  await L.attendre(0.9)
  pepin.racine.visible = true
  lacetPepin = versLeTronc + Math.PI
  void geste('cacher', 0.5, 0.5)
  await bondir(fond, seuil, 0.6)
  await geste('cacher', 1.6, 2.9)
  lacetPepin = pepinVersPlume(seuil)
  await seDerouler()
  pepinRegarde = papier.racine.position.clone()
  await L.attendre(0.9)
  pepinRegarde = null
  void viePepin.jouer('timide')
  await rougir(1)
}
/** Sans nom : il pousse le papier vers Plume, puis se remet en boule ; un œil dépasse. */
async function rendreLePoeme(): Promise<void> {
  void L.voir('rencontre', 1.0)
  pepinRegarde = papier.racine.position.clone()
  await L.allerA([POSE.x, POSE.z, versLeTronc], [[-2.5, -1.25]])      // (en passant devant la souche, pas à travers lui)
  void L.vies.get(plume)!.jouer('pencher')
  await L.attendre(0.8)
  papierPar(null)
  pepinRegarde = null
  await geste('cacher', 0, 2.6)
}
/** Signé : il porte sa feuille sur la souche et y écrit son nom. */
async function signerLePoeme(): Promise<void> {
  void L.voir('signature', 1.8)
  pepinRegarde = papier.racine.position.clone()
  await L.attendre(0.5)
  papierPar(null)
  pepinRegarde = null
  await courir(SIGNE)
  lacetPepin = LACET_SIGNE
  papierPar('souche')
  pepinRegarde = papier.racine.position.clone()
  await L.attendre(0.4)
  await new Promise<void>((fin) => (ecrit = { t: 0, fin }))
  pepinRegarde = null
}
/** Le poème signé, lu de près sur la souche ; puis Plume le range, et Pépin saute de joie. */
async function lireLeSigne(texte: string): Promise<void> {
  await L.lire(papier, 'texte', texte, { matiere: 'papier', ecriture: 'imprimerie' })
  papierPar(null)
  void L.voir('signature', 0.8)
  void viePepin.jouer('joie')
}
/** Où en est le chapitre quand on arrive : la flûte dans le tronc, Pépin qui attend qu'on choisisse, ou la suite. */
function poserPepin(ou: 'attend' | 'choix' | 'apres' | null): void {
  avecPepin = !!ou
  souche.racine.visible = plumeOie.racine.visible = !!ou
  plumeSurLaSouche()
  papierPar(ou === 'choix' ? 'terre' : null)
  rouge.dose = ou === 'choix' ? 1 : 0
  if (ou !== 'choix') return
  pepin.racine.visible = true
  pepin.racine.position.copy(seuil)
  L.poser(RECUL)
  lacetPepin = pepinVersPlume(seuil)
}

function imagePepin(t: number, dt: number): void {
  if (!pepin.racine.visible) return
  let saut = 0
  if (joue) {
    joue.t += dt
    if (joue.t >= Math.abs(joue.a - joue.de)) { const f = joue.fin; joue.fin = () => {}; f() }
  }
  if (trajet) {
    trajet.t += dt
    const a = trajet.s.a(trajet.t)
    pepin.racine.position.copy(a.pos)
    lacetPepin = a.lacet
    saut = a.accroupi
    if (a.fini) { const f = trajet.fin; trajet = null; f() }
  }
  if (glisse) {
    glisse.t += dt
    const k = Math.min(1, glisse.t / glisse.d)
    pepin.racine.position.lerpVectors(glisse.de, glisse.a, k)
    pepin.racine.position.y += 0.4 * k * (1 - k)          // un petit bond : par-dessus le bourrelet de la bouche
    if (k >= 1) { const f = glisse.fin; glisse = null; f() }
  }
  pepin.racine.rotation.y = lacetPepin
  pepin.racine.updateMatrixWorld(true)
  const k = ecrit ? entre(ecrit.t, 0, 0.8) * (1 - entre(ecrit.t, ECRIRE.de + ECRIRE.dure + 0.3, ECRIRE.fin)) : 0
  const penche = Math.max(k * 0.6, 0)
  vivre(pepin, viePepin, {
    t, regard: pepinRegarde ?? plume.versMonde(plume.position('head')), ecoute: true, humeur: { content: 0.3 + 0.5 * rouge.dose }, bouche: L.parle === 'pepin' ? boucheEnCours() : 0,
    plus: [...(joue ? [{ nom: joue.nom, t: joue.a > joue.de ? Math.min(joue.a, joue.de + joue.t) : Math.max(joue.a, joue.de - joue.t) }] : []), ...(saut ? [{ nom: 'accroupir', u: saut }] : []), ...(penche > 0.001 ? [{ nom: 'pencher', u: penche }] : [])],
  })
  if (ecrit) signer(t, dt, k)
  viePepin.image(dt)
}

// ─── La balançoire des écureuils (24/12) : le monde la tient (W.monte, src/balancoire-monte.ts), ici on y met les gens ───
const B = W.monte
{
  // En bas, la caméra regarde le siège de face ; en haut, elle regarde les écureuils, et la pente derrière eux.
  const v = (o: Vector3, h: number, c: Vector3, k: number) => [o.x, o.y + h, o.z, c.x, c.y + k, c.z]
const s0 = B.auSol(0, 0, 0).y, o = B.auSol(0, 2.7, 0.75), c = B.auSol(0, -0.2, 0.25)
  VUES.balancoire = [o.x, s0 + 1.6, o.z, c.x, s0 + 0.75, c.z]
  VUES.ecureuils = v(B.auSol(1, -2.7, -0.7), 1.3, B.auSol(1, 0.2, 1.1), 0.75)
  VUES.arrivee = v(B.auSol(1, 0.4, -4.2), 1.5, B.auSol(1, -1.0, -0.3), 0.55)
}
type Ecureuil = { b: typeof plume; vie: Vivant; lacet: number; trajet: { s: Trajet; t: number; fin: () => void } | null; vol: { de: Vector3; a: () => Vector3; q: Quaternion | null; vers: () => Quaternion; t: number; d: number; h: number; fin: () => void } | null; dans: (() => { p: Vector3; q: Quaternion }) | null; pendu: boolean }
const ecureuil = (id: string, graine: number): Ecureuil => ({ b: W.T.persos.get(id)!, vie: new Vivant(W.T.persos.get(id)!, { graine, calme: 4 }), lacet: 0, trajet: null, vol: null, dans: null, pendu: false })
const NOISETTE = ecureuil('noisette', 41), MOKA = ecureuil('moka', 47), ECUREUILS = [NOISETTE, MOKA]
/** Où ils attendent en haut : de part et d'autre du panier, tournés vers le bas de la pente. */
const ATTENTE: [number, number][] = [[-0.15, 0.4], [-0.15, 2.2]]
/** Où ils finissent leur course, devant Plume. */
const RETOUR: [number, number][] = [[-1.75, -0.55], [-1.65, -1.45]]
const versLeBas = B.lacet + Math.PI
function poserEcureuils(la: boolean): void {
  ECUREUILS.forEach((e, i) => {
    e.b.racine.visible = la
    e.trajet = e.vol = e.dans = null
    e.pendu = false
    e.b.racine.position.copy(B.auSol(1, ...ATTENTE[i]))
    e.b.racine.quaternion.setFromAxisAngle(new Vector3(0, 1, 0), (e.lacet = versLeBas))
  })
  B.sac.visible = !la
  sacDans = false
  B.sac.position.copy(B.auSol(1, -0.55, 1.95))
}
/** Un bond d'où il est jusqu'à une place qui peut bouger (le panier, la perche) ; `h` : la hauteur du bond. */
const sauterVers = (e: Ecureuil, dans: () => { p: Vector3; q: Quaternion }, d: number, h: number) => new Promise<void>((fin) => {
  e.vol = { de: e.b.racine.position.clone(), a: () => dans().p, q: e.b.racine.quaternion.clone(), vers: () => dans().q, t: 0, d, h, fin }
  e.dans = dans
})
const places = ECUREUILS.map((_, i) => () => ({ p: B.dansLePanier(i ? -0.22 : 0.22, 0.03), q: B.panier.quaternion.clone() }))
/** La course jusqu'en haut, par grands bonds d'écureuil, tout droit dans la pente. */
const remonter = (e: Ecureuil, i: number) => new Promise<void>((fin) => {
  const de = e.b.racine.position.clone(), a = B.auSol(1, ...RETOUR[i]), n = 13 + i
  const pts = Array.from({ length: n + 1 }, (_, k) => { const p = de.clone().lerp(a, k / n); if (k && k < n) p.addScaledVector(B.droite, 0.22 * Math.sin(k * 2.1 + i * 2)); return k ? p.setY(y(p.x, p.z)) : p })
  e.trajet = { s: new Sautiller(pts, { hauteur: 0.4, elan: 0.05, vol: 0.27, recue: 0.05, accroupi: 0.35 }, 0, e.vie), t: 0, fin }
})
let sacDans = false, sacVol: { de: Vector3; t: number; fin: () => void } | null = null
let assise = false
function imageEcureuils(t: number, dt: number): void {
  if (sacVol) {
    sacVol.t += dt
    const k = Math.min(1, sacVol.t / 0.6)
    B.sac.position.lerpVectors(sacVol.de, B.dansLePanier(0), k).y += 4 * k * (1 - k) * 0.7
    if (k >= 1) { const f = sacVol.fin; sacVol = null; sacDans = true; B.secouer(); jouerSon('pouf'); f() }
  } else if (sacDans) { B.sac.position.copy(B.dansLePanier(0)); B.sac.quaternion.copy(B.panier.quaternion) }
  for (const e of ECUREUILS) {
    if (!e.b.racine.visible) continue
    const r = e.b.racine
    let saut = 0
    if (e.trajet) {
      e.trajet.t += dt
      const a = e.trajet.s.a(e.trajet.t)
      r.position.copy(a.pos)
      saut = a.accroupi
      r.quaternion.setFromAxisAngle(HAUTE, (e.lacet = a.lacet))
      if (a.fini) { const f = e.trajet.fin; e.trajet = null; f() }
    } else if (e.vol) {
      const v = e.vol
      v.t += dt
      const k = Math.min(1, v.t / v.d)
      r.position.lerpVectors(v.de, v.a(), k).y += 4 * k * (1 - k) * v.h
      r.quaternion.copy(v.q!).slerp(v.vers(), Math.min(1, k * 1.3))
      if (k >= 1) { e.vol = null; v.fin() }
    } else if (e.dans) { const d = e.dans(); r.position.copy(d.p); r.quaternion.copy(d.q) }
    else r.quaternion.setFromAxisAngle(HAUTE, e.lacet)
    r.updateMatrixWorld(true)
    const qui = e === MOKA ? 'moka' : 'noisette'
    vivre(e.b, e.vie, { t, regard: plume.versMonde(plume.position('head')), ecoute: L.parle === 'plume', humeur: { content: 0.9 }, bouche: L.parle === qui ? boucheEnCours() : 0, plus: saut ? [{ nom: 'accroupir', u: saut }] : [] })
    e.vie.image(dt)
  }
}
/** Plume assise sur le siège : elle le suit, tient les brins, et la caméra la suit pendant la montée. */
function menerPlume(dt: number): void {
  const vie = L.vies.get(plume)!, r = plume.racine
  r.position.copy(B.assise())
  r.quaternion.copy(B.siege.quaternion)
  r.updateMatrixWorld(true)
  const autre = MOKA.b.racine.visible ? MOKA.b.versMonde(MOKA.b.position('head')) : R.camera.position
  vivre(plume, vie, { t: L.horloge, regard: B.enRoute && B.u > 0.25 && B.u < 0.65 ? autre : R.camera.position, humeur: B.enRoute ? { content: 0.9, surpris: 0.4 * Math.max(0, 1 - B.u * 3) } : { content: 0.7 }, bouche: L.parle === 'plume' ? boucheEnCours() : 0 })
  if (B.g) for (const c of ['L', 'R'] as const) tenirBrin(plume, B.g, c)
  r.updateMatrixWorld(true)
  vie.image(dt)
  if (B.enRoute) cam.poser(B.vue(dt), true)
}
/** Un bond de Plume jusqu'à un point (monter sur le siège, en descendre). */
async function bondDePlume(vers: Vector3, lacet: number, siege: 'dessus' | 'quitter'): Promise<void> { L.lacet = lacet; await bond(vers, GRAND, siege) }
/** La montée : elle s'assoit, le poids saute dans le panier, ils se croisent, elle descend en haut. */
async function monterEnBalancoire(avecEux: boolean, dire: Paroles): Promise<void> {
  B.pour(plume)
  cam.figee = true
  void L.voir('balancoire', 1.2)
  await L.allerA([B.auSol(0, -0.75, -0.5).x, B.auSol(0, -0.75, -0.5).z, B.lacet])
  await bondDePlume(B.assise(), B.lacet, 'dessus')
  asseoirSurSiege(plume, B.g!)
  assise = true
  L.mener = menerPlume
  B.secouer(0.5)
  if (avecEux) {
    await dire(MONTEE.toupie.qui, MONTEE.toupie.texte)
    await L.voir('ecureuils', 0.9)
    const compte = dire(MONTEE.hop.qui, MONTEE.hop.texte)
    await Promise.race([compte, L.attendre(1.7)])
    void sauterVers(NOISETTE, places[0], 0.5, 0.45)
    await L.attendre(0.18)
    await sauterVers(MOKA, places[1], 0.5, 0.6)
    B.secouer()
    jouerSon('pouf')
  } else {
    void dire(MONTEE.corde.qui, MONTEE.corde.texte)
    await L.voir('ecureuils', 0.9)
    await new Promise<void>((fin) => (sacVol = { de: B.sac.position.clone(), t: 0, fin }))
  }
  await L.attendre(0.25)
  const enHaut = B.partir()
  if (avecEux) {
    // Moka se pend par les pieds à la perche ; quand ils se croisent, elle dit bonjour la tête en bas ; puis elle remonte dans le panier.
    void (async () => {
      await L.attendre(1.6)
      MOKA.pendu = true
      await sauterVers(MOKA, () => B.pendue(), 0.6, 0.15)
      await L.attendre(1.0)
      void MOKA.vie.jouer('saluer')
      void dire(MONTEE.coucou.qui, MONTEE.coucou.texte)
      await L.attendre(2.8)
      MOKA.pendu = false
      await sauterVers(MOKA, places[1], 0.6, 0.2)
    })()
  }
  await enHaut
  const pied = B.auSol(1, -0.55, -1.15)
  void L.voir('arrivee', 1.1)
  // Eux, en bas, sautent du panier et font la course jusqu'en haut.
  const course = avecEux ? Promise.all(ECUREUILS.map(async (e, i) => { e.dans = null; e.vol = null; await L.attendre(0.12 * i); await remonter(e, i); e.lacet = B.lacet })) : null
  assise = false
  plume.asseoir(null)
  await bondDePlume(pied, versLeBas, 'quitter')
  L.lacet = versLeBas
  void L.vies.get(plume)!.jouer('joie')
  await (course ?? L.attendre(0.7))
  cam.figee = false
}

const L = new LieuPilote({
  R, cam, plume, lieu: LIEU as unknown as DeclLieu, sol: W.sol, M: (id) => W.T.meubles.get(id) ?? W.T.objets.get(id),
  vues: VUES,
  choses: {
    'papier-bleu': { objets: ['poeme#papier', 'poeme'], place: PLACES.poeme },
    'tronc-creux': { objets: ['tronc#creux'], place: PLACES.tronc },
    balancoire: { objets: ['siege'] },
    'annexe:ravin': { objets: ['ravin#tout'] },
    'annexe:piste': { objets: ['piste#tout'] },
    'annexe:chanson': { objets: ['pepin.flute'] },
    'annexe:machine': { objets: ['atelier.panneau'], repere: true },
  },
  regard: () => (avecPepin && pepin.racine.visible ? pepin.versMonde(pepin.position('head')) : null),
  image(t, dt) {
    W.image(t, dt)
    imagePepin(t, dt)
    imageEcureuils(t, dt)
    jardin.image(t, dt)
    piste.image(t, dt)
    atelier.image(t, dt)
  },
})

// ─── Le vieux jardin de l'autre côté du ravin : le passage de Caramel (src/passages.ts ; décor : jardin-cache.ts) ───
/** Au bord du ravin, devant le pont cassé ; là où l'on retombe, dans l'entrée du jardin. */
const BORD: Place = [-10.3, -4.5, -Math.PI / 2], ENTREE: Place = [-16.9, -4.5, -Math.PI / 2]
const jardin = monterJardin(R.monde, W.sol, new Vector3(-10.75, 0, -4.5))
Object.assign(L.enPlus, jardin.objets)
const versJardin = [[-4.6, -3.9], [-7.4, -4.1]] as [number, number][]
const j = (a: number, h: number, b: number) => jardin.point(a, h, b)
Object.assign(VUES, {
  ravin: [-5.9, y(-5.9, -2.2) + 2.6, -1.4, -14.2, y(-20, -4.5) - 1.1, -4.6],
  saut: [-9.2, y(-10.3, -4.5) + 2.9, 2.6, -14.2, y(-20, -4.5) + 0.5, -4.8],
  jardin: [...j(2.7, 1.75, 1.0).toArray(), ...j(-1.5, 0.35, 0).toArray()],
})
/** Un grand saut d'un point à l'autre (et des bonds sur place), à la place de sa marche. */
function bond(vers: Vector3, forme: FormeSaut, siege?: 'dessus' | 'quitter'): Promise<void> {
  const de = plume.racine.position.clone(), vie = L.vies.get(plume)!
  let t = 0
  return new Promise((ok) => (L.mener = (dt) => {
    t += dt
    const s = sauter(t, de, vers, forme)
    // Sur la planchette, elle ne plie pas les pattes : son ventre passait à travers (Jérémie, 26/12).
    if (siege === 'dessus' ? t > forme.elan + 0.2 : siege && t < forme.elan + 0.2) s.accroupi = 0
    plume.racine.position.copy(s.pos)
    plume.racine.rotation.y = L.lacet
    plume.racine.updateMatrixWorld(true)
    vivre(plume, vie, { t: L.horloge, regard: s.enLair ? vers : R.camera.position, humeur: { content: 0.9 }, bouche: L.parle === 'plume' ? boucheEnCours() : 0, plus: s.accroupi ? [{ nom: 'accroupir', u: s.accroupi }] : [] })
    vie.image(dt)
    if (t >= dureeSaut(forme)) { L.mener = null; ok() }
  }))
}
const PAR_DESSUS: FormeSaut = { hauteur: 1.5, elan: 0.55, vol: 1.15, recue: 0.4, accroupi: 0.8 }
const DE_JOIE: FormeSaut = { hauteur: 0.38, elan: 0.14, vol: 0.42, recue: 0.14, accroupi: 0.5 }
async function troisBonds(): Promise<void> { for (let i = 0; i < 3; i++) await bond(plume.racine.position.clone(), DE_JOIE) }
async function sauterLeRavin(vers: Place): Promise<void> {
  L.lacet = Math.atan2(vers[0] - plume.racine.position.x, vers[1] - plume.racine.position.z)
  await bond(L.auSol(vers[0], vers[1]), PAR_DESSUS)
}
let ravinVu = false
async function leRavin(dire: Paroles, long: boolean): Promise<boolean> {
  const p = L.pagePassage(dire), T = RAVIN, premiere = !ravinVu
  ravinVu = true
  void L.voir('ravin', 1.6)
  await L.allerA(BORD, versJardin)
  if (premiere) await p.dire(T.vu)
  let trouve = false
  if (!saitOuvrir('ravin')) await p.dire(T.attend)
  else if (aLeSouvenir()) await p.dire(T.encore)
  else {
    await p.dire(T.demande)
    if (await veutOuvrir(p, { objets: ['ravin#tout'], faire: 'Sauter le ravin', continuer: 'Plus tard', relance: T.relance })) { await leJardin(p, long); trouve = true }
    else await p.dire(T.plusTard)
  }
  void L.voir('large', 1.6)
  await L.allerA([-4.6, -3.9, 1.2], [[-7.4, -4.1]])
  return trouve
}
async function leJardin(p: PageJeu, long: boolean): Promise<void> {
  const T = RAVIN, mots = long ? PANCARTE_JARDIN.long : PANCARTE_JARDIN.court, style = { matiere: 'bois', ecriture: 'imprimerie' } as const
  if (!motsPeints) { motsPeints = true; ecrire(R.renderer, jardin.pancarte, 'mots', mots, style, 2) }
  const vue = L.voir('saut', 1.2)
  await p.dire(T.pret)
  await vue
  await sauterLeRavin(ENTREE)
  void L.voir('jardin', 1.6)
  const place = j(0.35, 0, -1.75), d = j(RANG_VU, 0, 0)
  await L.allerA([place.x, place.z, Math.atan2(d.x - place.x, d.z - place.z) + 0.5])
  await p.dire(T.jardin)
  await p.dire(T.mots)
  const lire = async () => { await L.lire(jardin.pancarte, 'mots', mots, style); await L.voir('jardin', 0.8) }
  await lire()
  await p.dire(T.consigne)
  await choisirEnLisant(p, { objets: jardin.carottes.map((id) => ({ id, objet: 'carotte.' + id + '#tout' })), bon: BONNE_CAROTTE, lire, relis: T.relis, relance: T.relanceCarottes, bouton: 'Relire la pancarte' })
  await jardin.tirer(BONNE_CAROTTE, plume.versMonde(plume.position('head')).add(new Vector3(0, -0.2, 0)))
  await Promise.all([troisBonds(), p.dire(T.trouve)])
  await p.dire(T.retour)
  await L.allerA(ENTREE)
  void L.voir('saut', 1.0)
  await sauterLeRavin(BORD)
}
const RANG_VU = -0.9
// ─── La piste sous les fougères : le passage de Roussette (passage-piste.ts, terrier.ts) ───
const piste = brancherPiste(L, params.has('muet'))
let motsPeints = false

// ─── L'atelier de Noisette et Moka : la machine à inventions (jeu annexe 3 ; src/machine.ts, décor : machine-monde.ts) ───
const atelier = new Atelier(W.sol)
if (!params.has('muet')) atelier.son = jouerSon
R.monde.add(atelier.groupe)
{
  const g = monterPanneau(W.sol, R.renderer)
  R.monde.add(g)
  L.enPlus['atelier.panneau'] = { racine: g }
  const v = (a: Vector3, b: Vector3) => [...a.toArray(), ...b.toArray()]
  Object.assign(VUES, {
    cabane: [-7.2, y(-6.4, -18) + 2.1, -17.2, ATELIER.x - 0.4, ATELIER.y() + 1.6, ATELIER.z],
    atelier: v(atelier.point(0.45, 1.75, 6.1), atelier.point(0.3, 0.05, 0)),
    invention: v(atelier.point(1.0, 1.2, 4.5), atelier.point(1.0, 0.6, 0.2)),
  })
}
let ecureuilsLa = true
/** Les écureuils chez eux (Noisette à côté du rond de bois, Moka sur le toit de la machine), ou là où ils étaient. */
function chezEux(oui: boolean): void {
  if (!oui) return poserEcureuils(ecureuilsLa)
  ;[NOISETTE, MOKA].forEach((e, i) => {
    const [x, z, l] = DANS_L_ATELIER[i ? 'moka' : 'noisette']
    e.b.racine.visible = true
    e.trajet = e.vol = e.dans = null
    e.b.racine.position.copy(atelier.point(x, i ? TOIT : 0, z))
    e.lacet = ATELIER.lacet + l
  })
}
const machine = {
  /** De loin : la cabane, et eux qui appellent. */
  async appeler(): Promise<void> {
    chezEux(true)
    for (const e of ECUREUILS) void e.vie.jouer('saluer')
    await L.voir('cabane', 1.4)
  },
  async entrer(): Promise<void> {
    await L.noir(true)
    chezEux(true)
    L.o.sol = atelier.solIci
    const [x, z, l] = DANS_L_ATELIER.plume, p = atelier.point(x, 0, z)
    L.poser([p.x, p.z, ATELIER.lacet + l])
    L.poserVue('atelier')
    await L.noir(false)
  },
  tourner: (r: number, k: number) => atelier.tourner(r, k),
  async fabriquer(p: Phrase): Promise<void> {
    void L.voir('atelier', 0.6)
    await atelier.fabriquer(p)
    for (const e of ECUREUILS) void e.vie.jouer(e === MOKA ? 'applaudir' : 'joie')
    void L.vies.get(plume)!.jouer('joie')
  },
  /** De plus près, ou toute la terrasse. */
  regarder: (pres: boolean) => L.voir(pres ? 'invention' : 'atelier', 1.0),
  async sortir(dedans: boolean): Promise<void> {
    if (!dedans) { chezEux(false); return L.voir('jeu', 1.4) }
    await L.noir(true)
    atelier.vider()
    chezEux(false)
    L.o.sol = W.sol
    L.poser(LIEU.plume as Place)
    L.poserVue('jeu')
    await L.noir(false)
  },
}

// ─── La chanson de Pépin (jeu annexe 15 ; src/chanson.ts) : il est sorti de son tronc, à côté des fougères ───
{
  // `mots` : les deux tout en haut de l'image, le panneau tient les deux tiers du bas.
  const vue = (loin: number, vise: number) => { const c = L.auSol(JOUE.x - 0.7, JOUE.z + loin); return [c.x, Math.max(c.y + 1.0, JOUE.y + 0.9), c.z, JOUE.x - 0.7, JOUE.y + vise, JOUE.z] }
  VUES.chanson = vue(3.2, 0.12)
  VUES.mots = vue(2.9, -0.62)
  const m = new Mesh(new BoxGeometry(0.9, 1.0, 0.9), new MeshStandardMaterial({ visible: false }))
  m.position.copy(JOUE).y += 0.45
  R.monde.add(m)
  L.enPlus['pepin.flute'] = { racine: m }
}
let enMusique = false
/** Pépin court à sa place de flûtiste (s'il est en boule, il se déroule d'abord) ; `flute` : ce qu'il y fera, le dernier mot compte. */
let enChemin = false, flute = false
async function allerJouer(): Promise<void> {
  enChemin = true
  pepinRegarde = null
  void rougir(0)
  if (joue?.nom === 'cacher') await seDerouler()
  await courir(JOUE)
  enChemin = false
  pepinDehors(flute)
}
/** Dehors, tourné vers nous ; `joue` : il joue de la flûte tant qu'on ne lui dit pas d'arrêter. Déjà dehors, il y va en courant. */
function pepinDehors(joueAussi: boolean): void {
  flute = joueAussi
  if (enChemin) return
  if (pepin.racine.visible && pepin.racine.position.distanceTo(JOUE) > 0.1) { void allerJouer(); return }
  pepin.racine.visible = true
  pepin.racine.position.copy(JOUE)
  lacetPepin = -0.25
  if (joueAussi === enMusique) return
  enMusique = joueAussi
  // Il lève la flûte, se balance (le même balancement reprend sans saut, de 1,133 à 3,533 s), puis la baisse.
  if (!joueAussi) { void geste('flute', 4.6, 5.4).then(() => { if (!enMusique) joue = null }); return }
  void (async () => {
    await geste('flute', 0, 34 / 30)
    while (enMusique && pepin.racine.visible) await geste('flute', 34 / 30, 106 / 30)
  })()
}
const chanson = {
  async approcher(): Promise<void> {
    pepinDehors(true)
    musiqueIci('flute-pepin', 0.45)
    void L.voir('chanson', 1.6)
    await L.allerA([JOUE.x - 1.35, JOUE.z + 0.65, 1.0])      // un pas devant la souche du poème : plus près, elle avait le ventre et l'aile dedans
    musiqueIci(null, 0, 1.2)
    pepinDehors(false)
  },
  cadrer: (mots: boolean) => void L.voir(mots ? 'mots' : 'chanson', 1.2),
  fausseNote(): void { if (!params.has('muet')) jouerSon('grince-flute'); void viePepin.jouer('non', 0.8) },
  jouer(oui: boolean): void { pepinDehors(oui); musiqueIci(oui ? 'chanson-pepin' : null, 0.6, 1.5); if (!oui) void L.vies.get(plume)!.jouer('battre') },
  async revenir(): Promise<void> {
    void viePepin.jouer('saluer')
    void L.voir('jeu', 1.6)
    await L.allerA(LIEU.plume as Place)
  },
}

{
  // Le siège se touche (une boîte autour de lui, invisible).
  const m = new Mesh(new BoxGeometry(1.0, 1.5, 0.8), new MeshStandardMaterial({ visible: false }))
  m.position.copy(B.assise()).y += 0.7
  R.monde.add(m)
  L.enPlus.siege = { racine: m }
}
R.renderer.domElement.addEventListener('pointerdown', () => { if (assise && B.enRoute) B.tourner() })
poserEcureuils(true)
cam.poser(VUES.bas)
L.poser(LIEU.plume as Place)
L.demarrer()

let poemeEcrit = false
L.piloter({
  regler(e) {
    W.habitee(true)
    W.voieB(e.voie === 'B')
    if (typeof e.poeme === 'string' && !poemeEcrit) { ecrire(R.renderer, poeme, 'texte', e.poeme, { matiere: 'pierre', ecriture: 'imprimerie' }, 4); poemeEcrit = true }
    poeme.racine.visible = !e.poemeRamasse
    poserEcureuils(ecureuilsLa = !e.balancoireConnue)
    if (typeof e.poemeSigne === 'string') ecrirePoeme(e.poemeSigne)
    poserPepin((e.pepin as 'attend' | 'choix' | 'apres' | undefined) ?? null)
  },
  async arriver(depuis) {
    // D'en haut (l'alpage) ou d'en bas (la lisière : aussi quand on vient de la halte par le bouton).
    const haut = depuis === 'montagne.alpage'
    void L.voir(haut ? 'haut' : 'bas', 0.1)
    await L.arriver(haut ? 'montagne.alpage' : 'foret.lisiere')
  },
  async temps(montre) {
    if (montre.startsWith('un sentier en lacets')) { void L.voir('large', 2.4); await L.allerA(PLACES.tronc); }
    else if (montre.startsWith('une petite flûte')) { await L.voir('tronc', 1.6); await L.attendre(1.6) }
    else if (montre.startsWith('une boule à piquants file')) { void L.voir('pepin', 1.0); await filer(); await L.voir('tronc', 1.0) }
    else if (montre.startsWith('une boule à piquants roule hors du tronc')) { void L.voir('pepin', 1.0); await filer(true); await L.voir('large', 1.4) }
    else if (montre.startsWith('entre les arbres, on voit l’île')) { await L.voir('lac', 2.0); await L.attendre(2.0); await L.voir('tronc', 1.6) }
    else if (montre.startsWith('par terre, sur le sentier, un papier bleu')) { await L.voir('poeme', 1.6); await L.attendre(1.0) }
    else if (montre.startsWith('en haut de la pente, deux écureuils')) { ECUREUILS.forEach((e) => void e.vie.jouer(e === MOKA ? 'applaudir' : 'saluer')); await L.voir('ecureuils', 1.4) }
    else if (montre.startsWith('la flûte joue tout près')) await flutePres()
    else if (montre.startsWith('Plume pose le poème devant le tronc')) await sortirPepin()
    else if (montre.startsWith('Pépin rend le poème')) await rendreLePoeme()
    else if (montre.startsWith('Pépin s’applique')) await signerLePoeme()
    else if (montre.startsWith('Plume plie le papier bleu')) { void L.vies.get(plume)!.jouer('pencher'); await L.attendre(0.8); poeme.racine.visible = false; await L.attendre(0.6); void L.voir('large', 1.6) }
    else await L.attendre(1.2)
  },
  async lire(sur, texte) {
    if (sur === 'papier-bleu') { void L.vies.get(plume)!.jouer('pencher'); await L.lire(poeme, 'texte', texte, { matiere: 'papier', ecriture: 'imprimerie' }) }
    if (sur === 'poeme-signe') await lireLeSigne(texte)
  },
  // (le souvenir de Roussette se gagne dans le terrier même : la page du moteur n'a plus rien à donner)
  passage: (id, dire, long) => (id === 'ravin' ? leRavin(dire, long) : id === 'piste' ? piste.jouer(dire, long).then(() => false) : Promise.resolve(false)),
  /** Monter à l'alpage par la balançoire ; `avecEux` : Noisette et Moka servent de poids, sinon leur sac. */
  balancoire: monterEnBalancoire,
  /** La machine à inventions (src/machine.ts). */
  machine,
  /** La chanson de Pépin (src/chanson.ts). */
  chanson,
  /** Pépin attend qu'on choisisse : eux deux, la souche entre eux. */
  montrerPepin: () => L.voir('rencontre', 1.2),
  /** Pendant qu'on choisit entre la balançoire et le sentier : le panier d'en haut, avec les écureuils ou leur sac. */
  montrerBalancoire: () => L.voir('ecureuils', 1.4),
  partir: (vers: string) => L.partir(vers),
  /** Le moteur a ouvert des choses : la vue `jeu` les montre toutes (sentier, tronc, papier). */
  async toucher(ids) {
    // Pépin reprend sa flûte là où Plume l'écoutait : elle lui laisse la place.
    if (ids.includes('annexe:chanson')) { if (plume.racine.position.distanceTo(JOUE) < 1) await L.allerA(LIEU.plume as Place); pepinDehors(true) }
    void L.voir(ids.includes('papier-bleu') || ids.join() === 'tronc-creux' ? 'tronc' : 'jeu', 1.4); return L.toucher(ids, (id) => id !== 'balancoire' && !(id === 'montagne.alpage' && ids.includes('balancoire')))
  },
  etat: () => ({ ouverts: L.ouverts, pret: L.pret, pepin: pepin.racine.visible, poeme: poeme.racine.visible, lecture: L.enTrainDeLire, monte: { enRoute: B.enRoute, u: B.u, toupies: B.toupies, assise }, invention: atelier.invention && phrase(atelier.invention.phrase) }),
  figer: () => R.renderer.setAnimationLoop(null),
})
