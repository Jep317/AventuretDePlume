// Le ponton du port et la crique de la plage est, en décor (lot RP de la rive est, 21/12 ; la solution E du pont :
// le bateau des loutres). Deux lieux montés par littoral-monde.ts, montrés l'un ou l'autre :
//   - le ponton (port.ponton) : quai de pierre, ponton sur pieux, bateau amarré, panneau des marées (texte des fiches,
//     défi panneau-des-marees, P1/P3/P5) et l'horloge à aiguilles qu'on tourne au doigt (geste commun aiguilles.ts) ;
//   - la crique (foret.plage-est) : débarcadère contre les rochers, bateau amarré ou qui accoste, chemin vers la lisière.
// La mer monte et descend avec l'heure (eau.ts, Maree : basse à 10 h 30, haute à 16 h) : à marée basse le bateau est
// posé sur le sable et l'échelle est découverte, mouillée et verte d'algues ; à marée haute, il flotte.
// Plume est là pour l'échelle ; Ondine et Perle viendront du lot des personnages (« Places » montre où).
import { CircleGeometry, Color, Fog, Group, Mesh, MeshBasicMaterial, PointLight, Vector3, type DirectionalLight, type MeshStandardMaterial, type PerspectiveCamera } from 'three'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { AVENTURE } from '../../../src/adventure/histoire'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { ecrire, vueDePres } from './lire'
import { Meteo, TEMPS } from './meteo'
import { donnerLaMain, preterOuverture, signalerAgi } from './passer'
import { ETAPES_NOEUD, PortNuit, type EtatsPort } from './port-nuit'
import { aLEcran, aideDuGeste, legende, legendeSousLaBulle, PILOTEE, piloter } from './pilote'
import { equipeDeNuit } from './equipe-nuit'
import { Equipe } from './equipe'
import { maree, monterPlage, monterPonton, type MondeLittoral } from './littoral-monde'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'
import './page.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{bateau_loutres,village_arbre,hutte_sapin,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_fleurs}.glb', '../modele/objets/{ponton,plage,port}_*.glb', '../modele/objets/quai_{bitte,reverbere,casier_homard,tonneau,filet,bouee,seau_canne,banc,pot_fleurs,corde,barque,bouee_eau,voilier,phare,ilot,nuage,mouette_loin,bout,banc_capitaine}.glb', '../modele/objets/nature_{crabe,algues,coquillage,coquillage_valve}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{bateau_loutres,village_arbre,hutte_sapin,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_fleurs}.png', '../modele/objets/{ponton,plage,port}_*.png', '../modele/objets/quai_{bitte,reverbere,casier_homard,tonneau,filet,bouee,seau_canne,banc,pot_fleurs,corde,barque,bouee_eau,voilier,phare,ilot,nuage,mouette_loin,bout,banc_capitaine}.png', '../modele/objets/nature_{crabe,algues,coquillage,coquillage_valve}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{bateau_loutres,village_arbre,hutte_sapin,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_fleurs}.json', '../modele/objets/{ponton,plage,port}_*.json', '../modele/objets/quai_{bitte,reverbere,casier_homard,tonneau,filet,bouee,seau_canne,banc,pot_fleurs,corde,barque,bouee_eau,voilier,phare,ilot,nuage,mouette_loin,bout,banc_capitaine}.json', '../modele/objets/nature_{crabe,algues,coquillage,coquillage_valve}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const png = (c: string) => PNG['../modele/' + c]
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))

const f = new FontFace('Andika', octets(andika))
await f.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(f)

// ─── Dehors : le ciel, le lointain dans la brume, un soleil qui couvre le lieu ─────────────────────
const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 30, 190)
R.camera.far = 320
R.camera.updateProjectionMatrix()
R.orbit.maxDistance = 30
R.monde.traverse((o) => {
  const l = o as DirectionalLight
  if (l.isDirectionalLight && l.castShadow) {
    l.position.set(-5, 10, 7)
    Object.assign(l.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 })
    l.shadow.camera.updateProjectionMatrix()
  }
})
const ponton = await monterPonton(R, res, png)
const plage = await monterPlage(R, res, png)
const cam = new Camera(R)
const port = new PortNuit(ponton)
const MONDES: Record<string, MondeLittoral> = { ponton, plage }

// ─── Le panneau des marées : le texte du défi (P1, P3 ou P5), en imprimerie sur le papier ─────────
const defi = indexOf(AVENTURE).defis.get('panneau-des-marees')!
const VERSIONS = (['P1', 'P3', 'P5'] as const).filter((v) => defi.versions[v]?.texte)
let version = Math.max(0, VERSIONS.indexOf((params.get('version') ?? 'P1') as 'P1'))
let ecrit: Mesh | null = null
function texte(): void {
  if (ecrit) ponton.panneau.racine.remove(ecrit)
  ecrit = ecrire(R.renderer, ponton.panneau, 'tableau', defi.versions[VERSIONS[version]]!.texte!, { matiere: 'papier', ecriture: 'imprimerie' }, 4)
  $('#texte').textContent = `Texte ${VERSIONS[version]}`
}
texte()

