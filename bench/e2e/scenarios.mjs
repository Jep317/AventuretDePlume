/**
 * Scénarios joués dans le navigateur (voir run.mjs). Chaque scénario : un exercice du jeu, une piste
 * de micro (silences et enregistrements du banc), et une vérification du journal de l'écran.
 *
 * Un enregistrement absent (jeu de sons pas encore préparé, voir bench/README.md) ne casse que son scénario.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const BENCH = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const load = (name) => {
  const f = path.join(BENCH, 'corpus', `${name}.json`)
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []
}
const synth = load('synth')
const ll = load('ll')
const noise = load('noise')
/** Bonne lecture d'un mot : vraie voix si on en a une, sinon voix de synthèse. */
const good = (item, voice = 'fr4') => {
  const c = ll.find((x) => x.ok && x.item === item) ?? synth.find((x) => x.kind === 'word' && x.ok && x.item === item && x.voice === voice && x.variant === 'adulte')
  if (!c) return { missing: `pas de bonne lecture de « ${item} »` }
  return { wav: c.wav, label: `« ${item} » bien lu (${c.source} ${c.voice})` }
}
/** Erreur remontée par Jérémie (voix de synthèse) ou mot voisin dit par une vraie voix. */
const bad = (item, label, voice = 'fr4') => {
  const c = ll.find((x) => !x.ok && x.item === item && x.said === label) ?? synth.find((x) => x.kind === 'word' && !x.ok && x.item === item && x.label === label && x.voice === voice)
  if (!c) return { missing: `pas d'erreur « ${label} » pour « ${item} »` }
  return { wav: c.wav, label: `« ${label} » dit pour « ${item} » (${c.source} ${c.voice})` }
}
const sentence = (item, voice = 'fr4', cls = 'ok') => {
  const c = synth.find((x) => x.kind === 'sentence' && x.item === item && x.voice === voice && x.cls === cls)
  if (!c) return { missing: `pas de phrase « ${item} » (${cls})` }
  return { wav: c.wav, label: `phrase ${cls === 'ok' ? 'bien lue' : 'avec erreur ' + (c.label ?? cls)} (${c.voice})`, bad: c.bad }
}
const sound = (label, k = 0) => {
  const c = noise.filter((x) => x.label === label)[k]
  if (!c) return { missing: `pas de bruit « ${label} »` }
  return { wav: c.wav, label: `bruit : ${label}` }
}
/** Lecture par une voix de synthèse naturelle (bench/plume-synth.py), autre que celle de Plume. */
const plume = load('plume')
const reader = (key, label, voice = 'fr_FR-tom-medium') => {
  const c = plume.find((x) => x.line === key && x.voice === voice)
  if (!c) return { missing: `pas de lecture « ${key} » (python bench/plume-synth.py)` }
  return { wav: c.wav, label }
}
const s = (silence) => ({ silence })
const at = (r, label) => r.marks.find((m) => m.label.includes(label))?.at ?? 0

const errorThenGood = (gap, flags) => ({
  name: `mot faux puis bonne lecture ${gap} s après${flags ? ' (un seul fil d’analyse)' : ''}`,
  lecture: 'l26-1b',
  flags,
  audio: [s(3), bad('loup', 'lu'), s(gap), good('loup'), s(4), good('avoir'), s(3)],
  check: (r) => {
    const out = []
    const tGood = at(r, '« loup » bien lu')
    const v0 = r.validatedAt(0)
    if (v0 === undefined) out.push('« loup » bien lu après une erreur : jamais validé')
    else if (v0 < tGood + 1.6) out.push(`« loup » validé à ${v0.toFixed(1)} s, trop tôt pour la bonne lecture (dite à ${tGood.toFixed(1)} s) : l’erreur « lu » a été acceptée`)
    else if (v0 - tGood > (flags ? 11 : 7)) out.push(`« loup » validé ${(v0 - tGood).toFixed(1)} s après le début de la bonne lecture (trop lent)`)
    if (r.validatedAt(1) === undefined) out.push('« avoir » lu ensuite : pas validé')
    return out
  },
})

const validated = (r) => Math.max(0, ...r.events.map((e) => (e.words.match(/V/g) ?? []).length))
const ECHO = { echo: true }
const CASQUE = { echo: false }

/**
 * La voix de Plume et le micro. Avec écho (haut-parleur repris par le micro) : sa voix ne doit jamais
 * rien valider. Sans écho (casque) : l'enfant n'attend pas la fin de la consigne.
 */
