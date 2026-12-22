// La planche des émotions (outil, 22/12) : un personnage, une émotion (mélange d'expressions de sa fiche), et au
// besoin une pose du corps et des réglages d'essai, rendus de face en une image carrée. Sert à juger à l'œil si
// chaque émotion se lit, et à comparer des essais. outils/emotions.cjs ouvre la page et écrit les images.
import { Box3, CanvasTexture, Color, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Vector3 } from 'three'
import { octets, rendu } from './rendu'
import { Tableau, type Ressources } from './tableau'
import type { Couche } from './personnage'

const GLB = import.meta.glob('../modele/*/*.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob('../modele/*/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob('../modele/*/*.json', { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => structuredClone(FICHES['../modele/' + c]) }

const canvas = document.querySelector<HTMLCanvasElement>('#vue')!
const R = rendu(canvas, true)
R.renderer.setPixelRatio(1)
R.renderer.setSize(320, 320, false)
const cam = R.camera as PerspectiveCamera
cam.aspect = 1
cam.fov = 24
cam.updateProjectionMatrix()
R.monde.background = new Color('#F3E6C8')

type Expr = { retouches?: Record<string, number>; sourcils?: [number, number]; paupieres?: number; machoire?: number }
export interface Demande {
  nom: string
  melange: Record<string, number>
  /** Expressions de la fiche remplacées pour un essai. */
  expressions?: Record<string, Expr>
  /** Bornes des sourcils remplacées (fiche.visage.sourcils.haut, .penche). */
  sourcils?: { haut?: number; penche?: number }
  /** Une pose du corps (mouvement de la fiche, u de 0 à 1). */
  pose?: Couche[]
  /** 'tete' (portrait) ou 'buste' (tête et épaules, pour voir la pose). */
  cadre?: 'tete' | 'buste'
  /** Lacet de la caméra autour du personnage (radians), 0 de face. */
  biais?: number
  /** Tête penchée : [en avant (+) / en arrière (-), sur le côté] en radians, après la pose. */
  tete?: [number, number]
  /** Multiplie les retouches de forme (une influence au-delà de 1 pousse la forme plus loin). */
  retouchesX?: number
  /** Signes dessinés près de la tête : larme, sueur, colere, joie, surprise. */
  signes?: string[]
  /** Une bouche dessinée posée sur le museau : sourire, rire, triste, fache, o, peur. */
  bouche?: string
  /** Paupières du bas (modèles d'essai « …bas ») : 0 cachées, 1 montées. */
  bas?: number
}

// ─── Les signes de bande dessinée et la bouche dessinée (essais) ───
function dessin(w: number, h: number, f: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const c = cv.getContext('2d')!; c.lineCap = 'round'; c.lineJoin = 'round'; f(c)
  const t = new CanvasTexture(cv); t.colorSpace = 'srgb'; return t
}
const goutte = (c: CanvasRenderingContext2D, x: number, y: number, r: number, coul: string) => {
  c.beginPath(); c.moveTo(x, y - r * 2.2); c.bezierCurveTo(x + r * 0.2, y - r * 1.2, x + r, y - r * 0.6, x + r, y)
  c.arc(x, y, r, 0, Math.PI); c.bezierCurveTo(x - r, y - r * 0.6, x - r * 0.2, y - r * 1.2, x, y - r * 2.2)
  c.fillStyle = coul; c.fill(); c.lineWidth = r * 0.18; c.strokeStyle = '#2a5a8a'; c.stroke()
  c.beginPath(); c.arc(x - r * 0.35, y - r * 0.2, r * 0.25, 0, Math.PI * 2); c.fillStyle = 'white'; c.fill()
}
const SIGNES: Record<string, { tex: () => CanvasTexture; ou: [number, number]; taille: number }> = {
  larme: { tex: () => dessin(64, 96, (c) => goutte(c, 32, 64, 22, '#8fd0ff')), ou: [-0.05, -0.22], taille: 0.16 },
  sueur: { tex: () => dessin(128, 128, (c) => { goutte(c, 40, 70, 18, '#bfe6ff'); goutte(c, 88, 100, 13, '#bfe6ff') }), ou: [-0.75, 0.55], taille: 0.4 },
  colere: { tex: () => dessin(128, 128, (c) => {
    c.strokeStyle = '#d8262e'; c.lineWidth = 13
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { c.beginPath(); c.moveTo(64 + a * 14, 64 + b * 48); c.quadraticCurveTo(64 + a * 14, 64 + b * 14, 64 + a * 48, 64 + b * 14); c.stroke() }
  }), ou: [0.75, 0.6], taille: 0.38 },
  joie: { tex: () => dessin(128, 128, (c) => {
    const etoile = (x: number, y: number, r: number) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, k = i % 2 ? 0.35 : 1; c.lineTo(x + Math.sin(a) * r * k, y - Math.cos(a) * r * k) } c.closePath(); c.fillStyle = '#ffd23a'; c.fill(); c.strokeStyle = '#c98a00'; c.lineWidth = 3; c.stroke() }
    etoile(40, 50, 30); etoile(96, 92, 20)
  }), ou: [0.8, 0.5], taille: 0.4 },
  surprise: { tex: () => dessin(128, 128, (c) => {
    c.strokeStyle = '#3a2a1a'; c.lineWidth = 9
    for (const a of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(64 + Math.sin(a) * 30, 110 - Math.cos(a) * 30); c.lineTo(64 + Math.sin(a) * 60, 110 - Math.cos(a) * 60); c.stroke() }
  }), ou: [0, 1.0], taille: 0.5 },
}
const BOUCHES: Record<string, (c: CanvasRenderingContext2D) => void> = {
  sourire: (c) => { c.strokeStyle = '#3a1f14'; c.lineWidth = 10; c.beginPath(); c.arc(128, 40, 70, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke() },
  rire: (c) => { c.beginPath(); c.moveTo(48, 50); c.quadraticCurveTo(128, 50, 208, 50); c.quadraticCurveTo(200, 170, 128, 170); c.quadraticCurveTo(56, 170, 48, 50); c.fillStyle = '#5a1a1a'; c.fill()
    c.beginPath(); c.ellipse(128, 145, 45, 22, 0, 0, Math.PI * 2); c.fillStyle = '#e56b7a'; c.fill(); c.fillStyle = 'white'; c.fillRect(70, 50, 116, 18); c.strokeStyle = '#3a1f14'; c.lineWidth = 8; c.beginPath(); c.moveTo(48, 50); c.quadraticCurveTo(128, 50, 208, 50); c.quadraticCurveTo(200, 170, 128, 170); c.quadraticCurveTo(56, 170, 48, 50); c.stroke() },
  triste: (c) => { c.strokeStyle = '#3a1f14'; c.lineWidth = 10; c.beginPath(); c.arc(128, 170, 70, 1.3 * Math.PI, 1.7 * Math.PI); c.stroke() },
  fache: (c) => { c.strokeStyle = '#3a1f14'; c.lineWidth = 11; c.beginPath(); c.moveTo(70, 110); c.quadraticCurveTo(100, 90, 128, 100); c.quadraticCurveTo(156, 90, 186, 110); c.stroke() },
  o: (c) => { c.beginPath(); c.ellipse(128, 105, 32, 44, 0, 0, Math.PI * 2); c.fillStyle = '#5a1a1a'; c.fill(); c.strokeStyle = '#3a1f14'; c.lineWidth = 8; c.stroke() },
  peur: (c) => { c.beginPath(); c.moveTo(60, 110); for (let i = 0; i <= 8; i++) c.lineTo(60 + i * 17, 100 + (i % 2 ? -12 : 12)); c.lineTo(196, 140); c.lineTo(60, 140); c.closePath(); c.fillStyle = '#5a1a1a'; c.fill()
    c.beginPath(); c.moveTo(60, 110); for (let i = 0; i <= 8; i++) c.lineTo(60 + i * 17, 100 + (i % 2 ? -12 : 12)); c.strokeStyle = '#3a1f14'; c.lineWidth = 7; c.stroke() },
}

async function image(d: Demande): Promise<string> {
  const fiche = (await res.fiche(`${d.nom}/${d.nom}.json`)) as { tenue?: string[]; expressions: Record<string, Expr>; visage: { sourcils?: { haut: number; penche: number } } }
  const T = await Tableau.monter({ nom: d.nom, meubles: [], objets: [], personnages: [{ id: d.nom, modele: d.nom, porte: fiche.tenue ?? [], en: [0, 0], lacet: 0 }], jeu: 0.002 }, res)
  await R.habiller(T, (c) => PNG['../modele/' + c])
  const b = T.persos.get(d.nom)!
  if (d.expressions) Object.assign(b.fiche.expressions, d.expressions)
  if (d.sourcils && b.fiche.visage.sourcils) Object.assign(b.fiche.visage.sourcils, d.sourcils)
  b.mouvoir(0)
  b.poserPieds()
  b.racine.updateMatrixWorld(true)
  const rt0 = new Box3().setFromObject(b.racine).max.y - b.position('head').y
  b.mouvoir(0, d.pose ?? [])
  b.poserPieds()
  b.racine.updateMatrixWorld(true)
  // Le cadre suit la tête après la pose : du sommet de la tête au menton, ou jusqu'au buste.
  const tete = b.position('head')
  const haut = tete.y + rt0
  const bas = d.cadre === 'buste' ? b.position('chest').y - rt0 * 0.1 : tete.y - rt0 * 0.55
  const hautCadre = d.cadre === 'buste' ? tete.y + rt0 * 1.25 : haut
  const centre = new Vector3(tete.x, (hautCadre + bas) / 2, tete.z)
  const taille = (hautCadre - bas) * 1.25
  const dist = taille / 2 / Math.tan((cam.fov * Math.PI) / 360)
  const a = d.biais ?? 0
  cam.position.set(centre.x + Math.sin(a) * dist, centre.y + taille * 0.08, centre.z + Math.cos(a) * dist)
  cam.lookAt(centre)
  cam.updateMatrixWorld(true)
  b.regarder(b.duMonde(cam.position.clone()), d.pose?.length ? 0.5 : 0.8, b.fiche.cou.lacet, b.fiche.cou.haut, b.fiche.cou.bas)
  if (d.tete) { b.os.head.rotateX(d.tete[0]); b.os.head.rotateZ(d.tete[1]) }
  b.racine.updateMatrixWorld(true)
  b.exprimer(d.melange, { paupieres: 0, machoire: 0 })
  if (d.bas) for (const c of ['L', 'R']) {
    const h = b.fiche.charnieres['lidBas' + c]
    if (h) (b as unknown as { tourner: (n: string, a: Vector3, x: number, r: boolean) => void }).tourner('lidBas' + c, new Vector3(...h.axe), h.a * d.bas, true)
  }
  if (d.retouchesX && b.peau.morphTargetInfluences) b.peau.morphTargetInfluences.forEach((v, i, a) => { a[i] = v * d.retouchesX! })
  b.yeux(b.duMonde(cam.position.clone()), 1)
  b.racine.updateMatrixWorld(true)
  // Les signes : des images planes face à la caméra, autour de la tête.
  const ajouts: Mesh[] = []
  const droite = new Vector3().setFromMatrixColumn(cam.matrixWorld, 0), hautC = new Vector3().setFromMatrixColumn(cam.matrixWorld, 1)
  const rt = taille * 0.2
  for (const n of d.signes ?? []) {
    const S = SIGNES[n]; if (!S) continue
    const m = new Mesh(new PlaneGeometry(S.taille * rt * 2, S.taille * rt * 2), new MeshBasicMaterial({ map: S.tex(), transparent: true, depthTest: false }))
    const base = n === 'larme' ? b.position(b.fiche.yeux.R.os) : tete
    m.position.copy(base).addScaledVector(droite, S.ou[0] * rt * 2).addScaledVector(hautC, S.ou[1] * rt * 2).addScaledVector(cam.position.clone().sub(tete).normalize(), rt)
    m.quaternion.copy(cam.quaternion); m.renderOrder = 10; R.monde.add(m); ajouts.push(m)
  }
  if (d.bouche && BOUCHES[d.bouche]) {
    // Posée juste devant le menton (os jaw), face à la caméra : un essai de « bouche peinte qui change ».
    const j = b.position('jaw')
    const w = rt0 * 0.5
    const m = new Mesh(new PlaneGeometry(w, w * 0.75), new MeshBasicMaterial({ map: dessin(256, 192, BOUCHES[d.bouche]), transparent: true, depthTest: false }))
    m.position.copy(j).addScaledVector(cam.position.clone().sub(j).normalize(), rt0 * 0.9).addScaledVector(hautC, -rt0 * 0.08)
    m.quaternion.copy(cam.quaternion); m.renderOrder = 10; R.monde.add(m); ajouts.push(m)
  }
  R.orbit.enabled = false
  R.renderer.render(R.monde, cam)
  const url = canvas.toDataURL('image/png')
  for (const m of ajouts) R.monde.remove(m)
  R.monde.remove(b.racine)
  return url
}

declare global { interface Window { image: (d: Demande) => Promise<string>; pret: boolean } }
window.image = image
window.pret = true
