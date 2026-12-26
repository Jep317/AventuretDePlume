// Jeu annexe 14, le chef de halte (la rive est ; lot JA10). Hector prête une casquette : l'enfant lit le billet de chaque
// voyageur et trouve son wagon (trois noms à lire, un seul lui va), puis règle la pancarte « Prochain départ » à l'heure de la
// note, fait partir le train, et compte l'heure du suivant. Se tromper de wagon : le voyageur y passe la tête, et revient.
// Ensuite, le petit train siffle quand Plume passe à la halte (src/rive-est.ts). Les textes : chef-de-halte.textes.ts.
import { Vector3, type Mesh } from 'three'
import { Aiguilles } from './aiguilles'
import { chargerPolice, PageAnnexe } from './annexe-page'
import { montrerBoutons } from './boutons'
import { Camera } from './camera'
import { ACCUEIL, AU_REVOIR, AUTRE_HEURE, BONJOUR, CONSIGNE, EN_VOITURE, FIN, LE_SUIVANT, MERCI, PAS_LE_MIEN, RELANCE, RELIRE, SERVICES, SIFFLET, TOUS_ASSIS, WAGONS, type Voyageur } from './chef-de-halte.textes'
import { plaque, poser } from './etiquette'
import { jouerSon } from './farces'
import { monterHalte } from './halte-monde'
import { hauteur } from './halte-relief'
import type { Place } from './lieu-pilote'
import { minutes, reglerLHeure } from './regler-heure'
import { DELAIS, relancer } from './relance'
import { octets, rendu } from './rendu'
import { placer } from './decor'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Fumee } from './fumee'
import { accrocheMonde, Roues } from './train-vif'
import { mettreTenue, rayon, tenueDeLHistoire } from './vestiaire'

