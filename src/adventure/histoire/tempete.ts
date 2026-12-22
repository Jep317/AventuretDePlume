import type { Emotion } from '../noyau/emotions'
import type { Condition, Defi, Effet, Element, FaitDef, Moment, Personnage, VueDef } from '../noyau/types'

/**
 * La nuit de tempête (lot TM, 21/12). Sur le modèle de l'épreuve `epreuves/tempete.ts` (équipe, postes, fâchés,
 * bilans figés au matin, traces « parce que »). Préparation validée par Jérémie le 21/12 à 22 h 29 (Q1-Q3, Q5-Q7) :
 * - l'alerte vient du baromètre (rive-est.ts, `tempete.annoncee`) ; le retour à la poste est une courte cinématique,
 *   quelle que soit la traversée ; la nuit se joue depuis la poste (quartier général, Barnabé plâtré, grand plan de l'île) ;
 * - Plume pose les portraits des aides sur le plan ; trois veilles ; à chacune, Margot dit où ça va le plus mal, Plume
 *   va à UN lieu proche et y fait sa tâche, puis revient ; entre deux veilles, on peut déplacer les portraits ;
 * - alpage et observatoire sont lointains : Plume n'y monte pas, elle y envoie des aides ;
 * - voie A : le danger à la rivière, c'est la hutte inondée ; voie B : le grand barrage tient ou cède (le lac baisse) ;
 * - pas de poste au phare : sa lentille dort dans la vieille remise du port ;
 * - au matin, chaque poste est protégé ou abîmé, jamais puni : deux suites de même valeur, figées pour toujours.
 *
 * RÈGLE VALIDÉE (Jérémie, 21/12 22 h 33 et 22 h 37) : on ne peut PAS tout sauver, et les choix de Plume mènent à des
 * chemins différents. Il y a trop de postes pour l'équipe : il faut plus de paires d'ailes et de pattes (`MAINS`, 14 en
 * tout) qu'il n'y a d'aides (10 au plus) et de veilles de Plume (3). Chaque poste protégé OU abîmé ouvre une suite à
 * lui (une piste, un objet, une quête), jamais la même chose deux fois. Toute la règle d'une nuit tient dans les
 * tableaux ci-dessous (qui vient, ce qu'il sait faire, ce dont chaque poste a besoin, qui se dispute).
 * Réconciliations personnalisées (Q4, validée) : à la fin de ce fichier.
 * Toutes les répliques, étiquettes et vignettes de ce fichier sont PROPOSÉES : à relire en jeu par Jérémie. Les petits
 * mots d'appel, les mots des aides et les nouvelles de Margot sont « à écrire ». La voix ne lit jamais un texte à lire.
 */
const A = 2

// ─── La règle de la nuit ──────────────────────────────────────────
export const POSTES = ['port', 'remise', 'boulangerie', 'riviere', 'alpage', 'observatoire'] as const
export type Poste = (typeof POSTES)[number]

/** Les postes où Plume peut aller elle-même (les deux autres sont dans la montagne, fermée jusqu'après la tempête). */
const POSTES_DE_PLUME = {
  port: { lieu: 'port.ponton', sur: 'bitte-d-amarrage', geste: 'tourner' },
  boulangerie: { lieu: 'village.boulangerie', sur: 'volets', geste: 'maintenir' },
  riviere: { lieu: 'riviere.hutte', sur: 'grosse-branche', geste: 'maintenir' },
} as const
type PosteDePlume = keyof typeof POSTES_DE_PLUME

const voie = (v: string): Condition => ({ fait: 'riviere.voie', vaut: v })
const place = (aide: string) => `tempete.place.${aide}`

/**
 * Les aides (un portrait chacun ; Noisette et Moka ensemble, Copeau et Brindille ensemble). `sait` : ce qu'ils savent
 * faire (leur mot, à écrire, le dit, avec ce qu'ils ne savent pas faire). `vient` : sans condition, toujours là.
 */
const AIDES: Record<string, { nom: string; sait: string[]; vient?: Condition }> = {
  rosalie: { nom: 'Rosalie', sait: ['porter'], vient: { fait: 'rosalie.a-retrouve-sa-recette' } },
  // La tournée (incohérence 7) : pour l'instant, Barnabé l'appelle toujours.
  hector: { nom: 'Hector', sait: ['en-haut'] },
  capitaine: { nom: 'Capitaine Écaille', sait: ['noeuds'], vient: { fait: 'capitaine.a-des-nouvelles' } },
  ondine: { nom: 'Ondine', sait: ['noeuds', 'nager'] },
  perle: { nom: 'Perle', sait: ['noeuds', 'nager'] },
  // Fâché avec Plume en voie B : il vient si Lola le lui demande (Lola posée sur le plan).
  augustin: { nom: 'Augustin', sait: ['porter', 'nager'], vient: { un: [{ non: voie('firmin') }, { non: { fait: place('lola'), vaut: 'aucun' } }] } },
  lola: { nom: 'Lola', sait: ['en-haut'] },
  // Fâché avec Plume en voie A : il vient si Brindille le lui demande (elle a repêché la planche en cachette).
  firmin: { nom: 'Firmin', sait: ['bois', 'nager'], vient: { un: [{ non: voie('augustin') }, { non: { fait: place('castors'), vaut: 'aucun' } }] } },
  castors: { nom: 'Copeau et Brindille', sait: ['bois', 'nager'] },
  ecureuils: { nom: 'Noisette et Moka', sait: ['foret', 'en-haut'] },
}

