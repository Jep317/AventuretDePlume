// Le moulin et la berge pendant l'horloge détraquée (lot JH2, 24/12), PILOTÉS par la page du chapitre (horloge.html, qui
// tient le moteur). Une seule page pour deux lieux des fiches, parce que c'est un seul monde (riviere-monde.ts) :
//   - `riviere.rive-ouest` : Augustin devant son moulin, sa roue de rechange appuyée au mur ; il la donne ;
//   - `riviere.berge-aux-saules` : l'établi de Noisette et Moka sur le haut de la berge, trois roues en bois ÉTIQUETÉES
//     (toutes de la même taille : il faut lire), et la petite machine où l'on essaie celle que l'enfant a touchée.
// Les états viennent de horloge-riviere-etat.ts ; les textes, du moteur (cases de « roues-en-bois »).
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Color, Fog, Group, Quaternion, Raycaster, Vector2, Vector3, type DirectionalLight, type Object3D } from 'three'
import { ROUES_EN_BOIS } from '../../../src/adventure/histoire/horloge'
import { Camera } from './camera'
import { ChoixDePres } from './choix-de-pres'
import { ajouter, lire, orienter, placer } from './decor'
import type { Trajet } from './envolee'
import { jouerSon } from './farces'
import { BERGE, MOULIN, type EtatRiviere } from './horloge-riviere-etat'
import { LieuPilote, placeDe, type Place } from './lieu-pilote'
import { ecrire } from './lire'
import { aPied } from './marche'
import { jalonner, type DeclLieu } from './navigation'
import { chargerPolices } from './polices'
import { Radeau } from './radeau'
import { semer } from './relief'
import { octets, rendu } from './rendu'
import { BERGE as GREVE, surSentierBerge } from './berge-relief'
import { monterRiviere } from './riviere-monde'
import { hauteur, niveau } from './riviere-relief'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import { VIF } from './vie'
import D_RIVIERE from '../scene/riviere-ouest.decor.json'
import D_BERGE from '../scene/berge.decor.json'
import D_ICI from '../scene/horloge-riviere.decor.json'
import './page.css'
import './halte.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{plume,augustin,noisette,moka}/{plume,augustin,noisette,moka}.glb', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_*,poteau_notice,alpage_panneau,voie_*,petit_train,moulin,moulin_*,village_arbre,quai_corde,place_papillon,berge_*,hutte_saule,hutte_roseaux,hutte_fleurs,hutte_fougere,hutte_buisson,hutte_libellule,gare_pignon,horloge_roue_huit,horloge_roue_dix,horloge_roue_douze,horloge_roue_de_rechange,horloge_etiquette}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,augustin,noisette,moka}/{plume,augustin,noisette,moka}.png', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_*,poteau_notice,alpage_panneau,voie_*,petit_train,moulin,moulin_*,village_arbre,quai_corde,place_papillon,berge_*,hutte_saule,hutte_roseaux,hutte_fleurs,hutte_fougere,hutte_buisson,hutte_libellule,gare_pignon,horloge_roue_huit,horloge_roue_dix,horloge_roue_douze,horloge_roue_de_rechange,horloge_etiquette}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,augustin,noisette,moka}/{plume,augustin,noisette,moka}.json', '../modele/objets/{arbre_sapin,riviere_village,pont,pont_*,poteau_notice,alpage_panneau,voie_*,petit_train,moulin,moulin_*,village_arbre,quai_corde,place_papillon,berge_*,hutte_saule,hutte_roseaux,hutte_fleurs,hutte_fougere,hutte_buisson,hutte_libellule,gare_pignon,horloge_roue_huit,horloge_roue_dix,horloge_roue_douze,horloge_roue_de_rechange,horloge_etiquette}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
await chargerPolices({ Andika: andika })

// ─── Dehors ───
const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 30, 330)
R.camera.far = 700
R.camera.fov = 50
R.camera.updateProjectionMatrix()
R.monde.traverse((o) => {
  const l = o as DirectionalLight
  if (!l.isDirectionalLight || !l.castShadow) return
  l.position.set(-14, 11, 12)
  l.target.position.set(-6.5, 0, 2)
  Object.assign(l.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 45 })
  l.shadow.camera.updateProjectionMatrix()
})
R.monde.traverse((o) => { const l = o as DirectionalLight; if (l.isDirectionalLight && l.castShadow) queueMicrotask(() => R.monde.add(l.target)) })
const cam = new Camera(R)

