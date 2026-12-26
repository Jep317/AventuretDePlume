// Le plan de la maison de Barnabé : où sont les meubles et les points d'appui.
// La pièce et la mise en scène lisent les mêmes mesures : un personnage ne touche que
// des endroits que le décor a déclarés ici.
import { Vector3 } from 'three'

export const ROOM = { x0: -3.1, x1: 3.1, zBack: -2.5, zFront: 2.8, height: 2.7 }

export const BED = {
  x0: -2.85, x1: -1.05, z0: -2.4, z1: -1.3,
  /** Dessus du matelas. */
  top: 0.3,
  /** Barnabé est couché le long du lit, la tête vers le mur de gauche, un peu vers le bord. */
  lieZ: -1.74,
  lieHipX: -1.88,
  /** Assis au bord du lit. */
  edgeZ: -1.36,
}

export const SLIPPERS = { z: -1.05, xL: -1.775, xR: -1.985 }

export const DOOR = { x0: -0.55, x1: 0.35, height: 1.78, z: ROOM.zBack }

export const BROOM = {
  length: 1.15,
  /** Posé contre le mur du fond : la tête au sol, le haut du manche contre le mur. */
  restHead: new Vector3(0.62, 0, -2.18),
  restTop: new Vector3(0.62, 0, -2.46),
}

/** Le bureau : son repère regarde là où regarde Barnabé quand il est assis. */
export const DESK = {
  origin: new Vector3(2.02, 0, -0.98),
  yaw: -1.134,
  top: 0.55,
  /** Centre du plateau, devant le personnage assis. */
  topZ: 0.44,
  topW: 1.02,
  topD: 0.52,
  seat: 0.27,
  /** Recul de la chaise quand elle est tirée. */
  pulled: -0.36,
  paper: new Vector3(0.0, 0, 0.31),
  pot: new Vector3(-0.34, 0, 0.36),
}

/** Un point du repère du bureau, placé dans la pièce. */
export function deskPoint(x: number, y: number, z: number, out = new Vector3()): Vector3 {
  const c = Math.cos(DESK.yaw)
  const s = Math.sin(DESK.yaw)
  return out.set(DESK.origin.x + x * c + z * s, y, DESK.origin.z - x * s + z * c)
}

/** Là où Barnabé et Plume se retrouvent. */
export const MEET = {
  barnabe: new Vector3(0.5, 0, 0.2),
  plume: new Vector3(-0.28, 0, 0.3),
}
