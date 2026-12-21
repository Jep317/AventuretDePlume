// Le décor d'un lieu, autour de la zone de jeu (scene/<lieu>.decor.json) : des meubles de plus, jamais jugés
// par le contrôle. Né au quai (lot A, src/quai.ts), rendu commun au deuxième usage (l'arrivée jouable, lot C),
// repris par la poste (lot D : poste-decor.ts et le tri) :
//   - ajouter(def, decor) : les met dans les meubles du tableau, avant Tableau.monter ;
//   - placer(T, decor)    : leur hauteur et leur taille, une fois montés ;
//   - animer(liste, t)    : ce qui flotte tangue, les mouettes lointaines tournent, ce qui pend se balance.
// Une entrée : { objet, en: [x, z], y?, lacet?, echelle?, scene? } ; « scene »: « mer » pour l'ouverture en mer.
import type { DefTableau, Objet, Tableau } from './tableau'

export interface Decor { objet: string; en: [number, number]; y?: number; lacet?: number; echelle?: number; scene?: string }
export interface Pose { d: Decor; o: Objet; y: number; phase: number }

/** Le décor d'un fichier (`{ decor: [...] }`, ou la liste seule). */
export const lire = (json: unknown): Decor[] => (Array.isArray(json) ? json : ((json as { decor?: Decor[] })?.decor ?? [])) as Decor[]

/** Ajoute le décor aux meubles d'une description de tableau (sans toucher à l'original). */
export function ajouter(def: DefTableau, decor: Decor[]): DefTableau {
  return { ...def, meubles: [...def.meubles, ...decor.map((d, i) => ({ id: `decor${i}`, objet: d.objet, en: d.en, lacet: d.lacet }))] }
}

/** Hauteur et taille des meubles du décor, une fois le tableau monté. */
export function placer(T: Tableau, decor: Decor[]): Pose[] {
  return decor.map((d, i) => {
    const o = T.meubles.get(`decor${i}`)!
    o.position.y += d.y ?? 0
    o.racine.scale.setScalar(d.echelle ?? 1)
    return { d, o, y: o.position.y, phase: i * 1.7 }
  })
}

const FLOTTE = new Set(['quai_barque', 'quai_bouee_eau', 'quai_voilier'])
/** Ce qui pend du plafond, et la hauteur où il est accroché (m) : il se balance autour de ce point. */
const PEND: Record<string, number> = { poste_suspension: 1.9 }
/** Le décor vit un peu (t : l'horloge de la page) ; `decale` déplace ce qui est sur l'eau (le bateau qui avance). */
export function animer(liste: Pose[], t: number, decale?: (p: Pose) => [number, number]): void {
  for (const p of liste) {
    const { d, o, y, phase } = p
    const [dx, dz] = decale?.(p) ?? [0, 0]
    if (FLOTTE.has(d.objet)) {
      o.position.set(d.en[0] + dx, y + Math.sin(t * 1.1 + phase) * 0.012, d.en[1] + dz)
      o.racine.rotation.z = Math.sin(t * 0.8 + phase) * 0.03
    } else if (d.objet === 'quai_mouette_loin') {
      const a = t * 0.35 + phase
      o.position.set(d.en[0] + dx + Math.cos(a) * 2.2, y + Math.sin(t * 0.9 + phase) * 0.15, d.en[1] + dz + Math.sin(a) * 1.2)
      o.racine.rotation.set(Math.sin(a) * 0.25, -a - Math.PI / 2, 0)
    } else if (PEND[d.objet]) {
      const h = PEND[d.objet], a = Math.sin(t * 0.8 + phase) * 0.02
      o.racine.rotation.z = a
      o.position.set(d.en[0] + dx + h * Math.sin(a), y + h * (1 - Math.cos(a)), d.en[1] + dz)
    } else if (dx || dz) {
      o.position.set(d.en[0] + dx, y, d.en[1] + dz)
    }
  }
}
