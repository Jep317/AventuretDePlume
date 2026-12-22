// Les émotions en jeu (essai, 22/12) : trois vraies scènes de l'aventure, vivantes (respiration, clins d'œil, regard,
// parole), et des boutons pour changer de version (aujourd'hui, A à E) et d'émotion. Pour que Jérémie choisisse en
// voyant bouger, pas seulement sur des photos. Réutilise vivre() et les réglages d'essai de src/emotions.ts.
import { Box3, CanvasTexture, type Object3D, Color, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { ajouter as ajouterDecor, animer as animerDecor, lire as lireDecor, placer as placerDecor, type Pose as PoseDecor } from './decor'
import { Personnage } from './personnage'
import { Vivant, vivre } from './vie'
import './page.css'

const GLB = import.meta.glob(['../modele/{plume,plumebas,barnabe,barnabebas,margot,rosalie}/*.glb', '../modele/objets/{bateau_loutres,boulangerie,boulangerie_etal,boulangerie_rue,caisses,casier_tri,ile_reliefs,lettre,lettre_violette,poste,poste_bequille,poste_bottes,poste_bureau,poste_colis,poste_corbeille,poste_etageres,poste_fauteuil,poste_fenetre_battant,poste_globe,poste_plante,poste_sac,poste_suspension,poste_tabouret,quai,quai_ancre,quai_banc,quai_banc_capitaine,quai_barque,quai_bitte,quai_bouee,quai_bouee_eau,quai_bout,quai_cabane,quai_casier_homard,quai_corde,quai_filet_lettre,quai_ilot,quai_mer,quai_mouette_loin,quai_nuage,quai_panier_poissons,quai_phare,quai_pot_fleurs,quai_poteau,quai_reverbere,quai_rive,quai_route,quai_seau_canne,quai_tonneau,quai_voilier}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,plumebas,barnabe,barnabebas,margot,rosalie}/*.png', '../modele/objets/{bateau_loutres,boulangerie,boulangerie_etal,boulangerie_rue,caisses,casier_tri,ile_reliefs,lettre,lettre_violette,poste,poste_bequille,poste_bottes,poste_bureau,poste_colis,poste_corbeille,poste_etageres,poste_fauteuil,poste_fenetre_battant,poste_globe,poste_plante,poste_sac,poste_suspension,poste_tabouret,quai,quai_ancre,quai_banc,quai_banc_capitaine,quai_barque,quai_bitte,quai_bouee,quai_bouee_eau,quai_bout,quai_cabane,quai_casier_homard,quai_corde,quai_filet_lettre,quai_ilot,quai_mer,quai_mouette_loin,quai_nuage,quai_panier_poissons,quai_phare,quai_pot_fleurs,quai_poteau,quai_reverbere,quai_rive,quai_route,quai_seau_canne,quai_tonneau,quai_voilier}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,plumebas,barnabe,barnabebas,margot,rosalie}/*.json', '../modele/objets/{bateau_loutres,boulangerie,boulangerie_etal,boulangerie_rue,caisses,casier_tri,ile_reliefs,lettre,lettre_violette,poste,poste_bequille,poste_bottes,poste_bureau,poste_colis,poste_corbeille,poste_etageres,poste_fauteuil,poste_fenetre_battant,poste_globe,poste_plante,poste_sac,poste_suspension,poste_tabouret,quai,quai_ancre,quai_banc,quai_banc_capitaine,quai_barque,quai_bitte,quai_bouee,quai_bouee_eau,quai_bout,quai_cabane,quai_casier_homard,quai_corde,quai_filet_lettre,quai_ilot,quai_mer,quai_mouette_loin,quai_nuage,quai_panier_poissons,quai_phare,quai_pot_fleurs,quai_poteau,quai_reverbere,quai_rive,quai_route,quai_seau_canne,quai_tonneau,quai_voilier}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const SCENES = import.meta.glob(['../scene/{tri,arrivee,boulangerie}.json', '../scene/{poste,quai,boulangerie}.decor.json', '../scene/{poste,quai,boulangerie}.lieu.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => structuredClone(FICHES['../modele/' + c]) }
const png = (c: string) => PNG['../modele/' + c] ?? PNG['../modele/' + c.split('/')[1].split('.')[0] + '/' + c.split('/')[1]]

type Expr = { retouches?: Record<string, number>; sourcils?: [number, number]; paupieres?: number; machoire?: number }
const FORT: Record<string, Expr> = {
  content: { retouches: { sourire: 1 }, sourcils: [0.6, -0.2], paupieres: 0.35, machoire: 0.3 },
  triste: { retouches: { moue: 1 }, sourcils: [0.4, 1.0], paupieres: 0.4 },
  surpris: { sourcils: [1, 0], paupieres: -0.6, machoire: 0.9 },
  fache: { retouches: { moue: 0.7 }, sourcils: [-1, -1], paupieres: 0.3, machoire: 0.05 },
}
const FORT_E: Record<string, Expr> = { ...FORT, content: { ...FORT.content, paupieres: 0.05 } }
const EMOTIONS: Record<string, { nom: string; m: Record<string, number> }> = {
  calme: { nom: 'calme', m: {} }, joie: { nom: 'joie', m: { content: 1 } }, tristesse: { nom: 'tristesse', m: { triste: 1 } },
  surprise: { nom: 'surprise', m: { surpris: 1 } }, colere: { nom: 'colère', m: { fache: 1 } }, peur: { nom: 'peur', m: { surpris: 0.8, triste: 0.5 } },
}
const POSE: Record<string, { pose?: string; u?: number; tete?: [number, number] }> = {
  calme: {}, joie: { pose: 'joie', u: 0.45 }, tristesse: { pose: 'triste', u: 1, tete: [0.14, 0.12] },
  surprise: { pose: 'sursauter', u: 0.3, tete: [-0.12, 0] }, colere: { tete: [0.1, 0] }, peur: { pose: 'hausser', u: 0.45, tete: [0.06, 0.16] },
}
const POSE_ASSIS: Record<string, { tete?: [number, number] }> = { joie: { tete: [-0.1, 0.1] }, tristesse: { tete: [0.22, 0.12] }, colere: { tete: [0.1, 0] }, surprise: { tete: [-0.12, 0] }, peur: { tete: [0.06, 0.16] } }
const BAS: Record<string, number> = { calme: 0, joie: 0.55, tristesse: 0.1, surprise: 0, colere: 0.35, peur: 0 }
const VERSIONS = [
  { id: 'auj', nom: 'Aujourd\u2019hui', dit: 'Le visage tel qu\u2019il est dans le jeu aujourd\u2019hui.' },
  { id: 'A', nom: 'A plus fort', dit: 'Les mêmes réglages du visage, poussés plus loin (sourcils, bouche, paupières).' },
  { id: 'B', nom: 'B + corps', dit: 'A, plus une pose du corps : bras levés, tête basse, sursaut, épaules haussées.' },
  { id: 'C', nom: 'C + signes', dit: 'B, plus des signes de bande dessinée : étoiles, larme, croix de colère, gouttes de peur.' },
  { id: 'D', nom: 'D + bouche dessinée', dit: 'B, plus une bouche dessinée qui change (pas possible sur un bec).' },
  { id: 'E', nom: 'E + paupière du bas', dit: 'B, plus une paupière du bas qui monte quand on sourit (Plume et Barnabé seulement).' },
]
interface DefScene { id: string; nom: string; def: string; decor: string; qui: string; modele: string; ajout?: [string, string, number, number, number][]; angle: number; recul: number; assis?: boolean; bec?: boolean; fond: string }
const SC: DefScene[] = [
  { id: 'poste', nom: 'Barnabé à la poste', def: 'tri', decor: 'poste', qui: 'barnabe', modele: 'barnabe', angle: 0.6, recul: 6, assis: true, fond: '#e9d9be' },
  { id: 'quai', nom: 'Plume au quai', def: 'arrivee', decor: 'quai', qui: 'plume', modele: 'plume', angle: 0, recul: 5.5, bec: true, fond: '#cfe3ee' },
  { id: 'boulangerie', nom: 'Rosalie à la boulangerie', def: 'boulangerie', decor: 'boulangerie', qui: 'rosalie', modele: 'rosalie', ajout: [['rosalie', 'rosalie', -1.23, 0.19, 0.94]], angle: -0.35, recul: 5.5, fond: '#cfe3ee' },
]

// ─── Signes et bouches dessinés (comme dans src/emotions.ts) ───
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
const SIGNES: Record<string, { tex: CanvasTexture; ou: [number, number]; taille: number; larme?: boolean }> = {
  tristesse: { tex: dessin(64, 96, (c) => goutte(c, 32, 64, 22, '#8fd0ff')), ou: [-0.05, -0.22], taille: 0.16, larme: true },
  peur: { tex: dessin(128, 128, (c) => { goutte(c, 40, 70, 18, '#bfe6ff'); goutte(c, 88, 100, 13, '#bfe6ff') }), ou: [-0.75, 0.55], taille: 0.4 },
  colere: { tex: dessin(128, 128, (c) => { c.strokeStyle = '#d8262e'; c.lineWidth = 13; for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { c.beginPath(); c.moveTo(64 + a * 14, 64 + b * 48); c.quadraticCurveTo(64 + a * 14, 64 + b * 14, 64 + a * 48, 64 + b * 14); c.stroke() } }), ou: [0.75, 0.6], taille: 0.38 },
  joie: { tex: dessin(128, 128, (c) => { const e = (x: number, y: number, r: number) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, k = i % 2 ? 0.35 : 1; c.lineTo(x + Math.sin(a) * r * k, y - Math.cos(a) * r * k) } c.closePath(); c.fillStyle = '#ffd23a'; c.fill(); c.strokeStyle = '#c98a00'; c.lineWidth = 3; c.stroke() }; e(40, 50, 30); e(96, 92, 20) }), ou: [0.8, 0.5], taille: 0.4 },
  surprise: { tex: dessin(128, 128, (c) => { c.strokeStyle = '#3a2a1a'; c.lineWidth = 9; for (const a of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(64 + Math.sin(a) * 30, 110 - Math.cos(a) * 30); c.lineTo(64 + Math.sin(a) * 60, 110 - Math.cos(a) * 60); c.stroke() } }), ou: [0, 0.85], taille: 0.5 },
}
const B_ = (f: (c: CanvasRenderingContext2D) => void) => dessin(256, 192, f)
const BOUCHES: Record<string, CanvasTexture> = {
  calme: B_((c) => { c.strokeStyle = '#3a1f14'; c.lineWidth = 10; c.beginPath(); c.arc(128, 40, 70, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke() }),
  joie: B_((c) => { const p = () => { c.beginPath(); c.moveTo(48, 50); c.quadraticCurveTo(128, 50, 208, 50); c.quadraticCurveTo(200, 170, 128, 170); c.quadraticCurveTo(56, 170, 48, 50) }; p(); c.fillStyle = '#5a1a1a'; c.fill(); c.beginPath(); c.ellipse(128, 145, 45, 22, 0, 0, Math.PI * 2); c.fillStyle = '#e56b7a'; c.fill(); c.fillStyle = 'white'; c.fillRect(70, 50, 116, 18); p(); c.strokeStyle = '#3a1f14'; c.lineWidth = 8; c.stroke() }),
  tristesse: B_((c) => { c.strokeStyle = '#3a1f14'; c.lineWidth = 10; c.beginPath(); c.arc(128, 170, 70, 1.3 * Math.PI, 1.7 * Math.PI); c.stroke() }),
  colere: B_((c) => { c.strokeStyle = '#3a1f14'; c.lineWidth = 11; c.beginPath(); c.moveTo(70, 110); c.quadraticCurveTo(100, 90, 128, 100); c.quadraticCurveTo(156, 90, 186, 110); c.stroke() }),
  surprise: B_((c) => { c.beginPath(); c.ellipse(128, 105, 32, 44, 0, 0, Math.PI * 2); c.fillStyle = '#5a1a1a'; c.fill(); c.strokeStyle = '#3a1f14'; c.lineWidth = 8; c.stroke() }),
  peur: B_((c) => { const z = () => { c.beginPath(); c.moveTo(60, 110); for (let i = 0; i <= 8; i++) c.lineTo(60 + i * 17, 100 + (i % 2 ? -12 : 12)) }; z(); c.lineTo(196, 140); c.lineTo(60, 140); c.closePath(); c.fillStyle = '#5a1a1a'; c.fill(); z(); c.strokeStyle = '#3a1f14'; c.lineWidth = 7; c.stroke() }),
}

// ─── La page ───
const canvas = document.querySelector<HTMLCanvasElement>('#vue')!
const R = rendu(canvas, true)
const etat = { scene: 'quai', version: 'B', emotion: 'joie', parle: false, pres: false }
try { Object.assign(etat, JSON.parse(localStorage.getItem('emotions-jeu') ?? '{}')) } catch { /* rien */ }
interface Monte { pres: number[]; T: Tableau; decor: PoseDecor[]; vies: Map<string, Vivant>; b: Personnage; rt: number; vue: number[]; signe: Mesh; bouche: Mesh }
const cache = new Map<string, Monte>()
const racines = (T: Tableau): Object3D[] => [...T.persos.values(), ...T.meubles.values(), ...T.objets.values()].map((x) => x.racine)
let actuel: Monte | null = null

async function monter(s: DefScene, e: boolean): Promise<Monte> {
  const cle = s.id + (e ? 'E' : '')
  if (cache.has(cle)) return cache.get(cle)!
  const def = structuredClone(SCENES[`../scene/${s.def}.json`]) as DefTableau
  const modele = s.modele + (e ? 'bas' : '')
  for (const p of def.personnages) if (p.id === s.qui) p.modele = modele
  for (const [id, m, x, z, l] of s.ajout ?? []) def.personnages.push({ id, modele: id === s.qui ? modele : m, en: [x, z], lacet: l })
  const decor = lireDecor(SCENES[`../scene/${s.decor}.decor.json`]).filter((x) => !x.scene)
  const T = await Tableau.monter(ajouterDecor(def, decor), res)
  const poses = placerDecor(T, decor)
  await R.habiller(T, png)
  const vies = new Map<string, Vivant>()
  let g = 3
  for (const [id, p] of T.persos) vies.set(id, new Vivant(p, { graine: g++, calme: 9 }))
  const b = T.persos.get(s.qui)!
  b.mouvoir(0); b.poserPieds(); b.racine.updateMatrixWorld(true)
  const tete = b.versMonde(b.position('head'))
  const haut = new Box3().setFromObject(b.racine).max.y
  const rt = Math.max(0.08, haut - tete.y)
  const lieu = (SCENES[`../scene/${s.decor}.lieu.json`] as { vue?: number[] }).vue!
  const dir = new Vector3(lieu[0] - lieu[3], lieu[1] - lieu[4], lieu[2] - lieu[5]).normalize().applyAxisAngle(new Vector3(0, 1, 0), s.angle)
  const vise = tete.clone().add(new Vector3(0, -rt * 1.0, 0))
  const pos = vise.clone().addScaledVector(dir, s.recul * rt * 1.7 * (innerWidth < innerHeight ? 1.5 : 1))
  const v2 = tete.clone().add(new Vector3(0, -rt * 0.7, 0)), p2 = v2.clone().addScaledVector(dir, s.recul * rt * 0.75 * (innerWidth < innerHeight ? 1.5 : 1))
  const signe = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true, depthTest: false }))
  const bouche = new Mesh(new PlaneGeometry(1, 0.75), new MeshBasicMaterial({ transparent: true, depthTest: false }))
  signe.renderOrder = bouche.renderOrder = 10
  for (const o of racines(T)) o.visible = false
  const m: Monte = { pres: [p2.x, p2.y, p2.z, v2.x, v2.y, v2.z], T, decor: poses, vies, b, rt, vue: [pos.x, pos.y, pos.z, vise.x, vise.y, vise.z], signe, bouche }
  cache.set(cle, m)
  return m
}

