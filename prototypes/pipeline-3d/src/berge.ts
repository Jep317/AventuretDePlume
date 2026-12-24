// La berge aux saules et le radeau des écureuils (lot RS de la rive est, solution C du pont : moments berge-aux-saules,
// poser-un-tronc, attacher-avec-la-corde / -des-lianes, pousser-le-radeau de histoire/pont.ts), en décor seulement.
// Le lieu est dans le MONDE de la rivière (riviere-monde.ts : terrain, rapides, pont en amont, montagne au loin) :
// en aval du pont, rive ouest, la berge descend en pente douce vers une grève sous les saules (src/berge-relief.ts) ;
// en face, le débarcadère de la rive est. Le radeau (src/radeau.ts) : ses états, la poussée, la dérive.
// Geste commun « maintenir appuyé » (src/maintenir.ts) : pousser le radeau, tenir les lianes (puis la cloche des grottes).
// Aucun texte n'est peint : le plan des écureuils porte le texte du défi plan-du-radeau (fiches, P1/P3/P5).
// Noisette et Moka viendront du fil des personnages (« Places » montre où).
import { BoxGeometry, CircleGeometry, Color, Fog, Group, Mesh, MeshBasicMaterial, Raycaster, Vector2, Vector3, type Object3D } from 'three'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { AVENTURE } from '../../../src/adventure/histoire'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { ajouter, animer, lire, placer, type Pose } from './decor'
import { ecrire, vueDePres } from './lire'
import { Maintenir } from './maintenir'
import { Emplacements } from './poser'
import { placeDuRang, Radeau, ETATS_RADEAU, type Attache, type EtatRadeau } from './radeau'
import { garderAuDessus, semer } from './relief'
import { monterRiviere } from './riviere-monde'
import { hauteur, niveau } from './riviere-relief'
import { BERGE, surSentierBerge } from './berge-relief'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', `../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre,quai_corde,place_papillon,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant}.glb`, '../modele/objets/berge_*.glb', '../modele/objets/hutte_{saule,roseaux,fleurs,fougere,buisson,libellule}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', `../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre,quai_corde,place_papillon,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant}.png`, '../modele/objets/berge_*.png', '../modele/objets/hutte_{saule,roseaux,fleurs,fougere,buisson,libellule}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', `../modele/objets/{arbre_sapin,riviere_village,pont,pont_planche,pont_ratelier,poteau_notice,pont_repare,pont_casse,voie_ferree,petit_train,moulin,moulin_roue,village_arbre,quai_corde,place_papillon,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant}.json`, '../modele/objets/berge_*.json', '../modele/objets/hutte_{saule,roseaux,fleurs,fougere,buisson,libellule}.json'], { import: 'default', eager: true }) as Record<string, unknown>
import riviereDecor from '../scene/riviere-ouest.decor.json'
import bergeDecor from '../scene/berge.decor.json'
const RIVIERE = lire(riviereDecor)
const DECOR = lire(bergeDecor)
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const f = new FontFace('Andika', octets(andika))
await f.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(f)

// ─── Dehors ──────────────────────────────────────────────────────────────────────────────────────
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 30, 330)
R.camera.far = 700
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 60
R.orbit.maxPolarAngle = 1.5          // jamais par en dessous
R.monde.traverse((o) => {
  const l = o as unknown as { isDirectionalLight?: boolean; castShadow?: boolean; position: { set(...a: number[]): void }; shadow: { camera: Record<string, number> & { updateProjectionMatrix(): void } } }
  if (l.isDirectionalLight && l.castShadow) {
    l.position.set(-6, 9, 18)
    Object.assign(l.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 40 })
    l.shadow.camera.updateProjectionMatrix()
  }
})
// la lumière vise la berge (et pas le pont) : son ombre couvre la grève et le débarcadère
R.monde.traverse((o) => { const l = o as unknown as { isDirectionalLight?: boolean; target?: Object3D }; if (l.isDirectionalLight && l.target) { l.target.position.set(1.5, -1.6, 12.5); R.monde.add(l.target) } })
const cam = new Camera(R)

