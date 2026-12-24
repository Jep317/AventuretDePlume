// Banc d'essai des objets de la fête (lot FD3, 24/12), sans moteur : cinq coins d'un pré, un par moment de la fête.
// La charrette chargée avec Barnabé, la chaise à porteurs et ses deux castors, la table dressée sous la banderole, les
// lumières de la Lanterne sur leur mur, les cartons d'invitation et les cadres. Le pré n'est pas un lieu de l'île.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { AmbientLight, Color, DirectionalLight, Fog, HemisphereLight, Raycaster, Vector3, type Light, type Object3D } from 'three'
import village from './attente/poste-dehors.webp'
import { Camera } from './camera'
import { ajouter, placer, type Decor } from './decor'
import { nature } from './details'
import { clochette } from './echo'
import { Bocal, eclats, encadrer, Flamme, rouler } from './fete-objets'
import { ecrire } from './lire'
import { pente } from './matieres'
import type { Cote, Personnage } from './personnage'
import { bruit, doux, semer, terrain, touffes } from './relief'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type FicheObjet, type Ressources } from './tableau'
import { Vivant, vivre } from './vie'
import TEXTES from '../scene/fete.textes.json'
import './page.css'

const GLB = import.meta.glob(['../modele/{barnabe,plume,firmin,copeau}/{barnabe,plume,firmin,copeau}.glb', '../modele/barnabe/platre.glb', '../modele/objets/{fete_*,gourmandise_brioche,gourmandise_croissant,boulangerie_tarte_mures,caisses}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{barnabe,plume,firmin,copeau}/{barnabe,plume,firmin,copeau}.png', '../modele/barnabe/platre.png', '../modele/objets/{fete_*,gourmandise_brioche,gourmandise_croissant,boulangerie_tarte_mures,caisses}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{barnabe,plume,firmin,copeau}/{barnabe,plume,firmin,copeau}.json', '../modele/barnabe/platre.json', '../modele/objets/{fete_*,gourmandise_brioche,gourmandise_croissant,boulangerie_tarte_mures,caisses}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
const police = new FontFace('Andika', octets(andika))
await police.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(police)

// ─── Où est chaque coin ───
const X = { charrette: 0, chaise: 6, table: 13, lumieres: 20, cartes: 25 }
type Vue = keyof typeof X
const TITRES: Record<Vue, string> = { charrette: 'La charrette chargée', chaise: 'La chaise à porteurs, si le pont est cassé', table: 'La table dressée', lumieres: 'Les lumières de la Lanterne', cartes: 'Les invitations et la carte postale' }
const VUES: Record<Vue, number[]> = {
  charrette: [2.6, 1.75, 4.0, 0.15, 0.62, 0], chaise: [8.6, 1.5, 3.5, 6, 0.6, 0.1], table: [14.0, 1.9, 4.9, 13.15, 0.8, -0.2],
  lumieres: [20, 1.25, 2.6, 20, 0.72, 0], cartes: [25, 1.28, 1.12, 25, 0.6, 0.05],
}
const sur = (id: string, objet: string, support: string, accroche: string, plus: Partial<Decor> = {}): Decor => ({ id, objet, en: [0, 0], sur: support, accroche, ...plus })
const pose = (id: string, objet: string, x: number, z: number, y = 0, lacet = 0): Decor => ({ id, objet, en: [x, z], y, lacet })
const BANC = 0.5, XL = X.lumieres, XC = X.cartes
const DECOR: Decor[] = [
  pose('charrette', 'fete_charrette', X.charrette, 0), ...[0, 1, 2, 3].map((k) => pose(`roue.${k}`, 'fete_roue', 0, 0)),
  sur('c.vaisselle', 'fete_caisse_vaisselle', 'charrette', 'caisse.0'), sur('c.instruments', 'fete_caisse_instruments', 'charrette', 'caisse.1'),
  sur('c.decorations', 'fete_caisse_decorations', 'charrette', 'caisse.3'), sur('c.vaisselle2', 'fete_caisse_vaisselle', 'charrette', 'caisse.2'),
  pose('chaise', 'fete_chaise_porteurs', X.chaise, 0),
  pose('table', 'fete_table', X.table, 0), pose('banderole', 'fete_banderole', X.table, -1.5),
  ...[...Array(8).keys()].map((k) => sur(`couvert.${k}`, 'fete_couvert', 'table', `couvert.${k}`)),
  sur('gateau', 'fete_gateau', 'table', 'gateau'), sur('corbeille', 'fete_corbeille', 'table', 'corbeille'),
  ...('../modele/objets/boulangerie_tarte_mures.json' in FICHES ? [sur('tarte', 'boulangerie_tarte_mures', 'table', 'tarte')] : []),
  sur('plat.0', 'gourmandise_brioche', 'table', 'plat.0'), sur('plat.1', 'gourmandise_croissant', 'table', 'plat.1'),
  sur('bouquet.0', 'fete_bouquet', 'table', 'bouquet.0'), sur('bouquet.1', 'fete_bouquet', 'table', 'bouquet.1'),
  ...[-1, 1].map((s) => pose(`fanions.${s}`, 'fete_guirlande_fanions', X.table + s * 2.05, -1.5, 1.95)),
  pose('banc.l', 'fete_table', XL, 0),
  pose('lentille', 'fete_lentille', XL - 0.75, 0, BANC), pose('miroir', 'fete_miroir', XL - 0.25, 0, BANC), pose('lucioles', 'fete_lucioles', XL + 0.25, 0, BANC),
  pose('lampe', 'fete_lampe', XL + 0.72, 0, BANC), sur('flamme', 'fete_flamme', 'lampe', 'flamme'),
  ...[-1, 0, 1].map((k) => pose(`eclats.${k}`, 'fete_guirlande_eclats', XL + k, -0.42, 1.38)),
  pose('banc.c', 'fete_table', XC, 0),
  ...[0, 1, 2].map((k) => pose(`carton.${k}`, 'fete_carton', XC + (k - 1) * 0.3, 0.2, BANC + 0.004)),
  ...['bois', 'fleurs', 'etoiles'].map((n, k) => pose(`cadre.${n}`, `fete_cadre_${n}`, XC + (k - 1) * 0.36, -0.12, BANC + 0.112)),
]
const DEF = {
  jeu: 0.002, objets: [], meubles: [],
  personnages: [
    { id: 'barnabe', modele: 'barnabe', porte: ['platre'], sur: 'charrette', place: 'barnabe', pieds: { R: 'charrette' } },
    { id: 'firmin', modele: 'firmin', sur: 'chaise', place: 'porteur.avant' },
    { id: 'copeau', modele: 'copeau', sur: 'chaise', place: 'porteur.arriere' },
    { id: 'plume', modele: 'plume', en: [1.35, 1.05], lacet: -0.7 },
  ],
} as unknown as DefTableau

// ─── Monter ───
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
R.orbit.maxDistance = 12
R.camera.far = 90
R.camera.updateProjectionMatrix()
const T = await Tableau.monter(ajouter(DEF, DECOR), res)
placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
const M = (id: string) => T.meubles.get(id)!
const P = (id: string) => T.persos.get(id)!
const cam = new Camera(R)

// Le pré : plat sous les objets, des bosses et des buissons autour.
const plat = (z: number) => doux(-2.4, -4.5, z)
const sol = (x: number, z: number) => plat(z) * (0.9 * bruit(x, z, 7) + 0.09 * (-z - 2.4)) - 0.35 * doux(3.4, 8, z) * bruit(x, z, 3)
R.monde.add(terrain(sol, (_x, _y, _z, p, n) => pente(n, p), { x0: -14, x1: 40, z0: -22, z1: 8, pas: 0.9 }))
const pousses = (n: number, z0: number, z1: number, graine: number, garder: (x: number, z: number) => boolean = () => true) => semer(n, -12, 38, z0, z1, garder, graine).map(([x, z], k): [number, number, number] => [x, z, 0.8 + 0.1 * (k % 6)])
const bord = (x: number, z: number) => z < -2 || bruit(x, z, 2) > 0.62
R.monde.add(touffes(pousses(420, -14, 4, 4, bord), sol))
R.monde.add(nature({ arbustes: pousses(26, -13, -4, 8), arbrisseaux: pousses(16, -16, -6, 5), fleurettes: pousses(60, -7, 3, 2, bord) }, sol))

for (const [n, t] of Object.entries(TEXTES.caisses)) for (const id of [`c.${n}`, `c.${n}2`]) if (T.meubles.has(id)) ecrire(R.renderer, M(id), 'nom', t, { matiere: 'papier', ecriture: 'imprimerie' }, 1, Object.values(TEXTES.caisses))
ecrire(R.renderer, M('banderole'), 'texte', TEXTES.banderole, { matiere: 'bois', ecriture: 'imprimerie' }, 1)
TEXTES.cartons.forEach((t, k) => ecrire(R.renderer, M(`carton.${k}`), 'texte', t, { matiere: 'bois', ecriture: 'imprimerie', haut: 0.024 }, 3))
const image = await R.image(village)
image.flipY = true
for (const n of ['bois', 'fleurs', 'etoiles']) { encadrer(M(`cadre.${n}`), image); M(`cadre.${n}`).racine.rotation.x = -0.28 }
const cloche = clochette()
cloche.position.set(XL + 1.05, BANC + 0.13, 0.05)
cloche.scale.setScalar(1.25)
cloche.traverse((o) => { o.castShadow = true })
R.monde.add(cloche)
const guirlande = eclats([-1, 0, 1].map((k) => M(`eclats.${k}`)), R.monde), bocal = new Bocal(M('lucioles')), flamme = new Flamme(M('flamme'))
R.monde.add(guirlande.o)

// ─── Le jour et le soir ───
const CIEL = { jour: '#CFE7F3', soir: '#2B3A5E' }
const lampes: { l: Light; force: number }[] = []
R.monde.traverse((o) => {
  const l = o as Light
  if (!(l instanceof HemisphereLight || l instanceof AmbientLight || l instanceof DirectionalLight)) return
  lampes.push({ l, force: l.intensity })
  if (l instanceof DirectionalLight && l.castShadow) {
    l.position.set(-4, 7, 5)
    Object.assign(l.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 25 })
    l.shadow.camera.updateProjectionMatrix()
    R.monde.add(l.target)
  }
})
function heure(h: 'jour' | 'soir'): void {
  R.monde.background = new Color(CIEL[h])
  R.monde.fog = new Fog(CIEL[h], 14, 46)
  for (const { l, force } of lampes) { l.intensity = force * (h === 'soir' ? (l instanceof DirectionalLight ? 0.3 : 0.62) : 1); l.color.set(h === 'soir' ? '#A9BCE8' : l instanceof DirectionalLight ? '#FFF0D8' : '#FFFFFF') }
  guirlande.force = h === 'soir' ? 1 : 0.45
  bocal.force = h === 'soir' ? 1 : 0.6
  document.querySelectorAll<HTMLButtonElement>('[data-heure]').forEach((b) => b.classList.toggle('actif', b.dataset.heure === h))
}

// ─── Les gens ───
const gens = [...T.persos].map(([id, b], k) => ({ id, b, vie: new Vivant(b, { graine: k + 3, calme: 6, repertoire: [] }) }))
/** Les deux mains d'un porteur, sous les bras de la chaise. */
function porter(b: Personnage, nom: string): void {
  for (const c of ['L', 'R'] as Cote[]) {
    const prise = M('chaise').priseMonde(`${nom}.${c}`).centre, s = c === 'L' ? 1 : -1
    b.poserMain(c, b.duMonde(prise).add(new Vector3(0, -b.fiche.mains[c].demiEpaisseur, 0)), b.repereMain(new Vector3(0, 0, 1), new Vector3(0, 1, 0)), new Vector3(s * 0.6, 0.3, -0.5))
    b.fermer(c, { doigts: b.fiche.mains[c].chaine.map(() => 0.75), pouce: 0.5 })
  }
}
let vue: Vue = 'charrette'
function voir(v: Vue, net = false): void {
  vue = v
  // Un seul Barnabé : il est où l'on regarde.
  const d = T.def.personnages.find((p) => p.id === 'barnabe')!, siege = v === 'chaise' ? 'chaise' : 'charrette'
  d.sur = siege
  d.pieds = { R: siege }
  T.placer('barnabe', 0)
  P('plume').racine.position.x = X[v === 'charrette' ? 'charrette' : 'table'] + (v === 'charrette' ? 1.75 : 1.95)
  P('plume').racine.position.z = v === 'charrette' ? -0.75 : 0.35
  for (const { l } of lampes) if (l instanceof DirectionalLight && l.castShadow) { l.position.set(X[v] - 4, 7, 5); l.target.position.set(X[v], 0, 0) }
  cam.poser(VUES[v], net)
  $('#quoi').textContent = TITRES[v]
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => b.classList.toggle('actif', b.dataset.vue === v))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => voir(b.dataset.vue as Vue)))
document.querySelectorAll<HTMLButtonElement>('[data-heure]').forEach((b) => (b.onclick = () => heure(b.dataset.heure as 'jour' | 'soir')))
heure(params.get('heure') === 'soir' ? 'soir' : 'jour')
voir((params.get('vue') as Vue) in X ? (params.get('vue') as Vue) : 'charrette', true)

