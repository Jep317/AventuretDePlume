// Le petit train, de gare en gare (demande de Jérémie, 22/12 : « prendre le train soit possible […] joli aussi à faire »,
// « un jeu où il faut au moins lire la destination »). Trois gares le long de la même voie, dans le monde de la rive ouest
// (riviere-monde.ts) : Mirabou, Le Moulin, Rive est.
//   1. le billet : la destination se choisit en touchant un billet, où il n'y a que le mot ;
//   2. le bon wagon : trois wagons pareils, un mot sur chacun ; un seul est celui du billet, les autres lui ressemblent. Rien ne
//      désigne le bon (ni voix, ni lueur, ni place) ; se tromper ouvre une surprise, on relit, jamais de punition ;
//   3. le voyage : d'abord le train vu de la berge, puis la fenêtre du wagon, puis l'arrivée ; toucher l'image le fait siffler.
// Ouverte par une autre page (src/prendre-train.ts, `#cadre`) : elle lui rend la gare où l'on descend. Seule : la page d'essai.
// Dans l'adresse : #depuis=, #ouvertes=a,b, #descendre=a,b, #pont=emporte|repare|pietons|au-barrage (les poutres sont chez Firmin)|sans, #visite (une promenade), #vite, #muet.
import { $, params, surErreur } from './page'
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'
import { Color, DirectionalLight, Fog, Mesh, Vector3 } from 'three'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { AVENTURE } from '../../../src/adventure/histoire'
import { GARES, REPLIQUES, wagonsPour, type Gare, type Wagon } from '../../../src/adventure/histoire/train'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { Camera } from './camera'
import { ajouter, animer, lire, placer } from './decor'
import { plaque, poser } from './etiquette'
import { jouerSon } from './farces'
import { LieuPilote, VITE, type Place } from './lieu-pilote'
import type { DeclLieu } from './navigation'
import { chargerPolices } from './polices'
import { DELAIS, relancer } from './relance'
import { octets, rendu } from './rendu'
import { hauteur, NUS, REPLATS } from './riviere-relief'
import { monterRiviere } from './riviere-monde'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { Fumee } from './fumee'
import { accrocheMonde, Roues } from './train-vif'
import { Voix } from './voix'
import { GrandeHorloge } from './gare-monde'
import { etatDeLHorloge, heureDuMoment } from './horloge-partout'
import './page.css'
import './train.css'

