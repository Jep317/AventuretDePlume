// Banc d'essai des gestes communs du pont (lot PE) : lire de près, porter un objet encombrant, poser sur un
// emplacement. Ce n'est pas le tableau du pont (lots PC et PF) : des objets d'essai (râtelier, planches, pont d'essai,
// poteau à notice, borne de pierre) pour régler et contrôler les gestes une fois pour toutes.
//   - « Jouer » : toucher une planche du râtelier (son prénom est écrit à la craie, en attachée), Plume la porte à deux
//     ailes en petits sauts lents ; toucher un emplacement (rien ne brille d'avance ; à la souris, celui qu'on survole s'éclaire un peu), elle l'y pose. Règle DU BANC (au jeu, c'est le moteur
//     qui juge) : l'ordre de la notice. Bonne : la planche reste. Mauvaise : elle glisse doucement à l'eau et revient au
//     râtelier (src/poser.ts) ;
//   - « Lire » : la caméra s'approche d'un écrit du décor, le texte des fiches y est écrit (papier, bois à la craie,
//     pierre gravée) et en grand à l'écran, dans la même matière et la même écriture (src/lire.ts) ;
//   - « Geste contrôlé » (#geste) : le geste porter-poser tel que le contrôle l'a jugé (scene/porter-planche*.json).
// Tous les textes viennent des fiches de l'histoire (src/adventure/histoire/pont.ts) ; aucun n'est écrit ici.
import { Raycaster, Vector2, Vector3 } from 'three'
import { DEFIS_PONT } from '../../../src/adventure/histoire/pont'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import attachee from '../../../node_modules/@fontsource/playwrite-fr-trad/files/playwrite-fr-trad-latin-400-normal.woff2?inline'
import { Camera } from './camera'
import { Lecture, ecrire, type Style } from './lire'
import { PorterPoser } from './porter'
import { Emplacements, IssueDouce } from './poser'
import { octets, rendu } from './rendu'
import { Tableau, type DefTableau, type Ressources } from './tableau'
import { PETIT, Sautiller } from './vie'
import './page.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/plume/plume.glb', '../modele/objets/{planche,pile_planches,pont_essai,poteau_notice,borne_pierre}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/plume/plume.png', '../modele/objets/{planche,pile_planches,pont_essai,poteau_notice,borne_pierre}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/plume/plume.json', '../modele/objets/{planche,pile_planches,pont_essai,poteau_notice,borne_pierre}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const SCENES = import.meta.glob('../scene/porter-planche*.json', { import: 'default', eager: true }) as Record<string, DefTableau>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const params = new URLSearchParams(location.hash.slice(1))
const signaler = (m: string) => { $('#quoi').textContent = 'Erreur : ' + m }
addEventListener('error', (e) => signaler(e.message))
addEventListener('unhandledrejection', (e) => signaler(String((e.reason as Error)?.message ?? e.reason)))

for (const [nom, url] of [['Andika', andika], ['Playwrite FR Trad', attachee]]) {
  const f = new FontFace(nom, octets(url))
  await f.load()
  ;(document.fonts as unknown as { add(f: FontFace): void }).add(f)
}

// ─── Les fiches : la notice (imprimerie, sur papier), les prénoms des planches (craie, attachée), la cloche (gravée) ───
const NOTICE = DEFIS_PONT.find((d) => d.id === 'notice-du-pont')!
const CLOCHE = DEFIS_PONT.find((d) => d.id === 'inscription-de-la-cloche')!
const ORDRE = NOTICE.constantes ?? []                       // Léo, Lola, Lili, Lino, Lulu : l'ordre de la notice
const versionTexte = (d: typeof NOTICE, v: string): string => { const x = d.versions[v as 'P1']; return (x && 'texte' in x ? x.texte : '') ?? '' }
let version = (['P1', 'P3', 'P5'] as const).find((v) => v === params.get('version')) ?? 'P3'

