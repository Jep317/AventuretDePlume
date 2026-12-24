// Le monde de la forêt des Murmures (lot MF du chapitre « Là-haut », 22/12), commun au décor d'essai (murmures.ts) et à
// la page jouable de la montée (lot JLM) : ciel, terrain, le ruisseau en vasques et petites cascades, le lac du barrage
// au loin, les grands arbres, le sous-bois (fougères, buissons, bois mort, cailloux), la Grande Lanterne au fond. Rien
// ici ne connaît l'histoire ni les boutons d'une page : la page dit seulement les états (`habitee`, `voieB`).
import { Color, Fog, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3, type DirectionalLight, type Object3D } from 'three'
import { BalancoireMonte } from './balancoire-monte'
import { cheminDoux } from './chemins'
import { ajouter, animer, lire, placer, type Pose } from './decor'
import { nature } from './details'
import { Eau, coulerTout } from './eau'
import { lueurGrandeLanterne } from './grande-lanterne'
import { hexton, ton } from './matieres'
import { BUTTE, CHEMIN, JARDIN, LAC, LARGEUR_RUISSEAU, POINTS_RUISSEAU, RONDINS, solDesMurmures, SOMMET, VASQUES, rayonLac, distLigne, hautChemin, hauteur, sommet, surChemin, surBalancoire, surPiste, surAtelier, PANNEAU_ATELIER, terreBattue, surRuisseau, teinte, vueDuJardin } from './murmures-relief'
import { separerArbres, varier } from './arbres'
import { genePlanches } from './rondins'
import { bosquet, rochers, semer, surMaillage, terrain, touffes } from './relief'
import type { Rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import FICHIER from '../scene/murmures.decor.json'

export const DECOR = lire(FICHIER)
/** Les points de vue d'où l'on regarde loin (le décor garde ces lignes dégagées). */
export const YEUX = { large: new Vector3(3, 6.2, 19),
  bas: new Vector3(3, 6.2, 19),
  lacet: new Vector3(-6.2, 0, -18.2),       // le lacet de gauche, au-dessus du ravin (y : posé sur le sentier)
}

export interface MondeMurmures {
  T: Tableau
  poses: Pose[]
  M: (id: string) => Objet
  /** La cabane des écureuils est habitée (linge, panier, lumière) ou vide. */
  habitee(oui: boolean): void
  /** Voie B : l'île du lac et son vieux fanal se voient au loin. */
  voieB(oui: boolean): void
  /** La hauteur du sol (sentier compris) en un point. */
  sol(x: number, z: number): number
  /** La balançoire des écureuils : la page y fait monter Plume. */
  monte: BalancoireMonte
  image(t: number, dt: number): void
}

export async function monterMurmures(R: Rendu, res: Ressources, png: (c: string) => string, personnages: unknown[] = []): Promise<MondeMurmures> {
  // ─── Dehors : la lumière du matin à travers les arbres, le lointain dans la brume ───────────────
  R.monde.background = new Color('#CFE7F3')
  R.monde.fog = new Fog('#CFE7F3', 50, 420)
  R.camera.far = 900
  R.camera.updateProjectionMatrix()
  R.orbit.maxDistance = 70
  R.monde.traverse((o) => {
    const l = o as DirectionalLight
    if (l.isDirectionalLight && l.castShadow) {
      l.position.set(-8, 16, 6)
      Object.assign(l.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 60 })
      l.shadow.camera.updateProjectionMatrix()
    }
  })

  const def = ajouter({ nom: 'murmures', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [-4.6, -3.9], lacet: 1.2 }, ...personnages], jeu: 0.002 } as unknown as DefTableau, DECOR)
  const T = await Tableau.monter(def, res)
  const poses = placer(T, DECOR)
  const M = (id: string) => { const o = T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
  // Tout est posé sur le terrain ; la passerelle à la hauteur du sentier, l'île au niveau du lac.
  for (const p of poses) {
    if (p.d.sur) continue
    const [x, z] = p.d.en
    const base = p.d.id === 'passerelle' ? RONDINS.y : p.d.id === 'ile' ? LAC.y : hauteur(x, z)
    p.o.position.y += base
    if (p.d.id === 'passerelle') p.o.racine.rotation.set(0, RONDINS.lacet, RONDINS.pente, 'YXZ')
    p.y = p.o.position.y
  }
  await R.habiller(T, png)
  const plume = T.persos.get('plume')!
  plume.racine.position.y = hauteur(-4.6, -3.9)

  // ─── Le terrain, le lac, la mer au loin ─────────────────────────────────────────────────────────
  const FIN = { x0: -34, x1: 30, z0: -58, z1: 26, pas: 0.45 }
  const MOYEN = { x0: -150, x1: 60, z0: -120, z1: 70, pas: 1.6, trou: [-33, 29, -57, 25] as [number, number, number, number] }
  const LARGE = { x0: -380, x1: 340, z0: -360, z1: 260, pas: 5, trou: [-149, 59, -119, 69] as [number, number, number, number] }
  R.monde.add(cheminDoux(terrain(hauteur, (x, y, z, p, b) => teinte(x, y, z, p, b, false), FIN), terreBattue, [ton('terre', 1.9), ton('terre', 2.35)], FIN), terrain(hauteur, teinte, MOYEN), terrain(hauteur, teinte, LARGE))
  const hMoyen = surMaillage(hauteur, MOYEN), hLarge = surMaillage(hauteur, LARGE)
  const dessine = (x: number, z: number) => (x > -33 && x < 29 && z > -57 && z < 25 ? hauteur(x, z) : x > -149 && x < 59 && z > -119 && z < 69 ? hMoyen(x, z) : hLarge(x, z))
  const mer = new Mesh(new PlaneGeometry(1800, 1800), new MeshStandardMaterial({ color: '#4E9CC2', roughness: 0.35 }))
  mer.rotation.x = -Math.PI / 2
  mer.position.y = LAC.y - 14
  R.monde.add(mer)

  // ─── L'eau : le ruisseau en vasques et petites cascades, le lac au loin ─────────────────────────
  const eaux: Eau[] = []
  const P = (i: number, dy = 0.012) => { const p = POINTS_RUISSEAU[i]; return new Vector3(p.x, VASQUES.find((v) => i >= v.i0 && i <= v.i1)!.y + dy, p.z) }
  const marches: Vector3[] = []
  VASQUES.forEach((v, k) => {
    if (v.i1 > v.i0) eaux.push(new Eau(Array.from({ length: v.i1 - v.i0 + 1 }, (_, j) => P(v.i0 + j)), { largeur: LARGEUR_RUISSEAU + 0.1, vitesse: 0.35, motif: 0.6, couleur: '#4F93B4' }))
    const w = VASQUES[k + 1]
    if (!w) return
    // la marche : l'eau passe le bord de la vasque et tombe dans la suivante ; de l'écume au pied
    const a = P(v.i1), b = P(w.i0), dir = b.clone().sub(a).setY(0)
    const bord = a.clone().addScaledVector(dir, 0.35), pied = b.clone()
    const travers = new Vector3(-dir.z, 0, dir.x).normalize()
    if (a.y - b.y > 0.12) {
      eaux.push(new Eau([a, bord, bord.clone().setY((bord.y + pied.y) / 2).addScaledVector(dir, 0.15), pied], { genre: 'chute', largeur: LARGEUR_RUISSEAU * 0.7, travers, vitesse: 1.3, motif: 0.4 }))
      const apres = P(Math.min(w.i1, w.i0 + 4), 0.02)
      eaux.push(new Eau([pied.clone().setY(pied.y + 0.02), apres], { genre: 'ecume', largeur: LARGEUR_RUISSEAU * 0.85, vitesse: 0.6, motif: 0.35 }))
      marches.push(bord)
    } else eaux.push(new Eau([a, b], { largeur: LARGEUR_RUISSEAU + 0.1, vitesse: 0.35, motif: 0.6 }))
  })
  eaux.push(new Eau([new Vector3(LAC.x, LAC.y, LAC.z - LAC.r * 1.35), new Vector3(LAC.x, LAC.y, LAC.z + LAC.r * 1.35)], { largeur: 2.7 * LAC.r, vitesse: 0.04, motif: 3, couleur: '#4A8CAE' }))
  for (const e of eaux) R.monde.add(e.mesh)

  // ─── La Grande Lanterne au sommet, sa lueur faible ─────────────────────────────────────────────
  const lanterne = M('lanterne')
  { const h = sommet(SOMMET.x, SOMMET.z); lanterne.position.set(h.x, h.y - 0.6, h.z); poses.find((p) => p.d.id === 'lanterne')!.y = h.y - 0.6 }
  const { halo, feu, briller } = lueurGrandeLanterne(lanterne, 7)
  R.monde.add(halo, feu)

  // ─── Les vues à garder : la montagne au-dessus des arbres, le lac depuis le lacet de gauche ─────
  YEUX.lacet.y = hauteur(YEUX.lacet.x, YEUX.lacet.z) + 1.2
  const LIGNES: [Vector3, Vector3, number, number?][] = [          // de l'œil, vers quoi, l'angle dégagé, au moins (m)
    [YEUX.bas, lanterne.position, 0.07],
    [YEUX.lacet, new Vector3(LAC.x + 6, LAC.y, LAC.z - 4), 0.16],
    [YEUX.lacet, new Vector3(BUTTE.x, 0, BUTTE.z), 0.12],
    [YEUX.bas, new Vector3(BUTTE.x, hauteur(BUTTE.x, BUTTE.z) + 6, BUTTE.z), 0.05],     // la cabane, aperçue d'en bas
    [YEUX.large, new Vector3(17.6, hauteur(17.6, -39), -39), 0.07, 3.4],     // la sortie vers l'alpage, qu'on touche depuis la vue large
  ]
  /** Un arbre en (x, z) de hauteur h cache-t-il une des vues ? */
  const cache = (x: number, z: number, h: number) => LIGNES.some(([o, c, ang, min = 1.2]) => {
    const dx = c.x - o.x, dz = c.z - o.z, L = Math.hypot(dx, dz)
    const t = ((x - o.x) * dx + (z - o.z) * dz) / (L * L)
    if (t < 0.02 || t > 0.97) return false
    const ecart = Math.abs((x - o.x) * dz - (z - o.z) * dx) / L
    if (ecart > Math.max(min, t * L * ang)) return false
    const yl = o.y + (c.y - o.y) * t
    return hauteur(x, z) + h > yl - 0.5
  })

  // ─── Les arbres ────────────────────────────────────────────────────────────────────────────────
  /** Le cœur des lacets : on y voit le sentier, pas de grand arbre (seulement des jeunes et des buissons). */
  const lacets = (x: number, z: number) => x > -8.5 && x < 7 && z > -27 && z < 8
  const pente = (x: number, z: number) => Math.hypot(hauteur(x + 0.5, z) - hauteur(x - 0.5, z), hauteur(x, z + 0.5) - hauteur(x, z - 0.5))
  /** Devant la bouche du tronc creux : là où Pépin court (montagne-foret.ts), rien ne pousse. */
  const courPepin = (x: number, z: number) => Math.hypot(x + 1.4, z + 2.0) < 1.6
  const libre = (x: number, z: number, m: number) =>
    !surChemin(x, z, m) && !surRuisseau(x, z, m + 0.4) && Math.hypot(x - BUTTE.x, z - BUTTE.z) > 3.5 && !courPepin(x, z) && Math.hypot(x - LAC.x, z - LAC.z) > rayonLac(x, z) + 3
  /** Devant la caméra d'en bas : rien de haut. */
  const devant = (x: number, z: number) => z > 8 && Math.abs(x - 2) < 9
  /** Le panneau de l'atelier, au bord du sentier. */
  const pres = (x: number, z: number) => Math.hypot(x - PANNEAU_ATELIER[0], z - PANNEAU_ATELIER[1] - 0.6) < 1.1
  const arbres = new Group()
  R.monde.add(arbres)
  function planter(modele: Object3D, liste: [number, number][], e0: number, e1: number, h: (x: number, z: number) => number = hauteur, h1 = 0): void {
    liste.forEach(([x, z], i) => {
      if (vueDuJardin(x, z) || surPiste(x, z) || surAtelier(x, z) || pres(x, z) || (h === hauteur && surBalancoire(x, z, h1, 3.8))) return                       // le vieux jardin, la piste, l'atelier restent à découvert (sans changer le reste du semis)
      const c = modele.clone()
      c.visible = true
      c.position.set(x, h(x, z) - 0.08, z)
      c.rotation.y = i * 2.4
      c.scale.setScalar(e0 + (((i * 37) % 10) / 10) * (e1 - e0))
      varier(c)
      arbres.add(c)
    })
  }
  const grand = (x: number, z: number) => libre(x, z, 1.6) && !lacets(x, z) && !devant(x, z) && !cache(x, z, 11)
  planter(M('modele.grand').racine, semer(46, -34, 30, -58, 14, grand, 61), 0.85, 1.25, hauteur, 1.6)
  planter(M('modele.chene').racine, semer(16, -34, 30, -58, 14, grand, 62), 1.0, 1.3, hauteur, 1.6)
  planter(M('modele.sapin').racine, semer(70, -34, 30, -58, 22, (x, z) => libre(x, z, 1.4) && !lacets(x, z) && !devant(x, z) && !cache(x, z, 8), 63), 1.6, 2.6, hauteur, 1)
  planter(M('modele.bouleau').racine, semer(14, -30, 26, -50, 12, (x, z) => libre(x, z, 1.2) && !devant(x, z) && !cache(x, z, 6) && (!lacets(x, z) || x < -6), 64), 0.9, 1.3)
  // plus loin, sur les pentes autour : des arbres plus simples, puis la forêt lointaine
  planter(M('modele.sapin').racine, semer(120, -150, 60, -120, 70, (x, z) => (x < -34 || x > 30 || z < -58 || z > 26) && dessine(x, z) > LAC.y + 1 && libre(x, z, 1) && !cache(x, z, 7), 65), 1.4, 2.2, hMoyen)
  R.monde.add(bosquet(semer(1100, -380, 340, -360, 260, (x, z) => { const y = dessine(x, z); return y > LAC.y + 1 && y < 46 && (x < -150 || x > 60 || z < -120 || z > 70) && !cache(x, z, 5) }, 66).map(([x, z], i) => [x, z, 1.8 + (i % 7) * 0.3]), hLarge, hexton('sapin', 1.5)))
  // le sous-bois le long du sentier (bas : on voit le sentier au-dessus ; les jeunes arbres sont ceux de details.ts)
  const sousBois = (x: number, z: number, m = 0.9) => libre(x, z, m) && pente(x, z) < 1.1
  planter(M('modele.fougere').racine, semer(130, -16, 16, -40, 12, (x, z) => sousBois(x, z, 0.5) && distLigne(x, z, CHEMIN)[0] < 4.5, 68), 0.8, 1.5)
  planter(M('modele.buisson').racine, semer(26, -16, 16, -40, 10, (x, z) => sousBois(x, z, 0.8) && !devant(x, z), 69), 0.7, 1.1)
  planter(M('modele.souche').racine, [[-8.6, -2.6], [6.4, -12.8], [-7.8, -20.6], [2.6, 1.6]], 0.7, 0.85)
  for (const id of ['modele.grand', 'modele.chene', 'modele.sapin', 'modele.bouleau', 'modele.fougere', 'modele.buisson', 'modele.souche', 'pepin.souche', 'pepin.papier', 'pepin.plume']) M(id).racine.visible = false      // (les trois derniers : la page les montre quand Pépin signe)

  const monte = new BalancoireMonte(hauteur)
  R.monde.add(monte.groupe)

  // ─── Rochers, cailloux, détails de forme (src/details.ts) ──────────────────────────────────────
  const T3 = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i): [number, number, number] => [x, z, f(i)]).filter(([x, z]) => Math.hypot(x - JARDIN.x, z - JARDIN.z) > 4.2 && !surPiste(x, z) && !surBalancoire(x, z) && !surAtelier(x, z, false) && !pres(x, z))
  // de gros rochers moussus de part et d'autre de chaque marche du ruisseau, et quelques-uns dans la pente
  const pierres: [number, number, number][] = []
  marches.forEach((m, i) => {
    const k = POINTS_RUISSEAU.reduce((b, p, j) => (Math.hypot(p.x - m.x, p.z - m.z) < Math.hypot(POINTS_RUISSEAU[b].x - m.x, POINTS_RUISSEAU[b].z - m.z) ? j : b), 0)
    const a = POINTS_RUISSEAU[Math.max(0, k - 1)], b = POINTS_RUISSEAU[Math.min(POINTS_RUISSEAU.length - 1, k + 1)]
    const tx = -(b.z - a.z), tz = b.x - a.x, L = Math.hypot(tx, tz) || 1
    // pas toujours deux, pas toujours pareils : une marche sur trois n'a qu'un rocher, les tailles et les écarts varient
    const cotes = i % 3 === 1 ? [i % 2 ? 1 : -1] : [-1, 1]
    for (const s of cotes) {
      const e = LARGEUR_RUISSEAU / 2 + 0.35 + ((i * 7 + (s > 0 ? 3 : 0)) % 5) * 0.08, g = ((i * 5) % 4 - 1.5) * 0.15
      pierres.push([m.x + (s * tx / L) * e + g * (b.x - a.x) / L, m.z + (s * tz / L) * e + g * (b.z - a.z) / L, 0.26 + ((i * 3 + (s > 0 ? 2 : 0)) % 5) * 0.07])
    }
  })
  pierres.push(...T3(semer(34, -30, 28, -56, 20, (x, z) => libre(x, z, 0.8) && !devant(x, z), 71), (i) => 0.35 + (i % 5) * 0.16))
  pierres.push([-12.6, -6.5, 0.9], [-14.2, -13.8, 1.1], [-12.8, -17.4, 0.7], [7.4, -18.5, 0.6], [12.9, -22.2, 0.8])
  R.monde.add(rochers(pierres.filter(([x, z, r]) => !genePlanches(RONDINS, x, z, r)), hauteur, hexton('pierre', 2.0)))
  R.monde.add(rochers(T3(semer(70, -10, 14, -44, 14, (x, z) => { const d = distLigne(x, z, CHEMIN)[0]; return d > 0.55 && d < 1.1 }, 72), (i) => 0.035 + (i % 4) * 0.015), hauteur, hexton('pierre', 2.3)))
  R.monde.add(rochers(T3(semer(120, -2, 18, -56, 20, (x, z) => surRuisseau(x, z, -0.05), 73), (i) => 0.05 + (i % 3) * 0.03), hauteur, hexton('pierre', 2.2)))
  const sol = (x: number, z: number) => libre(x, z, 0.5)
  R.monde.add(nature({
    arbustes: T3(semer(240, -30, 28, -56, 18, (x, z) => sol(x, z) && !devant(x, z) && !cache(x, z, 1.5), 81), (i) => 0.45 + (i % 6) * 0.12),
    amas: T3(semer(70, -30, 28, -56, 18, (x, z) => sol(x, z) && !devant(x, z), 82), (i) => 0.35 + (i % 5) * 0.14),
    arbrisseaux: T3(semer(60, -30, 28, -56, 14, (x, z) => sol(x, z) && !devant(x, z) && !surBalancoire(x, z, 0.4, 3.8) && !cache(x, z, 3), 83), (i) => 0.8 + (i % 5) * 0.15),
    bois: T3(semer(40, -26, 24, -50, 14, (x, z) => sol(x, z) && pente(x, z) < 0.5, 84), (i) => 0.8 + (i % 3) * 0.2),
    fleurettes: T3(semer(70, -20, 20, -50, 16, (x, z) => sol(x, z) && pente(x, z) < 0.8, 85), (i) => 0.7 + (i % 4) * 0.12),
  }, hauteur))
  // au premier plan, sur les côtés de la vue d'en bas : des buissons bas
  R.monde.add(nature({
    arbustes: T3(semer(50, -10, 14, 8, 22, (x, z) => sol(x, z) && Math.abs(x - 2 + (z - 14) * 0.03) > 2.6, 86), (i) => 0.35 + (i % 4) * 0.1),
    amas: T3(semer(20, -10, 14, 8, 22, (x, z) => sol(x, z) && Math.abs(x - 2) > 2, 87), (i) => 0.3 + (i % 3) * 0.1),
  }, hauteur))
  // les pentes lointaines (broussailles, éboulis), sur les triangles tels qu'ils sont dessinés
  const raide = (x: number, z: number) => Math.hypot(dessine(x + 1, z) - dessine(x - 1, z), dessine(x, z + 1) - dessine(x, z - 1)) / 2
  const loin = (x: number, z: number) => (x < -34 || x > 30 || z < -58) && dessine(x, z) > LAC.y + 1 && dessine(x, z) < 46 && Math.hypot(x - LAC.x, z - LAC.z) > rayonLac(x, z) + 3
  R.monde.add(nature({
    arbustes: T3(semer(600, -150, 60, -120, 70, (x, z) => loin(x, z) && raide(x, z) < 0.55, 91), (i) => 1.1 + (i % 5) * 0.25),
    amas: T3(semer(200, -150, 60, -120, 70, (x, z) => loin(x, z) && raide(x, z) > 0.3 && raide(x, z) < 0.7, 92), (i) => 1.3 + (i % 4) * 0.4),
    arbrisseaux: T3(semer(220, -150, 60, -120, 70, (x, z) => loin(x, z) && raide(x, z) < 0.45 && !cache(x, z, 4), 93), (i) => 1.2 + (i % 5) * 0.2),
  }, dessine))
  R.monde.add(touffes(T3(semer(900, -16, 16, -44, 20, (x, z) => sol(x, z) && pente(x, z) < 1.2, 94), (i) => 0.7 + (i % 5) * 0.15), hauteur, [hexton('herbe', 1.1), hexton('herbe', 1.5), hexton('herbe', 0.9), hexton('herbe', 1.8)]))
  separerArbres(R.monde)          // tout est planté : aucun arbre dans un autre

  // ─── Les états ─────────────────────────────────────────────────────────────────────────────────
  const vie = M('cabane.vie').racine, ile = M('ile').racine
  const papillons = poses.filter((p) => (p.d.id ?? '').startsWith('papillon.'))
  for (const p of papillons) p.y = hauteur(...p.d.en) + 0.6

  return {
    T, poses, M, monte,
    habitee(oui) { vie.visible = oui },
    voieB(oui) { ile.visible = oui },
    sol: solDesMurmures,
    image(t, dt) {
      monte.image(t, dt)
      animer(poses.filter((p) => !papillons.includes(p)), t)
      papillons.forEach((p, i) => {
        const [x, z] = p.d.en, a = t * 0.7 + i * 2.1
        p.o.position.set(x + Math.cos(a) * 0.6, p.y + Math.sin(t * 2.3 + i) * 0.12, z + Math.sin(a * 1.3) * 0.45)
        p.o.racine.rotation.set(0, -a - Math.PI / 2, 0)
        p.o.racine.scale.set(1, 1, 0.25 + 0.75 * Math.abs(Math.sin(t * 14 + i)))
      })
      coulerTout(eaux, t)
      briller(t)
    },
  }
}
