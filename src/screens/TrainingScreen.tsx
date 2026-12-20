import { useCallback, useEffect, useRef, useState } from 'react'
import type { Go } from '../App'
import { say, sayParts, sayWord, line } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { chars, charsNeeded, normalize } from '../engine/spelling'
import { shuffle } from '../engine/scoring'
import {
  eraseAll,
  eraseLast,
  newAttempt,
  askHelp,
  canAskHelp,
  typeChar,
  validate,
  type Feedback,
  type WordAttempt,
} from '../engine/training'
import type { Outcome, Word } from '../engine/types'
import { Keyboard } from '../components/Keyboard'
import { Slots } from '../components/Slots'
import type { Mood } from '../components/Plume'
import { Btn, Confetti, Gauge, GemCounter, Overlay, PlumeSays, FullscreenBtn } from '../components/ui'
import { HeartWin } from '../components/ui'
import {
  ArrowRightIcon,
  BackIcon,
  BackspaceIcon,
  BroomIcon,
  BulbIcon,
  CheckIcon,
  HomeIcon,
  SpeakerIcon,
  TrophyIcon,
} from '../components/Icons'
import { Plume } from '../components/Plume'
import { getState, progressOf, recordTrainingError, recordTrainingWord, resetGauge, useSave } from '../state/store'
import { announceBadges } from '../state/announce'

/** Ordre d'un tour : mélangé, en évitant de recommencer par le dernier mot vu. */
function newRound(words: Word[], avoid?: string): Word[] {
  let q = shuffle(words)
  if (q.length > 1 && q[0].id === avoid) q = [...q.slice(1), q[0]]
  return q
}

