// Les deux lieux des grottes (lot RG, solution D du pont), ce que la page pose autour des meubles du décor
// (scene/grottes-entree.decor.json, scene/galerie.decor.json). La page de jeu (lot JD) les reprend tels quels :
//   - monterEntree : la colline, le ruisseau, la rivière en bas, le lointain ; la cloche qui sonne (`sonner`) ; le
//     rouleau de la corde-guide au crochet (`rouleau`) ;
//   - monterGalerie : le tunnel, la pénombre et la lumière qui accompagne Plume (src/penombre.ts) ; la corde-guide
//     (`derouler(k)`, 0 : absente, 1 : posée jusqu'à la sortie) et la tache violette près de la sortie (`tache`) ; le
//     jour de la sortie du haut, quelques cristaux tout au fond de la galerie de droite.
// Chaque lieu est un groupe : la page montre l'un ou l'autre (`entrer`), avec sa lumière.
import { separerArbres, varier } from './arbres'
import { CanvasTexture, CircleGeometry, SRGBColorSpace, Color, ConeGeometry, CylinderGeometry, Fog, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, PointLight, SphereGeometry, TorusGeometry, Vector2, Vector3, type Object3D } from 'three'
import { Eau } from './eau'
import { largeurEau, petitPont } from './ruisseau'
import { lireFarces, monterFarces, type Farces } from './farces'
import { Accompagne, Penombre } from './penombre'
import { nature as details } from './details'
import { cheminDoux } from './chemins'
import { hexton, ton } from './matieres'
import { blocLisse, bosquet, rochers, semer as semerPartout, surMaillage, terrain, touffes } from './relief'
import { BOUCHE_Z, CHEMIN, CHEMINS, NICHE, aZ, auSol, le_long, oeilQuiSuit, surParoi, RIVIERE_Y, RUISSEAU, SOMMET, SORTIE, cheminCorde, corde, galerie, hauteur, litRuisseau, dansLaGorge, pres, riviereX, teinte, terreBattue } from './grottes-relief'
import { monterSalleCristaux, type SalleCristaux } from './salle-cristaux'
import { passage, porteBois, type PorteBois } from './porte-bois'
import { OUVERTURE, monterSallePeinte, oeilDuBrasero, type SallePeinte } from './salle-peinte'
import type { Rendu } from './rendu'
import type { Objet } from './tableau'
import FICHIER_ENTREE from '../scene/grottes-entree.decor.json'
import { hasardEn } from './courbes'

const doucement = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

interface MondeEntree {
  groupe: Group
  /** Les farces au toucher de l'entrée (lot F4 ; déclarées dans scene/grottes-entree.decor.json) ; aucune dans la galerie (le noir). */
  farces: Farces
  /** Montre ce lieu (sa lumière, son ciel) ; `false` : le cache. */
  entrer(oui: boolean): void
  /** Tirer la corde vers le bas : 0 lâchée, 1 tirée à fond (elle suit en douceur). */
  tirer(k: number): void
  /** La cloche : elle se balance et le battant frappe, une fois par appel (la page compte les coups). */
  sonner(): void
  /** Le rouleau de la corde-guide pend au crochet (vrai) ou a été pris (faux). */
  rouleau(oui: boolean): void
  image(t: number, dt?: number): void
}

