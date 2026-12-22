// L'alpage de Gisèle, PILOTÉ par la page de la montée (montagne.html, lot JLM, 22/12). Le monde : alpage-monde.ts
// (lot MA). Ce que le moteur y fait (montagne.ts, lot MM) : l'arrivée (les bêtes à l'abri, ou l'enclos couché et
// Chevrette tout en haut d'un rocher, selon la nuit), Gisèle qui reçoit la lettre de Rosalie (on la choisit dans la
// sacoche, on touche Gisèle), son petit mot pour Rosalie (lu avec Plume), et la pomme de Lucie posée sur la pierre
// plate : Chevrette la croque et donne sa clochette (bêtes à l'abri), ou redescend d'un bond et remonte en riant.
// Sorties : la forêt des Murmures (en bas), le sentier de crête vers l'observatoire (PROPOSÉ par le moteur, à l'ouest).
// LES BÊTES DE GISÈLE (des brebis, choix de Jérémie le 22/12) ne sont pas encore faites : l'étable fermée dit qu'elles
// sont à l'abri ; l'enclos reste vide en attendant (place prête : la terrasse de l'enclos).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three'
import { Camera } from './camera'
import { hauteur } from './alpage-relief'
import { monterAlpage } from './alpage-monde'
import { LieuPilote, placeDe, type Place } from './lieu-pilote'
import type { DeclLieu } from './navigation'
import type { Personnage } from './personnage'
import { Pancartes } from './pancartes'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'
import LIEU from '../scene/alpage.lieu.json'
import './page.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{plume,gisele,chevrette}/{plume,gisele,chevrette}.glb', '../modele/objets/{alpage_*,halte_lanterne,tempete_branche,tempete_debris,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,quai_nuage,place_papillon}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,gisele,chevrette}/{plume,gisele,chevrette}.png', '../modele/objets/{alpage_*,halte_lanterne,tempete_branche,tempete_debris,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,quai_nuage,place_papillon}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,gisele,chevrette}/{plume,gisele,chevrette}.json', '../modele/objets/{alpage_*,halte_lanterne,tempete_branche,tempete_debris,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,quai_nuage,place_papillon}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
for (const [nom, url] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const f = new FontFace(nom, octets(url))
  await f.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(f)
}

const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
const cam = new Camera(R)
R.camera.fov = 55
R.camera.updateProjectionMatrix()
R.orbit.maxPolarAngle = 1.9
const W = await monterAlpage(R, res, (c) => PNG['../modele/' + c], [{ id: 'gisele', modele: 'gisele', en: [-4, -2.5], lacet: 0 }, { id: 'chevrette', modele: 'chevrette', en: [8, -12], lacet: 0 }])
const { M } = W
const plume = W.T.persos.get('plume')!, gisele = W.T.persos.get('gisele')!, chevrette = W.T.persos.get('chevrette')!
const ferme = M('ferme'), rochers = M('rochers')
const poserA = (p: Personnage, pl: Place & { y?: number }) => { p.racine.position.set(pl[0], pl.y ?? hauteur(pl[0], pl[1]), pl[1]); p.racine.rotation.y = pl[2] }
poserA(gisele, placeDe(ferme, 'gisele'))
const PLACES = { ferme: placeDe(ferme, 'plume'), rochers: placeDe(rochers, 'plume') }
const CHEVRETTE = { haut: placeDe(rochers, 'chevrette.haut'), bas: placeDe(rochers, 'chevrette.bas'), cache: placeDe(rochers, 'chevrette.cache') }
poserA(chevrette, CHEVRETTE.bas)

// La pomme de Lucie, posée sur la pierre plate (zone « pomme » des rochers) : une petite pomme rouge.
const pomme = new Mesh(new SphereGeometry(0.06, 14, 10), new MeshStandardMaterial({ color: '#C8322A', roughness: 0.5 }))
{
  const z = rochers.fiche.zones!.pomme
  pomme.position.set(z.centre[0], z.centre[1] - z.demi[1] + 0.06, z.centre[2])
  pomme.visible = false
  rochers.racine.add(pomme)
}
const pommeMonde = () => { rochers.racine.updateMatrixWorld(true); return pomme.getWorldPosition(new Vector3()) }