let humeur: Record<string, number> = {}
let poseU = 0, poseNom = '', tete: [number, number] = [0, 0], bas = 0
const expressionsDe = new Map<Personnage, Record<string, Expr>>()
const sourcilsDe = new Map<Personnage, { haut: number; penche: number }>()

let jeton = 0, vueFaite = ''
async function choisir(): Promise<void> {
  const j = ++jeton
  localStorage.setItem('emotions-jeu', JSON.stringify(etat))
  const s = SC.find((x) => x.id === etat.scene)!
  let v = etat.version
  if (v === 'D' && s.bec) v = 'B'
  if (v === 'E' && !['plume', 'barnabe'].includes(s.modele)) v = 'B'
  document.querySelector('#attente')!.removeAttribute('hidden')
  const m = await monter(s, v === 'E')
  if (j !== jeton) return
  document.querySelector('#attente')!.setAttribute('hidden', '')
  if (actuel !== m) {
    if (actuel) for (const o of racines(actuel.T)) o.visible = false
    for (const o of racines(m.T)) { o.visible = true; if (!o.parent) R.monde.add(o) }
    R.monde.add(m.signe, m.bouche)
    R.monde.background = new Color(s.fond)
    actuel = m
    vueFaite = ''
  }
  const cv = (etat.pres ? 'p' : 'l') + s.id + v
  if (vueFaite[0] !== cv[0] || !vueFaite) { R.cadrer(etat.pres ? m.pres : m.vue); vueFaite = cv }
  const b = m.b
  if (!expressionsDe.has(b)) { expressionsDe.set(b, structuredClone(b.fiche.expressions)); sourcilsDe.set(b, { ...b.fiche.visage.sourcils! }) }
  const fort = v !== 'auj'
  b.fiche.expressions = { ...expressionsDe.get(b)!, ...(fort ? (v === 'E' ? FORT_E : FORT) : {}) }
  Object.assign(b.fiche.visage.sourcils!, fort ? { haut: 0.05, penche: 0.75 } : sourcilsDe.get(b))
  const corps = ['B', 'C', 'D', 'E'].includes(v)
  const P = s.assis ? (POSE_ASSIS[etat.emotion] ?? {}) : POSE[etat.emotion]
  cibles = { humeur: EMOTIONS[etat.emotion].m, pose: corps && !s.assis ? (P as { pose?: string }).pose ?? '' : '', u: corps ? (P as { u?: number }).u ?? 0 : 0, tete: corps ? P.tete ?? [0, 0] : [0, 0], bas: v === 'E' ? BAS[etat.emotion] : 0, fort }
  const S = SIGNES[etat.emotion]
  m.signe.visible = v === 'C' && !!S
  if (S) { (m.signe.material as MeshBasicMaterial).map = S.tex; (m.signe.material as MeshBasicMaterial).needsUpdate = true }
  m.bouche.visible = v === 'D'
  ;(m.bouche.material as MeshBasicMaterial).map = BOUCHES[etat.emotion]; (m.bouche.material as MeshBasicMaterial).needsUpdate = true
  document.querySelector('#dit')!.textContent = VERSIONS.find((x) => x.id === v)!.dit + (v !== etat.version ? ' (la version choisie n\u2019existe pas ici)' : '')
  for (const el of Array.from(document.querySelectorAll<HTMLButtonElement>("button[data-k]"))) el.setAttribute('aria-pressed', String((etat as unknown as Record<string, unknown>)[el.dataset.k!] === el.dataset.v))
  ;(document.querySelector('#parle') as HTMLButtonElement).setAttribute('aria-pressed', String(etat.parle))
  ;(document.querySelector('#pres') as HTMLButtonElement).setAttribute('aria-pressed', String(etat.pres))
}
let cibles = { humeur: {} as Record<string, number>, pose: '', u: 0, tete: [0, 0] as [number, number], bas: 0, fort: false }

