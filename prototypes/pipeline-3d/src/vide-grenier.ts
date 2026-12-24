// Jeu annexe 16, le vide-grenier d'Augustin (devant le moulin ; lot JA10). Pour chaque vente, l'enfant écrit l'étiquette (un mot des
// dictées), un client arrive, donne trop de gemmes, et on lui rend la monnaie (src/payer.ts). À la fin il garde un objet, celui
// qu'il veut : il se voit ensuite à la fenêtre de l'auberge, sur la place (src/tournee.ts). Les textes : vide-grenier.textes.ts.
import { Box3, Color, DirectionalLight, Fog, Group, Vector3 } from 'three'
import { chargerPolice, PageAnnexe } from './annexe-page'
import { annexes } from './annexes'
import { Camera } from './camera'
import { ajouter, lire, placer } from './decor'
import { ecrireMot } from './ecrire'
import { plaque } from './etiquette'
import { jouerSon } from './farces'
import type { Place } from './lieu-pilote'
import { objetDuMot, type MotObjet } from './mots-objets'
import { rendreMonnaie } from './payer'
import { DELAIS, relancer } from './relance'
import { octets, rendu } from './rendu'
import { hauteur } from './riviere-relief'
import { monterRiviere } from './riviere-monde'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { ACCUEIL, ECRIS, ETIQUETTE, FIN, GARDER, JOURS, MERCI, MONNAIE, RELANCE_GARDER, RESTES, type Client } from './vide-grenier.textes'
import { TRACE_GARDE } from './objet-garde'

const GLB = import.meta.glob(['../modele/{plume,augustin,mila,hector,capitaine}/{plume,augustin,mila,hector,capitaine}.glb', '../modele/objets/{table,caisses,grenier_coffre,grenier_coffre_couvercle,grenier_cheval,arbre_sapin,pont,pont_planche,poteau_notice,pont_repare,pont_casse,voie_*,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,augustin,mila,hector,capitaine}/{plume,augustin,mila,hector,capitaine}.png', '../modele/objets/{table,caisses,grenier_coffre,grenier_coffre_couvercle,grenier_cheval,arbre_sapin,pont,pont_planche,poteau_notice,pont_repare,pont_casse,voie_*,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,augustin,mila,hector,capitaine}/{plume,augustin,mila,hector,capitaine}.json', '../modele/objets/{table,caisses,grenier_coffre,grenier_coffre_couvercle,grenier_cheval,arbre_sapin,pont,pont_planche,poteau_notice,pont_repare,pont_casse,voie_*,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
await chargerPolice()

// ─── Devant le moulin : deux tables, et ce qui est sorti du grenier ──────────────────────────────────────
const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
R.orbit.enabled = false
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 30, 330)
R.camera.far = 700
R.camera.fov = 42
R.camera.updateProjectionMatrix()
const soleil = R.monde.children.find((o) => (o as DirectionalLight).isDirectionalLight && o.castShadow) as DirectionalLight
soleil.position.set(-13, 10, 9)
soleil.target.position.set(-8.5, 0, 1)
Object.assign(soleil.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 35 })
soleil.shadow.camera.updateProjectionMatrix()
R.monde.add(soleil.target)
/** Le milieu des deux tables ; leur dessus (la table de l'atelier, un peu agrandie). */
const X0 = -8.4, Z0 = 2.0, GRAND = 1.25, DESSUS = 0.55 * GRAND
const SANS = new Set(['poteau', 'ratelier', 'poutres', 'poutre.augustin', 'poutre.firmin', 'casse', 'pietons'])
const TOUT = lire((await import('../scene/riviere-ouest.decor.json')).default).filter((d) => GLB[`../modele/objets/${d.objet}.glb`])
const DECOR = [...TOUT, ...[
  { id: 'table.g', objet: 'table', en: [X0 - 0.6, Z0], echelle: GRAND }, { id: 'table.d', objet: 'table', en: [X0 + 0.6, Z0], echelle: GRAND },
  { objet: 'caisses', en: [X0 + 1.75, Z0 - 0.75], lacet: -0.3 }, { id: 'coffre', objet: 'grenier_coffre', en: [X0, Z0 - 0.62], echelle: 1.6 },
  { objet: 'grenier_cheval', en: [X0 - 1.55, Z0 + 0.45], lacet: 0.5, echelle: 1.3 },
] as typeof TOUT]
const GENS = ['augustin', 'mila', 'hector', 'capitaine']
const T = await Tableau.monter(ajouter({ nom: 'vide-grenier', meubles: [], objets: [], personnages: ['plume', ...GENS].map((id, i) => ({ id, modele: id, en: [X0 + i, 4] })), jeu: 0.002 } as unknown as DefTableau, DECOR), res)
await R.habiller(T, (c) => PNG['../modele/' + c])
placer(T, DECOR)
const M = (id: string) => T.meubles.get(id)!
const monde = monterRiviere(R, M)
monde.repare = true
M('train').racine.visible = false
for (const id of SANS) if (T.meubles.has(id)) M(id).racine.visible = false

