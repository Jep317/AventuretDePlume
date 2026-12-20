// Contrôle de la piste pantin 2D, sur toute la durée de la scène, à 60 images par seconde.
// Usage : npx tsx outils/controle2d.ts [scene-a] [--detail]
//
// En 2D, deux dessins ne se « traversent » pas : ce qui se voit, c'est
//   - une chose dessinée devant une autre alors qu'elle est derrière dans la pièce (ordre faux) ;
//   - deux choses qui se recouvrent dans l'image alors qu'elles sont au même endroit de la pièce
//     (un corps dans un meuble, une main dans une table) : c'est la traversée de cette piste ;
//   - un ordre qui s'inverse d'une image à l'autre pendant que les deux dessins se recouvrent
//     (une « saute » de couche) ;
//   - une main qui n'arrive pas sur sa prise, un pied posé qui glisse, une patte trop tirée,
//     un bras dessiné plus court que lui-même, un morceau qui saute d'une image à l'autre ;
//   - une main ou un objet qui passe devant un œil.
// Un bras dessiné à moins de 80 % de sa longueur et un morceau qui bouge de plus de 6 cm en une
// image comptent comme des défauts (remarque de la revue du 20/12 : ils se voient).
// Deux lectures, comme pour la piste 3D : les seuils figés (plus de 1 cm pendant plus de 0,1 s)
// et la lecture stricte (plus de 3 mm, même sur une seule image).
import { readFileSync, writeFileSync } from 'node:fs'
import { Refus, type BancDef } from '../src/actions/monde'
import type { SceneDef } from '../src/actions/plan'
import { K, TROUPE_2D } from '../src/piste-2d/corps2d'
import { couches } from '../src/piste-2d/couches'
import { duCorps } from '../src/piste-2d/pantin'
import { planifier2, type Boite2, type Moment2, type Scene2 } from '../src/piste-2d/plan2d'

const FIGE = { profondeur: 0.01, duree: 0.1, ecart: 0.005, glisse: 0.005, etire: 0.03 }
const STRICT = { profondeur: 0.003 }
const IPS = 60
/** Déplacement d'une image à la suivante au-delà duquel un morceau « saute ». */
const SAUT = 0.06

/** Un rond de l'image, avec sa place dans la pièce. */
interface Rond { x: number; Y: number; r: number; y: number; z: number }
interface Chose {
  id: string
  couche: string
  qui: string
  genre: 'boite' | 'corps' | 'bras' | 'main' | 'pied' | 'objet'
  ronds: Rond[]
  boite?: Boite2
  /** Profondeur de dessin d'un point de l'image dans cette chose (0 s'il est dehors). */
  dans(X: number, Y: number): number
  z: number
  /** Pour une chose posée : la hauteur de son dessus dans la pièce. */
  haut?: number
}

const rondsDe = (pts: [number, number, number][], r: number, zs?: number[]): Rond[] => pts.map(([x, y, z], i) => ({ x, Y: y - K * z, r, y, z: zs ? zs[i] : z }))