// ─── Chevrette saute (un bond en arc d'une place à l'autre) ───
let bond: { de: Vector3; a: Vector3; t: number; d: number; h: number; fin: () => void } | null = null
function bondir(a: Vector3, d = 0.7, h = 0.9): Promise<void> {
  const de = chevrette.racine.position.clone()
  chevrette.racine.rotation.y = Math.atan2(a.x - de.x, a.z - de.z)
  return new Promise((fin) => (bond = { de, a, t: 0, d, h, fin }))
}
const vers = (pl: Place & { y?: number }) => new Vector3(pl[0], pl.y ?? hauteur(pl[0], pl[1]), pl[1])

// Les pancartes que Chevrette mélange (jeu annexe 24) : chacune devant ce dont elle parle.
const pancartes = new Pancartes(R, 'montagne.alpage', { etable: [-8.3, -1.7, 0.4], ferme: [-4.5, -0.9, 0.15], abreuvoir: [0.4, -0.3, 0], enclos: [5.0, -2.9, -0.25] }, hauteur)

const r0 = rochers.position, f0 = ferme.position
const VUES: Record<string, number[]> = {
  large: (LIEU as unknown as DeclLieu).vue,
  ferme: [-1.2, 1.7, 3.6, -4.6, 1.3, -3.4],
  enclos: [1.2, 3.2, 2.6, 6.6, 0.9, -6.6],
  rochers: [12.4, 3.4, -7.0, 8.2, 2.8, -14.0],
  pierre: [r0.x - 2.6, r0.y + 2.2, r0.z + 3.6, r0.x - 0.6, r0.y + 1.0, r0.z],
  sommet: [0.5, 1.8, 3.0, 0.5 + (M('lanterne').position.x - 0.5) * 0.4, 1.8 + (M('lanterne').position.y + 1 - 1.8) * 0.4, 3.0 + (M('lanterne').position.z - 3.0) * 0.4],
  pancartes: [-1.0, 5.0, 7.6, -1.2, 0.2, -2.6],
  mer: [0.5, 15, -5, -6, -9, 40],
  gisele: [f0.x + 2.4, 1.5, f0.z + 4.6, f0.x + 0.2, 1.1, f0.z + 0.6],
  crete: [3.0, 3.0, 6.0, -14, 1.0, -1.0],
}
const L = new LieuPilote({
  R, cam, plume, lieu: LIEU as unknown as DeclLieu, sol: hauteur, M: (id) => W.T.meubles.get(id) ?? W.T.objets.get(id) ?? pancartes.objet(id),
  vues: VUES,
  autres: { gisele, chevrette },
  choses: {
    gisele: { objets: ['perso:gisele', 'ferme#porte'], place: PLACES.ferme },
    'annexe:panneaux': { objets: ['perso:gisele', 'ferme#porte', ...pancartes.noms], place: PLACES.ferme },
    'pierre-plate': { objets: ['rochers#pomme'], place: PLACES.rochers },
  },
  image(t, dt) {
    W.image(t, dt)
    if (bond) {
      bond.t += dt
      const k = Math.min(1, bond.t / bond.d)
      chevrette.racine.position.lerpVectors(bond.de, bond.a, k)
      chevrette.racine.position.y += Math.sin(k * Math.PI) * bond.h
      if (k >= 1) { const b = bond; bond = null; b.fin() }
    }
  },
})
cam.poser(VUES.large)
L.poser(LIEU.plume as Place)
L.demarrer()

