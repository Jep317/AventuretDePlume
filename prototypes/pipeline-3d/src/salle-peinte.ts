// La salle peinte des grottes, derrière le vieux brasero froid : le passage de Pistache (src/passages.ts). Le décor
// seulement ; la page (grottes-jeu.ts) dit qui parle et quand. Tout le monde voit le brasero et l'ouverture toute noire ;
// une flamme l'allume et la salle apparaît : des dessins sur les murs, une pierre où des mots sont peints, trois pierres.
// Repère de la salle : l'origine au milieu de la galerie, -z vers le fond de la salle, x vers la droite quand on y entre.
import { BoxGeometry, CanvasTexture, CylinderGeometry, ConeGeometry, AdditiveBlending, BufferAttribute, DodecahedronGeometry, DoubleSide, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, Raycaster, SRGBColorSpace, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three'
import type { Vue } from './camera'
import { CHEMINS, aZ, galerie, le_long } from './grottes-relief'
import { Lueur } from './lueur'
import { hexton } from './matieres'
import type { ObjetLieu } from './navigation'
import type { Objet } from './tableau'

/** Où la salle s'ouvre : sur la paroi droite de la première galerie, juste avant le carrefour. */
export const OUVERTURE = { z: -9.1, demi: 0.72, haut: 1.62 }
const FOND = 4.7
/** Où est posé le brasero (sur le seuil, à gauche : on passe à droite). */
const BRASERO = new Vector3(-0.42, 0, -1.22)
const PIERRES = [{ id: 'rouge', couleur: '#B3261E', x: -0.42 }, { id: 'rose', couleur: '#F08DB5', x: 0 }, { id: 'bleue', couleur: '#3F6FB5', x: 0.42 }] as const
export const BONNE_PIERRE = 'rose'

export interface SallePeinte {
  groupe: Group
  /** Un point de la salle (son repère) dans celui de la galerie. */
  point(x: number, z: number, y?: number): Vector3
  vue(v: Vue): Vue
  /** Ce qui se touche : le brasero, les trois pierres. */
  objets: Record<string, ObjetLieu>
  pierres: readonly string[]
  /** La pierre peinte : une étiquette « mots », comme un objet de l'atelier (src/lire.ts). */
  stele: Objet
  /** Une flamme va de `bouche` au brasero ; il prend, puis la salle s'éclaire. */
  souffler(bouche: Vector3): void
  /** La pierre monte et va vers `vers`, où elle disparaît. */
  donner(id: string, vers: Vector3): void
  readonly feu: number
  image(t: number, dt: number): void
}

const bruitDe = (i: number, j: number) => { const v = Math.sin(i * 91.7 + j * 47.3) * 43758.5453; return v - Math.floor(v) }

// ─── Les dessins, à l'ocre, au charbon et à la craie ─────────────────────────────────────────────────────────────
const OCRE = '#C4622D', ROUGE = '#9E3322', CHARBON = '#2A211B', CRAIE = '#F1E4C8', JAUNE = '#E9B04A'
type Dessin = (g: CanvasRenderingContext2D) => void
/** Un trait de pinceau : épais, un peu tremblé (deux passes décalées). */
function trait(g: CanvasRenderingContext2D, d: string, couleur: string, e = 12): void {
  const p = new Path2D(d)
  g.strokeStyle = couleur; g.lineCap = g.lineJoin = 'round'
  g.globalAlpha = 0.9; g.lineWidth = e; g.stroke(p)
  g.save(); g.translate(3, 2); g.globalAlpha = 0.35; g.lineWidth = e * 1.35; g.stroke(p); g.restore()
  g.globalAlpha = 1
}
function tache(g: CanvasRenderingContext2D, d: string, couleur: string): void { g.globalAlpha = 0.92; g.fillStyle = couleur; g.fill(new Path2D(d)); g.globalAlpha = 1 }
function main(g: CanvasRenderingContext2D, x: number, y: number, s: number, a: number, couleur: string): void {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s)
  tache(g, 'M-24 0a24 26 0 1 0 48 0a24 26 0 1 0 -48 0z', couleur)
  for (const [x1, y1] of [[-34, -14], [-20, -52], [0, -60], [20, -52]]) trait(g, `M${x1 * 0.45} -8L${x1} ${y1}`, couleur, 13)
  g.restore()
}
/** Le mur du fond (1024 × 512) : le petit dragon allume le brasero, ses amis dansent autour, sous le soleil. */
const MUR: Dessin = (g) => {
  // le dragon, de profil, tourné vers le feu : corps, cou, tête, crête, aile, queue, pattes
  tache(g, 'M190 330C170 250 240 215 300 235C335 215 335 170 350 135C362 95 425 88 452 118C470 128 476 146 460 154C440 164 415 160 402 168C398 215 395 262 372 300C350 345 215 372 190 330z', OCRE)
  tache(g, 'M200 335C140 350 95 330 70 270C60 245 52 232 40 226C70 218 92 236 100 262C116 300 150 305 192 290z', OCRE)
  tache(g, 'M36 236L22 196L66 214z', ROUGE)
  tache(g, 'M262 250C230 190 200 160 150 150C170 185 160 200 150 215C180 212 190 225 192 245C215 235 235 245 262 250z', ROUGE)
  for (const [x, y] of [[352, 118], [338, 158], [322, 196], [286, 218]]) tache(g, `M${x} ${y}l-26 -14l10 32z`, ROUGE)
  trait(g, 'M235 345L228 398L258 400M330 335L332 396L362 398', OCRE, 24)
  tache(g, 'M412 120a9 9 0 1 0 18 0a9 9 0 1 0 -18 0z', CRAIE)
  tache(g, 'M418 121a4 4 0 1 0 8 0a4 4 0 1 0 -8 0z', CHARBON)
  trait(g, 'M432 148C446 150 454 146 462 140', CHARBON, 5)
  // sa flamme, puis le brasero qui brûle
  tache(g, 'M474 138C510 120 545 142 590 178C560 176 548 188 556 206C525 182 500 168 474 152z', JAUNE)
  tache(g, 'M480 142C508 134 530 148 552 168C526 166 505 160 480 150z', CRAIE)
  tache(g, 'M598 312C560 262 596 232 604 178C636 214 632 236 644 246C652 232 652 222 650 208C686 246 680 290 656 312z', JAUNE)
  tache(g, 'M612 312C596 284 618 268 624 236C642 262 660 286 642 312z', ROUGE)
  tache(g, 'M574 312H682C680 350 656 362 628 362S576 350 574 312z', CHARBON)
  trait(g, 'M600 358L582 404M656 358L674 404M628 362V402', CHARBON, 9)
  // les amis qui dansent : un hibou, une souris, un castor (des ronds, des oreilles, des bras levés)
  const ami = (x: number, y: number, s: number, c: string, plus: (g: CanvasRenderingContext2D) => void) => {
    g.save(); g.translate(x, y); g.scale(s, s)
    tache(g, 'M-26 0C-30 -52 30 -52 26 0C24 26 -24 26 -26 0z', c); tache(g, 'M-24 -62a24 22 0 1 0 48 0a24 22 0 1 0 -48 0z', c)
    trait(g, 'M-22 -22L-50 -58M22 -22L50 -58M-12 18L-18 46M12 18L22 44', c, 10)
    for (const k of [-9, 9]) tache(g, `M${k - 5} -64a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z`, CRAIE)
    plus(g); g.restore()
  }
  ami(752, 355, 0.95, ROUGE, (h) => { tache(h, 'M-24 -74L-22 -98L-6 -82zM24 -74L22 -98L6 -82z', ROUGE); tache(h, 'M-5 -56H5L0 -46z', JAUNE) })
  ami(858, 362, 0.8, CHARBON, (h) => { for (const k of [-22, 22]) tache(h, `M${k - 15} -84a15 15 0 1 0 30 0a15 15 0 1 0 -30 0z`, CHARBON); trait(h, 'M22 8C52 14 48 -14 70 -8', CHARBON, 5) })
  ami(958, 355, 0.9, OCRE, (h) => { tache(h, 'M24 4C50 -12 74 6 66 26C54 38 32 28 20 16z', CHARBON); tache(h, 'M-6 -50h12v10h-12z', CRAIE) })
  // le soleil et les vagues de l'île
  tache(g, 'M790 118a44 44 0 1 0 88 0a44 44 0 1 0 -88 0z', JAUNE)
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; trait(g, `M${834 + 58 * Math.cos(a)} ${118 + 58 * Math.sin(a)}L${834 + 84 * Math.cos(a)} ${118 + 84 * Math.sin(a)}`, JAUNE, 9) }
  trait(g, 'M40 452C80 428 110 428 150 452S230 476 270 452S350 428 390 452S470 476 510 452S590 428 630 452S710 476 750 452S830 428 870 452S950 476 990 452', CRAIE, 8)
  main(g, 560, 70, 0.62, 0.2, ROUGE); main(g, 660, 90, 0.55, -0.25, OCRE)
}
const MAINS: Dessin = (g) => { for (let i = 0; i < 11; i++) main(g, 90 + (i % 4) * 270 + bruitDe(i, 1) * 90, 110 + Math.floor(i / 4) * 150 + bruitDe(i, 2) * 40, 0.8 + bruitDe(i, 3) * 0.5, (bruitDe(i, 4) - 0.5) * 0.9, [OCRE, ROUGE, CRAIE, CHARBON][i % 4]) }
const BARQUES: Dessin = (g) => {
  for (const [x, y, s] of [[230, 250, 1], [620, 210, 0.8], [870, 290, 0.65]]) {
    g.save(); g.translate(x, y); g.scale(s, s)
    tache(g, 'M-110 0H110C90 46 60 56 0 56S-90 46 -110 0z', ROUGE); trait(g, 'M0 0V-140', CHARBON, 9); tache(g, 'M8 -136C70 -100 76 -50 70 -16H8z', CRAIE)
    g.restore()
  }
  trait(g, 'M60 370C120 340 160 340 220 370S320 400 380 370S480 340 540 370S640 400 700 370S800 340 860 370S960 400 1000 380', JAUNE, 9)
  for (const [x, y] of [[420, 120], [480, 90], [760, 110]]) trait(g, `M${x - 26} ${y}Q${x - 12} ${y - 20} ${x} ${y}Q${x + 12} ${y - 20} ${x + 26} ${y}`, CHARBON, 7)
}
function image(dessin: Dessin): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 512
  const g = c.getContext('2d')!
  dessin(g)
  // la pierre mange un peu la peinture : de petits trous
  g.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 900; i++) { g.globalAlpha = 0.25 + bruitDe(i, 7) * 0.5; g.beginPath(); g.arc(bruitDe(i, 5) * 1024, bruitDe(i, 6) * 512, 0.8 + bruitDe(i, 8) * 2.4, 0, 7); g.fill() }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}
