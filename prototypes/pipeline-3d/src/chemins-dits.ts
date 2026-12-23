// Dire à l'enfant les chemins qu'il peut prendre, un par un ; le rond doré de chacun sautille pendant qu'on en parle
// (src/reperes.ts). Commun à toutes les pages (textes : src/chemins-dits.textes.ts).
//   - À l'arrivée : ce qui n'a pas encore été dit dans ce lieu, s'il y a vraiment un choix (deux chemins au moins).
//   - En relance : tout, même un seul chemin.
//   - L'enfant a la main pendant ce temps : un toucher arrête la liste (la réplique en cours se coupe comme les autres).
import { CHEMINS, PAR_OU } from './chemins-dits.textes'

export interface HoteChemins {
  lieu: string
  /** Ce qui se touche en ce moment (les `vers` de la navigation). */
  ouverts: () => string[]
  /** Le rond d'un chemin sautille (Navigation.parler). */
  parler: (vers: string | null) => void
  dire: (qui: string, texte: string) => Promise<void>
}
const dits = new Set<string>()
let serie = 0

/** Les chemins dits de ce lieu, dans l'ordre des textes. */
export function cheminsDits(lieu: string, ouverts: string[]): { vers: string; dit: { qui: string; texte: string } }[] {
  const T = CHEMINS[lieu] ?? {}
  return Object.keys(T).flatMap((cle) => {
    const vers = ouverts.find((v) => v === cle || v === `aller:${cle}`)
    return vers ? [{ vers, dit: T[cle] }] : []
  })
}

export async function direLesChemins(h: HoteChemins, relance = false): Promise<void> {
  const tous = cheminsDits(h.lieu, h.ouverts())
  const liste = relance ? tous : tous.length > 1 ? tous.filter((c) => !dits.has(`${h.lieu}>${c.vers}`)) : []
  if (!liste.length) return
  const moi = ++serie
  const stop = () => { if (moi === serie) serie++ }
  if (typeof addEventListener === 'function') addEventListener('pointerdown', stop, true)
  try {
    if (liste.length > 1) await h.dire(PAR_OU.qui, PAR_OU.texte)
    for (const c of liste) {
      if (moi !== serie || !h.ouverts().includes(c.vers)) return
      dits.add(`${h.lieu}>${c.vers}`)
      h.parler(c.vers)
      await h.dire(c.dit.qui, c.dit.texte)
      h.parler(null)
    }
  } finally {
    h.parler(null)
    if (typeof removeEventListener === 'function') removeEventListener('pointerdown', stop, true)
  }
}
