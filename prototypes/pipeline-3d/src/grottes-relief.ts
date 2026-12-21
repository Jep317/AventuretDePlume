// Le relief des grottes (lot RG de la tranche 3, solution D du pont), propre au lieu :
//   - l'ENTRÉE : la colline à l'ouest de la rivière. Une petite terrasse plate devant la bouche (y = 0) ; derrière, la
//     colline monte raide (la bouche est dans son flanc, z = BOUCHE_Z) ; à gauche elle monte encore ; à droite la pente
//     descend vers la vallée de la rivière, qu'on voit en bas ; au loin à droite, la montagne du Grand Sapin. Un petit
//     ruisseau sort des rochers à droite de la bouche et dévale vers la vallée (règle du relief de Jérémie : de l'eau
//     qui coule, des niveaux, la montagne au fond) ;
//   - la GALERIE : un tunnel tiré le long d'un chemin (pas un terrain : une forme creuse), qui s'élargit au carrefour en
//     deux galeries : à gauche celle qui monte vers la sortie du haut, à droite celle qui descend vers la salle des
//     cristaux. Une niche à droite garde la porte de bois. La corde-guide court le long de la paroi gauche.
// Mesures communes : atelier/objets/_grottes.py.
import { DoubleSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Mesh, MeshStandardMaterial, TubeGeometry, Vector3 } from 'three'
import { bruit, doux } from './relief'

export const BOUCHE_Z = -2.2
/** Le style des couleurs : « détaillé » (taches, grains, contrastes) ou « doux » (palette resserrée, dégradés continus ;
 *  Jérémie, 21/12 22 h : « pas forcément harmonieuses »). La page le choisit avant de monter les lieux. */
export const STYLE = { doux: false }
// La palette douce, commune au sol, à la roche (atelier/objets/_grottes.py DOUX) et à la galerie.
export const DOUX = { herbe: '#7EA853', herbe2: '#6C9748', herbeHaut: '#5F8A45', terre: '#B39A72', chemin: '#C4AA80', galet: '#A59B8E', roche: '#8E857A', rocheHaut: '#ABA194', neige: '#F1F3F4', sol: '#5C5247', paroi: '#7A7066', paroiHaut: '#93897D' }
const _c = new Color(), _d = new Color()
const melange = (a: string, b: string, t: number) => _c.set(a).lerp(_d.set(b), Math.min(1, Math.max(0, t))).clone()

// ─── L'entrée : la colline ───────────────────────────────────────────────────────────────────────
/** La vallée de la rivière, en bas à droite : le milieu de l'eau en x pour chaque z, et son niveau. */
export const riviereX = (z: number): number => 26 + 3 * Math.sin(z * 0.05) + 2 * Math.sin(z * 0.13 + 1)
export const RIVIERE_Y = -9.5
/** Le ruisseau : de la source (à droite de la bouche) jusqu'à la rivière, [x, z] ; il dévale la pente. */
export const RUISSEAU: [number, number][] = [[2.6, -2.5], [3.1, -1.6], [3.7, -0.6], [4.6, 0.3], [5.6, 0.8], [7.0, 1.6], [8.6, 2.9], [10.5, 3.6], [13, 4.8], [16, 5.5], [19.5, 6.8], [23.5, 7.6]]
/** Le chemin qui descend vers la rive du moulin (sortie de la terrasse, devant à droite) : [x, z]. */
export const CHEMIN: [number, number][] = [[1.2, 2.0], [2.4, 3.6], [3.6, 5.6], [4.4, 8.0], [5.6, 11], [7.5, 14]]
export const SOMMET = { x: 75, z: -150, y: 78 }

const boite = (x: number, z: number, x0: number, x1: number, z0: number, z1: number, m = 2) =>
  Math.min(doux(x0 - m, x0, x), 1 - doux(x1, x1 + m, x), doux(z0 - m, z0, z), 1 - doux(z1, z1 + m, z))
