// La petite chambre de l'horloge à oiseau de la poste : le passage de Rubis (src/passages.ts). Le décor seulement ; la page
// (tournee.ts) dit qui parle et quand. Tout le monde voit l'horloge (poste_coucou, au mur du fond) dont l'oiseau ne chante
// plus ; Rubis lui chante sa chanson, l'oiseau répond, et sa petite porte s'ouvre sur une chambre de poupée : son nid,
// des mots écrits, trois clés de tailles différentes.
// Le trou dans l'horloge et dans le mur n'est pas modelé : leurs matières ne se peignent pas dans une boîte (plans de
// coupe), seulement quand la porte s'ouvre.
// Repère : celui de l'horloge (l'origine contre le mur, au milieu du bas du chalet ; elle regarde +z).
import { BoxGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Plane, SRGBColorSpace, Shape, ShapeGeometry, SphereGeometry, Sprite, SpriteMaterial, TorusGeometry, Vector2, Vector3, type Material, type Object3D, type WebGLRenderer } from 'three'
import type { Vue } from './camera'
import type { ObjetLieu } from './navigation'
import type { Objet } from './tableau'

/** L'ouverture : la petite porte sous le toit (demi-largeur, bas, haut), au ras du chalet (z). */
const L = 0.055, BAS = 0.192, HAUT = 0.258, FACE = 0.09
const FOND = -0.03, MILIEU = (BAS + HAUT) / 2
const CLES = [{ id: 'grande', x: -0.004, t: 1.08 }, { id: 'petite', x: 0.03, t: 0.5 }, { id: 'moyenne', x: 0.06, t: 0.78 }] as const
export const BONNE_CLE = 'petite'

export interface ChambreHorloge {
  /** Les trois clés, comme des objets du lieu : « cle.petite ». */
  objets: Record<string, ObjetLieu>
  cles: readonly string[]
  /** L'écriteau : une étiquette « mots » (src/lire.ts). */
  ecriteau: Objet
  /** Face à la petite porte ouverte (l'angle en 7e nombre : on est dans la poste, src/camera.ts). */
  vue: Vue
  /** La porte s'ouvre (vrai) ou se ferme. */
  ouvrir(oui: boolean): void
  /** Des notes de musique vont de `de` à `vers` (monde), pendant `duree` secondes. */
  chanter(de: Vector3, vers: Vector3, duree: number): void
  /** Le milieu de la petite porte, dans le monde. */
  porte(): Vector3
  /** La clé quitte son crochet, grandit et va vers `vers` (monde), où elle disparaît. */
  donner(id: string, vers: Vector3): void
  readonly ouverte: number
  image(t: number, dt: number): void
}

const lisse = (u: number) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x) }
/** Une matière qui s'éclaire un peu d'elle-même : la chambre est derrière le mur, le soleil de la poste n'y entre pas. */
const mat = (couleur: string, lueur = 0.42, metal = 0) => new MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: lueur, roughness: metal ? 0.4 : 0.85, metalness: metal })

function papierPeint(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#F3D9B4'; g.fillRect(0, 0, 512, 256)
  g.fillStyle = '#EBC898'
  for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 30, 256)
  // de petites notes et des cœurs, à la main
  g.fillStyle = g.strokeStyle = '#C9604A'; g.lineWidth = 3
  for (let i = 0; i < 16; i++) {
    const x = 47 + (i % 8) * 64, y = 60 + Math.floor(i / 8) * 110 + (i % 2) * 36
    g.beginPath(); g.ellipse(x, y, 6, 4.5, -0.4, 0, 7); g.fill()
    g.beginPath(); g.moveTo(x + 5, y); g.lineTo(x + 5, y - 20); g.quadraticCurveTo(x + 8, y - 13, x + 14, y - 12); g.stroke()
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}
function imageNote(signe: string, couleur: string): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.font = '700 104px Andika, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.lineWidth = 12; g.strokeStyle = '#FFF9EA'; g.lineJoin = 'round'; g.strokeText(signe, 64, 68)
  g.fillStyle = couleur; g.fillText(signe, 64, 68)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}
/** Une clé dorée, accrochée par son anneau (l'origine), qui pend. */
function cle(or: Material): Group {
  const g = new Group()
  const anneau = new Mesh(new TorusGeometry(0.0062, 0.0017, 8, 20), or)
  anneau.position.y = -0.0045
  const tige = new Mesh(new CylinderGeometry(0.0015, 0.0015, 0.019, 8), or)
  tige.position.y = -0.0205
  const collier = new Mesh(new CylinderGeometry(0.0024, 0.0024, 0.002, 10), or)
  collier.position.y = -0.0125
  g.add(anneau, tige, collier)
  for (const [y, l] of [[-0.0285, 0.0062], [-0.0242, 0.0048]]) {
    const dent = new Mesh(new BoxGeometry(l, 0.0024, 0.0024), or)
    dent.position.set(l / 2, y, 0)
    g.add(dent)
  }
  return g
}

