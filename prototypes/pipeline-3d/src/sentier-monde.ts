// Le monde du sentier du sommet (lot FD2, la montée de la fête), commun à la page d'essai (sentier.ts) et à la page jouable
// (lot JF2) : la montagne de l'île taillée d'un chemin, le torrent sous le pont de pierre, les sapins, les rochers et les
// plaques de neige, les trois panneaux, la cloche, et le brouillard (Crepuscule.brouiller, attendre.ts) avec ses nappes qui
// glissent. Rien ici ne connaît l'histoire : la page écrit les mots, choisit qui marche devant et où l'on va.
import { CanvasTexture, Color, Fog, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Sprite, SpriteMaterial, Vector3, type DirectionalLight, type Object3D } from 'three'
import { Crepuscule } from './attendre'
import { separerArbres, varier } from './arbres'
import { cheminDoux } from './chemins'
import { ajouter, lire, placer, type Decor, type Pose } from './decor'
import { nature } from './details'
import { coulerTout, Eau } from './eau'
import { ecrire } from './lire'
import { HaloLanterne } from './grande-lanterne'
import { bois } from './ile-relief'
import { hexton, ton } from './matieres'
import { bosquet, rochers, semer, surMaillage, terrain, touffes } from './relief'
import type { Rendu } from './rendu'
import type { Carrefour } from './sentier-place'
import { CHEMIN, DEMI, hauteur, ILE, LARGEUR_TORRENT, NIVEAU, PONT, REPLATS, sentier, sol, surLePont, teinte, terreBattue, TORRENT, torrent } from './sentier-relief'
import { SOMMET } from './riviere-relief'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import FICHIER from '../scene/sentier.decor.json'
import LIEU from '../scene/sentier.lieu.json'

export const DECOR = lire(FICHIER)
/** Jusqu'où l'on voit dans le brouillard (m) : le carrefour et le départ des chemins, pas ce qui vient après. */
const VOIT = 13
export type Planche = 'gauche' | 'milieu' | 'droite'
export const PLANCHES: Planche[] = ['gauche', 'milieu', 'droite']

export interface MondeSentier {
  T: Tableau
  poses: Pose[]
  M: (id: string) => Objet
  /** L'heure et le brouillard : `ciel.brouiller(k, duree)`, k de 0 (levé) à 1 (on voit le carrefour, pas plus loin). */
  ciel: Crepuscule
  /** Le sol où l'on pose le pied (le pont compris). */
  sol(x: number, z: number): number
  /** Écrit les trois mots d'un panneau, tous à la même taille ; null : planches vierges. */
  mots(ou: Carrefour, m: Record<Planche, string> | null): void
  /** Où se pose Chevrette, debout sur le panneau de ce carrefour (repère du décor), et son lacet. */
  perchoir(ou: Carrefour): { en: Vector3; lacet: number }
  /** Un coup de cloche : elle se balance et s'arrête seule. Le son est à la page. */
  sonner(): void
  /** Une mer de nuages sous le haut du chemin : le brouillard, vu de dessus. */
  nuages(oui: boolean): void
  image(t: number, dt: number): void
}

const h2 = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }
/** Une nappe de brume : une tache blanche aux bords fondus. */
function voile(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!, d = g.createRadialGradient(32, 32, 2, 32, 32, 32)
  d.addColorStop(0, 'rgba(255,255,255,0.9)'); d.addColorStop(0.5, 'rgba(255,255,255,0.4)'); d.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = d
  g.fillRect(0, 0, 64, 64)
  return new CanvasTexture(c)
}