/** La distance d'un point à une ligne brisée [x, z], et la part (0 à 1) de la ligne où il est le plus près. */
export function pres(lig: [number, number][], x: number, z: number): [number, number] {
  let best = Infinity, u = 0
  for (let i = 0; i < lig.length - 1; i++) {
    const [ax, az] = lig[i], [bx, bz] = lig[i + 1]
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2))
    const d = Math.hypot(x - ax - t * dx, z - az - t * dz)
    if (d < best) { best = d; u = (i + t) / (lig.length - 1) }
  }
  return [best, u]
}
function montagnes(x: number, z: number): number {
  const pics: [number, number, number, number][] = [[SOMMET.x, SOMMET.z, SOMMET.y, 0.75], [10, -175, 44, 0.7], [125, -120, 34, 0.6], [-60, -140, 30, 0.55], [160, -180, 50, 0.7]]
  let y = 0
  for (const [px, pz, h, k] of pics) y = Math.max(y, h - k * Math.hypot(x - px, z - pz) + (bruit(x, z, 14) - 0.5) * h * 0.25)
  return Math.max(0, y)
}
/** Le sol, avant le ruisseau et la rivière. */
function sol(x: number, z: number): number {
  let y = 0
  const droite = doux(2.5, 11, x)                                                      // à droite, la colline s'ouvre sur la vallée
  y += 6.5 * doux(BOUCHE_Z + 0.4, BOUCHE_Z - 8, z) * (0.75 + 0.5 * bruit(x, z, 6)) * (1 - 0.8 * droite)   // la colline derrière la bouche
  y += 7 * doux(-11, -26, z) * (1 - doux(4, 16, x))                              // plus haut derrière, le sommet de la colline
  y += 4.0 * doux(-3, -12, x) * doux(6, -4, z)                                         // à gauche, elle monte encore
  y -= 11 * doux(3.5, 22, x) * (1 - 0.4 * doux(BOUCHE_Z, -16, z))                       // à droite, la pente vers la vallée
  y -= 3.5 * doux(3, 16, z)                                                            // devant, on descend vers la rive
  y += (bruit(x + 13, z - 7, 5) - 0.5) * 1.3
  y += 9 * doux(40, 90, Math.hypot(x, z)) * bruit(x, z, 24)
  y += montagnes(x, z)
  y -= 0.3 * Math.max(0, z - 40)                                                       // l'île descend à la mer, au sud
  const plat = Math.max(boite(x, z, -3.6, 3.4, BOUCHE_Z - 0.2, 2.6, 1.8), 0)
  const chemin = pres(CHEMIN, x, z)[0]
  return y * (1 - plat) * (chemin < 1.2 ? 0.92 : 1)
}
/** La hauteur du terrain partout : le sol, creusé par le lit du ruisseau et par la vallée de la rivière. */
export function hauteur(x: number, z: number): number {
  let y = sol(x, z)
  const [d] = pres(RUISSEAU, x, z)
  if (d < 0.6 && x > 2.2) y -= 0.22 * (1 - (d / 0.6) ** 2)
  const dr = Math.abs(x - riviereX(z))
  if (dr < 9) y = Math.min(y, RIVIERE_Y - 0.6 + 0.15 * dr * dr)
  return y
}
/** Les couleurs du terrain. */
export function teinte(x: number, y: number, z: number, pente: number, b: number): string | Color {
  if (STYLE.doux) return teinteDouce(x, y, z, pente, b)
  const [dr] = pres(RUISSEAU, x, z)
  if (dr < 0.45 && x > 2.2) return b > 0.5 ? '#8C877C' : '#A39E92'                     // les galets du ruisseau
  if (Math.abs(x - riviereX(z)) < 5 && y < RIVIERE_Y + 0.5) return b > 0.5 ? '#A99D86' : '#B9AD93'
  if (y > 46) return pente > 1.6 ? '#9FA3A6' : '#F3F5F7'
  if (y > 28) return b > 0.5 ? '#8E8A84' : '#7F7B76'
  if (pente > 1.1) return b > 0.5 ? '#8B8478' : '#7D766A'                              // la roche du flanc de la colline
  if (pente > 0.7) return b > 0.5 ? '#7A6A4E' : '#6E8F44'
  if (pres(CHEMIN, x, z)[0] < 0.55) return b > 0.6 ? '#BFA27A' : '#CFB386'
  const fin = bruit(x * 3.1 + 5, z * 3.1 - 2, 1)                                     // un second grain, plus fin
  if (z > BOUCHE_Z - 0.2 && z < 2.6 && Math.abs(x) < 3.4) {                          // la terrasse : herbe rase, terre battue
    if (Math.hypot(x * 0.8, z - 0.2) < 1.6 && fin > 0.55) return '#9C8763'
    return b > 0.6 ? '#8FA85A' : fin > 0.6 ? '#93B45C' : '#7FAA50'
  }
  if (fin > 0.72) return '#A3BF63'                                                      // des taches d'herbe claire
  if (fin < 0.22) return '#5E8C3E'                                                      // et d'herbe sombre
  return b > 0.62 ? '#6C9E45' : b < 0.25 ? '#8AB85A' : '#7FAF52'
}

