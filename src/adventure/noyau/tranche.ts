import type { Histoire } from './types'

/**
 * L'histoire limitée aux premières tranches : ce qui est livré à l'enfant.
 * Les lieux, les moments et les défis des tranches suivantes sont retirés,
 * avec les sorties qui y mènent et les promesses qui en parlent. Un personnage
 * qui se tient dans un lieu pas encore livré n'est, pour l'instant, nulle part.
 * Le monde (faits, vues, objets) reste entier : une partie commencée dans une
 * tranche continue telle quelle quand la suivante arrive.
 */
export function upToTranche(h: Histoire, tranche: number): Histoire {
  const lieux = h.lieux.filter((l) => l.tranche <= tranche)
  const ici = new Set(lieux.map((l) => l.id))
  const moments = h.moments.filter((m) => m.tranche <= tranche)
  const joues = new Set(moments.map((m) => m.id))
  return {
    ...h,
    lieux: lieux.map((l) => ({ ...l, sorties: l.sorties.filter((s) => ici.has(s.vers)) })),
    elements: h.elements.filter((e) => ici.has(e.lieu)),
    personnages: h.personnages.map((p) => (p.ou ? { ...p, ou: Object.fromEntries(Object.entries(p.ou).map(([quand, lieu]) => [quand, lieu !== null && ici.has(lieu) ? lieu : null])) } : p)),
    moments,
    defis: h.defis.filter((d) => d.tranche <= tranche),
    garanties: h.garanties.filter((g) => joues.has(g.moment)),
  }
}
