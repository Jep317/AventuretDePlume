// L'alpage de Gisèle, PILOTÉ par la page de la montée (montagne.html, lot JLM, 22/12). Le monde : alpage-monde.ts
// (lot MA). Ce que le moteur y fait (montagne.ts, lot MM) : l'arrivée (les bêtes à l'abri, ou l'enclos couché et
// Chevrette tout en haut d'un rocher, selon la nuit), Gisèle qui reçoit la lettre de Rosalie (on la choisit dans la
// sacoche, on touche Gisèle), son petit mot pour Rosalie (lu avec Plume), et la pomme de Lucie posée sur la pierre
// plate : Chevrette la croque et donne sa clochette (bêtes à l'abri), ou redescend d'un bond et remonte en riant.
// Sorties : la forêt des Murmures (en bas), le sentier de crête vers l'observatoire (PROPOSÉ par le moteur, à l'ouest).
// Par la crête, Plume peut aussi PLANER d'un courant d'air à l'autre (22/12, src/planer.ts) : `planer('aller')` vers
// l'observatoire, `planer('retour')` pour en revenir. L'essai seul : montagne-alpage.html#planer (ou #planer=retour).
// LES BÊTES DE GISÈLE (des brebis, choix de Jérémie le 22/12) ne sont pas encore faites : l'étable fermée dit qu'elles
// sont à l'abri ; l'enclos reste vide en attendant (place prête : la terrasse de l'enclos).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { CanvasTexture, Mesh, MeshStandardMaterial, SphereGeometry, Sprite, SpriteMaterial, Vector3 } from 'three'
import { Camera } from './camera'
import { hauteur, solDeLAlpage } from './alpage-relief'
import { monterAlpage } from './alpage-monde'
import { LieuPilote, placeDe, type Place } from './lieu-pilote'
import type { DeclLieu } from './navigation'
import type { Personnage } from './personnage'
import { Pancartes } from './pancartes'
import { legende, PILOTEE } from './pilote'
import { Planeur } from './planer'
import { ALLER, RETOUR } from './planer-trajets'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'
import LIEU from '../scene/alpage.lieu.json'
import './page.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{plume,gisele,chevrette}/{plume,gisele,chevrette}.glb', '../modele/objets/{alpage_*,halte_{lanterne,observatoire},tempete_branche,tempete_debris,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,quai_nuage,place_papillon}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,gisele,chevrette}/{plume,gisele,chevrette}.png', '../modele/objets/{alpage_*,halte_{lanterne,observatoire},tempete_branche,tempete_debris,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,quai_nuage,place_papillon}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,gisele,chevrette}/{plume,gisele,chevrette}.json', '../modele/objets/{alpage_*,halte_{lanterne,observatoire},tempete_branche,tempete_debris,arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,quai_nuage,place_papillon}.json'], { import: 'default', eager: true }) as Record<string, unknown>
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
{
  // un pas devant le seuil : à sa place exacte, son pied entrait dans la marche et sa main dans le banc (sonde, 22/12)
  const g = placeDe(ferme, 'gisele')
  poserA(gisele, Object.assign([g[0] - 0.06, g[1] + 0.16, g[2]] as Place, { y: g.y }))
}
const PLACES = { ferme: placeDe(ferme, 'plume'), rochers: placeDe(rochers, 'plume') }
/** Vers les rochers : le gué, puis le tour de l'enclos par l'est (scene/alpage.lieu.json). */
const VERS_LES_ROCHERS = (LIEU as unknown as DeclLieu).touchables.find((t) => t.objets?.includes('rochers#pomme'))!.chemin!.slice(1, -1) as [number, number][]
const CHEVRETTE = { haut: placeDe(rochers, 'chevrette.haut'), bas: placeDe(rochers, 'chevrette.bas'), cache: placeDe(rochers, 'chevrette.cache') }
/** Le deuxième rocher (le dessus « marche1 » de la fiche) : assez haut pour narguer, assez près pour qu'on la voie avec la
 *  pierre plate (lot CR7 : tout en haut, elle sortait de l'image quand Plume posait la pomme). */
const PERCHOIR = (() => {
  const a = rochers.fiche.appuis.find((x) => x.nom === 'marche1')!
  rochers.racine.updateMatrixWorld(true)
  const w = new Vector3(a.centre[0] - 0.3, a.hauteur, a.centre[1] + 0.35).applyMatrix4(rochers.racine.matrixWorld)
  return Object.assign([w.x, w.z, rochers.racine.rotation.y - 0.2] as Place, { y: w.y })
})()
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
/** Un bond jusqu'à une place ; à l'arrivée elle se retourne comme la place le dit (vers nous). */
async function bondirSur(pl: Place & { y?: number }, d?: number, h?: number): Promise<void> {
  await bondir(vers(pl), d, h)
  chevrette.racine.rotation.y = pl[2]
}

