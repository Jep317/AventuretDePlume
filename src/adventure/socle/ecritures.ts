/**
 * La table des écritures (graphèmes) de l'aventure.
 * Source : « Socle d'écritures de l'aventure de Plume », version du 19/12.
 *
 * Une écriture est notée avec le son qu'elle fait dans le mot appris :
 * « c » qui fait [k] (avec) et « c » qui fait [s] devant e (vacances) sont deux
 * écritures différentes. La table est tenue à la main : aucune règle
 * automatique ne devine la prononciation d'un mot.
 *
 * Les identifiants n'ont pas d'accent et ne changent jamais (les ajouts du
 * parent sont enregistrés avec eux).
 */
export interface Ecriture {
  id: string
  /** Les lettres écrites. */
  graphie: string
  /** Comment la nommer dans l'espace parent. */
  libelle: string
  /** Lettre muette : elle s'écrit et ne s'entend pas. */
  muette?: boolean
}

const e = (id: string, graphie: string = id, libelle: string = graphie): Ecriture => ({ id, graphie, libelle })
const muette = (lettre: string, libelle = `${lettre} muet`): Ecriture => ({ id: `muet-${lettre}`, graphie: lettre, libelle, muette: true })

export const ECRITURES: Ecriture[] = [
  // Voyelles
  e('a'),
  e('a-circ', 'â'),
  e('a-grave', 'à'),
  e('i'),
  e('y', 'y', 'y (seul)'),
  e('e', 'e', 'e (repas)'),
  e('e-ouvert', 'e', 'e + consonne qui fait [è] (avec)'),
  e('e-aigu', 'é'),
  e('e-grave', 'è'),
  e('e-circ', 'ê'),
  e('u'),
  e('u-circ', 'û'),
  e('o'),
  e('o-circ', 'ô'),
  e('ou'),
  e('au'),
  e('eau'),
  e('eu'),
  e('oi'),
  e('ai'),
  e('ei'),
  e('ui'),
  e('on'),
  e('om'),
  e('an'),
  e('am'),
  e('en'),
  e('em'),
  e('in'),
  e('im'),
  e('ien'),
  e('eux'),
  e('ment'),
  e('er-final', 'er', 'er final qui fait [é]'),
  e('ez-final', 'ez', 'ez final'),
  e('et-final', 'et', 'et final'),
  e('ier-final', 'ier', 'ier final'),
  // Consonnes
  e('l'),
  e('r'),
  e('p'),
  e('m'),
  e('d'),
  e('n'),
  e('v'),
  e('t'),
  e('j'),
  e('b'),
  e('f'),
  e('k'),
  e('z'),
  e('c-k', 'c', 'c qui fait [k]'),
  e('c-s-e', 'c', 'c qui fait [s] devant e'),
  e('c-cedille', 'ç'),
  e('g-dur', 'g', 'g dur'),
  e('qu'),
  e('ch'),
  e('ph'),
  // Le « s » qui fait [s] : au début d'un mot (sac), ou devant une consonne (Augustin, cristaux).
  e('s', 's', 's qui fait [s] (au début d’un mot)'),
  e('ss'),
  e('ll'),
  e('rr'),
  e('nn'),
  e('tt'),
  e('pp'),
  // Lettres muettes
  muette('s'),
  muette('t'),
  muette('e', 'e muet à la fin'),
  muette('p'),
  muette('d'),
  muette('x'),
  muette('h'),
  // Écritures connues de la table mais apportées par aucune source pour l'instant.
  e('s-z', 's', 's entre deux voyelles qui fait [z]'),
  e('g-doux', 'g', 'g qui fait [j] (ge, gi)'),
  e('c-s-i', 'c', 'c qui fait [s] devant i'),
  muette('c'),
  e('ain'),
  e('ein'),
  e('oin'),
  e('un'),
  e('gn'),
  e('ill'),
  e('oeu', 'œu'),
  e('mm'),
]

const PAR_ID = new Map(ECRITURES.map((x) => [x.id, x]))
export const ecritureOf = (id: string) => PAR_ID.get(id)

// ─── Le découpage d'un mot ──────────────────────────────────────────
/**
 * Un mot découpé à la main : les identifiants de ses écritures, séparés par
 * des espaces. Une lettre entre parenthèses est affichée en gris : c'est une
 * lettre muette que le socle ne connaît pas (le c de « banc »), elle ne compte
 * pas pour lire le mot.
 *   banc   →  'b an (c)'
 *   avec   →  'a v e-ouvert c-k'
 */
export type Decoupage = string

export interface Morceau {
  /** Identifiant de l'écriture, ou `null` pour une lettre grise. */
  ecriture: string | null
  graphie: string
}

export function parseSplit(decoupage: Decoupage): Morceau[] {
  return decoupage
    .trim()
    .split(/\s+/)
    .map((jeton) => {
      const gris = /^\((.+)\)$/.exec(jeton)
      if (gris) return { ecriture: null, graphie: gris[1] }
      const def = PAR_ID.get(jeton)
      if (!def) throw new Error(`Écriture inconnue : ${jeton}`)
      return { ecriture: def.id, graphie: def.graphie }
    })
}

/** Les écritures qu'il faut connaître pour lire le mot seul (sans les lettres grises). */
export const neededFor = (decoupage: Decoupage): string[] => [...new Set(parseSplit(decoupage).flatMap((m) => (m.ecriture ? [m.ecriture] : [])))]

/** Le mot tel qu'il s'écrit, sans majuscule ni espace : sert à vérifier qu'un découpage redonne bien son mot. */
export const plain = (mot: string) => mot.toLowerCase().replace(/[\s'’-]/g, '')
export const spelled = (decoupage: Decoupage) => parseSplit(decoupage).map((m) => m.graphie).join('')
