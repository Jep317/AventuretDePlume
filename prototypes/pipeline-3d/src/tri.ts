// Le premier tableau JOUABLE du prologue : le tri au casier de la poste (moments trier.l1 à trier.l3).
// La page ne décide de rien sur l'histoire : le vrai moteur de l'aventure (src/adventure) dit ce qui se
// passe, pas à pas ; la page le montre en 3D et lui renvoie la case que l'enfant a touchée.
//   - « dit » : la bulle du personnage (et sa voix, sauf si la phrase contient un texte à lire) ;
//   - « temps » : ce qui se passe, écrit en petit, le temps de le voir ;
//   - « geste » (glisser une lettre sur le casier) : Barnabé tend la lettre, Plume la prend (src/donner.ts),
//     puis l'enfant touche une case ; le moteur dit si c'est la bonne (noyau/gestes.ts, issueAt). Bonne case :
//     Plume y glisse la lettre. Mauvaise : la réplique du moteur et l'aide suivante (situer, comparer,
//     découper, lire ensemble), comme sur l'écran d'essai.
// Les noms des cases et de l'enveloppe viennent des fiches de l'histoire (aucun texte écrit ici).
import { BoxGeometry, CanvasTexture, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Raycaster, SRGBColorSpace, Vector2, Vector3, type Object3D } from 'three'
import { begin, listActions, step, waiting, type Attente } from '../../../src/adventure/noyau/actions'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { casesOf, expectedCase, issueAt, type Geste } from '../../../src/adventure/noyau/gestes'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Case, Etat } from '../../../src/adventure/noyau/types'
import { aidAfter, mayBeSpoken, type Aide } from '../../../src/adventure/noyau/voix'
import { compareLetters, cutText, isWord } from '../../../src/adventure/socle/aides'
import { HISTOIRE as H, jumpToMoment, openSession, type Seance } from '../../../src/adventure/ecran/partie'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { DonnerGlisser, T as TEMPS } from './donner'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import './page.css'
import './tri.css'

