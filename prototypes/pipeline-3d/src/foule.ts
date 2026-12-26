// Une foule de personnages sur un téléphone d'entrée de gamme (né à l'essai de charge de la fête, lot FT, 24/12) : la
// règle commune à toute scène qui montre plus d'une dizaine d'habitants à la fois. Mesures et raisons : README, « La foule ».
//   - Au PREMIER RANG, ceux que l'on voit de près ou qui parlent (quatre au plus) : modèle entier et ombre portée, comme
//     partout ailleurs.
//   - Dans la FOULE, tous les autres : le modèle léger (la page le lit avec `?leger` au lieu de `?inline`, voir
//     vite.config.ts ; même fiche, même squelette, mêmes mouvements), une tache d'ombre au sol au lieu d'une ombre
//     portée, et pas de recherche d'obstacles. Il bouge à chaque image comme les autres : c'est le dessin qui
//     coûte, bien plus que le calcul des poses.
//   - Dans une VUE LARGE : deux entiers au plus, et `figerOmbres` ; sur le téléphone de référence, quatre entiers et des
//     ombres refaites à chaque image coûtent bien plus que vingt habitants légers.
//   - Un modèle léger se regarde de loin : passé un tiers de la hauteur de l'image, sa bouche se déforme.
// Rien de propre à la fête : la page dit qui est là, au premier rang ou non, et ce qu'ils regardent.
import { CanvasTexture, CircleGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Vector3, type Object3D, type WebGLRenderer } from 'three'
import type { Couche, Personnage } from './personnage'
import { vivre, type Vivant } from './vie'

export interface Membre {
  b: Personnage
  vie: Vivant
  premier: boolean
  /** Ce qu'il regarde (monde). */
  regard: Vector3
  humeur?: Record<string, number>
  plus?: Couche[]
  bouche?: number
}

/** Au plus tant de modèles entiers à la fois : un entier coûte autant à dessiner que sept légers. */
export const PREMIERS = 4

/** Une tache ronde, sombre au milieu et fondue au bord. */
function tache(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 4, 32, 32, 32)
  g.addColorStop(0, 'rgba(40,30,30,.5)')
  g.addColorStop(0.55, 'rgba(40,30,30,.28)')
  g.addColorStop(1, 'rgba(40,30,30,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
}

export class Foule {
  private readonly taches: InstancedMesh
  private figees = false
  private readonly retards: { dans: number; m: Membre; pose?: string; faire: () => void }[] = []

  /** À créer une fois les personnages habillés (R.habiller) et placés ; `sol` : la hauteur du sol sous un point. */
  constructor(monde: Object3D, readonly membres: Membre[], readonly sol: (x: number, z: number) => number = () => 0,
    /** Des personnages entiers animés ailleurs (Plume, menée par src/lieu-pilote.ts) : la foule ne dessine que leur ombre. */
    readonly aPart: Personnage[] = []) {
    this.taches = new InstancedMesh(new CircleGeometry(1, 20).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: tache(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), Math.max(1, membres.length + aPart.length))
    this.taches.frustumCulled = false
    this.taches.renderOrder = 1
    monde.add(this.taches)
    for (const m of membres) {
      if (m.premier) continue
      m.b.obstacles = undefined
      m.b.racine.traverse((o) => { o.castShadow = false })
    }
  }

  /** Les ombres du décor, dessinées une seule fois au lieu d'une fois par image ; plus aucun personnage n'en porte, le
   *  premier rang reçoit lui aussi sa tache. Si le décor bouge (un meuble, le soleil) : `renderer.shadowMap.needsUpdate = true`. */
  figerOmbres(renderer: WebGLRenderer, oui = true): void {
    this.figees = oui
    renderer.shadowMap.autoUpdate = !oui
    renderer.shadowMap.needsUpdate = true
    for (const b of [...this.membres.filter((m) => m.premier).map((m) => m.b), ...this.aPart]) b.racine.traverse((o) => { o.castShadow = !oui })
  }

  /** Un geste que tout le monde fait (applaudir, saluer, la joie), chacun avec son petit retard : jamais tous d'un bloc.
   *  Celui qui n'a pas ce geste dans sa bibliothèque ne fait rien. */
  ensemble(geste: string, o: { retard?: number; poids?: number; sauf?: Membre[] } = {}): void {
    this.membres.forEach((m, i) => {
      if (o.sauf?.includes(m) || !m.b.sait(geste)) return
      this.retards.push({ m, dans: ((i * 0.618) % 1) * (o.retard ?? 0.7), faire: () => { if (m.b.racine.visible) void m.vie.jouer(geste, o.poids ?? 1) } })
    })
  }

  /** Une pose ou une boucle que tout le monde tient (danser, chanter, le verre levé), jusqu'à ce qu'on la retire (u = 0).
   *  Chacun s'y met avec son petit retard, mais une boucle suit la même mesure pour tous. */
  tenir(nom: string, u: number, o: { retard?: number; montee?: number; sauf?: Membre[] } = {}): void {
    this.membres.forEach((m, i) => {
      if (o.sauf?.includes(m) || !m.b.sait(nom)) return
      // Le dernier ordre compte : une danse retirée avant d'avoir commencé ne commence pas après coup.
      const attend = this.retards.findIndex((r) => r.m === m && r.pose === nom)
      if (attend >= 0) this.retards.splice(attend, 1)
      this.retards.push({ m, pose: nom, dans: ((i * 0.618) % 1) * (o.retard ?? 0.7), faire: () => m.vie.tenir(nom, u, o.montee ?? 0.6) })
    })
  }

  image(t: number, dt: number): void {
    for (const r of this.retards) if ((r.dans -= dt) <= 0) r.faire()
    for (let i = this.retards.length - 1; i >= 0; i--) if (this.retards[i].dans <= 0) this.retards.splice(i, 1)
    const M = new Matrix4()
    let k = 0
    const ombre = (b: Personnage, tache: boolean) => {
      const p = b.racine.position, r = b.racine.visible && tache ? 0.3 * b.fiche.taille : 0
      this.taches.setMatrixAt(k++, M.makeScale(r, 1, r).setPosition(p.x, this.sol(p.x, p.z) + 0.012, p.z))
    }
    for (const b of this.aPart) ombre(b, this.figees)
    for (const m of this.membres) {
      ombre(m.b, this.figees || !m.premier)
      if (!m.b.racine.visible) continue
      m.vie.image(dt)
      vivre(m.b, m.vie, { t, regard: m.regard, humeur: m.humeur, plus: m.plus, bouche: m.bouche })
    }
    this.taches.instanceMatrix.needsUpdate = true
  }
}
