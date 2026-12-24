// La passerelle de rondins (atelier/objets/murmures_rondins.py), posée là où un sentier passe un ruisseau : commune à la
// forêt des Murmures et à la halte (24/12, Jérémie : « il passe à travers le pont »). Elle s'appuie sur ses deux rives,
// penchée si l'une est plus haute, et l'on marche SUR ses planches : `sol` du lieu passe par `surRondins`.

/** Où : le milieu, et le sens de la marche (un angle autour de y : l'axe x de l'objet, comme `lacet` des décors). */
export interface Rondins { x: number; z: number; lacet: number }
export interface RondinsPoses extends Rondins { y: number; pente: number }
/** La demi-longueur, la demi-largeur où l'on marche, le dessus des planches (fiche de l'objet). */
const L = 1.6, W = 0.6, DESSUS = 0.17
/** Au bout des rondins, le pied quitte les planches pour la rive en douceur (m). */
const BOUT = 0.45

/** Pose la passerelle entre ses rives : le haut des planches affleure (à 6 cm) le terrain juste après chaque bout. */
export function poserRondins(p: Rondins, hauteur: (x: number, z: number) => number): RondinsPoses {
  const c = Math.cos(p.lacet), s = -Math.sin(p.lacet), D = L + 0.2
  const a = hauteur(p.x - c * D, p.z - s * D), b = hauteur(p.x + c * D, p.z + s * D)
  return { ...p, y: (a + b) / 2 + 0.06 - DESSUS, pente: Math.atan2(b - a, 2 * D) }
}
/** Trop près de la passerelle pour un rocher de rayon `r` : il entrerait dans les planches. */
export function genePlanches(p: Rondins, x: number, z: number, r: number): boolean {
  const c = Math.cos(p.lacet), s = -Math.sin(p.lacet)
  return Math.abs((x - p.x) * c + (z - p.z) * s) < L + BOUT + r && Math.abs(-(x - p.x) * s + (z - p.z) * c) < W + r * 1.4
}
/** La hauteur où l'on pose le pied : les planches si l'on est dessus, sinon le terrain `y`. */
export function surRondins(ponts: RondinsPoses[], x: number, z: number, y: number): number {
  for (const p of ponts) {
    const c = Math.cos(p.lacet), s = -Math.sin(p.lacet)
    const u = (x - p.x) * c + (z - p.z) * s, v = Math.abs(-(x - p.x) * s + (z - p.z) * c)
    if (v > W || Math.abs(u) > L + BOUT) continue
    const planches = p.y + DESSUS / Math.cos(p.pente) + Math.max(-L, Math.min(L, u)) * Math.tan(p.pente)
    const k = Math.max(0, (Math.abs(u) - L) / BOUT)
    return Math.max(y, planches * (1 - k) + y * k)
  }
  return y
}