/** L'entrée : `M` un meuble du décor par son id ; tout ce qui est posé ici va dans le groupe rendu. */
export function monterEntree(R: Rendu, M: (id: string) => Objet): MondeEntree {
  /** Semer, mais rien dans la bouche : c'est un creux noir qu'on voit du dedans. */
  const semer: typeof semerPartout = (...a) => semerPartout(...a).filter(([x, z]) => !dansLaGorge(x, z))
  const groupe = new Group()
  groupe.name = 'grottes.entree'
  const FIN = { x0: -36, x1: 40, z0: -40, z1: 32, pas: 0.45, lisse: true }, LARGE = { x0: -300, x1: 300, z0: -300, z1: 200, pas: 5, trou: [-35, 39, -39, 31] as [number, number, number, number] }
  groupe.add(cheminDoux(terrain(hauteur, (x, y, z, p, b) => teinte(x, y, z, p, b, false), FIN), terreBattue, [ton('terre', 2.2), ton('terre', 2.6)], FIN))
  groupe.add(terrain(hauteur, teinte, LARGE))
  // la hauteur telle que les deux terrains la dessinent (ce qui est posé au loin suit les grands triangles)
  const hFin = surMaillage(hauteur, FIN), hLarge = surMaillage(hauteur, LARGE)
  const dessine = (x: number, z: number) => (x > -35 && x < 39 && z > -39 && z < 31 ? hFin(x, z) : hLarge(x, z))
  const mer = new Mesh(new PlaneGeometry(1400, 1400), new MeshStandardMaterial({ color: '#4E9CC2', roughness: 0.35 }))
  mer.rotation.x = -Math.PI / 2
  mer.position.y = RIVIERE_Y - 6
  groupe.add(mer)

  // ─── L'eau : la rivière en bas, le ruisseau qui sort des rochers et dévale ─────────────────────────
  const eaux: Eau[] = []
  const riv: Vector3[] = []
  for (let z = -90; z <= 60; z += 1) riv.push(new Vector3(riviereX(z), RIVIERE_Y, z))
  eaux.push(new Eau(riv, { largeur: 6.5, vitesse: 0.5, motif: 1.8 }))
  const rui = litRuisseau().fil(0.4, hFin)
  eaux.push(new Eau(rui, { largeur: rui.map((_, i) => largeurEau(i * 0.4, 1.2)), vitesse: 0.9, motif: 0.7, couleur: '#5FA3C2' }))
  // la source : un filet qui tombe d'entre deux rochers, et son écume
  const [sx, sz] = RUISSEAU[0]
  const ys = rui[0].y
  eaux.push(new Eau([new Vector3(sx - 0.2, ys + 0.75, sz - 0.35), new Vector3(sx - 0.12, ys + 0.7, sz - 0.2), new Vector3(sx - 0.03, ys + 0.12, sz - 0.05), new Vector3(sx, ys, sz)], { genre: 'chute', largeur: 0.22, travers: new Vector3(1, 0, 0), vitesse: 1.4, motif: 0.5 }))
  eaux.push(new Eau([new Vector3(sx, ys + 0.01, sz), new Vector3(RUISSEAU[1][0], hauteur(...RUISSEAU[1]) + 0.1, RUISSEAU[1][1])], { genre: 'ecume', largeur: 0.38, vitesse: 0.8, motif: 0.4 }))
  // les petites chutes là où la pente se raidit
  for (let i = 3; i < RUISSEAU.length - 1; i += 2) {
    const [x0, z0] = RUISSEAU[i], [x1, z1] = RUISSEAU[i + 1]
    const surEau = (x: number, z: number) => new Vector3(x, rui.reduce((p, q) => (Math.hypot(q.x - x, q.z - z) < Math.hypot(p.x - x, p.z - z) ? q : p)).y + 0.02, z), a = surEau(x0, z0), b = surEau(x1, z1).lerp(surEau(x0, z0), 0.6)
    eaux.push(new Eau([a, a.clone().lerp(b, 0.5).setY((a.y + b.y) / 2 + 0.02), b], { genre: 'ecume', largeur: 0.4, vitesse: 1.1, motif: 0.45 }))
  }
  for (const e of eaux) groupe.add(e.mesh)
  // le petit pont du chemin, plus bas, là où il passe l'eau
  const [bx, bz, cap] = [5.25, 10.15, 0.38]
  groupe.add(petitPont(new Vector3(bx, Math.max(hauteur(bx - 0.6, bz - 1.4), hauteur(bx + 0.6, bz + 1.4), litRuisseau().pres(bx, bz)[1] + 0.25), bz), cap, 3.2, 1.3))

  // ─── Rochers, arbres, buissons ; le lointain ; la lanterne sur la montagne ─────────────────────────
  const surRuisseau = (x: number, z: number, m: number) => x > 2 && pres(RUISSEAU, x, z)[0] < m
  const surChemin = (x: number, z: number, m: number) => pres(CHEMIN, x, z)[0] < m
  const terrasse = (x: number, z: number) => Math.abs(x) < 4.2 && z > BOUCHE_Z - 0.6 && z < 3.2
  const devantPierre = (x: number, z: number) => Math.hypot(x + 2.05, z + 0.5) < 0.7      // l'inscription de la cloche se lit sans herbe devant
  const devant = (x: number, z: number) => x > -4.5 && x < 7 && z > -3 && z < 16          // entre la caméra et la bouche
  groupe.add(rochers([
    [sx - 0.45, sz - 0.45, 0.5], [sx + 0.35, sz - 0.6, 0.45], [sx - 0.1, sz - 0.95, 0.6], [-3.9, -1.5, 0.55], [-4.3, 0.6, 0.4], [4.1, 1.6, 0.35],
    [6.2, 0.2, 0.45], [9.5, 4.6, 0.5], [12.5, 3.6, 0.6], [-5.5, -3.8, 0.9], [-2.8, -4.2, 0.8], [3.6, -3.6, 0.7],
    ...semer(40, -30, 30, -30, 26, (x, z) => hauteur(x, z) < 2.5 && !terrasse(x, z) && !surChemin(x, z, 0.9) && !surRuisseau(x, z, 0.7) && !devant(x, z) && Math.abs(x - riviereX(z)) > 5, 8).map(([x, z], i) => [x, z, 0.3 + (i % 5) * 0.15] as [number, number, number]),
  ], hauteur, hexton('pierre', 1.9), true))
  groupe.add(bosquet(semer(600, -280, 280, -280, 160, (x, z) => { const y = hauteur(x, z); return y > -6 && y < 30 && Math.hypot(x, z) > 38 }, 13).map(([x, z], i) => [x, z, 1.6 + (i % 7) * 0.25]), hauteur, hexton('sapin', 1.6)))
  const arbres = new Group()
  groupe.add(arbres)
  function planter(modele: Object3D, liste: [number, number][], e0: number, e1: number): void {
    liste.forEach(([x, z], i) => {
      const c = modele.clone()
      c.visible = true
      c.position.set(x, hauteur(x, z) - 0.05, z)
      c.rotation.y = i * 2.4
      c.scale.setScalar(e0 + ((i * 37) % 10) / 10 * (e1 - e0))
      varier(c)
      arbres.add(c)
    })
  }
  const libre = (x: number, z: number) => !terrasse(x, z) && !surChemin(x, z, 1.1) && !surRuisseau(x, z, 0.9) && !devant(x, z) && Math.abs(x - riviereX(z)) > 5.5
  planter(M('modele.sapin').racine, semer(60, -34, 36, -38, 28, (x, z) => libre(x, z) && hauteur(x, z) > -7, 3), 0.9, 1.6)
  planter(M('modele.arbre').racine, semer(24, -34, 36, -30, 28, (x, z) => libre(x, z), 6), 0.75, 1.1)
  // au plus près : des buissons et des fougères au pied de la colline, autour de la terrasse (pas devant la bouche)
  const bord = (x: number, z: number) => hauteur(x, z) > -0.6 && hauteur(x, z) < 1.3 && !(Math.abs(x) < 2.4 && z < BOUCHE_Z + 0.3) && !surChemin(x, z, 0.7) && !surRuisseau(x, z, 0.5) && (Math.abs(x) > 3.2 || z < BOUCHE_Z - 0.3) && Math.abs(x) < 7 && z > BOUCHE_Z - 2.5 && z < 4 && !(Math.abs(x + 2.3) < 0.9 && Math.abs(z + 1.0) < 1.0)
  planter(M('modele.buisson').racine, semer(14, -7, 7, BOUCHE_Z - 2.5, 4, bord, 21), 0.7, 1.1)
  planter(M('modele.fougere').racine, semer(22, -7, 7, BOUCHE_Z - 2.5, 4, bord, 22), 0.8, 1.3)
  // les objets naturels : fleurs, bouleaux, souches, roseaux au bord du ruisseau ; touffes d'herbe et cailloux semés
  const nature = (x: number, z: number) => !terrasse(x, z) && !surChemin(x, z, 0.6) && !surRuisseau(x, z, 0.45) && hauteur(x, z) < 2.2 && hauteur(x, z) > -8
  planter(M('modele.fleurs').racine, semer(30, -9, 14, BOUCHE_Z - 2, 12, (x, z) => nature(x, z) && !(x > -1.5 && x < 5 && z > 3 && z < 12), 31), 0.8, 1.2)
  planter(M('modele.fleurs').racine, [[-3.4, 1.9], [3.3, 2.4], [-3.0, -0.4], [2.9, -1.0]], 0.7, 0.9)
  planter(M('modele.bouleau').racine, semer(7, -14, 16, -8, 10, (x, z) => libre(x, z) && hauteur(x, z) > -5, 32), 0.9, 1.2)
  planter(M('modele.souche').racine, [[-4.6, 1.2], [5.2, -0.6]], 0.8, 0.9)
  planter(M('modele.roseaux').racine, RUISSEAU.slice(3, 10).map(([x, z], i) => [x + (i % 2 ? 0.35 : -0.35), z + 0.2] as [number, number]), 0.5, 0.7)
  // La pente au-dessus de la bouche (27/12, Jérémie : « manque de détails dessus ») : elle est en plein milieu de l'image, elle
  // a donc autant de petites choses que le pré du bas : herbes hautes, fougères, buissons, fleurs, cailloux, blocs à demi
  // enterrés. Rien sous la roche de la bouche (on ne le verrait pas), rien de haut qui cache sa crête.
  const surLaBouche = (x: number, z: number) => Math.abs(x) < 4.5 && z > BOUCHE_Z - 3.1
  const pente = (x: number, z: number) => z < BOUCHE_Z - 0.9 && !surLaBouche(x, z) && !surRuisseau(x, z, 0.6) && hauteur(x, z) > 1
  groupe.add(touffes(semer(360, -11, 10, BOUCHE_Z - 12, BOUCHE_Z - 0.9, pente, 61).map(([x, z], i) => [x, z, 0.9 + (i % 5) * 0.2]), hauteur, [hexton('herbe', 1.6), hexton('herbe', 2.1), hexton('herbe', 1.3), hexton('herbe', 2.5)]))
  // juste derrière la crête de la roche : l'herbe qui la coiffe (basse : elle ne cache pas la roche)
  const crete = (x: number, z: number) => Math.abs(x) < 6 && z < BOUCHE_Z - 2.2 && z > BOUCHE_Z - 7 && hauteur(x, z) > 2.2
  groupe.add(touffes(semer(260, -6, 6, BOUCHE_Z - 7, BOUCHE_Z - 2.2, crete, 69).map(([x, z], i) => [x, z, 0.8 + (i % 4) * 0.2]), hauteur, [hexton('herbe', 1.6), hexton('herbe', 2.1), hexton('herbe', 1.3), hexton('herbe', 2.5)]))
  // peu de plantes entières (une fougère = un modèle complet, cher au téléphone) : le reste est fait de formes répétées, légères
  planter(M('modele.fougere').racine, semer(6, -7, 7, BOUCHE_Z - 7, BOUCHE_Z - 2.4, pente, 70), 0.7, 1.0)
  groupe.add(details({ fleurettes: semer(70, -6, 6, BOUCHE_Z - 7, BOUCHE_Z - 2.3, crete, 72).map(([x, z], i) => [x, z, 0.8 + (i % 4) * 0.15] as [number, number, number]), arbustes: semer(10, -6, 6, BOUCHE_Z - 7, BOUCHE_Z - 3, crete, 73).map(([x, z], i) => [x, z, 0.35 + (i % 4) * 0.08] as [number, number, number]) }, hauteur))
  groupe.add(details({
    arbustes: semer(30, -10, 9, BOUCHE_Z - 11, BOUCHE_Z - 1.2, pente, 65).map(([x, z], i) => [x, z, 0.4 + (i % 5) * 0.09] as [number, number, number]),
    amas: semer(16, -10, 9, BOUCHE_Z - 11, BOUCHE_Z - 1.2, pente, 66).map(([x, z], i) => [x, z, 0.35 + (i % 4) * 0.12] as [number, number, number]),
    fleurettes: semer(110, -10, 9, BOUCHE_Z - 10, BOUCHE_Z - 1, pente, 67).map(([x, z], i) => [x, z, 0.8 + (i % 4) * 0.15] as [number, number, number]),
  }, hauteur))
  groupe.add(rochers(semer(9, -10, 9, BOUCHE_Z - 10, BOUCHE_Z - 3.4, pente, 68).map(([x, z], i) => [x, z, 0.22 + (i % 4) * 0.1] as [number, number, number]), (x, z) => hauteur(x, z) - 0.08, hexton('pierre', 1.9), true))
  for (const id of ['modele.sapin', 'modele.arbre', 'modele.buisson', 'modele.fougere', 'modele.fleurs', 'modele.bouleau', 'modele.souche', 'modele.roseaux']) M(id).racine.visible = false
  groupe.add(touffes(semer(700, -14, 16, -10, 16, (x, z) => !surChemin(x, z, 0.4) && !surRuisseau(x, z, 0.3) && hauteur(x, z) < 3 && !(Math.abs(x) < 1.6 && z > BOUCHE_Z && z < 0.6) && !devantPierre(x, z), 33).map(([x, z], i) => [x, z, 0.7 + (i % 5) * 0.15]), hauteur, [hexton('herbe', 1.6), hexton('herbe', 2.1), hexton('herbe', 1.3), hexton('herbe', 2.5)]))
  // les cailloux : sur la terrasse, le long du chemin et dans le lit du ruisseau
  groupe.add(rochers([
    ...semer(18, -3.4, 3.4, BOUCHE_Z, 2.6, (x, z) => !(Math.abs(x) < 1.2 && z < 0.2), 34).map(([x, z], i) => [x, z, 0.03 + (i % 4) * 0.01] as [number, number, number]),
    ...semer(25, 0, 9, 1, 15, (x, z) => { const d = pres(CHEMIN, x, z)[0]; return d > 0.45 && d < 0.9 }, 35).map(([x, z], i) => [x, z, 0.035 + (i % 4) * 0.015] as [number, number, number]),
    ...semer(60, 2, 24, -3, 8, (x, z) => surRuisseau(x, z, 0.32), 36).map(([x, z], i) => [x, z, 0.05 + (i % 3) * 0.03] as [number, number, number]),
  ], hauteur, hexton('pierre', 2.2), true))
  // les petits détails de forme (src/details.ts ; Jérémie : « plein de petits détails » plutôt que des textures) :
  // arbustes variés, tas de cailloux, jeunes arbres, bois mort, fleurettes ; jamais sur la terrasse ni le chemin, et rien
  // de haut entre la caméra et la bouche
  const sol = (x: number, z: number) => !terrasse(x, z) && !surChemin(x, z, 0.5) && !surRuisseau(x, z, 0.35) && Math.abs(x - riviereX(z)) > 4.5
  const cotes = (x: number, z: number) => !devant(x, z) || Math.abs(x - 0.6) > 2.6 || z < -1.5
  const T = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
  groupe.add(details({
    arbustes: T(semer(220, -22, 24, -28, 16, (x, z) => sol(x, z) && cotes(x, z) && hauteur(x, z) < 14 && hauteur(x, z) > -7, 41), (i) => 0.5 + (i % 6) * 0.12),
    amas: [
      ...semer(60, -22, 24, -28, 16, (x, z) => sol(x, z) && hauteur(x, z) < 16 && hauteur(x, z) > -7, 42).map(([x, z], i) => [x, z, 0.4 + (i % 5) * 0.15] as [number, number, number]),
      ...RUISSEAU.slice(1, 11).map(([x, z], i) => [x + (i % 2 ? 0.55 : -0.55), z - 0.15, 0.45] as [number, number, number]),
      [-3.2, -2.6, 0.7], [3.4, -2.4, 0.6], [-4.8, 0.1, 0.5], [4.6, 0.9, 0.45],
    ],
    arbrisseaux: T(semer(45, -26, 26, -30, 14, (x, z) => libre(x, z) && hauteur(x, z) > -6 && hauteur(x, z) < 14, 43), (i) => 0.8 + (i % 5) * 0.15),
    bois: T(semer(16, -14, 16, -16, 12, (x, z) => sol(x, z) && cotes(x, z) && hauteur(x, z) < 2, 44), (i) => 0.8 + (i % 3) * 0.2),
    fleurettes: T(semer(160, -12, 16, -8, 15, (x, z) => sol(x, z) && hauteur(x, z) < 3 && hauteur(x, z) > -6, 45), (i) => 0.8 + (i % 4) * 0.15),
  }, hauteur))
  // plus loin : les pentes de la vallée et de la montagne (broussailles, éboulis, jeunes arbres plus grands)
  const raide = (x: number, z: number) => Math.hypot(hauteur(x + 1, z) - hauteur(x - 1, z), hauteur(x, z + 1) - hauteur(x, z - 1)) / 2
  const loin = (x: number, z: number) => Math.hypot(x, z) > 18 && Math.abs(x - riviereX(z)) > 5 && hauteur(x, z) > -8 && hauteur(x, z) < 34
  groupe.add(details({
    arbustes: T(semer(700, -60, 110, -140, 40, (x, z) => loin(x, z) && raide(x, z) < 0.55, 51), (i) => 1.2 + (i % 5) * 0.25),
    amas: T(semer(260, -60, 110, -140, 40, (x, z) => loin(x, z) && raide(x, z) > 0.3 && raide(x, z) < 0.7, 52), (i) => 1.4 + (i % 4) * 0.4),
    arbrisseaux: T(semer(260, -60, 110, -140, 40, (x, z) => loin(x, z) && raide(x, z) < 0.45, 53), (i) => 1.3 + (i % 5) * 0.2),
  }, dessine))
  // au premier plan, sur les côtés : de petits buissons bas (rien sur l'axe caméra-bouche ni sur le chemin)
  groupe.add(details({
    arbustes: T(semer(40, -6, 9, -1, 10, (x, z) => sol(x, z) && Math.abs(x - 0.6 + (z - 7) * 0.05) > 2.2 && !surChemin(x, z, 0.9), 54), (i) => 0.35 + (i % 4) * 0.08),
    amas: T(semer(20, -6, 9, -1, 10, (x, z) => sol(x, z) && !surChemin(x, z, 0.7) && Math.abs(x - 0.6) > 1.6, 55), (i) => 0.3 + (i % 3) * 0.1),
  }, hauteur))
  // des champignons au pied des souches et des rochers de la colline
  const pied = new CylinderGeometry(0.012, 0.016, 0.06, 6), chapeau = new SphereGeometry(0.035, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)
  const blanc = new MeshStandardMaterial({ color: '#EFE8D8', roughness: 0.8 }), rouge = new MeshStandardMaterial({ color: '#B8452E', roughness: 0.6 })
  for (const [k, [x, z]] of ([[-4.3, 1.45], [-4.4, 1.0], [5.45, -0.4], [-3.6, -1.3], [-3.75, -1.15], [3.3, -3.2]] as [number, number][]).entries()) {
    const y = hauteur(x, z), e = 0.8 + (k % 3) * 0.25
    const p = new Mesh(pied, blanc), c = new Mesh(chapeau, k % 2 ? rouge : new MeshStandardMaterial({ color: '#9A6A3A', roughness: 0.7 }))
    p.position.set(x, y + 0.03 * e, z); p.scale.setScalar(e)
    c.position.set(x, y + 0.055 * e, z); c.scale.set(e, e * 0.8, e)
    groupe.add(p, c)
  }
  // des papillons autour des fleurs
  const papillons = ['papillon.1', 'papillon.2', 'papillon.3'].map((id) => M(id))
  for (const p of papillons) groupe.add(p.racine)
  const tour = new Group()
  tour.position.set(SOMMET.x, hauteur(SOMMET.x, SOMMET.z) - 1, SOMMET.z)
  const fut = new Mesh(new CylinderGeometry(1.4, 2.0, 7, 8), new MeshStandardMaterial({ color: '#E8E1D2', flatShading: true }))
  fut.position.y = 3.5
  const feu = new Mesh(new SphereGeometry(1.3, 12, 8), new MeshBasicMaterial({ color: '#FFD86B' }))
  feu.position.y = 8
  tour.add(fut, feu)
  groupe.add(tour)

  // ─── Les meubles du décor dans le groupe ; la cloche ; le rouleau ──────────────────────────────────
  for (const id of ['bouche', 'cloche-des-grottes', 'crochet', 'modele.sapin', 'modele.arbre', 'modele.buisson', 'modele.fougere', 'modele.fleurs', 'modele.bouleau', 'modele.souche', 'modele.roseaux']) groupe.add(M(id).racine)
  // les farces de l'entrée (lot F4) : leurs objets dans le groupe (ce qui y est accroché suit), puis montées
  const peutEtre = (id: string): Objet | undefined => { try { return M(id) } catch { return undefined } }
  const decl = lireFarces(FICHIER_ENTREE)
  for (const d of decl) for (const id of new Set([d.bouge ?? d.id, ...(d.objets ?? [])])) { const o = peutEtre(id); if (o) groupe.add(o.racine) }   // (des objets posés au sol, pas accrochés)
  const farces = monterFarces(peutEtre, groupe, decl)
  const cloche = M('cloche').racine
  const rouleau = M('rouleau').racine
  let coup = -10, balance = 0, tire = 0, tireVise = 0
  separerArbres(groupe)          // tout est planté : aucun arbre dans un autre

  const ciel = new Color('#CFE7F3'), brume = new Fog('#CFE7F3', 40, 260)
  return {
    groupe, farces,
    entrer(oui) {
      groupe.visible = oui
      if (oui) { R.monde.background = ciel; R.monde.fog = brume; R.camera.far = 400; R.camera.updateProjectionMatrix() }
    },
    tirer(k) { tireVise = k },
    sonner() { coup = performance.now() / 1000; balance = Math.min(1, balance + 0.6) },
    rouleau(oui) { rouleau.visible = oui },
    image(t, dt = 1 / 60) {
      for (const e of eaux) e.couler(t)
      papillons.forEach((p, i) => {
        const [x, z] = [[-3.2, 1.6], [3.0, 2.0], [-2.6, -0.2]][i], a = t * 0.7 + i * 2.1
        p.position.set(x + Math.cos(a) * 0.6, hauteur(x, z) + 0.55 + Math.sin(t * 2.3 + i) * 0.12, z + Math.sin(a * 1.3) * 0.45)
        p.racine.rotation.set(0, -a - Math.PI / 2, 0)
        p.racine.scale.set(1, 1, 0.25 + 0.75 * Math.abs(Math.sin(t * 14 + i)))
      })
      // la cloche : un balancement amorti après chaque coup
      const s = performance.now() / 1000 - coup
      balance *= Math.exp(-dt * 0.8)
      cloche.rotation.x = s < 6 ? Math.sin(s * 5.2) * 0.32 * balance : 0
      // la corde tirée : la cloche s'étire à peine depuis son crochet, le bout de la corde descend de 8 cm
      tire += (tireVise - tire) * Math.min(1, dt * 18)
      cloche.scale.y = 1 + 0.07 * tire
      farces.image(t, dt)
    },
  }
}

