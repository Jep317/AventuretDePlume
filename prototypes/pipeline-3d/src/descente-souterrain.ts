// Sous la poste, PILOTÉ par la page de la descente (descente.html, lot JE4, 24/12) : le tunnel, le terrier de Mamie Bérénice et,
// derrière la vieille porte, un bout de la galerie des grottes. Les mondes sont ceux du lot ED2 (souterrain-monde.ts) et du lot
// RG (grottes-monde.ts), inchangés ; un seul se montre à la fois.
//   - Le tunnel : Plume saute du trou, descend les marches ; l'enfant touche la corde, Plume la suit jusqu'au coude d'après.
//     La caméra suit derrière elle (on ne la tourne pas). Une seule direction à la fois : celle où l'on va.
//   - Le terrier : Mamie dans son fauteuil ; le brouillon lu de près, l'encrier, le secret, la vieille porte qui s'ouvre.
//   - La galerie : on passe la tête chez les grottes, et on revient par la même porte.
// Le moteur et la voix sont à la page de la descente ; ici, seulement la mise en scène.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { CatmullRomCurve3, Raycaster, Vector3, type DirectionalLight, type Object3D } from 'three'
import { Camera } from './camera'
import { ajouter, lire, placer } from './decor'
import { aZ, CHEMINS, le_long } from './grottes-relief'
import { monterGalerie } from './grottes-monde'
import { LieuPilote, placeDe, VITE, type Chose } from './lieu-pilote'
import type { DeclLieu } from './navigation'
import { chargerPolices } from './polices'
import { octets, rendu } from './rendu'
import { monterTerrier, monterTunnel } from './souterrain-monde'
import { cordeTunnel, TROU, TUNNEL_JEU } from './souterrain-relief'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import { PETIT } from './vie'
import FICHIER_TERRIER from '../scene/terrier.decor.json'
import FICHIER_TUNNEL from '../scene/sous-la-poste.decor.json'
import FICHIER_GALERIE from '../scene/galerie.decor.json'
import LIEU_TERRIER from '../scene/terrier.lieu.json'
import LIEU_TUNNEL from '../scene/sous-la-poste.lieu.json'
import LIEU_GALERIE from '../scene/galerie.lieu.json'
import './page.css'
import './halte.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.glb', '../modele/objets/terrier_*.glb', '../modele/objets/grottes_{porte_cadre,porte_battant,carrefour,crochet}.glb', '../modele/objets/{grenier_lanterne,poste_boule_papier,nature_champignon_luisant}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.png', '../modele/objets/terrier_*.png', '../modele/objets/grottes_{porte_cadre,porte_battant,carrefour,crochet}.png', '../modele/objets/{grenier_lanterne,poste_boule_papier,nature_champignon_luisant}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,berenice}/{plume,berenice}.json', '../modele/objets/terrier_*.json', '../modele/objets/grottes_{porte_cadre,porte_battant,carrefour,crochet}.json', '../modele/objets/{grenier_lanterne,poste_boule_papier,nature_champignon_luisant}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
await chargerPolices({ Andika: andika })