// ─── Ce qui est à vendre : six objets, à la taille d'un jouet ; une étiquette blanche devant ceux des clients ────────────
const jeu = Number(new URLSearchParams(location.hash.slice(1)).get('fois') ?? annexes.lire().reussis['vide-grenier'] ?? 0) % JOURS.length
const VENTES = JOURS[jeu], RESTE = RESTES[jeu]
interface AVendre { mot: MotObjet; o: Group; etiquette: Group }
function objet(mot: MotObjet, k: number): AVendre {
  const m = objetDuMot(mot), o = new Group(), b = new Box3().setFromObject(m), t = b.getSize(new Vector3()), c = b.getCenter(new Vector3())
  const e = 0.34 / Math.max(t.x, t.y, t.z)
  m.scale.multiplyScalar(e)
  m.position.set(-c.x * e, -b.min.y * e, -c.z * e)
  o.add(m)
  o.rotation.y = -0.35
  o.position.set(X0 + (k < 3 ? k - 3.45 : k - 1.55) * 0.31, DESSUS + 0.005, Z0 - 0.06)
  R.monde.add(o)
  return { mot, o, etiquette: new Group() }
}
/** (Au milieu des tables, une place vide : on y voit Augustin, monté sur son coffre.) L'étiquette pliée posée devant l'objet, avec le mot que l'enfant a écrit. */
function etiqueter(a: AVendre): void {
  const p = plaque(R.renderer, a.mot, 'Andika', 0.34, 0.12, '#2A1E14', '#FBF6EC')
  p.rotation.x = -0.35
  a.etiquette.add(p)
  a.etiquette.position.set(a.o.position.x, DESSUS + 0.065, Z0 + 0.25)
  R.monde.add(a.etiquette)
}
// Les objets des clients et ceux qui restent, mêlés sur les tables.
const PLACES = [1, 4, 2, 0, 3, 5]
const aVendre = [...VENTES.map((v) => v.mot), ...RESTE].map((mot, i) => objet(mot, PLACES[i]))

