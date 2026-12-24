// Banc d'essai des petits objets et des gestes du mystère (lot ED3, 24/12) : six coins de la même pièce vide, un par geste.
// Les meubles gris ne sont que des appuis d'essai : les vrais sont ceux du terrier (ED2) et de la poste (ED1).
//   #scene=mamie | patte | pepin | cachette | meuble | boulangerie
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { BoxGeometry, CylinderGeometry, Mesh, MeshStandardMaterial, Quaternion, Vector3, type BufferGeometry, type Object3D } from 'three'
import { mainVers } from './deux-mains'
import { devoiler, EcrireALaPlume, feuille } from './ecrire-plume'
import { plaque, poser } from './etiquette'
import { entre } from './gestes'
import { ecrire, vueDePres, type Style } from './lire'
import { DUREE, PatteQuiSort } from './patte'
import type { Couche, Personnage } from './personnage'
import { caleQuiPousse, petitsPas, pousser, pousserDeLaBequille, reculPourPousser } from './pousser'
import { octets, rendu } from './rendu'
import { Rougir } from './rougir'
import { SeCacher, type Cachette } from './se-cacher'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Vivant, vivre } from './vie'
import './page.css'

const GLB = import.meta.glob(['../modele/{plume,pepin,berenice,barnabe,rosalie}/{plume,pepin,berenice,barnabe,rosalie}.glb', '../modele/objets/{lettre_violette,terrier_plume_oie,poste_sac,qg_porte,qg_vieux_meuble,poste_bequille,boulangerie_carnet,boulangerie_tarte_mures}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,pepin,berenice,barnabe}/{plume,pepin,berenice,barnabe}.png', '../modele/berenice/berenice_patte.png', '../modele/rosalie/rosalie_mures.png', '../modele/objets/{lettre_violette,terrier_plume_oie,poste_sac,qg_porte,qg_vieux_meuble,poste_bequille,boulangerie_carnet,boulangerie_tarte_mures}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,pepin,berenice,barnabe,rosalie}/{plume,pepin,berenice,barnabe,rosalie}.json', '../modele/objets/{lettre_violette,terrier_plume_oie,poste_sac,qg_porte,qg_vieux_meuble,poste_bequille,boulangerie_carnet,boulangerie_tarte_mures}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
for (const [nom, f] of [['Playwrite FR Trad', attachee], ['Andika', andika]] as const) {
  const p = new FontFace(nom, octets(f))
  await p.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(p)
}

// ─── Les six coins : chacun à 8 m de l'autre, un seul montré à la fois ────────────────────────────
type Scene = 'mamie' | 'patte' | 'pepin' | 'cachette' | 'meuble' | 'boulangerie'
const X: Record<Scene, number> = { mamie: 0, patte: 8, pepin: 16, cachette: 24, meuble: 32, boulangerie: 40 }
const M = { assise: 0.108, table: 0.32, bord: 0.19, papier: 0.3, rayon: 0.4 }        // les cotes données au terrier (ED2)
const TP = 0.25                                                          // la tablette où Pépin signe
const DEF = {
  nom: 'Objets et gestes du mystère', jeu: 0.002, objets: [],
  meubles: [
    { id: 'lettre.mamie', objet: 'lettre_violette', en: [X.mamie - 0.03, M.papier], y: M.table, lacet: Math.PI },
    { id: 'plume.mamie', objet: 'terrier_plume_oie', en: [X.mamie, 0.3] },
    { id: 'lettre.patte', objet: 'lettre_violette', en: [X.patte, 0] },
    { id: 'lettre.pepin', objet: 'lettre_violette', en: [X.pepin - 0.03, 0.3], y: TP, lacet: Math.PI },
    { id: 'plume.pepin', objet: 'terrier_plume_oie', en: [X.pepin, 0.3] },
    { id: 'sac', objet: 'poste_sac', echelle: 1.4, en: [X.cachette, 0.5] },
    { id: 'porte', objet: 'qg_porte', en: [X.cachette, 0.35] },
    { id: 'meuble', objet: 'qg_vieux_meuble', en: [X.meuble, 0], lacet: Math.PI / 2 },
    { id: 'bequille', objet: 'poste_bequille', en: [X.meuble - 0.95, -0.75] },
    { id: 'carnet', objet: 'boulangerie_carnet', en: [X.boulangerie + 0.42, 0.62], y: 0.53, lacet: -0.15 },
    { id: 'tarte', objet: 'boulangerie_tarte_mures', en: [X.boulangerie - 0.32, 0.6], y: 0.53 },
  ],
  personnages: [
    { id: 'mamie', modele: 'berenice', en: [X.mamie, 0] }, { id: 'patte', modele: 'berenice', en: [X.patte, 0] },
    { id: 'pepin', modele: 'pepin', en: [X.pepin, 0] }, { id: 'plume', modele: 'plume', en: [X.cachette, 0] },
    { id: 'pousseur', modele: 'plume', en: [X.meuble + 0.08, -0.72] }, { id: 'barnabe', modele: 'barnabe', en: [X.meuble - 0.55, -1.0], lacet: 0.05 },
    { id: 'rosalie', modele: 'rosalie', en: [X.boulangerie, 0.1] },
  ],
}
const R = rendu($<HTMLCanvasElement>('#vue'))
const T = await Tableau.monter(DEF as unknown as DefTableau, res)
for (const m of DEF.meubles as { id: string; y?: number }[]) if (m.y) T.meubles.get(m.id)!.racine.position.y = m.y
const parNom = new Map(Object.entries(PNG).map(([c, u]) => [c.split('/').pop()!, u]))
await R.habiller(T, (c) => parNom.get(c === 'patte/berenice.png' ? 'berenice_patte.png' : c === 'rosalie/rosalie.png' ? 'rosalie_mures.png' : c.split('/').pop()!)!)
const P = (id: string): Personnage => T.persos.get(id)!
const O = (id: string) => T.meubles.get(id)!

const decor = new Map<Scene, Object3D[]>()
function bloc(scene: Scene, g: BufferGeometry, x: number, y: number, z: number, couleur = '#B9AE9C'): Mesh {
  const m = new Mesh(g, new MeshStandardMaterial({ color: couleur, roughness: 0.9 }))
  m.position.set(X[scene] + x, y, z)
  m.castShadow = m.receiveShadow = true
  R.monde.add(m)
  decor.set(scene, [...(decor.get(scene) ?? []), m])
  return m
}
bloc('mamie', new BoxGeometry(0.5, M.assise, 0.36), 0, M.assise / 2, -0.02)
bloc('mamie', new CylinderGeometry(M.rayon, M.rayon, 0.03, 40), 0, M.table - 0.015, M.bord + M.rayon, '#A57C52')
bloc('mamie', new CylinderGeometry(0.03, 0.035, 0.05, 20), -0.2, M.table + 0.025, M.papier + 0.1, '#3B2A55')
bloc('pepin', new BoxGeometry(0.5, 0.03, 0.34), 0, TP - 0.015, 0.36, '#A57C52')
bloc('boulangerie', new BoxGeometry(1.5, 0.53, 0.42), 0, 0.265, 0.68, '#C49A6C')
const comptoir = bloc('cachette', new BoxGeometry(1.0, 0.62, 0.3), 0, 0.31, 0.5, '#B98552')
const planche = bloc('patte', new BoxGeometry(0.5, 0.025, 0.55), 0, 0, 0, '#9A6B42')
bloc('patte', new BoxGeometry(0.46, 0.4, 0.5), -0.23, -0.6, 0, '#1C130C')                    // le noir du trou
for (const [x, z, l, p] of [[1, 0, 2, 3], [-0.23, 0.875, 0.46, 1.25], [-0.23, -0.875, 0.46, 1.25], [-1.23, 0, 1.54, 3]]) bloc('patte', new BoxGeometry(l, 0.3, p), x, -0.15, z, '#C69A66')
const DANS: Record<Scene, string[]> = {
  mamie: ['mamie', 'lettre.mamie', 'plume.mamie'], patte: ['patte', 'lettre.patte'], pepin: ['pepin', 'lettre.pepin', 'plume.pepin'],
  cachette: ['plume', 'sac', 'porte'], meuble: ['pousseur', 'barnabe', 'meuble', 'bequille'], boulangerie: ['rosalie', 'carnet', 'tarte'],
}
R.monde.updateMatrixWorld(true)

// ─── Les gestes ──────────────────────────────────────────────────────────────────────────────────
const VIOLET: Style = { matiere: 'papier', ecriture: 'attachee' }
P('mamie').asseoir({ hauteur: M.assise })
const mamie = new EcrireALaPlume(P('mamie'), O('plume.mamie')), papierMamie = feuille(O('lettre.mamie'), 'texte', 3)
const pepin = new EcrireALaPlume(P('pepin'), O('plume.pepin')), papierPepin = feuille(O('lettre.pepin'), 'texte', 1)
const eNom = O('lettre.pepin').fiche.etiquettes![0]
const nom = poser(plaque(R.renderer, 'Pépin ♪', 'Playwrite FR Trad', eNom.largeur, eNom.hauteur, '#2F5FA8', null, 1), eNom)
O('lettre.pepin').racine.add(nom)
const rouge = new Rougir(P('pepin'))
const patte = new PatteQuiSort(P('patte'), O('lettre.patte'), { bord: new Vector3(X.patte, 0, 0), vers: new Vector3(1, 0, 0), pose: new Vector3(X.patte + 0.2, 0.001, 0) })
// Le carnet : la commande de Rosalie, dans sa main attachée (les trois longueurs du document de la fin, PROPOSÉES).
const CARNET = ['Tarte aux mûres. Mes pattes sont violettes !', 'Mardi : une tarte aux mûres pour Hector. Mes pattes sont toutes violettes !', 'Mardi : une tarte aux mûres pour Hector. Mes pattes sont toutes violettes ! Ne pas oublier le sucre.']
let page = ecrire(R.renderer, O('carnet'), 'texte', CARNET[0], VIOLET, 9)
const bequilleRangee = { pos: O('bequille').racine.position.clone(), q: O('bequille').racine.quaternion.clone() }
let cachette: Cachette = 'sac'

const VUES: Record<Scene, [number[], string, number]> = {
  mamie: [[0.95, 0.85, 1.35, 0, 0.38, 0.3], 'Mamie Bérénice écrit à la plume, assise dans son fauteuil', 9],
  patte: [[0.95, 0.55, 0.85, 0.06, 0.05, 0], 'Le bras seul qui sort de la planche', DUREE + 1.2],
  pepin: [[0.55, 0.66, 1.1, 0, 0.4, 0.1], 'Pépin rougit, puis signe son poème', 9],
  cachette: [[0.5, 1.15, 2.8, 0, 0.5, 0.2], 'Plume se cache et guette', 6],
  meuble: [[2.3, 1.35, -0.3, -0.1, 0.45, -0.25], 'Plume et Barnabé poussent le vieux meuble', 8],
  boulangerie: [[0.35, 1.25, 2.2, 0, 0.72, 0.3], 'Rosalie, ses pattes violettes, la tarte et le carnet', 6],
}
const JOUE: Record<Scene, (t: number) => void> = {
  mamie(t) {
    const b = P('mamie'), k = entre(t, 0.2, 1)
    corps('mamie', t, k * 0.3, new Vector3(...papierMamie.centre.toArray()))
    // Sa main gauche tient la feuille, pendant que la droite écrit.
    mainVers(b, 'L', papierMamie.centre.clone().addScaledVector(papierMamie.droite, -0.085).setY(M.table + 0.006), new Vector3(0, -1, 0), new Vector3(-0.45, 0, 0.9), k)
    mamie.ecrire(papierMamie, (t - 1) / 7, t, k)
  },
  patte(t) { patte.image(t - 0.4) },
  pepin(t) {
    const k = entre(t, 3, 3.8) * (1 - entre(t, 7.6, 8.4))
    rouge.dose = entre(t, 0.8, 2)
    corps('pepin', t, k * 0.6, t < 3 ? new Vector3(X.pepin + 0.5, 0.75, 2) : papierPepin.centre, [{ nom: 'timide', u: entre(t, 0.8, 1.6) * (1 - entre(t, 2.6, 3.2)) }])
    pepin.ecrire(papierPepin, (t - 3.9) / 3.4, t, k)
    if (k < 0.02) { O('plume.pepin').racine.position.set(X.pepin - 0.14, TP + 0.006, 0.3); O('plume.pepin').racine.rotation.set(Math.PI / 2, 0, 0.3) }
    devoiler(nom, Math.max(0, ((t - 3.9) / 3.4) / 0.85))
  },
  cachette(t) {
    const c = new SeCacher(P('plume'), cachette, 1), k = entre(t, 0.3, 1.1), g = entre(t, 2.2, 2.9) * (1 - entre(t, 4.6, 5.2))
    P('plume').racine.position.x = X.cachette + (cachette === 'porte' ? 0.32 : 0)
    corps('plume', t, 0, new Vector3(X.cachette + 1.2, 0.3, 3), c.couches(k, g))
    c.image(k, g)
  },
  meuble(t) {
    const k = entre(t, 0.3, 1), effort = t > 1 ? 0.5 - 0.5 * Math.cos((t - 1) * 2.4) : 0
    const fait = 0.56 * entre(t, 1.2, 6.6), kf = k * (1 - entre(t, 6.9, 7.6))
    O('meuble').racine.position.z = fait
    const face = fait - 0.252
    const b = P('pousseur')
    b.racine.position.z = face - reculPourPousser(b)
    corps('pousseur', t, 0, new Vector3(X.meuble + 2, 0.75, face + 0.4), caleQuiPousse(kf, effort))
    pousser(b, { face: new Vector3(X.meuble + 0.08, 0.44, face), vers: new Vector3(0, 0, 1), ecart: 0.24, fait, k: kf })
    P('barnabe').racine.position.z = -0.27 - 0.66 + fait
    corps('barnabe', t, 0, new Vector3(X.meuble, 0.4, 0), caleQuiPousse(kf * 0.5, effort))
    petitsPas(P('barnabe'), fait, kf)
    pousserDeLaBequille(P('barnabe'), O('bequille'), { cible: new Vector3(X.meuble - 0.24, 0.42, face), k: kf, elan: 1 - effort, flanc: 'L', repos: bequilleRangee })
  },
  boulangerie(t) {
    const b = P('rosalie'), k = entre(t, 0.4, 1.2)
    corps('rosalie', t, 0, new Vector3(X.boulangerie + 0.2, 0.9, 3))
    for (const [c, s] of [['L', 1], ['R', -1]] as const) mainVers(b, c, new Vector3(X.boulangerie + s * 0.2, 1.0, 0.36), new Vector3(0, 0.1, 1), new Vector3(s * 0.3, 1, 0), k)
  },
}
const vies = new Map([...T.persos].map(([id, b], i) => [id, new Vivant(b, { graine: 3 + i, repertoire: [] })]))
function corps(id: string, t: number, penche: number, regard: Vector3, plus: Couche[] = []): void {
  const b = P(id)
  vivre(b, vies.get(id)!, { t, regard, ecoute: true, humeur: { content: 0.5 }, plus: penche > 0.001 ? [...plus, { nom: 'pencher', u: penche }] : plus })
  b.racine.updateMatrixWorld(true)
}

let scene: Scene = 'mamie'
function montrer(s: Scene): void {
  scene = s
  for (const [id, b] of T.persos) b.racine.visible = DANS[s].includes(id)
  for (const [id, o] of T.meubles) o.racine.visible = DANS[s].includes(id)
  for (const [n, l] of decor) for (const m of l) m.visible = n === s
  if (s === 'cachette') { O('sac').racine.visible = cachette === 'sac'; O('porte').racine.visible = cachette === 'porte'; comptoir.visible = cachette === 'comptoir' }
  if (s === 'patte') { planche.rotation.z = 0.42; planche.position.set(X.patte - 0.25 + 0.022, 0.11, 0) }
  const v = VUES[s][0]
  R.cadrer([v[0] + X[s], v[1], v[2], v[3] + X[s], v[4], v[5]])
  $('#quoi').textContent = VUES[s][1]
  $('#options').hidden = s !== 'cachette'
  t = 0
}
let t = 0
for (const [s, n] of [['mamie', 'Écrire'], ['patte', 'La patte'], ['pepin', 'Pépin'], ['cachette', 'Se cacher'], ['meuble', 'Pousser'], ['boulangerie', 'Rosalie']] as [Scene, string][]) {
  const b = document.createElement('button')
  b.textContent = n
  b.onclick = () => montrer(s)
  $('#scenes').append(b)
}
for (const [c, n] of [['sac', 'Le sac'], ['comptoir', 'Le comptoir'], ['porte', 'La porte']] as [Cachette, string][]) {
  const b = document.createElement('button')
  b.textContent = n
  b.onclick = () => { cachette = c; montrer('cachette') }
  $('#options').append(b)
}
montrer((new URLSearchParams(location.hash.slice(1)).get('scene') as Scene) in X ? (new URLSearchParams(location.hash.slice(1)).get('scene') as Scene) : 'mamie')
let avant = performance.now()
R.renderer.setAnimationLoop(() => {
  const n = performance.now(), dt = Math.min(0.1, Math.max(0, (n - avant) / 1000))
  avant = n
  t = (t + dt) % VUES[scene][2]
  for (const id of DANS[scene]) vies.get(id)?.image(dt)
  JOUE[scene](t)
  R.renderer.render(R.monde, R.camera)
})
void Quaternion
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(s: Scene, x: number, vue?: number[], c?: Cachette) {
    R.renderer.setAnimationLoop(null)
    if (c) cachette = c
    if (s !== scene || c) montrer(s)
    if (vue) R.cadrer([vue[0] + X[s], vue[1], vue[2], vue[3] + X[s], vue[4], vue[5]])
    JOUE[s](x)
    R.renderer.render(R.monde, R.camera)
  },
  scene: () => scene,
  /** Le carnet lu de près : la hauteur de ses mots à l'écran (28 points au moins, src/lisible.ts). */
  carnet(n: number) {
    R.renderer.setAnimationLoop(null)
    montrer('boulangerie')
    page.removeFromParent()
    page = ecrire(R.renderer, O('carnet'), 'texte', CARNET[n], VIOLET, 9)
    JOUE.boulangerie(0)
    R.cadrer(vueDePres(O('carnet'), 'texte', R.camera, 1.04))
    R.renderer.render(R.monde, R.camera)
    return R.ecrits().map((e) => e.px)
  },
  lettre: () => { const l = O('lettre.patte').racine; return [l.visible, l.position.x - X.patte, l.position.y] },
  manque: (id: string) => P(id).manque,
}
