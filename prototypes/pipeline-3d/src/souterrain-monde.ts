// Les deux lieux du souterrain de Mamie Bérénice (lot ED2, chapitre du mystère), ce que la page pose autour des objets du
// décor (scene/sous-la-poste.decor.json, scene/terrier.decor.json). La page de jeu (lot JE4) les reprend tels quels :
//   - monterTunnel : le tunnel, les racines, la corde-guide tachée de violet, la planche de la poste au-dessus des marches
//     (`planche`) et la lueur du terrier au bout ; la lumière qui accompagne Plume (src/penombre.ts) ;
//   - monterTerrier : la pièce ronde, la lampe et le feu, le départ du tunnel, la porte des grottes (`porte`), les noms sous les
//     portraits et le brouillon (`ecrire`), la clochette des gardiens.
// Chaque lieu est un groupe : la page montre l'un ou l'autre (`entrer`).
import { CatmullRomCurve3, CircleGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, TorusGeometry, TubeGeometry, Vector3, type Object3D } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { GARDIENS } from '../../../src/adventure/histoire/gardiens'
import type { Decor } from './decor'
import { clochette } from './echo'
import { corde, galerie, le_long } from './grottes-relief'
import { ecrire } from './lire'
import { Lueur } from './lueur'
import { hexton } from './matieres'
import { Accompagne, Penombre } from './penombre'
import { passage, porteBois, type PorteBois } from './porte-bois'
import type { Rendu } from './rendu'
import type { Objet } from './tableau'
import { AXE, OUVERTURES, PIECE, RACINE, TROU, TUNNEL_JEU, cordeTunnel, enRond, hauteurPiece, piece, rayonPiece, rayonTunnel, terre } from './souterrain-relief'

const hasard = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v) }
const VIOLET = '#6A3C9C'

/** Des racines qui sortent de la terre et pendent : chacune part de `p`, vers `dir`, et retombe ; une seule forme pour toutes. */
function racines(liste: { p: Vector3; dir: Vector3; long: number; gros: number }[]): Mesh {
  const g = liste.map(({ p, dir, long, gros }, i) => {
    const cote = new Vector3(hasard(i, 21) - 0.5, 0, hasard(i, 22) - 0.5)
    const c = new CatmullRomCurve3([0, 0.35, 0.7, 1].map((k) => p.clone().addScaledVector(dir, long * k * 0.7).addScaledVector(cote, long * 0.5 * k * k).add(new Vector3(0, -long * 0.75 * k * k, 0))))
    const t = new TubeGeometry(c, 7, gros, 5, false), a = t.getAttribute('position')
    // effilée : chaque anneau se resserre vers son centre
    for (let s = 0; s <= 7; s++) { const o = c.getPointAt(s / 7), f = 1 - 0.8 * (s / 7); for (let j = 0; j <= 5; j++) { const q = s * 6 + j; a.setXYZ(q, o.x + (a.getX(q) - o.x) * f, o.y + (a.getY(q) - o.y) * f, o.z + (a.getZ(q) - o.z) * f) } }
    return t
  })
  const m = new Mesh(mergeGeometries(g)!, new MeshStandardMaterial({ color: RACINE, roughness: 0.9 }))
  m.castShadow = true
  return m
}
function cailloux(liste: [Vector3, number][]): Mesh {
  const g = liste.map(([p, t], i) => new DodecahedronGeometry(1, 0).rotateY(i * 1.7).scale(t, t * 0.65, t * 1.1).translate(p.x, p.y + t * 0.25, p.z))
  const m = new Mesh(mergeGeometries(g)!, new MeshStandardMaterial({ color: hexton('pierre', 1.4), flatShading: true, roughness: 0.9 }))
  m.receiveShadow = true
  return m
}

export interface MondeTunnel {
  groupe: Group
  entrer(oui: boolean): void
  lumiere: Accompagne
  /** La planche de la poste : 0 fermée, 0,25 soulevée (la patte y passe), 1 ouverte. */
  planche(k: number, net?: boolean): void
  image(t: number, dt?: number): void
}

