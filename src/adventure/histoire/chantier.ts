/**
 * Le chantier à trois (Jérémie, 23/12) : quand Augustin et Firmin sont d'accord (la passe, ou les deux mots du matin
 * d'après la tempête), le barrage bas et le pont des piétons se construisent MORCEAU PAR MORCEAU, devant l'enfant, au
 * lieu d'apparaître après un écran noir.
 *
 * Deux plans à lire, un par voisin : d'abord le barrage de Firmin (à la hutte), puis le pont d'Augustin (rive ouest). Le
 * plan dit tout d'un coup ; l'enfant y lit QUEL morceau et DANS QUEL ORDRE. Les morceaux vont par deux, pareils à la taille
 * près (grosse ou petite, longue ou courte) : il faut lire l'adjectif. Rien d'autre ne dit la réponse : ni réplique, ni
 * caméra, ni objet qui brille.
 */
import type { Defi, FaitDef, Moment } from '../noyau/types'

interface Etape { bon: string; jumeau: string }
interface Partie { plan: string; defi: string; lieu: string; sur: string; qui: 'firmin' | 'augustin'; etapes: Etape[] }
/** Les morceaux de chaque plan, dans l'ordre ; `jumeau` : le même morceau, pas à la bonne taille. */
export const CHANTIER_A_TROIS: Partie[] = [
  { plan: 'chantier.plan-de-firmin', defi: 'petit-barrage', lieu: 'riviere.hutte', sur: 'barrage', qui: 'firmin', etapes: [
    { bon: 'grosse-poutre', jumeau: 'petite-poutre' },
    { bon: 'petite-passe', jumeau: 'grande-passe' },
  ] },
  { plan: 'chantier.plan-d-augustin', defi: 'pont-des-pietons', lieu: 'riviere.rive-ouest', sur: 'pont', qui: 'augustin', etapes: [
    { bon: 'longue-poutre', jumeau: 'courte-poutre' },
    { bon: 'petits-rondins', jumeau: 'gros-rondins' },
    { bon: 'longue-corde', jumeau: 'courte-corde' },
  ] },
]
export const CRANS_DU_CHANTIER = CHANTIER_A_TROIS.flatMap((p) => p.etapes).length

export const FAITS_CHANTIER: FaitDef[] = [{ id: 'chantier.crans', valeurs: 'nombre', depart: 0 }]

/**
 * Avant le plan, le voisin nomme chaque SORTE de morceau et dit à quoi elle sert (Jérémie, 23/12 : « C'est ça une passe ?
 * Il faut l'expliquer ») ; la page éclaire alors les deux tailles ENSEMBLE. Jamais une taille dans ces phrases (ni petit, ni
 * gros, ni long), jamais l'ordre du plan : c'est ce que l'enfant doit lire. PROPOSÉES (23/12).
 */
export const SORTES: { cle: string; qui: 'firmin' | 'augustin'; texte: string; morceaux: string[] }[] = [
  { cle: 'CT4', qui: 'firmin', texte: 'Ça, ce sont des passes : des portes pour laisser couler l’eau.', morceaux: ['petite-passe', 'grande-passe'] },
  { cle: 'CT5', qui: 'firmin', texte: 'Et ça, ce sont des poutres : elles retiennent l’eau.', morceaux: ['grosse-poutre', 'petite-poutre'] },
  { cle: 'CT6', qui: 'augustin', texte: 'Ça, ce sont des cordes, pour bien se tenir.', morceaux: ['longue-corde', 'courte-corde'] },
  { cle: 'CT7', qui: 'augustin', texte: 'Ça, ce sont des poutres, pour porter le pont.', morceaux: ['longue-poutre', 'courte-poutre'] },
  { cle: 'CT8', qui: 'augustin', texte: 'Et ça, ce sont des rondins : des bouts de bois tout ronds, pour marcher dessus.', morceaux: ['petits-rondins', 'gros-rondins'] },
]

const PAS_ENCORE = 'Pas encore ! Regarde bien l’ordre sur mon plan.'
const PAS_CE_MORCEAU = 'Hum… Ce morceau n’est pas sur mon plan. Relis-le bien !'
const OUVERT = { tous: [{ fait: 'riviere.voie', vaut: 'partagee' }, { fait: 'voisins.reconcilies' }, { fait: 'pont.etat', vaut: 'emporte' }] }

