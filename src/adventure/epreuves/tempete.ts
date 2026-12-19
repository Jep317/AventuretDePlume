import type { Condition, Effet, Histoire } from '../noyau/types'
import { auMoinsDeux, auMoinsUn, base, lieu } from './commun'

/**
 * Nuit de tempête : répartir une équipe.
 * Quatre personnages, trois postes. Des faits nommés : A et B sont fâchés
 * (ensemble, leur poste échoue), C et D s'entendent bien (ensemble au phare,
 * il brille plus fort), A est costaud (il tient la digue seul, sinon il en faut deux). Le résultat de chaque poste dépend
 * de qui s'y trouve ; il est figé au matin dans des faits (le passé ne change plus).
 * Un poste raté laisse une trace (une scène « parce que »), jamais un blocage.
 */
export const EQUIPE = ['a', 'b', 'c', 'd'] as const
export const POSTES = ['digue', 'grenier', 'phare'] as const

const poste = (p: string) => `poste.${p}`
const tous = EQUIPE.map(poste)
/** A et B, fâchés, sont au même poste `x`. */
const dispute = (x: string): Condition => ({ tous: [{ fait: 'fache.a-b' }, { fait: poste('a'), vaut: x }, { fait: poste('b'), vaut: x }] })

export function tempete(): Histoire {
  const h = base('epreuve-tempete', [lieu('refuge')])
  h.personnages = EQUIPE.map((p) => ({ id: p, nom: p.toUpperCase(), espece: 'essai' }))
  h.faits = [
    ...EQUIPE.map((p) => ({ id: poste(p), valeurs: ['aucun', ...POSTES], depart: 'aucun' })),
    { id: 'fache.a-b', valeurs: 'oui-non', depart: true, libelle: 'A et B sont fâchés' },
    { id: 'amis.c-d', valeurs: 'oui-non', depart: true, libelle: 'C et D s’entendent bien' },
    { id: 'costaud.a', valeurs: 'oui-non', depart: true, libelle: 'A est costaud' },
    { id: 'tempete', valeurs: ['a-venir', 'passee'], depart: 'a-venir', definitif: ['passee'] },
    { id: 'bilan.digue', valeurs: ['aucun', 'tenue', 'rompue'], depart: 'aucun' },
    { id: 'bilan.grenier', valeurs: ['aucun', 'sauve', 'mouille'], depart: 'aucun' },
    { id: 'bilan.phare', valeurs: ['aucun', 'brillant', 'allume', 'eteint'], depart: 'aucun' },
  ]
  h.vues = [
    {
      id: 'resultat.digue',
      valeurs: ['tenue', 'rompue'],
      regles: [
        { si: dispute('digue'), vaut: 'rompue' },
        { si: auMoinsDeux(tous, 'digue'), vaut: 'tenue' },
        { si: { tous: [{ fait: 'costaud.a' }, { fait: poste('a'), vaut: 'digue' }] }, vaut: 'tenue' },
      ],
      defaut: 'rompue',
    },
    {
      id: 'resultat.grenier',
      valeurs: ['sauve', 'mouille'],
      regles: [
        { si: dispute('grenier'), vaut: 'mouille' },
        { si: auMoinsUn(tous, 'grenier'), vaut: 'sauve' },
      ],
      defaut: 'mouille',
    },
    {
      id: 'resultat.phare',
      valeurs: ['brillant', 'allume', 'eteint'],
      regles: [
        { si: dispute('phare'), vaut: 'eteint' },
        { si: { tous: [{ fait: 'amis.c-d' }, { fait: poste('c'), vaut: 'phare' }, { fait: poste('d'), vaut: 'phare' }] }, vaut: 'brillant' },
        { si: auMoinsUn(tous, 'phare'), vaut: 'allume' },
      ],
      defaut: 'eteint',
    },
  ]
  const avant: Condition = { fait: 'tempete', vaut: 'a-venir' }
  const figer = (p: string, valeurs: string[]): Effet[] =>
    valeurs.map((v) => ({ si: { vue: `resultat.${p}`, vaut: v }, alors: [{ mettre: `bilan.${p}`, a: v }] }))
  h.moments = [
    {
      id: 'placer',
      tranche: 1,
      fois: 'repetable',
      si: avant,
      pas: [{ t: 'choix', options: EQUIPE.flatMap((p) => POSTES.map((x) => ({ id: `${p}-${x}`, bouton: `${p.toUpperCase()} → ${x}`, si: { non: { fait: poste(p), vaut: x } }, effets: [{ mettre: poste(p), a: x }] }))) }],
    },
    {
      id: 'la-nuit',
      tranche: 1,
      fois: 'une',
      si: { tous: [avant, ...tous.map((f): Condition => ({ fait: f, parmi: [...POSTES] }))] },
      pas: [
        {
          t: 'choix',
          options: [
            {
              id: 'lancer',
              bouton: 'Toute l’équipe est en place',
              effets: [
                ...figer('digue', ['tenue', 'rompue']),
                ...figer('grenier', ['sauve', 'mouille']),
                ...figer('phare', ['brillant', 'allume', 'eteint']),
                { mettre: 'tempete', a: 'passee' },
                { evenement: 'tempete.passee', public: true },
                { dormir: true },
              ],
            },
          ],
        },
      ],
    },
    // Les traces : chaque poste raté se voit le lendemain, avec sa raison.
    { id: 'trace-digue', tranche: 1, fois: 'une', auto: true, scene: true, si: { fait: 'bilan.digue', vaut: 'rompue' }, pas: [{ t: 'dit', qui: 'a', texte: 'La digue a cédé, parce qu’il manquait du monde ou qu’on se disputait.', parceQue: true }, { t: 'effets', effets: [{ evenement: 'trace', avec: { poste: 'digue' } }] }] },
    { id: 'trace-grenier', tranche: 1, fois: 'une', auto: true, scene: true, si: { fait: 'bilan.grenier', vaut: 'mouille' }, pas: [{ t: 'dit', qui: 'c', texte: 'Le grain est mouillé, parce que personne n’a pu le protéger.', parceQue: true }, { t: 'effets', effets: [{ evenement: 'trace', avec: { poste: 'grenier' } }] }] },
    { id: 'trace-phare', tranche: 1, fois: 'une', auto: true, scene: true, si: { fait: 'bilan.phare', vaut: 'eteint' }, pas: [{ t: 'dit', qui: 'd', texte: 'Le phare s’est éteint, parce que personne ne l’a gardé allumé.', parceQue: true }, { t: 'effets', effets: [{ evenement: 'trace', avec: { poste: 'phare' } }] }] },
    // La suite de l'histoire, quelle qu'ait été la nuit.
    { id: 'le-lendemain', tranche: 1, fois: 'une', si: { fait: 'tempete', vaut: 'passee' }, pas: [{ t: 'choix', options: [{ id: 'continuer', bouton: 'Continuer', effets: [{ evenement: 'suite' }] }] }] },
  ]
  h.garanties = [{ type: 'seul-auteur', evenement: 'tempete.passee', moment: 'la-nuit', libelle: 'seule la nuit fait passer la tempête' }]
  return h
}
