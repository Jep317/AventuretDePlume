// Banc d'essai du geste commun « comparer » (src/comparer.ts, lot EG du mystère, 24/12), sans moteur.
// La poste au matin, avec son tableau d'enquête (scene/enquete.decor.json). Les deux emplacements sont ici sur une planche
// d'essai, au-dessus du vieux meuble : au jeu, ce sont ceux du décor (lot ED1), lus par `emplacementsDe`.
//   - « Des écritures » : les deux lettres violettes (la même main), le poème bleu (tout petit), le mot de Gisèle (attaché) ;
//   - « Des réveils » : trois réveils, deux à la même heure. Rien du geste n'est propre aux lettres : l'horloge détraquée
//     s'en resservira pour les montres.
// Règle DU BANC (au jeu, le moteur juge) : `REPONSE`, plus bas. Les écrits viennent des fiches de l'histoire.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Raycaster, Vector2, Vector3, type Object3D } from 'three'
import { DEFIS_MONTAGNE } from '../../../src/adventure/histoire/montagne'
import { DEFIS_PROLOGUE } from '../../../src/adventure/histoire/prologue'
import { Aiguilles } from './aiguilles'
import { cacherBoutons, hautDesBoutons } from './boutons'
import { Camera } from './camera'
import { aComparer, Comparer, COTES, emplacementsDe, type AComparer } from './comparer'
import { ajouter, animer, lire, montrer, placer, type Decor } from './decor'
import { ecrire, type Style } from './lire'
import { ecritAComparer } from './feuille'
import { DELAIS } from './relance'
import { octets, rendu } from './rendu'
import { Objet, Tableau, type DefTableau, type FicheObjet, type Ressources } from './tableau'
import TRI from '../scene/tri.json'
import POSTE from '../scene/poste.decor.json'
import ENQUETE from '../scene/enquete.decor.json'
import TEXTES from '../scene/comparer.textes.json'
import TITRES from '../scene/enquete.textes.json'
import './page.css'
import './bulle.css'

