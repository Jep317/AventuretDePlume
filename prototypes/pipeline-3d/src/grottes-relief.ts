// Le relief des grottes (lot RG de la tranche 3, solution D du pont), propre au lieu :
//   - l'ENTRÉE : la colline à l'ouest de la rivière. Une petite terrasse plate devant la bouche (y = 0) ; derrière, la
//     colline monte raide (la bouche est dans son flanc, z = BOUCHE_Z) ; à gauche elle monte encore ; à droite la pente
//     descend vers la vallée de la rivière, qu'on voit en bas ; au loin à droite, la montagne du Grand Sapin. Un petit
//     ruisseau sort des rochers à droite de la bouche et descend vers le jardin des mots (règle du relief de Jérémie : de l'eau
//     qui coule, des niveaux, la montagne au fond) ;
//   - la GALERIE : un tunnel tiré le long d'un chemin (pas un terrain : une forme creuse), qui s'élargit au carrefour en
//     deux galeries : à gauche celle qui monte vers la sortie du haut, à droite celle qui descend vers la salle des
//     cristaux. Une niche à droite garde la porte de bois. La corde-guide court le long de la paroi gauche.
// Mesures communes : atelier/objets/_grottes.py.
import { lointain, nappe, pente, ton } from './matieres'
import { DoubleSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, Mesh, MeshStandardMaterial, TubeGeometry, Vector3 } from 'three'
import { bruit, doux } from './relief'
import { clarte, matiereRoche, relief } from './roche'
import { lit, TRACE, type Lit } from './ruisseau'

export const BOUCHE_Z = -2.2

// ─── L'entrée : la colline ───────────────────────────────────────────────────────────────────────
/** La vallée de la rivière, en bas à droite : le milieu de l'eau en x pour chaque z, et son niveau. */
export const riviereX = (z: number): number => 26 + 3 * Math.sin(z * 0.05) + 2 * Math.sin(z * 0.13 + 1)
export const RIVIERE_Y = -9.5
/** Le ruisseau, de la source (à droite de la bouche) vers le jardin des mots, [x, z] : le tracé commun (ruisseau.ts), dans
 *  le repère d'ici. Il longe le chemin, passe dessous sur un petit pont et descend à gauche du moulin. */