// Les pancartes que Chevrette mélange (jeu annexe 24) : chacune devant ce dont elle parle.
const pancartes = new Pancartes(R, 'montagne.alpage', { etable: [-8.3, -1.7, 0.4], ferme: [-4.5, -0.9, 0.15], abreuvoir: [-1.3, -1.1, 0.1], enclos: [5.0, -2.9, -0.25] }, hauteur)

const r0 = rochers.position, f0 = ferme.position
const VUES: Record<string, number[]> = {
  large: (LIEU as unknown as DeclLieu).vue,
  // Quand l'enfant peut toucher (critique CR5) : la cour, la ferme, les rochers ET les deux chemins (le plan large regarde
  // la montagne : les chemins y sont sous le bord de l'image).
  jeu: [-1.0, 5.2, 13.5, 0.6, 2.4, -6],
  // Reculée (critique CR5) : Plume, restée dans la cour, y était coupée par le coin de l'image.
  ferme: [1.7, 2.0, 5.0, -3.2, 1.1, -3.0],
  enclos: [1.2, 3.2, 2.6, 6.6, 0.9, -6.6],
  rochers: [r0.x - 1.2, r0.y + 4.2, r0.z + 1.4, r0.x + 0.4, r0.y + 4.1, r0.z - 4.0],
  pierre: [r0.x - 2.4, r0.y + 1.7, r0.z + 3.3, r0.x - 0.6, r0.y + 0.85, r0.z - 0.4],
  perchoir: [r0.x - 2.5, r0.y + 1.6, r0.z + 3.6, r0.x - 0.4, r0.y + 1.6, r0.z - 0.9],
  sommet: [0.5, 1.8, 3.0, 0.5 + (M('lanterne').position.x - 0.5) * 0.4, 1.8 + (M('lanterne').position.y + 1 - 1.8) * 0.4, 3.0 + (M('lanterne').position.z - 3.0) * 0.4],
  pancartes: [-1.0, 5.0, 7.6, -1.2, 0.2, -2.6],
  mer: [0.5, 15, -5, -6, -9, 40],
  gisele: [f0.x + 2.4, 1.5, f0.z + 4.6, f0.x + 0.2, 1.1, f0.z + 0.6],
  crete: [3.0, 3.0, 6.0, -14, 1.0, -1.0],
}
const L = new LieuPilote({
  R, cam, plume, lieu: LIEU as unknown as DeclLieu, sol: solDeLAlpage, M: (id) => W.T.meubles.get(id) ?? W.T.objets.get(id) ?? pancartes.objet(id),
  vues: VUES,
  autres: { gisele, chevrette },
  choses: {
    gisele: { objets: ['perso:gisele', 'ferme#porte'], place: PLACES.ferme },
    'annexe:panneaux': { objets: ['perso:gisele', 'ferme#porte', ...pancartes.noms], place: PLACES.ferme },
    // La pomme choisie dans la sacoche : la pierre où la poser (son rond doré dit où toucher), ou Chevrette elle-même.
    'pierre-plate': { objets: ['rochers#pomme', 'perso:chevrette'], place: PLACES.rochers, par: VERS_LES_ROCHERS, repere: true, dessus: true },
    // Pas encore choisie : toucher Chevrette vaut toucher la pomme (la page du moteur dit alors quoi en faire).
    chevrette: { objets: ['perso:chevrette', 'rochers#pomme'] },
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

// ─── Planer d'un courant d'air à l'autre ───
// Des nuages que l'on traverse en haut du voyage (montrés seulement pendant le vol).
const nuees: Sprite[] = []
{
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  for (const [x, y, r] of [[64, 74, 44], [38, 80, 30], [92, 80, 31], [54, 54, 28], [80, 58, 25]]) {
    const d = g.createRadialGradient(x, y, 0, x, y, r)
    d.addColorStop(0, 'rgba(255,255,255,.75)'); d.addColorStop(0.55, 'rgba(255,255,255,.35)'); d.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = d
    g.fillRect(0, 0, 128, 128)
  }
  const map = new CanvasTexture(c)
  for (const [x, y, z, s] of [[-22, 25, -46, 13], [-7, 27, -47, 12], [6, 25, -48, 13], [22, 27, -47, 13], [-27, 23, -30, 8], [26, 23, -31, 8], [0, 30, -56, 18], [-33, 26, -40, 13], [32, 25, -40, 12], [-50, 19, -24, 14], [-48, 14, 24, 13], [-70, 17, -20, 15]]) {
    const n = new Sprite(new SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0.9, fog: false }))
    n.position.set(x, y, z)
    n.scale.set(s * 1.5, s * 0.8, 1)
    n.visible = false
    R.monde.add(n)
    nuees.push(n)
  }
}
let planeur: Planeur | null = null
let relancer: (() => void) | null = null
/** Plume plane : tenu quand elle s'est posée dans la cour (retour), ou quand elle file vers l'observatoire (aller). */
async function planer(sens: string): Promise<void> {
  const retour = sens === 'retour'
  const P = new Planeur({
    R, plume, vie: L.vies.get(plume)!, trajet: retour ? RETOUR : ALLER, sol: hauteur, vueDepart: [0.4, 3.0, 13.6, 1.3, 2.7, 2.0],
    surEvenement(e) {
      if (e.quoi === 'relance') relancer?.()
      // ceux d'en bas la regardent passer
      else if (e.quoi === 'choisi' && e.id === 'cour') void L.vies.get(gisele)!.jouer('saluer')
      else if (e.quoi === 'entre' && e.id === 'rochers' && chevrette.racine.visible) void L.vies.get(chevrette)!.jouer('hourra')
    },
  })
  if (!retour) L.poser(LIEU.plume as Place)
  cam.arreter()
  R.orbit.enabled = false
  for (const n of nuees) n.visible = true
  planeur = P
  L.mener = (dt) => { P.parle = L.parle === 'plume'; P.image(dt) }
  await P.jouer()
  if (!retour) return                       // elle file au loin : la page du moteur ferme l'image, `atterrir` remet tout
  atterrir()
  await L.voir('large', 1.8)
}
/** Le vol est fini : Plume reprend ses pas dans la cour. */
function atterrir(): void {
  if (!planeur) return
  planeur.enlever()
  planeur = null
  L.mener = null
  for (const n of nuees) n.visible = false
  R.orbit.enabled = true
  L.poser(LIEU.plume as Place)
}
{
  const c = L.canvas
  let appui: [number, number] | null = null
  c.addEventListener('pointerdown', (e) => { appui = [e.clientX, e.clientY] })
  c.addEventListener('pointerup', (e) => { if (planeur && appui && Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) < 24) planeur.toucher(e.clientX, e.clientY); appui = null })
  c.addEventListener('pointermove', (e) => { if (planeur && e.pointerType === 'mouse') c.style.cursor = planeur.survoler(e.clientX, e.clientY) ? 'pointer' : '' })
  addEventListener('keydown', (e) => { if (!e.repeat) planeur?.touche(e.key) })
}

