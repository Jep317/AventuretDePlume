// L'eau qui coule (lot PD du pont : la chute du barrage et le lac des castors ; repris par le lot PC pour la
// rivière sous le pont). Une eau n'est pas fabriquée par l'atelier : c'est un RUBAN posé par la page le long
// d'un chemin (des points), d'une largeur donnée, avec un motif dessiné ici (jamais une image de l'atelier)
// qui défile dans le sens du chemin. Le même ruban fait :
//   - une rivière large et lente, ou un lac presque immobile (genre « nappe » : rides claires) ;
//   - une chute (genre « chute » : des filets clairs serrés ; le chemin passe par-dessus le bord et descend) ;
//   - l'écume au pied d'une chute (genre « ecume » : taches blanches sur du transparent).
// Le niveau change avec l'histoire (le lac monte quand le barrage se ferme) : `poser(points)` refait le ruban.
// L'horloge de la page fait couler l'eau : `couler(t)`, ou `coulerTout(liste, t)`.
import { CanvasTexture, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three'

export type GenreEau = 'nappe' | 'chute' | 'ecume'
export interface OptionsEau {
  /** Largeur du ruban (m), une pour tout le chemin ou une par point. */
  largeur: number | number[]
  genre?: GenreEau
  /** Couleur de l'eau, et celle des rides ou des filets. */
  couleur?: string
  clair?: string
  /** Vitesse de l'eau (m/s) dans le sens du chemin : 0,3 rivière lente, 0,05 lac, 1,5 chute. */
  vitesse?: number
  /** Taille du motif (m) : une ride tous les `motif` mètres environ. */
  motif?: number
  opacite?: number
  /** Le sens de la largeur, s'il ne doit pas suivre le chemin (une chute qui tombe droit : (1, 0, 0)). */
  travers?: Vector3
}

const DEFAUT: Record<GenreEau, Required<Pick<OptionsEau, 'couleur' | 'clair' | 'vitesse' | 'motif' | 'opacite'>>> = {
  nappe: { couleur: '#4F93B4', clair: '#A9D6E8', vitesse: 0.3, motif: 1.6, opacite: 0.92 },
  chute: { couleur: '#7DB8D2', clair: '#EAF6FB', vitesse: 1.4, motif: 0.6, opacite: 0.88 },
  ecume: { couleur: '#FFFFFF', clair: '#FFFFFF', vitesse: 0.35, motif: 0.7, opacite: 0.85 },
}

// Un petit générateur déterministe : le même motif à chaque chargement.
function hasard(graine: number): () => number {
  let s = graine >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

const MOTIFS = new Map<string, HTMLCanvasElement>()
/** Le motif d'un genre d'eau (256 × 256, se répète sans couture). Le haut de l'image va dans le sens du courant. */
function motif(genre: GenreEau, couleur: string, clair: string): HTMLCanvasElement {
  const cle = `${genre}|${couleur}|${clair}`
  const deja = MOTIFS.get(cle)
  if (deja) return deja
  const N = 256
  const c = document.createElement('canvas')
  c.width = c.height = N
  const g = c.getContext('2d')!
  const r = hasard(genre === 'nappe' ? 11 : genre === 'chute' ? 23 : 37)
  // Dessine une forme et ses copies décalées d'un tour, pour que le motif se répète sans couture.
  const partout = (x: number, y: number, f: (x: number, y: number) => void) => {
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) f(x + dx, y + dy)
  }
  // l'écume n'est qu'une transparence : du noir (rien) et du blanc (de l'écume), lu comme alphaMap
  g.fillStyle = genre === 'ecume' ? '#000000' : couleur
  g.fillRect(0, 0, N, N)
  g.fillStyle = genre === 'ecume' ? '#FFFFFF' : clair
  g.strokeStyle = clair
  if (genre === 'nappe') {
    // des rides : de petits arcs clairs, étirés en travers du courant, quelques reflets plus sombres
    g.lineCap = 'round'
    for (let i = 0; i < 70; i++) {
      const x = r() * N, y = r() * N, l = 10 + r() * 26
      g.globalAlpha = 0.35 + r() * 0.5
      g.lineWidth = 1.5 + r() * 2
      partout(x, y, (x, y) => { g.beginPath(); g.ellipse(x, y, l, l * 0.22, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke() })
    }
    g.fillStyle = new Color(couleur).multiplyScalar(0.82).getStyle()
    for (let i = 0; i < 25; i++) {
      const x = r() * N, y = r() * N, l = 14 + r() * 30
      g.globalAlpha = 0.25
      partout(x, y, (x, y) => { g.beginPath(); g.ellipse(x, y, l, 3, 0, 0, Math.PI * 2); g.fill() })
    }
  } else if (genre === 'chute') {
    // des filets : de longs traits clairs dans le sens du courant (vertical dans l'image)
    for (let i = 0; i < 60; i++) {
      const x = r() * N, y = r() * N, l = 30 + r() * 90
      g.globalAlpha = 0.3 + r() * 0.6
      g.lineWidth = 1.5 + r() * 4
      partout(x, y, (x, y) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + l); g.stroke() })
    }
  } else {
    // l'écume : des taches blanches rondes, plus serrées d'un côté (le pied de la chute, en bas de l'image)
    for (let i = 0; i < 90; i++) {
      const x = r() * N, y = r() * N, rr = 3 + r() * 12
      g.globalAlpha = 0.3 + r() * 0.6
      partout(x, y, (x, y) => { g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill() })
    }
  }
  g.globalAlpha = 1
  MOTIFS.set(cle, c)
  return c
}

