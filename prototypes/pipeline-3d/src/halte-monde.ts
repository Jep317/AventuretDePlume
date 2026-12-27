// Le monde de la halte de la rive est et de la lisière, commun au décor (halte.ts, lot RE) et à la rive est jouable
// (rive-est.ts, lot JR) : ciel, terrain, mer, rivière et ruisseau qui coulent, rochers, arbres, la Grande Lanterne et
// sa lueur qui vacille, le baromètre (l'aiguille sur l'un des quatre mots), la longue-vue et ce qu'elle regarde.
// Sorti de halte.ts au deuxième usage (21/12, lot JR). Rien ici ne connaît l'histoire ni les boutons d'une page.
import { separerArbres, varier } from './arbres'
import { Color, Fog, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Vector3, type DirectionalLight, type Object3D } from 'three'
import { ajouter, animer, lire, placer, type Pose } from './decor'
import { lireFarces, monterFarces, type Farces } from './farces'
import { Eau, coulerTout } from './eau'
import { nature as details } from './details'
import { HaloLanterne } from './grande-lanterne'
import { cheminDoux } from './chemins'
import { hexton, ton } from './matieres'
import { bosquet, rochers, semer, surMaillage, terrain, touffes } from './relief'
import { distLigne, hauteur, sommet, LARGEUR_RUISSEAU, largeurRuisseau, LISIERE, MER, niveauRuisseau, PONT, presDeLaSortie, RONDINS, riviereLargeur, riviereNiveau, riviereX, RUISSEAU, SOMMET, surChemin, teinte, terreBattue, VOIE_Z } from './halte-relief'
import { nommerLesWagons, TrainVivant } from './train-vif'
import type { Rendu } from './rendu'
import { Tableau, type DefTableau, type Objet, type Ressources } from './tableau'
import FICHIER from '../scene/halte.decor.json'

export const DECOR = lire(FICHIER)
/** Les quatre mots du baromètre et l'angle de l'aiguille sur chacun (halte_station.MOTS). */
export const ETATS = { tempete: 160, pluie: 118, variable: 62, beau: 20 } as const
export type EtatBarometre = keyof typeof ETATS
/** Ce qu'on regarde à la longue-vue : où viser, combien de mètres voir dans le rond. */
export type Cible = 'lanterne' | 'alpage' | 'observatoire'

interface MondeHalte {
  T: Tableau
  poses: Pose[]
  M: (id: string) => Objet
  /** Le point visé à la longue-vue et la largeur vue dans le rond (m). */
  cible(nom: Cible): { p: Vector3; champ: number }
  /** L'œil de la longue-vue (devant l'objectif, sur l'axe du tube). */
  oculaire(): Vector3
  tube: Object3D
  /** L'aiguille du baromètre va vers ce mot (`tout de suite` : sans tourner). */
  barometre(e: EtatBarometre, toutDeSuite?: boolean): void
  /** Les farces au toucher de la halte et de la lisière (lot F4 ; déclarées dans scene/halte.decor.json). La page les
   *  touche après la navigation, sous son verrou (src/farces.ts). */
  farces: Farces
  /** Le monde à l'instant t : l'eau coule, la lanterne vacille, les papillons volent, l'aiguille tourne. */
  image(t: number, dt: number): void
}

