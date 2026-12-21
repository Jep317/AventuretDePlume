// Les grottes (lot RG de la tranche 3, solution D du pont), page d'essai du décor : on regarde les deux lieux, sans
// geste. L'entrée (scene/grottes-entree.decor.json) et la galerie (scene/galerie.decor.json), montées par
// src/grottes-monde.ts (que la page de jeu du lot JD reprend). Plume est là pour l'échelle ; Mamie Bérénice viendra du
// fil des personnages (places « mamie » de la bouche et du carrefour). Aucun texte n'est peint : l'inscription de la
// cloche et les plaques du carrefour sont gravées depuis les fiches (pont.ts : inscription-de-la-cloche,
// plaques-du-carrefour), versions P1, P3, P5.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { AVENTURE } from '../../../src/adventure/histoire'
import { DirectionalLight, type Mesh } from 'three'
import { Camera } from './camera'
import { ajouter, lire, placer } from './decor'
import { monterEntree, monterGalerie } from './grottes-monde'
import { CHEMINS, STYLE, cheminCorde, le_long } from './grottes-relief'
import { ecrire, type Style } from './lire'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import FICHIER_ENTREE from '../scene/grottes-entree.decor.json'
import FICHIER_GALERIE from '../scene/galerie.decor.json'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,hutte_roseaux,place_papillon}.glb', '../modele/objets/grottes_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,hutte_roseaux,place_papillon}.png', '../modele/objets/grottes_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{arbre_sapin,village_arbre,hutte_buisson,hutte_fougere,hutte_fleurs,hutte_bouleau,hutte_souche,hutte_roseaux,place_papillon}.json', '../modele/objets/grottes_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
// Le style (bouton « Style ») : « doux » (palette resserrée) ou « detaille » ; il se choisit au chargement (#style=…).
STYLE.doux = new URLSearchParams(location.hash.slice(1)).get('style') !== 'detaille'
const DOUBLES = new Set(['grottes_bouche', 'grottes_cloche', 'grottes_carrefour'])
const DECOR = [...lire(FICHIER_ENTREE), ...lire(FICHIER_GALERIE)].map((d) => (STYLE.doux && DOUBLES.has(d.objet) ? { ...d, objet: d.objet + '_doux' } : d))
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)

