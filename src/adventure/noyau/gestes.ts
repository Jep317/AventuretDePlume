import { indexOf } from './etat'
import type { Case, Etat, Histoire, Pas } from './types'

/**
 * Du doigt de l'enfant à l'issue d'un geste.
 * L'écran sait quelle case l'enfant a visée ; il ne décide jamais lui-même si
 * c'est juste. C'est ici, d'après les fiches, que la case devient une issue.
 */
export type Geste = Extract<Pas, { t: 'geste' }>

/** Les cases que l'enfant peut viser pour ce geste, dans l'ordre où elles sont dessinées. */
export function casesOf(h: Histoire, pas: Geste): Case[] {
  return indexOf(h).elements.get(pas.sur)?.cases ?? []
}

/** La case attendue pour ce geste, quand la réponse dépend de l'objet tenu. Sinon `null`. */
export function expectedCase(h: Histoire, pas: Geste): string | null {
  const attendu = pas.defi ? indexOf(h).defis.get(pas.defi)?.attendu : undefined
  if (attendu?.type !== 'par-objet' || !pas.objet) return null
  return attendu.reponses[pas.objet] ?? null
}

/**
 * L'issue du geste d'après la case visée : la bonne case mène à l'issue qui
 * fait avancer, toute autre case à l'aide. Sans réponse par objet, la case
 * visée porte directement le nom de l'issue.
 */
export function issueAt(h: Histoire, pas: Geste, caseId: string): string {
  const bonne = expectedCase(h, pas)
  if (bonne === null) {
    if (!pas.issues.some((o) => o.id === caseId)) throw new Error(`Rien à faire ici : ${caseId}`)
    return caseId
  }
  if (!casesOf(h, pas).some((c) => c.id === caseId)) throw new Error(`Case inconnue : ${caseId}`)
  const issue = caseId === bonne ? pas.issues.find((o) => !o.aide) : pas.issues.find((o) => o.aide)
  if (!issue) throw new Error(`Aucune issue pour la case ${caseId}`)
  return issue.id
}

/**
 * Un défi « ordre » : l'enfant apporte un élément (un nom écrit sur la chose qu'il porte) ; il est
 * juste s'il est l'élément de l'ordre au rang suivant, d'après le fait `rang` du geste (combien sont déjà posés).
 * Rend l'issue qui fait avancer, ou l'aide. L'écran dit seulement quel élément l'enfant a apporté.
 */
export function issueInOrder(h: Histoire, etat: Etat, pas: Geste, element: string): string {
  const attendu = pas.defi ? indexOf(h).defis.get(pas.defi)?.attendu : undefined
  if (attendu?.type !== 'ordre' || !pas.rang) throw new Error(`Ce geste ne suit pas un ordre : ${pas.sur}`)
  if (!attendu.elements.includes(element)) throw new Error(`Élément inconnu : ${element}`)
  const deja = Number(etat.faits[pas.rang] ?? 0)
  const issue = attendu.elements[deja] === element ? pas.issues.find((o) => !o.aide) : pas.issues.find((o) => o.aide)
  if (!issue) throw new Error(`Aucune issue pour ${element}`)
  return issue.id
}

/**
 * Un défi qui attend une valeur que l'enfant règle lui-même (une heure mise sur une horloge à aiguilles) : l'écran
 * dit seulement la valeur réglée ; elle mène à l'issue qui fait avancer si c'est celle des fiches, sinon à l'aide.
 */
export function issueForValue(h: Histoire, pas: Geste, valeur: string): string {
  const attendu = pas.defi ? indexOf(h).defis.get(pas.defi)?.attendu : undefined
  if (attendu?.type !== 'heure') throw new Error(`Ce geste n'attend pas de valeur : ${pas.sur}`)
  const issue = valeur === attendu.valeur ? pas.issues.find((o) => !o.aide) : pas.issues.find((o) => o.aide)
  if (!issue) throw new Error(`Aucune issue pour la valeur ${valeur}`)
  return issue.id
}
