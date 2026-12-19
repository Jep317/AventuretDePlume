import { normalize } from './spelling'

/**
 * Mode « premier pas » : chaque mot est montré et lu, puis l'enfant complète
 * ses difficultés une par une (mot à trous, sans choix proposé).
 *
 * Un modèle décrit les trous d'un mot : `ch[au|o][d|muette]`.
 * Entre crochets : les lettres cachées, puis le type de difficulté.
 */
export type GapKind =
  | 'muette'
  | 'muettes'
  | 'double'
  | 'accent'
  | 'cedille'
  | 'efin'
  | 'y'
  | `son:${string}`

export interface Gap {
  /** Index du premier caractère caché. */
  start: number
  /** Index après le dernier caractère caché. */
  end: number
  kind: GapKind
}

export interface GapLabel {
  /** Texte de la bulle. */
  text: string
  /** Version orale. */
  speech: string
}

/** Sons, version écrite et version orale. */
const SONS: Record<string, [string, string]> = {
  o: ['[o]', '« o »'],
  an: ['[an]', '« an »'],
  ou: ['[ou]', '« ou »'],
  eu: ['[eu]', '« eu »'],
  on: ['[on]', '« on »'],
  in: ['[in]', '« in »'],
  é: ['[é]', '« é »'],
  k: ['[k]', '« keu »'],
  s: ['[s]', '« sss »'],
  ch: ['[ch]', '« che »'],
  f: ['[f]', '« fff »'],
  r: ['[r]', '« rrr »'],
}

export function gapLabel(kind: GapKind): GapLabel {
  switch (kind) {
    case 'muette':
      return { text: 'Une lettre muette.', speech: 'Une lettre muette, qu\u2019on n\u2019entend pas.' }
    case 'muettes':
      return { text: 'Des lettres muettes.', speech: 'Des lettres muettes, qu\u2019on n\u2019entend pas.' }
    case 'double':
      return { text: 'Une lettre double.', speech: 'Une lettre double : deux fois la même lettre.' }
    case 'accent':
      return { text: 'Une lettre avec un accent.', speech: 'Une lettre avec un accent.' }
    case 'cedille':
      return { text: 'Une lettre avec une cédille.', speech: 'Une lettre avec une cédille, une petite queue en dessous.' }
    case 'efin':
      return { text: 'La lettre muette de la fin.', speech: 'La lettre muette de la fin, qu\u2019on n\u2019entend pas.' }
    case 'y':
      return { text: 'Le son [i], écrit avec une lettre spéciale.', speech: 'Le son « i », écrit avec une lettre spéciale.' }
  }
  const s = SONS[kind.slice(4)] ?? [kind.slice(4), kind.slice(4)]
  return { text: `Le son ${s[0]}.`, speech: `Le son ${s[1]}.` }
}

/** Lit un modèle : le mot complet et ses trous, de gauche à droite. */
export function parseGaps(template: string): { text: string; gaps: Gap[] } {
  const out: string[] = []
  const gaps: Gap[] = []
  const re = /\[([^|\]]+)\|([^\]]+)\]|([^[]+)/gu
  for (const m of template.matchAll(re)) {
    if (m[3] !== undefined) {
      out.push(...Array.from(m[3].normalize('NFC')))
      continue
    }
    const letters = Array.from(m[1])
    const code = m[2]
    const kind = (['muette', 'muettes', 'double', 'accent', 'cedille', 'efin', 'y'].includes(code) ? code : `son:${code}`) as GapKind
    gaps.push({ start: out.length, end: out.length + letters.length, kind })
    out.push(...letters)
  }
  return { text: out.join(''), gaps }
}

/**
 * Trous des mots fournis avec le jeu, rangés par mot (l'orthographe suffit :
 * un même mot a les mêmes difficultés dans toutes les dictées).
 * Les mots ajoutés par le parent n'ont pas de trous : ils sont seulement montrés et lus.
 */
