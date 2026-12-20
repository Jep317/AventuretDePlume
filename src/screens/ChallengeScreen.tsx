import { useCallback, useEffect, useState } from 'react'
import type { Go } from '../App'
import { say, sayWord, line } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { chars, charsNeeded, normalize } from '../engine/spelling'
import { computeStars, shuffle } from '../engine/scoring'
import { validateChallenge } from '../engine/training'
import type { Outcome, Word } from '../engine/types'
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
import { hasDictation } from '../engine/dictation'
import { getState, progressOf, recordChallengeEnd, recordChallengeWord, useSave } from '../state/store'
import { announceBadges } from '../state/announce'
import { ChestModal } from './ChestModal'

/**
 * Défi final : tous les mots dans un ordre aléatoire, sans indice.
 * Réécoute illimitée, deux essais par mot, aucun chronomètre.
 */
export function ChallengeScreen({ go, id }: { go: Go; id: string }) {
  const d = useSave((s) => s.dictees.find((x) => x.id === id))!
  const layout = useSave((s) => s.settings.layout)
  const pending = useSave((s) => s.pendingChests)
  const p = useSave((s) => progressOf(s, id))
  const [order, setOrder] = useState<Word[]>(() => shuffle(d.words))
  const [i, setI] = useState(0)
  const [input, setInput] = useState<string[]>([])
  const [errs, setErrs] = useState(0)
  const [results, setResults] = useState<Outcome[]>([])
  const [phase, setPhase] = useState<'typing' | 'ok' | 'miss' | 'end'>('typing')
  const [mood, setMood] = useState<Mood>('smile')
  const [text, setText] = useState('')
  const [bounce, setBounce] = useState(0)
  const [flash, setFlash] = useState<'idle' | 'wrong'>('idle')
  const [end, setEnd] = useState<{ stars: number; gems: number; hearts?: number; heartsFull?: boolean } | null>(null)
  const [chest, setChest] = useState(false)
  const word = order[i]
  const needSpace = charsNeeded(d.words.map((w) => w.text)).has(' ')

  useEffect(() => {
    const intro = line('challengeIntro')
    setText(intro)
    sayWord(order[0], { intro })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const react = (m: Mood) => {
    setMood(m)
    setBounce((b) => b + 1)
  }

  const finish = (res: Outcome[]) => {
    const stars = computeStars(res)
    const g = recordChallengeEnd(id, stars)
    setEnd({ stars, gems: g.gems, hearts: g.hearts, heartsFull: g.heartsFull })
    setPhase('end')
    sfx('fanfare')
    say(stars === 3 ? 'result3' : stars === 2 ? 'result2' : stars === 1 ? 'result1' : 'result0')
    announceBadges(g.badges)
    // Grande dictée ouverte (au moins une étoile) et étoile bleue pas encore gagnée : on la propose.
    if (hasDictation(d.text) && getState().progress[id]?.bestStars > 0 && !getState().progress[id]?.blueStar)
      say('levelDictationReady', {}, { queue: true })
    say(getState().pendingChests > 1 ? 'newChestsWon' : 'newChest', { n: getState().pendingChests }, { queue: true })
  }

  const onValidate = () => {
    if (phase === 'ok' || phase === 'miss') return onNext()
    if (phase !== 'typing') return
    const r = validateChallenge(input, word, errs)
    if (r === 'empty') {
      setText(say('emptyAnswer'))
      return react('surprised')
    }
    if (r === 'again') {
      sfx('error')
      setFlash('wrong')
      setTimeout(() => setFlash('idle'), 500)
      setErrs(1)
      setText(say('challengeRetry'))
      return react('sad')
    }
    const wrong = errs > 0 || r === 'failed' ? input.join('') : undefined
    recordChallengeWord(id, word.id, r, r === 'perfect' ? 0 : r === 'retry' ? 1 : 2, wrong)
    setResults((x) => [...x, r])
    if (r === 'failed') {
      setPhase('miss')
      react('encourage')
      setText(say('challengeMiss'))
    } else {
      sfx('success')
      setPhase('ok')
      react('joy')
      setText(say('challengeSuccess'))
    }
  }

  const onNext = () => {
    if (i + 1 >= order.length) return finish(results)
    setI(i + 1)
    setInput([])
    setErrs(0)
    setPhase('typing')
    react('smile')
    const intro = line('nextWord')
    setText(intro)
    sayWord(order[i + 1], { intro })
  }

  const restart = () => {
    const o = shuffle(d.words)
    setOrder(o)
    setI(0)
    setInput([])
    setErrs(0)
    setResults([])
    setEnd(null)
    setPhase('typing')
    react('smile')
    const intro = line('challengeIntro')
    setText(intro)
    sayWord(o[0], { intro })
  }

  const onKey = useCallback((c: string) => phase === 'typing' && setInput((x) => (x.length < 40 ? [...x, normalize(c) || c] : x)), [phase])
  const onBack = useCallback(() => phase === 'typing' && setInput((x) => x.slice(0, -1)), [phase])
  const onEnter = () => onValidate()

  const shown = phase === 'ok' || phase === 'miss' ? chars(word.text) : input

  return (
    <main className="screen play-screen challenge">
      <header className="topbar">
        <Btn label="Retour" onClick={() => go({ name: 'level', id })}>
          <BackIcon size={34} />
        </Btn>
        <div className="challenge-dots" aria-label={`Mot ${i + 1} sur ${order.length}`}>
          {order.map((w, k) => (
            <span
              key={w.id + k}
              className={`dot ${k === i && phase !== 'end' ? 'current' : ''} ${
                results[k] ? (results[k] === 'failed' ? 'miss' : 'ok') : ''
              }`}
            />
          ))}
        </div>
        <div className="top-actions">
          <span className="trophy-mini">🏆</span>
          <FullscreenBtn discreet />
        </div>
      </header>

      <section className="stage">
        <PlumeSays mood={mood} text={text} size={104} bounceKey={bounce} compact />
        <Btn label="Écouter le mot" variant="primary" size="lg" className="listen-btn" onClick={() => sayWord(word)} silent>
          <SpeakerIcon size={56} />
        </Btn>
      </section>

      <Slots
        input={shown}
        locked={phase === 'ok' ? shown.length : 0}
        length={phase === 'ok' || phase === 'miss' ? shown.length : undefined}
        state={phase === 'ok' ? 'ok' : phase === 'miss' ? 'reveal' : flash}
      />

      {phase === 'typing' ? (
        <>
          <div className="actions">
            <Btn label="Effacer la dernière lettre" onClick={() => setInput((x) => x.slice(0, -1))} disabled={!input.length}>
              <BackspaceIcon size={38} />
            </Btn>
            <Btn label="Tout effacer" onClick={() => setInput([])} disabled={!input.length}>
              <BroomIcon size={38} />
            </Btn>
            <Btn label="Valider" variant="ok" size="lg" className="validate-btn" onClick={onValidate} silent>
              <CheckIcon size={48} />
            </Btn>
          </div>
          <Keyboard onKey={onKey} onBackspace={onBack} onEnter={onEnter} layout={layout} space={needSpace} />
        </>
      ) : (
        <div className="next-zone">
          <Keyboard onKey={onKey} onBackspace={onBack} onEnter={onEnter} layout={layout} disabled />
          {phase !== 'end' && (
            <Btn label="Mot suivant" variant="ok" size="xl" className="next-btn" onClick={onNext}>
              <ArrowRightIcon size={64} />
            </Btn>
          )}
        </div>
      )}

      {end && !chest && (
        <Overlay>
          {end.stars >= 2 && <Confetti count={end.stars === 3 ? 40 : 24} />}
          <Plume mood={end.stars >= 2 ? 'joy' : 'smile'} size={150} bounceKey="end" />
          <div className="result-stars">
            <Stars count={end.stars} size={64} />
          </div>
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
            <Btn label="Rejouer le défi" size="lg" variant="primary" onClick={restart}>
              <span className="replay-icon">↻</span>
            </Btn>
            {hasDictation(d.text) && p.bestStars > 0 && (
              <Btn
                label="Grande dictée"
                variant="soft"
                size="lg"
                className={`dictation-btn${p.blueStar ? '' : ' blue-ready'}`}
                onClick={() => go({ name: 'dictation', id })}
              >
                <span className="dictation-btn-icon">
                  <StoryIcon size={40} />
                  <StarIcon size={22} color="blue" filled className="dictation-btn-star" />
                </span>
              </Btn>
            )}
          </div>
        </Overlay>
      )}
      {chest && <ChestModal onClose={() => setChest(false)} />}
    </main>
  )
}
