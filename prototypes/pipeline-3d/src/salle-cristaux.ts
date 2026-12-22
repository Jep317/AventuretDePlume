// La salle des cristaux, au fond des grottes : le passage de Paillette (src/passages.ts). Le décor seulement ; la page
// (grottes-jeu.ts) dit qui parle et quand. Tout le monde voit les cristaux éteints ; la corne de Paillette en touche un :
// ils s'allument et chantent l'un après l'autre, un arc-en-ciel va de l'un à l'autre et montre un dessin sur la roche,
// des mots, trois petits cristaux de formes différentes.
// Elle n'est pas au bout de la galerie de droite mais à part (on y va par un fondu) : rien à percer ni à cacher, et ses
// lumières ne coûtent rien tant qu'on n'y est pas. Repère : on entre en z = 1, le mur du dessin est au fond, vers -z.
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, Points, PointsMaterial, Shape, TubeGeometry, Vector3 } from 'three'
import type { Vue } from './camera'
import { galerie } from './grottes-relief'
import { Lueur } from './lueur'
import { hexton } from './matieres'
import type { ObjetLieu } from './navigation'
import { bruitDe, CHARBON, CRAIE, JAUNE, OCRE, peindre, ROUGE, tache, trait, type Dessin } from './peinture-roche'
import type { Objet } from './tableau'

const FOND = 4.7
/** Les cinq grands cristaux, dans l'ordre où ils chantent : une gamme douce (do, ré, mi, sol, la). */
const GRANDS = [
  { x: -1.0, z: -2.15, h: 0.78, couleur: '#FF8FC0', note: 523 },
  { x: -1.18, z: -3.35, h: 1.1, couleur: '#FFC257', note: 587 },
  { x: 1.2, z: -3.5, h: 1.15, couleur: '#7FE08A', note: 659 },
  { x: 1.22, z: -1.75, h: 0.85, couleur: '#6FC3FF', note: 784 },
  { x: -1.12, z: -0.75, h: 0.7, couleur: '#C39BFF', note: 880 },
] as const
const PAS = 0.55                                               // entre deux notes (s)
const PETITS = [{ id: 'etoile', x: -0.42 }, { id: 'lune', x: 0 }, { id: 'coeur', x: 0.42 }] as const
export const BON_CRISTAL = 'lune'
const ARC = ['#FF5B5B', '#FF9F45', '#FFE159', '#6BDB73', '#57B4FF', '#B07BFF']

export interface SalleCristaux {
  entrer(oui: boolean): void
  point(x: number, z: number, y?: number): Vector3
  vue(v: Vue): Vue
  /** Ce qui se touche : le premier grand cristal, les trois petits. */
  objets: Record<string, ObjetLieu>
  petits: readonly string[]
  stele: Objet
  /** Le cristal que la corne touche, et où se tenir devant lui. */
  cristal(): Vector3
  devant(): Vector3
  /** Ils s'allument l'un après l'autre ; `son(note, cote)` à chacun. */
  chanter(son: (note: number, cote: number) => void): void
  /** L'arc-en-ciel se tend et le dessin paraît. */
  arcEnCiel(): void
  donner(id: string, vers: Vector3): void
  /** Où en est le chant : 0 ils dorment, 1 ils brillent tous. */
  readonly chant: number
  image(t: number, dt: number): void
}

const TOURS = 72
/** Un demi-cercle debout, de gauche à droite. */
const demiCercle = (r: number) => new CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => new Vector3(-r * Math.cos((i * Math.PI) / 24), r * Math.sin((i * Math.PI) / 24), 0)))
const lisse = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }

