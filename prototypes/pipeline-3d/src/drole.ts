// Toucher un personnage pour rire (22/12) : hors d'un défi et quand personne ne parle, le personnage touché dit une
// de ses répliques drôles (src/drole.textes.ts), l'une après l'autre. Commun aux pages : la page dit qui est là
// (ses gens) et passe en dernier, après l'utile (navigation, défi) et les farces du décor : le doigt ne lui vole
// jamais ce que l'histoire attend.
//
// Le doigt « touche » un personnage s'il passe près de l'axe de son corps (des pieds à la tête), à moins d'un rayon
// tiré de sa taille : plus sûr qu'un maillage déformé, et assez large pour un doigt sur un téléphone.
import { Raycaster, Vector3 } from 'three'
import { APRES_SOMME, DROLES, PRESENTATIONS, SUITES, type Replique } from './drole.textes'
import type { Personnage } from './personnage'
import type { Vivant } from './vie'

interface Gens { b: Personnage; vie: Vivant }

const visible = (b: Personnage): boolean => {
  let v = true
  b.racine.traverseAncestors((o) => { if (!o.visible) v = false })
  return v && b.racine.visible
}

export class Droles {
  private rang = new Map<string, number>()
  /** `presentent` : chacun dit d'abord son nom (la tournée : à qui est cette lettre ?), puis ses répliques drôles. */
  constructor(private readonly gens: () => Iterable<[string, Gens]>, private readonly presentent = false, private readonly arrive: (quoi: 'ardoise') => boolean = () => false) {}
  /** Ce qui vient d'arriver se dit une fois, avant le reste. */
  private suites = new Set<Replique>()

  private liste(id: string): Replique[] { return [...((this.presentent && PRESENTATIONS[id]) || []), ...(DROLES[id] ?? [])] }

  /** Le personnage sous le rayon (le plus proche) qui a des répliques drôles, ou null. */
  sous(rayon: Raycaster): string | null { return this.sousLoin(rayon)?.id ?? null }

  /** Le personnage sous le rayon et sa distance (pour qu'une page le compare à ce qu'il cache). */
  sousLoin(rayon: Raycaster): { id: string; loin: number } | null {
    let meilleur: string | null = null, d0 = Infinity
    const pied = new Vector3(), tete = new Vector3(), sur = new Vector3()
    for (const [id, g] of this.gens()) {
      if (!this.liste(id).length || !visible(g.b)) continue
      g.b.racine.getWorldPosition(pied)
      tete.copy(g.b.versMonde(g.b.position('head')))
      const echelle = g.b.racine.getWorldScale(new Vector3()).y
      const r = Math.max(0.14, g.b.fiche.taille * 0.24 * echelle)
      const d2 = rayon.ray.distanceSqToSegment(pied, tete, sur)
      if (d2 > r * r) continue
      const loin = sur.distanceTo(rayon.ray.origin)
      if (loin < d0) { d0 = loin; meilleur = id }
    }
    return meilleur ? { id: meilleur, loin: d0 } : null
  }

  /** Survol à la souris : vrai s'il y a quelqu'un à toucher (la page met le curseur en main). */
  survoler(rayon: Raycaster | null): boolean { return !!rayon && !!this.sous(rayon) }

  /** Quelqu'un qui n'a pas encore dit son nom ici. */
  inconnu(id: string): boolean { return this.presentent && !!PRESENTATIONS[id] && !this.rang.has(id) }

  /** Le toucher : la réplique à dire (la page la dit avec sa bulle et sa voix), ou null. */
  toucher(rayon: Raycaster, seul?: string): Replique | null {
    const id = seul ?? this.sous(rayon)
    if (!id) return null
    const g = [...this.gens()].find(([i]) => i === id)?.[1]
    // Pris en train de somnoler, ou juste après : il se défend.
    const somme = APRES_SOMME[id]
    if (somme && g && (g.vie.gagEnCours() === 'pique-du-nez' || g.vie.depuisGag('pique-du-nez') < 8)) return somme
    const suite = SUITES[id]?.find((x) => !this.suites.has(x.r) && this.arrive(x.si))
    if (suite) { this.suites.add(suite.r); return suite.r }
    const liste = this.liste(id)
    const i = this.rang.get(id) ?? 0
    this.rang.set(id, (i + 1) % liste.length)
    return liste[i]
  }
}