/** Une image peinte SUR la roche : une grille dont chaque point est posé sur la paroi, vue depuis `oeil` (repère de la salle). */
function peindre(roche: Mesh, dessin: Dessin, oeil: Vector3, centre: Vector3, l: number, h: number): Mesh {
  const geo = new PlaneGeometry(l, h, 40, 20), pos = geo.getAttribute('position') as BufferAttribute
  const d = centre.clone().sub(oeil).setY(0).normalize(), droite = new Vector3().crossVectors(d, new Vector3(0, 1, 0)), r = new Raycaster()
  for (let i = 0; i < pos.count; i++) {
    const p = centre.clone().addScaledVector(droite, pos.getX(i)).setY(centre.y + pos.getY(i))
    const de = p.clone().addScaledVector(d, -p.clone().sub(oeil).dot(d))          // des rayons parallèles : le dessin ne se déforme pas
    r.set(de, d)
    const t = r.intersectObject(roche, false)[0]
    if (t) p.copy(t.point)
    p.addScaledVector(d, -0.025)
    pos.setXYZ(i, p.x, p.y, p.z)
  }
  geo.computeVertexNormals()
  const m = new Mesh(geo, new MeshStandardMaterial({ map: image(dessin), transparent: true, depthWrite: false, roughness: 0.95, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
  m.receiveShadow = true
  return m
}

export function monterSallePeinte(galerieGroupe: Group): SallePeinte {
  const u = aZ(CHEMINS.entree, OUVERTURE.z), { p: o, droite } = le_long(CHEMINS.entree, u)
  const groupe = new Group()
  groupe.name = 'salle-peinte'
  groupe.position.copy(o)
  groupe.rotation.y = Math.atan2(-droite.x, -droite.z)
  groupe.updateMatrixWorld(true)
  galerieGroupe.add(groupe)
  const point = (x: number, z: number, y = 0) => groupe.localToWorld(new Vector3(x, y, z))

  // ─── La roche : la salle, les pierres autour de l'ouverture ────────────────────────────────────────────────────
  const doux = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  const roche = galerie([new Vector3(0, 0, -0.98), new Vector3(0, 0, -2), new Vector3(0, 0, -3.3), new Vector3(0, 0, -FOND)], (k) => (k > 0.97 ? 0.004 : 0.86 + 0.75 * doux(0.05, 0.45, k)), { graine: 130, teinte: '#8C7F6C' })
  groupe.add(roche)
  const pierre = new MeshStandardMaterial({ color: '#7C7264', flatShading: true, roughness: 0.92 }), caillou = new DodecahedronGeometry(1, 0)
  for (let i = 0; i < 17; i++) {
    // un arc de blocs, d'un pied à l'autre, qui cache le bord de la roche percée
    const a = Math.PI * (i / 16), m = new Mesh(caillou, pierre), t = 0.2 + bruitDe(i, 1) * 0.07
    m.position.set(Math.cos(a) * 0.98, Math.max(0.08, 0.72 + Math.sin(a) * 1.02 - (i === 0 || i === 16 ? 0.62 : 0)), -1.0 + (bruitDe(i, 2) - 0.5) * 0.12)
    m.scale.set(t, t * 1.1, t * 0.95)
    m.rotation.set(bruitDe(i, 3) * 3, bruitDe(i, 4) * 3, bruitDe(i, 5) * 3)
    m.castShadow = m.receiveShadow = true
    groupe.add(m)
  }
  // un second rang derrière, plus large : aucun jour entre la galerie et la salle
  for (let i = 0; i < 15; i++) {
    const a = Math.PI * (i / 14), m = new Mesh(caillou, pierre), t = 0.27 + bruitDe(i, 6) * 0.06
    m.position.set(Math.cos(a) * 1.2, 0.5 + Math.sin(a) * 1.4, -1.12)
    m.scale.set(t, t * 1.25, t * 0.8)
    m.rotation.set(bruitDe(i, 7) * 3, bruitDe(i, 8) * 3, 0)
    groupe.add(m)
  }
  for (const s of [-1, 1]) { const m = new Mesh(caillou, pierre); m.position.set(s * 1.05, 0.35, -1.0); m.scale.set(0.24, 0.42, 0.24); m.rotation.y = s; groupe.add(m) }
  // Le seuil : le sol entre la galerie percée et la salle.
  const seuil = new Mesh(new BoxGeometry(2.3, 0.08, 1.5), new MeshStandardMaterial({ color: '#5A5044', roughness: 0.95 }))
  seuil.position.set(0, -0.05, -1.05)
  seuil.receiveShadow = true
  groupe.add(seuil)
  // Le noir de l'ouverture : rien ne l'éclaire (ni la lampe de Mamie, ni l'écho) ; il s'en va quand le feu prend.
  const noir = new MeshLambertMaterial({ color: '#000000', transparent: true, fog: false })
  const voile = new Mesh(new PlaneGeometry(2.1, 2.2), noir)
  voile.position.set(0, 1.0, -1.62)
  groupe.add(voile)

  // ─── Le brasero : une vasque de vieux bronze sur trois pieds, des bûches éteintes ──────────────────────────────
  const brasero = new Group()
  brasero.position.copy(BRASERO)
  const bronze = new MeshStandardMaterial({ color: '#6B5A3C', roughness: 0.55, metalness: 0.35, side: DoubleSide })
  const vasque = new Mesh(new LatheGeometry([[0.03, 0.36], [0.13, 0.38], [0.21, 0.45], [0.245, 0.55], [0.265, 0.56], [0.255, 0.575], [0.23, 0.565], [0.19, 0.47], [0, 0.42]].map(([x, y]) => new Vector2(x, y)), 20), bronze)
  brasero.add(vasque)
  const anneau = new Mesh(new TorusGeometry(0.12, 0.012, 6, 18), bronze)
  anneau.rotation.x = Math.PI / 2; anneau.position.y = 0.2
  brasero.add(anneau)
  for (let k = 0; k < 3; k++) {
    const a = k * 2.094 + 0.4, pied = new Mesh(new CylinderGeometry(0.016, 0.022, 0.45, 7), bronze)
    pied.position.set(Math.cos(a) * 0.14, 0.21, Math.sin(a) * 0.14)
    pied.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * -0.22)
    brasero.add(pied)
  }
  const braise = new MeshStandardMaterial({ color: '#2B2622', roughness: 1, emissive: '#FF5A1E', emissiveIntensity: 0 })
  for (let k = 0; k < 5; k++) {
    const b = new Mesh(new CylinderGeometry(0.032, 0.036, 0.3, 7), braise)
    b.position.set(Math.cos(k * 1.26) * 0.05, 0.53 + (k % 2) * 0.03, Math.sin(k * 1.26) * 0.05)
    b.rotation.set(Math.PI / 2 - 0.15, 0, k * 1.26)
    brasero.add(b)
  }
  brasero.traverse((x) => { x.castShadow = true })
  groupe.add(brasero)

  // ─── La pierre peinte, et les trois pierres sur leur table de roche ────────────────────────────────────────────
  const claire = new MeshStandardMaterial({ color: hexton('pierre', 2.3), roughness: 0.95, flatShading: true })
  const table = new Mesh(new BoxGeometry(1.35, 0.3, 0.42, 7, 2, 3), new MeshStandardMaterial({ color: hexton('pierre', 1.2), roughness: 0.95, flatShading: true }))
  const pt = table.geometry.getAttribute('position') as BufferAttribute
  for (let i = 0; i < pt.count; i++) { const k = Math.round(pt.getX(i) * 50) * 31 + Math.round(pt.getZ(i) * 50) * 7 + Math.round(pt.getY(i) * 50); pt.setXYZ(i, pt.getX(i) + (bruitDe(k, 1) - 0.5) * 0.05, pt.getY(i) + (pt.getY(i) > 0.1 ? 0 : (bruitDe(k, 2) - 0.5) * 0.04), pt.getZ(i) + (bruitDe(k, 3) - 0.5) * 0.05) }
  table.geometry.computeVertexNormals()
  table.position.set(0, 0.14, -3.62)
  const dalle = new Mesh(new BoxGeometry(1.12, 0.46, 0.09), claire)
  dalle.position.set(0, 0.62, -3.86)
  const racineStele = new Group()
  racineStele.position.set(0, 0.62, -3.812)
  table.castShadow = dalle.castShadow = table.receiveShadow = dalle.receiveShadow = true
  groupe.add(table, dalle, racineStele)
  const stele = { id: 'pierre-peinte', racine: racineStele, echelle: 1, fiche: { etiquettes: [{ nom: 'mots', centre: [0, 0, 0], largeur: 1.04, hauteur: 0.4, normale: [0, 0, 1] }] } } as unknown as Objet
  const cailloux = new Map(PIERRES.map((x, i) => {
    const m = new Mesh(new DodecahedronGeometry(0.088, 0), new MeshStandardMaterial({ color: x.couleur, roughness: 0.85, flatShading: true }))
    m.position.set(x.x, 0.365, -3.55)
    m.rotation.set(0.4, i * 1.3, 0.2)
    m.castShadow = true
    groupe.add(m)
    return [x.id as string, m]
  }))

  // ─── Les dessins ───────────────────────────────────────────────────────────────────────────────────────────────
  // (la grille se pose sur la roche dans le repère de la salle : la roche est relevée avant d'y entrer)
  const seule = new Mesh(roche.geometry, roche.material)
  seule.updateMatrixWorld(true)
  groupe.add(
    peindre(seule, MUR, new Vector3(0, 1.3, -2.6), new Vector3(0, 1.42, -FOND), 2.3, 1.15),
    peindre(seule, MAINS, new Vector3(0, 1.1, -2.75), new Vector3(-1.5, 1.05, -2.75), 1.5, 0.75),
    peindre(seule, BARQUES, new Vector3(0, 1.1, -2.75), new Vector3(1.5, 1.05, -2.75), 1.5, 0.75),
  )

  // ─── Le feu : des flammes, un halo, deux lumières (toujours là, éteintes : rien à recompiler quand il prend) ────
  const pointe = new ConeGeometry(0.075, 0.34, 9, 1, true).translate(0, 0.17, 0)
  const flammes = Array.from({ length: 7 }, (_, i) => {
    const m = new Mesh(pointe, new MeshBasicMaterial({ color: ['#FF7A1F', '#FFB23A', '#FFE08A'][i % 3], transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }))
    m.position.set(Math.cos(i * 0.9 * 2.4) * 0.09 * (i ? 1 : 0), 0.53, Math.sin(i * 0.9 * 2.4) * 0.09 * (i ? 1 : 0))
    m.visible = false
    brasero.add(m)
    return m
  })
  const halo = new Lueur('#FF9A3C', 1.1)
  halo.o.position.set(0, 0.72, 0)
  halo.o.visible = false
  brasero.add(halo.o)
  const lampe = new PointLight('#FFA552', 0, 6, 1.3), fondue = new PointLight('#FFDDB0', 0, 6, 1.1)
  lampe.position.copy(BRASERO).setY(1.0)
  fondue.position.set(0.1, 1.55, -2.5)
  groupe.add(lampe, fondue)

  // ─── Le souffle : des boules de feu qui partent de la bouche ─────────────────────────────────────────────────────
  const boule = new SphereGeometry(1, 10, 8)
  const souffle = Array.from({ length: 14 }, (_, i) => {
    const m = new Mesh(boule, new MeshBasicMaterial({ color: ['#FFE9A8', '#FFB23A', '#FF7A1F'][i % 3], transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }))
    m.visible = false
    groupe.add(m)
    return m
  })
  let jet: { t: number; de: Vector3 } | null = null
  const cible = BRASERO.clone().setY(0.58)
  let feu = 0, pris = false, salle = 0
  let don: { m: Mesh; t: number; de: Vector3; a: Vector3 } | null = null

  const zone = (x: number, y: number, z: number, a: number, b: number, c: number): ObjetLieu['zones'] => ({ tout: { centre: [x, y, z], demi: [a, b, c] } })
  const objets: Record<string, ObjetLieu> = { brasero: { racine: brasero, zones: zone(0, 0.42, 0, 0.32, 0.42, 0.32) } }
  for (const [id, m] of cailloux) {
    // (une cible plus grande que la pierre, droite, la même pour les trois)
    const r = new Group()
    r.position.copy(m.position)
    groupe.add(r)
    objets['pierre.' + id] = { racine: r, zones: zone(0, 0.02, 0.02, 0.17, 0.15, 0.16) }
  }
  return {
    groupe, point, objets, stele, pierres: PIERRES.map((x) => x.id),
    vue: (v) => [...point(v[0], v[2], v[1]).toArray(), ...point(v[3], v[5], v[4]).toArray()],
    souffler(bouche) { jet = { t: 0, de: groupe.worldToLocal(bouche.clone()) } },
    donner(id, vers) { const m = cailloux.get(id)!; don = { m, t: 0, de: m.position.clone(), a: groupe.worldToLocal(vers.clone()) } },
    get feu() { return feu },
    image(t, dt) {
      if (jet) {
        jet.t += dt
        souffle.forEach((m, i) => {
          const k = (jet!.t - i * 0.075) / 0.5
          m.visible = k > 0 && k < 1
          if (!m.visible) return
          m.position.copy(jet!.de).lerp(cible, k)
          m.position.y += Math.sin(k * Math.PI) * 0.05 + Math.sin(i * 2.3) * 0.03 * k
          m.position.x += Math.cos(i * 3.1) * 0.04 * k
          m.scale.setScalar(0.022 + 0.075 * k)
          ;(m.material as MeshBasicMaterial).opacity = 0.85 * (1 - k * 0.5)
        })
        if (jet.t > 0.65) pris = true
        if (jet.t > 1.7) jet = null
      }
      feu += ((pris ? 1 : 0) - feu) * Math.min(1, dt * 1.6)
      salle += ((feu > 0.6 ? 1 : 0) - salle) * Math.min(1, dt * 1.1)
      const v = 0.92 + 0.05 * Math.sin(t * 10.7) + 0.04 * Math.sin(t * 24.1 + 1)
      lampe.intensity = 3.8 * feu * v
      fondue.intensity = 6 * salle * v
      braise.emissiveIntensity = 1.1 * feu * v
      noir.opacity = 1 - salle
      voile.visible = salle < 0.99
      halo.o.visible = feu > 0.02
      halo.o.scale.setScalar(Math.max(0.01, feu * v))
      flammes.forEach((m, i) => {
        m.visible = feu > 0.02
        const h = feu * (0.75 + 0.35 * Math.sin(t * (7 + i) + i * 1.9)) * (i ? 0.85 : 1.35)
        m.scale.set(feu * (1 + 0.15 * Math.sin(t * 9 + i)), Math.max(0.01, h), feu)
        m.rotation.set(0.12 * Math.sin(t * 5 + i), t * 0.7 + i, 0.12 * Math.cos(t * 6.3 + i * 2))
      })
      if (don) {
        don.t += dt
        const k = Math.min(1, don.t / 1.3), s = k * k * (3 - 2 * k)
        don.m.position.copy(don.de).lerp(don.a, s)
        don.m.position.y += Math.sin(s * Math.PI) * 0.3
        don.m.rotation.y += dt * 4
        don.m.scale.setScalar(k > 0.85 ? Math.max(0.01, (1 - k) / 0.15) : 1)
        if (k >= 1) { don.m.visible = false; don = null }
      }
    },
  }
}
