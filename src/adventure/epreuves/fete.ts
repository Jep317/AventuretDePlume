import type { Histoire } from '../noyau/types'
import { base, lieu } from './commun'

/**
 * Fête : un résultat composé de conséquences venues de trois moments.
 * La musique, le gâteau et les invitations se décident à trois endroits
 * différents, et chacun peut ne jamais avoir été fait. La fête a toujours
 * lieu ; elle est composée de ce qui a été fait, et figée au moment où
 * elle commence.
 */
export const MUSIQUES = ['aucune', 'fanfare', 'chorale'] as const
export const GATEAUX = [false, true] as const
export const INVITES = ['personne', 'voisins', 'tout-le-monde'] as const

export function fete(): Histoire {
  const h = base('epreuve-fete', [lieu('place', 'kiosque', 'four', 'poste'), lieu('kiosque', 'place'), lieu('four', 'place'), lieu('poste', 'place')])
  h.personnages = [{ id: 'maire', nom: 'Maire', espece: 'essai' }]
  h.faits = [
    { id: 'musique', valeurs: [...MUSIQUES], depart: 'aucune' },
    { id: 'gateau', valeurs: 'oui-non', depart: false },
    { id: 'invites', valeurs: [...INVITES], depart: 'personne' },
    { id: 'fete', valeurs: ['a-venir', 'faite'], depart: 'a-venir', definitif: ['faite'] },
    // Le souvenir figé de la fête : il ne change plus, même si l'on refait un choix ensuite.
    { id: 'souvenir.ambiance', valeurs: ['aucune', 'calme', 'joyeuse', 'grandiose'], depart: 'aucune' },
  ]
  h.vues = [
    {
      id: 'ambiance',
      valeurs: ['calme', 'joyeuse', 'grandiose'],
      regles: [
        { si: { tous: [{ fait: 'musique', parmi: ['fanfare', 'chorale'] }, { fait: 'gateau' }, { fait: 'invites', vaut: 'tout-le-monde' }] }, vaut: 'grandiose' },
        { si: { un: [{ fait: 'musique', parmi: ['fanfare', 'chorale'] }, { fait: 'gateau' }, { fait: 'invites', parmi: ['voisins', 'tout-le-monde'] }] }, vaut: 'joyeuse' },
      ],
      defaut: 'calme',
    },
  ]
  const avant = { fait: 'fete', vaut: 'a-venir' } as const
  h.moments = [
    { id: 'musique', tranche: 1, lieu: 'kiosque', fois: 'repetable', si: avant, pas: [{ t: 'choix', options: MUSIQUES.filter((m) => m !== 'aucune').map((m) => ({ id: m, bouton: m, si: { non: { fait: 'musique', vaut: m } }, effets: [{ mettre: 'musique', a: m }] })) }] },
    { id: 'gateau', tranche: 1, lieu: 'four', fois: 'une', si: avant, pas: [{ t: 'choix', options: [{ id: 'cuire', bouton: 'Cuire le gâteau', effets: [{ mettre: 'gateau', a: true }] }] }] },
    { id: 'invitations', tranche: 1, lieu: 'poste', fois: 'repetable', si: avant, pas: [{ t: 'choix', options: INVITES.filter((i) => i !== 'personne').map((i) => ({ id: i, bouton: i, si: { non: { fait: 'invites', vaut: i } }, effets: [{ mettre: 'invites', a: i }] })) }] },
    {
      id: 'la-fete',
      tranche: 1,
      lieu: 'place',
      fois: 'une',
      si: { jourMin: 2 },
      pas: [
        {
          t: 'choix',
          options: [
            {
              id: 'commencer',
              bouton: 'Que la fête commence',
              effets: [
                { mettre: 'fete', a: 'faite' },
                ...(['calme', 'joyeuse', 'grandiose'] as const).map((a) => ({ si: { vue: 'ambiance', vaut: a }, alors: [{ mettre: 'souvenir.ambiance', a }] })),
                { evenement: 'fete.faite', public: true },
              ],
            },
          ],
        },
      ],
    },
  ]
  return h
}