// ─── Le tableau : le geste contrôlé (#geste, et #cas=milieu|derniere) ou le banc à jouer (planches toutes au râtelier) ───
const MODE = params.has('geste') ? 'geste' : 'jouer'
const CAS = params.get('cas')
const DEF = structuredClone(SCENES[`../scene/porter-planche${CAS ? '-' + CAS : ''}.json`] ?? SCENES['../scene/porter-planche.json'])
if (MODE === 'jouer') DEF.objets = [0, 1, 2, 3, 4].map((k) => ({ id: `planche.${k}`, objet: 'planche', sur: 'pile', appui: `etage.${k}`, en: [0, 0] as [number, number] }))
// Les écrits du décor (hors du chemin des gestes) : le poteau de la notice au bord du pont, la borne un peu plus loin.
DEF.meubles.push({ id: 'poteau', objet: 'poteau_notice', en: [0.05, -0.42], lacet: 0.35 }, { id: 'borne', objet: 'borne_pierre', en: [-1.35, -0.2], lacet: 0.5 })

const canvas = $<HTMLCanvasElement>('#vue')
const R = rendu(canvas, true)
R.orbit.minDistance = 0.12
const T = await Tableau.monter(DEF, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const cam = new Camera(R)
const plume = T.persos.get('plume')!
const depart = { pos: plume.racine.position.clone(), lacet: plume.racine.rotation.y }
const pont = T.meubles.get('pont')!
const pile = T.meubles.get('pile')!
const places = new Emplacements(pont, 0.5)
const CRAIE: Style = { matiere: 'craie', ecriture: 'attachee' }
places.ecrire(R.renderer, Object.fromEntries(places.places.map((p, i) => [p.nom, String(i + 1)])), { matiere: 'bois', ecriture: 'imprimerie' })

// Les prénoms à la craie, sur les planches du râtelier, dans un ordre mêlé (il faut les lire).
const MELE = [2, 0, 4, 1, 3]
const nomPlanche = new Map<string, string>()
if (MODE === 'jouer') for (let k = 0; k < 5; k++) {
  const id = `planche.${k}`
  nomPlanche.set(id, ORDRE[MELE[k]] ?? '')
  ecrire(R.renderer, T.objets.get(id)!, 'nom', nomPlanche.get(id)!, CRAIE, 1)
}
let noticeEcrite: ReturnType<typeof ecrire> | null = null
const poteau = T.meubles.get('poteau')!
const borne = T.meubles.get('borne')!
function ecrireNotice(): void {
  noticeEcrite?.removeFromParent()
  noticeEcrite = ecrire(R.renderer, poteau, 'notice', versionTexte(NOTICE, version), { matiere: 'papier', ecriture: 'imprimerie' }, 7)
}
ecrireNotice()
let clocheEcrite = ecrire(R.renderer, borne, 'face', versionTexte(CLOCHE, version), { matiere: 'pierre', ecriture: 'gravee' }, 4)

// ─── Les vues ────────────────────────────────────────────────────────────────
const VUES: Record<string, number[]> = {
  large: [1.4, 2.0, 2.4, -0.35, 0.1, -0.15],
  pile: [-0.4, 0.95, 1.0, -0.75, 0.35, -0.3],
  pont: [0.75, 0.9, 1.25, 0.35, 0.05, 0.05],
  cote: [-1.9, 0.8, 0.2, -0.4, 0.3, -0.1],
}
cam.poser(VUES[params.get('vue') ?? 'large'] ?? VUES.large)

// ─── Jouer : une planche, puis l'emplacement ─────────────────────────────────
type Anim = { jouer(t: number): unknown; duree: number }
let anim: { g: Anim; t: number; jusqua: number; puis?: () => void } | null = null
let geste: PorterPoser | null = null
let enCours = false
let horloge = 0
const posees: string[] = []
const dire = (s: string) => { $('#quoi').textContent = s }
function jouerJusqua(g: Anim, de: number, jusqua: number): Promise<void> {
  return new Promise((puis) => { anim = { g, t: de, jusqua, puis } })
}
/** Revenir au râtelier en petits sauts (depuis le pont). */
async function revenir(): Promise<void> {
  const ici = plume.racine.position.clone()
  if (ici.distanceTo(depart.pos) < 0.02) return
  const pts: Vector3[] = []
  const n = Math.max(1, Math.ceil(ici.distanceTo(depart.pos) / 0.16))
  for (let k = 0; k <= n; k++) pts.push(ici.clone().lerp(depart.pos, k / n))
  const s = new Sautiller(pts, PETIT)
  await jouerJusqua({ duree: s.duree, jouer: (t) => {
    const a = s.a(t)
    plume.racine.position.copy(a.pos)
    plume.racine.rotation.y = a.lacet
    plume.mouvoir(horloge, [{ nom: 'accroupir', u: a.accroupi }])
    plume.poserPieds()
  } }, 0, s.duree)
  plume.racine.rotation.y = depart.lacet
}
async function prendre(id: string): Promise<void> {
  const libres = places.places.map((p) => p.nom).filter((n) => !places.occupes.has(n))
  if (!libres.length || enCours) return
  enCours = true
  // La prise et le recul ne dépendent pas de l'emplacement : on part vers le premier libre, puis on refait le geste
  // vers celui que l'enfant touche. Rien ne brille d'avance : l'ordre des planches est le défi.
  DEF.geste = { ...DEF.geste!, objet: id, fente: libres[0] }
  geste = new PorterPoser(T)
  dire(`Plume porte la planche de ${nomPlanche.get(id)}.`)
  await jouerJusqua(geste, 0, geste.T.part)
  places.allumer(libres)
  dire('Touche l’emplacement où poser la planche.')
  attendPlace = async (fente: string) => {
    places.allumer([])
    const avant = plume.racine.position.clone()
    DEF.geste = { ...DEF.geste!, fente }
    const g = new PorterPoser(T, { fente, depuis: geste! })
    g.jouer(g.T.part)
    const ecart = plume.racine.position.distanceTo(avant)
    if (ecart > 0.001) console.warn(`porter : reprise vers ${fente} (prise vers ${libres[0]}) décalée de ${(ecart * 1000).toFixed(1)} mm`)
    geste = g
    await jouerJusqua(g, g.T.part, g.duree)
    const k = places.places.findIndex((p) => p.nom === fente)
    const bonne = nomPlanche.get(id) === ORDRE[k]
    if (bonne) {
      places.occupes.add(fente)
      posees.push(id)
      dire(`Bonne place (${posees.length} sur 5).`)
    } else {
      dire('Pas à cette place : la planche glisse et revient au râtelier.')
      const o = T.objets.get(id)!
      const retour = { pos: T.pose(id), q: pile.tour.clone() }
      const vers = new Vector3(0, 0, 1).applyQuaternion(o.tour)
      const issue = new IssueDouce(o, vers, retour)
      await jouerJusqua({ duree: issue.duree, jouer: (t) => issue.jouer(t) }, 0, issue.duree)
    }
    await revenir()
    enCours = false
  }
}
let attendPlace: ((fente: string) => Promise<void>) | null = null

// ─── Lire de près ────────────────────────────────────────────────────────────
const lecture = new Lecture(cam, { boite: $('#lecture-pres'), texte: $('#ecrit') })
async function lire(quoi: string): Promise<void> {
  if (enCours) return
  enCours = true
  if (quoi === 'notice') await lecture.approcher(poteau, 'notice', versionTexte(NOTICE, version), { matiere: 'papier', ecriture: 'imprimerie' })
  else if (quoi === 'borne') await lecture.approcher(borne, 'face', versionTexte(CLOCHE, version), { matiere: 'pierre', ecriture: 'gravee' })
  else {
    const id = [...nomPlanche.keys()].filter((k) => !posees.includes(k)).at(-1) ?? 'planche.4'
    await lecture.approcher(T.objets.get(id)!, 'nom', nomPlanche.get(id) ?? '', CRAIE)
  }
}
$('#j-ai-lu').onclick = async () => { await lecture.revenir(); enCours = false }
document.querySelectorAll<HTMLButtonElement>('[data-lire]').forEach((b) => (b.onclick = () => void lire(b.dataset.lire!)))
document.querySelectorAll<HTMLButtonElement>('[data-version]').forEach((b) => {
  b.classList.toggle('actif', b.dataset.version === version)
  b.onclick = () => {
    version = b.dataset.version as typeof version
    document.querySelectorAll('[data-version]').forEach((x) => x.classList.toggle('actif', x === b))
    ecrireNotice()
    clocheEcrite.removeFromParent()
    clocheEcrite = ecrire(R.renderer, borne, 'face', versionTexte(CLOCHE, version), { matiere: 'pierre', ecriture: 'gravee' }, 4)
  }
})
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) => {
  b.classList.toggle('actif', b.dataset.mode === MODE)
  b.onclick = () => { location.hash = b.dataset.mode === 'geste' ? 'geste' : ''; location.reload() }
})
$('#recommencer').onclick = () => location.reload()