export const GAP_TEMPLATES: string[] = [
  // Dictée 1 : sons [a] et [i]
  'il [y|y] a',
  'repa[s|muette]',
  'ma[r|r]di',
  'li[t|muette]',
  '[â|accent]n[e|efin]',
  'ave[c|k]',
  // Dictée 2 : sons [u] et [ou]
  'ru[e|efin]',
  'plu[s|muette]',
  'tou[t|muette] [à|accent] cou[p|muette]',
  '[é|accent]c[ou|ou]t[er|é]',
  'j[ou|ou]r',
  'b[eau|o]c[ou|ou][p|muette]',
  // Dictée 3 : sons [l] et [r]
  'ba[ll|double][on|on]',
  'alor[s|muette]',
  'be[ll|double][e|efin]',
  'fl[eu|eu]r',
  'natur[e|efin]',
  'a[rr|double]iv[er|é]',
  'gar[ç|cedille][on|on]',
  // Dictée 4 : son [o]
  '[au|o]t[o|o]',
  'b[eau|o]',
  'tro[p|muette]',
  'bat[eau|o]',
  '[eau|o]',
  'cor[ps|muettes]',
  // Dictée 5 : son [an]
  'vac[an|an][c|s][es|muettes]',
  '[en|an]cor[e|efin]',
  't[em|an][ps|muettes]',
  '[en|an]f[an|an][t|muette]',
  'tr[en|an]t[e|efin]',
  'par[en|an][ts|muettes]',
  // Dictée 6 : son [ch]
  '[ch|ch][an|an]t[er|é]',
  '[ch|ch]er[ch|ch][er|é]',
  '[ch|ch][au|o][d|muette]',
  '[ch|ch][au|o]d[e|efin]',
  '[ch|ch][ez|é]',
  '[ch|ch][ien|in]',
  'chie[nn|double][e|efin]',
  '[ch|ch]eval',
  // Dictée 7 : son [k]
  'anora[k|k]',
  '[qu|k][an|an][d|muette]',
  '[qu|k]i',
  '[qu|k][in|in]z[e|efin]',
  '[qu|k]ar[an|an]t[e|efin]',
  'sa[c|k]',
  // Mots en plus (dictée 7)
  'tabl[eau|o][x|muette]',
  '[ch|ch][am|an]bre',
  'b[ien|in]',
  'jard[in|in]',
  '[c|k]ad[eau|o]',
  'de[ss|double]u[s|muette]',
  'de[h|muette]or[s|muette]',
  'dev[an|an][t|muette]',
  // Dictée 8 : sons [d] et [t] (« dehors » : voir plus haut)
  'a[tt|double]rap[er|é]',
  'lune[tt|double]e[s|muette]',
  'd[en|an][t|muette]',
  'te[rr|double][e|efin]',
  'dem[an|an]d[er|é]',
  // Dictée 9 : sons [p] et [b] (« chambre » : voir plus haut)
  'bra[s|muette]',
  'a[pp|double]ort[er|é]',
  'apr[è|accent][s|muette]',
  'p[en|an]d[an|an][t|muette]',
  'br[an|an][ch|ch][e|efin]',
  // Dictée 10 : son [é]
  't[é|accent]l[é|accent][ph|f]on[e|efin]',
  '[en|an]tr[er|é]',
  'n[ez|é]',
  'ca[h|muette]i[er|é]',
  'j[ou|ou]rn[é|accent][e|efin]',
  'a[nn|double][é|accent][e|efin]',
]

const BY_WORD = new Map(GAP_TEMPLATES.map((t) => {
  const p = parseGaps(t)
  return [normalize(p.text), p.gaps] as const
}))

/** Trous d'un mot (liste vide si le mot n'est pas connu). */
export function gapsOf(wordText: string): Gap[] {
  return BY_WORD.get(normalize(wordText)) ?? []
}

export interface GapItem<W> {
  word: W
  gap: Gap
}

/**
 * Toutes les difficultés de tous les mots, mélangées, en évitant deux trous
 * du même mot à la suite quand c'est possible.
 */
export function mixGaps<W>(list: { word: W; gaps: Gap[] }[], rand: () => number = Math.random): GapItem<W>[] {
  const pool = list.flatMap((x) => x.gaps.map((gap) => ({ word: x.word, gap })))
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  const out: GapItem<W>[] = []
  while (pool.length) {
    // Le mot qui a le plus de trous restants passe d'abord (sinon on finit bloqué sur un seul mot).
    const prev = out[out.length - 1]?.word
    const left = (w: W) => pool.filter((x) => x.word === w).length
    let k = -1
    pool.forEach((x, i) => {
      if (x.word !== prev && (k < 0 || left(x.word) > left(pool[k].word))) k = i
    })
    out.push(pool.splice(k < 0 ? 0 : k, 1)[0])
  }
  return out
}