const GLB = import.meta.glob(['../modele/{plume,hector}/{plume,hector}.glb', '../modele/objets/{train_*,gare_tour,gare_tour_porte,gare_guichet,gare_quai_colis,ponton_aiguille_heures,ponton_aiguille_minutes,halte_quai,halte_abri,halte_butoir,arbre_sapin,pont,pont_planche,poteau_notice,pont_repare,pont_casse,voie_*,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,hector}/{plume,hector}.png', '../modele/objets/{train_*,gare_tour,gare_tour_porte,gare_guichet,gare_quai_colis,ponton_aiguille_heures,ponton_aiguille_minutes,halte_quai,halte_abri,halte_butoir,arbre_sapin,pont,pont_planche,poteau_notice,pont_repare,pont_casse,voie_*,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,hector}/{plume,hector}.json', '../modele/objets/{train_*,gare_tour,gare_tour_porte,gare_guichet,gare_quai_colis,ponton_aiguille_heures,ponton_aiguille_minutes,halte_quai,halte_abri,halte_butoir,arbre_sapin,pont,pont_planche,poteau_notice,pont_repare,pont_casse,voie_*,petit_train,moulin,moulin_roue,village_arbre,pont_poutres,pont_poutre,pont_pietons,moulin_lucarne_battant}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
await chargerPolices({ Andika: andika })

// ─── Le voyage demandé ───────────────────────────────────────────────────────────────────────────
const CADRE = params.has('cadre')
const TOUTES = GARES.map((g) => g.id)
const gares = (nom: string, defaut: Gare[]) => (params.has(nom) ? TOUTES.filter((g) => params.get(nom)!.split(',').includes(g)) : defaut)
const OUVERTES = gares('ouvertes', TOUTES)
const DESCENDRE = gares('descendre', OUVERTES)
const PONT = params.get('pont') ?? (OUVERTES.includes('rive-est') ? 'repare' : 'emporte')
let ici: Gare = TOUTES.find((g) => g === params.get('depuis')) ?? 'mirabou'
const journal: string[] = []
const noter = (s: string) => { journal.push(s) }

// ─── Le monde : la rive ouest, trois quais, le train ──────────────────────────────────────────────
/** Où s'arrête le train (x), le long de la voie : le milieu du quai ; à Mirabou, le bout est du long quai qui passe derrière la
 *  gare (elle est entre la voie et la place : la caméra regarde à côté d'elle). */
const X: Record<Gare, number> = { mirabou: -34, moulin: -12.5, 'rive-est': 26 }
REPLATS.push([-52, -24, -5, 26], [-84, -52, -3.5, 4], [18, 37, -5, 9])
for (const x of [...Object.values(X), -43.2]) NUS.push([x - 6, x + 6, -1.6, 2.4])
const VOIE_Z = -0.45, RAIL = 0.16, QUAI = 0.3, SOL_WAGON = 0.4
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 30, 330)
R.camera.far = 700
R.camera.fov = 42
R.camera.updateProjectionMatrix()
R.orbit.enabled = false
const soleil = R.monde.children.find((o) => (o as DirectionalLight).isDirectionalLight && o.castShadow) as DirectionalLight
Object.assign(soleil.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 35 })
soleil.shadow.camera.updateProjectionMatrix()
R.monde.add(soleil.target)
const cam = new Camera(R)
const ANCIENS = new Set(['ratelier', 'village'])
const DECOR = [...lire((await import('../scene/riviere-ouest.decor.json')).default).filter((d) => !ANCIENS.has(d.id ?? '') && GLB[`../modele/objets/${d.objet}.glb`]), ...lire((await import('../scene/train.decor.json')).default)]
const T = await Tableau.monter(ajouter({ nom: 'train', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [0, 1.4] }, { id: 'hector', modele: 'hector', en: [0, 1.4] }], jeu: 0.002 } as unknown as DefTableau, DECOR), res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const poses = placer(T, DECOR)
const M = (id: string) => T.meubles.get(id)!
const monde = monterRiviere(R, M)
// (Le petit train de Mirabou est celui de 4 heures.)
new GrandeHorloge(M).regler(etatDeLHorloge(), heureDuMoment('apres-midi'))
monde.repare = PONT === 'repare'
monde.pietons = PONT === 'pietons'
M('train').racine.visible = false
M('casse').racine.visible = PONT !== 'repare'
M('repare').racine.visible = PONT === 'repare'
for (let i = 1; i <= 5; i++) M(`planche.${i}`).racine.visible = PONT === 'repare'
for (const id of ['poutres', 'poutre.augustin', 'poutre.firmin']) if (PONT !== 'emporte' && !(PONT === 'pietons' && id === 'poutres') && T.meubles.has(id)) M(id).racine.visible = false   // (comme dans pont.ts, etatDuPont)
for (const g of GARES) {
  const o = M(`panneau.${g.id}`), e = o.fiche.etiquettes!.find((x) => x.nom === 'nom')!
  o.racine.add(poser(plaque(R.renderer, g.nom, 'Andika', e.largeur, e.hauteur, '#FBF6EC', null), e))
}
const plume = T.persos.get('plume')!, hector = T.persos.get('hector')!
/** Le quai (et ses rampes), sinon le terrain. */
function sol(x: number, z: number): number {
  for (const g of TOUTES) {
    const d = Math.abs(x - X[g])
    if (z > 0.3 && z < 2.1 && d < 5.8) return QUAI * Math.min(1, Math.max(0, (5.8 - d) / 1.2))
  }
  return hauteur(x, z)
}