let bilan = 'protege'
/** La vue de la pierre plate : avec Chevrette, où qu'elle soit perchée ce matin. */
const vuePierre = () => (bilan === 'abime' ? 'perchoir' : 'pierre')
L.piloter({
  regler(e) {
    bilan = String(e.bilan ?? 'protege')
    pancartes.suivre()
    W.etat(bilan === 'abime' ? 'matin-abime' : 'matin-protege')
    // Chevrette : tout en haut d'un rocher quand l'enclos est couché ; sinon au pied des rochers. Après la pomme :
    // partie au sommet (on ne la voit plus) ou revenue jouer au pied.
    if (e.chevrette === 'au-sommet') chevrette.racine.visible = false
    else poserA(chevrette, bilan === 'abime' && e.chevrette !== 'clochette' ? PERCHOIR : CHEVRETTE.bas)
  },
  partir: (vers: string) => L.partir(vers),
  planer,
  surRelance(f: () => void) { relancer = f },
  async arriver(depuis) {
    atterrir()
    void L.voir('large', 0.1)
    // Venue par la balançoire des écureuils : la moitié du chemin est déjà faite.
    const [lieu, facon] = (depuis ?? '').split(':'), ch = facon ? L.chemin(lieu).reverse() : []
    if (ch.length > 3) {
      const reste = ch.slice(-3)
      L.poser([reste[0].x, reste[0].z, 0])
      await L.sautiller(reste.slice(1))
      L.lacet = L.o.lieu.plume[2]
    } else await L.arriver(lieu || null)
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
    else if (s('Chevrette joue à cache-cache')) { await L.voir('pierre', 1.6); await bondir(vers(CHEVRETTE.cache), 0.6, 0.5); await L.attendre(0.6); await bondirSur(CHEVRETTE.bas, 0.6, 0.5) }
    else if (s('Chevrette saute de rocher en rocher')) { await L.voir('rochers', 1.6); await bondirSur(CHEVRETTE.haut, 0.8, 0.8); void L.vies.get(chevrette)!.jouer('hourra'); await L.attendre(1.6); await bondirSur(PERCHOIR, 0.7, 0.5) }
    else if (s('Plume pose la pomme')) { void L.voir(vuePierre(), 1.2); void L.vies.get(plume)!.jouer('pencher'); await L.attendre(0.7); pomme.visible = true; await L.attendre(0.8) }
    else if (s('Chevrette croque la pomme')) {
      await bondir(pommeMonde().add(new Vector3(0.25, 0, 0.1)), 0.6, 0.4)
      await L.attendre(0.8); pomme.visible = false
      void L.vies.get(chevrette)!.jouer('joie'); await L.attendre(1.2)
      void L.vies.get(chevrette)!.jouer('saluer'); await L.attendre(1.4)
    } else if (s('Chevrette descend d’un bond')) {
      await bondir(pommeMonde().add(new Vector3(0.25, 0, 0.1)), 1.0, 1.6)
      await L.attendre(0.7); pomme.visible = false
      void L.vies.get(chevrette)!.jouer('rire'); await L.attendre(0.8)
      await bondirSur(PERCHOIR, 1.0, 1.4)
    } else await L.attendre(1.2)
  },
  async lire(sur, texte) {
    // Le petit mot de Gisèle : un papier tendu (pas d'objet dans le décor) : lu en grand, sans s'approcher.
    if (sur === 'gisele') { await L.voir('gisele', 1.0); await L.lire(null, '', texte, { matiere: 'papier', ecriture: 'attachee' }) }
  },
  async toucher(ids) {
    void L.voir(ids.includes('pierre-plate') ? vuePierre() : ids.includes('gisele') ? 'ferme' : 'jeu', 1.4)
    // vers l'observatoire, la page du moteur demande d'abord comment (planer, ou le sentier)
    return L.toucher(ids, (id) => id !== 'montagne.observatoire' && id !== 'chevrette')
  },
  // ─── Le jeu annexe des pancartes (src/panneaux.ts ; la page de la montée le joue) ───
  async rejoindre() { void L.voir('gisele', 1.4); await L.allerA(PLACES.ferme) },
  async pancartes(oui: boolean) { await L.voir(oui ? cam.ajuster(VUES.pancartes) : 'ferme', 1.8) },
  ancres: () => pancartes.ancres(L.canvas),
  ecrirePancartes: (t: Record<string, string>) => pancartes.ecrire(t),
  /** Chevrette rit de sa farce, sur son rocher (si on la voit encore). */
  async rire() { if (chevrette.racine.visible) { await L.voir('rochers', 1.6); void L.vies.get(chevrette)!.jouer('rire'); await L.attendre(0.8) } },
  etat: () => ({ vol: planeur && { phase: planeur.vol.phase, etape: planeur.vol.etape, offerts: planeur.vol.offerts.map((c) => c.id), ou: planeur.vol.offerts.map((c) => planeur!.ou(c.id)) }, ouverts: L.ouverts, pret: L.pret, pomme: pomme.visible, chevrette: chevrette.racine.visible ? chevrette.racine.position.toArray().map((v) => +v.toFixed(2)) : null, bilan, lecture: L.enTrainDeLire }),
  figer: () => R.renderer.setAnimationLoop(null),
})