const GLB = import.meta.glob(['../modele/{barnabe,plume}/{barnabe,plume}.glb', '../modele/barnabe/platre.glb', '../modele/objets/{casier_tri,poste,lettre_violette,observatoire_reveil}.glb', '../modele/objets/{poste,ponton_aiguille}_*.glb', '../modele/objets/qg_{enquete,vieux_meuble,poeme_bleu,mot_attache}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{barnabe,plume}/{barnabe,plume}.png', '../modele/barnabe/platre.png', '../modele/objets/{casier_tri,poste,lettre_violette,observatoire_reveil}.png', '../modele/objets/{poste,ponton_aiguille}_*.png', '../modele/objets/qg_{enquete,vieux_meuble,poeme_bleu,mot_attache}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{barnabe,plume}/{barnabe,plume}.json', '../modele/barnabe/platre.json', '../modele/objets/{casier_tri,poste,lettre_violette,observatoire_reveil}.json', '../modele/objets/{poste,ponton_aiguille}_*.json', '../modele/objets/qg_{enquete,vieux_meuble,poeme_bleu,mot_attache}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

for (const [nom, f] of [['Andika', andika], ['Playwrite FR Trad', attachee]] as const) {
  const police = new FontFace(nom, octets(f))
  await police.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(police)
}

// ─── Les choses à comparer ───
type Quoi = 'ecritures' | 'reveils'
const texteDe = (defis: { id: string; versions: object }[], id: string): string => (defis.find((d) => d.id === id)!.versions as { P1: { texte: string } }).P1.texte
/** Qui écrit comment : l'encre et la taille des lettres (m). Bérénice voit mal : gros ; Pépin est timide : tout petit. */
const MAINS: Record<'berenice' | 'pepin' | 'gisele', Style> = {
  berenice: { matiere: 'papier', ecriture: 'imprimerie', encre: '#6A2FA0', haut: 0.016 },
  pepin: { matiere: 'papier', ecriture: 'imprimerie', encre: '#2B4C9B', haut: 0.0075 },
  gisele: { matiere: 'papier', ecriture: 'attachee', haut: 0.02 },
}
const PAPIERS: { id: string; objet: string; main: keyof typeof MAINS; texte: string }[] = [
  { id: 'violette.1', objet: 'lettre_violette', main: 'berenice', texte: texteDe(DEFIS_PROLOGUE, 'lettre-violette-1') },
  { id: 'poeme', objet: 'qg_poeme_bleu', main: 'pepin', texte: texteDe(DEFIS_MONTAGNE, 'poeme-bleu') },
  { id: 'gisele', objet: 'qg_mot_attache', main: 'gisele', texte: texteDe(DEFIS_MONTAGNE, 'mot-de-gisele') },
  { id: 'violette.2', objet: 'lettre_violette', main: 'berenice', texte: texteDe(DEFIS_MONTAGNE, 'lettre-violette-2') },
]
const HEURES: Record<string, number> = { 'reveil.1': 180, 'reveil.2': 210, 'reveil.3': 180 }
const REPONSE = (a: string, b: string): boolean => (a in HEURES ? HEURES[a] === HEURES[b] : mainDe(a) === mainDe(b))
const mainDe = (id: string) => PAPIERS.find((p) => p.id === id)!.main

// ─── Le lieu ───
const REVEILS: Decor[] = Object.keys(HEURES).flatMap((id, k) => [
  { id, objet: 'observatoire_reveil', en: [-1.44, 2.86 - 0.18 * k] as [number, number], lacet: Math.PI / 2, y: 0.732, echelle: 0.9 },
  ...(['heures', 'minutes'] as const).map((a) => ({ id: `${id}.${a}`, objet: `ponton_aiguille_${a}`, en: [0, 0] as [number, number], sur: id, accroche: a, echelle: 0.29 })),
])
const DECOR: Decor[] = [
  ...lire(POSTE), ...lire(ENQUETE).filter((d) => d.id === 'enquete' || d.id === 'vieux_meuble'),
  ...PAPIERS.map((p, k): Decor => ({ id: p.id, objet: p.objet, en: [0, 0], sur: 'enquete', accroche: `tablette.${k + 1}` })),
  ...REVEILS,
]
const base = { ...(TRI as unknown as DefTableau), objets: [] }
delete (base as { geste?: unknown }).geste
base.personnages = [...base.personnages.filter((p) => p.id !== 'plume'), { id: 'plume', modele: 'plume', en: [-0.75, 1.05], lacet: -0.6 }]
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas)
const T = await Tableau.monter(ajouter(base, DECOR), res)
const poses = placer(T, DECOR)
montrer(poses, 'matin')
await R.habiller(T, (c) => PNG['../modele/' + c])
const M = (id: string) => T.meubles.get(id)!
const cam = new Camera(R)
cam.ouvrir(50)
R.orbit.maxDistance = 9

for (const [k, t] of Object.entries(TITRES.cases)) ecrire(R.renderer, M('enquete'), `enquete.${k}`, t, { matiere: 'papier', ecriture: 'imprimerie' }, 1)
for (const p of PAPIERS) {
  ecrire(R.renderer, M(p.id), 'texte', p.texte, MAINS[p.main], 5)
  // L'accroche de la tablette est le bas du papier : on le monte de sa demi-hauteur.
  const o = M(p.id), haut = new Vector3(0, 0, -1).applyQuaternion(o.tour)
  o.position.addScaledVector(haut, aComparer(o, 'texte').face.hauteur / 2 + 0.002)
}
for (const [id, h] of Object.entries(HEURES)) {
  const a = new Aiguilles(M(id), M(`${id}.heures`), M(`${id}.minutes`))
  a.chiffres()
  a.regler(h)
}

/** La planche d'essai : deux places côte à côte, au mur au-dessus du vieux meuble. */
function planche(): Objet {
  const l = 0.24, h = 0.2, ecart = 0.04
  const fiche = {
    id: 'planche_essai', nom: 'Planche d’essai', genre: 'objet', images: {}, volumes: [], prises: [], appuis: [], pose: { hauteur: 0 },
    etiquettes: COTES.map((nom, k) => ({ nom, centre: [(k - 0.5) * (l + ecart), 0, 0.012], largeur: l, hauteur: h, normale: [0, 0, 1] })),
  } as unknown as FicheObjet
  const g = new Group()
  const bois = new Mesh(new BoxGeometry(2 * l + ecart + 0.05, h + 0.05, 0.02), new MeshStandardMaterial({ color: '#8A6038', roughness: 0.9 }))
  g.add(bois, ...[-1, 1].map((c) => { const m = new Mesh(new BoxGeometry(l, h, 0.003), new MeshStandardMaterial({ color: '#C79F6C', roughness: 0.95 })); m.position.set((c * (l + ecart)) / 2, 0, 0.0105); return m }))
  const o = new Objet('planche', fiche, true, 1, g)
  o.position.set(-1.57, 1.18, 2.68)
  o.racine.rotation.y = Math.PI / 2
  R.monde.add(o.racine)
  return o
}
const C = new Comparer(cam, emplacementsDe(planche()))

// ─── Jouer ───
const ECRITS = PAPIERS.map((p) => ecritAComparer(R.renderer, M(p.id), 'texte', p.texte, MAINS[p.main]))
const VUE = [-0.35, 1.2, 2.72, -1.6, 0.98, 2.28]
let quoi: Quoi = params.get('quoi') === 'reveils' ? 'reveils' : 'ecritures'
let choses: AComparer[] = []
let occupe = false
const journal: string[] = []
const noter = (s: string) => { journal.push(s) }
const bulle = (s: string) => { $('#bulle').textContent = s }
/** Le banc n'a pas de voix : la bulle reste le temps de la lire. */
async function dire(s: string): Promise<void> {
  bulle(s)
  noter(`dit ${s}`)
  await new Promise((ok) => setTimeout(ok, params.has('vite') ? 50 : 1600))
}
async function choisir(q: Quoi): Promise<void> {
  cacherBoutons()
  occupe = true
  await C.ranger(VUE)
  quoi = q
  for (const p of PAPIERS) M(p.id).racine.visible = q === 'ecritures'
  for (const id of Object.keys(HEURES)) M(id).racine.visible = q === 'reveils'
  choses = q === 'ecritures' ? ECRITS : Object.keys(HEURES).map((id) => aComparer(M(id), 'cadran'))
  document.querySelectorAll<HTMLButtonElement>('[data-quoi]').forEach((b) => b.classList.toggle('actif', b.dataset.quoi === q))
  bulle(TEXTES.choisir[q])
  occupe = false
}
async function toucher(rayon: Raycaster): Promise<void> {
  if (occupe) return
  if (C.toucher(rayon)) return
  if (C.pret) return
  const pose = C.sous(rayon)
  if (pose !== null) { occupe = true; await C.reprendre(C.ids[pose]!); occupe = false; bulle(TEXTES.choisir[quoi]); return }
  const x = sousLeDoigt(rayon)
  if (!x) return
  occupe = true
  await C.poser(x)
  occupe = false
  noter(`posé ${x.id}`)
  if (C.pret) await questionner()
  else bulle(TEXTES.encore[quoi])
}
async function questionner(): Promise<void> {
  const t = TEXTES[quoi], [a, b] = C.ids as [string, string], juste = REPONSE(a, b) ? 'pareil' : 'different'
  bulle(t.question)
  const r = await C.demander({
    boutons: [{ id: 'pareil', texte: t.pareil }, { id: 'different', texte: t.different }],
    juger: (id) => id === juste,
    aides: t.aides.map((x) => () => dire(x)),
    relances: DELAIS.map((apres) => ({ apres, dire: () => dire(t.relance) })),
  })
  if (!r) return
  noter(`trouvé ${r.id} en ${r.essais}`)
  occupe = true
  await dire(t.fin[juste])
  await C.ranger(VUE)
  bulle(TEXTES.choisir[quoi])
  occupe = false
}
function sousLeDoigt(rayon: Raycaster): AComparer | null {
  const t = rayon.intersectObjects(choses.map((x) => x.racine), true)[0]
  for (let o: Object3D | null = t?.object ?? null; o; o = o.parent) { const x = choses.find((y) => y.racine === o); if (x) return x }
  return null
}
const rayon = new Raycaster()
const viser = (e: PointerEvent) => {
  const r = canvas.getBoundingClientRect()
  rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera)
  return rayon
}
canvas.addEventListener('pointerup', (e) => void toucher(viser(e)))
// À la souris, la main se montre sur ce qui se touche ; rien ne brille.
canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') canvas.style.cursor = !occupe && (C.sous(viser(e)) !== null || (!C.pret && sousLeDoigt(rayon))) ? 'pointer' : '' })
document.querySelectorAll<HTMLButtonElement>('[data-quoi]').forEach((b) => (b.onclick = () => void choisir(b.dataset.quoi as Quoi)))
$('#ranger').onclick = () => void choisir(quoi)