export const RUISSEAU: [number, number][] = TRACE.filter(([, z]) => z < 12).map(([x, z]) => [x + 20, z + 24.8])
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
  y += 5 * doux(BOUCHE_Z + 0.4, BOUCHE_Z - 8, z) * (0.75 + 0.5 * bruit(x, z, 6)) * (1 - 0.8 * droite)   // la colline derrière la bouche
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
  // Le talus (27/12, Jérémie : « c'est un monticule, pas inscrit dans le paysage ») : la colline monte d'un coup au fond de la
  // terrasse, à la hauteur de la roche. La bouche est une falaise DANS la pente, pas une bosse posée devant elle. Il s'abaisse
  // à droite avec la vallée, et laisse la gorge creuse (la roche de la bouche couvre ce creux).
  const gorge = z < BOUCHE_Z ? Math.max(doux(1.6, 2.3, Math.abs(x)), doux(BOUCHE_Z - 1.9, BOUCHE_Z - 3.3, z)) : 1      // le sol de la gorge reste à plat, puis remonte en pente sous la roche
  const large = doux(3.3, 6, Math.abs(x))            // derrière la roche, le talus est raide (elle le couvre) ; sur les côtés, une pente d'herbe
  const talus = 2.3 * doux(BOUCHE_Z - 0.5 + 1.2 * large, BOUCHE_Z - 1.9 - 4 * large, z) * (1 - 0.65 * doux(3, 8, x)) * (0.55 + 0.45 * doux(-11, -5, x)) * gorge
  return y * (1 - plat) * (chemin < 1.2 ? 0.92 : 1) * gorge + talus
}
/** Le lit du ruisseau : l'eau suit le sol, sans jamais remonter. */
let leLit: Lit | undefined
export function litRuisseau(): Lit {
  if (leLit) return leLit
  let y = Infinity
  const pts: [number, number, number][] = []
  RUISSEAU.slice(1).forEach(([x, z], i) => { const [a, b] = RUISSEAU[i], n = Math.ceil(Math.hypot(x - a, z - b) / 0.8); for (let k = 0; k < n; k++) { const u = a + (x - a) * k / n, v = b + (z - b) * k / n; y = Math.min(y - 0.02, sol(u, v) - 0.06); pts.push([u, y, v]) } })
  return (leLit = lit(pts, 0.28, 0.9, { profond: 0.18 }))
}
/** La hauteur du terrain partout : le sol, creusé par le lit du ruisseau et par la vallée de la rivière. */
export function hauteur(x: number, z: number): number {
  let y = sol(x, z)
  y = litRuisseau().creuser(x, z, y)
  const dr = Math.abs(x - riviereX(z))
  if (dr < 9) y = Math.min(y, RIVIERE_Y - 0.6 + 0.15 * dr * dr)
  return y
}
/** Le creux de la bouche (atelier/objets/grottes_bouche.py) : son sol est noir, rien n'y pousse. */
export const dansLaGorge = (x: number, z: number): boolean => z < BOUCHE_Z - 0.05 && z > BOUCHE_Z - 2.4 && Math.abs(x) < (z > BOUCHE_Z - 0.7 ? 0.8 : 1.1)
/** Les couleurs du terrain (charte des matières, README § 9 : nappes douces prises dans la palette). */
/** Là où la terre battue se peint (chemins.ts, cheminDoux) : bords à peine irréguliers. */
export const terreBattue = (x: number, z: number): boolean => !dansLaGorge(x, z) && pres(CHEMIN, x, z)[0] < 0.55 + 0.35 * (bruit(x, z, 1.4) - 0.5) && pres(RUISSEAU, x, z)[0] >= 0.6
export function teinte(x: number, y: number, z: number, p: number, b: number, avecChemin = true): Color {
  if (dansLaGorge(x, z)) return new Color('#050507')          // le sol de la gorge, dans la bouche : noir
  const [dr] = pres(RUISSEAU, x, z)
  const large = bruit(x + 40, z - 13, 7)                                                 // de grandes taches (7 m)
  if (dr < 0.6) return nappe('pierre', b, 1.6, 2.4)                          // les galets du ruisseau
  if (Math.abs(x - riviereX(z)) < 5 && y < RIVIERE_Y + 0.5) return nappe('sable', b, 0.5, 1.5)
  let c: Color
  if (y > 46) c = p > 1.6 ? ton('pierre', 2.2) : nappe('neige', large, 2, 3)
  else if (y > 28) c = nappe('pierre', large, 1, 2)
  else if (avecChemin && pres(CHEMIN, x, z)[0] < 0.55) c = nappe('terre', b, 2.2, 2.8)
  // le talus derrière la bouche est une pente d'herbe : sa roche, c'est celle de la bouche (pas de pierre à facettes au-dessus d'elle)
  else c = pente(large * 0.7 + b * 0.3, Math.abs(x) < 9 && z < BOUCHE_Z - 0.3 && z > BOUCHE_Z - 7 ? Math.min(p, 0.3) : p, [1.0, 1.3, 1.25, 1.7])
  return lointain(c, Math.hypot(x, z - 10))
}

// ─── La galerie ──────────────────────────────────────────────────────────────────────────────────
// Repère de la galerie (scene/galerie.decor.json) : on entre en z = 2 (le jour de la bouche derrière), on avance vers -z.
// Le carrefour est en (0.3, -11) ; la galerie de gauche monte vers la sortie du haut, celle de droite descend.
const ENTREE_G = new Vector3(0, 0, 2.5)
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

