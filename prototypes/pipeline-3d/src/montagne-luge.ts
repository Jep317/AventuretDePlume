// La descente en luge (22/12), PILOTÉE par la page de la montée (montagne.html) au moment `retour-de-la-montagne`, ou jouée
// seule (l'essai : montagne-luge.html, `#jour` pour la voir de jour, `#pause` pour un robot). Le monde : luge-monde.ts ; la course :
// luge-course.ts. L'enfant lance la luge (« En luge ! »), puis touche la moitié gauche ou droite de l'écran (ou les
// flèches du clavier). Rien ne dit quel côté est le bon : les deux flèches sont pareilles. Une bosse n'est pas une faute.
import { boucheEnCours } from './bouche'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Quaternion, Vector3 } from 'three'
import { PILOTEE, piloter } from './pilote'
import { musiqueIci } from './ambiance'
import { jouerSon } from './farces'
import { Course, RANGEES, TREMPLIN, type Evenement } from './luge-course'
import { monterLuge, type Ciel } from './luge-monde'
import { cap, hauteur, piste } from './luge-relief'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'
import { Vivant, vivre } from './vie'
import './page.css'
import './luge.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{luge,halte_lanterne,rue_maison_a,rue_maison_b,rue_maison_c,place_poste}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/rue_maison_{a,b,c}.masque.png', '../modele/objets/{luge,halte_lanterne,rue_maison_a,rue_maison_b,rue_maison_c,place_poste}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{luge,halte_lanterne,rue_maison_a,rue_maison_b,rue_maison_c,place_poste}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
{
  const f = new FontFace('Andika', octets(andika))
  await f.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(f)
}
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
const VITE = params.has('vite') ? 6 : 1

const R = rendu($<HTMLCanvasElement>('#vue'), true)
R.orbit.enabled = false
const W = await monterLuge(R, res, (c) => PNG['../modele/' + c])
const plume = W.T.persos.get('plume')!, vie = new Vivant(plume, { graine: 5, calme: 60 }), luge = W.luge.racine
const place = W.luge.fiche.places!.plume as { en: [number, number]; assise: number }
// Assise sur le coussin, les pattes devant elle sur les lattes : ses pieds comptent d'un sol à 7 cm sous l'assise.
const SOUS = 0.07
plume.asseoir({ hauteur: SOUS, dos: 0.12, pieds: { L: new Vector3(0.1, SOUS + 0.02, 0.17), R: new Vector3(-0.1, SOUS + 0.02, 0.17) } })

let C = new Course()
let horloge = 0, phase: 'attente' | 'glisse' | 'arrivee' = 'attente', depuis = 0, choc = -1, penche = 0, tangage = -0.3, parle = false
let recul = 0                              // 0 : la caméra est devant, on voit Plume et la Lanterne ; 1 : elle suit la luge
const oeil = new Vector3(), visee = new Vector3()
const lisse = (k: number) => k * k * (3 - 2 * k)
const Y = new Vector3(0, 1, 0)

/** Où est la luge à cet instant (sa piste, ses sauts). */
function ou(u: number, ecart: number): Vector3 {
  const p = piste(u, ecart)
  if (C.envol !== null) {
    const a = piste(TREMPLIN.de - 0.05, ecart).y, b = piste(TREMPLIN.a, ecart).y, k = Math.max(0, (u - TREMPLIN.de) / (TREMPLIN.a - TREMPLIN.de))
    p.y = Math.max(a + (b - a) * k + 4 * TREMPLIN.haut * k * (1 - k), k > 0.8 ? p.y : -99)
  }
  p.y += C.saut
  return p
}
const angle = new Quaternion(), roulis = new Quaternion(), pique = new Quaternion(), X = new Vector3(1, 0, 0), Z = new Vector3(0, 0, 1)
function poser(dt: number): Vector3 {
  const p = ou(C.u, C.ecart), d = cap(C.u), droite = new Vector3(-d.z, 0, d.x)
  // le nez suit la pente ; en l'air il se lève puis replonge
  const pente = C.envol !== null ? 0.32 - 0.75 * C.envol : Math.atan2(piste(C.u + 0.5, C.ecart).y - piste(C.u - 0.5, C.ecart).y, 1) + (C.saut > 0 ? 0.12 : 0)
  tangage += (pente - tangage) * Math.min(1, dt * 9)
  const lacet = Math.atan2(d.x, d.z) - Math.atan2(C.derive, Math.max(3, C.v)) * 0.8
  penche += (C.derive * 0.085 - penche) * Math.min(1, dt * 10)
  angle.setFromAxisAngle(Y, lacet).multiply(pique.setFromAxisAngle(X, -tangage)).multiply(roulis.setFromAxisAngle(Z, penche))
  luge.position.copy(p)
  luge.quaternion.copy(angle)
  luge.updateMatrixWorld(true)
  // Plume est posée dans le monde, à sa place sur la luge (son squelette compte depuis le monde, pas depuis un meuble)
  plume.racine.position.set(place.en[0], place.assise - SOUS, place.en[1]).applyQuaternion(angle).add(p)
  plume.racine.quaternion.copy(angle)
  plume.racine.updateMatrixWorld(true)
  if (phase === 'glisse') W.tracer(p, droite, C.envol === null && C.saut < 0.02)
  return p
}