/** Ce dont chaque poste a besoin : au moins un aide qui sait le faire, et assez de monde (`MAINS`). */
const BESOINS: Record<Poste, string> = {
  port: 'noeuds',
  remise: 'en-haut',
  boulangerie: 'porter',
  riviere: 'bois',
  alpage: 'foret',
  observatoire: 'en-haut',
}

/**
 * Combien il faut être à chaque poste (Plume compte pour une, là où elle est venue pendant une veille). 14 en tout : plus
 * que 10 aides et 3 veilles de Plume. On ne peut pas tout sauver.
 */
const MAINS: Record<Poste, number> = { port: 2, remise: 2, boulangerie: 3, riviere: 3, alpage: 2, observatoire: 2 }

/** Ceux qui se disputent s'ils sont au même poste sans Plume. */
const FACHES: { a: string; b: string; si: Condition }[] = [
  { a: 'augustin', b: 'firmin', si: { non: { fait: 'voisins.reconcilies' } } },
  { a: 'ondine', b: 'perle', si: { non: { fait: 'perle.a-vu-ondine-naviguer' } } },
]

export const TEMPETE = { POSTES, POSTES_DE_PLUME, AIDES, BESOINS, MAINS, FACHES }

// ─── Les faits et les vues ──────────────────────────────────────────
const plumeAAide = (p: string) => `tempete.plume-a-aide.${p}`
const bilan = (p: string) => `tempete.bilan.${p}`
const resultat = (p: string) => `tempete.resultat.${p}`
const ici = (aide: string, p: string): Condition => ({ fait: place(aide), vaut: p })
const quelquUn = (p: string): Condition => ({ un: Object.keys(AIDES).map((a) => ici(a, p)) })
const dispute = (p: string): Condition => ({ un: FACHES.map((f) => ({ tous: [f.si, ici(f.a, p), ici(f.b, p)] })) })
const sait = (p: Poste): Condition => ({ un: Object.entries(AIDES).filter(([, x]) => x.sait.includes(BESOINS[p])).map(([a]) => ici(a, p)) })

export const FAITS_TEMPETE: FaitDef[] = [
  // La nuit commence au retour à la poste, finit au matin d'après ; ni l'un ni l'autre ne se défait.
  { id: 'tempete.commencee', valeurs: 'oui-non', depart: false, definitif: [true] },
  { id: 'tempete.passee', valeurs: 'oui-non', depart: false, definitif: [true] },
  { id: 'tempete.veilles', valeurs: 'nombre', depart: 0 },
  // Où Plume est partie pour la veille en cours (« aucun » : au quartier général).
  { id: 'tempete.plume', valeurs: ['aucun', ...Object.keys(POSTES_DE_PLUME)], depart: 'aucun' },
  ...Object.keys(POSTES_DE_PLUME).map((p): FaitDef => ({ id: plumeAAide(p), valeurs: 'oui-non', depart: false })),
  ...Object.keys(AIDES).map((a): FaitDef => ({ id: place(a), valeurs: ['aucun', ...POSTES], depart: 'aucun' })),
  // Le passé ne change plus : figés au matin.
  ...POSTES.map((p): FaitDef => ({ id: bilan(p), valeurs: ['aucun', 'protege', 'abime'], depart: 'aucun', definitif: ['protege', 'abime'] })),
  // Figés au matin : deux fâchés qui ont travaillé ensemble, avec Plume venue à leur poste (réconciliations, Q4).
  { id: 'tempete.voisins-ensemble', valeurs: 'oui-non', depart: false, definitif: [true], libelle: 'Augustin et Firmin ont travaillé ensemble pendant la tempête' },
  { id: 'tempete.loutres-ensemble', valeurs: 'oui-non', depart: false, definitif: [true], libelle: 'Ondine et Perle ont amarré le bateau ensemble pendant la tempête' },
  // La réconciliation de la tempête (C, D, E sans le vieux plan) : les poutres partagées, sans le chenal du vieux plan.
  { id: 'riviere.sans-chenal', valeurs: 'oui-non', depart: false, definitif: [true], libelle: 'Augustin et Firmin se sont réconciliés après la tempête' },
]

/** Au moins `n` de ces conditions sont vraies. */
function auMoins(n: number, cs: Condition[]): Condition {
  const combis = (k: number, de: number): Condition[][] => (k === 0 ? [[]] : cs.slice(de).flatMap((c, i) => combis(k - 1, de + i + 1).map((r) => [c, ...r])))
  return { un: combis(n, 0).map((t) => ({ tous: t })) }
}
const plumeVenue = (p: string): Condition[] => (p in POSTES_DE_PLUME ? [{ fait: plumeAAide(p) }] : [])
/** Ceux qui comptent à un poste : les aides posés là, et Plume si elle y est venue. */
const mains = (p: Poste): Condition[] => [...Object.keys(AIDES).map((a) => ici(a, p)), ...plumeVenue(p)]

/**
 * Le résultat d'un poste : deux fâchés ensemble sans Plume → abîmé (avec elle, ils travaillent ensemble) ; quelqu'un
 * qui sait faire, et assez de monde → protégé ; sinon abîmé.
 */
