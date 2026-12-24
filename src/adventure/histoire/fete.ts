import type { Emotion } from '../noyau/emotions'
import type { Condition, Defi, Effet, Element, FaitDef, Issue, Lieu, Moment, Objet, Pas, Recompense, Valeur, VueDef } from '../noyau/types'
import { LAISSER_L_HORLOGE } from './horloge'

/**
 * Le chapitre 3 de la fin de l'histoire, « La fête de la Grande Lanterne » (lot FM, 24/12). Conception ACCEPTÉE par Jérémie
 * le 24/12 (« Oui, comme proposé ») : https://claude.ai/artifact/QfLRRHXzCERBpLwaPAHBLN, chapitre 3 ; briefs :
 * /mnt/project-files/aventure/fin/lots-fete.md. Les textes à lire et « les répliques qui comptent » viennent du document ;
 * les autres répliques (relances, aides, « parce que ») sont écrites ici et se jugent en jeu.
 *
 * Trois promesses :
 * - la fête n'est JAMAIS empêchée : dès le lendemain de la nuit de guet, toute partie peut la préparer et la finir
 *   (fete.test.ts essaie les choix de tous les chapitres) ;
 * - ce que l'enfant a fait revient, et quelqu'un dit pourquoi : `composerFete(souvenirs)`, une fonction pure. Un souvenir
 *   absent ou illisible = on fait sans ;
 * - personne ne désigne une réponse : celui qui marche devant donne une aide de plus, jamais le mot.
 *
 * Déroulé : la poste le matin (Préparer la fête, trois cartons) → la place (la lumière, les trois caisses) → le sentier
 * (qui marche devant, trois carrefours) → le sommet (décorer, la table, le secret, l'heure, l'étoile, la Lanterne, les
 * « parce que », la carte postale) → la poste, le lendemain. L'étape en cours est un seul fait, `fete.etape`.
 */
const A = 2
const POSTE = 'village.poste', PLACE = 'village.place', SENTIER = 'montagne.sentier', SOMMET = 'montagne.sommet'

const e = (nom: Emotion['nom'], force: Emotion['force'] = 1, nuance?: string): Emotion => ({ nom, force, ...(nuance ? { nuance } : {}) })
const dit = (cle: string, qui: string, texte: string, emotion: Emotion, plus: { si?: Condition; consigne?: true; parceQue?: true } = {}): Pas => ({ t: 'dit', qui, texte, emotion, cle, ...plus })
const montre = (texte: string, si?: Condition): Pas => ({ t: 'temps', montre: texte, ...(si ? { si } : {}) })
const vaut = (fait: string, v: Valeur): Condition => ({ fait, vaut: v })
const non = (c: Condition): Condition => ({ non: c })

// ─── Les faits ──────────────────────────────────────────────────────
export const ETAPES = ['a-venir', 'demandee', 'pas-encore', 'preparatifs', 'montee', 'sommet', 'allumee', 'faite'] as const
export type Etape = (typeof ETAPES)[number]
const etape = (...parmi: Etape[]): Condition => ({ fait: 'fete.etape', parmi })
const passerA = (a: Etape): Effet => ({ mettre: 'fete.etape', a })

/** Les lumières au choix : les mêmes noms que les objets 3D (prototypes/pipeline-3d/src/fete-objets.ts, `LUMIERES`). */
export const LUMIERES_DE_LA_LANTERNE = ['lentille', 'miroir', 'lucioles'] as const
export type LumiereDeLaLanterne = (typeof LUMIERES_DE_LA_LANTERNE)[number]
export const CADRES = ['bois', 'fleurs', 'etoiles'] as const
export type Cadre = (typeof CADRES)[number]

const ouiNon = (id: string): FaitDef => ({ id, valeurs: 'oui-non', depart: false, definitif: [true], pourLaFete: true })
/**
 * Ce que la fête lit des chapitres 1 (mystere.ts) et 2 (horloge.ts) : seul leur chapitre les écrit. Déclarés ici en
 * attendant ces deux fichiers ; index.ts laisse tomber chacun dès qu'un autre chapitre déclare le même nom (fete.test.ts
 * vérifie que ses valeurs sont les mêmes). Les deux chapitres réunis, cette liste s'enlève.
 */
export const FAITS_ATTENDUS: FaitDef[] = [
  ...['guet.fait', 'mystere.devine', 'mystere.resolu', 'secret.barnabe', 'rosalie.tarte-offerte', 'pepin.rencontre', 'fete.heure'].map(ouiNon),
  { id: 'pepin.poeme', valeurs: ['aucun', 'sans-nom', 'signe'], depart: 'aucun', definitif: ['sans-nom', 'signe'], pourLaFete: true } satisfies FaitDef,
  { id: 'horloge.etat', valeurs: ['arretee', 'juste', 'lente'], depart: 'arretee', pourLaFete: true } satisfies FaitDef,
].map((f) => ({ ...f, provisoire: true }))

export const FAITS_FETE: FaitDef[] = [
  { id: 'fete.etape', valeurs: [...ETAPES], depart: 'a-venir' },
  { id: 'fete.cartons', valeurs: 'nombre', depart: 0 },
  { id: 'fete.caisses', valeurs: 'nombre', depart: 0 },
  // La couleur de la Lanterne, pour toutes les nuits d'après : une ou deux lumières (`lumieresDeLaLanterne`).
  ...[1, 2].map((n): FaitDef => ({ id: `lanterne.lumiere.${n}`, valeurs: ['aucune', ...LUMIERES_DE_LA_LANTERNE], depart: 'aucune', pourLaFete: true })),
  { id: 'montee.devant', valeurs: ['aucun', 'margot', 'gisele', 'mascotte'], depart: 'aucun', pourLaFete: true },
  { id: 'montee.carrefour', valeurs: 'nombre', depart: 0 },
  { id: 'fete.decorations', valeurs: 'nombre', depart: 0 },
  { id: 'fete.cadre', valeurs: ['aucun', ...CADRES], depart: 'aucun', pourLaFete: true },
  { id: 'fete.faite', valeurs: 'oui-non', depart: false, definitif: [true], libelle: 'la Grande Lanterne est rallumée' },
]

// ─── Ce que les choix d'avant changent (des conditions sur des faits, lues par le moteur ET par composerFete) ───
/** La lumière rose des miroirs, ou leurs éclats : le télescope l'a écrit ; sinon le bilan de la nuit le dit. */
const MIROIRS_ENTIERS: Condition = { un: [vaut('fete.lumiere', 'rose'), vaut('tempete.bilan.observatoire', 'protege')] }
const ECLATS: Condition = { un: [vaut('fete.lumiere', 'guirlande'), vaut('tempete.bilan.observatoire', 'abime')] }
const LENTILLE_TROUVEE = vaut('tempete.bilan.remise', 'abime')
/** La lentille est à tout le monde : trouvée, ou offerte par le Capitaine. */
const DISPONIBLE: Record<LumiereDeLaLanterne, Condition | null> = { lentille: null, miroir: MIROIRS_ENTIERS, lucioles: { fait: 'pepin.rencontre' } }
const CHEVRETTE_A_L_ABRI: Condition = { un: [vaut('chevrette', 'clochette'), { tous: [non(vaut('chevrette', 'au-sommet')), vaut('tempete.bilan.alpage', 'protege')] }] }
const CHEVRETTE_ECHAPPEE: Condition = { un: [vaut('chevrette', 'au-sommet'), { tous: [non(vaut('chevrette', 'clochette')), vaut('tempete.bilan.alpage', 'abime')] }] }
const PEPIN_SIGNE = vaut('pepin.poeme', 'signe'), PEPIN_SANS_NOM = vaut('pepin.poeme', 'sans-nom')
const GRAND_GATEAU: Condition = { fait: 'gisele.promet-le-lait' }, RECETTE: Condition = { fait: 'rosalie.a-retrouve-sa-recette' }
const DEVINE: Condition = { fait: 'mystere.devine' }
const JUSTE = vaut('horloge.etat', 'juste'), LENTE = vaut('horloge.etat', 'lente'), ARRETEE: Condition = { tous: [non(JUSTE), non(LENTE)] }

