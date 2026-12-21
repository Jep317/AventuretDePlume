import { useEffect, useMemo, useState } from 'react'
import type { Go } from '../App'
import { say, sayParts, sayText, line } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { chars, normalize } from '../engine/spelling'
import { adjacentRun, checkPart, expected, spanFor, spanText, parseDictation, sentenceOf, type DictationPart } from '../engine/dictation'
import { Keyboard } from '../components/Keyboard'
import { Slots } from '../components/Slots'
import { Plume, type Mood } from '../components/Plume'
import { Btn, Confetti, Overlay, PlumeSays, Stars, FullscreenBtn } from '../components/ui'
import { HeartWin } from '../components/ui'
import {
  ArrowRightIcon,
  BackIcon,
  BackspaceIcon,
  BroomIcon,
  CheckIcon,
  ChestIcon,
  GemIcon,
  HomeIcon,
  SpeakerIcon,
  StarIcon,
  StoryIcon,
} from '../components/Icons'
import { getState, recordDictationEnd, useSave } from '../state/store'
import { announceBadges } from '../state/announce'
import { ChestModal } from './ChestModal'

type Blank = Extract<DictationPart, { kind: 'blank' }>

type Speech = Parameters<typeof sayParts>[0]
const slow = (b: Blank): Speech => [{ pause: 200 }, { text: b.text, rate: 0.7 }]

/** Le morceau seul (bouton haut-parleur). */
function partSpeech(b: Blank): Speech {
  return [{ text: line('dictationWrite', { part: '' }).trim() }, ...slow(b)]
}

/**
 * Consigne quand on arrive sur un morceau :
 *  - nouvelle phrase : Plume lit la phrase entière, puis « Commence par écrire : … » ;
 *  - même phrase : « Bravo ! Continue avec : … ».
 */
function arriveSpeech(parts: DictationPart[], blanks: Blank[], k: number, before: Speech = []): Speech {
  const b = blanks[k]
  const sentence = sentenceOf(parts, b.index)
  const sameSentence = k > 0 && sentenceOf(parts, blanks[k - 1].index) === sentence
  if (sameSentence) return [...before, { text: line('dictationContinue', { part: '' }).trim() }, ...slow(b)]
  return [
    ...before,
    { text: line('dictationListen') },
    { pause: 300 },
    { text: sentence, rate: 0.8 },
    { pause: 600 },
    { text: line('dictationStart', { part: '' }).trim() },
    ...slow(b),
  ]
}

/**
 * Dictée complète : toute la dictée de la feuille de l'école.
 * Le jeu écrit les parties blanches, l'enfant écrit les morceaux gris
 * (marqués entre crochets dans le texte). Deux essais par morceau,
 * aucun indice, aucun chronomètre. Tout juste → étoile bleue.
 */