export const plumeScenarios = [
  {
    name: 'écho, phrases : personne ne parle, Plume dit ses consignes puis signale du bruit : aucun mot validé',
    lecture: 'l28-1a',
    plume: ECHO,
    tail: 14,
    audio: [s(12), ...[1, 2, 3, 4, 5, 6].flatMap((k) => [sound('keyboard typing', k), s(1.5)]), s(6)],
    check: (r) => [
      ...(validated(r) ? [`${validated(r)} mot(s) de la phrase validés sans que personne lise`] : []),
      ...(r.validatedAt(0) !== undefined ? ['la phrase a été validée sans que personne lise'] : []),
      ...(r.events.some((e) => /endroit plus calme/.test(e.bubble)) ? [] : ['Plume n’a pas signalé le bruit (le scénario ne teste pas sa voix pendant un conseil)']),
      ...(r.events.some((e) => /entend Plume : oui/.test(e.info)) ? [] : ['l’écho de Plume n’a pas été repéré']),
    ],
  },
  {
    name: 'écho, mots : personne ne parle, Plume dit ses consignes puis signale du bruit : aucun mot validé',
    lecture: 'l26-1b',
    plume: ECHO,
    tail: 14,
    // Seulement du clavier : ce scénario juge la voix de Plume, pas les bruits (un coup sur la table a obtenu
    // 67 % pour « loup » dans cet essai, au ras du seuil : limite connue des garde-fous contre le bruit).
    audio: [s(12), sound('keyboard typing', 0), s(1.5), sound('keyboard typing', 1), s(1.5), sound('keyboard typing', 3), s(1.5), sound('keyboard typing', 2), s(6)],
    check: (r) => [
      ...(r.validatedAt(0) !== undefined ? ['un mot a été validé sans que personne lise'] : []),
      ...(r.events.some((e) => /endroit plus calme/.test(e.bubble)) ? [] : ['Plume n’a pas signalé le bruit (le scénario ne teste pas sa voix pendant un conseil)']),
    ],
  },
  {
    name: 'écho, phrases : Plume lit la phrase (haut-parleur) : sa lecture ne valide rien',
    lecture: 'l28-1a',
    plume: ECHO,
    tail: 4,
    actions: [{ at: 12, click: 'button[aria-label="Écouter Plume le lire"]' }],
    audio: [s(22)],
    check: (r) => [
      ...(r.voice.some((v) => /Le frère de Tara/.test(v.dit ?? '')) ? [] : ['Plume n’a pas lu la phrase (geste raté)']),
      ...(validated(r) || r.validatedAt(0) !== undefined ? [`la lecture de Plume a validé ${validated(r)} mot(s)`] : []),
    ],
  },
  {
    name: 'casque, phrases : Plume lit la phrase (haut-parleur), puis l’enfant la lit',
    lecture: 'l28-1a',
    plume: CASQUE,
    tail: 10,
    actions: [{ at: 12, click: 'button[aria-label="Écouter Plume le lire"]' }],
    audio: [s(19), reader('lit-phrase-3', 'phrase lue par l’enfant'), s(4)],
    check: (r) => (r.validatedAt(0) === undefined ? [`phrase lue après l’aide de Plume : pas validée (${r.final.words})`] : []),
  },
  {
    name: 'écho, mots : l’enfant lit après la consigne : validé',
    lecture: 'l26-1b',
    plume: ECHO,
    tail: 8,
    audio: [s(14), good('loup'), s(1.5), good('avoir'), s(4)],
    check: (r) => [0, 1].filter((i) => r.validatedAt(i) === undefined).map((i) => `mot ${i + 1} lu après la consigne : pas validé`),
  },
  {
    name: 'écho, mots : Plume redit « loup » bien lu : sa voix ne valide pas le mot suivant',
    lecture: 'l26-1b',
    plume: ECHO,
    tail: 6,
    audio: [s(14), good('loup'), s(12)],
    check: (r) => [
      ...(r.validatedAt(0) === undefined ? ['« loup » bien lu : pas validé'] : []),
      ...(r.voice.some((v) => /^((Oui|Bien|Super|Voilà), )?loup\.$/.test(v.dit ?? '')) ? [] : ['Plume n’a pas redit « loup »']),
      ...(r.validatedAt(1) !== undefined ? ['le mot suivant a été validé par la voix de Plume'] : []),
    ],
  },
  {
    name: 'casque, mots : l’enfant lit pendant la consigne : validé sans attendre, et Plume se tait',
    lecture: 'l26-1b',
    plume: CASQUE,
    tail: 8,
    audio: [s(4), good('loup'), s(2.5), good('avoir'), s(4)],
    check: (r) => {
      const out = []
      const v0 = r.validatedAt(0)
      // Les consignes finissent vers 12 s : avant, rien n'était écouté jusque-là. L'analyse prend 2 à 3 s ici.
      if (v0 === undefined) out.push('« loup » lu pendant la consigne : pas validé')
      else if (v0 > 11) out.push(`« loup » validé seulement à ${v0.toFixed(1)} s (il a fallu attendre la fin de la consigne, vers 12 s)`)
      if (r.validatedAt(1) === undefined) out.push('« avoir » lu ensuite : pas validé')
      if (!r.events.some((e) => /entend Plume : non/.test(e.info))) out.push('le micro n’a pas vu qu’il n’entend pas Plume')
      const cut = r.voice.find((v) => v.fin && v0 !== undefined && Math.abs(v.t - v0) < 1.5)
      if (v0 !== undefined && v0 < 11 && !cut) out.push('Plume a continué sa consigne après la bonne lecture')
      return out
    },
  },
  {
    name: 'casque, phrases : l’enfant lit pendant la consigne : validé sans attendre',
    lecture: 'l28-1a',
    plume: CASQUE,
    tail: 10,
    audio: [s(4), reader('lit-phrase-3', 'phrase lue par l’enfant'), s(6)],
    check: (r) => {
      const v0 = r.validatedAt(0)
      // Les consignes finissent vers 12 s : avant, rien n'était écouté jusque-là.
      return v0 === undefined ? [`phrase lue pendant la consigne : pas validée (${r.final.words})`] : v0 > 11 ? [`phrase validée seulement à ${v0.toFixed(1)} s`] : []
    },
  },
]

