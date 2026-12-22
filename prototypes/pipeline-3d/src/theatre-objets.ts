// Le petit théâtre (jeu annexe 2), ce qui se voit dans sa salle (theatre_dedans.py) : l'estrade, son rideau, sa toile de fond, et tout ce que
// la troupe a découpé dans du carton (les vagues, les arbres, le cheval en anorak, le cadeau, le nuage, la lune, le lit,
// le bateau). Fait dans la page, sans modèle de l'atelier : du carton peint EST plat, et tout pèse quelques Ko.
// Ici les formes seulement ; src/theatre-scene.ts les fait bouger. Repère : le milieu de l'estrade, posé au sol, la salle
// vers +z. Les tons viennent de la palette commune (scene/palette.json) ; jamais de violet (réservé à l'histoire).
import {
  BoxGeometry, CanvasTexture, CatmullRomCurve3, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, InstancedMesh, Mesh,
  MeshStandardMaterial, PlaneGeometry, Shape, SphereGeometry, SRGBColorSpace, Vector2, Vector3, type Object3D,
} from 'three'
import { hexton } from './matieres'
import * as T from './theatre.textes'
import type { Ou, Piece } from './theatre.textes'

/** Le plancher de l'estrade (m au-dessus du sol), sa largeur, sa profondeur ; la demi-largeur de ce qu'on voit rideau ouvert. */
export const PLANCHER = 0.3, LARGEUR = 3.1, PROFONDEUR = 1.6, HAUT = 2.0
const ROUGE = '#A63A34', ROUGE_SOMBRE = '#8A2C28', OR = '#D8B25A', CREME = '#F3E6C8', JAUNE = '#E9BE3E'

// ─── Le carton découpé ───────────────────────────────────────────────────────────────────────────────────────────
type Point = [number, number]
/** Un contour arrondi passant par ces points (ou anguleux : `vif`). */
export function contour(points: Point[], vif = false): Shape {
  if (vif) return new Shape(points.map(([x, y]) => new Vector2(x, y)))
  const c = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)), true, 'centripetal')
  return new Shape(c.getPoints(points.length * 5).slice(0, -1).map((p) => new Vector2(p.x, p.y)))
}
const rond = (r: number, x = 0, y = 0) => contour(Array.from({ length: 10 }, (_, i): Point => [x + r * Math.cos((i * Math.PI) / 5), y + r * Math.sin((i * Math.PI) / 5)]))
const matiere = (couleur: string) => new MeshStandardMaterial({ color: couleur, roughness: 0.88 })
function carton(s: Shape, couleur: string, epaisseur = 0.02, z = 0): Mesh {
  const g = new ExtrudeGeometry(s, { depth: epaisseur, bevelEnabled: false, curveSegments: 1 })
  const m = new Mesh(g, matiere(couleur))
  m.position.z = z - epaisseur / 2
  m.castShadow = m.receiveShadow = true
  return m
}
function boite(l: number, h: number, p: number, couleur: string, x = 0, y = 0, z = 0): Mesh {
  const m = new Mesh(new BoxGeometry(l, h, p), matiere(couleur))
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  return m
}
const groupe = (nom: string, ...o: Object3D[]) => { const g = new Group(); g.name = nom; g.add(...o); return g }
/** Une ficelle qui monte jusqu'au-dessus du fronton. */
const ficelle = (x: number, y: number) => { const m = new Mesh(new CylinderGeometry(0.004, 0.004, 1.2, 5), matiere('#6A4F37')); m.position.set(x, y + 0.6, 0); return m }

