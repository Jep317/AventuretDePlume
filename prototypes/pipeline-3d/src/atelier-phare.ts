// Le passage de Boulon (src/passages.ts) : la vieille machine arrêtée derrière la remise du quai, la trappe à ses pieds,
// et l'atelier du vieux phare dessous. Le décor seulement ; qui parle et quand est dans passage-machine.ts.
//   - `monterMachine` : dans le décor du quai (la tournée), vue par tout le monde ; éteinte, trappe fermée ;
//   - `monterAtelier` : une petite salle à part, sous le quai (un hublot donne sous l'eau).
import { AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, PlaneGeometry, PointLight, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3, type Material } from 'three'
import { Lueur } from './lueur'
import { hexton, type Famille } from './matieres'
import type { ObjetLieu } from './navigation'
import type { Coin } from './passage-coin'
import type { Objet } from './tableau'

const bruitDe = (i: number, j: number) => { const v = Math.sin(i * 91.7 + j * 47.3) * 43758.5453; return v - Math.floor(v) }
const vers = (u: number, cible: number, dt: number, vite: number) => u + (cible - u) * Math.min(1, dt * vite)
const mat = (f: Famille, k: number) => new MeshStandardMaterial({ color: hexton(f, k), roughness: 0.9 })
const LAITON = () => new MeshStandardMaterial({ color: '#C79A45', roughness: 0.42, metalness: 0.35 })
const CUIVRE = () => new MeshStandardMaterial({ color: '#A8653F', roughness: 0.5, metalness: 0.3 })
const FER = () => new MeshStandardMaterial({ color: '#4C5358', roughness: 0.6, metalness: 0.3 })

function pose(ou: Group, g: BufferGeometry, m: Material, x: number, y: number, z: number): Mesh {
  const o = new Mesh(g, m)
  o.position.set(x, y, z)
  o.castShadow = o.receiveShadow = true
  ou.add(o)
  return o
}
/** Une roue dentée couchée dans le plan xy, de rayon r (dents comprises), épaisse de e, percée au milieu. */
export function roueDentee(r: number, dents: number, e: number): BufferGeometry {
  const s = new Shape(), creux = r * 0.82
  for (let i = 0; i < dents; i++) {
    const a = (i / dents) * Math.PI * 2, p = (Math.PI * 2) / dents
    for (const [k, q] of [[0, creux], [0.18, r], [0.5, r], [0.68, creux]] as const) {
      const x = Math.cos(a + k * p) * q, y = Math.sin(a + k * p) * q
      if (i === 0 && k === 0) s.moveTo(x, y)
      else s.lineTo(x, y)
    }
  }
  s.closePath()
  const trou = (x: number, y: number, q: number) => { const h = new Path(); h.absarc(x, y, q, 0, Math.PI * 2, true); s.holes.push(h) }
  trou(0, 0, r * 0.15)
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; trou(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.16) }
  return new ExtrudeGeometry(s, { depth: e, bevelEnabled: true, bevelSize: e * 0.12, bevelThickness: e * 0.12, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -e / 2)
}

// ─── La machine, sur le quai ─────────────────────────────────────────────────────────────────────────────────────
export interface Machine {
  groupe: Group
  objet: ObjetLieu
  /** La prise de courant (monde) : là où Boulon se branche. */
  prise(): Vector3
  /** Le câble va de la prise à cette main (monde) ; null : il est enroulé sur son crochet. */
  brancher(main: (() => Vector3) | null): void
  allumer(oui: boolean): void
  ouvrirTrappe(oui: boolean): void
  /** Le milieu de la trappe (monde). */
  readonly trappe: Vector3
  readonly marche: number
  readonly ouverture: number
  image(t: number, dt: number): void
}