// ─── Le train : la loco et trois wagons pareils ──────────────────────────────────────────────────
const PAS = 1.9
const train = { x: X[ici], sens: 1, visible: false, vitesse: 0 }
const wagons = [0, 1, 2].map((i) => ({ o: M(`wagon.${i}`), volet: M(`volet.${i}`), x: (i - 1) * PAS, ouvert: 0, vise: 0, mot: null as Mesh | null, charge: null as string | null }))
let contenu: Wagon[] = []
const CHARGES = ['mouton', 'journaux', 'mirabelles', 'miroirs', 'reves', 'rivets']
let gag = 0
/** Des mots neufs sur les wagons, volets fermés. */
function atteler(w: Wagon[]): void {
  contenu = w
  wagons.forEach((v, i) => {
    v.ouvert = v.vise = 0
    v.charge = w[i].charge
    if (v.mot) { v.o.racine.remove(v.mot); v.mot.geometry.dispose() }
    const e = v.o.fiche.etiquettes!.find((x) => x.nom === 'plaque')!
    v.mot = poser(plaque(R.renderer, w[i].mot, 'Andika', e.largeur, e.hauteur, '#2A1E14', null), e)
    v.o.racine.add(v.mot)
  })
}
// Les roues tournent, la cheminée fume (plus serré quand le train va vite), les cylindres crachent leur vapeur.
const roues = [...wagons.map((v) => v.o), M('loco')].map((o) => new Roues(o.racine, o.fiche.accroches))
const fumee = new Fumee(R.monde)
let prochaine = 0, dernierTchou = 0, avantX = train.x
const surLaLoco = (nom: string) => accrocheMonde(M('loco').racine, M('loco').fiche.accroches, nom)
function fumer(fort = 1): void { fumee.cheminee(surLaLoco('cheminee'), train.sens * train.vitesse * 0.35, fort) }
function vapeur(): void { for (const [n, c] of [['purge.g', -1], ['purge.d', 1]] as const) fumee.vapeur(surLaLoco(n), c * train.sens) }
function siffler(): void { jouerSon('sifflet'); for (let k = 0; k < 4; k++) setTimeout(() => fumer(1.4), k * 90) }

let aBord: number | null = null          // le wagon où est Plume
let parSesYeux = false                   // la fenêtre vue par ses yeux : Plume (et sa sacoche) hors de l'image
let mouvement: { de: number; a: number; t: number; duree: number; suivre?: (k: number) => void; tenir: () => void } | null = null
/** Départ et arrivée en douceur, vitesse égale entre les deux. */
const allure = (k: number) => { const r = 0.22, v = 1 / (1 - r); return k < r ? (v * k * k) / (2 * r) : k > 1 - r ? 1 - (v * (1 - k) ** 2) / (2 * r) : v * (k - r / 2) }
function rouler(a: number, duree: number, suivre?: (k: number) => void): Promise<void> {
  return new Promise((tenir) => (mouvement = { de: train.x, a, t: 0, duree, suivre, tenir }))
}
function image(t: number, dt: number): void {
  if (mouvement) {
    const m = mouvement, avant = train.x
    m.t += dt
    const k = Math.min(1, m.t / m.duree)
    train.x = m.de + (m.a - m.de) * allure(k)
    train.vitesse = dt ? Math.abs(train.x - avant) / dt : 0
    m.suivre?.(k)
    if (k >= 1) { mouvement = null; train.vitesse = 0; m.tenir() }
    if (t - prochaine > 0.42 - Math.min(0.2, train.vitesse * 0.08)) { prochaine = t; fumer() }
    if (t - dernierTchou > 0.55) { dernierTchou = t; jouerSon('tchou') }
  } else if (train.visible && t - prochaine > 1.1) { prochaine = t; fumer(0.6) }
  const saut = train.vitesse > 0.2 ? 0.006 * Math.sin(t * 17) : 0
  const loco = M('loco')
  loco.racine.visible = train.visible
  loco.racine.position.set(train.x + train.sens * (PAS + 2.05), RAIL + saut, VOIE_Z)
  loco.racine.rotation.y = train.sens > 0 ? 0 : Math.PI
  const montrees = new Set<string>()
  wagons.forEach((v, i) => {
    v.ouvert += Math.sign(v.vise - v.ouvert) * Math.min(Math.abs(v.vise - v.ouvert), dt / 0.5)
    const p = v.o.racine.position.set(train.x + v.x, RAIL + 0.7 * saut * Math.cos(i), VOIE_Z)
    v.o.racine.visible = v.volet.racine.visible = train.visible
    // le volet s'enroule sous le linteau (à 1,42 m)
    const s = 1 - 0.97 * v.ouvert * v.ouvert * (3 - 2 * v.ouvert)
    v.volet.racine.scale.set(1, s, 1)
    v.volet.racine.position.set(p.x, p.y + 1.42 * (1 - s), p.z)
    if (v.charge && v.ouvert > 0.01 && train.visible) {
      montrees.add(v.charge)
      const c = M(`charge.${v.charge}`).racine
      gag += dt
      const vif = Math.max(0, 1 - gag / 2.4)
      c.position.set(p.x, p.y + SOL_WAGON + 0.07 * vif * Math.abs(Math.sin(gag * 9)), p.z + 0.04)
      c.rotation.set(0, 0, 0.09 * vif * Math.sin(gag * 11))
    }
    if (aBord === i) { plume.racine.position.set(p.x, p.y + SOL_WAGON - (parSesYeux ? 6 : 0), VOIE_Z + 0.06) }
  })
  for (const c of CHARGES) M(`charge.${c}`).racine.visible = montrees.has(c)
  const d = train.x - avantX
  avantX = train.x
  if (train.visible && Math.abs(d) < 2) roues.forEach((r, i) => r.avancer(i < wagons.length ? d : d * train.sens))
  fumee.image(dt)
  // Le soleil suit la scène (l'ombre n'est nette que près de lui), par pas entiers pour qu'elle ne tremble pas.
  const cx = Math.round(R.orbit.target.x)
  soleil.target.position.set(cx, 0, 0)
  soleil.position.set(cx - 5, 10, 7)
  animer(poses.filter((p) => !p.d.objet.startsWith('train_')), t)
  monde.image(t)
  voix.image(dt)
  noir += Math.sign(noirVise - noir) * Math.min(Math.abs(noirVise - noir), dt / 0.35)
  $('#fondu').style.opacity = String(noir)
}