const GLB = import.meta.glob(['../modele/{plume,hector,lucien,milo,mila}/{plume,hector,lucien,milo,mila}.glb', '../modele/objets/{train_loco,train_wagon,ponton_pancarte,ponton_aiguille_heures,ponton_aiguille_minutes,halte_*,murmures_rondins,lisiere_*,voie_*,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.glb', '../modele/objets/nature_{nid,hirondelle,hirondelle_aile,coccinelle,coccinelle_elytre_g,coccinelle_elytre_d,herisson,glands,gland,champignons}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,hector,lucien,milo,mila}/{plume,hector,lucien,milo,mila}.png', '../modele/objets/{train_loco,train_wagon,ponton_pancarte,ponton_aiguille_heures,ponton_aiguille_minutes,halte_*,murmures_rondins,lisiere_*,voie_*,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.png', '../modele/objets/nature_{nid,hirondelle,hirondelle_aile,coccinelle,coccinelle_elytre_g,coccinelle_elytre_d,herisson,glands,gland,champignons}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,hector,lucien,milo,mila}/{plume,hector,lucien,milo,mila}.json', '../modele/objets/{train_loco,train_wagon,ponton_pancarte,ponton_aiguille_heures,ponton_aiguille_minutes,halte_*,murmures_rondins,lisiere_*,voie_*,petit_train,place_banc,hutte_fougere,hutte_buisson,hutte_fleurs,place_papillon,arbre_sapin,village_arbre}.json', '../modele/objets/nature_{nid,hirondelle,hirondelle_aile,coccinelle,coccinelle_elytre_g,coccinelle_elytre_d,herisson,glands,gland,champignons}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
await chargerPolice()

// ─── La halte, le train à quai (loco et trois wagons, comme en voyage : src/train.ts), la pancarte ─────────────
const VOYAGEURS: Voyageur[] = ['lucien', 'milo', 'mila']
const PAS = 1.9, RAIL = 0.16, SOL_WAGON = 0.4, VOIE_Z = -0.45
/** Le milieu des wagons à l'arrêt : le dernier s'arrête avant le butoir ; la loco regarde l'ouest, d'où vient la voie. */
const X0 = -1.8
const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
R.orbit.enabled = false
const W = await monterHalte(R, res, png, [{ id: 'hector', modele: 'hector', en: [-4, 1.4] }, ...VOYAGEURS.map((id, i) => ({ id, modele: id, en: [2.6 + i, 1.7] }))])
R.camera.fov = 42
R.camera.updateProjectionMatrix()
W.M('train').racine.visible = false
const LE_DECOR = [
  { id: 'loco', objet: 'train_loco', en: [X0, 0] }, ...WAGONS.map((w) => ({ id: w.id, objet: 'train_wagon', en: [X0, 0] })),
  { id: 'pancarte', objet: 'ponton_pancarte', en: [2.5, 1.0], lacet: -0.25 },
  { id: 'aiguille.heures', objet: 'ponton_aiguille_heures', en: [0, 0], sur: 'pancarte', accroche: 'heures' },
  { id: 'aiguille.minutes', objet: 'ponton_aiguille_minutes', en: [0, 0], sur: 'pancarte', accroche: 'minutes' },
] as Parameters<typeof placer>[1]
const TT = await Tableau.monter({ nom: 'depart', meubles: LE_DECOR.map((d) => ({ id: d.id, objet: d.objet, en: d.en, lacet: d.lacet })), objets: [], personnages: [], jeu: 0.002 } as unknown as DefTableau, res)
placer(TT, LE_DECOR)
await R.habiller(TT, png)
const M = (id: string) => TT.meubles.get(id)!
const ecrireSur = (id: string, nom: string, texte: string): Mesh => {
  const o = M(id), e = o.fiche.etiquettes!.find((x) => x.nom === nom)!
  return o.racine.add(poser(plaque(R.renderer, texte, 'Andika', e.largeur, e.hauteur, '#2A1E14', null), e)) as unknown as Mesh
}
for (const w of WAGONS) ecrireSur(w.id, 'plaque', w.nom)
ecrireSur('pancarte', 'titre', 'Prochain départ')
const A = new Aiguilles(M('pancarte'), M('aiguille.heures'), M('aiguille.minutes'))
A.chiffres()
A.regler(minutes(10))

const loco = M('loco'), roues = [...WAGONS.map((w) => new Roues(M(w.id).racine, M(w.id).fiche.accroches)), new Roues(loco.racine, loco.fiche.accroches)]
const train = { x: X0, vitesse: 0, vise: 0 }
const fumee = new Fumee(R.monde)
const surLaLoco = (nom: string) => accrocheMonde(loco.racine, loco.fiche.accroches, nom)
const xWagon = (id: string) => (WAGONS.findIndex((w) => w.id === id) - 1) * PAS
const assis = new Map<Voyageur, string>()
let prochaine = 0, dernierTchou = 0
function siffler(): void { jouerSon('sifflet'); for (const [n, c] of [['purge.g', 1], ['purge.d', -1]] as const) fumee.vapeur(surLaLoco(n), c) }

function image(t: number, dt: number): void {
  W.image(t, dt)
  A.image(t)
  train.vitesse += Math.sign(train.vise - train.vitesse) * Math.min(Math.abs(train.vise - train.vitesse), dt * 1.1)
  const d = -train.vitesse * dt
  train.x += d
  if (t - prochaine > (train.vitesse > 0.2 ? 0.28 : 1.1)) { prochaine = t; fumee.cheminee(surLaLoco('cheminee'), -train.vitesse * 0.35, train.vitesse > 0.2 ? 1 : 0.6) }
  if (train.vitesse > 0.2 && t - dernierTchou > 0.55) { dernierTchou = t; jouerSon('tchou') }
  const saut = train.vitesse > 0.2 ? 0.006 * Math.sin(t * 17) : 0
  loco.racine.position.set(train.x - PAS - 2.05, RAIL + saut, VOIE_Z)
  loco.racine.rotation.y = Math.PI
  for (const w of WAGONS) M(w.id).racine.position.set(train.x + xWagon(w.id), RAIL + saut * 0.7, VOIE_Z)
  roues.forEach((r, i) => r.avancer(i < 3 ? d : -d))
  for (const [v, w] of assis) { const b = W.T.persos.get(v)!; b.racine.position.set(train.x + xWagon(w), RAIL + SOL_WAGON + saut, VOIE_Z + 0.06); b.racine.rotation.y = 0 }
  fumee.image(dt)
}

// ─── Les places et les vues ─────────────────────────────────────────────────────────────────────
const ATTENTE: Place = [1.05, 1.45, 0.3]
const GUICHET: [number, number] = [0.2, 1.75]
const QUEUE: [number, number][] = [[1.9, 2.1], [2.7, 2.35], [3.5, 2.1]]
const persos = Object.fromEntries(['hector', ...VOYAGEURS].map((id) => [id, W.T.persos.get(id)!]))
const P = new PageAnnexe({
  jeu: 'chef-de-halte', titre: 'Le chef de halte', place: ATTENTE, R, cam: new Camera(R), plume: W.T.persos.get('plume')!, autres: persos,
  sol: hauteur, M: (id) => TT.meubles.get(id) ?? W.T.meubles.get(id), image,
  vues: { large: [2.2, 3.0, 9.6, -0.7, 1.3, -0.4], wagons: [-1.3, 2.0, 8.2, -1.5, 0.75, -0.4], depart: [3.4, 2.1, 6.4, -2.6, 1.3, -0.5] },
  vuesDebout: { large: [1.0, 4.2, 17.5, -0.7, 0.9, -0.4], wagons: [-1.3, 3.2, 17, -1.5, 0.4, -0.4], depart: [2.6, 3.4, 15, -1.6, 0.8, -0.5] },
  choses: Object.fromEntries(WAGONS.map((w) => [w.id, { objets: [`${w.id}#wagon`] }])),
})
const { L } = P
P.poser('hector', -4.35, 1.25, 0.35)
VOYAGEURS.forEach((v, i) => P.poser(v, QUEUE[i][0], QUEUE[i][1], -0.7))

/** Un voyageur montre son billet ; l'enfant touche le wagon qui lui va. */
async function placerVoyageur(b: (typeof SERVICES)[number]['billets'][number], premier: boolean): Promise<void> {
  await P.marcher(b.qui, [GUICHET], 0.1)
  await P.dire(BONJOUR[b.qui])
  P.tenirEcrit(b.ecrit)
  if (premier) P.voix.libre(P.dire(CONSIGNE, true))
  for (let essais = 1; ; essais++) {
    const touche = L.toucher(WAGONS.map((w) => w.id), false)
    relancer(touche, DELAIS.map((apres) => ({ apres, dire: () => P.dire(RELANCE, true) })), () => !!L.parle)
    const w = await touche
    P.noter(`${b.qui} : wagon « ${WAGONS.find((x) => x.id === w)!.nom} »`)
    P.tenirEcrit(null)
    const devant: [number, number] = [X0 + xWagon(w), 0.62]
    await P.marcher(b.qui, [[devant[0], 1.2], devant], Math.PI)
    if (w === b.wagon) {
      await P.sauter(persos[b.qui], new Vector3(X0 + xWagon(w), RAIL + SOL_WAGON, VOIE_Z + 0.06))
      assis.set(b.qui, w)
      void L.vies.get(persos[b.qui])!.jouer('joie')
      await P.dire(MERCI[b.qui])
      return
    }
    jouerSon('grince')
    void L.vies.get(persos[b.qui])!.jouer('non')
    await L.attendre(0.6)
    P.voix.libre(P.marcher(b.qui, [[devant[0], 1.2], GUICHET], 0.1))
    await P.dire(PAS_LE_MIEN[b.qui])
    P.tenirEcrit(b.ecrit)
    if (essais > 1) P.voix.libre(P.dire(RELIRE, true))
  }
}
async function annoncer(q: { note: string; heure: readonly [number, number] }, consigne: typeof TOUS_ASSIS): Promise<void> {
  await reglerLHeure(P, { A, cible: minutes(...q.heure), ecrit: q.note, consigne, autre: async () => { void L.vies.get(persos.hector)!.jouer('non'); await P.dire(AUTRE_HEURE) } })
}

P.demarrer('large', async () => {
  const s = SERVICES[P.fois % SERVICES.length]
  await P.dire(ACCUEIL[0])
  void L.vies.get(persos.hector)!.jouer('saluer')
  // La casquette rouge du chef : elle remplace le chapeau de Plume le temps du jeu.
  const plume = L.plume, tenue = await tenueDeLHistoire(plume.fiche.id), objets = await rayon(plume.fiche.id)
  void mettreTenue(plume, [...tenue.filter((k) => objets[k.split(':')[0]]?.emplacement !== 'head'), 'cap:rouge'], R.image)
  await P.dire(ACCUEIL[1])
  void L.vies.get(plume)!.jouer('joie')
  await L.voir('wagons', 1.4)
  for (const [i, b] of s.billets.entries()) await placerVoyageur(b, !i)
  void P.marcher('hector', [[-2, 2.0], [1.75, 1.35]], 0.2)
  await L.allerA([3.7, 2.6, -2.6], [[2.0, 1.9]])      // à côté de l'image : de près, elle cacherait la pancarte
  await annoncer(s.depart, TOUS_ASSIS)
  await L.voir('depart', 1.4)
  await P.dire(EN_VOITURE)
  await montrerBoutons([{ id: 'siffler', texte: SIFFLET }])
  siffler()
  await L.attendre(0.8)
  train.vise = 3.2
  void P.dire(AU_REVOIR)
  void L.vies.get(plume)!.jouer('saluer')
  await L.attendre(6.5)
  await P.fondu(1)
  train.vise = train.vitesse = 0
  train.x = -60                           // parti : il ne reste que la voie
  await P.fondu(0)
  await annoncer(s.suivant, LE_SUIVANT)
  await L.voir('large', 1.4)
  await P.direTout(FIN)
  await P.gagner()
  return true
})
P.robot(() => ({ heure: A.valeur(), assis: [...assis], train: train.x, boutons: Array.from(document.querySelectorAll('#choix-ecrit button'), (b) => b.textContent), reponses: SERVICES[P.fois % SERVICES.length] }))