export function DictationScreen({ go, id }: { go: Go; id: string }) {
  const d = useSave((s) => s.dictees.find((x) => x.id === id))!
  const layout = useSave((s) => s.settings.layout)
  const pending = useSave((s) => s.pendingChests)
  const parts = useMemo(() => parseDictation(d.text ?? ''), [d.text])
  const blanks = useMemo(() => parts.filter((p): p is Blank => p.kind === 'blank'), [parts])
  const [i, setI] = useState(0)
  const [input, setInput] = useState<string[]>([])
  /** Mots qui ont déjà eu leur chance de correction, et mots montrés par Plume (par position). */
  const [chk, setChk] = useState<{ used: number[]; revealed: number[] }>({ used: [], revealed: [] })
  const [errorIndex, setErrorIndex] = useState<number | null>(null)
  /** Correction d'un mot faux : il est effacé et on le réécrit à sa place ; [début du mot, position d'écriture]. */
  const [fix, setFix] = useState<{ from: number; at: number } | null>(null)
  const [results, setResults] = useState<boolean[]>([])
  const [phase, setPhase] = useState<'typing' | 'ok' | 'miss' | 'end'>('typing')
  const [mood, setMood] = useState<Mood>('smile')
  const [text, setText] = useState('')
  const [bounce, setBounce] = useState(0)
  const [flash, setFlash] = useState<'idle' | 'wrong'>('idle')
  const [end, setEnd] = useState<{ blue: boolean; first: boolean; gems: number; hearts?: number; heartsFull?: boolean } | null>(null)
  const [chest, setChest] = useState(false)
  const blank = blanks[i]
  /** Nombre de morceaux écrits d'un coup (l'enfant peut continuer sur les morceaux collés suivants). */
  const [span, setSpan] = useState(1)
  const target = blank ? expected(spanText(parts, i, span)) : ''
  /** Morceau en cours, rallongé des morceaux collés que l'enfant a commencé à écrire. */
  const current: Blank = blank ? { ...blank, text: spanText(parts, i, span) } : blank
  const needSpace = blanks.some((b) => expected(b.text).includes(' '))

  const start = () => {
    const intro = line('dictationIntro')
    setText(intro)
    sayParts(arriveSpeech(parts, blanks, 0, [{ text: intro }, { pause: 400 }]))
  }

  useEffect(() => {
    if (blanks.length) start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const react = (m: Mood) => {
    setMood(m)
    setBounce((b) => b + 1)
  }

  const finish = (res: boolean[]) => {
    const g = recordDictationEnd(id, res)
    setEnd({ blue: g.blue, first: g.firstBlue, gems: g.gems, hearts: g.hearts, heartsFull: g.heartsFull })
    setPhase('end')
    sfx('fanfare')
    setText(say(g.blue ? (g.firstBlue ? 'dictationBlue' : 'dictationBlueAgain') : 'dictationEnd'))
    announceBadges(g.badges)
    if (g.chest) say(getState().pendingChests > 1 ? 'newChestsWon' : 'newChest', { n: getState().pendingChests }, { queue: true })
  }

  const onValidate = () => {
    if (phase === 'ok' || phase === 'miss') return onNext()
    if (phase !== 'typing') return
    const nWords = normalize(input.join('')).split(' ').length
    const sp = spanFor(adjacentRun(parts, i), nWords, span)
    setSpan(sp)
    const r = checkPart(input.join(''), spanText(parts, i, sp), chk.used, chk.revealed)
    if (r.kind === 'empty') {
      setText(say('emptyAnswer'))
      return react('surprised')
    }
    setErrorIndex(null)
    setFix(null)
    if (r.kind === 'correct') {
      const clean = r.revealed.length === 0
      setResults((x) => [...x, ...Array(sp).fill(clean)])
      if (!clean) {
        // Des mots ont dû être montrés : le morceau compte comme manqué.
        setPhase('miss')
        react('encourage')
        setText(say('dictationMiss'))
        return
      }
      sfx('success')
      setPhase('ok')
      react('joy')
      if (i + sp >= blanks.length) {
        setText(say('dictationSuccess'))
        return
      }
      // Bravo, puis on enchaîne tout seul sur le morceau suivant.
      const bravo = line('dictationSuccess')
      setText(bravo)
      goTo(i + sp, [{ text: bravo }, { pause: 250 }])
      return
    }
    sfx('error')
    setFlash('wrong')
    setTimeout(() => setFlash('idle'), 500)
    setChk({ used: r.used, revealed: r.revealed })
    react(r.newlyRevealed.length ? 'encourage' : 'sad')
    const shownFirst = r.newlyRevealed.length ? line('dictationShowWord') + ' ' : ''
    if (r.kind === 'extra') {
      // Mot en trop : case orange sur son début, l'enfant l'efface.
      const at = input.join('').split(' ').slice(0, r.word).join(' ').length + 1
      setErrorIndex(at)
      setText(sayText(shownFirst + line('dictationRetryExtra')))
      return
    }
    // Le mot faux est vidé : une case orange à sa place, les autres mots restent.
    const before = r.words.slice(0, r.hole).join(' ')
    const from = r.hole > 0 ? before.length + 1 : 0
    setInput(Array.from(r.words.join(' ')))
    setFix({ from, at: from })
    setText(sayText(shownFirst + line('dictationRetryWord')))
  }

  const goTo = (k: number, before: Speech = []) => {
    setI(k)
    setSpan(1)
    setInput([])
    setChk({ used: [], revealed: [] })
    setErrorIndex(null)
    setFix(null)
    setPhase('typing')
    react('smile')
    const sp = arriveSpeech(parts, blanks, k, before)
    setText(
      sp
        .map((x) => ('text' in x ? x.text : ''))
        .filter(Boolean)
        .slice(-2)
        .join(' '),
    )
    sayParts(sp)
  }

  const onNext = () => {
    if (i + span >= blanks.length) return finish(results)
    goTo(i + span)
  }

  const restart = () => {
    setI(0)
    setInput([])
    setChk({ used: [], revealed: [] })
    setErrorIndex(null)
    setFix(null)
    setResults([])
    setSpan(1)
    setEnd(null)
    setPhase('typing')
    react('smile')
    start()
  }

  // Écriture : à la fin, ou à la place du mot en cours de correction.
  const onKey = (c: string) => {
    if (phase !== 'typing') return
    const ch = normalize(c) || c
    setErrorIndex(null)
    if (fix) {
      if (ch === ' ') return
      setInput((x) => [...x.slice(0, fix.at), ch, ...x.slice(fix.at)])
      setFix({ ...fix, at: fix.at + 1 })
    } else setInput((x) => (x.length < 60 ? [...x, ch] : x))
  }
  const onBack = () => {
    if (phase !== 'typing') return
    setErrorIndex(null)
    if (fix) {
      if (fix.at > fix.from) {
        setInput((x) => [...x.slice(0, fix.at - 1), ...x.slice(fix.at)])
        setFix({ ...fix, at: fix.at - 1 })
      }
    } else setInput((x) => x.slice(0, -1))
  }
  const clearAll = () => {
    setInput([])
    setFix(null)
    setErrorIndex(null)
  }

  if (!blank && phase !== 'end') return null
  const shown = phase === 'ok' || phase === 'miss' ? chars(target) : input

  return (
    <main className="screen play-screen dictation">
      <header className="topbar">
        <Btn label="Retour" onClick={() => go({ name: 'level', id })}>
          <BackIcon size={34} />
        </Btn>
        <div className="challenge-dots" aria-label={`Morceau ${i + 1} sur ${blanks.length}`}>
          {blanks.map((b, k) => (
            <span
              key={b.index}
              className={`dot ${k === i && phase !== 'end' ? 'current' : ''} ${k < results.length ? (results[k] ? 'ok' : 'miss') : ''}`}
            />
          ))}
        </div>
        <div className="top-actions">
          <StarIcon size={34} color="blue" />
          <FullscreenBtn discreet />
        </div>
      </header>

      <section className="stage">
        <PlumeSays mood={mood} text={text} size={90} bounceKey={bounce} compact />
        <div className="dictation-listen">
          <Btn
            label="Écouter le morceau"
            variant="primary"
            size="lg"
            className="listen-btn"
            onClick={() => sayParts(partSpeech(current))}
            silent
          >
            <SpeakerIcon size={52} />
          </Btn>
          <Btn
            label="Écouter toute la phrase"
            size="lg"
            onClick={() =>
              sayParts([{ text: sentenceOf(parts, blank.index), rate: 0.8 }, { pause: 500 }, { text: current.text, rate: 0.7 }])
            }
            silent
          >
            <StoryIcon size={46} />
          </Btn>
        </div>
      </section>

      <p className="dictation-text" aria-hidden>
        {parts.map((p, k) => {
          if (p.kind === 'given') return <span key={k}>{p.text.replace(/ ([?!;:])/g, '\u00a0$1')}</span>
          const j = p.index
          if (j < results.length || (j === i && (phase === 'ok' || phase === 'miss')))
            return (
              <span key={k} className={`dict-blank ${results[j] === false || (j === i && phase === 'miss') ? 'missed' : 'done'}`}>
                {p.text}
              </span>
            )
          if (j > i && j < i + span && phase === 'typing') return null
          if (j === i && phase === 'typing')
            return (
              <span key={k} className="dict-blank current">
                {input.join('') || '\u00a0?\u00a0'}
              </span>
            )
          return <span key={k} className="dict-blank todo" style={{ width: `${Math.max(2, p.text.length * 0.55)}em` }} />
        })}
      </p>

      <Slots
        input={shown}
        locked={phase === 'ok' ? shown.length : 0}
        errorIndex={errorIndex}
        cursor={phase === 'typing' && fix ? fix.at : null}
        fixing={phase === 'typing' && fix ? [fix.from, fix.at] : null}
        length={phase === 'ok' || phase === 'miss' ? shown.length : undefined}
        state={phase === 'ok' ? 'ok' : phase === 'miss' ? 'reveal' : flash}
      />

      {phase === 'typing' ? (
        <>
          <div className="actions">
            <Btn label="Effacer la dernière lettre" onClick={onBack} disabled={fix ? fix.at === fix.from : !input.length}>
              <BackspaceIcon size={38} />
            </Btn>
            <Btn label="Tout effacer" onClick={clearAll} disabled={!input.length}>
              <BroomIcon size={38} />
            </Btn>
            <Btn label="Valider" variant="ok" size="lg" className="validate-btn" onClick={onValidate} silent>
              <CheckIcon size={48} />
            </Btn>
          </div>
          <Keyboard onKey={onKey} onBackspace={onBack} onEnter={onValidate} layout={layout} space={needSpace} />
        </>
      ) : (
        <div className="next-zone">
          <Keyboard onKey={onKey} onBackspace={onBack} onEnter={onValidate} layout={layout} disabled />
          {phase !== 'end' && (
            <Btn label="Morceau suivant" variant="ok" size="xl" className="next-btn" onClick={onNext}>
              <ArrowRightIcon size={64} />
            </Btn>
          )}
        </div>
      )}

      {end && !chest && (
        <Overlay>
          {end.blue && <Confetti count={40} />}
          <Plume mood={end.blue ? 'joy' : 'encourage'} size={150} bounceKey="end" />
          <div className="result-stars">{end.blue ? <StarIcon size={80} color="blue" /> : <Stars count={0} max={1} size={64} />}</div>
          <div className="gem-win small">
            <GemIcon size={44} />
            <span>+{end.gems}</span>
          </div>
          <HeartWin n={end.hearts} full={end.heartsFull} />
          <div className="overlay-actions">
            {pending > 0 && (
              <Btn
                label={pending > 1 ? 'Ouvrir les coffres' : 'Ouvrir le coffre'}
                variant="accent"
                size="xl"
                className="chest-btn"
                onClick={() => setChest(true)}
              >
                <ChestIcon size={64} />
                {pending > 1 && <span className="badge-count">{pending}</span>}
              </Btn>
            )}
          </div>
          <div className="overlay-actions">
            <Btn label="Retour à la carte" size="lg" onClick={() => go({ name: 'map' })}>
              <HomeIcon size={40} />
            </Btn>
            <Btn label="Rejouer la dictée" size="lg" variant="primary" onClick={restart}>
              <span className="replay-icon">↻</span>
            </Btn>
          </div>
        </Overlay>
      )}
      {chest && <ChestModal onClose={() => setChest(false)} />}
    </main>
  )
}