const D1 = lire(D_RIVIERE), D2 = lire(D_BERGE), D3 = lire(D_ICI), TOUT = [...D1, ...D2, ...D3]
const T = await Tableau.monter(ajouter({ nom: 'horloge-riviere', meubles: [], objets: [], personnages: ['plume', 'augustin', 'noisette', 'moka'].map((id) => ({ id, modele: id, en: [-7, 4], lacet: 0 })), jeu: 0.002 } as unknown as DefTableau, TOUT), res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const poses = placer(T, TOUT)
const M = (id: string): Objet => { const o = T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
for (const p of poses) {
  // Sans « y », posé sur le terrain (la berge et ce chapitre ; à la rivière, les deux panneaux).
  if (p.d.sur || p.d.y !== undefined || !(D2.includes(p.d) || D3.includes(p.d) || p.d.id === 'panneau-grottes' || p.d.id === 'poteau')) continue
  p.o.position.y = hauteur(...p.d.en) + ((p.d as { dessus?: number }).dessus ?? 0) - (p.d.objet === 'hutte_saule' ? 0.15 : 0)
}
const monde = monterRiviere(R, M)
const radeau = new Radeau(M('chantier'), M('debarcadere'), [1, 2, 3, 4].map((k) => M(`tronc.${k}`)), { corde: M('attache.corde'), lianes: M('attache.lianes') }, niveau)

// ─── L'établi : trois étiquettes à lire, la petite machine ───
const etabli = M('etabli'), pignon = M('etabli.pignon')
const roues = new Map(ROUES_EN_BOIS.map((c) => {
  const o = M(`roue.${c.id}`)
  const plaque = ecrire(R.renderer, M(`etiquette.${c.id}`), 'mot', c.etiquette!, { matiere: 'papier', ecriture: 'imprimerie' }, 1, ROUES_EN_BOIS.map((x) => x.etiquette!))
  return [c.id, { o, plaque, place: { p: o.position.clone(), q: o.tour.clone() } }] as const
}))
const essai = etabli.fiche.accroches!.find((a) => a.nom === 'essai')!, axe = { p: new Vector3(...essai.centre), q: orienter(new Quaternion(), essai) }
/** Le pignon en prise avec la roue de douze dents : une dent en face d'un creux (atelier : 9 dents, à 0,72 rad). */
const PIGNON = 9, CALAGE = 0.109, qPignon = pignon.tour.clone(), HAUT = new Vector3(0, 1, 0)
/** Ce que la machine fait à l'instant t : l'angle de la roue ; le pignon suit s'il est en prise. */
let machine: { id: string; t: number; angle(t: number): number; prise(t: number): number; saute?(t: number): number } | null = null
const tournerPignon = (a: number) => pignon.tour.copy(qPignon).multiply(new Quaternion().setFromAxisAngle(HAUT, a + CALAGE))
tournerPignon(0)

// ─── Les gens ───
const plume = T.persos.get('plume')!
type Id = 'augustin' | 'noisette' | 'moka'
interface Quelquun { lacet: number; trajet: { s: Trajet; t: number; fin(): void } | null; bras: number; tend: number; chez: Place }
const quelquun = (chez: Place): Quelquun => ({ lacet: chez[2], trajet: null, bras: 0, tend: 0, chez })
const gens: Record<Id, Quelquun> = { augustin: quelquun([-6.95, -2.0, -0.25]), noisette: quelquun(placeDe(etabli, 'noisette')), moka: quelquun(placeDe(etabli, 'moka')) }
const auSol = (x: number, z: number) => new Vector3(x, hauteur(x, z), z)
for (const id of Object.keys(gens) as Id[]) T.persos.get(id)!.racine.position.copy(auSol(gens[id].chez[0], gens[id].chez[1]))
const courir = (id: Id, vers: [number, number, number]) => new Promise<void>((fin) => {
  const b = T.persos.get(id)!, g = gens[id]
  g.trajet = { s: aPied(jalonner([b.racine.position.clone(), auSol(vers[0], vers[1])], 0.3).map((p) => p.setY(hauteur(p.x, p.z))), b, L.vies.get(b)!, VIF, 0), t: 0, fin: () => { g.lacet = vers[2]; fin() } }
})
/** Entre les deux mains de quelqu'un qui tend les bras (la pose `montrer`, des deux côtés). */
function entreLesMains(b: Object3D, lacet: number, haut = 0.4, loin = 0.44): { p: Vector3; q: Quaternion } {
  const d = new Vector3(Math.sin(lacet), 0, Math.cos(lacet))
  return { p: b.position.clone().addScaledVector(d, loin).setY(b.position.y + haut), q: new Quaternion().setFromAxisAngle(HAUT, lacet).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 1.25)) }
}
/** Une chose qui va d'où elle est à une place (qui peut bouger), en l'air ; puis elle y reste. */
interface Vol { o: Objet; de: { p: Vector3; q: Quaternion }; vers(): { p: Vector3; q: Quaternion }; t: number; d: number; h: number; petit: number; fin(): void }
let vols: Vol[] = []
const tenues = new Map<Objet, () => { p: Vector3; q: Quaternion }>()
function passer(o: Objet, vers: Vol['vers'], d = 0.6, h = 0.25, petit = 1): Promise<void> {
  tenues.delete(o)
  R.monde.attach(o.racine)
  return new Promise((fin) => vols.push({ o, de: { p: o.position.clone(), q: o.tour.clone() }, vers, t: 0, d, h, petit, fin: () => { tenues.set(o, vers); fin() } }))
}
/** Rendre une roue à un objet (l'établi) : sa place dans le repère de l'objet. */
const surEtabli = (l: { p: Vector3; q: Quaternion }) => () => {
  etabli.racine.updateMatrixWorld(true)
  return { p: l.p.clone().applyMatrix4(etabli.racine.matrixWorld), q: etabli.racine.getWorldQuaternion(new Quaternion()).multiply(l.q) }
}
/** Où une roue disparaît : contre elle, devant ; plus loin, la roue encore grande lui entrait dans le ventre. */
const dansLeSac = () => ({ p: plume.versMonde(new Vector3(0.1, 0.36, 0.36)), q: plume.racine.quaternion.clone() })
async function dansLaSacoche(o: Objet): Promise<void> {
  void L.vies.get(plume)!.jouer('joie')
  await passer(o, dansLeSac, 0.8, 0.35, 0.15)
  o.racine.visible = false
  tenues.delete(o)
  jouerSon('pouf')
}

