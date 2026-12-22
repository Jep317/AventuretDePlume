/**
 * Conseils de prononciation : à partir de l'erreur trouvée par le micro (audio/decide.ts)
 * (lettre muette prononcée, son remplacé, son oublié, mot piège), Plume donne un conseil doux.
 *
 * Règles (demande de Jérémie, 19/12) :
 * - ton gentil, jamais « faux » : « il me semble que… », « j'ai cru entendre… » ;
 * - le conseil ne dit jamais le mot à lire : le micro reste ouvert pendant que Plume parle,
 *   et sa voix ne doit pas pouvoir valider le mot à la place de l'enfant ;
 * - peu de conseils : un seul par sorte d'erreur et par mot, deux au plus par mot, un écart
 *   minimal entre deux conseils, et la 2e fois dans l'exercice, une version courte.
 */

/** Erreur trouvée par la décision du micro (audio/decide.ts) : seuls ces champs servent. */
export interface FaultInfo {
  kind: 'oubli' | 'confusion' | 'ajout' | 'autre' | 'piege' | 'bruit'
  label: string
  ipa?: string
  others?: string[]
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
 * Conseil pour une erreur trouvée par le micro. `where` : comment désigner le mot sans le dire
 * (« ce mot » pour un mot seul, « le mot souligné en orange » dans une phrase).
 */
export function adviceFor(f: FaultInfo, where = 'ce mot'): Advice | null {
  switch (f.kind) {
    case 'ajout': {
      // Libellés de confusions.ts : « p de « loup » », « r de « gronder » » (-er lu « ère »).
      const m = /^(\S) de « (.+) »/.exec(f.label)
      if (!m) return null
      const [, c, word] = m
      if (c === 'r' && word.endsWith('er'))
        return {
          key: 'er',
          text: `J’ai cru entendre « ère » à la fin de ${where}. À la fin d’un mot, les lettres e, r font souvent le son é. Essaie encore !`,
          short: `À la fin, e, r fait le son é.`,
        }
      return {
        key: `muette:${c}`,
        text: `Il me semble que tu as fait sonner ${letter(c)} à la fin de ${where}. Elle est muette : on ne l’entend pas. Essaie encore !`,
        short: `Attention, ${letter(c)} à la fin est muette.`,
      }
    }
    case 'oubli': {
      const e = f.ipa && SOUND[f.ipa]
      if (!e) return null
      return {
        key: `oubli:${f.ipa}`,
        text: `Presque ! Je n’ai pas bien entendu le son « ${e} » dans ${where}. Regarde bien toutes les lettres et relis-le.`,
        short: `Regarde bien le son « ${e} ».`,
      }
    }
    case 'confusion': {
      const e = f.ipa && SOUND[f.ipa]
      if (!e) return null
      // Un seul son possible à la place : Plume peut le nommer. Sinon, elle désigne le son attendu.
      const g = f.others?.length === 1 ? SOUND[f.others[0]] : undefined
      if (g && g !== e)
        return {
          key: `son:${f.ipa}>${f.others![0]}`,
          text: VOWELS.has(f.ipa!)
            ? `J’ai cru entendre « ${g} » au lieu de « ${e} » dans ${where}. Regarde bien les lettres et relis-le.`
            : `Il me semble que tu as dit le son « ${g} » au lieu du son « ${e} ». Regarde bien les lettres de ${where} et relis-le.`,
          short: `Attention au son « ${e} », pas « ${g} ».`,
        }
      return {
        key: `son:${f.ipa}`,
        text: `Presque ! Regarde bien le son « ${e} » dans ${where}, et relis-le doucement.`,
        short: `Regarde bien le son « ${e} ».`,
      }
    }
    case 'autre': {
      const e = f.ipa && SOUND[f.ipa]
      if (!e) return null
      return {
        key: `voyelle:${f.ipa}`,
        text: `Presque ! Regarde bien le son « ${e} » dans ${where}, et relis-le doucement.`,
        short: `Regarde bien le son « ${e} ».`,
      }
    }
    case 'piege':
      // Un autre mot qui lui ressemble : on ne dit ni l'un ni l'autre.
      return {
        key: 'piege',
        text: `Attention, tu as peut-être lu un autre mot qui lui ressemble. Regarde bien toutes les lettres de ${where}.`,
        short: `Regarde bien toutes les lettres.`,
      }
    default:
      // Bruit : rien à conseiller.
      return null
  }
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

/**
 * Bulle de Plume quand l'élément vient d'être bien lu. Elle remplace (sans parler) ce qui parlait de
 * l'élément : conseil (« Presque ! … ») ou rappel, même déjà fini de dire, sinon la bulle le montre
 * encore sur le mot validé et sur le suivant. `advising` couvre aussi le court délai avant que le
 * conseil ne commence à être dit.
 */
export function bubbleOnSuccess(s: { speaking: boolean; advising: boolean; aboutItem: boolean }): 'cheer' | 'keep' {
  return s.speaking || s.advising || s.aboutItem ? 'cheer' : 'keep'
}

/** Petits mots qui précèdent le mot redit (demande de Jérémie, 21/12 : pas de fioriture). */
export const CONFIRM_WORDS = ['Oui', 'Bien', 'Super', 'Voilà'] as const
/** Part des fois où Plume redit le mot seul, sans petit mot devant. */
export const CONFIRM_ALONE = 0.25

/**
 * Ce que Plume dit quand l'élément vient d'être bien lu, pour que l'enfant soit sûr :
 * « Oui, chat. », « Bien, chat. »… ou parfois « chat. » tout seul. Phrase : on ne la relit pas
 * (trop long, ça ralentirait le jeu ; les mots déjà verts suffisent), seulement « Oui ! », « Bien ! »…
 * Jamais deux fois de suite le même petit mot. `prev` : le petit mot d'avant (ou '' : mot seul).
 */
export function confirmLine(word: string | null, prev: string | null, rnd: () => number = Math.random): { text: string; lead: string } {
  if (word && rnd() < CONFIRM_ALONE && prev !== '') return { text: `${word}.`, lead: '' }
  const pool = CONFIRM_WORDS.filter((w) => w !== prev)
  const lead = pool[Math.floor(rnd() * pool.length) % pool.length]
  return { text: word ? `${lead}, ${word}.` : `${lead} !`, lead }
}
