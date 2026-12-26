// Écrire un texte des fiches sur un objet : une plaque peinte au canvas, posée sur une étiquette vierge
// déclarée par l'atelier (o.etiquette, fiche.etiquettes). Aucun texte n'est écrit ici : il vient toujours
// des fiches de l'histoire. Né au deuxième besoin (les noms du casier de tri, puis la lettre violette).
import { CanvasTexture, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Vector3, type WebGLRenderer } from 'three'
import type { FicheObjet } from './tableau'
import type { MotEcrit } from './toucher-mot'

export type Etiquette = NonNullable<FicheObjet['etiquettes']>[number]

/** Les espaces qui ne se coupent pas en bout de ligne : après « et avant » ! ? : et ;. */
export const insecable = (texte: string): string => texte.replace(/« /g, '«\u00a0').replace(/ ([»!?:;])/g, '\u00a0$1')

/** Le texte sur une plaque de l × h mètres. `famille` : les autres mots parmi lesquels l'enfant choisit : tous écrits à la
 *  même taille (sinon un mot court, plus gros, se remarque avant d'être lu). `lignes` : jusqu'à combien de lignes il peut passer (1 : un nom). `effet` (lire de
 *  près, lot PE) : `craie`, un trait poudreux ; `grave`, un creux (le bord clair en bas, l'ombre en haut).
 *  `plein` : un nom à déchiffrer de loin sur une petite étiquette : l'encre en remplit la hauteur, le trait est plus gras.
 *  `haut` : la taille de l'écriture de celui qui écrit (du haut d'un « l » au bas d'un « p », en mètres), au plus ; sinon, la
 *  plus grande qui tient. */
