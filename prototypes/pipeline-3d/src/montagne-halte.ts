// La halte de la rive est et la lisière, PILOTÉES par la page de la montée (montagne.html, lot JLM, 22/12) : le
// matin d'après la tempête, Plume y arrive (ou y redescend de l'observatoire, ou de la forêt) ; la page du moteur
// pose les deux boutons écrits « Vers l'alpage » / « Vers l'observatoire » ; Plume part par le chemin choisi. Le monde
// est celui de la rive est (halte-monde.ts) ; les sorties sont celles des fichiers de lieu (halte, lisière).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { hauteur } from './halte-relief'
import { monterHalte } from './halte-monde'
import { LieuPilote, type Place } from './lieu-pilote'
import type { DeclLieu } from './navigation'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'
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
  // Vers le nord : l'escalier de l'observatoire monte la colline ; l'est : le sentier de la lisière.
  nord: [6.5, 3.2, 8.5, -1.5, 2.5, -14],
  lisiere: [10.2, 4.4, 3.6, 15.8, 3.0, -6.0],
}
const L = new LieuPilote({ R, cam, plume, lieu: LIEUX['riviere.rive-est'], sol, M: (id) => W.T.meubles.get(id) ?? W.T.objets.get(id), choses: {}, vues: VUES, image: (t, dt) => W.image(t, dt) })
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
  /** Plume part par le chemin choisi aux boutons (le lieu suivant n'est pas dans cette page). */
  async partir(vers: string) {
    void L.voir(vers === 'montagne.observatoire' ? 'nord' : vers === 'foret.murmures' ? 'lisiere' : 'carrefour', 2.0)
    if (vers === 'foret.murmures' && L.o.lieu.lieu === 'riviere.rive-est') { await L.partir('foret.lisiere'); L.o.lieu = LIEUX['foret.lisiere'] }
    await L.partir(vers)
  },
  etat: () => ({ lieu: L.o.lieu.lieu, ouverts: L.ouverts, pret: L.pret }),
  figer: () => R.renderer.setAnimationLoop(null),
})