/** La caméra : devant la luge au départ (Plume, la montagne), puis derrière elle, assez haut pour voir venir les bosses. */
function camera(p: Vector3, dt: number, tout: boolean): void {
  const d = cap(C.u + 3), etroit = Math.min(1.7, Math.max(1, 1.5 / R.camera.aspect)), envol = C.envol === null ? 0 : Math.sin(Math.PI * C.envol)
  const s = piste(C.u, C.ecart * 0.55), devant = piste(C.u + 7, C.ecart * 0.35)
  // de derrière ; au grand saut elle s'écarte sur le côté et regarde le vol
  const derriere = s.clone().addScaledVector(d, -3.7 * etroit - envol * 1.2).add(new Vector3(-d.z * envol * 1.3, 2.05 * etroit + envol * 0.7, d.x * envol * 1.3))
  if (C.envol !== null) derriere.y = Math.max(derriere.y, p.y + 1.1)
  derriere.y = Math.max(derriere.y, hauteur(derriere.x, derriere.z) + 1.0)
  const but = devant.add(new Vector3(0, 0.5, 0)).lerp(p.clone().addScaledVector(d, 2), envol * 0.85)
  const k = lisse(Math.min(1, recul))
  if (k < 1) {
    // le départ : de face, d'en bas, la Grande Lanterne au-dessus de Plume ; puis la caméra tourne autour d'elle
    const f = p.clone().addScaledVector(d, 2.7 * etroit).add(new Vector3(0.7, 0.3, 0))
    f.y = Math.max(f.y, hauteur(f.x, f.z) + 0.4)
    derriere.lerp(f, 1 - k).add(new Vector3(-d.z, 0, d.x).multiplyScalar(Math.sin(Math.PI * k) * 3.2))
    but.lerp(p.clone().add(new Vector3(0, 0.5, 0)), Math.sin(Math.PI * k)).lerp(p.clone().add(new Vector3(-0.3, 1.15, 0)), (1 - k) ** 2)
  }
  if (phase === 'arrivee') {
    // l'arrivée : tout près derrière elle, le village allumé et la mer devant
    const m = lisse(Math.min(1, depuis / 2.4)), cote = new Vector3(-d.z, 0, d.x)
    derriere.lerp(p.clone().addScaledVector(d, -2.3 * etroit).addScaledVector(cote, etroit > 1.4 ? 0.5 : 1.15).add(new Vector3(0, 1.05, 0)), m)
    but.lerp(p.clone().addScaledVector(d, 14).add(new Vector3(0, 0.95, 0)), m)
  }
  const suit = tout ? 1 : 1 - Math.exp(-dt * 9)
  oeil.lerp(derriere, k < 1 ? 1 : suit)
  visee.lerp(but, k < 1 ? 1 : suit)
  R.camera.position.copy(oeil)
  R.camera.lookAt(visee)
}
const FOV = () => (R.camera.aspect < 1 ? 66 : 52)

let relancer: (() => void) | null = null
function arrive(e: Evenement): void {
  const p = luge.position
  if (e.quoi === 'bosse') { choc = 0; W.gerbe(p, 34, 1.15); jouerSon('pouf'); jouerSon('boing') } else if (e.quoi === 'envol') { W.gerbe(p, 40, 1.2); jouerSon('fiou') } else if (e.quoi === 'pose') { W.gerbe(p, 50, 1.4); jouerSon('pouf') } else if (e.quoi === 'relance') relancer?.()
  else { phase = 'arrivee'; depuis = 0; boutons(false); jouerSon('scintille') }
}
let gerbes = 0
function image(dt: number): void {
  horloge += dt
  depuis += dt
  if (phase === 'glisse') {
    recul = Math.min(1, recul + dt / 2.2)
    if (recul > 0.25) for (const e of C.avancer(dt)) arrive(e)
    // un filet de poudre derrière les patins, plus fort quand on tourne
    gerbes += dt * (C.envol === null ? C.v * (0.8 + Math.abs(C.derive)) : 0)
    if (gerbes > 1) { W.gerbe(luge.position.clone().addScaledVector(cap(C.u), -0.4), Math.min(6, Math.floor(gerbes)), 0.55); gerbes %= 1 }
  }
  if (choc >= 0) { choc += dt; if (choc > 0.9) choc = -1 }
  const p = poser(dt)
  camera(p, dt, false)
  if (R.camera.fov !== FOV()) { R.camera.fov = FOV(); R.camera.updateProjectionMatrix() }
  // Plume : elle s'accroche, bat des ailes au grand saut, sursaute (et rit) sur une bosse, lève les ailes à l'arrivée
  const plus = C.envol !== null ? [{ nom: 'battre', t: C.envol * 1.6, poids: 1 }] : choc >= 0 ? [{ nom: 'sursauter', t: choc * 1.2, poids: Math.min(1, (0.9 - choc) * 4) * 0.8 }]
    : phase === 'arrivee' && depuis > 1.4 && depuis < 3.4 ? [{ nom: 'joie', t: depuis - 1.4, poids: 1 }] : []
  const face = phase === 'attente' || recul < 0.5 || (phase === 'arrivee' && depuis > 1.2)
  vivre(plume, vie, { t: horloge, plus, regard: face ? R.camera.position : piste(C.u + 9, C.couloir * 1.4).add(new Vector3(0, 0.4, 0)), humeur: choc >= 0 && choc < 0.35 ? { surpris: 1 } : { content: 1 }, bouche: parle ? boucheEnCours() : 0 })
  vie.image(dt)
  W.image(horloge, dt, p)
}