const GLB = import.meta.glob(['../modele/barnabe/barnabe.glb', '../modele/plume/plume.glb', '../modele/objets/{lettre,casier_tri,poste}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/barnabe/barnabe.png', '../modele/plume/plume.png', '../modele/objets/{lettre,casier_tri,poste}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/barnabe/barnabe.json', '../modele/plume/plume.json', '../modele/objets/{lettre,casier_tri,poste}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const DEF = (await import('../scene/tri.json')).default as unknown as DefTableau
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
const ix = indexOf(H)
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? id

// ─── Les écritures (celles de l'écran d'essai : imprimerie Andika, attachée Playwrite France Traditionnelle) ───
for (const [nom, url] of [['Andika', andika], ['Playwrite FR Trad', attachee]]) {
  const f = new FontFace(nom, octets(url))
  await f.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(f)
}

// ─── Le décor, les personnages, les gestes ───────────────────────────────────
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas)
const T = await Tableau.monter(DEF, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const casier = T.meubles.get(DEF.geste!.dans!)!
const lettre = T.objets.get(DEF.geste!.objet)!
const fentes = casier.fiche.prises.filter((p) => p.genre === 'fente').map((p) => p.nom)
// Un geste par case : le même début (tendre, prendre, regarder), une fin par case.
const gestes = fentes.map((f) => new DonnerGlisser(T, f))

// Un texte peint sur une petite plaque (nom d'une case, nom sur l'enveloppe).
function plaque(texte: string, police: string, l: number, h: number, encre: string, fond: string | null): Mesh {
  const px = 512, py = Math.round((px * h) / l)
  const c = document.createElement('canvas')
  c.width = px
  c.height = py
  const g = c.getContext('2d')!
  if (fond) {
    g.fillStyle = fond
    g.fillRect(0, 0, px, py)
  }
  g.fillStyle = encre
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  let taille = py * 0.78
  do {
    g.font = `${taille}px '${police}'`
    taille *= 0.94
  } while (g.measureText(texte).width > px * 0.9)
  g.fillText(texte, px / 2, py * (police === 'Andika' ? 0.54 : 0.5))
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = R.renderer.capabilities.getMaxAnisotropy()
  return new Mesh(new PlaneGeometry(l, h), new MeshStandardMaterial({ map: t, transparent: !fond, roughness: 0.9 }))
}

// ─── Les cases : leur nom (lu dans les fiches) et ce qu'on touche ────────────────
interface CaseVue { id: string; fente: string; etiquette: Mesh; cible: Mesh }
let casesVues: CaseVue[] = []
function poserCases(cases: Case[]): void {
  if (casesVues.length) return
  casesVues = cases.map((c, i) => {
    const e = casier.fiche.etiquettes!.find((x) => x.nom === fentes[i])!
    const f = casier.fiche.prises.find((x) => x.nom === fentes[i])!
    // Pas de nom inventé : une case sans étiquette dans les fiches reste vierge (« à écrire »).
    const m = plaque(c.etiquette ?? '', 'Andika', e.largeur, e.hauteur, '#2A1E14', '#F3E6C8')
    m.position.set(e.centre[0], e.centre[1], e.centre[2] + 0.0006)
    casier.racine.add(m)
    // La zone qu'on touche : l'ouverture et son étiquette.
    const bas = e.centre[1] - e.hauteur / 2, haut = f.centre[1] + (f.hauteur ?? 0.08) * 0.8
    const cible = new Mesh(new BoxGeometry(f.largeur ?? 0.13, haut - bas, 0.03), new MeshBasicMaterial({ visible: false }))
    cible.position.set(f.centre[0], (bas + haut) / 2, f.centre[2])
    casier.racine.add(cible)
    return { id: c.id, fente: fentes[i], etiquette: m, cible }
  })
}
function teinter(c: CaseVue, couleur: string): void {
  ;(c.etiquette.material as MeshStandardMaterial).color.set(couleur)
}

// Le nom sur l'enveloppe, peint sur la lettre (et laissé sur chaque lettre rangée).
let nomSurLettre: Mesh | null = null
function ecrireLettre(texte: string): void {
  if (nomSurLettre) lettre.racine.remove(nomSurLettre)
  nomSurLettre = plaque(texte, 'Playwrite FR Trad', 0.11, 0.04, '#2B3A8C', null)
  nomSurLettre.rotation.x = -Math.PI / 2
  nomSurLettre.position.set(0, 0.0046, 0.022)
  lettre.racine.add(nomSurLettre)
}
const rangees: Object3D[] = []

// ─── Les caméras ─────────────────────────────────────────────────────────────
const VUES: Record<string, number[]> = {
  tri: [0.0, 1.05, 1.1, -0.2, 0.45, -0.3],
  large: [0.3, 1.1, 2.6, -0.05, 0.55, -0.15],
  // Sur un petit écran, au moment de choisir : le casier de près, pour que les noms se lisent.
  pres: [-0.05, 0.9, 0.7, -0.2, 0.45, -0.3],
}
const petit = () => innerHeight < 560
let vueChoisie = false      // l'enfant (ou le parent) a choisi une vue : on ne la change plus
function cadrer(nom: string): void {
  R.cadrer(VUES[nom] ?? VUES.tri)
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => { vueChoisie = true; cadrer(b.dataset.vue!) }))
const cadrerSeul = (nom: string) => { if (!vueChoisie && petit()) cadrer(nom) }

// ─── La voix (mêmes réglages que l'écran d'essai, src/adventure/ecran/voix.ts) ───
const VOIX: Record<string, { pitch: number; rate: number }> = { plume: { pitch: 1.1, rate: 1 }, barnabe: { pitch: 0.6, rate: 0.9 } }
let sonCoupe = params.has('muet')
function dire(qui: string, texte: string, lireEnsemble = false): void {
  // La voix ne lit jamais un texte à lire (règle du moteur, vérifiée au dernier moment).
  if (sonCoupe || !('speechSynthesis' in window) || !mayBeSpoken(H, texte, lireEnsemble)) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(texte)
  u.lang = 'fr-FR'
  const v = VOIX[qui] ?? { pitch: 1, rate: 1 }
  u.pitch = v.pitch
  u.rate = v.rate * (lireEnsemble ? 0.75 : 1)
  speechSynthesis.speak(u)
}

// ─── Le moteur ───────────────────────────────────────────────────────────────
const memoire = new Map<string, string>()
const stock = { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => void memoire.set(k, v), removeItem: (k: string) => void memoire.delete(k) }
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
let seance: Seance
let etat: Etat
const journal: string[] = []
function noter(s: string): void {
  journal.push(s)
  $('#journal').textContent = journal.slice(-14).join('\n')
}

/** Une partie neuve menée par le moteur jusqu'au premier tri (l'arrivée et la sacoche jouées en coulisse). */
function commencer(): void {
  memoire.clear()
  const s0 = openSession(stock, { compagnon: 'owl', etoiles: {} }, 7)
  seance = jumpToMoment(stock, { ...s0, ctx: { ...s0.ctx, version: VERSION } }, 7, 'trier.l1')
  etat = seance.etat
  journal.length = 0
  noter(`partie neuve, version ${VERSION} ; le moteur a joué l'arrivée et la sacoche, puis commencé « trier.l1 »`)
  for (const r of rangees.splice(0)) R.monde.remove(r)
  casesVues.forEach((c) => teinter(c, '#FFFFFF'))
  $('#fin').hidden = true
  anim = { g: gestes[0], t: 0, jusqua: 0, puis: undefined }
  gestes[0].jouer(0)
  avancer()
}

let attente: Attente | null = null
let anim = { g: gestes[0], t: 0, jusqua: 0, puis: undefined as (() => void) | undefined }
let pret = false            // l'enfant peut toucher une case
let fausse: string | null = null
let minuterie = 0

function suite(reponse?: string): void {
  etat = step(H, etat, seance.ctx, reponse)
  avancer()
}
const plusTard = (ms: number, f: () => void) => {
  clearTimeout(minuterie)
  minuterie = window.setTimeout(f, params.has('vite') ? 50 : ms)
}

function bulle(qui: string | null, texte = ''): void {
  $('#bulle').hidden = !qui
  if (!qui) return
  $('#qui').textContent = nomDe(qui) + ' : '
  $('#dit').textContent = texte
}
function vois(texte: string | null): void {
  $('#vois').hidden = !texte
  $('#vois').textContent = texte ?? ''
}

function avancer(): void {
  attente = waiting(H, etat, seance.ctx)
  if (!attente) {
    // Le moment est fini : le suivant du tri, ou la fin du tri.
    const a = listActions(H, etat, seance.ctx).find((x) => x.type === 'jouer' && (x.moment.startsWith('trier.') || x.moment === 'fin-du-tri'))
    if (!a || a.type !== 'jouer') return finir()
    noter(`le moteur propose « ${a.moment} » : commencé`)
    etat = begin(H, etat, seance.ctx, a)
    return avancer()
  }
  const { moment, pas } = attente
  noter(`${moment.id}, pas ${attente.rang + 1} : ${pas.t}${attente.aides ? ` (aides : ${attente.aides})` : ''}`)
  if (moment.id === 'fin-du-tri' && pas.t !== 'dit') return finir()
  if (pas.t === 'temps') {
    vois(pas.montre)
    return plusTard(2600, () => { vois(null); suite() })
  }
  if (pas.t === 'dit') {
    bulle(pas.qui, pas.texte)
    dire(pas.qui, pas.texte)
    // Barnabé dit à qui est la lettre et la tend en même temps.
    if (moment.id.startsWith('trier.')) lancerTendre()
    return plusTard(Math.max(2200, pas.texte.length * 70), () => suite())
  }
  if (pas.t === 'geste' && pas.sur === 'casier-de-tri') return attendreCase(attente, pas)
  if (pas.t === 'effets') return suite()
  noter(`pas non montré en 3D (${pas.t}) : fin du tableau`)
  finir()
}

function lancerTendre(): void {
  const g = waitingGeste()
  const texte = g?.objet ? textToShow(H, etat, g.defi ?? '', VERSION, g.objet)?.texte ?? '' : ''
  ecrireLettre(texte)
  cadrerSeul('tri')
  anim = { g: gestes[0], t: 0, jusqua: TEMPS.vu, puis: undefined }
}
/** Le geste du moment en cours (le pas qui suit la réplique). */
function waitingGeste(): Geste | null {
  const m = attente?.moment
  return (m?.pas.find((p) => p.t === 'geste') as Geste | undefined) ?? null
}

function attendreCase(a: Attente, pas: Geste): void {
  const cases = casesOf(H, pas)
  poserCases(cases)
  const texte = textToShow(H, etat, pas.defi ?? '', VERSION, pas.objet)?.texte ?? ''
  if (anim.t < TEMPS.vu - 0.01 && anim.jusqua < TEMPS.vu) anim = { g: gestes[0], t: anim.t, jusqua: TEMPS.vu, puis: undefined }
  $('#enveloppe').hidden = false
  const nom = $('#nom-lettre')
  nom.textContent = texte
  // Les aides s'ajoutent, dans l'ordre du moteur (noyau/voix.ts).
  const aide = aidAfter(a.aides)
  montrerAide(aide, a.aides, texte, cases, expectedCase(H, pas))
  const attendre = () => {
    if (anim.t < TEMPS.vu - 0.01) return requestAnimationFrame(attendre)
    pret = true
    cadrerSeul('pres')
    $('#consigne').hidden = false
    $('#consigne').textContent = 'Touche la bonne case.'
  }
  attendre()
}

const NOM_AIDE: Record<Aide, string> = { situer: 'situer', comparer: 'comparer', decouper: 'découper en syllabes', 'lire-ensemble': 'lire ensemble' }
function montrerAide(aide: Aide | null, rang: number, texte: string, cases: Case[], bonne: string | null): void {
  const boite = $('#aide')
  boite.hidden = !aide
  boite.replaceChildren()
  casesVues.forEach((c) => teinter(c, '#FFFFFF'))
  $('#nom-lettre').replaceChildren(document.createTextNode(texte))
  if (!aide) return
  const titre = document.createElement('b')
  titre.textContent = `Aide ${rang} : ${NOM_AIDE[aide]}`
  boite.append(titre)
  // Situer : la moitié des cases où ne se trouve pas la bonne s'estompe.
  const moitie = Math.ceil(cases.length / 2)
  const rangBonne = cases.findIndex((c) => c.id === bonne)
  casesVues.forEach((c, i) => { if (i < moitie !== rangBonne < moitie) teinter(c, '#8C8478') })
  const visee = cases.find((c) => c.id === fausse)?.etiquette
  if ((aide === 'comparer' || aide === 'decouper' || aide === 'lire-ensemble') && visee) boite.append(comparer(texte, visee))
  if (aide === 'decouper' || aide === 'lire-ensemble') $('#nom-lettre').replaceChildren(syllabes(texte))
  if (aide === 'lire-ensemble') {
    const b = document.createElement('button')
    b.textContent = 'Lire avec Plume'
    b.onclick = () => dire('plume', texte, true)
    boite.append(b)
    const c = casesVues.find((x) => x.id === bonne)
    if (c) teinter(c, '#FFE58A')
  }
}

/** Aide « comparer » : le texte tenu et la case visée à tort, lettre sous lettre (socle/aides.ts). */
function comparer(tenu: string, vise: string): HTMLElement {
  const lettres = isWord(tenu) && isWord(vise) ? compareLetters(tenu, vise) : null
  const proches = !!lettres && lettres.a.some((x) => !x.autre)
  const out = document.createElement('div')
  out.className = 'comparer imprimerie'
  for (const [qui, mot, l] of [['Tu tiens', tenu, lettres?.a], ['Tu as visé', vise, lettres?.b]] as const) {
    const ligne = document.createElement('div')
    const s = document.createElement('small')
    s.textContent = qui
    ligne.append(s)
    for (const x of l ?? [{ c: mot, autre: false }]) {
      const e = document.createElement('span')
      e.textContent = x.c
      if (x.autre && proches) e.className = 'autre'
      ligne.append(e)
    }
    out.append(ligne)
  }
  return out
}
/** Aide « découper » : les syllabes en deux couleurs qui alternent. */
function syllabes(texte: string): DocumentFragment {
  const f = document.createDocumentFragment()
  let n = 0
  for (const m of cutText(texte)) {
    for (const t of m.syllabes ?? [m.autre ?? '']) {
      const e = document.createElement('span')
      e.textContent = t
      if (m.syllabes) e.className = n++ % 2 ? 'syl-b' : 'syl-a'
      f.append(e)
    }
  }
  return f
}

/** L'enfant a touché une case : le moteur dit ce que c'est. */
function viser(c: CaseVue): void {
  if (!pret || !attente || attente.pas.t !== 'geste') return
  const pas = attente.pas
  const issue = pas.issues.find((o) => o.id === issueAt(H, pas, c.id))!
  noter(`l'enfant touche la case « ${c.id} » : le moteur répond « ${issue.id} »`)
  pret = false
  $('#consigne').hidden = true
  if (issue.aide) {
    fausse = c.id
    teinter(c, '#E8A79A')
    if (issue.dit) {
      bulle(issue.dit.qui, issue.dit.texte)
      dire(issue.dit.qui, issue.dit.texte)
    }
    return plusTard(900, () => suite(issue.id))
  }
  // La bonne case : Plume y glisse la lettre ; quand elle est rangée, le moteur avance.
  fausse = null
  bulle(null)
  $('#enveloppe').hidden = true
  const g = gestes[fentes.indexOf(c.fente)]
  anim = {
    g, t: TEMPS.vu, jusqua: TEMPS.fin - 0.02,
    puis: () => {
      // La lettre reste dans sa case ; la suivante repartira de la main de Barnabé.
      // Elle dépasse un peu de la case, pour qu'on la voie rangée (le geste la pousse tout au fond).
      const copie = lettre.racine.clone(true)
      copie.position.addScaledVector(casier.priseMonde(c.fente).entree, -0.045)
      R.monde.add(copie)
      rangees.push(copie)
      suite(issue.id)
    },
  }
}

function finir(): void {
  clearTimeout(minuterie)
  bulle(null)
  vois(null)
  $('#enveloppe').hidden = true
  $('#consigne').hidden = true
  const fini = Object.keys(etat.joues).filter((m) => m.startsWith('trier.')).length
  $('#fin-texte').textContent = `Les ${fini} lettres sont triées. La suite (le mot de Margot sous la porte, les lettres envolées) n'est pas encore en 3D.`
  $('#fin').hidden = false
  noter(`fin du tableau ; moteur : ${Object.keys(etat.joues).join(', ')}`)
}

// ─── Toucher ─────────────────────────────────────────────────────────────────
const rayon = new Raycaster()
let appui: { x: number; y: number } | null = null
canvas.addEventListener('pointerdown', (e) => (appui = { x: e.clientX, y: e.clientY }))
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 8) return
  const r = canvas.getBoundingClientRect()
  rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera)
  const touche = rayon.intersectObjects(casesVues.map((c) => c.cible))[0]
  const c = touche && casesVues.find((x) => x.cible === touche.object)
  if (c) viser(c)
})

