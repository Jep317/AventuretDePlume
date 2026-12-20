/**
 * Conseils de prononciation : à partir de l'erreur proche trouvée par Pronunciada
 * (lettre muette prononcée, son remplacé, son oublié, mot piège), Plume donne un conseil doux.
 *
 * Règles (demande de Jérémie, 19/12) :
 * - ton gentil, jamais « faux » : « il me semble que… », « j'ai cru entendre… » ;
 * - le conseil ne dit jamais le mot à lire : le micro reste ouvert pendant que Plume parle,
 *   et sa voix ne doit pas pouvoir valider le mot à la place de l'enfant ;
 * - peu de conseils : un seul par sorte d'erreur et par mot, deux au plus par mot, un écart
 *   minimal entre deux conseils, et la 2e fois dans l'exercice, une version courte.
 */

export interface RivalInfo {
  label: string
  llr?: number
  sub?: { exp: string; got: string }
  fault?: boolean
}

export interface Advice {
  /** Sorte d'erreur (pour ne pas répéter le même conseil). */
  key: string
  /** Conseil complet (première fois dans l'exercice). */
  text: string
  /** Version courte (les fois suivantes). */
  short: string
}

/** Nom d'un son (API) tel que Plume le dit à un enfant. */
const SOUND: Record<string, string> = {
  p: 'p',
  b: 'b',
  t: 't',
  d: 'd',
  k: 'k',
  g: 'g',
  f: 'f',
  v: 'v',
  s: 's',
  z: 'z',
  ʃ: 'ch',
  ʒ: 'j',
  m: 'm',
  n: 'n',
  l: 'l',
  ʁ: 'r',
  r: 'r',
  ɲ: 'gn',
  j: 'ill',
  w: 'w',
  u: 'ou',
  o: 'o',
  ɔ: 'o',
  y: 'u',
  i: 'i',
  a: 'a',
  ɑ: 'a',
  e: 'é',
  ɛ: 'è',
  ə: 'e',
  ø: 'eu',
  œ: 'eu',
  ɑ̃: 'an',
  ɛ̃: 'in',
  ɔ̃: 'on',
  œ̃: 'un',
}
const VOWELS = new Set(['u', 'o', 'ɔ', 'y', 'i', 'a', 'ɑ', 'e', 'ɛ', 'ə', 'ø', 'œ', 'ɑ̃', 'ɛ̃', 'ɔ̃', 'œ̃'])

/** Lettre muette : « s » → « la lettre s » (nom de la lettre, pas son son). */
const letter = (c: string) => `la lettre ${c}`

/**
 * Conseil pour une erreur proche. `where` : comment désigner le mot sans le dire
 * (« ce mot » pour un mot seul, « le mot souligné en orange » dans une phrase).
 */
export function adviceFor(r: RivalInfo, where = 'ce mot'): Advice | null {
  const label = r.label
  // Lettre muette finale prononcée : « loup avec le p prononcé ».
  let m = /avec le (\w) prononcé$/.exec(label)
  if (m && r.llr !== undefined) {
    const c = m[1]
    return {
      key: `muette:${c}`,
      text: `Il me semble que tu as fait sonner ${letter(c)} à la fin de ${where}. Elle est muette : on ne l’entend pas. Essaie encore !`,
      short: `Attention, ${letter(c)} à la fin est muette.`,
    }
  }
  // « -er » lu « ère ».
  if (/ lu « .*ère »$/.test(label) && r.llr !== undefined)
    return {
      key: 'er',
      text: `J’ai cru entendre « ère » à la fin de ${where}. À la fin d’un mot, les lettres e, r font souvent le son é. Essaie encore !`,
      short: `À la fin, e, r fait le son é.`,
    }
  // Son oublié ou voyelle mal dite (phoneFault).
  if (r.fault) {
    m = /son \/(.+?)\/ pas entendu/.exec(label)
    if (m && SOUND[m[1]])
      return {
        key: `oubli:${m[1]}`,
        text: `Presque ! Je n’ai pas bien entendu le son « ${SOUND[m[1]]} » dans ${where}. Regarde bien toutes les lettres et relis-le.`,
        short: `Regarde bien le son « ${SOUND[m[1]]} ».`,
      }
    m = /voyelle \/(.+?)\/ pas reconnue/.exec(label)
    if (m && SOUND[m[1]])
      return {
        key: `voyelle:${m[1]}`,
        text: `Presque ! Regarde bien le son « ${SOUND[m[1]]} » dans ${where}, et relis-le doucement.`,
        short: `Regarde bien le son « ${SOUND[m[1]]} ».`,
      }
    return null
  }
  // Un son à la place d'un autre (b pour p, o pour ou…).
  if (r.sub) {
    const { exp, got } = r.sub
    const e = SOUND[exp]
    const g = SOUND[got]
    if (!e || !g) return null
    const vowel = VOWELS.has(exp)
    return {
      key: `son:${exp}>${got}`,
      text: vowel
        ? `J’ai cru entendre « ${g} » au lieu de « ${e} » dans ${where}. Regarde bien les lettres et relis-le.`
        : `Il me semble que tu as dit le son « ${g} » au lieu du son « ${e} ». Regarde bien les lettres de ${where} et relis-le.`,
      short: `Attention au son « ${e} », pas « ${g} ».`,
    }
  }
  // Mot piège (un autre mot qui lui ressemble) : on ne dit ni l'un ni l'autre.
  if (r.llr === undefined)
    return {
      key: 'piege',
      text: `Attention, tu as peut-être lu un autre mot qui lui ressemble. Regarde bien toutes les lettres de ${where}.`,
      short: `Regarde bien toutes les lettres.`,
    }
  return null
}

/** Écart minimal entre deux conseils (ms). */
export const ADVICE_GAP_MS = 6000
/** Conseils au plus pour un même mot ou une même phrase. */
export const ADVICE_PER_ITEM = 2

/**
 * Tient le compte des conseils d'un exercice et décide si Plume parle.
 * Renvoie le texte à dire, ou null (Plume encourage alors sans parler).
 */
export class AdviceBook {
  private seenInExercise = new Set<string>()
  private item = -1
  private keysForItem = new Set<string>()
  private last = -Infinity

  pick(a: Advice | null, item: number, now: number): string | null {
    if (!a) return null
    if (item !== this.item) {
      this.item = item
      this.keysForItem.clear()
    }
    if (this.keysForItem.has(a.key) || this.keysForItem.size >= ADVICE_PER_ITEM) return null
    if (now - this.last < ADVICE_GAP_MS) return null
    this.keysForItem.add(a.key)
    this.last = now
    const again = this.seenInExercise.has(a.key)
    this.seenInExercise.add(a.key)
    return again ? a.short : a.text
  }

  reset() {
    this.seenInExercise.clear()
    this.item = -1
    this.keysForItem.clear()
    this.last = -Infinity
  }
}
