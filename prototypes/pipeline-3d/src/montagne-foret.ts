// La forêt des Murmures, PILOTÉE par la page de la montée (montagne.html, lot JLM, 22/12). Le monde : murmures-monde.ts
// (lot MF). Ce que le moteur y fait (montagne.ts, lot MM) : la montée en lacets, la flûte qui se tait, Pépin qui
// file dans le tronc creux, le papier bleu tombé sur le sentier (le poème, lu avec Plume), le tronc
// qu'on touche pour rien (une farce : Pépin refile). Sorties : la lisière en bas, l'alpage en haut.
// Pépin le hérisson (look validé par Jérémie le 22/12) : il joue de la flûte à côté du tronc, voit Plume, se met en
// boule, risque un œil, puis file se cacher dans le tronc creux (place « pepin.cache »).
import { musiqueIci } from './ambiance'
import andika from '../../../node_modules/@fontsource/andika/files/andika-latin-400-normal.woff2?inline'
import { Vector3 } from 'three'
import { Camera } from './camera'
import { LieuPilote, placeDe, type Place } from './lieu-pilote'
import { ecrire } from './lire'
import { CHEMIN, distLigne, aLaPosition, ILE } from './murmures-relief'
import { monterMurmures, YEUX } from './murmures-monde'
import { jalonner, type DeclLieu } from './navigation'
import { octets, rendu } from './rendu'
import type { Ressources } from './tableau'
import { Sautiller, VIF, Vivant, vivre } from './vie'
import LIEU from '../scene/murmures.lieu.json'
import './page.css'
import './gestes-pont.css'