// ─── L'heure et la marée ──────────────────────────────────────────────────────────────────────────
let heure = Number(params.get('heure') ?? 10.5)
let montee: { de: number; t0: number } | null = null
const hhmm = (h: number) => `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, '0')}`
function mettreHeure(h: number): void {
  heure = h
  for (const m of Object.values(MONDES)) m.niveau = maree.niveau(h)
  const p = maree.part(h)
  $('#horloge').textContent = `${hhmm(h)} · ${p > 0.95 ? 'marée haute' : p < 0.05 ? 'marée basse' : 'la mer monte'}`
  document.querySelectorAll<HTMLButtonElement>('[data-heure]').forEach((b) => b.classList.toggle('actif', Math.abs(Number(b.dataset.heure) - h) < 0.01))
}

// ─── Les places (où se tiendront Plume, Ondine, Perle) ─────────────────────────────────────────────
const places = new Group()
places.visible = false
R.monde.add(places)
const COULEURS: Record<string, string> = { plume: '#2F6FD0', ondine: '#D0462F', perle: '#9A4FC0', panneau: '#E0A030', horloge: '#E0A030', chemin: '#3FA05A' }
function montrerPlaces(m: MondeLittoral): void {
  places.clear()
  for (const [nom, pl] of Object.entries(m.places)) {
    const d = new Mesh(new CircleGeometry(0.2, 24), new MeshBasicMaterial({ color: COULEURS[nom] ?? '#888', transparent: true, opacity: 0.6, depthWrite: false }))
    d.rotation.x = -Math.PI / 2
    d.position.set(pl.en[0], m.hauteur(...pl.en) > 0.05 ? m.hauteur(...pl.en) + 0.02 : 0.02, pl.en[1])
    places.add(d)
  }
}

// ─── Les lieux et leurs vues ──────────────────────────────────────────────────────────────────────
type Vues = Record<string, [() => number[], string, string, number?]>
const fixe = (v: number[]) => () => v
const pres = (o: Parameters<typeof vueDePres>[0], nom: string, marge = 1.25) => () => vueDePres(o, nom, R.camera as PerspectiveCamera, marge)
const VUES: Record<string, Vues> = {
  ponton: {
    large: [fixe([6.3, 2.7, 7.6, -0.1, -0.38, -0.1]), 'Le lieu', 'Le ponton du port : le quai de bois à gauche, le quai de pierre, le bateau des loutres, la mer et la côte', 50],
    quai: [fixe([4.6, 2.0, 6.8, -1.6, 0, 2.0]), 'Vers le quai', 'Le quai de bois du port, dans le prolongement du quai de pierre', 50],
    entree: [fixe([1.0, 1.05, 1.9, -0.25, 0.62, -0.5]), 'Entrée', 'L\'entrée du ponton : le panneau des marées et l\'horloge', 45],
    panneau: [pres(ponton.panneau, 'tableau', 1.35), 'Panneau', 'Le panneau des marées, lu de près (texte des fiches)', 45],
    horloge: [pres(ponton.horloge, 'cadran', 1.5), 'Horloge', 'L\'horloge : on tourne la grande aiguille, la petite suit', 45],
    echelle: [fixe([4.3, 0.55, 3.1, 2.7, -0.75, 0.4]), 'Échelle', 'L\'échelle et les pieux : mouillés et verts d\'algues sous la laisse de haute mer', 50],
    bateau: [fixe([0.9, 0.9, 1.4, 2.7, -0.4, -1.3]), 'Bateau', 'Le bateau des loutres : posé sur le sable à marée basse, à flot à marée haute', 50],
    loin: [fixe([5.3, 3.2, 1.0, -7.32, 6.48, -6.42]), 'Au loin', 'La côte, les collines et la montagne au loin', 55],
    mer: [fixe([3.5, 1.3, 1.8, 14.9, 0.83, 10.0]), 'Le large', 'Vers le large : l\'îlot du phare, les voiliers', 55],
    remise: [fixe([-0.55, 1.05, -2.55, -2.6, 0.45, -4.3]), 'Remise', 'La vieille remise du port : sa porte, sa barre sur deux crochets, son toit de tôle', 50],
    dedans: [fixe([-1.7, 2.3, -3.2, -2.8, 0.15, -4.25]), 'Dedans', 'Dans la remise, vu d\'en haut (toit parti) : la lentille du vieux phare et sa bâche', 50],
    bitte: [fixe([4.75, 0.85, 1.55, 3.8, 0.02, 0.45]), 'Bitte', 'La bitte du bout du ponton, où l\'on fait le nœud d\'amarrage', 50],
    loutres: [fixe([2.75, 1.25, 3.0, 2.3, 0.5, 0.2]), 'Les loutres', 'Le matin après la tempête : Ondine et Perle sur le ponton, avec Plume', 46],
    noeud: [fixe([4.75, 1.35, 2.35, 3.4, 0.42, 0.35]), 'Nœud', 'Plume, la corde et la bitte : le nœud d\'Ondine', 46],
    equipe: [fixe([2.2, 2.5, 3.5, 1.95, 0.5, 0.3]), 'Équipe', 'La nuit de tempête : Plume et son équipe sur le ponton, sous la lanterne', 46],
  },
  plage: {
    large: [fixe([1.2, 2.6, 9.5, -0.6, -0.2, -3.2]), 'Le lieu', 'La crique de la plage est, vue de la mer : le débarcadère, la plage, la lisière, la montagne', 50],
    debarcadere: [fixe([1.0, 1.15, 2.2, -1.9, -0.05, -0.9]), 'Débarcadère', 'Le débarcadère contre les rochers, où le bateau accoste', 50],
    chemin: [fixe([-1.0, 1.3, 0.6, 1.7, 0.3, -5.6]), 'Chemin', 'Le chemin qui monte à la lisière de la forêt', 50],
    mer: [fixe([1.2, 1.1, -3.5, -1.08, 0.34, 11.31]), 'Vers la mer', 'De la plage, vers la mer : c\'est par là que le bateau arrive', 55],
    loin: [fixe([0.5, 2.2, 6.5, 3.05, 5.5, -7.91]), 'Au loin', 'Au-dessus de la forêt, la montagne du Grand Sapin', 55],
  },
}
let lieu = params.get('lieu') === 'plage' ? 'plage' : 'ponton'
let vue = 'large'
function cadrer(nom: string): void {
  const v = VUES[lieu][nom] ?? VUES[lieu].large
  vue = nom
  cam.ouvrir(v[3] ?? 45)
  R.cadrer(v[0]())
  $('#quoi').textContent = v[2]
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
function aller(nom: string): void {
  lieu = nom
  for (const [k, m] of Object.entries(MONDES)) m.groupe.visible = k === nom
  $('#vues').innerHTML = Object.entries(VUES[nom]).map(([k, v]) => `<button data-vue="${k}">${v[1]}</button>`).join('')
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => { arreterTourner(); cadrer(b.dataset.vue!) }))
  document.querySelectorAll<HTMLButtonElement>('[data-lieu]').forEach((b) => b.classList.toggle('actif', b.dataset.lieu === nom))
  $('#outils-ponton').hidden = nom !== 'ponton'
  $('#outils-plage').hidden = nom !== 'plage'
  montrerPlaces(MONDES[nom])
  arreterTourner()
  cadrer('large')
}

