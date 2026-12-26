import type { Histoire } from '../noyau/types'
import { plain, spelled, type Decoupage } from './ecritures'
import { thresholdOf } from './socle'
import type { Source } from './sources'
import { SOURCES } from './sources'

/**
 * Contrôle des mots qui servent à agir, avec le socle.
 * - chaque mot d'action d'un défi est découpé dans le lexique ;
 * - son découpage redonne bien le mot ;
 * - toutes ses écritures sont apportées par une source (une dictée ou un
 *   exercice de lecture), ou bien le défi dit qu'il est lu avec l'héroïne ;
 * - un mot lisible avec le socle n'est pas déclaré « hors socle » par erreur.
 */
export interface ProblemeMot {
  ou: string
  quoi: string
}

export function verifyWords(h: Histoire, lexique: Record<string, Decoupage>, sources: Source[] = SOURCES): ProblemeMot[] {
  const out: ProblemeMot[] = []
  const parMot = new Map(Object.entries(lexique).map(([mot, d]) => [plain(mot), d]))
  for (const [mot, d] of Object.entries(lexique)) {
    try {
      if (spelled(d) !== plain(mot)) out.push({ ou: `mot ${mot}`, quoi: `le découpage donne « ${spelled(d)} »` })
    } catch (e) {
      out.push({ ou: `mot ${mot}`, quoi: (e as Error).message })
    }
  }
  if (out.length) return out
  // Ce qui est écrit sur une case que l'enfant vise sert à agir : c'est un mot d'action du défi.
  for (const m of h.moments) for (const p of m.pas) {
    if (p.t !== 'geste' || !p.defi) continue
    const defi = h.defis.find((d) => d.id === p.defi)
    const mots = new Set((defi?.mots ?? []).map(plain))
    for (const c of h.elements.find((e) => e.id === p.sur)?.cases ?? []) {
      if (c.etiquette !== undefined && !mots.has(plain(c.etiquette))) out.push({ ou: `moment ${m.id}, case ${c.id} de ${p.sur}`, quoi: `« ${c.etiquette} » est à lire pour agir : il manque dans les mots du défi ${p.defi}` })
    }
  }
  for (const defi of h.defis) {
    const hors = new Set((defi.horsSocle ?? []).map(plain))
    for (const mot of defi.mots ?? []) {
      const ou = `defi ${defi.id}, mot « ${mot} »`
      const d = parMot.get(plain(mot))
      if (!d) {
        out.push({ ou, quoi: 'mot d\u2019action sans découpage dans le lexique' })
        continue
      }
      const seuil = thresholdOf(d, sources)
      if (seuil.jamais.length && !hors.has(plain(mot))) out.push({ ou, quoi: `aucune source n\u2019apporte ${seuil.jamais.join(', ')} : le mot doit être dit ou lu avec l\u2019héroïne (hors socle)` })
      if (!seuil.jamais.length && hors.has(plain(mot))) out.push({ ou, quoi: 'lisible avec le socle : il n\u2019a pas à être déclaré hors socle' })
    }
  }
  return out
}