const SILHOUETTES = {
  cheval: contour([[-0.34, 0.47], [-0.33, 0.53], [-0.25, 0.6], [-0.2, 0.67], [-0.16, 0.58], [-0.08, 0.47], [0.05, 0.41], [0.2, 0.41], [0.27, 0.34], [0.265, 0.2], [0.25, 0.06], [0.17, 0.06], [0.15, 0.2], [0.04, 0.23], [-0.08, 0.22], [-0.1, 0.06], [-0.18, 0.06], [-0.2, 0.22], [-0.21, 0.36], [-0.22, 0.45], [-0.29, 0.44]]),
  criniere: contour([[-0.2, 0.62], [-0.15, 0.63], [-0.07, 0.53], [-0.04, 0.45], [-0.09, 0.44], [-0.15, 0.54]]),
  // Le corps, une manche sur la patte de devant, le bas qui bouffe ; la capuche rabattue sur l'encolure.
  anorak: contour([[-0.225, 0.46], [-0.1, 0.475], [0.03, 0.425], [0.19, 0.425], [0.28, 0.35], [0.275, 0.24], [0.2, 0.205], [0.06, 0.225], [-0.07, 0.2], [-0.085, 0.13], [-0.2, 0.13], [-0.225, 0.28]]),
  capuche: contour([[-0.12, 0.44], [-0.1, 0.54], [-0.02, 0.56], [0.05, 0.5], [0.05, 0.42]]),
  queue: contour([[0.24, 0.38], [0.33, 0.4], [0.38, 0.3], [0.36, 0.16], [0.32, 0.2], [0.31, 0.3]]),
  nuage: contour([[-0.42, 0.02], [-0.5, 0.12], [-0.4, 0.22], [-0.27, 0.22], [-0.2, 0.32], [-0.02, 0.36], [0.14, 0.31], [0.22, 0.24], [0.38, 0.24], [0.48, 0.13], [0.4, 0.02], [0.2, 0], [0, 0.02], [-0.2, 0]]),
  lune: contour([[0.05, 0.2], [-0.1, 0.16], [-0.19, 0.02], [-0.16, -0.13], [-0.03, -0.21], [0.09, -0.19], [-0.02, -0.11], [-0.07, 0], [-0.04, 0.12]]),
  etoile: contour(Array.from({ length: 10 }, (_, i): Point => { const r = i % 2 ? 0.03 : 0.07, a = (i * Math.PI) / 5 + Math.PI / 2; return [r * Math.cos(a), r * Math.sin(a)] }), true),
  soleil: contour(Array.from({ length: 24 }, (_, i): Point => { const r = i % 2 ? 0.2 : 0.29, a = (i * Math.PI) / 12; return [r * Math.cos(a), r * Math.sin(a)] }), true),
  sapin: contour([[-0.05, 0], [0.05, 0], [0.05, 0.16], [0.28, 0.14], [0.15, 0.48], [0.22, 0.47], [0.1, 0.82], [0.16, 0.81], [0, 1.25], [-0.16, 0.81], [-0.1, 0.82], [-0.22, 0.47], [-0.15, 0.48], [-0.28, 0.14], [-0.05, 0.16]], true),
  buisson: contour([[-0.24, 0], [-0.26, 0.1], [-0.16, 0.18], [-0.03, 0.24], [0.1, 0.19], [0.22, 0.13], [0.25, 0]]),
  rocher: contour([[-0.26, 0], [-0.24, 0.16], [-0.1, 0.34], [0.06, 0.3], [0.2, 0.14], [0.26, 0]]),
  voile: contour([[0.03, 0.02], [0.46, 0.06], [0.3, 0.42], [0.03, 0.82]]),
  coque: contour([[-1.12, 0.46], [-1.0, 0.16], [-0.85, 0], [0.85, 0], [1.02, 0.18], [1.18, 0.54], [0.9, 0.42], [0, 0.36], [-0.85, 0.4]]),
  note: contour([[-0.075, 0.0], [-0.045, 0.045], [0.0, 0.05], [0.005, 0.24], [0.085, 0.2], [0.085, 0.16], [0.03, 0.17], [0.025, 0.02], [0.0, -0.03], [-0.05, -0.035]]),
} as const
/** Une rangée de vagues, d'un bord à l'autre. */
function vague(l: number, h: number, pas: number): Shape {
  const n = Math.round(l / 0.03), p: Point[] = [[l / 2, 0], [-l / 2, 0]]
  for (let i = 0; i <= n; i++) { const x = -l / 2 + (i * l) / n; p.push([x, h * (0.6 + 0.4 * Math.abs(Math.sin((Math.PI * x) / pas)))]) }
  return contour(p, true)
}