// ─── Tourner les aiguilles (geste commun) ─────────────────────────────────────────────────────────
const A = ponton.aiguilles
A.regler(10 * 60 + 30)
let lacher: (() => void) | null = null
A.quandTourne = (m, fini) => { $('#quoi').textContent = `L'horloge : ${hhmm(m / 60 || 12)}${fini ? ' (lâchée)' : ''}` }
function arreterTourner(): void { lacher?.(); lacher = null; $('#tourner').classList.remove('actif'); lacherNoeud?.() }
function tourner(): void {
  if (lieu !== 'ponton') aller('ponton')
  cadrer('horloge')
  lacher?.()
  lacher = A.saisir($('#vue'), R.camera as PerspectiveCamera, R.orbit)
  $('#tourner').classList.add('actif')
  $('#quoi').textContent = 'Tourne la grande aiguille au doigt ou à la souris : la petite suit'
}

// ─── La nuit de tempête au port (lot TQ) ──────────────────────────────────────────────────────────────
// Le temps qu'il fait vient de la météo commune (lot TA, src/meteo.ts) : nuit, pluie, rafales, éclairs ; le vent vers
// la terre (le port est à l'ouest de la baie, la mer à +x). Le réverbère du quai s'allume la nuit. Les états du port
// (remise, toit, bâche, bateau) viennent de port-nuit.ts, qui suit les rafales (meteo.souffle).
const meteo = new Meteo(R, { cap: -Math.PI / 2, lueur: 0.14 })
meteo.plierDecor([...ponton.poses, ...plage.poses])
meteo.agiter([...ponton.eaux, ...plage.eaux])
const reverbere = new PointLight('#FFC873', 0, 7, 1.6)
reverbere.position.set(-1.55, 1.0, -1.5)
R.monde.add(reverbere)
function temps(nom: string, toutDeSuite = false): void { meteo.regler(nom as 'jour', toutDeSuite); marquer() }
function etat(e: Partial<EtatsPort>): void { port.regler(e, horloge); marquer() }
function marquer(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-temps]').forEach((b) => b.classList.toggle('actif', Object.entries(meteo.cible).every(([k, v]) => TEMPS[b.dataset.temps!][k as 'nuit'] === v)))
  for (const k of ['porte', 'toit', 'bache', 'bateau'] as const)
    document.querySelectorAll<HTMLButtonElement>(`[data-${k}p]`).forEach((b) => b.classList.toggle('actif', b.getAttribute(`data-${k}p`) === port.etats[k]))
}
// Le nœud d'Ondine se LIT (23/12, Jérémie : « Il faut le lire ? ») : on touche la corde, Plume la prend ; chaque toucher sur
// le poteau fait un tour ; toucher la corde passe le bout et tire. Le nombre de tours n'est dit que par l'écrit d'Ondine :
// ni lueur, ni aide, ni réplique ne dit quand s'arrêter. Mauvais compte : le nœud glisse, tout repart du début.
let lacherNoeud: (() => void) | null = null
let cordeTenue = false
const AIDES_NOEUD = { corde: 'Touche la corde.', bitte: 'Touche le poteau.' }
const matieres = (o: { traverse(f: (m: unknown) => void): void }): MeshStandardMaterial[] => {
  const l: MeshStandardMaterial[] = []
  o.traverse((m) => { const x = (m as Mesh).material as MeshStandardMaterial | undefined; if (x?.emissive) { (m as Mesh).material = x.clone(); l.push((m as Mesh).material as MeshStandardMaterial) } })
  return l
}
const LUEURS = { corde: matieres(port.corde.mesh), bitte: matieres(ponton.T.meubles.get('bitte')!.racine) }
/** La bitte et la corde (là où elle est : lovée sur les planches, ou tenue), à l'écran. */
const hautBitte = () => { const P = port.corde.poteau; return P.centre.clone().addScaledVector(P.axe, P.haut * 0.6) }
const pointCorde = () => port.corde.tenue?.clone() ?? port.corde.pied
const ecranDe = (p: Vector3) => aLEcran(p, R.camera, R.renderer.domElement)
const TOURS = (indexOf(AVENTURE).defis.get('noeud-d-ondine')!.attendu as { valeur: number }).valeur
/** Au bout de la corde : un tour de plus n'est plus possible, le nœud glisse tout seul. */
const TOURS_MAX = 4
const REBOND = 220                // millisecondes : un double toucher involontaire
export type IssueNoeud = 'fait' | 'trop' | 'trop-peu'
/** L'enfant fait le nœud ; `dire` : l'étape qui se fait (-1 : pas encore). Rend l'issue, ou null si l'on arrête. */
async function faireNoeud(dire: (etape: number) => void = direEtape): Promise<IssueNoeud | null> {
  if (lieu !== 'ponton') aller('ponton')
  arreterTourner()
  etat({ bateau: 'amarre' })
  port.nouer.defaire()
  port.corde.tenue = null
  cordeTenue = false
  placerPlume(true)
  if (vue !== 'noeud') cadrer('noeud')
  $('#noeud').classList.add('actif')
  dire(-1)
  const toile = $('#vue')
  let tours = 0
  // Les tours demandés se font l'un après l'autre : un enfant qui touche vite n'en perd aucun.
  let suite: Promise<void> = Promise.resolve()
  const fini = await new Promise<boolean>((ok) => {
    let depuis = performance.now(), dernier = -Infinity
    const touche = (e: PointerEvent) => {
      const quoi = viserNoeud(e.clientX, e.clientY)
      if (!quoi) return
      e.stopPropagation()
      const t = performance.now()
      if (t - dernier < REBOND) return
      dernier = depuis = t
      signalerAgi()
      aideDuGeste(null)
      if (!cordeTenue) {
        if (quoi === 'bitte') { aideDuGeste(AIDES_NOEUD.corde); return }
        cordeTenue = true
        port.corde.tenue = devantPlume()
        dire(0)
      } else if (quoi === 'bitte') {
        tours++
        suite = suite.then(() => port.nouer.ajouter({ genre: 'tour' }, 0.7))
        if (tours >= TOURS_MAX) finir(true)
      } else if (!tours) { aideDuGeste(AIDES_NOEUD.bitte); return }
      else finir(true)
      window.scene?.surGeste?.(quoi)
    }
    const tic = setInterval(() => {
      const s = (performance.now() - depuis) / 1000
      // La corde et le poteau s'éclairent toujours ensemble, pareil : ce qui se touche, jamais lequel ni quand.
      const k = s % 8 < 3 ? 0.13 + 0.09 * Math.sin(performance.now() / 160) : 0
      eclairer(k)
      legendeSousLaBulle()
      if (s > 12 && !cordeTenue) aideDuGeste(AIDES_NOEUD.corde)
    }, 50)
    const eclairer = (k: number) => { for (const m of [...LUEURS.corde, ...LUEURS.bitte]) m.emissive.setRGB(k, k * 0.8, k * 0.2) }
    const finir = (bien: boolean) => {
      clearInterval(tic)
      toile.removeEventListener('pointerdown', touche, true)
      eclairer(0)
      aideDuGeste(null)
      lacherNoeud = null
      $('#noeud').classList.remove('actif')
      ok(bien)
    }
    toile.addEventListener('pointerdown', touche, true)
    lacherNoeud = () => finir(false)
    donnerLaMain()
  })
  if (!fini) { cordeTenue = false; port.corde.tenue = null; return null }
  await suite
  const issue: IssueNoeud = tours === TOURS ? 'fait' : tours > TOURS ? 'trop' : 'trop-peu'
  dire(2)
  await port.nouer.ajouter({ genre: 'croiser' }, 0.9)
  dire(3)
  await port.nouer.ajouter({ genre: 'tirer' }, 0.9)
  cordeTenue = false
  port.corde.tenue = null
  if (issue !== 'fait') { dire(-1); await port.nouer.glisser() } else dire(4)
  return issue
}
preterOuverture(() => !!lacherNoeud)
/** Ce que vise le doigt, avec une large marge : le poteau, la corde (où qu'elle passe hors du poteau), ou rien. */
function viserNoeud(x: number, y: number): 'corde' | 'bitte' | null {
  const loin = (p: Vector3) => { const [a, b] = ecranDe(p); return Math.hypot(a - x, b - y) }
  const P = port.corde.poteau
  const bitte = Math.min(...[-0.2, 0.6, 1.1].map((k) => loin(P.centre.clone().addScaledVector(P.axe, P.haut * k))))
  // largeur du poteau à l'écran : tout ce qui est dessus est le poteau, même là où la corde s'enroule
  const droite = new Vector3().setFromMatrixColumn(R.camera.matrixWorld, 0)
  const [a] = ecranDe(P.centre), [b] = ecranDe(P.centre.clone().addScaledVector(droite, P.rayon * 1.6))
  if (bitte < Math.abs(b - a)) return 'bitte'
  const corde = port.nouer.etape || tours0() ? Math.min(loin(pointCorde()), loin(brinLibre())) : loin(pointCorde())
  if (Math.min(corde, bitte) > Math.max(60, innerHeight * 0.17)) return null
  return corde < bitte ? 'corde' : 'bitte'
}
let issueNoeud: IssueNoeud | null = null      // le dernier essai, pour le robot
const tours0 = () => port.corde.noeud.tours > 0.05
/** Le milieu du brin que Plume tient, entre le poteau et elle. */
const brinLibre = () => port.corde.poteau.centre.clone().lerp(pointCorde(), 0.6)
/** Devant Plume, à hauteur d'ailes : là où elle tient la corde. */
function devantPlume(): Vector3 {
  const p = plume[0].racine, a = p.rotation.y
  return new Vector3(p.position.x + Math.sin(a) * 0.22, p.position.y + 0.3, p.position.z + Math.cos(a) * 0.22)
}
async function nouerSeul(dire: (etape: number) => void): Promise<void> {
  while (!port.nouer.fini) { dire(port.nouer.etape); await port.nouer.faire(1.3) }
  dire(port.nouer.etape)
}
const NOMS_ETAPES = ['un tour autour de la bitte', 'un deuxième tour', 'le bout croisé par-dessus', 'tirer le bout pour serrer']
function direEtape(etape: number): void {
  $('#quoi').textContent = etape < 0 ? 'Le nœud d\'Ondine : la corde, puis la bitte' : etape >= NOMS_ETAPES.length ? 'Le nœud est fait : le bateau tient.' : `Étape ${etape + 1} sur 4 (dessin d'Ondine) : ${NOMS_ETAPES[etape]}`
}
async function montrerNoeud(): Promise<void> {
  if (lieu !== 'ponton') aller('ponton')
  etat({ bateau: 'amarre' })
  port.nouer.defaire(ETAPES_NOEUD)
  placerPlume(true)
  cadrer('noeud')
  await nouerSeul(direEtape)
}
function matin(): void {
  temps('matin', true)
  etat({ porte: 'ouverte', toit: 'tombe', bache: 'arrachee', bateau: 'parti' })
  plage.bateau.etat = 'echoue'; marquerBateau()
  cadrer('large')
}
document.querySelectorAll<HTMLButtonElement>('[data-temps]').forEach((b) => (b.onclick = () => temps(b.dataset.temps!)))
for (const k of ['porte', 'toit', 'bache', 'bateau'] as const)
  document.querySelectorAll<HTMLButtonElement>(`[data-${k}p]`).forEach((b) => (b.onclick = () => etat({ [k]: b.getAttribute(`data-${k}p`) })))