/** Les couleurs douces : des dégradés continus (hauteur, pente, un bruit large), sans taches. */
function teinteDouce(x: number, y: number, z: number, pente: number, b: number): Color {
  const [dr] = pres(RUISSEAU, x, z)
  if (dr < 0.45 && x > 2.2) return melange(DOUX.galet, DOUX.terre, 0.3)
  if (Math.abs(x - riviereX(z)) < 5 && y < RIVIERE_Y + 0.5) return melange(DOUX.galet, DOUX.terre, 0.4)
  if (y > 40) return melange(DOUX.rocheHaut, DOUX.neige, (y - 40) / 12)
  const roc = Math.min(1, Math.max(0, (pente - 0.8) / 0.6))                          // plus c'est raide, plus c'est de la roche
  const dc = pres(CHEMIN, x, z)[0]
  let herbe = melange(DOUX.herbe, DOUX.herbe2, bruit(x, z, 9))
  herbe = herbe.lerp(_d.set(DOUX.herbeHaut), Math.min(1, Math.max(0, y / 25)))
  if (dc < 0.75) herbe.lerp(_d.set(DOUX.chemin), Math.min(1, (0.75 - dc) / 0.3))
  if (z > BOUCHE_Z - 0.2 && z < 2.6 && Math.abs(x) < 3.4) herbe.lerp(_d.set(DOUX.terre), 0.18)
  return herbe.lerp(melange(DOUX.roche, DOUX.rocheHaut, y / 30), roc)
}

// ─── La galerie ──────────────────────────────────────────────────────────────────────────────────
// Repère de la galerie (scene/galerie.decor.json) : on entre en z = 2 (le jour de la bouche derrière), on avance vers -z.
// Le carrefour est en CARREFOUR ; la galerie de gauche monte vers la sortie du haut, celle de droite descend.
export const ENTREE_G = new Vector3(0, 0, 2.5)
export const CARREFOUR = new Vector3(0.3, 0.35, -11)
/** Le chemin du milieu (sol) de chaque galerie. */
export const CHEMINS = {
  entree: [ENTREE_G, new Vector3(0, 0, 0), new Vector3(-0.7, 0.05, -3), new Vector3(-0.2, 0.15, -6), new Vector3(0.5, 0.25, -8.5), new Vector3(0.3, 0.35, -10.4), new Vector3(0.3, 0.35, -11.7)],
  sortie: [new Vector3(-0.8, 0.35, -11.9), new Vector3(-2.2, 0.6, -13.6), new Vector3(-3.0, 1.1, -15.8), new Vector3(-2.4, 1.7, -18.2), new Vector3(-0.8, 2.3, -19.8), new Vector3(0.6, 2.8, -21.4), new Vector3(1.0, 3.0, -22.6)],
  salle: [new Vector3(1.4, 0.35, -11.9), new Vector3(2.8, 0.1, -13.8), new Vector3(3.6, -0.4, -16.2), new Vector3(3.2, -0.9, -18.6), new Vector3(2.2, -1.2, -20.5)],
}
/** La niche de la porte : sur la paroi droite, autour de ce point (z), elle s'enfonce. */
export const NICHE = { z: -5.6, cote: 1 }
/** Un point le long d'une galerie (u de 0 à 1) : le sol au milieu, et vers où est la droite. */
export function le_long(chemin: Vector3[], u: number): { p: Vector3; t: Vector3; droite: Vector3 } {
  const c = new CatmullRomCurve3(chemin)
  const p = c.getPointAt(u), t = c.getTangentAt(u)
  return { p, t, droite: new Vector3().crossVectors(t, new Vector3(0, 1, 0)).normalize() }
}
/** La part (0 à 1) d'une galerie la plus près d'un z donné. */
export function aZ(chemin: Vector3[], z: number): number {
  const c = new CatmullRomCurve3(chemin)
  let best = 0, d = Infinity
  for (let i = 0; i <= 200; i++) { const e = Math.abs(c.getPointAt(i / 200).z - z); if (e < d) { d = e; best = i / 200 } }
  return best
}
/** La sortie du haut : le jour, au bout de la galerie de gauche. */
export const SORTIE = CHEMINS.sortie[CHEMINS.sortie.length - 1]