export const VUES_TEMPETE: VueDef[] = [
  ...POSTES.map((p): VueDef => ({
    id: resultat(p),
    valeurs: ['protege', 'abime'],
    regles: [
      { si: { tous: [dispute(p), ...plumeVenue(p).map((c): Condition => ({ non: c }))] }, vaut: 'abime' },
      { si: { tous: [sait(p), auMoins(MAINS[p], mains(p))] }, vaut: 'protege' },
    ],
    defaut: 'abime',
  })),
  // Ce que Margot annonce : le poste proche où ça va le plus mal (dans cet ordre), sinon « aucun ».
  {
    id: 'tempete.pire',
    valeurs: ['aucun', ...Object.keys(POSTES_DE_PLUME)],
    regles: (['riviere', 'port', 'boulangerie'] as PosteDePlume[]).map((p) => ({ si: { vue: resultat(p), vaut: 'abime' }, vaut: p })),
    defaut: 'aucun',
  },
]

/**
 * Les suites, une par poste et par issue (jamais la même chose deux fois). Chaque piste ouvre un chapitre plus tard.
 * Poste → [protégé, abîmé].
 */
export const SUITES: Record<Poste, [string, string]> = {
  // Le capitaine garde la lentille dans sa remise : une quête avec lui, plus tard / le toit envolé la découvre tout de suite.
  remise: ['piste.lentille-du-capitaine', 'lentille.trouvee'],
  // Le bateau reste au ponton / il a dérivé jusqu'à la crique de la plage est : le renflouer avec les loutres.
  port: ['bateau.au-ponton', 'piste.bateau-a-la-crique'],
  // Le gâteau de la fête habituel / une autre recette à inventer avec Rosalie.
  boulangerie: ['gateau.habituel', 'recette.a-inventer'],
  // Le barrage ou la hutte tiennent / le lac baisse (voie B) ou la hutte est inondée (les autres voies).
  riviere: ['riviere.a-tenu', 'riviere.a-deborde'],
  // Les chèvres sont à l'abri, Gisèle remercie / Chevrette s'échappe : on l'aperçoit chaque jour, retrouvée au sommet.
  alpage: ['chevres.a-l-abri', 'piste.chevrette'],
  // Les miroirs intacts : une lumière rose pour la fête / les éclats : une guirlande qui scintille.
  observatoire: ['lumiere.rose', 'eclats.guirlande'],
}
export const CONNAISSANCES_TEMPETE = [...Object.values(SUITES).flat(), 'germe.hutte-perchee', 'germe.moulin-a-vent']

const enCours: Condition = { tous: [{ fait: 'tempete.commencee' }, { non: { fait: 'tempete.passee' } }] }

// ─── Les éléments (étiquettes PROPOSÉES) ───────────────────────────
const ETIQUETTES: Record<Poste, string> = { port: 'port', remise: 'remise', boulangerie: 'boulangerie', riviere: 'rivière', alpage: 'alpage', observatoire: 'observatoire' }
const bilanVaut = (p: Poste, v: string): Condition => ({ fait: bilan(p), vaut: v })

export const ELEMENTS_TEMPETE: Element[] = [
  // Le grand plan de l'île, au mur du quartier général : un emplacement par poste, où l'on pose les portraits.
  {
    id: 'plan-de-l-ile',
    lieu: 'village.poste',
    etats: [{ id: 'nuit', si: enCours }, { id: 'range' }],
    emplacements: 'un emplacement par poste, avec son nom ; les portraits des aides à côté',
    gestes: 'glisser un portrait sur un emplacement (ou le reprendre)',
    ecriture: 'imprimerie',
    cases: POSTES.map((p) => ({ id: p, etiquette: ETIQUETTES[p] })),
  },
  { id: 'porte-de-la-poste', lieu: 'village.poste', etats: [{ id: 'porte' }], gestes: 'toucher pour partir à un poste' },
  { id: 'bitte-d-amarrage', lieu: 'port.ponton', etats: [{ id: 'nuit', si: enCours }, { id: 'calme' }], gestes: 'tourner la corde autour (nœud d’amarrage)' },
  {
    id: 'volets',
    lieu: 'village.boulangerie',
    etats: [{ id: 'claquent', si: enCours }, { id: 'accroches', si: bilanVaut('boulangerie', 'protege') }, { id: 'ouverts' }],
    gestes: 'maintenir le volet contre le vent pendant qu’on l’accroche',
  },
  {
    id: 'grosse-branche',
    lieu: 'riviere.hutte',
    etats: [{ id: 'dans-l-eau', si: enCours }, { id: 'tiree', si: bilanVaut('riviere', 'protege') }, { id: 'absente' }],
    gestes: 'maintenir la lanterne levée pendant que l’équipe tire la branche',
  },
  {
    id: 'vieille-remise',
    lieu: 'port.quai',
    etats: [{ id: 'toit-envole', si: bilanVaut('remise', 'abime') }, { id: 'fermee' }],
    gestes: 'toucher pour regarder dedans (la lentille du vieux phare)',
  },
]

// ─── Les moments ────────────────────────────────────────────────────
const auQG: Condition = { tous: [enCours, { joue: 'le-quartier-general' }, { fait: 'tempete.plume', vaut: 'aucun' }] }

/** Figer le résultat d'un poste au matin. */
const figer = (p: Poste): Effet[] => ['protege', 'abime'].map((v) => ({ si: { vue: resultat(p), vaut: v }, alors: [{ mettre: bilan(p), a: v }] }))

