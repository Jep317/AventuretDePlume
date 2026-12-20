// Le relevé de la piste 3D : tout ce qui est affiché, résumé en volumes simples.
//
// Les formes des personnages disent elles-mêmes quel volume elles occupent (voir kit.ts) ; on
// les relit ici telles qu'elles sont à l'écran, doigts et choses souples compris. Le format
// est le même pour toutes les pistes en volume : dix nombres par volume et par image.
import { Matrix4, Mesh, Object3D, Quaternion, Vector3 } from 'three'
import type { Character } from '../../../personnages-libres/src/characters'

export interface VolDesc {
  id: string
  /** À qui est ce volume : un personnage, un objet, un meuble. */
  qui: string
  /** La partie du corps qui le porte (ou « souple » pour ce qui pend). */
  partie: string
  genre: 'corps' | 'membre' | 'doigt' | 'souple' | 'objet' | 'meuble'
  /** e : œuf (centre, orientation, rayons) ; c : boudin (deux bouts, rayon) ; b : boîte ; y : cylindre debout. */
  k: 'e' | 'c' | 'b' | 'y'
  /** La couleur de la forme affichée (pour une piste qui rejoue ce relevé avec ses propres formes). */
  couleur?: number
}

export const LARGEUR = 10

type Ecrit = (out: Float32Array, o: number) => void

/** La couleur de la première forme affichée sous ce nœud. */
function couleurDe(o: Object3D): number | undefined {
  let c: number | undefined
  o.traverse((x) => {
    const m = (x as Mesh).material as { color?: { getHex(): number } } | undefined
    if (c === undefined && (x as Mesh).isMesh && m && m.color) c = m.color.getHex()
  })
  return c
}

const _p = new Vector3()
const _q = new Quaternion()
const _s = new Vector3()
const _a = new Vector3()
const _b = new Vector3()

export class Releve {
  readonly desc: VolDesc[] = []
  private readonly ecrits: Ecrit[] = []

  get taille(): number {
    return this.desc.length * LARGEUR
  }

  ecrire(out: Float32Array): void {
    for (let i = 0; i < this.ecrits.length; i++) this.ecrits[i](out, i * LARGEUR)
  }

  private add(d: VolDesc, f: Ecrit): void {
    this.desc.push(d)
    this.ecrits.push(f)
  }

  /** Tous les volumes d'un personnage : formes rigides, doigts, membres, choses souples. */
  personnage(qui: string, c: Character): void {
    const parts = new Map<Object3D, string>()
    for (const [nom, g] of Object.entries(c.parts)) if (nom !== 'root') parts.set(g, nom)
    c.root.updateMatrixWorld(true)
    let n = 0
    c.root.traverse((o) => {
      const v = o.userData.vol as { k: 'e' | 'c' | 'b'; r?: number | number[]; len?: number; h?: number[]; inset?: boolean } | undefined
      if (!v || !(o as Mesh).isMesh) return
      let partie = 'souple'
      for (let x: Object3D | null = o; x; x = x.parent) {
        const nom = parts.get(x)
        if (nom) {
          partie = nom
          break
        }
      }
      // Les tout petits détails posés sur une surface (boutons, coussinets) ne comptent pas.
      o.matrixWorld.decompose(_p, _q, _s)
      const main = partie.startsWith('hand')
      const gros = v.k === 'e' ? Math.max(...(v.r as number[]).map((r, i) => r * _s.getComponent(i))) : v.k === 'c' ? Math.max(v.r as number, (v.len ?? 0) / 2) : Math.max(...v.h!)
      if (!main && gros < 0.03) return
      if (main && gros < 0.012) return
      const genre: VolDesc['genre'] = partie === 'souple' ? 'souple' : main && v.k === 'c' ? 'doigt' : 'corps'
      const id = `${qui}.${partie}.${n++}`
      const couleur = couleurDe(o)
      if (v.k === 'e') {
        const r = v.r as number[]
        this.add({ id, qui, partie, genre, k: 'e', couleur }, (out, i) => {
          o.matrixWorld.decompose(_p, _q, _s)
          out.set([_p.x, _p.y, _p.z, _q.x, _q.y, _q.z, _q.w, r[0] * _s.x, r[1] * _s.y, r[2] * _s.z], i)
        })
      } else if (v.k === 'c') {
        const r = v.r as number
        const len = v.len ?? 0
        const y0 = v.inset ? Math.min(r, len / 2) : 0
        this.add({ id, qui, partie, genre, k: 'c', couleur }, (out, i) => {
          o.matrixWorld.decompose(_p, _q, _s)
          _a.set(0, y0, 0).applyMatrix4(o.matrixWorld)
          _b.set(0, len - y0, 0).applyMatrix4(o.matrixWorld)
          out.set([_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, r * (_s.x + _s.z) * 0.5, 0, 0, 0], i)
        })
      } else {
        const h = v.h!
        this.add({ id, qui, partie, genre, k: 'b', couleur }, (out, i) => {
          o.matrixWorld.decompose(_p, _q, _s)
          out.set([_p.x, _p.y, _p.z, _q.x, _q.y, _q.z, _q.w, h[0] * _s.x, h[1] * _s.y, h[2] * _s.z], i)
        })
      }
    })
    // Les bras et les jambes sont des manches souples : on relit le boudin qui les résume.
    const noms: Record<string, string> = { brasG: 'upperArmL', brasD: 'upperArmR', avantbrasG: 'foreArmL', avantbrasD: 'foreArmR', cuisseG: 'thighL', cuisseD: 'thighR', jambeG: 'shinL', jambeD: 'shinR' }
    c.volumes().forEach((vol, idx) => {
      const partie = noms[vol.n]
      if (!partie) return
      this.add({ id: `${qui}.${partie}.membre`, qui, partie, genre: 'membre', k: 'c', couleur: couleurDe(c.parts[partie as keyof typeof c.parts]) }, (out, i) => {
        const w = c.volumes()[idx]
        out.set([w.a.x, w.a.y, w.a.z, w.b.x, w.b.y, w.b.z, w.r, 0, 0, 0], i)
      })
    })
  }

  /** Une boîte ou une boule qui suit un objet affiché. */
  objet(qui: string, o: Object3D, taille: [number, number, number], rond: boolean): void {
    this.add({ id: qui, qui, partie: 'objet', genre: 'objet', k: rond ? 'e' : 'b', couleur: couleurDe(o) }, (out, i) => {
      o.updateMatrixWorld(true)
      o.matrixWorld.decompose(_p, _q, _s)
      out.set([_p.x, _p.y, _p.z, _q.x, _q.y, _q.z, _q.w, taille[0] / 2, taille[1] / 2, taille[2] / 2], i)
    })
  }

  /** Un volume fixe d'un meuble. */
  meuble(qui: string, n: number, m: Matrix4, boite: [number, number, number] | null, cylindre: [number, number] | null): void {
    m.decompose(_p, _q, _s)
    const fixe = boite
      ? [_p.x, _p.y, _p.z, _q.x, _q.y, _q.z, _q.w, boite[0] / 2, boite[1] / 2, boite[2] / 2]
      : [_p.x, _p.y, _p.z, cylindre![0], cylindre![1] / 2, 0, 0, 0, 0, 0]
    this.add({ id: `${qui}.${n}`, qui, partie: 'meuble', genre: 'meuble', k: boite ? 'b' : 'y' }, (out, i) => out.set(fixe, i))
  }
}
