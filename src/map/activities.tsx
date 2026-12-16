import type { Dictee } from '../engine/types'
import type { LayoutActivity } from './layout'

/**
 * Types d'activités de la carte. Chaque type a son symbole sur la pastille,
 * avec les mêmes couleurs pour tous (orange = nouveau, bleu = commencé, vert = réussi).
 * Pour un nouveau type : l'ajouter ici, puis lui donner son écran de jeu.
 */
export type ActivityKind = 'dictee' | 'liste' | 'syllabes'

export const kindOf = (d: Dictee): ActivityKind => d.kind ?? 'dictee'

/** Titre court affiché (en-tête, espace parent). */
export function activityLabel(d: Dictee): string {
  if (kindOf(d) === 'liste') return d.title || 'Mots en plus'
  return `Dictée n°${d.number}`
}

/** Nom prononcé par Plume ou lu par un lecteur d'écran. */
export function activitySpeech(d: Dictee): string {
  if (kindOf(d) === 'liste') return d.titleSpeech ?? 'la liste de mots en plus'
  return `dictée numéro ${d.number}`
}

/** Ordre chronologique : par numéro, la dictée avant ses listes en plus. */
export const byOrder = (a: Dictee, b: Dictee) => a.number - b.number || Number(kindOf(a) !== 'dictee') - Number(kindOf(b) !== 'dictee')

/** Ce que la carte doit savoir d'une dictée pour la placer. */
export const toLayout = (d: Dictee): LayoutActivity => ({
  id: d.id,
  island: d.island ?? 'dictees',
  order: d.number + (kindOf(d) === 'dictee' ? 0 : 0.5),
  branchOf: d.branchOf,
})

/** Symbole au centre de la pastille. */
export function NodeSymbol({ d }: { d: Dictee }) {
  if (kindOf(d) === 'liste')
    return (
      // Petit parchemin
      <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true" className="node-symbol">
        <path d="M10 8 H30 a4 4 0 0 1 4 4 V30 a4 4 0 0 1 -4 4 H12 a4 4 0 0 1 -4 -4 V12" fill="#FFFDF8" />
        <circle cx="10" cy="11" r="4" fill="#F4E1C1" />
        <path d="M14 16 H28 M14 22 H28 M14 28 H23" stroke="#C9A878" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    )
  return <span className="node-num">{d.number}</span>
}