/** `coucou` : l'horloge ; `oiseau` : son oiseau (une copie habite la chambre) ; `murs` : ce que l'ouverture traverse. */
export function monterChambre(renderer: WebGLRenderer, coucou: Object3D, oiseau: Object3D, murs: Object3D[]): ChambreHorloge {
  const groupe = new Group()
  groupe.name = 'chambre-horloge'
  coucou.add(groupe)
  coucou.updateWorldMatrix(true, true)

  // ─── La chambre : quatre murs, un plancher, un tapis, le nid ───────────────────────────────────────────────────
  const chambre = new Group()
  chambre.visible = false
  groupe.add(chambre)
  const pan = (l: number, h: number, p: number, x: number, y: number, z: number, m: Material) => { const b = new Mesh(new BoxGeometry(l, h, p), m); b.position.set(x, y, z); chambre.add(b); return b }
  const papier = mat('#ffffff', 0.4); papier.map = papier.emissiveMap = papierPeint()
  const bois = mat('#9A643A'), clair = mat('#C58F58'), prof = FACE - FOND, zm = (FACE + FOND) / 2 - 0.001
  const l = 0.092, y0 = 0.187, y1 = 0.284
  pan(2 * l, y1 - y0, 0.004, 0, (y0 + y1) / 2, FOND - 0.002, papier)
  for (const s of [-1, 1]) pan(0.004, y1 - y0, prof, s * (l + 0.002), (y0 + y1) / 2, zm, mat('#E9C592', 0.34))
  pan(2 * l, 0.004, prof, 0, y0 - 0.002, zm, bois)
  pan(2 * l, 0.004, prof, 0, y1 + 0.002, zm, mat('#B98452', 0.3))
  pan(2 * l, 0.007, 0.002, 0, y0 + 0.0035, FOND + 0.001, clair)
  const tapis = new Mesh(new CylinderGeometry(0.03, 0.03, 0.0016, 28), mat('#C84B3C'))
  tapis.position.set(0.028, y0 + 0.001, 0.03)
  tapis.scale.x = 1.3
  chambre.add(tapis)
  // Le nid : des brins roulés en couronne, et l'oiseau dedans.
  const brin = [mat('#B98A4C'), mat('#8F6636'), mat('#D3AA66')]
  for (let i = 0; i < 11; i++) {
    const b = new Mesh(new TorusGeometry(0.0155 + (i % 3) * 0.0012, 0.0017, 5, 18), brin[i % 3])
    b.position.set(-0.05, y0 + 0.003 + (i % 5) * 0.002, 0.022)
    b.rotation.set(Math.PI / 2 + 0.16 * Math.sin(i * 2.1), 0.16 * Math.cos(i * 1.7), 0)
    chambre.add(b)
  }
  const petit = oiseau.clone(true)
  petit.visible = true
  petit.traverse((o) => { o.visible = true })
  const perche = new Group()
  // (l'oiseau est dessiné le dessus vers +y et la tête vers -z : redressé, il regarde vers nous)
  petit.position.set(0, 0, 0)
  petit.rotation.set(Math.PI / 2, 0, 0)
  petit.scale.setScalar(0.62)
  perche.add(petit)
  perche.position.set(-0.05, y0 + 0.028, 0.022)
  perche.rotation.y = 0.35
  chambre.add(perche)
  // Une petite lampe à l'abat-jour rouge, au plafond.
  const fil = new Mesh(new CylinderGeometry(0.0005, 0.0005, 0.014, 5), bois), abat = new Mesh(new CylinderGeometry(0.003, 0.0085, 0.007, 14, 1, true), mat('#D8503C', 0.6)), ampoule = new Mesh(new SphereGeometry(0.0034, 12, 10), mat('#FFF0B8', 1.6))
  fil.position.set(-0.05, y1 - 0.007, 0.0); abat.position.set(-0.05, y1 - 0.016, 0.0); ampoule.position.set(-0.05, y1 - 0.0195, 0.0)
  ;(abat.material as MeshStandardMaterial).side = 2
  chambre.add(fil, abat, ampoule)

  // ─── L'écriteau et les trois clés ───────────────────────────────────────────────────────────────────────────────
  const planche = pan(0.104, 0.027, 0.003, 0.03, 0.2505, FOND + 0.0035, mat('#FBF1D8', 0.5))
  pan(0.108, 0.031, 0.002, 0.03, 0.2505, FOND + 0.002, bois)
  const racine = new Group()
  racine.position.copy(planche.position).setZ(FOND + 0.0052)
  chambre.add(racine)
  const ecriteau = { id: 'ecriteau-horloge', racine, echelle: 1, fiche: { etiquettes: [{ nom: 'mots', centre: [0, 0, 0], largeur: 0.1, hauteur: 0.025, normale: [0, 0, 1] }] } } as unknown as Objet
  const or = mat('#E2AE38', 0.38, 0.35)
  const yc = 0.2265
  pan(0.1, 0.0035, 0.003, 0.028, yc + 0.001, FOND + 0.0015, bois)
  const cles = new Map<string, Group>(), objets: Record<string, ObjetLieu> = {}
  for (const c of CLES) {
    const crochet = new Mesh(new CylinderGeometry(0.0011, 0.0011, 0.008, 6), bois)
    crochet.rotation.x = Math.PI / 2
    crochet.position.set(c.x, yc, FOND + 0.006)
    const g = cle(or)
    g.position.set(c.x, yc, FOND + 0.007)
    g.scale.setScalar(c.t)
    chambre.add(crochet, g)
    cles.set(c.id, g)
    // (la même cible, large, pour les trois)
    const r = new Group()
    r.position.set(c.x, yc - 0.021, FOND + 0.007)
    chambre.add(r)
    objets['cle.' + c.id] = { racine: r, zones: { tout: { centre: [0, 0, 0], demi: [0.0155, 0.03, 0.006] } } }
  }

  // ─── La petite porte : deux battants et leur cadre, posés sur la face du chalet quand elle s'ouvre ────────────────
  const devant = new Group()
  devant.visible = false
  groupe.add(devant)
  const boisPorte = new MeshStandardMaterial({ color: '#A46A3C', roughness: 0.8 }), cadre = new MeshStandardMaterial({ color: '#5E3A20', roughness: 0.8 }), rouge = new MeshStandardMaterial({ color: '#C84B3C', roughness: 0.7 })
  const barre = (lx: number, ly: number, x: number, y: number) => { const b = new Mesh(new BoxGeometry(lx, ly, 0.008), cadre); b.position.set(x, y, FACE + 0.003); devant.add(b) }
  barre(2 * L + 0.012, 0.006, 0, BAS - 0.003); barre(2 * L + 0.012, 0.006, 0, HAUT + 0.003)
  for (const s of [-1, 1]) barre(0.006, HAUT - BAS, s * (L + 0.003), MILIEU)
  // Le pignon : le chalet est ouvert sous son toit, on y verrait le mur de si près.
  const pignon = new Mesh(new ShapeGeometry(new Shape([new Vector2(-0.112, HAUT), new Vector2(0.112, HAUT), new Vector2(0.112, 0.262), new Vector2(0, 0.342), new Vector2(-0.112, 0.262)])), boisPorte)
  pignon.position.z = FACE + 0.0005
  devant.add(pignon)
  const battants = [-1, 1].map((s) => {
    const gond = new Group()
    gond.position.set(s * L, MILIEU, FACE + 0.007)
    const b = new Mesh(new BoxGeometry(L, HAUT - BAS, 0.003), boisPorte)
    b.position.x = (-s * L) / 2
    const coeur = new Mesh(new SphereGeometry(0.007, 12, 8), rouge)
    coeur.scale.set(1, 1.2, 0.25)
    coeur.position.set((-s * L) / 2, 0, 0.002)
    gond.add(b, coeur)
    devant.add(gond)
    return { gond, s }
  })

  // ─── Le trou : ni l'horloge ni le mur ne se peignent dans cette boîte ──────────────────────────────────────────────
  renderer.localClippingEnabled = true
  const p = (x: number, y: number, z: number) => coucou.localToWorld(new Vector3(x, y, z))
    // (chaque plan garde ce qui est au-delà d'une face ; ce qu'aucun ne garde est dans la boîte : pas peint). Le trou du mur
  // est aussi large que la chambre : on la voit s'élargir derrière la porte ; le chalet le cache de partout.
  const boite = (a: Vector3, b: Vector3) => [new Plane(new Vector3(-1, 0, 0), a.x), new Plane(new Vector3(1, 0, 0), -b.x), new Plane(new Vector3(0, -1, 0), a.y), new Plane(new Vector3(0, 1, 0), -b.y), new Plane(new Vector3(0, 0, 1), -b.z)]
  const porteTrou = boite(p(-L, BAS, 0), p(L, HAUT, FACE + 0.02)), murTrou = boite(p(-l, y0, 0), p(l, y1, 0.02))
  const matieres = new Map<Material, Plane[]>()
  for (const o of [coucou, ...murs]) o.traverse((x) => {
    for (let q: Object3D | null = x; q; q = q.parent) if (q === groupe || q === oiseau) return
    const m = x as Mesh
    if (m.isMesh) for (const y of [m.material].flat()) matieres.set(y, o === coucou ? porteTrou : murTrou)
  })
  const trouer = (oui: boolean) => { for (const [m, plans] of matieres) { m.clippingPlanes = oui ? plans : null; m.clipIntersection = oui; m.needsUpdate = true } }

  // ─── Les notes ──────────────────────────────────────────────────────────────────────────────────────────────────
  const images = [imageNote('♪', '#D8432F'), imageNote('♫', '#2F7FC1'), imageNote('♪', '#E09A1E')]
  const notes = Array.from({ length: 9 }, (_, i) => {
    const s = new Sprite(new SpriteMaterial({ map: images[i % 3], transparent: true, depthWrite: false, opacity: 0 }))
    s.visible = false
    coucou.parent!.add(s)
    return s
  })
  let chant: { t: number; duree: number; de: Vector3; vers: Vector3 } | null = null
  let ouverte = 0, visee = 0, troue = false
  let don: { g: Group; t: number; de: Vector3; a: Vector3; s: number } | null = null

  return {
    objets, cles: CLES.map((c) => c.id), ecriteau,
    // (la caméra ne s'approche pas à moins de 40 cm de ce qu'elle vise : elle vise derrière la chambre)
    get vue() { return [...p(0.004, MILIEU + 0.004, FACE + 0.2).toArray(), ...p(0.004, MILIEU - 0.002, FACE - 0.24).toArray(), 25] },
    ouvrir(oui) { visee = oui ? 1 : 0 },
    chanter(de, vers, duree) { const q = coucou.parent!; chant = { t: 0, duree, de: q.worldToLocal(de.clone()), vers: q.worldToLocal(vers.clone()) } },
    porte: () => p(0, MILIEU, FACE + 0.03),
    donner(id, vers) {
      const g = cles.get(id)!, q = coucou.parent!
      q.attach(g)
      don = { g, t: 0, de: g.position.clone(), a: q.worldToLocal(vers.clone()), s: g.scale.x }
    },
    get ouverte() { return ouverte },
    image(t, dt) {
      ouverte += Math.sign(visee - ouverte) * Math.min(Math.abs(visee - ouverte), dt / 1.3)
      const on = ouverte > 0
      if (on !== troue) { troue = on; trouer(on); chambre.visible = devant.visible = on }
      for (const { gond, s } of battants) gond.rotation.y = s * 2.1 * lisse(ouverte)
      if (on) { perche.position.y = y0 + 0.028 + 0.0015 * Math.abs(Math.sin(t * 3.1)); perche.rotation.y = 0.35 + 0.35 * Math.sin(t * 1.3) }
      for (const c of CLES) { const g = cles.get(c.id)!; if (g !== don?.g) g.rotation.z = 0.05 * Math.sin(t * 1.9 + c.x * 90) }
      if (chant) {
        chant.t += dt
        notes.forEach((n, i) => {
          const k = (chant!.t - (i / notes.length) * (chant!.duree - 1.3)) / 1.3
          n.visible = k > 0 && k < 1
          if (!n.visible) return
          n.position.lerpVectors(chant!.de, chant!.vers, lisse(k))
          n.position.y += 0.16 * Math.sin(k * Math.PI) + 0.03 * Math.sin(k * 9 + i)
          n.position.x += 0.05 * Math.sin(k * 7 + i * 2)
          n.scale.setScalar(0.15 + 0.06 * Math.sin(k * Math.PI))
          n.material.opacity = Math.min(1, k * 6, (1 - k) * 4)
        })
        if (chant.t > chant.duree) { chant = null; for (const n of notes) n.visible = false }
      }
      if (don) {
        don.t += dt
        const k = Math.min(1, don.t / 1.7), s = lisse(k)
        don.g.position.lerpVectors(don.de, don.a, s)
        don.g.position.z += 0.25 * Math.sin(s * Math.PI)
        don.g.scale.setScalar(don.s * (1 + 9 * lisse(k * 1.6)) * (k > 0.9 ? Math.max(0.01, (1 - k) / 0.1) : 1))
        don.g.rotation.y += dt * 5
        if (k >= 1) { don.g.visible = false; don = null }
      }
    },
  }
}
