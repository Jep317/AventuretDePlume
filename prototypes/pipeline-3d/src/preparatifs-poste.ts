// La poste, le matin des préparatifs de la fête (lot JF1, 24/12), PILOTÉE par preparatifs.html : Barnabé dans son fauteuil,
// Plume, Margot ; sur la table basse, le carnet de la fête ouvert et les trois cartons d'invitation. La page du moteur dit ce
// qui se touche (le carnet, un carton, la porte), fait écrire le mot, puis rend le carton complet (`carton`) : il rejoint la
// pile de Margot. Les trois prêts, Margot et une hirondelle les emportent par la fenêtre.
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { TextureLoader, Vector3 } from 'three'
import { boucheEnCours } from './bouche'
import { Camera } from './camera'
import { ajouter, animer, lire, placer, type Decor } from './decor'
import { encadrer } from './fete-objets'
import { ecrire } from './lire'
import { LieuPilote, VITE, type Place } from './lieu-pilote'
import type { DeclLieu } from './navigation'
import { CADRES, type CartePostale } from './photo-fete'
import { chargerPolices } from './polices'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Vivant, vivre } from './vie'
import { EnVol } from './voler'
import TRI from '../scene/tri.json'
import POSTE from '../scene/poste.decor.json'
import LIEU from '../scene/poste.lieu.json'
import './page.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{barnabe,plume,margot}/{barnabe,plume,margot}.glb', '../modele/barnabe/platre.glb', '../modele/objets/{casier_tri,poste,qg_vieux_meuble,table_basse,fete_carnet,fete_carton,fete_cadre_*,nature_hirondelle,nature_hirondelle_aile}.glb', '../modele/objets/poste_*.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{barnabe,plume,margot}/{barnabe,plume,margot}.png', '../modele/barnabe/platre.png', '../modele/objets/{casier_tri,poste,qg_vieux_meuble,table_basse,fete_carnet,fete_carton,fete_cadre_*,nature_hirondelle,nature_hirondelle_aile}.png', '../modele/objets/poste_*.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{barnabe,plume,margot}/{barnabe,plume,margot}.json', '../modele/barnabe/platre.json', '../modele/objets/{casier_tri,poste,qg_vieux_meuble,table_basse,fete_carnet,fete_carton,fete_cadre_*,nature_hirondelle,nature_hirondelle_aile}.json', '../modele/objets/poste_*.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
await chargerPolices({ Andika: andika })

// ─── La poste, et la table des préparatifs devant Barnabé ───
const TABLE = { x: 0.2, z: 1.08, taille: 1.75 }, HAUT = 0.34 * TABLE.taille
/** Sur le grand mur libre, à droite de la porte : le mur du fond est déjà plein. */
const MUR = { x: 1.785, y: 1.42, z: 1.0, lacet: -Math.PI / 2, echelle: 2 }
const CARTONS = ['soir', 'cadeau', 'place'] as const
const DECOR: Decor[] = [
  ...lire(POSTE),
  { id: 'table', objet: 'table_basse', en: [TABLE.x, TABLE.z], echelle: TABLE.taille },
  { id: 'carnet', objet: 'fete_carnet', en: [TABLE.x - 0.33, TABLE.z - 0.12], y: HAUT, lacet: 0.12, echelle: 1.25 },
  ...CARTONS.map((c, k): Decor => ({ id: `carton.${c}`, objet: 'fete_carton', en: [TABLE.x - 0.12 + 0.3 * k, TABLE.z + 0.2], y: HAUT, lacet: [0.08, -0.05, -0.12][k], echelle: 1.35 })),
  // La carte postale de la fête, au mur (le lendemain, lot JF4) ; un seul des trois cadres se voit.
  ...CADRES.map((c): Decor => ({ id: `cadre.${c}`, objet: `fete_cadre_${c}`, en: [MUR.x, MUR.z], y: MUR.y, lacet: MUR.lacet, echelle: MUR.echelle })),
  { id: 'hirondelle', objet: 'nature_hirondelle', en: [-3, -0.35], y: 1, echelle: 2.4 },
  { id: 'hirondelle.g', objet: 'nature_hirondelle_aile', en: [0, 0], sur: 'hirondelle', accroche: 'aile.g', echelle: 2.4 },
  { id: 'hirondelle.d', objet: 'nature_hirondelle_aile', en: [0, 0], sur: 'hirondelle', accroche: 'aile.d', echelle: 2.4 },
]
const base = { ...(TRI as unknown as DefTableau), objets: [] }
delete (base as { geste?: unknown }).geste
const ATTENTE: Place = [0.72, 0.42, -0.5], MARGOT: Place = [1.12, 1.0, -0.75]
base.personnages = [...base.personnages.filter((p) => p.id !== 'plume'), { id: 'plume', modele: 'plume', en: [ATTENTE[0], ATTENTE[1]], lacet: ATTENTE[2] }, { id: 'margot', modele: 'margot', en: [MARGOT[0], MARGOT[1]], lacet: MARGOT[2] }]
const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!)
const T = await Tableau.monter(ajouter(base, DECOR), res)
const poses = placer(T, DECOR)
await R.habiller(T, (c) => PNG['../modele/' + c])
const M = (id: string) => T.meubles.get(id)!
const cam = new Camera(R)
cam.ouvrir(52)
const plume = T.persos.get('plume')!, margot = T.persos.get('margot')!

