// Les objets trouvés (jeu annexe 12), ce qui se voit : l'étagère de la poste, ses huit objets, et ce que chacun porte
// quand il a retrouvé le sien. Des formes simples faites dans la page, comme l'album (src/album-objet.ts).
//   - `etagereObjet` : les deux planches et leur écriteau ; `objetTrouve(id)` : un objet, posé sur y = 0, face à +z ;
//   - `habillerTrouvailles` : appelé par `Tableau.monter` pour tous les personnages (comme l'écharpe de Gisèle) : une page
//     nouvelle n'a rien à faire. Tailles et places viennent des ancres de l'atelier (fiche.ancres).
import { BoxGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry, type Object3D } from 'three'
import { porteDe } from './objets-trouves'
import { SUR_L_ETAGERE, type Trouve } from './objets-trouves.textes'
import type { Personnage } from './personnage'

const ROUGE = '#C8403B', OR = '#E0B040', CREME = '#F6EBD2', LAINE = '#5B8FB9', BOIS = '#8A5D36', NOIR = '#3B2A1A'
const mat = (couleur: string, metal = 0) => new MeshStandardMaterial({ color: couleur, roughness: metal ? 0.35 : 0.85, metalness: metal })
function forme(g: BufferGeometry, m: MeshStandardMaterial, x = 0, y = 0, z = 0): Mesh {
  const o = new Mesh(g, m)
  o.position.set(x, y, z)
  o.castShadow = o.receiveShadow = true
  return o
}
const boule = (r: number, m: MeshStandardMaterial, x = 0, y = 0, z = 0) => forme(new SphereGeometry(r, 18, 14), m, x, y, z)
const boite = (l: number, h: number, p: number, m: MeshStandardMaterial, x = 0, y = 0, z = 0) => forme(new BoxGeometry(l, h, p), m, x, y, z)
const groupe = (...o: Object3D[]) => { const g = new Group(); g.add(...o); return g }

