import type { Condition, Histoire } from '../noyau/types'
import { base, lieu } from './commun'

/**
 * Grottes : une exploration avec des capacités.
 * Deux chemins mènent au fond. Le passage sombre demande une lumière (un
 * compagnon qui éclaire, ou une lampe achetée) ou un guide qu'on appelle ;
 * l'éboulis demande de porter lourd (un compagnon fort, ou un sac acheté) ou
 * un outil trouvé sur place. Au fond, on noue une corde : le passage sombre
 * reste ouvert pour toujours, dans les deux sens, sans lumière ni guide.
 * On revient toujours vers la lumière sans condition.
 */
export function grottes(compagnons: { eclaire: string; fort: string }, achats: { lampe: string; sac: string }): Histoire {
  const h = base('epreuve-grottes', [
    lieu('dehors', 'entree'),
    lieu('entree', 'dehors', 'salle'),
    { id: 'salle', region: 'epreuve', tranche: 1, sorties: [{ vers: 'entree' }] },
    { id: 'passage', region: 'epreuve', tranche: 1, sorties: [{ vers: 'salle' }, { vers: 'fond' }] },
    { id: 'eboulis', region: 'epreuve', tranche: 1, sorties: [{ vers: 'salle' }, { vers: 'fond' }] },
    lieu('fond', 'passage', 'eboulis'),
  ])
  const sombre: Condition = { un: [{ capacite: 'eclairer' }, { avec: 'guide' }, { fait: 'corde', vaut: 'posee' }] }
  const lourd: Condition = { un: [{ capacite: 'porter-lourd' }, { possede: 'pioche' }] }
  const salle = h.lieux.find((l) => l.id === 'salle')
  salle?.sorties.push({ vers: 'passage', si: sombre }, { vers: 'eboulis', si: lourd })
  const fond = h.lieux.find((l) => l.id === 'fond')
  if (fond) fond.sorties = [{ vers: 'passage', si: sombre }, { vers: 'eboulis' }]
  h.personnages = [{ id: 'guide', nom: 'Guide', espece: 'essai' }]
  h.objets = [{ id: 'pioche', nom: 'pioche', encombrant: false }]
  h.capacites = [
    { id: 'eclairer', libelle: 'éclairer', donnePar: [{ compagnon: compagnons.eclaire }, { porte: achats.lampe, achat: true }] },
    { id: 'porter-lourd', libelle: 'porter lourd', donnePar: [{ compagnon: compagnons.fort }, { porte: achats.sac, achat: true }] },
  ]
  h.faits = [{ id: 'corde', valeurs: ['absente', 'posee'], depart: 'absente', definitif: ['posee'] }]
  h.elements = [
    { id: 'cloche', lieu: 'entree', etats: [{ id: 'immobile' }] },
    { id: 'gravats', lieu: 'salle', etats: [{ id: 'fouilles', si: { possede: 'pioche' } }, { id: 'intacts' }] },
  ]
  h.moments = [
    { id: 'appeler-le-guide', tranche: 1, lieu: 'entree', fois: 'repetable', si: { non: { avec: 'guide' } }, pas: [{ t: 'geste', geste: 'maintenir', sur: 'cloche', issues: [{ id: 'sonne', effets: [{ accompagne: 'guide' }] }] }] },
    { id: 'trouver-la-pioche', tranche: 1, lieu: 'salle', fois: 'une', pas: [{ t: 'geste', geste: 'toucher', sur: 'gravats', issues: [{ id: 'trouve', effets: [{ donner: 'pioche' }] }] }] },
    { id: 'au-fond', tranche: 1, lieu: 'fond', fois: 'une', auto: true, pas: [{ t: 'effets', effets: [{ evenement: 'fond.atteint' }] }] },
    { id: 'nouer-la-corde', tranche: 1, lieu: 'fond', fois: 'une', pas: [{ t: 'choix', options: [{ id: 'nouer', bouton: 'Nouer la corde', effets: [{ mettre: 'corde', a: 'posee' }, { accompagne: null }] }] }] },
  ]
  return h
}