$('#noeud').onclick = () => void faireNoeud()
// la barre d'essai se replie (sur un téléphone couché, elle cacherait la bitte) ; repliée d'office sur un petit écran
const plier = (on: boolean) => { $('#barre').classList.toggle('plie', on); $('#plier').classList.toggle('actif', !on) }
$('#plier').onclick = () => plier(!$('#barre').classList.contains('plie'))
plier(innerHeight < 500)
$('#montrer').onclick = () => void montrerNoeud()
$('#matin').onclick = matin

// ─── Les boutons ──────────────────────────────────────────────────────────────────────────────────
document.querySelectorAll<HTMLButtonElement>('[data-lieu]').forEach((b) => (b.onclick = () => aller(b.dataset.lieu!)))
document.querySelectorAll<HTMLButtonElement>('[data-heure]').forEach((b) => (b.onclick = () => { montee = null; mettreHeure(Number(b.dataset.heure)) }))
$('#monter').onclick = () => { montee = { de: 10.5, t0: -1 } }
$('#tourner').onclick = tourner
$('#quatre').onclick = () => void A.tourner(10 * 60 + 30)
$('#texte').onclick = () => { version = (version + 1) % VERSIONS.length; texte() }
document.querySelectorAll<HTMLButtonElement>('[data-bateau]').forEach((b) => (b.onclick = () => { plage.bateau.etat = b.dataset.bateau as 'la'; plage.bateau.depuis = horloge; marquerBateau() }))
function marquerBateau(): void { document.querySelectorAll<HTMLButtonElement>('[data-bateau]').forEach((b) => b.classList.toggle('actif', b.dataset.bateau === plage.bateau.etat)) }
const plume = [ponton.T.persos.get('plume')!, plage.T.persos.get('plume')!]
$<HTMLButtonElement>('[data-voir="plume"]').classList.add('actif')
$<HTMLButtonElement>('[data-voir="plume"]').onclick = (e) => { const v = !plume[0].racine.visible; plume.forEach((p) => (p.racine.visible = v)); (e.target as HTMLElement).classList.toggle('actif', v) }
$<HTMLButtonElement>('[data-voir="places"]').onclick = (e) => { places.visible = !places.visible; (e.target as HTMLElement).classList.toggle('actif', places.visible) }
$('#chiffres').onclick = () => { $('#mesures').hidden = !$('#mesures').hidden }
type FicheO = { nom: string; mesures: { triangles: number; glb: number; png: number }; controle: { erreurs: unknown[] } }
const NEUFS = Object.keys(FICHES).filter((k) => /\/(ponton|plage|port)_/.test(k)).map((k) => FICHES[k] as FicheO)
$('#mesures').innerHTML = `
  <p><b>Le ponton et la crique : les objets neufs</b></p>
  <table><tr><th>Objet</th><th>Triangles</th><th>Poids</th><th>Fabrication</th></tr>
  ${NEUFS.map((fi) => `<tr><td>${fi.nom}</td><td>${fi.mesures.triangles}</td><td>${Math.round((fi.mesures.glb + fi.mesures.png) / 1024)} ko</td><td>${fi.controle.erreurs.length ? 'à reprendre' : 'propre'}</td></tr>`).join('')}</table>
  <p>Le reste vient du quai et de la hutte (bitte, casiers, barque, bouées, arbres…). Le texte du panneau vient des fiches (défi panneau-des-marees) ; les chiffres de l'horloge sont écrits par le jeu.</p>
  <p>Places : <span style="color:#2F6FD0">Plume</span>, <span style="color:#D0462F">Ondine</span>, <span style="color:#9A4FC0">Perle</span>, <span style="color:#E0A030">pour lire le panneau et l'horloge</span>, <span style="color:#3FA05A">le départ du chemin</span>.</p>`

