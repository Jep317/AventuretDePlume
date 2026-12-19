import type { Condition, Histoire, Moment } from '../noyau/types'
import { base, lieu } from './commun'

/**
 * Mystère : des indices dans n'importe quel ordre.
 * Cinq indices dans cinq lieux, dont une fausse piste. Trois conclusions
 * (qui, comment, pourquoi), chacune ouverte par une combinaison d'indices,
 * parfois de deux façons. La fausse piste ouvre un soupçon, que la bonne
 * conclusion lève : elle ne ferme jamais rien.
 */
export const INDICES = ['encre', 'odeur', 'empreinte', 'horaire', 'chapeau'] as const
const ou: Record<(typeof INDICES)[number], string> = { encre: 'atelier', odeur: 'jardin', empreinte: 'grenier', horaire: 'quai', chapeau: 'place' }
export const FAUSSE_PISTE = 'chapeau'

const sait = (i: string): Condition => ({ sait: `indice.${i}` })

/** Les combinaisons qui ouvrent chaque conclusion. */
export const CONCLUSIONS: Record<string, Condition> = {
  qui: { tous: [sait('encre'), sait('empreinte')] },
  comment: { un: [{ tous: [sait('odeur'), sait('horaire')] }, { tous: [sait('empreinte'), sait('horaire')] }] },
  pourquoi: { tous: [sait('encre'), sait('odeur'), sait('horaire')] },
}

export function mystere(): Histoire {
  const lieux = [...new Set(Object.values(ou))]
  const h = base('epreuve-mystere', [lieu('place', ...lieux.filter((l) => l !== 'place')), ...lieux.filter((l) => l !== 'place').map((l) => lieu(l, 'place'))])
  h.personnages = [{ id: 'temoin', nom: 'Témoin', espece: 'essai' }]
  h.connaissances = [...INDICES.map((i) => `indice.${i}`), ...Object.keys(CONCLUSIONS).map((c) => `conclusion.${c}`), 'soupcon.faux']
  h.elements = INDICES.map((i) => ({ id: `cache.${i}`, lieu: ou[i], etats: [{ id: 'fouille', si: sait(i) }, { id: 'intact' }] }))
  const trouver = (i: string): Moment => ({
    id: `trouver.${i}`,
    tranche: 1,
    lieu: ou[i as keyof typeof ou],
    fois: 'une',
    pas: [{ t: 'geste', geste: 'toucher', sur: `cache.${i}`, issues: [{ id: 'trouve', effets: [{ apprendre: `indice.${i}` }, { evenement: 'indice.trouve', avec: { indice: i } }] }] }],
  })
  const conclure = (c: string): Moment => ({
    id: `conclure.${c}`,
    tranche: 1,
    lieu: 'place',
    fois: 'une',
    si: CONCLUSIONS[c],
    pas: [{ t: 'choix', options: [{ id: 'noter', bouton: `Noter ${c}`, effets: [{ apprendre: `conclusion.${c}` }] }] }],
  })
  h.moments = [
    ...INDICES.map(trouver),
    ...Object.keys(CONCLUSIONS).map(conclure),
    // La fausse piste : un soupçon, jamais une porte fermée.
    { id: 'soupconner', tranche: 1, lieu: 'place', fois: 'une', si: sait(FAUSSE_PISTE), pas: [{ t: 'choix', options: [{ id: 'noter', bouton: 'Soupçonner', effets: [{ apprendre: 'soupcon.faux' }] }] }] },
    { id: 'lever-le-soupcon', tranche: 1, lieu: 'place', fois: 'une', auto: true, scene: true, si: { tous: [{ sait: 'soupcon.faux' }, { sait: 'conclusion.qui' }] }, pas: [{ t: 'dit', qui: 'temoin', texte: 'Ce n’était pas lui, parce que l’encre et l’empreinte disent autre chose.', parceQue: true }, { t: 'effets', effets: [{ evenement: 'soupcon.leve' }] }] },
  ]
  return h
}
