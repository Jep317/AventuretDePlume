// Le monde de l'observatoire du professeur Anatole (lot MO du chapitre « Là-haut », 22/12), commun au décor
// (observatoire.ts) et à la future page jouable de la montée (lot JLM) : ciel, terrain (le lointain de la halte,
// décalé), la source qui tombe en cascades vers la vallée, la rivière en bas, l'escalier de pierre, rochers, arbres et
// petits détails (charte des matières), la Grande Lanterne et sa lueur (src/grande-lanterne.ts), la chambre éclairée,
// les miroirs (couverts / intacts / fêlés), Anatole couché, le jour et le soir (src/attendre.ts, Crepuscule).
// Rien ici ne connaît l'histoire ni les boutons d'une page.
import { BoxGeometry, Color, Fog, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, PointLight, Quaternion, Vector3, type DirectionalLight } from 'three'
import { Crepuscule } from './attendre'
import { ajouter, animer, lire, placer, type Pose } from './decor'
import { nature } from './details'
import { Eau, coulerTout } from './eau'
import { HaloLanterne, lueur } from './grande-lanterne'
import { cheminDoux } from './chemins'
import { hexton, ton } from './matieres'
import { CHEMIN, distLigne, hauteur, HALTE, LARGEUR_CHEMIN, LARGEUR_SOURCE, MER, niveauChemin, niveauSource, riviereLargeur, riviereNiveau, riviereX, SOURCE, sommet, surChemin, teinte, terreBattue, TERRASSE } from './observatoire-relief'
import { separerArbres, varier } from './arbres'
import { bosquet, rochers, semer, surMaillage, terrain, touffes } from './relief'
import type { Rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import FICHIER from '../scene/observatoire.decor.json'

export const DECOR = lire(FICHIER)
/** L'état des grands miroirs après la nuit de tempête (le moteur choisit ; la page d'essai a trois boutons). */
export type EtatMiroirs = 'couverts' | 'intacts' | 'feles'
/** Ce qu'on regarde à la grande lunette. */
export type Cible = 'lanterne'

interface MondeObservatoire {
  T: Tableau
  poses: Pose[]
  M: (id: string) => Objet
  ciel: Crepuscule
  tube: Object3D
  cible(nom: Cible): { p: Vector3; champ: number }
  /** L'œil de la lunette (devant l'objectif, sur l'axe du tube). */
  oculaire(): Vector3
  miroirs(e: EtatMiroirs): void
  /** Anatole dans son lit (true), ou le lit vide (false). */
  couche(oui: boolean): void
  /** Le monde à l'instant t : l'eau coule, la lanterne vacille, les papillons volent, le ciel tourne. */
  image(t: number, dt: number): void
}

/** Monte l'observatoire. `anatole` : le professeur est là (couché dans son lit). */
export async function monterObservatoire(R: Rendu, res: Ressources, png: (c: string) => string, o: { anatole?: boolean } = {}): Promise<MondeObservatoire> {
  // ─── Dehors : ciel clair, la montagne et la mer dans la brume, soleil de l'après-midi venu de l'ouest ──
  R.monde.background = new Color('#CFE7F3')
  R.monde.fog = new Fog('#CFE7F3', 50, 420)
  R.camera.far = 900
  R.camera.updateProjectionMatrix()
  R.orbit.maxDistance = 60
  R.monde.traverse((x) => {
    const l = x as DirectionalLight
    if (l.isDirectionalLight && l.castShadow) {
      l.position.set(-7, 11, 7)
      Object.assign(l.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 45 })
      l.shadow.camera.updateProjectionMatrix()
    }
  })

  const persos = o.anatole === false ? [] : [{ id: 'anatole', modele: 'anatole', en: [-2.4, -3.6], lacet: 0 }]
  const def = ajouter({ nom: 'observatoire', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [1.2, 3.6], lacet: 0 }, ...persos], jeu: 0.002 } as unknown as DefTableau, DECOR)
  const T = await Tableau.monter(def, res)
  const poses = placer(T, DECOR)
  for (const p of poses) if (!p.d.sur) { p.o.position.y += hauteur(p.d.en[0], p.d.en[1]); p.y = p.o.position.y }
  await R.habiller(T, png)
  const M = (id: string) => { const x = T.meubles.get(id); if (!x) throw new Error(`pas de meuble « ${id} »`); return x }

  // ─── Le terrain (fin près, moyen jusqu'à la montagne, grand pas au loin), la mer ──────────────────
  const PRES = { x0: -26, x1: 24, z0: -24, z1: 44, pas: 0.4 }
  R.monde.add(cheminDoux(terrain(hauteur, (x, y, z, p, b) => teinte(x, y, z, p, b, false), PRES), terreBattue, [ton('terre', 2.1), ton('terre', 2.5)], PRES))
  R.monde.add(terrain(hauteur, teinte, { x0: -60, x1: 70, z0: -110, z1: -24, pas: 1.5 }))
  R.monde.add(terrain(hauteur, teinte, { x0: -60, x1: -26, z0: -24, z1: 60, pas: 1.5 }))
  R.monde.add(terrain(hauteur, teinte, { x0: 24, x1: 70, z0: -24, z1: 60, pas: 1.5 }))
  const LOIN = { x0: -340, x1: 340, z0: -340, z1: 240, pas: 5, trou: [-59, 69, -109, 59] as [number, number, number, number] }
  R.monde.add(terrain(hauteur, teinte, LOIN))
  const dessine = surMaillage(hauteur, LOIN)
  const mer = new Mesh(new PlaneGeometry(1600, 1600), new MeshStandardMaterial({ color: hexton('eau', 1.6), roughness: 0.35 }))
  mer.rotation.x = -Math.PI / 2
  mer.position.set(0, MER - 0.02, 0)
  R.monde.add(mer)

  // ─── L'eau qui coule : la rivière dans la vallée, la source (nappe, écume aux marches, cascades vers la vallée) ──
  const eaux: Eau[] = []
  {
    const pts: Vector3[] = []
    for (let z = -90; z <= 70; z += 1) pts.push(new Vector3(riviereX(z), Math.max(MER, riviereNiveau(z)), z))
    eaux.push(new Eau(pts, { largeur: pts.map((p) => riviereLargeur(p.z) + 0.6), vitesse: 0.5, motif: 1.8 }))
    const r: Vector3[] = []
    for (let i = 0; i < SOURCE.length - 1; i++) {
      const [x0, z0] = SOURCE[i], [x1, z1] = SOURCE[i + 1]
      const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25))
      for (let k = 0; k < n; k++) { const t = k / n; r.push(new Vector3(x0 + (x1 - x0) * t, niveauSource(i + t) + 0.01, z0 + (z1 - z0) * t)) }
    }
    eaux.push(new Eau(r, { largeur: LARGEUR_SOURCE + 0.08, vitesse: 0.8, motif: 0.5 }))
    for (let i = 1; i < r.length - 4; i++) {
      const p = (r[i - 1].y - r[i + 3].y) / r[i - 1].distanceTo(r[i + 3])
      if (p > 0.3 && i % 2 === 0) eaux.push(new Eau([r[i - 1], r[i], r[i + 1], r[i + 2]].map((q) => q.clone().setY(q.y + 0.015)), { genre: p > 0.8 ? 'chute' : 'ecume', largeur: LARGEUR_SOURCE * 0.9, vitesse: 1.1, motif: 0.35 }))
    }
  }
  for (const e of eaux) R.monde.add(e.mesh)

  // ─── L'escalier de pierre : des marches posées sur le chemin là où il descend vite ────────────────
  {
    const marches: Matrix4[] = []
    const L = (() => { let s = 0; for (let i = 0; i < CHEMIN.length - 1; i++) s += Math.hypot(CHEMIN[i + 1][0] - CHEMIN[i][0], CHEMIN[i + 1][1] - CHEMIN[i][1]); return s })()
    const point = (d: number) => {
      let reste = d
      for (let i = 0; i < CHEMIN.length - 1; i++) {
        const [x0, z0] = CHEMIN[i], [x1, z1] = CHEMIN[i + 1], l = Math.hypot(x1 - x0, z1 - z0)
        if (reste <= l || i === CHEMIN.length - 2) { const t = Math.min(1, reste / l); return { x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, s: i + t, a: Math.atan2(x1 - x0, z1 - z0) } }
        reste -= l
      }
      return { x: 0, z: 0, s: 0, a: 0 }
    }
    let haut = 0
    for (let d = 0.4; d < L - 4; d += 0.05) {
      const p = point(d), y = niveauChemin(p.s)
      if (haut - y < 0.16) continue                        // une marche tous les 16 cm de descente
      const pente = (niveauChemin(point(d - 0.3).s) - niveauChemin(point(d + 0.3).s)) / 0.6
      haut = y
      if (pente < 0.2) continue                            // là où c'est doux, le sentier suffit
      const m = new Matrix4().compose(new Vector3(p.x, y - 0.04, p.z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), p.a + Math.sin(d * 7) * 0.05), new Vector3(LARGEUR_CHEMIN * (0.92 + 0.08 * Math.sin(d * 3.1)), 1, 1))
      marches.push(m)
    }
    const geo = new BoxGeometry(1, 0.2, 0.42)
    geo.translate(0, 0, 0.12)
    const im = new InstancedMesh(geo, new MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.9, flatShading: true }), marches.length)
    marches.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, ton('pierre', 1.7 + ((i * 37) % 7) / 10)) })
    im.castShadow = im.receiveShadow = true
    R.monde.add(im)
  }

  // ─── La Grande Lanterne : au vrai sommet, une lueur faible qui vacille ──────────────────────────
  const lanterne = M('lanterne')
  { const s = sommet(); lanterne.position.set(s.x, s.y - 0.6, s.z); poses.find((p) => p.d.id === 'lanterne')!.y = s.y - 0.6 }
  const grande = new HaloLanterne(lanterne)
  R.monde.add(grande.halo, grande.feu)

  // ─── Rochers, arbres, petits détails ──────────────────────────────────────────────────────────────
  const surSource = (x: number, z: number, m: number) => distLigne(x, z, SOURCE)[0] < LARGEUR_SOURCE / 2 + m
  const terrasse = (x: number, z: number, m = 0) => Math.hypot((x - TERRASSE.x) / (TERRASSE.rx + m), (z - TERRASSE.z) / (TERRASSE.rz + m)) < 1
  const riviere = (x: number, z: number) => Math.abs(x - riviereX(z)) < riviereLargeur(z) / 2 + 2
  const lanternePos = lanterne.position.clone()
  /** Les vues gardées dégagées : vers la montagne (la Lanterne) depuis la terrasse et la lunette, vers la halte en bas. */
  const VISEES = [Math.atan2(lanternePos.x, -lanternePos.z), Math.atan2(HALTE.x, -HALTE.z)]
  const dansLaVue = (x: number, z: number) => Math.hypot(x, z) < 90 && VISEES.some((a) => Math.abs(Math.atan2(x, -z) - a) < 0.16)
  /** Entre les caméras des vues (au sud et au sud-ouest) et la terrasse : rien de haut. */
  const devant = (x: number, z: number) => x > -10 && x < 12 && z > 3 && z < 22
  const libre = (x: number, z: number, m = 1.2) => !terrasse(x, z, 1.2 + m) && !surChemin(x, z, m) && !surSource(x, z, m * 0.6) && !riviere(x, z) && !dansLaVue(x, z)
  R.monde.add(rochers([
    // les rochers d'où sort la source, et ceux du bord de la falaise
    [SOURCE[0][0] + 0.6, SOURCE[0][1] - 0.6, 0.9], [SOURCE[0][0] - 0.4, SOURCE[0][1] - 1.0, 0.7], [SOURCE[0][0] + 1.5, SOURCE[0][1] + 0.2, 0.6],
    [-8.8, -1.4, 0.8], [-9.6, 1.8, 0.6], [-8.2, 4.4, 0.7], [-7.6, 7.4, 0.5], [8.6, -2.5, 0.55], [9.2, 2.4, 0.5],
    ...SOURCE.slice(1, -1).flatMap(([x, z], i) => [[x + 0.5, z + 0.35, 0.25 + (i % 3) * 0.08], [x - 0.45, z - 0.3, 0.2]] as [number, number, number][]),
    ...semer(60, -30, 30, -30, 44, (x, z) => libre(x, z, 0.5) && !devant(x, z), 7).map(([x, z], i) => [x, z, 0.3 + (i % 5) * 0.16] as [number, number, number]),
  ], hauteur, hexton('pierre', 2.0)))
  R.monde.add(bosquet(semer(900, -320, 320, -320, 220, (x, z) => { const y = hauteur(x, z) + 22.7; return y > -6 && y < 36 && Math.hypot(x, z) > 40 && !dansLaVue(x, z) && !riviere(x, z) }, 13).map(([x, z], i) => [x, z, 1.6 + (i % 7) * 0.25]), dessine, hexton('sapin', 1.6)))
  const arbres = new Group()
  R.monde.add(arbres)
  function planter(modele: Object3D, liste: [number, number][], e0: number, e1: number): void {
    liste.forEach(([x, z], i) => {
      const c = modele.clone()
      c.visible = true
      c.position.set(x, hauteur(x, z) - 0.05, z)
      c.rotation.y = i * 2.4
      c.scale.setScalar(e0 + (((i * 37) % 10) / 10) * (e1 - e0))
      varier(c)
      arbres.add(c)
    })
  }
  // des sapins sur les pentes (plus serrés au nord-est, vers la montagne), quelques feuillus et bouleaux près de la terrasse
  planter(M('modele.sapin').racine, semer(80, -40, 40, -40, -4, (x, z) => libre(x, z) && hauteur(x, z) > -20, 3), 1.1, 1.9)
  planter(M('modele.sapin').racine, semer(50, -40, 40, -4, 44, (x, z) => libre(x, z, 1.6) && !devant(x, z), 4), 1.0, 1.7)
  planter(M('modele.arbre').racine, semer(14, -16, 16, -14, 16, (x, z) => libre(x, z, 1.4) && !devant(x, z), 6), 0.85, 1.2)
  planter(M('modele.souche').racine, [[-6.9, 4.6], [8.0, 5.0]], 0.8, 0.9)
  const bord = (x: number, z: number) => terrasse(x, z, 2.4) && !terrasse(x, z, 0.3) && !surChemin(x, z, 0.6) && !surSource(x, z, 0.4)
  // Le sentier de crête n'est pas dessiné, mais Plume y passe : un buisson ou un arbre qui le barrait se pousse sur le côté (Jérémie, 24/12).
  const CRETE = [[4.9, 2.9], [7.5, 1.0], [10.5, -1.0], [13, -3]] as [number, number][]
  const horsDeLaCrete = ([x, z]: [number, number]): [number, number] => {
    for (let e = 0; e < 3; e += 0.1) for (const s of [1, -1]) if (distLigne(x + 0.6 * s * e, z + 0.8 * s * e, CRETE)[0] > 1.25) return [x + 0.6 * s * e, z + 0.8 * s * e]
    return [x, z]
  }
  planter(M('modele.bouleau').racine, ([[-8.4, -5.6], [7.8, -6.6], [9.4, -0.6], [-9.2, 5.6]] as [number, number][]).map(horsDeLaCrete), 0.9, 1.15)
  planter(M('modele.buisson').racine, semer(16, -12, 12, -12, 10, (x, z) => bord(x, z) && !(z > 2.5 && Math.abs(x - 1.5) < 4), 21).map(horsDeLaCrete), 0.7, 1.1)
  planter(M('modele.fougere').racine, semer(14, -12, 12, -12, 10, (x, z) => bord(x, z) && z < 2, 22).map(horsDeLaCrete), 0.8, 1.2)
  planter(M('modele.fleurs').racine, [[-3.8, 0.4], [-1.2, -1.0], [1.4, -1.5], [-6.0, -0.8], [5.8, -2.4], [-0.6, 2.8]], 0.7, 0.9)
  for (const id of ['modele.sapin', 'modele.arbre', 'modele.buisson', 'modele.fougere', 'modele.fleurs', 'modele.bouleau', 'modele.souche']) M(id).racine.visible = false
  // l'herbe rase de la terrasse, plus haute autour ; les petits détails (src/details.ts) : jamais sur la terrasse ni le chemin
  R.monde.add(touffes(semer(900, -16, 16, -14, 22, (x, z) => !surChemin(x, z, 0.3) && !surSource(x, z, 0.25) && !terrasse(x, z, -0.6) && hauteur(x, z) > -14, 33).map(([x, z], i) => [x, z, 0.7 + (i % 5) * 0.15]), hauteur, [hexton('herbe', 1.6), hexton('herbe', 2.1), hexton('herbe', 1.3), hexton('herbe', 2.5)]))
  const sol = (x: number, z: number) => !terrasse(x, z, 0.2) && !surChemin(x, z, 0.45) && !surSource(x, z, 0.35) && !riviere(x, z)
  const L3 = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
  R.monde.add(nature({
    arbustes: L3(semer(240, -24, 24, -22, 30, (x, z) => sol(x, z) && !(devant(x, z) && Math.abs(x - 3) < 3.5), 41), (i) => 0.5 + (i % 6) * 0.12),
    amas: [
      ...L3(semer(70, -24, 24, -22, 30, (x, z) => sol(x, z), 42), (i) => 0.4 + (i % 5) * 0.15),
      ...SOURCE.slice(1, 9).map(([x, z], i) => [x + (i % 2 ? 0.55 : -0.55), z - 0.15, 0.45] as [number, number, number]),
    ],
    arbrisseaux: L3(semer(50, -26, 26, -24, 30, (x, z) => libre(x, z) && !devant(x, z), 43), (i) => 0.8 + (i % 5) * 0.15),
    bois: L3(semer(12, -14, 14, -12, 14, (x, z) => sol(x, z) && hauteur(x, z) > -3 && !devant(x, z), 44), (i) => 0.8 + (i % 3) * 0.2),
    fleurettes: L3(semer(200, -12, 12, -10, 14, (x, z) => !surChemin(x, z, 0.35) && !surSource(x, z, 0.3) && hauteur(x, z) > -6 && !(terrasse(x, z, -2.5)), 45), (i) => 0.8 + (i % 4) * 0.15),
  }, hauteur))
  const raide = (x: number, z: number) => Math.hypot(hauteur(x + 1, z) - hauteur(x - 1, z), hauteur(x, z + 1) - hauteur(x, z - 1)) / 2
  const auLoin = (x: number, z: number) => Math.hypot(x, z) > 22 && !riviere(x, z) && hauteur(x, z) < 30
  R.monde.add(nature({
    arbustes: L3(semer(600, -70, 90, -120, 60, (x, z) => auLoin(x, z) && raide(x, z) < 0.55, 51), (i) => 1.2 + (i % 5) * 0.25),
    amas: L3(semer(260, -70, 90, -120, 60, (x, z) => auLoin(x, z) && raide(x, z) > 0.3 && raide(x, z) < 0.7, 52), (i) => 1.4 + (i % 4) * 0.4),
    arbrisseaux: L3(semer(220, -70, 90, -120, 60, (x, z) => auLoin(x, z) && raide(x, z) < 0.45 && !dansLaVue(x, z), 53), (i) => 1.3 + (i % 5) * 0.2),
  }, dessine))

  // ─── La chambre : une lumière douce le jour (on voit le lit par la fenêtre), chaude le soir ────────
  const maison = M('maison')
  const chambre = new PointLight('#FFE7B8', 0.5, 4.5, 1.5)
  chambre.position.copy(maison.position).add(new Vector3(0.2, 1.4, 0.1))
  R.monde.add(chambre)
  const lampe = lueur('#FFD27A')
  lampe.position.copy(maison.position).add(new Vector3(-0.6, 1.55, -1.0))
  lampe.scale.setScalar(0.6)
  lampe.material.opacity = 0
  R.monde.add(lampe)
  // le réverbère du haut de l'escalier s'allume le soir
  const rev = M('reverbere')
  const feu = lueur('#FFD98A')
  rev.racine.updateMatrixWorld(true)
  { let h = 0; rev.racine.traverse((x) => { const m = x as Mesh; if (m.isMesh) { m.geometry.computeBoundingBox(); h = Math.max(h, m.geometry.boundingBox!.max.y) } }); feu.position.copy(rev.position).add(new Vector3(0, h - 0.12, 0)) }
  feu.scale.setScalar(0.9)
  feu.material.opacity = 0
  R.monde.add(feu)

  // ─── Le jour, le soir (geste commun « attendre », src/attendre.ts) : le volet du dôme s'ouvre, les lumières s'allument ──
  const volet = M('volet').racine
  const ciel = new Crepuscule(R, {
    cap: Math.atan2(-7.4, -7.4),
    soir: '#D99A7E',
    baisse: 0.5,
    quand(u) {
      volet.rotation.x = -1.25 * u
      chambre.intensity = 0.5 + 1.6 * u
      lampe.material.opacity = 0.85 * u
      feu.material.opacity = 0.9 * Math.max(0, u - 0.3) / 0.7
      grande.force = 1 + 0.6 * u
    },
  })

  // ─── Les miroirs, Anatole ─────────────────────────────────────────────────────────────────────
  function miroirs(e: EtatMiroirs): void {
    for (let i = 1; i <= 3; i++) {
      M(`miroir.${i}`).racine.visible = e !== 'feles'
      M(`miroir.${i}.bache`).racine.visible = e === 'couverts'
      M(`miroir.${i}.fele`).racine.visible = M(`miroir.${i}.eclats`).racine.visible = e === 'feles'
    }
  }
  const anatole = T.persos.get('anatole')
  const lit = M('lit')
  function coucher(): void {
    if (!anatole) return
    // Couché sur le dos, la tête sur l'oreiller (vers +x du lit) : le dos (-z du personnage) sur le matelas.
    const place = lit.fiche.places!['anatole.lit']
    anatole.racine.rotation.order = 'YXZ'
    anatole.racine.rotation.set(-Math.PI / 2, lit.racine.rotation.y - Math.PI / 2, 0)
    anatole.racine.position.set(0, 0, 0)
    anatole.racine.updateMatrixWorld(true)
    anatole.mouvoir(0)
    anatole.racine.updateMatrixWorld(true)
    const tete = anatole.position('head')
    const c = new Vector3(place.en[0] - 0.14, 0, place.en[1]).applyQuaternion(lit.racine.quaternion).add(lit.racine.position)
    anatole.racine.position.set(c.x - tete.y, 0, c.z)
    anatole.racine.updateMatrixWorld(true)
    // le dos sur le matelas : le bassin et la tête (leurs os) à quelques centimètres au-dessus
    const monde = (os: string) => anatole.versMonde(anatole.position(os))
    const bas = Math.min(monde('hips').y, monde('head').y)
    anatole.racine.position.y = lit.racine.position.y + (place.y as number) + 0.1 - bas
    anatole.racine.updateMatrixWorld(true)
    anatole.exprimer({ endormi: 1 })
  }
  coucher()

  // ─── La lunette : ce qu'elle regarde ─────────────────────────────────────────────────────────────
  const tube = M('tube').racine
  const CIBLES: Record<Cible, () => { p: Vector3; champ: number }> = {
    lanterne: () => ({ p: grande.cristal.clone().add(new Vector3(0, -0.3, 0)), champ: 6 }),
  }
  separerArbres(R.monde)          // tout est planté : aucun arbre dans un autre

  return {
    T, poses, M, ciel, tube,
    cible: (nom) => CIBLES[nom](),
    oculaire: () => { tube.updateMatrixWorld(true); return new Vector3(0, 0, -1.45).applyMatrix4(tube.matrixWorld) },
    miroirs,
    couche(oui) {
      M('edredon').racine.visible = oui
      if (anatole) anatole.racine.visible = oui
    },
    image(t, dt) {
      animer(poses, t)
      for (const [i, p] of poses.entries()) {
        if (!(p.d.id ?? '').startsWith('papillon.')) continue
        const [x, z] = p.d.en, a = t * 0.7 + i
        p.o.position.set(x + Math.cos(a) * 0.6, p.y + Math.sin(t * 2.3 + i) * 0.12, z + Math.sin(a * 1.3) * 0.45)
        p.o.racine.rotation.set(0, -a - Math.PI / 2, 0)
        p.o.racine.scale.set(1, 1, 0.25 + 0.75 * Math.abs(Math.sin(t * 14 + i)))
      }
      coulerTout(eaux, t)
      grande.image(t)
      ciel.image(dt)
      if (anatole?.racine.visible) {
        // il dort : le corps au repos (sans poser les pieds : il est couché), le souffle soulève à peine l'édredon
        anatole.mouvoir(t * 0.5)
        anatole.racine.updateMatrixWorld(true)
        M('edredon').racine.scale.y = 1 + 0.03 * Math.sin(t * 1.6)
      }
    },
  }
}