const VUES: Record<string, number[]> = {
  large: [0.25, 1.62, 3.1, 0.25, 0.62, 0.55, 52],
  table: [0.2, 1.6, 2.35, 0.2, 0.55, 0.98, 46],
  carnet: [-0.1, 1.45, 1.95, -0.1, 0.6, 0.9, 46],
  mur: [0.75, 1.45, 1.35, 1.78, 1.4, 1.0, 46],
  porte: [-0.7, 1.35, 2.7, 1.0, 0.7, 0.1, 56],
  fenetre: [0.95, 1.35, 2.6, -0.6, 0.85, 0.1, 56],
}
const DECL = LIEU as unknown as DeclLieu
const L = new LieuPilote({
  R, cam, plume, sol: () => 0, M,
  lieu: { ...DECL, plume: ATTENTE, touchables: DECL.touchables.filter((t) => t.vers === 'village.place').map((t) => ({ ...t, chemin: [[0.95, 0.12], [1.45, 0.06], [1.85, 0.04], [2.3, 0.02]] as [number, number][] })) },
  choses: { carnet: { objets: ['carnet'], repere: false }, ...Object.fromEntries(CARTONS.map((c) => [`carton.${c}`, { objets: [`carton.${c}`], repere: false }])), 'carte-postale': { objets: ['cadre.bois'], repere: true, dessus: true } },
  vues: VUES, autres: { barnabe: T.persos.get('barnabe')! }, image: monde,
})
for (const c of CADRES) M(`cadre.${c}`).racine.visible = false
cam.poser(VUES.large)
L.poser(ATTENTE)

// ─── Les cartons : complétés, ils rejoignent la pile de Margot ───
const PILE = new Vector3(TABLE.x + 0.45, HAUT, TABLE.z - 0.14)
const faits: string[] = []
interface Arc { o: { position: Vector3; racine: { rotation: { y: number } } }; de: Vector3; a: Vector3; lacet: number; t: number; tenir: () => void }
const arcs: Arc[] = []
const phrases = new Map<string, ReturnType<typeof ecrire>>()
function ecrireCarton(c: string, phrase: string): void {
  phrases.get(c)?.removeFromParent()
  phrases.set(c, ecrire(R.renderer, M(`carton.${c}`), 'texte', phrase, { matiere: 'bois', ecriture: 'imprimerie', haut: 0.024 }, 3))
}
const surLaPile = (rang: number) => PILE.clone().setY(HAUT + 0.006 * rang)