function choses(sc: Scene2, m: Moment2): Chose[] {
  const out: Chose[] = []
  for (const b of sc.boites) {
    const Y0 = b.y0 - K * b.z1
    const Y1 = b.y1 - K * b.z0
    out.push({ id: b.id, couche: b.id, qui: b.meuble, genre: 'boite', ronds: [], boite: b, z: (b.z0 + b.z1) / 2, dans: (X, Y) => Math.max(0, Math.min(X - b.x0, b.x1 - X, Y - Y0, Y1 - Y)) })
  }
  for (const a of sc.acteurs) {
    const P = a.P
    const p = m.poses[a.id]
    const f = m.figures[a.id]
    // Le corps : des ronds le long du bord de l'œuf (un peu en dedans) et un au milieu.
    const pts: [number, number, number][] = []
    const r = 0.03
    for (let i = 0; i < 28; i++) {
      const an = (i / 28) * Math.PI * 2
      const [x, y] = duCorps(p, Math.cos(an) * (P.corps.rx - r), P.corps.cy + Math.sin(an) * (P.corps.ry - r))
      pts.push([x, y, p.z])
    }
    const c = Math.cos(p.roule)
    const s = Math.sin(p.roule)
    const dansCorps = (X: number, Y: number) => {
      const dx = X - p.x - p.pivot
      const dy = Y + K * p.z - p.leve
      const bx = dx * c - dy * s + p.pivot
      const by = (dx * s + dy * c) / p.ecrase - P.corps.cy
      const q = Math.hypot(bx / P.corps.rx, by / P.corps.ry)
      if (q >= 1) return 0
      const g = Math.hypot(bx / P.corps.rx ** 2, by / P.corps.ry ** 2) / Math.max(q, 1e-6)
      return (1 - q) / Math.max(g, 1e-6)
    }
    out.push({ id: `${a.id}.corps`, couche: `${a.id}.corps`, qui: a.id, genre: 'corps', ronds: rondsDe(pts, r), z: p.z, dans: dansCorps })
    for (const k of ['L', 'R'] as const) {
      const S = f.epaule[k]
      const C = f.coude[k]
      const H = f.paume[k]
      const zh = f.cible[k].z
      const zc = (p.z + zh) / 2
      const seg = (A: [number, number], B: [number, number], za: number, zb: number, r2: number, n: number, de = 0): Rond[] => {
        const o: Rond[] = []
        for (let i = de; i <= n; i++) {
          const u = i / n
          const z = za + (zb - za) * u
          const Y = A[1] + (B[1] - A[1]) * u
          o.push({ x: A[0] + (B[0] - A[0]) * u, Y, r: r2, y: Y + K * z, z })
        }
        return o
      }
      const hautR = seg(S, C, p.z, zc, 8 * P.u, 4, 2)
      const avantR = seg(C, H, zc, zh, 7 * P.u, 4)
      const cap = (X: number, Y: number, A: [number, number], B: [number, number], r2: number) => {
        const vx = B[0] - A[0]
        const vy = B[1] - A[1]
        const u = Math.max(0, Math.min(1, ((X - A[0]) * vx + (Y - A[1]) * vy) / Math.max(1e-9, vx * vx + vy * vy)))
        return Math.max(0, r2 - Math.hypot(X - A[0] - vx * u, Y - A[1] - vy * u))
      }
      out.push({ id: `${a.id}.bras${k}`, couche: `${a.id}.bras${k}`, qui: a.id, genre: 'bras', ronds: hautR, z: (p.z + zc) / 2, dans: (X, Y) => cap(X, Y, S, C, 8 * P.u) })
      out.push({ id: `${a.id}.avant${k}`, couche: `${a.id}.avant${k}`, qui: a.id, genre: 'bras', ronds: avantR, z: (zc + zh) / 2, dans: (X, Y) => cap(X, Y, C, H, 7 * P.u) })
      out.push({ id: `${a.id}.main${k}`, couche: `${a.id}.avant${k}`, qui: a.id, genre: 'main', ronds: [{ x: H[0], Y: H[1], r: P.main, y: H[1] + K * zh, z: zh }], z: zh, dans: (X, Y) => Math.max(0, P.main - Math.hypot(X - H[0], Y - H[1])) })
      const pied = k === 'L' ? p.piedL : p.piedR
      const Yp = pied.y + P.cheville - K * pied.z
      out.push({ id: `${a.id}.pied${k}`, couche: `${a.id}.corps`, qui: a.id, genre: 'pied', ronds: [{ x: pied.x, Y: Yp, r: P.pied.ry * 0.8, y: pied.y + P.cheville, z: pied.z }], z: pied.z, dans: (X, Y) => Math.max(0, P.pied.ry - Math.hypot(X - pied.x, Y - Yp)) })
    }
  }
  for (const [id, o] of Object.entries(m.objets)) {
    const def = sc.monde.objet(id).def
    const [w, h, pr] = def.taille
    const X0 = o.pos.x
    const Y0 = o.pos.y - K * o.pos.z
    const hx = def.forme === 'ronde' ? w / 2 : (w * Math.max(0.04, Math.abs(o.large))) / 2
    const hy = def.forme === 'ronde' ? w / 2 : def.prise === 'pince' ? (pr * (K + (1 - K) * o.dresse)) / 2 : (h + pr * K) / 2
    const r = Math.min(hx, hy, 0.02)
    const pts: Rond[] = []
    for (const [ax, ay] of [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0]] as const) pts.push({ x: X0 + ax * (hx - r), Y: Y0 + ay * (hy - r), r, y: o.pos.y + ay * (hy - r), z: o.pos.z })
    out.push({ id, couche: id, qui: o.porteur ?? id, genre: 'objet', ronds: pts, z: o.pos.z, haut: o.porteur || !o.sur ? undefined : o.pos.y + h / 2, dans: (X, Y) => (def.forme === 'ronde' ? Math.max(0, hx - Math.hypot(X - X0, Y - Y0)) : Math.max(0, Math.min(X - X0 + hx, X0 + hx - X, Y - Y0 + hy, Y0 + hy - Y))) })
  }
  return out
}

