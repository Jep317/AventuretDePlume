// Le vieux jardin de l'autre côté du ravin, dans la forêt des Murmures : le passage de Caramel (src/passages.ts). Le décor
// seulement ; la page (montagne-foret.ts) dit qui parle et quand. Tout le monde voit le jardin et son pont cassé ; Caramel
// saute par-dessus : une pancarte, trois carottes, chacune près d'une chose (un seau, un panier, une citrouille).
// Le replat et le ravin sont dans le relief (JARDIN, src/murmures-relief.ts). Repère : le milieu du jardin, au sol ; le
// ravin est du côté +x.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector3, type BufferGeometry, type Material, type Object3D } from 'three'
import { hexton } from './matieres'
import { JARDIN } from './murmures-relief'
import type { ObjetLieu } from './navigation'
import type { Objet } from './tableau'

const CAROTTES = [{ id: 'panier', z: 1.0 }, { id: 'seau', z: 0 }, { id: 'citrouille', z: -1.0 }] as const
export const BONNE_CAROTTE = 'seau'
const RANG = -0.9

export interface JardinCache {
  /** Ce qui se touche : le pont cassé (`ravin`), les trois carottes (`carotte.seau`…). */
  objets: Record<string, ObjetLieu>
  carottes: readonly string[]
  /** La pancarte : une étiquette « mots » (src/lire.ts). */
  pancarte: Objet
  /** Un point du jardin (son repère), dans le monde. */
  point(x: number, y: number, z: number): Vector3
  /** La carotte sort de terre, dorée, monte et va vers `vers` (monde), où elle disparaît. */
  tirer(id: string, vers: Vector3): Promise<void>
  image(t: number, dt: number): void
}

const mat = (couleur: string, rugueux = 0.9) => new MeshStandardMaterial({ color: couleur, roughness: rugueux })
const lisse = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }

