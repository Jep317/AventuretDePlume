import { begin, listActions, step, waiting } from '../noyau/actions'
import type { Action, Contexte, Etat, Histoire } from '../noyau/types'
import { MOMENTS_FETE } from './fete'

/**
 * Avance la fête toute seule, comme un enfant guidé : pour une page qui commence au milieu (le sentier, le sommet) et pour
 * les tests. Un robot de fiches, sans rien montrer.
 *
 *   avancerLaFete(H, etat, ctx, (e) => e.lieu === 'montagne.sommet', { 'choisir-la-lumiere': 'miroir' })
 *
 * `but` : on s'arrête dès qu'il est vrai (regardé après chaque pas). `reponses` : ce que l'enfant répond, par moment ; sinon
 * la première réponse qui fait avancer. Une réponse que le moteur ne propose pas (une lumière qu'on n'a plus) est ignorée.
 */
export function avancerLaFete(h: Histoire, depart: Etat, ctx: Contexte, but: (e: Etat) => boolean, reponses: Partial<Record<string, string>> = {}): Etat {
  let e = depart
  for (let garde = 0; garde < 600; garde++) {
    if (but(e)) return e
    const w = waiting(h, e, ctx)
    if (w) {
      const aides = w.pas.t === 'geste' ? w.pas.issues.filter((i) => i.aide).map((i) => i.id) : []
      const voulue = reponses[w.moment.id]
      const reponse = voulue && w.reponses.includes(voulue) ? voulue : w.reponses.find((r) => !aides.includes(r))
      e = step(h, e, ctx, w.pas.t === 'geste' || w.pas.t === 'choix' ? reponse : undefined)
    } else e = begin(h, e, ctx, suivante(h, e, ctx))
  }
  throw new Error(`La fête n'avance plus : ${e.faits['fete.etape']}, ${e.lieu}, ${e.moment}`)
}

/** Les moments qui avancent, dans l'ordre de l'histoire (ni les relectures, ni les décorations, ni les aides). */
const QUI_AVANCENT = MOMENTS_FETE.filter((m) => !m.auto && (m.fois === 'une' || ['preparer-la-fete', 'partir-au-sommet', 'tout-est-pret'].includes(m.id))).map((m) => m.id)
/** Où se passe la suite : les cartons à la poste, puis la place, le sentier et le sommet. */
function ouAller({ faits }: Etat): string {
  if (faits['fete.etape'] === 'preparatifs') return Number(faits['fete.cartons']) < 3 ? 'village.poste' : 'village.place'
  if (faits['fete.etape'] === 'montee') return 'village.place'
  return faits['fete.etape'] === 'sommet' || faits['fete.etape'] === 'allumee' ? 'montagne.sommet' : 'village.poste'
}

function suivante(h: Histoire, e: Etat, ctx: Contexte): Action {
  const actions = listActions(h, e, ctx)
  for (const id of QUI_AVANCENT) {
    const a = actions.find((x) => x.type === 'jouer' && x.moment === id)
    if (a) return a
  }
  // Rien à faire ici : on rejoint le lieu de l'étape, ou l'on attend l'heure (le matin à la poste, le soir au sommet).
  const vers = ouAller(e)
  if (e.lieu !== vers) {
    const pas = chemin(h, e, ctx, vers)
    if (pas) return pas
  }
  const attendre = actions.find((x) => x.type === 'attendre') ?? actions.find((x) => x.type === 'dormir')
  if (!attendre) throw new Error(`Plus rien à faire : ${e.lieu} (${e.moment})`)
  return attendre
}

/** Le premier pas vers un lieu, par les sorties ouvertes maintenant. */
function chemin(h: Histoire, e: Etat, ctx: Contexte, but: string): Action | null {
  const sorties = (lieu: string) => listActions(h, { ...e, lieu }, ctx).flatMap((a) => (a.type === 'aller' ? [a.vers] : []))
  const vus = new Set([e.lieu])
  let front = sorties(e.lieu).map((vers) => ({ lieu: vers, premier: vers }))
  while (front.length) {
    const arrive = front.find((x) => x.lieu === but)
    if (arrive) return { type: 'aller', vers: arrive.premier }
    for (const x of front) vus.add(x.lieu)
    front = front.flatMap((x) => sorties(x.lieu).filter((l) => !vus.has(l)).map((lieu) => ({ lieu, premier: x.premier })))
  }
  return null
}