export interface Suivi { genre: string; a: string; b: string; t0: number; t1: number; pire: number; tPire: number; images: number }

export interface Rapport {
  images: number
  fige: Suivi[]
  strict: Suivi[]
  ecartMax: number
  ecartT: number
  horsPortee: number
  glisseMax: number
  glisseT: number
  etireMax: number
  courtMin: number
  courtT: number
  sautMax: number
  sautQuoi: string
}
const duree = (s: Suivi) => s.images / IPS
export const endroits = (l: Suivi[]) => new Set(l.map((s) => `${s.genre}|${s.a}|${s.b}`)).size

/** Contrôle une scène planifiée, image par image. */
export function controler(sc: Scene2): Rapport {
  const N = Math.round(sc.duree * IPS)
  const ouverts = new Map<string, Suivi>()
  const finis: Suivi[] = []
  const vus = new Set<string>()
  const note = (t: number, genre: string, a: string, b: string, d: number) => {
    const cle = `${genre}|${a}|${b}`
    vus.add(cle)
    const s = ouverts.get(cle)
    if (s) {
      if (s.t1 !== t) s.images++
      s.t1 = t
      if (d > s.pire) {
        s.pire = d
        s.tPire = t
      }
    } else ouverts.set(cle, { genre, a, b, t0: t, t1: t, pire: d, tPire: t, images: 1 })
  }
  let ecartMax = 0
  let ecartT = 0
  let horsPortee = 0
  let glisseMax = 0
  let glisseT = 0
  let etireMax = 0
  let courtMin = 1
  let courtT = 0
  let sautMax = 0
  let sautQuoi = ''
  const ancre: Record<string, { x: number; z: number } | null> = {}
  let avantRang: Record<string, number> = {}
  let avantPts: Record<string, [number, number]> = {}

  for (let i = 0; i <= N; i++) {
    const t = i / IPS
    const m = sc.at(t)
    const liste = couches(sc, m)
    const rang: Record<string, number> = {}
    liste.forEach((c, k) => (rang[c.id] = k))
    const ch = choses(sc, m)
    vus.clear()
    // Qui touche quoi de façon voulue : la main et l'objet qu'elle tient ou saisit.
    const contacts = new Set<string>()
    for (const k of m.prises) contacts.add(`${k.acteur}.main${k.main}|${k.objet}`).add(`${k.acteur}.avant${k.main}|${k.objet}`)
    for (const A of ch) {
      if (!A.ronds.length) continue
      for (const B of ch) {
        if (A === B || A.couche === B.couche) continue
        if (A.qui === B.qui && A.genre !== 'objet' && B.genre !== 'objet') continue
        // Ce qui se touche parce qu'on l'a voulu : la main et ce qu'elle saisit, l'objet et le meuble qui le porte.
        const voulu = contacts.has(`${A.id}|${B.id}`) || contacts.has(`${B.id}|${A.id}`) || (A.genre === 'objet' && !!B.boite && m.objets[A.id].sur === B.boite.meuble)
        for (const p of A.ronds) {
          const d = B.dans(p.x, p.Y)
          if (d <= 0) continue
          const prof = Math.min(d + p.r, 2 * p.r)
          if (prof < STRICT.profondeur) continue
          // Une saute de couche : l'ordre vient de changer alors que les deux dessins se recouvrent.
          if (i > 0 && avantRang[A.couche] !== undefined && avantRang[B.couche] !== undefined && rang[A.couche] > rang[B.couche] !== avantRang[A.couche] > avantRang[B.couche]) note(t, 'saute de couche', A.couche < B.couche ? A.couche : B.couche, A.couche < B.couche ? B.couche : A.couche, prof)
          if (voulu) continue
          // Ce que cache déjà une autre chose à cet endroit ne compte pas : on ne le voit pas.
          if (ch.some((C) => C !== A && C !== B && C.couche !== A.couche && rang[C.couche] > rang[B.couche] && rang[A.couche] > rang[C.couche] && C.dans(p.x, p.Y) > 0)) continue
          let devant: boolean | null
          const b = B.boite
          if (b && (A.genre === 'bras' || A.genre === 'main') && rang[A.couche] > rang[B.couche]) {
            // Un bras dessiné devant un meuble se lit sans contradiction s'il est vraiment devant,
            // ou s'il recouvre le dessus du meuble (on le voit alors posé ou tendu au-dessus).
            devant = p.z >= b.z1 - 0.01 || p.Y >= b.y1 - K * b.z1 - 0.012 ? true : p.y <= b.y0 + 0.012 || p.z <= b.z0 + 0.01 ? false : null
          } else if (b) {
            if (p.z >= b.z1 - 0.01) devant = true
            else if (p.z <= b.z0 + 0.01) devant = false
            else if (p.y >= b.y1 - 0.012) devant = true
            else if (p.y <= b.y0 + 0.012) devant = false
            else devant = null
          } else if (B.haut !== undefined && (A.genre === 'bras' || A.genre === 'main') && p.y >= B.haut - 0.003) {
            // Vue un peu d'en haut : ce qui est plus haut qu'une chose posée la cache là où les dessins se recouvrent.
            devant = true
          } else if (Math.abs(p.z - B.z) > 0.008) devant = p.z > B.z
          else devant = A.qui === B.qui ? rang[A.couche] > rang[B.couche] : null
          if (devant === null) note(t, 'traversée', A.id, B.id, prof)
          else if (devant !== rang[A.couche] > rang[B.couche]) note(t, 'ordre faux', A.id, B.id, prof)
        }
      }
    }
    // Une main ou un objet devant un œil.
    for (const a of sc.acteurs) {
      const p = m.poses[a.id]
      for (const sg of [-1, 1]) {
        const [ex, ey] = duCorps(p, sg * a.P.yeux.x, a.P.yeux.y)
        const eY = ey - K * p.z
        for (const A of ch) {
          if (A.genre !== 'main' && A.genre !== 'objet' && A.genre !== 'bras') continue
          if (rang[A.couche] < rang[`${a.id}.corps`]) continue
          for (const q of A.ronds) {
            const d = a.P.yeux.r * 0.85 + q.r - Math.hypot(q.x - ex, q.Y - eY)
            if (d > STRICT.profondeur) note(t, 'devant un œil', A.id, `${a.id}.œil`, d)
          }
        }
      }
    }
    // Les mains, les pieds, les segments.
    for (const k of m.prises) {
      if (k.tenu || !k.touche) continue
      const f = m.figures[k.acteur]
      const e = Math.hypot(f.paume[k.main][0] - k.point.x, f.paume[k.main][1] - (k.point.y - K * k.point.z))
      if (e > ecartMax) {
        ecartMax = e
        ecartT = t
      }
    }
    const pts: Record<string, [number, number]> = {}
    for (const a of sc.acteurs) {
      const f = m.figures[a.id]
      const p = m.poses[a.id]
      for (const k of ['L', 'R'] as const) {
        if (f.ecart[k] > 0.002) horsPortee = Math.max(horsPortee, f.ecart[k])
        etireMax = Math.max(etireMax, f.jambe[k] - 1)
        if (f.bras[k] < courtMin) {
          courtMin = f.bras[k]
          courtT = t
        }
        // Un bras dessiné nettement plus court que lui-même se voit : c'est un défaut, compté comme les autres.
        if (f.bras[k] < 0.8) note(t, 'bras raccourci', `${a.id}.bras${k}`, 'sa longueur', (1 - f.bras[k]) * a.P.bras[0])
        const pied = k === 'L' ? p.piedL : p.piedR
        const id = `${a.id}.pied${k}`
        if (pied.y < 1e-4 && !m.assis[a.id]) {
          const an = ancre[id]
          if (an) {
            const g = Math.hypot(pied.x - an.x, pied.z - an.z)
            if (g > glisseMax) {
              glisseMax = g
              glisseT = t
            }
          } else ancre[id] = { x: pied.x, z: pied.z }
        } else ancre[id] = null
        pts[`${a.id}.coude${k}`] = f.coude[k]
        pts[`${a.id}.paume${k}`] = f.paume[k]
        pts[`${a.id}.cheville${k}`] = f.cheville[k]
      }
      pts[`${a.id}.corps`] = f.centre
    }
    for (const [id, o] of Object.entries(m.objets)) pts[id] = [o.pos.x, o.pos.y - K * o.pos.z]
    if (i > 0) {
      for (const [id, q] of Object.entries(pts)) {
        const d = Math.hypot(q[0] - avantPts[id][0], q[1] - avantPts[id][1])
        if (d > sautMax) {
          sautMax = d
          sautQuoi = `${id} à ${t.toFixed(2)} s`
        }
        // Un morceau qui bouge de plus de 6 cm en une image (3,6 m/s) saute aux yeux.
        if (d > SAUT) note(t, 'saut', id, 'l\u2019image d\u2019avant', d)
      }
    }
    for (const [cle, s] of ouverts) {
      if (!vus.has(cle)) {
        finis.push(s)
        ouverts.delete(cle)
      }
    }
    avantPts = pts
    avantRang = rang
  }
  finis.push(...ouverts.values())

  const fige = finis.filter((s) => (s.genre === 'saut' || (s.genre !== 'saute de couche' && duree(s) > FIGE.duree)) && s.pire > FIGE.profondeur)
  const strict = finis.filter((s) => s.pire > STRICT.profondeur)
  return { images: N + 1, fige, strict, ecartMax, ecartT, horsPortee, glisseMax, glisseT, etireMax, courtMin, courtT, sautMax, sautQuoi }
}

