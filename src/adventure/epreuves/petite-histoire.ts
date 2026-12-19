import type { Histoire } from '../noyau/types'

/**
 * Une histoire abstraite, sans rapport avec l'aventure, pour éprouver le noyau :
 * deux lieux, une porte qui s'ouvre pour toujours, un objet encombrant,
 * un repère du temps, une vue qui dépend d'une nuit passée.
 */
export function petiteHistoire(): Histoire {
  return {
    id: 'essai',
    depart: { lieu: 'a', jour: 1, moment: 'matin' },
    temps: {
      moments: ['matin', 'midi', 'soir'],
      boutons: { matin: 'Attendre le matin', midi: 'Attendre midi', soir: 'Attendre le soir' },
      boutonDormir: 'Dormir',
      reperes: [{ id: 'cloche', moment: 'midi', bouton: 'Attendre la cloche' }],
      jours: ['un', 'deux', 'trois'],
    },
    portage: { max: 1, avec: { capacite: 'fort', max: 2 } },
    faits: [
      { id: 'porte', valeurs: ['fermee', 'ouverte'], depart: 'fermee', definitif: ['ouverte'] },
      { id: 'compteur', valeurs: 'nombre', depart: 0 },
      { id: 'vanne', valeurs: ['ouverte', 'fermee'], depart: 'ouverte' },
      { id: 'aide-x', valeurs: 'oui-non', depart: false, libelle: 'on a aidé X' },
    ],
    vues: [
      { id: 'roue', valeurs: ['normale', 'lente'], regles: [{ si: { fait: 'vanne', vaut: 'fermee', depuisNuits: 1 }, vaut: 'lente' }], defaut: 'normale' },
      { id: 'pain', valeurs: ['normal', 'rare'], regles: [{ si: { vue: 'roue', vaut: 'lente' }, vaut: 'rare' }], defaut: 'normal' },
    ],
    lieux: [
      { id: 'a', region: 'r', tranche: 1, sorties: [{ vers: 'b', si: { fait: 'porte', vaut: 'ouverte' } }] },
      { id: 'b', region: 'r', tranche: 1, sorties: [{ vers: 'a' }] },
    ],
    elements: [{ id: 'porte-el', lieu: 'a', etats: [{ id: 'ouverte', si: { fait: 'porte', vaut: 'ouverte' } }, { id: 'fermee' }] }],
    personnages: [{ id: 'x', nom: 'X', espece: 'chat' }],
    objets: [
      { id: 'cle', nom: 'clé', encombrant: false },
      { id: 'bloc', nom: 'bloc', encombrant: true },
      { id: 'bloc2', nom: 'bloc', encombrant: true },
    ],
    connaissances: ['secret'],
    capacites: [
      { id: 'fort', libelle: 'porter lourd', donnePar: [{ compagnon: 'costaud' }, { porte: 'sac', achat: true }] },
      { id: 'voir', libelle: 'éclairer', donnePar: [{ outil: 'lampe' }] },
    ],
    recompenses: [{ id: 'r1', gemmes: 3, uneFois: true }],
    melanges: [{ id: 'tas', elements: ['p', 'q', 'r', 's', 't'] }],
    moments: [
      { id: 'arrivee', tranche: 1, lieu: 'a', fois: 'une', auto: true, pas: [{ t: 'effets', effets: [{ evenement: 'arrive' }, { donner: 'cle' }] }] },
      {
        id: 'ouvrir',
        tranche: 1,
        lieu: 'a',
        fois: 'une',
        si: { possede: 'cle' },
        pas: [
          {
            t: 'geste',
            geste: 'toucher',
            sur: 'porte-el',
            issues: [
              { id: 'bon', effets: [{ mettre: 'porte', a: 'ouverte' }, { recompense: 'r1' }, { evenement: 'porte.ouverte' }] },
              { id: 'rate', aide: true },
            ],
          },
        ],
      },
      { id: 'compter', tranche: 1, lieu: 'b', fois: 'repetable', quand: { repere: 'cloche' }, si: { evenement: 'compte', aujourdhui: true, max: 0 }, pas: [{ t: 'effets', effets: [{ ajouter: 'compteur', de: 1 }, { evenement: 'compte' }] }] },
      { id: 'fermer-vanne', tranche: 1, lieu: 'b', fois: 'une', pas: [{ t: 'effets', effets: [{ mettre: 'vanne', a: 'fermee' }] }] },
      { id: 'soulever', tranche: 1, lieu: 'b', fois: 'repetable', si: { mainsLibres: true }, pas: [{ t: 'effets', effets: [{ prendre: 'bloc' }, { prendre: 'bloc2' }] }] },
    ],
    defis: [],
    garanties: [{ type: 'ouvre', moment: 'ouvrir', alors: { fait: 'porte', vaut: 'ouverte' }, libelle: 'la porte s’ouvre' }],
  }
}