/** Une galerie : un tube de roche le long d'un chemin (sol), creusé de bosses ; `rayon(u)` : son rayon le long (0 à 1). */
export function galerie(chemin: Vector3[], rayon: (u: number) => number, o: { graine?: number; niche?: boolean; teinte?: string } = {}): Mesh {
  const courbe = new CatmullRomCurve3(chemin)
  const L = courbe.getLength(), n = Math.max(8, Math.round(L / 0.22)), m = 24
  const pos = new Float32Array((n + 1) * m * 3), col = new Float32Array((n + 1) * m * 3)
  const g0 = o.graine ?? 0
  const base = new Color(o.teinte ?? '#6E675D'), c = new Color()
  const haut = new Vector3(0, 1, 0), cote = new Vector3()
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = courbe.getPointAt(u), t = courbe.getTangentAt(u)
    cote.crossVectors(t, haut).normalize()
    const r = rayon(u)
    for (let j = 0; j < m; j++) {
      const a = (j / m) * Math.PI * 2                    // 0 : à droite, π/2 : en haut
      const s = u * L
      let k = 1 + (bruit(s * 1.3 + g0, j * 0.9, 1.2) - 0.5) * 0.45
      // la niche de la porte : la paroi droite s'enfonce et se redresse
      if (o.niche) { const dz = Math.abs(p.z - NICHE.z); if (Math.cos(a) > 0.2) k += 0.85 * doux(1.7, 0.8, dz) * Math.min(1, Math.cos(a) * 1.8) }
      let x = Math.cos(a) * r * 1.0 * k, y = 0.95 + Math.sin(a) * r * 1.05 * k
      if (y < 0.02) y = (bruit(s * 2 + g0, j, 0.8) - 0.5) * 0.06 + Math.max(-0.08, y * 0.15)   // le sol, presque plat
      const P = p.clone().addScaledVector(cote, x).addScaledVector(haut, y)
      pos.set([P.x, P.y, P.z], (i * m + j) * 3)
      const nb = bruit(P.x * 3 + g0, P.z * 3 + P.y * 2, 1)
      const fin = bruit(P.x * 9 + g0, P.z * 9 - P.y * 5, 1)
      if (STYLE.doux) {                                                                       // dégradé du sol à la voûte
        if (y < 0.15) c.set(DOUX.sol).multiplyScalar(0.95 + nb * 0.1)
        else c.set(DOUX.paroi).lerp(_d.set(DOUX.paroiHaut), Math.min(1, y / 2)).multiplyScalar(0.94 + nb * 0.12)
      } else if (y < 0.15) c.set(nb > 0.5 ? '#4E453A' : fin > 0.6 ? '#62574A' : '#5A5044')            // le sol de terre battue, des graviers
      else {
        c.copy(base).multiplyScalar(0.72 + nb * 0.4 + fin * 0.15)
        if (Math.abs(Math.sin(P.y * 9 + Math.sin(s) * 0.7)) < 0.08) c.multiplyScalar(0.7)      // les strates
        if (bruit(P.x * 2 + 7, P.z * 2 + g0, 1) > 0.7) c.lerp(new Color('#8A6A44'), 0.45)        // des taches d'ocre
        if (Math.abs(Math.sin(P.x * 5 + P.z * 3 + s * 0.4)) < 0.05 && y > 0.6) c.multiplyScalar(0.55) // des coulures d'eau, sombres
        if (fin > 0.82 && y > 1.2) c.set('#B9B2A2')                                             // des veines de calcaire
      }
      col.set([c.r, c.g, c.b], (i * m + j) * 3)
    }
  }
  const idx: number[] = []
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = i * m + j, b = i * m + ((j + 1) % m), d = (i + 1) * m + j, e = (i + 1) * m + ((j + 1) % m)
    idx.push(a, b, d, b, e, d)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.setAttribute('color', new BufferAttribute(col, 3))
  geo.setIndex(idx)
  const plat = geo.toNonIndexed()
  plat.computeVertexNormals()
  // le tube se voit des deux côtés : une galerie voisine cache ce qui est derrière elle (le jour de la sortie ne se
  // voit pas depuis le carrefour : rien ne désigne la bonne galerie)
  const mesh = new Mesh(plat, new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, side: DoubleSide }))
  mesh.receiveShadow = true
  return mesh
}

