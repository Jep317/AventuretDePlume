// Écrire un texte des fiches sur un objet : une plaque peinte au canvas, posée sur une étiquette vierge
// déclarée par l'atelier (o.etiquette, fiche.etiquettes). Aucun texte n'est écrit ici : il vient toujours
// des fiches de l'histoire. Né au deuxième besoin (les noms du casier de tri, puis la lettre violette).
import { CanvasTexture, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Vector3, type WebGLRenderer } from 'three'
import type { FicheObjet } from './tableau'

type Etiquette = NonNullable<FicheObjet['etiquettes']>[number]

/** Le texte sur une plaque de l × h mètres. `lignes` : jusqu'à combien de lignes il peut passer (1 : un nom). */
export function plaque(renderer: WebGLRenderer, texte: string, police: string, l: number, h: number, encre: string, fond: string | null, lignes = 1): Mesh {
  const px = lignes > 1 ? 1024 : 512, py = Math.round((px * h) / l)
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
  const bas = police === 'Andika' ? 0.54 : 0.5
  if (lignes <= 1) {
    let taille = py * 0.78
    do {
      g.font = `${taille}px '${police}'`
      taille *= 0.94
    } while (g.measureText(texte).width > px * 0.9)
    g.fillText(texte, px / 2, py * bas)
  } else {
    // Plusieurs lignes : la plus grande écriture où tous les mots tiennent, coupés entre deux mots.
    const mots = texte.split(/\s+/)
    let taille = py * 0.6, rangs: string[] = []
    for (; taille > 6; taille *= 0.94) {
      g.font = `${taille}px '${police}'`
      rangs = []
      let r = ''
      for (const m of mots) {
        const essai = r ? `${r} ${m}` : m
        if (g.measureText(essai).width > px * 0.92 && r) { rangs.push(r); r = m } else r = essai
      }
      rangs.push(r)
      if (rangs.length <= lignes && rangs.length * taille * 1.5 <= py * 0.95 && rangs.every((x) => g.measureText(x).width <= px * 0.92)) break
    }
    const pas = taille * 1.5, y0 = py / 2 - ((rangs.length - 1) * pas) / 2
    rangs.forEach((x, i) => g.fillText(x, px / 2, y0 + i * pas + taille * (bas - 0.5)))
  }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = renderer.capabilities.getMaxAnisotropy()
  return new Mesh(new PlaneGeometry(l, h), new MeshStandardMaterial({ map: t, transparent: !fond, roughness: 0.9 }))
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