export function monterTunnel(R: Rendu, M: (id: string) => Objet, plume: Object3D): MondeTunnel {
  const groupe = new Group()
  groupe.name = 'village.sous-la-poste'
  groupe.visible = false
  groupe.add(galerie(TUNNEL_JEU, rayonTunnel, { graine: 300, axe: AXE, peindre: terre, percer: (m) => m.y > 1.1 && Math.abs(m.x) < TROU.dx && Math.abs(m.z) < TROU.dz }))
  // les quatre bords du puits, de la trappe à la voûte : on ne voit pas de vide autour des planches
  const puits = new Mesh(new CylinderGeometry((TROU.dx + 0.03) * Math.SQRT2, (TROU.dx + 0.03) * Math.SQRT2, 0.7, 4, 1, true).rotateY(Math.PI / 4), new MeshStandardMaterial({ color: '#7A5438', emissive: '#7A5438', emissiveIntensity: 0.12, roughness: 0.95, side: DoubleSide, flatShading: true }))
  puits.position.set(0, TROU.y + 0.36, 0)
  groupe.add(puits)
  for (const id of ['trappe', 'marches', 'etai.1', 'etai.2', 'etai.3', 'champignon.1', 'champignon.2', 'champignon.3']) groupe.add(M(id).racine)
  // les étais et les champignons se posent sur le chemin (le décor donne leur z ; x : à quel pas du milieu)
  const L = new CatmullRomCurve3(TUNNEL_JEU)
  const aZ = (z: number) => { let b = 0, d = Infinity; for (let i = 0; i <= 300; i++) { const e = Math.abs(L.getPointAt(i / 300).z - z); if (e < d) { d = e; b = i / 300 } } return b }
  for (const k of [1, 2, 3]) {
    const e = M(`etai.${k}`), { p, t } = le_long(TUNNEL_JEU, aZ(e.position.z))
    e.position.copy(p)
    e.racine.rotation.y = Math.atan2(t.x, t.z)
    const c = M(`champignon.${k}`), u = aZ(c.position.z), q = le_long(TUNNEL_JEU, u)
    c.position.copy(q.p).addScaledVector(q.droite, 0.8 * rayonTunnel(u) * (k % 2 ? 1 : -1))
  }

  // ─── Racines, cailloux ───────────────────────────────────────────────────────────────────────────
  groupe.add(racines(Array.from({ length: 34 }, (_, i) => {
    const u = 0.14 + 0.82 * ((i + hasard(i, 1)) / 34), a = Math.PI / 2 + (hasard(i, 2) - 0.5) * 2.2, { p, droite } = le_long(TUNNEL_JEU, u), r = rayonTunnel(u) * 0.98
    const dir = droite.clone().multiplyScalar(-Math.cos(a)).add(new Vector3(0, -0.3, 0))
    return { p: p.clone().addScaledVector(droite, Math.cos(a) * r).setY(p.y + AXE + Math.sin(a) * r * 1.05), dir, long: 0.2 + hasard(i, 4) * 0.3, gros: 0.012 + hasard(i, 5) * 0.012 }
  })))
  groupe.add(cailloux(Array.from({ length: 44 }, (_, i) => {
    const u = 0.1 + 0.86 * hasard(i, 7), { p, droite } = le_long(TUNNEL_JEU, u)
    return [p.clone().addScaledVector(droite, (hasard(i, 8) > 0.5 ? 1 : -1) * rayonTunnel(u) * (0.6 + hasard(i, 6) * 0.2)), 0.03 + hasard(i, 9) * 0.06]
  })))

  // ─── La corde-guide, ses pitons, les traces de patte ─────────────────────────────────────────────
  const pts = cordeTunnel()
  groupe.add(corde(pts))
  const piton = new TorusGeometry(0.03, 0.007, 6, 10), fer = new MeshStandardMaterial({ color: '#3D4148', roughness: 0.6 })
  for (let i = 0; i < pts.length; i += 8) { const p = new Mesh(piton, fer); p.position.copy(pts[i]); p.lookAt(pts[i + 1] ?? pts[i - 1]); groupe.add(p) }
  // Mamie la tient en rentrant de la poste, l'encre encore fraîche : une trace tous les mètres et demi, de plus en plus longue
  for (let i = 5, k = 0; i < pts.length - 5; i += 6, k++) groupe.add(corde(pts.slice(i, i + 2 + (k % 2)), 0.0165, VIOLET))

  // ─── Les lumières : le jour de la poste par le trou, la lueur du terrier au bout ─────────────────
  const jour = new Mesh(new CircleGeometry(0.4, 4), new MeshBasicMaterial({ color: '#F7E7C2', fog: false }))
  jour.rotation.set(Math.PI / 2, 0, 0)
  jour.position.set(0, TROU.y + 0.48, 0)
  const lj = new PointLight('#FFE9C0', 0, 4.5, 1.4)
  lj.position.set(0, TROU.y + 0.1, 0.05)
  const fin = le_long(TUNNEL_JEU, 0.95).p
  const lt = new PointLight('#FFB45E', 9, 6.5, 1.3)
  lt.position.copy(fin).setY(fin.y + 0.8)
  groupe.add(jour, lj, lt)
  // les champignons qui luisent à peine : un repère entre les deux
  const halos = [1, 2, 3].map((k) => { const h = new Lueur('#7FC7B0', 0.5); h.o.position.copy(M(`champignon.${k}`).position).y += 0.1; groupe.add(h.o); return h })

  const penombre = new Penombre(R, { fond: '#0B0705', soleil: 0, reste: 0.24, brume: [4, 14] })
  const lumiere = new Accompagne(plume, { force: 7 })
  groupe.add(lumiere.lumiere)
  const battant = M('trappe.planche').racine
  let k = 0, vise = 0
  const poser = () => { battant.rotation.x = -1.62 * k; lj.intensity = 7 * Math.min(1, k * 1.6); jour.visible = k > 0 }
  poser()
  return {
    groupe, lumiere,
    entrer(oui) { groupe.visible = oui; penombre.mettre(oui); if (oui) { R.camera.far = 60; R.camera.updateProjectionMatrix() } },
    planche(v, net) { vise = v; if (net) { k = v; poser() } },
    image(t, dt = 1 / 60) {
      lumiere.suivre(t, dt)
      for (const h of halos) h.battre(t, dt)
      lt.intensity = 9 * (0.94 + 0.06 * Math.sin(t * 7.3) * Math.sin(t * 3.1))
      if (k !== vise) { k += Math.sign(vise - k) * Math.min(Math.abs(vise - k), dt / 1.2); poser() }
    },
  }
}