// ─── Ce qui est peint : le fronton, les toiles de fond, l'affiche ────────────────────────────────────────────────
type Pinceau = CanvasRenderingContext2D
function peinture(l: number, h: number, peindre: (c: Pinceau) => void): CanvasTexture {
  const k = document.createElement('canvas')
  k.width = l
  k.height = h
  peindre(k.getContext('2d')!)
  const t = new CanvasTexture(k)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}
/** Une silhouette de carton, peinte (les mêmes formes qu'en scène) : `e` pixels par mètre, posée en (x, y). */
function silhouette(c: Pinceau, s: Shape, couleur: string, x: number, y: number, e: number): void {
  c.fillStyle = couleur
  c.beginPath()
  s.getPoints().forEach((p, i) => (i ? c.lineTo(x + p.x * e, y - p.y * e) : c.moveTo(x + p.x * e, y - p.y * e)))
  c.closePath()
  c.fill()
}
/** Une bande de collines ou d'arbres : la ligne du haut ondule. */
function bande(c: Pinceau, l: number, bas: number, couleur: string, y: (x: number) => number): void {
  c.fillStyle = couleur
  c.beginPath()
  c.moveTo(0, bas)
  for (let x = 0; x <= l; x += 6) c.lineTo(x, y(x))
  c.lineTo(l, bas)
  c.fill()
}
function paysage(c: Pinceau, l: number, h: number, ou: Ou): void {
  const ciel = c.createLinearGradient(0, 0, 0, h * 0.7)
  ciel.addColorStop(0, '#9CCBDD')
  ciel.addColorStop(1, '#E4EFEA')
  c.fillStyle = ciel
  c.fillRect(0, 0, l, h)
  // Le lavis de la gouache : quelques coups de brosse à peine plus clairs.
  c.fillStyle = 'rgba(255,255,255,.16)'
  for (let i = 0; i < 9; i++) c.fillRect(((i * 0.37) % 1) * l - l * 0.1, h * (0.05 + 0.055 * i), l * 0.42, h * 0.014)
  if (ou === 'mer') {
    bande(c, l, h, hexton('eau', 1), () => h * 0.52)
    for (let k = 0; k < 4; k++) bande(c, l, h, hexton('eau', 1.4 + k * 0.45), (x) => h * (0.6 + k * 0.075) - h * 0.018 * Math.abs(Math.sin(x / (l * 0.028) + k)))
    bande(c, l, h, hexton('sable', 2), (x) => h * 0.9 - h * 0.05 * Math.sin((x / l) * 5))
    // La falaise et son phare, une petite voile au loin.
    bande(c, l * 0.32, h * 0.56, hexton('herbe', 1.5), (x) => h * (0.36 + 0.2 * (x / (l * 0.32)) ** 3))
    c.fillStyle = CREME
    c.fillRect(l * 0.13, h * 0.16, l * 0.05, h * 0.22)
    c.fillStyle = ROUGE
    c.fillRect(l * 0.13, h * 0.23, l * 0.05, h * 0.045)
    c.fillRect(l * 0.125, h * 0.12, l * 0.06, h * 0.04)
    silhouette(c, SILHOUETTES.voile, CREME, l * 0.72, h * 0.51, h * 0.13)
    return
  }
  bande(c, l, h, hexton('sapin', 3), (x) => h * 0.42 - h * 0.05 * Math.sin((x / l) * 7))
  for (const [k, ton, e] of [[0, 2.2, 0.36], [1, 1.2, 0.5]] as const) {
    for (let i = 0; i < 8 - k; i++) silhouette(c, SILHOUETTES.sapin, hexton('sapin', ton + 0.25 * (i % 2)), l * ((i + 0.35 + 0.3 * k) / (7.4 - k)), h * (0.7 + 0.1 * k), h * e)
    bande(c, l, h, hexton('herbe', 1 + k), (x) => h * (0.68 + 0.11 * k) - h * 0.02 * Math.sin((x / l) * 9 + k))
  }
  // Le chemin qui s'en va entre les arbres.
  c.fillStyle = hexton('terre', 2.6)
  c.beginPath()
  c.moveTo(l * 0.36, h)
  c.quadraticCurveTo(l * 0.52, h * 0.86, l * 0.5, h * 0.7)
  c.lineTo(l * 0.53, h * 0.7)
  c.quadraticCurveTo(l * 0.6, h * 0.86, l * 0.62, h)
  c.fill()
}
const toileDeFond = (ou: Ou) => peinture(1024, 640, (c) => paysage(c, 1024, 640, ou))