const TOUT = [...RIVIERE, ...DECOR]
const def = ajouter({ nom: 'berge', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [-4.0, 11.8], lacet: 1.57 }], jeu: 0.002 } as unknown as DefTableau, TOUT)
const T = await Tableau.monter(def, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const poses: Pose[] = placer(T, TOUT)
const M = (id: string) => T.meubles.get(id)!
// Le décor de la berge : sans « y », posé sur le terrain (le pas « dessus » : posé sur un autre tronc du tas).
for (const p of poses) {
  if (!DECOR.includes(p.d) || p.d.y !== undefined) continue
  const [x, z] = p.d.en
  p.o.position.y = hauteur(x, z) + ((p.d as { dessus?: number }).dessus ?? 0)
  p.y = p.o.position.y
}
// les saules penchent : leur pied s'enfonce un peu dans la pente
for (const p of poses) if (p.d.objet === 'hutte_saule') { p.o.position.y -= 0.15; p.y = p.o.position.y }
const plume = T.persos.get('plume')!
const monde = monterRiviere(R, M)

// ─── La nature de la berge : fleurs, fougères, buissons sur les pentes (copies des modèles) ───────
const nature = new Group()
R.monde.add(nature)
const greve = (x: number, z: number) => x > BERGE.greve.x0 - 0.4 && z > BERGE.greve.z0 - 0.3 && z < BERGE.greve.z1 + 0.3
const pente = (x: number, z: number) => Math.abs(hauteur(x + 0.35, z) - hauteur(x - 0.35, z)) + Math.abs(hauteur(x, z + 0.35) - hauteur(x, z - 0.35))
const libre = (x: number, z: number) => pente(x, z) < 0.22 && !greve(x, z) && !surSentierBerge(x, z) && hauteur(x, z) > niveau(z) + 0.25 && !(Math.abs(z - BERGE.debarcadere.z) < 1 && Math.abs(x - BERGE.debarcadere.x + 1) < 2) && !(x > -7 && x < -4 && z > 10 && z < 14)
for (const [nom, n, e0, e1, g] of [['fleurs', 40, 0.8, 1.2, 21], ['fougere', 24, 0.8, 1.3, 22], ['buisson', 14, 0.8, 1.2, 23]] as const) {
  const m = M(`modele.${nom}`).racine
  m.visible = false
  const pts = [...semer(n, -10, -4, 6, 17, libre, g), ...semer(Math.round(n / 2), 6, 11, 9, 17.5, libre, g + 10)]
  pts.forEach(([x, z], i) => {
    const c = m.clone()
    c.visible = true
    c.position.set(x, hauteur(x, z) - 0.05, z)
    c.rotation.y = i * 2.1
    c.scale.setScalar(e0 + ((i * 37) % 10) / 10 * (e1 - e0))
    nature.add(c)
  })
}

// ─── Les écritures : le plan des écureuils porte le texte du défi plan-du-radeau (fiches) ──────────
const DEFI = indexOf(AVENTURE).defis.get('plan-du-radeau')!
const VERSIONS = (['P1', 'P3', 'P5'] as const).filter((v) => DEFI.versions[v]?.texte)
let version = Math.max(0, VERSIONS.indexOf((params.get('version') ?? 'P1') as 'P1'))
let ecrit: Mesh | null = null
function ecrirePlan(): void {
  ecrit?.removeFromParent()
  ecrit = ecrire(R.renderer, M('plan'), 'texte', DEFI.versions[VERSIONS[version]]!.texte!, { matiere: 'papier', ecriture: 'imprimerie' }, 6)
  $('#texte').textContent = `Plan ${VERSIONS[version]}`
}
ecrirePlan()

// ─── Le radeau ───────────────────────────────────────────────────────────────────────────────────
const troncs = [1, 2, 3, 4].map((k) => M(`tronc.${k}`))
const radeau = new Radeau(M('chantier'), M('debarcadere'), troncs, { corde: M('attache.corde'), lianes: M('attache.lianes') }, niveau)
const emplacements = new Emplacements(M('chantier'), 1.2)
let traversee: { debut: number; sens: 'est' | 'ouest' } | null = null
let horloge = 0
function placerPlume(): void {
  const e = radeau.etat
  if (e === 'a-l-eau' && traversee) return                       // sur le radeau : suivi dans poser()
  const [meuble, place] = e === 'au-ponton' || (e === 'a-l-eau' && !traversee) ? ['debarcadere', 'plume'] : ['chantier', 'plume']
  const o = M(meuble), pl = o.fiche.places![place]
  o.racine.updateMatrixWorld(true)
  const p = o.racine.localToWorld(new Vector3(pl.en[0], meuble === 'debarcadere' ? -1.55 : 0, pl.en[1]))
  if (meuble === 'chantier') p.y = hauteur(p.x, p.z)
  plume.racine.position.copy(p)
  plume.racine.rotation.y = pl.lacet + o.racine.rotation.y
}
function mettre(e: EtatRadeau, a: Attache = radeau.attache): void {
  traversee = null
  radeau.montrer(e, a)
  if (e === 'a-l-eau') traversee = { debut: horloge, sens: 'est' }
  emplacements.occupes.clear()
  for (let k = 1; k <= Math.min(4, ETATS_RADEAU.indexOf(e)); k++) emplacements.occupes.add(`place.${placeDuRang(k)}`)
  emplacements.allumer(ETATS_RADEAU.indexOf(e) < 4 ? emplacements.places.map((p) => p.nom).filter((n) => !emplacements.occupes.has(n)) : [])
  M('corde').racine.visible = a === 'corde' && ETATS_RADEAU.indexOf(e) < ETATS_RADEAU.indexOf('attache')
  placerPlume()
  pousse.armer(e === 'attache')
  tenir.armer(e === 'troncs-4' && a === 'lianes')
  document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => b.classList.toggle('actif', b.dataset.etat === e))
  document.querySelectorAll<HTMLButtonElement>('[data-attache]').forEach((b) => b.classList.toggle('actif', b.dataset.attache === a))
  $('#quoi').textContent = DIT[e]
}
const DIT: Record<EtatRadeau, string> = {
  vide: 'Le chantier vide : deux rondins sur la grève, les quatre troncs au tas, le plan des écureuils. Touche un emplacement pour y poser un tronc.',
  'troncs-1': 'Un tronc posé sur le chantier.', 'troncs-2': 'Deux troncs posés.', 'troncs-3': 'Trois troncs posés.', 'troncs-5': 'Un de trop.',
  'troncs-4': 'Les quatre troncs côte à côte. Avec les lianes : garde le doigt sur les lianes pendant que les écureuils tressent.',
  attache: 'Attaché (deux tours à chaque bout). Garde le doigt sur le radeau pour le pousser jusqu\'à l\'eau.',
  'a-l-eau': 'Le radeau flotte : le courant le fait dériver un peu vers l\'aval, puis il accoste au débarcadère de la rive est.',
  'au-ponton': 'Le radeau amarré au débarcadère de la rive est : il y reste pour les traversées suivantes.',
}