const roues = [0, 1, 2, 3].map((k) => M(`roue.${k}`))
rouler(M('charrette'), roues, 0)
function avancer(t: number, dt: number): void {
  guirlande.avancer(t)
  bocal.avancer(t)
  flamme.avancer(t, dt)
  for (const { id, b, vie } of gens) {
    vie.image(dt)
    vivre(b, vie, { t, regard: R.camera.position, humeur: { content: 0.6 } })
    if (id === 'firmin') porter(b, 'avant')
    if (id === 'copeau') porter(b, 'arriere')
  }
}
let avant = performance.now(), arret = false
const debut = avant
R.renderer.setAnimationLoop(() => {
  if (arret) return
  const now = performance.now(), dt = Math.min(0.1, (now - avant) / 1000)
  avant = now
  avancer((now - debut) / 1000, dt)
  cam.image(dt)
  R.renderer.render(R.monde, R.camera)
})

// ─── Pour le robot (outils/vues-fete.cjs) ───
declare global { interface Window { essai: unknown } }
const ici = new Raycaster()
ici.camera = R.camera                                // les lueurs (Sprite) le demandent
window.essai = {
  /** Une image nette d'un coin, à un instant donné, la boucle arrêtée. */
  photo(v: Vue, h: 'jour' | 'soir', t = 2, camera?: number[], metres = 0) {
    arret = true
    heure(h)
    voir(v, true)
    if (camera) R.cadrer(camera)
    rouler(M('charrette'), roues, metres)
    for (let k = 0; k < 30; k++) avancer(t + k / 30, 1 / 30)
    R.renderer.render(R.monde, R.camera)
  },
  /** Les choses d'un coin qui flottent au-dessus de leur support ou s'y enfoncent (m), mesurées par un rayon vers le bas. */
  poses: () => DECOR.filter((d) => d.sur || (d.y ?? 0) === BANC).filter((d) => d.id !== 'flamme').map((d) => {
    const o = M(d.id!).racine, p = o.getWorldPosition(new Vector3())
    ici.set(p.clone().setY(p.y + 0.012), new Vector3(0, -1, 0))
    const dedans = (x: Object3D): boolean => { for (let y: Object3D | null = x; y; y = y.parent) if (y === o) return true; return false }
    const t = ici.intersectObjects(R.monde.children, true).find((x) => (x.object as { isMesh?: boolean }).isMesh && !dedans(x.object))
    return [d.id, t ? Math.round((t.distance - 0.012) * 1e4) / 1e4 : null]
  }),
  triangles: () => Object.fromEntries([...new Map([...T.peaux].filter((x) => (x.fiche as FicheObjet).id.startsWith('fete_')).map((x) => [x.fiche.id, (x.mesh.geometry.index?.count ?? 0) / 3]))]),
  image: () => R.renderer.info.render,
}