function image(t: number, dt: number): void {
  monde.image(t)
  pres.image(dt)
  for (const id of Object.keys(gens) as Id[]) {
    const g = gens[id], b = T.persos.get(id)!
    if (g.trajet) {
      g.trajet.t += dt
      const a = g.trajet.s.a(g.trajet.t)
      b.racine.position.copy(a.pos)
      g.lacet = a.lacet
      if (a.fini) { const f = g.trajet.fin; g.trajet = null; f() }
    }
    b.racine.rotation.y = g.lacet
    g.bras += (g.tend - g.bras) * Math.min(1, dt * 7)
  }
  for (const v of vols) {
    v.t += dt
    const k = Math.min(1, v.t / v.d), s = k * k * (3 - 2 * k), a = v.vers()
    v.o.position.lerpVectors(v.de.p, a.p, s).y += 4 * k * (1 - k) * v.h
    v.o.tour.slerpQuaternions(v.de.q, a.q, s)
    v.o.racine.scale.setScalar(1 + (v.petit - 1) * k)
  }
  const finis = vols.filter((v) => v.t >= v.d)
  vols = vols.filter((v) => v.t < v.d)
  for (const v of finis) v.fin()
  for (const [o, ou] of tenues) { const a = ou(); o.position.copy(a.p); o.tour.copy(a.q) }
  if (machine) {
    machine.t += dt
    const r = roues.get(machine.id)!.o, a = machine.angle(machine.t)
    r.tour.multiply(new Quaternion().setFromAxisAngle(HAUT, a))
    const s = machine.saute?.(machine.t) ?? 0
    r.position.y += s
    tournerPignon(machine.prise(machine.t))
  }
}