// ─── Les formes communes à l'étagère et à celui qui porte ────────────────────────────────────────────────────────
/** Un rond avec des chiffres et deux aiguilles, face à +z, son centre en 0. */
function cadran(r: number, bord: MeshStandardMaterial): Group {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const p = c.getContext('2d')!
  p.fillStyle = '#FFFDF5'; p.fillRect(0, 0, 128, 128)
  p.strokeStyle = NOIR; p.lineCap = 'round'
  const trait = (a: number, de: number, a2: number, l: number) => { p.lineWidth = l; p.beginPath(); p.moveTo(64 + de * Math.sin(a), 64 - de * Math.cos(a)); p.lineTo(64 + a2 * Math.sin(a), 64 - a2 * Math.cos(a)); p.stroke() }
  for (let i = 0; i < 12; i++) trait((i * Math.PI) / 6, 48, 55, i % 3 ? 3 : 7)
  trait((10 * Math.PI) / 6, 0, 26, 8)
  trait((2 * Math.PI) / 6, 0, 40, 5)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  // Un disque tourné vers +z : le dessus d'un cylindre couché.
  const corps = forme(new CylinderGeometry(r, r, r * 0.36, 28), bord)
  corps.rotation.x = Math.PI / 2
  const face = forme(new CylinderGeometry(r * 0.86, r * 0.86, r * 0.02, 28), new MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 0, r * 0.185)
  face.rotation.set(Math.PI / 2, Math.PI / 2, 0)
  return groupe(corps, face, forme(new TorusGeometry(r * 0.93, r * 0.08, 8, 28), bord, 0, 0, r * 0.18))
}
/** Une chaîne le long de points. */
const chaine = (r: number, m: MeshStandardMaterial, ...pts: [number, number, number][]) => forme(new TubeGeometry(new CatmullRomCurve3(pts.map((q) => new Vector3(...q))), 24, r, 6), m)
/** Deux verres ronds : `ecart` du milieu au centre d'un verre, `r` son rayon, `branche` sa longueur vers l'arrière. */
function lunettes(ecart: number, r: number, branche: number, large: number): Group {
  const m = mat('#2F7D6B'), verre = new MeshStandardMaterial({ color: '#DFF3F7', roughness: 0.1, transparent: true, opacity: 0.22, depthWrite: false })
  const g = groupe(forme(new TorusGeometry(ecart - r, r * 0.12, 8, 14, Math.PI), m, 0, r * 0.1, 0))
  for (const s of [-1, 1]) {
    const rond = groupe(forme(new TorusGeometry(r, r * 0.13, 10, 28), m))
    const v = new Mesh(new CylinderGeometry(r, r, r * 0.04, 24), verre)
    v.rotation.x = Math.PI / 2
    rond.add(v)
    rond.position.x = s * ecart
    g.add(rond, chaine(r * 0.1, m, [s * (ecart + r), r * 0.15, 0], [s * large, r * 0.2, -branche * 0.35], [s * large, 0, -branche]))
  }
  return g
}
/** L'hélice : une petite tige, deux pales rouges qui tournent, un bouton jaune ; posée sur y = 0. */
function helice(l: number): Group {
  const pales = groupe(...[-1, 1].map((s) => { const p = boule(l * 0.5, mat(ROUGE), s * l * 0.52, 0, 0); p.scale.set(1, 0.09, 0.34); p.rotation.x = s * 0.35; return p }), boule(l * 0.13, mat('#F2CE5B'), 0, l * 0.06, 0))
  pales.position.y = l * 0.42
  pales.name = 'pales'
  return groupe(forme(new CylinderGeometry(l * 0.05, l * 0.07, l * 0.42, 10), mat(NOIR), 0, l * 0.21, 0), forme(new CylinderGeometry(l * 0.2, l * 0.24, l * 0.06, 16), mat('#F2CE5B'), 0, l * 0.03, 0), pales)
}
/** Un rond de grosses perles rouges, à plat (l'axe en y) ; `zr` : le rond aplati en profondeur. */
function perles(rayon: number, r: number, zr = 1): Group {
  const n = Math.round((2 * Math.PI * rayon) / (r * 2.05)), m = mat('#D2362F'), g = new Group()
  for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; g.add(boule(r, m, rayon * Math.sin(a), 0, rayon * zr * Math.cos(a))) }
  return g
}
/** Une chaussette rayée : le pied (rayons), le haut de `h` m autour de la cheville. Son origine est au sol, sous la cheville. */
function chaussette(pied: readonly number[], avant: number, jambe: number, h: number): Group {
  const bleu = mat(LAINE), creme = mat(CREME), g = new Group()
  const bout = boule(1, bleu, 0, pied[1], avant)
  bout.scale.set(pied[0], pied[1], pied[2])
  const pointe = boule(1, creme, 0, pied[1], avant + pied[2] * 0.5)
  pointe.scale.set(pied[0] * 0.93, pied[1] * 0.93, pied[2] * 0.54)
  g.add(bout, pointe)
  const n = 5, pas = h / n
  for (let i = 0; i < n; i++) g.add(forme(new CylinderGeometry(jambe * (i === n - 1 ? 1.1 : 1), jambe, pas * 1.02, 18), i % 2 ? creme : bleu, 0, pied[1] + pas * (i + 0.5), 0))
  return g
}