let bilan = 'protege'
L.piloter({
  regler(e) {
    bilan = String(e.bilan ?? 'protege')
    pancartes.suivre()
    W.etat(bilan === 'abime' ? 'matin-abime' : 'matin-protege')
    // Chevrette : tout en haut d'un rocher quand l'enclos est couché ; sinon au pied des rochers. Après la pomme :
    // partie au sommet (on ne la voit plus) ou revenue jouer au pied.
    if (e.chevrette === 'au-sommet') chevrette.racine.visible = false
    else poserA(chevrette, bilan === 'abime' && e.chevrette !== 'clochette' ? CHEVRETTE.haut : CHEVRETTE.bas)
  },
  async arriver(depuis) {
    void L.voir('large', 0.1)
    await L.arriver(depuis)
  },
  async temps(montre) {
    const s = (p: string) => montre.startsWith(p)
    if (s('des prés en pente')) { await L.voir('large', 2.0); await L.attendre(1.2); await L.voir('sommet', 2.4); await L.attendre(1.4); await L.voir('large', 2.0) }
    else if (s('les ') && montre.includes('broutent dans l’enclos')) { await L.voir('enclos', 1.8); await L.attendre(1.8) }
    else if (s('l’enclos est vide')) { await L.voir('enclos', 1.8); await L.attendre(1.2); await L.voir('rochers', 1.8); void L.vies.get(chevrette)!.jouer('rire'); await L.attendre(1.4) }
    else if (s('tout en bas, sur la mer')) { await L.voir('mer', 2.0); await L.attendre(2.0); await L.voir('large', 1.8) }
    else if (s('Gisèle lit la lettre')) { await L.voir('gisele', 1.4); void L.vies.get(gisele)!.jouer('oui'); await L.attendre(1.6) }
    else if (s('elle tricote')) { void L.vies.get(gisele)!.jouer('expliquer'); await L.attendre(1.8) }
    else if (s('Gisèle griffonne')) { void L.vies.get(gisele)!.jouer('pencher'); await L.attendre(1.6) }
    else if (s('Plume range le petit mot')) { void L.vies.get(plume)!.jouer('oui'); await L.attendre(1.0) }
    else if (s('Chevrette joue à cache-cache')) { await L.voir('pierre', 1.6); await bondir(vers(CHEVRETTE.cache), 0.6, 0.5); await L.attendre(0.6); await bondir(vers(CHEVRETTE.bas), 0.6, 0.5) }
    else if (s('Chevrette saute de rocher en rocher')) { await L.voir('rochers', 1.6); void L.vies.get(chevrette)!.jouer('hourra'); await L.attendre(1.6) }
    else if (s('Plume pose la pomme')) { void L.voir('pierre', 1.2); void L.vies.get(plume)!.jouer('pencher'); await L.attendre(0.7); pomme.visible = true; await L.attendre(0.8) }
    else if (s('Chevrette croque la pomme')) {
      await bondir(pommeMonde().add(new Vector3(0.25, 0, 0.1)), 0.6, 0.4)
      await L.attendre(0.8); pomme.visible = false
      void L.vies.get(chevrette)!.jouer('joie'); await L.attendre(1.2)
      void L.vies.get(chevrette)!.jouer('saluer'); await L.attendre(1.4)
    } else if (s('Chevrette descend d’un bond')) {
      await bondir(pommeMonde().add(new Vector3(0.25, 0, 0.1)), 1.0, 1.6)
      await L.attendre(0.7); pomme.visible = false
      void L.vies.get(chevrette)!.jouer('rire'); await L.attendre(0.8)
      await bondir(vers(CHEVRETTE.haut), 1.1, 1.8)
    } else await L.attendre(1.2)
  },
  async lire(sur, texte) {
    // Le petit mot de Gisèle : un papier tendu (pas d'objet dans le décor) : lu en grand, sans s'approcher.
    if (sur === 'gisele') { await L.voir('gisele', 1.0); await L.lire(null, '', texte, { matiere: 'papier', ecriture: 'attachee' }) }
  },
  async toucher(ids) {
    void L.voir(ids.includes('pierre-plate') ? 'pierre' : ids.includes('gisele') ? 'ferme' : 'large', 1.4)
    return L.toucher(ids)
  },
  // ─── Le jeu annexe des pancartes (src/panneaux.ts ; la page de la montée le joue) ───
  async rejoindre() { void L.voir('gisele', 1.4); await L.allerA(PLACES.ferme) },
  async pancartes(oui: boolean) { await L.voir(oui ? cam.ajuster(VUES.pancartes) : 'ferme', 1.8) },
  ancres: () => pancartes.ancres(L.canvas),
  ecrirePancartes: (t: Record<string, string>) => pancartes.ecrire(t),
  /** Chevrette rit de sa farce, sur son rocher (si on la voit encore). */
  async rire() { if (chevrette.racine.visible) { await L.voir('rochers', 1.6); void L.vies.get(chevrette)!.jouer('rire'); await L.attendre(0.8) } },
  etat: () => ({ ouverts: L.ouverts, pret: L.pret, pomme: pomme.visible, chevrette: chevrette.racine.visible ? chevrette.racine.position.toArray().map((v) => +v.toFixed(2)) : null, bilan, lecture: L.enTrainDeLire }),
  figer: () => R.renderer.setAnimationLoop(null),
})