// ─── L'image ──────────────────────────────────────────────────────────────────────────────────────
// ─── L'équipe de la veille (lot CR3) : ceux que l'enfant a posés au port, sur le ponton, sous une lanterne ───────────
const PLACE_DE_NUIT: [number, number, number] = [3.05, 0.2, 0.9]           // Plume, près de la bitte (x, z, lacet)
const PONT = plume[0].racine.position.y                                   // le plancher du ponton, là où Plume se tient
const equipe = equipeDeNuit(R, [{ en: [2.45, 0.36], lacet: 1.45 }, { en: [2.0, -0.1], lacet: 1.5 }, { en: [1.55, 0.6], lacet: 1.4 }, { en: [1.1, 0.2], lacet: 1.5 }, { en: [0.7, 0.6], lacet: 1.5 }],
  { lampe: [2.6, 1.5, 0.75], force: 3.2, portee: 7, sol: () => PONT, regard: () => plume[0].versMonde(plume[0].position('head')) })
// Au matin, Ondine et Perle sont sur leur ponton (lues seulement là) : l'une dit ce qu'est devenu le bateau, et toutes les
// deux reparlent de la traversée si Plume a pris le bateau (tempete.ts, `matin.loutres.*`).
const LOUTRES = import.meta.glob('../modele/{ondine,perle}/{ondine,perle}.{glb,png}', { query: '?inline', import: 'default' }) as Record<string, () => Promise<string>>
const FICHES_LOUTRES = import.meta.glob('../modele/{ondine,perle}/{ondine,perle}.json', { import: 'default', eager: true }) as Record<string, unknown>
const imagesDesLoutres = new Map<string, string>()
const loutres = new Equipe(R, { glb: async (c) => octets(await LOUTRES['../modele/' + c]()), fiche: async (c) => FICHES_LOUTRES['../modele/' + c] }, (c) => imagesDesLoutres.get(c) ?? '',
  [{ en: [1.95, 0.35], lacet: 0.15 }, { en: [2.75, 0.3], lacet: -0.2 }], { lampe: [2.3, 1.5, 0.9], sol: () => PONT, regard: () => plume[0].versMonde(plume[0].position('head')) })
