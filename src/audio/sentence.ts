import { soundKey, tokens } from '../engine/reading'
import {
  buildTarget,
  comparing,
  confuseWord,
  passProb,
  scoreAll,
  targetOf,
  trapAt,
  TRAP_MARGIN,
  type SentenceScore,
  type Target,
  type TWord,
  type WordScore,
} from './pronunciada'
import { findFault, LIMITS, type Fault } from './decide'
import { netSound, sustained } from './voicing'

/**
 * Phrases notées par Pronunciada (expérimental).
 *
 * - Décision mot par mot, jamais sur la note globale de la phrase.
 * - Pendant la lecture, le début du morceau est renoté régulièrement : un mot s'allume
 *   (vert pâle) quand il passe, que ceux d'avant sont lus et qu'il est fini depuis un instant.
 * - Après un silence, contrôle final du morceau : mots refusés (orange) et erreurs proches.
 *   Deux analyses pour tous les mots : la phrase exacte, et la phrase « avec confusions »
 *   (confusions.ts, decide.ts) : sons confondus, oubliés, lettres muettes prononcées.
 * - Un mot validé le reste. La lecture suivante ne porte que sur la suite de la phrase.
 * - Prénoms (majuscule en milieu de phrase) : jamais refusés, ni comparés.
 */

/** Temps après la fin d'un mot avant de l'allumer (l'enfant peut être en train de le finir). */
const SETTLE = 0.4
/** Mots suivis d'une liaison obligatoire devant une voyelle (déterminants, pronoms, prépositions, adjectifs avant le nom). */
const LIAISON = new Set(
  (
    'les des ces mes tes ses nos vos leurs aux un deux trois six dix vingt cent quels quelles ' +
    'nous vous ils elles on en dont chez dans sans sous très plus bien tout tous toutes quand ' +
    'beaux gros grand grands petit petits bons mauvais vieux nouveaux joli jolis autres certains plusieurs ' +
    // Liaisons facultatives mais très courantes (« il est‿arrivé », « pas‿encore ») : acceptées aussi.
    'est sont ont etait pas trop mais'
  ).split(' '),
)
const LIAISON_PHONES = new Set(['z', 't', 'n', 'p'])
/** Consonnes proches : la lettre muette n'est pas jugée si le mot suivant commence par le même son ou son voisin (« est très », « trois sacs », « beaucoup de »). */
const NEAR: Record<string, string> = { s: 'sz', z: 'sz', t: 'td', d: 'td', p: 'pbdt', g: 'gk', 'ʁ': 'ʁ' }
/** Part minimale du son du morceau que les mots validés doivent expliquer (sinon : bruit, autre chose). */
export const COVER_MIN = 0.35
/** … et seulement s'il reste plus que ça (s) de son inexpliqué : un petit mot relu seul (« les ») dure 0,1 s dans un morceau de 0,3 s. */
export const COVER_SLACK = 0.7
/**
 * Son tenu le plus court d'une phrase lue (s). Plus bas que pour un mot seul (MIN_HELD) : dans une
 * phrase, un clic ou un « p » fort au milieu des mots fausse la mesure. 240 vraies phrases : 0,05 s
 * au moins ; clavier, tic-tac, coups : 0,03 à 0,04 s.
 */
export const SENT_MIN_HELD = 0.045
/** Pause maximale (s) entre deux mots liés. */
const LIAISON_GAP = 0.25
const plainWord = (w: string) =>
  w
    .toLowerCase()
    .replace(/^.*[’']/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]/g, '')
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'y', 'ɛ', 'ɔ', 'ə', 'ø', 'œ', 'ɑ', 'ɑ̃', 'ɛ̃', 'ɔ̃', 'œ̃'])

export type WordState = 'todo' | 'heard' | 'ok' | 'retry'

export interface SentenceWordVerdict {
  /** Position dans la phrase entière. */
  index: number
  text: string
  ok: boolean
  prob: number
  omitted: boolean
  /** Son le plus faible (diagnostic parent). */
  low?: { ipa: string; prob: number }
  /** Erreur trouvée : son confondu, oublié, lettre muette prononcée, mot piège (voir decide.ts). */
  fault?: Fault
}

export const sentenceTarget = (sentence: string) => targetOf(sentence) as Target | undefined

