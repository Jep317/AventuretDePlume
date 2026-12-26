// L'ordre dans lequel on dessine : ce qui est loin d'abord, ce qui est près ensuite.
//
// En 2D rien ne peut se traverser, mais une chose peut passer devant une autre alors qu'elle
// devrait être derrière. L'ordre n'est donc jamais écrit dans une scène : il se déduit ici de la
// profondeur de chaque chose dans la pièce. Un bras se dessine devant son corps ; s'il s'avance
// au-dessus d'un meuble, il passe aussi devant ce meuble. Un objet posé passe devant ce qui le
// porte ; un objet tenu suit la main qui le tient.
import type { Cote } from './corps2d'
import type { Boite2, Moment2, Scene2 } from './plan2d'

export interface Couche {
  id: string
  cle: number
  genre: 'boite' | 'objet' | 'corps' | 'bras' | 'avant'
  acteur?: string
  cote?: Cote
  boite?: Boite2
  objet?: string
}

const cleBoite = (b: Boite2) => (b.z0 + b.z1) / 2

export function couches(sc: Scene2, m: Moment2): Couche[] {
  const out: Couche[] = []
  for (const b of sc.boites) out.push({ id: b.id, cle: cleBoite(b), genre: 'boite', boite: b })
  const bras: Record<string, number> = {}
  const haut_: Record<string, number> = {}
  for (const a of sc.acteurs) {
    const p = m.poses[a.id]
    const f = m.figures[a.id]
    out.push({ id: `${a.id}.corps`, cle: p.z, genre: 'corps', acteur: a.id })
    for (const k of ['L', 'R'] as const) {
      const c = f.cible[k]
      let cle = Math.max(p.z, c.z) + 0.004 + (k === 'R' ? 0.0002 : 0)
      const r = a.P.main
      const sur = k === 'L' ? p.surL : p.surR
      for (const b of sc.boites) {
        // La main s'est avancée au-dessus d'un meuble : tout le bras passe devant son plateau.
        const plateau = sur === b.meuble && b.y1 >= Math.max(...sc.boites.filter((q) => q.meuble === sur).map((q) => q.y1)) - 0.01
        if (plateau || (c.x > b.x0 - r && c.x < b.x1 + r && c.z > b.z0 - 0.02 && c.z < b.z1 + 0.02 && c.y > b.y1 - 0.03)) cle = Math.max(cle, cleBoite(b) + 0.006)
      }
      haut_[`${a.id}.${k}`] = cle
      bras[`${a.id}.${k}`] = cle + 0.002
    }
  }
  const objets: Record<string, number> = {}
  for (const [id, o] of Object.entries(m.objets)) {
    let cle = o.porteur ? -Infinity : o.pos.z
    if (!o.porteur && o.sur) {
      for (const b of sc.boites) if (b.meuble === o.sur && o.pos.x > b.x0 && o.pos.x < b.x1 && o.pos.z > b.z0 && o.pos.z < b.z1) cle = Math.max(cle, cleBoite(b) + 0.003)
    }
    objets[id] = cle
  }
  // Vue un peu d'en haut : une main avancée au-dessus d'un meuble, plus haute qu'une chose posée
  // dessus, cache cette chose là où leurs dessins se recouvrent (une lettre à plat, par exemple).
  for (const a of sc.acteurs) {
    for (const k of ['L', 'R'] as const) {
      const sur = k === 'L' ? m.poses[a.id].surL : m.poses[a.id].surR
      if (!sur) continue
      const y = m.figures[a.id].paumeMonde[k].y
      for (const [id, o] of Object.entries(m.objets)) {
        if (o.porteur || o.sur !== sur) continue
        if (y >= o.pos.y + sc.monde.objet(id).def.taille[1] / 2 - 0.003) bras[`${a.id}.${k}`] = Math.max(bras[`${a.id}.${k}`], objets[id] + 0.001)
      }
    }
  }
  // La main et ce qu'elle tient, saisit ou vient de lâcher gardent le même ordre du début à la fin
  // du geste : l'objet devant la main s'il repose dans la paume, la main devant s'il est pincé.
  for (const tenu of [true, false]) {
    for (const k of m.prises) {
      if (k.tenu !== tenu) continue
      const b = `${k.acteur}.${k.main}`
      // (Tant que le bras est encore derrière le meuble qui porte l'objet, rien ne change.)
      if (k.devant) objets[k.objet] = Math.max(objets[k.objet], bras[b] + 0.001)
      else if (k.tenu) objets[k.objet] = Math.max(objets[k.objet], bras[b] - 0.001)
      else if (bras[b] > objets[k.objet] - 0.01) bras[b] = Math.max(bras[b], objets[k.objet] + 0.001)
    }
  }
  for (const a of sc.acteurs) {
    for (const k of ['L', 'R'] as const) {
      out.push({ id: `${a.id}.bras${k}`, cle: haut_[`${a.id}.${k}`], genre: 'bras', acteur: a.id, cote: k })
      out.push({ id: `${a.id}.avant${k}`, cle: bras[`${a.id}.${k}`], genre: 'avant', acteur: a.id, cote: k })
    }
  }
  for (const [id, o] of Object.entries(m.objets)) out.push({ id, cle: Number.isFinite(objets[id]) ? objets[id] : o.pos.z, genre: 'objet', objet: id })
  return out.sort((x, y) => x.cle - y.cle || (x.id < y.id ? -1 : 1))
}