async function montrerLesLoutres(la: boolean): Promise<void> {
  loutres.regler(false)
  if (!la) return
  for (const id of ['ondine', 'perle']) if (!imagesDesLoutres.has(`${id}/${id}.png`)) imagesDesLoutres.set(`${id}/${id}.png`, await LOUTRES[`../modele/${id}/${id}.png`]())
  await loutres.montrer(['ondine', 'perle'])
}
const PLACE_DU_MATIN: [number, number, number] = [1.12, -0.1, 1.2]          // Plume, à côté des loutres
function placerPlume(nuit: boolean, avecLoutres = false): void {
  const [x, z, lacet] = nuit ? PLACE_DE_NUIT : avecLoutres ? PLACE_DU_MATIN : [...ponton.places.plume.en, ponton.places.plume.lacet]
  plume[0].racine.position.set(x, PONT, z)
  plume[0].racine.rotation.y = lacet
  plume[0].racine.updateMatrixWorld(true)
}

let horloge = 0
function poser(t: number): void {
  equipe.image(t, Math.max(0, Math.min(0.2, t - horloge)))
  loutres.image(t, Math.max(0, Math.min(0.2, t - horloge)))
  horloge = t
  if (montee) {
    if (montee.t0 < 0) montee.t0 = t
    const k = Math.min(1, (t - montee.t0) / 8)
    mettreHeure(montee.de + (16 - montee.de) * k)
    if (k >= 1) montee = null
  }
  for (const p of plume) { p.mouvoir(t); p.poserPieds(); p.racine.updateMatrixWorld(true) }
  meteo.avancer(t)
  port.vent = Math.min(1, meteo.souffle)
  reverbere.intensity = 2.2 * meteo.actuel.nuit
  MONDES[lieu].agite = Math.min(1, meteo.souffle)
  if (lieu === 'ponton') port.avant(t)
  MONDES[lieu].image(t)
  if (lieu === 'ponton') port.apres(t)
}