/** Qui monte les provisions, selon la voie de la rivière ; sans pont, les castors portent aussi Barnabé sur une chaise. */
export const PROVISIONS = ['charrette', 'deux-familles', 'castors'] as const
export type Provisions = (typeof PROVISIONS)[number]
const PROVISIONS_DE: { si: Condition; vaut: Provisions }[] = [
  { si: vaut('riviere.voie', 'augustin'), vaut: 'charrette' },
  { si: vaut('riviere.voie', 'partagee'), vaut: 'deux-familles' },
]
const EN_CHAISE = { vue: 'fete.provisions', vaut: 'castors' } as const
export const VUES_FETE: VueDef[] = [{ id: 'fete.provisions', valeurs: [...PROVISIONS], regles: PROVISIONS_DE, defaut: 'castors' }]

/**
 * Les « parce que » de l'histoire, dans l'ordre du document (mystère, rivière, Chevrette, Pépin, horloge, gâteau). Un seul
 * par sujet, deux pour les desserts : sept au plus. Les jeux annexes prennent les places qui restent (`MAX_PARCE_QUE`).
 */
export interface ParceQue { id: string; sujet: string; qui: string; texte: string; emotion: Emotion }
export const MAX_PARCE_QUE = 8
export const PARCE_QUE: readonly (ParceQue & { si: Condition })[] = [
  { id: 'mystere-devine', sujet: 'mystere', qui: 'mamie-berenice', si: DEVINE, texte: 'Je t’ai fait un clin d’œil, parce que tu avais tout deviné !', emotion: e('malice', 2, 'un clin d’œil') },
  { id: 'mystere-surprise', sujet: 'mystere', qui: 'mamie-berenice', si: non(DEVINE), texte: 'Je me suis bien cachée, parce que je voulais te faire la surprise.', emotion: e('malice', 2) },
  { id: 'riviere-pont', sujet: 'riviere', qui: 'augustin', si: vaut('riviere.voie', 'augustin'), texte: 'La charrette a passé la rivière, parce que tu as réparé mon pont.', emotion: e('joie', 2) },
  { id: 'riviere-castors', sujet: 'riviere', qui: 'firmin', si: vaut('riviere.voie', 'firmin'), texte: 'On a porté toutes les caisses, parce que tu nous as aidés au barrage !', emotion: e('fierte', 2, 'vantard') },
  { id: 'riviere-ensemble', sujet: 'riviere', qui: 'lili', si: vaut('riviere.voie', 'partagee'), texte: 'Papa et Firmin chantent ensemble, parce que tu les as réconciliés.', emotion: e('tendresse', 2, 'timide, tout bas') },
  { id: 'chevrette-a-l-abri', sujet: 'chevrette', qui: 'gisele', si: CHEVRETTE_A_L_ABRI, texte: 'Ma Chevrette est venue avec moi, parce que la nuit de tempête, tu nous as fait prévenir.', emotion: e('joie', 2) },
  { id: 'chevrette-retrouvee', sujet: 'chevrette', qui: 'gisele', si: CHEVRETTE_ECHAPPEE, texte: 'J’ai retrouvé ma Chevrette, parce que tu as pris le bon chemin !', emotion: e('joie', 3, 'soulagée') },
  { id: 'pepin-signe', sujet: 'pepin', qui: 'rosalie', si: PEPIN_SIGNE, texte: 'Pépin joue à côté de moi, parce que tu l’as aidé à signer.', emotion: e('tendresse', 2) },
  { id: 'pepin-sans-nom', sujet: 'pepin', qui: 'rosalie', si: PEPIN_SANS_NOM, texte: 'Une flûte joue pour moi dans les arbres, parce que tu m’as porté un poème.', emotion: e('tendresse', 2, 'rêveuse') },
  { id: 'horloge-juste', sujet: 'horloge', qui: 'hector', si: JUSTE, texte: 'L’horloge a sonné pile à l’heure, parce que tu l’as réparée.', emotion: e('fierte', 2, 'digne') },
  { id: 'horloge-lente', sujet: 'horloge', qui: 'hector', si: LENTE, texte: 'L’horloge sonne en retard, parce que sa roue est en bois. Chut !', emotion: e('malice', 1, 'il se retient de rire') },
  { id: 'horloge-arretee', sujet: 'horloge', qui: 'anatole', si: ARRETEE, texte: 'J’ai prêté ma montre, parce que l’horloge de la gare dort encore.', emotion: e('joie', 1, 'il bâille') },
  { id: 'grand-gateau', sujet: 'gateau', qui: 'rosalie', si: GRAND_GATEAU, texte: 'Mon gâteau est si grand, parce que tu as porté ma lettre à Gisèle.', emotion: e('joie', 3) },
  { id: 'gateau-de-la-recette', sujet: 'gateau', qui: 'rosalie', si: { tous: [non(GRAND_GATEAU), RECETTE] }, texte: 'C’est le gâteau de ma grand-mère, parce que tu m’as rapporté sa recette.', emotion: e('tendresse', 2) },
  { id: 'tarte-violette', sujet: 'tarte', qui: 'rosalie', si: { fait: 'rosalie.tarte-offerte' }, texte: 'Le dessert est tout violet, parce que tu as aimé ma tarte aux mûres !', emotion: e('malice', 2) },
]
/** Ceux des jeux annexes : la page les dit elle-même (l'histoire ne dépend jamais d'un jeu annexe, le moteur n'en sait rien). */
export const PARCE_QUE_DES_JEUX: readonly ParceQue[] = [
  { id: 'gourmandise', sujet: 'jeux', qui: 'rosalie', texte: 'J’ai rempli cette assiette, parce que tu en as offert à tout le monde.', emotion: e('joie', 2) },
  { id: 'piece', sujet: 'jeux', qui: 'hector', texte: 'Nous rejouons ta pièce ce soir, parce que c’est ta préférée.', emotion: e('fierte', 2, 'digne') },
  { id: 'constellations', sujet: 'jeux', qui: 'anatole', texte: 'Il y a des dessins dans le ciel, parce que tu as relié les étoiles.', emotion: e('joie', 2) },
  { id: 'facades', sujet: 'jeux', qui: 'lili', texte: 'On voit nos maisons d’ici, parce que tu les as peintes.', emotion: e('joie', 2, 'timide, ravie') },
]

// ─── La composition de la fête : une fonction pure ──────────────────
/** Ce que les jeux annexes ont laissé, déjà relu par la page (prototypes/pipeline-3d/src/fete-souvenirs.ts). Rien n'est nécessaire. */
export interface TracesDesJeux {
  /** La gourmandise la plus offerte (goûter de Rosalie). */
  gourmandise?: string | null
  /** L'enfant a une pièce préférée (petit théâtre). */
  piece?: boolean
  /** Les mots reliés dans le ciel d'Anatole. */
  constellations?: readonly string[]
  /** Combien de maisons sont repeintes. */
  facades?: number
  /** Les huit vers de la chanson de Pépin, choisis par l'enfant. */
  chanson?: readonly string[] | null
  /** Une invention préférée attend (machine de Noisette et Moka). */
  invention?: boolean
}
/** Ce que la fête relit : les faits gardés par src/souvenirs.ts (un `Souvenir` convient tel quel) et les traces des jeux. */
export interface SouvenirsDeLaFete { faits?: Readonly<Record<string, unknown>> | null; jeux?: TracesDesJeux | null }

export type Groupe = 'village' | 'port' | 'riviere' | 'foret' | 'montagne'
export interface Invite {
  qui: string
  /** Ils arrivent au sommet par petits groupes. */
  groupe: Groupe
  /** `loin` : on l'entend sans le voir ; `carrefour` : retrouvée en chemin ; `estrade` : il joue devant tout le monde. */
  place: 'avec-les-autres' | 'loin' | 'carrefour' | 'estrade'
}
export interface Fete {
  invites: Invite[]
  menu: { gateau: 'grand' | 'recette' | 'simple'; tarte: boolean; gourmandise: string | null }
  /** Les lumières que l'enfant peut choisir : toujours la lentille au moins. La flamme des gardiens est toujours là. */
  lumieres: LumiereDeLaLanterne[]
  musique: { flute: 'estrade' | 'loin' | 'aucune'; chanson: string[] | null; /** Augustin et Firmin chantent ensemble. */ duo: boolean }
  decor: { provisions: Provisions; barnabe: 'charrette' | 'chaise'; eclats: boolean; constellations: string[]; facades: number; piece: boolean; invention: boolean }
  horloge: 'juste' | 'lente' | 'arretee'
  revelation: { version: 'clin-d-oeil' | 'surprise'; barnabeSavait: boolean }
  parceQue: ParceQue[]
}