// ─── Les huit objets ─────────────────────────────────────────────────────────────────────────────────────────────
const FAIRE: Record<Trouve, () => Group> = {
  montre: () => {
    const or = mat(OR, 0.6), g = cadran(0.062, or)
    g.position.set(0, 0.066, 0)
    g.rotation.x = -0.15
    return groupe(g, forme(new TorusGeometry(0.016, 0.005, 8, 16), or, 0, 0.144, -0.01), chaine(0.006, or, [0, 0.158, -0.012], [0.05, 0.13, -0.01], [0.085, 0.05, 0.01], [0.075, 0.008, 0.04], [0.03, 0.007, 0.055], [-0.05, 0.007, 0.05]))
  },
  reveil: () => {
    const vert = mat('#5E9A62'), g = cadran(0.066, vert)
    g.position.y = 0.088
    const cloches = [-1, 1].map((s) => { const c = forme(new SphereGeometry(0.032, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(CREME, 0.3), s * 0.044, 0.145, 0); c.rotation.z = -s * 0.6; return c })
    return groupe(g, ...cloches, boite(0.008, 0.03, 0.008, mat(NOIR), 0, 0.162, 0), boule(0.01, mat(NOIR), 0, 0.18, 0), ...[-1, 1].map((s) => { const p = forme(new CylinderGeometry(0.007, 0.01, 0.045, 8), mat(NOIR), s * 0.043, 0.02, 0); p.rotation.z = s * 0.4; return p }))
  },
  lunettes: () => { const g = lunettes(0.05, 0.04, 0.085, 0.092); g.position.set(0, 0.046, 0.045); return groupe(g) },
  helice: () => helice(0.105),
  toupie: () => {
    const p = [[0.001, 0], [0.012, 0.012], [0.062, 0.07], [0.068, 0.088], [0.05, 0.104], [0.012, 0.112], [0.01, 0.15], [0.001, 0.152]].map(([x, y]) => new Vector2(x, y))
    const g = groupe(forme(new LatheGeometry(p, 28), mat(ROUGE)), forme(new CylinderGeometry(0.0695, 0.0695, 0.012, 28), mat('#F2CE5B'), 0, 0.086, 0))
    g.rotation.z = -0.62
    g.position.set(-0.035, 0.018, 0)
    return groupe(g)
  },
  collier: () => { const g = perles(0.062, 0.0145); g.rotation.x = Math.PI / 2 - 0.22; g.position.set(0, 0.077, 0); return groupe(g, boite(0.09, 0.012, 0.07, mat(BOIS), 0, 0.006, 0), boite(0.014, 0.13, 0.012, mat(BOIS), 0, 0.07, -0.03)) },
  chaussettes: () => { const p = [0.026, 0.022, 0.05], a = chaussette(p, 0.026, 0.027, 0.1), b = chaussette(p, 0.026, 0.027, 0.1); a.position.x = -0.036; b.position.x = 0.04; a.rotation.y = 0.75; b.rotation.y = 0.95; return groupe(a, b) },
  moufles: () => groupe(...[-1, 1].map((s) => {
    const m = mat('#E39A4C'), main = boule(1, m, 0, 0.088, 0), pouce = boule(1, m, s * 0.033, 0.07, 0.004)
    main.scale.set(0.034, 0.05, 0.02)
    pouce.scale.set(0.012, 0.026, 0.013)
    pouce.rotation.z = -s * 0.6
    const g = groupe(main, pouce, forme(new CylinderGeometry(0.028, 0.03, 0.04, 18), mat(CREME), 0, 0.022, 0))
    g.position.x = s * 0.043
    g.rotation.set(-0.08, 0, -s * 0.06)
    return g
  })),
}
export const objetTrouve = (id: Trouve): Group => { const g = FAIRE[id](); g.name = `trouve.${id}`; return g }

// ─── L'étagère ───────────────────────────────────────────────────────────────────────────────────────────────────
/** Quatre places par planche ; repère : le mur est en z = 0, l'étagère vers +z. */
const PAS = 0.235, PLANCHES = [1.17, 0.85], DEMI = 0.5
export const placeSur = (o: Trouve): Vector3 => { const i = SUR_L_ETAGERE.indexOf(o); return new Vector3(((i % 4) - 1.5) * PAS, PLANCHES[Math.floor(i / 4)] + 0.012, 0.1) }
export interface Etagere {
  groupe: Group
  /** Ce qui se touche : une case par objet (src/navigation.ts, ObjetLieu). */
  zones: Record<string, { centre: [number, number, number]; demi: [number, number, number] }>
  objets: Map<Trouve, Group>
  ranger(la: readonly Trouve[]): void
}
export function etagereObjet(ecriteau: Mesh): Etagere {
  const g = new Group(), bois = mat(BOIS), clair = mat('#A87546')
  g.name = 'trouves'
  for (const y of PLANCHES) {
    g.add(boite(2 * DEMI, 0.024, 0.19, clair, 0, y, 0.1), boite(2 * DEMI, 0.016, 0.008, bois, 0, y + 0.02, 0.193))
    for (const s of [-1, 1]) g.add(boite(0.03, 0.1, 0.02, bois, s * 0.38, y - 0.06, 0.012), boite(0.024, 0.024, 0.13, bois, s * 0.38, y - 0.024, 0.07))
  }
  ecriteau.position.set(0, PLANCHES[0] + 0.31, 0.018)
  g.add(boite(0.62, 0.12, 0.012, bois, 0, PLANCHES[0] + 0.31, 0.01), ecriteau)
  const objets = new Map(SUR_L_ETAGERE.map((id) => { const o = objetTrouve(id); o.position.copy(placeSur(id)); g.add(o); return [id, o] as const }))
  return {
    groupe: g, objets,
    zones: Object.fromEntries(SUR_L_ETAGERE.map((id) => { const p = placeSur(id); return [id, { centre: [p.x, p.y + 0.095, p.z], demi: [PAS / 2 - 0.003, 0.115, 0.1] }] })),
    ranger(la) { for (const [id, o] of objets) { o.visible = la.includes(id); o.position.copy(placeSur(id)); o.rotation.set(0, 0, 0); o.scale.setScalar(1) } },
  }
}

// ─── Porté ───────────────────────────────────────────────────────────────────────────────────────────────────────
const NOM = 'trouvaille-annexe'
type Ancre = { os: string } & Record<string, unknown>
/** Accroche `o` à l'os, `en` un point du repère du personnage au repos (ses os y sont droits). */
export function accrocher(p: Personnage, os: string, o: Object3D, en: readonly number[]): void {
  const t = p.fiche.os[os].tete
  o.name = NOM
  o.position.set(en[0] - t[0], en[1] - t[1], en[2] - t[2])
  p.os[os].add(o)
}
/** Le dessus de la peau (le chapeau compris) à l'aplomb du milieu de la tête. */
export function dessusDeTete(p: Personnage, x: number, z: number): number {
  const q = p.peau.geometry.getAttribute('position'), v = new Vector3(), m = p.peauAuRepos
  let haut = -Infinity
  for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(m); if (Math.hypot(v.x - x, v.z - z) < 0.03) haut = Math.max(haut, v.y) }
  return haut
}
const PORTER: Record<string, (p: Personnage) => void> = {
  mila: (p) => {
    const y = p.fiche.ancres.yeux as unknown as Ancre & { sommetL: number[]; rayonL: number }, tete = p.fiche.ancres.tete
    const g = lunettes(y.sommetL[0] * 0.98, y.rayonL * 1.42, y.sommetL[2] * 0.95, tete.rayons![0] * 1.02)
    accrocher(p, y.os, g, [0, y.sommetL[1] - y.rayonL * 0.1, y.sommetL[2] + y.rayonL * 0.42])
  },
  milo: (p) => {
    const tete = p.fiche.ancres.tete, h = helice(tete.rayons![0] * 0.8)
    accrocher(p, tete.os, h, [0, dessusDeTete(p, 0, 0) - 0.004, 0])
    const pales = h.getObjectByName('pales')!
    pales.children[0].onBeforeRender = () => { pales.rotation.y = (performance.now() / 1000) * 5 }
  },
  hector: (p) => {
    const c = p.fiche.ancres.corps, m0 = c.centre!, or = mat(OR, 0.6), k = 0.046
    // Un point du plumage, devant (les volumes de l'atelier : buste, ventre), à `plus` de la peau ; repère : le milieu du buste.
    const rondeurs = p.fiche.volumes.filter((v) => v.genre === 'corps' && v.k === 'e' && (v.os === 'chest' || v.os === 'hips'))
    const sur = (x: number, y: number, plus: number) => {
      const z = Math.max(...rondeurs.map((v) => { const q = v.c!, r = v.r as readonly number[], u = 1 - ((x + m0[0] - q[0]) / r[0]) ** 2 - ((y + m0[1] - q[1]) / r[1]) ** 2; return u > 0 ? q[2] - m0[2] + r[2] * Math.sqrt(u) : 0 }))
      return [x, y, z + plus] as [number, number, number]
    }
    const g = new Group(), m = cadran(k, or), en = sur(0.05, -0.05, 0.022)
    m.position.set(...en)
    m.rotation.set(-0.05, 0.3, 0)
    g.add(m, chaine(0.0045, or, [en[0], en[1] + k, en[2] + 0.002], sur(0.02, 0.012, 0.012), sur(-0.03, 0.0, 0.012), sur(-0.08, 0.04, 0.008)))
    accrocher(p, c.os, g, m0)
  },
  lucie: (p) => {
    const c = p.fiche.ancres.cou, r = c.rayon!, g = perles(r * 1.5, r * 0.25, 1)
    g.rotation.x = 0.3
    accrocher(p, c.os, g, [c.centre![0], c.centre![1] - r * 0.42, c.centre![2] + r * 0.12])
  },
  lucien: (p) => {
    const a = p.fiche.ancres.pieds as unknown as Record<string, number[]>
    for (const k of ['L', 'R']) {
      const c = a['centre' + k], q = a['rayons' + k], ch = a['cheville' + k], o = chaussette([q[0] * 1.24, q[1] * 1.4, q[2] * 1.3], c[2] - ch[2], a['jambe' + k][1] * 1.28, 0.062)
      accrocher(p, 'foot' + k, o, [ch[0], 0.001, ch[2]])
    }
  },
}
/** Chacun porte ce qu'il a retrouvé (et plus rien, s'il l'a reperdu). */
export function habillerTrouvailles(persos: Iterable<Personnage>): void {
  for (const p of persos) {
    if (!(p.id in PORTER)) continue
    for (const os of Object.values(p.os)) for (const o of [...os.children]) if (o.name === NOM) o.removeFromParent()
    if (porteDe(p.id)) PORTER[p.id](p)
  }
}