mettreHeure(heure)
marquerBateau()
aller(lieu)
if (params.has('nuit')) mettreHeure(16)
temps(params.has('nuit') ? 'tempete' : (params.get('temps') ?? 'jour'), true)
marquer()
if (params.get('vue')) cadrer(params.get('vue')!)
const debut = performance.now()
R.renderer.setAnimationLoop(() => {
  poser(Math.max(0, (performance.now() - debut) / 1000))
  R.renderer.render(R.monde, R.camera)
})

// Pour les captures (outils/vues.cjs) et le robot (outils/jouer-ponton.cjs).
declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, v: string) { R.renderer.setAnimationLoop(null); if (v) { const [l, n] = v.includes(':') ? v.split(':') : [lieu, v]; if (l !== lieu) aller(l); cadrer(n) } poser(x); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option(o: string, on: boolean) { if (o === 'places') places.visible = on; if (o === 'plume') plume.forEach((p) => (p.racine.visible = on)) },
  heure: mettreHeure,
  temps, foudre: () => meteo.foudre(), port: etat, matin, montrerNoeud, faireNoeud: () => { issueNoeud = null; void faireNoeud().then((i) => (issueNoeud = i)) }, nouer: port.nouer,
  /** La corde et la bitte à l'écran (px) : pour que le robot les touche. */
  ecranNoeud: () => ({ corde: ecranDe(tours0() ? brinLibre() : pointCorde()), bitte: ecranDe(hautBitte()) }),
  etatPort: () => ({ ...port.etats, noeud: port.corde.noeud, etape: port.nouer.etape, issue: issueNoeud, cordeTenue, vent: port.vent, nuit: meteo.actuel.nuit > 0.5, bateauVisible: ponton.T.meubles.get('bateau')!.racine.visible, toitVisible: ponton.T.meubles.get('remise.toit')!.racine.visible, barre: ponton.T.meubles.get('remise.barre')!.racine.visible }),
  bateau(e: 'la' | 'vide' | 'accoste' | 'echoue') { plage.bateau.etat = e; plage.bateau.depuis = horloge; marquerBateau() },
  tourner,
  aiguilles: A,
  /** Le centre et le rayon du cadran à l'écran (px), pour que le robot tourne les aiguilles comme un doigt. */
  ecranCadran() {
    const o = ponton.horloge.racine, e = ponton.horloge.fiche.etiquettes!.find((x) => x.nom === 'cadran')!
    o.updateMatrixWorld(true)
    const c = o.localToWorld(new Vector3(...e.centre)), b = o.localToWorld(new Vector3(e.centre[0], e.centre[1] + e.largeur / 2 / 0.78, e.centre[2]))
    const w = R.renderer.domElement.clientWidth, h = R.renderer.domElement.clientHeight
    const px = (v: Vector3) => { const q = v.clone().project(R.camera); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h] }
    const [x, y] = px(c), [, yb] = px(b)
    return { x, y, r: Math.abs(y - yb) }
  },
  etat: () => ({ lieu, vue, heure, niveau: MONDES[lieu].niveau, bateauPose: MONDES[lieu].bateauPose, horloge: A.valeur(true), minutes: A.minutes }),
  regler() {},
}