/** Margot annonce le pire, poste par poste. Texte de ses nouvelles : à écrire (un petit texte à lire, P1/P3/P5). */
const MONTRE_PIRE: Record<PosteDePlume, string> = {
  riviere: 'Margot entre par la fenêtre, trempée : à la rivière, l’eau monte',
  port: 'Margot entre par la fenêtre, trempée : au port, le bateau tire sur sa corde',
  boulangerie: 'Margot entre par la fenêtre, trempée : à la boulangerie, les volets claquent',
}

const VIGNETTES: Record<PosteDePlume, { dans: string; tache: string; fait: string }> = {
  port: { dans: 'au ponton, les vagues secouent le bateau des loutres', tache: 'Plume tourne la corde autour de la bitte, comme Ondine le lui a montré', fait: 'le nœud tient' },
  boulangerie: { dans: 'à la boulangerie, le vent arrache les volets', tache: 'Plume maintient le volet contre le mur pendant qu’on l’accroche', fait: 'le volet est accroché' },
  riviere: { dans: 'à la rivière, une grosse branche fonce vers la hutte', tache: 'Plume lève la lanterne bien haut pendant que l’équipe tire la branche', fait: 'la branche est sur la berge' },
}

const tache = (p: PosteDePlume): Moment => {
  const { lieu, sur, geste } = POSTES_DE_PLUME[p]
  const v = VIGNETTES[p]
  return {
    id: `veille.${p}`,
    tranche: A,
    lieu,
    fois: 'repetable',
    ancre: sur,
    si: { tous: [enCours, { fait: 'tempete.plume', vaut: p }] },
    pas: [
      { t: 'temps', montre: `dans la nuit et la pluie, ${v.dans}` },
      { t: 'temps', si: { non: quelquUn(p) }, montre: 'personne n’est venu ici : Plume est toute seule' },
      // Deux fâchés au même poste : avec Plume, ils tirent ensemble (la suite au matin).
      { t: 'temps', si: dispute(p), montre: 'les deux fâchés se regardent de travers ; Plume se met entre eux, et ils tirent ensemble' },
      ...(p === 'port' ? [{ t: 'a-ecrire' as const, quoi: 'les étapes du nœud d’amarrage dessinées par Ondine (un texte à lire, P1/P3/P5)' }] : []),
      { t: 'geste', geste, sur, issues: [{ id: 'fait', montre: `${v.tache} ; ${v.fait}` }] },
      { t: 'temps', montre: 'Plume rentre à la poste, ruisselante' },
      {
        t: 'effets',
        effets: [
          { mettre: plumeAAide(p), a: true },
          { ajouter: 'tempete.veilles', de: 1 },
          { mettre: 'tempete.plume', a: 'aucun' },
          { evenement: 'tempete.veille', avec: { poste: p } },
          { aller: 'village.poste' },
        ],
      },
    ],
  }
}

/** Un portrait posé sur le plan : une issue par poste, et « reprendre » (le portrait revient à côté du plan). */
const placer = ([aide, x]: [string, (typeof AIDES)[string]]): Moment => ({
  id: `placer.${aide}`,
  tranche: A,
  lieu: 'village.poste',
  fois: 'repetable',
  ancre: 'plan-de-l-ile',
  si: { tous: [auQG, { fait: 'tempete.veilles', max: 2 }, ...(x.vient ? [x.vient] : [])] },
  pas: [
    {
      t: 'geste',
      geste: 'glisser',
      sur: 'plan-de-l-ile',
      issues: [
        ...POSTES.map((p) => ({ id: p, si: { non: ici(aide, p) }, montre: `le portrait de ${x.nom} sur « ${ETIQUETTES[p]} »`, effets: [{ mettre: place(aide), a: p }] })),
        { id: 'reprendre', si: { non: ici(aide, 'aucun') }, montre: `le portrait de ${x.nom} revient à côté du plan`, effets: [{ mettre: place(aide), a: 'aucun' }] },
      ],
    },
  ],
})

