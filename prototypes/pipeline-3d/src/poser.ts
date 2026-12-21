// Poser sur un emplacement, côté page (lot PE) : ce que le casier de tri faisait pour ses cases, rendu commun au deuxième
// besoin (les planches du pont ; ensuite les crans du barrage, les troncs du radeau).
//   - `Emplacements` : les emplacements d'un meuble (prises `place`, ou `fente` pour un meuble à cases), chacun avec son
//     étiquette du même nom (le jeu y écrit un numéro ou un nom des fiches), une zone qu'on touche, une lueur qui pulse
//     sur ceux qu'on peut toucher, et ceux déjà occupés ;
//   - `IssueDouce` : la mauvaise place, sans gronder : l'objet posé bascule, glisse et tombe doucement (à l'eau, au
//     sol), puis revient à sa place de départ, comme s'il n'était jamais parti (la page dit qui le rapporte).
// Rien ne décide ici si c'est la bonne place : c'est le moteur de l'aventure (ou, au banc, la règle du banc).
// Le geste qui porte et pose l'objet est src/porter.ts (contrôlé) ; la page le joue jusqu'au bout dans les deux cas.
import { AdditiveBlending, BoxGeometry, Mesh, MeshBasicMaterial, Quaternion, Vector3, type Object3D, type Raycaster, type WebGLRenderer } from 'three'
import { entre, lisse } from './gestes'
import { ecrire, type Style } from './lire'
import type { Objet } from './tableau'

interface Place { nom: string; zone: Mesh; lueur: Mesh; texte?: Mesh }

export class Emplacements {
  readonly places: Place[]
  readonly occupes = new Set<string>()
  private allumes = new Set<string>()

  /** `longueur` : la longueur de la chose posée (la zone qu'on touche la couvre) ; `genre` : `place` ou `fente`. */
  constructor(readonly meuble: Objet, longueur = 0.5, genre: 'place' | 'fente' = 'place') {
    this.places = meuble.fiche.prises.filter((p) => p.genre === genre).map((p) => {
      const long = new Vector3(...(p.long ?? [1, 0, 0])).normalize()
      const large = p.largeur ?? 0.12
      const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), long)
      // La zone : la place entière, un peu au-dessus (la chose posée y sera) ; invisible.
      const zone = new Mesh(new BoxGeometry(large, 0.08, longueur), new MeshBasicMaterial({ visible: false }))
      zone.position.set(p.centre[0], p.centre[1] + 0.04, p.centre[2])
      zone.quaternion.copy(q)
      // La lueur : une plaque chaude qui s'ajoute à l'image, juste au-dessus de la place (rien n'est caché).
      const lueur = new Mesh(new BoxGeometry(large * 0.92, 0.004, longueur * 0.96), new MeshBasicMaterial({ color: '#FFD36B', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }))
      lueur.position.set(p.centre[0], p.centre[1] + 0.003, p.centre[2])
      lueur.quaternion.copy(q)
      lueur.visible = false
      meuble.racine.add(zone, lueur)
      return { nom: p.nom, zone, lueur }
    })
  }

  /** Écrit sur l'étiquette de chaque emplacement (un numéro, un nom des fiches) ; un emplacement sans texte reste vierge. */
  ecrire(renderer: WebGLRenderer, textes: Record<string, string>, s: Style): void {
    for (const p of this.places) {
      if (!textes[p.nom]) continue
      p.texte?.removeFromParent()
      p.texte = ecrire(renderer, this.meuble, p.nom, textes[p.nom], s, 1)
    }
  }

  /** Le premier emplacement libre, dans l'ordre déclaré (au pont : de l'ouest vers l'est). */
  suivant(): string | null {
    return this.places.find((p) => !this.occupes.has(p.nom))?.nom ?? null
  }

  /** Les emplacements qu'on peut toucher brillent (les autres non). */
  allumer(noms: string[]): void {
    this.allumes = new Set(noms)
    for (const p of this.places) p.lueur.visible = this.allumes.has(p.nom)
  }

  /** L'emplacement sous le doigt, parmi ceux qui brillent. */
  touche(rayon: Raycaster): string | null {
    const zones = this.places.filter((p) => this.allumes.has(p.nom)).map((p) => p.zone)
    const t = rayon.intersectObjects(zones, false)[0]
    return t ? this.places.find((p) => p.zone === t.object)!.nom : null
  }

  /** Ce que la page vise pour montrer du doigt un emplacement. */
  cible(nom: string): Object3D | null {
    return this.places.find((p) => p.nom === nom)?.zone ?? null
  }

  /** À chaque image : la lueur pulse doucement. */
  animer(horloge: number): void {
    const k = 0.35 + 0.25 * Math.sin(horloge * 4)
    for (const p of this.places) if (p.lueur.visible) (p.lueur.material as MeshBasicMaterial).opacity = k
  }
}

/**
 * La mauvaise place, en douceur : l'objet bascule autour de son bord (côté `vers`), glisse et descend de `chute` en
 * s'effaçant, puis réapparaît à `retour` (sa place de départ). Joué par la page après le geste ; aucune main ne le touche.
 */
export class IssueDouce {
  readonly duree = 2.6
  private readonly de: { pos: Vector3; q: Quaternion }
  constructor(readonly objet: Objet, readonly vers: Vector3, readonly retour: { pos: Vector3; q: Quaternion }, readonly chute = 0.35) {
    this.de = { pos: objet.position.clone(), q: objet.tour.clone() }
  }
  jouer(t: number): boolean {
    const o = this.objet
    const v = this.vers.clone().setY(0).normalize()
    const axe = new Vector3(0, 1, 0).cross(v).normalize()
    const k1 = entre(t, 0, 0.5), k2 = entre(t, 0.35, 1.5)
    if (t < 1.6) {
      // basculer (jusqu'à 35°), glisser de côté, descendre
      const q = new Quaternion().setFromAxisAngle(axe, 0.6 * k1 + 0.5 * k2).multiply(this.de.q)
      o.tour.copy(q)
      o.position.copy(this.de.pos).addScaledVector(v, 0.06 * k1 + 0.12 * k2).add(new Vector3(0, -this.chute * lisse(k2) ** 1.6, 0))
      o.racine.visible = k2 < 0.98
    } else {
      // revenu à sa place de départ (on ne le voit pas arriver : il « réapparaît » doucement)
      o.position.copy(this.retour.pos)
      o.tour.copy(this.retour.q)
      o.racine.visible = t > 2.0
    }
    o.racine.updateMatrixWorld(true)
    return t >= this.duree
  }
}