/** L'affiche de la pièce : le titre (l'enfant le relit), un dessin fait des mêmes cartons, « une pièce de Plume ». */
export const affichette = (p: Piece) => peinture(480, 640, (c) => {
  const L = 480
  c.fillStyle = '#FBF3DE'
  c.fillRect(0, 0, L, 640)
  c.strokeStyle = ROUGE
  c.lineWidth = 14
  c.strokeRect(14, 14, L - 28, 612)
  c.textAlign = 'center'
  c.fillStyle = ROUGE_SOMBRE
  c.font = '30px Andika, sans-serif'
  c.fillText('LE PETIT THÉÂTRE', L / 2, 66)
  c.fillStyle = '#2A1E14'
  c.font = '700 44px Andika, sans-serif'
  const mots = T.titre(p).split(' '), lignes = ['']
  for (const m of mots) { const essai = (lignes.at(-1)! + ' ' + m).trim(); if (c.measureText(essai).width > L - 80) lignes.push(m); else lignes[lignes.length - 1] = essai }
  lignes.forEach((x, i) => c.fillText(x, L / 2, 122 + i * 52))
  c.save()
  c.beginPath()
  c.rect(46, 240, L - 92, 310)
  c.clip()
  c.translate(46, 240)
  paysage(c, L - 92, 310, p.ou)
  if (p.probleme === 'cheval') { silhouette(c, SILHOUETTES.cheval, hexton('bois', 2), 200, 300, 380); silhouette(c, SILHOUETTES.criniere, hexton('bois', 0), 200, 300, 380); silhouette(c, SILHOUETTES.capuche, '#D3A52E', 200, 300, 380); silhouette(c, SILHOUETTES.anorak, JAUNE, 200, 300, 380) }
  if (p.probleme === 'soleil') {
    silhouette(c, SILHOUETTES.soleil, JAUNE, 290, 80, 200)
    silhouette(c, SILHOUETTES.nuage, '#8E9AA3', 170, 140, 290)
    c.fillStyle = hexton('eau', 1)
    for (let i = 0; i < 15; i++) c.fillRect(60 + (i % 5) * 50 + (i % 2) * 12, 158 + Math.floor(i / 5) * 46, 7, 26)
  }
  if (p.probleme === 'boite') {
    c.fillStyle = hexton('eau', 2); c.fillRect(130, 200, 130, 96)
    c.fillStyle = JAUNE; c.fillRect(184, 200, 22, 96)
    c.strokeStyle = '#6A4F37'; c.lineWidth = 3; c.beginPath(); c.moveTo(195, 200); c.lineTo(195, 150); c.stroke()
    c.fillStyle = '#C85A3E'; c.beginPath(); c.arc(195, 88, 66, 0, 7); c.fill()
  }
  c.restore()
  c.fillStyle = '#2A1E14'
  c.font = '30px Andika, sans-serif'
  c.fillText('une pièce de Plume', L / 2, 596)
})

