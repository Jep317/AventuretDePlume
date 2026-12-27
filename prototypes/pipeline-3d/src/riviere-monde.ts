// Le monde de la rive ouest, commun à la maquette du pont (riviere.ts, lot PC) et au tableau jouable du pont
// (pont.ts, lot PF) : le terrain de près et au loin, la mer, la rivière qui coule (rapides, écume derrière les piles),
// les rochers, les arbres (copies des modèles du décor), les forêts lointaines, la lanterne du Grand Sapin, et le
// petit train qui s'arrête avant le pont cassé ou le traverse réparé. Sorti de riviere.ts au deuxième usage (21/12).
import { cheminDoux } from './chemins'
import { separerArbres, varier } from './arbres'
import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Vector3, type Object3D } from 'three'
import { Eau, coulerTout } from './eau'
import { largeurEau, petitPont } from './ruisseau'
import { Lueur } from './lueur'
import { hexton, ton } from './matieres'
import { nature as details } from './details'
import { bosquet, rochers, semer, surMaillage, terrain, touffes } from './relief'
import { centre, devantRocher, EAU, hauteur, largeur, MER, niveau, penteDuRocher, PONTS_RUISSEAU, presDuRocher, RAPIDES, RUISSEAU, SOMMET, SOURCE_Z, surChemin, surNu, surReplat, surSentierGrottes, teinte, terreBattue, VOIE_Z } from './riviere-relief'
import { surSentierBerge } from './berge-relief'
import type { Rendu } from './rendu'
import type { Objet } from './tableau'
import { nommerLesWagons, TrainVivant } from './train-vif'

const RAIL = 0.16

interface MondeRiviere {
  /** Le monde à l'instant t : l'eau coule, la roue tourne, la lanterne brille, le train roule. */
  image(t: number): void
  /** Le pont réparé (le train traverse) ou non (il s'arrête avant). */
  repare: boolean
  /** La vitesse de la roue du moulin (tours de 2π par seconde ×) : 0,55 d'habitude, lente quand le barrage est fermé. */
  roue: number
  train: { roule: boolean; depart: number; tchou: (() => void) | null }
  /** Lot T1 (pont en trois voies) : la lucarne du grenier, de 0 (fermée) à 1 (ouverte : Lola peut s'y pencher). */
  lucarne: number
  /** La lueur violette au fond de la lucarne (l'appel du grenier). */
  lueur: boolean
  /** Le pont des piétons de la voie partagée (poutres partagées, rondins, main courante de corde). */
  pietons: boolean
  /** Les deux poutres qu'on tire : de combien elles ont glissé le long de leur axe (m ; + vers l'eau, - vers la berge). */
  poutres: { augustin: number; firmin: number }
  /** Les castors les emportent (voie B) : la page les tient elle-même. */
  emportees: boolean
  /** Les arbres proches (copies des modèles) et leurs places [x, z, échelle] : la page d'essai des arbres (arbres.html)
   *  les cache et plante d'autres arbres aux mêmes places. */
  arbres: { groupe: Group; sapins: [number, number, number][]; feuillus: [number, number, number][] }
}