const GLB = import.meta.glob(['../modele/{plume,pepin}/{plume,pepin}.glb', '../modele/objets/{murmures_*,halte_lanterne,lisiere_chene,arbre_sapin,village_arbre,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_souche,place_papillon}.glb'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const PNG = import.meta.glob(['../modele/{plume,pepin}/{plume,pepin}.png', '../modele/objets/{murmures_*,halte_lanterne,lisiere_chene,arbre_sapin,village_arbre,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_souche,place_papillon}.png'], { query: '?inline', import: 'default', eager: true }) as Record<string, string>
const FICHES = import.meta.glob(['../modele/{plume,pepin}/{plume,pepin}.json', '../modele/objets/{murmures_*,halte_lanterne,lisiere_chene,arbre_sapin,village_arbre,hutte_bouleau,hutte_fougere,hutte_buisson,hutte_souche,place_papillon}.json'], { import: 'default', eager: true }) as Record<string, unknown>
const res: Ressources = { glb: async (c) => octets(GLB['../modele/' + c]), fiche: async (c) => FICHES['../modele/' + c] }
const f = new FontFace('Andika', octets(andika))
await f.load()
;(document.fonts as unknown as { add(f: FontFace): void }).add(f)

const R = rendu(document.querySelector<HTMLCanvasElement>('#vue')!, true)
const cam = new Camera(R)
R.camera.fov = 55
R.camera.updateProjectionMatrix()
const W = await monterMurmures(R, res, (c) => PNG['../modele/' + c], [{ id: 'pepin', modele: 'pepin', en: [-0.25, -1.4], lacet: 0 }])
const { M } = W
const plume = W.T.persos.get('plume')!
const tronc = M('tronc'), poeme = M('poeme')

/** Sur le sentier, au plus près d'un point (Plume s'y arrête, tournée vers lui) ; `recul` en segments du sentier. */
function surLeSentier(p: Vector3, recul = 0): Place {
  const [, s] = distLigne(p.x, p.z, CHEMIN)
  const [x, z] = aLaPosition(CHEMIN, s + recul)
  return [x, z, Math.atan2(p.x - x, p.z - z)]
}
const PLACES = { poeme: surLeSentier(poeme.position, 0.12), tronc: surLeSentier(tronc.position, -0.04) }
const y = W.sol
const t0 = tronc.position, p0 = poeme.position
const VUES: Record<string, number[]> = {
  large: (LIEU as unknown as DeclLieu).vue,
  // Quand l'enfant peut toucher (critique CR5) : le tronc, le papier, le sentier qui descend et celui qui monte.
  jeu: [2.2, 6.6, 9.5, -0.9, 3.2, -6],
  bas: [1.2, y(1.5, 13) + 1.7, 15.5, 0.5, y(0, 3) + 1.2, 2],
  tronc: [t0.x - 3.4, t0.y + 1.5, t0.z + 1.9, t0.x + 0.3, t0.y + 0.4, t0.z],
  pepin: [t0.x - 2.5, t0.y + 1.0, t0.z + 3.6, t0.x - 0.75, t0.y + 0.35, t0.z + 0.95],
  poeme: [p0.x - 1.6, p0.y + 1.3, p0.z + 1.8, p0.x, p0.y + 0.2, p0.z],
  lac: [YEUX.lacet.x, YEUX.lacet.y + 0.2, YEUX.lacet.z, ILE.x, -27, ILE.z],
  haut: [5.2, y(4.2, -24.8) + 1.9, -23.6, 15.5, y(10.5, -29.6) + 1.4, -36],
}

// ─── Pépin ───
const pepin = W.T.persos.get('pepin')!
pepin.racine.visible = false
const viePepin = new Vivant(pepin, { graine: 31, repertoire: [] })
const cache = placeDe(tronc, 'pepin.cache')
const dedans = new Vector3(tronc.position.x - cache[0], 0, tronc.position.z - cache[1]).normalize()
/** Devant la bouche du tronc, au sol ; et derrière elle, dans le noir, à la hauteur du bas de la bouche (0,14 m). */
const seuil = new Vector3(cache[0], 0, cache[1]).addScaledVector(dedans, -0.3)
seuil.y = y(seuil.x, seuil.z)
const fond = new Vector3(cache[0], (cache.y ?? tronc.position.y) + 0.14, cache[1]).addScaledVector(dedans, 0.75)
/** Où il joue de la flûte quand Plume le surprend. */
const JOUE = new Vector3(cache[0] + 2.2, y(cache[0] + 2.2, cache[1] + 1.4), cache[1] + 1.4)
const FOUGERES = new Vector3(cache[0] + 1.5, y(cache[0] + 1.5, cache[1] + 0.7), cache[1] + 0.7)
let lacetPepin = 0
/** Ce qu'il joue (un geste, de l'instant `de` à `a` en secondes) et où il va. */
let joue: { nom: string; de: number; a: number; t: number; fin: () => void } | null = null
let trajet: { s: Sautiller; t: number; fin: () => void } | null = null
let glisse: { de: Vector3; a: Vector3; d: number; t: number; fin: () => void } | null = null
/** Le geste reste sur sa dernière image jusqu'au suivant (en boule, il y reste). */
const geste = (nom: string, de: number, a: number) => new Promise<void>((fin) => (joue = { nom, de, a, t: 0, fin }))
const courir = (vers: Vector3) => new Promise<void>((fin) => {
  joue = null
  const pts = jalonner([pepin.racine.position.clone(), vers.clone()], 0.3).map((p) => p.setY(y(p.x, p.z)))
  trajet = { s: new Sautiller(pts, VIF, 0), t: 0, fin }
})
/** Le bond, en boule, pour entrer dans le tronc ou en sortir. */
const bondir = (de: Vector3, a: Vector3, d: number) => new Promise<void>((fin) => (glisse = { de, a, d, t: 0, fin }))
/** Se mettre en boule : 0 à 0,5 s du geste « cacher » ; l'œil : 1,7 à 3,2 s (mouvements.py). */
const enBoule = () => geste('cacher', 0, 0.5)
async function rentrer(): Promise<void> {
  await courir(seuil)
  lacetPepin = Math.atan2(dedans.x, dedans.z)
  await enBoule()
  await bondir(seuil, fond, 0.5)
  pepin.racine.visible = false
  joue = null
}
/** Pépin file : surpris à la flûte, il se cache dans le tronc ; ou (la farce) il en sort et y revient. */
async function filer(depuisLeTronc = false): Promise<void> {
  const versPlume = (p: Vector3) => Math.atan2(plume.racine.position.x - p.x, plume.racine.position.z - p.z)
  pepin.racine.visible = true
  if (depuisLeTronc) {
    lacetPepin = Math.atan2(-dedans.x, -dedans.z)
    void geste('cacher', 0.5, 0.5)
    await bondir(fond, seuil, 0.6)
    await geste('cacher', 1.6, 2.6)
    await courir(FOUGERES)
    lacetPepin = versPlume(FOUGERES)
    await geste('cacher', 0, 2.6)
  } else {
    pepin.racine.position.copy(JOUE)
    lacetPepin = versPlume(JOUE)
    await geste('flute', 0.6, 3.0)
    musiqueIci(null, 0, 0.12)            // il a vu Plume : la flûte s'arrête net
    await geste('cacher', 0, 2.7)
  }
  await rentrer()
}
function imagePepin(t: number, dt: number): void {
  if (!pepin.racine.visible) return
  let saut = 0
  if (joue) {
    joue.t += dt
    if (joue.t >= joue.a - joue.de) { const f = joue.fin; joue.fin = () => {}; f() }
  }
  if (trajet) {
    trajet.t += dt
    const a = trajet.s.a(trajet.t)
    pepin.racine.position.copy(a.pos)
    lacetPepin = a.lacet
    saut = a.accroupi
    if (a.fini) { const f = trajet.fin; trajet = null; f() }
  }
  if (glisse) {
    glisse.t += dt
    const k = Math.min(1, glisse.t / glisse.d)
    pepin.racine.position.lerpVectors(glisse.de, glisse.a, k)
    pepin.racine.position.y += 0.4 * k * (1 - k)          // un petit bond : par-dessus le bourrelet de la bouche
    if (k >= 1) { const f = glisse.fin; glisse = null; f() }
  }
  pepin.racine.rotation.y = lacetPepin
  pepin.racine.updateMatrixWorld(true)
  vivre(pepin, viePepin, {
    t, regard: plume.versMonde(plume.position('head')), ecoute: true, humeur: { content: 0.3 },
    plus: [...(joue ? [{ nom: joue.nom, t: Math.min(joue.a, joue.de + joue.t) }] : []), ...(saut ? [{ nom: 'accroupir', u: saut }] : [])],
  })
  viePepin.image(dt)
}

const L = new LieuPilote({
  R, cam, plume, lieu: LIEU as unknown as DeclLieu, sol: W.sol, M: (id) => W.T.meubles.get(id) ?? W.T.objets.get(id),
  vues: VUES,
  choses: {
    'papier-bleu': { objets: ['poeme#papier', 'poeme'], place: PLACES.poeme },
    'tronc-creux': { objets: ['tronc#creux'], place: PLACES.tronc },
  },
  image(t, dt) {
    W.image(t, dt)
    imagePepin(t, dt)
  },
})
cam.poser(VUES.bas)
L.poser(LIEU.plume as Place)
L.demarrer()

let poemeEcrit = false
L.piloter({
  regler(e) {
    W.habitee(true)
    W.voieB(e.voie === 'B')
    if (typeof e.poeme === 'string' && !poemeEcrit) { ecrire(R.renderer, poeme, 'texte', e.poeme, { matiere: 'pierre', ecriture: 'imprimerie' }, 4); poemeEcrit = true }
    poeme.racine.visible = !e.poemeRamasse
  },
  async arriver(depuis) {
    // D'en haut (l'alpage) ou d'en bas (la lisière : aussi quand on vient de la halte par le bouton).
    const haut = depuis === 'montagne.alpage'
    void L.voir(haut ? 'haut' : 'bas', 0.1)
    await L.arriver(haut ? 'montagne.alpage' : 'foret.lisiere')
  },
  async temps(montre) {
    if (montre.startsWith('un sentier en lacets')) { void L.voir('large', 2.4); await L.allerA(PLACES.tronc); }
    else if (montre.startsWith('une petite flûte')) { await L.voir('tronc', 1.6); await L.attendre(1.6) }
    else if (montre.startsWith('une boule à piquants file')) { void L.voir('pepin', 1.0); await filer(); await L.voir('tronc', 1.0) }
    else if (montre.startsWith('une boule à piquants roule hors du tronc')) { void L.voir('pepin', 1.0); await filer(true); await L.voir('large', 1.4) }
    else if (montre.startsWith('entre les arbres, on voit l’île')) { await L.voir('lac', 2.0); await L.attendre(2.0); await L.voir('tronc', 1.6) }
    else if (montre.startsWith('par terre, sur le sentier, un papier bleu')) { await L.voir('poeme', 1.6); await L.attendre(1.0) }
    else if (montre.startsWith('Plume plie le papier bleu')) { void L.vies.get(plume)!.jouer('pencher'); await L.attendre(0.8); poeme.racine.visible = false; await L.attendre(0.6); void L.voir('large', 1.6) }
    else await L.attendre(1.2)
  },
  async lire(sur, texte) {
    if (sur === 'papier-bleu') { void L.vies.get(plume)!.jouer('pencher'); await L.lire(poeme, 'texte', texte, { matiere: 'papier', ecriture: 'imprimerie' }) }
  },
  /** Le moteur a ouvert des choses : la vue `jeu` les montre toutes (sentier, tronc, papier). */
  async toucher(ids) { void L.voir(ids.includes('papier-bleu') ? 'tronc' : 'jeu', 1.4); return L.toucher(ids) },
  etat: () => ({ ouverts: L.ouverts, pret: L.pret, pepin: pepin.racine.visible, poeme: poeme.racine.visible, lecture: L.enTrainDeLire }),
  figer: () => R.renderer.setAnimationLoop(null),
})
