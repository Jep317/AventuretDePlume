import { useEffect, useRef, useState } from 'react'
import type { Go } from '../App'
import { say, sayText } from '../audio/voice'
import { sfx } from '../audio/sfx'
import { Btn, PlumeSays, FullscreenBtn } from '../components/ui'
import { EarIcon, HomeIcon, MicIcon, MusicIcon, ParentIcon, SpeakerIcon, VolumeLowIcon } from '../components/Icons'
import { microphones, type Listener, type MicState } from '../audio/listen'
import {
  PASS_PROB,
  listenPronunciada,
  loadPronunciada,
  pronunciadaSupported,
  scoreWord,
  usePronunciadaStatus,
  verdictText,
} from '../audio/pronunciada'
import { CHECK_CASES, runCheck, type CheckResult } from '../audio/pronCheck'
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

      <MicSettings />

      <button type="button" className="parent-access" aria-label="Espace parent" onClick={() => go({ name: 'parent' })}>
        <ParentIcon size={30} />
        <span>Espace parent</span>
      </button>
    </main>
  )
}

/**
 * Micro (lecture à voix haute) : allumer / couper, choisir le moteur d'écoute et le micro, l'essayer.
 * Le résultat de l'essai s'affiche pour l'adulte, qui voit ainsi si l'écoute fonctionne bien.
 */
function MicSettings() {
  const { micOn, micId } = useSave((s) => s.settings)
  const pStatus = usePronunciadaStatus()
  const [mics, setMics] = useState<MediaDeviceInfo[]>([])
  const [heard, setHeard] = useState('')
  const [state, setState] = useState<MicState>('off')
  const test = useRef<Listener | null>(null)
  const stopTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const canChoose = pronunciadaSupported

  useEffect(() => {
    if (canChoose) void microphones().then(setMics)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    // Le modèle se prépare tout de suite (téléchargement unique).
    if (micOn) void loadPronunciada()
  }, [micOn])
  useEffect(
    () => () => {
      clearTimeout(stopTimer.current)
      test.current?.stop()
    },
    [],
  )

  const stopTest = () => {
    clearTimeout(stopTimer.current)
    test.current?.stop()
    test.current = null
    setState('off')
  }

  const refresh = async () => setMics(await microphones(true))

  const tryMic = () => {
    stopTest()
    setHeard('')
    // Pronunciada n'écrit pas ce qu'il entend : il note un mot attendu.
    sayText('Dis le mot : bras.')
    void loadPronunciada()
    test.current = listenPronunciada((samples) => {
      void scoreWord(samples, TEST_WORD).then((v) => {
        if (v) setHeard(verdictText(v, TEST_WORD))
        else setHeard('Son capté, mais le modèle n’est pas encore prêt.')
      })
    }, setState)
    test.current.tap()
    if (canChoose) void refresh()
    stopTimer.current = setTimeout(stopTest, 15000)
  }

  const engineOk = pronunciadaSupported
  const named = mics.filter((m) => m.deviceId && m.deviceId !== 'default' && m.deviceId !== 'communications')
  return (
    <section className="setting-row mic-settings">
      <Btn
        label={micOn ? 'Couper le micro pour la lecture' : 'Allumer le micro pour la lecture'}
        size="lg"
        variant={micOn ? 'primary' : 'ghost'}
        onClick={() => updateSettings({ micOn: !micOn })}
      >
        <MicIcon size={48} off={!micOn} />
      </Btn>
      {micOn && (
        <div className="mic-choice">
          <p className="engine-current">
            Écoute : <b>Pronunciada</b>, mot accepté à partir de {Math.round(PASS_PROB * 100)} %, erreurs proches comparées
            {typeof __BUILD__ === 'string' && <span className="build-stamp"> · version du {__BUILD__}</span>}
          </p>
          <p className="mic-note">
            {pStatus.state === 'ready'
              ? 'Modèle chargé. Pronunciada note la prononciation de chaque mot attendu, dans l’appareil (rien n’est envoyé). Les phrases sont notées mot par mot ; la reconnaissance du navigateur aide seulement à repérer les mots relus.'
              : pStatus.state === 'loading'
                ? `Chargement du modèle… ${pStatus.percent} % (environ 70 Mo, une seule fois).`
                : pStatus.state === 'error'
                  ? pStatus.message
                  : !pronunciadaSupported
                    ? 'Ce navigateur ne peut pas écouter la lecture (aperçu claude.ai ou navigateur trop ancien) : la lecture se fait avec le bouton vert.'
                    : 'Le modèle se chargera à la première lecture.'}
          </p>
          <PronCheckPanel />
          {canChoose && (
            <label>
              Micro
              <select
                value={micId ?? ''}
                onFocus={() => named.every((m) => !m.label) && void refresh()}
                onChange={(e) => updateSettings({ micId: e.target.value || null })}
              >
                <option value="">Celui de l’appareil</option>
                {named.map((m, i) => (
                  <option key={m.deviceId} value={m.deviceId}>
                    {m.label || `Micro ${i + 1}`}
                  </option>
                ))}
              </select>
            </label>
          )}
          {engineOk && (
            <Btn label="Essayer le micro" onClick={tryMic} variant={state === 'listening' ? 'accent' : 'soft'}>
              <EarIcon size={34} />
            </Btn>
          )}
          {(state !== 'off' || heard) && (
            <p className="mic-heard" aria-live="polite">
              {state === 'denied'
                ? 'Le micro est refusé : autorisez-le dans les réglages du navigateur (cadenas à côté de l’adresse).'
                : heard
                  ? heard
                  : state === 'unsupported'
                    ? 'Le micro n’est pas disponible ici.'
                    : state === 'listening'
                      ? 'J’écoute : dis « bras ».'
                      : '…'}
            </p>
          )}
        </div>
      )}
    </section>
  )
}