// ─── Les vues ────────────────────────────────────────────────────────────────────────────────────
const vueQuai = (g: Gare) => [X[g] + 0.45, 2.1, 7.8, X[g] + 0.15, 1.56, -0.4]
// À Mirabou, le long du quai : la gare à gauche, le train à droite (de face, elle serait devant l'image).
const vueLarge = (g: Gare) => g === 'mirabou' ? [X[g] + 9.5, 3.6, 1.9, X[g] - 4, 1.7, 0.7] : [X[g] - 3.4, 4.0, 13.4, X[g] - 0.1, 2.5, -1.4]
const place = (g: Gare): Place => [X[g] - 2.75, 1.2, 0.5]
const placeHector = (g: Gare): Place => [X[g] + 2.75, 1.25, -0.5]
const noms = GARES.map((g) => g.id)
const lieu = { lieu: 'train', titre: 'Le petit train', vue: vueQuai(ici), plume: place(ici), touchables: [] } as unknown as DeclLieu
let noir = 1, noirVise = 1
const voix = new Voix({ reglages: { plume: { pitch: 1.1, rate: 1 }, hector: { pitch: 0.8, rate: 0.95 } }, muet: params.has('muet'), permis: (t, ens) => mayBeSpoken(AVENTURE, t, ens), jeuEnCours: () => attente === 'voyage' })
const L = new LieuPilote({ R, cam, plume, lieu, sol, M: (id) => T.meubles.get(id), vues: {}, image, autres: { hector },
  choses: Object.fromEntries([0, 1, 2].map((i) => [`wagon.${i}`, { objets: [`wagon.${i}#wagon`] }])) })

let bulles = 0
async function dire(r: { qui: string; texte: string }, consigne = false): Promise<void> {
  if (voix.occupee && !(await voix.place())) return
  const moi = ++bulles
  $('#bulle').hidden = false
  $('#qui').textContent = r.qui === 'hector' ? 'Hector : ' : 'Plume : '
  $('#dit').textContent = r.texte
  noter(`${r.qui} : ${r.texte}`)
  if (voix.saute(r.qui, r.texte, consigne)) { $('#bulle').hidden = true; return }      // l'enfant est passé à la suite
  L.parle = r.qui
  await voix.dire(r.qui, r.texte, { consigne })
  if (moi !== bulles) return
  L.parle = null
  $('#bulle').hidden = true
}
$('#encore').onclick = () => void voix.reentendre()
async function fondu(vers: 0 | 1): Promise<void> { noirVise = vers; await L.attendre(0.4 * VITE) }