/** Le mur du fond (1024 × 512) : une licorne sous un arc-en-ciel touche un cristal de sa corne ; des étoiles. */
const LICORNE: Dessin = (g) => {
  for (const [i, c] of [ROUGE, OCRE, JAUNE, CRAIE].entries()) { const r = 400 - i * 30; trait(g, `M${512 - r} 440A${r} ${r - 20} 0 0 1 ${512 + r} 440`, c, 17) }
  // la queue, le corps, les pattes, le cou et la tête (tournée vers la droite)
  tache(g, 'M318 300C250 270 236 330 214 392C240 384 250 404 262 420C286 396 312 372 330 338z', ROUGE)
  tache(g, 'M306 300C312 262 380 262 440 270C480 258 498 220 512 186C520 158 552 146 588 158C612 168 640 190 642 208C640 226 616 226 594 218C578 222 572 246 562 276C556 322 530 346 470 348C400 356 306 360 306 300z', CRAIE)
  for (const [x, a] of [[336, -8], [382, 6], [478, -6], [522, 10]]) trait(g, `M${x} 330L${x + a} 432`, CRAIE, 24)
  for (const [x, a] of [[336, -8], [382, 6], [478, -6], [522, 10]]) trait(g, `M${x + a} 436v6`, CHARBON, 26)
  // l'oreille, la corne, la crinière, l'œil, le sourire
  tache(g, 'M536 156L530 118L560 148z', CRAIE)
  tache(g, 'M576 156L640 74L602 166z', JAUNE); trait(g, 'M590 142l16 8M604 122l14 8M620 102l10 6', OCRE, 5)
  tache(g, 'M548 146C510 140 486 176 478 206C458 214 452 238 452 262C470 256 484 262 494 270C496 246 508 238 516 222C514 200 530 176 552 168z', ROUGE)
  tache(g, 'M574 184a8 9 0 1 0 16 0a8 9 0 1 0 -16 0z', CHARBON); trait(g, 'M606 212C616 214 624 210 630 204', CHARBON, 5)
  // le cristal qu'elle touche, et ses rayons
  tache(g, 'M676 440L664 250L694 190L728 246L720 440z', OCRE); tache(g, 'M694 190L728 246L720 440L700 440z', JAUNE)
  for (const [a, b, c, e] of [[694, 160, 694, 122], [738, 190, 768, 164], [752, 240, 790, 232]]) trait(g, `M${a} ${b}L${c} ${e}`, JAUNE, 9)
  // des étoiles
  for (const [x, y, s] of [[250, 210, 1], [330, 150, 0.8], [800, 330, 0.9], [420, 200, 0.6], [180, 60, 0.9], [860, 80, 1], [930, 200, 0.7], [90, 180, 0.7]]) {
    const p = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = (i % 2 ? 10 : 24) * s; return `${x + r * Math.cos(a)} ${y + r * Math.sin(a)}` })
    tache(g, `M${p.join('L')}z`, CRAIE)
  }
  trait(g, 'M60 462C260 446 760 446 964 462', OCRE, 12)
}

/** Une paillette : un point rond, avec une petite croix de lumière. */
function brillant(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 16)
  r.addColorStop(0, '#fff'); r.addColorStop(0.4, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  g.fillStyle = 'rgba(255,255,255,.8)'
  g.fill(new Path2D('M32 0L35 29L64 32L35 35L32 64L29 35L0 32L29 29z'))
  return new CanvasTexture(c)
}
function forme(id: string): Shape {
  const s = new Shape()
  if (id === 'etoile') for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.045 : 0.1; s[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)) }
  else if (id === 'lune') { s.absarc(0, 0, 0.098, 0.95, 2 * Math.PI - 0.95, false); s.quadraticCurveTo(-0.045, 0, 0.098 * Math.cos(0.95), 0.098 * Math.sin(0.95)) }
  else { s.moveTo(0, -0.095); s.bezierCurveTo(-0.13, -0.005, -0.105, 0.09, -0.05, 0.088); s.bezierCurveTo(-0.02, 0.088, 0, 0.065, 0, 0.045); s.bezierCurveTo(0, 0.065, 0.02, 0.088, 0.05, 0.088); s.bezierCurveTo(0.105, 0.09, 0.13, -0.005, 0, -0.095) }
  return s
}

