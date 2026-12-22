// La planche des émotions (outil, 22/12) : un personnage, une émotion (mélange d'expressions de sa fiche), et au
// besoin une pose du corps et des réglages d'essai, rendus de face en une image carrée. Sert à juger à l'œil si
// chaque émotion se lit, et à comparer des essais. outils/emotions.cjs ouvre la page et écrit les images.
import { Box3, CanvasTexture, Quaternion, Color, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Vector3 } from 'three'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { ajouter as ajouterDecor, lire as lireDecor, placer as placerDecor } from './decor'
import type { Personnage } from './personnage'
import type { Couche } from './personnage'

const GLB = import.meta.glob('../modele/*/*.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob('../modele/*/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob('../modele/*/*.json', { import: 'default', eager: true }) as Record<string, unknown>
const SCENES = import.meta.glob('../scene/*.json', { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => structuredClone(FICHES['../modele/' + c]) }

const canvas = document.querySelector<HTMLCanvasElement>('#vue')!
const R = rendu(canvas, true)
R.renderer.setPixelRatio(1)
const COTE = Number(location.hash.slice(1)) || 320          // emotions.html#640 : des vignettes plus grandes
R.renderer.setSize(COTE, COTE, false)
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
  await R.habiller(T, (c) => PNG['../modele/' + c] ?? PNG['../modele/' + c.split('/')[1].split('.')[0] + '/' + c.split('/')[1]])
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


/** Le visage et le corps d'un personnage selon la demande (après sa pose de base). */
function appliquer(b: Personnage, d: Demande, oeil: Vector3, poseFaite = false): void {
  if (d.expressions) Object.assign(b.fiche.expressions, d.expressions)
  if (d.sourcils && b.fiche.visage.sourcils) Object.assign(b.fiche.visage.sourcils, d.sourcils)
  if (!poseFaite) { b.mouvoir(0, d.pose ?? []); b.racine.updateMatrixWorld(true) }
  b.regarder(b.duMonde(oeil.clone()), d.pose?.length ? 0.5 : 0.8, b.fiche.cou.lacet, b.fiche.cou.haut, b.fiche.cou.bas)
  if (d.tete) { b.os.head.rotateX(d.tete[0]); b.os.head.rotateZ(d.tete[1]) }
  b.racine.updateMatrixWorld(true)
  b.exprimer(d.melange, { paupieres: 0, machoire: 0 })
  if (d.bas) for (const c of ['L', 'R']) {
    const h = b.fiche.charnieres['lidBas' + c]
    if (h) (b as unknown as { tourner: (n: string, a: Vector3, x: number, r: boolean) => void }).tourner('lidBas' + c, new Vector3(...h.axe), h.a * d.bas, true)
  }
  if (d.retouchesX && b.peau.morphTargetInfluences) b.peau.morphTargetInfluences.forEach((v, i, a) => { a[i] = v * d.retouchesX! })
  b.yeux(b.duMonde(oeil.clone()), 1)
  b.racine.updateMatrixWorld(true)
}

export interface DemandeScene extends Demande {
  /** scene/<def>.json, scene/<decor>.decor.json */
  def: string; decor?: string
  /** personnages ajoutés : [id, modele, x, z, lacet] */
  ajout?: [string, string, number, number, number][]
  /** le personnage qui joue l'émotion (id) ; nom = modèle à utiliser pour lui (essai E) */
  qui: string
  /** l'autre regarde qui */
  autres?: Record<string, Record<string, number>>
  /** caméra : décalage d'angle autour de qui (radians), recul (en tailles de tête), hauteur */
  angle?: number; recul?: number; haut?: number
  fond?: string
}

async function scene(d: DemandeScene): Promise<string> {
  R.renderer.setSize(480, 320, false); cam.aspect = 1.5; cam.fov = 30; cam.updateProjectionMatrix()
  const def = structuredClone(SCENES[`../scene/${d.def}.json`]) as DefTableau
  for (const p of def.personnages) if (p.id === d.qui) p.modele = d.nom
  for (const [id, modele, x, z, l] of d.ajout ?? []) def.personnages.push({ id, modele, en: [x, z], lacet: l })
  const decor = d.decor ? lireDecor(SCENES[`../scene/${d.decor}.decor.json`]).filter((x) => !x.scene) : []
  const D = ajouterDecor(def, decor)
  const T = await Tableau.monter(D, res)
  placerDecor(T, decor)
  await R.habiller(T, (c) => PNG['../modele/' + c] ?? PNG['../modele/' + c.split('/')[1].split('.')[0] + '/' + c.split('/')[1]])
  R.monde.background = new Color(d.fond ?? '#cfe3ee')
  for (const b of T.persos.values()) { b.mouvoir(0, b === T.persos.get(d.qui) ? d.pose ?? [] : []); b.poserPieds?.() }
  const b = T.persos.get(d.qui)!
  b.racine.updateMatrixWorld(true)
  const W = (v: Vector3) => b.racine.localToWorld(v.clone())
  const tete = W(b.position('head'))
  const rt = Math.max(0.08, new Box3().setFromObject(b.racine).max.y - tete.y)
  // Depuis la vue du lieu (scene/<decor>.lieu.json), resserrée sur le personnage.
  const vue = (SCENES[`../scene/${d.decor}.lieu.json`] as { vue?: number[] } | undefined)?.vue ?? [0, 1.5, 4, 0, 0.8, 0]
  const dir = new Vector3(vue[0] - vue[3], vue[1] - vue[4], vue[2] - vue[5]).normalize().applyAxisAngle(new Vector3(0, 1, 0), d.angle ?? 0)
  const vise = tete.clone().add(new Vector3(0, -rt * (d.haut ?? 0.6), 0))
  const pos = vise.clone().addScaledVector(dir, (d.recul ?? 9) * rt)
  cam.position.copy(pos); cam.lookAt(vise); cam.updateMatrixWorld(true)
  for (const [id, a] of T.persos) {
    if (id === d.qui) appliquer(a, d, cam.position, true)
    else { a.regarder(a.duMonde(tete.clone()), 0.8, a.fiche.cou.lacet, a.fiche.cou.haut, a.fiche.cou.bas); a.exprimer(d.autres?.[id] ?? {}, {}); a.yeux(a.duMonde(tete.clone()), 1); a.racine.updateMatrixWorld(true) }
  }
  const ajouts: Mesh[] = []
  const droite = new Vector3().setFromMatrixColumn(cam.matrixWorld, 0), hautC = new Vector3().setFromMatrixColumn(cam.matrixWorld, 1)
  const t2 = W(b.position('head'))
  for (const n of d.signes ?? []) {
    const S = SIGNES[n]; if (!S) continue
    const k = rt * 0.9
    const m = new Mesh(new PlaneGeometry(S.taille * k, S.taille * k), new MeshBasicMaterial({ map: S.tex(), transparent: true, depthTest: false }))
    const base = n === 'larme' ? W(b.position(b.fiche.yeux.R.os)) : t2
    m.position.copy(base).addScaledVector(droite, S.ou[0] * k).addScaledVector(hautC, S.ou[1] * k).addScaledVector(cam.position.clone().sub(base).normalize(), rt * 0.5)
    m.quaternion.copy(cam.quaternion); m.renderOrder = 10; R.monde.add(m); ajouts.push(m)
  }
  if (d.bouche && BOUCHES[d.bouche]) {
    const j = W(b.position('jaw')), w = rt * 0.55
    const m = new Mesh(new PlaneGeometry(w, w * 0.75), new MeshBasicMaterial({ map: dessin(256, 192, BOUCHES[d.bouche]), transparent: true, depthTest: false }))
    m.position.copy(j).addScaledVector(cam.position.clone().sub(j).normalize(), rt * 0.45).addScaledVector(hautC, -rt * 0.04)
    m.quaternion.copy(cam.quaternion); m.renderOrder = 10; R.monde.add(m); ajouts.push(m)
  }
  R.orbit.enabled = false
  R.renderer.render(R.monde, cam)
  const url = canvas.toDataURL('image/jpeg', 0.9)
  for (const m of ajouts) R.monde.remove(m)
  for (const o of [...R.monde.children]) if ((o as { isLight?: boolean }).isLight !== true) R.monde.remove(o)
  R.renderer.setSize(COTE, COTE, false); cam.aspect = 1; cam.fov = 24; cam.updateProjectionMatrix()
  return url
}

declare global { interface Window { image: (d: Demande) => Promise<string>; sceneEmotion: (d: DemandeScene) => Promise<string>; pret: boolean } }
window.image = image
window.sceneEmotion = scene
window.pret = true