// ─── 1. Le billet ────────────────────────────────────────────────────────────────────────────────
let attente: 'billet' | 'wagon' | 'voyage' | 'occupe' | 'fin' = 'occupe'
let billet: Gare | null = null
preterOuverture(() => !$('#guichet').hidden)
const DESCENTES: Record<Gare, string> = { mirabou: params.has('visite') ? '👣 Descendre ici' : '🏡 Descendre au village pour ce soir', moulin: '👣 Descendre ici', 'rive-est': '👣 Descendre ici' }
/** L'enfant choisit un billet (rien que le mot), ou descend : rend la gare du billet, ou null. */
function auGuichet(premiere: boolean): Promise<Gare | null> {
  attente = 'billet'
  return new Promise((ok) => {
    const finir = (g: Gare | null) => { signalerAgi(); $('#guichet').hidden = true; attente = 'occupe'; ok(g) }
    $('#billets').replaceChildren(...GARES.filter((g) => g.id !== ici && OUVERTES.includes(g.id)).map((g) => {
      const b = document.createElement('button')
      b.className = 'billet'
      b.dataset.gare = g.id
      b.textContent = g.nom
      b.onclick = () => finir(g.id)
      return b
    }))
    $('#sorties').replaceChildren(...(DESCENDRE.includes(ici) ? [0] : []).map(() => {
      const b = document.createElement('button')
      b.className = 'sobre'
      b.id = 'descendre'
      b.textContent = premiere ? '↩ Pas maintenant' : DESCENTES[ici]
      b.onclick = () => finir(null)
      return b
    }))
    $('#guichet').hidden = false
    donnerLaMain()
  })
}
/** Le billet en grand ; se referme au toucher (ou seul, la première fois). */
async function montrerBillet(seul = false): Promise<void> {
  if (!billet) return
  $('#billet-grand .billet').textContent = GARES.find((g) => g.id === billet)!.nom
  $('#billet-grand').hidden = false
  await Promise.race([new Promise<void>((ok) => ($('#billet-grand').onclick = () => ok())), ...(seul ? [L.attendre(2.2)] : [])])
  $('#billet-grand').hidden = true
}
$('#mon-billet').onclick = () => { noter('billet relu'); void montrerBillet() }

// ─── 2. Le bon wagon ─────────────────────────────────────────────────────────────────────────────
async function trouverLeWagon(): Promise<number> {
  $('#mon-billet').hidden = false
  voix.libre(dire(REPLIQUES.wagon, true))
  for (;;) {
    attente = 'wagon'
    const p = L.toucher(['wagon.0', 'wagon.1', 'wagon.2'], false)
    relancer(p, DELAIS.map((apres) => ({ apres, dire: () => dire(REPLIQUES.relance, true) })), () => !$('#bulle').hidden || !$('#billet-grand').hidden)
    const i = Number((await p).slice(6))
    attente = 'occupe'
    noter(`wagon touché : ${contenu[i].mot}`)
    const v = wagons[i]
    await L.allerA([X[ici] + v.x + (i === 0 ? 0.62 : -0.62), 0.98, Math.PI], [[X[ici] + v.x + (i === 0 ? 0.62 : -0.62), 1.3]])
    v.vise = 1
    gag = 0
    jouerSon('grince')
    if (!v.charge) { await L.attendre(0.6); $('#mon-billet').hidden = true; return i }
    if (v.charge === 'mouton') jouerSon('bele')
    else jouerSon(v.charge === 'reves' ? 'scintille' : v.charge === 'rivets' ? 'roule' : v.charge === 'miroirs' ? 'ding' : 'pouf')
    L.tourner(new Vector3(X[ici] + v.x, 0, VOIE_Z))
    await L.attendre(1.1)
    await dire(REPLIQUES[v.charge as 'mouton'])
    v.vise = 0
    await L.attendre(0.5)
    await L.allerA(place(ici), [[X[ici] + v.x, 1.45]])
  }
}

