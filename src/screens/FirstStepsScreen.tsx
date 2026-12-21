import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Go } from '../App'
import { letterName, sayParts, sayWord, say, line } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { chars, charsNeeded, normalize } from '../engine/spelling'
import { gapLabel, gapsOf, mixGaps, type GapItem } from '../engine/gaps'
import type { Word } from '../engine/types'
import { Keyboard } from '../components/Keyboard'
import type { Mood } from '../components/Plume'
import { Plume } from '../components/Plume'
import { Btn, Confetti, Overlay, PlumeSays, FullscreenBtn } from '../components/ui'
import { ArrowRightIcon, BackIcon, BackspaceIcon, GemIcon, HomeIcon, PencilIcon, SpeakerIcon } from '../components/Icons'
import { recordFirstStepsEnd, useSave } from '../state/store'

/**
 * Premier pas, en deux temps :
 * 1. tous les mots sont montrés et lus, un par un ;
 * 2. les difficultés de tous les mots, mélangées : un trou à la fois, sans choix proposé.
 * Une erreur n'est jamais laissée à l'écran : la lettre fausse disparaît et la
 * bonne graphie apparaît en pâle dans le trou, à recopier.
 */
export function FirstStepsScreen({ go, id }: { go: Go; id: string }) {
  const d = useSave((s) => s.dictees.find((x) => x.id === id))!
  const layout = useSave((s) => s.settings.layout)
  const [items] = useState<GapItem<Word>[]>(() => mixGaps(d.words.map((w) => ({ word: w, gaps: gapsOf(w.text) }))))
  const [stage, setStage] = useState<'look' | 'gaps'>('look')
  const [index, setIndex] = useState(0)
  const [input, setInput] = useState<string[]>([])
  const [guide, setGuide] = useState(false)
  const [ok, setOk] = useState(false)
  const [flash, setFlash] = useState(false)
  const [mood, setMood] = useState<Mood>('smile')
  const [bounce, setBounce] = useState(0)
  const [text, setText] = useState('')
  const [end, setEnd] = useState(false)
  const [gems, setGems] = useState(0)
  const busy = useRef(false)
  const needSpace = charsNeeded(d.words.map((w) => w.text)).has(' ')

  const item = stage === 'gaps' ? items[index] : undefined
  const word: Word = item ? item.word : d.words[index]
  const gap = item?.gap
  const letters = chars(word.text)

  const react = (m: Mood) => {
    setMood(m)
    setBounce((b) => b + 1)
  }

  const look = (w: Word, intro: string) => {
    setText(intro)
    sayWord(w, { intro })
  }

  /** Dit le mot, puis la difficulté du trou. */
  const askGap = (it: GapItem<Word>, intro?: string) => {
    const l = gapLabel(it.gap.kind)
    setText(l.text)
    const spoken = it.word.say ?? it.word.text
    sayParts([
      ...(intro ? [{ text: intro }, { pause: 200 }] : []),
      { text: spoken, rate: 0.85, audio: it.word.audio },
      { pause: 300 },
      { text: l.speech },
    ])
  }

  useEffect(() => {
    look(d.words[0], line('firstStepsIntro') + ' ' + line('firstStepsLook'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const finish = () => {
    if (end) return
    setEnd(true)
    setGems(recordFirstStepsEnd().gems)
    sfx('fanfare')
    setText(say('firstStepsEnd'))
  }

  const nextLook = () => {
    if (index + 1 < d.words.length) {
      setIndex(index + 1)
      react('smile')
      return look(d.words[index + 1], line('firstStepsLook'))
    }
    if (items.length === 0) return finish()
    setStage('gaps')
    setIndex(0)
    setInput([])
    react('encourage')
    askGap(items[0], line('firstStepsYourTurn'))
  }

  const nextGap = () => {
    busy.current = false
    setOk(false)
    setInput([])
    setGuide(false)
    if (index + 1 >= items.length) return finish()
    setIndex(index + 1)
    react('smile')
    askGap(items[index + 1])
  }

  const check = (typed: string[]) => {
    if (!gap) return
    const want = letters.slice(gap.start, gap.end)
    if (typed.join('') === want.join('')) {
      busy.current = true
      setOk(true)
      sfx('success')
      react('joy')
      setText(say('firstStepsGapOk'))
      setTimeout(nextGap, 1100)
      return
    }
    // Erreur : la lettre fausse disparaît, la bonne graphie s'affiche en pâle.
    sfx('error')
    setFlash(true)
    setTimeout(() => setFlash(false), 450)
    setInput([])
    setGuide(true)
    react('encourage')
    setText(line('firstStepsWrong', { letters: want.join(' ') }))
    sayParts([{ text: line('firstStepsWrong', { letters: want.map(letterName).join(', ') }) }])
  }

  const onKey = useCallback(
    (c: string) => {
      if (!gap || busy.current) return
      const len = gap.end - gap.start
      if (input.length >= len) return
      const nx = [...input, normalize(c) || c]
      setInput(nx)
      if (nx.length === len) setTimeout(() => check(nx), 150)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gap, index, input],
  )
  const onBack = useCallback(() => !busy.current && setInput((cur) => cur.slice(0, -1)), [])
  const onEnter = () => {
    if (stage === 'look') nextLook()
  }

  // ─── Affichage du mot ───
  const cell = (i: number) => {
    const c = letters[i]
    const cls = ['slot']
    let shown = c
    if (c === ' ') cls.push('space')
    if (gap && i >= gap.start && i < gap.end) {
      const k = i - gap.start
      if (ok) cls.push('locked')
      else {
        shown = input[k] ?? ''
        if (input[k] === undefined) {
          cls.push(k === input.length ? 'next' : 'empty')
          if (guide) {
            cls.push('guide')
            shown = c
          }
        }
      }
    }
    return (
      <span key={i} className={cls.join(' ')} style={{ '--i': Math.min(i, 5) } as CSSProperties}>
        {c === ' ' ? '' : shown}
      </span>
    )
  }
  const groups: number[][] = [[]]
  letters.forEach((c, i) => {
    if (c === ' ') groups.push([i], [])
    else groups[groups.length - 1].push(i)
  })
  const spaces = letters.filter((c) => c === ' ').length
  const total = d.words.length + items.length
  const doneCount = stage === 'look' ? index : d.words.length + index + (ok ? 1 : 0)

  return (
    <main className="screen play-screen first-steps">
      <header className="topbar">
        <Btn label="Retour" onClick={() => go({ name: 'level', id })}>
          <BackIcon size={34} />
        </Btn>
        <div className="fs-progress" aria-label={`Étape ${doneCount + 1} sur ${total}`}>
          <span style={{ width: `${(100 * doneCount) / Math.max(1, total)}%` }} />
        </div>
        <div className="top-actions">
          <FullscreenBtn discreet />
        </div>
      </header>

      <section className="stage">
        <PlumeSays mood={mood} text={text} size={104} bounceKey={bounce} compact />
        <Btn
          label="Écouter le mot"
          variant="primary"
          size="lg"
          className="listen-btn"
          onClick={() => (item ? askGap(item) : sayWord(word))}
          silent
        >
          <SpeakerIcon size={56} />
        </Btn>
      </section>

      <div
        className={`slots ${stage === 'look' ? 'slots-ok slots-look' : flash ? 'slots-wrong' : 'slots-idle'}`}
        style={{ '--n': letters.length - spaces, '--s': spaces } as CSSProperties}
        aria-label={stage === 'gaps' ? 'Mot à trous' : `Le mot : ${word.text}`}
        key={`${stage}-${index}`}
      >
        {groups.map((gr, gi) =>
          gr.length === 1 && letters[gr[0]] === ' ' ? (
            cell(gr[0])
          ) : gr.length ? (
            <span key={`w${gi}`} className="slot-word">
              {gr.map(cell)}
            </span>
          ) : null,
        )}
      </div>

      {stage === 'gaps' ? (
        <>
          <div className="actions">
            <Btn label="Effacer la dernière lettre" onClick={onBack} disabled={input.length === 0 || ok}>
              <BackspaceIcon size={38} />
            </Btn>
          </div>
          <Keyboard onKey={onKey} onBackspace={onBack} onEnter={onEnter} layout={layout} space={needSpace} disabled={ok} />
        </>
      ) : (
        <div className="next-zone">
          <Keyboard onKey={onKey} onBackspace={onBack} onEnter={onEnter} layout={layout} disabled />
          <Btn label="Mot suivant" variant="ok" size="xl" className="next-btn" onClick={nextLook}>
            <ArrowRightIcon size={64} />
          </Btn>
        </div>
      )}

      {end && (
        <Overlay>
          <Confetti />
          <Plume mood="joy" size={160} bounceKey="end" />
          <div className="gem-win small">
            <GemIcon size={44} />
            <span>+{gems}</span>
          </div>
          <div className="overlay-actions">
            <Btn label="S’entraîner" variant="primary" size="xl" onClick={() => go({ name: 'training', id })}>
              <PencilIcon size={64} />
            </Btn>
            <Btn label="Retour" size="lg" onClick={() => go({ name: 'level', id })}>
              <HomeIcon size={44} />
            </Btn>
          </div>
        </Overlay>
      )}
    </main>
  )
}