export function monterSalleCristaux(galerieGroupe: Group): SalleCristaux {
  const groupe = new Group()
  groupe.name = 'salle-cristaux'
  groupe.position.set(40, 0, -20)
  groupe.visible = false
  groupe.updateMatrixWorld(true)
  galerieGroupe.add(groupe)
  const point = (x: number, z: number, y = 0) => groupe.localToWorld(new Vector3(x, y, z))

  // ─── La roche ──────────────────────────────────────────────────────────────────────────────────────────────────────
  const roche = galerie([new Vector3(0, 0, 2.6), new Vector3(0, 0, 0.6), new Vector3(0, 0, -1.6), new Vector3(0, 0, -3.3), new Vector3(0, 0, -FOND)], (k) => (k > 0.985 ? 0.004 : 1.12 + 0.55 * lisse((k - 0.2) / 0.35)), { graine: 211, teinte: '#6A6C80' })
  groupe.add(roche)
  const noir = new Mesh(new BoxGeometry(4, 4, 0.02), new MeshBasicMaterial({ color: '#040306', fog: false }))
  noir.position.set(0, 1, 2.58)
  groupe.add(noir)

  // ─── Les cristaux : des prismes à six faces, par bouquets ───────────────────────────────────────────────────────────
  const prisme = new CylinderGeometry(0.8, 1, 1, 6).translate(0, 0.5, 0), pointe = new ConeGeometry(0.8, 0.45, 6).translate(0, 1.225, 0)
  const verre = (couleur: string) => new MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: 0.02, flatShading: true, roughness: 0.22, metalness: 0.05 })
  const bouquet = (x: number, z: number, h: number, m: MeshStandardMaterial, graine: number, n = 5) => {
    const b = new Group()
    b.position.set(x, -0.03, z)
    for (let k = 0; k < n; k++) {
      const c = new Group(), a = k * 2.4 + graine, r = k ? 0.13 + 0.07 * bruitDe(graine, k) : 0, hk = k ? h * (0.34 + 0.3 * bruitDe(k, graine)) : h
      c.add(new Mesh(prisme, m), new Mesh(pointe, m))
      c.position.set(Math.cos(a) * r, 0, Math.sin(a) * r)
      c.rotation.set(Math.sin(a) * (k ? 0.36 : 0.05), a, -Math.cos(a) * (k ? 0.36 : 0.05))
      const l = k ? 0.05 + 0.02 * bruitDe(k, 3) : 0.1
      c.scale.set(l, hk / 1.45, l)
      c.traverse((o) => { o.castShadow = true })
      b.add(c)
    }
    groupe.add(b)
    return b
  }
  const grands = GRANDS.map((c, i) => {
    const m = verre(c.couleur)
    const b = bouquet(c.x, c.z, c.h, m, i + 1)
    const halo = new Lueur(c.couleur, 1.5)
    halo.o.position.set(c.x, c.h * 0.6, c.z)
    halo.o.visible = false
    groupe.add(halo.o)
    return { ...c, m, b, halo, v: 0, vif: new Color(c.couleur), terne: new Color(c.couleur).lerp(new Color('#3A3C48'), 0.8) }
  })
  // De petits cristaux au pied des parois et à la voûte : ils suivent la couleur de leur voisin.
  for (let i = 0; i < 22; i++) {
    const g = grands[i % 5], cote = bruitDe(i, 1) > 0.5 ? 1 : -1, z = -0.2 - bruitDe(i, 2) * 4, b = bouquet(cote * (1.12 + 0.28 * bruitDe(i, 4)), z, 0.16 + 0.2 * bruitDe(i, 5), g.m, i + 9, 3)
    b.scale.setScalar(0.8)
    if (i % 3 === 0) { b.position.set(cote * (0.3 + 0.55 * bruitDe(i, 6)), 2.38, -0.8 - bruitDe(i, 7) * 3); b.rotation.z = Math.PI + cote * 0.3 }
  }

  // ─── Sous le dessin : la pierre aux mots, les trois petits cristaux sur leur table de roche ─────────────────────────
  const grise = new MeshStandardMaterial({ color: hexton('pierre', 1.2), roughness: 0.95, flatShading: true }), claire = new MeshStandardMaterial({ color: hexton('pierre', 2.3), roughness: 0.95, flatShading: true })
  const table = new Mesh(new BoxGeometry(1.35, 0.3, 0.42, 7, 2, 3), grise), pt = table.geometry.getAttribute('position') as BufferAttribute
  for (let i = 0; i < pt.count; i++) { const k = Math.round(pt.getX(i) * 50) * 31 + Math.round(pt.getZ(i) * 50) * 7 + Math.round(pt.getY(i) * 50); pt.setXYZ(i, pt.getX(i) + (bruitDe(k, 1) - 0.5) * 0.05, pt.getY(i) + (bruitDe(k, 2) - 0.5) * 0.03, pt.getZ(i) + (bruitDe(k, 3) - 0.5) * 0.05) }
  table.geometry.computeVertexNormals()
  table.position.set(0, 0.14, -3.62)
  const dalle = new Mesh(new BoxGeometry(1.12, 0.46, 0.09), claire)
  dalle.position.set(0, 0.7, -3.86)
  const racine = new Group()
  racine.position.set(0, 0.7, -3.812)
  racine.visible = false
  groupe.add(table, dalle, racine)
  const stele = { id: 'pierre-cristaux', racine, echelle: 1, fiche: { etiquettes: [{ nom: 'mots', centre: [0, 0, 0], largeur: 1.04, hauteur: 0.4, normale: [0, 0, 1] }] } } as unknown as Objet
  const zone = (x: number, y: number, z: number, a: number, b: number, c: number): ObjetLieu['zones'] => ({ tout: { centre: [x, y, z], demi: [a, b, c] } })
  const objets: Record<string, ObjetLieu> = { cristal: { racine: grands[0].b, zones: zone(0, 0.4, 0, 0.32, 0.45, 0.32) } }
  const matPetit = verre('#BFE6FF')
  matPetit.emissive.set('#7FC4F5')
  const petits = new Map(PETITS.map((x) => {
    const m = new Mesh(new ExtrudeGeometry(forme(x.id), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -0.015), matPetit)
    m.position.set(x.x, 0.405, -3.52)
    m.rotation.x = -0.18
    m.visible = false                                        // (comme les mots, il paraît avec l'arc-en-ciel)
    groupe.add(m)
    const r = new Group()
    r.position.copy(m.position)
    groupe.add(r)
    objets['petit.' + x.id] = { racine: r, zones: zone(0, 0, 0.02, 0.17, 0.15, 0.16) }
    return [x.id as string, m]
  }))

  // ─── Le dessin, l'arc-en-ciel, les paillettes ───────────────────────────────────────────────────────────────────────
  const seule = new Mesh(roche.geometry, roche.material)
  seule.updateMatrixWorld(true)
  const dessin = peindre(seule, LICORNE, new Vector3(0, 1.3, -2.6), new Vector3(0, 1.5, -FOND), 2.3, 1.15), peinture = dessin.material as MeshStandardMaterial
  peinture.opacity = 0
  peinture.emissive.set('#FFFFFF'); peinture.emissiveMap = peinture.map; peinture.emissiveIntensity = 0.28
  dessin.visible = false
  groupe.add(dessin)
  // (six rubans qui se touchent, d'un grand cristal du fond à l'autre, devant le mur)
  const bandes = ARC.map((c, i) => {
    const m = new Mesh(new TubeGeometry(demiCercle(1.18 - i * 0.034), TOURS, 0.019, 6, false), new MeshBasicMaterial({ color: c, transparent: true, opacity: 0.72, depthWrite: false, fog: false, side: DoubleSide }))
    m.position.set(0, 0.98, -3.45)
    m.scale.set(1, 0.98, 0.3)
    m.visible = false
    groupe.add(m)
    return m
  })
  const N = 90, pos = new Float32Array(N * 3), teintes = new Float32Array(N * 3), geo = new BufferGeometry()
  for (let i = 0; i < N; i++) { const c = new Color(ARC[i % 6]); teintes.set([c.r, c.g, c.b], i * 3) }
  geo.setAttribute('position', new BufferAttribute(pos, 3)); geo.setAttribute('color', new BufferAttribute(teintes, 3))
  const paillettes = new Points(geo, new PointsMaterial({ size: 0.05, map: brillant(), vertexColors: true, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false }))
  paillettes.frustumCulled = false
  groupe.add(paillettes)
  const douce = new PointLight('#9FB6E8', 2.2, 7, 1.2), vive = new PointLight('#FFF0F8', 0, 7, 1.1)
  douce.position.set(0.2, 1.9, -1.6); vive.position.set(0, 1.7, -2.4)
  groupe.add(douce, vive)

  let chante: { t: number; n: number; son: (note: number, cote: number) => void } | null = null
  let arc = -1, chant = 0, pris = false, don: { m: Mesh; t: number; de: Vector3; a: Vector3 } | null = null
  return {
    point, objets, stele, petits: PETITS.map((x) => x.id),
    entrer(oui) { groupe.visible = oui },
    vue: (v) => [...point(v[0], v[2], v[1]).toArray(), ...point(v[3], v[5], v[4]).toArray()],
    cristal: () => point(GRANDS[0].x, GRANDS[0].z),
    devant: () => point(GRANDS[0].x + 0.56, GRANDS[0].z + 0.16),
    chanter(son) { chante = { t: 0, n: 0, son } },
    arcEnCiel() { arc = 0 },
    donner(id, vers) { const m = petits.get(id)!; pris = true; don = { m, t: 0, de: m.position.clone(), a: groupe.worldToLocal(vers.clone()) } },
    get chant() { return chant },
    image(t, dt) {
      if (!groupe.visible) return
      if (chante) {
        chante.t += dt
        while (chante.n < 5 && chante.t >= chante.n * PAS) { const c = grands[chante.n++]; c.v = 1.6; chante.son(c.note, c.x * 0.6) }
        chant = Math.min(1, chante.t / (5 * PAS))
      }
      grands.forEach((c, i) => {
        const on = !!chante && i < chante.n
        c.v += ((on ? 0.75 + 0.12 * Math.sin(t * 1.7 + i * 1.3) : 0) - c.v) * Math.min(1, dt * 1.6)
        c.m.color.lerpColors(c.terne, c.vif, Math.min(1, c.v * 1.35))      // endormis : presque gris
        c.m.emissiveIntensity = 0.62 * c.v
        c.halo.o.visible = c.v > 0.02
        c.halo.o.scale.setScalar(Math.max(0.01, c.v))
        c.b.scale.setScalar(1 + (on && c.v > 0.95 ? 0.03 * Math.sin(t * 46) * (c.v - 0.95) : 0))      // il vibre quand il chante
      })
      vive.intensity = 5 * chant
      matPetit.emissiveIntensity = 0.02 + 0.45 * chant
      if (arc >= 0) {
        arc += dt
        const k = lisse(arc / 1.5)
        for (const m of bandes) { m.visible = true; m.geometry.setDrawRange(0, Math.floor(TOURS * k) * 36); m.material.opacity = 0.6 + 0.12 * Math.sin(t * 1.3) }
        dessin.visible = racine.visible = true
        for (const m of petits.values()) if (m !== don?.m && !pris) m.visible = true
        peinture.opacity = lisse((arc - 0.9) / 1.6)
      }
      const mp = paillettes.material as PointsMaterial
      mp.opacity = arc >= 0 ? Math.min(1, arc) * 0.95 : 0
      if (arc >= 0) {
        for (let i = 0; i < N; i++) {
          const v = (t * (0.07 + 0.05 * bruitDe(i, 3)) + bruitDe(i, 4)) % 1
          pos[i * 3] = (bruitDe(i, 1) - 0.5) * 2.5 + 0.12 * Math.sin(t + i)
          pos[i * 3 + 1] = 2.1 - 1.9 * v
          pos[i * 3 + 2] = -2.75 - bruitDe(i, 2) * 1.3
        }
        geo.getAttribute('position').needsUpdate = true
      }
      for (const [i, x] of PETITS.entries()) { const m = petits.get(x.id)!; if (m !== don?.m) m.rotation.y = 0.16 * Math.sin(t * 1.1 + i * 2) }
      if (don) {
        don.t += dt
        const k = Math.min(1, don.t / 1.3), s = lisse(k)
        don.m.position.copy(don.de).lerp(don.a, s)
        don.m.position.y += Math.sin(s * Math.PI) * 0.3
        don.m.rotation.y += dt * 4
        don.m.scale.setScalar(k > 0.85 ? Math.max(0.01, (1 - k) / 0.15) : 1 + 0.4 * s)
        if (k >= 1) { don.m.visible = false; don = null }
      }
    },
  }
}