// ─── 3. Le voyage ────────────────────────────────────────────────────────────────────────────────
let sifflets = 0
R.renderer.domElement.addEventListener('pointerdown', () => { if (attente !== 'voyage') return; sifflets++; siffler(); void L.vies.get(plume)!.jouer('joie') })
const objectif = (fov: number) => { R.camera.fov = fov; R.camera.updateProjectionMatrix() }
async function voyager(w: number, vers: Gare): Promise<void> {
  // Plume monte : un petit saut dans l'ouverture.
  const dedans = new Vector3(X[ici] + wagons[w].x, RAIL + SOL_WAGON, VOIE_Z + 0.06)
  await L.sautiller([new Vector3(X[ici] + wagons[w].x, 0, 0.98)])
  await sauterDans(dedans)
  aBord = w
  L.lacet = 0
  L.vies.get(plume)!.retenue.set('joie', 0.4)      // de petits bonds : le volet relevé est juste au-dessus de sa tête
  void L.vies.get(plume)!.jouer('joie')
  await dire(REPLIQUES.depart)
  siffler()
  vapeur()
  await L.attendre(0.7)
  attente = 'voyage'
  const dist = Math.abs(X[vers] - X[ici]), duree = 8 + 0.31 * dist, s = train.sens
  const px = () => train.x + wagons[w].x
  hector.racine.visible = false
  // Quatre plans : de la berge, le long du train, par la fenêtre du wagon, puis le quai où l'on arrive.
  let plan = 0
  const depuisVue = cam.vue()
  void L.attendre(1.2).then(() => dire(REPLIQUES.sifflet))
  await rouler(X[vers], duree, (k) => {
    if (k < 0.42) {
      const u = Math.min(1, (k * duree) / 2.2), e = u * u * (3 - 2 * u)
      const v = [px() + s * (2.6 - 3 * k), 1.95, 4.6, px() + s * 0.7, 1.15, -0.5]
      R.cadrer(v.map((x, i) => depuisVue[i] + (x - depuisVue[i]) * e))
    } else if (k < 0.62) {
      // le long du train : Plume à sa fenêtre, la locomotive et sa fumée devant
      if (plan !== 1) { plan = 1; objectif(50) }
      R.cadrer([px() - s * 1.75, 1.62, VOIE_Z + 1.5, px() + s * 2.4, 1.2, VOIE_Z + 0.35])
      L.lacet = s * 0.35
    } else if (k < 0.8) {
      // par ses yeux : le paysage dans le cadre de la fenêtre
      if (plan !== 2) { plan = 2; objectif(44); parSesYeux = true }
      R.cadrer([px() - s * 0.06, RAIL + 0.98, VOIE_Z - 0.4, px() + s * 0.1, RAIL + 0.96, 2.2])
    } else {
      if (plan !== 3) { plan = 3; objectif(42); parSesYeux = false; L.lacet = 0; hector.racine.visible = true; poserHector(vers) }
      const u = (k - 0.8) / 0.2, e = u * u * (3 - 2 * u), a = vueLarge(vers), b = cam.ajuster(vueQuai(vers))
      R.cadrer(a.map((x, i) => x + (b[i] - x) * e))
    }
  })
  attente = 'occupe'
  noter(`arrivée : ${vers} (${sifflets} coup${sifflets > 1 ? 's' : ''} de sifflet)`)
  ici = vers
  aBord = null
  const quai = new Vector3(X[ici] + wagons[w].x, QUAI, 1.0)
  L.vies.get(plume)!.retenue.delete('joie')
  await sauterDans(quai)
  wagons[w].vise = 0
  await L.allerA(place(ici), [[X[ici] + wagons[w].x, 1.45]])
}
/** Un saut d'un seul élan (monter, descendre). */
async function sauterDans(a: Vector3): Promise<void> {
  const de = plume.racine.position.clone()
  await new Promise<void>((ok) => {
    const t0 = L.horloge
    const pas = () => {
      const k = Math.min(1, (L.horloge - t0) / 0.42)
      plume.racine.position.lerpVectors(de, a, k)
      plume.racine.position.y += 0.05 * Math.sin(Math.PI * k)      // tout juste au-dessus du seuil : ses aigrettes passent sous le volet
      if (k < 1) requestAnimationFrame(pas)
      else ok()
    }
    pas()
  })
}
function poserHector(g: Gare): void {
  const [x, z, l] = placeHector(g)
  hector.racine.position.set(x, QUAI, z)
  hector.racine.rotation.y = l
}

