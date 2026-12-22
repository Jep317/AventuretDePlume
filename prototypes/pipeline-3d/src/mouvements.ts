// Le banc des mouvements (22/12, Jérémie : « je veux visualiser tout ça ») : un pré, un oiseau (Plume), une souris (Mila),
// une grande (Rosalie), un castor (Firmin). Chacun fait sa promenade en boucle ; « Avant » rejoue les petits sauts raides
// d'avant pour tout le monde, « Après » la marche et les sauts du corps entier (src/marche.ts). Hors de l'histoire.
// Lot 2 (22/12) : « Avant » éteint aussi le vol lié aux ailes, le buste qui accompagne la main et les demi-tours à petits
// pas (NATUREL) ; « Demi-tours » fait faire des allers-retours, « Prendre la pomme » fait tendre la main à chacun, et un
// bouton par personnage approche la caméra.
import { Color, Mesh, MeshStandardMaterial, PerspectiveCamera, CircleGeometry, SphereGeometry, Vector3 } from 'three'
import { avance, enRoute, type Trajet } from './envolee'
import { jalonner } from './navigation'
import { NOM_HEROS } from './heros'
import { NATUREL, type Cote, type Personnage } from './personnage'
import { rochers, semer, touffes } from './relief'
import { octets, rendu } from './rendu'
import { Tableau, type Ressources } from './tableau'
import { Sautiller, tourner, VIF, Vivant, vivre } from './vie'