// ─── Les gestes de la page d'essai : poser un tronc (Emplacements), tenir les lianes et pousser (Maintenir) ─────
const canvas = $<HTMLCanvasElement>('#vue')
const rayon = new Raycaster()
const souris = new Vector2()
function viser(x: number, y: number): Raycaster {
  souris.set((x / canvas.clientWidth) * 2 - 1, -(y / canvas.clientHeight) * 2 + 1)
  rayon.setFromCamera(souris, R.camera)
  return rayon
}
function zoneDe(o: Objet, nom: string): Mesh {
  const z = o.fiche.zones![nom]
  const m = new Mesh(new BoxGeometry(z.demi[0] * 2, z.demi[1] * 2, z.demi[2] * 2), new MeshBasicMaterial({ visible: false }))
  m.position.set(...z.centre)
  return m
}
const zoneRadeau = zoneDe(M('chantier'), 'radeau')
radeau.groupe.add(zoneRadeau)
const zoneLianes = zoneDe(M('lianes'), 'lianes')
M('lianes').racine.add(zoneLianes)
const pousse = new Maintenir(canvas, {
  duree: 3.2, retour: 2.5, orbite: R.orbit,
  touche: (x, y) => viser(x, y).intersectObject(zoneRadeau, false).length > 0,
  avance: (p) => radeau.pousser(p),
  fini: () => mettre('a-l-eau'),
})
const tenir = new Maintenir(canvas, {
  duree: 2.6, retour: 2.0, orbite: R.orbit,
  touche: (x, y) => viser(x, y).intersectObject(zoneLianes, false).length > 0,
  avance: (p) => { M('lianes').racine.rotation.z = -0.12 * p },
  fini: () => { M('lianes').racine.rotation.z = 0; mettre('attache', 'lianes') },
})
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  const r = viser(e.offsetX, e.offsetY)
  emplacements.survol(r)
  const prend = (radeau.etat === 'attache' && r.intersectObject(zoneRadeau, false).length > 0) || (radeau.etat === 'troncs-4' && radeau.attache === 'lianes' && r.intersectObject(zoneLianes, false).length > 0)
  canvas.style.cursor = prend ? 'grab' : emplacements.touche(r) ? 'pointer' : ''
})
canvas.addEventListener('click', (e) => {
  const k = emplacements.touche(viser(e.offsetX, e.offsetY))
  if (!k) return
  // au banc : le tronc suivant du tas est posé (le geste « porter-poser » du lot PE se branche ici dans le tableau jouable)
  const n = Math.min(4, ETATS_RADEAU.indexOf(radeau.etat) + 1)
  mettre(ETATS_RADEAU[n])
})