// ─── La nuit jouée (lot TJ) : la page pilotée par nuit.html, qui tient le moteur ───────────────────────────────────────
// La nuit : 16 h, la tempête, la porte de la remise qui claque, le bateau mal amarré qui tire sur sa corde ; le geste du
// moteur (`bitte-d-amarrage`) est le nœud d'Ondine, dont l'enfant lit le nombre de tours. Le matin, d'après les bilans : le bateau au ponton ou
// parti (il est dans la crique : on ne le montre pas d'ici), la remise fermée sous son toit ou le toit tombé sur les pavés
// et la lentille découverte. `port.quai` (la remise) et `port.ponton` sont tous deux sur cette page.
const pauseP = (s: number) => new Promise<void>((ok) => setTimeout(ok, s * 1000 * (params.has('vite') ? 0.15 : 1)))
if (PILOTEE) {
  piloter({
    async regler(e) {
      if (lieu !== 'ponton') aller('ponton')
      equipe.regler(e.moment === 'nuit')
      const auPonton = e.moment !== 'nuit' && e.lieu === 'port.ponton'
      placerPlume(e.moment === 'nuit', auPonton)
      await montrerLesLoutres(auPonton)
      if (e.moment === 'nuit') {
        mettreHeure(16)
        temps('tempete', true)
        etat({ porte: 'claque', toit: 'pose', bache: 'dessus', bateau: 'lache' })
        cadrer('large')
        // Ceux que l'enfant a posés au port sont là, sur le ponton, éclairés.
        await equipe.montrer((e.aides as string[] | undefined) ?? [])
      } else {
        mettreHeure(11)
        temps('matin', true)
        const bateau = e.port === 'protege', remise = e.remise === 'protege'
        etat({ porte: remise ? 'fermee' : 'ouverte', toit: remise ? 'pose' : 'tombe', bache: remise ? 'dessus' : 'arrachee', bateau: bateau ? 'amarre' : 'parti' })
        plage.bateau.etat = bateau ? 'la' : 'echoue'
        cadrer(e.lieu === 'port.quai' ? (remise ? 'remise' : 'dedans') : 'large')
      }
    },
    async temps(montre) {
      // Le lieu dans la tempête, puis Plume et son équipe de près : on voit qui est venu.
      if (montre.startsWith('dans la nuit')) { cadrer('large'); await pauseP(2.2); cadrer('equipe'); await pauseP(1.2) } else { if (montre.startsWith('les deux loutres')) cadrer('loutres'); await pauseP(1.4) }
    },
    parle(qui) { equipe.parle(qui); loutres.parle(qui) },
    async geste(_sur, texte) {
      // Le dessin d'Ondine se LIT (texte relu, n° 9), en grand ; la phrase qui se fait est en couleur, pour relire en
      // regardant. Sans texte : les étapes.
      const phrase = [0, 0, 1, 2]
      const issue = await faireNoeud((etape) => (texte ? legende(texte, true, phrase[etape] ?? -1)
        : legende(etape < 0 ? 'Le nœud d\'Ondine : la corde, puis la bitte' : etape >= 4 ? 'Le nœud est fait : le bateau tient.' : `Le nœud d'Ondine, étape ${etape + 1} sur 4 : ${NOMS_ETAPES[etape]}`)))
      legendeSousLaBulle()
      // Raté : l'écrit reste là, l'enfant va le relire ; la page du moteur parle, puis redemande le geste.
      if (issue && issue !== 'fait') { etat({ bateau: 'lache' }); return issue }
      etat({ bateau: 'amarre' })
      legende(null)
      cadrer('equipe')
      await pauseP(1.6)
      return 'fait'
    },
    etat: () => ({ ...port.etats, etape: port.nouer.etape, tours: port.corde.noeud.tours, cordeTenue, vue, lieu, equipe: equipe.presents, loutres: loutres.presents }),
    ecran: () => ecranDe(cordeTenue ? hautBitte() : pointCorde()),
  })
}
