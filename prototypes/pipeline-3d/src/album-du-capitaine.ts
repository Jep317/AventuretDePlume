// L'album du Capitaine (chapitre du mystère, tableau 5 ; jeu annexe 17) : deux objets à la même place, fermé
// (`quai_album_ferme`) et ouvert (`quai_album`), et ce qu'on écrit sur ses étiquettes vierges. Ici, rien de la page
// qui le montre : le mystère y écrit la page des gardiens, le jeu 17 y mettra d'autres pages.
import { Box3, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader, Vector3, type Raycaster, type WebGLRenderer } from 'three'
import { poser } from './etiquette'
import { ecrire, type Style } from './lire'
import type { Objet } from './tableau'

/** La page remplit l'écran quand on la lit (`Lecture.approcher`) : la page longue y tient ses 28 points à 915 × 412. */
export const MARGE_PAGE = 1.06

/** Les trois longueurs disent les mêmes faits : qui a gardé la Lanterne, dans quel ordre, et que le gardien choisit le suivant.
 *  PROPOSÉS, à confirmer par Jérémie (document de la fin de l'histoire). */
export function pageDesGardiens(noms: string[]): Record<'P1' | 'P3' | 'P5', string> {
  const [a, b, c] = noms, moyen = `Les gardiens de la Lanterne : ${a}, puis ${b}, puis ${c}. Le gardien choisit le suivant.`
  return {
    P1: `Gardiens de la Lanterne : ${a}, ${b}, ${c}. Le gardien choisit le suivant.`,
    P3: moyen,
    P5: `${moyen} Il choisit quelqu'un qui sait lire et qui a bon cœur.`,
  }
}

export class AlbumDuCapitaine {
  readonly style: Style = { matiere: 'papier', ecriture: 'imprimerie' }
  texte = ''
  private readonly plaques = new Map<string, Mesh>()
  private photo: Mesh<PlaneGeometry, MeshStandardMaterial> | null = null

  constructor(private readonly renderer: WebGLRenderer, readonly livre: Objet, readonly ferme: Objet) { this.ouvrir(false) }

  get ouvert(): boolean { return this.livre.racine.visible }
  /** La page de droite, écrite (ses mots se touchent : src/toucher-mot.ts). */
  get page(): Mesh | undefined { return this.plaques.get('texte') }

  ouvrir(oui: boolean): void {
    this.livre.racine.visible = oui
    this.ferme.racine.visible = !oui
  }

  /** Écrit la page de droite (`texte`), ou la légende de la photo ; ce qui y était s'efface. */
  ecrire(texte: string, ou: 'texte' | 'legende' = 'texte'): void {
    this.effacer(ou)
    this.plaques.set(ou, ecrire(this.renderer, this.livre, ou, texte, this.style, ou === 'texte' ? 14 : 2))
    if (ou === 'texte') this.texte = texte
  }
  private effacer(ou: 'texte' | 'legende'): void {
    const avant = this.plaques.get(ou)
    if (avant) {
      avant.removeFromParent()
      avant.geometry.dispose()
      for (const m of [avant.material].flat()) { (m as { map?: { dispose(): void } | null }).map?.dispose(); m.dispose() }
    }
    this.plaques.delete(ou)
  }

  /** Pose une photo à sa place, sur la page de gauche, et efface sa légende (jeu 17). */
  async montrerPhoto(url: string): Promise<void> {
    const t = await new TextureLoader().loadAsync(url), e = this.livre.fiche.etiquettes!.find((x) => x.nom === 'photo')!
    t.colorSpace = SRGBColorSpace
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy()
    if (!this.photo) {
      this.photo = new Mesh(new PlaneGeometry(e.largeur, e.hauteur), new MeshStandardMaterial({ roughness: 0.85 }))
      this.livre.racine.add(poser(this.photo, e))
    }
    this.photo.material.map?.dispose()
    this.photo.material.map = t
    this.photo.material.needsUpdate = true
    this.effacer('legende')
  }

  /** Le milieu de ce qui se touche, dans le monde. */
  centre(): Vector3 {
    const o = this.ouvert ? this.livre : this.ferme, z = o.fiche.zones![this.ouvert ? 'page.droite' : 'album']
    o.racine.updateMatrixWorld(true)
    return new Vector3(...z.centre).applyMatrix4(o.racine.matrixWorld)
  }

  /** La page touchée (« page.gauche », « page.droite », ou « album » s'il est fermé), ou null. */
  touche(rayon: Raycaster): string | null {
    const o = this.ouvert ? this.livre : this.ferme
    o.racine.updateMatrixWorld(true)
    const r = rayon.ray.clone().applyMatrix4(new Matrix4().copy(o.racine.matrixWorld).invert())
    let pres: string | null = null, d = Infinity
    for (const [nom, z] of Object.entries(o.fiche.zones ?? {})) {
      const c = new Vector3(...z.centre), p = r.intersectBox(new Box3(c.clone().sub(new Vector3(...z.demi)), c.clone().add(new Vector3(...z.demi))), new Vector3())
      const x = p ? p.distanceTo(r.origin) : Infinity
      if (x < d) { d = x; pres = nom }
    }
    return pres
  }
}
