// Prendre le petit train depuis n'importe quelle page de l'aventure (22/12) : la page du train (train.html) s'ouvre par-dessus
// celle-ci, qui s'endort (rendu.ts : elle ne dessine plus), et rend la gare où l'enfant descend. La page qui appelle garde son
// moteur : elle dit d'où l'on part, jusqu'où va la voie (garesOuvertes, src/adventure/histoire/train.ts), où l'on peut descendre
// (les gares qu'elle sait montrer ensuite ; aux autres le train fait une escale) et l'état du pont.
import type { Gare } from '../../../src/adventure/histoire/train'

export type PontVu = 'emporte' | 'repare' | 'pietons' | 'au-barrage' | 'sans'
export interface Voyage { depuis: Gare; ouvertes: Gare[]; descendre: Gare[]; pont: PontVu; vite?: boolean; muet?: boolean }

export const BOUTON_TRAIN = '🚂 Prendre le petit train'

/** Endort cette page et celles qu'elle montre dans un cadre (montagne.html) ; rend ce qu'il faudra réveiller. */
function endormir(): HTMLElement[] {
  const h = [document.documentElement]
  for (const c of Array.from(document.querySelectorAll('iframe'))) try { if (c.contentDocument) h.push(c.contentDocument.documentElement) } catch { /* une page d'ailleurs */ }
  const eveillees = h.filter((x) => !x.dataset.dort)
  for (const x of eveillees) x.dataset.dort = '1'
  return eveillees
}

export function prendreLeTrain(v: Voyage): Promise<Gare> {
  const c = document.createElement('iframe')
  c.id = 'cadre-train'
  c.allow = 'autoplay; fullscreen'
  c.title = 'Le petit train'
  Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', border: '0', zIndex: '50', background: '#cfe7f3' })
  c.src = `train.html#cadre&depuis=${v.depuis}&ouvertes=${v.ouvertes.join(',')}&descendre=${v.descendre.join(',')}&pont=${v.pont}${v.vite ? '&vite' : ''}${v.muet ? '&muet' : ''}`
  const endormies = endormir()
  document.body.append(c)
  return new Promise((ok) => {
    addEventListener('message', function ecoute(e) {
      const m = e.data as { train?: boolean; gare?: Gare }
      if (e.source !== c.contentWindow || !m?.train || !m.gare) return
      removeEventListener('message', ecoute)
      for (const h of endormies) delete h.dataset.dort
      c.remove()
      ok(m.gare)
    })
  })
}