// ─── Les deux lieux ───
const devantAugustin: Place = [-7.95, -1.75, 1.75]
const etabliPlace = placeDe(etabli, 'devant')
const VUES: Record<string, number[]> = {
  moulin: [-6.6, 3.1, 10.2, -7.6, 0.7, 0.2],
  augustin: [-7.35, 1.15, 1.1, -6.95, 0.5, -2.2],
  berge: [-10.2, 1.8, 9.3, -7.0, 0.35, 5.7],
  etabli: [-8.6, 1.3, 8.2, -6.85, 0.35, 5.6],
  machine: [-7.75, 0.95, 7.75, -6.45, 0.5, 5.85],
}
const LIEUX: Record<string, DeclLieu> = {
  [MOULIN]: {
    lieu: MOULIN, titre: 'Le moulin d’Augustin', vue: VUES.moulin, plume: [-7.6, 0.4, 2.6],
    touchables: [
      { vers: 'village.gare', zones: [{ centre: [-10.6, 0.03, 2.3], taille: [1.3, 0.1, 1.2] }], chemin: [[-8.8, 1.9], [-10.6, 2.3], [-13.5, 2.6]] },
      { vers: BERGE, zones: [{ centre: [-7.4, 0.03, 2.9], taille: [1.2, 0.1, 1.2] }], chemin: [[-7.6, 1.6], [-7.4, 2.9], [-7.6, 6.2]] },
    ],
  } as unknown as DeclLieu,
  [BERGE]: {
    lieu: BERGE, titre: 'Les écureuils, à la berge', vue: VUES.berge, plume: [-8.3, 6.2, 2.2],
    touchables: [
      { vers: MOULIN, zones: [{ centre: [-8.4, 0.03, 3.9], taille: [1.2, 0.1, 1.2] }], chemin: [[-8.4, 5.2], [-8.4, 3.9], [-8.2, 1.2]] },
      { vers: 'village.gare', zones: [{ centre: [-10.0, 0.05, 6.0], taille: [1.2, 0.1, 1.2] }], chemin: [[-9.2, 6.1], [-10.0, 6.0], [-13.5, 5.2]] },
    ],
  } as unknown as DeclLieu,
}
let ici = MOULIN, reglage: EtatRiviere | null = null
const auMoulin = () => ici === MOULIN

const L: LieuPilote = new LieuPilote({
  R, cam, plume, lieu: LIEUX[MOULIN], sol: hauteur, M: (id) => T.meubles.get(id), vues: VUES,
  autres: { augustin: T.persos.get('augustin')!, noisette: T.persos.get('noisette')!, moka: T.persos.get('moka')! },
  plus: (id) => { const u = gens[id as Id].bras; return u > 0.01 ? [{ nom: 'montrerL', u }, { nom: 'montrerR', u }] : [] },
  choses: {
    augustin: { objets: ['perso:augustin', 'rechange'], place: devantAugustin },
    'roues-en-bois': { objets: ['etabli', 'roue.huit-dents', 'roue.dix-dents', 'roue.douze-dents', 'perso:noisette', 'perso:moka'], place: etabliPlace },
  },
  image,
})
const pres = new ChoixDePres(cam)