$('#recommencer').onclick = () => commencer()
$('#encore').onclick = () => commencer()
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── L'image ─────────────────────────────────────────────────────────────────
cadrer(params.get('vue') ?? 'tri')
let avant = performance.now()
function image(dt: number): void {
  if (anim.t < anim.jusqua) {
    anim.t = Math.min(anim.jusqua, anim.t + dt)
    if (anim.t >= anim.jusqua && anim.puis) {
      const f = anim.puis
      anim.puis = undefined
      anim.g.jouer(anim.t)
      return f()
    }
  }
  anim.g.jouer(anim.t)
}
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(Math.max((now - avant) / 1000, 0), 0.1)     // jamais négatif (Android)
  avant = now
  image(dt * (params.has('vite') ? 8 : 1))
  R.renderer.render(R.monde, R.camera)
})
commencer()

// Pour le robot (outils/jouer-tri.cjs) : ce que la page montre, et où toucher une case à l'écran.
declare global { interface Window { tri: unknown } }
window.tri = {
  etat: () => ({ moment: attente?.moment.id ?? null, pas: attente?.pas.t ?? null, aides: attente?.aides ?? 0, pret, joues: { ...etat.joues }, fin: !$('#fin').hidden, lettres: rangees.length }),
  cases: () => casesVues.map((c) => c.id),
  ou: (id: string) => {
    const c = casesVues.find((x) => x.id === id)
    if (!c) return false
    // Toucher au vrai endroit de l'écran : on projette le milieu de la case.
    const p = c.cible.getWorldPosition(new Vector3()).project(R.camera)
    const r = canvas.getBoundingClientRect()
    return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height }
  },
  camera: (v: number[]) => R.cadrer(v),
  bonne: () => (attente?.pas.t === 'geste' ? expectedCase(H, attente.pas) : null),
}
