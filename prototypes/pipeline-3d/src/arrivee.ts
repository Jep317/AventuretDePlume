// Tableau jouable du prologue : l'arrivée au quai (moment « arrivee », le tout premier de la partie).
// La page ne décide de rien sur l'histoire : le vrai moteur de l'aventure (src/adventure) dit ce qui se passe,
// pas à pas, et la page le montre en 3D (même méthode que src/tri.ts).
//   - « temps » : ce qui se passe, écrit en petit, et joué quand on sait le jouer : le bateau des loutres accoste
//     (sans les loutres, pas encore faites), Plume saute sur le quai ; Plume sort la lettre violette de sa poche
//     (src/sortir.ts, contrôlé : scene/arrivee.json) ;
//   - « dit » : la bulle de Margot (et sa voix), Margot bat des ailes et parle vite (son rythme de parole) ;
//   - « defi » lettre-violette-1 (« accompagne ») : le texte de la lettre, écrit par le jeu sur l'étiquette de la
//     lettre et en grand à l'écran, lu avec l'enfant. La voix ne le lit pas, sauf « Lire avec Plume ».
// Ensuite, la poste (la sacoche et le tri) : un lien vers son tableau.
// Tous les textes viennent des fiches de l'histoire (aucun texte de l'histoire écrit ici).
import { Color, Fog, Quaternion, Vector3, type Mesh } from 'three'
import { listActions, step, waiting, type Attente } from '../../../src/adventure/noyau/actions'
import { indexOf } from '../../../src/adventure/noyau/etat'
import { textToShow } from '../../../src/adventure/noyau/textes'
import type { Etat } from '../../../src/adventure/noyau/types'
import { mayBeSpoken } from '../../../src/adventure/noyau/voix'
import { HISTOIRE as H, openSession, type Seance } from '../../../src/adventure/ecran/partie'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { plaque, poser } from './etiquette'
import { entre, lisse } from './gestes'
import { Personnage } from './personnage'
import { octets, rendu } from './rendu'
import { SortirMontrer, T as SORTIR } from './sortir'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import './page.css'
import './tri.css'
import './arrivee.css'