/** Tout le monde est invité : personne n'est écarté (Jérémie, 24/12). Pépin ne vient que si Plume l'a rencontré. */
const LES_INVITES: Record<Groupe, string[]> = {
  village: ['rosalie', 'suzette', 'hector', 'mila', 'milo', 'lucie', 'lucien'],
  port: ['capitaine', 'ondine', 'perle', 'margot'],
  riviere: ['augustin', 'leo', 'lola', 'lili', 'lino', 'lulu', 'firmin', 'brindille', 'copeau'],
  foret: ['noisette', 'moka'],
  montagne: ['gisele', 'chevrette', 'anatole', 'barnabe', 'mamie-berenice'],
}

/** Une condition sur des faits, lue dans un souvenir : un fait absent, ou d'une valeur inattendue, est simplement faux. */
function tenue(c: Condition, faits: Readonly<Record<string, unknown>>): boolean {
  if ('tous' in c) return c.tous.every((x) => tenue(x, faits))
  if ('un' in c) return c.un.some((x) => tenue(x, faits))
  if ('non' in c) return !tenue(c.non, faits)
  if ('fait' in c) return faits[c.fait] === (c.vaut ?? true)
  throw new Error('Une condition de la fête ne lit que des faits')
}

const fiche = (x: unknown): Readonly<Record<string, unknown>> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {})
const mots = (x: unknown): string[] => (Array.isArray(x) ? x.filter((m): m is string => typeof m === 'string' && !!m) : [])

/** Compose la fête d'après ce que l'enfant a vécu. Pure, et ne refuse rien : sans aucun souvenir, il y a quand même une fête. */
export function composerFete(souvenirs?: SouvenirsDeLaFete | null): Fete {
  const faits = fiche(souvenirs?.faits), jeux = fiche(souvenirs?.jeux) as TracesDesJeux
  const oui = (c: Condition) => tenue(c, faits)
  const provisions = PROVISIONS_DE.find((r) => oui(r.si))?.vaut ?? 'castors'
  const flute = oui(PEPIN_SIGNE) ? 'estrade' : oui({ un: [PEPIN_SANS_NOM, { fait: 'pepin.rencontre' }] }) ? 'loin' : 'aucune'
  const gourmandise = typeof jeux.gourmandise === 'string' && jeux.gourmandise ? jeux.gourmandise : null
  const constellations = mots(jeux.constellations), chanson = mots(jeux.chanson)
  const facades = typeof jeux.facades === 'number' && jeux.facades > 0 ? Math.floor(jeux.facades) : 0
  const piece = jeux.piece === true
  const place = (qui: string): Invite['place'] => (qui === 'chevrette' && oui(CHEVRETTE_ECHAPPEE) ? 'carrefour' : 'avec-les-autres')
  const invites = (Object.entries(LES_INVITES) as [Groupe, string[]][]).flatMap(([groupe, l]) => l.map((qui): Invite => ({ qui, groupe, place: place(qui) })))
  if (flute !== 'aucune') invites.push({ qui: 'pepin', groupe: 'foret', place: flute })
  const desJeux: Record<string, boolean> = { gourmandise: !!gourmandise, piece, constellations: constellations.length > 0, facades: facades > 0 }
  return {
    invites,
    menu: { gateau: oui(GRAND_GATEAU) ? 'grand' : oui(RECETTE) ? 'recette' : 'simple', tarte: oui({ fait: 'rosalie.tarte-offerte' }), gourmandise },
    lumieres: LUMIERES_DE_LA_LANTERNE.filter((l) => !DISPONIBLE[l] || oui(DISPONIBLE[l])),
    // Une chanson, c'est Pépin qui la joue : s'il n'est pas là, elle attend.
    musique: { flute, chanson: chanson.length && flute !== 'aucune' ? chanson : null, duo: provisions === 'deux-familles' },
    decor: { provisions, barnabe: provisions === 'castors' ? 'chaise' : 'charrette', eclats: oui(ECLATS), constellations, facades, piece, invention: jeux.invention === true },
    horloge: oui(JUSTE) ? 'juste' : oui(LENTE) ? 'lente' : 'arretee',
    revelation: { version: oui(DEVINE) ? 'clin-d-oeil' : 'surprise', barnabeSavait: oui({ fait: 'secret.barnabe' }) },
    parceQue: [...PARCE_QUE.filter((p) => oui(p.si)), ...PARCE_QUE_DES_JEUX.filter((p) => desJeux[p.id])]
      .slice(0, MAX_PARCE_QUE)
      .map(({ id, sujet, qui, texte, emotion }) => ({ id, sujet, qui, texte, emotion })),
  }
}

/** Les lumières que l'enfant a mises dans la Lanterne (vide : pas encore rallumée) ; leur couleur : `couleurDeLanterne`. */
export function lumieresDeLaLanterne(faits: Readonly<Record<string, unknown>>): LumiereDeLaLanterne[] {
  if (faits['fete.faite'] !== true) return []
  return [1, 2].flatMap((n) => LUMIERES_DE_LA_LANTERNE.find((l) => l === faits[`lanterne.lumiere.${n}`]) ?? [])
}

// ─── Les lieux ──────────────────────────────────────────────────────
const sentierOuvert = etape('montee', 'sommet', 'allumee', 'faite')
export const LIEUX_FETE: Lieu[] = [
  { id: SENTIER, region: 'montagne', tranche: A, sorties: [{ vers: 'montagne.alpage' }, { vers: SOMMET, si: { fait: 'montee.carrefour', min: 3 } }] },
  { id: SOMMET, region: 'montagne', tranche: A, sorties: [{ vers: SENTIER }] },
]
/** Le sentier que les nuages barraient, à l'alpage : il s'ouvre le jour de la fête, et le reste. */
export const SORTIES_FETE: Record<string, Lieu['sorties']> = { 'montagne.alpage': [{ vers: SENTIER, si: sentierOuvert }] }

// ─── Les textes à trous et les carrefours ───────────────────────────
/**
 * Les trois cartons : la phrase imprimée autour du trou, et le mot dicté. Seul « Apporte un … » laisse le choix du mot : il
 * vient des dictées réussies (`secours` tant qu'aucune ne le donne). « soir » et « place » sont les seuls mots justes ici.
 */
export const CARTONS = {
  soir: { avant: 'Viens à la fête ce', apres: '!', attendu: { type: 'ecrire-mot-dicte', parmi: ['soir'], impose: true } },
  cadeau: { avant: 'Apporte un', apres: '.', attendu: { type: 'ecrire-mot-dicte', parmi: ['cadeau', 'ballon', 'repas'], secours: 'ballon' } },
  place: { avant: 'Rendez-vous sur la', apres: '.', attendu: { type: 'ecrire-mot-dicte', parmi: ['place'], impose: true } },
} as const satisfies Record<string, { avant: string; apres: string; attendu: { type: 'ecrire-mot-dicte'; parmi: readonly string[]; impose?: true; secours?: string } }>
type Carton = keyof typeof CARTONS

type Devant = 'margot' | 'gisele' | 'mascotte'
interface Carrefour { id: string; planches: [string, string][]; bon: string; ou: string; suite: string; aides: Record<Devant, [string, Emotion]> }
/**
 * Les trois carrefours, dans l'ordre du mot de Mamie. `planches` : de gauche à droite, comme sur le décor (scene/sentier.lieu.json :
 * le bon chemin est à gauche, puis à droite, puis au milieu). `aides` : ce que dit celui qui marche devant, jamais le mot.
 */