/** Baguette et jauge d'analyse (Jérémie, 20/12) : jamais au-delà des mots dits, et effacées à la fin. */
export const wandScenarios = [
  {
    name: 'baguette : début de phrase lu (« Le soir, maman me lit »), la baguette ne parcourt pas toute la phrase et la jauge s’efface',
    lecture: 'l28-1b',
    plume: CASQUE,
    tail: 8,
    audio: [s(13), reader('lit-debut-soir', '« Le soir, maman me lit » lu'), s(8)],
    check: (r) => {
      const out = []
      const maxLit = Math.max(-1, ...r.events.flatMap((e) => e.lit))
      if (maxLit > 5) out.push(`baguette allée jusqu’au mot ${maxLit + 1} alors que 5 mots ont été dits`)
      if (r.final.gauge) out.push('la jauge d’analyse reste affichée après l’analyse')
      if (!r.events.some((e) => e.gauge)) out.push('pas de jauge pendant l’analyse (le scénario ne teste rien)')
      if (!/V/.test(r.final.words)) out.push(`aucun mot validé (${r.final.words})`)
      return out
    },
  },
]

export const scenarios = [
  errorThenGood(1.5),
  errorThenGood(0.8),
  errorThenGood(1.5, { __pronOneThread: true }),
  {
    name: 'trois mots lus à la suite, une seconde entre chaque',
    lecture: 'l26-1b',
    audio: [s(3), good('loup'), s(1), good('avoir'), s(1), good('ballon'), s(4)],
    check: (r) => [0, 1, 2].filter((i) => r.validatedAt(i) === undefined).map((i) => `mot ${i + 1} pas validé`),
  },
  {
    name: 'le même mot dit deux fois : le mot suivant ne doit pas être validé',
    lecture: 'l26-1b',
    audio: [s(3), good('loup'), s(1.2), good('loup'), s(5)],
    check: (r) => (r.validatedAt(0) === undefined ? ['« loup » pas validé'] : r.validatedAt(1) !== undefined ? ['« avoir » validé alors que « loup » a été répété'] : []),
  },
  {
    name: 'clavier, souris et coups sur la table sans parler : rien ne doit être validé',
    lecture: 'l26-1b',
    audio: [s(3), sound('keyboard typing', 0), s(1), sound('keyboard typing', 1), s(1), sound('mouse click', 0), s(1), sound('door or wood knock', 0), s(1), sound('keyboard typing', 2), s(3)],
    check: (r) => [
      ...(r.validatedAt(0) !== undefined ? ['un mot a été validé sans parler'] : []),
      ...(r.events.some((e) => /endroit plus calme/.test(e.bubble)) ? [] : ['Plume n’a pas signalé le bruit']),
    ],
  },
  {
    name: 'mots courts dits doucement (vraies voix, niveau divisé par 3) : cri, trop, bras, près, gris',
    lecture: 'l26-1a',
    tail: 10,
    audio: [s(3), ...['cri', 'trop', 'bras', 'près', 'gris'].flatMap((w) => [{ ...good(w), gain: 0.33 }, s(1.3)]), s(4)],
    check: (r) => [0, 1, 2, 3, 4].filter((i) => r.validatedAt(i) === undefined).map((i) => `mot court ${i + 1} pas validé`),
  },
  {
    name: 'lettre muette dite (« grosse » pour « gros »), puis « gros », « bravo », « ogre »',
    lecture: 'l26-2',
    tail: 10,
    audio: [s(3), bad('gros', 'grosse'), s(1.5), good('gros'), s(1.2), good('bravo'), s(1.2), good('ogre'), s(4)],
    check: (r) => {
      const out = []
      const tGood = at(r, '« gros » bien lu')
      const v0 = r.validatedAt(0)
      if (v0 === undefined) out.push('« gros » bien lu après « grosse » : jamais validé')
      else if (v0 < tGood + 0.5) out.push('« grosse » accepté pour « gros »')
      ;[1, 2].forEach((i) => r.validatedAt(i) === undefined && out.push(`mot ${i + 1} lu ensuite : pas validé`))
      return out
    },
  },
  {
    // Demandes de Jérémie (21/12) : bouton « J'ai lu » seulement après deux vrais essais ratés ; au
    // bout de quatre, Plume dit le mot et on passe. Une bonne lecture : Plume redit le mot.
    name: 'quatre essais ratés (« grosse » pour « gros ») : bouton après deux, puis Plume dit le mot et on passe',
    lecture: 'l26-2',
    tail: 10,
    audio: [s(3), bad('gros', 'grosse'), s(4), bad('gros', 'grosse'), s(4), bad('gros', 'grosse'), s(4), bad('gros', 'grosse'), s(6), good('bravo'), s(5)],
    check: (r) => {
      const out = []
      const t2 = at(r, 'grosse') // premier
      const before = r.events.filter((e) => e.t < t2 + 6)
      if (before.some((e) => e.skip)) out.push('bouton « J’ai lu » visible avant deux essais ratés')
      if (!r.events.some((e) => e.skip)) out.push('bouton « J’ai lu » jamais apparu')
      const v0 = r.validatedAt(0)
      if (v0 === undefined) out.push('pas passé au mot suivant après quatre essais ratés')
      if (!r.events.some((e) => /C’est « gros »/.test(e.bubble))) out.push('Plume n’a pas dit le mot raté')
      if (r.validatedAt(1) === undefined) out.push('« bravo » lu ensuite : pas validé')
      if (!r.events.some((e) => /^(Oui|Bien|Super|Voilà), bravo\.$|^bravo\.$/.test(e.bubble))) out.push('Plume n’a pas redit « bravo »')
      return out
    },
  },
  {
    name: 'conseil de Plume : « loupe » pour « loup » (lettre p muette), puis « loup » relu',
    lecture: 'l26-1b',
    tail: 10,
    audio: [s(3), bad('loup', 'loupe'), s(2.5), good('loup'), s(4)],
    check: (r) => {
      const out = []
      if (!r.events.some((e) => /lettre p/.test(e.bubble) && /muette/.test(e.bubble))) out.push('pas de conseil « lettre p muette »')
      if (r.events.some((e) => /loup/i.test(e.bubble.replace(/Plume/g, '')) && /lettre p/.test(e.bubble))) out.push('le conseil dit le mot à lire')
      const tGood = at(r, '« loup » bien lu')
      const v0 = r.validatedAt(0)
      if (v0 === undefined) out.push('« loup » relu après le conseil : jamais validé')
      else if (v0 < tGood + 0.5) out.push('« loupe » accepté pour « loup »')
      return out
    },
  },
  {
    name: 'paire : « boule » lu pour « poule », puis « poule »',
    lecture: 'l27-3',
    audio: [s(3), good('boule'), s(1.5), good('poule'), s(4)],
    check: (r) => {
      const tGood = at(r, '« poule » bien lu')
      const v0 = r.validatedAt(0)
      return v0 === undefined ? ['« poule » jamais validé'] : v0 < tGood + 1 ? ['« boule » accepté pour « poule »'] : []
    },
  },
  {
    name: 'phrase bien lue : validée en entier',
    lecture: 'l28-1a',
    tail: 12,
    audio: [s(3), sentence('Le frère de Tara adore les fruits.'), s(6)],
    check: (r) => (r.validatedAt(0) === undefined ? [`phrase pas validée (${r.final.words})`] : []),
  },
  {
    name: 'phrase : clavier sans parler, sans l’aide du navigateur',
    lecture: 'l28-1a',
    audio: [s(3), sound('keyboard typing', 3), s(2), sound('keyboard typing', 4), s(3)],
    check: (r) => (r.events.some((e) => /V/.test(e.words)) ? ['des mots de la phrase se sont allumés sans parler'] : []),
  },
  ...plumeScenarios,
  ...wandScenarios,
]