/** Une galerie : un tube de roche le long d'un chemin (sol), au relief de roche.ts, lisse à la lumière ; `rayon(u)` : son rayon
 *  le long (0 à 1) ; `fond` : le bout est fermé par un mur de roche (à plat au milieu : on y peint) ;
 *  `trou` : une ouverture dans la paroi droite, autour de `z` (une salle s'ouvre là ; ses bords sont à cacher par des pierres) ;
 *  `percer` : tout autre trou (vrai : ce morceau de paroi, donné par son milieu, est enlevé) ; `axe` : la hauteur du milieu du
 *  tube (0,95 : une galerie où l'on marche debout ; moins : un tunnel bas) ; `peindre` : une autre matière que la roche (la terre du
 *  souterrain), qui garde ses facettes et ses bosses d'avant ; `libre` : ce que la roche laisse devant elle (l'œil d'une caméra, la
 *  corde) : elle se creuse pour passer à plus de `r` mètres derrière chaque point `p`, sans bord. */
export function galerie(chemin: Vector3[], rayon: (u: number) => number, o: { graine?: number; niche?: boolean; teinte?: string; fond?: boolean; trou?: { z: number; demi: number; haut: number }; axe?: number; percer?: (milieu: Vector3) => boolean; libre?: { p: Vector3; r: number }[]; peindre?: (c: Color, P: Vector3, y: number, nb: number, fin: number) => void } = {}): Mesh {
  const courbe = new CatmullRomCurve3(chemin), roche = !o.peindre
  const L = courbe.getLength(), n = Math.max(8, Math.round(L / (roche ? 0.13 : 0.22))), m = roche ? 56 : 24
  const F = o.fond ? 8 : 0, rangs = n + F                      // le mur du fond : des anneaux qui se resserrent
  const pos = new Float32Array((rangs + 1) * m * 3), col = new Float32Array((rangs + 1) * m * 3)
  const g0 = o.graine ?? 0, grain = { graine: g0, taille: 0.5 }
  const base = new Color(o.teinte ?? '#6E675D'), c = new Color(), ocre = new Color('#8A6A44')
  const haut = new Vector3(0, 1, 0), cote = new Vector3()
  for (let i = 0; i <= rangs; i++) {
    const u = Math.min(1, i / n), p = courbe.getPointAt(u), t = courbe.getTangentAt(u), serre = i > n ? 1 - (i - n) / F : 1
    cote.crossVectors(t, haut).normalize()
    const r = rayon(u) * Math.max(0.0001, serre)
    const milieu = p.clone().addScaledVector(haut, o.axe ?? 0.95), libre = (o.libre ?? []).map((l) => ({ v: l.p.clone().sub(milieu), r: l.r })).filter((l) => l.v.length() < 2)
    for (let j = 0; j < m; j++) {
      const a = (j / m) * Math.PI * 2                    // 0 : à droite, π/2 : en haut
      const s = u * L, cx = Math.cos(a), sy = Math.sin(a), axe = o.axe ?? 0.95
      // la niche de la porte : la paroi droite s'enfonce et se redresse
      let k = 1
      if (o.niche) { const dz = Math.abs(p.z - NICHE.z); if (cx > 0.2) k += 0.85 * doux(1.7, 0.8, dz) * Math.min(1, cx * 1.8) }
      let x: number, y: number, ton = 0, avance = 0
      if (roche) {
        // la roche sort vers le milieu du tube : au plus 20 cm, la corde et les pitons restent devant elle
        const B = p.clone().addScaledVector(cote, cx * r * k).addScaledVector(haut, axe + sy * r * 1.05 * k)
        const sort = relief(B, grain) - 0.04
        ton = clarte(B, grain)
        if (i > n) avance = sort * 0.5 * doux(0.55, 1, serre)
        let rk = r * k - sort * (i > n ? serre : 1)
        const vers = cote.clone().multiplyScalar(cx).addScaledVector(haut, sy)
        for (const l of libre) {
          const loin = l.v.dot(vers)
          if (loin > 0) rk += Math.max(0, loin + l.r - rk) * doux(3 * l.r, l.r, Math.sqrt(Math.max(0, l.v.lengthSq() - loin * loin)))
        }
        x = cx * rk; y = axe + sy * rk * 1.05
      } else {
        k += (bruit(s * 1.3 + g0, j * 0.9, 1.2) - 0.5) * 0.45
        x = cx * r * k; y = axe + sy * r * 1.05 * k
      }
      if (y < 0.02) y = (bruit(s * 2 + g0, roche ? x * 3 : j, 0.8) - 0.5) * 0.06 + Math.max(-0.08, y * 0.15)   // le sol, presque plat
      const P = p.clone().addScaledVector(cote, x).addScaledVector(haut, y).addScaledVector(t, -avance)
      pos.set([P.x, P.y, P.z], (i * m + j) * 3)
      const nb = bruit(P.x * 3 + g0, P.z * 3 + P.y * 2, 1)
      if (o.peindre) o.peindre(c, P, y, nb, bruit(P.x * 9 + g0, P.z * 9 - P.y * 5, 1))
      else {
        c.copy(base).multiplyScalar(0.5 + 0.32 * ton)
        c.lerp(ocre, 0.4 * doux(0.5, 0.75, bruit(P.x + 7, P.z + P.y + g0, 1.6)))                    // de grandes nappes d'ocre
        const sol = 1 - doux(0.03, 0.22, y)
        if (sol > 0) c.lerp(new Color('#4E453A').lerp(new Color('#62574A'), nb), sol)               // le sol de terre battue
      }
      col.set([c.r, c.g, c.b], (i * m + j) * 3)
    }
  }
  const idx: number[] = [], mid = new Vector3(), pt = (q: number) => new Vector3().fromArray(pos, q * 3)
  for (let i = 0; i < rangs; i++) for (let j = 0; j < m; j++) {
    const a = i * m + j, b = i * m + ((j + 1) % m), d = (i + 1) * m + j, e = (i + 1) * m + ((j + 1) % m)
    if (o.trou && i < n) {
      const t = o.trou, u = (i + 0.5) / n, angle = ((j + 0.5) / m) * Math.PI * 2
      const milieu = (pos[a * 3 + 1] + pos[b * 3 + 1] + pos[d * 3 + 1] + pos[e * 3 + 1]) / 4 - courbe.getPointAt(u).y
      if (Math.cos(angle) > 0.3 && Math.abs(courbe.getPointAt(u).z - t.z) < t.demi && milieu > (roche ? 0.035 : 0.06) && milieu < t.haut) continue
    }
    if (o.percer?.(mid.copy(pt(a)).add(pt(b)).add(pt(d)).add(pt(e)).multiplyScalar(0.25))) continue
    idx.push(a, b, d, b, e, d)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.setAttribute('color', new BufferAttribute(col, 3))
  geo.setIndex(idx)
  const forme = roche ? geo : geo.toNonIndexed()
  forme.computeVertexNormals()
  // le tube se voit des deux côtés : une galerie voisine cache ce qui est derrière elle (le jour de la sortie ne se
  // voit pas depuis le carrefour : rien ne désigne la bonne galerie)
  const mesh = new Mesh(forme, roche ? matiereRoche() : new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, side: DoubleSide }))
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

/** Là où passe l'œil de la caméra qui suit Plume à l'écho (`cadrerSuivi`, grottes-jeu.ts) : 2,1 m derrière elle, 1,6 m de haut,
 *  décalé d'un côté ou de l'autre. Dans les virages il longe la paroi : la roche lui laisse la place (`libre`). */
export function oeilQuiSuit(): Vector3[] {
  return Array.from({ length: 40 }, (_, i) => 0.15 + (0.75 * i) / 39).flatMap((u) => {
    const { p, t, droite } = le_long(CHEMINS.entree, u), d = t.clone().setY(0).normalize()
    return [-0.38, 0, 0.38].map((x) => p.clone().addScaledVector(d, -2.1).addScaledVector(droite, x).setY(p.y + 1.6))
  })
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