const persos = Object.fromEntries(GENS.map((id) => [id, T.persos.get(id)!]))
const ATTENTE: Place = [X0 + 1.6, Z0 + 0.7, -0.5]
const P = new PageAnnexe({
  jeu: 'vide-grenier', titre: 'Le vide-grenier', place: ATTENTE, R, cam: new Camera(R), plume: T.persos.get('plume')!, autres: persos,
  sol: hauteur, M: (id) => T.meubles.get(id), image: (t) => monde.image(t),
  vues: { large: [X0 + 0.9, 2.3, Z0 + 6.6, X0 + 0.1, 0.95, Z0 - 0.4], table: [X0 + 0.3, 1.75, Z0 + 3.7, X0 - 0.05, 0.72, Z0 - 0.1] },
  vuesDebout: { large: [X0 + 0.75, 2.9, Z0 + 7.4, X0 + 0.6, 0.75, Z0 - 0.4], table: [X0 + 0.2, 3.2, Z0 + 7.6, X0, 0.5, Z0 - 0.1] },
  choses: Object.fromEntries(aVendre.map((a) => [a.mot, { objets: [`a-vendre.${a.mot}`] }])),
})
const { L } = P
for (const a of aVendre) L.enPlus[`a-vendre.${a.mot}`] = { racine: a.o }
P.poser('augustin', X0, Z0 - 0.62, 0.05)
persos.augustin.racine.position.y += 0.18 * 1.6
/** Les clients arrivent par le chemin, à gauche de l'image, et repartent par là. */
const LOIN: [number, number] = [X0 - 7, Z0 + 1.4], DEVANT: [number, number] = [X0 - 1.45, Z0 + 1.05]
for (const c of ['mila', 'hector', 'capitaine']) { P.poser(c, ...LOIN, Math.PI / 2); persos[c].racine.visible = false }

/** L'objet saute de la table dans les bras de quelqu'un, qui l'emporte. */
async function donner(a: AVendre, vers: Vector3): Promise<void> {
  const de = a.o.position.clone(), t0 = L.horloge
  a.etiquette.visible = false
  jouerSon('pouf')
  for (let k = 0; k < 1;) {
    await L.attendre(0.001)
    k = Math.min(1, (L.horloge - t0) / 0.7)
    a.o.position.lerpVectors(de, vers, k).y += 0.35 * Math.sin(Math.PI * k)
    a.o.scale.setScalar(1 - 0.75 * k * k)
  }
  a.o.visible = false
}

async function vendre(a: AVendre, v: (typeof VENTES)[number]): Promise<boolean> {
  if (!(await ecrireMot({ mot: v.mot, qui: 'augustin', dire: P.direPanneau, titre: ECRIS, avant: ETIQUETTE.texte }))) return false
  P.noter(`étiquette : ${v.mot}`)
  etiqueter(a)
  const b = persos[v.client]
  P.poser(v.client, ...LOIN, Math.PI / 2)
  b.racine.visible = true
  await P.marcher(v.client, [DEVANT], 0.9)
  await P.dire(v.demande)
  await P.dire(MONNAIE)
  if (!(await rendreMonnaie({ prix: v.prix, donne: v.donne, dire: P.direPanneau }))) return false
  P.noter(`vendu : ${v.mot}, ${v.prix} pour ${v.donne}`)
  await donner(a, b.racine.position.clone().add(new Vector3(0.1, 0.5, 0.2)))
  void L.vies.get(b)!.jouer('joie')
  await P.dire(MERCI[v.client as Client])
  P.voix.libre(P.marcher(v.client, [LOIN]).then(() => { b.racine.visible = false }))
  return true
}

P.demarrer('large', async () => {
  await P.direTout(ACCUEIL)
  await L.voir('table', 1.4)
  for (const [i, v] of VENTES.entries()) if (!(await vendre(aVendre[i], v))) return false
  const p = L.toucher(RESTE as unknown as string[], false)
  P.voix.libre(P.dire(GARDER, true))
  relancer(p, DELAIS.map((apres) => ({ apres, dire: () => P.dire(RELANCE_GARDER, true) })), () => !!L.parle)
  const mot = await p
  P.noter(`gardé : ${mot}`)
  annexes.noter(TRACE_GARDE, mot)
  await donner(aVendre.find((a) => a.mot === mot)!, L.plume.racine.position.clone().add(new Vector3(0, 0.45, 0.15)))
  void L.vies.get(L.plume)!.jouer('joie')
  await L.voir('large', 1.4)
  await P.direTout(FIN)
  await P.gagner()
  return true
})
P.robot(() => ({ ventes: VENTES, reste: RESTE }))
