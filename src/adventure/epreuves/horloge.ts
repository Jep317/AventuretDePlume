import type { Condition, Histoire } from '../noyau/types'
import { base, lieu } from './commun'

/**
 * Horloge évolutive : un système à régler.
 * Deux réglages liés : l'effet du balancier dépend du rouage (court va avec
 * lent, long va avec normal). L'état de la marche et du cadran se recalcule
 * toujours (vues), il n'est jamais enregistré. Quand la marche est fausse,
 * l'heure dérive avec les nuits qui passent depuis la dernière mise à l'heure.
 * Une fois juste et à l'heure, on peut déclarer l'horloge réparée, pour toujours.
 */
export const ROUAGES = ['lent', 'normal', 'rapide'] as const
export const BALANCIERS = ['court', 'long'] as const

export const MARCHE_JUSTE: Condition = {
  un: [
    { tous: [{ fait: 'rouage', vaut: 'normal' }, { fait: 'balancier', vaut: 'long' }] },
    { tous: [{ fait: 'rouage', vaut: 'lent' }, { fait: 'balancier', vaut: 'court' }] },
  ],
}
const MISE: Condition = { fait: 'aiguilles', parmi: ['mises-1', 'mises-2'] }

export function horloge(): Histoire {
  const h = base('epreuve-horloge', [lieu('tour')])
  h.personnages = [{ id: 'horloger', nom: 'Horloger', espece: 'essai' }]
  h.faits = [
    { id: 'rouage', valeurs: [...ROUAGES], depart: 'rapide' },
    { id: 'balancier', valeurs: [...BALANCIERS], depart: 'court' },
    // Deux valeurs qui alternent : chaque mise à l'heure change le fait, donc remet sa date.
    { id: 'aiguilles', valeurs: ['jamais', 'mises-1', 'mises-2'], depart: 'jamais' },
    { id: 'reparee', valeurs: 'oui-non', depart: false, definitif: [true] },
  ]
  h.vues = [
    {
      id: 'marche',
      valeurs: ['juste', 'avance', 'retard'],
      regles: [
        { si: MARCHE_JUSTE, vaut: 'juste' },
        { si: { tous: [{ fait: 'rouage', vaut: 'lent' }, { fait: 'balancier', vaut: 'long' }] }, vaut: 'retard' },
      ],
      defaut: 'avance',
    },
    {
      id: 'cadran',
      valeurs: ['a-l-heure', 'un-peu-faux', 'tres-faux'],
      regles: [
        { si: { tous: [{ vue: 'marche', vaut: 'juste' }, MISE] }, vaut: 'a-l-heure' },
        { si: { ...MISE, depuisNuits: 2 }, vaut: 'tres-faux' },
        { si: { ...MISE, depuisNuits: 1 }, vaut: 'un-peu-faux' },
        { si: MISE, vaut: 'a-l-heure' },
      ],
      defaut: 'tres-faux',
    },
  ]
  h.elements = [
    { id: 'aiguilles', lieu: 'tour', etats: [{ id: 'justes', si: { vue: 'cadran', vaut: 'a-l-heure' } }, { id: 'decalees', si: { vue: 'cadran', vaut: 'un-peu-faux' } }, { id: 'folles' }] },
  ]
  const pasReparee: Condition = { fait: 'reparee', vaut: false }
  h.moments = [
    { id: 'rouage', tranche: 1, lieu: 'tour', fois: 'repetable', si: pasReparee, pas: [{ t: 'choix', options: ROUAGES.map((r) => ({ id: r, bouton: r, si: { non: { fait: 'rouage', vaut: r } }, effets: [{ mettre: 'rouage', a: r }] })) }] },
    { id: 'balancier', tranche: 1, lieu: 'tour', fois: 'repetable', si: pasReparee, pas: [{ t: 'choix', options: BALANCIERS.map((b) => ({ id: b, bouton: b, si: { non: { fait: 'balancier', vaut: b } }, effets: [{ mettre: 'balancier', a: b }] })) }] },
    {
      id: 'mettre-a-l-heure',
      tranche: 1,
      lieu: 'tour',
      fois: 'repetable',
      si: pasReparee,
      pas: [{ t: 'geste', geste: 'tourner', sur: 'aiguilles', issues: [{ id: 'tourne', effets: [{ si: { fait: 'aiguilles', vaut: 'mises-1' }, alors: [{ mettre: 'aiguilles', a: 'mises-2' }], sinon: [{ mettre: 'aiguilles', a: 'mises-1' }] }] }] }],
    },
    {
      id: 'declarer-reparee',
      tranche: 1,
      lieu: 'tour',
      fois: 'une',
      si: { tous: [{ vue: 'marche', vaut: 'juste' }, { vue: 'cadran', vaut: 'a-l-heure' }] },
      pas: [{ t: 'choix', options: [{ id: 'oui', bouton: 'Elle est réparée', effets: [{ mettre: 'reparee', a: true }, { evenement: 'horloge.reparee', public: true }] }] }],
    },
  ]
  h.garanties = [{ type: 'ouvre', moment: 'declarer-reparee', alors: { fait: 'reparee' }, libelle: 'déclarer l’horloge réparée la répare' }]
  return h
}
