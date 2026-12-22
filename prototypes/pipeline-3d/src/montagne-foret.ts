// La forêt des Murmures, PILOTÉE par la page de la montée (montagne.html, lot JLM, 22/12). Le monde : murmures-monde.ts
// (lot MF). Ce que le moteur y fait (montagne.ts, lot MM) : la montée en lacets, la flûte qui se tait, une boule à
// piquants qui file derrière le tronc creux, le papier bleu tombé sur le sentier (le poème, lu avec Plume), le tronc
// qu'on touche pour rien (une farce : la boule refile). Sorties : la lisière en bas, l'alpage en haut.
// PÉPIN (lot PP) n'est pas encore fait : à sa place, une petite boule à piquants PROVISOIRE (le fil de Pépin la
// remplacera : la place « pepin.cache » du tronc est prête).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { ConeGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three'
import { Camera } from './camera'
import { LieuPilote, placeDe, type Place } from './lieu-pilote'
import { ecrire } from './lire'
import { CHEMIN, distLigne, aLaPosition, ILE } from './murmures-relief'
import { monterMurmures, YEUX } from './murmures-monde'
import type { DeclLieu } from './navigation'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'
import LIEU from '../scene/murmures.lieu.json'
import './page.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{murmures_*,halte_lanterne,lisiere_chene,arbre_sapin,village_arbre,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_souche,place_papillon}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{murmures_*,halte_lanterne,lisiere_chene,arbre_sapin,village_arbre,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_souche,place_papillon}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{murmures_*,halte_lanterne,lisiere_chene,arbre_sapin,village_arbre,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_souche,place_papillon}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const f = new FontFace('Andika', octets(andika))
await f.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(f)

const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
const cam = new Camera(R)
R.camera.fov = 55
R.camera.updateProjectionMatrix()
const W = await monterMurmures(R, res, (c) => PNG['../modele/' + c])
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
const VUES: Record<string, number[]> = {
  large: (LIEU as unknown as DeclLieu).vue,
  bas: [1.2, y(1.5, 13) + 1.7, 15.5, 0.5, y(0, 3) + 1.2, 2],
  tronc: [t0.x - 3.4, t0.y + 1.5, t0.z + 1.9, t0.x + 0.3, t0.y + 0.4, t0.z],
  poeme: [p0.x - 1.6, p0.y + 1.3, p0.z + 1.8, p0.x, p0.y + 0.2, p0.z],
  lac: [YEUX.lacet.x, YEUX.lacet.y + 0.2, YEUX.lacet.z, ILE.x, -27, ILE.z],
  haut: [5.2, y(4.2, -24.8) + 1.9, -23.6, 15.5, y(10.5, -29.6) + 1.4, -36],
}

// ─── Pépin PROVISOIRE : une petite boule brune à piquants (le lot PP la remplacera) ───
const pepin = new Group()
{
  const brun = new MeshStandardMaterial({ color: '#6B4A2E', roughness: 0.9 })
  pepin.add(new Mesh(new SphereGeometry(0.11, 14, 10), brun))
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, h = 1 - (i + 0.5) / 13
    if (h < -0.6) continue
    const r = Math.sqrt(1 - h * h), d = new Vector3(Math.cos(a) * r, h, Math.sin(a) * r)
    const c = new Mesh(new ConeGeometry(0.025, 0.09, 5), brun)
    c.position.copy(d.clone().multiplyScalar(0.11))
    c.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), d)
    pepin.add(c)
  }
  pepin.visible = false
  R.monde.add(pepin)
}
const cache = placeDe(tronc, 'pepin.cache')
let roule: { de: Vector3; a: Vector3; t: number; d: number; fin: () => void } | null = null
function rouler(de: Vector3, a: Vector3, d: number): Promise<void> {
  pepin.visible = true
  pepin.position.copy(de)
  return new Promise((fin) => (roule = { de, a, t: 0, d, fin }))
}
const aCache = () => new Vector3(cache[0], (cache.y ?? y(cache[0], cache[2])) + 0.1, cache[1])
/** La boule à piquants file : d'à côté du sentier jusqu'au creux du tronc, et disparaît dedans. */
async function filer(depuisLeTronc = false): Promise<void> {
  const c = aCache()
  if (depuisLeTronc) {
    // la farce : elle sort du creux, roule sous les fougères, et revient s'y cacher
    const loin = c.clone().add(new Vector3(-1.4, 0, 0.9)); loin.y = y(loin.x, loin.z) + 0.1
    await rouler(c, loin, 0.7)
    await L.attendre(0.6)
    await rouler(loin, c, 0.8)
  } else {
    const de = c.clone().add(new Vector3(2.2, 0, 1.4)); de.y = y(de.x, de.z) + 0.1
    await rouler(de, c, 1.1)
  }
  pepin.visible = false
}

const L = new LieuPilote({
  R, cam, plume, lieu: LIEU as unknown as DeclLieu, sol: W.sol, M: (id) => W.T.meubles.get(id) ?? W.T.objets.get(id),
  vues: VUES,
  choses: {
    'papier-bleu': { objets: ['poeme#papier', 'poeme'], place: PLACES.poeme },
    'tronc-creux': { objets: ['tronc#creux'], place: PLACES.tronc },
  },
  image(t, dt) {
    W.image(t, dt)
    if (roule) {
      roule.t += dt
      const k = Math.min(1, roule.t / roule.d)
      pepin.position.lerpVectors(roule.de, roule.a, k)
      pepin.rotation.x += dt * 9
      if (k >= 1) { const r = roule; roule = null; r.fin() }
    }
  },
})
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
    else if (montre.startsWith('une boule à piquants file')) { void L.voir('tronc', 1.0); await filer() }
    else if (montre.startsWith('une boule à piquants roule hors du tronc')) { void L.voir('tronc', 1.0); await filer(true) }
    else if (montre.startsWith('entre les arbres, on voit l’île')) { await L.voir('lac', 2.0); await L.attendre(2.0); await L.voir('tronc', 1.6) }
    else if (montre.startsWith('par terre, sur le sentier, un papier bleu')) { await L.voir('poeme', 1.6); await L.attendre(1.0) }
    else if (montre.startsWith('Plume plie le papier bleu')) { void L.vies.get(plume)!.jouer('pencher'); await L.attendre(0.8); poeme.racine.visible = false; await L.attendre(0.6); void L.voir('large', 1.6) }
    else await L.attendre(1.2)
  },
  async lire(sur, texte) {
    if (sur === 'papier-bleu') { void L.vies.get(plume)!.jouer('pencher'); await L.lire(poeme, 'texte', texte, { matiere: 'papier', ecriture: 'imprimerie' }) }
  },
  /** Le moteur a ouvert des choses : la vue large les montre toutes (sentier, tronc, papier). */
  async toucher(ids) { void L.voir(ids.includes('papier-bleu') ? 'tronc' : 'large', 1.4); return L.toucher(ids) },
  etat: () => ({ ouverts: L.ouverts, pret: L.pret, pepin: pepin.visible, poeme: poeme.racine.visible, lecture: L.enTrainDeLire }),
  figer: () => R.renderer.setAnimationLoop(null),
})
