// Le relevé : tout ce qui est en scène, résumé en volumes simples, dans le format commun du banc
// d'essai (prototypes/banc-essai/README.md) : dix nombres par volume et par image. Le contrôle
// commun (banc-essai/outils/controle.cjs) le lit tel quel.
import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Barnabe } from './barnabe'
import type { Scene } from './scene'

export interface VolDesc {
  id: string
  qui: string
  partie: string
  genre: 'corps' | 'membre' | 'doigt' | 'souple' | 'objet' | 'meuble'
  /** e : œuf (centre, orientation, rayons) ; c : boudin (deux bouts, rayon) ; b : boîte. */
  k: 'e' | 'c' | 'b'
  couleur?: number
}

export const LARGEUR = 10
const _m = new Matrix4()
const _p = new Vector3()
const _q = new Quaternion()
const _s = new Vector3()
const _a = new Vector3()

export class Releve {
  readonly desc: VolDesc[] = []
  private readonly ecrits: ((out: Float32Array | number[], o: number) => void)[] = []

  constructor(b: Barnabe, scene: Scene) {
    for (const x of b.volumes) {
      const v = x.v
      this.desc.push({ id: `barnabe.${v.partie}.${v.id}`, qui: 'barnabe', partie: v.partie, genre: v.genre, k: v.k, couleur: v.couleur })
      if (v.k === 'e') {
        const r = v.r as [number, number, number]
        this.ecrits.push((out, o) => {
          _m.multiplyMatrices(x.os.matrixWorld, x.local).decompose(_p, _q, _s)
          const w = [_p.x, _p.y, _p.z, _q.x, _q.y, _q.z, _q.w, r[0], r[1], r[2]]
          for (let i = 0; i < 10; i++) out[o + i] = w[i]
        })
      } else {
        const r = v.r as number
        this.ecrits.push((out, o) => {
          _p.copy(x.a).applyMatrix4(x.os.matrixWorld)
          _a.copy(x.b).applyMatrix4(x.os.matrixWorld)
          const w = [_p.x, _p.y, _p.z, _a.x, _a.y, _a.z, r, 0, 0, 0]
          for (let i = 0; i < 10; i++) out[o + i] = w[i]
        })
      }
    }
    const d = scene.def
    d.table.volumes.forEach((v, n) => {
      const fixe = [d.table.en[0] + v.centre[0], v.centre[1], d.table.en[1] + v.centre[2], 0, 0, 0, 1, v.boite[0] / 2, v.boite[1] / 2, v.boite[2] / 2]
      this.desc.push({ id: `table.${n}`, qui: 'table', partie: 'meuble', genre: 'meuble', k: 'b' })
      this.ecrits.push((out, o) => {
        for (let i = 0; i < 10; i++) out[o + i] = fixe[i]
      })
    })
    this.desc.push({ id: 'pomme', qui: 'pomme', partie: 'objet', genre: 'objet', k: 'e', couleur: 0xd9483b })
    this.ecrits.push((out, o) => {
      const p = scene.pomme.position
      const q = scene.pomme.tour
      const r = d.pomme.rayon
      const w = [p.x, p.y, p.z, q.x, q.y, q.z, q.w, r, r, r]
      for (let i = 0; i < 10; i++) out[o + i] = w[i]
    })
  }

  get taille(): number {
    return this.desc.length * LARGEUR
  }

  ecrire(out: Float32Array | number[]): void {
    for (let i = 0; i < this.ecrits.length; i++) this.ecrits[i](out, i * LARGEUR)
  }
}