/** Monte le monde de la rive ouest autour des meubles du décor (`M` : un meuble par son id). */
export function monterRiviere(R: Rendu, M: (id: string) => Objet): MondeRiviere {
  // ─── Le terrain, de près et au loin, et la mer ──────────────────────────────────────────────────
  const PRES = { x0: -36, x1: 36, z0: -42, z1: 30, pas: 0.5, lisse: presDuRocher }
  R.monde.add(cheminDoux(terrain(hauteur, (x, y, z, p, b) => teinte(x, y, z, p, b, false), PRES), terreBattue, [ton('terre', 2.2), ton('terre', 2.6)], PRES))
  R.monde.add(terrain(hauteur, teinte, { x0: -300, x1: 300, z0: -300, z1: 160, pas: 5, trou: [-35, 35, -41, 29] }))
  const mer = new Mesh(new PlaneGeometry(1400, 1400), new MeshStandardMaterial({ color: '#4E9CC2', roughness: 0.35 }))
  mer.rotation.x = -Math.PI / 2
  mer.position.set(0, MER - 0.02, 0)
  R.monde.add(mer)

  // ─── La rivière : une nappe qui coule, un rapide en amont, l'écume derrière les piles et au rapide ─
  // le niveau de l'eau, jamais au-dessus du terrain des berges (en montagne, la rivière est encaissée)
  const nv = (z: number) => Math.min(niveau(z), hauteur(centre(z) + largeur(z) / 2 + 2.5, z) - 0.6, hauteur(centre(z) - largeur(z) / 2 - 2.5, z) - 0.6)
  const ligne = (z0: number, z1: number, pas = 0.5) => { const p: Vector3[] = []; for (let z = z0; z <= z1; z += pas) p.push(new Vector3(centre(z), nv(z), z)); return p }
  const pts = ligne(SOURCE_Z + 1, 75, 0.25)
  const eaux = [new Eau(pts, { largeur: pts.map((p) => largeur(p.z) + 0.8), vitesse: 0.5, motif: 1.6 })]
  // L'écume de chaque rapide : sur la marche et juste en aval ; plus large et plus vive en montagne (cascades).
  for (const [zr, h] of RAPIDES) {
    const s = zr < 0 ? 1 : -1                                    // vers l'aval
    const ecume = ligne(Math.min(zr - 0.9 * s, zr + (1.6 + h) * s), Math.max(zr - 0.9 * s, zr + (1.6 + h) * s), 0.2).map((p) => p.setY(p.y + 0.02))
    eaux.push(new Eau(ecume, { genre: 'ecume', largeur: ecume.map((p) => largeur(p.z) * 0.92), vitesse: 0.9 + h * 0.4, motif: 0.6 }))
    // la marche elle-même : de l'eau vive, blanche et rapide, qui passe par-dessus
    const marche = ligne(Math.min(zr - 0.8 * s, zr + 0.8 * s), Math.max(zr - 0.8 * s, zr + 0.8 * s), 0.1).map((p) => p.setY(p.y + 0.015))
    if (s > 0) marche.reverse()
    eaux.push(new Eau(marche.reverse(), { genre: 'chute', largeur: marche.map((p) => largeur(p.z) * 0.96), vitesse: 1.2 + h * 0.3, motif: 0.5, couleur: '#9CCFE3', opacite: 0.9 }))
  }
  for (const x of [-1.75, 1.75]) {
    const sillage = [0, 1, 2, 3, 4, 5].map((k) => new Vector3(x + Math.sin(k * 0.8) * 0.15, EAU + 0.012, 1.55 + k * 0.55))
    eaux.push(new Eau(sillage, { genre: 'ecume', largeur: [0.75, 0.9, 1.0, 0.9, 0.7, 0.4], vitesse: 0.55, motif: 0.7 }))
    eaux.push(new Eau([new Vector3(x, EAU + 0.012, -1.95), new Vector3(x, EAU + 0.012, -1.55)], { genre: 'ecume', largeur: 1.1, vitesse: 0.3, motif: 0.5 }))
  }
  // Le ruisseau du jardin des mots : il descend des grottes, à gauche du moulin ; les chemins le passent sur des planches.
  const fil = RUISSEAU.fil(0.5, surMaillage(hauteur, PRES))
  eaux.push(new Eau(fil, { largeur: fil.map((_, i) => largeurEau(i * 0.5, 1.25)), vitesse: 0.8, motif: 0.9, couleur: hexton('eau', 1.6), clair: '#D7EDF4' }))
  for (const [x, z, cap, long] of PONTS_RUISSEAU) {
    const rive = (s: number) => hauteur(x + Math.sin(cap) * (long / 2 + 0.2) * s, z + Math.cos(cap) * (long / 2 + 0.2) * s)
    R.monde.add(petitPont(new Vector3(x, Math.max(rive(-1), rive(1), RUISSEAU.pres(x, z)[1] + 0.25), z), cap, long, 1.4))
  }
  for (const e of eaux) R.monde.add(e.mesh)

  // ─── Rochers, arbres, forêts lointaines, la lanterne du Grand Sapin ───────────────────────────────
  const dansRiviere = (x: number, z: number, m = 0) => Math.abs(x - centre(z)) < largeur(z) / 2 + m
  const auxRapides: [number, number, number][] = RAPIDES.flatMap(([zr, h], i) => [-0.38, -0.1, 0.2, 0.42].map((f, j) => [centre(zr) + f * largeur(zr) + ((i + j) % 3 - 1) * 0.2, zr + ((j % 2) - 0.5) * 0.8, (0.28 + 0.12 * h) * (j % 2 ? 1 : 0.8)] as [number, number, number]))
  const source: [number, number, number][] = [[-2.5, 0, 1.6], [2.2, -1, 1.8], [0.4, -2.8, 2.2], [-1.2, -1.8, 1.2], [3.5, 1.5, 1.0]].map(([dx, dz, r]) => [centre(SOURCE_Z + 2) + dx, SOURCE_Z + 1 + dz, r])
  /** Rien de haut sur le sentier des grottes : retiré APRÈS le semis (dans la règle du semis, tout le reste bougerait). */
  const horsSentier = (l: [number, number][]) => l.filter(([x, z]) => !surSentierGrottes(x, z, 0.8) && !devantRocher(x, z) && RUISSEAU.pres(x, z)[0] > 1.6)
  const horsEau = (l: [number, number][]) => l.filter(([x, z]) => RUISSEAU.pres(x, z)[0] > 0.85)
  R.monde.add(rochers([
    ...auxRapides, ...source,
    [4.1, 6.5, 0.45], [-4.0, 9.0, 0.5], [6.2, 15.6, 0.6], [-6.5, -9.5, 0.8], [-7.5, -11, 0.6], [8.5, -6, 0.7], [9.5, 3.8, 0.5],
    ...horsSentier(semer(30, -30, 30, -40, 28, (x, z) => !surReplat(x, z) && !dansRiviere(x, z, 1.5) && Math.abs(z - VOIE_Z) > 2.5 && !surChemin(x, z, 0.8) && Math.hypot(x, z) > 9, 5)).map(([x, z], i) => [x, z, 0.3 + (i % 5) * 0.15] as [number, number, number]),
  ], hauteur, hexton('pierre', 2.1)))
  const loin = semer(700, -280, 280, -280, 120, (x, z) => { const y = hauteur(x, z); return y > 3 && y < 30 && Math.hypot(x, z) > 40 && Math.abs(z - VOIE_Z) > 4 && (x - z) % 7 > 2 }, 9)
  R.monde.add(bosquet(loin.map(([x, z], i) => [x, z, 1.6 + (i % 7) * 0.25]), hauteur, hexton('sapin', 1.6)))

  /** Les arbres proches : copies des deux modèles du décor, posées sur le terrain. */
  const arbres = new Group()
  R.monde.add(arbres)
  const places = { sapins: [] as [number, number, number][], feuillus: [] as [number, number, number][] }
  function planter(modele: Object3D, liste: [number, number][], e0: number, e1: number): void {
    liste.forEach(([x, z], i) => {
      const c = modele.clone()
      c.position.set(x, hauteur(x, z) - 0.05, z)
      c.rotation.y = i * 2.4
      c.scale.setScalar(e0 + ((i * 37) % 10) / 10 * (e1 - e0))
      varier(c)
      arbres.add(c)
      places[modele === M('modele.sapin').racine ? 'sapins' : 'feuillus'].push([x, z, c.scale.x])
    })
  }
  const libre = (x: number, z: number) => !surReplat(x, z) && !dansRiviere(x, z, 1.2) && Math.abs(z - VOIE_Z) > 2.2 && !surChemin(x, z, 1.2) && !(x > -11 && x < -3 && z > -7.5 && z < 1.5) && !(Math.abs(x) < 9 && Math.abs(z) < 3) && !(x > -18 && x < 9 && z > 2 && z < 18) && !(x > -41 && x < -22 && z > -6 && z < 19)
  planter(M('modele.sapin').racine, horsSentier(semer(70, 4, 34, -40, 26, (x, z) => libre(x, z) && hauteur(x, z) > 0.8, 3)), 0.9, 1.6)
  planter(M('modele.sapin').racine, horsSentier(semer(30, -34, -6, -40, -8, libre, 4)), 0.9, 1.5)
  planter(M('modele.arbre').racine, horsSentier(semer(26, -34, 34, -30, 28, (x, z) => libre(x, z) && hauteur(x, z) - penteDuRocher(x, z) < 2.5, 6)), 0.75, 1.1)
  M('modele.sapin').racine.visible = M('modele.arbre').racine.visible = false
  // ─── Le sol comme aux grottes (charte des matières, README § 9) : touffes d'herbe, cailloux, fleurettes, et plus loin
  // des buissons et de jeunes arbres. Rien de haut là où l'on joue (libre), rien sur l'eau, la voie ni les chemins.
  const T = (l: [number, number][], f: (i: number) => number): [number, number, number][] => l.map(([x, z], i) => [x, z, f(i)])
  const sol = (x: number, z: number) => !surNu(x, z) && !dansRiviere(x, z, 0.9) && Math.abs(z - VOIE_Z) > 1.6 && !surChemin(x, z, 0.5) && !surSentierBerge(x, z) && !surSentierGrottes(x, z, 0.1) && !(Math.abs(x) < 7 && Math.abs(z) < 2.5) && hauteur(x, z) < 6
  R.monde.add(touffes(T(horsEau(semer(3000, -34, 34, -40, 28, sol, 61)), (i) => 0.7 + (i % 5) * 0.15), hauteur, [hexton('herbe', 1.6), hexton('herbe', 2.1), hexton('herbe', 1.3), hexton('herbe', 2.5)]))
  R.monde.add(details({
    amas: T(horsEau(semer(70, -34, 34, -40, 28, sol, 62)), (i) => 0.3 + (i % 5) * 0.12),
    fleurettes: T(horsEau(semer(320, -34, 34, -40, 28, sol, 63)), (i) => 0.8 + (i % 4) * 0.15),
    arbustes: T(horsSentier(semer(140, -34, 34, -40, 28, (x, z) => libre(x, z) && hauteur(x, z) < 8, 64)), (i) => 0.5 + (i % 6) * 0.12),
    arbrisseaux: T(horsSentier(semer(30, -34, 34, -40, 28, (x, z) => libre(x, z) && hauteur(x, z) < 8, 65)), (i) => 0.8 + (i % 5) * 0.15),
    bois: T(horsSentier(semer(14, -34, 34, -40, 28, (x, z) => libre(x, z) && hauteur(x, z) < 4, 66)), (i) => 0.8 + (i % 3) * 0.2),
  }, hauteur))
  const ZL = { x0: -300, x1: 300, z0: -300, z1: 160, pas: 5 }, dessine = surMaillage(hauteur, ZL)
  const raide = (x: number, z: number) => Math.hypot(hauteur(x + 1, z) - hauteur(x - 1, z), hauteur(x, z + 1) - hauteur(x, z - 1)) / 2
  const auLoin = (x: number, z: number) => (Math.abs(x) > 36 || z < -42 || z > 30) && Math.hypot(x, z) < 150 && !dansRiviere(x, z, 3) && hauteur(x, z) > 0 && hauteur(x, z) < 28
  R.monde.add(details({
    arbustes: T(semer(600, -150, 150, -150, 80, (x, z) => auLoin(x, z) && raide(x, z) < 0.55, 71), (i) => 1.2 + (i % 5) * 0.25),
    amas: T(semer(200, -150, 150, -150, 80, (x, z) => auLoin(x, z) && raide(x, z) > 0.3 && raide(x, z) < 0.7, 72), (i) => 1.4 + (i % 4) * 0.4),
    arbrisseaux: T(semer(200, -150, 150, -150, 80, (x, z) => auLoin(x, z) && raide(x, z) < 0.45, 73), (i) => 1.3 + (i % 5) * 0.2),
  }, dessine))
  separerArbres(R.monde)          // tout est planté : aucun arbre dans un autre

  const tour = new Group()
  tour.position.set(SOMMET.x, hauteur(SOMMET.x, SOMMET.z) - 1, SOMMET.z)
  tour.add(new Mesh(new CylinderGeometry(1.4, 2.0, 7, 8), new MeshStandardMaterial({ color: '#E8E1D2', flatShading: true })))
  tour.children[0].position.y = 3.5
  const feu = new Mesh(new SphereGeometry(1.3, 12, 8), new MeshBasicMaterial({ color: '#FFD86B' }))
  feu.position.y = 8
  tour.add(feu)
  R.monde.add(tour)

  // ─── Le petit train : de la gare (ouest) vers la halte (est) ; il s'arrête avant le pont s'il est cassé ──
  nommerLesWagons(R.renderer, M('train'))
  const vif = new TrainVivant(M('train'))
  const train = { o: M('train').racine, depart: 0, roule: false, get tchou() { return vif.tchou }, set tchou(f: (() => void) | null) { vif.tchou = f } }
  train.o.position.z = VOIE_Z
  const ARRET = -7.4                         // le nez de la loco à 2 m du pont cassé
  function rouler(t: number): void {
    const o = train.o
    if (!train.roule) { o.position.x = ARRET - 1.1; o.position.y = RAIL; return }
    const k = t - train.depart
    let x: number
    if (m.repare) x = -16 + ((k * 1.6) % 40)               // il traverse, puis repart de la gare une fois son dernier wagon passé
    else x = Math.min(ARRET - 1.1, -16 + k * 1.6 - 0.0 * k)         // il vient, freine, s'arrête
    if (!m.repare && x > ARRET - 2.6) x = ARRET - 1.1 - Math.max(0, 1.5 - (k * 1.6 - (ARRET - 1.1 + 16 - 1.5))) ** 2 / 3
    o.position.x = x
    o.position.y = RAIL + (m.repare && Math.abs(x) < 6 ? 0.004 * Math.sin(t * 20) : 0)
  }


  // ─── Lot T1 : la lucarne du grenier (battants, lueur violette), le pont des piétons, les poutres qu'on tire ───
  // Rien de tout cela n'est obligatoire : une page dont le décor ne les a pas les ignore.
  const meuble = (id: string): Objet | undefined => { try { return M(id) ?? undefined } catch { return undefined } }
  const moulin = meuble('moulin')
  const lueur = new Lueur('#B57BFF', 0.42, 2.5)
  const aLueur = moulin?.fiche.accroches?.find((a) => a.nom === 'lueur')
  if (moulin && aLueur) { lueur.o.position.set(...aLueur.centre); moulin.racine.add(lueur.o) }
  const battants = (['battant.g', 'battant.d'] as const).map((id) => meuble(id))
  const glisse = (['poutre.augustin', 'poutre.firmin'] as const).map((id) => {
    const o = meuble(id)
    if (!o) return null
    const a = o.fiche.accroches?.find((x) => x.nom === 'bout.haut')?.centre, b = o.fiche.accroches?.find((x) => x.nom === 'bout.bas')?.centre
    const axe = a && b ? new Vector3(...b).sub(new Vector3(...a)).normalize() : new Vector3(1, 0, 0)
    return { o, depart: o.position.clone(), axe }
  })
  const pietons = meuble('pietons')

  let angle = 0, avant = 0
  const m: MondeRiviere = {
    repare: false,
    roue: 0.55,
    train,
    lucarne: 0,
    lueur: false,
    pietons: false,
    poutres: { augustin: 0, firmin: 0 },
    emportees: false,
    arbres: { groupe: arbres, ...places },
    image(t: number) {
      coulerTout(eaux, t)
      const dt = Math.max(0, t - avant)
      lueur.allumee = m.lueur
      lueur.battre(t, dt || 1 / 60)
      const ouvert = Math.max(0, Math.min(1, m.lucarne)) * 1.75          // jusqu'à 100° : les battants contre le mur
      if (battants[0]) battants[0].racine.rotation.set(0, -ouvert, 0)
      if (battants[1]) battants[1].racine.rotation.set(0, Math.PI + ouvert, 0)
      if (pietons) pietons.racine.visible = m.pietons
      if (!m.emportees) glisse.forEach((g, i) => { if (g) g.o.position.copy(g.depart).addScaledVector(g.axe, i ? m.poutres.firmin : m.poutres.augustin) })
      feu.scale.setScalar(1 + 0.12 * Math.sin(t * 2.3) * Math.sin(t * 0.7))
      angle += dt * m.roue
      avant = t
      M('roue').racine.rotation.x = -angle            // la roue : l'eau la pousse vers l'aval
      rouler(t)
      vif.image(t, dt)
    },
  }
  return m
}
