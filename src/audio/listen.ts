import { getState } from '../state/store'
import { isSpeaking, onSpeakingChange } from './voice'

/**
 * Micro de Plume : reconnaissance vocale du navigateur (Web Speech API, fr-FR).
 * - Écoute en continu et redémarre seule (Android coupe après un silence).
 * - Se met en pause quand Plume parle, pour ne pas s'entendre elle-même.
 * - Micro choisi dans les réglages : passé à la reconnaissance si le navigateur le permet
 *   (Chrome récent : start(piste audio)), sinon micro par défaut du système.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
type SR = any
const Ctor: (new () => SR) | undefined =
  typeof window !== 'undefined' ? ((window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition) : undefined

export const recognitionSupported = !!Ctor

export type MicState = 'off' | 'starting' | 'listening' | 'paused' | 'denied' | 'unsupported'

export interface Listener {
  stop: () => void
  /** Couper / remettre le micro sans quitter l'écran. */
  setEnabled: (on: boolean) => void
}

/**
 * Démarre l'écoute. `onHeard` reçoit les transcriptions possibles (provisoires comprises),
 * `onState` l'état du micro pour l'affichage.
 */
export function listen(onHeard: (texts: string[], final: boolean, resultKey: string) => void, onState: (s: MicState) => void): Listener {
  if (!Ctor) {
    onState('unsupported')
    return { stop() {}, setEnabled() {} }
  }
  let active = true
  let enabled = true
  let running = false
  let rec: SR | null = null
  let stream: MediaStream | null = null
  let restartTimer: ReturnType<typeof setTimeout> | undefined
  let denied = false
  let session = 0

  const wantRun = () => active && enabled && !denied && !isSpeaking()

  async function track(): Promise<MediaStreamTrack | null> {
    const id = getState().settings.micId
    if (!id || !navigator.mediaDevices?.getUserMedia) return null
    if (stream?.getAudioTracks()[0]?.readyState === 'live') return stream.getAudioTracks()[0]
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: id } } })
      return stream.getAudioTracks()[0] ?? null
    } catch {
      return null
    }
  }

  async function start() {
    clearTimeout(restartTimer)
    if (!wantRun() || running) return
    running = true
    onState('starting')
    const r: SR = new Ctor!()
    const sid = ++session
    rec = r
    r.lang = 'fr-FR'
    r.continuous = true
    r.interimResults = true
    r.maxAlternatives = 5
    r.onstart = () => rec === r && onState('listening')
    r.onresult = (e: any) => {
      if (rec !== r) return
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        const alts: string[] = []
        for (let k = 0; k < res.length; k++) alts.push(res[k].transcript)
        onHeard(alts, !!res.isFinal, `${sid}:${i}`)
      }
    }
    r.onerror = (e: any) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        denied = true
        onState('denied')
      }
    }
    r.onend = () => {
      if (rec !== r) return
      running = false
      rec = null
      if (denied) return
      if (wantRun()) restartTimer = setTimeout(start, 250)
      else onState(enabled && active ? 'paused' : 'off')
    }
    const t = await track()
    if (rec !== r) return
    try {
      if (t) r.start(t)
      else r.start()
    } catch {
      try {
        r.start()
      } catch {
        running = false
        rec = null
        restartTimer = setTimeout(start, 800)
      }
    }
  }

  function halt() {
    clearTimeout(restartTimer)
    const r = rec
    rec = null
    running = false
    try {
      r?.abort()
    } catch {
      /* rien */
    }
  }

  const unsub = onSpeakingChange((sp) => {
    if (sp) {
      halt()
      if (active && enabled && !denied) onState('paused')
    } else restartTimer = setTimeout(start, 350)
  })

  void start()

  return {
    stop() {
      active = false
      unsub()
      halt()
      stream?.getTracks().forEach((t) => t.stop())
      stream = null
    },
    setEnabled(on) {
      enabled = on
      if (on) void start()
      else {
        halt()
        onState('off')
      }
    },
  }
}

/** Liste des micros (les noms n'apparaissent qu'après autorisation). */
export async function microphones(askPermission = false): Promise<MediaDeviceInfo[]> {
  const md = navigator.mediaDevices
  if (!md?.enumerateDevices) return []
  if (askPermission && md.getUserMedia) {
    try {
      const s = await md.getUserMedia({ audio: true })
      s.getTracks().forEach((t) => t.stop())
    } catch {
      /* refusé */
    }
  }
  return (await md.enumerateDevices()).filter((d) => d.kind === 'audioinput')
}