/** Les affiches de la façade (atelier/objets/place_theatre.py) : à gauche la pièce de l'enfant, ou « Bientôt » tant qu'il n'y en a pas ; à droite la troupe. */
const annonce = (haut: string, bas: string, cheval: boolean) => peinture(360, 480, (c) => {
  c.fillStyle = '#FBF3DE'
  c.fillRect(0, 0, 360, 480)
  c.strokeStyle = ROUGE
  c.lineWidth = 12
  c.strokeRect(12, 12, 336, 456)
  // Un rideau peint, et ce qu'on devine sur la scène.
  c.fillStyle = cheval ? '#CFE3E6' : '#F2D59A'
  c.fillRect(40, 112, 280, 250)
  if (cheval) { silhouette(c, SILHOUETTES.cheval, hexton('bois', 2), 186, 366, 300); silhouette(c, SILHOUETTES.criniere, hexton('bois', 0), 186, 366, 300); silhouette(c, SILHOUETTES.anorak, JAUNE, 186, 366, 300) }
  else silhouette(c, SILHOUETTES.etoile, ROUGE, 180, 245, 900)
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const x = 180 + s * (140 - i * 13), l = 14
    c.fillStyle = i % 2 ? ROUGE_SOMBRE : ROUGE
    c.beginPath(); c.moveTo(x, 112); c.quadraticCurveTo(x - s * 6, 240, x + s * i * 7, 362); c.lineTo(x + s * i * 7 - s * l, 362); c.quadraticCurveTo(x - s * (l + 6), 240, x - s * l, 112); c.fill()
  }
  c.fillStyle = ROUGE; c.fillRect(40, 100, 280, 26)
  c.fillStyle = OR; c.fillRect(40, 126, 280, 5)
  c.textAlign = 'center'
  c.fillStyle = '#2A1E14'
  c.font = '700 50px Andika, sans-serif'
  c.fillText(haut, 180, 78)
  c.font = '700 38px Andika, sans-serif'
  c.fillText(bas, 180, 424)
})
export interface AffichesDehors { groupe: Group; afficher(p: Piece | null): void }
/** À poser dans le repère de la façade, aux accroches « affiche » et « affiche.2 ». */
export function affichesDehors(gauche: number[], droite: number[]): AffichesDehors {
  const g = new Group()
  const [a, b] = [gauche, droite].map((c) => { const m = new Mesh(new PlaneGeometry(0.45, 0.6), new MeshStandardMaterial({ roughness: 0.9 })); m.position.set(c[0], c[1], c[2] + 0.003); m.receiveShadow = true; g.add(m); return m })
  b.material.map = annonce('La troupe', 'de Hector', true)
  return {
    groupe: g,
    afficher(p) {
      a.material.map?.dispose()
      a.material.map = p ? affichette(p) : annonce('Bientôt', 'au théâtre', false)
      a.material.needsUpdate = true
    },
  }
}

