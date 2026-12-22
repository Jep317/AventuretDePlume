// La halte de la rive est et la lisière, PILOTÉES par la page de la montée (montagne.html, lot JLM, 22/12) : le
// matin d'après la tempête, Plume y arrive (ou y redescend de l'observatoire, ou de la forêt) ; la page du moteur
// pose les deux boutons écrits « Vers l'alpage » / « Vers l'observatoire » ; Plume part par le chemin choisi. Le monde
// est celui de la rive est (halte-monde.ts) ; les sorties sont celles des fichiers de lieu (halte, lisière).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { BoxGeometry, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three'
import { Camera } from './camera'
import { hauteur } from './halte-relief'
import { monterHalte } from './halte-monde'
import { LieuPilote, type Place } from './lieu-pilote'
import type { DeclLieu } from './navigation'
import { COULEURS } from './pelotes.textes'
import { octets, rendu } from './rendu'
import type { Objet, Ressources } from './tableau'
import LIEU_HALTE from '../scene/halte.lieu.json'
import LIEU_LISIERE from '../scene/lisiere.lieu.json'
import './page.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{halte_*,lisiere_*,nature_*,voie_ferree,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{halte_*,lisiere_*,nature_*,voie_ferree,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{halte_*,lisiere_*,nature_*,voie_ferree,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const f = new FontFace('Andika', octets(andika))
await f.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(f)

const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
const cam = new Camera(R)
R.camera.fov = 55
R.camera.updateProjectionMatrix()
const W = await monterHalte(R, res, (c) => PNG['../modele/' + c])
W.M('train').racine.visible = false
W.barometre('beau', true)
const plume = W.T.persos.get('plume')!
/** Le sol : le quai (et sa rampe), sinon le terrain (comme rive-est.ts). */
const QUAI = { x0: -5, x1: 1, z0: -2.6, z1: -1.0, y: 0.32 }
const sol = (x: number, z: number) => (x >= QUAI.x0 && x <= QUAI.x1 && z >= QUAI.z0 && z <= QUAI.z1 ? QUAI.y : hauteur(x, z))
const LIEUX: Record<string, DeclLieu> = { 'riviere.rive-est': LIEU_HALTE as unknown as DeclLieu, 'foret.lisiere': LIEU_LISIERE as unknown as DeclLieu }
const VUES: Record<string, number[]> = {
  large: (LIEU_HALTE as unknown as DeclLieu).vue,
  carrefour: [-2.5, 6.2, 13.5, -2.5, 0.2, -1.6],
  laine: [0.5, 1.45, 1.1, -0.95, 0.62, -1.7],
  // Vers le nord : l'escalier de l'observatoire monte la colline ; l'est : le sentier de la lisière.
  nord: [6.5, 3.2, 8.5, -1.5, 2.5, -14],
  lisiere: [10.2, 4.4, 3.6, 15.8, 3.0, -6.0],
}
// ─── La laine de Gisèle (jeu annexe 25) : une caisse sur le quai, avec son mot, et le panier où la commande se range ───
const commande: Group[] = []
let caisseDeLaine: Group
{
  const bois = new MeshStandardMaterial({ color: '#B98552', roughness: 0.9, flatShading: true }), sombre = new MeshStandardMaterial({ color: '#8A5D36', roughness: 0.95, flatShading: true })
  const boule = new IcosahedronGeometry(0.075, 1), laines = COULEURS.map((c) => new MeshStandardMaterial({ color: c.teinte, roughness: 1, flatShading: true }))
  /** Une caisse à claire-voie de l × h × p, posée à (x, z) sur le quai. */
  const caisse = (x: number, z: number, l: number, h: number, p: number, m: MeshStandardMaterial) => {
    const g = new Group(), b = (a: number, c: number, d: number, px: number, py: number, pz: number) => { const q = new Mesh(new BoxGeometry(a, c, d), m); q.position.set(px, py, pz); g.add(q) }
    b(l, 0.03, p, 0, 0.015, 0)
    for (const y of [0.33, 0.8]) { for (const s of [-1, 1]) { b(l, h * 0.36, 0.025, 0, h * y, (s * p) / 2); b(0.025, h * 0.36, p, (s * l) / 2, h * y, 0) } }
    for (const s of [-1, 1]) for (const t of [-1, 1]) b(0.045, h, 0.045, (s * l) / 2, h / 2, (t * p) / 2)
    g.position.set(x, QUAI.y, z)
    R.monde.add(g)
    return g
  }
  const pleine = caisse(-1.05, -1.72, 0.72, 0.36, 0.46, bois), panier = caisse(-0.42, -1.78, 0.42, 0.24, 0.36, sombre)
  const pelote = (g: Group, k: number, x: number, y: number, z: number) => { const o = new Mesh(boule, laines[k]); o.position.set(x, y, z); o.rotation.set(x * 9, y * 7, z * 5); g.add(o) }
  for (let i = 0; i < 15; i++) pelote(pleine, i % 3, -0.27 + (i % 5) * 0.135, 0.3 + ((i * 7) % 3) * 0.035, -0.14 + Math.floor(i / 5) * 0.14)
  for (let k = 0; k < 3; k++) { const g = new Group(); for (let i = 0; i < 3; i++) pelote(g, k, -0.12 + k * 0.12, 0.2 + (i % 2) * 0.03, -0.1 + i * 0.1); g.visible = false; panier.add(g); commande.push(g) }
  const mot = new Mesh(new PlaneGeometry(0.24, 0.17), new MeshStandardMaterial({ color: '#FFF6E5', roughness: 0.9, side: 2 }))
  mot.position.set(0.1, 0.21, 0.246)
  mot.rotation.z = -0.06
  pleine.add(mot)
  caisseDeLaine = pleine
  for (const g of [pleine, panier]) g.traverse((o) => { if ((o as Mesh).isMesh) o.castShadow = o.receiveShadow = true })
}
const LAINE: Place = [-1.8, -1.35, 1.7], RAMPE: [number, number][] = [[2.2, -1.75], [1, -1.75]]
const L = new LieuPilote({ R, cam, plume, lieu: LIEUX['riviere.rive-est'], sol, M: (id) => (id === 'laine' ? ({ racine: caisseDeLaine, fiche: {} } as unknown as Objet) : W.T.meubles.get(id) ?? W.T.objets.get(id)), choses: { 'annexe:pelotes': { objets: ['laine'] } }, vues: VUES, image: (t, dt) => W.image(t, dt) })
cam.poser(VUES.carrefour)
L.poser(LIEU_HALTE.plume as Place)
L.demarrer()