function main(): void {
  const args = process.argv.slice(2)
  const detail = args.includes('--detail')
  const nomScene = args.find((a) => !a.startsWith('--')) ?? 'scene-a'
  const banc = JSON.parse(readFileSync(new URL('../commun/banc.json', import.meta.url), 'utf8')) as BancDef
  const scene = JSON.parse(readFileSync(new URL(`../commun/${nomScene}.json`, import.meta.url), 'utf8')) as SceneDef
  let sc: Scene2
  try {
    sc = planifier2(banc, scene, TROUPE_2D)
  } catch (e) {
    if (e instanceof Refus) {
      console.log('SCÈNE REFUSÉE :', e.message)
      return
    }
    throw e
  }
  const { images, fige, strict, ecartMax, ecartT, horsPortee, glisseMax, glisseT, etireMax, courtMin, courtT, sautMax, sautQuoi } = controler(sc)
  const cm = (v: number) => (v * 100).toFixed(1) + ' cm'
  console.log(`Piste pantin 2D, ${scene.nom} : ${sc.duree.toFixed(1)} s, ${images} images.`)
  console.log(`Seuils figés (plus de 1 cm, plus de 0,1 s) : ${fige.length} défauts en ${endroits(fige)} endroits.`)
  console.log(`Lecture stricte (plus de 3 mm, même une image) : ${strict.length} défauts en ${endroits(strict)} endroits.`)
  for (const g of ['traversée', 'ordre faux', 'saute de couche', 'devant un œil', 'bras raccourci', 'saut']) console.log(`  ${g} : ${strict.filter((s) => s.genre === g).length} (figés : ${fige.filter((s) => s.genre === g).length})`)
  console.log(`Main sur sa prise : écart le plus grand ${cm(ecartMax)} à ${ecartT.toFixed(2)} s (seuil ${cm(FIGE.ecart)}). Cible hors de portée : ${cm(horsPortee)}.`)
  console.log(`Pied posé qui glisse : ${cm(glisseMax)} à ${glisseT.toFixed(2)} s (seuil ${cm(FIGE.glisse)}).`)
  console.log(`Patte tirée au-delà de sa longueur : ${(Math.max(0, etireMax) * 100).toFixed(1)} % (seuil 3 %). Bras dessiné le plus court : ${(courtMin * 100).toFixed(0)} % de sa longueur à ${courtT.toFixed(2)} s.`)
  console.log(`Plus grand déplacement d'une image à l'autre : ${cm(sautMax)} (${sautQuoi}).`)
  if (detail) {
    const tri = [...strict].sort((x, y) => y.pire - x.pire)
    for (const s of tri) console.log(`  ${s.genre.padEnd(16)} ${s.a} × ${s.b} : ${cm(s.pire)} pendant ${duree(s).toFixed(2)} s (de ${s.t0.toFixed(2)} à ${s.t1.toFixed(2)} s, pire à ${s.tPire.toFixed(2)})`)
  }
  const sortie = args.find((a) => a.startsWith('--json='))
  if (sortie) writeFileSync(sortie.slice(7), JSON.stringify({ scene: scene.nom, duree: sc.duree, fige: { defauts: fige.length, endroits: endroits(fige) }, strict: { defauts: strict.length, endroits: endroits(strict), liste: strict }, ecartMax, horsPortee, glisseMax, etireMax, courtMin, sautMax, sautQuoi }, null, 1))
}
if (process.argv[1]?.endsWith('controle2d.ts')) main()