export function TrainingScreen({ go, id }: { go: Go; id: string }) {
  const d = useSave((s) => s.dictees.find((x) => x.id === id))!
  const gauge = useSave((s) => progressOf(s, id).gauge)
  const layout = useSave((s) => s.settings.layout)
  const [queue, setQueue] = useState<Word[]>(() => newRound(d.words))
  const word = queue[0]
  const [attempt, setAttempt] = useState<WordAttempt>(newAttempt)
  const [phase, setPhase] = useState<'typing' | 'success'>('typing')
  const [outcome, setOutcome] = useState<Outcome>('perfect')
  const [mood, setMood] = useState<Mood>('smile')
  const [text, setText] = useState('')
  const [bounce, setBounce] = useState(0)
  const [gemBump, setGemBump] = useState(0)
  const [flash, setFlash] = useState<'idle' | 'wrong'>('idle')
  const [gaugeFull, setGaugeFull] = useState(false)
  const [heartWin, setHeartWin] = useState<{ n?: number; full?: boolean }>({})
  const lastWrong = useRef<string | undefined>(undefined)
  const needSpace = charsNeeded(d.words.map((w) => w.text)).has(' ')

  const speakWord = useCallback((w: Word, intro?: string) => {
    sayWord(w, { intro })
  }, [])

  // Présentation de la mission puis premier mot.
  useEffect(() => {
    // Recommencer un entraînement fini : la jauge repart de zéro.
    if (progressOf(getState(), id).gauge >= 100) resetGauge(id)
    const intro = line('trainingIntro')
    setText(intro)
    speakWord(word, intro)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const react = (m: Mood) => {
    setMood(m)
    setBounce((b) => b + 1)
  }

  const onFeedback = (f: Feedback, next: WordAttempt) => {
    setAttempt(next)
    switch (f.type) {
      case 'empty':
        setText(say(f.line))
        react('surprised')
        return
      case 'success': {
        sfx('success')
        setPhase('success')
        setOutcome(f.outcome)
        react('joy')
        setText(say(f.line))
        const g = recordTrainingWord(id, word.id, f.outcome, next.errors, lastWrong.current)
        lastWrong.current = undefined
        if (g.gems) {
          setTimeout(() => sfx('gem'), 400)
          setGemBump((b) => b + 1)
        }
        announceBadges(g.badges)
        if (g.gaugeReached) {
          setHeartWin({ n: g.hearts, full: g.heartsFull })
          say('gaugeFull', {}, { queue: true })
          setTimeout(() => {
            sfx('fanfare')
            setGaugeFull(true)
          }, 900)
        }
        return
      }
    }
    // Erreur ou aide
    if (f.type === 'retry' || f.type === 'locate') {
      sfx('error')
      setFlash('wrong')
      setTimeout(() => setFlash('idle'), 500)
    }
    switch (f.type) {
      case 'retry':
        react('sad')
        setText(say(f.line))
        break
      case 'locate':
        react('encourage')
        setText(say(f.line))
        break
      case 'hint': {
        react('encourage')
        const intro = line('hintIntro')
        setText(f.hint.text)
        sayParts([{ text: intro }, { pause: 200 }, { text: f.hint.speech ?? f.hint.text }])
        break
      }
      case 'slow':
        react('encourage')
        setText(line('slowListen'))
        sayWord(word, { slow: true, intro: line('slowListen') })
        break
      case 'reveal':
        react('encourage')
        setText(say(f.line))
        break
    }
  }

  const onValidate = () => {
    if (phase === 'success') return onNext()
    const r = validate(attempt, word)
    if (r.feedback.type !== 'success' && r.feedback.type !== 'empty') {
      lastWrong.current = attempt.input.join('')
      recordTrainingError(id)
    }
    onFeedback(r.feedback, r.attempt)
  }

  const onHelp = () => {
    const r = askHelp(attempt, word)
    onFeedback(r.feedback, r.attempt)
  }

  const onNext = () => {
    let rest = queue.slice(1)
    // Un mot réussi avec beaucoup d'aide revient un peu plus tard dans le tour.
    if (outcome === 'hinted' || outcome === 'revealed') {
      const at = Math.min(2, rest.length)
      rest = [...rest.slice(0, at), word, ...rest.slice(at)]
    }
    if (rest.length === 0) rest = newRound(d.words, word.id)
    setQueue(rest)
    setAttempt(newAttempt())
    setPhase('typing')
    react('smile')
    const intro = line('nextWord')
    setText(intro)
    speakWord(rest[0], intro)
  }

  const onKey = useCallback(
    (c: string) => {
      if (phase !== 'typing') return
      setAttempt((a) => typeChar(a, normalize(c) || c))
    },
    [phase],
  )
  const onBack = useCallback(() => phase === 'typing' && setAttempt(eraseLast), [phase])
  const onEnter = () => (phase === 'success' ? onNext() : onValidate())

  const len = chars(word.text).length

  return (
    <main className="screen play-screen">
      <header className="topbar">
        <Btn label="Retour" onClick={() => go({ name: 'level', id })}>
          <BackIcon size={34} />
        </Btn>
        <Gauge value={gauge} onEnd={() => go({ name: 'challenge', id })} />
        <div className="top-actions">
          <GemCounter bump={gemBump} />
          <FullscreenBtn discreet />
        </div>
      </header>

      <section className="stage">
        <PlumeSays mood={mood} text={text} size={104} bounceKey={bounce} compact />
        <Btn label="Écouter le mot" variant="primary" size="lg" className="listen-btn" onClick={() => speakWord(word)} silent>
          <SpeakerIcon size={56} />
        </Btn>
      </section>

      <Slots
        input={phase === 'success' ? chars(word.text) : attempt.input}
        locked={phase === 'success' ? len : attempt.locked}
        errorIndex={attempt.errorIndex}
        length={attempt.showLength || phase === 'success' ? len : undefined}
        state={phase === 'success' ? 'ok' : flash}
      />

      {phase === 'typing' ? (
        <>
          <div className="actions">
            <Btn label="Effacer la dernière lettre" onClick={() => setAttempt(eraseLast)} disabled={attempt.input.length <= attempt.locked}>
              <BackspaceIcon size={38} />
            </Btn>
            <Btn label="Tout effacer" onClick={() => setAttempt(eraseAll)} disabled={attempt.input.length <= attempt.locked}>
              <BroomIcon size={38} />
            </Btn>
            {attempt.errors > 0 && (
              <Btn label="Aide" variant="accent" onClick={onHelp} disabled={!canAskHelp(attempt, word)}>
                <BulbIcon size={38} />
              </Btn>
            )}
            <Btn label="Valider" variant="ok" size="lg" className="validate-btn" onClick={onValidate} silent>
              <CheckIcon size={48} />
            </Btn>
          </div>
          <Keyboard onKey={onKey} onBackspace={onBack} onEnter={onEnter} layout={layout} space={needSpace} />
        </>
      ) : (
        <div className="next-zone">
          <Keyboard onKey={onKey} onBackspace={onBack} onEnter={onEnter} layout={layout} disabled />
          <Btn label="Mot suivant" variant="ok" size="xl" className="next-btn" onClick={onNext}>
            <ArrowRightIcon size={64} />
          </Btn>
        </div>
      )}

      {gaugeFull && (
        <Overlay>
          <Confetti />
          <Plume mood="joy" size={160} bounceKey="full" />
          <HeartWin n={heartWin.n} full={heartWin.full} />
          <div className="overlay-actions">
            <Btn label="Défi final" size="xl" className="gold" onClick={() => go({ name: 'challenge', id })}>
              <TrophyIcon size={64} />
            </Btn>
            <Btn
              label="Réessayer"
              variant="primary"
              size="lg"
              onClick={() => {
                resetGauge(id)
                setGaugeFull(false)
              }}
            >
              <span className="replay-icon">↻</span>
            </Btn>
            <Btn label="Retour à la carte" size="lg" onClick={() => go({ name: 'map' })}>
              <HomeIcon size={40} />
            </Btn>
          </div>
        </Overlay>
      )}
    </main>
  )
}