// ─── Toucher à gauche, à droite ───────────────────────────────────────────────────────────────────────
const boutons = (oui: boolean) => { $('#gauche').hidden = $('#droite').hidden = !oui }
function toucher(c: -1 | 1): void {
  if (phase !== 'glisse') return
  C.toucher(c)
  const b = $(c < 0 ? '#gauche' : '#droite')
  b.classList.add('touche')
  setTimeout(() => b.classList.remove('touche'), 160)
}
$('#gauche').addEventListener('pointerdown', () => toucher(-1))
$('#droite').addEventListener('pointerdown', () => toucher(1))
addEventListener('keydown', (e) => { if (e.repeat) return; if (e.key === 'ArrowLeft') toucher(-1); else if (e.key === 'ArrowRight') toucher(1) })

function remettre(ciel: Ciel): void {
  C = new Course(); phase = 'attente'; recul = 0; depuis = 0; choc = -1; penche = 0
  W.ciel(ciel); W.effacer()
  poser(1); camera(poser(1), 1, true)
  boutons(false)
}
const quand = (f: () => boolean) => new Promise<void>((ok) => { const i = setInterval(() => { if (f()) { clearInterval(i); ok() } }, 60) })
/** L'enfant lance la luge ; tenu quand elle s'est arrêtée au village. */
async function descendre(): Promise<void> {
  const b = $<HTMLButtonElement>('#glisser')
  b.hidden = false
  await new Promise<void>((ok) => (b.onclick = () => ok()))
  b.hidden = true
  phase = 'glisse'
  depuis = 0
  boutons(true)
  jouerSon('fiou')
  musiqueIci('musique-luge', 0.55)
  await quand(() => phase === 'arrivee' && depuis > 3.4)
  musiqueIci(null, 0, 3)
}

remettre(params.has('jour') ? 'jour' : 'soir')
let avant = performance.now()
const boucle = () => {
  const n = performance.now()
  if (document.documentElement.dataset.dort) { avant = n; return }
  const dt = Math.min(Math.max((n - avant) / 1000, 0), 0.2)
  avant = n
  // l'essai accéléré du robot : la course garde ses petits pas
  image(dt * VITE)
  R.renderer.render(R.monde, R.camera)
}
if (!params.has('pause')) R.renderer.setAnimationLoop(boucle)

const etat = () => ({ phase, u: +C.u.toFixed(1), v: +C.v.toFixed(1), couloir: C.couloir, bosses: C.bosses, touches: C.touches, pret: !$('#glisser').hidden, prochaine: RANGEES.find(([u]) => u > C.u) ?? null, envol: C.envol })
if (PILOTEE) piloter({
  regler(e) { remettre(e.moment === 'soir' ? 'soir' : 'jour') },
  arriver: async () => {},
  parle(qui) { parle = qui === 'plume' },
  descendre,
  surRelance(f: () => void) { relancer = f },
  etat,
})
else if (!params.has('pause')) void (async () => { for (;;) { await descendre(); await quand(() => depuis > 7); remettre(params.has('jour') ? 'jour' : 'soir') } })()

// ─── Pour les robots et les captures ─────────────────────────────────────────────────────────────────
declare global { interface Window { luge: unknown } }
window.luge = {
  etat, toucher, remettre,
  lancer(deFace = false) { phase = 'glisse'; depuis = 0; recul = deFace ? 0 : 1; boutons(true) },
  /** Avance de s secondes sans dessiner ; `seul` : la luge évite les bosses toute seule. */
  avancer(s: number, seul = true) {
    for (let t = 0; t < s; t += 1 / 30) {
      const r = RANGEES.find(([u]) => u > C.u)
      if (seul && phase === 'glisse' && r && r[0] - C.u < 13 && r[1].includes(C.couloir)) {
        const but = ([-1, 0, 1] as const).filter((c) => !r[1].includes(c)).sort((a, b) => Math.abs(a - C.couloir) - Math.abs(b - C.couloir))[0]
        C.toucher(Math.sign(but - C.couloir) as -1 | 1)
      }
      image(1 / 30)
    }
  },
  dessiner() { R.renderer.render(R.monde, R.camera); return { appels: R.renderer.info.render.calls, triangles: R.renderer.info.render.triangles } },
}
