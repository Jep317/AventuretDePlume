// Le mur de cartes postales de Barnabé et son présentoir (jeu annexe 18), dans la poste : un liège au mur, les dernières
// cartes de Plume, et sous chacune la réponse de son ami. Des formes simples, comme l'album (src/album-objet.ts).
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, type Texture } from 'three'
import { GARDEES, URL_IMAGE, type Carte } from './carte-postale'
import type { Ami, Image } from './carte-postale.textes'

const L = 0.25, H = 0.175, PAS = 0.29
/** La couleur du papier de chacun, pour reconnaître sa réponse au mur. */
const PAPIER: Record<Ami, string> = { pistache: '#BFE3B4', roussette: '#F6C9A0', boulon: '#C9D6DE', rubis: '#F3B7B0', gribouille: '#B9DCE8', caramel: '#EAD2A8', paillette: '#F7DCE8' }
const mat = (color: string) => new MeshStandardMaterial({ color, roughness: 0.9 })
const boite = (l: number, h: number, p: number, m: MeshStandardMaterial, x = 0, y = 0, z = 0) => { const o = new Mesh(new BoxGeometry(l, h, p), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }
const images = new Map<Image, Texture>()
function image(i: Image): Texture {
  let t = images.get(i)
  if (!t) {
    t = new TextureLoader().load(URL_IMAGE[i])
    t.colorSpace = SRGBColorSpace
    // Les images sont très larges (1100 × 510) : on en garde le milieu.
    const garde = ((L / H) * 510) / 1100
    t.repeat.set(garde, 1)
    t.offset.set((1 - garde) / 2, 0)
    images.set(i, t)
  }
  return t
}
/** Une carte : l'image devant, un bord blanc ; face à +z, son milieu en 0. */
export function carteObjet(i: Image): Group {
  const g = new Group(), dessin = boite(L - 0.018, H - 0.018, 0.002, new MeshStandardMaterial({ map: image(i), roughness: 0.75 }), 0, 0, 0.0025)
  g.add(boite(L, H, 0.004, mat('#FFFDF6')), dessin)
  return g
}
/** La réponse d'un ami : son papier, des lignes d'écriture qu'on ne lit pas de loin, un cœur de cire. */
export function reponseObjet(a: Ami): Group {
  const g = new Group(), encre = mat('#6B5A4A')
  g.add(boite(0.17, 0.115, 0.004, mat(PAPIER[a])))
  for (const [k, l] of [0.12, 0.13, 0.08].entries()) g.add(boite(l, 0.007, 0.001, encre, (l - 0.13) / 2, 0.032 - k * 0.026, 0.0026))
  const cire = new Mesh(new SphereGeometry(0.012, 12, 8), mat('#C4453F'))
  cire.scale.z = 0.4
  cire.position.set(0.055, -0.034, 0.003)
  g.add(cire)
  return g
}

/** Le liège, au mur (le mur est en z = 0, le liège vers +z). `ranger` le remplit ; `place` : où va la dernière carte. */
export function murDeCartes(): { groupe: Group; ranger(cartes: readonly Carte[]): void; place(cartes: readonly Carte[], reponse: boolean): Vector3; objetDe(cartes: readonly Carte[], reponse: boolean): Group | null } {
  const groupe = new Group(), bois = mat('#7A4E2C'), l = GARDEES * PAS + 0.06, h = 0.44
  groupe.name = 'mur-cartes'
  groupe.add(boite(l, h, 0.012, mat('#C99B62'), 0, 0, 0.008))
  for (const s of [-1, 1]) groupe.add(boite(l + 0.05, 0.028, 0.026, bois, 0, (s * h) / 2, 0.013), boite(0.028, h + 0.028, 0.026, bois, (s * (l + 0.022)) / 2, 0, 0.013))
  const tas = new Group()
  groupe.add(tas)
  const ou = (k: number, reponse: boolean) => new Vector3((k - (GARDEES - 1) / 2) * PAS + (reponse ? 0.02 : 0), reponse ? -0.125 : 0.085, reponse ? 0.026 : 0.019)
  let poses: { carte: Group; reponse: Group | null }[] = []
  const rang = (cartes: readonly Carte[]) => Math.min(cartes.length, GARDEES) - 1
  return {
    groupe,
    ranger(cartes) {
      tas.clear()
      poses = cartes.slice(-GARDEES).map((c, k) => {
        const carte = carteObjet(c.image), reponse = c.recu ? reponseObjet(c.a) : null
        for (const [o, r] of [[carte, false], [reponse, true]] as const) {
          if (!o) continue
          o.position.copy(ou(k, r))
          o.rotation.z = (r ? -1 : 1) * [0.05, -0.04, 0.03][k]
          const punaise = new Mesh(new SphereGeometry(0.009, 10, 8), mat(r ? '#3F78B5' : '#C8403B'))
          punaise.position.set(0, r ? 0.046 : H / 2 - 0.014, 0.008)
          o.add(punaise)
          tas.add(o)
        }
        return { carte, reponse }
      })
    },
    place: (cartes, reponse) => ou(rang(cartes), reponse),
    objetDe: (cartes, reponse) => { const p = poses[rang(cartes)]; return (reponse ? p?.reponse : p?.carte) ?? null },
  }
}
/** Le petit présentoir du comptoir : quatre cartes debout dans deux crans de bois. */
export function presentoir(): Group {
  const g = new Group(), bois = mat('#8A5D36')
  g.name = 'cartes'
  for (const [k, i] of (['poste', 'ponton', 'phare', 'village'] as const).entries()) {
    const c = carteObjet(i), rang = k >> 1
    c.scale.setScalar(0.62)
    c.position.set((k % 2 ? 1 : -1) * 0.083, 0.085 + rang * 0.055, 0.03 - rang * 0.05)
    c.rotation.x = -0.2
    g.add(c)
  }
  g.add(boite(0.34, 0.03, 0.03, bois, 0, 0.02, 0.055), boite(0.34, 0.085, 0.03, bois, 0, 0.043, 0.0), boite(0.34, 0.012, 0.13, bois, 0, 0.006, 0.01))
  return g
}