/** Au matin, chaque poste se voit, avec sa raison (scènes « parce que », PROPOSÉES). */
const SCENES: { poste: Poste; lieu?: string; qui: string; protege: string; abime: string; ressenti: Record<'protege' | 'abime', Emotion> }[] = [
  { poste: 'port', lieu: 'port.ponton', qui: 'perle', protege: 'Le bateau est resté au ponton, parce que le nœud a tenu toute la nuit.', abime: 'Le bateau a filé dans la nuit, parce que la corde a glissé. Il doit être quelque part sur la côte…', ressenti: { protege: { nom: 'joie', force: 2, nuance: 'soulagée' }, abime: { nom: 'tristesse', force: 2, nuance: 'inquiète pour le bateau' } } },
  { poste: 'remise', lieu: 'port.quai', qui: 'capitaine', protege: 'Ma vieille remise a tenu, parce que quelqu’un a accroché le toit. Un jour, je te montrerai ce que j’y garde…', abime: 'Le toit s’est envolé, parce que personne n’a pu l’accrocher. Mais regarde ce qui brille là-dessous : la lentille du vieux phare !', ressenti: { protege: { nom: 'tendresse', force: 1, nuance: 'mystérieux' }, abime: { nom: 'surprise', force: 2, nuance: 'tristesse puis émerveillement' } } },
  { poste: 'boulangerie', lieu: 'village.boulangerie', qui: 'rosalie', protege: 'Ma farine est au sec, parce qu’on a tout monté à l’étage. Le gâteau de la fête est sauvé !', abime: 'Ma farine est toute mouillée, parce que personne n’a pu monter les sacs. Il va falloir inventer une autre recette…', ressenti: { protege: { nom: 'joie', force: 3 }, abime: { nom: 'tristesse', force: 2, nuance: 'courageuse' } } },
  { poste: 'alpage', qui: 'margot', protege: 'Là-haut, les chèvres sont à l’abri, parce que quelqu’un les a rentrées ! Gisèle dit merci !', abime: 'Là-haut, Chevrette s’est échappée, parce que personne n’est monté rentrer les chèvres ! On la voit sauter sur les rochers !', ressenti: { protege: { nom: 'joie', force: 2 }, abime: { nom: 'inquietude', force: 2, nuance: 'bavarde, exagère' } } },
  { poste: 'observatoire', qui: 'margot', protege: 'Les miroirs du professeur sont intacts, parce que quelqu’un les a couverts ! Ils brillent tout roses au soleil !', abime: 'Des miroirs du professeur se sont fêlés, parce que personne ne les a couverts. Les éclats brillent partout !', ressenti: { protege: { nom: 'joie', force: 2 }, abime: { nom: 'tristesse', force: 2 } } },
]
/** La rivière dépend de la voie du pont (Q5) : voie A, la hutte ; voie B, le grand barrage ; sinon la hutte et le barrage bas. */
const SCENES_RIVIERE: { si: Condition; id: string; protege: string; abime: string; ressenti: Record<'protege' | 'abime', Emotion> }[] = [
  { id: 'firmin', si: voie('firmin'), protege: 'Mon grand barrage a tenu, parce qu’on a tiré la branche à temps !', abime: 'Mon grand barrage a cédé, parce que la branche l’a frappé. Le lac a baissé…', ressenti: { protege: { nom: 'fierte', force: 3, nuance: 'vantard, soulagé' }, abime: { nom: 'tristesse', force: 2 } } },
  { id: 'autres', si: { non: voie('firmin') }, protege: 'Notre hutte est au sec, parce qu’on a tiré la branche à temps !', abime: 'Notre hutte est inondée, parce que la branche a bouché la rivière. Tout est mouillé…', ressenti: { protege: { nom: 'joie', force: 2, nuance: 'soulagé' }, abime: { nom: 'tristesse', force: 2 } } },
]

const passee: Condition = { fait: 'tempete.passee' }
const scene = (id: string, lieu: string | undefined, si: Condition, qui: string, texte: string, emotion: Emotion, poste: string, etat: string): Moment => ({
  id,
  tranche: A,
  ...(lieu ? { lieu } : {}),
  fois: 'une',
  auto: true,
  scene: true,
  si: { tous: [passee, si] },
  pas: [{ t: 'dit', qui, texte, emotion, parceQue: true }, { t: 'effets', effets: [{ evenement: 'tempete.trace', avec: { poste, etat } }] }],
})

// ─── Les réconciliations, personnalisées selon les choix d'avant (Q4, validée le 21/12 à 22 h 37) ───
// - dispute encore ouverte (C, D, E : `riviere.voie` vaut « aucune ») et Augustin et Firmin ont travaillé ensemble cette
//   nuit avec Plume : AVEC le vieux plan (Plume sait « passe à eau »), elle leur montre la passe (le moment
//   `proposer-la-passe` du pont, inchangé) ; SANS le plan, c'est plus dur : un exercice en plus (lire leurs deux mots,
//   choisir le dessin de barrage qui convient aux deux) ; les poutres sont partagées, sans le chenal du vieux plan ;
// - voie A : la hutte inondée ; Brindille (qui avait repêché la planche) convainc Augustin de prêter ses planches :
//   le germe de la hutte perchée (la réconciliation tardive) ;
// - voie B : Lola et Augustin sont venus sauver le barrage de Firmin : le germe du moulin à vent ;
// - la passe : déjà réconciliés ; côte à côte à la rivière, ils chantent.
// Toutes les répliques sont PROPOSÉES, à relire en jeu.
const nuitPassee: Condition = { fait: 'tempete.passee' }
const ouverte: Condition = { tous: [nuitPassee, { fait: 'tempete.voisins-ensemble' }, voie('aucune')] }
export const DESSINS_DE_BARRAGE = ['grand-barrage', 'pas-de-barrage', 'barrage-bas-avec-passe'] as const

export const PERSONNAGES_TEMPETE: Personnage[] = [
  { id: 'brindille', nom: 'Brindille', espece: 'castor', ou: { matin: 'riviere.hutte', 'apres-midi': 'riviere.hutte', soir: 'riviere.hutte' }, veut: 'que tout le monde s’entende', parle: 'timide, gentille' },
]