const GLB = import.meta.glob(['../modele/{plume/plume,margot/margot}.glb', '../modele/objets/{quai,caisses,bateau_loutres,lettre_violette}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume/plume,margot/margot}.png', '../modele/objets/{quai,caisses,bateau_loutres,lettre_violette}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume/plume,margot/margot}.json', '../modele/objets/{quai,caisses,bateau_loutres,lettre_violette}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const DEF = (await import('../scene/arrivee.json')).default as unknown as DefTableau
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
// Une erreur s'écrit sur la page : sur un téléphone, on n'a pas de console pour la lire.
const signaler = (m: string) => { const q = document.querySelector('#vois') as HTMLElement | null; if (q) { q.hidden = false; q.textContent = 'Erreur : ' + m } }
addEventListener('error', (e) => signaler(e.message))
addEventListener('unhandledrejection', (e) => signaler(String((e.reason as Error)?.message ?? e.reason)))
const params = new URLSearchParams(location.hash.slice(1))
const ix = indexOf(H)
const nomDe = (id: string) => ix.personnages.get(id)?.nom ?? id
// Le tableau suivant (la sacoche et le tri, à la poste) : son aperçu publié.
const POSTE = params.get('poste') ?? 'https://claude.ai/artifact/Kj8NM2o32je6xMmBuTvQxq'

const f = new FontFace('Playwrite FR Trad', octets(attachee))
await f.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(f)

// ─── Le décor, les personnages, le geste ─────────────────────────────────────
const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
R.monde.background = new Color('#CFE7F3')
R.monde.fog = new Fog('#CFE7F3', 6, 14)
const T = await Tableau.monter(DEF, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const plume = T.persos.get('plume')!
const margot = T.persos.get('margot')!
const bateau = T.meubles.get('bateau')!
const lettre = T.objets.get('lettre')!
const sortir = new SortirMontrer(T)

// Où est Plume sur le quai (le tableau la place), où est le pont du bateau amarré.
const quai = plume.racine.position.clone()
const amarre = bateau.position.clone()
const pont = (() => {
  const a = bateau.appui('pont')
  return new Vector3(a.centre?.[0] ?? 0, a.hauteur, a.centre?.[1] ?? 0).applyQuaternion(bateau.tour)
})()

// ─── Les caméras ─────────────────────────────────────────────────────────────
const VUES: Record<string, number[]> = {
  quai: [0.45, 1.35, 3.1, 0.25, 0.35, -0.45],
  large: [0.5, 1.9, 3.2, -0.15, 0.0, -0.85],
}
// La lettre de face, là où Plume la montre (sa face +y, vers le spectateur), un peu de haut.
function vueLettre(): number[] {
  const vue = lettre.racine.visible
  sortir.jouer(SORTIR.montre)
  lettre.racine.visible = vue
  const c = lettre.racine.getWorldPosition(new Vector3())
  const face = new Vector3(0, 1, 0).applyQuaternion(lettre.racine.getWorldQuaternion(new Quaternion()))
  // en portrait (téléphone debout), de plus loin : la lettre entière tient dans la largeur
  const loin = 0.5 * Math.max(1, 0.9 / (innerWidth / innerHeight))
  const oeil = c.clone().addScaledVector(face, loin).add(new Vector3(0, 0.06, 0))
  jouerPlume()
  return [oeil.x, oeil.y, oeil.z, c.x, c.y, c.z]
}
let vueChoisie = false
function cadrer(nom: string): void {
  R.cadrer(nom === 'lettre' ? vueLettre() : VUES[nom] ?? VUES.quai)
  document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((x) => x.classList.toggle('actif', x.dataset.vue === nom))
}
document.querySelectorAll<HTMLButtonElement>('[data-vue]').forEach((b) => (b.onclick = () => { vueChoisie = true; cadrer(b.dataset.vue!) }))
const cadrerSeul = (nom: string) => { if (!vueChoisie) cadrer(nom) }

// ─── La voix (mêmes réglages que l'écran d'essai, src/adventure/ecran/voix.ts) ───
const VOIX: Record<string, { pitch: number; rate: number }> = { plume: { pitch: 1.1, rate: 1 }, margot: { pitch: 1.5, rate: 1.15 } }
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

// ─── Ce que l'on voit bouger ─────────────────────────────────────────────────
// Le bateau accoste (il glisse depuis la gauche et ralentit), Plume est sur son pont, puis saute sur le quai.
const A = { accoste: 2.6, accroupie: 2.95, saut: 3.55, recue: 3.9, fin: 4.4 }
let tPlume = 0                                         // le temps de Plume dans sa phase
let phase: 'accoste' | 'quai' | 'sortir' = 'accoste'
let parle = { jusqua: -1, debut: 0 }                   // Margot parle (et bat des ailes) jusqu'à cet instant de l'horloge
let horloge = 0
const regardDe = (b: Personnage, cible: Vector3, poids: number) => {
  const c = b.duMonde(cible.clone())
  const cou = b.fiche.cou
  b.regarder(c, poids, cou.lacet, cou.haut, cou.bas)
  return c
}
const tete = (b: Personnage) => b.versMonde(b.position('head'))

function jouerPlume(): void {
  if (phase === 'sortir') { sortir.jouer(Math.min(tPlume, SORTIR.montre)); return }
  const t = phase === 'quai' ? A.fin + tPlume : Math.min(tPlume, A.fin)
  // Le bateau : de 2,6 m à gauche jusqu'à l'amarre, en ralentissant ; il se balance un peu sur l'eau.
  const k = lisse(t / A.accoste)
  bateau.position.set(amarre.x - 2.6 * (1 - k), amarre.y + Math.sin(horloge * 1.3) * 0.008, amarre.z)
  bateau.racine.rotation.x = Math.sin(horloge * 0.9) * 0.012
  // Plume : sur le pont, puis l'élan (accroupie), le saut (un arc), la réception.
  const surPont = bateau.position.clone().add(pont)
  const s = entre(t, A.accroupie, A.saut)
  const p = surPont.clone().lerp(quai, s)
  p.y += Math.sin(Math.PI * s) * 0.32
  if (t < A.accroupie) p.copy(surPont)
  plume.racine.position.copy(p)
  const accroupi = t < A.saut ? 0.5 * entre(t, A.accoste, A.accroupie) * (1 - entre(t, A.accroupie, A.accroupie + 0.15)) : 0.45 * entre(t, A.saut, A.saut + 0.12) * (1 - entre(t, A.saut + 0.12, A.recue))
  plume.mouvoir(horloge, accroupi > 0.001 ? [{ nom: 'accroupir', u: accroupi }] : [])
  plume.poserPieds()
  // Elle regarde le quai en arrivant, puis autour d'elle, puis Margot.
  const autour = t < A.fin ? quai.clone().add(new Vector3(Math.sin(horloge * 1.6) * 0.8, 0.3, 0.6)) : tete(margot)
  regardDe(plume, autour, 0.8)
  plume.exprimer({ content: 0.5 })
  plume.yeux(plume.duMonde(autour.clone()), 1)
  plume.pendre()
  plume.racine.updateMatrixWorld(true)
}

function jouerMargot(): void {
  const enParole = horloge < parle.jusqua
  const tp = horloge - parle.debut
  const battre = margot.duree('battre')
  // Elle bat des ailes au début de chaque réplique (une fois, ou deux pour une longue).
  const couches = enParole && tp % (battre + 0.6) < battre ? [{ nom: 'battre', t: tp % (battre + 0.6) }] : []
  margot.mouvoir(horloge, couches)
  margot.poserPieds()
  const c = regardDe(margot, tete(plume), 0.8)
  margot.exprimer({ content: 0.8 }, { machoire: enParole ? Personnage.parole(tp, margot.fiche.parole?.rythme) : 0 })
  margot.yeux(c, 1)
  margot.pendre()
  margot.racine.updateMatrixWorld(true)
}

// Le texte de la lettre, écrit par le jeu sur l'étiquette « texte » de la lettre violette.
let ecrit: Mesh | null = null
function ecrireLettre(texte: string): void {
  if (ecrit) lettre.racine.remove(ecrit)
  const e = lettre.fiche.etiquettes!.find((x) => x.nom === 'texte')!
  ecrit = poser(plaque(R.renderer, texte, 'Playwrite FR Trad', e.largeur, e.hauteur, '#4A2A7A', null, 6), e)
  lettre.racine.add(ecrit)
}

// ─── Le moteur ───────────────────────────────────────────────────────────────
const memoire = new Map<string, string>()
const stock = { getItem: (k: string) => memoire.get(k) ?? null, setItem: (k: string, v: string) => void memoire.set(k, v), removeItem: (k: string) => void memoire.delete(k) }
const VERSION = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P1'
let seance: Seance
let etat: Etat
let attente: Attente | null = null
let minuterie = 0
let lecture = false            // le texte de la lettre est à l'écran, l'enfant le lit
const journal: string[] = []
function noter(s: string): void {
  journal.push(s)
  $('#journal').textContent = journal.slice(-14).join('\n')
}

/** Une partie neuve : le moteur ouvre la séance, et l'arrivée (automatique) commence d'elle-même. */
function commencer(): void {
  clearTimeout(minuterie)
  memoire.clear()
  const s0 = openSession(stock, { compagnon: 'owl', etoiles: {} }, 7)
  seance = { ...s0, ctx: { ...s0.ctx, version: VERSION } }
  etat = seance.etat
  journal.length = 0
  noter(`partie neuve, version ${VERSION}`)
  phase = 'accoste'
  tPlume = 0
  parle = { jusqua: -1, debut: 0 }
  lettre.racine.visible = false
  lecture = false
  $('#lecture').hidden = true
  $('#fin').hidden = true
  bulle(null)
  vois(null)
  cadrerSeul('quai')
  avancer()
}

function suite(): void {
  etat = step(H, etat, seance.ctx)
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
/** Attend que la phase de Plume arrive à `t`, puis fait f. */
function quand(t: number, f: () => void): void {
  const voir = () => (tPlume >= t ? f() : requestAnimationFrame(voir))
  voir()
}

function avancer(): void {
  attente = waiting(H, etat, seance.ctx)
  if (!attente) return finir()
  const { moment, pas } = attente
  noter(`${moment.id}, pas ${attente.rang + 1} : ${pas.t}`)
  if (moment.id !== 'arrivee') return finir()
  if (pas.t === 'temps') {
    vois(pas.montre)
    // Le premier : le bateau accoste et Plume saute (la page le joue depuis le début de la partie).
    if (attente.rang === 0) return quand(A.fin, () => { phase = 'quai'; tPlume = 0; plusTard(500, () => { vois(null); suite() }) })
    // Le geste qui suit le temps (le défi de la lettre) : Plume sort la lettre et la montre.
    if (moment.pas[attente.rang + 1]?.t === 'defi') {
      phase = 'sortir'
      tPlume = 0
      return quand(SORTIR.montre, () => plusTard(400, () => { vois(null); suite() }))
    }
    return plusTard(2600, () => { vois(null); suite() })
  }
  if (pas.t === 'dit') {
    bulle(pas.qui, pas.texte)
    dire(pas.qui, pas.texte)
    // La bouche bouge le temps de la phrase (Margot parle vite : son rythme raccourcit la phrase).
    const duree = Math.max(1.6, (pas.texte.length * 0.065) / (T.persos.get(pas.qui)?.fiche.parole?.rythme ?? 1))
    if (T.persos.has(pas.qui)) parle = { debut: horloge, jusqua: horloge + duree }
    return plusTard(Math.max(2200, pas.texte.length * 70), () => { bulle(null); suite() })
  }
  if (pas.t === 'defi') return lire(pas.defi)
  if (pas.t === 'effets') return suite()
  noter(`pas non montré en 3D (${pas.t}) : fin du tableau`)
  finir()
}

/** Le texte à lire : sur la lettre (3D) et en grand à l'écran, dans son écriture. L'enfant dit quand il a lu. */
function lire(defi: string): void {
  const texte = textToShow(H, etat, defi, VERSION)?.texte ?? ''
  ecrireLettre(texte)
  $('#texte-lettre').textContent = texte
  $('#lecture').hidden = false
  lecture = true
  cadrerSeul('lettre')
}
$('#lire-ensemble').onclick = () => dire('plume', $('#texte-lettre').textContent ?? '', true)
$('#continuer').onclick = () => {
  if (!lecture) return
  lecture = false
  $('#lecture').hidden = true
  noter("l'enfant a lu la lettre")
  cadrerSeul('quai')
  suite()
}

function finir(): void {
  clearTimeout(minuterie)
  bulle(null)
  vois(null)
  $('#lecture').hidden = true
  const ensuite = listActions(H, etat, seance.ctx).map((x) => (x.type === 'jouer' ? x.moment : x.type === 'aller' ? `aller à ${x.vers}` : x.type))
  noter(`fin du tableau ; moteur : ${Object.keys(etat.joues).join(', ')} ; ensuite : ${ensuite.join(', ')}`)
  $('#fin-texte').textContent = "L'arrivée est jouée. La suite est à la poste."
  $<HTMLAnchorElement>('#vers-poste').href = POSTE
  $('#fin').hidden = false
}

$('#recommencer').onclick = () => commencer()
$('#encore').onclick = () => commencer()
$('#journal-btn').onclick = () => { $('#journal').hidden = !$('#journal').hidden }

// ─── L'image ─────────────────────────────────────────────────────────────────
// Les panneaux du bas restent au-dessus de la barre, même quand elle passe sur deux lignes (téléphone debout).
const caler = () => { $('#tri-bas').style.bottom = `${$('#barre').offsetHeight + 8}px`; $('#journal').style.bottom = $('#tri-bas').style.bottom }
addEventListener('resize', caler)
caler()
cadrer(params.get('vue') ?? 'quai')
let avant = performance.now()
function image(dt: number): void {
  horloge += dt
  tPlume += dt
  jouerPlume()
  jouerMargot()
}
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(Math.max((now - avant) / 1000, 0), 0.1)     // jamais négatif (Android)
  avant = now
  image(dt * (params.has('vite') ? 8 : 1))
  R.renderer.render(R.monde, R.camera)
})
commencer()

// Pour le robot (outils/jouer-arrivee.cjs) et les captures.
declare global { interface Window { arrivee: unknown } }
window.arrivee = {
  etat: () => ({ moment: attente?.moment.id ?? null, rang: attente?.rang ?? null, pas: attente?.pas.t ?? null, phase, lecture, joues: { ...etat.joues }, fin: !$('#fin').hidden, lettreVisible: lettre.racine.visible, texte: $('#texte-lettre').textContent }),
  camera: (v: number[]) => R.cadrer(v),
  // Arrêter l'horloge et montrer un instant précis (captures sans attendre).
  figer: (h: number, tp: number, ph?: 'accoste' | 'quai' | 'sortir') => { R.renderer.setAnimationLoop(null); horloge = h; tPlume = tp; if (ph) phase = ph; jouerPlume(); jouerMargot(); R.renderer.render(R.monde, R.camera) },
}