L.piloter({
  regler(e) {
    const lieu = String(e.lieu ?? 'riviere.rive-est')
    if (LIEUX[lieu]) L.o.lieu = LIEUX[lieu]
  },
  async arriver(depuis) {
    void L.voir(L.o.lieu.lieu === 'foret.lisiere' ? 'lisiere' : depuis === 'montagne.observatoire' ? 'nord' : 'carrefour', 2.2)
    await L.arriver(depuis)
  },
  async temps(montre) {
    if (montre.startsWith('la halte luit')) { await L.voir('carrefour', 2.0); await L.attendre(1.4) }
    else await L.attendre(1.2)
  },
  // ─── Le jeu annexe de la laine (src/pelotes.ts ; la page de la montée le joue) ───
  async rejoindre() { void L.voir('laine', 1.8); await L.allerA(LAINE, RAMPE) },
  remplir(combien: number) { commande.forEach((g, i) => { g.visible = i < combien }) },
  async revenir() { void L.voir('carrefour', 1.8); await L.allerA(LIEU_HALTE.plume as Place, [...RAMPE].reverse()) },
  /** Plume part par le chemin choisi aux boutons (le lieu suivant n'est pas dans cette page). */
  async partir(vers: string) {
    void L.voir(vers === 'montagne.observatoire' ? 'nord' : vers === 'foret.murmures' ? 'lisiere' : 'carrefour', 2.0)
    if (vers === 'foret.murmures' && L.o.lieu.lieu === 'riviere.rive-est') { await L.partir('foret.lisiere'); L.o.lieu = LIEUX['foret.lisiere'] }
    await L.partir(vers)
  },
  etat: () => ({ lieu: L.o.lieu.lieu, ouverts: L.ouverts, pret: L.pret }),
  figer: () => R.renderer.setAnimationLoop(null),
})
