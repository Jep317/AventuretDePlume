// Banc d'essai de l'album du Capitaine (lot ED3 du mystère, 24/12) : au bout du quai, sur la moitié libre de son banc.
// On touche l'album fermé : il s'ouvre à la page des gardiens ; on la touche : elle se lit de près (src/lire.ts).
// Le jeu annexe 17 (JA9) reprend le même objet : `poserAlbum` ne sait rien de cette page-ci.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Color, Fog, Raycaster, Vector2, Vector3 } from 'three'
import { AlbumDuCapitaine, MARGE_PAGE, pageDesGardiens } from './album-du-capitaine'
import { Camera } from './camera'
import { mainVers } from './deux-mains'
import { ajouter, animer, lire, placer } from './decor'
import { Lecture } from './lire'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Vivant, vivre } from './vie'
import { GARDIENS } from '../../../src/adventure/histoire/gardiens'
import QUAI from '../scene/quai.decor.json'
import ALBUM from '../scene/album.decor.json'
import './page.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{plume,capitaine}/{plume,capitaine}.glb', '../modele/objets/quai{,_album,_album_ferme,_banc_capitaine,_bitte,_bouee,_bout,_cabane,_casier_homard,_corde,_filet_lettre,_mer,_panier_poissons,_reverbere,_rive,_tonneau}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,capitaine}/{plume,capitaine}.png', '../modele/objets/quai{,_album,_album_ferme,_banc_capitaine,_bitte,_bouee,_bout,_cabane,_casier_homard,_corde,_filet_lettre,_mer,_panier_poissons,_reverbere,_rive,_tonneau}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,capitaine}/{plume,capitaine}.json', '../modele/objets/quai{,_album,_album_ferme,_banc_capitaine,_bitte,_bouee,_bout,_cabane,_casier_homard,_corde,_filet_lettre,_mer,_panier_poissons,_reverbere,_rive,_tonneau}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!

const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)

const DECOR = [...lire(QUAI).filter((d) => FICHES[`../modele/objets/${d.objet}.json`] && d.scene !== 'mer'), ...lire(ALBUM)]
const DEF = ajouter({
  nom: "L'album du Capitaine", jeu: 0.002, objets: [], meubles: [{ id: 'quai', objet: 'quai', en: [0, 0] }],
  personnages: [{ id: 'capitaine', modele: 'capitaine', sur: 'banc-capitaine', place: 'assis' }, { id: 'plume', modele: 'plume', en: [-4.5, 0.3], lacet: -2.3 }],
} as unknown as DefTableau, DECOR)
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 20, 75)
R.orbit.minDistance = 0.12
const T = await Tableau.monter(DEF, res)
const poses = placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
const cam = new Camera(R)
const album = new AlbumDuCapitaine(R.renderer, T.meubles.get('album')!, T.meubles.get('album.ferme')!)
const lecture = new Lecture(cam, { boite: $('#lecture-pres'), texte: $('#ecrit') })
let longueur = 0
const PAGE = pageDesGardiens(GARDIENS.map((g) => g.nom))
const LONGUEURS = ['P1', 'P3', 'P5'] as const, NOMS = ['court', 'moyen', 'long']
album.ecrire(PAGE[LONGUEURS[longueur]])

const VUES: Record<string, [number[], string]> = {
  quai: [[-1.9, 2.4, 5.2, -4.5, 0.3, -0.2], 'Le bout du quai, comme dans la tournée'],
  banc: [[-5.15, 1.15, 1.75, -5.42, 0.4, -0.5], 'Le banc du Capitaine et son album'],
  album: [[-4.98, 0.95, 0.27, -5.3, 0.28, -0.64], "L'album"],
}
function cadrer(nom: string): void {
  R.camera.fov = 40
  R.camera.updateProjectionMatrix()
  cam.poser(VUES[nom][0], true)
  $('#quoi').textContent = VUES[nom][1]
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => cadrer(b.dataset.vue!)))
const basculer = (o = !album.ouvert) => { album.ouvrir(o); $('#ouvrir').textContent = o ? 'Fermer' : 'Ouvrir' }
$('#ouvrir').onclick = () => basculer()
$('#longueur').onclick = () => { longueur = (longueur + 1) % 3; album.ecrire(PAGE[LONGUEURS[longueur]]); $('#longueur').textContent = `Texte ${NOMS[longueur]}` }
const lirePage = () => { basculer(true); $('#barre').hidden = true; return lecture.approcher(album.livre, 'texte', album.texte, album.style, 1.4, MARGE_PAGE) }
$('#lire').onclick = () => void lirePage()
$('#j-ai-lu').onclick = () => { $('#barre').hidden = false; void lecture.revenir() }

const rayon = new Raycaster()
canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect()
  rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), R.camera)
  if (!album.touche(rayon)) return
  if (album.ouvert) void lirePage()
  else basculer(true)
})

const vies = new Map([...T.persos].map(([id, b], i) => [id, new Vivant(b, { graine: 5 + i })]))
let t = 0
function image(dt: number): void {
  t += dt
  cam.image(dt)
  animer(poses, t)
  const plume = T.persos.get('plume')!, capitaine = T.persos.get('capitaine')!
  for (const [id, b] of T.persos) {
    const vie = vies.get(id)!
    vie.image(dt)
    const autre = id === 'plume' ? capitaine : plume
    vivre(b, vie, { t, regard: album.ouvert ? album.centre() : autre.versMonde(autre.position('head')), humeur: { content: 0.4 } })
  }
  // Sa main du côté de l'album se pose sur son genou : le bras ne passe plus devant la page de gauche.
  const genou = capitaine.position('shinL')
  mainVers(capitaine, 'L', capitaine.versMonde(genou.add(new Vector3(0.035, 0.085, 0))), new Vector3(-0.25, -1, 0), new Vector3(0, -0.25, 1), album.ouvert ? 1 : 0)
}
cadrer('banc')
let avant = performance.now()
R.renderer.setAnimationLoop(() => { const n = performance.now(); image(Math.min(0.1, Math.max(0, (n - avant) / 1000))); avant = n; R.renderer.render(R.monde, R.camera) })

declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { R.renderer.setAnimationLoop(null); if (vue) cadrer(vue); for (let i = 0; i < 30; i++) image(1 / 30); t = x; image(0); R.renderer.render(R.monde, R.camera) },
  ouvrir: (o: boolean) => basculer(o), ouvert: () => album.ouvert, lecture: () => !$('#lecture-pres').hidden, ecrits: () => R.ecrits(),
  ecran(nom: string) { const p = album.centre().project(R.camera), r = canvas.getBoundingClientRect(); void nom; return [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height] },
}