export function plaque(renderer: WebGLRenderer, texte: string, police: string, l: number, h: number, encre: string, fond: string | null, lignes = 1, effet?: 'craie' | 'grave', famille: string[] = [], plein = false, haut = Infinity): Mesh {
  // Une longue ligne (plus de 30 cm) se lit de près sur presque tout l'écran : autant de finesse que plusieurs lignes.
  const px = lignes > 1 || l > 0.3 ? 1024 : 512, py = Math.round((px * h) / l)
  const c = document.createElement('canvas')
  c.width = px
  c.height = py
  const g = c.getContext('2d')!
  if (fond) {
    g.fillStyle = fond
    g.fillRect(0, 0, px, py)
  }
  g.fillStyle = encre
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  // L'effet : on écrit plusieurs fois le même texte, décalé (gravure) ou par touches légères (craie).
  const ecrire = (x: string, cx: number, cy: number) => {
    if (effet === 'grave') {
      const d = Math.max(1, py * 0.012)
      g.fillStyle = 'rgba(255,255,255,0.45)'
      g.fillText(x, cx + d * 0.6, cy + d)
      g.fillStyle = encre
      g.fillText(x, cx, cy)
    } else if (effet === 'craie') {
      g.fillStyle = encre
      for (let k = 0; k < 5; k++) {
        g.globalAlpha = 0.34
        g.fillText(x, cx + Math.sin(k * 2.1) * py * 0.006, cy + Math.cos(k * 1.7) * py * 0.006)
      }
      g.globalAlpha = 1
    } else g.fillText(x, cx, cy)
  }
  const bas = police === 'Andika' ? 0.54 : 0.5
  // La hauteur d'un mot (du haut d'un « l » au bas d'un « p »), pour savoir s'il se lit à l'écran (src/lisible.ts).
  let hautMot = 0
  // Où est chaque mot d'un texte à plusieurs lignes, pour le toucher (src/toucher-mot.ts).
  const places: MotEcrit[] = []
  const mesurer = () => { const m = g.measureText('lp'); hautMot = ((m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) * h) / py }
  // La plus grande police (px) permise par `haut`.
  const auPlus = () => {
    g.font = `100px '${police}'`
    const m = g.measureText('lp')
    return (100 * haut * py) / h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)
  }
  if (lignes <= 1) {
    let taille = Math.min(py * 0.78, auPlus())
    do {
      g.font = `${taille}px '${police}'`
      taille *= 0.94
    } while ([texte, ...famille].some((x) => g.measureText(x).width > px * 0.9))
    if (plein) {
      // L'encre de tous les mots de la famille, au plus grand dans l'étiquette (même taille, même ligne d'écriture).
      const mesures = () => [texte, ...famille].map((x) => g.measureText(x))
      const avant = mesures(), haut = Math.max(...avant.map((m) => m.actualBoundingBoxAscent)) + Math.max(...avant.map((m) => m.actualBoundingBoxDescent))
      const k = Math.min((py * 0.8) / haut, (px * 0.92) / Math.max(...avant.map((m) => m.width)))
      g.font = `${parseFloat(g.font) * k}px '${police}'`
      const m = mesures(), monte = Math.max(...m.map((x) => x.actualBoundingBoxAscent)), descend = Math.max(...m.map((x) => x.actualBoundingBoxDescent))
      mesurer()
      g.strokeStyle = encre
      g.lineWidth = py * 0.035
      g.lineJoin = 'round'
      const y = (py + monte - descend) / 2
      g.strokeText(texte, px / 2, y)
      g.fillText(texte, px / 2, y)
    } else {
      // Rien ne sort de la plaque : une capitale attachée monte bien plus haut que sa ligne (la boucle du « M » était coupée,
      // Jérémie, 23/12), un « g » descend, un trait déborde sur le côté. On mesure l'encre, on réduit s'il le faut, puis on
      // décale juste assez ; un mot qui tenait déjà ne bouge pas. Toute la famille garde la même taille et la même ligne.
      const mesureEncre = () => {
        const m = [texte, ...famille].map((x) => g.measureText(x)), pire = (f: (t: TextMetrics) => number) => Math.max(...m.map(f))
        return { haut: pire((t) => t.actualBoundingBoxAscent), bas: pire((t) => t.actualBoundingBoxDescent), gauche: pire((t) => t.actualBoundingBoxLeft), droite: pire((t) => t.actualBoundingBoxRight) }
      }
      const bord = py * 0.04, avant = mesureEncre()
      const k = Math.min(1, (py - 2 * bord) / (avant.haut + avant.bas), (px - 2 * bord) / (avant.gauche + avant.droite))
      if (k < 1) g.font = `${parseFloat(g.font) * k}px '${police}'`
      const e = mesureEncre()
      const caler = (x: number, avantLui: number, apres: number, long: number) => Math.min(Math.max(x, avantLui + bord), long - apres - bord)
      mesurer()
      ecrire(texte, caler(px / 2, e.gauche, e.droite, px), caler(py * bas, e.haut, e.bas, py))
    }
  } else {
    // Plusieurs lignes : la plus grande écriture où tous les mots tiennent, coupés entre deux mots. Un retour à la ligne
    // écrit dans la fiche est gardé (une liste : un élément par ligne, lignes plus serrées, numéros alignés à gauche).
    const paragraphes = insecable(texte).split('\n').map((x) => x.trim().split(/[ \t]+/))
    const inter = paragraphes.length > 1 ? 1.28 : 1.5
    // Les lignes ne se touchent jamais : le pas laisse passer la plus longue queue (« g ») au-dessus du plus haut trait (« l »,
    // « Ê ») de la ligne d'après. L'écriture attachée en demande bien plus que l'imprimerie (Jérémie, 22/12, le baromètre).
    let taille = Math.min(py * 0.6, auPlus()), rangs: string[] = [], pas = 0, monte = 0, descend = 0
    for (; taille > 6; taille *= 0.94) {
      g.font = `${taille}px '${police}'`
      rangs = []
      for (const mots of paragraphes) {
        let r = ''
        for (const m of mots) {
          const essai = r ? `${r} ${m}` : m
          if (g.measureText(essai).width > px * 0.92 && r) { rangs.push(r); r = m } else r = essai
        }
        rangs.push(r)
      }
      const encres = rangs.map((x) => g.measureText(x))
      pas = Math.max(taille * inter, ...encres.slice(1).map((m, i) => encres[i].actualBoundingBoxDescent + m.actualBoundingBoxAscent + taille * 0.08))
      monte = encres[0].actualBoundingBoxAscent
      descend = encres[encres.length - 1].actualBoundingBoxDescent
      const haut = Math.max(rangs.length * taille * inter, monte + (rangs.length - 1) * pas + descend)
      if (rangs.length <= lignes && haut <= py * 0.95 && rangs.every((x) => g.measureText(x).width <= px * 0.92)) break
    }
    mesurer()
    const y0 = (py - (monte + (rangs.length - 1) * pas + descend)) / 2 + monte   // l'encre au milieu de la plaque
    const numero = (x: string) => /^\d+\. /.test(x)
    const large = Math.max(0, ...rangs.filter(numero).map((x) => g.measureText(x).width))
    rangs.forEach((x, i) => {
      const cx = px / 2 - (numero(x) ? (large - g.measureText(x).width) / 2 : 0), debut = cx - g.measureText(x).width / 2
      ecrire(x, cx, y0 + i * pas)
      for (const m of x.matchAll(/\S+/g)) {
        const a = debut + g.measureText(x.slice(0, m.index)).width, b = debut + g.measureText(x.slice(0, m.index + m[0].length)).width
        places.push({ mot: m[0], x: (((a + b) / 2 - px / 2) * l) / px, y: ((py / 2 - y0 - i * pas) * h) / py, l: ((b - a) * l) / px, h: hautMot })
      }
    })
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = renderer.capabilities.getMaxAnisotropy()
  // emissiveMap : quand l'écriteau brille ou s'éclaire au survol, le papier s'éclaire, l'encre reste noire.
  const m = new Mesh(new PlaneGeometry(l, h), new MeshStandardMaterial({ map: t, emissiveMap: fond ? t : null, transparent: !fond, roughness: 0.9 }))
  m.userData.ecrit = { texte, haut: hautMot, clair: effet === 'craie' }
  m.userData.mots = places
  return m
}

/** Pose une plaque sur son étiquette (repère de l'objet), tournée selon la normale et le haut déclarés. */
export function poser(m: Mesh, e: Etiquette, ecart = 0.0006): Mesh {
  const n = new Vector3(...e.normale).normalize()
  const y = new Vector3(...(e.haut ?? [0, 1, 0])).normalize()
  const x = new Vector3().crossVectors(y, n)
  m.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, y, n))
  m.position.set(...e.centre).addScaledVector(n, ecart)
  return m
}