/** La corde-guide : un fil le long de la paroi gauche, de l'entrée au carrefour puis dans la galerie de gauche, tenu par
 *  des pitons ; `points` : [entrée … sortie]. Le tube est rangé le long : `derouler(k)` n'en montre qu'une part. */
export function cheminCorde(): Vector3[] {
  const c1 = new CatmullRomCurve3(CHEMINS.entree), c2 = new CatmullRomCurve3(CHEMINS.sortie)
  const out: Vector3[] = []
  const long = (c: CatmullRomCurve3, u0: number, u1: number, pas: number, decale: number) => {
    const L = c.getLength()
    for (let s = u0 * L; s <= u1 * L; s += pas) {
      const u = s / L, p = c.getPointAt(u), t = c.getTangentAt(u)
      const g = new Vector3().crossVectors(new Vector3(0, 1, 0), t).normalize()        // vers la gauche
      out.push(p.clone().addScaledVector(g, decale).setY(p.y + 0.78 + Math.sin(s * 1.7) * 0.04))
    }
  }
  // le long de la galerie d'entrée jusqu'au bord du carrefour, puis la paroi gauche de la galerie qui monte
  long(c1, 0.04, aZ(CHEMINS.entree, -9.9), 0.25, 0.82)
  long(c2, 0.1, 0.97, 0.25, 0.8)
  return out
}
export function corde(points: Vector3[], rayon = 0.012, couleur = '#C9B386'): Mesh {
  const c = new CatmullRomCurve3(points)
  const geo = new TubeGeometry(c, points.length * 3, rayon, 6, false)
  return new Mesh(geo, new MeshStandardMaterial({ color: couleur, roughness: 0.9 }))
}

/** Un point sur la paroi d'une galerie : en `u` le long, à l'angle `a` (0 droite, π/2 voûte, π gauche), à la part `k` du rayon. */
export function surParoi(chemin: Vector3[], rayon: number, u: number, a: number, k = 0.92): Vector3 {
  const { p, droite } = le_long(chemin, u)
  return p.clone().addScaledVector(droite, Math.cos(a) * rayon * k).setY(p.y + Math.max(0, 0.95 + Math.sin(a) * rayon * 1.05 * k))
}
/** Un point du sol d'une galerie, au pied de la paroi : `cote` -1 gauche, 1 droite ; `k` la part de la demi-largeur. */
export function auSol(chemin: Vector3[], rayon: number, u: number, cote: number, k = 0.78): Vector3 {
  const { p, droite } = le_long(chemin, u)
  return p.clone().addScaledVector(droite, cote * rayon * k)
}