function partie(p: Partie, debut: number): Moment[] {
  const rang = (k: number) => ({ fait: 'chantier.crans', min: debut + k, max: debut + k })
  return [
    {
      id: p.plan,
      tranche: 2,
      lieu: p.lieu,
      fois: 'une',
      ancre: p.sur,
      si: { tous: [OUVERT, rang(0)] },
      pas: [
        // PROPOSÉES (23/12), à relire en jeu.
        p.qui === 'firmin'
          ? { t: 'dit', qui: 'firmin', texte: 'On commence par mon barrage !', emotion: { nom: 'enthousiasme', force: 2 }, cle: 'CT1' }
          : { t: 'dit', qui: 'augustin', texte: 'À mon pont, maintenant !', emotion: { nom: 'joie', force: 2 }, cle: 'CT2' },
        ...SORTES.filter((s) => s.qui === p.qui).map((s) => ({ t: 'dit' as const, qui: s.qui, texte: s.texte, emotion: { nom: 'tendresse' as const, force: 1 as const }, cle: s.cle })),
        { t: 'dit', qui: p.qui, texte: 'Lis mon plan, puis touche le bon morceau.', emotion: { nom: 'enthousiasme', force: 1 }, consigne: true, cle: p.qui === 'firmin' ? 'CT1b' : 'CT2b' },
        { t: 'defi', defi: p.defi },
      ],
    },
    ...p.etapes.map((e, k): Moment => ({
      id: `chantier.${e.bon}`,
      tranche: 2,
      lieu: p.lieu,
      fois: 'une',
      si: { tous: [OUVERT, { joue: p.plan }, rang(k)] },
      pas: [
        {
          t: 'geste',
          geste: 'toucher',
          sur: p.sur,
          defi: p.defi,
          issues: [
            {
              id: e.bon,
              montre: 'Brindille et Copeau l’apportent, on le hisse à trois, il est posé',
              effets: [{ ajouter: 'chantier.crans', de: 1 }, ...(p.qui === 'firmin' && k === p.etapes.length - 1 ? [{ mettre: 'barrage', a: 'avec-passe' }] : [])],
            },
            // Un morceau du plan, mais plus loin dans l'ordre ; ou un morceau qui n'y est pas.
            ...p.etapes.slice(k + 1).map((x) => ({ id: x.bon, aide: true as const, montre: 'il repart à sa place', dit: { qui: p.qui, texte: PAS_ENCORE, emotion: { nom: 'tendresse' as const, force: 1 as const } } })),
            ...p.etapes.map((x) => ({ id: x.jumeau, aide: true as const, montre: 'il repart à sa place', dit: { qui: p.qui, texte: PAS_CE_MORCEAU, emotion: { nom: 'curiosite' as const, force: 1 as const } } })),
          ],
        },
        ...(p.qui === 'firmin' && k === p.etapes.length - 1
          ? [{ t: 'dit' as const, qui: 'firmin', texte: 'Regardez ! Mon lac reste, et l’eau coule !', emotion: { nom: 'joie' as const, force: 3 as const }, cle: 'CT3' }] : []),
      ],
    })),
  ]
}

export const MOMENTS_CHANTIER: Moment[] = [
  ...partie(CHANTIER_A_TROIS[0], 0),
  ...partie(CHANTIER_A_TROIS[1], CHANTIER_A_TROIS[0].etapes.length),
  {
    id: 'pont-partage',
    tranche: 2,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    auto: true,
    si: { tous: [OUVERT, { fait: 'chantier.crans', min: CRANS_DU_CHANTIER }] },
    pas: [
      { t: 'dit', qui: 'augustin', texte: 'Ce pont est solide parce que nous l’avons construit ensemble.', emotion: { nom: 'fierte', force: 2 }, parceQue: true },
      { t: 'dit', qui: 'augustin', texte: 'Passe la première, Plume !', emotion: { nom: 'joie', force: 2 } },
      {
        t: 'effets',
        effets: [
          { mettre: 'pont.etat', a: 'repare' },
          { si: { fait: 'pont.solidite', vaut: 'aucune' }, alors: [{ mettre: 'pont.solidite', a: 'legere' }] },
          { evenement: 'pont.partage', public: true },
        ],
      },
      // ACCROCHES (la passe, hors de ce lot) : un petit lac sans île, pas de train ; le CHENAL en barque vers la forêt ;
      // réconciliation tôt : les deux familles aident Plume ensuite (la nuit de tempête).
    ],
  },
]

const adjectifs = ['adjectif sauté (grosse/petite, longue/courte)', 'ordre']
export const DEFIS_CHANTIER: Defi[] = [
  {
    id: 'petit-barrage',
    tranche: 2,
    but: 'lire le plan de Firmin : quel morceau du barrage bas, et dans quel ordre',
    attendu: { type: 'ordre', elements: CHANTIER_A_TROIS[0].etapes.map((e) => e.bon) },
    consigne: 'attachee',
    reponse: 'geste',
    mots: ['grosse', 'poutre', 'petite', 'passe'],
    constantes: ['grosse poutre', 'petite passe'],
    erreurs: adjectifs,
    versions: {
      // Proposées (23/12), à relire.
      P1: { texte: '1. Une grosse poutre\n2. Une petite passe' },
      P3: { texte: '1. Pose une grosse poutre en travers de l’eau.\n2. Mets une petite passe : l’eau doit couler un peu.' },
      P5: { texte: 'Mon barrage sera bas, pour que l’eau coule jusqu’au moulin.\n1. D’abord, une grosse poutre en travers de la rivière : elle retient mon lac.\n2. Ensuite, sur le côté, une petite passe. Si elle est trop large, mon lac se vide !' },
    },
  },
  {
    id: 'pont-des-pietons',
    tranche: 2,
    but: 'lire le plan d’Augustin : quel morceau du pont des piétons, et dans quel ordre',
    attendu: { type: 'ordre', elements: CHANTIER_A_TROIS[1].etapes.map((e) => e.bon) },
    consigne: 'attachee',
    reponse: 'geste',
    mots: ['longue', 'poutre', 'petits', 'rondins', 'corde'],
    constantes: ['longue poutre', 'petits rondins', 'longue corde'],
    erreurs: adjectifs,
    versions: {
      // Proposées (23/12), à relire.
      P1: { texte: '1. Une longue poutre\n2. Des petits rondins\n3. Une longue corde' },
      P3: { texte: '1. Pose une longue poutre au bord du pont.\n2. Bouche le trou avec des petits rondins.\n3. Attache une longue corde pour se tenir.' },
      P5: { texte: '1. D’abord, une longue poutre : elle doit aller d’une pile à l’autre.\n2. Ensuite, des petits rondins bien serrés, pour boucher le trou sans trébucher.\n3. Pour finir, une longue corde sur les piquets : on s’y tient quand il y a du vent.' },
    },
  },
]
/** Pendant qu'on choisit : le papier se relit. PROPOSÉE (23/12). */
export const RAPPEL_DU_CHANTIER = { qui: 'plume', texte: 'Si tu ne te souviens plus du plan, touche ici : on peut le relire !', emotion: { nom: 'tendresse' as const, force: 1 as const } }