export const CARREFOURS: readonly Carrefour[] = [
  {
    id: 'rocher',
    planches: [['sapins', 'sapins'], ['lapins', 'lapins'], ['savons', 'savons']],
    bon: 'sapins',
    ou: 'au premier panneau',
    suite: 'le brouillard s’écarte : le chemin monte entre les grands arbres verts',
    aides: {
      margot: ['D’en haut, je vois de grands arbres pointus, toujours verts !', e('enthousiasme', 2)],
      gisele: ['Par là, le sentier est couvert d’aiguilles. Et ça sent bon Noël.', e('joie', 1)],
      mascotte: ['Je regarde bien le mot. Il commence comme « salade ».', e('curiosite', 1)],
    },
  },
  {
    id: 'pont',
    planches: [['pot', 'pot'], ['port', 'port'], ['pont', 'pont']],
    bon: 'pont',
    ou: 'au deuxième panneau',
    suite: 'le brouillard s’écarte : une vieille arche de pierre passe au-dessus du torrent',
    aides: {
      margot: ['D’en haut, je vois de l’eau ! Et de quoi passer par-dessus !', e('enthousiasme', 2)],
      gisele: ['Mes brebis traversent le torrent par là, sans se mouiller les sabots.', e('joie', 1)],
      mascotte: ['Je regarde bien le mot. Il finit comme « mouton ».', e('curiosite', 1)],
    },
  },
  {
    id: 'cloche',
    planches: [['poche', 'poche'], ['cloche', 'cloche'], ['cle', 'clé']],
    bon: 'cloche',
    ou: 'au dernier panneau',
    suite: 'ding, dong : le chemin monte tout droit, vers la lumière',
    aides: {
      margot: ['D’en haut, je vois quelque chose qui brille, et qui se balance !', e('enthousiasme', 2)],
      gisele: ['Quand il y a du brouillard, on la fait sonner. Je l’entends de ma ferme.', e('joie', 1)],
      mascotte: ['Je regarde bien le mot. Il commence comme « clou ».', e('curiosite', 1)],
    },
  },
]
const panneau = (c: Carrefour) => `panneau.${c.id}`

export const OBJETS_FETE: Objet[] = [
  { id: 'chemin-des-gardiens', nom: 'le chemin des gardiens', encombrant: false, usage: 'à relire à chaque carrefour', defi: 'carrefour.rocher' },
  { id: 'clochette-des-gardiens', nom: 'la clochette des gardiens', encombrant: false, usage: 'Mamie Bérénice l’a confiée à Plume' },
  { id: 'carte-postale-de-la-fete', nom: 'la carte postale de la fête', encombrant: false, usage: 'gardée dans le carnet, et affichée à la poste' },
]
export const RECOMPENSES_FETE: Recompense[] = [{ id: 'fete-de-la-lanterne', gemmes: 100, coffres: 1, objets: ['carte-postale-de-la-fete'], uneFois: true }]
export const CONNAISSANCES_FETE = ['regle-des-gardiens.gravee']

// ─── Les éléments ───────────────────────────────────────────────────
export const ELEMENTS_FETE: Element[] = [
  // À la poste et sur la place, deux lieux du prologue : leurs états ne citent que des faits.
  { id: 'carnet-ouvert', lieu: POSTE, etats: [{ id: 'grand-jour', si: sentierOuvert }, { id: 'preparatifs', si: etape('demandee', 'preparatifs') }, { id: 'pret', si: { tous: [{ fait: 'guet.fait' }, etape('a-venir', 'pas-encore')] } }, { id: 'range' }], gestes: 'toucher pour préparer la fête, ou pour revoir les cases' },
  { id: 'cartons-d-invitation', lieu: POSTE, etats: [{ id: 'envoyes', si: { fait: 'fete.cartons', min: 3 } }, { id: 'a-ecrire', si: etape('preparatifs') }, { id: 'absents' }], emplacements: 'trois cartons, chacun avec son trou', gestes: 'toucher pour écrire le mot' },
  { id: 'carte-affichee', lieu: POSTE, etats: [{ id: 'affichee', si: { fait: 'fete.faite' } }, { id: 'absente' }], gestes: 'toucher pour la revoir' },
  { id: 'lumieres-au-choix', lieu: PLACE, etats: [{ id: 'choisies', si: non(vaut('lanterne.lumiere.1', 'aucune')) }, { id: 'au-choix', si: { tous: [etape('preparatifs'), { fait: 'fete.cartons', min: 3 }] } }, { id: 'absentes' }], gestes: 'toucher pour choisir' },
  {
    id: 'chargement',
    lieu: PLACE,
    etats: [{ id: 'parti', si: etape('sommet', 'allumee', 'faite') }, { id: 'charge', si: { fait: 'fete.caisses', min: 3 } }, { id: 'a-charger', si: { tous: [etape('preparatifs'), { fait: 'fete.cartons', min: 3 }] } }, { id: 'absent' }],
    emplacements: 'la charrette (avec le pont), ou les castors et leurs brancards',
    gestes: 'glisser une caisse, puis toucher pour partir',
  },
  // Le sentier.
  ...CARREFOURS.map((c, n): Element => ({
    id: panneau(c),
    lieu: SENTIER,
    etats: [{ id: 'passe', si: { fait: 'montee.carrefour', min: n + 1 } }, { id: 'a-lire' }],
    emplacements: 'trois planches, une par chemin',
    gestes: 'toucher la planche du bon chemin',
    ecriture: 'imprimerie',
    cases: c.planches.map(([id, etiquette]) => ({ id, etiquette })),
  })),
  { id: 'tete-du-cortege', lieu: SENTIER, etats: [{ id: 'choisie', si: non(vaut('montee.devant', 'aucun')) }, { id: 'a-choisir' }], gestes: 'toucher pour choisir qui marche devant, puis pour demander une aide' },
  // Le sommet.
  { id: 'places-a-decorer', lieu: SOMMET, etats: [{ id: 'decorees', si: { fait: 'fete.decorations', min: 1 } }, { id: 'vides' }], emplacements: 'autour du plateau et sur l’estrade, où l’enfant veut', gestes: 'glisser une décoration' },
  { id: 'grande-table', lieu: SOMMET, etats: [{ id: 'dressee', si: { joue: 'dresser-la-table' } }, { id: 'nue' }], gestes: 'glisser les plats, puis toucher quand c’est prêt' },
  { id: 'regle-gravee', lieu: SOMMET, etats: [{ id: 'gravee' }], gestes: 'toucher pour la lire de près' },
  // Ce qui donne l'heure : la grande horloge, vue d'en haut, si elle est juste ; sinon la montre du professeur.
  { id: 'cadran-du-soir', lieu: SOMMET, etats: [{ id: 'horloge', si: JUSTE }, { id: 'montre-d-anatole' }], gestes: 'lire l’heure, puis répondre' },
  { id: 'ciel-du-soir', lieu: SOMMET, etats: [{ id: 'etoile', si: { joue: 'la-premiere-etoile' } }, { id: 'vide' }], gestes: 'toucher la première étoile' },
  { id: 'grande-lanterne', lieu: SOMMET, etats: [{ id: 'allumee', si: etape('allumee', 'faite') }, { id: 'lumiere-posee', si: { joue: 'poser-la-lumiere' } }, { id: 'eteinte' }], gestes: 'glisser la lumière, puis garder le doigt appuyé' },
  { id: 'invites', lieu: SOMMET, etats: [{ id: 'en-fete', si: etape('allumee') }, { id: 'arrives', si: etape('sommet') }, { id: 'repartis' }], gestes: 'toucher un invité pour l’entendre ; toucher Margot pour la carte postale' },
]

// ─── Les moments ────────────────────────────────────────────────────
/** Le lendemain de la nuit de guet, et tous les matins d'après. */
const OUVERTE: Condition = { fait: 'guet.fait', depuisNuits: 1 }
const MYSTERE_OUVERT = non({ fait: 'mystere.resolu' })
const IL_RESTE: Condition = { un: [MYSTERE_OUVERT, vaut('horloge.etat', 'arretee')] }
const COMMENCER: Effet[] = [passerA('preparatifs'), ...LAISSER_L_HORLOGE, { evenement: 'fete.preparee', public: true }]
const CARTONS_FINIS: Condition = { fait: 'fete.cartons', min: 3 }
const SUR_LA_PLACE: Condition = { tous: [etape('preparatifs'), { joue: 'sur-la-place' }] }

const NOMS: Record<LumiereDeLaLanterne, string> = { lentille: 'La lentille blanche', miroir: 'Le miroir rose', lucioles: 'Les lucioles vertes' }
const premiere = (l: string) => vaut('lanterne.lumiere.1', l)
/** Peut-on en ajouter une deuxième, une fois la première choisie ? */
const UNE_AUTRE: Condition = { un: LUMIERES_DE_LA_LANTERNE.map((l) => ({ tous: [non(premiere(l)), ...(DISPONIBLE[l] ? [DISPONIBLE[l]] : [])] })) }
const LUMIERE_CHOISIE: Condition = { tous: [{ joue: 'choisir-la-lumiere' }, { un: [non(UNE_AUTRE), { joue: 'une-autre-lumiere' }] }] }
const CAISSES = { vaisselle: 'Vaisselle', musique: 'Musique', decorations: 'Décorations' } as const
const CHARGE: Condition = { fait: 'fete.caisses', min: 3 }

