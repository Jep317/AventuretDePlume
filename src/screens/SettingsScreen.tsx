import { useEffect, useState } from 'react'
import type { Go } from '../App'
import { say } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { Btn, PlumeSays, FullscreenBtn } from '../components/ui'
import { HomeIcon, MusicIcon, ParentIcon, SpeakerIcon, VolumeLowIcon } from '../components/Icons'
import { updateSettings, useSave } from '../state/store'

/** Réglages côté enfant : volume, effets sonores. Accès à l'espace parent (protégé). */
export function SettingsScreen({ go }: { go: Go }) {
  const settings = useSave((s) => s.settings)
  const [text, setText] = useState('')

  useEffect(() => {
    setText(say('settingsIntro'))
  }, [])

  return (
    <main className="screen settings-screen">
      <header className="topbar">
        <Btn label="Retour à la carte" onClick={() => go({ name: 'map' })}>
          <HomeIcon size={36} />
        </Btn>
        <FullscreenBtn discreet />
      </header>
      <PlumeSays mood="smile" text={text} size={120} />

      <section className="setting-row">
        <VolumeLowIcon size={40} />
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={settings.volume}
          aria-label="Volume"
          className="big-range"
          onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
          onPointerUp={() => say('voiceTest')}
          onKeyUp={() => say('voiceTest')}
        />
        <SpeakerIcon size={44} />
      </section>

      <section className="setting-row">
        <Btn
          label={settings.sfx ? 'Couper les petits bruitages' : 'Remettre les petits bruitages'}
          size="lg"
          variant={settings.sfx ? 'primary' : 'ghost'}
          onClick={() => {
            updateSettings({ sfx: !settings.sfx })
            if (!settings.sfx) setTimeout(() => sfx('success'), 50)
          }}
        >
          <MusicIcon size={48} off={!settings.sfx} />
        </Btn>
      </section>

      <button type="button" className="parent-access" aria-label="Espace parent" onClick={() => go({ name: 'parent' })}>
        <ParentIcon size={30} />
        <span>Espace parent</span>
      </button>
    </main>
  )
}