cam.poser(VUE, true)
await choisir(quoi)
let avant = performance.now()
const debut = avant
R.renderer.setAnimationLoop(() => {
  const now = performance.now(), dt = Math.min(0.2, (now - avant) / 1000)
  avant = now
  animer(poses.filter((p) => !choses.some((x) => x.racine === p.o.racine)), (now - debut) / 1000)
  C.image(dt)
  cam.image(dt)
  R.renderer.render(R.monde, R.camera)
})

// ─── Pour le robot (outils/jouer-comparer.cjs) ───
declare global { interface Window { comparer: unknown } }
window.comparer = {
  etat: () => ({ ...C.etat(), occupe, quoi, journal, boutons: hautDesBoutons(), bulle: $('#bulle').textContent }),
  /** Où toucher une chose, à l'écran. */
  ecran(id: string) {
    const x = choses.find((y) => y.id === id)!
    x.racine.updateWorldMatrix(true, false)
    const s = x.racine.localToWorld(x.face.centre.clone()).project(R.camera)
    return [((s.x + 1) / 2) * innerWidth, ((1 - s.y) / 2) * innerHeight]
  },
  /** La boîte du devant d'une chose à l'écran : [gauche, haut, droite, bas]. */
  boite(id: string) {
    const x = choses.find((y) => y.id === id)!, f = x.face, d = new Vector3().crossVectors(f.haut, f.normale)
    x.racine.updateWorldMatrix(true, false)
    const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => x.racine.localToWorld(f.centre.clone().addScaledVector(f.normale, x.profondeur).addScaledVector(d, (a * f.largeur) / 2).addScaledVector(f.haut, (b * f.hauteur) / 2)).project(R.camera))
    const xs = p.map((s) => ((s.x + 1) / 2) * innerWidth), ys = p.map((s) => ((1 - s.y) / 2) * innerHeight)
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
  },
  /** Ce qu'on voit des papiers posés : combien de morceaux, la taille de la feuille, son fond et son encre (le plus clair, le plus foncé). */
  feuilles: () => C.ids.flatMap((id) => {
    const x = choses.find((y) => y.id === id)
    if (!x) return []
    const vus: Mesh[] = []
    x.racine.traverseVisible((m) => { if ((m as Mesh).isMesh) vus.push(m as Mesh) })
    const c = (vus[0]!.material as MeshStandardMaterial).map!.image as HTMLCanvasElement
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    let clair = [0, 0, 0], fonce = [255, 255, 255]
    const somme = (v: number[]) => v[0]! + v[1]! + v[2]!
    for (let k = 0; k < d.length; k += 4) { const v = [d[k]!, d[k + 1]!, d[k + 2]!]; if (somme(v) > somme(clair)) clair = v; if (somme(v) < somme(fonce)) fonce = v }
    return [{ morceaux: vus.length, largeur: x.face.largeur, hauteur: x.face.hauteur, clair, fonce }]
  }),
  /** Où sont toutes les choses, pour vérifier que tout revient à sa place. */
  places: () => choses.map((x) => [x.id, x.racine.parent?.name, ...x.racine.position.toArray(), ...x.racine.quaternion.toArray(), x.racine.scale.x].map((v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v))),
}