export interface MondeTerrier {
  groupe: Group
  entrer(oui: boolean): void
  /** La porte des grottes (la même que dans la galerie). */
  porte: PorteBois
  /** Le brouillon sur la table (texte des fiches, écrit gros à l'encre violette) ; vide : la feuille reste blanche. */
  brouillon(texte: string): void
  /** La hauteur du sol. */
  sol(x: number, z: number): number
  image(t: number, dt?: number): void
}

/** `decor` : les entrées de scene/terrier.decor.json. */
export function monterTerrier(R: Rendu, M: (id: string) => Objet, decor: Decor[]): MondeTerrier {
  const groupe = new Group()
  groupe.name = 'grottes.terrier'
  groupe.visible = false
  groupe.add(...piece())
  for (const d of decor) if (!d.sur) groupe.add(M(d.id!).racine)

  // ─── Les deux ouvertures ─────────────────────────────────────────────────────────────────────────
  const op = OUVERTURES.porte, ot = OUVERTURES.tunnel
  // la porte : on en voit la face du terrier (son +z va vers la galerie)
  const cadre = M('porte').racine
  cadre.position.copy(enRond(op.angle, PIECE.r - 0.28))
  cadre.rotation.y = op.angle + Math.PI / 2
  const porte = porteBois(M('porte'), M('porte.battant'), passage('roche'))
  // le tunnel de la poste : un bourrelet de racines tressées autour, puis la terre qui tourne vers le sud
  const T0 = enRond(ot.angle, PIECE.r - 0.25), dehors = enRond(ot.angle, 1), sud = new Vector3(0, 0, 1)
  const bout = galerie([T0.clone().addScaledVector(dehors, 0.2), T0.clone().addScaledVector(dehors, 0.7), T0.clone().addScaledVector(dehors, 1.4).addScaledVector(sud, 0.3), T0.clone().addScaledVector(dehors, 1.8).addScaledVector(sud, 1.1), T0.clone().addScaledVector(dehors, 1.9).addScaledVector(sud, 2.2)], (u) => (u > 0.99 ? 0.004 : 0.7), { graine: 340, axe: 0.7, peindre: terre })
  groupe.add(bout)
  const travers = new Vector3(-dehors.z, 0, dehors.x)
  const arc = (k: number, a: number) => T0.clone().addScaledVector(dehors, 0.1).addScaledVector(travers, Math.cos(a) * (0.6 + 0.03 * Math.sin(a * 9 + k * 2))).setY(Math.max(-0.05, 0.62 + Math.sin(a) * (0.63 + 0.03 * Math.cos(a * 11 + k * 2))))
  // le bourrelet suit la paroi, qui penche vers la pièce en montant
  const contre = (p: Vector3) => p.addScaledVector(dehors, Math.sqrt(rayonPiece(Math.max(0, p.y)) ** 2 - p.dot(travers) ** 2) - 0.02 - p.dot(dehors))
  const ecorce = new MeshStandardMaterial({ color: hexton('bois', 2), roughness: 0.9 })
  for (const k of [0, 1, 2]) {
    const c = new CatmullRomCurve3(Array.from({ length: 22 }, (_, i) => contre(arc(k, -0.95 + (i / 21) * (Math.PI + 1.9))).addScaledVector(dehors, -0.05 + 0.045 * Math.sin(i * 0.9 + k * 2.1))))
    const m = new Mesh(new TubeGeometry(c, 60, 0.05 - k * 0.008, 7), ecorce)
    m.castShadow = m.receiveShadow = true
    groupe.add(m)
  }
  // la corde-guide du tunnel finit là, nouée à une racine
  const fin = [0, 1, 2, 3, 4].map((k) => T0.clone().addScaledVector(travers, -0.56).addScaledVector(dehors, 0.05 + k * 0.28).setY(0.62 - 0.05 * Math.sin((k / 4) * Math.PI)))
  groupe.add(corde(fin), corde(fin.slice(0, 2), 0.0165, VIOLET))

  // ─── Les racines de la voûte et des parois (rien devant les portraits, les étagères, les ouvertures) ─
  const portraits = GARDIENS.map((g) => decor.find((d) => d.id === `portrait.${g.id}`)).flatMap((d) => (d ? [Math.atan2(-d.en[1], d.en[0])] : []))
  const libre = (a: number) => ![op.angle, ot.angle].some((o) => Math.cos(a - o) > 0.93) && !portraits.some((o) => Math.cos(a - o) > 0.975)
  groupe.add(racines(Array.from({ length: 46 }, (_, i) => ({ a: hasard(i, 31) * Math.PI, y: 1.45 + hasard(i, 32) * 0.6, i })).filter(({ a }) => libre(a)).map(({ a, y, i }) => ({
    p: enRond(a, rayonPiece(y) * 0.99, y), dir: enRond(a, -1), long: 0.18 + hasard(i, 33) * 0.3, gros: 0.012 + hasard(i, 34) * 0.014,
  }))))
  // de grosses racines qui courent sur la voûte, comme des poutres
  for (const a of [0.95, 1.75, 2.45]) {
    const c = new CatmullRomCurve3([0.1, 0.75, 1.35, 1.8, 2.03].map((y, i) => enRond(a + 0.08 * Math.sin(i * 2 + a), rayonPiece(y) - 0.03, y)))
    const m = new Mesh(new TubeGeometry(c, 24, 0.045, 7), ecorce)
    m.receiveShadow = true
    groupe.add(m)
  }
  groupe.add(cailloux(Array.from({ length: 30 }, (_, i) => ({ a: hasard(i, 41) * Math.PI * 2, i })).filter(({ a }) => libre(a)).map(({ a, i }): [Vector3, number] => { const p = enRond(a, PIECE.r - 0.25 - hasard(i, 42) * 0.2); return [p.setY(hauteurPiece(p.x, p.z)), 0.03 + hasard(i, 43) * 0.05] })))
  // chaque portrait contre la terre, tourné vers le milieu
  for (const id of ['portrait.blaireau', 'portrait.olga']) {
    const o = M(id), a = Math.atan2(-o.position.z, o.position.x), y = o.position.y
    o.position.copy(enRond(a, rayonPiece(y - 0.2) - 0.13, y))
    o.racine.rotation.set(0.12, a - Math.PI / 2, 0, 'YXZ')
  }

  // ─── La clochette des gardiens, sur l'étagère, à côté de la vieille lanterne ─────────────────────
  const etagere = M('etagere'), ici = etagere.fiche.accroches!.find((a) => a.nom === 'clochette')!, c = clochette()
  c.position.set(ici.centre[0], ici.centre[1] + 0.128, ici.centre[2])
  c.scale.setScalar(1.25)
  etagere.racine.add(c)

  // ─── Les écrits : les noms des gardiens, le brouillon ────────────────────────────────────────────
  for (const g of GARDIENS) if (decor.some((d) => d.id === `portrait.${g.id}`)) ecrire(R.renderer, M(`portrait.${g.id}`), 'nom', g.nom, { matiere: 'bois', ecriture: 'gravee' }, 1)
  let feuille: Mesh | null = null

  // ─── La lampe, le feu : la pièce est chaude, jamais noire ────────────────────────────────────────
  const lampe = new PointLight('#FFCB85', 13, 8, 1.25)
  lampe.position.copy(M('lampe').position).add(new Vector3(0, -0.45, 0.1))
  const halo = new Lueur('#FFC46E', 0.75)
  halo.o.position.copy(lampe.position).add(new Vector3(0, 0.12, 0))
  const poele = M('poele').racine
  const devant = (d: number, y: number) => new Vector3(Math.sin(poele.rotation.y) * d, y, Math.cos(poele.rotation.y) * d).add(poele.position)
  const feu = new PointLight('#FF8A3C', 3, 3.2, 1.5)
  feu.position.copy(devant(0.35, 0.28))
  const braise = new Lueur('#FF9A4A', 0.42)
  braise.o.position.copy(devant(0.18, 0.21))
  groupe.add(lampe, halo.o, feu, braise.o)
  const penombre = new Penombre(R, { fond: '#120B07', soleil: 0.12, reste: 0.62 })
  const oscille = M('lampe').racine
  return {
    groupe, porte,
    entrer(oui) { groupe.visible = oui; penombre.mettre(oui); if (oui) { R.camera.far = 60; R.camera.updateProjectionMatrix() } },
    brouillon(texte) {
      feuille?.removeFromParent()
      feuille = texte ? ecrire(R.renderer, M('feuilles'), 'brouillon', texte, { matiere: 'papier', ecriture: 'imprimerie', encre: VIOLET }, 4) : null
    },
    sol: hauteurPiece,
    image(t, dt = 1 / 60) {
      porte.image(dt)
      halo.battre(t, dt)
      braise.battre(t, dt)
      oscille.rotation.z = Math.sin(t * 0.9) * 0.025
      lampe.intensity = 13 * (0.97 + 0.03 * Math.sin(t * 5.1))
      feu.intensity = 3 * (0.82 + 0.12 * Math.sin(t * 9.7) + 0.06 * Math.sin(t * 21.3 + 1))
    },
  }
}