// ─── La nature de la berge (comme src/berge.ts, sans gêner l'établi) ───
{
  const nature = new Group()
  R.monde.add(nature)
  const pente = (x: number, z: number) => Math.abs(hauteur(x + 0.35, z) - hauteur(x - 0.35, z)) + Math.abs(hauteur(x, z + 0.35) - hauteur(x, z - 0.35))
  const libre = (x: number, z: number) => pente(x, z) < 0.22 && !(x > GREVE.greve.x0 - 0.4 && z > GREVE.greve.z0 - 0.3) && !surSentierBerge(x, z) && hauteur(x, z) > niveau(z) + 0.25 && !(x < -4.4 && x > -10.6 && z < 9.6)
  for (const [nom, n, e0, e1, g] of [['fleurs', 40, 0.8, 1.2, 21], ['fougere', 24, 0.8, 1.3, 22], ['buisson', 14, 0.8, 1.2, 23]] as const) {
    const m = M(`modele.${nom}`).racine
    m.visible = false
    ;[...semer(n, -14, -4, 4, 17, libre, g), ...semer(Math.round(n / 2), 6, 11, 9, 17.5, libre, g + 10)].forEach(([x, z], i) => {
      const c = m.clone()
      c.visible = true
      c.position.set(x, hauteur(x, z) - 0.05, z)
      c.rotation.y = i * 2.1
      c.scale.setScalar(e0 + (((i * 37) % 10) / 10) * (e1 - e0))
      nature.add(c)
    })
  }
}
// La roue de rechange, debout contre le mur du moulin.
{
  const o = M('rechange')
  o.tour.setFromAxisAngle(new Vector3(1, 0, 0), 1.33)
  o.position.y = hauteur(o.position.x, o.position.z) + 0.148
}
const rechange = { o: M('rechange'), p: M('rechange').position.clone(), q: M('rechange').tour.clone() }

/** La roue que l'enfant vient de choisir, et où elle est. */
let choisie: string | null = null
function ranger(): void {
  machine = null
  choisie = null
  tournerPignon(0)
  vols = []
  tenues.clear()
  for (const { o, place } of roues.values()) {
    etabli.racine.add(o.racine)
    o.position.copy(place.p)
    o.tour.copy(place.q)
    o.racine.scale.setScalar(1)
  }
  R.monde.add(rechange.o.racine)
  rechange.o.position.copy(rechange.p)
  rechange.o.tour.copy(rechange.q)
  rechange.o.racine.scale.setScalar(1)
}
/** `qui` prend la roue sur le présentoir, la porte jusqu'à la machine et l'enfile sur l'axe. */
async function essayer(qui: 'noisette' | 'moka', id: string): Promise<void> {
  const o = roues.get(id)!.o, g = gens[qui], b = T.persos.get(qui)!
  const l = etabli.racine.rotation.y, m = (x: number, z: number, t: number): Place => { const p = new Vector3(x, 0, z).applyMatrix4(etabli.racine.matrixWorld); return [p.x, p.z, l + t] }
  void L.voir('etabli', 0.9)
  const x = roues.get(id)!.place.p.x
  await courir(qui, m(x, 0.72, Math.PI))
  g.tend = 1
  await passer(o, () => entreLesMains(b.racine, g.lacet), 0.45, 0.15)
  void L.voir('machine', 1.0)
  await courir(qui, m(0.55, 0.74, Math.PI))
  await passer(o, surEtabli(axe), 0.45, 0.1)
  g.tend = 0
  jouerSon('toc')
  // Il s'écarte : on voit la machine.
  await courir(qui, g.chez)
}
/** La roue essayée retourne à sa place. */
async function rapporter(id: string): Promise<void> {
  machine = null
  const { o, place } = roues.get(id)!
  await passer(o, surEtabli(place), 0.7, 0.35)
  etabli.racine.attach(o.racine)
  tenues.delete(o)
  o.position.copy(place.p); o.tour.copy(place.q)
  tournerPignon(0)
  choisie = null
}
const TOUR = 2 * Math.PI
const ESSAIS: Record<string, () => typeof machine> = {
  // Trop peu de dents : elle force deux ou trois fois dans un sens et dans l'autre, et ne tourne pas.
  'huit-dents': () => ({ id: 'huit-dents', t: 0, angle: (t) => 0.13 * Math.sin(t * 9) * Math.max(0, 1 - t / 1.8), prise: (t) => 0.05 * Math.sin(t * 34) * Math.max(0, 1 - t / 1.8) }),
  // Elle tourne par à-coups, et saute sur son axe à chaque dent.
  'dix-dents': () => ({ id: 'dix-dents', t: 0, angle: (t) => (TOUR / 10) * (Math.floor(t * 3) + Math.min(1, (t * 3 % 1) * 3)), prise: (t) => -(TOUR / PIGNON) * 0.5 * Math.floor(t * 3), saute: (t) => 0.035 * Math.abs(Math.sin(t * 3 * Math.PI)) }),
  // La bonne : elle entraîne le pignon, dent pour dent.
  'douze-dents': () => ({ id: 'douze-dents', t: 0, angle: (t) => 1.5 * Math.max(0, t - 0.3 * (1 - Math.exp(-t / 0.3))), prise: (t) => -1.5 * (12 / PIGNON) * Math.max(0, t - 0.3 * (1 - Math.exp(-t / 0.3))) }),
}
async function faireTourner(id: string, sons: 'grince' | 'toc' | 'tic', s: number): Promise<void> {
  machine = ESSAIS[id]()
  for (let i = 0; i * 0.45 < s; i++) { jouerSon(sons); await L.attendre(0.45) }
}