const PROMPTS: Record<Devant, string> = { margot: 'Margot', gisele: 'Gisèle', mascotte: 'Plume' }
const devant = (d: Devant) => vaut('montee.devant', d)

export const MOMENTS_FETE: Moment[] = [
  // ─── 1. La poste, le matin ───
  {
    id: 'la-fete-approche',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    quand: { moment: ['matin'] },
    si: { tous: [OUVERTE, etape('a-venir')] },
    pas: [
      montre('sur le comptoir, le carnet de la fête est ouvert'),
      dit('FE1', 'barnabe', 'La fête, on la prépare quand tu veux. Hmpf. Touche le carnet.', e('joie', 1, 'bougon qui cache sa hâte'), { consigne: true }),
    ],
  },
  {
    id: 'preparer-la-fete',
    tranche: A,
    lieu: POSTE,
    fois: 'repetable',
    ancre: 'carnet-ouvert',
    quand: { moment: ['matin'] },
    si: { tous: [OUVERTE, etape('a-venir', 'pas-encore')] },
    pas: [
      {
        t: 'choix',
        options: [
          // S'il reste une enquête ou une horloge, Barnabé le demande une fois, et une seule.
          { id: 'preparer', bouton: 'Préparer la fête', effets: [{ si: { tous: [etape('a-venir'), IL_RESTE] }, alors: [passerA('demandee')], sinon: COMMENCER }] },
          { id: 'plus-tard', bouton: 'Pas encore' },
        ],
      },
    ],
  },
  {
    id: 'ce-qui-reste',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    si: etape('demandee'),
    pas: [
      dit('FE2', 'barnabe', 'Hmpf. On ne sait pas encore tout sur les lettres violettes.', e('curiosite', 1, 'bougon'), { si: MYSTERE_OUVERT }),
      dit('FE3', 'barnabe', 'Et l’horloge de la gare est toujours arrêtée.', e('inquietude', 1, 'bougon'), { si: vaut('horloge.etat', 'arretee') }),
      dit('FE4', 'barnabe', 'On y va quand même ? Choisis ce que tu veux.', e('curiosite', 1), { consigne: true }),
    ],
  },
  {
    id: 'on-y-va-quand-meme',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    ancre: 'carnet-ouvert',
    si: { tous: [etape('demandee'), { joue: 'ce-qui-reste' }] },
    pas: [
      {
        t: 'choix',
        options: [
          { id: 'on-y-va', bouton: 'On y va quand même !', effets: COMMENCER },
          { id: 'pas-encore', bouton: 'Pas encore', effets: [passerA('pas-encore')] },
        ],
      },
      dit('FE5', 'barnabe', 'D’accord. La fête t’attendra. Touche le carnet quand tu veux.', e('tendresse', 1, 'bougon'), { si: etape('pas-encore'), consigne: true }),
    ],
  },
  {
    id: 'le-grand-jour',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    si: etape('preparatifs'),
    pas: [
      montre('Barnabé tourne les pages du carnet : une lumière, un gâteau, de la musique, des invités'),
      dit('FE6', 'barnabe', 'Hmpf. C’est le grand jour. Le carnet est presque plein !', e('joie', 2, 'bougon, ému')),
      dit('FE7', 'barnabe', 'Trois choses à faire : les invitations, le chargement, et la montée.', e('determination', 2)),
      dit('FE8', 'barnabe', 'D’abord, les invitations. Il manque un mot sur chaque carton.', e('determination', 1), { consigne: true }),
    ],
  },
  {
    id: 'revoir-le-carnet',
    tranche: A,
    lieu: POSTE,
    fois: 'repetable',
    ancre: 'carnet-ouvert',
    si: etape('preparatifs', 'montee'),
    pas: [montre('le carnet de la fête, une case après l’autre : ce qu’on a, et d’où cela vient')],
  },

  // ─── 2. Les invitations ───
  ...(Object.keys(CARTONS) as Carton[]).map((c): Moment => ({
    id: `carton.${c}`,
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    ancre: 'cartons-d-invitation',
    si: { tous: [etape('preparatifs'), { joue: 'le-grand-jour' }] },
    pas: [
      { t: 'defi', defi: `carton.${c}` },
      { t: 'geste', geste: 'toucher', sur: 'cartons-d-invitation', issues: [{ id: 'fini', montre: 'le carton est complet ; il rejoint la pile de Margot', effets: [{ ajouter: 'fete.cartons', de: 1 }] }] },
    ],
  })),
  {
    id: 'les-cartons-s-envolent',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    si: { tous: [etape('preparatifs'), CARTONS_FINIS] },
    pas: [
      montre('Margot et l’hirondelle prennent les cartons et filent par la fenêtre'),
      dit('FE9', 'margot', 'Une invitation pour tout le monde ! Tout le monde, tout le monde !', e('enthousiasme', 3)),
      dit('FE10', 'barnabe', 'Il reste le chargement, et la montée. On va sur la place !', e('determination', 2), { consigne: true }),
      { t: 'effets', effets: [{ evenement: 'fete.invitations-parties', public: true }] },
    ],
  },

  // ─── 3. Le chargement, sur la place ───
  {
    id: 'sur-la-place',
    tranche: A,
    lieu: PLACE,
    fois: 'une',
    auto: true,
    si: { tous: [etape('preparatifs'), CARTONS_FINIS] },
    pas: [
      montre('sur la place, le gâteau de Rosalie, les instruments, les décorations ; à côté, la charrette', non(EN_CHAISE)),
      montre('sur la place, le gâteau de Rosalie, les instruments, les décorations ; les castors arrivent avec leurs brancards', EN_CHAISE),
      dit('FE11', 'capitaine', 'Voilà la lentille du vieux phare. Tu l’as trouvée, je l’ai bien frottée.', e('fierte', 1, 'lent'), { si: LENTILLE_TROUVEE }),
      dit('FE12', 'capitaine', 'J’ai gardé la lentille du vieux phare. Aujourd’hui, je te la donne.', e('tendresse', 2, 'lent'), { si: non(LENTILLE_TROUVEE) }),
      montre('à côté de la lentille, le miroir rose du professeur', MIROIRS_ENTIERS),
      montre('la flûte de Pépin a fait venir des lucioles : elles brillent dans un bocal', { fait: 'pepin.rencontre' }),
      montre('Gisèle a enfilé les éclats des miroirs sur un long fil : une guirlande', ECLATS),
      dit('FE13', 'plume', 'Une lumière pour la Lanterne ! Choisis ce que tu veux. Et on charge les caisses.', e('joie', 2), { consigne: true }),
    ],
  },
  {
    id: 'choisir-la-lumiere',
    tranche: A,
    lieu: PLACE,
    fois: 'une',
    ancre: 'lumieres-au-choix',
    si: SUR_LA_PLACE,
    pas: [{ t: 'choix', options: LUMIERES_DE_LA_LANTERNE.map((l) => ({ id: l, bouton: NOMS[l], ...(DISPONIBLE[l] ? { si: DISPONIBLE[l] } : {}), effets: [{ mettre: 'lanterne.lumiere.1', a: l }] })) }],
  },
  {
    id: 'une-autre-lumiere',
    tranche: A,
    lieu: PLACE,
    fois: 'une',
    ancre: 'lumieres-au-choix',
    si: { tous: [SUR_LA_PLACE, { joue: 'choisir-la-lumiere' }, UNE_AUTRE] },
    pas: [
      dit('FE14', 'plume', 'On peut mélanger deux lumières. Tu en veux une autre ?', e('curiosite', 2), { consigne: true }),
      {
        t: 'choix',
        options: [
          ...LUMIERES_DE_LA_LANTERNE.map((l) => ({ id: l, bouton: NOMS[l], si: { tous: [non(premiere(l)), ...(DISPONIBLE[l] ? [DISPONIBLE[l]] : [])] }, effets: [{ mettre: 'lanterne.lumiere.2', a: l }] })),
          { id: 'une-seule', bouton: 'Une seule, c’est bien' },
        ],
      },
    ],
  },
  ...(Object.keys(CAISSES) as (keyof typeof CAISSES)[]).map((c): Moment => ({
    id: `charger.${c}`,
    tranche: A,
    lieu: PLACE,
    fois: 'une',
    ancre: 'chargement',
    si: SUR_LA_PLACE,
    pas: [{ t: 'geste', geste: 'glisser', sur: 'chargement', issues: [{ id: 'chargee', montre: `la caisse « ${CAISSES[c]} » est bien calée`, effets: [{ ajouter: 'fete.caisses', de: 1 }] }] }],
  })),
  // Une chose est finie : Plume dit laquelle reste.
  {
    id: 'il-reste-la-lumiere',
    tranche: A,
    lieu: PLACE,
    fois: 'une',
    auto: true,
    si: { tous: [SUR_LA_PLACE, CHARGE, non(LUMIERE_CHOISIE)] },
    pas: [dit('FE15', 'plume', 'Tout est chargé ! Il reste à choisir la lumière.', e('joie', 1), { consigne: true })],
  },
  {
    id: 'il-reste-les-caisses',
    tranche: A,
    lieu: PLACE,
    fois: 'une',
    auto: true,
    si: { tous: [SUR_LA_PLACE, LUMIERE_CHOISIE, non(CHARGE)] },
    pas: [dit('FE16', 'plume', 'Belle lumière ! Il reste des caisses à charger.', e('joie', 1), { consigne: true })],
  },
  {
    id: 'tout-est-charge',
    tranche: A,
    lieu: PLACE,
    fois: 'une',
    auto: true,
    si: { tous: [SUR_LA_PLACE, CHARGE, LUMIERE_CHOISIE] },
    pas: [
      montre('Augustin et Firmin prennent la charrette à deux, et toute leur famille pousse', vaut('riviere.voie', 'partagee')),
      dit('FE17', 'barnabe', 'Marcher ? Avec mon plâtre ? Poussez-vous, je monte dans la charrette !', e('joie', 2, 'bougon'), { si: non(EN_CHAISE) }),
      dit('FE18', 'barnabe', 'Une chaise portée par des castors ? Hmpf. On dirait un roi.', e('fierte', 2, 'bougon, flatté'), { si: EN_CHAISE }),
      dit('FE19', 'barnabe', 'Il ne reste que la montée. Dis-moi quand on part !', e('determination', 2), { consigne: true }),
      { t: 'effets', effets: [passerA('montee')] },
    ],
  },
  {
    id: 'partir-au-sommet',
    tranche: A,
    lieu: PLACE,
    // Redescendue au village, Plume peut toujours remonter.
    fois: 'repetable',
    ancre: 'chargement',
    si: etape('montee'),
    pas: [
      { t: 'choix', options: [{ id: 'partir', bouton: 'Partir pour le sommet', effets: [{ si: { moment: ['matin'] }, alors: [{ attendre: 'apres-midi' }] }, { aller: SENTIER }] }, { id: 'pas-encore', bouton: 'Pas encore' }] },
    ],
  },

  // ─── 4. La montée ───
  {
    id: 'au-pied-du-sentier',
    tranche: A,
    lieu: SENTIER,
    fois: 'une',
    auto: true,
    si: etape('montee'),
    pas: [
      montre('le sentier du sommet se perd dans le brouillard ; le vent a tourné les panneaux'),
      montre('sur une pierre, une enveloppe violette : le chemin des gardiens'),
      dit('FE20', 'plume', 'Encore une lettre violette ! Elle dit le chemin.', e('surprise', 2), { si: non(DEVINE) }),
      dit('FE21', 'plume', 'Une lettre violette ! Moi, je sais de qui… Chut !', e('malice', 2, 'tout bas'), { si: DEVINE }),
      dit('FE22', 'plume', 'Qui marche devant avec nous ? Choisis qui tu veux.', e('curiosite', 1), { consigne: true }),
      { t: 'effets', effets: [{ donner: 'chemin-des-gardiens' }] },
    ],
  },
  {
    id: 'qui-marche-devant',
    tranche: A,
    lieu: SENTIER,
    fois: 'une',
    ancre: 'tete-du-cortege',
    si: { tous: [etape('montee'), { joue: 'au-pied-du-sentier' }] },
    pas: [
      { t: 'choix', options: (Object.keys(PROMPTS) as Devant[]).map((d) => ({ id: d, bouton: PROMPTS[d], effets: [{ mettre: 'montee.devant', a: d }] })) },
      dit('FE23', 'margot', 'Moi devant ! Je vole, je regarde, et je te raconte tout !', e('enthousiasme', 3), { si: devant('margot') }),
      dit('FE24', 'gisele', 'Suis-moi. Cette montagne, je la connais par cœur.', e('fierte', 2), { si: devant('gisele') }),
      dit('FE25', 'plume', 'Je passe devant ! J’ouvre l’œil.', e('determination', 2), { si: devant('mascotte') }),
      dit('FE26', 'plume', 'Lis la lettre, puis le panneau. Quel chemin faut-il prendre ?', e('curiosite', 1), { consigne: true }),
    ],
  },
  ...CARREFOURS.flatMap((c, n): Moment[] => {
    const ici: Condition = { tous: [{ joue: 'qui-marche-devant' }, vaut('montee.carrefour', n)] }
    return [
      {
        id: `carrefour.${c.id}`,
        tranche: A,
        lieu: SENTIER,
        fois: 'une',
        ancre: panneau(c),
        si: ici,
        pas: [
          { t: 'defi', defi: `carrefour.${c.id}` },
          {
            t: 'geste',
            geste: 'toucher',
            sur: panneau(c),
            defi: `carrefour.${c.id}`,
            issues: c.planches.map(([id]): Issue =>
              id === c.bon
                ? { id, montre: c.suite, effets: [{ ajouter: 'montee.carrefour', de: 1 }] }
                : { id, aide: true, montre: 'le brouillard cache tout ; le cortège revient au panneau', dit: { qui: 'plume', texte: `Hum, je ne crois pas. On relit : on est ${c.ou}.`, emotion: e('curiosite', 1) } },
            ),
          },
        ],
      },
      // L'aide de plus de celui qui marche devant, quand l'enfant la demande : ce qu'il voit ou sait, jamais le mot.
      {
        id: `demander-de-l-aide.${c.id}`,
        tranche: A,
        lieu: SENTIER,
        fois: 'repetable',
        ancre: 'tete-du-cortege',
        si: ici,
        pas: (Object.keys(PROMPTS) as Devant[]).map((d) => dit(`FE27.${c.id}.${d}`, d === 'mascotte' ? 'plume' : d, ...c.aides[d], { si: devant(d) })),
      },
    ]
  }),
  {
    id: 'chevrette-sur-le-panneau',
    tranche: A,
    lieu: SENTIER,
    fois: 'une',
    auto: true,
    si: { tous: [vaut('montee.carrefour', 1), CHEVRETTE_ECHAPPEE] },
    pas: [
      montre('ding, ding : au deuxième carrefour, Chevrette est perchée sur le panneau'),
      dit('FE28', 'gisele', 'Chevrette ! Descends de là, coquine ! Tu viens à la fête avec nous.', e('joie', 3, 'soulagée, faussement fâchée')),
      { t: 'effets', effets: [{ evenement: 'chevrette.retrouvee', public: true }] },
    ],
  },
  {
    id: 'au-dessus-des-nuages',
    tranche: A,
    lieu: SENTIER,
    fois: 'une',
    auto: true,
    si: { tous: [etape('montee'), { fait: 'montee.carrefour', min: 3 }] },
    pas: [montre('le cortège sort du brouillard, au-dessus des nuages'), { t: 'effets', effets: [{ aller: SOMMET }, passerA('sommet')] }],
  },

  // ─── 5. Le sommet ───
  {
    id: 'au-sommet',
    tranche: A,
    lieu: SOMMET,
    fois: 'une',
    auto: true,
    si: etape('sommet'),
    pas: [
      montre('un grand plateau, la Grande Lanterne et son cristal fendu ; toute l’île en dessous'),
      montre('les invités arrivent, par petits groupes'),
      montre('Chevrette trotte à côté de Gisèle, sa clochette au cou', CHEVRETTE_A_L_ABRI),
      dit('FE29', 'barnabe', 'Hmpf. Trente ans que je n’étais pas monté. C’est… beau.', e('tendresse', 3, 'ému, bougon')),
      dit('FE30', 'plume', 'On décore comme tu veux ! Et on dresse la grande table.', e('enthousiasme', 2), { consigne: true }),
    ],
  },
  {
    id: 'decorer',
    tranche: A,
    lieu: SOMMET,
    fois: 'repetable',
    ancre: 'places-a-decorer',
    si: { tous: [etape('sommet'), { joue: 'au-sommet' }, non({ joue: 'tout-est-pret' }), { fait: 'fete.decorations', max: 5 }] },
    pas: [{ t: 'geste', geste: 'glisser', sur: 'places-a-decorer', issues: [{ id: 'posee', montre: 'la décoration tient, là où l’enfant l’a mise', effets: [{ ajouter: 'fete.decorations', de: 1 }] }] }],
  },
  {
    id: 'dresser-la-table',
    tranche: A,
    lieu: SOMMET,
    fois: 'une',
    ancre: 'grande-table',
    si: { tous: [etape('sommet'), { joue: 'au-sommet' }] },
    pas: [
      { t: 'geste', geste: 'glisser', sur: 'grande-table', issues: [{ id: 'dressee', montre: 'le gâteau au milieu, les assiettes autour' }] },
      montre('à côté du gâteau, la tarte violette de Rosalie', { fait: 'rosalie.tarte-offerte' }),
      dit('FE31', 'rosalie', 'Quelle belle table ! Tu peux encore décorer. Sinon, dis que c’est prêt.', e('joie', 2), { consigne: true }),
    ],
  },
  {
    id: 'tout-est-pret',
    tranche: A,
    lieu: SOMMET,
    fois: 'repetable',
    ancre: 'grande-table',
    si: { tous: [etape('sommet'), { joue: 'dresser-la-table' }, non({ evenement: 'fete.prete' })] },
    pas: [
      { t: 'choix', options: [{ id: 'pret', bouton: 'C’est prêt !', effets: [{ si: non({ moment: ['soir'] }), alors: [{ attendre: 'soir' }] }, { evenement: 'fete.prete', public: true }] }, { id: 'encore', bouton: 'Je décore encore' }] },
    ],
  },

  // ─── 6. Le secret de Mamie ───
  {
    id: 'le-secret-de-mamie',
    tranche: A,
    lieu: SOMMET,
    fois: 'une',
    auto: true,
    si: { evenement: 'fete.prete' },
    pas: [
      montre('le soir tombe ; Mamie Bérénice s’avance devant tout le monde'),
      dit('FE32', 'mamie-berenice', 'Mes amis, les lettres violettes, c’était moi.', e('tendresse', 2, 'un peu intimidée')),
      dit('FE33', 'mamie-berenice', 'Toi, tu le savais.', e('malice', 2, 'un clin d’œil à Plume'), { si: DEVINE }),
      dit('FE34', 'plume', 'C’était toi, Mamie Bérénice ? Oh, quelle surprise !', e('surprise', 3), { si: non(DEVINE) }),
      dit('FE35', 'barnabe', 'Hmpf. Je le savais.', e('fierte', 2, 'bougon, très content'), { si: { fait: 'secret.barnabe' } }),
      dit('FE36', 'barnabe', 'Hein ? Dans MA poste ? Hmpf. Bien joué, Bérénice.', e('surprise', 2, 'bougon, puis il rit'), { si: non({ fait: 'secret.barnabe' }) }),
      dit('FE37', 'mamie-berenice', 'Je suis la gardienne de la Lanterne. Mais mes yeux sont trop vieux pour voir l’étoile.', e('tristesse', 1, 'douce')),
      dit('FE38', 'mamie-berenice', 'Lis la règle des gardiens. Elle est gravée au pied de la Lanterne.', e('tendresse', 1), { consigne: true }),
    ],
  },
  {
    id: 'la-regle-des-gardiens',
    tranche: A,
    lieu: SOMMET,
    fois: 'une',
    ancre: 'regle-gravee',
    si: { joue: 'le-secret-de-mamie' },
    pas: [
      { t: 'defi', defi: 'regle-gravee' },
      { t: 'geste', geste: 'toucher', sur: 'regle-gravee', issues: [{ id: 'lue', montre: 'les lettres gravées brillent un peu sous la mousse', effets: [{ apprendre: 'regle-des-gardiens.gravee' }] }] },
      dit('FE39', 'mamie-berenice', 'Tu sais lire et tu as bon cœur. La Lanterne est à toi, petit facteur.', e('tendresse', 3, 'solennelle')),
      montre('Mamie Bérénice met dans les ailes de Plume la clochette et la flamme des gardiens'),
      { t: 'effets', effets: [{ donner: 'clochette-des-gardiens' }, { evenement: 'lanterne.confiee', public: true }] },
    ],
  },

  // ─── 7. La première étoile ───
  {
    id: 'le-ciel-s-assombrit',
    tranche: A,
    lieu: SOMMET,
    fois: 'une',
    auto: true,
    si: { joue: 'la-regle-des-gardiens' },
    pas: [
      montre('en bas, la grande horloge de la gare brille : on lit l’heure d’ici', JUSTE),
      dit('FE40', 'anatole', 'L’horloge de la gare retarde. Je te prête ma montre.', e('malice', 1), { si: LENTE }),
      dit('FE41', 'anatole', 'L’horloge de la gare dort encore. Je te prête ma montre.', e('joie', 1, 'il bâille'), { si: ARRETEE }),
      dit('FE42', 'plume', 'Le mot du professeur ! Il dit quand l’étoile se lève.', e('joie', 1, 'elle s’en souvient'), { si: { fait: 'fete.heure' } }),
      dit('FE43', 'anatole', 'J’ai écrit quand l’étoile se lève. Tiens, voilà mon mot.', e('fierte', 1), { si: non({ fait: 'fete.heure' }) }),
      dit('FE44', 'anatole', 'Lis mon mot, puis lis l’heure. Est-ce le moment ?', e('curiosite', 2), { consigne: true }),
    ],
  },
  ...([
    ['trop-tot', 'pas-encore', { joue: 'le-ciel-s-assombrit' }, 'on attend encore un peu ; le ciel devient bleu nuit, les aiguilles avancent'],
    ['pile', 'c-est-l-heure', { joue: 'est-ce-l-heure.trop-tot' }, 'c’est l’heure ! tout le monde lève la tête'],
  ] as [string, string, Condition, string][]).map(([quand, bon, si, suite]): Moment => ({
    id: `est-ce-l-heure.${quand}`,
    tranche: A,
    lieu: SOMMET,
    fois: 'une',
    ancre: 'cadran-du-soir',
    quand: { moment: ['soir'] },
    si,
    pas: [
      { t: 'defi', defi: `heure-de-l-etoile.${quand}` },
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'cadran-du-soir',
        defi: `heure-de-l-etoile.${quand}`,
        issues: ['c-est-l-heure', 'pas-encore'].map((id): Issue =>
          id === bon ? { id, montre: suite } : { id, aide: true, dit: { qui: 'anatole', texte: 'Relis mon mot. Puis regarde bien où est la grande aiguille.', emotion: e('curiosite', 1) } },
        ),
      },
      ...(quand === 'pile'
        ? [montre('en bas, la grande horloge sonne : pile à l’heure !', JUSTE), dit('FE45', 'anatole', 'Regarde bien le ciel. La première étoile, c’est toi qui la trouves.', e('enthousiasme', 2, 'chuchoté'), { consigne: true })]
        : [dit('FE46', 'anatole', 'Oui, encore un peu de patience. Et maintenant ?', e('joie', 1), { consigne: true })]),
    ],
  })),
  {
    id: 'la-premiere-etoile',
    tranche: A,
    lieu: SOMMET,
    fois: 'une',
    ancre: 'ciel-du-soir',
    quand: { moment: ['soir'] },
    si: { joue: 'est-ce-l-heure.pile' },
    pas: [
      {
        t: 'geste',
        geste: 'toucher',
        sur: 'ciel-du-soir',
        issues: [
          { id: 'trouvee', montre: 'une toute petite lumière, juste au-dessus de la Lanterne : la première étoile', effets: [{ evenement: 'etoile.trouvee', public: true }] },
          { id: 'ailleurs', aide: true, dit: { qui: 'anatole', texte: 'Pas là… Cherche un petit point qui brille.', emotion: e('curiosite', 1, 'chuchoté') } },
        ],
      },
      dit('FE47', 'plume', 'Elle est là ! Vite, on pose la lumière dans la Lanterne !', e('enthousiasme', 3), { consigne: true }),
    ],
  },
  {
    id: 'poser-la-lumiere',
    tranche: A,
    lieu: SOMMET,
    fois: 'une',
    ancre: 'grande-lanterne',
    si: { joue: 'la-premiere-etoile' },
    pas: [
      { t: 'geste', geste: 'glisser', sur: 'grande-lanterne', issues: [{ id: 'posee', montre: 'la lumière prend la place du cristal fendu ; la flamme des gardiens tremble au milieu' }] },
      dit('FE48', 'mamie-berenice', 'Garde ton doigt dessus, tout doucement. La lumière va monter.', e('tendresse', 2, 'à mi-voix'), { consigne: true }),
    ],
  },
  {
    id: 'rallumer-la-lanterne',
    tranche: A,
    lieu: SOMMET,
    fois: 'une',
    ancre: 'grande-lanterne',
    si: { joue: 'poser-la-lumiere' },
    pas: [
      { t: 'geste', geste: 'maintenir', sur: 'grande-lanterne', issues: [{ id: 'allumee', montre: 'la lumière monte, monte… et la Grande Lanterne éclaire toute l’île', effets: [passerA('allumee'), { evenement: 'lanterne.rallumee', public: true }] }] },
    ],
  },

  // ─── 8. La fête ───
  {
    id: 'la-lanterne-brille',
    tranche: A,
    lieu: SOMMET,
    fois: 'une',
    auto: true,
    si: etape('allumee'),
    pas: [
      montre('en bas, les fenêtres de l’île s’allument une à une'),
      montre('ding… l’horloge sonne seulement maintenant : tout le monde compte, tout le monde rit', LENTE),
      montre('autour de la Lanterne, la guirlande d’éclats scintille', ECLATS),
      montre('Pépin monte sur l’estrade avec sa flûte, à côté de Rosalie', PEPIN_SIGNE),
      montre('au loin, dans les arbres, une flûte joue', { tous: [{ fait: 'pepin.rencontre' }, non(PEPIN_SIGNE)] }),
      montre('musique, gâteau, danse : la fête commence'),
      dit('FE49', 'plume', 'Touche nos amis : ils ont tous quelque chose à te dire !', e('joie', 3), { consigne: true }),
      dit('FE50', 'margot', 'Et quand tu veux, touche-moi : je fais la photo !', e('enthousiasme', 2), { consigne: true }),
    ],
  },
  ...PARCE_QUE.map((p): Moment => ({
    id: `parce-que.${p.id}`,
    tranche: A,
    lieu: SOMMET,
    fois: 'repetable',
    scene: true,
    ancre: 'invites',
    si: { tous: [etape('allumee'), p.si] },
    pas: [dit(`PQ.${p.id}`, p.qui, p.texte, p.emotion, { parceQue: true })],
  })),

  // ─── 9. La carte postale ───
  {
    id: 'la-carte-postale',
    tranche: A,
    lieu: SOMMET,
    fois: 'une',
    ancre: 'invites',
    si: { tous: [etape('allumee'), { joue: 'la-lanterne-brille' }] },
    pas: [
      dit('FE51', 'margot', 'Plus personne ne bouge ! Choisis le cadre que tu veux.', e('enthousiasme', 2), { consigne: true }),
      {
        t: 'choix',
        options: ([['bois', 'Le cadre en bois'], ['fleurs', 'Le cadre à fleurs'], ['etoiles', 'Le cadre à étoiles']] as [Cadre, string][]).map(([id, bouton]) => ({
          id,
          bouton,
          effets: [{ mettre: 'fete.cadre', a: id }, passerA('faite'), { mettre: 'fete.faite', a: true }, { donner: 'carte-postale-de-la-fete' }, { recompense: 'fete-de-la-lanterne' }, { evenement: 'fete.faite', public: true }],
        })),
      },
      montre('clic ! l’image de la fête se fige dans son cadre ; un grand coffre s’ouvre'),
      dit('FE52', 'plume', 'On a rallumé la Grande Lanterne. Toi et moi !', e('joie', 3, 'émue')),
      { t: 'effets', effets: [{ aller: POSTE }, { dormir: true }] },
    ],
  },
  {
    id: 'le-lendemain-de-la-fete',
    tranche: A,
    lieu: POSTE,
    fois: 'une',
    auto: true,
    si: etape('faite'),
    pas: [
      montre('la carte postale de la fête est affichée au mur de la poste'),
      dit('FE53', 'barnabe', 'La plus belle carte de ma poste. Hmpf. J’ai une poussière dans l’œil.', e('tendresse', 3, 'ému, bougon')),
      dit('FE54', 'barnabe', 'L’île est à toi, petit facteur. Va où tu veux !', e('joie', 2), { consigne: true }),
    ],
  },
]