// ─── Margot et l'hirondelle s'envolent par la fenêtre (la même que la nuit de tempête, src/qg.ts) ───
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
const vieMargot = new Vivant(margot, { graine: 11, calme: 7 }), vol = new EnVol(margot, vieMargot)
vol.passages = [{ centre: v(-1.62, 0.88, -0.35), rayon: 0.6, couche: 0.85 }]
const FENETRE = [v(-1.3, 0.88, -0.35), v(-1.95, 0.88, -0.35), v(-2.7, 0.95, -0.35)]
const battants = ['fenetre.g', 'fenetre.d'].map((id) => poses.find((p) => p.d.id === id)!)
let ouverture = 0, ouvrir = 0, partis = false, oiseau: { t: number } | null = null
const hirondelle = M('hirondelle').racine, ailes = ['hirondelle.g', 'hirondelle.d'].map((id) => M(id).racine), repos = ailes.map((a) => a.quaternion.clone())
hirondelle.visible = false
const enBec: { o: typeof hirondelle; de: Vector3 }[] = []
async function sEnvoler(): Promise<void> {
  ouvrir = 1.2
  void L.voir('fenetre', 1.8)
  // Une hirondelle entre et fait un tour au-dessus de la table : elle prend un carton, Margot les deux autres.
  hirondelle.visible = true
  oiseau = { t: 0 }
  await L.attendre(1.7)
  const pile = faits.map((c) => M(`carton.${c}`).racine)
  await vol.vers([margot.racine.position.clone(), v(0.95, 0.75, 1.2), v(0.5, 0.95, 1.1)], 0.9)          // devant la table : Plume est derrière
  for (const o of pile.slice(0, 2)) enBec.push({ o, de: o.position.clone() })
  await L.attendre(0.35)
  const { passe, sorti } = vol.partir([margot.racine.position.clone(), v(0.05, 1.1, 0.75), v(-0.1, 1.15, -0.3), ...FENETRE], 1.35, R.camera)
  await passe
  await Promise.race([sorti, L.attendre(1.2)])          // dehors, derrière le mur
  cacherMargot()
  ouvrir = 0
}
function cacherMargot(): void {
  partis = true
  vol.poser()
  margot.racine.visible = hirondelle.visible = false
  for (const c of CARTONS) M(`carton.${c}`).racine.visible = false
}
/** Le vol de l'hirondelle : elle entre, tourne au-dessus de la table, prend un carton et repart la première. */
const TOUR = [v(-2.6, 1.0, -0.35), v(-1.62, 1.15, -0.35), v(-0.6, 1.3, 0.1), v(0.5, 1.2, 0.75), v(0.75, 0.95, 1.05), v(0.35, 1.25, 1.25), v(-0.4, 1.35, 0.7), v(-1.2, 1.2, -0.25), v(-1.62, 1.12, -0.35), v(-2.8, 1.25, -0.35)]
const DUREE_TOUR = 4.6
const surLeTour = (k: number) => { const u = Math.min(0.9999, Math.max(0, k)) * (TOUR.length - 1), i = Math.floor(u), p = (j: number) => TOUR[Math.min(TOUR.length - 1, Math.max(0, j))], t = u - i
  return new Vector3().set(...(['x', 'y', 'z'] as const).map((a) => 0.5 * (2 * p(i)[a] + (p(i + 1)[a] - p(i - 1)[a]) * t + (2 * p(i - 1)[a] - 5 * p(i)[a] + 4 * p(i + 1)[a] - p(i + 2)[a]) * t * t + (3 * p(i)[a] - p(i - 1)[a] - 3 * p(i + 1)[a] + p(i + 2)[a]) * t ** 3)) as [number, number, number]) }

/** Le lendemain de la fête : sa photo est au mur, dans le cadre choisi. */
async function afficher(c: CartePostale): Promise<void> {
  const cadre = M(`cadre.${c.cadre}`), t = await new TextureLoader().loadAsync(c.image)
  t.colorSpace = 'srgb'
  encadrer(cadre, t)
  cadre.racine.visible = true
  M('carnet').racine.visible = false
  L.o.choses['carte-postale'].objets = [`cadre.${c.cadre}`]
}