const RECONCILIATIONS: Moment[] = [
  // C, D, E : le matin, sur la berge.
  {
    id: 'voisins-apres-la-tempete',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    auto: true,
    si: ouverte,
    pas: [
      { t: 'temps', montre: 'Augustin et Firmin sont sur la berge, côte à côte, à regarder l’eau redescendre' },
      { t: 'dit', qui: 'augustin', texte: 'Cette nuit, on a tiré la même branche, Firmin.', emotion: { nom: 'tendresse', force: 1, nuance: 'las, après la nuit' }, cle: 'NR1' },
      { t: 'dit', qui: 'firmin', texte: 'Oui… Mais toi, tu veux que l’eau coule, et moi, qu’elle reste.', emotion: { nom: 'tristesse', force: 1 }, cle: 'NR2' },
      { t: 'dit', qui: 'plume', si: { sait: 'passe-a-eau' }, texte: 'J’ai une idée : le vieux plan du grenier !', emotion: { nom: 'enthousiasme', force: 2 }, consigne: true, cle: 'NR3' },
      { t: 'dit', qui: 'plume', si: { non: { sait: 'passe-a-eau' } }, texte: 'Écrivez-moi ce que vous voulez, chacun. Je vais trouver.', emotion: { nom: 'determination', force: 2 }, consigne: true, cle: 'NR4' },
      { t: 'effets', effets: [{ evenement: 'voisins.apres-la-tempete' }] },
    ],
  },
  // SANS le vieux plan : un exercice en plus.
  {
    id: 'les-deux-mots',
    tranche: A,
    lieu: 'riviere.rive-ouest',
    fois: 'une',
    ancre: 'tas-de-poutres',
    si: { tous: [ouverte, { joue: 'voisins-apres-la-tempete' }, { non: { sait: 'passe-a-eau' } }] },
    pas: [
      { t: 'temps', montre: 'Augustin et Firmin écrivent chacun un mot ; Plume les lit, puis regarde trois dessins de barrage' },
      { t: 'defi', defi: 'les-deux-mots' },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'tas-de-poutres',
        defi: 'les-deux-mots',
        issues: [
          { id: 'barrage-bas-avec-passe', montre: 'Plume montre le barrage bas, avec une passe pour l’eau' },
          { id: 'grand-barrage', aide: true, dit: { qui: 'augustin', texte: 'Un grand barrage ? L’eau ne coulerait plus jusqu’à ma roue !', emotion: { nom: 'inquietude', force: 2 } } },
          { id: 'pas-de-barrage', aide: true, dit: { qui: 'firmin', texte: 'Pas de barrage ? L’eau ne resterait pas !', emotion: { nom: 'inquietude', force: 2 } } },
        ],
      },
      { t: 'dit', qui: 'firmin', texte: 'L’eau reste, et elle coule… C’est ça !', emotion: { nom: 'enthousiasme', force: 2, nuance: 'comprend tout à coup' }, cle: 'NR5' },
      { t: 'dit', qui: 'augustin', texte: 'Alors on partage les poutres.', emotion: { nom: 'joie', force: 1, nuance: 'apaisé' }, cle: 'NR6' },
      { t: 'temps', montre: 'les deux familles construisent ensemble un pont pour les piétons et un barrage bas, avec sa passe' },
      { t: 'dit', qui: 'augustin', texte: 'Ce pont est solide parce que nous l’avons construit ensemble.', emotion: { nom: 'fierte', force: 2 }, parceQue: true },
      {
        t: 'effets',
        effets: [
          { mettre: 'riviere.voie', a: 'partagee' },
          { mettre: 'barrage', a: 'avec-passe' },
          { mettre: 'voisins.reconcilies', a: true },
          { mettre: 'riviere.sans-chenal', a: true },
          { mettre: 'pont.etat', a: 'repare' },
          { si: { fait: 'pont.solidite', vaut: 'aucune' }, alors: [{ mettre: 'pont.solidite', a: 'legere' }] },
          { evenement: 'reconciliation.tempete', public: true },
          { evenement: 'pont.partage', public: true },
        ],
      },
    ],
  },
  // Voie A : la hutte inondée, Brindille convainc Augustin (germe de la hutte perchée).
  {
    id: 'germe-de-la-hutte-perchee',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    auto: true,
    si: { tous: [nuitPassee, voie('augustin'), bilanVaut('riviere', 'abime')] },
    pas: [
      { t: 'temps', montre: 'la hutte des castors est sous l’eau ; Augustin arrive avec une planche sous le bras ; Brindille le tire doucement par la manche' },
      { t: 'dit', qui: 'brindille', texte: 'Augustin… notre hutte est sous l’eau. Tu as des planches ?', emotion: { nom: 'gene', force: 2, nuance: 'timide, demande quand même' }, cle: 'NR7' },
      { t: 'dit', qui: 'augustin', texte: 'Hum. Prenez-les. Et cette fois, on la construit plus haut, votre hutte.', emotion: { nom: 'tendresse', force: 1, nuance: 'bourru puis généreux' }, cle: 'NR8' },
      { t: 'effets', effets: [{ apprendre: 'germe.hutte-perchee' }, { evenement: 'germe.reconciliation', avec: { voie: 'augustin' } }] },
    ],
  },
  // Voie B : Lola et Augustin sont venus sauver le barrage de Firmin (germe du moulin à vent).
  {
    id: 'germe-du-moulin-a-vent',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    auto: true,
    si: { tous: [nuitPassee, voie('firmin'), ici('augustin', 'riviere'), ici('lola', 'riviere')] },
    pas: [
      { t: 'temps', montre: 'Lola dort sur le barrage, roulée en boule ; Augustin et Firmin, trempés, regardent le lac' },
      { t: 'dit', qui: 'firmin', texte: 'Tu es venu, cette nuit. Merci, Augustin.', emotion: { nom: 'tendresse', force: 2, nuance: 'ému' }, cle: 'NR9' },
      { t: 'dit', qui: 'augustin', texte: 'Et si on mettait un moulin à vent, là-haut sur la colline ? Pour nous deux.', emotion: { nom: 'enthousiasme', force: 1, nuance: 'propose doucement' }, cle: 'NR10' },
      { t: 'effets', effets: [{ apprendre: 'germe.moulin-a-vent' }, { evenement: 'germe.reconciliation', avec: { voie: 'firmin' } }] },
    ],
  },
  // La passe : déjà réconciliés ; côte à côte, ils chantent.
  {
    id: 'ils-chantent',
    tranche: A,
    lieu: 'riviere.hutte',
    fois: 'une',
    auto: true,
    si: { tous: [nuitPassee, voie('partagee'), { non: { fait: 'riviere.sans-chenal' } }, ici('augustin', 'riviere'), ici('firmin', 'riviere')] },
    pas: [
      { t: 'temps', montre: 'Augustin et Firmin, côte à côte sur le barrage bas, chantent à tue-tête pendant que l’eau redescend' },
      { t: 'effets', effets: [{ evenement: 'voisins.chantent' }] },
    ],
  },
]