export class Eau {
  readonly mesh: Mesh
  readonly o: OptionsEau & typeof DEFAUT.nappe
  private longueur = 1
  /** Le vent agite l'eau (src/meteo.ts) : 0 calme, 1 tempête (elle file plus vite, ondule plus). */
  agite = 0
  private fil = 0
  private tAvant = 0
  private readonly carte: CanvasTexture

  constructor(points: Vector3[], options: OptionsEau) {
    const genre = options.genre ?? 'nappe'
    this.o = { ...DEFAUT[genre], ...options, genre }
    this.carte = new CanvasTexture(motif(genre, this.o.couleur, this.o.clair))
    this.carte.wrapS = this.carte.wrapT = RepeatWrapping
    this.carte.colorSpace = SRGBColorSpace
    this.carte.anisotropy = 4
    const ecume = genre === 'ecume'
    const mat = new MeshStandardMaterial({
      map: ecume ? null : this.carte, transparent: true, opacity: this.o.opacite, roughness: genre === 'nappe' ? 0.25 : 0.4, metalness: 0,
      depthWrite: !ecume && this.o.opacite >= 0.9, side: DoubleSide,
      // Un ruban ne se recouvre pas lui-même : une passe suffit (three.js en ferait deux, l'envers puis l'endroit).
      forceSinglePass: true,
      ...(ecume ? { color: '#FFFFFF', alphaMap: this.carte, alphaTest: 0.02 } : {}),
    })
    this.mesh = new Mesh(new BufferGeometry(), mat)
    this.mesh.receiveShadow = !ecume
    this.mesh.renderOrder = ecume ? 2 : genre === 'chute' ? 1 : 0
    this.poser(points)
  }

  /** Refait le ruban le long de nouveaux points (le niveau du lac a changé, la chute descend d'ailleurs). */
  poser(points: Vector3[]): void {
    const n = points.length
    const larg = (i: number) => (Array.isArray(this.o.largeur) ? this.o.largeur[Math.min(i, this.o.largeur.length - 1)] : this.o.largeur)
    const pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2)
    const index: number[] = []
    let v = 0
    let travers = this.o.travers?.clone().normalize() ?? new Vector3(1, 0, 0)
    for (let i = 0; i < n; i++) {
      if (i > 0) v += points[i].distanceTo(points[i - 1])
      if (!this.o.travers) {
        // la largeur suit le chemin, à plat : perpendiculaire à sa direction horizontale
        const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)]
        const d = new Vector3(b.x - a.x, 0, b.z - a.z)
        if (d.lengthSq() > 1e-6) travers = new Vector3(-d.z, 0, d.x).normalize()
      }
      const w = larg(i) / 2
      for (let s = 0; s < 2; s++) {
        const p = points[i].clone().addScaledVector(travers, s ? w : -w)
        pos.set([p.x, p.y, p.z], (i * 2 + s) * 3)
        uv.set([((s ? w : -w) + 1000 * this.o.motif) / this.o.motif, -v / this.o.motif], (i * 2 + s) * 2)
      }
      if (i > 0) index.push((i - 1) * 2, (i - 1) * 2 + 1, i * 2, (i - 1) * 2 + 1, i * 2 + 1, i * 2)
    }
    const geo = this.mesh.geometry
    geo.setAttribute('position', new BufferAttribute(pos, 3))
    geo.setAttribute('uv', new BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.deleteAttribute('normal')          // sinon three.js garde l'ancienne taille quand le nombre de points change
    geo.computeVertexNormals()
    // les normales vers le haut pour une nappe (la lumière la voit de dessus, quel que soit le sens du chemin)
    if (this.o.genre !== 'chute') {
      const nor = geo.getAttribute('normal') as BufferAttribute
      for (let i = 0; i < nor.count; i++) if (nor.getY(i) < 0) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i))
    }
    geo.computeBoundingSphere()
    this.longueur = Math.max(v, 1e-3)
  }

  /** Monte ou descend toute la nappe d'un bloc (la marée) : `dy` par rapport aux points posés. */
  hausser(dy: number): void { this.mesh.position.y = dy }

  /** L'eau coule : le motif avance de `vitesse` mètres par seconde dans le sens du chemin. */
  couler(t: number): void {
    // le chemin parcouru s'additionne : la vitesse peut changer (le vent) sans que le motif saute
    this.fil += (t - this.tAvant) * this.o.vitesse * (1 + 2.5 * this.agite)
    this.tAvant = t
    this.carte.offset.y = this.fil / this.o.motif
    // une nappe ondule aussi un peu en travers, pour que même un lac presque immobile vive
    if (this.o.genre === 'nappe') this.carte.offset.x = Math.sin(t * (0.4 + 1.4 * this.agite)) * (0.03 + 0.05 * this.agite)
  }
}