// ─── L'essai seul : #planer (vers l'observatoire), #planer=retour ───
const essai = new URLSearchParams(location.hash.slice(1))
if (!PILOTEE && essai.has('planer')) {
  W.etat('matin-protege')
  if (!essai.has('pause')) void (async () => {
    const consigne = 'Touche un courant d’air : il me porte plus haut !'
    relancer = () => legende(consigne)
    for (let sens = essai.get('planer') === 'retour' ? 'retour' : 'aller'; ; sens = sens === 'aller' ? 'retour' : 'aller') {
      legende(consigne)
      await planer(sens)
      atterrir()
    }
  })()
}
// Pour les captures et la mesure (`#planer&pause`) : on avance le temps à la main.
declare global { interface Window { alpage: unknown } }
window.alpage = {
  planer: (sens: string) => { void planer(sens) },
  vol: () => planeur?.vol ?? null,
  planeur: () => planeur,
  figer: () => R.renderer.setAnimationLoop(null),
  avancer(s: number, choix?: number) {
    for (let t = 0; t < s; t += 1 / 30) {
      const v = planeur?.vol
      if (choix !== undefined && v && v.phase === 'attente' && v.t > 1.2) planeur!.choisir(v.offerts[Math.min(choix, v.offerts.length - 1)].id)
      L.image(1 / 30)
    }
  },
  dessiner() { R.renderer.render(R.monde, R.camera); return { appels: R.renderer.info.render.calls, triangles: R.renderer.info.render.triangles } },
}
