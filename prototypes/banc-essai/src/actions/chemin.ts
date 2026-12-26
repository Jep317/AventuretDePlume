// Trouver son chemin entre les meubles.
//
// Chaque meuble occupe un rectangle au sol, élargi du rayon du personnage. Le chemin le plus
// court passe par les coins de ces rectangles : c'est une règle, pas un trajet écrit à la main.
import { Refus, type Emprise, type Monde } from './monde'

type P2 = [number, number]

function local(e: Emprise, p: P2): P2 {
  const c = Math.cos(e.yaw)
  const s = Math.sin(e.yaw)
  const x = p[0] - e.cx
  const z = p[1] - e.cz
  return [x * c - z * s, x * s + z * c]
}

function monde2(e: Emprise, p: P2): P2 {
  const c = Math.cos(e.yaw)
  const s = Math.sin(e.yaw)
  return [e.cx + p[0] * c + p[1] * s, e.cz - p[0] * s + p[1] * c]
}

const dedans = (e: Emprise, p: P2, retrait = 0) => {
  const l = local(e, p)
  return Math.abs(l[0]) < e.hx - retrait && Math.abs(l[1]) < e.hz - retrait
}

/** Le segment a-b traverse-t-il le rectangle (un peu rétréci) ? */
function coupe(e: Emprise, a: P2, b: P2, retrait = 0.004): boolean {
  const la = local(e, a)
  const lb = local(e, b)
  let t0 = 0
  let t1 = 1
  const d = [lb[0] - la[0], lb[1] - la[1]]
  const h = [e.hx - retrait, e.hz - retrait]
  for (let i = 0; i < 2; i++) {
    if (Math.abs(d[i]) < 1e-9) {
      if (Math.abs(la[i]) >= h[i]) return false
    } else {
      let u0 = (-h[i] - la[i]) / d[i]
      let u1 = (h[i] - la[i]) / d[i]
      if (u0 > u1) [u0, u1] = [u1, u0]
      t0 = Math.max(t0, u0)
      t1 = Math.min(t1, u1)
      if (t0 >= t1) return false
    }
  }
  return true
}

/** Sort un point d'un rectangle par son bord le plus proche. */
function sortie(e: Emprise, p: P2): P2 {
  const l = local(e, p)
  const dx = e.hx - Math.abs(l[0])
  const dz = e.hz - Math.abs(l[1])
  if (dx < dz) return monde2(e, [Math.sign(l[0] || 1) * (e.hx + 0.01), l[1]])
  return monde2(e, [l[0], Math.sign(l[1] || 1) * (e.hz + 0.01)])
}

export interface Rond {
  x: number
  z: number
  r: number
}

/**
 * Le chemin au sol de `de` à `vers` pour un personnage de rayon `rayon`, en contournant les
 * meubles et les autres personnages. Rend les points de passage (départ et arrivée compris).
 */
export function chemin(monde: Monde, rayon: number, de: P2, vers: P2, autres: Rond[] = []): P2[] {
  const emp = monde.emprises(rayon + 0.06)
  for (const o of autres) emp.push({ id: 'personnage', cx: o.x, cz: o.z, hx: o.r + rayon + 0.04, hz: o.r + rayon + 0.04, yaw: 0 })
  const piece = monde.def.piece
  const dansPiece = (p: P2) => p[0] > piece.x0 + rayon && p[0] < piece.x1 - rayon && p[1] > piece.z0 + rayon && p[1] < piece.z1 - rayon

  // Un départ ou une arrivée collés à un meuble (devant un siège, contre une table) : on en sort d'abord.
  const tete: P2[] = [de]
  const queue: P2[] = [vers]
  let a = de
  let b = vers
  for (const e of emp) {
    if (dedans(e, a)) {
      a = sortie(e, a)
      tete.push(a)
    }
    if (dedans(e, b)) {
      b = sortie(e, b)
      queue.unshift(b)
    }
  }

  const noeuds: P2[] = [a, b]
  for (const e of emp) {
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = monde2(e, [sx * (e.hx + 0.02), sz * (e.hz + 0.02)])
      if (!dansPiece(p)) continue
      if (emp.some((o) => o !== e && dedans(o, p))) continue
      noeuds.push(p)
    }
  }
  const libre = (p: P2, q: P2) => !emp.some((e) => coupe(e, p, q))
  const n = noeuds.length
  const dist = new Array<number>(n).fill(Infinity)
  const prev = new Array<number>(n).fill(-1)
  const vu = new Array<boolean>(n).fill(false)
  dist[0] = 0
  for (;;) {
    let i = -1
    for (let k = 0; k < n; k++) if (!vu[k] && (i < 0 || dist[k] < dist[i])) i = k
    if (i < 0 || dist[i] === Infinity) break
    vu[i] = true
    if (i === 1) break
    for (let k = 0; k < n; k++) {
      if (vu[k] || !libre(noeuds[i], noeuds[k])) continue
      const d = dist[i] + Math.hypot(noeuds[k][0] - noeuds[i][0], noeuds[k][1] - noeuds[i][1])
      if (d < dist[k]) {
        dist[k] = d
        prev[k] = i
      }
    }
  }
  if (dist[1] === Infinity) throw new Refus('Aucun chemin ne mène à cet endroit sans traverser un meuble.')
  const milieu: P2[] = []
  for (let i = 1; i >= 0; i = prev[i]) milieu.unshift(noeuds[i])
  const tous = [...tete.slice(0, -1), ...milieu, ...queue.slice(1)]
  // Retire les points confondus.
  return tous.filter((p, i) => i === 0 || Math.hypot(p[0] - tous[i - 1][0], p[1] - tous[i - 1][1]) > 0.02)
}

export function longueur(pts: P2[]): number {
  let d = 0
  for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  return d
}
