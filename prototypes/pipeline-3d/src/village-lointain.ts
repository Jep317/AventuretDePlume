// Le lointain du village (26/12, tour des graphismes : « herbe plate jusqu'au ciel » derrière la gare et la place). Rien n'est
// inventé : c'est l'île elle-même (ile-relief.ts), à l'échelle 1, vue de Mirabou. Autour des sols plats des décors (la place, la
// rue, la place de la gare), le terrain rejoint en douceur les collines, la montagne du Grand Sapin, la côte et la mer.
// Commun à toutes les pages qui montrent la place ou la rue : `lointainDuVillage('place' | 'rue')`, dans le repère de ce décor,
// UNE fois par monde (la place et la rue ensemble : avec la place) ; la page met sa caméra à `PORTEE`.
import { CircleGeometry, Group, Mesh, MeshStandardMaterial, type Material, type Object3D } from 'three'
import { bois, hauteurVraie, matiere, ruisseau, surChemin, terre, voie } from './ile-relief'
import { ton } from './matieres'
import { bosquet, doux, rochers, semer, surMaillage, terrain, type Hauteur, type Zone } from './relief'
import { parId } from './survol-lieux'

/** Jusqu'où la caméra doit voir (m) : le sommet est à 155 m de la gare. */
export const PORTEE = 260
/** Le zéro des décors du village, en mètres au-dessus de la mer : le quai de la gare (VOIE, ile-plan.ts). */
const ZERO = 7
/** Les sols des décors, plats (repère de l'île : x0, x1, z0, z1) : la place ; la rue et la place de la gare, leurs arbres compris. */
const PLATS: [number, number, number, number][] = [[-57, -28.5, 25, 41], [-50, -28, -7, 28]]
/** De combien de mètres on est sorti des sols plats. */
const dehors = (x: number, z: number): number => Math.min(...PLATS.map(([x0, x1, z0, z1]) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))))
/** Les reliefs au-dessus du village, un peu tassés : à leur vraie hauteur, le sommet (84 m) sort de l'image et la colline prend
 *  tout le ciel derrière l'horloge. Les directions et les distances restent vraies. */
const TASSE = 0.6
const sol: Hauteur = (x, z) => {
  const d = dehors(x, z)
  if (!d) return -0.15
  const h = hauteurVraie(x, z) - ZERO
  return -0.15 + ((h > 0 ? h * TASSE : h) + 0.15) * doux(0, 14, d)
}
// Fin autour du village, large au-delà ; le trou du large a les bords exacts du fin.
const PRES: Zone = { x0: -92, x1: 4, z0: -56, z1: 64, pas: 3 }
const LOIN: Zone = { x0: -158, x1: 130, z0: -182, z1: 70, pas: 6, trou: [PRES.x0, PRES.x1, PRES.z0, PRES.z1] }

/** La brume de la page, mais plus loin : elle est réglée pour les maisons (75 m), les collines s'y perdraient. Sa couleur reste
 *  celle de la page (soir, pluie, nuit). */
function brumeAuLoin<T extends Material>(m: T): T {
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_FOG\n  vFogDepth *= 0.36;\n#endif') }
  return m
}

/** L'île autour du village, dans le repère du décor `lieu`. */
export function lointainDuVillage(lieu: 'place' | 'rue'): Object3D {
  const ile = new Group(), g = new Group()
  ile.name = 'lointain'
  const teinte = (x: number, y: number, z: number, p: number, b: number) => matiere(x, (y > 0 ? y / TASSE : y) + ZERO, z, y > 0 ? p / TASSE : p, b)
  const presDessine = surMaillage(sol, PRES), loinDessine = surMaillage(sol, LOIN)
  const dansPres = (x: number, z: number): boolean => x > PRES.x0 && x < PRES.x1 && z > PRES.z0 && z < PRES.z1
  const dessine: Hauteur = (x, z) => (dansPres(x, z) ? presDessine : loinDessine)(x, z)
  const mer = new Mesh(new CircleGeometry(PORTEE, 40).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: ton('eau', 1.4), roughness: 0.6 }))
  mer.position.set(-43, -ZERO, 10)
  // Des sapins : serrés dans les bois du plan, quelques-uns sur les pentes ; ni sur un chemin, ni dans l'eau, ni sur la voie.
  const libre = (x: number, z: number): boolean => dehors(x, z) > 12 && terre(x, z) > 4 && !surChemin(x, z, 1.2) && voie(x, z)[0] > 4 && ruisseau(x, z) > 2.5
  const foret = semer(420, -140, 90, -120, 20, (x, z) => libre(x, z) && bois(x, z, hauteurVraie(x, z)) > 0.3, 71)
  const seuls = semer(60, -110, 0, -60, 40, libre, 72)
  const cailloux = semer(26, -100, 0, -60, 40, (x, z) => libre(x, z) && z < 20, 73)
  ile.add(
    mer, terrain(sol, teinte, PRES), terrain(sol, teinte, LOIN),
    bosquet([...foret, ...seuls].map(([x, z], i) => [x, z, 1.7 + (i % 5) * 0.3]), dessine),
    rochers(cailloux.map(([x, z], i) => [x, z, 0.5 + (i % 4) * 0.3]), dessine, '#' + ton('pierre', 1.8).getHexString()),
  )
  // Loin du soleil de la scène : aucune ombre à calculer.
  ile.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = false; brumeAuLoin(m.material as Material) } })
  // De l'île au décor : l'inverse de sa place sur la carte (survol-lieux.ts).
  const { en, lacet } = parId(lieu)
  const c = Math.cos(lacet), s = Math.sin(lacet)
  ile.position.set(-(en[0] * c - en[1] * s), 0, -(en[0] * s + en[1] * c))
  ile.rotation.y = -lacet
  g.add(ile)
  return g
}