/** Mots de la phrase tels que Pronunciada les découpe, avec leur place dans le texte (pour l'affichage). */
export function sentenceParts(sentence: string): { text: string; word?: number }[] {
  const t = sentenceTarget(sentence)
  if (!t) return [{ text: sentence }]
  const out: { text: string; word?: number }[] = []
  let at = 0
  t.words.forEach((w, i) => {
    const [a, b] = w.char_span ?? [sentence.indexOf(w.text, at), sentence.indexOf(w.text, at) + w.text.length]
    if (a > at) out.push({ text: sentence.slice(at, a) })
    out.push({ text: sentence.slice(a, b), word: i })
    at = b
  })
  if (at < sentence.length) out.push({ text: sentence.slice(at) })
  return out
}

/** Prénom : majuscule ailleurs qu'en début de phrase (« Tara », « Colin »). */
export function isName(t: Target, i: number) {
  const w = t.words[i].text.replace(/^.*[’']/, '')
  return i > 0 && /^\p{Lu}/u.test(w)
}

const passes = (w: WordScore | undefined) => !!w && !w.omitted && w.prob >= passProb()

/**
 * Analyse en cours de lecture : combien de mots, à partir de `from`, peuvent déjà s'allumer.
 * Seulement des mots qui passent, à la suite, et finis depuis un instant. Jamais de refus ici.
 */
export function heardPrefix(t: Target, from: number, r: SentenceScore, duration: number): number {
  let n = 0
  for (let k = 0; k < r.words.length; k++) {
    const w = r.words[k]
    if (!(passes(w) || (isName(t, from + k) && !w.omitted))) break
    if (w.end !== undefined && w.end > duration - SETTLE) break
    n++
  }
  return n
}

/** Cible de la suite de la phrase, à partir du mot `from`. */
export function restOf(t: Target, from: number, to = t.words.length): Target {
  if (from === 0 && to >= t.words.length) return t
  const ws = t.words.slice(from, to)
  // Dernier mot relu sans le suivant (« les » seul) : la liaison du dictionnaire (« lez ») est retirée.
  if (to < t.words.length && ws.length) ws[ws.length - 1] = withoutLiaison(t, to - 1)
  return buildTarget(t, ws)
}

/** Le mot k sans le son de liaison que le dictionnaire a mis à la fin (« les » : lez → le). */
export function withoutLiaison(t: Target, k: number): TWord {
  const w = t.words[k]
  const next = t.words[k + 1]?.syllables[0]?.phones[0]?.ipa
  const sy = w.syllables[w.syllables.length - 1]
  const last = sy?.phones[sy.phones.length - 1]?.ipa
  if (!next || !VOWELS.has(next) || !LIAISON.has(plainWord(w.text)) || !LIAISON_PHONES.has(last ?? '') || sy.phones.length < 2) return w
  const c = structuredClone(w)
  c.syllables[c.syllables.length - 1].phones.pop()
  return c
}

// Mots comparés par le son : le navigateur écrit souvent un homophone (« chant » pour « champ »).
const plainTok = (w: string) => tokens(w).map(soundKey).filter(Boolean)

/**
 * Partie de la phrase à chercher dans un nouveau morceau : un groupe de mots pas encore validés.
 * Le navigateur (Google) sert de guide : on prend le groupe qui contient les mots qu'il a
 * entendus (« histoire » relu seul). Sans indice, le premier groupe et toute la suite.
 * Le navigateur ne fait que choisir où chercher : c'est toujours Pronunciada qui valide.
 */
export function chooseRange(sentence: string, ok: Set<number>, heard: string): [number, number][] {
  const t = sentenceTarget(sentence)
  if (!t) return []
  const n = t.words.length
  const runs: [number, number][] = []
  for (let k = 0; k < n; k++) {
    if (ok.has(k)) continue
    const a = k
    while (k < n && !ok.has(k)) k++
    runs.push([a, k])
  }
  if (!runs.length) return []
  const first = runs[0][0]
  const got = new Set(plainTok(heard))
  if (got.size) {
    let best: [number, number] | null = null
    let bestHits = 0
    for (const [a, b] of runs) {
      const hits = t.words.slice(a, b).filter((w) => plainTok(w.text).some((x) => got.has(x))).length
      if (hits > bestHits) {
        best = [a, b]
        bestHits = hits
      }
    }
    if (best) {
      // Les mots voisins que l'enfant a relus avec (« dans le ») sont ajoutés à la recherche,
      // sinon ils gênent l'alignement. Déjà validés, ils ne sont pas jugés de nouveau.
      let [a, b] = best
      const said = (k: number) => plainTok(t.words[k].text).some((x) => got.has(x))
      for (let m = 0; m < 2 && a > 0 && said(a - 1); m++) a--
      for (let m = 0; m < 2 && b < n && said(b); m++) b++
      // Un groupe long (rien encore validé) : l'enfant n'en a peut-être relu qu'un bout
      // (« Dimanche » seul). On essaie aussi juste les mots entendus, et ce bout plus le mot
      // suivant (le navigateur en rate souvent un) ; la meilleure partie est gardée.
      const hit = Array.from({ length: b - a }, (_, j) => a + j).filter(said)
      const out: [number, number][] = []
      const add = (x: number, y: number) => {
        if (x < y && !out.some(([p, q]) => p === x && q === y)) out.push([x, y])
      }
      if (hit.length) {
        const lo = hit[0]
        const hi = hit[hit.length - 1] + 1
        add(lo, hi)
        add(lo, Math.min(b, hi + 1))
      }
      add(a, b)
      return out
    }
  }
  // Pas d'indice : chaque groupe manquant seul, plus toute la suite (relecture de la fin).
  // Le morceau est noté contre chacun et on garde celui qui lui correspond le mieux.
  const out = [...runs]
  if (runs.length > 1) out.push([first, n])
  // Rien encore validé au début : l'enfant a peut-être relu seulement le premier mot.
  if (runs[0][1] - first > 1) out.push([first, first + 1])
  return out
}

/** Parmi plusieurs parties possibles, celle qui correspond le mieux au morceau (une seule analyse groupée). */
export async function pickRange(
  sentence: string,
  ranges: [number, number][],
  samples: Float32Array,
): Promise<{ range: [number, number]; pre?: SentenceScore }> {
  const t = sentenceTarget(sentence)
  if (!t || ranges.length <= 1) return { range: ranges[0] ?? [0, 0] }
  const rs = await scoreAll(
    samples,
    ranges.map(([a, b]) => restOf(t, a, b)),
  )
  // Le plus de mots qui passent, puis la meilleure note moyenne des mots entendus.
  const rank = (r: SentenceScore) => {
    const said = r.words.filter((w) => !w.omitted)
    return [r.words.filter(passes).length, said.length ? said.reduce((x, w) => x + w.prob, 0) / said.length : 0]
  }
  let best = 0
  ranges.forEach((_, j) => {
    const [p, q] = rank(rs[j])
    const [bp, bq] = rank(rs[best])
    if (p > bp || (p === bp && q > bq)) best = j
  })
  return { range: ranges[best], pre: rs[best] }
}

/** Note en cours de lecture (sans erreurs proches). */
export async function scorePartial(sentence: string, from: number, samples: Float32Array) {
  const t = sentenceTarget(sentence)
  if (!t) return 0
  // Clavier, chocs : pas de son tenu, rien ne s'allume (même garde-fou que le contrôle final).
  if (sustained(samples)[1] < SENT_MIN_HELD) return 0
  const [r] = await scoreAll(samples, [restOf(t, from)])
  const n = heardPrefix(t, from, r, samples.length / 16000)
  // Un petit mot trouvé dans beaucoup de bruit : on attend le contrôle final.
  const explained = r.words.slice(0, n).reduce((x, w) => x + Math.max(0, (w.end ?? 0) - (w.start ?? 0)), 0)
  const sound = netSound(samples)
  return sound > 0 && explained / sound < COVER_MIN / 2 && sound - explained > COVER_SLACK ? 0 : n
}

/**
 * Contrôle final d'un morceau, sur les mots `from` à `to` (exclu ; par défaut la fin).
 * Renvoie un verdict pour les mots jugés ; les mots après le dernier mot reconnu n'en ont
 * pas (pas encore lus), sauf si rien n'a été reconnu : le premier mot est alors à relire.
 */
export async function scoreFinal(
  sentence: string,
  from: number,
  samples: Float32Array,
  to?: number,
  pre?: SentenceScore,
  diag?: { cover?: number; coverAll?: number; held?: number; ignored?: string },
): Promise<SentenceWordVerdict[]> {
  const t = sentenceTarget(sentence)
  if (!t) return []
  // Clics et chocs (clavier, souris) : aucun son tenu comme une voyelle, le morceau est ignoré.
  const held = sustained(samples)[1]
  if (diag) diag.held = held
  if (held < SENT_MIN_HELD) {
    if (diag) diag.ignored = 'bruit sec, pas de voix'
    if (!diag || !(globalThis as { __benchNoGuard?: boolean }).__benchNoGuard) return []
  }
  const rest = restOf(t, from, to)
  const r = pre ?? (await scoreAll(samples, [rest]))[0]
  const n = r.words.length
  const name = (k: number) => isName(t, from + k)
  let lastPass = -1
  for (let k = 0; k < n; k++) if (passes(r.words[k]) || (name(k) && !r.words[k].omitted)) lastPass = k
  const judged = lastPass >= 0 ? lastPass + 1 : r.words[0] && !r.words[0].omitted ? 1 : 0
  const out: SentenceWordVerdict[] = []
  for (let k = 0; k < judged; k++) {
    const w = r.words[k]
    const low = (w.phones ?? []).reduce<{ ipa: string; prob: number } | undefined>(
      (m, p) => (!m || p.prob < m.prob ? { ipa: p.ipa, prob: p.prob } : m),
      undefined,
    )
    out.push({ index: from + k, text: w.text, ok: passes(w) || name(k), prob: w.prob, omitted: !!w.omitted, low })
  }

  // Bruit ou autre chose : les mots reconnus n'expliquent qu'une petite part du son entendu (un « a »
  // trouvé dans deux secondes de bruit). Rien n'est alors validé ni refusé.
  const sound = netSound(samples)
  const explained = out.reduce((x, v, k) => x + (v.ok ? Math.max(0, (r.words[k].end ?? 0) - (r.words[k].start ?? 0)) : 0), 0)
  const cover = sound > 0 ? explained / sound : 1
  if (diag) {
    diag.cover = cover
    diag.coverAll = sound > 0 ? r.words.reduce((x, w) => x + (w.omitted ? 0 : Math.max(0, (w.end ?? 0) - (w.start ?? 0))), 0) / sound : 1
  }
  // Sauf si deux vrais mots (3 sons ou plus) sont passés : un bruit ne valide que des petits mots.
  const solid = out.filter((v, k) => v.ok && !name(k) && passes(r.words[k]) && (r.words[k].phones?.length ?? 0) >= 3).length
  if (out.some((v) => v.ok) && cover < COVER_MIN && solid < 2 && sound - explained > COVER_SLACK) {
    if (diag) diag.ignored = `les mots reconnus n’expliquent que ${Math.round(cover * 100)} % du son`
    if (!diag || !(globalThis as { __benchNoGuard?: boolean }).__benchNoGuard) return []
  }
  // Erreurs proches de tous les mots : une seule analyse de plus, la phrase « avec confusions ».
  if (comparing() && out.some((v, k) => v.ok && !name(k))) {
    const cw = rest.words.map((w, k) => {
      if (name(k)) return null
      // Petits mots (« de », « le ») : seulement la lettre muette, le modèle y est moins sûr des sons.
      const small = plainWord(w.text).length <= 2
      return { small, ...confuseWord(w.text, w, { silentOnly: small }) }
    })
    const traps: { k: number; label: string; at: number }[] = []
    const extraTargets: Target[] = []
    cw.forEach((c, k) =>
      c?.other.forEach((o) => {
        traps.push({ k, label: o.label, at: extraTargets.length })
        extraTargets.push(
          buildTarget(
            rest,
            rest.words.map((w, j) => (j === k ? { ...structuredClone(o.word), text: w.text } : w)),
          ),
        )
      }),
    )
    const judgedTraps = traps.filter((x) => out[x.k]?.ok)
    const [rb, ...rt] = await scoreAll(samples, [
      buildTarget(
        rest,
        rest.words.map((w, k) => cw[k]?.cf.word ?? w),
      ),
      ...judgedTraps.map((x) => extraTargets[x.at]),
    ])
    out.forEach((v, k) => {
      const c = cw[k]
      if (!v.ok || !c) return
      const a = r.words[k]
      const next = t.words[from + k + 1]?.syllables[0]?.phones[0]?.ipa
      // Liaison (« les‿étoiles », « beaux‿animaux ») : la lettre muette peut s'entendre, mais seulement
      // si le mot suivant est dit juste après (pas de pause, pas relu seul). Les autres (« lit une ») :
      // lettre muette refusée (choix de Jérémie).
      const nw = r.words[k + 1]
      const linked = !!nw && !nw.omitted && (nw.start ?? 0) - (a.end ?? 0) < LIAISON_GAP
      const liaison = !!next && VOWELS.has(next) && linked && LIAISON.has(plainWord(rest.words[k].text))
      const added = c.cf.extra ? c.cf.word.syllables[c.cf.word.syllables.length - 1].phones.slice(-1)[0].ipa : ''
      const hidden = !!next && linked && (NEAR[added] ?? added).includes(next)
      // « est » : le modèle a appris ce mot avec son t (dictionnaire d'origine) et l'« entend » même muet.
      const noSilent = plainWord(rest.words[k].text) === 'est'
      const fault = findFault(a, rb?.words[k], c.cf, LIMITS.sentence, { skipExtra: liaison || hidden || noSilent, small: c.small })
      if (!fault) return
      const trap = fault.kind === 'confusion' ? trapAt(rest.words[k], c.same, fault.slot) : undefined
      v.fault = trap ? { ...fault, kind: 'piege', label: `plus proche de « ${trap} » (${fault.label})` } : fault
      v.ok = false
    })
    judgedTraps.forEach((x, j) => {
      const v = out[x.k]
      const ow = rt[j]?.words[x.k]
      if (!v.ok || !ow || ow.omitted || ow.prob <= v.prob + TRAP_MARGIN) return
      v.fault = { kind: 'piege', label: `plus proche de « ${x.label} » (${Math.round(ow.prob * 100)} %)`, llr: ow.prob - v.prob }
      v.ok = false
    })
  }
  return out
}

/**
 * Jugement complet d'un morceau entendu pendant une phrase : où chercher (chooseRange, pickRange),
 * puis contrôle final (scoreFinal). `ok` = mots déjà validés, `heard` = texte du navigateur (guide).
 * Utilisé par l'écran de lecture et par le banc d'essai (bench/), pour qu'ils jugent pareil.
 */
export async function judgeSegment(
  sentence: string,
  ok: Set<number>,
  heard: string,
  samples: Float32Array,
  onRange?: (from: number, to: number) => void,
): Promise<{ from: number; to: number; ranges: [number, number][]; verdicts: SentenceWordVerdict[]; cover?: number; coverAll?: number; held?: number; ignored?: string }> {
  const ranges = chooseRange(sentence, ok, heard)
  const pick = await pickRange(sentence, ranges, samples)
  const [from, to] = pick.range
  onRange?.(from, to)
  const diag: { cover?: number; coverAll?: number; held?: number; ignored?: string } = {}
  const verdicts = await scoreFinal(sentence, from, samples, to, pick.pre, diag)
  return { from, to, ranges, verdicts, ...diag }
}

/** Détail lisible pour le parent : seulement les mots refusés, avec la raison. */
export function sentenceDiag(vs: SentenceWordVerdict[]): string {
  const bad = vs.filter((v) => !v.ok)
  if (!bad.length) return vs.length ? `${vs.length} mot${vs.length > 1 ? 's' : ''} validé${vs.length > 1 ? 's' : ''}` : 'rien de reconnu'
  return bad
    .map((v) => {
      const pc = (x: number) => `${Math.round(x * 100)} %`
      if (v.fault) return `« ${v.text} » refusé : ${v.fault.label}`
      return `« ${v.text} » ${pc(v.prob)}${v.low ? `, son le plus faible /${v.low.ipa}/ ${pc(v.low.prob)}` : ''}`
    })
    .join(' · ')
}

/**
 * Complément de la reconnaissance du navigateur (Google sur Android) : mots ajoutés et mots
 * dans le désordre, que Pronunciada ne voit pas. Pour le parent seulement : elle ne valide
 * ni ne refuse aucun mot (elle corrige souvent seule ce qu'elle entend).
 */
export function orderCheck(sentence: string, heard: string): { extra: string[]; swapped: string[] } {
  const exp = tokens(sentence).map(soundKey)
  const gotText = tokens(heard)
  const got = gotText.map(soundKey)
  // Plus longue suite commune (mots dans le bon ordre).
  const L = Array.from({ length: exp.length + 1 }, () => new Array<number>(got.length + 1).fill(0))
  for (let i = exp.length - 1; i >= 0; i--)
    for (let j = got.length - 1; j >= 0; j--) L[i][j] = exp[i] === got[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const inOrder = new Set<number>()
  const usedExp = new Set<number>()
  for (let i = 0, j = 0; i < exp.length && j < got.length; ) {
    if (exp[i] === got[j]) {
      inOrder.add(j)
      usedExp.add(i)
      i++
      j++
    } else if (L[i + 1][j] >= L[i][j + 1]) i++
    else j++
  }
  const extra: string[] = []
  const swapped: string[] = []
  got.forEach((g, j) => {
    if (inOrder.has(j)) return
    // Mot de la phrase, mais pas à sa place : désordre. Sinon : mot ajouté.
    if (exp.some((e, i) => e === g && !usedExp.has(i))) swapped.push(gotText[j])
    else extra.push(gotText[j])
  })
  return { extra, swapped }
}