export function monterJardin(monde: Object3D, sol: (x: number, z: number) => number, bord: Vector3): JardinCache {
  const g = new Group()
  g.name = 'jardin-cache'
  g.position.set(JARDIN.x, 0, JARDIN.z)
  monde.add(g)
  const y = (x: number, z: number) => sol(JARDIN.x + x, JARDIN.z + z)
  const pose = (dans: Object3D, geo: BufferGeometry, m: Material, p: [number, number, number], r: [number, number, number] = [0, 0, 0], e: [number, number, number] = [1, 1, 1]) => {
    const o = new Mesh(geo, m)
    o.position.set(...p); o.rotation.set(...r); o.scale.set(...e)
    o.castShadow = o.receiveShadow = true
    dans.add(o)
    return o
  }
  const bois = mat(hexton('bois', 1.6)), gris = mat(hexton('planche', 1.2)), clair = mat(hexton('planche', 2.1)), terre = mat(hexton('terre', 0.9)), vert = mat(hexton('feuillage', 1.8)), vertClair = mat(hexton('herbe', 2.0))

  // ─── La vieille barrière : des piquets de travers, deux lisses, un portillon resté ouvert ───────────────────────────
  const N = 34, R0 = 3.7, piquet = new BoxGeometry(0.09, 0.62, 0.035), pointe = new ConeGeometry(0.062, 0.1, 4)
  const place = (i: number) => { const a = (i / N) * Math.PI * 2; return [Math.cos(a) * R0, Math.sin(a) * R0 * 0.86, a] as const }
  for (let i = 0; i < N; i++) {
    const [x, z, a] = place(i), porte = i <= 1 || i >= N - 1
    if (porte || i === 9 || i === 22) continue                                // l'entrée, et deux piquets tombés
    const p = new Group()
    p.position.set(x, y(x, z), z)
    p.rotation.set(0, Math.PI / 2 - a, 0.1 * Math.sin(i * 5.3))
    pose(p, piquet, i % 3 ? gris : clair, [0, 0.27, 0])
    pose(p, pointe, i % 3 ? gris : clair, [0, 0.62, 0], [0, Math.PI / 4, 0], [1, 1, 0.42])
    g.add(p)
    const [x2, z2] = place(i + 1)
    if (i + 1 >= N - 1) continue
    for (const h of [0.18, 0.44]) {
      const m = new Vector3((x + x2) / 2, (y(x, z) + y(x2, z2)) / 2 + h, (z + z2) / 2), l = new Mesh(new BoxGeometry(0.03, 0.045, Math.hypot(x2 - x, z2 - z) + 0.05), bois)
      l.position.copy(m)
      l.lookAt(l.getWorldPosition(new Vector3()).add(new Vector3(x2 - x, y(x2, z2) - y(x, z), z2 - z)))
      l.castShadow = true
      g.add(l)
    }
  }
  for (const s of [-1, 1]) {
    const [x, z] = place(s * 1.55)
    pose(g, new CylinderGeometry(0.07, 0.08, 1.0, 8), bois, [x, y(x, z) + 0.45, z], [0, 0, s * 0.05])
    pose(g, new SphereGeometry(0.085, 10, 8), clair, [x + s * -0.02, y(x, z) + 0.97, z])
  }

  // ─── Le potager : trois buttes de terre, une carotte dans chacune, et ce qu'il y a à côté ────────────────────────────
  const y0 = y(RANG, 0)
  pose(g, new CylinderGeometry(1, 1.06, 0.1, 28), terre, [RANG - 0.05, y0 + 0.02, 0], [0, 0, 0], [0.62, 1, 1.75])
  const orange = mat('#EE8434', 0.7), or = new MeshStandardMaterial({ color: '#F2BE3E', emissive: '#C98612', emissiveIntensity: 0.45, roughness: 0.32, metalness: 0.45 })
  const objets: Record<string, ObjetLieu> = {}, carottes = new Map<string, { o: Group; corps: Mesh }>()
  for (const [i, c] of CAROTTES.entries()) {
    pose(g, new SphereGeometry(0.2, 14, 8), terre, [RANG, y0 + 0.05, c.z], [0, 0, 0], [1, 0.5, 1])
    const o = new Group()
    o.position.set(RANG, y0 + 0.17, c.z)
    // (l'origine au collet : la racine est dessous, dans la terre)
    const corps = pose(o, new ConeGeometry(0.085, 0.36, 14), orange, [0, -0.16, 0], [Math.PI, 0, 0])
    pose(o, new SphereGeometry(0.084, 14, 8), orange, [0, 0.015, 0], [0, 0, 0], [1, 0.45, 1])
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9 + i, f = new Group()
      f.rotation.set(0.32 * Math.cos(a) * (k ? 1 : 0), 0, 0.32 * Math.sin(a) * (k ? 1 : 0))
      pose(f, new CylinderGeometry(0.007, 0.01, 0.26, 5), vertClair, [0, 0.14, 0])
      for (const h of [0.16, 0.22, 0.28]) pose(f, new SphereGeometry(0.036, 7, 5), k % 2 ? vert : vertClair, [0, h, 0], [0, a, 0], [1.25, 0.7, 0.5])
      o.add(f)
    }
    g.add(o)
    carottes.set(c.id, { o, corps })
    const r = new Group()
    r.position.set(RANG, y0 + 0.28, c.z)
    g.add(r)
    objets['carotte.' + c.id] = { racine: r, zones: { tout: { centre: [0, 0, 0], demi: [0.26, 0.28, 0.27] } } }
  }
  // (chaque chose devant sa carotte, un peu de côté, bien à elle)
  const D = 0.62
  const seau = new Group()
  seau.position.set(RANG + D, y(RANG + D, 0.12), 0.12)
  const zinc = new MeshStandardMaterial({ color: '#7FA3BC', roughness: 0.45, metalness: 0.35 })
  pose(seau, new CylinderGeometry(0.155, 0.115, 0.27, 20, 1, true), zinc, [0, 0.135, 0]).material.side = 2
  pose(seau, new CylinderGeometry(0.14, 0.14, 0.01, 20), mat('#5FB0D8', 0.2), [0, 0.215, 0])
  for (const h of [0.27, 0.09]) pose(seau, new TorusGeometry(h > 0.2 ? 0.156 : 0.131, 0.008, 6, 24), zinc, [0, h, 0], [Math.PI / 2, 0, 0])
  pose(seau, new TorusGeometry(0.155, 0.008, 6, 20, Math.PI), zinc, [0, 0.27, 0], [-0.95, 0.5, 0])
  const panier = new Group()
  panier.position.set(RANG + D, y(RANG + D, 1.1), 1.1)
  const osier = [mat('#C4935A'), mat('#A87642')]
  for (let k = 0; k < 6; k++) pose(panier, new TorusGeometry(0.135 + k * 0.009, 0.019, 6, 22), osier[k % 2], [0, 0.02 + k * 0.032, 0], [Math.PI / 2, 0, k])
  pose(panier, new CylinderGeometry(0.14, 0.14, 0.02, 18), osier[1], [0, 0.015, 0])
  pose(panier, new TorusGeometry(0.17, 0.014, 6, 22, Math.PI), osier[0], [0, 0.18, 0], [0, 0.5, 0])
  for (const [k, c] of ['#D8432F', '#E8B93A', '#D8432F'].entries()) pose(panier, new SphereGeometry(0.07, 12, 9), mat(c, 0.5), [Math.cos(k * 2.1) * 0.07, 0.17, Math.sin(k * 2.1) * 0.07])
  const citrouille = new Group()
  citrouille.position.set(RANG + D, y(RANG + D, -0.98), -0.98)
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; pose(citrouille, new SphereGeometry(0.115, 12, 10), mat(k % 2 ? '#E0792A' : '#EA8B38', 0.65), [Math.cos(a) * 0.085, 0.12, Math.sin(a) * 0.085], [0, -a, 0], [1, 1.05, 0.72]) }
  pose(citrouille, new CylinderGeometry(0.018, 0.028, 0.09, 6), vert, [0, 0.26, 0], [0.2, 0, 0.25])
  g.add(seau, panier, citrouille)
  // Des choux tout autour, montés en graine.
  for (const [i, [x, z]] of [[-2.55, 1.75], [-2.2, 2.4], [-2.6, -1.8], [-1.9, -2.45], [0.6, -2.35], [0.2, 2.6]].entries()) {
    const chou = new Group()
    chou.position.set(x, y(x, z), z)
    pose(chou, new SphereGeometry(0.13, 12, 9), vertClair, [0, 0.13, 0])
    for (let k = 0; k < 8; k++) { const a = k * 0.8 + i; pose(chou, new SphereGeometry(0.13, 9, 6), k % 2 ? vert : vertClair, [Math.cos(a) * 0.15, 0.1 + (k % 3) * 0.02, Math.sin(a) * 0.15], [0, -a, 0.9], [1, 0.22, 0.85]) }
    g.add(chou)
  }

  // ─── La pancarte, au fond du potager, tournée vers nous ─────────────────────────────────────────────────────────────
  const racine = new Group()
  racine.position.set(-2.25, y(-2.25, 0), 0)
  racine.rotation.y = Math.PI / 2
  g.add(racine)
  for (const s of [-1, 1]) pose(racine, new CylinderGeometry(0.035, 0.045, 1.25, 7), bois, [s * 0.52, 0.55, -0.045], [0, 0, s * 0.03])
  pose(racine, new BoxGeometry(1.44, 0.56, 0.05), clair, [0, 0.9, 0])
  for (const s of [-1, 1]) pose(racine, new BoxGeometry(1.5, 0.045, 0.07), bois, [0, 0.9 + s * 0.29, 0])
  const pancarte = { id: 'pancarte-jardin', racine, echelle: 1, fiche: { etiquettes: [{ nom: 'mots', centre: [0, 0.9, 0.028], largeur: 1.34, hauteur: 0.46, normale: [0, 0, 1] }] } } as unknown as Objet

  // ─── Le pont cassé : deux poteaux de chaque côté, quelques planches qui pendent au bout de leurs cordes ───────────────
  const pont = new Group()
  monde.add(pont)
  const corde = mat('#B99A68')
  const ouest = new Vector3(-15.2, 0, JARDIN.z)
  for (const [b, vers] of [[bord, -1], [ouest, 1]] as const) for (const s of [-1, 1]) {
    const x = b.x - vers * -0.05, z = b.z + s * 0.62, yb = sol(x, z)
    pose(pont, new CylinderGeometry(0.07, 0.085, 1.05, 8), bois, [x, yb + 0.42, z], [0, 0, s * 0.06])
    for (const h of [0.3, 0.72]) pose(pont, new TorusGeometry(0.085, 0.022, 6, 14), corde, [x, yb + h, z], [Math.PI / 2, 0, 0])
    // la corde qui pend dans le ravin
    for (let k = 0; k < 7; k++) pose(pont, new CylinderGeometry(0.014, 0.014, 0.3, 5), corde, [x + vers * (0.1 + 0.16 * Math.sqrt(k + 0.3)), yb + 0.58 - k * 0.27, z], [0, 0, vers * (0.55 - k * 0.07)])
  }
  for (const [b, vers, n] of [[bord, -1, 4], [ouest, 1, 3]] as const) for (let k = 0; k < n; k++) {
    if (b === bord && k === 2) continue
    const x = b.x + vers * (0.28 + 0.2 * k), yb = sol(b.x, b.z)
    pose(pont, new BoxGeometry(0.2, 0.035, 1.16), k % 2 ? gris : clair, [x, yb + 0.02 - k * k * 0.12, b.z + 0.05 * Math.sin(k * 4)], [0.1 * Math.sin(k * 3), 0.08 * Math.sin(k * 7), vers * -(0.12 + 0.3 * k)])
  }
  const cible = new Group()
  cible.position.set(bord.x, sol(bord.x, bord.z), bord.z)
  monde.add(cible)
  objets.ravin = { racine: cible, zones: { tout: { centre: [-0.2, 0.45, 0], demi: [0.75, 0.6, 0.85] } } }

  let don: { o: Group; t: number; de: Vector3; a: Vector3; fin: () => void } | null = null
  return {
    objets, carottes: CAROTTES.map((c) => c.id), pancarte,
    point: (a, h, b) => new Vector3(JARDIN.x + a, y(a, b) + h, JARDIN.z + b),
    tirer(id, vers) {
      const { o } = carottes.get(id)!
      o.traverse((x) => { if ((x as Mesh).material === orange) (x as Mesh).material = or })
      return new Promise((fin) => (don = { o, t: 0, de: o.position.clone(), a: g.worldToLocal(vers.clone()), fin }))
    },
    image(t, dt) {
      for (const [i, c] of CAROTTES.entries()) { const { o } = carottes.get(c.id)!; if (o !== don?.o) o.rotation.z = 0.05 * Math.sin(t * 1.4 + i * 1.7) }
      if (!don) return
      don.t += dt
      // Elle résiste (elle bouge un peu), sort d'un coup, tourne au-dessus du jardin, puis va à lui.
      const { o, de, a } = don, sort = lisse((don.t - 0.7) / 0.5), va = lisse((don.t - 2.3) / 0.7)
      o.position.copy(de).setY(de.y + 0.62 * sort + (don.t < 0.7 ? 0.02 * Math.sin(don.t * 24) : 0)).lerp(a, va)
      o.rotation.set(0, sort * (don.t - 0.7) * 3, 0)
      o.scale.setScalar((1 + 0.5 * sort) * (va > 0.85 ? Math.max(0.01, (1 - va) / 0.15) : 1))
      if (don.t >= 3) { o.visible = false; const f = don.fin; don = null; f() }
    },
  }
}
