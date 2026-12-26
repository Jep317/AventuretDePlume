// Le ciel du jour, commun à tous les tableaux de plein air (26/12, tour des graphismes : « le ciel est un bleu pâle uni partout »).
//
// Une demi-boule peinte une fois (un dégradé qui bleuit vers le haut, quelques nuages doux), centrée sur la caméra, dessinée
// derrière tout le reste. Aucune page n'a rien à faire : src/rendu.ts la pose, et elle se montre TOUTE SEULE quand le fond de la
// scène est le bleu du jour. Dès que le fond change (intérieur, soir, nuit, orage de src/meteo.ts, pénombre des grottes, écran
// d'attente), elle s'efface à mesure. L'horizon reste transparent : on y voit le fond et la brume de la page, qui gardent
// leurs couleurs. Coût : une image de 1024 × 512 et un objet dessiné, rien quand elle est cachée.
// `#ciel=non` dans l'adresse l'éteint (pour comparer).
import { BackSide, CanvasTexture, Color, Mesh, MeshBasicMaterial, RepeatWrapping, SphereGeometry, SRGBColorSpace, type PerspectiveCamera, type Scene } from 'three'

/** Le bleu du jour des pages (`monde.background`) ; les variantes proches (#C6E2F2, #BFDDF1, #BFE0EE) comptent aussi. */
export const JOUR = '#CFE7F3'
const ZENITH = [111, 180, 232]
/** L'image fait le tour en quatre fois (90° de large) : assez fine sans peser, et la vue n'en montre jamais deux à la fois. */
const TOURS = 4
const L = 1024, H = 512
/** Les nuages : [place sur le tour (0 à 1), hauteur sur l'horizon en degrés, taille]. */
const NUAGES: [number, number, number][] = [[0.08, 17, 1.0], [0.31, 26, 0.7], [0.52, 12, 0.85], [0.74, 21, 1.15], [0.93, 9, 0.6]]
const BOULES: [number, number, number][] = [[0, 0, 30], [34, 5, 25], [-33, 7, 23], [13, -15, 24], [-12, -10, 20], [62, 11, 16], [-60, 12, 14]]

/** De combien le fond est le bleu du jour : 1 tout près, 0 dès qu'il s'en éloigne (écart mesuré sur les couleurs à l'écran). */
export function partDeJour(fond: unknown): number {
  const c = fond as Color | null
  if (!c?.isColor) return 0
  _c.copy(c).convertLinearToSRGB()
  const e = Math.hypot(_c.r - _jour.r, _c.g - _jour.g, _c.b - _jour.b)
  const t = Math.min(1, Math.max(0, (0.17 - e) / 0.08))          // plein jusqu'à 0,09 ; plus rien à 0,17
  return t * t * (3 - 2 * t)
}
const _c = new Color(), _jour = new Color(JOUR).convertLinearToSRGB()

function peindre(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = L
  c.height = H
  const g = c.getContext('2d')!
  const y = (degres: number): number => H * (1 - degres / 90)          // en haut de l'image : le zénith ; en bas : l'horizon
  const bleu = (a: number): string => `rgba(${ZENITH.join()},${a})`
  const d = g.createLinearGradient(0, y(45), 0, H)
  d.addColorStop(0, bleu(0.92))
  d.addColorStop(0.45, bleu(0.6))
  d.addColorStop(0.8, bleu(0.2))
  d.addColorStop(1, bleu(0))
  g.fillStyle = d
  g.fillRect(0, 0, L, H)
  for (const [tour, degres, taille] of NUAGES) {
    // Une image qui se répète : un nuage qui dépasse d'un bord est repeint de l'autre côté.
    for (const dx of [-L, 0, L]) {
      for (const [bx, by, r] of BOULES) {
        const x = tour * L + dx + bx * taille * 1.5, yy = y(degres) + by * taille * 0.55, rr = r * taille
        g.save()
        g.translate(x, yy)
        g.scale(1.5, 0.62)          // 90° sur 1024 points en large, 90° sur 512 en haut : on compense, et on aplatit un peu
        const q = g.createRadialGradient(0, 0, 0, 0, 0, rr)
        q.addColorStop(0, 'rgba(255,255,255,0.96)')
        q.addColorStop(0.65, 'rgba(255,255,255,0.82)')
        q.addColorStop(1, 'rgba(255,255,255,0)')
        g.fillStyle = q
        g.beginPath()
        g.arc(0, 0, rr, 0, Math.PI * 2)
        g.fill()
        g.restore()
      }
    }
  }
  return c
}

/** Pose le ciel dans la scène. Rend ce qu'il faut appeler à chaque image (`t` en millisecondes). */
export function poserCiel(monde: Scene, camera: PerspectiveCamera): (t: number) => void {
  if (new URLSearchParams(location.hash.slice(1)).get('ciel') === 'non') return () => {}
  let ciel: Mesh<SphereGeometry, MeshBasicMaterial> | null = null
  const creer = (): Mesh<SphereGeometry, MeshBasicMaterial> => {
    const carte = new CanvasTexture(peindre())
    carte.wrapS = RepeatWrapping
    carte.repeat.x = TOURS
    carte.colorSpace = SRGBColorSpace
    const m = new Mesh(new SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), new MeshBasicMaterial({ map: carte, side: BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false }))
    m.name = 'ciel du jour'
    m.renderOrder = -11          // avant le ciel couvert de la météo (-10), qui le recouvre
    m.frustumCulled = false
    m.castShadow = m.receiveShadow = false
    monde.add(m)
    return m
  }
  return (t) => {
    const part = partDeJour(monde.background)
    if (part < 0.01) { if (ciel) ciel.visible = false; return }
    ciel ??= creer()          // peint à la première image de plein jour : une page d'intérieur ne paie rien
    if (ciel.parent && ciel.parent !== monde) monde.add(ciel)          // un lieu en cours de montage (littoral-monde, hutte-monde) l'avait pris dans son groupe
    ciel.visible = true
    ciel.material.opacity = part
    ciel.position.copy(camera.position)
    ciel.scale.setScalar(camera.far * 0.88)
    ciel.material.map!.offset.x = (t / 1000) * 0.0025          // les nuages dérivent : un tour d'image en près de sept minutes
  }
}
