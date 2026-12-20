import { useEffect, useState } from 'react'
import type { Go } from '../App'
import { say } from '../audio/voice'
import { MASTERY_MAX } from '../engine/scoring'
import { Btn, Gauge, PlumeSays, Stars, FullscreenBtn } from '../components/ui'
import { HomeIcon, LockIcon, PencilIcon, StarIcon, StepsIcon, StoryIcon, TrophyIcon } from '../components/Icons'
import { hasDictation } from '../engine/dictation'
import { progressOf, statsOf, useSave } from '../state/store'
import { PLACES, placeOf } from '../components/Places'
import { activityLabel, kindOf } from '../map/activities'

/** Page d'une dictée : jauge, entraînement, défi. */
export function LevelScreen({ go, id }: { go: Go; id: string }) {
  const d = useSave((s) => s.dictees.find((x) => x.id === id))
  const index = useSave((s) => s.dictees.findIndex((x) => x.id === id))
  const p = useSave((s) => progressOf(s, id))
  const [text, setText] = useState('')

  useEffect(() => {
    if (!d) return
    const place = PLACES[placeOf(d, index)]
    setText(
      say(kindOf(d) === 'liste' ? 'levelIntroList' : 'levelIntro', { n: d.number, title: d.titleSpeech ?? d.title, place: place.welcome }),
    )
    if (hasDictation(d.text) && p.bestStars > 0 && !p.blueStar) say('levelDictationReady', {}, { queue: true })
    else if (p.challengeUnlocked && p.bestStars === 0) say('levelChallengeReady', {}, { queue: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!d) return null
  const Place = PLACES[placeOf(d, index)].Art
  return (
    <main className="screen level-screen">
      <header className="topbar">
        <Btn label="Retour à la carte" onClick={() => go({ name: 'map' })}>
          <HomeIcon size={36} />
        </Btn>
        <div className="level-title">
          <span className="level-num">{kindOf(d) === 'liste' ? `En plus de la dictée n°${d.number}` : activityLabel(d)}</span>
          <span className="level-sound">{d.title}</span>
        </div>
        <div className="top-actions">
          <Stars count={p.bestStars} size={30} blue={!!p.blueStar} />
          <FullscreenBtn discreet />
        </div>
      </header>

      <PlumeSays mood="smile" text={text} size={130} />

      <section className="level-gauge">
        <div className="level-place">
          <Place />
        </div>
        <Gauge value={p.gauge} />
        <div className="word-dots" aria-label="Mots appris">
          {d.words.map((w) => {
            const m = statsOf(p, w.id).mastery
            return <span key={w.id} className="feather" style={{ ['--m' as string]: m / MASTERY_MAX }} />
          })}
        </div>
      </section>

      <div className={`level-actions${hasDictation(d.text) ? ' four' : ''}`}>
        <Btn label="Premier pas" size="xl" className="first-steps-btn" onClick={() => go({ name: 'firststeps', id })}>
          <StepsIcon size={60} />
        </Btn>
        <Btn label="S’entraîner" variant="primary" size="xl" onClick={() => go({ name: 'training', id })}>
          <PencilIcon size={64} />
        </Btn>
        <Btn
          label={p.challengeUnlocked ? 'Défi final' : 'Défi final (fermé)'}
          variant={p.challengeUnlocked ? 'soft' : 'ghost'}
          size="xl"
          className={p.challengeUnlocked ? 'gold challenge-ready' : 'challenge-locked'}
          onClick={() => {
            if (p.challengeUnlocked) go({ name: 'challenge', id })
            else setText(say('levelChallengeLocked'))
          }}
        >
          <TrophyIcon size={64} />
          {!p.challengeUnlocked && (
            <span className="lock-badge">
              <LockIcon size={28} />
            </span>
          )}
        </Btn>
        {hasDictation(d.text) && (
          <Btn
            label={p.bestStars > 0 ? 'Grande dictée' : 'Grande dictée (fermée)'}
            variant={p.bestStars > 0 ? 'soft' : 'ghost'}
            size="xl"
            className={p.bestStars > 0 ? `dictation-btn${p.blueStar ? '' : ' blue-ready'}` : 'challenge-locked'}
            onClick={() => {
              if (p.bestStars > 0) go({ name: 'dictation', id })
              else setText(say('levelDictationLocked'))
            }}
          >
            <span className="dictation-btn-icon">
              <StoryIcon size={58} />
              <StarIcon size={30} color="blue" filled={p.bestStars > 0} className="dictation-btn-star" />
            </span>
            {p.bestStars === 0 && (
              <span className="lock-badge">
                <LockIcon size={28} />
              </span>
            )}
          </Btn>
        )}
      </div>
    </main>
  )
}