// Les boutons.
const barre = document.querySelector('#barre')!
const ligne = (k: string, liste: { id: string; nom: string }[]) => `<div class="l">${liste.map((x) => `<button data-k="${k}" data-v="${x.id}">${x.nom}</button>`).join('')}</div>`
barre.innerHTML = ligne('scene', SC) + ligne('version', VERSIONS) + ligne('emotion', Object.entries(EMOTIONS).map(([id, e]) => ({ id, nom: e.nom }))) + '<div class="l"><button id="parle">Il parle</button><button id="pres">De près</button><span id="dit"></span></div>'
barre.addEventListener('click', (ev) => {
  const t = (ev.target as HTMLElement).closest('button')
  if (!t) return
  if (t.id === 'parle') etat.parle = !etat.parle
  else if (t.id === 'pres') etat.pres = !etat.pres
  else (etat as unknown as Record<string, string>)[t.dataset.k!] = t.dataset.v!
  void choisir()
})
addEventListener('keydown', (e) => {
  const L = Object.keys(EMOTIONS), i = L.indexOf(etat.emotion)
  if (e.key === 'ArrowRight') etat.emotion = L[(i + 1) % L.length]
  else if (e.key === 'ArrowLeft') etat.emotion = L[(i + L.length - 1) % L.length]
  else return
  void choisir()
})

