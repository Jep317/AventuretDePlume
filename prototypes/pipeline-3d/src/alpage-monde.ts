// Le monde de l'alpage de Gisèle (lot MA du chapitre « Là-haut », 22/12), ce que la page d'essai (alpage.ts) et plus
// tard la page jouable (lot JLM) posent autour des meubles du décor (scene/alpage.decor.json) : ciel, terrain, mer au
// loin, le ruisseau qui descend de la montagne, la rigole qui y puise et remplit l'abreuvoir, le trop-plein qui y
// retourne ; les prés, les sapins, la forêt des Murmures en bas, les petits détails (src/details.ts) ; les nuages qui
// barrent le sentier du sommet et s'accrochent à la montagne ; la Grande Lanterne au-dessus, qui vacille faiblement.
// Deux états du matin (`etat`) : « matin-protege » et « matin-abime » (scene/alpage.decor.json, champ « etats »).
// Rien ici ne connaît l'histoire ni les boutons d'une page. Les bêtes de Gisèle ne sont pas là (question en attente).
import { AdditiveBlending, CanvasTexture, Color, CylinderGeometry, Fog, Group, Mesh, MeshStandardMaterial, NormalBlending, PlaneGeometry, Sprite, SpriteMaterial, Vector3, type DirectionalLight, type Object3D } from 'three'
import { ajouter, lire, montrer, placer, type Pose } from './decor'
import { nature as details } from './details'
import { Eau, coulerTout } from './eau'
import { lanterneRallumee } from './lanterne-rallumee'
import { hexton, nappe } from './matieres'
import { separerArbres, varier } from './arbres'
import { bande, bosquet, rochers, semer, surMaillage, terrain, touffes } from './relief'
import { bois, centre, largeur, niveau as niveauRiviere } from './ile-relief'
import { ALPAGE } from './alpage-place'
import { ABREUVOIR, CHEMIN, depuisIle, FIL_BAS, FIL_HAUT, GUE, MER_Y, RETENUE, ROCHERS, RUISSEAU_BAS, RUISSEAU_HAUT, SENTIER, TERRASSE, hauteur, pres, teinte, versIle } from './alpage-relief'
import type { Rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import FICHIER from '../scene/alpage.decor.json'
import { hasardEn } from './courbes'

export const DECOR = lire(FICHIER)
export const ETATS = ['matin-protege', 'matin-abime'] as const
export type EtatAlpage = (typeof ETATS)[number]

interface MondeAlpage {
  T: Tableau
  poses: Pose[]
  M: (id: string) => Objet
  /** Montre l'un des deux matins. */
  etat(e: EtatAlpage): void
  /** Le monde à l'instant t : l'eau coule, les nuages glissent, la lanterne vacille, les papillons volent. */
  image(t: number, dt: number): void
}


/** Monte l'alpage. `personnages` : ceux que la page ajoute à Plume. */
export async function monterAlpage(R: Rendu, res: Ressources, png: (c: string) => string, personnages: unknown[] = []): Promise<MondeAlpage> {
  // ─── Dehors, en altitude : ciel plus bleu, l'air clair (la montagne à 100 m), soleil du matin à l'est ──────
  R.monde.background = new Color('#C6E2F2')
  R.monde.fog = new Fog('#C6E2F2', 60, 480)
  R.camera.far = 1000
  R.camera.updateProjectionMatrix()
  R.orbit.maxDistance = 60
  R.monde.traverse((o) => {
    const l = o as DirectionalLight
    if (l.isDirectionalLight && l.castShadow) {
      l.position.set(9, 13, 7)
      Object.assign(l.shadow.camera, { left: -16, right: 16, top: 14, bottom: -14, near: 1, far: 50 })
      l.shadow.camera.updateProjectionMatrix()
    }
  })
  const def = ajouter({ nom: 'alpage', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [-0.4, 0.4], lacet: Math.PI }, ...personnages], jeu: 0.002 } as unknown as DefTableau, DECOR)
  const T = await Tableau.monter(def, res)
  const poses = placer(T, DECOR)
  for (const p of poses) if (!p.d.sur && p.d.terrain) { p.o.position.y += hauteur(p.d.en[0], p.d.en[1]); p.y = p.o.position.y }
  await R.habiller(T, png)
  const M = (id: string) => { const o = T.meubles.get(id); if (!o) throw new Error(`pas de meuble « ${id} »`); return o }
  const groupe = new Group()
  groupe.name = 'montagne.alpage'
  R.monde.add(groupe)

  // ─── Le terrain : fin autour de la ferme, large jusqu'à la montagne et la mer ──────────────────────────
  // Le bord du terrain fin tombe juste sur des points du terrain large : sinon une tranche de terre se voit entre les deux.
  const FIN = { x0: -32.5, x1: 37.5, z0: -50, z1: 35, pas: 0.5 }, LARGE = { x0: -260, x1: 130, z0: -190, z1: 200, pas: 2.5, trou: [FIN.x0, FIN.x1, FIN.z0, FIN.z1] as [number, number, number, number] }
  groupe.add(terrain(hauteur, teinte, FIN), terrain(hauteur, teinte, LARGE))
  const hFin = surMaillage(hauteur, FIN), hLarge = surMaillage(hauteur, LARGE)
  const dessine = (x: number, z: number) => (x > FIN.x0 && x < FIN.x1 && z > FIN.z0 && z < FIN.z1 ? hFin(x, z) : hLarge(x, z))
  // le sentier du sommet, le chemin de la forêt, les galets des ruisseaux : des bandes à bords lisses
  const terre = (b: number) => nappe('terre', b, 1.9, 2.6), galets = (b: number) => nappe('pierre', b, 1.6, 2.4)
  groupe.add(bande(FIL_HAUT, 0.5, dessine, galets), bande(FIL_BAS, 0.5, dessine, galets), bande(SENTIER, 0.42, dessine, terre), bande([[-2.2, 2.4], ...CHEMIN.slice(1)], 0.55, dessine, terre))
  const mer = new Mesh(new PlaneGeometry(1800, 1800), new MeshStandardMaterial({ color: hexton('eau', 2.1), roughness: 0.35 }))
  mer.rotation.x = -Math.PI / 2
  mer.position.y = MER_Y
  groupe.add(mer)

  // ─── L'eau : le ruisseau d'un seul tenant ; la rigole qui y puise, le bac plein, le trop-plein qui y retourne ───
  const eaux: Eau[] = []
  const abr = M('abreuvoir')
  abr.racine.updateMatrixWorld(true)
  const acc = (nom: string, dx = 0, dy = 0, dz = 0) => new Vector3(...abr.fiche.accroches!.find((a) => a.nom === nom)!.centre).applyMatrix4(abr.racine.matrixWorld).add(new Vector3(dx, dy, dz))
  const eau = hexton('eau', 2)
  // l'eau ne remonte jamais ; derrière la retenue elle est à plat, à la hauteur de la rigole
  let niveau = Infinity
  const surface = ([x, z]: [number, number]) => {
    niveau = Math.min(niveau, z >= RETENUE.z0 && z <= RETENUE.z1 ? RETENUE.y : dessine(x, z) + (z > -10 && z < 2 ? 0.09 : 0.12))
    return new Vector3(x, niveau, z)
  }
  const haut = FIL_HAUT.map(surface), bas = FIL_BAS.map(surface)
  eaux.push(new Eau(haut, { largeur: FIL_HAUT.map(([, z], i) => (z === RETENUE.z1 ? 0.34 : z >= RETENUE.z0 && z < RETENUE.z1 ? 0.85 : z > -10 ? 0.45 : 0.52 + 0.1 * Math.sin(i * 0.9))), vitesse: 0.9, motif: 0.7, couleur: eau }))
  eaux.push(new Eau(bas, { largeur: bas.map((_, i) => 0.45 + i * 0.012), vitesse: 1.0, motif: 0.7, couleur: eau }))
  // la rigole : de la retenue (même hauteur d'eau) jusqu'au bec, puis la chute dans le bac
  const prise = acc('prise', 0, 0.06), bec = acc('bec', 0, 0.05), bac = acc('bac'), trop = acc('trop-plein', 0, 0.03), rejet = acc('rejet', 0, 0.03)
  eaux.push(new Eau([new Vector3(prise.x + 0.12, RETENUE.y + 0.004, prise.z - 0.12), prise, bec], { largeur: 0.19, vitesse: 0.9, motif: 0.4, couleur: eau }))
  eaux.push(new Eau([bec, bec.clone().add(new Vector3(0, -0.03, 0.07)), new Vector3(bec.x, bac.y, bec.z + 0.1)], { genre: 'chute', largeur: 0.18, travers: new Vector3(1, 0, 0), vitesse: 1.3, motif: 0.35 }))
  // le bac, plein presque à ras bord ; l'eau y va doucement vers le trop-plein
  eaux.push(new Eau([bac.clone().add(new Vector3(-0.87, 0, 0)), bac.clone().add(new Vector3(0.87, 0, 0))], { largeur: 0.56, vitesse: 0.1, motif: 0.5, couleur: eau }))
  eaux.push(new Eau([new Vector3(bec.x, bac.y + 0.008, bec.z + 0.03), new Vector3(bec.x, bac.y + 0.008, bec.z + 0.36)], { genre: 'ecume', largeur: 0.32, vitesse: 0.4, motif: 0.25 }))
  // le trop-plein : la goulotte, puis un filet qui tombe dans le ruisseau
  const lit = bas[0].clone().lerp(bas[1], 1).y
  eaux.push(new Eau([trop, rejet], { largeur: 0.13, vitesse: 0.8, motif: 0.35, couleur: eau }))
  eaux.push(new Eau([rejet, rejet.clone().add(new Vector3(0.06, -0.04, 0)), new Vector3(rejet.x + 0.1, lit, rejet.z)], { genre: 'chute', largeur: 0.16, travers: new Vector3(0.75, 0, 0.66), vitesse: 1.2, motif: 0.35 }))
  eaux.push(new Eau([new Vector3(1.9, lit + 0.012, rejet.z - 0.1), new Vector3(1.9, lit + 0.012, rejet.z + 0.4)], { genre: 'ecume', largeur: 0.3, vitesse: 0.6, motif: 0.25 }))
  // les petites chutes, là où la pente se raidit (au-dessus comme au-dessous)
  for (const pts of [haut, bas.slice(2)]) for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1]
    if (Math.abs(a.y - b.y) < 0.42 || i % 3 === 0) continue
    eaux.push(new Eau([a.clone().add(new Vector3(0, 0.01, 0)), a.clone().lerp(b, 0.5).setY((a.y + b.y) / 2 + 0.02), b.clone().add(new Vector3(0, 0.01, 0))], { genre: 'ecume', largeur: 0.42, vitesse: 1.1, motif: 0.45 }))
  }
  // la rivière du moulin, au fond de sa vallée à l'ouest (on la voit du ciel)
  const riv = Array.from({ length: 38 }, (_, i) => 62 - i * 4)
  eaux.push(new Eau(riv.map((Z) => { const [x, z] = depuisIle(centre(Z), Z); return new Vector3(x, niveauRiviere(Z) - ALPAGE.y, z) }).reverse(), { largeur: riv.map((Z) => largeur(Z)).reverse(), vitesse: 0.8, motif: 3, couleur: hexton('eau', 1.8) }))
  for (const e of eaux) groupe.add(e.mesh)

  // ─── Où rien ne pousse : la cour, la terrasse, le sentier, le chemin, le ruisseau, les meubles ─────────────
  const cour = (x: number, z: number) => x > -9 && x < 1.4 && z > -4.6 && z < 2.9
  const terrasse = (x: number, z: number) => x > TERRASSE.x0 - 0.3 && x < TERRASSE.x1 + 0.3 && z > TERRASSE.z0 - 0.3 && z < TERRASSE.z1 + 0.6
  const rocs = (x: number, z: number) => Math.hypot(x - ROCHERS.x, (z - ROCHERS.z + 2) * 0.8) < 4.2
  const surRuisseau = (x: number, z: number, m: number) => pres(FIL_HAUT, x, z)[0] < m || pres(FIL_BAS, x, z)[0] < m
  const surChemin = (x: number, z: number, m: number) => pres(SENTIER, x, z)[0] < m || pres(CHEMIN, x, z)[0] < m
  const cheneau = (x: number, z: number) => pres([[ABREUVOIR.x + 0.4, ABREUVOIR.z], [1.72, -7.2]], x, z)[0] < 0.6 || (Math.abs(x - ABREUVOIR.x) < 1.4 && z > -3.4 && z < -0.6)
  const devant = (x: number, z: number) => x > -6 && x < 9 && z > 0.5 && z < 14 && Math.abs(x - 1.5 + (z - 6) * 0.1) < 3.4   // l'axe de la caméra
  const libre = (x: number, z: number, m = 0.6) => !cour(x, z) && !terrasse(x, z) && !rocs(x, z) && !surRuisseau(x, z, m) && !surChemin(x, z, m) && !cheneau(x, z)
  const raide = (x: number, z: number) => Math.hypot(hauteur(x + 1, z) - hauteur(x - 1, z), hauteur(x, z + 1) - hauteur(x, z - 1)) / 2

  // les rochers semés dans les prés, et les cailloux du ruisseau
  groupe.add(rochers([
    ...semer(55, -30, 36, -46, 30, (x, z) => libre(x, z, 0.9) && !devant(x, z) && hauteur(x, z) < 16, 8).map(([x, z], i) => [x, z, 0.3 + (i % 5) * 0.18] as [number, number, number]),
    ...semer(70, -6, 22, -44, 34, (x, z) => surRuisseau(x, z, 0.32) && !cheneau(x, z) && !cour(x, z), 36).map(([x, z], i) => [x, z, 0.05 + (i % 3) * 0.03] as [number, number, number]),
    ...semer(30, -8.6, 1.1, -4.2, 2.6, (x, z) => (Math.abs(x + 4) > 2.4 || z > -1) && Math.hypot(x + 0.4, z - 0.4) > 1.2, 37).map(([x, z], i) => [x, z, 0.03 + (i % 4) * 0.012] as [number, number, number]),
  ], hauteur, hexton('pierre', 2.1)))
  // le gué : trois pierres plates dans le ruisseau du bas, là où passe le chemin vers les rochers (par l'est de l'enclos)
  GUE.pierres.forEach(([x, z, r], i) => {
    const p = new Mesh(new CylinderGeometry(r, r * 1.15, 0.36, 8), new MeshStandardMaterial({ color: hexton('pierre', 2.3 + 0.15 * (i % 2)), flatShading: true, roughness: 0.9 }))
    p.position.set(x, GUE.y - 0.18, z)
    p.rotation.y = i * 1.3
    p.scale.z = 0.88
    p.castShadow = p.receiveShadow = true
    groupe.add(p)
  })
  // la forêt : les Murmures en bas au sud-ouest (épaisse), des sapins épars sur les pentes ; au loin, des forêts simples
  const arbres = new Group()
  groupe.add(arbres)
  function planter(modele: Object3D, liste: [number, number][], e0: number, e1: number, h = hauteur): void {
    liste.forEach(([x, z], i) => {
      const c = modele.clone()
      c.visible = true
      c.position.set(x, h(x, z) - 0.05, z)
      c.rotation.y = i * 2.4
      c.scale.setScalar(e0 + ((i * 37) % 10) / 10 * (e1 - e0))
      varier(c)
      arbres.add(c)
    })
  }
  const murmures = (x: number, z: number) => x - z * 0.6 < -10 && z > 2 && (x < -11 || z > 9)          // la forêt des Murmures, en bas à gauche
  planter(M('modele.sapin').racine, semer(90, -32, 30, -2, 34, (x, z) => libre(x, z, 1.4) && murmures(x, z), 3), 1.1, 1.8)
  // Le sentier qui part vers l'observatoire (scene/alpage.lieu.json) n'est pas dessiné, mais Plume y passe : un sapin trop près se pousse sur le côté.
  const CRETE: [number, number][] = [[-2.6, 1.6], [-6.5, 2.2], [-10.5, 1.0], [-14, -0.5], [-18, -2]]
  const horsDeLaCrete = ([x, z]: [number, number]): [number, number] => {
    for (let e = 0; e < 3; e += 0.1) for (const s of [1, -1]) if (pres(CRETE, x - 0.3 * s * e, z + 0.95 * s * e)[0] > 1.6) return [x - 0.3 * s * e, z + 0.95 * s * e]
    return [x, z]
  }
  planter(M('modele.sapin').racine, semer(20, -32, 38, -48, 34, (x, z) => libre(x, z, 1.4) && !murmures(x, z) && !devant(x, z) && Math.hypot(x, z) > 9 && hauteur(x, z) < 11 && Math.abs(x - 2) > 9, 4).map(horsDeLaCrete), 0.9, 1.5)
  planter(M('modele.arbre').racine, semer(14, -32, 30, 0, 34, (x, z) => libre(x, z, 1.2) && murmures(x, z), 6), 0.8, 1.1)
  planter(M('modele.bouleau').racine, semer(6, -16, 18, -2, 16, (x, z) => libre(x, z, 1.0) && !devant(x, z) && Math.hypot(x, z) > 7 && !(x > 4 && z < 2), 32), 0.9, 1.2)
  // au loin, les bois de l'île, là où elle les a (`bois`, ile-relief.ts) ; quelques sapins dans les prés
  const foret = semer(1500, -230, 100, -170, 120, (x, z) => { const y = hauteur(x, z); return y > MER_Y + 3 && y < 14 && Math.hypot(x, z) > 40 && raide(x, z) < 1 && bois(...versIle(x, z)) > 0.25 + 0.7 * hasardEn(x, z) }, 13)
  groupe.add(bosquet(foret.map(([x, z], i) => [x, z, 1.5 + (i % 7) * 0.2]), dessine, hexton('sapin', 1.6)))
  // au plus près de la ferme : des buissons, des fougères au pied des murs, des fleurs, une souche
  planter(M('modele.buisson').racine, [[-9.4, -2.6], [-9.0, 0.4], [0.2, -5.6], [-0.4, 3.2], [10.6, -1.1]], 0.7, 1.0)
  planter(M('modele.fougere').racine, [[-6.6, -3.0], [-9.3, -1.4], [2.6, -2.6], [11.0, -4.2], [-1.2, -4.6]], 0.8, 1.1)
  planter(M('modele.fleurs').racine, semer(28, -12, 16, -16, 12, (x, z) => libre(x, z) && !devant(x, z) && hauteur(x, z) < 4, 31), 0.8, 1.2)
  planter(M('modele.fleurs').racine, [[-8.0, 1.8], [0.4, -3.8], [4.1, 2.2]], 0.7, 0.9)
  planter(M('modele.souche').racine, [[-9.8, 2.2]], 0.9, 0.9)
  for (const id of ['modele.sapin', 'modele.arbre', 'modele.buisson', 'modele.fougere', 'modele.fleurs', 'modele.bouleau', 'modele.souche', 'modele.nuage']) M(id).racine.visible = false
  // l'herbe haute des prés (plus rase dans la cour et sur la terrasse broutée)
  groupe.add(touffes(semer(1100, -18, 24, -26, 18, (x, z) => libre(x, z, 0.4) && hauteur(x, z) < 9, 33).map(([x, z], i) => [x, z, 0.7 + (i % 5) * 0.15]), hauteur, [hexton('herbe', 1.6), hexton('herbe', 2.1), hexton('herbe', 1.3), hexton('herbe', 2.5)]))
  // les petits détails de forme (src/details.ts) : près de la ferme et le long des prés ; plus gros et plus épars au loin
  const T3 = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
  groupe.add(details({
    arbustes: T3(semer(200, -24, 28, -30, 20, (x, z) => libre(x, z) && !devant(x, z) && hauteur(x, z) < 12, 41), (i) => 0.45 + (i % 6) * 0.12),
    amas: [
      ...T3(semer(70, -24, 28, -30, 20, (x, z) => libre(x, z) && hauteur(x, z) < 14, 42), (i) => 0.4 + (i % 5) * 0.15),
      ...RUISSEAU_BAS.slice(1, 9).map(([x, z], i) => [x + (i % 2 ? 0.6 : -0.6), z - 0.1, 0.42] as [number, number, number]),
      ...RUISSEAU_HAUT.slice(2, 7).map(([x, z], i) => [x + (i % 2 ? 0.65 : -0.65), z, 0.5] as [number, number, number]).filter(([x, z]) => !cheneau(x, z)),
    ],
    arbrisseaux: T3(semer(30, -26, 30, -34, 22, (x, z) => libre(x, z, 1) && !devant(x, z) && hauteur(x, z) < 14 && !(x > 1 && x < 15 && z > -17 && z < 3), 43), (i) => 0.8 + (i % 5) * 0.15),
    bois: T3(semer(12, -14, 16, -10, 14, (x, z) => libre(x, z) && raide(x, z) < 0.2 && !devant(x, z), 44), (i) => 0.8 + (i % 3) * 0.2),
    fleurettes: T3(semer(260, -16, 20, -24, 16, (x, z) => libre(x, z, 0.4) && hauteur(x, z) < 8, 45), (i) => 0.8 + (i % 4) * 0.15),
  }, hauteur))
  const loin = (x: number, z: number) => Math.hypot(x, z + 4) > 22 && hauteur(x, z) > MER_Y + 6 && hauteur(x, z) < 11 && !surChemin(x, z, 1)
  groupe.add(details({
    arbustes: T3(semer(700, -90, 110, -150, 80, (x, z) => loin(x, z) && raide(x, z) < 0.55, 51), (i) => 1.2 + (i % 5) * 0.25),
    amas: T3(semer(300, -90, 110, -150, 80, (x, z) => loin(x, z) && raide(x, z) > 0.3 && raide(x, z) < 0.75, 52), (i) => 1.4 + (i % 4) * 0.4),
    arbrisseaux: T3(semer(220, -90, 110, -150, 80, (x, z) => loin(x, z) && raide(x, z) < 0.45, 53), (i) => 1.3 + (i % 5) * 0.2),
  }, dessine))
  // au premier plan, sur les côtés : de petits buissons bas
  groupe.add(details({
    arbustes: T3(semer(40, -10, 12, 2, 13, (x, z) => libre(x, z, 0.8) && !devant(x, z), 54), (i) => 0.35 + (i % 4) * 0.08),
    amas: T3(semer(18, -10, 12, 2, 13, (x, z) => libre(x, z, 0.8) && !devant(x, z), 55), (i) => 0.3 + (i % 3) * 0.1),
  }, hauteur))

  // ─── Les nuages : un banc qui barre le haut du sentier, d'autres accrochés au flanc de la montagne ─────────
  const nuage = M('modele.nuage').racine
  const nuages: { o: Object3D; x: number; z: number; v: number }[] = []
  // [x, z, hauteur au-dessus du sol dessiné, taille]
  const NUAGES: [number, number, number, number][] = [
    // le banc du sentier, au-dessus de ses derniers lacets (on y voit le sentier entrer)
    [-3.4, -41, 0.9, 1.9], [-7.5, -40.5, 1.2, 1.6], [0.8, -42, 1.0, 1.8], [-11, -42, 1.4, 1.5], [4.5, -43.5, 1.6, 1.6],
    [-1.8, -45, 2.0, 2.2], [-6.5, -45.5, 2.3, 1.9], [-14, -45, 2.0, 1.6],
    // la ceinture de la montagne, à mi-hauteur (le sommet et la lanterne restent au-dessus)
    [-20, -66, 2, 3.6], [-8, -62, 2, 4.0], [14, -63, 2, 3.8], [28, -70, 2, 3.4], [-34, -74, 2, 3.4], [40, -80, 3, 3.4],
  ]
  for (const [x, z, dy, e] of NUAGES) {
    const c = nuage.clone()
    c.visible = true
    c.traverse((m) => { const x = (m as Mesh).material as MeshStandardMaterial | undefined; if (x?.isMeshStandardMaterial) { const y = x.clone(); y.emissive = new Color('#FFFFFF'); y.emissiveIntensity = 0.45; (m as Mesh).material = y } })
    const y = dessine(x, z) + dy + e * 0.4
    c.position.set(x, y, z)
    c.scale.set(e * 1.3, e * 0.8, e)
    c.rotation.y = hasardEn(x, z) * 0.6 - 0.3
    groupe.add(c)
    nuages.push({ o: c, x, z, v: 0.15 + hasardEn(z, x) * 0.2 })
  }
  // le brouillard léger où entre le sentier (une nappe blanche, douce, au ras des derniers lacets)
  const voile = (() => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 64
    const g = cv.getContext('2d')!
    const d = g.createRadialGradient(32, 32, 2, 32, 32, 32)
    d.addColorStop(0, 'rgba(255,255,255,0.95)'); d.addColorStop(0.6, 'rgba(255,255,255,0.5)'); d.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = d
    g.fillRect(0, 0, 64, 64)
    return new CanvasTexture(cv)
  })()
  for (const [x, z, dy, s] of [[-3.0, -39.5, 1.0, 12], [3, -41, 1.4, 11], [-9, -40.5, 1.5, 11], [-3.4, -37.0, 0.6, 7]] as const) {
    const sp = new Sprite(new SpriteMaterial({ map: voile, transparent: true, depthWrite: false, opacity: 0.6 }))
    sp.position.set(x, dessine(x, z) + dy, z)
    sp.scale.set(s, s * 0.3, 1)
    groupe.add(sp)
  }

  // ─── La Grande Lanterne au sommet : sa lueur faible, qui vacille (le cristal est fendu) ───────────────────
  const lanterne = M('lanterne')
  lanterne.position.y = dessine(lanterne.position.x, lanterne.position.z) - 0.5     // sur le terrain tel qu'il est dessiné (grands triangles)
  const cristal = (() => { const a = lanterne.fiche.accroches!.find((x) => x.nom === 'cristal')!; lanterne.racine.updateMatrixWorld(true); return new Vector3(...a.centre).applyMatrix4(lanterne.racine.matrixWorld) })()
  const lueur = new Sprite(new SpriteMaterial({ map: voile, color: '#FFD98A', transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.5 }))
  lueur.position.copy(cristal)
  lueur.scale.setScalar(5)
  groupe.add(lueur)
  const feu = lanterneRallumee()              // après la fête : la lumière choisie, franche
  if (feu) { lueur.material.color.copy(feu); lueur.material.blending = NormalBlending; lueur.scale.setScalar(9) }

  // ─── Les papillons autour des fleurs ; l'état du matin ────────────────────────────────────────────────
  const papillons = ['papillon.1', 'papillon.2', 'papillon.3'].map((id) => M(id))
  const PAP: [number, number][] = [[-7.6, 1.2], [3.2, 2.0], [-1.0, -4.4]]
  separerArbres(groupe)          // tout est planté : aucun arbre dans un autre
  return {
    T, poses, M,
    etat(e) { montrer(poses.filter((p) => p.d.etats), e) },
    image(t) {
      coulerTout(eaux, t)
      for (const n of nuages) n.o.position.x = n.x + Math.sin(t * 0.05 * n.v + n.z) * 2.5
      lueur.material.opacity = feu ? 0.8 + 0.04 * Math.sin(t * 1.1) : 0.32 + 0.12 * Math.sin(t * 2.3) + 0.08 * Math.sin(t * 7.1 + 1)
      papillons.forEach((p, i) => {
        const [x, z] = PAP[i], a = t * 0.7 + i * 2.1
        p.position.set(x + Math.cos(a) * 0.6, hauteur(x, z) + 0.55 + Math.sin(t * 2.3 + i) * 0.12, z + Math.sin(a * 1.3) * 0.45)
        p.racine.rotation.set(0, -a - Math.PI / 2, 0)
        p.racine.scale.set(1, 1, 0.25 + 0.75 * Math.abs(Math.sin(t * 14 + i)))
      })
    },
  }
}
