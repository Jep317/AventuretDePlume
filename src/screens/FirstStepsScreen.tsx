import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import type { Go } from '../App'
import { line } from '../data/dialogues'
import { letterName, sayParts, sayWord, say } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { chars, charsNeeded, normalize } from '../engine/spelling'
import { gapLabel, gapsOf, type Gap } from '../engine/gaps'
import type { Word } from '../engine/types'
import { Keyboard } from '../components/Keyboard'
import type { Mood } from '../components/Plume'
import { Plume } from '../components/Plume'
import { Btn, Confetti, Overlay, PlumeSays, FullscreenBtn } from '../components/ui'
import { ArrowRightIcon, BackIcon, BackspaceIcon, HomeIcon, PencilIcon, SpeakerIcon } from '../components/Icons'
import { useSave } from '../state/store'

type Phase = 'look' | 'gap' | 'done'

/**
 * Premier pas : chaque mot est montré et lu une fois, puis l'enfant complète
 * ses difficultés (trous), une à la fois, sans choix proposé.
 * Une erreur n'est jamais laissée à l'écran : la lettre fausse disparaît et la
 * bonne graphie apparaît en pâle dans le trou, à recopier.
 */
export function FirstStepsScreen({ go, id }: { go: Go; id: string }) {
  const d = useSave((s) => s.dictees.find((x) => x.id === id))!
  const layout = useSave((s) => s.settings.layout)
  const [index, setIndex] = useState(0)
  const word: Word = d.words[index]
  const letters = chars(word.text)
  const gaps = gapsOf(word.text)
  const [phase, setPhase] = useState<Phase>('look')
  const [g, setG] = useState(0)
  const [input, setInput] = useState<string[]>([])
  const [guide, setGuide] = useState(false)
  const [flash, setFlash] = useState(false)
  const [mood, setMood] = useState<Mood>('smile')
  const [bounce, setBounce] = useState(0)
  const [text, setText] = useState('')
  const [end, setEnd] = useState(false)
  const needSpace = charsNeeded(d.words.map((w) => w.text)).has(' ')
  const gap: Gap | undefined = phase === 'gap' ? gaps[g] : undefined

  const react = (m: Mood) => {
    setMood(m)
    setBounce((b) => b + 1)
  }

  const look = (w: Word, intro: string) => {
    setText(intro)
    sayWord(w, { intro })
  }

  const announceGap = (gp: Gap, intro?: string) => {
    const l = gapLabel(gp.kind)
    setText(l.text)
    sayParts([...(intro ? [{ text: intro }, { pause: 200 }] : []), { text: l.speech }])
  }

  useEffect(() => {
    look(word, line('firstStepsIntro') + ' ' + line('firstStepsLook'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const startGaps = () => {
    if (gaps.length === 0) return finishWord()
    setPhase('gap')
    setG(0)
    setInput([])
    setGuide(false)
    react('encourage')
    announceGap(gaps[0], line('firstStepsYourTurn'))
  }

  const finishWord = () => {
    setPhase('done')
    react('joy')
    sfx('success')
    const t = line('firstStepsWordOk')
    setText(t)
    sayWord(word, { intro: t })
  }

  const next = () => {
    if (index + 1 >= d.words.length) {
      setEnd(true)
      sfx('fanfare')
      setText(say('firstStepsEnd'))
      return
    }
    const w = d.words[index + 1]
    setIndex(index + 1)
    setPhase('look')
    setInput([])
    react('smile')
    look(w, line('firstStepsLook'))
  }

  const check = (typed: string[]) => {
    if (!gap) return
    const want = letters.slice(gap.start, gap.end)
    if (typed.join('') === want.join('')) {
      setInput([])
      setGuide(false)
      if (g + 1 >= gaps.length) return finishWord()
      sfx('tap')
      setG(g + 1)
      react('smile')
      announceGap(gaps[g + 1], line('firstStepsGapOk'))
      return
    }
    // Erreur : la lettre fausse disparaît, la bonne graphie s'affiche en pâle.
    sfx('error')
    setFlash(true)
    setTimeout(() => setFlash(false), 450)
    setInput([])
    setGuide(true)
    react('encourage')
    const t = line('firstStepsWrong', { letters: want.join(' ') })
    setText(t)
    sayParts([{ text: line('firstStepsWrong', { letters: want.map(letterName).join(', ') }) }])
  }

  const onKey = useCallback(
    (c: string) => {
      if (phase !== 'gap' || !gap) return
      const len = gap.end - gap.start
      if (input.length >= len) return
      const nx = [...input, normalize(c) || c]
      setInput(nx)
      if (nx.length === len) setTimeout(() => check(nx), 150)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, gap, g, index, input],
  )
  const onBack = useCallback(() => setInput((cur) => cur.slice(0, -1)), [])
  const onEnter = () => {
    if (phase === 'look') startGaps()
    else if (phase === 'done') next()
  }

  // ─── Affichage du mot ───
  const done = gaps.slice(0, phase === 'done' ? gaps.length : g)
  const cell = (i: number) => {
    const c = letters[i]
    const cls = ['slot']
    let shown = c
    if (c === ' ') cls.push('space')
    if (gap && i >= gap.start && i < gap.end) {
      const k = i - gap.start
      shown = input[k] ?? ''
      if (input[k] === undefined) {
        cls.push(k === input.length ? 'next' : 'empty')
        if (guide) {
          cls.push('guide')
          shown = c
        }
      }
    } else if (done.some((x) => i >= x.start && i < x.end)) cls.push('locked')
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

  return (
    <main className="screen play-screen first-steps">
      <header className="topbar">
        <Btn label="Retour" onClick={() => go({ name: 'level', id })}>
          <BackIcon size={34} />
        </Btn>
        <div className="word-dots" aria-label={`Mot ${index + 1} sur ${d.words.length}`}>
          {d.words.map((w, i) => (
            <span key={w.id} className="feather" style={{ ['--m' as string]: i < index || (i === index && phase === 'done') ? 1 : 0 }} />
          ))}
        </div>
        <div className="top-actions">
          <FullscreenBtn discreet />
        </div>
      </header>

      <section className="stage">
        <PlumeSays mood={mood} text={text} size={104} bounceKey={bounce} compact />
        <Btn label="Écouter le mot" variant="primary" size="lg" className="listen-btn" onClick={() => sayWord(word)} silent>
          <SpeakerIcon size={56} />
        </Btn>
      </section>

      <div
        className={`slots ${phase === 'gap' ? (flash ? 'slots-wrong' : 'slots-idle') : 'slots-ok'} ${phase === 'look' ? 'slots-look' : ''}`}
        style={{ '--n': letters.length - spaces, '--s': spaces } as CSSProperties}
        aria-label={phase === 'gap' ? 'Mot à trous' : `Le mot : ${word.text}`}
        key={`${index}-${phase}`}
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

      {phase === 'gap' ? (
        <>
          <div className="actions">
            <Btn label="Effacer la dernière lettre" onClick={onBack} disabled={input.length === 0}>
              <BackspaceIcon size={38} />
            </Btn>
          </div>
          <Keyboard onKey={onKey} onBackspace={onBack} onEnter={onEnter} layout={layout} space={needSpace} />
        </>
      ) : (
        <div className="next-zone">
          <Keyboard onKey={onKey} onBackspace={onBack} onEnter={onEnter} layout={layout} disabled />
          <Btn
            label={phase === 'look' ? 'À toi' : 'Mot suivant'}
            variant="ok"
            size="xl"
            className="next-btn"
            onClick={phase === 'look' ? startGaps : next}
          >
            <ArrowRightIcon size={64} />
          </Btn>
        </div>
      )}

      {end && (
        <Overlay>
          <Confetti />
          <Plume mood="joy" size={160} bounceKey="end" />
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