/** Monte la halte et la lisière. `personnages` : ceux que la page ajoute à Plume (Margot…). */
export async function monterHalte(R: Rendu, res: Ressources, png: (c: string) => string, personnages: unknown[] = []): Promise<MondeHalte> {
  // ─── Dehors : ciel clair, lointain dans la brume (la montagne est à 115 m), soleil de l'après-midi ──
  R.monde.background = new Color('#CFE7F3')
  R.monde.fog = new Fog('#CFE7F3', 45, 420)
  R.camera.far = 900
  R.camera.updateProjectionMatrix()
  R.orbit.maxDistance = 60
  R.monde.traverse((o) => {
    const l = o as DirectionalLight
    if (l.isDirectionalLight && l.castShadow) {
      l.position.set(6, 12, 8)
      Object.assign(l.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, near: 1, far: 45 })
      l.shadow.camera.updateProjectionMatrix()
    }
  })

  const def = ajouter({ nom: 'halte', meubles: [], objets: [], personnages: [{ id: 'plume', modele: 'plume', en: [0.6, -1.45], lacet: 0 }, ...personnages], jeu: 0.002 } as unknown as DefTableau, DECOR)
  const T = await Tableau.monter(def, res)
  const poses = placer(T, DECOR)
  // Tout est posé sur le terrain (ce qui est accroché suit son porteur).
  // La voie et son pont, eux, sont de niveau (y = 0) : le terrain se creuse dessous.
  for (const p of poses) if (!p.d.sur && !/^(voie_|halte_pont$)/.test(p.d.objet)) { p.o.position.y += hauteur(p.d.en[0], p.d.en[1]); p.y = p.o.position.y }
  // Les passerelles de rondins s'appuient sur leurs deux rives (src/rondins.ts).
  for (const [nom, r] of Object.entries(RONDINS)) { const p = poses.find((q) => q.d.id === `rondins.${nom}`)!; p.o.position.y = p.y = r.y; p.o.racine.rotation.set(0, r.lacet, r.pente, 'YXZ') }
  await R.habiller(T, png)
  const M = (id: string) => T.meubles.get(id)!
  const farces = monterFarces((id) => T.meubles.get(id), M('quai').racine.parent!, lireFarces(FICHIER))
  const plume = T.persos.get('plume')!
  plume.racine.position.y = 0.32

  // ─── Le terrain, la mer ───────────────────────────────────────────────────────────────────────────
  const PRES = { x0: -42, x1: 36, z0: -34, z1: 30, pas: 0.5, lisse: presDeLaSortie }, MOYEN = { x0: -42, x1: 72, z0: -82, z1: -34, pas: 1.5 }
  const herbe: typeof teinte = (x, y, z, p, b) => teinte(x, y, z, p, b, false)
  R.monde.add(cheminDoux(terrain(hauteur, herbe, PRES), terreBattue, [ton('terre', 2.2), ton('terre', 2.6)], PRES))
  // entre les deux, un pas moyen jusqu'à l'alpage et l'observatoire (vus à la longue-vue : le grand pas y fait des pics)
  R.monde.add(cheminDoux(terrain(hauteur, herbe, MOYEN), terreBattue, [ton('terre', 2.2), ton('terre', 2.6)], MOYEN, 0.2))
  R.monde.add(terrain(hauteur, teinte, { x0: 36, x1: 72, z0: -34, z1: 30, pas: 1.5 }))
  R.monde.add(terrain(hauteur, teinte, { x0: -340, x1: 340, z0: -340, z1: 200, pas: 5, trou: [-41, 71, -81, 29] }))
  const mer = new Mesh(new PlaneGeometry(1600, 1600), new MeshStandardMaterial({ color: '#4E9CC2', roughness: 0.35 }))
  mer.rotation.x = -Math.PI / 2
  mer.position.set(0, MER - 0.02, 0)
  R.monde.add(mer)

  // ─── L'eau qui coule : la rivière en bas, le ruisseau (nappe, écume aux marches, cascade vers la vallée) ──
  const eaux: Eau[] = []
  {
    const pts: Vector3[] = []
    for (let z = -70; z <= 80; z += 1) pts.push(new Vector3(riviereX(z), Math.max(MER, riviereNiveau(z)), z))
    eaux.push(new Eau(pts, { largeur: pts.map((p) => riviereLargeur(p.z) + 0.6), vitesse: 0.5, motif: 1.8 }))
    // le ruisseau : point par point le long de sa ligne, au niveau de l'eau
    const r: Vector3[] = []
    for (let i = 0; i < RUISSEAU.length - 1; i++) {
      const [x0, z0] = RUISSEAU[i], [x1, z1] = RUISSEAU[i + 1]
      const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25))
      for (let k = 0; k < n; k++) { const t = k / n; r.push(new Vector3(x0 + (x1 - x0) * t, niveauRuisseau(i + t) + 0.01, z0 + (z1 - z0) * t)) }
    }
    eaux.push(new Eau(r, { largeur: r.map((p) => largeurRuisseau(p.x, p.z) + 0.08), vitesse: 0.7, motif: 0.5 }))
    // de l'écume là où il descend vite (petites marches)
    for (let i = 1; i < r.length - 4; i++) {
      const pente = (r[i - 1].y - r[i + 3].y) / r[i - 1].distanceTo(r[i + 3])
      if (pente > 0.18 && i % 3 === 0) eaux.push(new Eau([r[i - 1], r[i], r[i + 1], r[i + 2]].map((p) => p.clone().setY(p.y + 0.012)), { genre: 'ecume', largeur: LARGEUR_RUISSEAU * 0.9, vitesse: 1.0, motif: 0.35 }))
    }
  }
  for (const e of eaux) R.monde.add(e.mesh)

  // ─── Rochers, arbres, forêts lointaines ──────────────────────────────────────────────────────────
  // La Grande Lanterne : au vrai sommet de la montagne (le relief a du bruit : le plus haut point près de SOMMET).
  const lanterne = M('lanterne')
  { const h = sommet(SOMMET.x, SOMMET.z); lanterne.position.set(h.x, h.y - 0.6, h.z); poses.find((p) => p.d.id === 'lanterne')!.y = h.y - 0.6 }
  /** Garde dégagées les vues de la clairière vers la montagne et vers ce qu'on regarde à la longue-vue (Jérémie :
   *  « clairière haute avec vue sur la montagne ») : pas d'arbre dans ces directions avant 80 m. */
  const VISEES = [lanterne.position, M('alpage').position, M('observatoire').position].map((p) => Math.atan2(p.x, -p.z))
  const dansLaVue = (x: number, z: number) => z < 0 && Math.hypot(x, z) < 80 && VISEES.some((a) => Math.abs(Math.atan2(x, -z) - a) < (Math.hypot(x, z) < 30 ? 0.3 : 0.2))
  const libre = (x: number, z: number, m = 1.2) => {
    if (surChemin(x, z, m) || distLigne(x, z, RUISSEAU)[0] < LARGEUR_RUISSEAU + m) return false
    if (Math.abs(z - VOIE_Z) < 1.6 + m && x < 3) return false
    if (x > -9 && x < 7.5 && z > -6 && z < 4) return false                                   // la clairière
    if (Math.hypot(x - LISIERE.x, z - LISIERE.z) < 6.5 || (x > 7 && x < 21 && z > -5.5 && z < 8)) return false                        // le replat de la lisière
    if (Math.abs(x - riviereX(z)) < riviereLargeur(z) / 2 + 1.5) return false
    return !dansLaVue(x, z)
  }
  /** Pas d'arbre entre les caméras des vues et le lieu (au sud de la voie, devant la halte et la lisière). */
  const devant = (x: number, z: number) => x > -16 && x < 19 && z > 1.2 && z < 20
  R.monde.add(rochers([[12.2, -7.4, 0.7], [17.6, -8.6, 0.8]], hauteur, hexton('pierre', 2.1), true))          // à côté de la sortie des grottes, lisses comme elle
  R.monde.add(rochers([
    [-7.6, -5.4, 0.55], [6.2, -5.0, 0.5], [-16.4, 3.6, 0.55], [8.4, 3.0, 0.45], [-13.5, -2.2, 0.5],
    ...RUISSEAU.slice(1, -1).filter(([x, z]) => Math.hypot(x - PONT.x, z) > 3).flatMap(([x, z], i) => [[x + 0.45, z + 0.3, 0.22 + (i % 3) * 0.06], [x - 0.5, z - 0.2, 0.18]] as [number, number, number][]),
    ...semer(40, -40, 34, -34, 30, (x, z) => libre(x, z, 0.6), 7).map(([x, z], i) => [x, z, 0.3 + (i % 5) * 0.14] as [number, number, number]),
  ], hauteur, hexton('pierre', 2.1)))
  const loin = semer(900, -320, 320, -320, 160, (x, z) => { const y = hauteur(x, z); return y > -4 && y < 32 && Math.hypot(x, z) > 36 && !dansLaVue(x, z) && Math.abs(x - riviereX(z)) > 6 }, 13)
  R.monde.add(bosquet(loin.map(([x, z], i) => [x, z, 1.6 + (i % 7) * 0.25]), hauteur, hexton('sapin', 1.6)))
  const arbres = new Group()
  R.monde.add(arbres)
  function planter(modele: Object3D, liste: [number, number][], e0: number, e1: number): void {
    liste.forEach(([x, z], i) => {
      const c = modele.clone()
      c.position.set(x, hauteur(x, z) - 0.05, z)
      c.rotation.y = i * 2.4
      c.scale.setScalar(e0 + (((i * 37) % 10) / 10) * (e1 - e0))
      varier(c)
      arbres.add(c)
    })
  }
  // la forêt : dense au nord-est (au-dessus de la lisière), clairsemée ailleurs ; des feuillus dans la clairière
  planter(M('modele.sapin').racine, semer(70, 6, 36, -34, 4, (x, z) => libre(x, z) && !devant(x, z) && hauteur(x, z) > 1, 3), 1.2, 2.0)
  planter(M('modele.sapin').racine, semer(36, -42, 6, -34, -8, (x, z) => libre(x, z), 4), 1.0, 1.7)
  planter(M('modele.sapin').racine, semer(26, -42, 36, 6, 30, (x, z) => libre(x, z) && !surChemin(x, z, 2) && !devant(x, z), 5), 0.9, 1.5)
  planter(M('modele.arbre').racine, semer(16, -16, 16, -14, 14, (x, z) => libre(x, z, 1.6) && !devant(x, z), 6), 0.85, 1.2)
  // un bouquet de sapins au bout de la voie : elle entre dans le bois, on ne voit pas son dernier rail
  planter(M('modele.sapin').racine, [[-23.3, -0.6], [-22.9, 0.9], [-23.1, -2.1], [-24.3, 0.2], [-21.9, -2.7]], 1.0, 1.5)
  M('modele.sapin').racine.visible = M('modele.arbre').racine.visible = false

  // ─── Le sol comme aux grottes (charte des matières, README § 9) : touffes, cailloux, fleurettes partout ; buissons,
  // jeunes arbres et bois mort seulement là où l'on ne joue pas (libre) ; plus loin, broussailles et éboulis.
  const TT = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
  const sol = (x: number, z: number) => !surChemin(x, z, 0.5) && distLigne(x, z, RUISSEAU)[0] > largeurRuisseau(x, z) / 2 + 0.4 && Math.abs(z - VOIE_Z) > 1.6 && Math.abs(x - riviereX(z)) > riviereLargeur(z) / 2 + 1 && !(x > -6 && x < 4 && z > -3.2 && z < 1.5) && hauteur(x, z) < 8
  R.monde.add(touffes(TT(semer(3400, -42, 36, -34, 30, sol, 61), (i) => 0.7 + (i % 5) * 0.15), hauteur, [hexton('herbe', 1.6), hexton('herbe', 2.1), hexton('herbe', 1.3), hexton('herbe', 2.5)]))
  R.monde.add(details({
    amas: TT(semer(80, -42, 36, -34, 30, sol, 62), (i) => 0.3 + (i % 5) * 0.12),
    fleurettes: TT(semer(360, -42, 36, -34, 30, sol, 63), (i) => 0.8 + (i % 4) * 0.15),
    arbustes: TT(semer(150, -42, 36, -34, 30, (x, z) => libre(x, z) && !devant(x, z) && hauteur(x, z) < 10, 64), (i) => 0.5 + (i % 6) * 0.12),
    arbrisseaux: TT(semer(30, -42, 36, -34, 30, (x, z) => libre(x, z) && !devant(x, z) && hauteur(x, z) < 10, 65), (i) => 0.8 + (i % 5) * 0.15),
    bois: TT(semer(14, -42, 36, -34, 30, (x, z) => libre(x, z) && hauteur(x, z) < 6, 66), (i) => 0.8 + (i % 3) * 0.2),
  }, hauteur))
  {
    const dessine = surMaillage(hauteur, { x0: -340, x1: 340, z0: -340, z1: 200, pas: 5 })
    const raide = (x: number, z: number) => Math.hypot(hauteur(x + 1, z) - hauteur(x - 1, z), hauteur(x, z + 1) - hauteur(x, z - 1)) / 2
    const auLoin = (x: number, z: number) => (x < -42 || x > 72 || z < -82 || z > 30) && Math.hypot(x, z) < 150 && !dansLaVue(x, z) && Math.abs(x - riviereX(z)) > 6 && hauteur(x, z) > -4 && hauteur(x, z) < 28
    R.monde.add(details({
      arbustes: TT(semer(600, -150, 150, -150, 80, (x, z) => auLoin(x, z) && raide(x, z) < 0.55, 71), (i) => 1.2 + (i % 5) * 0.25),
      amas: TT(semer(200, -150, 150, -150, 80, (x, z) => auLoin(x, z) && raide(x, z) > 0.3 && raide(x, z) < 0.7, 72), (i) => 1.4 + (i % 4) * 0.4),
      arbrisseaux: TT(semer(200, -150, 150, -150, 80, (x, z) => auLoin(x, z) && raide(x, z) < 0.45, 73), (i) => 1.3 + (i % 5) * 0.2),
    }, dessine))
  }
  separerArbres(R.monde)          // tout est planté : aucun arbre dans un autre

  // ─── La Grande Lanterne : une lueur faible, qui vacille (le cristal fendu brille mal : src/grande-lanterne.ts) ─
  const grande = new HaloLanterne(lanterne)
  const cristal = grande.cristal
  R.monde.add(grande.halo, grande.feu)

  // ─── Le baromètre : l'aiguille sur l'un des quatre mots ─────────────────────────────────────────
  const aiguille = M('aiguille').racine
  const q0 = aiguille.quaternion.clone()
  let etat: EtatBarometre = 'beau', angle: number = ETATS.beau, vise: number = ETATS.beau
  function bouger(dt: number, t: number): void {
    angle += (vise - angle) * Math.min(1, dt * 2.2)
    const tremble = etat === 'tempete' ? 1.6 * Math.sin(t * 9) : 0.3 * Math.sin(t * 2)
    aiguille.quaternion.copy(q0).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), ((angle + tremble - 90) * Math.PI) / 180))
  }

  // ─── La longue-vue : ce qu'elle regarde ──────────────────────────────────────────────────────────
  const tube = M('tube').racine
  const mondeDe = (id: string, y = 0) => { const o = M(id).racine; o.updateMatrixWorld(true); return new Vector3().setFromMatrixPosition(o.matrixWorld).add(new Vector3(0, y, 0)) }
  const CIBLES: Record<Cible, () => { p: Vector3; champ: number }> = {
    lanterne: () => ({ p: cristal.clone().add(new Vector3(0, -0.3, 0)), champ: 8 }),
    alpage: () => ({ p: mondeDe('alpage', 3), champ: 20 }),
    observatoire: () => ({ p: mondeDe('observatoire', 6), champ: 14 }),
  }

  nommerLesWagons(R.renderer, T.meubles.get('train')!)
  const train = new TrainVivant(T.meubles.get('train')!)
  return {
    T, poses, M, tube, farces,
    cible: (nom) => CIBLES[nom](),
    oculaire: () => { tube.updateMatrixWorld(true); return new Vector3(0, 0, -0.7).applyMatrix4(tube.matrixWorld) },
    barometre(e, toutDeSuite = false) { etat = e; vise = ETATS[e]; if (toutDeSuite) angle = vise },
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
      bouger(dt, t)
      farces.image(t, dt)
      train.image(t, dt)
    },
  }
}