// ─── Choisir une roue en lisant ───
const canvas = R.renderer.domElement
let prendre: ((id: string) => void) | null = null
const doigt = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(), y = new Raycaster(); y.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera); return y }
/** L'étiquette sous le doigt, ou la roue qui la porte. */
function roueTouchee(e: PointerEvent): string | null {
  const y = doigt(e), mot = pres.touche(y)
  if (mot) return mot
  const t = [...roues].map(([id, r]) => ({ id, d: y.intersectObject(r.o.racine, true)[0]?.distance ?? Infinity })).sort((a, b) => a.d - b.d)[0]
  return t.d < Infinity ? t.id : null
}
canvas.addEventListener('pointerup', (e) => { if (!prendre) return; const id = roueTouchee(e); if (id) prendre(id) })
canvas.addEventListener('pointermove', (e) => { if (prendre && e.pointerType === 'mouse') canvas.style.cursor = roueTouchee(e) ? 'pointer' : '' })
async function choisirUneRoue(): Promise<string> {
  if (choisie) await rapporter(choisie)
  await pres.ouvrir([...roues].map(([id, r]) => ({ id, plaque: r.plaque })), { cacher: ['plume', 'noisette', 'moka'].map((id) => T.persos.get(id)!.racine), avec: [...roues.values()].map((r) => r.o.racine), marges: { droite: 150 } })
  const id = await new Promise<string>((ok) => (prendre = ok))
  prendre = null
  canvas.style.cursor = ''
  pres.fermer()
  choisie = id
  return id
}

function montrer(e: EtatRiviere): void {
  reglage = e
  monde.repare = M('repare').racine.visible = e.pont === 'repare'
  M('casse').racine.visible = e.pont !== 'repare'
  monde.pietons = e.pont === 'pietons'
  monde.emportees = e.emportees
  for (const id of ['poutres', 'poutre.augustin', 'poutre.firmin']) M(id).racine.visible = !e.emportees && !(id !== 'poutres' && e.pont === 'pietons')
  for (const p of poses) if (/^(ratelier|planche\.)/.test(p.d.id ?? '')) p.o.racine.visible = false      // le chantier du pont est rangé
  monde.roue = e.roueLente ? 0.1 : 0.55
  radeau.montrer(e.radeau, e.attache)
  M('corde').racine.visible = false
  ranger()
  // Les écureuils n'ont sorti leur établi que quand on cherche une roue.
  etabli.racine.visible = e.roues !== 'absentes'
  roues.get('douze-dents')!.o.racine.visible = e.roues !== 'deux-restent'
  rechange.o.racine.visible = e.rechange
  T.persos.get('augustin')!.racine.visible = auMoulin()
  for (const id of ['noisette', 'moka'] as const) {
    T.persos.get(id)!.racine.visible = !auMoulin() && e.ecureuils
    T.persos.get(id)!.racine.position.copy(auSol(gens[id].chez[0], gens[id].chez[1]))
    gens[id].lacet = gens[id].chez[2]
    gens[id].trajet = null
  }
}
// Pas de petit train ici : « Mon train est parti tout seul ! » (et il cacherait le moulin).
M('train').racine.visible = false
cam.poser(VUES.moulin)
L.poser(LIEUX[MOULIN].plume as Place)
L.demarrer()