export const DEFIS_TEMPETE: Defi[] = [
  {
    id: 'les-deux-mots',
    tranche: A,
    but: 'lire le mot d’Augustin et celui de Firmin, puis choisir le dessin de barrage qui convient aux deux',
    attendu: { type: 'un', parmi: [...DESSINS_DE_BARRAGE], bon: 'barrage-bas-avec-passe' },
    // Écrits à la main par chacun ; la réponse est un dessin.
    consigne: 'attachee',
    reponse: 'image',
    mots: ['eau', 'coule', 'reste'],
    constantes: ['coule', 'reste'],
    erreurs: ['un seul des deux mots lu', 'version longue : la raison de chacun prise pour ce qu’il veut'],
    versions: {
      // Proposées (TM, 21/12), à relire.
      P1: { texte: 'Augustin : il faut que l’eau coule. Firmin : il faut que l’eau reste.' },
      P3: { texte: 'Augustin : il faut que l’eau coule jusqu’à ma roue. Firmin : il faut que l’eau reste dans mon lac.' },
      P5: {
        texte:
          'Augustin : il faut que l’eau coule jusqu’à ma roue, sinon le moulin s’arrête. Firmin : il faut que l’eau reste derrière le barrage, sinon ma hutte est à sec.',
      },
    },
  },
]