const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.orbit.maxDistance = 30
R.monde.traverse((o) => {
  const l = o as DirectionalLight
  if (l.isDirectionalLight && l.castShadow) {
    l.position.set(6, 11, 7)
    Object.assign(l.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 40 })
    l.shadow.camera.updateProjectionMatrix()
  }
})
const def = ajouter({ nom: 'grottes', meubles: [], objets: [], jeu: 0.002, personnages: [{ id: 'plume', modele: 'plume', en: [0, 0], lacet: 0 }] } as unknown as DefTableau, DECOR)
const T = await Tableau.monter(def, res)
placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
const M = (id: string): Objet => { const o = T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
const plume = T.persos.get('plume')!
const entree = monterEntree(R, M)
const galerie = monterGalerie(R, M, plume.racine)
R.monde.add(entree.groupe, galerie.groupe)
// Les deux crochets de la corde-guide, au bout de la corde (le crochet sort vers +z de son piquet, la corde y est nouée).
{
  const pts = cheminCorde()
  for (const [id, a, b] of [['crochet.entree', pts[0], pts[1]], ['crochet.sortie', pts[pts.length - 1], pts[pts.length - 2]]] as const) {
    const o = M(id).racine
    const d = b.clone().sub(a).setY(0).normalize()
    o.rotation.y = Math.atan2(d.x, d.z)
    o.position.set(a.x - d.x * 0.15, a.y - 0.83, a.z - d.z * 0.15)
  }
}
const cam = new Camera(R)

// ─── Les écrits gravés : ils viennent des fiches (pont.ts), jamais de l'atelier ────────────────────
const DEFIS = indexOf(AVENTURE).defis
const inscription = DEFIS.get('inscription-de-la-cloche')!
const plaques = DEFIS.get('plaques-du-carrefour')!
const VERSIONS = ['P1', 'P3', 'P5'] as const
let version = Math.max(0, VERSIONS.indexOf((params.get('version') ?? 'P1') as 'P1'))
const PIERRE: Style = { matiere: 'pierre', ecriture: 'gravee' }
const BOIS: Style = { matiere: 'bois', ecriture: 'gravee' }
let ecrits: Mesh[] = []
function graver(): void {
  for (const m of ecrits) m.removeFromParent()
  const v = VERSIONS[version]
  ecrits = [ecrire(R.renderer, M('cloche-des-grottes'), 'inscription', inscription.versions[v]!.texte!, PIERRE, 4)]
  for (const nom of ['sortie', 'salle']) ecrits.push(ecrire(R.renderer, M('carrefour'), nom, plaques.versions[v]!.parObjet![nom], BOIS, 2))
  $('#texte').textContent = `Texte ${v}`
}
graver()

// ─── Les lieux, les vues, les états ───────────────────────────────────────────────────────────────
type Lieu = 'entree' | 'galerie'
/** Une vue le long d'une galerie : l'œil en u0 (à `h` du sol, décalé de `d` vers la droite), le regard vers u1. */
function long(ch: keyof typeof CHEMINS, u0: number, u1: number, h = 1.2, d = 0, hv = 0.9): number[] {
  const a = le_long(CHEMINS[ch], u0), b = le_long(CHEMINS[ch], u1)
  const o = a.p.clone().addScaledVector(a.droite, d)
  return [o.x, o.y + h, o.z, b.p.x, b.p.y + hv, b.p.z]
}
const VUES: Record<Lieu, Record<string, [number[], string, number?, [keyof typeof CHEMINS, number]?]>> = {
  entree: {
    large: [[0.9, 1.9, 7.4, 0.1, 0.75, -1.8], 'L\'entrée des grottes, sur la colline à l\'ouest de la rivière : la bouche noire, la vieille cloche à gauche, le ruisseau à droite', 50],
    bouche: [[0.4, 1.0, 1.6, 0, 0.8, -2.4], 'La bouche : on ne voit pas le fond ; le crochet et le rouleau de la corde-guide à droite', 50],
    cloche: [[-1.75, 0.9, 0.35, -2.4, 0.75, -1.15], 'La vieille cloche, sa corde à hauteur d\'aile, et la pierre où l\'inscription est gravée', 50],
    pierre: [[-2.05, 0.65, -0.35, -2.22, 0.2, -0.8], 'L\'inscription gravée (texte des fiches, P1, P3 ou P5)', 45],
    vallee: [[-0.5, 2.2, 2.5, 30, 1, -25], 'Vers l\'est : la pente, le ruisseau qui dévale, la rivière en bas, la montagne du Grand Sapin et sa lanterne', 55],
  },
  galerie: {
    large: [[0.2, 1.25, -7.2, 0.3, 0.9, -11.4], 'La galerie dans le noir : la corde le long de la paroi gauche, plus loin le carrefour et ses deux plaques', 55],
    entree: [[0.0, 1.2, 1.6, -0.3, 0.8, -4], 'En entrant : le jour de la bouche derrière, la corde nouée au crochet, la galerie qui s\'enfonce', 55, ['entree', 0.2]],
    porte: [long('entree', 0.42, 0.62, 1.1, -0.55, 0.75).map((v, i) => (i === 3 ? v + 1.5 : v)), 'La porte de bois, dans sa niche : fermée, elle ne s\'ouvre pas', 50, ['entree', 0.56]],
    carrefour: [[0.75, 1.3, -8.9, 0.3, 0.9, -11.4], 'Le carrefour : deux plaques gravées, deux galeries (à gauche, elle monte ; à droite, elle descend)', 50],
    sortie: [long('sortie', 0.7, 1, 1.55, 0.3, 0.45), 'La sortie du haut : le jour, la corde nouée au crochet, la tache violette sur la corde', 50, ['sortie', 0.84]],
  },
}
let ici: Lieu = 'entree'
function aller(l: Lieu): void {
  ici = l
  entree.entrer(false); galerie.entrer(false)
  if (l === 'entree') { entree.entrer(true); entree.groupe.add(plume.racine); plume.racine.position.set(0.15, 0, -1.05); plume.racine.rotation.y = Math.PI }
  else { galerie.entrer(true); galerie.groupe.add(plume.racine); plume.racine.position.set(-0.35, 0.35, -9.9); plume.racine.rotation.y = Math.PI * 0.95 }
  $('#vues').innerHTML = Object.keys(VUES[l]).map((v) => `<button data-vue="${v}">${{ large: 'Le lieu', bouche: 'Bouche', cloche: 'Cloche', pierre: 'Inscription', vallee: 'La vallée', entree: 'En entrant', porte: 'Porte', carrefour: 'Carrefour', sortie: 'Sortie' }[v]}</button>`).join('')
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
  $('#etats').innerHTML = l === 'entree'
    ? '<button data-etat="sonner">Tirer la corde</button><button data-etat="rouleau" class="actif">Rouleau</button>'
    : '<button data-etat="corde-0">Sans corde</button><button data-etat="corde-5">Corde à moitié</button><button data-etat="corde-1">Corde posée</button><button data-etat="tache">Tache</button><button data-etat="lumiere" class="actif">Lumière</button>'
  document.querySelectorAll<HTMLButtonElement>('[data-etat]').forEach((b) => (b.onclick = () => etat(b.dataset.etat!, b)))
  document.querySelectorAll<HTMLButtonElement>('[data-lieu]').forEach((b) => b.classList.toggle('actif', b.dataset.lieu === l))
  cadrer('large')
}
function cadrer(nom: string): void {
  const [v, quoi, fov, ou] = VUES[ici][nom] ?? VUES[ici].large
  // dans la galerie, Plume (et sa lumière) est là où l'on regarde
  if (ici === 'galerie') {
    if (ou) { const a = le_long(CHEMINS[ou[0]], ou[1]); plume.racine.position.copy(a.p); plume.racine.rotation.y = Math.atan2(a.t.x, a.t.z) }
    else { plume.racine.position.set(-0.35, 0.35, -9.9); plume.racine.rotation.y = Math.PI * 0.95 }
  }
  cam.ouvrir(fov ?? 50)
  R.cadrer(v)
  $('#quoi').textContent = quoi
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
let corde = 1, tache = true
function etat(e: string, b?: HTMLElement): void {
  if (e === 'sonner') entree.sonner()
  else if (e === 'rouleau') { const r = M('rouleau').racine; entree.rouleau(!r.visible); b?.classList.toggle('actif', r.visible) }
  else if (e.startsWith('corde-')) { corde = e === 'corde-5' ? 0.5 : Number(e.slice(6)); galerie.derouler(corde); galerie.tache(tache && corde >= 1) }
  else if (e === 'tache') { tache = !tache; galerie.tache(tache && corde >= 1); b?.classList.toggle('actif', tache) }
  else if (e === 'lumiere') { galerie.lumiere.allumee = !galerie.lumiere.allumee; b?.classList.toggle('actif', galerie.lumiere.allumee) }
  document.querySelectorAll<HTMLButtonElement>('[data-etat^="corde-"]').forEach((x) => x.classList.toggle('actif', x.dataset.etat === `corde-${corde === 0.5 ? 5 : corde}`))
  if (e !== 'tache') $<HTMLButtonElement>('[data-etat="tache"]')?.classList.toggle('actif', tache)
}

let avant = 0
function poser(t: number): void {
  const dt = Math.min(0.1, Math.max(0, t - avant)); avant = t
  plume.mouvoir(t)
  plume.poserPieds()
  plume.racine.updateMatrixWorld(true)
  entree.image(t, dt || 1 / 60)
  galerie.image(t, dt || 1 / 60)
  cam.image(dt)
}

document.querySelectorAll<HTMLButtonElement>('[data-lieu]').forEach((b) => (b.onclick = () => aller(b.dataset.lieu as Lieu)))
$<HTMLButtonElement>('[data-voir="plume"]').classList.add('actif')
$<HTMLButtonElement>('[data-voir="plume"]').onclick = (e) => { plume.racine.visible = !plume.racine.visible; (e.target as HTMLElement).classList.toggle('actif', plume.racine.visible) }
$('#style').textContent = STYLE.doux ? 'Style doux' : 'Style détaillé'
$('#style').onclick = () => {
  const p = new URLSearchParams(location.hash.slice(1))
  p.set('style', STYLE.doux ? 'detaille' : 'doux')
  p.set('lieu', ici)
  location.hash = p.toString()
  location.reload()
}
$('#texte').onclick = () => { version = (version + 1) % VERSIONS.length; graver() }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const noms = [...new Set(DECOR.map((d) => d.objet))]
const lignes = noms.map((id) => { const fi = FICHES[`../modele/objets/${id}.json`] as FicheO; return [fi, fi.mesures.glb + fi.mesures.png] as const })
$('#mesures').innerHTML = `
  <p><b>Les grottes : l'entrée et la galerie</b></p>
  <table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${lignes.map(([fi, o]) => `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round(o / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>`).join('')}</table>
  <p>Le terrain, le ruisseau, la rivière, le tunnel, la corde et les cristaux sont tirés par la page. L'inscription et les plaques sont gravées depuis les fiches.</p>`

galerie.derouler(1)
galerie.tache(true)
aller(params.get('lieu') === 'galerie' ? 'galerie' : 'entree')
if (params.get('vue')) cadrer(params.get('vue')!)
const debut = performance.now()
R.renderer.setAnimationLoop(() => {
  poser(Math.max(0, (performance.now() - debut) / 1000))
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs) et le robot.
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) cadrer(vue); poser(x); R.renderer.render(R.monde, R.camera) },
  aller(l: Lieu) { aller(l) },
  etat,
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'plume') plume.racine.visible = on },
  regler() {},
}