// ─── L'estrade, montée une fois ──────────────────────────────────────────────────────────────────────────────────
export interface Objets {
  groupe: Group
  /** Ce qu'on touche pour venir au théâtre. */
  estrade: Group
  /** Les deux pans du rideau : `ouvrir(0)` fermé … `ouvrir(1)` ouvert (les plis se serrent). */
  ouvrir(k: number): void
  /** La toile de fond et les cartons du lieu. */
  planter(ou: Ou): void
  /** L'affiche épinglée au rideau (null : aucune). */
  afficher(p: Piece | null): void
  mer: Group
  /** Deux rangées de vagues, qui glissent l'une contre l'autre. */
  vagues: Group
  rangs: Mesh[]
  cheval: Group
  roues: Mesh[]
  cadeau: Group
  couvercle: Group
  ballon: Group
  soleil: Group
  nuage: Group
  pluie: InstancedMesh
  lune: Group
  notes: Mesh[]
  lit: Group
  bateau: Group
  voile: Group
}
export function monterTheatre(): Objets {
  const g = new Group()
  g.name = 'theatre'
  // L'estrade : un plancher de planches, une jupe de planches debout, deux marches sur le côté.
  const estrade = new Group()
  estrade.name = 'estrade'
  const n = 8
  for (let i = 0; i < n; i++) estrade.add(boite(LARGEUR, 0.05, PROFONDEUR / n - 0.008, hexton('planche', 1.3 + 0.7 * ((i * 0.618) % 1)), 0, PLANCHER - 0.025, -PROFONDEUR / 2 + (PROFONDEUR / n) * (i + 0.5)))
  estrade.add(boite(LARGEUR - 0.08, PLANCHER - 0.05, PROFONDEUR - 0.1, hexton('bois', 0.8), 0, (PLANCHER - 0.05) / 2, 0))
  for (let i = 0; i < 14; i++) estrade.add(boite(LARGEUR / 14 - 0.012, PLANCHER - 0.06, 0.02, hexton('planche', 0.5 + 0.8 * ((i * 0.618) % 1)), -LARGEUR / 2 + (LARGEUR / 14) * (i + 0.5), (PLANCHER - 0.06) / 2, PROFONDEUR / 2 - 0.02))
  // Le cadre : deux mâts, le fronton festonné.
  const x0 = LARGEUR / 2 - 0.09, zr = PROFONDEUR / 2 - 0.1
  for (const s of [-1, 1]) {
    const mat = new Mesh(new CylinderGeometry(0.035, 0.045, HAUT + 0.35, 12), matiere(hexton('bois', 2)))
    mat.position.set(s * x0, (HAUT + 0.35) / 2 + PLANCHER - 0.02, zr)
    mat.castShadow = mat.receiveShadow = true
    estrade.add(mat)
  }
  const haut = PLANCHER + HAUT
  const feston: Point[] = [[x0, 0.34], [-x0, 0.34]]
  for (let i = 0; i <= 80; i++) { const x = -x0 + (2 * x0 * i) / 80; feston.push([x, 0.1 - 0.1 * Math.abs(Math.sin((Math.PI * x * 3.5) / x0))]) }
  const fronton = carton(contour(feston, true), ROUGE, 0.03, zr + 0.045), galon = carton(contour(feston.map(([x, y]) => [x, y === 0.34 ? 0.12 : y - 0.022]), true), OR, 0.012, zr + 0.03)
  for (const m of [fronton, galon]) { m.position.y = haut - 0.1; estrade.add(m) }
  // (Pas d'enseigne ici : le nom est sur la façade, les masques sont sur le cadre de la salle.)

  // Le rideau : deux pans plissés, accrochés à leur bord du dehors ; en s'ouvrant, chaque pan se serre et ses plis se creusent.
  const L2 = x0 + 0.04, H = HAUT - 0.02
  const pans = [-1, 1].map((s) => {
    const geo = new PlaneGeometry(L2, H, 120, 1), P = geo.attributes.position
    for (let i = 0; i < P.count; i++) {
      const u = P.getX(i) / L2 + 0.5                                        // 0 au bord du dehors, 1 au milieu
      P.setX(i, u * L2)
      P.setZ(i, 0.032 * Math.sin(u * Math.PI * 2 * 9) * (P.getY(i) < 0 ? 1.25 : 0.8))
    }
    geo.computeVertexNormals()
    const m = new Mesh(geo, new MeshStandardMaterial({ color: ROUGE, roughness: 0.8, side: DoubleSide }))
    m.castShadow = m.receiveShadow = true
    m.position.set(s * x0, PLANCHER + H / 2 + 0.005, zr - 0.06 + s * 0.012)          // les deux pans se recouvrent un peu au milieu
    m.scale.x = -s
    g.add(m)
    return { m, s }
  })
  const affiche = new Mesh(new PlaneGeometry(0.72, 0.96), new MeshStandardMaterial({ roughness: 0.9 }))
  affiche.position.set(0, PLANCHER + 1.0, zr + 0.005)
  affiche.visible = false
  g.add(affiche)
  // Le fond : un drap plus sombre, puis la toile peinte.
  const dos = boite(LARGEUR - 0.1, HAUT + 0.3, 0.03, ROUGE_SOMBRE, 0, PLANCHER + HAUT / 2 + 0.15, -PROFONDEUR / 2 + 0.05)
  const toile = new Mesh(new PlaneGeometry(2.9, 1.9), new MeshStandardMaterial({ roughness: 0.95 }))
  toile.position.set(0, PLANCHER + 0.96, -PROFONDEUR / 2 + 0.08)
  toile.name = 'toile'
  g.add(estrade, dos, toile)
  const cotes = [-1, 1].map((s) => { const m = new Mesh(new PlaneGeometry(PROFONDEUR - 0.25, HAUT + 0.3), new MeshStandardMaterial({ color: ROUGE_SOMBRE, roughness: 0.9, side: DoubleSide })); m.position.set(s * (x0 - 0.01), PLANCHER + HAUT / 2 + 0.15, -0.03); m.rotation.y = Math.PI / 2; return m })
  g.add(...cotes)

  // Les cartons des deux lieux (repère : le plancher de l'estrade).
  const scene = new Group()
  scene.position.y = PLANCHER
  g.add(scene)
  const rangs = [carton(vague(2.5, 0.16, 0.26), hexton('eau', 1.6), 0.02, 0.44), carton(vague(2.5, 0.1, 0.22), hexton('eau', 2.6), 0.02, 0.5)]
  const vagues = groupe('vagues', ...rangs)
  const rocher = groupe('rocher', carton(SILHOUETTES.rocher, hexton('pierre', 1.6)))
  rocher.position.set(-1.08, 0, -0.5)
  const mer = groupe('mer', rocher)
  const arbres = ([[-1.14, -0.48, 1.15, 1], [1.16, -0.5, 1.02, 1.7]] as const).map(([x, z, e, k]) => { const a = carton(SILHOUETTES.sapin, hexton('sapin', k)); a.position.set(x, 0, z); a.scale.set(e, e, 1); return a })
  const buissons = ([[-0.62, -0.56, 2], [0.72, -0.56, 1.4]] as const).map(([x, z, k]) => { const a = carton(SILHOUETTES.buisson, hexton('feuillage', k)); a.position.set(x, 0, z); return a })
  const foret = groupe('foret', ...arbres, ...buissons)

  // Le cheval à roulettes, dans son anorak jaune.
  const roues = [-0.19, 0.19].flatMap((x) => [-0.06, 0.06].map((z) => { const r = new Mesh(new CylinderGeometry(0.05, 0.05, 0.025, 16), matiere(ROUGE)); r.rotation.x = Math.PI / 2; r.position.set(x, 0.05, z); r.castShadow = true; return r }))
  const oeil = [-1, 1].map((s) => carton(rond(0.014, -0.245, 0.545), '#2A1E14', 0.004, s * 0.016))
  const boutons = [0.27, 0.335, 0.4].flatMap((y) => [-1, 1].map((s) => carton(rond(0.015, -0.075, y), ROUGE, 0.006, s * 0.032)))
  const cheval = groupe('cheval', carton(SILHOUETTES.cheval, hexton('bois', 2.4), 0.028), carton(SILHOUETTES.criniere, hexton('bois', 0.4), 0.034), carton(SILHOUETTES.queue, hexton('bois', 0.4), 0.022), carton(SILHOUETTES.capuche, '#D3A52E', 0.05), carton(SILHOUETTES.anorak, JAUNE, 0.058), boite(0.008, 0.25, 0.064, '#8A6A1E', -0.045, 0.335, 0), boite(0.1, 0.06, 0.064, '#D3A52E', 0.13, 0.29, 0), boite(0.5, 0.025, 0.1, hexton('planche', 1.2), 0, 0.065, 0), ...roues, ...oeil, ...boutons)
  cheval.scale.setScalar(1.25)

  // Le cadeau : une boîte, son ruban, un couvercle qui saute, un gros ballon.
  const bleu = hexton('eau', 2)
  const couvercle = groupe('couvercle', boite(0.38, 0.06, 0.38, bleu, 0, 0.03, 0), boite(0.06, 0.064, 0.384, JAUNE, 0, 0.031, 0), ...[-1, 1].map((s) => { const b = carton(contour([[0, 0], [s * 0.05, 0.07], [s * 0.12, 0.08], [s * 0.11, 0.02]]), JAUNE, 0.03); b.position.y = 0.055; return b }))
  // (La boîte est creuse : le ballon y tient, tout petit.)
  const cote4 = [boite(0.34, 0.26, 0.012, bleu, 0, 0.13, 0.164), boite(0.34, 0.26, 0.012, bleu, 0, 0.13, -0.164), boite(0.012, 0.26, 0.316, bleu, 0.164, 0.13, 0), boite(0.012, 0.26, 0.316, bleu, -0.164, 0.13, 0)]
  const boule = new Mesh(new SphereGeometry(0.2, 28, 20), new MeshStandardMaterial({ color: '#C85A3E', roughness: 0.35 }))
  boule.scale.y = 1.12
  boule.castShadow = true
  const fil = new Mesh(new CylinderGeometry(0.003, 0.003, 0.8, 5), matiere('#6A4F37'))
  fil.position.y = -0.62
  const ballon = groupe('ballon', boule, fil)
  const cadeau = groupe('cadeau', ...cote4, boite(0.06, 0.262, 0.016, JAUNE, 0, 0.131, 0.166), couvercle, ballon)

  const soleil = groupe('soleil', carton(SILHOUETTES.soleil, JAUNE), carton(rond(0.16), hexton('fleur', 1), 0.026), ficelle(0, 0.24))
  const nuage = groupe('nuage', carton(SILHOUETTES.nuage, '#8E9AA3'), ficelle(-0.3, 0.2), ficelle(0.3, 0.22))
  const pluie = new InstancedMesh(new SphereGeometry(0.014, 6, 5).scale(1, 2.4, 1), matiere(hexton('eau', 1.6)), 40)
  pluie.visible = false
  pluie.frustumCulled = false
  const lune = groupe('lune', carton(SILHOUETTES.lune, CREME, 0.024), ficelle(-0.05, 0.16), ...([[0.62, 0.1], [1.05, -0.06], [-0.42, 0.12]] as const).map(([x, y]) => { const e = carton(SILHOUETTES.etoile, JAUNE); e.position.x = x; e.position.y = y; return e }), ficelle(0.62, 0.16), ficelle(1.05, 0), ficelle(-0.42, 0.18))
  const notes = [ROUGE, JAUNE, hexton('eau', 1), JAUNE, ROUGE, hexton('eau', 1)].map((c) => { const m = carton(SILHOUETTES.note, c, 0.016); m.scale.set(1.15, 1.15, 1); m.visible = false; return m })

  // Le grand lit : une couverture en morceaux de tissu, un rabat blanc, deux montants. Le bateau : sa coque, un mât, une voile.
  const lit = groupe('lit', boite(2.26, 0.42, 0.03, hexton('eau', 2.2), 0, 0.21, 0), boite(2.3, 0.09, 0.05, CREME, 0, 0.42, 0))
  const tissus = [ROUGE, JAUNE, hexton('herbe', 2), '#E38C8C', CREME]
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) lit.add(boite(0.24, 0.17, 0.036, tissus[(i * 2 + j) % 5], -1.0 + i * 0.25, 0.1 + j * 0.18, 0))
  for (const s of [-1, 1]) { const m = boite(0.07, 0.72, 0.07, hexton('bois', 2), s * 1.17, 0.36, 0), p = new Mesh(new SphereGeometry(0.055, 14, 10), matiere(OR)); p.position.set(s * 1.17, 0.75, 0); lit.add(m, p) }
  const bateau = groupe('bateau', carton(SILHOUETTES.coque, hexton('toit', 2), 0.03), carton(contour([[-1.09, 0.38], [0, 0.29], [0.9, 0.35], [1.14, 0.46], [1.1, 0.38], [0.9, 0.27], [0, 0.21], [-1.05, 0.3]]), CREME, 0.036), ...[-0.5, 0, 0.5].map((x) => carton(rond(0.055, x, 0.12), CREME, 0.036)))
  const voile = groupe('voile', boite(0.035, 1.45, 0.035, hexton('bois', 2), 0, 0.72, 0), (() => { const v = carton(SILHOUETTES.voile, CREME); v.position.y = 0.56; return v })())
  scene.add(mer, foret, vagues, cheval, cadeau, soleil, nuage, pluie, lune, ...notes, lit, bateau, voile)

  const toiles = new Map<Ou, CanvasTexture>()
  let affichee: CanvasTexture | null = null
  return {
    groupe: g, estrade,
    ouvrir(k) {
      for (const { m, s } of pans) { m.scale.x = -s * (1 - 0.87 * k); m.scale.z = 1 + 1.1 * k }
      affiche.visible = !!affichee && k < 0.02
    },
    planter(ou) {
      let t = toiles.get(ou)
      if (!t) toiles.set(ou, (t = toileDeFond(ou)))
      toile.material.map = t
      toile.material.needsUpdate = true
      mer.visible = ou === 'mer'
      foret.visible = ou === 'foret'
    },
    afficher(p) {
      affichee?.dispose()
      affichee = p ? affichette(p) : null
      affiche.material.map = affichee
      affiche.material.needsUpdate = true
      affiche.visible = !!affichee
    },
    mer, vagues, rangs, cheval, roues, cadeau, couvercle, ballon, soleil, nuage, pluie, lune, notes, lit, bateau, voile,
  }
}