const lisse = (a: number, b: number, dt: number) => a + (b - a) * Math.min(1, dt * 6)
let avant = performance.now() / 1000, horloge = 0
R.renderer.setAnimationLoop(() => {
  const now = performance.now() / 1000, dt = Math.min(0.1, now - avant)
  avant = now; horloge += dt
  if (!actuel) return
  const m = actuel, b = m.b
  // Humeur, pose, tête, paupière du bas : glissent vers leur cible.
  const noms = new Set([...Object.keys(humeur), ...Object.keys(cibles.humeur)])
  for (const n of noms) humeur[n] = lisse(humeur[n] ?? 0, cibles.humeur[n] ?? 0, dt)
  if (cibles.pose !== poseNom) { poseU = lisse(poseU, 0, dt * 1.5); if (poseU < 0.02) { poseNom = cibles.pose; poseU = 0 } }
  else poseU = lisse(poseU, cibles.u, dt * 1.2)
  tete = [lisse(tete[0], cibles.tete[0], dt), lisse(tete[1], cibles.tete[1], dt)]
  bas = lisse(bas, cibles.bas, dt)
  const cam = R.camera.position
  const tb = b.versMonde(b.position('head'))
  for (const [id, p] of m.T.persos) {
    const vie = m.vies.get(id)!
    const moi = p === b
    const bouche = moi && etat.parle ? Personnage.parole(horloge, p.fiche.parole?.rythme) : 0
    vivre(p, vie, { t: horloge, plus: moi && poseNom ? [{ nom: poseNom, u: poseU }] : [], regard: moi ? cam.clone() : tb, humeur: moi ? humeur : {}, bouche })
  }
  if (tete[0] || tete[1]) { b.os.head.rotateX(tete[0]); b.os.head.rotateZ(tete[1]) }
  if (bas > 0.01) for (const c of ['L', 'R']) {
    const h = b.fiche.charnieres['lidBas' + c]
    if (h) (b as unknown as { tourner: (n: string, a: Vector3, x: number, r: boolean) => void }).tourner('lidBas' + c, new Vector3(...h.axe), h.a * bas, true)
  }
  if (cibles.fort && b.peau.morphTargetInfluences) b.peau.morphTargetInfluences.forEach((x, i, a) => { a[i] = x * 2.5 })
  b.racine.updateMatrixWorld(true)
  animerDecor(m.decor, horloge)
  // Signe et bouche dessinés, face à la caméra.
  const q = R.camera.quaternion, droite = new Vector3(1, 0, 0).applyQuaternion(q), haut = new Vector3(0, 1, 0).applyQuaternion(q)
  const vers = (p: Vector3) => cam.clone().sub(p).normalize()
  const S = SIGNES[etat.emotion]
  if (m.signe.visible && S) {
    const k = m.rt * 0.9, base = S.larme ? b.versMonde(b.position(b.fiche.yeux.R.os)) : b.versMonde(b.position('head'))
    const s = S.taille * k * (1 + 0.06 * Math.sin(horloge * 5))
    m.signe.scale.set(s, s, 1)
    m.signe.position.copy(base).addScaledVector(droite, S.ou[0] * k).addScaledVector(haut, S.ou[1] * k + (S.larme ? -((horloge * 0.04) % (m.rt * 0.25)) : 0)).addScaledVector(vers(base), m.rt * 0.5)
    m.signe.quaternion.copy(q)
  }
  if (m.bouche.visible) {
    const j = b.versMonde(b.position('jaw')), w = m.rt * 0.55
    const o = etat.parle ? 1 + 0.35 * Personnage.parole(horloge, b.fiche.parole?.rythme) : 1
    m.bouche.scale.set(w, w * o, 1)
    m.bouche.position.copy(j).addScaledVector(vers(j), m.rt * 0.45).addScaledVector(haut, -m.rt * 0.04)
    m.bouche.quaternion.copy(q)
  }
  R.orbit.update()
  R.renderer.render(R.monde, R.camera)
})
void choisir()
;(window as unknown as { pret: boolean }).pret = true