// ─── Toucher ─────────────────────────────────────────────────────────────────
const rayon = new Raycaster()
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || !attendPlace) return
  const r = canvas.getBoundingClientRect()
  rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera)
  places.survol(rayon)
})
canvas.addEventListener('pointerup', (e) => {
  const r = canvas.getBoundingClientRect()
  rayon.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), R.camera)
  const fente = attendPlace && places.touche(rayon)
  if (attendPlace && fente) { const f = attendPlace; attendPlace = null; void f(fente); return }
  if (MODE !== 'jouer' || enCours) return
  const libres = [...nomPlanche.keys()].filter((k) => !posees.includes(k)).map((k) => T.objets.get(k)!.racine)
  const t = rayon.intersectObjects(libres, true)[0]
  if (!t) return
  let o: typeof t.object | null = t.object
  while (o && !libres.includes(o as never)) o = o.parent
  const id = [...T.objets.entries()].find(([, x]) => x.racine === o)?.[0]
  if (id) void prendre(id)
})

// ─── Le geste contrôlé, rejoué (#geste) ──────────────────────────────────────
const temps = $<HTMLInputElement>('#temps')
let tGeste = 0, joue = !params.has('pause')
if (MODE === 'geste') {
  geste = new PorterPoser(T)
  temps.max = String(geste.duree)
  $('#lire').hidden = true
  dire(`Geste contrôlé : ${DEF.nom}`)
} else $('#lecteur').hidden = true
$('#jouer').onclick = () => { joue = !joue; $('#jouer').textContent = joue ? 'Pause' : 'Jouer' }
temps.oninput = () => { tGeste = Number(temps.value); joue = false; geste!.jouer(tGeste) }