const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
R.orbit.maxDistance = 12
R.monde.traverse((o) => {
  const l = o as DirectionalLight
  if (l.isDirectionalLight && l.castShadow) {
    l.position.set(1.5, 7, 4)
    Object.assign(l.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 })
    l.shadow.camera.updateProjectionMatrix()
  }
})
// Le terrier et la galerie montrent la même porte : celle de la galerie prend un autre nom.
const D_TUNNEL = lire(FICHIER_TUNNEL), D_TERRIER = lire(FICHIER_TERRIER)
const D_GALERIE = lire(FICHIER_GALERIE).map((d) => ({ ...d, id: `g:${d.id}`, ...(d.sur ? { sur: `g:${d.sur}` } : {}) }))
const DECOR = [...D_TUNNEL, ...D_TERRIER, ...D_GALERIE]
const T = await Tableau.monter(ajouter({ nom: 'sous la poste', meubles: [], objets: [], jeu: 0.002, personnages: [{ id: 'plume', modele: 'plume', en: [0, 0], lacet: 0 }, { id: 'berenice', modele: 'berenice', en: [0, 0], lacet: 0 }] } as unknown as DefTableau, DECOR), res)
placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
const M = (id: string): Objet => { const o = T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
const plume = T.persos.get('plume')!, mamie = T.persos.get('berenice')!
const tunnel = monterTunnel(R, M, plume.racine), terrier = monterTerrier(R, M, D_TERRIER), galerie = monterGalerie(R, (id) => M(`g:${id}`), plume.racine)
R.monde.add(tunnel.groupe, terrier.groupe, galerie.groupe)
tunnel.planche(1, true)
galerie.derouler(1)
galerie.tache(true)
galerie.porte.ouvrir(1, true)
const cam = new Camera(R)

// ─── Le tunnel : des mètres le long de la corde ───────────────────────────────────────────────────────
const COURBE = new CatmullRomCurve3(TUNNEL_JEU), LONG = COURBE.getLength(), CORDE = cordeTunnel()
const borne = (s: number) => Math.min(LONG - 0.4, Math.max(0.9, s))
const auMetre = (s: number) => le_long(TUNNEL_JEU, borne(s) / LONG)
/** Les haltes de Plume (mètres depuis le fond du trou) ; au bout, le terrier. */
const HALTES = [3.3, 6.6, 9.9], AU_BOUT = LONG - 1.3
const PIED = new Vector3(0, 0, -0.62)
/** Où elle pose les pieds sur les marches, sous le trou, de haut en bas (le dessus est lu sur l'objet). Pas sur la plus haute :
 *  sa tête y touchait le plancher de la poste (Jérémie, 26/12). */
const MARCHES = (() => {
  const r = new Raycaster(), o = M('marches').racine
  o.updateWorldMatrix(true, true)
  return [0.09, -0.18].map((z) => { r.set(new Vector3(0, 1.1, z), new Vector3(0, -1, 0)); return new Vector3(0, r.intersectObject(o, true)[0]?.point.y ?? 0, z) })
})()
const DEHORS = new Vector3(0, TROU.y + 0.75, 0.1)
/** Le trou est plus étroit que sa tête : elle y rapetisse, comme à la poste (poste-mystere.ts). */
const ECHELLE = plume.racine.scale.x
const tailleAuTrou = () => 1 - 0.32 * Math.max(0, Math.min(1, (plume.racine.position.y - MARCHES[0].y) / 0.35))
/** Derrière Plume, à hauteur de sa tête, un peu du côté libre (la corde est à main gauche en allant au terrier). */
function vueDerriere(s: number, sens: 1 | -1): number[] {
  const a = auMetre(s - sens * 1.75), b = auMetre(s + sens * 1.7), o = a.p.clone().addScaledVector(a.droite, 0.12)
  return [o.x, o.y + 1.02, o.z, b.p.x, b.p.y + 0.5, b.p.z, 60]
}
let ou = 0, sens: 1 | -1 = 1
/** La caméra suit le tunnel tant que Plume y marche. */
let suit = false, oeil = 0
const troncon = (de: number, a: number) => { const n = Math.max(1, Math.round(Math.abs(a - de) / 0.36)); return Array.from({ length: n }, (_, i) => auMetre(de + ((a - de) * (i + 1)) / n).p) }
async function suivre(a: number): Promise<void> { suit = true; const de = ou; ou = a; await L.parLesPoints(troncon(de, a)); suit = false }
/** Où elle en est, en mètres, d'après sa place. */
const metre = () => { const p = plume.racine.position; let m = 0, d = Infinity; for (let s = 0.9; s < LONG; s += 0.05) { const e = COURBE.getPointAt(s / LONG).distanceToSquared(p); if (e < d) { d = e; m = s } } return m }
/** La corde devant elle : ce que l'enfant touche. */
function bout(vers: string): DeclLieu {
  // Le rond est sur la corde juste à côté d'elle (plus loin, sa tête le cacherait) ; toute la corde qu'on voit se touche.
  const pres = auMetre(ou + sens * 0.35).p
  const k = CORDE.reduce((m, p, i) => (p.distanceTo(pres) < CORDE[m].distanceTo(pres) ? i : m), 0)
  const zones = [0, -2, 2, 4, 6].flatMap((d) => { const p = CORDE[k + d * sens]; return p ? [{ centre: p.toArray() as [number, number, number], taille: [0.42, 0.42, 0.56] as [number, number, number] }] : [] })
  const ici = plume.racine.position, loin = auMetre(ou + sens * 2.6).p, r = CORDE[k]
  return { ...(LIEU_TUNNEL as unknown as DeclLieu), plume: [ici.x, 0, ici.z], touchables: [{ vers, zones, ...(vers === 'grottes.terrier' ? { nom: 'La corde' } : {}), rond: [r.x, r.y, r.z], chemin: [[ici.x, ici.z], [loin.x, loin.z]] }] } as DeclLieu
}

// ─── Le terrier et la galerie ─────────────────────────────────────────────────────────────────────────
const F = M('fauteuil'), ASSISE = (F.fiche.places!.assis as { assise?: number }).assise!
const solGalerie = (_x: number, z: number) => { const c = CHEMINS.entree; return le_long(c, aZ(c, z)).p.y }
const G_PORTE = placeDe(M('g:porte'), 'plume')
/** Ici, seulement la porte : la galerie se joue ailleurs (grottes-jeu.ts). */
const DECL_GALERIE = {
  ...(LIEU_GALERIE as unknown as DeclLieu), plume: [-0.05, -6.5, 0.9],
  touchables: [{ vers: 'grottes.terrier', objets: ['g:porte#porte'], chemin: [[-0.05, -6.5], [G_PORTE[0], G_PORTE[1]], [1.35, -5.6]] }],
} as unknown as DeclLieu
const CHOSES: Record<string, Chose> = {
  feuilles: { objets: ['feuilles#brouillon', 'feuilles'], place: [-0.62, -0.02, 2.2] },
  fauteuil: { objets: ['perso:mamie-berenice'], place: [-0.62, -0.02, 2.2] },
}
const VUES: Record<string, number[]> = {
  terrier: [...LIEU_TERRIER.vue, LIEU_TERRIER.fov],
  arrivee: [-1.15, 1.15, 1.35, 1.1, 0.5, -0.75, 56],
  mamie: [1.05, 1.1, 1.05, -0.06, 0.46, -0.45, 50],
  table: [0.03, 1.12, 0.66, 0.07, 0.32, -0.4, 42],
  encrier: [-0.12, 0.72, 0.02, -0.02, 0.36, -0.6, 40],
  porte: [0.35, 1.05, 1.15, -1.75, 0.55, -0.75, 54],
  marches: [0.35, 0.85, -2.3, -0.02, 0.72, 0.1, 58],
  galerie: [-1.0, 1.25, -4.1, 0.65, 0.68, -6.0, 62],
}

type Lieu = 'village.sous-la-poste' | 'grottes.terrier' | 'grottes.galerie'
let ici: Lieu | null = null
const L = new LieuPilote({
  R, cam, plume, lieu: LIEU_TERRIER as unknown as DeclLieu, choses: CHOSES, vues: VUES, M: (id) => T.meubles.get(id),
  sol: (x, z) => (ici === 'grottes.galerie' ? solGalerie(x, z) : terrier.sol(x, z)),
  autres: { 'mamie-berenice': mamie },
  image(t, dt) {
    plume.racine.scale.setScalar(ECHELLE * (ici === 'village.sous-la-poste' ? tailleAuTrou() : 1))
    if (ici === 'village.sous-la-poste') tunnel.image(t, dt)
    else if (ici === 'grottes.galerie') galerie.image(t, dt)
    else terrier.image(t, dt)
    if (suit) { oeil += (metre() - oeil) * Math.min(1, dt * 4); cam.poser(vueDerriere(oeil, sens), true) }
  },
})
cam.ouvrir(54)

function montrer(l: Lieu): void {
  if (l === ici) return
  ici = l
  for (const W of [tunnel, terrier, galerie]) W.entrer(false)
  const W = l === 'village.sous-la-poste' ? tunnel : l === 'grottes.terrier' ? terrier : galerie
  W.entrer(true)
  const g: Object3D = W.groupe
  g.add(plume.racine)
  mamie.racine.visible = l === 'grottes.terrier'
  cam.figee = l !== 'grottes.terrier'
  L.o.lieu = l === 'grottes.galerie' ? DECL_GALERIE : (LIEU_TERRIER as unknown as DeclLieu)
}
terrier.groupe.add(mamie.racine)
mamie.racine.position.copy(F.racine.position)
mamie.racine.rotation.y = F.racine.rotation.y
mamie.asseoir({ hauteur: ASSISE, dos: 0.1 })
montrer('grottes.terrier')
L.poser(LIEU_TERRIER.plume as [number, number, number])
cam.poser(VUES.terrier, true)
L.demarrer()

/** Arriver dans le tunnel : par le trou (les marches une à une), ou par le terrier. */
async function dansLeTunnel(depuis: string | null, vers: 1 | -1): Promise<void> {
  sens = vers
  if (depuis === 'village.poste') {
    plume.racine.position.copy(DEHORS)
    L.lacet = Math.PI
    cam.poser(VUES.marches, true)
    void L.noir(false)
    await L.bondir([...MARCHES, PIED], PETIT)
    await L.attendre(0.3)
    ou = metre()
    oeil = ou
    await suivre(HALTES[0])
  } else {
    ou = oeil = sens > 0 ? HALTES[0] : AU_BOUT - 1.5
    const a = auMetre(ou)
    plume.racine.position.copy(a.p)
    L.lacet = Math.atan2(a.t.x, a.t.z) + (sens > 0 ? 0 : Math.PI)
    cam.poser(vueDerriere(ou, sens), true)
    await L.noir(false)
  }
}
/** Suivre la corde, un bout à chaque toucher, jusqu'au terrier ou jusqu'à la poste. */
async function suivreLaCorde(ids: string[]): Promise<string> {
  const vers = sens > 0 ? 'grottes.terrier' : 'village.poste'
  if (!ids.includes(vers)) sens = sens > 0 ? -1 : 1
  const id = sens > 0 ? 'grottes.terrier' : 'village.poste'
  for (;;) {
    const reste = sens > 0 ? HALTES.filter((h) => h > ou + 0.5) : [...HALTES].reverse().filter((h) => h < ou - 0.5)
    L.o.lieu = bout(id)
    await L.toucher([id], false)
    if (reste.length) { await suivre(reste[0]); continue }
    if (sens > 0) await suivre(AU_BOUT)
    else {
      await suivre(metreDuPied)
      cam.poser(VUES.marches, true)
      await L.bondir([...[...MARCHES].reverse(), DEHORS], PETIT)
    }
    await L.noir(true)
    return id
  }
}
const metreDuPied = 1.0 + 0.62

let resolu = false, texte = ''
const dansLeTerrier = () => {
  terrier.porte.ouvrir(resolu ? 1 : 0, true)
  if (texte) terrier.brouillon(texte)
}
L.piloter({
  regler(e) {
    resolu = e.resolu === true
    if (typeof e.brouillon === 'string') texte = e.brouillon
    const l = String(e.lieu) as Lieu
    if (l === ici) return
    montrer(l)
    if (l === 'grottes.terrier') dansLeTerrier()
    sens = e.sens === 'poste' ? -1 : 1
  },
  async arriver(depuis) {
    if (ici === 'village.sous-la-poste') return dansLeTunnel(depuis, sens)
    void L.noir(false)
    if (ici === 'grottes.galerie') {
      cam.poser(VUES.galerie, true)
      L.poser([G_PORTE[0] + 0.5, G_PORTE[1], -Math.PI / 2])
      await L.parLesPoints([L.auSol(G_PORTE[0], G_PORTE[1]), L.auSol(-0.05, -6.5)])
      L.lacet = 0.9
      return
    }
    cam.poser(VUES[depuis === 'village.sous-la-poste' ? 'arrivee' : 'terrier'], true)
    await L.arriver(depuis)
  },
  async temps(montre) {
    const s = (p: string) => montre.startsWith(p)
    if (s('un tunnel de terre')) await L.attendre(1.4)
    else if (s('un terrier tout rond')) { await L.voir('terrier', 1.8); await L.attendre(0.8); await L.voir('mamie', 1.8) }
    else if (s('à côté du brouillon')) { await L.voir('encrier', 1.4); await L.attendre(2.0); void L.voir('mamie', 1.8) }
    else if (s('Mamie ouvre sa vieille porte')) {
      await L.voir('porte', 1.6)
      L.tourner(M('porte').position)
      terrier.porte.ouvrir(1)
      await L.attendre(2.6)
      void L.voir('terrier', 2.0)
    } else await L.attendre(1.2)
  },
  async lire(sur, t) {
    if (sur !== 'brouillon-de-mamie') return
    texte = t
    terrier.brouillon(t)
    plume.racine.visible = false          // sa tête cacherait la feuille
    await L.lire(M('feuilles'), 'brouillon', t, { matiere: 'papier', ecriture: 'imprimerie' })
    plume.racine.visible = true
  },
  async toucher(ids) {
    if (ici === 'village.sous-la-poste') return suivreLaCorde(ids)
    if (ici === 'grottes.terrier') void L.voir(ids.includes('feuilles') ? 'mamie' : 'terrier', 1.5)
    // La porte de la galerie est étroite : Plume la passe au milieu, à pied. En la contournant, elle entrait dans le bois (Jérémie, 24/12).
    const parLaPorte = ici === 'grottes.galerie'
    const id = await L.toucher(ids, !parLaPorte)
    if (parLaPorte) await L.parLesPoints([L.auSol(G_PORTE[0], G_PORTE[1]), L.auSol(1.5, G_PORTE[1])])
    if (id.includes('.')) await L.noir(true)
    else if (id === 'fauteuil') await L.voir('mamie', 1.4)
    return id
  },
  etat: () => ({ lieu: ici, ouverts: L.ouverts, pret: L.pret, lecture: L.enTrainDeLire, porte: terrier.porte.k, metre: ou, sens, plume: plume.racine.position.toArray().map((x) => Math.round(x * 100) / 100), vite: VITE }),
})
