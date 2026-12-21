// Un décor PROVISOIRE fait de formes simples (boîtes, cylindres, toits), décrit dans un fichier de lieu
// (scene/<lieu>.lieu.json, « provisoire »). Il sert à brancher la navigation (src/navigation.ts) sur des lieux qui
// n'ont pas encore leur décor de l'atelier (la place, la rue, la boulangerie : lots H et I de la tournée). Quand le
// vrai décor arrive, on retire « provisoire » et on garde les touchables : ils ne dépendent pas du décor.
// Les pictogrammes (« picto ») sont dessinés sur une face, jamais de mot écrit.
import { BoxGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace } from 'three'

export interface Forme {
  id?: string
  forme: 'boite' | 'cylindre' | 'cone' | 'boule' | 'toit'
  /** le centre (m, repère du lieu) */
  c: [number, number, number]
  /** boîte, toit : largeur, hauteur, profondeur ; cylindre, cône : rayon, hauteur ; boule : rayon */
  t: number[]
  couleur: string
  lacet?: number
  /** un pictogramme dessiné sur la face avant (+z) et arrière d'une boîte (un bras de poteau, une enseigne) */
  picto?: string
}

function pictogramme(picto: string, l: number, h: number): Mesh {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = Math.max(64, Math.round((256 * h) / l))
  const g = c.getContext('2d')!
  g.fillStyle = '#F3E6C8'
  g.fillRect(0, 0, c.width, c.height)
  g.font = `${Math.round(c.height * 0.72)}px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(picto, c.width / 2, c.height * 0.54)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return new Mesh(new PlaneGeometry(l * 0.9, h * 0.8), new MeshStandardMaterial({ map: t, roughness: 0.9 }))
}

/** Monte les formes : le groupe, et chaque forme nommée par son `id`. */
export function monterProvisoire(formes: Forme[]): { groupe: Group; noms: Map<string, Mesh> } {
  const groupe = new Group()
  const noms = new Map<string, Mesh>()
  for (const f of formes) {
    const [a, b = a, c = a] = f.t
    const geo =
      f.forme === 'boite' ? new BoxGeometry(a, b, c)
      : f.forme === 'cylindre' ? new CylinderGeometry(a, a, b, 28)
      : f.forme === 'cone' ? new ConeGeometry(a, b, 24)
      : f.forme === 'boule' ? new SphereGeometry(a, 20, 14)
      : new ConeGeometry(Math.SQRT1_2, b, 4, 1).rotateY(Math.PI / 4).scale(a, 1, c)
    const m = new Mesh(geo, new MeshStandardMaterial({ color: f.couleur, roughness: 0.9 }))
    m.position.set(...f.c)
    m.rotation.y = f.lacet ?? 0
    m.castShadow = f.forme !== 'boite' || b > 0.05
    m.receiveShadow = true
    if (f.picto && f.forme === 'boite') {
      for (const s of [1, -1]) {
        const p = pictogramme(f.picto, a, b)
        p.position.z = (s * c) / 2 + s * 0.002
        if (s < 0) p.rotation.y = Math.PI
        m.add(p)
      }
    }
    groupe.add(m)
    if (f.id) noms.set(f.id, m)
  }
  return { groupe, noms }
}