interface MondeGalerie {
  groupe: Group
  entrer(oui: boolean): void
  /** La lumière qui accompagne : qui elle suit (Plume, ou la patte de Mamie), et si elle est allumée. */
  lumiere: Accompagne
  /** La corde-guide : 0 absente, 1 posée de l'entrée jusqu'à la sortie. */
  derouler(k: number): void
  /** La tache violette sur la corde, près de la sortie (indice ; seulement quand la corde est posée jusque-là). */
  tache(oui: boolean): void
  /** La vieille porte de bois : fermée tant que l'enfant n'est pas passé par le terrier ; `ouvrir(1)` l'ouvre (elle vient vers
   *  la galerie) sur un bout de couloir de terre où luit la lampe de Mamie. */
  porte: PorteBois
  /** Le brasero froid et la salle peinte derrière (le passage de Pistache). */
  salle: SallePeinte
  /** La salle des cristaux (le passage de Paillette) : à part, on y va par un fondu. */
  cristaux: SalleCristaux
  image(t: number, dt?: number): void
}

/** Ce qu'on voit par la sortie du haut : le ciel, les grands arbres de la lisière (une image dessinée ici). */
function lisiere(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const ciel = g.createLinearGradient(0, 0, 0, 128)
  ciel.addColorStop(0, '#DDEEFB'); ciel.addColorStop(1, '#F6FAF2')
  g.fillStyle = ciel
  g.fillRect(0, 0, 128, 128)
  for (const [x, h, w, col] of [[8, 70, 22, '#3F7A45'], [34, 88, 26, '#4C8A4E'], [62, 64, 20, '#3A6E40'], [88, 92, 28, '#4C8A4E'], [114, 74, 22, '#3F7A45']] as const) {
    g.fillStyle = col
    g.beginPath(); g.moveTo(x - w / 2, 128); g.lineTo(x, 128 - h); g.lineTo(x + w / 2, 128); g.fill()
  }
  g.fillStyle = '#7FAF52'
  g.fillRect(0, 112, 128, 16)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

/** La galerie, dans le noir. `plume` : qui la lumière accompagne. */
export function monterGalerie(R: Rendu, M: (id: string) => Objet, plume: Object3D): MondeGalerie {
  const groupe = new Group()
  groupe.name = 'grottes.galerie'
  groupe.visible = false
  const ri = (u: number) => 1.05 + 0.85 * doucement(0.78, 1, u) - 0.12 * doucement(0.05, 0.25, u)
  // la corde court devant la roche, jamais dedans ; et la caméra a la place de regarder
  const libre = cheminCorde().map((p) => ({ p, r: 0.1 }))
  groupe.add(galerie(CHEMINS.entree, ri, {
    niche: true, trou: OUVERTURE, libre: [...libre, ...oeilQuiSuit().map((p) => ({ p, r: 0.25 })), { p: oeilDuBrasero(), r: 0.4 }],
    // derrière la porte de bois, la paroi est ouverte (l'encadrement cache les bords)
    percer: (m) => m.x > 1 && Math.abs(m.z - NICHE.z) < 0.46 && m.y > 0.16 && m.y < 1.38,
  }))
  groupe.add(galerie(CHEMINS.sortie, (u) => 1.0 - 0.1 * doucement(0.85, 1, u), { graine: 40, libre }))
  groupe.add(galerie(CHEMINS.salle, (u) => 1.0 + 0.3 * doucement(0.6, 1, u), { graine: 80, teinte: '#5E5A55' }))
  // le sol du carrefour, là où les trois galeries se touchent mal
  const carrefour = new Mesh(new CircleGeometry(0.95, 20).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#5A5044', roughness: 0.95 }))
  carrefour.position.set(0.3, 0.335, -11.85)
  carrefour.receiveShadow = true
  groupe.add(carrefour)

  // Le jour de la bouche, derrière (on vient de là) ; le jour de la sortie du haut, au bout de la galerie de gauche.
  const jour = (p: Vector3, vers: Vector3, r: number, couleur: string, dehors?: CanvasTexture) => {
    const d = new Mesh(new CircleGeometry(r, 20), new MeshBasicMaterial({ color: dehors ? '#FFFFFF' : couleur, map: dehors ?? null, fog: false }))
    d.position.copy(p)
    d.lookAt(vers)
    groupe.add(d)
    return d
  }
  const e0 = CHEMINS.entree[0]
  jour(new Vector3(e0.x, e0.y + 0.85, e0.z + 0.4), new Vector3(e0.x, e0.y + 0.85, -10), 1.1, '#F4EEDC')
  const l0 = new PointLight('#FFF2DC', 3, 6, 1.6)
  l0.position.set(e0.x, e0.y + 1.0, e0.z - 0.3)
  const s0 = CHEMINS.sortie[CHEMINS.sortie.length - 2]
  // (on ne le voit qu'une fois engagé dans la galerie de gauche : depuis le carrefour, rien ne désigne la bonne)
  const jourSortie = jour(SORTIE.clone().setY(SORTIE.y + 0.85), s0.clone().setY(s0.y + 0.85), 1.0, '#EAF4FF', lisiere())
  const l1 = new PointLight('#E6F0FF', 4, 7, 1.5)
  l1.position.copy(SORTIE).setY(SORTIE.y + 1.0).lerp(s0, 0.3)
  groupe.add(l0, l1)
  // Tout au fond de la galerie de droite, quelques cristaux qui luisent à peine (la salle des cristaux, plus loin).
  const fond = CHEMINS.salle[CHEMINS.salle.length - 1]
  const cristal = new MeshStandardMaterial({ color: '#9FC8E8', emissive: '#3A6A99', emissiveIntensity: 0.55, flatShading: true, roughness: 0.3 })
  for (let k = 0; k < 7; k++) {
    const c = new Mesh(new ConeGeometry(0.05 + (k % 3) * 0.03, 0.25 + (k % 4) * 0.1, 5), cristal)
    c.position.set(fond.x - 0.6 + (k * 0.37) % 1.2, fond.y + 0.1 + ((k * 0.53) % 1) * 1.4, fond.z + 0.3 + (k % 3) * 0.2)
    c.rotation.set((k % 2 ? 0.4 : -0.5) * (k % 3), 0, (k % 2 ? 0.6 : -0.3))
    groupe.add(c)
  }

  // ─── Les détails de la roche : stalactites, stalagmites, éboulis, flaques, racines, une goutte qui tombe ─────
  const roche = new MeshStandardMaterial({ color: '#8A8274', roughness: 0.85 })
  const calcaire = new MeshStandardMaterial({ color: '#B9B0A0', roughness: 0.6 })
  // une pointe d'eau et de pierre : large au pied, creusée puis fine, sans facettes
  const pointe = new LatheGeometry([[0.02, 0.5], [0.16, 0.3], [0.36, 0], [0.62, -0.28], [1.15, -0.5]].map(([x, y]) => new Vector2(x, y)).reverse(), 9)
  const stal: [keyof typeof CHEMINS, number, number][] = []
  for (const [ch, n, r] of [['entree', 34, 1.05], ['sortie', 22, 1.0], ['salle', 22, 1.1]] as const) for (let i = 0; i < n; i++) stal.push([ch, (i + hasardEn(i, 1)) / n, r])
  stal.forEach(([ch, u, r], i) => {
    const haut = i % 3 !== 2                                   // deux sur trois pendent de la voûte, un sur trois monte du sol
    if (!haut && ch === 'entree' && u > 0.88) return              // le passage vers les deux galeries reste libre (sonde, 22/12)
    const p = haut ? surParoi(CHEMINS[ch], r, u, Math.PI / 2 + (hasardEn(i, 2) - 0.5) * 1.3, 0.9) : auSol(CHEMINS[ch], r, u, hasardEn(i, 3) > 0.5 ? 1 : -1, 0.85)
    const lg = 0.15 + hasardEn(i, 4) * 0.4, la = 0.04 + hasardEn(i, 5) * 0.05
    const m = new Mesh(pointe, i % 4 ? roche : calcaire)
    m.scale.set(la, lg, la)
    m.position.copy(p).setY(haut ? p.y - lg / 2 + 0.12 : p.y + lg / 2 - 0.03)
    if (haut) m.rotation.x = Math.PI
    groupe.add(m)
  })
  // les éboulis au pied des parois
  const eboulis = [1, 2, 3].map((g) => blocLisse(1, g)), roches = new MeshStandardMaterial({ color: '#8A8274', vertexColors: true, roughness: 0.9 })
  for (let i = 0; i < 70; i++) {
    const ch = (['entree', 'entree', 'sortie', 'salle'] as const)[i % 4], u = hasardEn(i, 7)
    const p = auSol(CHEMINS[ch], 1.0, u, hasardEn(i, 8) > 0.5 ? 1 : -1, 0.7 + hasardEn(i, 6) * 0.2)
    const t = 0.04 + hasardEn(i, 9) * 0.1
    const m = new Mesh(eboulis[i % 3], roches)
    m.scale.set(t, t * 0.7, t * 1.1)
    m.position.copy(p).setY(p.y + t * 0.3)
    m.rotation.set(hasardEn(i, 10) * 3, hasardEn(i, 11) * 3, 0)
    groupe.add(m)
  }
  // deux flaques où tombe une goutte (l'eau qui suinte de la voûte)
  const flaque = new MeshStandardMaterial({ color: '#1E2A30', roughness: 0.08, metalness: 0.3 })
  const gouttes: { m: Mesh; haut: number; bas: number; ph: number; rond: Mesh }[] = []
  for (const [ch, u, ph] of [['entree', 0.3, 0], ['entree', 0.68, 1.3], ['sortie', 0.4, 0.7]] as const) {
    const { p, droite } = le_long(CHEMINS[ch], u)
    const c = p.clone().addScaledVector(droite, -0.35)
    const f = new Mesh(new CircleGeometry(0.28, 16), flaque)
    f.rotation.x = -Math.PI / 2
    f.scale.set(1, 0.7, 1)
    f.position.copy(c).setY(c.y + 0.012)
    const g = new Mesh(new SphereGeometry(0.012, 6, 4), new MeshStandardMaterial({ color: '#BFE2F0', roughness: 0.1 }))
    const rond = new Mesh(new TorusGeometry(0.05, 0.004, 4, 16), new MeshBasicMaterial({ color: '#9FC4D4', transparent: true }))
    rond.rotation.x = Math.PI / 2
    rond.position.copy(c).setY(c.y + 0.016)
    g.position.copy(c)
    groupe.add(f, g, rond)
    gouttes.push({ m: g, haut: c.y + 1.85, bas: c.y + 0.015, ph, rond })
  }
  // des racines qui percent la voûte près de l'entrée (on est sous la colline)
  const racine = new MeshStandardMaterial({ color: '#5A4430', roughness: 0.9 })
  for (let i = 0; i < 9; i++) {
    const p = surParoi(CHEMINS.entree, 1.05, 0.04 + hasardEn(i, 12) * 0.22, Math.PI / 2 + (hasardEn(i, 13) - 0.5) * 1.4, 0.92)
    const lg = 0.25 + hasardEn(i, 14) * 0.4
    const m = new Mesh(new CylinderGeometry(0.004, 0.012, lg, 5), racine)
    m.position.copy(p).setY(p.y - lg / 2 + 0.05)
    m.rotation.z = (hasardEn(i, 15) - 0.5) * 0.5
    groupe.add(m)
  }

  // La corde-guide le long de la paroi gauche, ses pitons ; la tache violette près de la sortie.
  const pts = cheminCorde()
  const fil = corde(pts)
  groupe.add(fil)
  const total = fil.geometry.index!.count
  const piton = new TorusGeometry(0.03, 0.007, 6, 10), fer = new MeshStandardMaterial({ color: '#3D4148', roughness: 0.6 })
  const pitons: Mesh[] = []
  for (let i = 4; i < pts.length; i += 8) {
    const p = new Mesh(piton, fer)
    p.position.copy(pts[i])
    p.lookAt(pts[i + 1] ?? pts[i - 1])
    groupe.add(p)
    pitons.push(p)
  }
  const n = pts.length
  const tacheMesh = corde(pts.slice(n - 9, n - 5), 0.016, '#6A3C9C')
  groupe.add(tacheMesh)

  for (const id of ['porte', 'carrefour', 'crochet.entree', 'crochet.sortie']) groupe.add(M(id).racine)
  // La porte, au fond de sa niche (paroi droite), tournée vers le milieu de la galerie.
  {
    const { p, droite } = le_long(CHEMINS.entree, aZ(CHEMINS.entree, NICHE.z))
    const porte = M('porte').racine
    porte.position.copy(p).addScaledVector(droite, 1.44).setY(p.y + 0.02)
    porte.rotation.y = Math.atan2(-droite.x, -droite.z)
  }
  const porte = porteBois(M('porte'), M('porte.battant'), passage('terre'))

  const salle = monterSallePeinte(groupe), cristaux = monterSalleCristaux(groupe)
  const penombre = new Penombre(R, { fond: '#040306', soleil: 0.0, reste: 0.16, brume: [3, 12] })
  const lumiere = new Accompagne(plume)
  groupe.add(lumiere.lumiere)
  let deroule = 0
  return {
    groupe,
    lumiere,
    porte,
    salle,
    cristaux,
    entrer(oui) {
      groupe.visible = oui
      penombre.mettre(oui)
      if (oui) { R.camera.far = 60; R.camera.updateProjectionMatrix() }
    },
    derouler(k) {
      deroule = Math.max(0, Math.min(1, k))
      fil.geometry.setDrawRange(0, Math.floor((total / 36) * deroule) * 36)
      fil.visible = deroule > 0
      pitons.forEach((p, i) => (p.visible = (i * 8 + 4) / pts.length <= deroule))
    },
    tache(oui) { tacheMesh.visible = oui },
    image(t, dt = 1 / 60) {
      lumiere.suivre(t, dt)
      porte.image(dt)
      salle.image(t, dt)
      cristaux.image(t, dt)
      for (const g of gouttes) {
        const c = (t * 0.45 + g.ph) % 1                       // une goutte toutes les 2,2 s : elle tombe en 0,6 s
        const k = Math.min(1, c / 0.27)
        g.m.position.y = g.haut + (g.bas - g.haut) * k * k
        g.m.visible = k < 1
        const r = Math.max(0, c - 0.27) / 0.4
        g.rond.visible = r > 0 && r < 1
        g.rond.scale.setScalar(0.3 + r * 2.2)
        ;(g.rond.material as MeshBasicMaterial).opacity = 0.7 * (1 - r)
      }
      jourSortie.visible = R.camera.position.z < -12.6 && R.camera.position.x < 0.5
    },
  }
}