export const MOMENTS_TEMPETE: Moment[] = [
  // ─── Le retour à la poste (courte cinématique, quelle que soit la traversée) ───
  {
    id: 'retour-a-la-poste',
    tranche: A,
    fois: 'une',
    auto: true,
    si: { tous: [{ evenement: 'tempete.annoncee' }, { non: { fait: 'tempete.commencee' } }, { moment: ['soir'] }] },
    pas: [
      { t: 'temps', montre: 'le ciel noircit, le vent se lève ; Plume rentre en hâte au village' },
      { t: 'temps', si: { vue: 'pont.franchissable', vaut: true }, montre: 'elle traverse le pont au-dessus de l’eau qui gronde' },
      { t: 'temps', si: { tous: [{ vue: 'pont.franchissable', vaut: false }, { fait: 'radeau', vaut: 'au-ponton' }] }, montre: 'les écureuils la ramènent sur le radeau, en s’agrippant aux cordes' },
      { t: 'temps', si: { tous: [{ vue: 'pont.franchissable', vaut: false }, { fait: 'radeau', vaut: 'aucun' }, { fait: 'galerie.corde-guide', vaut: 'posee' }] }, montre: 'elle repasse par les grottes en suivant la corde-guide' },
      { t: 'temps', si: { tous: [{ vue: 'pont.franchissable', vaut: false }, { fait: 'radeau', vaut: 'aucun' }, { fait: 'galerie.corde-guide', vaut: 'absente' }, { fait: 'bateau.navette' }] }, montre: 'le bateau des loutres la ramène au port en dansant sur les vagues' },
      { t: 'temps', montre: 'les premières gouttes tombent quand elle pousse la porte de la poste' },
      { t: 'effets', effets: [{ mettre: 'tempete.commencee', a: true }, { evenement: 'tempete.commencee', public: true }, { aller: 'village.poste' }] },
    ],
  },

  // ─── Le quartier général ───
  {
    id: 'le-quartier-general',
    tranche: A,
    lieu: 'village.poste',
    fois: 'une',
    auto: true,
    si: enCours,
    pas: [
      { t: 'temps', montre: 'à la poste, la lampe est allumée ; la pluie frappe les vitres ; Barnabé, son plâtre sur un tabouret, a fixé le grand plan de l’île au mur' },
      { t: 'temps', montre: 'Mila et Milo trient les petits mots d’appel qui arrivent ; à côté du plan, les portraits de ceux qui peuvent aider, chacun avec son mot' },
      { t: 'temps', montre: 'sur la porte, un mot des loirs : ils dorment, ils ne viendront pas' },
      { t: 'a-ecrire', quoi: 'nuit de tempête : les petits mots d’appel (un par poste) et le mot de chaque aide, qui dit ce qu’il sait faire et ce qu’il ne sait pas faire (P1/P3/P5)' },
      // À relire en jeu (TM).
      { t: 'dit', qui: 'barnabe', texte: 'Hmpf. Je ne peux pas bouger avec ce plâtre. C’est toi le chef, cette nuit.', emotion: { nom: 'colere', force: 1, nuance: 'bougon, mais fait confiance' }, cle: 'N1' },
      { t: 'dit', qui: 'plume', texte: 'Qui va où ? Je lis leurs mots, et je pose les portraits sur le plan.', emotion: { nom: 'determination', force: 2 }, consigne: true, cle: 'N2' },
      { t: 'effets', effets: [{ evenement: 'tempete.qg' }] },
    ],
  },
  ...Object.entries(AIDES).map(placer),

  // ─── Les veilles : Margot annonce le pire, Plume va à un lieu proche ───
  {
    id: 'partir-en-veille',
    tranche: A,
    lieu: 'village.poste',
    fois: 'repetable',
    ancre: 'porte-de-la-poste',
    si: { tous: [auQG, { fait: 'tempete.veilles', max: 2 }] },
    pas: [
      ...(Object.keys(MONTRE_PIRE) as PosteDePlume[]).map((p) => ({ t: 'temps' as const, si: { vue: 'tempete.pire', vaut: p }, montre: MONTRE_PIRE[p] })),
      { t: 'temps', si: { vue: 'tempete.pire', vaut: 'aucun' }, montre: 'Margot entre par la fenêtre, trempée : partout, ça tient' },
      { t: 'a-ecrire', quoi: 'nuit de tempête : les nouvelles de Margot après chaque veille (un petit texte à lire, P1/P3/P5)' },
      { t: 'dit', qui: 'plume', texte: 'Où est-ce que je vais, maintenant ?', emotion: { nom: 'determination', force: 1 }, consigne: true, cle: 'N3' },
      {
        t: 'choix',
        options: (Object.keys(POSTES_DE_PLUME) as PosteDePlume[]).map((p) => ({
          id: p,
          bouton: ETIQUETTES[p],
          effets: [{ mettre: 'tempete.plume', a: p }, { aller: POSTES_DE_PLUME[p].lieu }],
        })),
      },
    ],
  },
  ...(Object.keys(POSTES_DE_PLUME) as PosteDePlume[]).map(tache),
  {
    id: 'fin-de-la-nuit',
    tranche: A,
    lieu: 'village.poste',
    fois: 'une',
    auto: true,
    si: { tous: [enCours, { fait: 'tempete.veilles', min: 3 }] },
    pas: [
      { t: 'temps', montre: 'le vent faiblit ; Margot s’ébroue près du poêle ; Barnabé s’est endormi dans son fauteuil' },
      { t: 'dit', qui: 'margot', texte: 'On ne peut plus rien faire cette nuit. On verra demain matin !', emotion: { nom: 'tristesse', force: 1, nuance: 'résignée, rassurante' }, cle: 'N4' },
      { t: 'effets', effets: [{ dormir: true }] },
    ],
  },

  // ─── Le matin d'après : les bilans figés (même si l'on a dormi avant la fin des veilles) ───
  {
    id: 'le-matin-d-apres',
    tranche: A,
    fois: 'une',
    auto: true,
    si: { tous: [enCours, { moment: ['matin'] }] },
    pas: [
      { t: 'temps', montre: 'au matin, le ciel est lavé ; le village est mouillé, des branches et des tuiles partout' },
      // Accroche : l'horloge de la tour de la gare (le chapitre de l'horloge).
      { t: 'temps', montre: 'sur la place, on dit que l’horloge de la gare s’est arrêtée dans la nuit' },
      { t: 'a-ecrire', quoi: 'nuit de tempête : la gazette de Margot du matin, et Hector qui annonce l’horloge arrêtée' },
      {
        t: 'effets',
        effets: [
          ...POSTES.flatMap(figer),
          // Une suite par poste, selon son issue.
          ...POSTES.map((p): Effet => ({ si: { vue: resultat(p), vaut: 'protege' }, alors: [{ apprendre: SUITES[p][0] }], sinon: [{ apprendre: SUITES[p][1] }] })),
          // Deux fâchés qui ont travaillé ensemble, avec Plume venue à leur poste.
          {
            si: { tous: [{ fait: plumeAAide('riviere') }, ici('augustin', 'riviere'), ici('firmin', 'riviere'), { non: { fait: 'voisins.reconcilies' } }] },
            alors: [{ mettre: 'tempete.voisins-ensemble', a: true }],
          },
          // Ondine et Perle ont amarré le bateau ensemble avec Plume : elles se comprennent.
          { si: { tous: [{ fait: plumeAAide('port') }, ici('ondine', 'port'), ici('perle', 'port')] }, alors: [{ mettre: 'tempete.loutres-ensemble', a: true }, { mettre: 'perle.a-vu-ondine-naviguer', a: true }] },
          { mettre: 'tempete.passee', a: true },
          { evenement: 'tempete.passee', public: true },
          { evenement: 'horloge.arretee', public: true },
        ],
      },
    ],
  },
  ...SCENES.flatMap((s) =>
    (['protege', 'abime'] as const).map((v) => scene(`matin.${s.poste}.${v}`, s.lieu, bilanVaut(s.poste, v), s.qui, s[v], s.ressenti[v], s.poste, v)),
  ),
  ...SCENES_RIVIERE.flatMap((s) =>
    (['protege', 'abime'] as const).map((v) =>
      scene(`matin.riviere.${s.id}.${v}`, 'riviere.hutte', { tous: [s.si, bilanVaut('riviere', v)] }, 'firmin', s[v], s.ressenti[v], 'riviere', v),
    ),
  ),
  ...RECONCILIATIONS,
]