export const coulerTout = (liste: Eau[], t: number): void => liste.forEach((e) => e.couler(t))

// ─── La marée (lot RP de la rive est : le ponton du port, la crique de la plage est) ──────────────────────
// Le niveau de la mer change avec l'heure : basse et haute deux fois par jour (cycle de 12 h). Une nappe de mer
// monte ou descend d'un bloc (`Eau.hausser`) : pas besoin de refaire le ruban. Ce qui flotte suit le niveau tant
// qu'il y a assez d'eau, puis se pose sur le fond et penche un peu (`flotter`).

/** Les heures et les niveaux de la marée : `basse` et `haute` en heures décimales (10,5 = 10 h 30), niveaux en m. */
export interface OptionsMaree { basse: number; haute: number; niveauBas: number; niveauHaut: number }

export class Maree {
  constructor(readonly o: OptionsMaree) {}
  /** Le niveau de la mer à une heure du jour (heures décimales, 0 à 24) : une demi-onde douce de la basse à la
   *  haute, puis de la haute à la basse suivante (12 h plus tard que la précédente). */
  niveau(heure: number): number {
    const { basse, haute, niveauBas: b, niveauHaut: h } = this.o
    const monte = ((haute - basse) % 12 + 12) % 12 || 6          // durée du flot (la mer monte)
    const u = (((heure - basse) % 12) + 12) % 12                   // heures depuis la dernière basse mer
    const k = u < monte ? (1 - Math.cos((Math.PI * u) / monte)) / 2 : (1 + Math.cos((Math.PI * (u - monte)) / (12 - monte))) / 2
    return b + (h - b) * k
  }
  /** De 0 (basse mer) à 1 (pleine mer). */
  part(heure: number): number { return (this.niveau(heure) - this.o.niveauBas) / (this.o.niveauHaut - this.o.niveauBas) }
}

/** Ce qui flotte (un bateau, une bouée) suit le niveau de l'eau ; s'il n'y a plus assez d'eau, il se pose sur le fond.
 *  `ligne` : le niveau de l'eau pour lequel l'objet a été fabriqué (sa flottaison quand y = 0) ; `tirant` : de combien
 *  il s'enfonce sous sa flottaison ; `fond` : la hauteur du fond sous lui. Pose `o.position.y` (à partir de `y0`) et
 *  rend vrai s'il est posé. `penche` : l'angle (rad) dont il se couche sur le côté une fois posé. */
export function flotter(o: { position: { y: number }; rotation: { x: number; z: number } }, y0: number, ligne: number, niveau: number, fond: number, tirant: number, penche = 0.07): boolean {
  const pose = fond + tirant > niveau
  const eau = pose ? fond + tirant : niveau
  o.position.y = y0 + eau - ligne
  const k = Math.min(1, Math.max(0, (fond + tirant - niveau) / 0.25))   // il se couche peu à peu quand l'eau le quitte
  o.rotation.x = penche * k
  return pose
}
