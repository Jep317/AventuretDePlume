// Les visages à vraie bouche (essai, 22/12) : Barnabé à la poste et Plume au quai, vivants, avec leur visage du jeu
// (bouche peinte, mâchoire à part) ou leur visage d'essai (fabrique/bouche.py : lèvres, intérieur, dents, langue).
// Des boutons changent de scène, de visage et d'émotion ; « Il parle », « De près », « Avec le corps ».
import { Box3, type Object3D, Color, Vector3 } from 'three'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { ajouter as ajouterDecor, animer as animerDecor, lire as lireDecor, placer as placerDecor, type Pose as PoseDecor } from './decor'
import { Personnage } from './personnage'
import { Vivant, vivre } from './vie'
import './page.css'

const GLB = import.meta.glob(['../modele/{plume,plumevrai,barnabe,barnabevrai,margot}/*.glb', '../modele/objets/{bateau_loutres,boulangerie,boulangerie_etal,boulangerie_rue,caisses,casier_tri,ile_reliefs,lettre,lettre_violette,poste,poste_bequille,poste_bottes,poste_bureau,poste_colis,poste_corbeille,poste_etageres,poste_fauteuil,poste_fenetre_battant,poste_globe,poste_plante,poste_sac,poste_suspension,poste_tabouret,quai,quai_ancre,quai_banc,quai_banc_capitaine,quai_barque,quai_bitte,quai_bouee,quai_bouee_eau,quai_bout,quai_cabane,quai_casier_homard,quai_corde,quai_filet_lettre,quai_ilot,quai_mer,quai_mouette_loin,quai_nuage,quai_panier_poissons,quai_phare,quai_pot_fleurs,quai_poteau,quai_reverbere,quai_rive,quai_route,quai_seau_canne,quai_tonneau,quai_voilier}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,plumevrai,barnabe,barnabevrai,margot}/*.png', '../modele/objets/{bateau_loutres,boulangerie,boulangerie_etal,boulangerie_rue,caisses,casier_tri,ile_reliefs,lettre,lettre_violette,poste,poste_bequille,poste_bottes,poste_bureau,poste_colis,poste_corbeille,poste_etageres,poste_fauteuil,poste_fenetre_battant,poste_globe,poste_plante,poste_sac,poste_suspension,poste_tabouret,quai,quai_ancre,quai_banc,quai_banc_capitaine,quai_barque,quai_bitte,quai_bouee,quai_bouee_eau,quai_bout,quai_cabane,quai_casier_homard,quai_corde,quai_filet_lettre,quai_ilot,quai_mer,quai_mouette_loin,quai_nuage,quai_panier_poissons,quai_phare,quai_pot_fleurs,quai_poteau,quai_reverbere,quai_rive,quai_route,quai_seau_canne,quai_tonneau,quai_voilier}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,plumevrai,barnabe,barnabevrai,margot}/*.json', '../modele/objets/{bateau_loutres,boulangerie,boulangerie_etal,boulangerie_rue,caisses,casier_tri,ile_reliefs,lettre,lettre_violette,poste,poste_bequille,poste_bottes,poste_bureau,poste_colis,poste_corbeille,poste_etageres,poste_fauteuil,poste_fenetre_battant,poste_globe,poste_plante,poste_sac,poste_suspension,poste_tabouret,quai,quai_ancre,quai_banc,quai_banc_capitaine,quai_barque,quai_bitte,quai_bouee,quai_bouee_eau,quai_bout,quai_cabane,quai_casier_homard,quai_corde,quai_filet_lettre,quai_ilot,quai_mer,quai_mouette_loin,quai_nuage,quai_panier_poissons,quai_phare,quai_pot_fleurs,quai_poteau,quai_reverbere,quai_rive,quai_route,quai_seau_canne,quai_tonneau,quai_voilier}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const SCENES = import.meta.glob(['../scene/{tri,arrivee}.json', '../scene/{poste,quai}.decor.json', '../scene/{poste,quai}.lieu.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => structuredClone(FICHES['../modele/' + c]) }
const png = (c: string) => PNG['../modele/' + c] ?? PNG['../modele/' + c.split('/')[1].split('.')[0] + '/' + c.split('/')[1]]

const EMOTIONS: Record<string, { nom: string; m: Record<string, number>; auj?: Record<string, number> }> = {
  calme: { nom: 'calme', m: { neutre: 1 }, auj: {} }, joie: { nom: 'joie', m: { content: 1 } }, ravi: { nom: 'grande joie', m: { ravi: 1 }, auj: { content: 1 } },
  tristesse: { nom: 'tristesse', m: { triste: 1 } }, surprise: { nom: 'surprise', m: { surpris: 1 } }, colere: { nom: 'colère', m: { fache: 1 } },
  peur: { nom: 'peur', m: { peur: 1 }, auj: { surpris: 0.8, triste: 0.5 } },
}
const POSE: Record<string, { pose?: string; u?: number; tete?: [number, number] }> = {
  calme: {}, joie: { tete: [-0.05, 0.08] }, ravi: { pose: 'joie', u: 0.45 }, tristesse: { pose: 'triste', u: 1, tete: [0.14, 0.12] },
  surprise: { pose: 'sursauter', u: 0.3, tete: [-0.12, 0] }, colere: { tete: [0.1, 0] }, peur: { pose: 'hausser', u: 0.45, tete: [0.06, 0.16] },
}
const POSE_ASSIS: Record<string, { tete?: [number, number] }> = { joie: { tete: [-0.05, 0.08] }, ravi: { tete: [-0.1, 0.1] }, tristesse: { tete: [0.22, 0.12] }, colere: { tete: [0.1, 0] }, surprise: { tete: [-0.12, 0] }, peur: { tete: [0.06, 0.16] } }
const VERSIONS = [
  { id: 'auj', nom: 'Aujourd\u2019hui', dit: 'Le visage du jeu aujourd\u2019hui : la bouche est un trait peint, la mâchoire un morceau à part.' },
  { id: 'vrai', nom: 'Vraie bouche', dit: 'Le visage d\u2019essai : des lèvres qui s\u2019étirent, un intérieur, des dents, une langue.' },
]
interface DefScene { presAngle?: number; id: string; nom: string; def: string; decor: string; qui: string; modele: string; ajout?: [string, string, number, number, number][]; angle: number; recul: number; assis?: boolean; bec?: boolean; fond: string }
const SC: DefScene[] = [
  { id: 'poste', nom: 'Barnabé à la poste', def: 'tri', decor: 'poste', qui: 'barnabe', modele: 'barnabe', angle: 0.6, presAngle: 0.45, recul: 6, assis: true, fond: '#e9d9be' },
  { id: 'quai', nom: 'Plume au quai', def: 'arrivee', decor: 'quai', qui: 'plume', modele: 'plume', angle: 0, recul: 5.5, bec: true, fond: '#cfe3ee' },
]

// ─── La page ───
const canvas = document.querySelector<HTMLCanvasElement>('#vue')!
const R = rendu(canvas, true)
const etat = { scene: 'poste', version: 'vrai', emotion: 'ravi', parle: false, pres: true, corps: false }
try { Object.assign(etat, JSON.parse(localStorage.getItem('visages') ?? '{}')) } catch { /* rien */ }
interface Monte { pres: number[]; T: Tableau; decor: PoseDecor[]; vies: Map<string, Vivant>; b: Personnage; rt: number; vue: number[] }
const cache = new Map<string, Monte>()
const racines = (T: Tableau): Object3D[] => [...T.persos.values(), ...T.meubles.values(), ...T.objets.values()].map((x) => x.racine)
let actuel: Monte | null = null

async function monter(s: DefScene, e: boolean): Promise<Monte> {
  const cle = s.id + (e ? 'V' : '')
  if (cache.has(cle)) return cache.get(cle)!
  const def = structuredClone(SCENES[`../scene/${s.def}.json`]) as DefTableau
  const modele = s.modele + (e ? 'vrai' : '')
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
  // De près : le visage tient dans le haut de l'écran, au-dessus des boutons.
  const dir2 = dir.clone().applyAxisAngle(new Vector3(0, 1, 0), s.presAngle ?? 0)
  const v2 = tete.clone().add(new Vector3(0, -rt * 0.55, 0)), p2 = v2.clone().addScaledVector(dir2, s.recul * rt * 1.0 * (innerWidth < innerHeight ? 1.5 : 1))
  for (const o of racines(T)) o.visible = false
  const m: Monte = { pres: [p2.x, p2.y, p2.z, v2.x, v2.y, v2.z], T, decor: poses, vies, b, rt, vue: [pos.x, pos.y, pos.z, vise.x, vise.y, vise.z] }
  cache.set(cle, m)
  return m
}

let humeur: Record<string, number> = {}
let poseU = 0, poseNom = '', tete: [number, number] = [0, 0]

let jeton = 0, vueFaite = ''
async function choisir(): Promise<void> {
  const j = ++jeton
  localStorage.setItem('visages', JSON.stringify(etat))
  const s = SC.find((x) => x.id === etat.scene)!
  const v = etat.version
  document.querySelector('#attente')!.removeAttribute('hidden')
  const m = await monter(s, v === 'vrai')
  if (j !== jeton) return
  document.querySelector('#attente')!.setAttribute('hidden', '')
  if (actuel !== m) {
    if (actuel) for (const o of racines(actuel.T)) o.visible = false
    for (const o of racines(m.T)) { o.visible = true; if (!o.parent) R.monde.add(o) }
    R.monde.background = new Color(s.fond)
    actuel = m
    vueFaite = ''
  }
  const cv = (etat.pres ? 'p' : 'l') + s.id + v
  if (vueFaite[0] !== cv[0] || !vueFaite) { R.cadrer(etat.pres ? m.pres : m.vue); vueFaite = cv }
  const b = m.b
  const P = s.assis ? (POSE_ASSIS[etat.emotion] ?? {}) : POSE[etat.emotion]
  const E = EMOTIONS[etat.emotion]
  cibles = { humeur: v === 'vrai' ? E.m : E.auj ?? E.m, pose: etat.corps && !s.assis ? (P as { pose?: string }).pose ?? '' : '', u: etat.corps ? (P as { u?: number }).u ?? 0 : 0, tete: etat.corps ? P.tete ?? [0, 0] : [0, 0] }
  document.querySelector('#dit')!.textContent = VERSIONS.find((x) => x.id === v)!.dit
  for (const el of Array.from(document.querySelectorAll<HTMLButtonElement>("button[data-k]"))) el.setAttribute('aria-pressed', String((etat as unknown as Record<string, unknown>)[el.dataset.k!] === el.dataset.v))
  ;(document.querySelector('#parle') as HTMLButtonElement).setAttribute('aria-pressed', String(etat.parle))
  ;(document.querySelector('#pres') as HTMLButtonElement).setAttribute('aria-pressed', String(etat.pres))
  ;(document.querySelector('#corps') as HTMLButtonElement).setAttribute('aria-pressed', String(etat.corps))
}
let cibles = { humeur: {} as Record<string, number>, pose: '', u: 0, tete: [0, 0] as [number, number] }

// Les boutons.
const barre = document.querySelector('#barre')!
const ligne = (k: string, liste: { id: string; nom: string }[]) => `<div class="l">${liste.map((x) => `<button data-k="${k}" data-v="${x.id}">${x.nom}</button>`).join('')}</div>`
barre.innerHTML = ligne('scene', SC) + ligne('version', VERSIONS) + ligne('emotion', Object.entries(EMOTIONS).map(([id, e]) => ({ id, nom: e.nom }))) + '<div class="l"><button id="parle">Il parle</button><button id="pres">De près</button><button id="corps">Avec le corps</button><span id="dit"></span></div>'
barre.addEventListener('click', (ev) => {
  const t = (ev.target as HTMLElement).closest('button')
  if (!t) return
  if (t.id === 'parle') etat.parle = !etat.parle
  else if (t.id === 'pres') etat.pres = !etat.pres
  else if (t.id === 'corps') etat.corps = !etat.corps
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
  const cam = R.camera.position
  const tb = b.versMonde(b.position('head'))
  for (const [id, p] of m.T.persos) {
    const vie = m.vies.get(id)!
    const moi = p === b
    const bouche = moi && etat.parle ? Personnage.parole(horloge, p.fiche.parole?.rythme) : 0
    vivre(p, vie, { t: horloge, plus: moi && poseNom ? [{ nom: poseNom, u: poseU }] : [], regard: moi ? cam.clone() : tb, humeur: moi ? humeur : {}, bouche })
  }
  if (tete[0] || tete[1]) { b.os.head.rotateX(tete[0]); b.os.head.rotateZ(tete[1]) }
  b.racine.updateMatrixWorld(true)
  animerDecor(m.decor, horloge)
  R.orbit.update()
  R.renderer.render(R.monde, R.camera)
})
void choisir()
;(window as unknown as { pret: boolean }).pret = true
