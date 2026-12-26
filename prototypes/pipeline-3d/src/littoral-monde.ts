// Les deux lieux du bord de mer de la solution E (lot RP de la rive est, 21/12) : le ponton du port (port.ponton) et la
// crique de la plage est (foret.plage-est). Montés chacun dans un groupe, comme les lieux du pont (hutte-monde.ts) :
// la page du décor (ponton.ts) les montre l'un ou l'autre ; la page jouable (lot JE) les reprendra telle quelle.
// Ce qui est commun aux deux : le relief (littoral-relief.ts), la mer qui monte et descend (eau.ts : Maree, flotter),
// le bateau des loutres et ce qui flotte (posés sur le sable à marée basse), ce qui est posé sur le terrain, les arbres.
import { annexes } from './annexes'
import { separerArbres, varier } from './arbres'
import { Group, Vector3, type Object3D } from 'three'
import { Aiguilles } from './aiguilles'
import { ajouter, animer, lire, placer, type Pose } from './decor'
import { lireFarces, monterFarces, type Farces } from './farces'
import { Eau, Maree, flotter } from './eau'
import { BOIS, cheminPlage, cotePlage, EAU_HAUTE, hauteurPlage, hauteurPonton, MAREE, PONTON, surCheminPlage, teintePlage, teintePonton, terreDeLaPlage, cotePonton } from './littoral-relief'
import { nature as details } from './details'
import { cheminDoux } from './chemins'
import { hexton, ton } from './matieres'
import { bosquet, rochers, semer, surMaillage, terrain, touffes, type Hauteur } from './relief'
import type { Rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import decorPonton from '../scene/ponton.decor.json'
import scenePonton from '../scene/ponton.json'
import decorPlage from '../scene/plage.decor.json'
import scenePlage from '../scene/plage.json'

export const maree = new Maree(MAREE)

export interface MondeLittoral {
  T: Tableau
  groupe: Group
  poses: Pose[]
  hauteur: Hauteur
  /** Les places des personnages (monde, x z, lacet) : plume, ondine, perle… */
  places: Record<string, { en: [number, number]; lacet: number }>
  /** Le niveau de la mer (m) : la page le règle d'après l'heure (maree.niveau). */
  niveau: number
  /** Le bateau des loutres est-il posé sur le sable ? */
  bateauPose: boolean
  cachables: Object3D[]
  /** La mer du lieu (pour la météo commune : meteo.agiter). */
  eaux: Eau[]
  /** Le vent sur le décor (0 à 1 ; la page y met meteo.souffle) : ce qui flotte tangue plus, ce qui pend se balance. */
  agite: number
  /** Les farces au toucher du lieu (lot F4 ; déclarées dans son fichier de décor) : la page les touche après la
   *  navigation, sous son verrou (src/farces.ts). */
  farces: Farces
  image(t: number): void
}

export interface MondePonton extends MondeLittoral { panneau: Objet; horloge: Objet; aiguilles: Aiguilles }
interface MondePlage extends MondeLittoral {
  /** Le bateau à la crique : `la` (amarré), `vide` (pas de bateau), `accoste` (il arrive du large, depuis `depuis`),
   *  `echoue` (le matin après la tempête, s'il a dérivé du port : couché sur le sable en haut de la plage, lot TQ). */
  bateau: { etat: 'la' | 'vide' | 'accoste' | 'echoue'; depuis: number }
}

/** `sansPlume` : la page a déjà la sienne, qui va de lieu en lieu (tournee.ts). */
type Plus = Partial<Pick<DefTableau, 'meubles' | 'objets' | 'personnages'>> & { sansPlume?: boolean
  /** À la place de l'horloge, la pancarte « Prochain départ », un cadran en carton (bateau.ts). */
  pancarte?: boolean }

/** Ce qui est commun aux deux lieux : monter le tableau et son décor dans un groupe, le terrain, la mer, ce qui flotte. */
async function monter(R: Rendu, res: Ressources, png: (c: string) => string, scene: unknown, decorJson: unknown, plus: Plus, h: Hauteur, teinte: Parameters<typeof terrain>[1], zone: [number, number, number, number], mer: [Vector3, Vector3], chemin?: (x: number, z: number) => boolean) {
  const DECOR = lire(decorJson)
  const base = scene as unknown as DefTableau
  const def = ajouter({ ...base, meubles: [...base.meubles, ...(plus.meubles ?? [])], objets: [...base.objets, ...(plus.objets ?? [])], personnages: [...base.personnages.filter((p) => !plus.sansPlume || p.id !== 'plume'), ...(plus.personnages ?? [])] }, DECOR)
  const avant = new Set(R.monde.children)
  const T = await Tableau.monter(def, res)
  const poses = placer(T, DECOR)
  await R.habiller(T, png)
  // ce qui est posé sur le terrain : à la hauteur du sol
  for (const p of poses) if (p.d.terrain) { p.y = h(...p.d.en) + (p.d.y ?? 0); p.o.position.y = p.y }
  // les rochers du large (phare, îlots) : un socle de roche posé sur le fond, que la marée basse découvre
  // (rochers() pose le centre à hauteur + r/4, et un rocher monte d'environ 3r/4 : le haut du socle reste 10 cm sous la pleine mer)
  for (const d of DECOR) if (d.socle) R.monde.add(rochers([[d.en[0], d.en[1], d.socle]], () => EAU_HAUTE - 0.1 - d.socle!, hexton('pierre', 1.8)))
  // le terrain, de près et au loin
  const [x0, x1, z0, z1] = zone
  const PRES = { x0, x1, z0, z1, pas: 0.4 }, pres = terrain(h, teinte, PRES)
  R.monde.add(chemin ? cheminDoux(pres, chemin, [ton('terre', 2.2), ton('terre', 2.6)], PRES) : pres)
  R.monde.add(terrain(h, teinte, { x0: -320, x1: 320, z0: -320, z1: 320, pas: 5, trou: [x0 + 1, x1 - 1, z0 + 1, z1 - 1] }))
  // la mer : une seule nappe, très large, qui monte et descend d'un bloc
  const nappe = new Eau(mer, { largeur: 900, vitesse: 0.08, motif: 1.8, couleur: '#4A93B8', clair: '#A9D6E8', opacite: 0.9 })
  R.monde.add(nappe.mesh)
  const groupe = new Group()
  for (const o of [...R.monde.children]) if (!avant.has(o)) groupe.add(o)
  R.monde.add(groupe)
  // les farces au toucher (lot F4) : montées quand tout est posé (le terrain a levé ce qui est dessus)
  const farces = monterFarces((id) => T.meubles.get(id), groupe, lireFarces(decorJson))
  return { T, poses, groupe, nappe, DECOR, farces }
}

/** Plante des copies d'un modèle du décor sur le terrain (arbres, algues), et cache le modèle. */
function planter(groupe: Group, h: Hauteur, modele: Object3D, liste: [number, number][], e0: number, e1: number, enfonce = 0.05): void {
  liste.forEach(([x, z], i) => {
    const c = modele.clone()
    c.position.set(x, h(x, z) - enfonce, z)
    c.rotation.y = i * 2.4
    c.scale.setScalar(e0 + (((i * 37) % 10) / 10) * (e1 - e0))
    varier(c)
    groupe.add(c)
  })
  modele.visible = false
}

/** Le sol comme aux grottes (charte des matières, README § 9) : touffes d'herbe, cailloux, fleurettes ; plus loin, des
 * buissons et de jeunes arbres (`libre` : là où l'on ne joue pas). Au loin, sur le maillage dessiné (pas de 5 m),
 * seulement sur les pentes douces. `pres` : la zone du terrain fin (x0, x1, z0, z1). */
function semerSol(groupe: Group, h: Hauteur, pres: [number, number, number, number], sol: (x: number, z: number) => boolean, libre: (x: number, z: number) => boolean, auLoin: (x: number, z: number) => boolean, graine: number): void {
  const T = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
  const [x0, x1, z0, z1] = pres
  groupe.add(touffes(T(semer(1800, x0, x1, z0, z1, sol, graine), (i) => 0.7 + (i % 5) * 0.15), h, [hexton('herbe', 1.6), hexton('herbe', 2.1), hexton('herbe', 1.3), hexton('herbe', 2.5)]))
  groupe.add(details({
    amas: T(semer(50, x0, x1, z0, z1, sol, graine + 1), (i) => 0.3 + (i % 5) * 0.12),
    fleurettes: T(semer(220, x0, x1, z0, z1, sol, graine + 2), (i) => 0.8 + (i % 4) * 0.15),
    arbustes: T(semer(90, x0, x1, z0, z1, libre, graine + 3), (i) => 0.5 + (i % 6) * 0.12),
    arbrisseaux: T(semer(20, x0, x1, z0, z1, libre, graine + 4), (i) => 0.8 + (i % 5) * 0.15),
    bois: T(semer(8, x0, x1, z0, z1, libre, graine + 5), (i) => 0.8 + (i % 3) * 0.2),
  }, h))
  const dessine = surMaillage(h, { x0: -320, x1: 320, z0: -320, z1: 320, pas: 5 })
  const raide = (x: number, z: number) => Math.hypot(h(x + 1, z) - h(x - 1, z), h(x, z + 1) - h(x, z - 1)) / 2
  const loin = (x: number, z: number) => (x < x0 - 2 || x > x1 + 2 || z < z0 - 2 || z > z1 + 2) && Math.hypot(x, z) < 150 && auLoin(x, z) && h(x, z) > 0.5 && h(x, z) < 26
  groupe.add(details({
    arbustes: T(semer(500, -150, 150, -150, 150, (x, z) => loin(x, z) && raide(x, z) < 0.55, graine + 11), (i) => 1.2 + (i % 5) * 0.25),
    amas: T(semer(160, -150, 150, -150, 150, (x, z) => loin(x, z) && raide(x, z) > 0.3 && raide(x, z) < 0.7, graine + 12), (i) => 1.4 + (i % 4) * 0.4),
    arbrisseaux: T(semer(160, -150, 150, -150, 150, (x, z) => loin(x, z) && raide(x, z) < 0.45, graine + 13), (i) => 1.3 + (i % 5) * 0.2),
  }, dessine))
}

/** Les coquillages ramassés avec Perle (jeu annexe 26, src/heure-du-bain.ts) restent alignés sur le débarcadère de la crique. */
export const TRACE_BAIN = 'coquillages'
function coquillagesDuBain(groupe: Group, M: (id: string) => Objet | undefined): void {
  const modele = M('coquillage')
  if (!modele || !annexes.trace(TRACE_BAIN, (t): t is true => t === true)) return
  const deb = M('debarcadere')!, a = deb.fiche.appuis![0]
  deb.racine.updateMatrixWorld(true)
  for (let i = 0; i < 5; i++) {
    const c = modele.racine.clone()
    c.position.copy(new Vector3(a.centre![0] + (i - 2) * 0.17, a.hauteur + 0.005, a.centre![1] - a.profondeur / 2 + 0.09).applyMatrix4(deb.racine.matrixWorld))
    c.rotation.y = i * 1.4
    c.scale.setScalar(1.6)
    groupe.add(c)
  }
}

/** Les flotteurs du décor (`flotte` : barque, bouées, voiliers) et le bateau des loutres suivent la marée. */
function flotteurs(poses: Pose[], h: Hauteur): (niveau: number, t: number) => void {
  const liste = poses.filter((p) => p.d.flotte).map((p) => { p.o.racine.rotation.order = 'YXZ'; return { p, y0: p.y } })
  return (niveau, t) => {
    for (const { p, y0 } of liste) {
      const [x, z] = p.d.en
      const pose = flotter(p.o.racine, y0, EAU_HAUTE, niveau, h(x, z), p.d.tirant ?? 0.1)
      if (!pose) { p.o.racine.position.y += Math.sin(t * 1.1 + p.phase) * 0.012; p.o.racine.rotation.z = Math.sin(t * 0.8 + p.phase) * 0.03 }
    }
  }
}

/** Le bateau des loutres (meuble du tableau) : il flotte, ou se pose sur le sable quand la mer s'est retirée. */
function bateauSuit(b: Objet, h: Hauteur): (niveau: number, t: number) => boolean {
  const y0 = b.racine.position.y
  b.racine.rotation.order = 'YXZ'            // il penche sur le côté autour de son propre axe, quel que soit son cap
  return (niveau, t) => {
    const p = b.racine.position
    // le fond le plus haut sous la coque (de la poupe à la proue) : c'est là qu'il touche
    const axe = new Vector3(1, 0, 0).applyQuaternion(b.racine.quaternion)
    let fond = -9
    for (const k of [-1.0, -0.4, 0.2, 0.8]) fond = Math.max(fond, h(p.x + axe.x * k, p.z + axe.z * k))
    const pose = flotter(b.racine, y0, EAU_HAUTE, niveau, fond, 0.16)
    if (!pose) b.racine.position.y += Math.sin(t * 1.1) * 0.01
    return pose
  }
}

const versMonde = (o: Objet, en: [number, number], lacet: number): { en: [number, number]; lacet: number } => {
  o.racine.updateMatrixWorld(true)
  const v = new Vector3(en[0], 0, en[1]).applyMatrix4(o.racine.matrixWorld)
  return { en: [v.x, v.z], lacet: lacet + o.racine.rotation.y }
}

// ─── Le ponton du port ──────────────────────────────────────────────────────────────────────────────────────
export async function monterPonton(R: Rendu, res: Ressources, png: (c: string) => string, plus: Plus = {}): Promise<MondePonton> {
  const h = hauteurPonton
  const { T, poses, groupe, nappe, farces } = await monter(R, res, png, plus.pancarte ? { ...scenePonton, meubles: scenePonton.meubles.map((m) => (m.id === 'horloge' ? { ...m, objet: 'ponton_pancarte' } : m)) } : scenePonton, decorPonton, plus, h, teintePonton, [-26, 22, -24, 22], [new Vector3(-40, EAU_HAUTE, 0), new Vector3(520, EAU_HAUTE, 0)])
  const M = (id: string) => T.meubles.get(id)!
  // l'estran : des rochers, des algues et des coquillages que la marée basse découvre
  const estran = (x: number, z: number) => x > cotePonton(z) + 0.6 && !(Math.abs(z) < 1.2 && x < PONTON.x0 + 7.2) && !(x > 1 && x < 4.3 && z > 0.5 && z < 2) && !(z > BOIS.z0 - 0.6 && z < BOIS.z1 + 0.6 && x < PONTON.x0 + 0.5)
  groupe.add(rochers([...semer(26, -2, 9, -10, 9, estran, 21).map(([x, z], i) => [x, z, 0.18 + (i % 5) * 0.08] as [number, number, number]),
    [cotePonton(-8) + 0.4, -8, 0.6], [cotePonton(-9.5) + 0.8, -9.5, 0.8], [cotePonton(10.5) + 0.7, 10.5, 0.9]], h, hexton('pierre', 1.4)))
  planter(groupe, h, M('modele.algues').racine, semer(34, -1, 8, -9, 9, estran, 22), 0.7, 1.4, 0.0)
  // la côte : des arbres sur les pentes, une forêt lointaine, les collines
  const terre = (x: number, z: number) => x < cotePonton(z) - 2.5 && !(x > PONTON.quai[0] - 2 && z > -7.5 && z < 10)
  planter(groupe, h, M('modele.arbre').racine, semer(24, -26, 4, -22, 22, terre, 23), 0.8, 1.2)
  planter(groupe, h, M('modele.sapin').racine, semer(40, -26, 4, -22, 22, (x, z) => terre(x, z) && h(x, z) > 1.5, 24), 0.9, 1.5)
  groupe.add(bosquet(semer(600, -300, 60, -300, 300, (x, z) => { const y = h(x, z); return y > 3 && y < 30 && Math.hypot(x, z) > 26 }, 25).map(([x, z], i) => [x, z, 1.6 + (i % 7) * 0.25]), h, hexton('sapin', 1.6)))
  // le sol : sur l'herbe de la côte, pas sur le quai, son pavé ni les maisons derrière, pas sur le sable
  const pave = (x: number, z: number) => x > PONTON.quai[0] - 5 && x < PONTON.x0 + 0.5 && z > -9.5 && z < 11.5
  const herbe = (x: number, z: number) => x < cotePonton(z) - 1.2 && !pave(x, z) && h(x, z) > EAU_HAUTE + 0.5
  semerSol(groupe, h, [-26, 22, -24, 22], herbe, (x, z) => herbe(x, z) && x < cotePonton(z) - 2.5, (x, z) => x < cotePonton(z) - 2, 41)
  separerArbres(groupe)          // tout est planté : aucun arbre dans un autre

  const suitBateau = bateauSuit(M('bateau'), h)
  const suitFlotteurs = flotteurs(poses, h)
  const fixes = poses.filter((p) => !p.d.flotte)
  const horloge = M('horloge')
  const aiguilles = new Aiguilles(horloge, M('aiguille.heures'), M('aiguille.minutes'))
  aiguilles.chiffres()
  const panneau = M('panneau')
  const places: MondePonton['places'] = { plume: { en: [0.35, 0.25], lacet: -0.6 }, ondine: { en: [1.9, 0.4], lacet: 2.6 }, perle: { en: [3.05, 0.4], lacet: -2.6 }, panneau: { en: [-0.55, 0.12], lacet: Math.PI }, horloge: { en: [0.15, 0.08], lacet: Math.PI } }
  let avant = 0
  const m: MondePonton = {
    T, groupe, poses, hauteur: h, places, niveau: EAU_HAUTE, bateauPose: false, panneau, horloge, aiguilles,
    cachables: ['quai', 'maison.a', 'maison.b', 'maison.c'].map((id) => M(id).racine), eaux: [nappe], agite: 0, farces,
    image(t) {
      farces.image(t, Math.max(0, Math.min(0.2, t - avant)))
      avant = t
      nappe.hausser(m.niveau - EAU_HAUTE)
      nappe.couler(t)
      animer(fixes, t, undefined, m.agite)
      suitFlotteurs(m.niveau, t)
      m.bateauPose = suitBateau(m.niveau, t)
      aiguilles.image(t)
    },
  }
  return m
}

// ─── La crique de la plage est ───────────────────────────────────────────────────────────────────────────────
export async function monterPlage(R: Rendu, res: Ressources, png: (c: string) => string, plus: Plus = {}): Promise<MondePlage> {
  const h = hauteurPlage
  const { T, poses, groupe, nappe, farces } = await monter(R, res, png, scenePlage, decorPlage, plus, h, teintePlage, [-24, 24, -30, 20], [new Vector3(0, EAU_HAUTE, -20), new Vector3(0, EAU_HAUTE, 520)], terreDeLaPlage)
  const M = (id: string) => T.meubles.get(id)!
  // les rochers des deux avancées, ceux de l'estran
  const avancee = (x: number, z: number) => Math.abs(x) > 4.6 && z > cotePlage(x) - 3 && z < cotePlage(x) + 2.5
  const estran = (x: number, z: number) => z > cotePlage(x) + 0.4 && Math.abs(x) < 4.4 && !(x < -0.6 && x > -3.4 && z < 2.5)
  groupe.add(rochers([
    ...semer(40, -12, 12, -6, 6, avancee, 31).map(([x, z], i) => [x, z, 0.4 + (i % 6) * 0.18] as [number, number, number]),
    ...semer(10, -4.4, 4.4, -3, 4, estran, 32).map(([x, z], i) => [x, z, 0.15 + (i % 4) * 0.07] as [number, number, number]),
    [-4.9, -1.7, 0.7], [-5.3, -0.6, 0.9], [-5.0, 0.7, 0.55],
  ], h, hexton('pierre', 1.6)))
  planter(groupe, h, M('modele.algues').racine, semer(16, -4.4, 4.4, -3, 4, estran, 33), 0.7, 1.3, 0.0)
  // la lisière : la forêt commence en haut de la plage, le chemin y entre
  const foret = (x: number, z: number) => z < cotePlage(x) - 4 && !surCheminPlage(x, z, 1.1)
  planter(groupe, h, M('modele.sapin').racine, semer(70, -24, 24, -30, -3, foret, 34), 0.9, 1.6)
  planter(groupe, h, M('modele.bouleau').racine, semer(14, -16, 16, -14, -4, foret, 35), 0.8, 1.1)
  planter(groupe, h, M('modele.arbre').racine, semer(12, -20, 20, -24, -5, foret, 36), 0.8, 1.2)
  planter(groupe, h, M('modele.fougere').racine, semer(26, -10, 10, -12, -3.5, (x, z) => z < cotePlage(x) - 2.6 && !surCheminPlage(x, z, 0.2), 37), 0.8, 1.3, 0.0)
  planter(groupe, h, M('modele.buisson').racine, semer(10, -10, 10, -10, -3.5, (x, z) => z < cotePlage(x) - 3 && !surCheminPlage(x, z, 0.5), 38), 0.8, 1.2, 0.0)
  groupe.add(bosquet(semer(700, -300, 300, -300, -10, (x, z) => { const y = h(x, z); return y > 2 && y < 30 }, 39).map(([x, z], i) => [x, z, 1.6 + (i % 7) * 0.25]), h, hexton('sapin', 1.6)))
  // le sol : la lisière au-dessus de la plage ; rien de haut près du chemin ni du haut de plage, où l'on passe
  const herbe = (x: number, z: number) => z < cotePlage(x) - 2.4 && !surCheminPlage(x, z, 0.25) && Math.abs(x) < 4.6 + Math.max(0, cotePlage(x) - z - 3)
  semerSol(groupe, h, [-24, 24, -30, 20], herbe, (x, z) => herbe(x, z) && z < cotePlage(x) - 3.5 && !surCheminPlage(x, z, 1.2), (x, z) => z < cotePlage(x) - 3, 51)
  separerArbres(groupe)          // tout est planté : aucun arbre dans un autre

  // le ressac : une bande d'écume au bord de l'eau, qui suit la marée et va et vient
  const ressac = new Eau([new Vector3(), new Vector3(0, 0, 1)], { genre: 'ecume', largeur: 0.55, vitesse: 0.12, motif: 0.5, opacite: 0.8 })
  groupe.add(ressac.mesh)
  let niveauRessac = NaN
  function poserRessac(n: number): void {
    if (Math.abs(n - niveauRessac) < 0.01) return
    niveauRessac = n
    const pts: Vector3[] = []
    for (let x = -4.6; x <= 4.6; x += 0.25) {
      let z = cotePlage(x) - 2
      while (z < 12 && h(x, z) > n) z += 0.05
      pts.push(new Vector3(x, n + 0.012, z + 0.1))
    }
    ressac.poser(pts)
  }

  coquillagesDuBain(groupe, (id) => T.meubles.get(id))
  const bateau = M('bateau')
  const suitBateau = bateauSuit(bateau, h)
  const amarre = { pos: bateau.racine.position.clone(), lacet: bateau.racine.rotation.y }
  const suitFlotteurs = flotteurs(poses, h)
  const fixes = poses.filter((p) => !p.d.flotte)
  // où il s'échoue au matin de la tempête : en haut de la plage, là où la pleine mer n'arrive plus
  const echoue: [number, number] = (() => { const x = 1.1; let z = cotePlage(x) + 6; while (z > cotePlage(x) - 3 && h(x, z) < EAU_HAUTE + 0.03) z -= 0.05; return [x, z] })()
  const deb = M('debarcadere')
  const places: MondePlage['places'] = {
    plume: versMonde(deb, [0.75, -0.05], -Math.PI / 2),
    chemin: { en: [cheminPlage(-4.0), -4.0], lacet: Math.PI },
  }
  let avant = 0
  const m: MondePlage = {
    T, groupe, poses, hauteur: h, places, niveau: EAU_HAUTE, bateauPose: false,
    bateau: { etat: 'la', depuis: 0 },
    cachables: [], eaux: [nappe, ressac], agite: 0, farces,
    image(t) {
      farces.image(t, Math.max(0, Math.min(0.2, t - avant)))
      avant = t
      nappe.hausser(m.niveau - EAU_HAUTE)
      nappe.couler(t)
      poserRessac(m.niveau)
      ressac.mesh.position.z = 0.12 * Math.sin(t * 0.55)
      ressac.couler(t)
      animer(fixes, t, undefined, m.agite)
      suitFlotteurs(m.niveau, t)
      const b = m.bateau
      bateau.racine.visible = b.etat !== 'vide'
      if (b.etat === 'accoste') {
        // il vient du large, ralentit, vire un peu et se range le long du débarcadère (10 s)
        const k = Math.min(1, (t - b.depuis) / 10), d = 1 - (1 - k) ** 3
        const p = bateau.racine.position
        p.x = amarre.pos.x + (1 - d) * 1.6 * Math.sin(d * 3)
        p.z = amarre.pos.z + (1 - d) * 16
        bateau.racine.rotation.y = amarre.lacet + (1 - d) * 0.35 * Math.sin(d * 4)
        if (k >= 1) b.etat = 'la'
      } else if (b.etat === 'la') {
        bateau.racine.position.x = amarre.pos.x
        bateau.racine.position.z = amarre.pos.z
        bateau.racine.rotation.y = amarre.lacet
      } else if (b.etat === 'echoue') {
        // la tempête l'a jeté en haut de la plage, au-dessus de la pleine mer : couché sur le flanc, la proue dans le sable
        const [x, z] = echoue
        bateau.racine.position.set(x, h(x, z) + 0.04, z)
        bateau.racine.rotation.set(0.1, amarre.lacet + 0.7, 0.42)
        m.bateauPose = true
        return
      }
      bateau.racine.rotation.z = 0
      m.bateauPose = suitBateau(m.niveau, t)
    },
  }
  return m
}