/** `objets` : ce que la page apporte (la charrette, les caisses) ; les poser loin du sentier (z au-delà de 40), sinon rien ne pousse autour. */
export async function monterSentier(R: Rendu, res: Ressources, png: (c: string) => string, personnages: unknown[] = [], objets: Decor[] = []): Promise<MondeSentier> {
  R.monde.background = new Color('#C6E2F2')
  R.monde.fog = new Fog('#C6E2F2', 60, 420)
  R.camera.far = 900
  R.camera.updateProjectionMatrix()
  R.monde.traverse((o) => {
    const l = o as DirectionalLight
    if (l.isDirectionalLight && l.castShadow) {
      l.position.set(12, 26, 14)
      Object.assign(l.shadow.camera, { left: -19, right: 19, top: 22, bottom: -22, near: 1, far: 75 })
      l.shadow.camera.updateProjectionMatrix()
    }
  })
  const [px, pz] = REPLATS.rocher
  const def = ajouter({ nom: 'sentier', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [px, pz], lacet: Math.PI }, ...personnages], jeu: 0.002 } as unknown as DefTableau, [...DECOR, ...objets])
  const T = await Tableau.monter(def, res)
  const poses = placer(T, [...DECOR, ...objets])
  const M = (id: string) => { const o = T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
  for (const p of poses) if (p.d.terrain) { p.o.position.y += hauteur(...p.d.en); p.y = p.o.position.y }
  M('pont').position.y = PONT.y
  T.persos.get('plume')!.racine.position.y = sol(px, pz)
  await R.habiller(T, png)

  // ─── La montagne : fine autour du sentier, l'île au loin ───────────────────────────────────────
  const FIN = { x0: -16, x1: 20, z0: -30, z1: 28, pas: 0.4 }, MOYEN = { x0: -58, x1: 62, z0: -68, z1: 72, pas: 2, trou: [-16, 20, -30, 28] as [number, number, number, number] }
  const LARGE = { x0: -226, x1: 110, z0: -94, z1: 218, pas: 6, trou: [-58, 62, -68, 72] as [number, number, number, number] }
  R.monde.add(cheminDoux(terrain(hauteur, teinte, FIN), terreBattue, [ton('terre', 1.7), ton('terre', 2.2)], FIN), terrain(hauteur, teinte, MOYEN), terrain(hauteur, teinte, LARGE))
  const hMoyen = surMaillage(hauteur, MOYEN), hLarge = surMaillage(hauteur, LARGE)
  const mer = new Mesh(new PlaneGeometry(1800, 1800), new MeshStandardMaterial({ color: hexton('eau', 2.1), roughness: 0.35 }))
  mer.rotation.x = -Math.PI / 2
  mer.position.y = ILE.mer
  R.monde.add(mer)

  // ─── Le torrent : il sort des rochers, tombe de marche en marche, passe sous l'arche ───────────
  const eaux: Eau[] = [], P = TORRENT.map(([x, z], i) => new Vector3(x, NIVEAU[i], z))
  eaux.push(new Eau(P, { largeur: P.map((_, i) => LARGEUR_TORRENT * Math.min(1, 0.45 + i * 0.09)), vitesse: 1.1, motif: 0.6, couleur: hexton('eau', 2) }))
  for (let i = 1; i < P.length - 2; i += 2) if (P[i].y - P[i + 1].y > 0.3) eaux.push(new Eau([P[i], P[i].clone().lerp(P[i + 1], 0.5), P[i + 1]].map((p) => p.clone().setY(p.y + 0.02)), { genre: 'ecume', largeur: LARGEUR_TORRENT * 0.8, vitesse: 1.2, motif: 0.4 }))
  for (const e of eaux) R.monde.add(e.mesh)

  // ─── Ce qui pousse et ce qui traîne : partout pareil, sur le bon chemin comme sur les autres ─────
  const meubles = poses.filter((p) => !p.d.sur && !p.d.id?.startsWith('modele.')).map((p) => [...p.d.en, p.d.id === 'rocher' ? 2.4 : p.d.id === 'pont' ? 3.2 : p.d.id === 'portique' ? 2 : 1.2])
  const libre = (x: number, z: number, m: number) => sentier(x, z)[0] > DEMI + m && torrent(x, z)[0] > 0.6 + m && !surLePont(x, z, 0.8) && meubles.every(([a, b, r]) => Math.hypot(a - x, b - z) > r + m)
  const raide = (x: number, z: number) => Math.hypot(hauteur(x + 0.5, z) - hauteur(x - 0.5, z), hauteur(x, z + 0.5) - hauteur(x, z - 0.5))
  // entre l'œil et le carrefour : rien de haut
  const devant = (x: number, z: number) => Object.values(VUES).some(({ vue: [a, , b, c, , d] }) => {
    const l = (c - a) ** 2 + (d - b) ** 2, t = ((x - a) * (c - a) + (z - b) * (d - b)) / l
    return t > -0.4 && t < 1 && Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) < 1.2 + 2 * Math.max(0, t)
  })
  // du gros rocher, aucun sapin ne se voit : il dirait où est « le chemin des sapins » sans qu'on lise
  const loinDuRocher = (x: number, z: number) => Math.hypot(x - VUES.rocher.vue[0], z - VUES.rocher.vue[2]) > VOIT + 1.5
  const arbres = new Group()
  R.monde.add(arbres)
  const planter = (modele: Object3D, liste: [number, number][], e0: number, e1: number) => liste.forEach(([x, z], i) => {
    const c = modele.clone()
    c.visible = true
    c.position.set(x, hauteur(x, z) - 0.08 - 0.1 * raide(x, z), z)
    c.rotation.y = i * 2.4
    c.scale.setScalar(e0 + (((i * 37) % 10) / 10) * (e1 - e0))
    varier(c)
    arbres.add(c)
  })
  const T3 = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
  // « le chemin des sapins » : un petit bois, une fois passé le tournant ; ailleurs, quelques sapins épars autour de tous les chemins
  const { x: bx, z: bz } = { x: CHEMIN[4][0], z: CHEMIN[4][1] }
  planter(M('modele.sapin').racine, semer(34, bx - 7, bx + 4, bz - 6, bz + 5, (x, z) => loinDuRocher(x, z) && libre(x, z, 0.35) && raide(x, z) < 3.4 && !devant(x, z), 4), 0.75, 1.25)
  planter(M('modele.sapin').racine, semer(22, -15, 19, -14, 27, (x, z) => loinDuRocher(x, z) && libre(x, z, 1) && raide(x, z) < 1.5 && !devant(x, z) && Math.hypot(x - bx, z - bz) > 6, 9), 0.6, 1.1)
  M('modele.sapin').racine.visible = false
  R.monde.add(rochers([
    ...T3(semer(95, -15, 19, -29, 27, (x, z) => libre(x, z, 0.6) && !devant(x, z), 12), (i) => 0.25 + (i % 5) * 0.16),
    ...T3(semer(60, -14, 18, -28, 26, (x, z) => { const d = sentier(x, z)[0]; return d > DEMI - 0.05 && d < DEMI + 0.35 && !surLePont(x, z, 0.8) && meubles.every(([a, b]) => Math.hypot(a - x, b - z) > 1) }, 13), (i) => 0.06 + (i % 4) * 0.025),
    ...T3(semer(50, 2, 12, -7, 26, (x, z) => { const d = torrent(x, z)[0]; return d > 0.35 && d < 0.95 && !surLePont(x, z, 0.1) }, 14), (i) => 0.12 + (i % 4) * 0.06),
    [5.7, -6.6, 0.9], [6.5, -5.9, 0.6], [4.9, -5.6, 0.55],                                           // les rochers d'où sort le torrent
  ], hauteur, hexton('pierre', 2)))
  R.monde.add(nature({
    arbustes: T3(semer(70, -15, 19, -14, 27, (x, z) => libre(x, z, 0.3) && raide(x, z) < 1.3 && !devant(x, z), 21), (i) => 0.35 + (i % 5) * 0.08),
    amas: T3(semer(60, -15, 19, -29, 27, (x, z) => libre(x, z, 0.3) && !devant(x, z), 22), (i) => 0.35 + (i % 5) * 0.12),
    bois: T3(semer(9, -14, 18, -8, 26, (x, z) => libre(x, z, 0.5) && raide(x, z) < 0.6, 23), () => 0.8),
    fleurettes: T3(semer(60, -14, 18, -10, 26, (x, z) => libre(x, z, 0.1) && raide(x, z) < 1, 24), (i) => 0.8 + (i % 4) * 0.12),
  }, hauteur))
  R.monde.add(touffes(T3(semer(650, -15, 19, -22, 27, (x, z) => libre(x, z, 0.05) && raide(x, z) < 1.4, 25), (i) => 0.6 + (i % 5) * 0.13), hauteur, [hexton('herbe', 1.5), hexton('herbe', 1.9), hexton('herbe', 1.2)]))
  // au loin (brouillard levé) : les bois de l'île, en bas
  R.monde.add(bosquet(semer(700, -220, 105, -60, 210, (x, z) => { const y = hauteur(x, z); return y < -16 && y > ILE.mer + 3 && bois(...ILE.versIle(x, z)) > 0.25 + 0.7 * h2(x, z) }, 31).map(([x, z], i) => [x, z, 1.6 + (i % 7) * 0.2]), (x, z) => (x > -58 && x < 62 && z < 72 ? hMoyen(x, z) : hLarge(x, z)), hexton('sapin', 1.6)))
  separerArbres(arbres)

  // ─── La Grande Lanterne, tout en haut (on ne la voit que brouillard levé) ───────────────────────
  const lanterne = M('lanterne')
  { const [x, z] = ILE.depuisIle(SOMMET.x, SOMMET.z); lanterne.position.set(x, hMoyen(x, z) - 0.3, z) }
  const halo = new HaloLanterne(lanterne, 5)
  R.monde.add(halo.halo, halo.feu)

  // ─── Le brouillard : la brume du ciel, et des nappes qui glissent au ras du sol ────────────────
  const ciel = new Crepuscule(R, { brouillard: [4, VOIT] })
  const tache = voile(), nappes: { s: Sprite; x: number; z: number; v: number }[] = []
  for (const [x, z] of semer(30, -14, 18, -26, 26, (x, z) => sentier(x, z)[0] > 1.2 && !devant(x, z), 41)) {
    const s = new Sprite(new SpriteMaterial({ map: tache, transparent: true, depthWrite: false, opacity: 0, fog: false }))
    const l = 5 + h2(x, z) * 4
    s.scale.set(l, l * 0.3, 1)
    s.position.set(x, hauteur(x, z) + 0.7 + h2(z, x) * 0.6, z)
    R.monde.add(s)
    nappes.push({ s, x, z, v: 0.5 + h2(x, 3) })
  }

  // Vus de dessus : les mêmes nappes, serrées, à plat autour de la montagne, sous les derniers lacets.
  const mousse = new Group()
  mousse.visible = false
  R.monde.add(mousse)
  for (const [x, z] of semer(150, -60, 95, -75, 95, (x, z) => hauteur(x, z) < 15, 43)) {
    const s = new Sprite(new SpriteMaterial({ map: tache, transparent: true, depthWrite: false, opacity: 0.85, fog: false, color: '#FFFFFF' }))
    const l = 22 + h2(x, z) * 16
    s.scale.set(l, l * 0.32, 1)
    s.position.set(x, 13 + h2(z, x) * 3, z)
    mousse.add(s)
  }

  const cloche = M('cloche').racine
  let elan = 0, phase = 0
  const ecrits = new Map<Carrefour, Mesh[]>()
  return {
    T, poses, M, ciel, sol,
    mots(ou, m) {
      for (const e of ecrits.get(ou) ?? []) e.removeFromParent()
      ecrits.set(ou, m ? PLANCHES.map((p) => ecrire(R.renderer, M(`panneau.${ou}`), p, m[p], { matiere: 'bois', ecriture: 'imprimerie' }, 1, Object.values(m))) : [])
    },
    perchoir(ou) {
      const o = M(`panneau.${ou}`), p = (o.fiche.places as Record<string, { en: [number, number]; lacet: number; y?: number }>).chevrette
      o.racine.updateMatrixWorld(true)
      return { en: new Vector3(p.en[0], p.y ?? 0, p.en[1]).applyMatrix4(o.racine.matrixWorld), lacet: o.racine.rotation.y + p.lacet }
    },
    nuages(oui) { mousse.visible = oui },
    sonner() { elan = Math.min(1, elan + 0.6) },
    image(t, dt) {
      coulerTout(eaux, t)
      halo.image(t)
      ciel.image(dt)
      phase += dt * 4.2
      elan *= Math.exp(-dt * 0.55)
      cloche.rotation.x = Math.sin(phase) * 0.4 * elan
      for (const { s, x, z, v } of nappes) {
        s.position.x = x + Math.sin(t * 0.11 * v + z) * 1.8
        s.material.opacity = 0.42 * ciel.brume * (0.75 + 0.25 * Math.sin(t * 0.3 * v + x))
        s.material.color.copy(R.monde.background as Color)
      }
    },
  }
}

/** Les cadrages des trois carrefours : la caméra ne bouge pas (règle du 23/12). */
export const VUES = Object.fromEntries(Object.entries(LIEU.carrefours).map(([k, c]) => [k, { vue: c.vue, fov: c.fov }])) as Record<Carrefour, { vue: number[]; fov: number }>