const TEST_WORD = 'bras'

/**
 * Pour le parent : Pronunciada noté sur de vraies voix (Lingua Libre), bonnes lectures
 * et erreurs faites exprès (« loupe » pour « loup », « boule » pour « poule »…).
 */
function PronCheckPanel() {
  const [rows, setRows] = useState<CheckResult[]>([])
  const [running, setRunning] = useState(false)
  const [onlyBad, setOnlyBad] = useState(false)
  const stopRef = useRef(false)
  useEffect(() => () => void (stopRef.current = true), [])
  const start = async () => {
    stopRef.current = false
    setRows([])
    setRunning(true)
    if (await loadPronunciada())
      await runCheck(
        (r) => setRows((x) => [...x, r]),
        CHECK_CASES,
        () => stopRef.current,
      )
    setRunning(false)
  }
  const good = rows.filter((r) => r.good).length
  const okRows = rows.filter((r) => r.expected === 'accepté')
  const errRows = rows.filter((r) => r.expected === 'refusé')
  const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.ms, 0) / rows.length) : 0
  return (
    <div className="pron-check">
      <button type="button" className="pbtn" disabled={running} onClick={() => void start()}>
        {running ? `Vérification… ${rows.length}/${CHECK_CASES.length}` : 'Vérifier sur de vraies voix (bonnes lectures et erreurs exprès)'}
      </button>
      {running && (
        <button type="button" className="pbtn" onClick={() => (stopRef.current = true)}>
          Arrêter
        </button>
      )}
      {rows.length > 0 && (
        <>
          <p className="mic-note">
            {good}/{rows.length} bien jugés · bonnes lectures acceptées : {okRows.filter((r) => r.good).length}/{okRows.length} · erreurs
            refusées : {errRows.filter((r) => r.good).length}/{errRows.length} · {avg} ms par mot en moyenne. Enregistrements d’adultes de
            Lingua Libre (Wikimedia Commons), avec tes réglages actuels.
          </p>
          <label className="mic-exact">
            <input type="checkbox" checked={onlyBad} onChange={(e) => setOnlyBad(e.target.checked)} />
            Seulement les mauvais jugements
          </label>
          <table className="pron-check-table">
            <thead>
              <tr>
                <th>Mot</th>
                <th>Dit</th>
                <th>Attendu</th>
                <th>Résultat</th>
              </tr>
            </thead>
            <tbody>
              {rows
                .filter((r) => !onlyBad || !r.good)
                .map((r, i) => (
                  <tr key={i} className={r.good ? 'good' : 'bad'} title={`${r.speaker} · ${r.detail} · ${r.ms} ms`}>
                    <td>{r.word}</td>
                    <td>{r.said === r.word ? '—' : r.said}</td>
                    <td>{r.expected}</td>
                    <td>
                      {r.good ? '✓ ' : '✗ '}
                      {r.got}
                      <small>{r.detail}</small>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