/** `en` : la place de la machine ; elle regarde vers `lacet` ; `trappe` : le milieu de la trappe, sur les planches. */
export function monterMachine(ou: Group, o: { en: [number, number]; lacet: number; trappe: [number, number] }): Machine {
  const groupe = new Group()
  groupe.name = 'vieille-machine'
  groupe.position.set(o.en[0], 0, o.en[1])
  groupe.rotation.y = o.lacet
  ou.add(groupe)
  const vert = new MeshStandardMaterial({ color: '#5E7F6E', roughness: 0.7, metalness: 0.1 }), laiton = LAITON(), fer = FER(), cuivre = CUIVRE()
  // le coffre, son socle, son chapeau ; des rivets
  pose(groupe, new BoxGeometry(0.46, 0.06, 0.32), fer, 0, 0.03, 0)
  pose(groupe, new BoxGeometry(0.4, 0.44, 0.26), vert, 0, 0.28, 0)
  pose(groupe, new BoxGeometry(0.44, 0.04, 0.3), cuivre, 0, 0.52, 0)
  const rivet = new SphereGeometry(0.009, 6, 5)
  for (const x of [-0.18, 0.18]) for (let i = 0; i < 5; i++) pose(groupe, rivet, laiton, x, 0.1 + i * 0.09, 0.131)
  // les deux roues, en façade
  const roues = [{ r: 0.085, n: 12, x: -0.075, y: 0.39, s: 1 }, { r: 0.058, n: 8, x: 0.052, y: 0.325, s: -1.5 }].map((d) => ({ ...d, m: pose(groupe, roueDentee(d.r, d.n, 0.022), laiton, d.x, d.y, 0.148) }))
  // le cadran et son aiguille
  const cadran = pose(groupe, new CylinderGeometry(0.052, 0.052, 0.016, 20).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: '#F3E8CC', roughness: 0.6 }), 0.115, 0.43, 0.134)
  pose(groupe, new TorusGeometry(0.052, 0.008, 6, 22), cuivre, 0.115, 0.43, 0.142)
  const aiguille = new Group()
  aiguille.position.set(0, 0, 0.012)
  pose(aiguille, new BoxGeometry(0.007, 0.042, 0.004), new MeshStandardMaterial({ color: '#B3261E' }), 0, 0.017, 0)
  cadran.add(aiguille)
  // trois petites lampes
  const lampes = [-0.12, -0.06, 0.0].map((x, i) => {
    const m = new MeshStandardMaterial({ color: ['#7A3B32', '#7C6A34', '#3F6B47'][i], roughness: 0.35, emissive: ['#FF5A3C', '#FFC23C', '#5CE07A'][i], emissiveIntensity: 0 })
    pose(groupe, new SphereGeometry(0.02, 10, 8), m, x, 0.2, 0.134)
    return m
  })
  // la grosse lampe du dessus, dans sa cage, et le tuyau
  const verre = new MeshStandardMaterial({ color: '#CFC8B4', roughness: 0.3, emissive: '#FFD36B', emissiveIntensity: 0 })
  pose(groupe, new CylinderGeometry(0.045, 0.055, 0.04, 12), fer, -0.09, 0.56, 0)
  pose(groupe, new SphereGeometry(0.05, 14, 10), verre, -0.09, 0.62, 0)
  for (let i = 0; i < 2; i++) { const c = pose(groupe, new TorusGeometry(0.062, 0.005, 5, 18), fer, -0.09, 0.615, 0); c.rotation.y = i * 1.571 + 0.4 }
  const halo = new Lueur('#FFD36B', 0.5)
  halo.o.position.set(-0.09, 0.62, 0)
  halo.o.visible = false
  groupe.add(halo.o)
  pose(groupe, new TubeGeometry(new CatmullRomCurve3([new Vector3(0.12, 0.52, -0.05), new Vector3(0.12, 0.66, -0.05), new Vector3(0.18, 0.72, -0.05), new Vector3(0.27, 0.68, -0.05), new Vector3(0.27, 0.3, -0.05), new Vector3(0.19, 0.26, -0.05)]), 26, 0.022, 8), cuivre, 0, 0, 0)
  // la prise, au bas de la façade
  const P = new Vector3(0.115, 0.19, 0.135)
  pose(groupe, new CylinderGeometry(0.035, 0.035, 0.02, 16).rotateX(Math.PI / 2), fer, P.x, P.y, P.z)
  for (const d of [-0.011, 0.011]) pose(groupe, new CylinderGeometry(0.005, 0.005, 0.006, 8).rotateX(Math.PI / 2), new MeshStandardMaterial({ color: '#111' }), P.x + d, P.y, P.z + 0.011)

  // ─── Le câble : enroulé sur le côté, ou tendu jusqu'à la main ───
  const gaine = new MeshStandardMaterial({ color: '#2F3438', roughness: 0.75 })
  const enroule = new Group()
  enroule.position.set(-0.215, 0.28, 0.02)
  for (let i = 0; i < 3; i++) { const c = pose(enroule, new TorusGeometry(0.062 - i * 0.006, 0.008, 6, 20), gaine, -i * 0.012, 0, 0); c.rotation.y = Math.PI / 2 }
  groupe.add(enroule)
  const cable = new Mesh(new BoxGeometry(0.01, 0.01, 0.01) as BufferGeometry, gaine)
  cable.castShadow = true
  cable.visible = false
  groupe.add(cable)
  const fiche = pose(groupe, new CylinderGeometry(0.02, 0.028, 0.05, 10), LAITON(), 0, 0, 0)
  fiche.visible = false
  let main: (() => Vector3) | null = null
  // des étincelles à la main qui se branche
  const etincelle = new BoxGeometry(0.008, 0.045, 0.008)
  const etincelles = Array.from({ length: 9 }, (_, i) => {
    const m = new Mesh(etincelle, new MeshBasicMaterial({ color: i % 2 ? '#9FE8FF' : '#FFF2A8', transparent: true, blending: AdditiveBlending, depthWrite: false }))
    m.visible = false
    groupe.add(m)
    return m
  })

  // ─── La trappe, dans les planches ───
  const trappe = new Vector3(o.trappe[0], 0, o.trappe[1])
  const T = new Group()
  T.position.copy(trappe)
  ou.add(T)
  const L = 0.58, l = 0.48
  for (const [w, d, x, z] of [[L + 0.08, 0.04, 0, -l / 2 - 0.02], [L + 0.08, 0.04, 0, l / 2 + 0.02], [0.04, l, -L / 2 - 0.02, 0], [0.04, l, L / 2 + 0.02, 0]]) pose(T, new BoxGeometry(w, 0.016, d), fer, x, 0.008, z)
  const trou = new Mesh(new PlaneGeometry(L, l), new MeshBasicMaterial({ map: puits(), fog: false }))
  trou.rotation.x = -Math.PI / 2
  trou.position.y = 0.004
  T.add(trou)
  const lueurTrou = new Lueur('#FFC877', 0.42)
  lueurTrou.o.position.y = 0.3
  lueurTrou.o.visible = false
  T.add(lueurTrou.o)
  // le battant tourne autour du bord du fond
  const battant = new Group()
  battant.position.set(0, 0.012, -l / 2)
  for (let i = 0; i < 4; i++) pose(battant, new BoxGeometry(L / 4 - 0.006, 0.018, l - 0.01), mat('planche', 0.9 + (i % 2) * 0.35), -L / 2 + (i + 0.5) * (L / 4), 0.002, l / 2)
  for (const z of [0.1, 0.4]) pose(battant, new BoxGeometry(L - 0.04, 0.006, 0.035), fer, 0, 0.014, z)
  const anneau = pose(battant, new TorusGeometry(0.04, 0.007, 6, 16), fer, 0, 0.02, 0.27)
  anneau.rotation.x = -Math.PI / 2 + 0.15
  T.add(battant)

  let allume = false, marche = 0, ouvre = false, ouverture = 0, etincelleT = 9
  const zones: ObjetLieu['zones'] = { tout: { centre: [0.02, 0.35, 0.02], demi: [0.27, 0.36, 0.19] } }
  const q = new Vector3()
  return {
    groupe, trappe, objet: { racine: groupe, zones },
    prise: () => groupe.localToWorld(P.clone()),
    brancher(m) { main = m; cable.visible = fiche.visible = !!m; enroule.visible = !m; if (m) etincelleT = 0 },
    allumer(oui) { allume = oui },
    ouvrirTrappe(oui) { ouvre = oui },
    get marche() { return marche },
    get ouverture() { return ouverture },
    image(t, dt) {
      marche = vers(marche, allume ? 1 : 0, dt, 1.5)
      ouverture = vers(ouverture, ouvre ? 1 : 0, dt, 2.2)
      const tremble = marche * 0.0025
      groupe.position.set(o.en[0] + Math.sin(t * 61) * tremble, 0, o.en[1] + Math.sin(t * 53) * tremble)
      for (const r of roues) r.m.rotation.z += dt * 2.2 * r.s * marche
      aiguille.rotation.z = 1.9 - 3.1 * marche + Math.sin(t * 13) * 0.08 * marche
      lampes.forEach((m, i) => { m.emissiveIntensity = marche * (0.8 + 0.6 * Math.max(0, Math.sin(t * 4 - i * 1.3))) })
      verre.emissiveIntensity = 1.5 * marche
      halo.o.visible = ouverture > 0.05          // au repos, rien ne luit sur le quai
      halo.o.scale.setScalar(Math.max(0.01, ouverture * (0.95 + 0.05 * Math.sin(t * 9))))
      battant.rotation.x = -1.9 * ouverture
      lueurTrou.o.visible = ouverture > 0.05
      lueurTrou.o.scale.setScalar(Math.max(0.01, ouverture))
      if (main) {
        // le câble pend entre la prise et la main ; la fiche est au bout, dans la main
        const a = P.clone().setZ(P.z + 0.02), b = groupe.worldToLocal(main()), long = a.distanceTo(b)
        const m1 = a.clone().lerp(b, 0.3), m2 = a.clone().lerp(b, 0.7)
        m1.y = Math.max(0.03, m1.y - 0.12 - long * 0.1); m2.y = Math.max(0.03, m2.y - 0.1 - long * 0.1); m1.z += 0.05
        cable.geometry.dispose()
        cable.geometry = new TubeGeometry(new CatmullRomCurve3([a, m1, m2, b]), 20, 0.009, 6)
        fiche.position.copy(b)
        fiche.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), q.copy(m2).sub(b).normalize())
        etincelleT += dt
        etincelles.forEach((s, i) => {
          const k = etincelleT / 0.35 - i * 0.22, u = k - Math.floor(k)
          s.visible = k > 0 && etincelleT < 1.6
          const an = i * 2.4 + Math.floor(k) * 1.7
          s.position.set(b.x + Math.cos(an) * 0.13 * u, b.y + Math.sin(an) * 0.13 * u + 0.02, b.z + 0.05 * u)
          s.rotation.z = an - Math.PI / 2
          ;(s.material as MeshBasicMaterial).opacity = 1 - u
        })
      } else for (const s of etincelles) s.visible = false
    },
  }
}
/** Ce qu'on voit par la trappe ouverte : une échelle qui descend vers une lumière chaude. */
function puits(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256; c.height = 206
  const g = c.getContext('2d')!
  const d = g.createRadialGradient(128, 118, 8, 128, 100, 150)
  d.addColorStop(0, '#FFCF86'); d.addColorStop(0.35, '#A8662E'); d.addColorStop(1, '#1D120A')
  g.fillStyle = d; g.fillRect(0, 0, 256, 206)
  g.strokeStyle = '#3A2413'; g.lineCap = 'round'
  const rail = (s: number) => { g.lineWidth = 11; g.beginPath(); g.moveTo(128 + s * 58, 206); g.lineTo(128 + s * 26, 88); g.stroke() }
  rail(-1); rail(1)
  for (const [y, w, e] of [[190, 54, 10], [160, 46, 8], [134, 38, 7], [113, 32, 5], [97, 28, 4]]) { g.lineWidth = e; g.beginPath(); g.moveTo(128 - w, y); g.lineTo(128 + w, y); g.stroke() }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

// ─── L'atelier du phare, sous le quai ────────────────────────────────────────────────────────────────────────────
export const OBJETS_ATELIER = ['petite-roue', 'grande-roue', 'petite-cle'] as const
export const BON_OBJET = 'petite-roue'

function toile(l: number, h: number, dessin: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = l; c.height = h
  dessin(c.getContext('2d')!)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}
/** Le vieux plan du phare, à l'encre blanche sur papier bleu. */
const planDuPhare = () => toile(384, 512, (g) => {
  g.fillStyle = '#2F5E86'; g.fillRect(0, 0, 384, 512)
  g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1
  for (let i = 0; i < 384; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke() }
  for (let i = 0; i < 512; i += 24) { g.beginPath(); g.moveTo(0, i); g.lineTo(384, i); g.stroke() }
  g.strokeStyle = '#EAF3FA'; g.lineWidth = 4; g.lineJoin = g.lineCap = 'round'
  const trait = (d: string) => g.stroke(new Path2D(d))
  trait('M132 440L158 190H226L252 440Z'); trait('M147 300H237M153 240H231M140 365H244'); trait('M146 190H238V174H146Z'); trait('M164 174V120H220V174M178 120V174M206 120V174'); trait('M156 120L192 84L228 120Z'); trait('M192 84V66'); trait('M180 440V404A12 12 0 0 1 204 404V440'); trait('M60 440Q100 420 132 440M252 440Q290 420 330 440')
  g.lineWidth = 3; g.setLineDash([9, 8]); trait('M224 138L340 104M224 152L340 172M160 138L44 104M160 152L44 172'); g.setLineDash([])
  trait('M60 250a26 26 0 1 0 52 0a26 26 0 1 0 -52 0M76 250a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M112 250L152 210')
  g.lineWidth = 5; g.strokeRect(12, 12, 360, 488)
})

/** L'atelier : ce qui est écrit l'est au tableau noir ; l'objet trouvé, le mécanisme du phare se remet à tourner. */
export function monterAtelier(): Coin {
  const groupe = new Group()
  groupe.name = 'atelier-du-phare'
  const laiton = LAITON(), fer = FER(), cuivre = CUIVRE(), bois = mat('bois', 1.4), sombre = mat('bois', 0.7)
  const LARG = 2.25, FOND = -1.75, HAUT = 2.35
  // ─── La pièce : planches au sol, murs de grosses pierres, poutres ───
  for (let i = 0; i < 18; i++) pose(groupe, new BoxGeometry(0.248, 0.06, 5.2), mat('planche', 0.7 + bruitDe(i, 1) * 0.7), -LARG + 0.125 + i * 0.25, -0.03, 0.75)
  const joint = mat('pierre', 0.4)
  pose(groupe, new BoxGeometry(LARG * 2 + 0.4, HAUT, 0.1), joint, 0, HAUT / 2, FOND - 0.12)
  for (const s of [-1, 1]) pose(groupe, new BoxGeometry(0.1, HAUT, 5.2), joint, s * (LARG + 0.12), HAUT / 2, 0.75)
  // les pierres du fond et des côtés, par rangs décalés ; une place ronde pour le hublot
  const HUBLOT = new Vector3(1.42, 1.38, FOND)
  const pierres = [0, 1, 2].map((k) => new MeshStandardMaterial({ color: hexton('pierre', 0.9 + k * 0.45), roughness: 0.95, flatShading: true }))
  const rang = (long: number, poser: (u: number, y: number, w: number, h: number, i: number) => void) => {
    let n = 0
    for (let r = 0; r < 8; r++) {
      const h = HAUT / 8
      for (let u = -long / 2 - (r % 2) * 0.2; u < long / 2; n++) {
        const w = 0.34 + bruitDe(n, r + 3) * 0.26, a = Math.max(u, -long / 2), b = Math.min(u + w, long / 2)
        if (b - a > 0.05) poser((a + b) / 2, (r + 0.5) * h, b - a - 0.02, h - 0.02, n)
        u += w
      }
    }
  }
  rang(LARG * 2, (u, y, w, h, i) => { if (Math.hypot(Math.max(0, Math.abs(u - HUBLOT.x) - w / 2), Math.max(0, Math.abs(y - HUBLOT.y) - h / 2)) > 0.27) pose(groupe, new BoxGeometry(w, h, 0.12 + bruitDe(i, 9) * 0.05), pierres[i % 3], u, y, FOND - 0.03) })
  for (const s of [-1, 1]) rang(5.2, (u, y, w, h, i) => { pose(groupe, new BoxGeometry(0.12 + bruitDe(i, 9) * 0.05, h, w), pierres[(i + 1) % 3], s * (LARG + 0.03), y, 0.75 + u) })
  for (let i = 0; i < 4; i++) pose(groupe, new BoxGeometry(LARG * 2 + 0.2, 0.16, 0.16), sombre, 0, HAUT + 0.02, FOND + 0.35 + i * 0.95)
  pose(groupe, new BoxGeometry(LARG * 2 + 0.4, 0.05, 5.2), sombre, 0, HAUT + 0.13, 0.75)

  // ─── Le hublot : sous l'eau, des poissons passent ───
  const eau = new Mesh(new CircleGeometry(0.3, 32), new MeshBasicMaterial({ map: toile(128, 128, (g) => { const d = g.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, '#9BE0E4'); d.addColorStop(1, '#1F6C8C'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 5; for (const x of [30, 62, 98]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x - 26, 128); g.stroke() } g.strokeStyle = '#2C7A4E'; g.lineWidth = 6; for (const x of [18, 34, 104]) { g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + 14, 104, x, 78); g.stroke() } }) }))
  eau.position.copy(HUBLOT).setZ(FOND - 0.02)
  groupe.add(eau)
  pose(groupe, new TorusGeometry(0.32, 0.045, 10, 36), laiton, HUBLOT.x, HUBLOT.y, FOND + 0.05)
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; pose(groupe, new SphereGeometry(0.016, 8, 6), fer, HUBLOT.x + Math.cos(a) * 0.32, HUBLOT.y + Math.sin(a) * 0.32, FOND + 0.095) }
  const corps = new Shape()
  corps.moveTo(0.075, 0); corps.quadraticCurveTo(0.02, 0.05, -0.045, 0.006); corps.lineTo(-0.085, 0.036); corps.lineTo(-0.085, -0.036); corps.lineTo(-0.045, -0.006); corps.quadraticCurveTo(0.02, -0.05, 0.075, 0)
  const poissons = ['#F2A03D', '#E86A5C', '#F6D65B'].map((c, i) => {
    const m = new Mesh(new ExtrudeGeometry(corps, { depth: 0.004, bevelEnabled: false }), new MeshBasicMaterial({ color: c }))
    m.position.set(HUBLOT.x, HUBLOT.y + 0.1 - i * 0.1, FOND - 0.012)
    groupe.add(m)
    return m
  })

  // ─── L'établi et le tableau noir ───
  const ETABLI = new Vector3(0.15, 0, -1.28), DESSUS = 0.5
  pose(groupe, new BoxGeometry(1.7, 0.06, 0.56), mat('planche', 1.7), ETABLI.x, DESSUS - 0.03, ETABLI.z)
  for (const x of [-0.76, 0.76]) for (const z of [-0.2, 0.2]) pose(groupe, new BoxGeometry(0.08, DESSUS - 0.06, 0.08), bois, ETABLI.x + x, (DESSUS - 0.06) / 2, ETABLI.z + z)
  pose(groupe, new BoxGeometry(1.5, 0.04, 0.4), bois, ETABLI.x, 0.14, ETABLI.z)
  pose(groupe, new BoxGeometry(0.34, 0.2, 0.26), mat('bois', 1.9), ETABLI.x - 0.45, 0.26, ETABLI.z)
  pose(groupe, new CylinderGeometry(0.1, 0.09, 0.2, 14), cuivre, ETABLI.x + 0.1, 0.26, ETABLI.z)
  pose(groupe, new CylinderGeometry(0.07, 0.07, 0.16, 14), fer, ETABLI.x + 0.42, 0.24, ETABLI.z)
  const racineTableau = new Group()
  racineTableau.position.set(ETABLI.x, 1.02, FOND + 0.15)
  groupe.add(racineTableau)
  pose(racineTableau, new BoxGeometry(1.3, 0.62, 0.03), new MeshStandardMaterial({ color: '#2B3A35', roughness: 0.95 }), 0, 0, 0)
  for (const [w, h, x, y] of [[1.4, 0.06, 0, 0.33], [1.4, 0.06, 0, -0.33], [0.06, 0.62, -0.67, 0], [0.06, 0.62, 0.67, 0]]) pose(racineTableau, new BoxGeometry(w, h, 0.05), bois, x, y, 0.01)
  const tableau = { id: 'tableau-atelier', racine: racineTableau, echelle: 1, fiche: { etiquettes: [{ nom: 'mots', centre: [0, 0, 0.018], largeur: 1.18, hauteur: 0.52, normale: [0, 0, 1] }] } } as unknown as Objet

  // ─── Les trois objets, debout sur l'établi : la même couleur, la même place pour le doigt ───
  const choses = new Map<string, Group>(), objets: Record<string, ObjetLieu> = {}
  OBJETS_ATELIER.forEach((id, i) => {
    const g = new Group()
    g.position.set(ETABLI.x + (i - 1) * 0.46, DESSUS, ETABLI.z + 0.1)
    const socle = pose(g, new BoxGeometry(0.2, 0.03, 0.12), sombre, 0, 0.015, 0)
    socle.receiveShadow = true
    const o = new Group()
    if (id === 'petite-roue') pose(o, roueDentee(0.066, 9, 0.026), LAITON(), 0, 0.066, 0)
    else if (id === 'grande-roue') pose(o, roueDentee(0.135, 16, 0.03), LAITON(), 0, 0.135, 0)
    else {
      // la petite clé, debout sur ses dents
      const c = LAITON()
      pose(o, new TorusGeometry(0.03, 0.01, 8, 18), c, 0, 0.128, 0)
      pose(o, new CylinderGeometry(0.009, 0.009, 0.1, 10), c, 0, 0.05, 0)
      pose(o, new BoxGeometry(0.032, 0.012, 0.012), c, 0.02, 0.012, 0); pose(o, new BoxGeometry(0.024, 0.012, 0.012), c, 0.016, 0.036, 0)
    }
    o.position.y = 0.03
    g.add(o)
    groupe.add(g)
    choses.set(id, o)
    objets[id] = { racine: g, zones: { tout: { centre: [0, 0.15, 0.02], demi: [0.19, 0.17, 0.14] } } }
  })
  // ce qui traîne sur l'établi : une burette, un étau, des vis
  pose(groupe, new LatheGeometry([[0, 0], [0.05, 0], [0.05, 0.05], [0.012, 0.09], [0.006, 0.16], [0, 0.16]].map(([x, y]) => new Vector2(x, y)), 16), cuivre, ETABLI.x - 0.73, DESSUS, ETABLI.z - 0.12)
  pose(groupe, new BoxGeometry(0.1, 0.1, 0.12), fer, ETABLI.x + 0.74, DESSUS + 0.05, ETABLI.z - 0.08)
  for (let i = 0; i < 7; i++) pose(groupe, new CylinderGeometry(0.009, 0.006, 0.02, 6), fer, ETABLI.x + 0.2 + bruitDe(i, 4) * 0.1, DESSUS + 0.01, ETABLI.z + 0.2 + bruitDe(i, 5) * 0.05)

  // ─── À gauche : le mécanisme du phare, une grande roue à plat et sa lampe ───
  const MECA = new Vector3(-1.5, 0, -0.95)
  pose(groupe, new CylinderGeometry(0.36, 0.42, 0.12, 24), fer, MECA.x, 0.06, MECA.z)
  pose(groupe, new CylinderGeometry(0.07, 0.09, 0.5, 14), cuivre, MECA.x, 0.36, MECA.z)
  const plateau = new Group()
  plateau.position.set(MECA.x, 0.62, MECA.z)
  groupe.add(plateau)
  const grande = pose(plateau, roueDentee(0.36, 26, 0.045), laiton, 0, 0, 0)
  grande.rotation.x = Math.PI / 2
  pose(plateau, new CylinderGeometry(0.1, 0.14, 0.1, 16), cuivre, 0, 0.07, 0)
  const ampoule = new MeshStandardMaterial({ color: '#E9E2CC', roughness: 0.25, emissive: '#FFD36B', emissiveIntensity: 0 })
  pose(plateau, new SphereGeometry(0.105, 20, 14), ampoule, 0, 0.23, 0)
  for (let i = 0; i < 3; i++) pose(plateau, new CylinderGeometry(0.009, 0.009, 0.34, 6), laiton, Math.cos(i * 2.094) * 0.17, 0.19, Math.sin(i * 2.094) * 0.17)
  const couronne = pose(plateau, new TorusGeometry(0.17, 0.012, 6, 24), laiton, 0, 0.36, 0)
  couronne.rotation.x = Math.PI / 2
  const reflecteur = pose(plateau, new CylinderGeometry(0.19, 0.19, 0.24, 20, 1, true, 0, 2.2), new MeshStandardMaterial({ color: '#D9DEE0', roughness: 0.2, metalness: 0.6, side: DoubleSide }), 0, 0.22, 0)
  reflecteur.rotation.y = Math.PI
  const halo = new Lueur('#FFD98A', 1.1)
  halo.o.position.set(MECA.x, 0.85, MECA.z)
  groupe.add(halo.o)
  const lampe = new PointLight('#FFD98A', 0, 4, 1.4)
  lampe.position.set(MECA.x + 0.1, 1.0, MECA.z + 0.35)
  groupe.add(lampe)

  // ─── Au mur : le plan du phare, une étagère de lanternes, des outils, des roues qui tournent ───
  const plan = pose(groupe, new PlaneGeometry(0.66, 0.88), new MeshStandardMaterial({ map: planDuPhare(), roughness: 0.95 }), -1.5, 1.52, FOND + 0.13)
  plan.castShadow = false
  for (const x of [-0.27, 0.27]) pose(groupe, new SphereGeometry(0.014, 8, 6), laiton, -1.5 + x, 1.92, FOND + 0.14)
  const petites = [[0.62, 1.78, 0.17, 15, 0.5], [0.86, 1.64, 0.11, 10, -0.75], [0.44, 1.98, 0.1, 9, -0.85]].map(([x, y, r, n, s]) => ({ m: pose(groupe, roueDentee(r, n, 0.03), n === 10 ? cuivre : laiton, x, y, FOND + 0.12), s }))
  pose(groupe, new BoxGeometry(0.2, 0.04, 1.5), bois, LARG - 0.12, 1.12, -0.3)
  ;['#7FB6C9', '#E3B04B', '#C96A4A', '#8FB573'].forEach((c, i) => {
    const z = -0.85 + i * 0.36, h = 0.18 + (i % 2) * 0.05
    pose(groupe, new CylinderGeometry(0.06, 0.065, 0.03, 12), fer, LARG - 0.12, 1.155, z)
    pose(groupe, new CylinderGeometry(0.048, 0.048, h, 12), new MeshStandardMaterial({ color: c, roughness: 0.3 }), LARG - 0.12, 1.17 + h / 2, z)
    pose(groupe, new CylinderGeometry(0.012, 0.06, 0.05, 12), fer, LARG - 0.12, 1.2 + h, z)
  })
  ;[0, 1, 2].forEach((i) => {
    const g = new Group()
    g.position.set(-LARG + 0.13, 1.35, -0.4 + i * 0.32)
    g.rotation.y = Math.PI / 2
    pose(g, new BoxGeometry(0.03, 0.26, 0.02), i === 1 ? sombre : bois, 0, -0.08, 0)
    if (i === 0) pose(g, new BoxGeometry(0.14, 0.06, 0.04), fer, 0, 0.07, 0)
    else if (i === 1) { const c = pose(g, new TorusGeometry(0.035, 0.014, 6, 14, 4.7), fer, 0, 0.09, 0); c.rotation.z = 2.4 }
    else pose(g, new BoxGeometry(0.07, 0.17, 0.008), fer, 0, 0.13, 0)
    groupe.add(g)
  })
  // caisses, tonneau, corde : dans les coins
  pose(groupe, new BoxGeometry(0.44, 0.36, 0.4), mat('planche', 1.2), 1.72, 0.18, -1.25)
  pose(groupe, new BoxGeometry(0.32, 0.26, 0.3), mat('planche', 1.9), 1.78, 0.49, -1.3).rotation.y = 0.3
  pose(groupe, new CylinderGeometry(0.17, 0.15, 0.42, 16), bois, -1.95, 0.21, 0.35)
  for (const y of [0.1, 0.32]) pose(groupe, new TorusGeometry(0.168, 0.01, 5, 22), fer, -1.95, y, 0.35).rotation.x = Math.PI / 2
  for (let i = 0; i < 3; i++) pose(groupe, new TorusGeometry(0.15 - i * 0.018, 0.024, 7, 22), mat('sable', 1.6), -1.55, 0.03 + i * 0.04, 0.75).rotation.x = Math.PI / 2

  // ─── L'échelle de la trappe, à droite, et le jour qui en descend ───
  const E = new Vector3(1.45, 0, -0.2)
  for (const x of [-0.17, 0.17]) { const m = pose(groupe, new BoxGeometry(0.045, 2.5, 0.06), bois, E.x + x, 1.2, E.z - 0.22); m.rotation.x = -0.1 }
  for (let i = 0; i < 8; i++) pose(groupe, new CylinderGeometry(0.016, 0.016, 0.34, 8).rotateZ(Math.PI / 2), mat('planche', 1.6), E.x, 0.2 + i * 0.28, E.z - 0.12 - i * 0.028)
  const jour = new Mesh(new CylinderGeometry(0.28, 0.42, HAUT, 20, 1, true), new MeshBasicMaterial({ color: '#DFF1F7', transparent: true, opacity: 0.1, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }))
  jour.position.set(E.x, HAUT / 2, E.z)
  groupe.add(jour)

  // ─── La lanterne du plafond : la lumière de la pièce ───
  const L = new Vector3(0.35, 1.98, 0.1)
  pose(groupe, new CylinderGeometry(0.006, 0.006, 0.3, 5), fer, L.x, L.y + 0.22, L.z).castShadow = false
  pose(groupe, new CylinderGeometry(0.03, 0.09, 0.05, 12), fer, L.x, L.y + 0.08, L.z).castShadow = false
  const flamme = new Mesh(new SphereGeometry(0.055, 12, 10), new MeshBasicMaterial({ color: new Color('#FFE2A0') }))
  flamme.position.copy(L)
  groupe.add(flamme)
  const douce = new PointLight('#FFD9A0', 5.5, 8, 1.1)
  douce.position.copy(L).add(new Vector3(0, -0.12, 0.45))
  groupe.add(douce)

  let tourne = false, force = 0
  let don: { o: Group; t: number; de: Vector3; a: Vector3 } | null = null
  return {
    groupe, objets, ecrit: tableau, dehors: false,
    style: { matiere: 'craie', ecriture: 'imprimerie' },
    vues: { large: [0.55, 1.75, 4.1, -0.05, 0.85, -0.9, 40], choix: [0.15, 1.25, 1.75, 0.15, 0.82, -1.3, 40] },
    places: { entree: new Vector3(E.x, 0, E.z + 0.2), milieu: new Vector3(0.75, 0, 0.0), devant: new Vector3(-0.72, 0, -0.42), regard: ETABLI },
    donner(id, a) { const o = choses.get(id)!; don = { o, t: 0, de: o.position.clone(), a: o.parent!.worldToLocal(a.clone()) } },
    feter() { tourne = true },
    image(t, dt) {
      force = vers(force, tourne ? 1 : 0, dt, 0.9)
      plateau.rotation.y += dt * 1.1 * force
      ampoule.emissiveIntensity = 1.6 * force
      lampe.intensity = 3 * force
      halo.o.visible = force > 0.02
      halo.o.scale.setScalar(Math.max(0.01, force))
      for (const r of petites) r.m.rotation.z += dt * r.s * (0.25 + force)
      douce.intensity = 5.5 * (0.97 + 0.03 * Math.sin(t * 7.3))
      poissons.forEach((m, i) => {
        const sens = i % 2 ? -1 : 1, k = ((t * (0.11 + i * 0.03) + i * 0.37) % 1) * 2 - 1
        m.position.x = HUBLOT.x + sens * k * 0.42
        m.scale.x = sens
        m.visible = Math.hypot(m.position.x - HUBLOT.x, m.position.y - HUBLOT.y) < 0.25
        m.position.y = HUBLOT.y + 0.1 - i * 0.1 + Math.sin(t * 1.7 + i * 2) * 0.012
      })
      if (don) {
        don.t += dt
        const k = Math.min(1, don.t / 1.3), s = k * k * (3 - 2 * k)
        don.o.position.copy(don.de).lerp(don.a, s)
        don.o.position.y += Math.sin(s * Math.PI) * 0.25
        don.o.rotation.y += dt * 4
        don.o.scale.setScalar(k > 0.85 ? Math.max(0.01, (1 - k) / 0.15) : 1)
        if (k >= 1) { don.o.visible = false; don = null }
      }
    },
  }
}