// ─── La partie ───────────────────────────────────────────────────────────────────────────────────
async function faireVenirLeTrain(vers: Gare): Promise<void> {
  if (train.visible) { await fondu(1); train.visible = false }
  atteler(wagonsPour(vers))
  // Il vient toujours de l'ouest : à l'est, la voie peut être coupée, ou finir au butoir.
  train.sens = X[vers] > X[ici] ? 1 : -1
  train.x = X[ici] - 17
  train.visible = true
  await fondu(0)
  siffler()
  await rouler(X[ici], 4.2)
  jouerSon('pschit')
  vapeur()
}
async function partie(): Promise<void> {
  L.poser(place(ici))
  poserHector(ici)
  cam.poser(vueLarge(ici))
  await fondu(0)
  void cam.aller(vueQuai(ici), 1.8 / VITE)
  voix.libre(dire(REPLIQUES.accueil, true))
  // La voie est coupée : Hector dit pourquoi le train ne va pas plus loin (si l'enfant n'a pas déjà pris son billet).
  if (!OUVERTES.includes('rive-est')) void voix.place().then((libre) => { if (libre && attente === 'billet') voix.libre(dire(REPLIQUES.coupee)) })
  for (let premiere = true; ; premiere = false) {
    const g = await auGuichet(premiere)
    if (!g) return finir()
    billet = g
    noter(`billet : ${g}`)
    await montrerBillet(true)
    await faireVenirLeTrain(g)
    await voyager(await trouverLeWagon(), g)
    voix.libre(dire(DESCENDRE.includes(ici) ? REPLIQUES.encore : REPLIQUES.escale, true))
  }
}
async function finir(): Promise<void> {
  attente = 'fin'
  noter(`descendue : ${ici}`)
  await fondu(1)
  if (CADRE && parent !== window) return void parent.postMessage({ train: true, gare: ici }, '*')
  $('#fin p').textContent = 'À bientôt dans le petit train !'
  $('#fin').hidden = false
}
$('#rejouer').onclick = () => location.reload()
surErreur((m) => noter('Erreur : ' + m))

// ─── Pour le robot (outils/jouer-train.cjs) ──────────────────────────────────────────────────────
declare global { interface Window { train: unknown } }
window.train = {
  etat: () => ({ ici, attente, billet, x: train.x, plan: mouvement ? mouvement.t / mouvement.duree : null, sifflets, mots: contenu.map((w) => w.mot), bons: contenu.map((w) => w.charge === null), gares: noms,
    billets: $('#guichet').hidden ? [] : Array.from(document.querySelectorAll<HTMLElement>('#billets .billet'), (b) => b.dataset.gare), descendre: !$('#guichet').hidden && !!document.querySelector('#descendre'), grand: !$('#billet-grand').hidden, bulle: $('#bulle').hidden ? null : $('#dit').textContent, journal: [...journal] }),
  ou: (i: number) => L.ou(`wagon.${i}`),
  plumeVue: () => R.voirPlume(),
  /** Figer la page et regarder une chose : cadrer à la main, pour juger le décor. */
  regarder: (v: number[], o: { train?: Gare; mots?: Gare; ouvert?: number; fov?: number; bord?: number; yeux?: boolean; fumee?: number } = {}) => {
    R.renderer.setAnimationLoop(null)
    noir = noirVise = 0
    if (o.train) { train.visible = true; train.x = X[o.train]; atteler(wagonsPour(o.mots ?? 'moulin', () => 0.5)); poserHector(o.train); L.poser(place(o.train)) }
    if (o.ouvert !== undefined) { wagons[o.ouvert].ouvert = wagons[o.ouvert].vise = 1; gag = 9 }
    aBord = o.bord ?? null
    parSesYeux = !!o.yeux
    if (o.fov) { R.camera.fov = o.fov; R.camera.updateProjectionMatrix() }
    cam.arreter(); R.cadrer(v); L.image(0.02)
    for (let k = 0; k < (o.fumee ?? 0); k++) { train.vitesse = 1.5; fumer(); for (let j = 0; j < 8; j++) fumee.image(0.04) }
    R.cadrer(v); R.renderer.render(R.monde, R.camera)
  },
}
L.demarrer()
if (!params.has('fige')) void partie()
