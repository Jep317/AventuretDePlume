// Le monde du banc : ce que déclarent la pièce, les meubles et les objets.
//
// Rien ici ne dépend de la façon d'afficher. Un meuble dit où l'on s'assoit et quelle surface
// reçoit un objet ; un objet dit sa taille et comment on le tient. Les actions n'utilisent que
// ces déclarations : une scène ne contient donc aucune coordonnée.
import { Quaternion, Vector3 } from 'three'

export interface VolumeDef {
  boite?: [number, number, number]
  cylindre?: [number, number]
  centre: [number, number, number]
}

export interface AssiseDef {
  hauteur: number
  centre: [number, number]
  largeur: number
  profondeur: number
  /** Vers où regarde la personne assise, par rapport au meuble. */
  regarde: number
  /** Face avant du dossier, s'il y en a un (le dos s'y appuie). */
  fond?: number
}

export interface DessusDef {
  hauteur: number
  largeur: number
  profondeur: number
  /** De quel côté on s'approche (dans le repère du meuble). */
  abord: [number, number]
}

export interface MeubleDef {
  id: string
  genre: 'siege' | 'surface' | 'obstacle'
  en: [number, number]
  tourne: number
  volumes: VolumeDef[]
  appuis: { assise?: AssiseDef; dessus?: DessusDef; dossier?: { prise: [number, number, number]; axe: [number, number, number] } }
}

export type Prise = 'pince' | 'paume' | 'deux-mains'

export interface ObjetDef {
  id: string
  taille: [number, number, number]
  /** Une boîte, sauf mention contraire. */
  forme?: 'ronde'
  prise: Prise
  pose: { sur: string; en: [number, number] }
}

export interface BancDef {
  nom: string
  piece: { x0: number; x1: number; z0: number; z1: number }
  meubles: MeubleDef[]
  objets: ObjetDef[]
  lieux: Record<string, { en: [number, number]; tourne: number }>
}

/** Un rectangle au sol, tourné : l'emprise d'un meuble. */
export interface Emprise {
  id: string
  cx: number
  cz: number
  /** Demi-largeur et demi-profondeur, dans le repère tourné. */
  hx: number
  hz: number
  yaw: number
}

/** Une boîte dans la pièce (pour vérifier qu'une main ne traverse pas un meuble). */
export interface Boite {
  id: string
  c: Vector3
  h: Vector3
  yaw: number
}

/** Où est un objet pendant qu'on prépare la scène. */
export interface EtatObjet {
  def: ObjetDef
  pos: Vector3
  yaw: number
  sur: string | null
  porteur: string | null
}

const Y = new Vector3(0, 1, 0)

export class Refus extends Error {}

export class Monde {
  readonly meubles = new Map<string, MeubleDef>()
  readonly objets = new Map<string, EtatObjet>()

  constructor(readonly def: BancDef) {
    for (const m of def.meubles) this.meubles.set(m.id, m)
    for (const o of def.objets) {
      const e: EtatObjet = { def: o, pos: new Vector3(), yaw: 0, sur: null, porteur: null }
      this.objets.set(o.id, e)
      this.poser(e, o.pose.sur, o.pose.en[0], o.pose.en[1])
    }
  }

  meuble(id: string): MeubleDef {
    const m = this.meubles.get(id)
    if (!m) throw new Refus(`Le banc ne contient pas de meuble « ${id} ».`)
    return m
  }

  objet(id: string): EtatObjet {
    const o = this.objets.get(id)
    if (!o) throw new Refus(`Le banc ne contient pas d'objet « ${id} ».`)
    return o
  }

  /** Un point donné dans le repère d'un meuble, placé dans la pièce. */
  point(m: MeubleDef, x: number, y: number, z: number, out = new Vector3()): Vector3 {
    const c = Math.cos(m.tourne)
    const s = Math.sin(m.tourne)
    return out.set(m.en[0] + x * c + z * s, y, m.en[1] - x * s + z * c)
  }

  /** Pose un objet sur un meuble (repère du meuble) ou au sol (repère de la pièce). */
  poser(e: EtatObjet, sur: string, x: number, z: number): void {
    const h = e.def.taille[1]
    if (sur === 'sol') {
      e.pos.set(x, h / 2, z)
      e.yaw = 0
    } else {
      const m = this.meuble(sur)
      const d = m.appuis.dessus
      if (!d) throw new Refus(`On ne peut rien poser sur « ${sur} ».`)
      this.point(m, x, d.hauteur + h / 2, z, e.pos)
      e.yaw = m.tourne
    }
    e.sur = sur
    e.porteur = null
  }

  /** L'emprise au sol de chaque meuble, élargie de `marge`. */
  emprises(marge: number): Emprise[] {
    const out: Emprise[] = []
    for (const m of this.def.meubles) {
      let x0 = Infinity
      let x1 = -Infinity
      let z0 = Infinity
      let z1 = -Infinity
      for (const v of m.volumes) {
        const hx = v.boite ? v.boite[0] / 2 : v.cylindre![0]
        const hz = v.boite ? v.boite[2] / 2 : v.cylindre![0]
        x0 = Math.min(x0, v.centre[0] - hx)
        x1 = Math.max(x1, v.centre[0] + hx)
        z0 = Math.min(z0, v.centre[2] - hz)
        z1 = Math.max(z1, v.centre[2] + hz)
      }
      const c = this.point(m, (x0 + x1) / 2, 0, (z0 + z1) / 2)
      out.push({ id: m.id, cx: c.x, cz: c.z, hx: (x1 - x0) / 2 + marge, hz: (z1 - z0) / 2 + marge, yaw: m.tourne })
    }
    return out
  }

  /** Les volumes des meubles, dans la pièce (un cylindre est pris pour une boîte). */
  boites(): Boite[] {
    const out: Boite[] = []
    for (const m of this.def.meubles) {
      m.volumes.forEach((v, i) => {
        const h = v.boite ? new Vector3(v.boite[0] / 2, v.boite[1] / 2, v.boite[2] / 2) : new Vector3(v.cylindre![0], v.cylindre![1] / 2, v.cylindre![0])
        out.push({ id: `${m.id}.${i}`, c: this.point(m, v.centre[0], v.centre[1], v.centre[2]), h, yaw: m.tourne })
      })
    }
    return out
  }
}

const _p = new Vector3()
/** De combien une boule entre dans une boîte (0 si elle est dehors). */
export function dansBoite(b: Boite, p: Vector3, r: number): number {
  const c = Math.cos(b.yaw)
  const s = Math.sin(b.yaw)
  _p.copy(p).sub(b.c)
  const x = _p.x * c - _p.z * s
  const z = _p.x * s + _p.z * c
  const dx = Math.abs(x) - b.h.x
  const dy = Math.abs(_p.y) - b.h.y
  const dz = Math.abs(z) - b.h.z
  const out = Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0))
  const inside = Math.min(Math.max(dx, dy, dz), 0)
  return Math.max(0, r - (out + inside))
}

export const yawQuat = (yaw: number, out = new Quaternion()) => out.setFromAxisAngle(Y, yaw)