L.piloter({
  regler(e) {
    const r = e as EtatRiviere
    ici = r.lieu === BERGE ? BERGE : MOULIN
    L.o.lieu = LIEUX[ici]
    montrer(r)
  },
  async arriver(depuis) {
    void L.voir(auMoulin() ? 'moulin' : 'berge', 0.1)
    await L.arriver(depuis && L.o.lieu.touchables.some((t) => t.vers === depuis) ? depuis : 'village.gare')
  },
  async toucher(ids) {
    void L.voir(auMoulin() ? 'moulin' : 'berge', 1.2)
    return L.toucher(ids)
  },
  async geste(sur) {
    if (sur === 'roues-en-bois') return choisirUneRoue()
    if (sur === 'augustin') return 'prise'          // il la tend déjà : rien à réussir
    return ''
  },
  async temps(montre) {
    const s = (p: string) => montre.startsWith(p)
    if (s('Augustin tend sa roue')) {
      const b = T.persos.get('augustin')!, g = gens.augustin
      void L.voir('augustin', 1.0)
      await L.allerA(devantAugustin)
      g.lacet = Math.atan2(rechange.p.x - b.racine.position.x, rechange.p.z - b.racine.position.z)
      await L.attendre(0.5)
      g.tend = 1
      await passer(rechange.o, () => entreLesMains(b.racine, g.lacet), 0.6, 0.25)
      g.lacet = Math.atan2(plume.racine.position.x - b.racine.position.x, plume.racine.position.z - b.racine.position.z)
      await L.attendre(0.9)
      const donner = dansLaSacoche(rechange.o)
      g.tend = 0
      await donner
      void L.vies.get(b)!.jouer('oui')
      await L.attendre(0.8)
    } else if (s('Moka essaie')) {
      await essayer('moka', 'huit-dents')
      await faireTourner('huit-dents', 'grince', 1.8)
      void L.vies.get(T.persos.get('moka')!)!.jouer('rire')
    } else if (s('Noisette essaie')) {
      await essayer('noisette', 'dix-dents')
      await faireTourner('dix-dents', 'toc', 2.0)
      machine = null
      void L.vies.get(T.persos.get('noisette')!)!.jouer('hausser')
    } else if (s('la roue tourne toute seule')) {
      await essayer('noisette', 'douze-dents')
      const tourne = faireTourner('douze-dents', 'tic', 3.2)
      await L.attendre(0.6)
      void L.vies.get(T.persos.get('moka')!)!.jouer('applaudir')
      void L.vies.get(T.persos.get('noisette')!)!.jouer('hourra')
      await tourne
      machine = null
      void L.voir('etabli', 1.0)
      await dansLaSacoche(roues.get('douze-dents')!.o)
      choisie = null
    } else await L.attendre(1.0)
  },
  /** La notice recopiée, relue loin de la tour (le bouton de la page du moteur) ; les étiquettes des roues se lisent sur elles. */
  lire: async (defi: string, texte: string) => { if (defi === 'notice-recopiee') await L.lire(null, '', texte, { matiere: 'papier', ecriture: 'imprimerie' }) },
  partir: (vers: string) => L.partir(vers),
  /** Pour le robot : où est l'étiquette d'une roue (pixels), et ce que la page sait. */
  ecran(id: string): [number, number] | null {
    const r = roues.get(id)
    if (!r) return null
    const p = r.plaque.getWorldPosition(new Vector3()).project(R.camera), c = canvas.getBoundingClientRect()
    return [c.left + ((p.x + 1) / 2) * c.width, c.top + ((1 - p.y) / 2) * c.height]
  },
  etat: () => ({ lieu: ici, ouverts: L.ouverts, pret: L.pret, choix: !!prendre, mots: pres.etat(), roues: reglage?.roues, machine: machine?.id ?? null, lecture: L.enTrainDeLire }),
  // Pour la page d'essai seulement.
  voir: (vue: string | number[]) => { cam.poser(typeof vue === 'string' ? VUES[vue] : vue) },
})
