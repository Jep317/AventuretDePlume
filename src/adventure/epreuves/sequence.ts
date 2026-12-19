import type { Histoire } from '../noyau/types'
import { base, lieu } from './commun'

/**
 * Séquence rejouable : une petite course qu'on peut refaire.
 * Dans le monde, elle se fait une fois par jour du jeu : dormir la rouvre.
 * Sa récompense est en plus plafonnée par jour RÉEL dans le registre (sinon
 * dormir dix fois de suite donnerait dix fois les gemmes).
 */
export function sequence(): Histoire {
  const h = base('epreuve-sequence', [lieu('maison', 'marche'), lieu('marche', 'maison')])
  h.personnages = [{ id: 'marchande', nom: 'Marchande', espece: 'essai' }]
  h.elements = [{ id: 'etal', lieu: 'marche', etats: [{ id: 'servi', si: { evenement: 'course.faite', aujourdhui: true } }, { id: 'ouvert' }] }]
  h.recompenses = [{ id: 'course-du-jour', gemmes: 2, uneFois: false, parJourReel: 1 }]
  h.moments = [
    {
      id: 'faire-les-courses',
      tranche: 1,
      lieu: 'marche',
      fois: 'repetable',
      si: { evenement: 'course.faite', aujourdhui: true, max: 0 },
      pas: [{ t: 'geste', geste: 'glisser', sur: 'etal', issues: [{ id: 'paye', effets: [{ evenement: 'course.faite' }, { recompense: 'course-du-jour' }] }, { id: 'pas-assez', aide: true }] }],
    },
    { id: 'deja-servi', tranche: 1, lieu: 'marche', fois: 'repetable', si: { evenement: 'course.faite', aujourdhui: true, min: 1 }, pas: [{ t: 'dit', qui: 'marchande', texte: 'Reviens demain, parce que l’étal est vide pour aujourd’hui.', parceQue: true }, { t: 'choix', options: [{ id: 'ok', bouton: 'À demain' }] }] },
  ]
  return h
}
