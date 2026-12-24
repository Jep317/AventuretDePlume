// Jeu annexe 17, l'album du Capitaine (le bout du quai, lot JA9). De vieilles photos ont perdu leur légende : l'enfant regarde
// la photo, lit trois légendes et recolle la bonne ; elle s'écrit dans l'album de l'histoire (src/album-du-capitaine.ts), et le
// Capitaine raconte un souvenir. Aides : relire ; ce qui a été essayé est mis de côté. On finit toujours.
// Trace (`album-capitaine`) : les photos légendées, et le tour. Le jeu s'ouvre après la page des gardiens (annexes.ts, `apres`).
import { annexes, type Trace } from './annexes'
import { gagnerTimbre } from './album'
import { choisirCarte } from './cartes'
import { insecable } from './etiquette'
import type { Replique } from './gouter.textes'
import type { Dire } from './panneau'
import * as T from './photos-capitaine.textes'
import { LEGENDES, PHOTOS, TOURS, type PhotoId } from './photos-capitaine.textes'
import { proposer } from './proposer'
import { DELAIS, relancer } from './relance'

export const JEU = 'album-capitaine'
export type TracePhotos = { collees: PhotoId[]; tour: number }
export const estPhotos = (t: Trace): t is TracePhotos => {
  const x = t as Partial<TracePhotos> | null
  return !!x && typeof x === 'object' && !Array.isArray(x) && Array.isArray(x.collees) && x.collees.every((p) => (PHOTOS as readonly Trace[]).includes(p)) && typeof x.tour === 'number'
}
export const tracePhotos = (): TracePhotos => annexes.trace(JEU, estPhotos) ?? { collees: [], tour: 0 }
/** Pour le mystère (`indice.clochette`, un plus, jamais nécessaire) : l'enfant a lu la légende de la clochette. */
export const clochetteLue = (): boolean => tracePhotos().collees.includes('olga')
/** Les photos à faire : ce qui reste du tour ; quand tout a été recollé, un tour entier. */
export const aColler = ({ collees, tour }: TracePhotos): PhotoId[] => { const t = TOURS[tour % TOURS.length]; return tour < TOURS.length ? t.filter((p) => !collees.includes(p)) : [...t] }
/** Les trois légendes, mêlées ; la bonne porte le nom de sa photo. */
export const melees = (id: PhotoId, tour: number): { id: string; texte: string }[] => {
  const l = LEGENDES[id].map((texte, i) => ({ id: i ? `${id}-${i}` : id, texte })), k = PHOTOS.indexOf(id) * 2 + 1 + tour
  return l.map((_, i) => l[(i + k) % 3])
}

export interface HotePhotos {
  dire: Dire
  taire(): void
  lireEnsemble(texte: string): void
  /** Plume vient près du banc, et l'album s'ouvre. */
  approcher(): Promise<void>
  images: Record<PhotoId, string>
  /** La photo dans l'album, sans légende, vue de près. */
  montrer(photo: PhotoId): Promise<void>
  /** La légende s'écrit sous la photo. */
  coller(legende: string): Promise<void>
  /** Le Capitaine et Plume, l'album entre eux. */
  reculer(): Promise<void>
}

/** Joue un tour ; vrai s'il est fini. */
export async function jouerPhotos(h: HotePhotos): Promise<boolean> {
  const dit = async (r: Replique) => { await h.dire(r.qui, r.texte) }
  let t = tracePhotos()
  const demande = t.tour >= TOURS.length ? T.TOUT_DECOLLE : t.tour || t.collees.length ? T.REPROPOSER : T.PROPOSER
  if (!(await proposer({ jeu: JEU, qui: 'capitaine', repliques: demande.map((r) => r.texte), dire: h.dire, taire: () => h.taire(), approcher: () => h.approcher() }))) { await dit(T.PLUS_TARD); return false }
  for (const [rang, id] of aColler(t).entries()) {
    await h.montrer(id)
    if (!rang) await dit(T.CONSIGNE)
    const essayees: string[] = []
    for (;;) {
      const aide = essayees.length > 1 ? T.ECARTER : essayees.length ? T.RELIRE : null
      const c = choisirCarte({
        titre: 'Quelle est la légende de cette photo ?', image: { url: h.images[id], nom: 'Une vieille photo' }, prendre: 'Coller !', classe: 'legendes', classeCarte: 'legende-photo',
        cartes: melees(id, t.tour).map((x) => ({ ...x, texte: insecable(x.texte) })), ecartees: essayees.length > 1 ? essayees : [], note: aide?.texte, lireEnsemble: h.lireEnsemble,
      })
      if (aide) void dit(aide)
      relancer(c, [{ apres: DELAIS[0], dire: () => dit(T.RELANCE) }])
      const x = await c
      h.taire()
      if (!x) { await h.reculer(); await dit(T.PLUS_TARD); return false }
      if (x.id === id) break
      if (!essayees.includes(x.id)) essayees.push(x.id)
    }
    await h.coller(LEGENDES[id][0])
    t = { ...t, collees: [...new Set([...t.collees, id])] }
    annexes.noter(JEU, t)
    await dit(T.SOUVENIRS[id])
  }
  annexes.noter(JEU, { ...t, tour: t.tour + 1 })
  await h.reculer()
  await dit(T.FINI)
  await gagnerTimbre(JEU, h.dire)
  return true
}