let vitesse = params.has('vite') ? 6 : 1
let avant = performance.now()
R.renderer.setAnimationLoop(() => {
  const now = performance.now()
  const dt = Math.min(Math.max((now - avant) / 1000, 0), 0.1)
  avant = now
  horloge += dt
  if (MODE === 'geste' && geste) {
    if (joue) tGeste = (tGeste + dt) % geste.duree
    geste.jouer(tGeste)
    temps.value = String(tGeste)
    $('#horloge').textContent = `${tGeste.toFixed(2)} s`
  } else if (anim) {
    anim.t = Math.min(anim.t + dt * vitesse, anim.jusqua)
    anim.g.jouer(anim.t)
    if (anim.t >= anim.jusqua) { const p = anim.puis; anim = null; p?.() }
  } else if (!attendPlace) {
    plume.mouvoir(horloge)
    plume.poserPieds()
  }
  cam.image(dt)
  R.renderer.render(R.monde, R.camera)
})
if (MODE === 'jouer') dire('Touche une planche du râtelier.')

declare global { interface Window { essai: unknown } }
window.essai = {
  voir(x: number, vue: string) { if (geste) { tGeste = x; joue = false; geste.jouer(x) } if (vue && VUES[vue]) cam.poser(VUES[vue]); R.renderer.render(R.monde, R.camera) },
  camera(px: number, py: number, pz: number, tx: number, ty: number, tz: number) { R.cadrer([px, py, pz, tx, ty, tz]); R.renderer.render(R.monde, R.camera) },
  option() {},
  regler() {},
  choix: () => geste?.choix,
  prendre: (id: string) => prendre(id),
  poser: (fente: string) => { const f = attendPlace; attendPlace = null; return f?.(fente) },
  lire: (q: string) => lire(q),
  luFini: async () => { await lecture.revenir(); enCours = false },
  etat: () => ({ enCours, attend: !!attendPlace, posees: [...posees], quoi: $('#quoi').textContent }),
  vite: (k: number) => { vitesse = k },
}