// ─── Les défis ──────────────────────────────────────────────────────
/** Un même texte dans les trois longueurs : le document n'en donne qu'un, déjà court. */
const partout = (texte: string): Defi['versions'] => ({ P1: { texte }, P3: { texte }, P5: { texte } })
const CHEMIN = 'Au gros rocher, prends le chemin des sapins. Puis passe le pont de pierre. Puis monte vers la cloche.'

export const DEFIS_FETE: Defi[] = [
  ...(Object.keys(CARTONS) as Carton[]).map((c): Defi => {
    const { avant, apres, attendu } = CARTONS[c]
    return { id: `carton.${c}`, tranche: A, but: `écrire le mot qui manque sur le carton : « ${avant} … ${apres} »`, attendu: { ...attendu, parmi: [...attendu.parmi] }, consigne: 'dite', reponse: 'ecrite', versions: {} }
  }),
  ...CARREFOURS.map((c): Defi => ({
    id: `carrefour.${c.id}`,
    tranche: A,
    but: `lire dans la lettre violette le chemin à prendre ${c.ou}, puis toucher la planche qui le porte`,
    attendu: { type: 'un', parmi: c.planches.map(([id]) => id), bon: c.bon },
    // L'écriture de la lettre violette ; les planches sont en imprimerie.
    consigne: 'attachee',
    reponse: 'etiquette-imprimerie',
    mots: c.planches.map(([, mot]) => mot),
    constantes: CARREFOURS.map((x) => x.bon),
    erreurs: ['deux mots qui se ressemblent (une lettre change)', 'la phrase d’un autre carrefour'],
    versions: partout(CHEMIN),
  })),
  {
    id: 'regle-gravee',
    tranche: A,
    but: 'lire la règle des gardiens, gravée au pied de la Lanterne (sans piège : lue avec Plume)',
    attendu: { type: 'accompagne' },
    consigne: 'gravee',
    reponse: 'aucune',
    constantes: ['étoile'],
    versions: partout('Allume-moi à la première étoile.'),
  },
  // Deux fois la même question : le cadran montre 8 heures, puis 8 heures et demie.
  ...([['trop-tot', 'pas-encore', '8 heures'], ['pile', 'c-est-l-heure', '8 heures et demie']] as const).map(([quand, bon, cadran]): Defi => ({
    id: `heure-de-l-etoile.${quand}`,
    tranche: A,
    but: `lire l’heure écrite, lire le cadran (il montre ${cadran}), et dire si c’est le moment`,
    attendu: { type: 'un', parmi: ['c-est-l-heure', 'pas-encore'], bon },
    consigne: 'imprimerie',
    reponse: 'geste',
    mots: ['heures', 'demie'],
    constantes: ['8 heures et demie'],
    erreurs: ['8 heures et 8 heures et demie confondues : la grande aiguille n’est pas regardée'],
    versions: {
      P1: { texte: 'La première étoile se lève à 8 heures et demie.' },
      P3: { texte: 'Le soir de la fête, la première étoile se lève à 8 heures et demie. Anatole.' },
      P5: { texte: 'Le soir de la fête, la première étoile se lève à 8 heures et demie. Anatole.' },
    },
  })),
]
/** Ce que montre le cadran à chaque question (heures, minutes). */
export const CADRANS_DU_SOIR = { 'trop-tot': [8, 0], pile: [8, 30] } as const
