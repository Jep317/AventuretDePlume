import { useEffect } from 'react'
import type { Go } from '../App'
import { Plume } from '../components/Plume'
import { PlayIcon } from '../components/Icons'
import { unlockAudio } from '../audio/sfx'
import { pleinEcran, surTelephone } from '../engine/paysage'

/**
 * Écran de démarrage : un seul gros bouton « jouer ».
 * Il sert aussi à débloquer le son (les navigateurs exigent un premier toucher).
 */
export function SplashScreen({ go }: { go: Go }) {
  useEffect(() => {
    document.title = 'Les aventures de Plume'
  }, [])
  return (
    <main className="screen splash">
      <h1 className="title">
        Les aventures
        <br />
        de <span>Plume</span>
      </h1>
      <Plume mood="smile" size={200} />
      <button
        type="button"
        className="btn btn-ok btn-xl play-btn"
        aria-label="Jouer"
        onClick={() => {
          unlockAudio()
          if (surTelephone()) void pleinEcran()
          go({ name: 'map' })
        }}
      >
        <PlayIcon size={64} />
      </button>
    </main>
  )
}