function monde(t: number, dt: number): void {
  animer(poses, t)
  ouverture += (ouvrir - ouverture) * Math.min(1, dt * 5)
  battants.forEach((b, i) => { b.o.racine.rotation.y = (b.d.lacet ?? 0) + (i ? -ouverture : ouverture) })
  for (const a of [...arcs]) {
    a.t = Math.min(1, a.t + dt / 0.9)
    const k = a.t * a.t * (3 - 2 * a.t)
    a.o.position.lerpVectors(a.de, a.a, k).y += 0.28 * Math.sin(Math.PI * k)
    a.o.racine.rotation.y = a.lacet * (1 - k) + 0.25 * k * Math.sin(a.a.y * 900)
    if (a.t >= 1) { arcs.splice(arcs.indexOf(a), 1); a.tenir() }
  }
  if (oiseau) {
    oiseau.t += dt
    const k = oiseau.t / DUREE_TOUR, p = surLeTour(k), q = surLeTour(k + 0.01)
    hirondelle.position.copy(p)
    hirondelle.rotation.set(0, Math.atan2(-(q.z - p.z), q.x - p.x) + Math.PI, 0)          // son bec est vers -x
    ailes.forEach((a, i) => { a.quaternion.copy(repos[i]); a.rotateX((i ? -1 : 1) * 0.9 * Math.sin(oiseau!.t * 24)) })
    const dernier = faits[2] && M(`carton.${faits[2]}`).racine
    if (dernier && k > 0.46) { dernier.position.copy(p).y -= 0.1; dernier.rotation.set(0.15 * Math.sin(oiseau.t * 9), hirondelle.rotation.y, 0) }
    if (k >= 1) { oiseau = null; hirondelle.visible = false; if (dernier) dernier.visible = false }
  }
  if (margot.racine.visible) {
    vieMargot.image(dt)
    if (vol.enLair) vol.image(dt)
    else margot.racine.rotation.set(0, MARGOT[2], 0)
    margot.racine.updateMatrixWorld(true)
    vivre(margot, vieMargot, { t, regard: plume.versMonde(plume.position('head')), humeur: { content: 0.7 }, bouche: L.parle === 'margot' ? boucheEnCours() : 0 })
    // Les cartons dans ses pattes.
    enBec.forEach(({ o, de }, i) => {
      const sous = margot.racine.position.clone().add(v(0, -0.03 - 0.02 * i, 0))
      de.lerp(sous, Math.min(1, dt * 9))
      o.position.copy(de)
      o.rotation.set(0.12 * Math.sin(t * 8 + i), margot.racine.rotation.y + Math.PI / 2 + 0.5 * i, 0)
    })
  }
}
L.demarrer()

L.piloter({
  async regler(e) {
    const l = (e.cartons ?? {}) as Record<string, { phrase: string; fini: boolean }>
    for (const c of CARTONS) {
      const o = M(`carton.${c}`)
      o.racine.visible = !!l[c] && !e.envoles
      if (!l[c]) continue
      ecrireCarton(c, l[c].phrase)
      if (l[c].fini && !faits.includes(c)) { o.position.copy(surLaPile(faits.length)); faits.push(c) }
    }
    if (e.envoles && !partis) cacherMargot()
    if (e.carte) await afficher(e.carte as CartePostale)
  },
  async arriver() { L.poser(ATTENTE); await L.attendre(0.4) },
  toucher(ids: string[]) {
    void L.voir(ids.includes('village.place') ? 'porte' : ids.some((i) => i.startsWith('carton.')) ? 'table' : 'large', 1.3)
    return L.toucher(ids, (id) => id === 'village.place')
  },
  cesser: () => L.cesser(),
  async temps(montre) {
    if (montre.startsWith('sur le comptoir') || montre.startsWith('Barnabé tourne')) {
      void L.voir('carnet', 1.5)
      await L.attendre(montre.startsWith('Barnabé') ? 3.2 : 1.6)
      void L.voir('large', 1.4)
      await L.attendre(0.5)
    } else if (montre.startsWith('la carte postale')) {
      await L.voir('mur', 1.8)
      await L.attendre(2.6)
      await L.voir('large', 1.4)
    } else if (montre.startsWith('Margot et')) await sEnvoler()
    else await L.attendre(0.8)
  },
  /** Le mot est écrit : le carton montre sa phrase entière un instant, puis rejoint la pile de Margot. */
  async carton(c: string, phrase: string) {
    ecrireCarton(c, phrase)
    const o = M(`carton.${c}`), a = surLaPile(faits.length)
    faits.push(c)
    void L.voir('table', 0.6)
    await L.attendre(1.0)
    void vieMargot.jouer(faits.length === 3 ? 'joie' : 'oui')
    await new Promise<void>((tenir) => arcs.push({ o, de: o.position.clone(), a, lacet: o.racine.rotation.y, t: 0, tenir }))
  },
  etat: () => ({ ouverts: L.ouverts, pret: L.pret, faits: [...faits], partis, margot: margot.racine.visible, vite: VITE }),
  essai: { voir: (vue: string | number[]) => cam.poser(typeof vue === 'string' ? VUES[vue] : vue), sEnvoler },
})