const GLB = import.meta.glob('../modele/{plume,firmin,mila,rosalie}/*.glb', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob('../modele/{plume,firmin,mila,rosalie}/*.png', { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob('../modele/{plume,firmin,mila,rosalie}/*.json', { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
// Chacun sa promenade : des points [x, z] parcourus en boucle, avec un arrêt à chacun.
const QUI: Record<string, { nom: string; tour: [number, number][] }> = {
  plume: { nom: 'Plume', tour: [[-0.5, 1.3], [1.2, 1.5], [0.4, 0.4], [-1.3, 0.8]] },
  mila: { nom: 'Mila', tour: [[1.7, 0.3], [3.3, 0.9], [2.8, -1], [1.5, -0.8]] },
  rosalie: { nom: 'Rosalie', tour: [[-1.2, -1.6], [1, -2.2], [0.2, -3.4], [-2.2, -3]] },
  firmin: { nom: 'Firmin', tour: [[-1.9, 0.9], [-3.4, 0.4], [-2.9, -1.1], [-2, -0.5]] },
}

const canvas = document.querySelector<HTMLCanvasElement>('#vue')!
const R = rendu(canvas, true)
const cam = R.camera as PerspectiveCamera
R.monde.background = new Color('#BFE0EE')
R.orbit.enabled = false
const pre = new Mesh(new CircleGeometry(16, 64).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#8DB85C', roughness: 1 }))
pre.receiveShadow = true
R.monde.add(pre)
R.monde.add(touffes(semer(200, -8, 8, -9, -4.4, () => true, 3).map(([x, z], i) => [x, z, 0.5 + (i % 5) * 0.12]), () => 0))
R.monde.add(rochers(semer(12, -8, 8, -9, -5, () => true, 5).map(([x, z], i) => [x, z, 0.25 + (i % 4) * 0.1]), () => 0))

const tenue = async (q: string) => ((await res.fiche(`${q}/${q}.json`)) as { tenue?: string[] }).tenue ?? []
const T = await Tableau.monter({ nom: 'mouvements', meubles: [], objets: [], jeu: 0.002, personnages: await Promise.all(Object.entries(QUI).map(async ([id, q]) => ({ id, modele: id, porte: await tenue(id), en: q.tour[0], lacet: 0 }))) }, res)
await R.habiller(T, (c) => PNG['../modele/' + c])
const B = (id: string) => T.persos.get(id)!
const vies = new Map<Personnage, Vivant>(Object.keys(QUI).map((id, i) => [B(id), new Vivant(B(id), { graine: 5 + 6 * i, calme: 9 })]))

// ─── Les réglages de la page ───
let apres = true, vole = false, lent = false, allerRetour = false, prendre = false, suivi: string | null = null
const barre = document.querySelector('#qui')!
function bouton(texte: () => string, appuye: () => boolean, clic: () => void): void {
  const x = document.createElement('button')
  const peindre = () => { x.textContent = texte(); x.setAttribute('aria-pressed', String(appuye())) }
  x.onclick = () => { clic(); barre.querySelectorAll('button').forEach((y) => (y as HTMLButtonElement & { peindre?: () => void }).peindre?.()) }
  Object.assign(x, { peindre })
  peindre()
  barre.append(x)
}
const naturel = () => { NATUREL.buste = NATUREL.vol = NATUREL.demiTour = apres }
bouton(() => 'Avant', () => !apres, () => { apres = false; naturel() })
bouton(() => 'Après', () => apres, () => { apres = true; naturel() })
bouton(() => `${NOM_HEROS} vole`, () => vole, () => { vole = !vole })
bouton(() => 'Demi-tours', () => allerRetour, () => { allerRetour = !allerRetour; prendre = false })
bouton(() => 'Prendre la pomme', () => prendre, () => { prendre = !prendre; for (const e of etats.values()) e.geste = 0 })
bouton(() => 'Au ralenti', () => lent, () => { lent = !lent })
// La caméra : tout le monde, ou l'un d'eux de près (chaque appui passe au suivant).
const VUES: (string | null)[] = [null, ...Object.keys(QUI)]
bouton(() => (suivi ? `De près : ${suivi === 'plume' ? NOM_HEROS : QUI[suivi].nom}` : 'Vue : tous'), () => !!suivi, () => { suivi = VUES[(VUES.indexOf(suivi) + 1) % VUES.length] })

// ─── Les promenades ───
interface Etat { etape: number; pause: number; tr: { s: Trajet; t: number; neuf: boolean } | null; lacet: number; geste: number; fois: number }
const etats = new Map<string, Etat>(Object.keys(QUI).map((id) => [id, { etape: 0, pause: 0.6, tr: null, lacet: 0, geste: 0, fois: 0 }]))
function partir(id: string, e: Etat): void {
  const b = B(id), tour = QUI[id].tour
  // Demi-tours : des allers-retours entre deux points, pour repartir chaque fois dans son dos.
  e.etape = allerRetour ? (e.etape === 0 ? 2 : 0) : (e.etape + 1) % tour.length
  const pts = jalonner([b.racine.position.clone(), new Vector3(tour[e.etape][0], 0, tour[e.etape][1])], 0.4)
  // `#avant=sauts` : les petits sauts raides d'avant le lot 1, pour tout le monde.
  const s = apres || !VIEUX_SAUTS || (id === 'plume' && vole) ? enRoute(pts, b, vies.get(b)!, { vole: id === 'plume' && vole }) : new Sautiller(pts, VIF, 0.03)
  e.tr = { s, t: 0, neuf: apres }
}
const VIEUX_SAUTS = new URLSearchParams(location.hash.slice(1)).get('avant') === 'sauts'

// ─── Prendre la pomme : la main va la chercher (devant en bas, de côté, loin devant), la rapporte, et recommence ───
const POMMES = new Map<string, Mesh>(Object.keys(QUI).map((id) => {
  const m = new Mesh(new SphereGeometry(1, 20, 14), new MeshStandardMaterial({ color: '#D8402F', roughness: 0.55 }))
  m.castShadow = true
  m.visible = false
  R.monde.add(m)
  return [id, m]
}))
const lisse = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }
const OU: [number, number, number][] = [[0.25, -0.5, 0.82], [0.75, 0.25, 0.6], [0.1, 0.05, 1], [0.35, -0.8, 0.5]]
const CYCLE = 3.4
function tendre(id: string, e: Etat, dt: number): void {
  const b = B(id), pomme = POMMES.get(id)!
  e.geste += dt
  if (e.geste >= CYCLE) { e.geste -= CYCLE; e.fois++ }
  const c: Cote = e.fois % 2 ? 'R' : 'L', s = c === 'L' ? 1 : -1, br = b.fiche.bras[c]
  const d = (x: number[], y: number[]) => Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
  const L = d(br.epaule, br.coude) + d(br.coude, br.poignet), r = 0.11 * L + 0.012
  const o = OU[e.fois % OU.length], dir = new Vector3(s * o[0], o[1], o[2]).normalize()
  const cible = new Vector3(...br.epaule).addScaledVector(dir, 1.2 * L)
  // 0 à 1 s : la main y va ; jusqu'à 1,5 s : elle la tient ; jusqu'à 2,6 s : elle la rapporte devant elle.
  const t = e.geste, va = lisse(t / 1) * (1 - lisse((t - 1.5) / 1.1)), tenue = t > 1.15
  const libre = b.mainLibre(c)
  if (va > 0.001) {
    const paume = cible.clone().addScaledVector(dir, -r * 0.8)
    b.poserMain(c, libre.centre.clone().lerp(paume, va), libre.repere.clone().slerp(b.repereMain(dir, new Vector3(-s * 0.3, -1, 0.2)), va), libre.coude.clone().lerp(new Vector3(s * 0.7, -0.6, -0.3), va).normalize())
    b.racine.updateMatrixWorld(true)
  }
  pomme.visible = t < 2.6
  pomme.scale.setScalar(r)
  const main = b.paume(c)
  pomme.position.copy(b.versMonde(tenue ? main.centre.clone().addScaledVector(main.normale, r) : cible.clone()))
}

let horloge = 0, pres = false
const oeil = new Vector3(0, 2.2, 7.2), vise = new Vector3(0, 0.1, -0.6)
function image(dt: number): void {
  horloge += dt
  for (const [id, e] of etats) {
    const b = B(id), vie = vies.get(b)!
    let accroupi = 0
    if (e.tr) {
      e.tr.t += avance(e.tr.s, dt)
      const a = e.tr.s.a(e.tr.t)
      b.racine.position.copy(a.pos)
      e.lacet = a.lacet
      accroupi = a.accroupi
      if (a.fini) { e.pause = 1.1; e.tr = null }
    } else if (prendre) e.lacet = tourner(e.lacet, 0, dt, 5)          // face à nous, pour qu'on voie la main
    else if ((e.pause -= dt) <= 0) partir(id, e)
    b.racine.rotation.y = e.lacet
    b.racine.updateMatrixWorld(true)
    vie.image(dt)
    vivre(b, vie, { t: horloge, regard: e.tr ? b.versMonde(new Vector3(0, b.fiche.taille * 0.8, 3)) : cam.position, humeur: { content: 0.8 }, plus: accroupi > 0 ? [{ nom: 'accroupir', u: accroupi }] : [] })
    if (prendre && !e.tr) tendre(id, e, dt)
    else POMMES.get(id)!.visible = false
  }
  // De près : la caméra suit celui qu'on a choisi, seul dans l'image (les autres passeraient devant lui).
  for (const id of Object.keys(QUI)) { const v = !suivi || suivi === id; B(id).racine.visible = v; if (!v) POMMES.get(id)!.visible = false }
  if (suivi) {
    const b = B(suivi), p = b.racine.position, T = b.fiche.taille
    cam.position.set(p.x + 0.8 * T, 0.75 * T + 0.2, p.z + 2.4 * T + 0.5)
    cam.lookAt(p.x, 0.5 * T, p.z)
    return
  }
  const large = pres ? 1 : Math.max(1, 1.25 / cam.aspect)
  cam.position.copy(oeil).multiplyScalar(large)
  cam.lookAt(vise)
}
const taille = () => { R.renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() }
addEventListener('resize', taille)
taille()
let avant = performance.now()
const boucle = () => { const n = performance.now(); image(Math.min(0.1, (n - avant) / 1000) * (lent ? 0.3 : 1)); avant = n; R.renderer.render(R.monde, cam) }
R.renderer.setAnimationLoop(boucle)

declare global { interface Window { banc: unknown } }
window.banc = {
  figer: () => R.renderer.setAnimationLoop(null),
  regler: (o: { apres?: boolean; vole?: boolean; allerRetour?: boolean; prendre?: boolean; suivi?: string | null }) => { apres = o.apres ?? apres; vole = o.vole ?? vole; allerRetour = o.allerRetour ?? allerRetour; prendre = o.prendre ?? prendre; if (o.suivi !== undefined) suivi = o.suivi; naturel() },
  avancer: (s: number) => { for (let t = 0; t < s; t += 1 / 60) image(1 / 60); R.renderer.render(R.monde, cam) },
  cadrer: (id: string, d = 2.2, angle = 0.9) => { const b = B(id), p = b.racine.position, a = b.racine.rotation.y + angle; pres = true; oeil.set(p.x + d * Math.sin(a), 0.7, p.z + d * Math.cos(a)); vise.set(p.x, b.fiche.taille * 0.45, p.z) },
  manque: (id: string) => B(id).manque,
  os: (id: string, nom: string) => B(id).position(nom).toArray(),
  etat: (id: string) => { const e = etats.get(id)!; return { t: e.tr?.t ?? null, duree: e.tr?.s.duree ?? null, pause: e.pause, geste: e.geste, y: B(id).racine.position.y } },
}