// ─── Les places de Noisette et Moka (le fil des personnages les fera) ─────────────────────────────
const places = new Group()
places.visible = false
R.monde.add(places)
for (const [nom, c] of [['plume', '#2F6FD0'], ['noisette', '#C0702F'], ['moka', '#8A4A2A']] as const) {
  const o = M('chantier'), pl = o.fiche.places![nom]
  const d = new Mesh(new CircleGeometry(0.16, 24), new MeshBasicMaterial({ color: c, transparent: true, opacity: 0.7, depthWrite: false }))
  d.rotation.x = -Math.PI / 2
  d.position.set(o.position.x + pl.en[0], hauteur(o.position.x + pl.en[0], o.position.z + pl.en[1]) + 0.02, o.position.z + pl.en[1])
  places.add(d)
}

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────
const VUES: Record<string, [number[], string, number]> = {
  large: [[2.6, 2.3, 21.5, -1.2, -0.3, 8.5], 'La berge aux saules, en aval du pont : la grève, le chantier, le débarcadère en face ; le pont et la montagne au fond', 58],
  chantier: [[-5.6, -0.55, 14.6, -3.2, -1.5, 11.3], 'Le chantier : deux rondins, quatre emplacements, le tas de troncs, la corde et les lianes', 50],
  traversee: [[-4.2, -0.6, 15.6, 3.0, -1.8, 11.4], 'La traversée : le radeau dérive un peu vers l\'aval avant d\'accoster en face', 55],
  debarcadere: [[3.4, -0.6, 16.4, 6.6, -1.5, 12.7], 'Le débarcadère de la rive est : le ponton, la bitte, l\'escalier vers le chemin de la halte', 50],
  est: [[7.6, 1.2, 16.2, -3.0, -1.3, 10.6], 'Depuis la rive est : le débarcadère, la berge aux saules en face, le pont et le moulin en amont', 55],
  pont: [[-2.4, -0.7, 14.4, 0.5, -0.4, 0.5], 'Vers l\'amont : le pont du moulin, la rive est boisée, la montagne au loin', 55],
}
const NOMS: Record<string, string> = { large: 'Le lieu', chantier: 'Chantier', plan: 'Le plan', traversee: 'Traversée', debarcadere: 'Débarcadère', est: 'Rive est', pont: 'Vers le pont' }
$('#vues').innerHTML = ['large', 'chantier', 'plan', 'traversee', 'debarcadere', 'est', 'pont'].map((k) => `<button data-vue="${k}">${NOMS[k]}</button>`).join('')
let vueActive = 'large'
function cadrer(nom: string): void {
  vueActive = nom
  cam.ouvrir(null)
  if (nom === 'plan') {
    R.camera.fov = 45
    R.camera.updateProjectionMatrix()
    cam.poser(vueDePres(M('plan'), 'texte', R.camera, 2.9))
    $('#quoi').textContent = 'Le plan des écureuils : leur « radeau volant » dessiné (sans mot), et le texte du défi écrit dessous'
  } else {
    const [v, quoi, fov] = VUES[nom] ?? VUES.large
    R.camera.fov = fov
    R.camera.updateProjectionMatrix()
    cam.poser(v)
    $('#quoi').textContent = quoi
  }
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
const NOMS_ETATS: Record<EtatRadeau, string> = { vide: 'Vide', 'troncs-1': '1', 'troncs-2': '2', 'troncs-3': '3', 'troncs-4': '4', 'troncs-5': '5', attache: 'Attaché', 'a-l-eau': 'À l\'eau', 'au-ponton': 'Amarré' }
$('#etats').innerHTML = ETATS_RADEAU.map((e) => `<button data-etat="${e}">${NOMS_ETATS[e]}</button>`).join('')
document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => (b.onclick = () => mettre(b.dataset.etat as EtatRadeau)))
document.querySelectorAll<HTMLButtonElement>('[data-attache]').forEach((b) => (b.onclick = () => mettre(radeau.etat, b.dataset.attache as Attache)))
$('#texte').onclick = () => { version = (version + 1) % VERSIONS.length; ecrirePlan() }
$<HTMLButtonElement>('[data-voir="places"]').onclick = (e) => { places.visible = !places.visible; (e.target as HTMLElement).classList.toggle('actif', places.visible) }
$<HTMLButtonElement>('[data-voir="plume"]').classList.add('actif')
$<HTMLButtonElement>('[data-voir="plume"]').onclick = (e) => { plume.racine.visible = !plume.racine.visible; (e.target as HTMLElement).classList.toggle('actif', plume.racine.visible) }
// la barre d'essai se replie (sur un téléphone couché, elle cachait les lianes : le robot au doigt touchait un bouton) ;
// repliée d'office sur un petit écran, comme au port de nuit
const plier = (on: boolean) => { $('#barre').classList.toggle('plie', on); $('#plier').classList.toggle('actif', !on) }
$('#plier').onclick = () => plier(!$('#barre').classList.contains('plie'))
plier(innerHeight < 500)
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = [...new Set(DECOR.map((d) => d.objet))]
$('#mesures').innerHTML = `<p><b>La berge aux saules et le radeau</b> (le monde de la rivière en plus : voir la page du pont)</p><table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round((fi.mesures.glb + fi.mesures.png) / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>` }).join('')}</table>
  <p>Le texte du plan vient des fiches (défi plan-du-radeau). Places : <span style="color:#2F6FD0">Plume</span>, <span style="color:#C0702F">Noisette</span>, <span style="color:#8A4A2A">Moka</span>.</p>`

// ─── La nature vit : libellules au ras de l'eau, papillons ─────────────────────────────────────────
function vivre(t: number): void {
  for (const [i, p] of poses.entries()) {
    const id = p.d.id ?? '', o = p.o, [x, z] = p.d.en, ph = i * 1.37
    if (id.startsWith('libellule.')) {
      const u = t * 0.5 + ph, a = (Math.floor(u) + Math.min(1, (u % 1) * 2.5)) * 1.9
      const zz = z + Math.sin(a * 1.3) * 0.9
      o.position.set(x + Math.cos(a) * 1.2, niveau(zz) + (p.d.y ?? 0.3) + Math.sin(t * 3.1 + ph) * 0.03, zz)
      o.racine.rotation.set(0, -a - Math.PI / 2, 0)
      o.racine.scale.set(1, 1, 0.35 + 0.65 * Math.abs(Math.sin(t * 40 + ph)))
    } else if (id.startsWith('papillon.')) {
      const a = t * 0.7 + ph
      o.position.set(x + Math.cos(a) * 0.6, hauteur(x, z) + (p.d.y ?? 0.6) + Math.sin(t * 2.3 + ph) * 0.12, z + Math.sin(a * 1.3) * 0.5)
      o.racine.rotation.set(0, -a - Math.PI / 2, 0)
      o.racine.scale.set(1, 1, 0.25 + 0.75 * Math.abs(Math.sin(t * 14 + ph)))
    }
  }
}

// ─── La boucle ───────────────────────────────────────────────────────────────────────────────────
function poser(t: number): void {
  horloge = t
  if (traversee) {
    const u = Math.min(1, (t - traversee.debut) / Radeau.DUREE)
    radeau.traverser(u, traversee.sens)
    if (u >= 1) { traversee = null; radeau.etat = 'au-ponton'; placerPlume(); document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => b.classList.toggle('actif', b.dataset.etat === 'au-ponton')) }
  }
  radeau.placer(t)
  if (traversee) { plume.racine.position.copy(radeau.dessus()); plume.racine.rotation.y = radeau.groupe.rotation.y + Math.PI / 2 }
  plume.mouvoir(t)
  if (!traversee) plume.poserPieds()
  plume.racine.updateMatrixWorld(true)
  animer(poses, t)
  vivre(t)
  monde.image(t)
}
mettre((params.get('etat') as EtatRadeau) ?? 'vide', (params.get('attache') as Attache) ?? 'corde')
cadrer(params.get('vue') ?? 'large')
const debut = performance.now()
let avant = 0
R.renderer.setAnimationLoop(() => {
  const t = Math.max(0, (performance.now() - debut) / 1000)
  cam.image(Math.min(0.1, t - avant))
  avant = t
  garderAuDessus(R.camera.position, (x, z) => Math.max(hauteur(x, z), niveau(z)))
  poser(t)
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs) et le robot.
declare global { interface Window { essai: unknown } }
window.essai = {
  /** x : l'instant ; v : « état:vue » ou « état:vue:attache » ; u (option) : où en est la traversée (0 à 1), ou la poussée (état attache). */
  voir(x: number, v: string, u?: number) {
    R.renderer.setAnimationLoop(null)
    const [e, w, a] = (v || 'vide:large').split(':')
    mettre(e as EtatRadeau, (a as Attache) || 'corde')
    cadrer(w ?? 'large')
    cam.image(10)
    if (u !== undefined && e === 'attache') radeau.pousser(u)
    if (u !== undefined && e === 'a-l-eau') traversee = { debut: x - u * Radeau.DUREE, sens: 'est' }
    poser(x)
    R.renderer.render(R.monde, R.camera)
  },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'places') places.visible = on; if (o === 'plume') plume.racine.visible = on },
  mettre, radeau, pousse, tenir, emplacements, plier,
  vue: () => vueActive,
  /** Où est, à l'écran (pixels du canvas), un emplacement du chantier (« place.2 »), le radeau ou les lianes : pour le robot. */
  ecran(nom: string) {
    const m = nom === 'radeau' ? zoneRadeau : nom === 'lianes' ? zoneLianes : emplacements.places.find((p) => p.nom === nom)?.zone
    if (!m) return null
    m.updateMatrixWorld(true)
    const v = new Vector3().setFromMatrixPosition(m.matrixWorld).project(R.camera)
    return { x: (v.x + 1) / 2 * canvas.clientWidth, y: (1 - v.y) / 2 * canvas.clientHeight }
  },
  etat: () => radeau.etat,
  regler() {},
}
